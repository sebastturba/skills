import Phaser from 'phaser';
import { ENEMY } from '../core/Constants';
import { EventBus, Events } from '../core/EventBus';
import { distance, type Vec2 } from '../core/Iso';
import { Actor } from '../characters/Actor';
import type { Combatant, DamageSource, IncomingDamage } from '../combat/Combatant';
import type { HitOptions } from '../combat/CombatSystem';
import type { FxManager } from '../fx/FxManager';
import { LOOKS } from '../data/looks';
import type { GameWorld } from '../world/GameWorld';
import { AFFIXES, type AffixId } from './Affixes';
import { createBrain, stagger, stepBrain, type Brain, type BrainParams } from './EnemyBrain';
import { monsterStats, RANK_RULES, type DifficultyTier, type Rank } from './scaling';
import type { EnemyAttack, EnemyDefinition } from './types';

/** Lo que un monstruo puede pedir a la escena. */
export interface EnemyContext {
  summon(minion: string, count: number, near: Vec2, owner: Enemy): void;
  /** Avisa a los aliados cercanos de que ha visto al jugador. */
  alert(from: Enemy): void;
}

export interface EnemySpawnOptions {
  level: number;
  rank: Rank;
  tier: DifficultyTier;
  affixes?: AffixId[];
  hunting?: boolean;
  name?: string;
}

export interface EnemyKilledPayload {
  enemy: Enemy;
}

const SPAWN_MS = 600;
const CORPSE_MS = 2600;
/** Holgura del alcance del golpe cuerpo a cuerpo. */
const STRIKE_SLACK = 0.3;
const RANK_COLORS: Record<Rank, string> = { normal: '#e8dcc0', minion: '#c8bca0', champion: '#6fa0ff', rare: '#f2d04a', boss: '#ff8a3a' };

export class Enemy extends Actor {
  readonly def: EnemyDefinition;
  readonly level: number;
  readonly rank: Rank;
  readonly affixes: AffixId[];
  readonly displayName: string;
  readonly damage: { min: number; max: number };
  readonly brain: Brain;
  protected params: BrainParams & { attacks: EnemyAttack[] };
  /** Esbirros vivos invocados por este monstruo. */
  minionsAlive = 0;
  owner: Enemy | null = null;
  /** Retirar de la escena (cadáver desvanecido). */
  removable = false;
  protected phaseSpeed = 1;

  private spawnTimer = SPAWN_MS;
  private readonly bar: Phaser.GameObjects.Graphics;
  private readonly nameTag: Phaser.GameObjects.Text | null = null;
  private charge: { dir: Vec2; remaining: number; speed: number; hit: boolean; attack: EnemyAttack } | null = null;
  private warning: { cancel(): void } | null = null;
  private affixTimer = 2500;
  private sparkCd = 0;
  private lastState = 'idle';
  private barDirty = true;
  private world: GameWorld | null = null;

  constructor(scene: Phaser.Scene, fx: FxManager, spawn: Vec2, def: EnemyDefinition, opts: EnemySpawnOptions, random: () => number) {
    const ms = monsterStats(def, opts.level, opts.rank, opts.tier);
    const affixes = opts.affixes ?? [];
    for (const a of affixes) AFFIXES[a].modify?.(ms.stats);
    const lookScale = LOOKS[def.look]?.scale ?? 1;
    const eliteScale = opts.rank === 'rare' ? 1.15 : opts.rank === 'champion' ? 1.08 : 1;
    super(scene, fx, spawn, { team: 'enemy', radius: def.radius, sheet: def.look, scale: lookScale * eliteScale, sheetScale: lookScale, stats: ms.stats, boss: opts.rank === 'boss' });
    this.def = def;
    this.level = opts.level;
    this.rank = opts.rank;
    this.affixes = affixes;
    this.damage = ms.damage;
    this.displayName = opts.name ?? def.name;
    this.params = { aggroRange: def.aggroRange, keepDistance: def.keepDistance, attacks: def.attacks, poise: def.poise };
    this.brain = createBrain(this.params, !!opts.hunting, random);

    this.bar = scene.add.graphics();
    this.view.add(this.bar);
    if (opts.rank === 'champion' || opts.rank === 'rare') {
      const label = opts.rank === 'rare' ? `${this.displayName}\n${affixes.map((a) => AFFIXES[a].name).join(' · ')}` : `${def.name} ${AFFIXES[affixes[0]]?.name ?? ''}`;
      this.nameTag = scene.add
        .text(0, -58 * this.visualScale, label, {
          fontFamily: 'Georgia, serif',
          fontSize: '9px',
          color: RANK_COLORS[opts.rank],
          stroke: '#000',
          strokeThickness: 2,
          align: 'center',
          resolution: 2,
        })
        .setOrigin(0.5, 1);
      this.view.add(this.nameTag);
      // Aura del élite: un anillo de color bajo los pies.
      this.shadow.setTint(Phaser.Display.Color.HexStringToColor(RANK_COLORS[opts.rank]).color);
    }
    this.body.setAlpha(0);
    this.body.y = 16;
    scene.tweens.add({ targets: this.body, alpha: 1, y: 0, duration: SPAWN_MS, ease: 'Quad.easeOut' });
  }

