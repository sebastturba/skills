import type { ClassId } from '../core/types';
import type { StatBlock, StatKey } from '../stats/StatBlock';

export type Rarity = 'normal' | 'magic' | 'rare' | 'epic' | 'legendary' | 'unique';

export const RARITIES: Rarity[] = ['normal', 'magic', 'rare', 'epic', 'legendary', 'unique'];

export const RARITY_INFO: Record<Rarity, { name: string; color: string; affixes: [number, number]; value: number }> = {
  normal: { name: 'Normal', color: '#e8e4dc', affixes: [0, 0], value: 1 },
  magic: { name: 'Mágico', color: '#5a8cff', affixes: [1, 2], value: 2 },
  rare: { name: 'Raro', color: '#f2d04a', affixes: [3, 4], value: 4 },
  epic: { name: 'Épico', color: '#b45cff', affixes: [4, 5], value: 7 },
  legendary: { name: 'Legendario', color: '#ff8a1e', affixes: [4, 4], value: 12 },
  unique: { name: 'Único', color: '#c9a45c', affixes: [0, 0], value: 15 },
};

export type ItemCategory =
  | 'helm'
  | 'chest'
  | 'gloves'
  | 'pants'
  | 'boots'
  | 'sword'
  | 'axe'
  | 'staff'
  | 'bow'
  | 'shield'
  | 'ring'
  | 'amulet';

export type EquipSlot = 'helm' | 'chest' | 'gloves' | 'pants' | 'boots' | 'weapon' | 'offhand' | 'ring1' | 'ring2' | 'amulet';

export const EQUIP_SLOTS: EquipSlot[] = ['helm', 'amulet', 'chest', 'gloves', 'weapon', 'offhand', 'pants', 'ring1', 'ring2', 'boots'];

export const SLOT_NAMES: Record<EquipSlot, string> = {
  helm: 'Casco',
  chest: 'Pechera',
  gloves: 'Guantes',
  pants: 'Pantalones',
  boots: 'Botas',
  weapon: 'Arma',
  offhand: 'Mano izquierda',
  ring1: 'Anillo',
  ring2: 'Anillo',
  amulet: 'Amuleto',
};

export interface CategoryInfo {
  name: string;
  plural: string;
  slots: EquipSlot[];
  weapon?: boolean;
  twoHanded?: boolean;
  /** Clases que pueden equiparlo (vacío = todas). */
  classes?: ClassId[];
  icon: string;
}

export const CATEGORIES: Record<ItemCategory, CategoryInfo> = {
  helm: { name: 'Casco', plural: 'Cascos', slots: ['helm'], icon: 'helm' },
  chest: { name: 'Pechera', plural: 'Pecheras', slots: ['chest'], icon: 'chest' },
  gloves: { name: 'Guantes', plural: 'Guantes', slots: ['gloves'], icon: 'gloves' },
  pants: { name: 'Pantalones', plural: 'Pantalones', slots: ['pants'], icon: 'pants' },
  boots: { name: 'Botas', plural: 'Botas', slots: ['boots'], icon: 'boots' },
  sword: { name: 'Espada', plural: 'Espadas', slots: ['weapon'], weapon: true, classes: ['warrior', 'hunter'], icon: 'sword' },
  axe: { name: 'Hacha', plural: 'Hachas', slots: ['weapon'], weapon: true, classes: ['warrior'], icon: 'axe' },
  staff: { name: 'Bastón', plural: 'Bastones', slots: ['weapon'], weapon: true, twoHanded: true, classes: ['sorcerer'], icon: 'staff' },
  bow: { name: 'Arco', plural: 'Arcos', slots: ['weapon'], weapon: true, twoHanded: true, classes: ['hunter'], icon: 'bow' },
  shield: { name: 'Escudo', plural: 'Escudos', slots: ['offhand'], classes: ['warrior'], icon: 'shield' },
  ring: { name: 'Anillo', plural: 'Anillos', slots: ['ring1', 'ring2'], icon: 'ring' },
  amulet: { name: 'Amuleto', plural: 'Amuletos', slots: ['amulet'], icon: 'amulet' },
};

export interface ItemAffix {
  stat: StatKey;
  value: number;
  /** 1 = mejor rango posible. */
  tier: number;
}

export interface Item {
  uid: string;
  base: string;
  category: ItemCategory;
  name: string;
  rarity: Rarity;
  itemLevel: number;
  reqLevel: number;
  /** Armas. */
  damage?: { min: number; max: number };
  /** Armaduras y escudos. */
  armor?: number;
  /** Estadísticas propias de la base (bloqueo del escudo, crítico del arco…). */
  implicit: StatBlock;
  affixes: ItemAffix[];
  /** Poder legendario o único (habilidad especial). */
  power?: string;
  uniqueId?: string;
  /** Texto de ambientación (únicos). */
  flavor?: string;
  /** Visto al recogerlo (para marcar nuevo en el inventario). */
  isNew?: boolean;
}
