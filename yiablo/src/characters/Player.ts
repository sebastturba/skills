import Phaser from 'phaser';
import { PLAYER } from '../core/Constants';
import { EventBus, Events } from '../core/EventBus';
import { distance, type Vec2 } from '../core/Iso';
import type { Attributes, ClassDefinition, SkillDefinition } from '../core/types';
import { computeStats, damageMultiplier } from '../classes/Stats';
import type { Combatant } from '../combat/Combatant';
import type { CombatSystem } from '../combat/CombatSystem';
import type { RollOptions } from '../combat/Damage';
import type { FxManager } from '../fx/FxManager';
import { executeSkill } from '../skills/SkillExecutor';
import { SKILLS } from '../data/skills';
import type { TileMap } from '../world/TileMap';
import { Actor } from './Actor';

/** Órdenes del jugador ya traducidas a coordenadas de mundo. */
export interface PlayerCommands {
  move: Vec2;
  /** 0..1: inclinación del joystick. */
  moveAmount: number;
  attack: boolean;
  dodge: boolean;
  skills: readonly boolean[];
}

export interface PlayerWorld {
  map: TileMap;
  combat: CombatSystem;
  fx: FxManager;
  enemies: ReadonlyArray<Combatant>;
}

interface PendingAction {
  delayMs: number;
  run: () => void;
}

/** Ms sin golpear tras los que la furia empieza a decaer. */
const OUT_OF_COMBAT_MS = 3000;

export class Player extends Actor implements Combatant {
  readonly classDef: ClassDefinition;
  attributes: Attributes;
  resource = 0;
  readonly skillDefs: (SkillDefinition | null)[];

  private attackCd = 0;
  private dodgeCd = 0;
  private readonly skillCd: number[] = [0, 0, 0, 0];
  private dodgeTimer = 0;
  private dodgeDir: Vec2 = { x: 0, y: 0 };
  private invulnTimer = 0;
  private sinceLastHitMs = OUT_OF_COMBAT_MS;
  private pending: PendingAction[] = [];
  /** Contadores para depuración y pruebas automáticas. */
  readonly debugCounters = { attacks: 0, hits: 0 };

  constructor(
    scene: Phaser.Scene,
    spawn: Vec2,
    classDef: ClassDefinition,
    private readonly fx: FxManager,
  ) {
    super(scene, spawn, computeStats(classDef, classDef.baseAttributes), PLAYER.RADIUS, 'player_warrior_front');
    this.classDef = classDef;
    this.attributes = { ...classDef.baseAttributes };
    this.skillDefs = classDef.skills.map((id) => (id ? SKILLS[id] ?? null : null));
  }

  get isDodging(): boolean {
    return this.dodgeTimer > 0;
  }

  rollOptions(scaling = 1): RollOptions {
    return {
      multiplier: 1 + (damageMultiplier(this.classDef, this.attributes) - 1) * scaling,
      critChance: this.stats.critChance,
      critMultiplier: this.stats.critMultiplier,
    };
  }

  /** Fracción de cooldown restante por acción (para la interfaz). */
  cooldownFractions(): Record<string, number> {
    const out: Record<string, number> = {
      attack: this.attackCd / this.classDef.basicAttack.cooldownMs,
      dodge: this.dodgeCd / PLAYER.DODGE_COOLDOWN_MS,
    };
    this.skillDefs.forEach((def, i) => {
      out[`skill${i}`] = def ? this.skillCd[i] / def.cooldownMs : 0;
    });
    return out;
  }

