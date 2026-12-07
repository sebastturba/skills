import Phaser from 'phaser';
import { PLAYER } from '../core/Constants';
import { EventBus, Events } from '../core/EventBus';
import { distance, type Vec2 } from '../core/Iso';
import { buildSheet, type Look } from '../assets/procedural/rig/Sheet';
import type { HumanoidLook, OffhandStyle, WeaponStyle } from '../assets/procedural/rig/types';
import type { Combatant, DamageSource, IncomingDamage } from '../combat/Combatant';
import { CLASSES, type ClassDefinition } from '../data/classes';
import { LOOKS } from '../data/looks';
import { SKILLS } from '../data/skills';
import type { FxManager } from '../fx/FxManager';
import type { PowerDef, PowerTriggerOn } from '../items/powers';
import { executeSkill, resolveSkill, type Aim, type Motion, type ResolvedSkill, type SkillCaster } from '../skills/SkillRunner';
import { emptyMods } from '../skills/types';
import { deriveStats } from '../stats/Derived';
import { addStats, type StatBlock } from '../stats/StatBlock';
import { opponents, type GameWorld } from '../world/GameWorld';
import { Actor } from './Actor';
import { computeBuild, type Build } from './Build';
import { MAX_POTIONS, type HeroData } from './HeroData';

/** Órdenes del jugador ya traducidas a coordenadas de mundo. */
export interface PlayerCommands {
  move: Vec2;
  /** 0..1: inclinación del joystick. */
  moveAmount: number;
  attack: boolean;
  dodge: boolean;
  /** Botones de habilidad mantenidos (se relanzan al estar listos). */
  skills: readonly boolean[];
  potion: boolean;
}

interface Cast {
  skill: ResolvedSkill;
  elapsed: number;
  duration: number;
  hitAtMs: number;
  fired: boolean;
  aim: Aim;
  ticksDone: number;
  hits: number;
}

interface Buff {
  id: string;
  stats: StatBlock;
  remaining: number;
}

interface ActiveMotion extends Motion {
  elapsed: number;
  speed: number;
  invulnerable: boolean;
}

/** Ms sin golpear tras los que la furia empieza a decaer. */
const OUT_OF_COMBAT_MS = 3000;
const POTION_HEAL = 0.45;
const POTION_COOLDOWN_MS = 1500;
/** Máximo de objetivos que dan recurso por golpe básico. */
const RESOURCE_TARGET_CAP = 3;

export class Player extends Actor implements SkillCaster {
  readonly hero: HeroData;
  readonly classDef: ClassDefinition;
  build!: Build;
  resource = 0;
  /** Para pruebas automáticas y depuración. */
  readonly debug = { casts: 0, hits: 0, kills: 0, dodges: 0, potions: 0 };

  private cast: Cast | null = null;
  private motion: ActiveMotion | null = null;
  private readonly cooldowns = new Map<string, number>();
  private buffs: Buff[] = [];
  private dodgeCd = 0;
  private dodgeTimer = 0;
  private dodgeDir: Vec2 = { x: 0, y: 0 };
  private invuln = 0;
  private potionCd = 0;
  private sinceCombat = OUT_OF_COMBAT_MS;
  private readonly powerCd = new Map<string, number>();
  private world: GameWorld | null = null;
  private lastHealth = -1;
  private lastResource = -1;
  private lookKey = '';

  constructor(scene: Phaser.Scene, fx: FxManager, spawn: Vec2, hero: HeroData) {
    const build = computeBuild(hero);
    const stats = deriveStats(build.base, build.block);
    const sheet = Player.ensureSheet(scene, hero, build);
    super(scene, fx, spawn, { team: 'player', radius: PLAYER.RADIUS, sheet, stats });
    this.hero = hero;
    this.classDef = CLASSES[hero.classId];
    this.build = build;
    this.lookKey = sheet;
    this.resource = this.classDef.resourceDecay > 0 ? 0 : stats.maxResource;
    this.emitBars(true);
  }

