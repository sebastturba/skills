import type { Attributes, ClassDefinition, CombatStats } from '../core/types';

/** Atributo principal de cada clase: escala su daño. */
const PRIMARY: Record<ClassDefinition['id'], keyof Attributes> = {
  warrior: 'strength',
  sorcerer: 'intelligence',
  hunter: 'dexterity',
};

export const HEALTH_BASE = 40;
export const HEALTH_PER_VIT = 4;
export const CRIT_PER_DEX = 0.002;
export const CRIT_MULTIPLIER = 1.5;

export function computeStats(def: ClassDefinition, attrs: Attributes): CombatStats {
  return {
    maxHealth: HEALTH_BASE + attrs.vitality * HEALTH_PER_VIT,
    armor: def.baseArmor,
    resistances: {},
    critChance: def.baseCritChance + attrs.dexterity * CRIT_PER_DEX,
    critMultiplier: CRIT_MULTIPLIER,
    moveSpeed: def.baseMoveSpeed,
  };
}

/** +1 % de daño por punto del atributo principal. */
export function damageMultiplier(def: ClassDefinition, attrs: Attributes): number {
  return 1 + attrs[PRIMARY[def.id]] / 100;
}
