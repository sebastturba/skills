import type { StatKey } from '../stats/StatBlock';
import type { ItemCategory } from './types';

/**
 * Afijos aleatorios. `min`/`max` son valores a nivel 1; los planos crecen
 * con el nivel del objeto (`grow`), los porcentuales tienen un techo fijo.
 */
export interface AffixDef {
  stat: StatKey;
  min: number;
  max: number;
  /** Crecimiento por nivel de objeto (multiplicativo, 0 = fijo). */
  grow: number;
  /** Categorías donde puede aparecer. */
  on: ItemCategory[] | 'all';
  weight: number;
  /** Redondear a entero (valores planos). */
  int?: boolean;
}

const ARMOR: ItemCategory[] = ['helm', 'chest', 'gloves', 'pants', 'boots', 'shield'];
const WEAPONS: ItemCategory[] = ['sword', 'axe', 'staff', 'bow'];
const JEWELRY: ItemCategory[] = ['ring', 'amulet'];

export const AFFIX_POOL: AffixDef[] = [
  { stat: 'strength', min: 2, max: 6, grow: 0.09, on: 'all', weight: 10, int: true },
  { stat: 'dexterity', min: 2, max: 6, grow: 0.09, on: 'all', weight: 10, int: true },
  { stat: 'intelligence', min: 2, max: 6, grow: 0.09, on: 'all', weight: 10, int: true },
  { stat: 'vitality', min: 2, max: 6, grow: 0.09, on: 'all', weight: 10, int: true },
  { stat: 'life', min: 6, max: 14, grow: 0.11, on: [...ARMOR, ...JEWELRY], weight: 10, int: true },
  { stat: 'lifePct', min: 0.03, max: 0.08, grow: 0, on: ['chest', 'amulet', 'shield'], weight: 4 },
  { stat: 'lifeRegen', min: 0.6, max: 1.6, grow: 0.1, on: [...ARMOR, ...JEWELRY], weight: 5 },
  { stat: 'lifeOnHit', min: 1, max: 3, grow: 0.09, on: [...WEAPONS, 'gloves', 'ring'], weight: 5, int: true },
  { stat: 'lifeOnKill', min: 3, max: 7, grow: 0.1, on: [...WEAPONS, 'ring', 'amulet'], weight: 5, int: true },
  { stat: 'resource', min: 5, max: 12, grow: 0.03, on: ['helm', 'staff', 'amulet', 'ring'], weight: 5, int: true },
  { stat: 'resourceRegen', min: 0.6, max: 1.8, grow: 0.03, on: ['helm', 'staff', 'amulet', 'ring', 'gloves'], weight: 5 },
  { stat: 'armor', min: 5, max: 12, grow: 0.11, on: ARMOR, weight: 10, int: true },
  { stat: 'armorPct', min: 0.06, max: 0.18, grow: 0, on: ARMOR, weight: 6 },
  { stat: 'resFire', min: 0.05, max: 0.14, grow: 0, on: [...ARMOR, ...JEWELRY], weight: 7 },
  { stat: 'resCold', min: 0.05, max: 0.14, grow: 0, on: [...ARMOR, ...JEWELRY], weight: 7 },
  { stat: 'resLightning', min: 0.05, max: 0.14, grow: 0, on: [...ARMOR, ...JEWELRY], weight: 7 },
  { stat: 'resPoison', min: 0.05, max: 0.14, grow: 0, on: [...ARMOR, ...JEWELRY], weight: 7 },
  { stat: 'resAll', min: 0.03, max: 0.07, grow: 0, on: ['amulet', 'shield', 'chest', 'ring'], weight: 3 },
  { stat: 'critChance', min: 0.015, max: 0.04, grow: 0, on: [...WEAPONS, 'gloves', 'ring', 'amulet', 'helm'], weight: 6 },
  { stat: 'critMulti', min: 0.08, max: 0.22, grow: 0, on: [...WEAPONS, 'gloves', 'amulet', 'ring'], weight: 6 },
  { stat: 'attackSpeed', min: 0.04, max: 0.1, grow: 0, on: [...WEAPONS, 'gloves', 'ring'], weight: 6 },
  { stat: 'moveSpeed', min: 0.04, max: 0.1, grow: 0, on: ['boots'], weight: 8 },
  { stat: 'damage', min: 0.05, max: 0.14, grow: 0.01, on: [...WEAPONS, 'amulet', 'ring', 'gloves'], weight: 7 },
  { stat: 'dmgPhysical', min: 0.08, max: 0.2, grow: 0.01, on: [...WEAPONS, 'amulet', 'gloves'], weight: 5 },
  { stat: 'dmgFire', min: 0.08, max: 0.2, grow: 0.01, on: [...WEAPONS, 'amulet', 'helm'], weight: 5 },
  { stat: 'dmgCold', min: 0.08, max: 0.2, grow: 0.01, on: [...WEAPONS, 'amulet', 'helm'], weight: 5 },
  { stat: 'dmgLightning', min: 0.08, max: 0.2, grow: 0.01, on: [...WEAPONS, 'amulet', 'helm'], weight: 5 },
  { stat: 'dmgPoison', min: 0.08, max: 0.2, grow: 0.01, on: [...WEAPONS, 'amulet', 'gloves'], weight: 5 },
  { stat: 'weaponMin', min: 1, max: 3, grow: 0.1, on: [...WEAPONS, 'ring', 'gloves'], weight: 6, int: true },
  { stat: 'weaponMax', min: 2, max: 5, grow: 0.1, on: [...WEAPONS, 'ring', 'gloves'], weight: 6, int: true },
  { stat: 'cdr', min: 0.03, max: 0.07, grow: 0, on: ['helm', 'amulet', 'staff', 'gloves'], weight: 4 },
  { stat: 'area', min: 0.05, max: 0.12, grow: 0, on: ['staff', 'amulet', 'chest'], weight: 3 },
  { stat: 'statusChance', min: 0.03, max: 0.08, grow: 0, on: [...WEAPONS, 'gloves', 'amulet'], weight: 4 },
  { stat: 'statusDuration', min: 0.08, max: 0.2, grow: 0, on: ['helm', 'pants', 'amulet'], weight: 3 },
  { stat: 'goldFind', min: 0.1, max: 0.3, grow: 0, on: ['ring', 'amulet', 'helm', 'boots'], weight: 4 },
  { stat: 'magicFind', min: 0.06, max: 0.18, grow: 0, on: ['ring', 'amulet', 'helm', 'boots'], weight: 4 },
  { stat: 'xpGain', min: 0.03, max: 0.08, grow: 0, on: ['helm', 'amulet'], weight: 2 },
  { stat: 'thorns', min: 3, max: 8, grow: 0.11, on: ['chest', 'shield', 'pants'], weight: 4, int: true },
  { stat: 'dodge', min: 0.02, max: 0.05, grow: 0, on: ['boots', 'pants', 'gloves'], weight: 4 },
  { stat: 'block', min: 0.03, max: 0.07, grow: 0, on: ['shield'], weight: 6 },
];

export function affixesFor(category: ItemCategory): AffixDef[] {
  return AFFIX_POOL.filter((a) => a.on === 'all' || a.on.includes(category));
}

/** Valor de un afijo para un nivel de objeto y una tirada 0..1 (1 = máximo). */
export function affixValue(def: AffixDef, itemLevel: number, roll: number, rarityBoost = 1): number {
  const v = (def.min + (def.max - def.min) * roll) * (1 + def.grow * (itemLevel - 1)) * rarityBoost;
  return def.int ? Math.max(1, Math.round(v)) : Math.round(v * 1000) / 1000;
}

/** Nivel de calidad del afijo (1 mejor … 5 peor) para la interfaz. */
export function affixTier(roll: number): number {
  return Math.max(1, 5 - Math.floor(roll * 5));
}