  /** Hoja de sprites según el arma equipada (se regenera al cambiarla). */
  private static ensureSheet(scene: Phaser.Scene, hero: HeroData, build: Build): string {
    const base = LOOKS[hero.classId].spec;
    if (base.rig !== 'humanoid') return hero.classId;
    const weapon = (build.weaponStyle ?? base.look.weapon) as WeaponStyle;
    const offhand: OffhandStyle = build.hasShield ? 'shield' : weapon === 'bow' || weapon === 'staff' ? 'none' : base.look.offhand === 'shield' ? 'none' : base.look.offhand;
    const key = `hero_${hero.classId}_${weapon}_${offhand}`;
    if (!scene.textures.exists(key)) {
      const look: HumanoidLook = { ...base.look, weapon, offhand };
      buildSheet(scene, key, { rig: 'humanoid', look } as Look);
    }
    return key;
  }

  /** Recalcula estadísticas tras cambiar equipo, nivel o árbol. */
  refresh(): void {
    const frac = this.life / this.maxLife;
    this.build = computeBuild(this.hero);
    this.rederive();
    this.life = Math.max(1, Math.round(this.maxLife * frac));
    const key = Player.ensureSheet(this.scene, this.hero, this.build);
    if (key !== this.lookKey) {
      this.lookKey = key;
      this.setSheet(key);
    }
    this.emitBars(true);
  }

  private rederive(): void {
    const block = { ...this.build.block };
    for (const b of this.buffs) addStats(block, b.stats);
    this.stats = deriveStats(this.build.base, block);
    this.life = Math.min(this.life, this.maxLife);
    this.resource = Math.min(this.resource, this.stats.maxResource);
  }

  get isDodging(): boolean {
    return this.dodgeTimer > 0;
  }

  /** Sin colisión con enemigos (esquiva o salto). */
  get isGhost(): boolean {
    return this.dodgeTimer > 0 || !!this.motion?.arc;
  }

  get basicSkillId(): string {
    return this.classDef.basicSkill;
  }

  resolved(id: string): ResolvedSkill {
    return resolveSkill(SKILLS[id], this.build.mods[id] ?? emptyMods(), this.stats);
  }

  /** Estado de un botón de habilidad para la interfaz. */
  slotState(slot: number): { id: string | null; cooldown: number; affordable: boolean } {
    const id = this.hero.loadout[slot] ?? null;
    if (!id) return { id: null, cooldown: 0, affordable: false };
    const s = this.resolved(id);
    const cd = this.cooldowns.get(id) ?? 0;
    return { id, cooldown: s.cooldownMs > 0 ? cd / s.cooldownMs : 0, affordable: this.resource >= s.cost };
  }

  dodgeFraction(): number {
    return this.dodgeCd / PLAYER.DODGE_COOLDOWN_MS;
  }

  potionFraction(): number {
    return this.potionCd / POTION_COOLDOWN_MS;
  }

  // ---------------- SkillCaster ----------------
  source(): DamageSource {
    return { team: 'player', pos: this.pos, stats: this.stats, entity: this };
  }

  weaponRoll(): { min: number; max: number } {
    return { min: this.stats.weaponMin, max: Math.max(this.stats.weaponMin, this.stats.weaponMax) };
  }

  startMotion(m: Motion): void {
    const s = this.cast?.skill;
    this.motion = { ...m, elapsed: 0, speed: m.distance / Math.max(0.05, m.durationMs / 1000), invulnerable: !!s?.invulnerable };
    this.facing = Math.atan2(m.dir.y, m.dir.x);
  }

  teleport(to: Vec2): void {
    this.pos = { ...to };
  }

  addBuff(id: string, stats: StatBlock, durationMs: number): void {
    this.buffs = this.buffs.filter((b) => b.id !== id);
    this.buffs.push({ id, stats, remaining: durationMs });
    this.rederive();
    EventBus.emit(Events.PLAYER_BUFFS, this.buffs.map((b) => ({ id: b.id, remaining: b.remaining })));
  }

