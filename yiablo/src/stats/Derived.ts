import type { DamageType } from '../core/types';
import { stat, type StatBlock } from './StatBlock';

/** Límites de diseño. */
export const CAPS = {
  RES: 0.75,
  CDR: 0.5,
  DODGE: 0.35,
  BLOCK: 0.5,
  ATTACK_SPEED_MIN: 0.3,
} as const;

/** Reducción de daño de un bloqueo. */
export const BLOCK_REDUCTION = 0.6;

/** Estadísticas finales usadas por el combate. */
export interface DerivedStats {
  maxLife: number;
  lifeRegen: number;
  lifeOnHit: number;
  lifeOnKill: number;
  maxResource: number;
  resourceRegen: number;
  armor: number;
  res: Record<Exclude<DamageType, 'physical'>, number>;
  critChance: number;
  critMulti: number;
  /** Multiplicador de velocidad de acción (1 = normal). */
  attackSpeed: number;
  moveSpeed: number;
  /** Multiplicador de daño por tipo, ya con atributo principal. */
  dmgMult: Record<DamageType, number>;
  weaponMin: number;
  weaponMax: number;
  cdr: number;
  area: number;
  projectiles: number;
  statusChance: number;
  statusDuration: number;
  goldFind: number;
  magicFind: number;
  xpGain: number;
  thorns: number;
  dodge: number;
  block: number;
}

export interface DeriveBase {
  baseLife: number;
  baseResource: number;
  baseResourceRegen: number;
  baseArmor: number;
  baseMoveSpeed: number;
  baseCrit: number;
  /** Atributo que escala el daño (+1 % por punto). */
  primary: 'strength' | 'dexterity' | 'intelligence';
}

/** Reglas de atributos (documentadas en docs/GAME_DESIGN.md). */
export const ATTR = {
  LIFE_PER_VIT: 5,
  DMG_PER_PRIMARY: 0.01,
  CRIT_PER_DEX: 0.002,
  DODGE_PER_DEX: 0.0008,
  RES_PER_INT: 0.0015,
  ARMOR_PER_STR: 0.5,
} as const;

export function deriveStats(base: DeriveBase, s: StatBlock): DerivedStats {
  const str = stat(s, 'strength');
  const dex = stat(s, 'dexterity');
  const int = stat(s, 'intelligence');
  const vit = stat(s, 'vitality');
  const primaryVal = stat(s, base.primary);
  const allDmg = stat(s, 'damage') + primaryVal * ATTR.DMG_PER_PRIMARY;
  const resAll = stat(s, 'resAll') + int * ATTR.RES_PER_INT;
  const res = (k: 'resFire' | 'resCold' | 'resLightning' | 'resPoison') =>
    Math.min(CAPS.RES, stat(s, k) + resAll);

  return {
    maxLife: Math.round((base.baseLife + vit * ATTR.LIFE_PER_VIT + stat(s, 'life')) * (1 + stat(s, 'lifePct'))),
    lifeRegen: stat(s, 'lifeRegen'),
    lifeOnHit: stat(s, 'lifeOnHit'),
    lifeOnKill: stat(s, 'lifeOnKill'),
    maxResource: base.baseResource + stat(s, 'resource'),
    resourceRegen: base.baseResourceRegen + stat(s, 'resourceRegen'),
    armor: Math.round((base.baseArmor + stat(s, 'armor') + str * ATTR.ARMOR_PER_STR) * (1 + stat(s, 'armorPct'))),
    res: { fire: res('resFire'), cold: res('resCold'), lightning: res('resLightning'), poison: res('resPoison') },
    critChance: Math.min(0.75, base.baseCrit + stat(s, 'critChance') + dex * ATTR.CRIT_PER_DEX),
    critMulti: 1.5 + stat(s, 'critMulti'),
    attackSpeed: Math.max(CAPS.ATTACK_SPEED_MIN, 1 + stat(s, 'attackSpeed')),
    moveSpeed: base.baseMoveSpeed * Math.max(0.3, 1 + stat(s, 'moveSpeed')),
    dmgMult: {
      physical: 1 + allDmg + stat(s, 'dmgPhysical'),
      fire: 1 + allDmg + stat(s, 'dmgFire'),
      cold: 1 + allDmg + stat(s, 'dmgCold'),
      lightning: 1 + allDmg + stat(s, 'dmgLightning'),
      poison: 1 + allDmg + stat(s, 'dmgPoison'),
    },
    weaponMin: stat(s, 'weaponMin'),
    weaponMax: stat(s, 'weaponMax'),
    cdr: Math.min(CAPS.CDR, stat(s, 'cdr')),
    area: 1 + stat(s, 'area'),
    projectiles: Math.floor(stat(s, 'projectiles')),
    statusChance: stat(s, 'statusChance'),
    statusDuration: 1 + stat(s, 'statusDuration'),
    goldFind: stat(s, 'goldFind'),
    magicFind: stat(s, 'magicFind'),
    xpGain: stat(s, 'xpGain'),
    thorns: stat(s, 'thorns'),
    dodge: Math.min(CAPS.DODGE, stat(s, 'dodge') + dex * ATTR.DODGE_PER_DEX),
    block: Math.min(CAPS.BLOCK, stat(s, 'block')),
  };
}
