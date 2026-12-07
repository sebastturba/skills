import type { DamageRoll, HitResult, Resistances } from '../core/types';
import type { Rng } from '../core/Rng';

/** Reducción máxima por armadura o resistencia. */
export const MAX_MITIGATION = 0.75;
/** Constante de la curva de armadura: con ARMOR_K de armadura se mitiga el 50 %. */
export const ARMOR_K = 100;

export interface RollOptions {
  /** Multiplicador por atributos/bonos (1 = sin bono). */
  multiplier: number;
  critChance: number;
  critMultiplier: number;
}

export function rollHit(roll: DamageRoll, opts: RollOptions, rng: Rng): HitResult {
  const base = rng.range(roll.min, roll.max) * opts.multiplier;
  const crit = rng.chance(opts.critChance);
  const amount = crit ? base * opts.critMultiplier : base;
  return { amount, crit, type: roll.type };
}

/** Aplica armadura (físico) o resistencia (elemental) y redondea. Mínimo 1. */
export function mitigate(hit: HitResult, armor: number, resistances: Resistances): number {
  let reduction: number;
  if (hit.type === 'physical') {
    reduction = armor / (armor + ARMOR_K);
  } else {
    reduction = resistances[hit.type] ?? 0;
  }
  reduction = Math.min(MAX_MITIGATION, Math.max(-1, reduction));
  return Math.max(1, Math.round(hit.amount * (1 - reduction)));
}

/** ¿Está el objetivo dentro de un arco frontal? Ángulos en radianes. */
export function inArc(
  fromX: number,
  fromY: number,
  facing: number,
  arcRad: number,
  range: number,
  toX: number,
  toY: number,
  targetRadius: number,
): boolean {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const dist = Math.hypot(dx, dy);
  if (dist > range + targetRadius) return false;
  if (dist < 1e-4) return true;
  const angle = Math.atan2(dy, dx);
  let diff = angle - facing;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  return Math.abs(diff) <= arcRad / 2;
}