  gainResource(n: number): void {
    this.resource = Phaser.Math.Clamp(this.resource + n, 0, this.stats.maxResource);
  }

  // ---------------- Bucle ----------------
  update(dtMs: number, cmd: PlayerCommands, world: GameWorld): void {
    this.world = world;
    this.updateCommon(dtMs, world);
    if (!this.alive) return;
    const dt = dtMs / 1000;
    this.tickTimers(dtMs);
    this.regen(dt);

    if (cmd.potion) this.usePotion();

    if (this.statuses.incapacitated) {
      this.cast = null;
      this.emitBars();
      return;
    }

    if (this.motion) {
      this.updateMotion(dtMs, world);
      this.updateCast(dtMs, world);
      this.emitBars();
      return;
    }

    if (this.dodgeTimer > 0) {
      this.dodgeTimer -= dtMs;
      const speed = this.stats.moveSpeed * PLAYER.DODGE_SPEED_MULT;
      this.moveBy(world.map, this.dodgeDir.x * speed * dt, this.dodgeDir.y * speed * dt);
      if (this.dodgeTimer <= 0) this.body.setAlpha(1);
      this.emitBars();
      return;
    }

    if (cmd.dodge && this.dodgeCd <= 0) {
      this.startDodge(cmd, world);
      this.emitBars();
      return;
    }

    if (!this.cast) {
      let started = false;
      for (let i = 0; i < cmd.skills.length && !started; i++) {
        if (cmd.skills[i]) started = this.tryCast(this.hero.loadout[i] ?? null, world, true);
      }
      if (!started && cmd.attack) this.tryCast(this.basicSkillId, world, false);
    }
    this.updateCast(dtMs, world);

    // Movimiento: libre fuera de acciones; lento o nulo durante ellas.
    const mobile = this.cast?.skill.mobile;
    const castMove = this.cast ? (mobile ? 0.75 : 0) : 1;
    if (cmd.moveAmount > 0.05 && castMove > 0) {
      const speed = this.stats.moveSpeed * this.speedMult * Math.min(1, cmd.moveAmount) * castMove;
      this.moveBy(world.map, cmd.move.x * speed * dt, cmd.move.y * speed * dt);
      if (!this.cast) this.facing = Math.atan2(cmd.move.y, cmd.move.x);
    }
    this.emitBars();
  }

  private tickTimers(dtMs: number): void {
    for (const [k, v] of this.cooldowns) {
      if (v <= dtMs) this.cooldowns.delete(k);
      else this.cooldowns.set(k, v - dtMs);
    }
    for (const [k, v] of this.powerCd) this.powerCd.set(k, Math.max(0, v - dtMs));
    this.dodgeCd = Math.max(0, this.dodgeCd - dtMs);
    this.potionCd = Math.max(0, this.potionCd - dtMs);
    this.invuln = Math.max(0, this.invuln - dtMs);
    this.sinceCombat += dtMs;
    if (this.buffs.length) {
      let changed = false;
      for (const b of this.buffs) b.remaining -= dtMs;
      const before = this.buffs.length;
      this.buffs = this.buffs.filter((b) => b.remaining > 0);
      changed = before !== this.buffs.length;
      if (changed) {
        this.rederive();
        EventBus.emit(Events.PLAYER_BUFFS, this.buffs.map((b) => ({ id: b.id, remaining: b.remaining })));
      }
    }
  }

  private regen(dt: number): void {
    if (this.stats.lifeRegen > 0 && this.life < this.maxLife) this.life = Math.min(this.maxLife, this.life + this.stats.lifeRegen * dt);
    if (this.stats.resourceRegen > 0) this.gainResource(this.stats.resourceRegen * dt);
    if (this.classDef.resourceDecay > 0 && this.sinceCombat > OUT_OF_COMBAT_MS && this.resource > 0) {
      this.gainResource(-this.classDef.resourceDecay * dt);
    }
  }

