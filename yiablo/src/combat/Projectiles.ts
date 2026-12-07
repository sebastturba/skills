import Phaser from 'phaser';
import { ART_SCALE, DEPTH } from '../core/Constants';
import { isoDepth, worldToScreen, type Vec2 } from '../core/Iso';
import type { GameWorld } from '../world/GameWorld';
import { opponents } from '../world/GameWorld';
import type { Combatant, DamageSource } from './Combatant';
import type { HitOptions } from './CombatSystem';
import type { ZoneSpec } from './GroundEffects';

export interface ProjectileSpec {
  texture: string;
  /** Celdas por segundo. */
  speed: number;
  radius: number;
  /** Alcance máximo en celdas. */
  range: number;
  hit: HitOptions;
  /** Objetivos que atraviesa antes de desaparecer. */
  pierce?: number;
  explode?: { radius: number; mult: number };
  chain?: { count: number; range: number };
  /** Giro hacia el objetivo más cercano (rad/s). */
  homing?: number;
  /** Zona que deja al impactar o caducar. */
  zone?: ZoneSpec;
  scale?: number;
  tint?: number;
}

interface Projectile {
  active: boolean;
  source: DamageSource;
  spec: ProjectileSpec;
  pos: Vec2;
  angle: number;
  traveled: number;
  hits: Set<number>;
  pierceLeft: number;
  sprite: Phaser.GameObjects.Image;
}

/** Altura de vuelo sobre el suelo (px de pantalla). */
const FLIGHT_Y = -22;
const MAX_PROJECTILES = 90;

/**
 * Proyectiles con reserva fija de sprites. La simulación está en
 * coordenadas de mundo; el sprite se proyecta y se rota en pantalla.
 */
export class ProjectileSystem {
  private readonly pool: Projectile[] = [];

  constructor(private readonly world: () => GameWorld) {}

  fire(source: DamageSource, from: Vec2, angle: number, spec: ProjectileSpec): void {
    let p = this.pool.find((x) => !x.active);
    if (!p) {
      if (this.pool.length >= MAX_PROJECTILES) return;
      const sprite = this.world().scene.add.image(0, 0, spec.texture).setBlendMode(Phaser.BlendModes.NORMAL);
      p = { active: false, source, spec, pos: { x: 0, y: 0 }, angle: 0, traveled: 0, hits: new Set(), pierceLeft: 0, sprite };
      this.pool.push(p);
    }
    // Instantánea de la fuente: el lanzador puede morir antes del impacto.
    p.source = { team: source.team, pos: { ...source.pos }, stats: source.stats, entity: source.entity };
    p.spec = spec;
    p.pos = { ...from };
    p.angle = angle;
    p.traveled = 0;
    p.hits.clear();
    p.pierceLeft = spec.pierce ?? 0;
    p.active = true;
    const glow = spec.texture !== 'proj_arrow' && spec.texture !== 'proj_bone';
    p.sprite
      .setTexture(spec.texture)
      .setVisible(true)
      .setScale((spec.scale ?? 1) / ART_SCALE)
      .setBlendMode(glow ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL);
    if (spec.tint !== undefined) p.sprite.setTint(spec.tint);
    else p.sprite.clearTint();
    this.sync(p);
  }

  update(dtMs: number): void {
    const world = this.world();
    const dt = dtMs / 1000;
    for (const p of this.pool) {
      if (!p.active) continue;
      const targets = opponents(world, p.source.team);
      if (p.spec.homing) this.steer(p, targets, dt);
      const step = p.spec.speed * dt;
      const sub = Math.max(1, Math.ceil(step / 0.25));
      for (let i = 0; i < sub && p.active; i++) {
        const s = step / sub;
        p.pos.x += Math.cos(p.angle) * s;
        p.pos.y += Math.sin(p.angle) * s;
        p.traveled += s;
        if (world.map.isSolid(Math.floor(p.pos.x), Math.floor(p.pos.y))) {
          this.terminate(p, world);
          break;
        }
        for (const t of targets) {
          if (!t.alive || p.hits.has(t.id)) continue;
          if (Math.hypot(t.pos.x - p.pos.x, t.pos.y - p.pos.y) > t.radius + p.spec.radius) continue;
          this.onHit(p, t, world);
          if (!p.active) break;
        }
      }
      if (p.active && p.traveled >= p.spec.range) this.terminate(p, world);
      if (p.active) this.sync(p);
    }
  }

  private steer(p: Projectile, targets: ReadonlyArray<Combatant>, dt: number): void {
    const t = this.world().combat.nearest(targets, p.pos, 6, p.hits);
    if (!t) return;
    const want = Math.atan2(t.pos.y - p.pos.y, t.pos.x - p.pos.x);
    let diff = Math.atan2(Math.sin(want - p.angle), Math.cos(want - p.angle));
    const max = (p.spec.homing ?? 0) * dt;
    diff = Phaser.Math.Clamp(diff, -max, max);
    p.angle += diff;
  }

  private onHit(p: Projectile, target: Combatant, world: GameWorld): void {
    p.hits.add(target.id);
    if (p.spec.explode) {
      this.explode(p, world);
      return;
    }
    world.combat.hit(p.source, target, { ...p.spec.hit });
    if (p.spec.chain && p.hits.size <= p.spec.chain.count) {
      // Salta al siguiente objetivo cercano no alcanzado.
      const next = world.combat.nearest(opponents(world, p.source.team), target.pos, p.spec.chain.range, p.hits);
      if (next) {
        world.fx.lightning(target.pos, next.pos);
        p.pos = { ...target.pos };
        p.angle = Math.atan2(next.pos.y - target.pos.y, next.pos.x - target.pos.x);
        p.traveled = 0;
        return;
      }
    }
    if (p.pierceLeft > 0) {
      p.pierceLeft--;
      return;
    }
    this.terminate(p, world, false);
  }

  private explode(p: Projectile, world: GameWorld): void {
    const ex = p.spec.explode!;
    world.fx.explosion(p.pos, ex.radius, p.spec.hit.type);
    for (const t of world.combat.inCircle(opponents(world, p.source.team), p.pos, ex.radius)) {
      world.combat.hit(p.source, t, { ...p.spec.hit, mult: (p.spec.hit.mult ?? 1) * ex.mult });
    }
    this.terminate(p, world, false);
  }

  private terminate(p: Projectile, world: GameWorld, canExplode = true): void {
    if (canExplode && p.spec.explode) {
      this.explode(p, world);
      return;
    }
    if (p.spec.zone) world.ground.zone(p.source, { ...p.pos }, p.spec.zone);
    else if (!p.spec.explode) world.fx.puff(p.pos, p.spec.hit.type);
    p.active = false;
    p.sprite.setVisible(false);
  }

  private sync(p: Projectile): void {
    const s = worldToScreen(p.pos.x, p.pos.y);
    const d = worldToScreen(Math.cos(p.angle), Math.sin(p.angle));
    p.sprite
      .setPosition(s.x, s.y + FLIGHT_Y)
      .setRotation(Math.atan2(d.y, d.x))
      .setDepth(DEPTH.WORLD_BASE + isoDepth(p.pos.x, p.pos.y) + 40);
  }

  activeCount(): number {
    return this.pool.reduce((n, p) => n + (p.active ? 1 : 0), 0);
  }

  clear(): void {
    for (const p of this.pool) {
      p.active = false;
      p.sprite.destroy();
    }
    this.pool.length = 0;
  }
}