  get xpValue(): number {
    return this.def.xp * RANK_RULES[this.rank].xp;
  }

  get isElite(): boolean {
    return this.rank === 'champion' || this.rank === 'rare';
  }

  source(): DamageSource {
    return { team: 'enemy', pos: this.pos, stats: this.stats, entity: this };
  }

  protected hitOpts(a: EnemyAttack, extra: Partial<HitOptions> = {}): HitOptions {
    return {
      min: this.damage.min,
      max: this.damage.max,
      mult: a.mult,
      type: a.type,
      status: a.status,
      knockback: a.kind === 'melee' || a.kind === 'nova' ? (a.knockback ?? 0.2) : a.kind === 'charge' ? 1 : 0,
      ...extra,
    };
  }

  protected target(world: GameWorld): Combatant | null {
    let best: Combatant | null = null;
    let bd = Infinity;
    for (const h of world.heroes()) {
      if (!h.alive) continue;
      const d = distance(h.pos, this.pos);
      if (d < bd) {
        bd = d;
        best = h;
      }
    }
    return best;
  }

  update(dtMs: number, world: GameWorld, ctx: EnemyContext): void {
    if (!this.alive) return;
    this.world = world;
    this.updateCommon(dtMs, world);
    if (!this.alive) return;
    if (this.spawnTimer > 0) {
      this.spawnTimer -= dtMs;
      return;
    }
    const dt = dtMs / 1000;
    this.sparkCd -= dtMs;

    if (this.charge) {
      this.updateCharge(dt, world);
      return;
    }
    if (this.statuses.incapacitated) {
      if (this.brain.state === 'windup') this.interrupt();
      return;
    }

    const target = this.target(world);
    const dist = target ? distance(this.pos, target.pos) : Infinity;
    const canSee = !!target && dist < this.def.aggroRange * 1.8 && world.map.lineOfSight(this.pos, target.pos);
    const actionDt = dtMs * this.stats.attackSpeed * this.statuses.speedMult;
    const out = stepBrain(this.brain, this.params, {
      distToPlayer: dist,
      canSeePlayer: canSee,
      playerAlive: !!target,
      dtMs: actionDt,
      random: () => world.rng.next(),
    });

    if (this.lastState === 'idle' && this.brain.state !== 'idle') ctx.alert(this);
    if (this.brain.state === 'windup' && this.lastState !== 'windup') this.beginWindup(world, target);
    this.lastState = this.brain.state;

    if (target && out.facePlayer) this.facing = Math.atan2(target.pos.y - this.pos.y, target.pos.x - this.pos.x);

    const speed = this.stats.moveSpeed * this.statuses.speedMult * this.phaseSpeed * dt;
    if (target) {
      const dx = (target.pos.x - this.pos.x) / (dist || 1);
      const dy = (target.pos.y - this.pos.y) / (dist || 1);
      switch (out.move) {
        case 'toPlayer': {
          const dir = canSee ? { x: dx, y: dy } : world.flow.direction(this.pos) ?? { x: dx, y: dy };
          this.moveBy(world.map, dir.x * speed, dir.y * speed);
          if (!canSee) this.facing = Math.atan2(dir.y, dir.x);
          break;
        }
        case 'away':
          this.moveBy(world.map, -dx * speed * 0.7, -dy * speed * 0.7);
          break;
        case 'strafe': {
          const s = this.brain.strafeDir;
          this.moveBy(world.map, -dy * s * speed * 0.6, dx * s * speed * 0.6);
          break;
        }
      }
    }
    if (out.move === 'wander') {
      const sp = speed * 0.35;
      this.facing = this.brain.wanderAngle;
      this.moveBy(world.map, Math.cos(this.facing) * sp, Math.sin(this.facing) * sp);
    }

    if (out.strike >= 0 && target) this.strike(this.params.attacks[out.strike], world, target, ctx);
    if (this.affixes.length && target && this.brain.state !== 'idle') this.updateAffixes(dtMs, world, target, dist);
  }

  private beginWindup(world: GameWorld, target: Combatant | null): void {
    const a = this.params.attacks[this.brain.attack];
    if (!a) return;
    const windup = a.windupMs / (this.stats.attackSpeed * this.statuses.speedMult);
    this.playAction(a.anim ?? 'attack', windup + 160);
    if (a.kind === 'nova') this.warning = world.ground.indicator(this.source(), this.pos, a.radius, windup);
    if (a.kind === 'charge' && target) {
      this.warning = world.ground.indicator(this.source(), target.pos, 0.8, windup);
    }
  }

