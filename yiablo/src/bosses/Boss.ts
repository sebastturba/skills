import type Phaser from 'phaser';
import { EventBus, Events } from '../core/EventBus';
import type { Vec2 } from '../core/Iso';
import type { IncomingDamage } from '../combat/Combatant';
import { Enemy, type EnemyContext, type EnemySpawnOptions } from '../enemies/Enemy';
import { setAttacks } from '../enemies/EnemyBrain';
import type { BossDefinition, BossPhase } from '../enemies/types';
import type { FxManager } from '../fx/FxManager';
import type { GameWorld } from '../world/GameWorld';

export interface BossStatePayload {
  name: string;
  title: string;
  life: number;
  maxLife: number;
  phase: number;
  phaseName: string;
}

/** Pausa al cambiar de fase: el jefe ruge y es invulnerable un instante. */
const PHASE_TRANSITION_MS = 1300;

/**
 * Jefe: un monstruo con barra de vida propia en la interfaz y fases que
 * cambian su repertorio, invocan esbirros y aceleran el combate.
 */
export class Boss extends Enemy {
  readonly bossDef: BossDefinition;
  phaseIndex = 0;
  engaged = false;
  private transition = 0;

  constructor(scene: Phaser.Scene, fx: FxManager, spawn: Vec2, def: BossDefinition, opts: Omit<EnemySpawnOptions, 'rank'>, random: () => number) {
    super(scene, fx, spawn, def, { ...opts, rank: 'boss' }, random);
    this.bossDef = def;
    this.applyPhase(def.phases[0], false);
  }

  get phase(): BossPhase {
    return this.bossDef.phases[this.phaseIndex];
  }

  private applyPhase(p: BossPhase, announce: boolean): void {
    this.params = { ...this.params, attacks: p.attacks };
    setAttacks(this.brain, p.attacks);
    this.phaseSpeed = p.speedMult ?? 1;
    if (announce) {
      this.transition = PHASE_TRANSITION_MS;
      this.cancelAction();
      this.playAction('cast', PHASE_TRANSITION_MS * 0.8);
      if (p.shout) this.fx.label(this.pos, p.shout, '#ff9a5a', 13, 50, 2200);
      this.fx.shake(0.012, 400);
    }
  }

  state(): BossStatePayload {
    return {
      name: this.bossDef.name,
      title: this.bossDef.title,
      life: this.life,
      maxLife: this.maxLife,
      phase: this.phaseIndex,
      phaseName: this.phase.name,
    };
  }

  update(dtMs: number, world: GameWorld, ctx: EnemyContext): void {
    if (!this.alive) return;
    if (!this.engaged && this.brain.state !== 'idle') {
      this.engaged = true;
      EventBus.emit(Events.BOSS_ENGAGED, this.state());
    }
    if (this.transition > 0) {
      this.transition -= dtMs;
      this.updateCommon(dtMs, world);
      return;
    }
    // ¿Toca cambiar de fase?
    const next = this.bossDef.phases[this.phaseIndex + 1];
    if (next && this.life / this.maxLife <= next.at) {
      this.phaseIndex++;
      this.applyPhase(next, true);
      if (next.summon) ctx.summon(next.summon.minion, next.summon.count, this.pos, this);
      EventBus.emit(Events.BOSS_HEALTH, this.state());
      return;
    }
    super.update(dtMs, world, ctx);
  }

  protected canBeDamaged(_d: IncomingDamage): boolean {
    return this.transition <= 0;
  }

  protected customTint(): number | null {
    if (this.transition > 0) return Math.sin(this.transition / 60) > 0 ? 0xffd0a0 : 0xffffff;
    return super.customTint();
  }

  protected onDamaged(d: IncomingDamage): void {
    super.onDamaged(d);
    EventBus.emit(Events.BOSS_HEALTH, this.state());
  }

  protected die(d: IncomingDamage): void {
    super.die(d);
    EventBus.emit(Events.BOSS_DEFEATED, this.state());
  }
}