  update(dtMs: number, cmd: PlayerCommands, world: PlayerWorld): void {
    if (!this.alive) return;
    const dt = dtMs / 1000;

    this.attackCd = Math.max(0, this.attackCd - dtMs);
    this.dodgeCd = Math.max(0, this.dodgeCd - dtMs);
    for (let i = 0; i < this.skillCd.length; i++) this.skillCd[i] = Math.max(0, this.skillCd[i] - dtMs);
    this.invulnTimer = Math.max(0, this.invulnTimer - dtMs);
    this.sinceLastHitMs += dtMs;
    this.updateFlash(dtMs);
    this.runPending(dtMs);

    if (this.sinceLastHitMs > OUT_OF_COMBAT_MS && this.resource > 0) {
      this.setResource(this.resource - this.classDef.resourceDecayPerSec * dt);
    }

    // Esquiva: tiene prioridad y bloquea el resto de acciones.
    if (this.dodgeTimer > 0) {
      this.dodgeTimer -= dtMs;
      const speed = this.stats.moveSpeed * PLAYER.DODGE_SPEED_MULT;
      this.moveBy(world.map, this.dodgeDir.x * speed * dt, this.dodgeDir.y * speed * dt);
      if (this.dodgeTimer <= 0) this.body.setAlpha(1);
      return;
    }

    if (cmd.dodge && this.dodgeCd <= 0) {
      this.startDodge(cmd);
      return;
    }

    for (let i = 0; i < cmd.skills.length; i++) {
      if (cmd.skills[i]) this.tryCastSkill(i, world);
    }

    if (cmd.attack && this.attackCd <= 0) this.basicAttack(world);

    // Mientras ataca se mueve más lento: da peso a los golpes.
    const attacking = this.attackCd > this.classDef.basicAttack.cooldownMs * 0.45;
    if (cmd.moveAmount > 0.05) {
      const speed = this.stats.moveSpeed * Math.min(1, cmd.moveAmount) * (attacking ? 0.35 : 1);
      this.moveBy(world.map, cmd.move.x * speed * dt, cmd.move.y * speed * dt);
      if (!attacking) this.facing = Math.atan2(cmd.move.y, cmd.move.x);
    }
    this.updateKnockback(world.map, dt);
    this.updateTexture();
  }

  private startDodge(cmd: PlayerCommands): void {
    const dir = cmd.moveAmount > 0.05 ? cmd.move : { x: Math.cos(this.facing), y: Math.sin(this.facing) };
    this.dodgeDir = { ...dir };
    this.facing = Math.atan2(dir.y, dir.x);
    this.dodgeTimer = PLAYER.DODGE_DURATION_MS;
    this.dodgeCd = PLAYER.DODGE_COOLDOWN_MS;
    this.invulnTimer = PLAYER.DODGE_DURATION_MS;
    this.body.setAlpha(0.6);
    this.scene.tweens.add({
      targets: this.body,
      angle: { from: 0, to: this.screenFacing().x >= 0 ? 360 : -360 },
      duration: PLAYER.DODGE_DURATION_MS,
      onComplete: () => this.body.setAngle(0),
    });
  }

