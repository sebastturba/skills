import type { Vec2 } from '../core/Iso';
import type { Rng } from '../core/Rng';
import type { DamageRoll } from '../core/types';
import type { FxManager } from '../fx/FxManager';
import type { Combatant } from './Combatant';
import { inArc, mitigate, rollHit, type RollOptions } from './Damage';

export interface AttackSpec {
  origin: Vec2;
  damage: DamageRoll;
  roll: RollOptions;
  knockback: number;
}

export interface ArcShape {
  kind: 'arc';
  facing: number;
  arcRad: number;
  range: number;
}

export interface CircleShape {
  kind: 'circle';
  radius: number;
}

export interface HitReport {
  targetsHit: number;
  totalDamage: number;
  anyCrit: boolean;
}

/**
 * Resuelve ataques contra un conjunto de objetivos: selección por forma,
 * tirada, mitigación, aplicación y efectos. Sin estado propio.
 */
export class CombatSystem {
  constructor(
    private readonly rng: Rng,
    private readonly fx: FxManager,
  ) {}

  attack(spec: AttackSpec, shape: ArcShape | CircleShape, targets: ReadonlyArray<Combatant>): HitReport {
    const report: HitReport = { targetsHit: 0, totalDamage: 0, anyCrit: false };
    for (const t of targets) {
      if (!t.alive) continue;
      const hit =
        shape.kind === 'arc'
          ? inArc(spec.origin.x, spec.origin.y, shape.facing, shape.arcRad, shape.range, t.pos.x, t.pos.y, t.radius)
          : Math.hypot(t.pos.x - spec.origin.x, t.pos.y - spec.origin.y) <= shape.radius + t.radius;
      if (!hit) continue;
      const amount = this.strike(spec, t);
      report.targetsHit++;
      report.totalDamage += amount.amount;
      report.anyCrit ||= amount.crit;
    }
    return report;
  }

  /** Un golpe contra un único objetivo. Devuelve el daño final. */
  strike(spec: AttackSpec, target: Combatant): { amount: number; crit: boolean } {
    const raw = rollHit(spec.damage, spec.roll, this.rng);
    const amount = mitigate(raw, target.stats.armor, target.stats.resistances);
    target.takeHit(amount, raw.crit, spec.origin, spec.knockback);
    this.fx.sparksAt(target.pos, raw.crit ? 14 : 7);
    return { amount, crit: raw.crit };
  }
}
