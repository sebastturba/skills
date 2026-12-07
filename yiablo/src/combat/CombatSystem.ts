import { distance, type Vec2 } from '../core/Iso';
import type { Rng } from '../core/Rng';
import type { DamageType } from '../core/types';
import type { FxManager } from '../fx/FxManager';
import type { Combatant, DamageSource } from './Combatant';
import { inArc, resolveDot, resolveHit, rollAmount } from './Damage';
import { STATUS_BY_TYPE, type StatusId } from './Status';

export interface HitOptions {
  min: number;
  max: number;
  type: DamageType;
  /** Multiplicador adicional (habilidad, afijos…). */
  mult?: number;
  knockback?: number;
  heavy?: boolean;
  /** Estado forzado con su probabilidad (además del propio del elemento). */
  status?: { id: StatusId; chance: number };
  /** No se puede esquivar ni bloquear (explosiones de área grandes). */
  unavoidable?: boolean;
  /** Habilidad que causa el golpe (para generar recurso con el ataque básico). */
  skillId?: string;
}

/**
 * Aplica daño entre combatientes: tirada, crítico, esquiva, bloqueo,
 * mitigación, estados, robo de vida, espinas y efectos visuales.
 */
export class CombatSystem {
  constructor(
    private readonly rng: Rng,
    private readonly fx: FxManager,
  ) {}

  hit(source: DamageSource, target: Combatant, o: HitOptions): number {
    if (!target.alive) return 0;
    const s = source.stats;
    const mult = (o.mult ?? 1) * s.dmgMult[o.type];
    const roll = rollAmount(o.min, o.max, mult, s.critChance, s.critMulti, o.type, this.rng);
    const res = resolveHit(roll, { armor: target.stats.armor, res: target.stats.res, dodge: target.stats.dodge, block: target.stats.block }, target.statuses.damageTakenMult, this.rng, !o.unavoidable);
    if (res.dodged) {
      target.onDodged();
      return 0;
    }
    target.receiveDamage({
      amount: res.amount,
      type: o.type,
      crit: res.crit,
      from: source.pos,
      knockback: o.knockback ?? 0,
      heavy: !!o.heavy || res.crit,
      dot: false,
      blocked: res.blocked,
      source: source.entity,
    });

    // Estados: el propio del elemento y el forzado por la habilidad.
    const elemental = STATUS_BY_TYPE[o.type];
    if (elemental && this.rng.chance(elemental.chance + s.statusChance)) {
      target.statuses.apply(elemental.id, res.amount, s.statusDuration);
    }
    if (o.status && this.rng.chance(o.status.chance + s.statusChance)) {
      target.statuses.apply(o.status.id, res.amount, s.statusDuration);
    }

    const owner = source.entity;
    if (owner && owner.alive) {
      owner.onDamageDealt?.(res.amount, target, o, res.crit);
      if (!target.alive) owner.onKill?.(target);
      // Espinas: el objetivo devuelve daño físico al atacante cuerpo a cuerpo.
      if (target.stats.thorns > 0 && distance(owner.pos, target.pos) < 2.5) {
        owner.receiveDamage({
          amount: Math.round(target.stats.thorns),
          type: 'physical',
          crit: false,
          from: target.pos,
          knockback: 0,
          heavy: false,
          dot: false,
          blocked: false,
        });
      }
    }
    this.fx.impact(target.pos, o.type, res.crit);
    return res.amount;
  }

  /** Aplica daño por estado ya acumulado (lo llama el propio objetivo). */
  dot(target: Combatant, amount: number, type: DamageType): void {
    const final = resolveDot(amount, type, target.stats, target.statuses.damageTakenMult);
    if (final <= 0) return;
    target.receiveDamage({ amount: final, type, crit: false, from: target.pos, knockback: 0, heavy: false, dot: true, blocked: false });
  }

  inCircle(targets: ReadonlyArray<Combatant>, center: Vec2, radius: number): Combatant[] {
    return targets.filter((t) => t.alive && distance(t.pos, center) <= radius + t.radius);
  }

  inArc(targets: ReadonlyArray<Combatant>, origin: Vec2, facing: number, arcRad: number, range: number): Combatant[] {
    return targets.filter((t) => t.alive && inArc(origin.x, origin.y, facing, arcRad, range, t.pos.x, t.pos.y, t.radius));
  }

  nearest(targets: ReadonlyArray<Combatant>, from: Vec2, maxRange: number, exclude?: Set<number>): Combatant | null {
    let best: Combatant | null = null;
    let bestD = maxRange;
    for (const t of targets) {
      if (!t.alive || exclude?.has(t.id)) continue;
      const d = distance(t.pos, from);
      if (d < bestD) {
        bestD = d;
        best = t;
      }
    }
    return best;
  }
}
