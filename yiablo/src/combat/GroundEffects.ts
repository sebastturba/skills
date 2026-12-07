import Phaser from 'phaser';
import { ART_SCALE, DEPTH } from '../core/Constants';
import { isoDepth, worldToScreen, type Vec2 } from '../core/Iso';
import type { DamageType } from '../core/types';
import type { GameWorld } from '../world/GameWorld';
import { opponents } from '../world/GameWorld';
import type { DamageSource } from './Combatant';
import type { HitOptions } from './CombatSystem';

export interface TelegraphSpec {
  radius: number;
  delayMs: number;
  hit: HitOptions;
  /** Zona que queda tras el impacto. */
  zone?: ZoneSpec;
}

export interface ZoneSpec {
  radius: number;
  durationMs: number;
  tickMs: number;
  hit: HitOptions;
}

export interface TrapSpec {
  triggerRadius: number;
  radius: number;
  armMs: number;
  lifeMs: number;
  hit: HitOptions;
  zone?: ZoneSpec;
}

const TYPE_TINT: Record<DamageType, number> = {
  physical: 0xd8c8a8,
  fire: 0xff6a20,
  cold: 0x7fc8ff,
  lightning: 0xf4ef7a,
  poison: 0x70d040,
};

interface Effect {
  kind: 'telegraph' | 'zone' | 'trap' | 'indicator';
  cancelled?: boolean;
  source: DamageSource;
  pos: Vec2;
  radius: number;
  elapsed: number;
  duration: number;
  tickMs: number;
  tickTimer: number;
  hit: HitOptions;
  zone?: ZoneSpec;
  trap?: TrapSpec;
  images: Phaser.GameObjects.Image[];
}

/** Ancho en px de pantalla de un círculo de radio 1 en el mundo. */
const PX_PER_RADIUS = 64;

/**
 * Efectos de suelo: avisos que estallan tras un retardo (enemigos y jefes),
 * zonas que dañan por intervalos y trampas que se activan al pisarlas.
 */
export class GroundEffects {
  private effects: Effect[] = [];

  constructor(private readonly world: () => GameWorld) {}

  private ellipse(pos: Vec2, radius: number, key: string, tint: number, alpha: number, blend = Phaser.BlendModes.NORMAL): Phaser.GameObjects.Image {
    const s = worldToScreen(pos.x, pos.y);
    const size = (radius * PX_PER_RADIUS) / 64;
    return this.world()
      .scene.add.image(s.x, s.y, key)
      .setScale(size, size / 2)
      .setTint(tint)
      .setAlpha(alpha)
      .setBlendMode(blend)
      .setDepth(DEPTH.FLOOR + 5 + isoDepth(pos.x, pos.y) * 0.0001);
  }

  telegraph(source: DamageSource, pos: Vec2, spec: TelegraphSpec): void {
    const enemyColor = source.team === 'enemy' ? 0xff3020 : TYPE_TINT[spec.hit.type];
    const ring = this.ellipse(pos, spec.radius, 'fx_telegraph', enemyColor, 0.9);
    const fill = this.ellipse(pos, spec.radius * 0.05, 'fx_disc', enemyColor, 0.6);
    this.effects.push({
      kind: 'telegraph', source, pos: { ...pos }, radius: spec.radius, elapsed: 0, duration: spec.delayMs,
      tickMs: 0, tickTimer: 0, hit: spec.hit, zone: spec.zone, images: [ring, fill],
    });
  }

  /**
   * Aviso visual sin daño (preparación de un ataque enemigo). Se puede
   * cancelar si el atacante muere o es interrumpido.
   */
  indicator(source: DamageSource, pos: Vec2, radius: number, durationMs: number): { cancel(): void } {
    const ring = this.ellipse(pos, radius, 'fx_telegraph', 0xff3020, 0.85);
    const fill = this.ellipse(pos, radius * 0.05, 'fx_disc', 0xff3020, 0.5);
    const e: Effect = {
      kind: 'indicator', source, pos: { ...pos }, radius, elapsed: 0, duration: durationMs,
      tickMs: 0, tickTimer: 0, hit: { min: 0, max: 0, type: 'physical' }, images: [ring, fill],
    };
    this.effects.push(e);
    return { cancel: () => (e.cancelled = true) };
  }

