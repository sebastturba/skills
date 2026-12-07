import { deriveStats, type DerivedStats } from '../stats/Derived';
import type { EnemyDefinition } from './types';

/** Rango del monstruo: cambia vida, daño, recompensa y aspecto. */
export type Rank = 'normal' | 'champion' | 'rare' | 'minion' | 'boss';

export const RANK_RULES: Record<Rank, { life: number; dmg: number; xp: number; affixes: number; loot: number }> = {
  normal: { life: 1, dmg: 1, xp: 1, affixes: 0, loot: 1 },
  minion: { life: 0.8, dmg: 0.9, xp: 0.5, affixes: 0, loot: 0.3 },
  champion: { life: 2.0, dmg: 1.3, xp: 3, affixes: 1, loot: 3 },
  rare: { life: 3, dmg: 1.45, xp: 5, affixes: 2, loot: 5 },
  boss: { life: 1, dmg: 1, xp: 1, affixes: 0, loot: 1 },
};

/** Niveles de dificultad de las mazmorras repetibles. */
export interface DifficultyTier {
  id: number;
  name: string;
  levelBonus: number;
  life: number;
  dmg: number;
  xp: number;
  magicFind: number;
  /** Afijos extra en élites. */
  extraAffixes: number;
}

export const DIFFICULTIES: DifficultyTier[] = [
  { id: 0, name: 'Normal', levelBonus: 0, life: 1, dmg: 1, xp: 1, magicFind: 0, extraAffixes: 0 },
  { id: 1, name: 'Veterano', levelBonus: 3, life: 1.5, dmg: 1.25, xp: 1.5, magicFind: 0.25, extraAffixes: 0 },
  { id: 2, name: 'Pesadilla', levelBonus: 6, life: 2.3, dmg: 1.6, xp: 2.2, magicFind: 0.5, extraAffixes: 1 },
  { id: 3, name: 'Infierno', levelBonus: 10, life: 3.6, dmg: 2.1, xp: 3, magicFind: 0.85, extraAffixes: 1 },
  { id: 4, name: 'Tormento', levelBonus: 15, life: 5.5, dmg: 2.8, xp: 4, magicFind: 1.3, extraAffixes: 2 },
];

export function lifeScale(level: number): number {
  return (1 + 0.25 * (level - 1)) * Math.pow(1.05, level - 1);
}

export function damageScale(level: number): number {
  return (1 + 0.18 * (level - 1)) * Math.pow(1.04, level - 1);
}

export interface MonsterStats {
  stats: DerivedStats;
  damage: { min: number; max: number };
}

/** Estadísticas finales de un monstruo según nivel, rango y dificultad. */
export function monsterStats(def: EnemyDefinition, level: number, rank: Rank, tier: DifficultyTier): MonsterStats {
  const r = RANK_RULES[rank];
  const stats = deriveStats(
    { baseLife: 0, baseResource: 0, baseResourceRegen: 0, baseArmor: def.armor * (1 + 0.15 * (level - 1)), baseMoveSpeed: def.speed, baseCrit: 0.05, primary: 'strength' },
    {
      resFire: def.res?.fire ?? 0,
      resCold: def.res?.cold ?? 0,
      resLightning: def.res?.lightning ?? 0,
      resPoison: def.res?.poison ?? 0,
      dodge: def.dodge ?? 0,
    },
  );
  stats.maxLife = Math.round(def.life * lifeScale(level) * r.life * tier.life);
  const dm = damageScale(level) * r.dmg * tier.dmg;
  return { stats, damage: { min: def.damage.min * dm, max: def.damage.max * dm } };
}
