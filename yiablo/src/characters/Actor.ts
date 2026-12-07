import Phaser from 'phaser';
import { ART_SCALE, DEPTH, PLAYER } from '../core/Constants';
import { isoDepth, worldToScreen, type Vec2 } from '../core/Iso';
import type { DamageType, Team } from '../core/types';
import { FEET_Y, FRAME_H, frameName } from '../assets/procedural/rig/Sheet';
import { ANIMS, type AnimName } from '../assets/procedural/rig/types';
import type { Combatant, IncomingDamage } from '../combat/Combatant';
import { StatusSet } from '../combat/Status';
import type { FxManager } from '../fx/FxManager';
import type { DerivedStats } from '../stats/Derived';
import type { TileMap } from '../world/TileMap';
import type { GameWorld } from '../world/GameWorld';

let nextActorId = 1;

/** Intervalo de aplicación del daño por estado. */
const DOT_TICK_MS = 500;
const IDLE_FRAME_MS = 450;
const DEATH_FRAME_MS = 120;
/** Ciclos de paso por celda recorrida. */
const STRIDE = 3.2;

export interface ActorOptions {
  team: Team;
  radius: number;
  sheet: string;
  /** Escala visual (jefes más grandes). */
  scale?: number;
  stats: DerivedStats;
  boss?: boolean;
  /** Escala a la que se dibujó la hoja (jefes nítidos a gran tamaño). */
  sheetScale?: number;
}

/**
 * Base de todo personaje: simulación en coordenadas de mundo, estados,
 * recepción de daño y una vista animada proyectada en isométrico.
 */
export abstract class Actor implements Combatant {
  readonly id = nextActorId++;
  readonly team: Team;
  readonly radius: number;
  readonly isBoss: boolean;
  readonly statuses: StatusSet;
  pos: Vec2;
  facing = Math.PI / 4;
  life: number;
  alive = true;
  stats: DerivedStats;

  protected knock: Vec2 = { x: 0, y: 0 };
  protected flashTimer = 0;
  private walkPhase = 0;
  private movedThisFrame = 0;
  private animTime = 0;
  private action: { anim: AnimName; elapsed: number; duration: number } | null = null;
  private deathTime = -1;
  private dotAccum: Partial<Record<DamageType, number>> = {};
  private dotTimer = DOT_TICK_MS;
  protected readonly visualScale: number;
  private readonly sheetScale: number;

  readonly view: Phaser.GameObjects.Container;
  protected readonly body: Phaser.GameObjects.Sprite;
  protected readonly shadow: Phaser.GameObjects.Image;

  constructor(
    protected readonly scene: Phaser.Scene,
    protected readonly fx: FxManager,
    spawn: Vec2,
    opts: ActorOptions,
  ) {
    this.team = opts.team;
    this.radius = opts.radius;
    this.isBoss = !!opts.boss;
    this.statuses = new StatusSet(this.isBoss);
    this.stats = opts.stats;
    this.life = opts.stats.maxLife;
    this.pos = { ...spawn };
    this.visualScale = opts.scale ?? 1;
    this.sheetScale = opts.sheetScale ?? 1;
    this.shadow = scene.add.image(0, 0, 'shadow').setScale((this.visualScale * 1.1) / ART_SCALE);
    this.body = scene.add
      .sprite(0, 0, opts.sheet, frameName('idle', 0, false))
      .setOrigin(0.5, FEET_Y / FRAME_H)
      .setScale(1 / ART_SCALE);
    this.view = scene.add.container(0, 0, [this.shadow, this.body]);
    this.syncView();
  }

  get maxLife(): number {
    return this.stats.maxLife;
  }

  get sheet(): string {
    return this.body.texture.key;
  }

  /** Cambia la hoja de sprites (p. ej. al cambiar de equipo). */
  setSheet(key: string): void {
    this.body.setTexture(key, frameName('idle', 0, false));
  }

  get busy(): boolean {
    return this.action !== null;
  }

  /** Reproduce una animación de acción que bloquea durante `durationMs`. */
  playAction(anim: 'attack' | 'cast', durationMs: number): void {
    this.action = { anim, elapsed: 0, duration: Math.max(60, durationMs) };
  }

  cancelAction(): void {
    this.action = null;
  }

  /** Velocidad efectiva por estados. */
  get speedMult(): number {
    return this.statuses.speedMult;
  }

  protected moveBy(map: TileMap, dx: number, dy: number): void {
    const before = this.pos;
    this.pos = map.move(this.pos, this.radius, dx, dy);
    this.movedThisFrame += Math.hypot(this.pos.x - before.x, this.pos.y - before.y);
  }

  applyKnockback(dirX: number, dirY: number, strength: number): void {
    const resist = this.isBoss ? 0.15 : 1;
    this.knock.x += dirX * strength * 6 * resist;
    this.knock.y += dirY * strength * 6 * resist;
  }

