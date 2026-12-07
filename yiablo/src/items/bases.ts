import type { WeaponStyle } from '../assets/procedural/rig/types';
import type { StatBlock } from '../stats/StatBlock';
import type { ItemCategory } from './types';

/**
 * Bases de objeto por categoría y nivel. El generador elige la mejor base
 * disponible para el nivel del objeto (con algo de azar hacia abajo).
 */
export interface ItemBase {
  id: string;
  category: ItemCategory;
  name: string;
  level: number;
  damage?: [number, number];
  armor?: number;
  implicit?: StatBlock;
  /** Aspecto del arma en el personaje. */
  style?: WeaponStyle;
}

const b = (category: ItemCategory, rows: Array<[string, string, number, Partial<ItemBase>]>): ItemBase[] =>
  rows.map(([id, name, level, rest]) => ({ id, name, level, category, ...rest }));

export const BASES: ItemBase[] = [
  ...b('helm', [
    ['helm1', 'Capucha de cuero', 1, { armor: 6 }],
    ['helm2', 'Yelmo de hierro', 8, { armor: 16 }],
    ['helm3', 'Gran yelmo', 16, { armor: 30 }],
    ['helm4', 'Celada de guerra', 24, { armor: 48 }],
    ['helm5', 'Corona de ceniza', 32, { armor: 70, implicit: { resAll: 0.04 } }],
  ]),
  ...b('chest', [
    ['chest1', 'Jubón acolchado', 1, { armor: 12 }],
    ['chest2', 'Cota de malla', 8, { armor: 30 }],
    ['chest3', 'Coraza de placas', 16, { armor: 55 }],
    ['chest4', 'Armadura de guardián', 24, { armor: 85 }],
    ['chest5', 'Peto del abismo', 32, { armor: 120, implicit: { lifePct: 0.04 } }],
  ]),
  ...b('gloves', [
    ['gloves1', 'Guantes de cuero', 1, { armor: 4 }],
    ['gloves2', 'Guanteletes de malla', 8, { armor: 11 }],
    ['gloves3', 'Guanteletes de placas', 16, { armor: 20 }],
    ['gloves4', 'Garras de verdugo', 24, { armor: 32, implicit: { critChance: 0.02 } }],
  ]),
  ...b('pants', [
    ['pants1', 'Calzas de lino', 1, { armor: 7 }],
    ['pants2', 'Grebas de malla', 8, { armor: 20 }],
    ['pants3', 'Quijotes de placas', 16, { armor: 36 }],
    ['pants4', 'Grebas del caído', 24, { armor: 56 }],
  ]),
  ...b('boots', [
    ['boots1', 'Botas de viaje', 1, { armor: 4, implicit: { moveSpeed: 0.03 } }],
    ['boots2', 'Botas de malla', 8, { armor: 11, implicit: { moveSpeed: 0.04 } }],
    ['boots3', 'Escarpes de placas', 16, { armor: 20, implicit: { moveSpeed: 0.05 } }],
    ['boots4', 'Botas de caminante', 24, { armor: 32, implicit: { moveSpeed: 0.07 } }],
  ]),
  ...b('sword', [
    ['sword1', 'Espada corta', 1, { damage: [4, 8], style: 'sword' }],
    ['sword2', 'Espada larga', 7, { damage: [9, 16], style: 'sword' }],
    ['sword3', 'Hoja de guerra', 14, { damage: [16, 28], style: 'sword' }],
    ['sword4', 'Mandoble', 21, { damage: [28, 48], style: 'greatsword', implicit: { critMulti: 0.15 } }],
    ['sword5', 'Espada rúnica', 28, { damage: [40, 68], style: 'greatsword', implicit: { critChance: 0.03 } }],
  ]),
  ...b('axe', [
    ['axe1', 'Hacha de mano', 1, { damage: [3, 10], style: 'axe' }],
    ['axe2', 'Hacha de batalla', 7, { damage: [8, 20], style: 'axe' }],
    ['axe3', 'Hacha de verdugo', 14, { damage: [14, 34], style: 'axe', implicit: { critMulti: 0.1 } }],
    ['axe4', 'Gran hacha', 21, { damage: [24, 58], style: 'axe', implicit: { critMulti: 0.2 } }],
    ['axe5', 'Hacha del abismo', 28, { damage: [36, 82], style: 'axe', implicit: { critMulti: 0.3 } }],
  ]),
  ...b('staff', [
    ['staff1', 'Vara de fresno', 1, { damage: [4, 9], style: 'staff', implicit: { resource: 10 } }],
    ['staff2', 'Bastón rúnico', 7, { damage: [9, 18], style: 'staff', implicit: { resource: 15 } }],
    ['staff3', 'Báculo del erudito', 14, { damage: [16, 30], style: 'staff', implicit: { resourceRegen: 2 } }],
    ['staff4', 'Báculo de tormenta', 21, { damage: [27, 50], style: 'staff', implicit: { area: 0.08 } }],
    ['staff5', 'Cetro del archimago', 28, { damage: [40, 72], style: 'staff', implicit: { cdr: 0.06 } }],
  ]),
  ...b('bow', [
    ['bow1', 'Arco corto', 1, { damage: [3, 8], style: 'bow' }],
    ['bow2', 'Arco largo', 7, { damage: [8, 17], style: 'bow', implicit: { critChance: 0.02 } }],
    ['bow3', 'Arco compuesto', 14, { damage: [14, 30], style: 'bow', implicit: { critChance: 0.03 } }],
    ['bow4', 'Arco de guerra', 21, { damage: [25, 48], style: 'bow', implicit: { critChance: 0.04 } }],
    ['bow5', 'Arco de hueso de dragón', 28, { damage: [38, 70], style: 'bow', implicit: { critChance: 0.05 } }],
  ]),
  ...b('shield', [
    ['shield1', 'Rodela', 1, { armor: 8, implicit: { block: 0.12 } }],
    ['shield2', 'Escudo de cometa', 8, { armor: 20, implicit: { block: 0.15 } }],
    ['shield3', 'Pavés', 16, { armor: 36, implicit: { block: 0.18 } }],
    ['shield4', 'Égida del guardián', 24, { armor: 56, implicit: { block: 0.2 } }],
  ]),
  ...b('ring', [
    ['ring1', 'Anillo de cobre', 1, {}],
    ['ring2', 'Anillo de plata', 10, { implicit: { resAll: 0.03 } }],
    ['ring3', 'Sello de obsidiana', 22, { implicit: { critChance: 0.02 } }],
  ]),
  ...b('amulet', [
    ['amulet1', 'Colgante de hueso', 1, {}],
    ['amulet2', 'Amuleto de plata', 10, { implicit: { life: 15 } }],
    ['amulet3', 'Talismán ancestral', 22, { implicit: { resAll: 0.05 } }],
  ]),
];

export const BASE_BY_ID: Record<string, ItemBase> = Object.fromEntries(BASES.map((x) => [x.id, x]));

/** Crecimiento del daño/armadura dentro de una misma base según el nivel. */
export function baseScale(base: ItemBase, itemLevel: number): number {
  return 1 + Math.max(0, itemLevel - base.level) * 0.045;
}
