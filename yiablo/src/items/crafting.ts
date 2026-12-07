import type { HeroData } from '../characters/HeroData';
import { MAX_POTIONS } from '../characters/HeroData';
import type { Rng } from '../core/Rng';
import { ZONES } from '../data/zones';
import { addItem, freeSlot } from '../inventory/Inventory';
import { affixesFor, affixTier, affixValue } from './affixes';
import { generateItem, itemValue } from './generator';
import type { Item, ItemCategory, Rarity } from './types';

/**
 * Economía del campamento (comerciante y herrero). Funciones puras sobre
 * HeroData: la interfaz solo las llama y muestra el resultado. Probadas en
 * tests/crafting.test.ts.
 */
export type Materials = HeroData['materials'];

export interface CraftResult {
  ok: boolean;
  reason?: string;
  item?: Item;
}

const SALVAGE: Record<Rarity, Partial<Materials>> = {
  normal: { common: 1 },
  magic: { common: 2 },
  rare: { common: 2, arcane: 1 },
  epic: { common: 1, arcane: 2 },
  legendary: { arcane: 2, ancient: 1 },
  unique: { arcane: 1, ancient: 2 },
};

export const MATERIAL_NAMES: Record<keyof Materials, string> = {
  common: 'Chatarra',
  arcane: 'Polvo arcano',
  ancient: 'Brasa ancestral',
};

export function salvageYield(item: Item): Partial<Materials> {
  return SALVAGE[item.rarity];
}

/** Despieza el objeto del inventario y suma los materiales. */
export function salvage(hero: HeroData, index: number): Partial<Materials> | null {
  const item = hero.inventory[index];
  if (!item) return null;
  hero.inventory[index] = null;
  const y = salvageYield(item);
  for (const [k, v] of Object.entries(y) as Array<[keyof Materials, number]>) hero.materials[k] += v;
  return y;
}

export function sellPrice(item: Item): number {
  return Math.max(1, Math.round(itemValue(item)));
}

export function sell(hero: HeroData, index: number): number {
  const item = hero.inventory[index];
  if (!item) return 0;
  hero.inventory[index] = null;
  const g = sellPrice(item);
  hero.gold += g;
  return g;
}

export function potionPrice(hero: HeroData): number {
  return 20 + hero.level * 6;
}

export function buyPotion(hero: HeroData): CraftResult {
  if (hero.potions >= MAX_POTIONS) return { ok: false, reason: 'Llevas el máximo de pociones' };
  const p = potionPrice(hero);
  if (hero.gold < p) return { ok: false, reason: 'Oro insuficiente' };
  hero.gold -= p;
  hero.potions++;
  return { ok: true };
}

/** Apuesta de Oswin: objeto misterioso de la categoría elegida. */
export function gamblePrice(hero: HeroData): number {
  return Math.round(60 + hero.level * hero.level * 3.2);
}

export function gamble(hero: HeroData, category: ItemCategory, rng: Rng): CraftResult {
  const price = gamblePrice(hero);
  if (hero.gold < price) return { ok: false, reason: 'Oro insuficiente' };
  if (freeSlot(hero) < 0) return { ok: false, reason: 'Inventario lleno' };
  hero.gold -= price;
  const item = generateItem(rng, { itemLevel: hero.level, category, magicFind: 1.5, minRarity: 'magic', classId: hero.classId });
  addItem(hero, { ...item, isNew: true });
  return { ok: true, item };
}

/** Templar: vuelve a tirar un afijo (mismo tipo o uno nuevo de la categoría). */
export function temperCost(item: Item): { gold: number; mats: Partial<Materials> } {
  const high = item.rarity === 'legendary' || item.rarity === 'unique';
  const mid = item.rarity === 'rare' || item.rarity === 'epic';
  return {
    gold: Math.round(25 + item.itemLevel * 6),
    mats: high ? { ancient: 1, arcane: 1 } : mid ? { arcane: 1, common: 2 } : { common: 3 },
  };
}

function hasMats(hero: HeroData, m: Partial<Materials>): boolean {
  return (Object.entries(m) as Array<[keyof Materials, number]>).every(([k, v]) => hero.materials[k] >= v);
}

function payMats(hero: HeroData, m: Partial<Materials>): void {
  for (const [k, v] of Object.entries(m) as Array<[keyof Materials, number]>) hero.materials[k] -= v;
}

const BOOST: Record<Rarity, number> = { normal: 1, magic: 1.05, rare: 1, epic: 1.15, legendary: 1.2, unique: 1 };

export function temper(hero: HeroData, item: Item, affixIndex: number, rng: Rng): CraftResult {
  if (item.rarity === 'normal') return { ok: false, reason: 'Los objetos normales no tienen afijos' };
  if (item.rarity === 'unique') return { ok: false, reason: 'Los únicos no se pueden templar' };
  const a = item.affixes[affixIndex];
  if (!a) return { ok: false, reason: 'Elige un afijo' };
  const cost = temperCost(item);
  if (hero.gold < cost.gold) return { ok: false, reason: 'Oro insuficiente' };
  if (!hasMats(hero, cost.mats)) return { ok: false, reason: 'Materiales insuficientes' };
  const taken = new Set(item.affixes.map((x, i) => (i === affixIndex ? '' : x.stat)));
  const pool = affixesFor(item.category).filter((d) => !taken.has(d.stat));
  if (!pool.length) return { ok: false, reason: 'No hay afijos posibles' };
  hero.gold -= cost.gold;
  payMats(hero, cost.mats);
  const def = rng.pick(pool);
  const roll = 0.2 + rng.next() * 0.8;
  item.affixes[affixIndex] = { stat: def.stat, value: affixValue(def, item.itemLevel, roll, BOOST[item.rarity]), tier: affixTier(roll) };
  return { ok: true, item };
}

/** Forja dirigida con el recurso exclusivo de cada zona. */
export const FORGE_COST = 6;

export function forgeOptions(): Array<{ resource: string; name: string; zone: number; minRarity: Rarity }> {
  const min: Rarity[] = ['rare', 'rare', 'epic', 'epic', 'legendary'];
  return ZONES.map((z, i) => ({ resource: z.resource.id, name: z.resource.name, zone: i, minRarity: min[i] }));
}

export function forgeGold(hero: HeroData, zone: number): number {
  return Math.round(80 + hero.level * 12 + zone * 150);
}

export function forge(hero: HeroData, zone: number, category: ItemCategory, rng: Rng): CraftResult {
  const opt = forgeOptions()[zone];
  if (!opt) return { ok: false, reason: 'Recurso desconocido' };
  if ((hero.shards[opt.resource] ?? 0) < FORGE_COST) return { ok: false, reason: `Necesitas ${FORGE_COST} × ${opt.name}` };
  const gold = forgeGold(hero, zone);
  if (hero.gold < gold) return { ok: false, reason: 'Oro insuficiente' };
  if (freeSlot(hero) < 0) return { ok: false, reason: 'Inventario lleno' };
  hero.gold -= gold;
  hero.shards[opt.resource] -= FORGE_COST;
  const item = generateItem(rng, { itemLevel: hero.level, category, magicFind: 1, minRarity: opt.minRarity, classId: hero.classId });
  addItem(hero, { ...item, isNew: true });
  return { ok: true, item };
}

/** Coste de reiniciar el árbol o los atributos. */
export function respecCost(hero: HeroData): number {
  return Math.round(40 + hero.level * hero.level * 2);
}
