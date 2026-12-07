import type { Vec2 } from '../core/Iso';
import type { CombatStats } from '../core/types';

/** Cualquier cosa que puede recibir daño. */
export interface Combatant {
  pos: Vec2;
  radius: number;
  alive: boolean;
  stats: CombatStats;
  takeHit(amount: number, crit: boolean, from: Vec2, knockback: number): void;
}
