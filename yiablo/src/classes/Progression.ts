import type { HeroData } from '../characters/HeroData';

/** Curvas de progresión del personaje. */
export const MAX_LEVEL = 50;
export const ATTRIBUTE_POINTS_PER_LEVEL = 5;
export const SKILL_POINTS_PER_LEVEL = 1;
export const LIFE_PER_LEVEL = 6;

/** Experiencia necesaria para pasar del nivel `level` al siguiente. */
export function xpToNext(level: number): number {
  if (level >= MAX_LEVEL) return Infinity;
  return Math.round(80 * Math.pow(level, 1.65) + 40 * level);
}

/** Experiencia de un monstruo según nivel y rareza, con penalización por diferencia de nivel. */
export function monsterXp(baseXp: number, monsterLevel: number, playerLevel: number): number {
  const scaled = baseXp * (1 + (monsterLevel - 1) * 0.25);
  const diff = playerLevel - monsterLevel;
  const penalty = diff > 5 ? Math.max(0.1, 1 - (diff - 5) * 0.15) : 1;
  return Math.max(1, Math.round(scaled * penalty));
}


/**
 * Suma experiencia y sube de nivel las veces que haga falta.
 * Cada nivel da puntos de atributo y de habilidad. Devuelve los niveles ganados.
 */
export function grantXp(hero: HeroData, amount: number): number {
  if (hero.level >= MAX_LEVEL) return 0;
  hero.xp += Math.max(0, Math.round(amount));
  let gained = 0;
  while (hero.level < MAX_LEVEL && hero.xp >= xpToNext(hero.level)) {
    hero.xp -= xpToNext(hero.level);
    hero.level++;
    hero.attributePoints += ATTRIBUTE_POINTS_PER_LEVEL;
    hero.skillPoints += SKILL_POINTS_PER_LEVEL;
    gained++;
  }
  if (hero.level >= MAX_LEVEL) hero.xp = 0;
  return gained;
}