  /** Punto y ángulo de apuntado automático (pensado para pantalla táctil). */
  private aimFor(s: ResolvedSkill, world: GameWorld): Aim {
    const melee = s.kind === 'melee' || s.kind === 'spin' || s.kind === 'nova';
    const range = melee ? PLAYER.AUTO_AIM_RANGE : Math.min(s.range ?? 8, 9);
    const target = world.combat.nearest(opponents(world, 'player'), this.pos, range + 0.5);
    if (target) {
      const angle = Math.atan2(target.pos.y - this.pos.y, target.pos.x - this.pos.x);
      return { angle, point: { ...target.pos } };
    }
    const d = s.kind === 'leap' || s.kind === 'ground' ? (s.range ?? 5) * 0.6 : 3;
    return { angle: this.facing, point: { x: this.pos.x + Math.cos(this.facing) * d, y: this.pos.y + Math.sin(this.facing) * d } };
  }

  private tryCast(id: string | null, world: GameWorld, fromButton: boolean): boolean {
    if (!id) {
      if (fromButton) EventBus.emit(Events.UI_TOAST, 'Hueco vacío: asigna una habilidad en el árbol');
      return false;
    }
    const s = this.resolved(id);
    if ((this.cooldowns.get(id) ?? 0) > 0) return false;
    if (this.resource < s.cost) {
      if (fromButton && !this.cooldowns.has('__nores')) {
        EventBus.emit(Events.UI_TOAST, `${this.classDef.resourceName} insuficiente`);
        this.cooldowns.set('__nores', 900);
      }
      return false;
    }
    const aim = this.aimFor(s, world);
    this.facing = aim.angle;
    this.gainResource(-s.cost);
    const duration = s.castMs / this.stats.attackSpeed;
    // El ataque básico se repite al ritmo de la animación.
    this.cooldowns.set(id, s.basic ? duration : s.cooldownMs);
    this.cast = { skill: s, elapsed: 0, duration, hitAtMs: s.hitAt * duration, fired: false, aim, ticksDone: 0, hits: 0 };
    this.playAction(s.anim, duration);
    this.debug.casts++;
    this.triggerPowers('cast', this.pos);
    EventBus.emit(Events.SKILL_CAST, { id, classId: this.hero.classId, type: s.type, kind: s.kind });
    return true;
  }

  private updateCast(dtMs: number, world: GameWorld): void {
    const c = this.cast;
    if (!c) return;
    c.elapsed += dtMs;
    const s = c.skill;
    if (s.ticks) {
      // Torbellino: golpes periódicos durante toda la acción.
      const interval = s.ticks.intervalMs / this.stats.attackSpeed;
      while (c.ticksDone < s.ticks.count && c.elapsed >= c.ticksDone * interval) {
        c.hits += executeSkill(this, s, world, c.aim, c.ticksDone);
        c.ticksDone++;
      }
    } else if (!c.fired && c.elapsed >= c.hitAtMs) {
      c.fired = true;
      // Reapunta en el instante del golpe: el objetivo pudo moverse.
      const aim = s.kind === 'dash' || s.kind === 'leap' || s.kind === 'blink' ? c.aim : this.aimFor(s, world);
      c.aim = aim;
      c.hits += executeSkill(this, s, world, aim);
    }
    if (c.elapsed >= c.duration && !this.motion) this.cast = null;
  }

  private updateMotion(dtMs: number, world: GameWorld): void {
    const m = this.motion!;
    m.elapsed += dtMs;
    const step = Math.min(m.speed * (dtMs / 1000), Math.max(0, m.distance));
    m.distance -= step;
    const before = { ...this.pos };
    this.moveBy(world.map, m.dir.x * step, m.dir.y * step);
    const blocked = Math.hypot(this.pos.x - before.x, this.pos.y - before.y) < step * 0.3;
    if (m.invulnerable) this.invuln = Math.max(this.invuln, 60);
    if (m.hitRadius && m.onHit) {
      for (const f of opponents(world, 'player')) {
        if (f.alive && distance(f.pos, this.pos) <= m.hitRadius + f.radius) m.onHit(f.id);
      }
    }
    if (m.arc) this.body.y = -Math.sin(Math.min(1, m.elapsed / m.durationMs) * Math.PI) * 18;
    if (m.distance <= 0.001 || m.elapsed >= m.durationMs * 1.5 || (blocked && !m.arc)) {
      this.body.y = 0;
      this.motion = null;
      m.onEnd?.();
    }
  }