  zone(source: DamageSource, pos: Vec2, spec: ZoneSpec): void {
    const blot = this.ellipse(pos, spec.radius * 1.15, 'fx_blot', TYPE_TINT[spec.hit.type], 0.9, Phaser.BlendModes.ADD);
    this.effects.push({
      kind: 'zone', source, pos: { ...pos }, radius: spec.radius, elapsed: 0, duration: spec.durationMs,
      tickMs: spec.tickMs, tickTimer: 0, hit: spec.hit, images: [blot],
    });
  }

  trap(source: DamageSource, pos: Vec2, spec: TrapSpec): void {
    const s = worldToScreen(pos.x, pos.y);
    const img = this.world().scene.add.image(s.x, s.y, 'fx_trap').setScale(1 / ART_SCALE).setAlpha(0.5).setDepth(DEPTH.FLOOR + 6);
    this.effects.push({
      kind: 'trap', source, pos: { ...pos }, radius: spec.triggerRadius, elapsed: 0, duration: spec.lifeMs,
      tickMs: 0, tickTimer: 0, hit: spec.hit, zone: spec.zone, trap: spec, images: [img],
    });
  }

  update(dtMs: number): void {
    const world = this.world();
    const done: Effect[] = [];
    for (const e of this.effects) {
      e.elapsed += dtMs;
      const targets = opponents(world, e.source.team);
      if (e.cancelled) {
        done.push(e);
      } else if (e.kind === 'indicator') {
        const t = Math.min(1, e.elapsed / e.duration);
        const size = ((e.radius * PX_PER_RADIUS) / 64) * t;
        e.images[1].setScale(size, size / 2);
        if (e.elapsed >= e.duration) done.push(e);
      } else if (e.kind === 'telegraph') {
        const t = Math.min(1, e.elapsed / e.duration);
        const fill = e.images[1];
        const size = ((e.radius * PX_PER_RADIUS) / 64) * t;
        fill.setScale(size, size / 2);
        if (e.elapsed >= e.duration) {
          world.fx.explosion(e.pos, e.radius, e.hit.type);
          for (const target of world.combat.inCircle(targets, e.pos, e.radius)) world.combat.hit(e.source, target, e.hit);
          if (e.zone) this.zone(e.source, e.pos, e.zone);
          done.push(e);
        }
      } else if (e.kind === 'zone') {
        e.tickTimer -= dtMs;
        const life = 1 - e.elapsed / e.duration;
        e.images[0].setAlpha(Math.min(0.9, life * 2) * (0.75 + Math.sin(e.elapsed / 120) * 0.15));
        if (e.tickTimer <= 0) {
          e.tickTimer = e.tickMs;
          for (const target of world.combat.inCircle(targets, e.pos, e.radius)) world.combat.hit(e.source, target, { ...e.hit, unavoidable: true });
          if (world.rng.chance(0.5)) world.fx.puff({ x: e.pos.x + world.rng.range(-e.radius, e.radius) * 0.6, y: e.pos.y + world.rng.range(-e.radius, e.radius) * 0.6 }, e.hit.type);
        }
        if (e.elapsed >= e.duration) done.push(e);
      } else {
        const trap = e.trap!;
        const armed = e.elapsed >= trap.armMs;
        e.images[0].setAlpha(armed ? 1 : 0.5);
        if (armed && world.combat.inCircle(targets, e.pos, trap.triggerRadius).length > 0) {
          world.fx.explosion(e.pos, trap.radius, e.hit.type);
          for (const target of world.combat.inCircle(targets, e.pos, trap.radius)) world.combat.hit(e.source, target, e.hit);
          if (e.zone) this.zone(e.source, e.pos, e.zone);
          done.push(e);
        } else if (e.elapsed >= e.duration) done.push(e);
      }
    }
    if (done.length) {
      for (const e of done) for (const img of e.images) img.destroy();
      this.effects = this.effects.filter((e) => !done.includes(e));
    }
  }

  count(): number {
    return this.effects.length;
  }

  clear(): void {
    for (const e of this.effects) for (const img of e.images) img.destroy();
    this.effects = [];
  }
}