  private nearestEnemy(enemies: ReadonlyArray<Combatant>, range: number): Combatant | null {
    let best: Combatant | null = null;
    let bestD = range;
    for (const e of enemies) {
      if (!e.alive) continue;
      const d = distance(this.pos, e.pos);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  private faceTarget(enemies: ReadonlyArray<Combatant>, range: number): void {
    const target = this.nearestEnemy(enemies, range);
    if (target) this.facing = Math.atan2(target.pos.y - this.pos.y, target.pos.x - this.pos.x);
    this.updateTexture();
  }

  private basicAttack(world: PlayerWorld): void {
    const atk = this.classDef.basicAttack;
    this.attackCd = atk.cooldownMs;
    this.debugCounters.attacks++;
    this.faceTarget(world.enemies, PLAYER.AUTO_AIM_RANGE);
    const facing = this.facing;
    this.swingAnimation();
    this.schedule(atk.hitDelayMs, () => {
      if (!this.alive) return;
      world.fx.slash(this.pos, facing, atk.range);
      const report = world.combat.attack(
        { origin: this.pos, damage: atk.damage, roll: this.rollOptions(), knockback: atk.knockback },
        { kind: 'arc', facing, arcRad: Phaser.Math.DegToRad(atk.arcDegrees), range: atk.range },
        world.enemies,
      );
      this.onHits(report.targetsHit, report.anyCrit, world.fx);
    });
  }

  private tryCastSkill(slot: number, world: PlayerWorld): void {
    const def = this.skillDefs[slot];
    if (!def) {
      EventBus.emit(Events.UI_TOAST, 'Espacio vacío: desbloquea habilidades en el árbol (Fase 4)');
      return;
    }
    if (this.skillCd[slot] > 0) return;
    if (this.resource < def.cost) {
      EventBus.emit(Events.UI_TOAST, `${this.classDef.resourceName} insuficiente`);
      return;
    }
    this.setResource(this.resource - def.cost);
    this.skillCd[slot] = def.cooldownMs;
    this.attackCd = Math.max(this.attackCd, def.hitDelayMs + 120);
    this.scene.tweens.add({
      targets: this.body,
      y: { from: -12, to: 0 },
      duration: def.hitDelayMs,
      ease: 'Quad.easeIn',
    });
    this.schedule(def.hitDelayMs, () => {
      if (!this.alive) return;
      const report = executeSkill(this, def, world);
      // Las habilidades no generan recurso: evita bucles infinitos.
      if (report.targetsHit > 0) this.sinceLastHitMs = 0;
    });
  }

  private onHits(targets: number, crit: boolean, fx: FxManager): void {
    if (targets === 0) return;
    this.debugCounters.hits += targets;
    this.sinceLastHitMs = 0;
    this.setResource(this.resource + this.classDef.resourceOnHit * Math.min(targets, 3));
    fx.shake(crit ? 0.006 : 0.0025, crit ? 120 : 70);
  }

  private swingAnimation(): void {
    const dir = this.screenFacing();
    const len = Math.hypot(dir.x, dir.y) || 1;
    const sign = dir.x >= 0 ? 1 : -1;
    this.scene.tweens.add({
      targets: this.body,
      x: { from: 0, to: (dir.x / len) * 5 },
      angle: { from: -8 * sign, to: 12 * sign },
      duration: 110,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.body.x = 0;
        this.body.angle = 0;
      },
    });
  }

  takeHit(amount: number, crit: boolean, from: Vec2, knockback: number): void {
    if (!this.alive || this.invulnTimer > 0) return;
    this.health = Math.max(0, this.health - amount);
    this.invulnTimer = PLAYER.INVULN_AFTER_HIT_MS;
    this.flash();
    this.fx.damageNumber(this.pos, amount, 'player');
    const dx = this.pos.x - from.x;
    const dy = this.pos.y - from.y;
    const d = Math.hypot(dx, dy) || 1;
    this.applyKnockback(dx / d, dy / d, knockback);
    EventBus.emit(Events.PLAYER_HEALTH, { current: this.health, max: this.maxHealth });
    this.scene.cameras.main.shake(140, crit ? 0.01 : 0.005);
    if (this.health <= 0) this.die();
  }

  private die(): void {
    this.alive = false;
    this.pending = [];
    this.body.setTint(0x884444);
    this.scene.tweens.add({ targets: this.body, angle: this.screenFacing().x >= 0 ? 90 : -90, y: -4, duration: 500 });
    EventBus.emit(Events.PLAYER_DIED);
  }

  private setResource(value: number): void {
    const prev = Math.round(this.resource);
    this.resource = Phaser.Math.Clamp(value, 0, this.classDef.resourceMax);
    if (Math.round(this.resource) !== prev) {
      EventBus.emit(Events.PLAYER_RESOURCE, { current: this.resource, max: this.classDef.resourceMax });
    }
  }

  private schedule(delayMs: number, run: () => void): void {
    this.pending.push({ delayMs, run });
  }

  private runPending(dtMs: number): void {
    if (this.pending.length === 0) return;
    const due: PendingAction[] = [];
    this.pending = this.pending.filter((p) => {
      p.delayMs -= dtMs;
      if (p.delayMs <= 0) {
        due.push(p);
        return false;
      }
      return true;
    });
    for (const p of due) p.run();
  }

  /** Vista trasera cuando mira hacia "arriba" en pantalla. */
  private updateTexture(): void {
    const key = this.screenFacing().y < -0.1 ? 'player_warrior_back' : 'player_warrior_front';
    if (this.body.texture.key !== key) this.body.setTexture(key);
  }
}