  private startDodge(cmd: PlayerCommands, world: GameWorld): void {
    this.cast = null;
    this.cancelAction();
    const dir = cmd.moveAmount > 0.05 ? cmd.move : { x: Math.cos(this.facing), y: Math.sin(this.facing) };
    this.dodgeDir = { ...dir };
    this.facing = Math.atan2(dir.y, dir.x);
    this.dodgeTimer = PLAYER.DODGE_DURATION_MS;
    this.dodgeCd = PLAYER.DODGE_COOLDOWN_MS;
    this.invuln = PLAYER.DODGE_DURATION_MS + 40;
    this.debug.dodges++;
    this.body.setAlpha(0.6);
    this.scene.tweens.add({
      targets: this.body,
      angle: { from: 0, to: this.screenFacing().x >= 0 ? 360 : -360 },
      duration: PLAYER.DODGE_DURATION_MS,
      onComplete: () => this.body.setAngle(0),
    });
    world.fx.puff(this.pos, 'physical');
    this.triggerPowers('dodge', this.pos);
    EventBus.emit(Events.PLAYER_DODGE);
  }

  usePotion(): void {
    if (this.potionCd > 0 || !this.alive) return;
    if (this.hero.potions <= 0) {
      EventBus.emit(Events.UI_TOAST, 'No te quedan pociones');
      this.potionCd = 600;
      return;
    }
    if (this.life >= this.maxLife) return;
    this.hero.potions--;
    this.potionCd = POTION_COOLDOWN_MS;
    this.debug.potions++;
    this.heal(this.maxLife * POTION_HEAL);
    this.statuses.clear();
    this.fx.sparksAt(this.pos, 14, 'poison');
    EventBus.emit(Events.PLAYER_POTIONS, { count: this.hero.potions, max: MAX_POTIONS });
  }

  addPotion(n = 1): boolean {
    if (this.hero.potions >= MAX_POTIONS) return false;
    this.hero.potions = Math.min(MAX_POTIONS, this.hero.potions + n);
    EventBus.emit(Events.PLAYER_POTIONS, { count: this.hero.potions, max: MAX_POTIONS });
    return true;
  }

  // ---------------- Combate ----------------
  onDamageDealt(amount: number, target: Combatant, opts: { skillId?: string }, crit: boolean): void {
    this.sinceCombat = 0;
    this.debug.hits++;
    if (opts.skillId === 'power') return;
    if (opts.skillId === this.basicSkillId && this.cast && this.cast.hits < RESOURCE_TARGET_CAP) {
      this.gainResource(this.classDef.resourceOnHit);
    }
    if (this.cast) this.cast.hits++;
    if (this.stats.lifeOnHit > 0) this.heal(this.stats.lifeOnHit, false);
    this.triggerPowers('hit', target.pos, target);
    if (crit) {
      this.triggerPowers('crit', target.pos, target);
      this.fx.shake(0.004, 90);
    }
    void amount;
  }

  onKill(target: Combatant): void {
    this.debug.kills++;
    if (this.stats.lifeOnKill > 0) this.heal(this.stats.lifeOnKill, false);
    this.triggerPowers('kill', target.pos);
  }

  private triggerPowers(on: PowerTriggerOn, at: Vec2, target?: Combatant): void {
    const world = this.world;
    if (!world) return;
    for (const p of this.build.powers) {
      const t = p.trigger;
      if (!t || t.on !== on) continue;
      if ((this.powerCd.get(p.id) ?? 0) > 0 || !world.rng.chance(t.chance)) continue;
      this.powerCd.set(p.id, t.cooldownMs);
      this.firePower(p, at, world, target);
    }
  }