  private interrupt(): void {
    this.warning?.cancel();
    this.warning = null;
    this.cancelAction();
    this.body.angle = 0;
  }

  /** Aviso visual del golpe: se tiñe de rojo progresivamente. */
  protected customTint(): number | null {
    if (!this.brain || this.brain.state !== 'windup') return null;
    const t = 1 - Math.max(0, this.brain.timer) / (this.brain.windupTotal || 1);
    return Phaser.Display.Color.GetColor(255, Math.round(255 - t * 160), Math.round(255 - t * 160));
  }

  protected strike(a: EnemyAttack, world: GameWorld, target: Combatant, ctx: EnemyContext): void {
    this.warning = null;
    const src = this.source();
    const heroes = world.heroes();
    switch (a.kind) {
      case 'melee': {
        world.fx.slash(this.pos, this.facing, a.range, 0xff9070);
        const arc = Phaser.Math.DegToRad(a.arcDeg);
        for (const t of world.combat.inArc(heroes, this.pos, this.facing, arc, a.range + STRIKE_SLACK)) world.combat.hit(src, t, this.hitOpts(a));
        break;
      }
      case 'nova': {
        world.fx.explosion(this.pos, a.radius, a.type);
        if (this.isBoss || a.radius > 3) world.fx.shake(0.008, 180);
        for (const t of world.combat.inCircle(heroes, this.pos, a.radius)) world.combat.hit(src, t, this.hitOpts(a));
        break;
      }
      case 'projectile': {
        const count = a.count ?? 1;
        const base = this.facing;
        for (let i = 0; i < count; i++) {
          let ang = base;
          if (a.ring) ang = base + (Math.PI * 2 * i) / count;
          else if (count > 1) {
            const spread = Phaser.Math.DegToRad(a.spreadDeg ?? 30);
            ang = base - spread / 2 + (spread * i) / (count - 1);
          }
          world.projectiles.fire(src, this.pos, ang, {
            texture: a.texture,
            speed: a.speed,
            radius: 0.25,
            range: a.range + 3,
            hit: this.hitOpts(a),
            explode: a.explodeRadius ? { radius: a.explodeRadius, mult: 1 } : undefined,
          });
        }
        break;
      }
      case 'charge': {
        const dx = target.pos.x - this.pos.x;
        const dy = target.pos.y - this.pos.y;
        const l = Math.hypot(dx, dy) || 1;
        this.charge = { dir: { x: dx / l, y: dy / l }, remaining: a.distance, speed: a.distance / (a.durationMs / 1000), hit: false, attack: a };
        this.facing = Math.atan2(dy, dx);
        this.playAction('attack', a.durationMs);
        this.brain.timer += a.durationMs;
        break;
      }
      case 'ground': {
        const n = a.count ?? 1;
        for (let i = 0; i < n; i++) {
          const off = i === 0 ? { x: 0, y: 0 } : { x: world.rng.range(-1, 1) * (a.scatter ?? 2), y: world.rng.range(-1, 1) * (a.scatter ?? 2) };
          const at = { x: target.pos.x + off.x, y: target.pos.y + off.y };
          if (world.map.isSolid(Math.floor(at.x), Math.floor(at.y))) continue;
          world.ground.telegraph(src, at, {
            radius: a.radius,
            delayMs: a.delayMs + i * 120,
            hit: this.hitOpts(a),
            zone: a.zone ? { radius: a.radius * 0.85, durationMs: a.zone.durationMs, tickMs: 500, hit: this.hitOpts(a, { mult: a.zone.mult, status: undefined }) } : undefined,
          });
        }
        break;
      }
      case 'summon': {
        if (this.minionsAlive < a.maxAlive) ctx.summon(a.minion, Math.min(a.count, a.maxAlive - this.minionsAlive), this.pos, this);
        world.fx.explosion(this.pos, 1.4, 'poison');
        break;
      }
    }
  }

  private updateCharge(dt: number, world: GameWorld): void {
    const c = this.charge!;
    const step = Math.min(c.remaining, c.speed * dt);
    const before = { ...this.pos };
    this.moveBy(world.map, c.dir.x * step, c.dir.y * step);
    const moved = Math.hypot(this.pos.x - before.x, this.pos.y - before.y);
    c.remaining -= step;
    if (!c.hit) {
      for (const h of world.heroes()) {
        if (h.alive && distance(h.pos, this.pos) < this.radius + h.radius + 0.25) {
          world.combat.hit(this.source(), h, this.hitOpts(c.attack));
          c.hit = true;
        }
      }
    }
    if (world.rng.chance(0.4)) world.fx.puff(this.pos, 'physical');
    // Se detiene al chocar con un muro o al completar la distancia.
    if (c.remaining <= 0.01 || moved < step * 0.3) {
      this.charge = null;
      if (moved < step * 0.3) world.fx.shake(0.004, 100);
    }
  }

