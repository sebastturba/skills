import type { HeroData } from '../characters/HeroData';
import { addItem, freeSlot } from '../inventory/Inventory';
import { canEquip } from '../items/stats';
import { CATEGORIES, type EquipSlot, type Item } from '../items/types';

export interface EquipResult {
  ok: boolean;
  reason?: string;
}

/** Hueco de equipo destino: el anillo va al hueco libre (o al primero). */
export function targetSlot(hero: HeroData, item: Item): EquipSlot {
  const slots = CATEGORIES[item.category].slots;
  if (slots.length === 1) return slots[0];
  return slots.find((s) => !hero.equipment[s]) ?? slots[0];
}

/**
 * Equipa el objeto del inventario `index`. Lo que estaba en el hueco vuelve
 * al inventario. Las armas a dos manos liberan la mano izquierda.
 */
export function equipFromInventory(hero: HeroData, index: number, slot?: EquipSlot): EquipResult {
  const item = hero.inventory[index];
  if (!item) return { ok: false, reason: 'No hay objeto' };
  const check = canEquip(item, hero.classId, hero.level);
  if (!check.ok) return check;
  const dest = slot && CATEGORIES[item.category].slots.includes(slot) ? slot : targetSlot(hero, item);
  const cat = CATEGORIES[item.category];

  // Cuántos objetos vuelven al inventario: el del hueco y, si es a dos manos, el escudo.
  const toReturn: Item[] = [];
  if (hero.equipment[dest]) toReturn.push(hero.equipment[dest]!);
  const weapon = hero.equipment.weapon;
  if (cat.twoHanded && hero.equipment.offhand) toReturn.push(hero.equipment.offhand);
  if (dest === 'offhand' && weapon && CATEGORIES[weapon.category].twoHanded) toReturn.push(weapon);
  // El hueco que deja el objeto cuenta como espacio libre.
  const free = hero.inventory.filter((s) => s === null).length + 1;
  if (toReturn.length > free) return { ok: false, reason: 'Inventario lleno' };

  hero.inventory[index] = null;
  if (cat.twoHanded) delete hero.equipment.offhand;
  if (dest === 'offhand' && weapon && CATEGORIES[weapon.category].twoHanded) delete hero.equipment.weapon;
  hero.equipment[dest] = item;
  item.isNew = false;
  // Devuelve primero al mismo hueco del inventario.
  toReturn.forEach((it, i) => {
    if (i === 0) hero.inventory[index] = it;
    else addItem(hero, it);
  });
  return { ok: true };
}

export function unequip(hero: HeroData, slot: EquipSlot): EquipResult {
  const item = hero.equipment[slot];
  if (!item) return { ok: false, reason: 'Hueco vacío' };
  if (freeSlot(hero) < 0) return { ok: false, reason: 'Inventario lleno' };
  delete hero.equipment[slot];
  addItem(hero, item);
  return { ok: true };
}

/** Quita lo que ya no cumple los requisitos (p. ej. tras cargar una partida antigua). */
export function validateEquipment(hero: HeroData): void {
  for (const [slot, item] of Object.entries(hero.equipment) as Array<[EquipSlot, Item]>) {
    if (!canEquip(item, hero.classId, hero.level).ok) {
      delete hero.equipment[slot];
      if (addItem(hero, item) < 0) hero.gold += 1; // inventario lleno: se pierde (caso extremo)
    }
  }
}