  private firePower(p: PowerDef, at: Vec2, world: GameWorld, target?: Combatant): void {
    const e = p.trigger!.effect;
    const w = this.weaponRoll();
    const src = this.source();
    switch (e.kind) {
      case 'nova':
        world.fx.explosion(at, e.radius, e.type);
        for (const t of world.combat.inCircle(opponents(world, 'player'), at, e.radius)) {
          world.combat.hit(src, t, { ...w, type: e.type, mult: e.mult, skillId: 'power', status: e.type === 'cold' ? { id: 'chill', chance: 1 } : undefined });
        }
        break;
      case 'bolts':
        for (let i = 0; i < e.count; i++) {
          world.projectiles.fire(src, this.pos, (Math.PI * 2 * i) / e.count, {
            texture: e.texture, speed: e.speed, radius: 0.25, range: 6, hit: { ...w, type: e.type, mult: e.mult, skillId: 'power' },
          });
        }
        break;
      case 'chain': {
        const ang = target ? Math.atan2(target.pos.y - this.pos.y, target.pos.x - this.pos.x) : this.facing;
        world.projectiles.fire(src, this.pos, ang, {
          texture: 'proj_lightning', speed: 20, radius: 0.3, range: 9, hit: { ...w, type: e.type, mult: e.mult, skillId: 'power' }, chain: { count: e.jumps, range: 4 },
        });
        break;
      }
      case 'zone':
        world.ground.zone(src, at, { radius: e.radius, durationMs: e.durationMs, tickMs: 500, hit: { ...w, type: e.type, mult: e.mult, skillId: 'power' } });
        break;
      case 'heal':
        this.heal(this.maxLife * e.pct);
        break;
      case 'resource':
        this.gainResource(e.amount);
        break;
      case 'buff':
        this.addBuff(p.id, e.stats, e.durationMs);
        break;
    }
  }

  protected canBeDamaged(_d: IncomingDamage): boolean {
    return this.invuln <= 0;
  }

  protected showDamage(d: IncomingDamage): void {
    this.fx.damageNumber(this.pos, d.amount, d.dot ? 'dot' : 'player', d.type);
  }

  protected onDamaged(d: IncomingDamage): void {
    this.sinceCombat = 0;
    if (!d.dot) {
      this.fx.shake(d.crit ? 0.008 : 0.004, 120);
      this.triggerPowers('hurt', this.pos);
      EventBus.emit(Events.PLAYER_HURT, { amount: d.amount });
    }
    this.emitBars(true);
  }

  protected onHealed(): void {
    this.emitBars();
  }

  protected die(d: IncomingDamage): void {
    super.die(d);
    this.cast = null;
    this.motion = null;
    this.body.y = 0;
    this.emitBars(true);
    EventBus.emit(Events.PLAYER_DIED);
  }

  /** Revive con vida completa (al volver al campamento). */
  revive(at: Vec2): void {
    this.alive = true;
    this.pos = { ...at };
    this.life = this.maxLife;
    this.resource = this.classDef.resourceDecay > 0 ? 0 : this.stats.maxResource;
    this.statuses.clear();
    this.cooldowns.clear();
    this.buffs = [];
    this.rederive();
    this.cancelAction();
    this.view.setAlpha(1);
    this.emitBars(true);
  }

  protected customTint(): number | null {
    return this.invuln > 0 && this.dodgeTimer <= 0 && !this.motion ? 0xfff0c0 : null;
  }

  emitBars(force = false): void {
    const h = Math.round(this.life);
    const r = Math.round(this.resource);
    if (force || h !== this.lastHealth) {
      this.lastHealth = h;
      EventBus.emit(Events.PLAYER_HEALTH, { current: this.life, max: this.maxLife });
    }
    if (force || r !== this.lastResource) {
      this.lastResource = r;
      EventBus.emit(Events.PLAYER_RESOURCE, { current: this.resource, max: this.stats.maxResource });
    }
  }
}