  protected updateCommon(dtMs: number, world: GameWorld): void {
    const dt = dtMs / 1000;
    this.animTime += dtMs;
    if (this.action) {
      this.action.elapsed += dtMs;
      if (this.action.elapsed >= this.action.duration) this.action = null;
    }
    if (this.flashTimer > 0) {
      this.flashTimer -= dtMs;
      if (this.flashTimer <= 0) this.body.clearTint();
    }
    if (Math.abs(this.knock.x) + Math.abs(this.knock.y) > 0.01) {
      this.moveBy(world.map, this.knock.x * dt, this.knock.y * dt);
      const decay = Math.exp(-dt * 12);
      this.knock.x *= decay;
      this.knock.y *= decay;
    }
    // Daño por estado acumulado, aplicado cada DOT_TICK_MS.
    const dot = this.statuses.tick(dtMs);
    for (const k in dot) {
      const t = k as DamageType;
      this.dotAccum[t] = (this.dotAccum[t] ?? 0) + (dot[t] ?? 0);
    }
    this.dotTimer -= dtMs;
    if (this.dotTimer <= 0) {
      this.dotTimer = DOT_TICK_MS;
      for (const k in this.dotAccum) {
        const t = k as DamageType;
        const v = this.dotAccum[t] ?? 0;
        if (v >= 0.5) world.combat.dot(this, v, t);
      }
      this.dotAccum = {};
    }
    if (this.statuses.incapacitated) this.action = null;
  }

  receiveDamage(d: IncomingDamage): void {
    if (!this.alive) return;
    if (!this.canBeDamaged(d)) return;
    this.life = Math.max(0, this.life - d.amount);
    if (!d.dot) {
      this.flash();
      const dx = this.pos.x - d.from.x;
      const dy = this.pos.y - d.from.y;
      const len = Math.hypot(dx, dy) || 1;
      if (d.knockback > 0) this.applyKnockback(dx / len, dy / len, d.knockback);
      if (d.blocked) this.fx.label(this.pos, 'Bloqueado', '#c9d4e0', 10, 18, 600);
    }
    this.showDamage(d);
    this.onDamaged(d);
    if (this.life <= 0) this.die(d);
  }

  onDodged(): void {
    this.fx.label(this.pos, 'Esquivado', '#c8f0ff', 11, 22, 650);
  }

  heal(amount: number, show = true): void {
    if (!this.alive || amount <= 0) return;
    const before = this.life;
    this.life = Math.min(this.maxLife, this.life + amount);
    if (show && this.life - before >= 1) this.fx.damageNumber(this.pos, this.life - before, 'heal');
    this.onHealed();
  }

  /** Ganchos para las subclases. */
  protected canBeDamaged(_d: IncomingDamage): boolean {
    return true;
  }
  protected showDamage(d: IncomingDamage): void {
    this.fx.damageNumber(this.pos, d.amount, d.dot ? 'dot' : d.crit ? 'crit' : 'normal', d.type);
  }
  protected onDamaged(_d: IncomingDamage): void {}
  protected onHealed(): void {}

  protected die(_d: IncomingDamage): void {
    this.alive = false;
    this.action = null;
    this.deathTime = this.animTime;
    this.statuses.clear();
    this.body.clearTint();
    this.flashTimer = 0;
  }

  flash(): void {
    this.flashTimer = PLAYER.HIT_FLASH_MS;
    this.body.setTintFill(0xffffff);
  }

  protected screenFacing(): Vec2 {
    return worldToScreen(Math.cos(this.facing), Math.sin(this.facing));
  }

  /** Tinte propio de la subclase (aviso de ataque, invulnerabilidad…). */
  protected customTint(): number | null {
    return null;
  }

  /** Tinte por estado alterado (si no hay destello de golpe). */
  private statusTint(): number | null {
    const s = this.statuses;
    if (s.has('freeze')) return 0x8fd0ff;
    if (s.has('stun')) return 0xd0d0a0;
    if (s.has('chill')) return 0xbfe0ff;
    if (s.has('burn')) return Math.sin(this.animTime / 60) > 0 ? 0xffb080 : 0xffd0a0;
    if (s.has('poison')) return 0xb0f090;
    if (s.has('shock')) return Math.sin(this.animTime / 40) > 0 ? 0xffffb0 : 0xffffff;
    return null;
  }

  private pickFrame(): string {
    const back = this.screenFacing().y < -0.1;
    if (!this.alive) {
      const f = Math.min(ANIMS.death - 1, Math.floor((this.animTime - this.deathTime) / DEATH_FRAME_MS));
      return frameName('death', f, back);
    }
    if (this.statuses.incapacitated) return frameName('idle', 0, back);
    if (this.action) {
      const n = ANIMS[this.action.anim];
      const f = Math.min(n - 1, Math.floor((this.action.elapsed / this.action.duration) * n));
      return frameName(this.action.anim, f, back);
    }
    if (this.movedThisFrame > 0.0005) {
      return frameName('walk', Math.floor(this.walkPhase) % ANIMS.walk, back);
    }
    return frameName('idle', Math.floor(this.animTime / IDLE_FRAME_MS) % ANIMS.idle, back);
  }

  syncView(): void {
    const s = worldToScreen(this.pos.x, this.pos.y);
    this.view.setPosition(s.x, s.y);
    this.view.setDepth(DEPTH.WORLD_BASE + isoDepth(this.pos.x, this.pos.y));
    this.walkPhase += this.movedThisFrame * STRIDE;
    this.body.setFrame(this.pickFrame());
    this.body.setFlipX(this.screenFacing().x < 0);
    this.body.setScale(this.visualScale / (ART_SCALE * this.sheetScale));
    if (this.flashTimer <= 0 && this.alive) {
      const tint = this.customTint() ?? this.statusTint();
      if (tint === null) this.body.clearTint();
      else this.body.setTint(tint);
    }
    this.movedThisFrame = 0;
  }

  destroy(): void {
    this.view.destroy();
  }
}
