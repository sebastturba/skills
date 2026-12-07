import type { HeroData } from '../characters/HeroData';
import type { Item } from '../items/types';

/** Operaciones de inventario sobre los datos del héroe (sin interfaz). */

export function freeSlot(hero: HeroData): number {
  return hero.inventory.findIndex((s) => s === null);
}

export function isFull(hero: HeroData): boolean {
  return freeSlot(hero) < 0;
}

/** Añade al primer hueco. Devuelve el índice o -1 si está lleno. */
export function addItem(hero: HeroData, item: Item): number {
  const i = freeSlot(hero);
  if (i < 0) return -1;
  hero.inventory[i] = item;
  return i;
}

export function removeAt(hero: HeroData, index: number): Item | null {
  const item = hero.inventory[index] ?? null;
  hero.inventory[index] = null;
  return item;
}

export function countItems(hero: HeroData): number {
  return hero.inventory.reduce((n, s) => n + (s ? 1 : 0), 0);
}

const RARITY_ORDER = ['unique', 'legendary', 'epic', 'rare', 'magic', 'normal'];

/** Ordena por rareza, categoría y nivel. Los huecos quedan al final. */
export function sortInventory(hero: HeroData): void {
  const items = hero.inventory.filter((x): x is Item => x !== null);
  items.sort(
    (a, b) =>
      RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity) ||
      a.category.localeCompare(b.category) ||
      b.itemLevel - a.itemLevel,
  );
  hero.inventory = [...items, ...new Array(hero.inventory.length - items.length).fill(null)];
}
