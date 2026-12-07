import type { DamageType, ElementalType } from '../core/types';
import type { Rng } from '../core/Rng';
import { BLOCK_REDUCTION, CAPS } from '../stats/Derived';

/** Constante de la curva de armadura: con ARMOR_K de armadura se mitiga el 50 %. */
export const ARMOR_K = 100;
export const MAX_MITIGATION = 0.75;

export interface Defense {
  armor: number;
  res: Record<ElementalType, number>;
  dodge: number;
  block: number;
}

export interface HitRoll {
  amount: number;
  crit: boolean;
  type: DamageType;
}

export interface Resolved {
  amount: number;
  crit: boolean;
  dodged: boolean;
  blocked: boolean;
}

export function rollAmount(min: number, max: number, mult: number, critChance: number, critMulti: number, type: DamageType, rng: Rng): HitRoll {
  const base = rng.range(min, max) * mult;
  const crit = rng.chance(critChance);
  return { amount: crit ? base * critMulti : base, crit, type };
}

/** Reducción por armadura (físico) o resistencia (elemental), con tope. */
export function reduction(type: DamageType, def: Pick<Defense, 'armor' | 'res'>): number {
  const r = type === 'physical' ? def.armor / (def.armor + ARMOR_K) : def.res[type];
  return Math.min(MAX_MITIGATION, Math.max(-1, r));
}

/**
 * Resuelve un golpe directo contra una defensa: esquiva, bloqueo,
 * mitigación y multiplicador de daño recibido (electrocución).
 */
export function resolveHit(hit: HitRoll, def: Defense, takenMult: number, rng: Rng, canAvoid = true): Resolved {
  if (canAvoid && rng.chance(Math.min(CAPS.DODGE, def.dodge))) {
    return { amount: 0, crit: false, dodged: true, blocked: false };
  }
  const blocked = canAvoid && rng.chance(Math.min(CAPS.BLOCK, def.block));
  let amount = hit.amount * (1 - reduction(hit.type, def)) * takenMult;
  if (blocked) amount *= 1 - BLOCK_REDUCTION;
  return { amount: Math.max(1, Math.round(amount)), crit: hit.crit, dodged: false, blocked };
}

/** Daño por estado: sin esquiva ni bloqueo; el sangrado ignora la armadura. */
export function resolveDot(amount: number, type: DamageType, def: Pick<Defense, 'armor' | 'res'>, takenMult: number): number {
  const red = type === 'physical' ? 0 : reduction(type, def);
  return amount * (1 - red) * takenMult;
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
  if (dist < 1e-4 || dist < targetRadius) return true;
  let diff = Math.atan2(dy, dx) - facing;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  return Math.abs(diff) <= arcRad / 2;
}