  private updateAffixes(dtMs: number, world: GameWorld, target: Combatant, dist: number): void {
    this.affixTimer -= dtMs;
    if (this.affixTimer > 0) return;
    const src = this.source();
    const base = { min: this.damage.min, max: this.damage.max };
    this.affixTimer = 5200 + world.rng.range(0, 1500);
    for (const a of this.affixes) {
      if (a === 'igneo') {
        world.ground.telegraph(src, target.pos, {
          radius: 1.5,
          delayMs: 1000,
          hit: { ...base, type: 'fire', mult: 0.9, status: { id: 'burn', chance: 0.6 } },
          zone: { radius: 1.2, durationMs: 2500, tickMs: 500, hit: { ...base, type: 'fire', mult: 0.15 } },
        });
      } else if (a === 'gelido' && dist < 5) {
        world.ground.telegraph(src, this.pos, { radius: 2.8, delayMs: 950, hit: { ...base, type: 'cold', mult: 0.8, status: { id: 'chill', chance: 1 } } });
      } else if (a === 'pestilente') {
        world.ground.zone(src, this.pos, { radius: 1.1, durationMs: 4500, tickMs: 500, hit: { ...base, type: 'poison', mult: 0.2, status: { id: 'poison', chance: 0.5 } } });
        this.affixTimer = 1600;
      }
    }
  }

  onDamageDealt(amount: number): void {
    if (this.affixes.includes('vampirico')) this.heal(amount * 0.5);
  }

  protected onDamaged(d: IncomingDamage): void {
    this.barDirty = true;
    if (d.dot) return;
    // Un golpe despierta y provoca al monstruo, aunque no viera al jugador.
    if (this.brain.state === 'idle') this.brain.state = 'chase';
    this.brain.hunting = true;
    if (stagger(this.brain, d.heavy, this.def.poise ?? 1)) this.interrupt();
    if (this.affixes.includes('electrico') && this.sparkCd <= 0 && d.source && this.alive) {
      this.sparkCd = 700;
      const world = this.world;
      if (world) {
        const ang = Math.atan2(d.from.y - this.pos.y, d.from.x - this.pos.x);
        for (const off of [-0.5, 0, 0.5]) {
          world.projectiles.fire(this.source(), this.pos, ang + off, {
            texture: 'proj_lightning', speed: 6, radius: 0.25, range: 7,
            hit: { min: this.damage.min, max: this.damage.max, type: 'lightning', mult: 0.45 },
          });
        }
      }
    }
  }

  protected onHealed(): void {
    this.barDirty = true;
  }

  protected die(d: IncomingDamage): void {
    super.die(d);
    this.brain.state = 'dead';
    this.charge = null;
    this.interrupt();
    this.bar.setVisible(false);
    this.nameTag?.setVisible(false);
    this.shadow.clearTint();
    if (this.owner) this.owner.minionsAlive = Math.max(0, this.owner.minionsAlive - 1);
    EventBus.emit(Events.ENEMY_KILLED, { enemy: this } satisfies EnemyKilledPayload);
    this.scene.tweens.add({
      targets: this.view,
      alpha: 0,
      delay: CORPSE_MS,
      duration: 500,
      onComplete: () => (this.removable = true),
    });
  }

  private drawBar(): void {
    this.barDirty = false;
    if (this.isBoss) return;
    const w = this.isElite ? ENEMY.HEALTHBAR_W * 1.3 : ENEMY.HEALTHBAR_W;
    const h = ENEMY.HEALTHBAR_H;
    const y = -50 * this.visualScale;
    const frac = this.life / this.maxLife;
    const show = this.alive && frac < 0.999;
    this.bar.setVisible(show || this.isElite);
    if (!this.bar.visible) return;
    this.bar.clear();
    this.bar.fillStyle(0x000000, 0.75);
    this.bar.fillRect(-w / 2 - 1, y - 1, w + 2, h + 2);
    this.bar.fillStyle(0x4a0808, 1);
    this.bar.fillRect(-w / 2, y, w, h);
    this.bar.fillStyle(this.isElite ? 0xe0a020 : 0xd6312b, 1);
    this.bar.fillRect(-w / 2, y, w * frac, h);
  }

  syncView(): void {
    super.syncView();
    if (this.barDirty) this.drawBar();
  }

  destroy(): void {
    this.warning?.cancel();
    super.destroy();
  }
}
