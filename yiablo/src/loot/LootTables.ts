import type { ClassId } from '../core/types';
import type { Rng } from '../core/Rng';
import { RANK_RULES, type Rank } from '../enemies/scaling';
import { generateItem, generateUnique } from '../items/generator';
import type { Item } from '../items/types';

export type Drop =
  | { kind: 'gold'; amount: number }
  | { kind: 'item'; item: Item }
  | { kind: 'globe' }
  | { kind: 'potion' }
  | { kind: 'resource'; id: string; amount: number };

export interface LootContext {
  level: number;
  classId: ClassId;
  magicFind: number;
  goldFind: number;
  /** Bonificación del monstruo (élites, monstruos duros). */
  lootBonus?: number;
}

const BASE_ITEM_CHANCE = 0.1;
const GOLD_CHANCE = 0.38;
const GLOBE_CHANCE = 0.13;
const POTION_CHANCE = 0.025;

export function goldAmount(rng: Rng, level: number, goldFind: number, mult = 1): number {
  return Math.max(1, Math.round(rng.range(3, 8) * (1 + level * 0.6) * (1 + goldFind) * mult));
}

/** Botín de un monstruo según su rango. */
export function monsterDrops(rng: Rng, rank: Rank, ctx: LootContext): Drop[] {
  const drops: Drop[] = [];
  const r = RANK_RULES[rank];
  const roll = (opts: Partial<Parameters<typeof generateItem>[1]> = {}) =>
    drops.push({ kind: 'item', item: generateItem(rng, { itemLevel: ctx.level, magicFind: ctx.magicFind, classId: ctx.classId, ...opts }) });

  if (rank === 'champion') {
    roll({ minRarity: 'magic' });
    if (rng.chance(0.5)) roll();
  } else if (rank === 'rare') {
    roll({ minRarity: 'rare' });
    roll({ minRarity: 'magic' });
    if (rng.chance(0.5)) roll();
  } else if (rng.chance(BASE_ITEM_CHANCE * r.loot * (1 + (ctx.lootBonus ?? 0)))) {
    roll();
  }
  if (rng.chance(GOLD_CHANCE * Math.min(2, r.loot))) drops.push({ kind: 'gold', amount: goldAmount(rng, ctx.level, ctx.goldFind, r.loot > 1 ? 2 : 1) });
  if (rng.chance(GLOBE_CHANCE * (rank === 'normal' ? 1 : 2))) drops.push({ kind: 'globe' });
  if (rng.chance(POTION_CHANCE * r.loot)) drops.push({ kind: 'potion' });
  return drops;
}

/** Botín de jefe: varios objetos, legendario probable y único posible. */
export function bossDrops(rng: Rng, uniques: readonly string[], ctx: LootContext, firstKill: boolean): Drop[] {
  const drops: Drop[] = [];
  const n = rng.int(4, 6);
  for (let i = 0; i < n; i++) {
    drops.push({ kind: 'item', item: generateItem(rng, { itemLevel: ctx.level + 1, magicFind: ctx.magicFind + 0.5, classId: ctx.classId, minRarity: i === 0 ? 'rare' : 'magic' }) });
  }
  // La primera victoria garantiza un legendario.
  if (firstKill || rng.chance(0.35)) {
    drops.push({ kind: 'item', item: generateItem(rng, { itemLevel: ctx.level + 1, classId: ctx.classId, rarity: 'legendary' }) });
  }
  if (uniques.length && rng.chance(firstKill ? 0.6 : 0.25)) {
    drops.push({ kind: 'item', item: generateUnique(rng, rng.pick(uniques), ctx.level) });
  }
  for (let i = 0; i < 4; i++) drops.push({ kind: 'gold', amount: goldAmount(rng, ctx.level, ctx.goldFind, 3) });
  drops.push({ kind: 'potion' }, { kind: 'potion' }, { kind: 'globe' });
  return drops;
}

/** Cofre: normal (1–2 objetos) o maldito/tesoro (3, mejores). */
export function chestDrops(rng: Rng, ctx: LootContext, quality: 'normal' | 'rich'): Drop[] {
  const drops: Drop[] = [];
  const n = quality === 'rich' ? 3 : rng.int(1, 2);
  for (let i = 0; i < n; i++) {
    drops.push({
      kind: 'item',
      item: generateItem(rng, { itemLevel: ctx.level, magicFind: ctx.magicFind + (quality === 'rich' ? 0.6 : 0.2), classId: ctx.classId, minRarity: quality === 'rich' && i === 0 ? 'rare' : 'normal' }),
    });
  }
  drops.push({ kind: 'gold', amount: goldAmount(rng, ctx.level, ctx.goldFind, quality === 'rich' ? 4 : 2) });
  if (rng.chance(0.3)) drops.push({ kind: 'potion' });
  return drops;
}
