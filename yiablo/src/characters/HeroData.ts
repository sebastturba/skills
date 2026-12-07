import type { ClassId } from '../core/types';
import type { Attributes } from '../data/classes';
import { CLASSES } from '../data/classes';
import { TREES } from '../data/trees';
import { Rng } from '../core/Rng';
import { generateItem } from '../items/generator';
import type { EquipSlot, Item, ItemCategory } from '../items/types';

export const INVENTORY_SIZE = 40;
export const LOADOUT_SIZE = 4;
export const MAX_POTIONS = 5;

/** Estado de misión guardado. */
export interface QuestProgress {
  id: string;
  state: 'active' | 'ready' | 'done';
  progress: number;
}

/**
 * Todo lo que se guarda de un personaje. Datos puros y serializables:
 * el SaveSystem lo escribe tal cual y el futuro servidor podrá validarlo.
 */
export interface HeroData {
  version: 1;
  id: string;
  name: string;
  classId: ClassId;
  level: number;
  xp: number;
  gold: number;
  /** Puntos asignados por el jugador (además de los de clase/nivel). */
  allocated: Attributes;
  attributePoints: number;
  skillPoints: number;
  /** Puntos extra obtenidos en misiones. */
  bonusSkillPoints: number;
  tree: string[];
  /** Habilidades en los 4 botones. */
  loadout: Array<string | null>;
  inventory: Array<Item | null>;
  equipment: Partial<Record<EquipSlot, Item>>;
  potions: number;
  /** Materiales de despiece por rareza. */
  materials: { common: number; arcane: number; ancient: number };
  quests: QuestProgress[];
  /** Zonas: índice más alto desbloqueado y mejor dificultad superada por zona. */
  zones: { unlocked: number; cleared: number[] };
  difficulty: number;
  /** Fragmentos de mapa coleccionables (recurso de zona). */
  shards: Record<string, number>;
  stats: { kills: number; deaths: number; playMs: number; bossKills: number; legendaries: number };
  createdAt: number;
  updatedAt: number;
}

/** Arma inicial de cada clase (normal, nivel 1). */
const STARTER_WEAPON: Record<ClassId, ItemCategory> = { warrior: 'sword', sorcerer: 'staff', hunter: 'bow' };

function starterWeapon(classId: ClassId, id: string): Item {
  let seed = 7;
  for (const ch of id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  return generateItem(new Rng(seed), { itemLevel: 1, category: STARTER_WEAPON[classId], rarity: 'normal' });
}

export function createHero(classId: ClassId, name: string, id: string): HeroData {
  const cls = CLASSES[classId];
  const loadout: Array<string | null> = [...cls.startingSkills];
  while (loadout.length < LOADOUT_SIZE) loadout.push(null);
  return {
    version: 1,
    id,
    name,
    classId,
    level: 1,
    xp: 0,
    gold: 0,
    allocated: { strength: 0, dexterity: 0, intelligence: 0, vitality: 0 },
    attributePoints: 0,
    skillPoints: 0,
    bonusSkillPoints: 0,
    tree: [TREES[classId].start],
    loadout,
    inventory: new Array(INVENTORY_SIZE).fill(null),
    equipment: { weapon: starterWeapon(classId, id) },
    potions: 3,
    materials: { common: 0, arcane: 0, ancient: 0 },
    quests: [],
    zones: { unlocked: 0, cleared: [-1, -1, -1, -1, -1] },
    difficulty: 0,
    shards: {},
    stats: { kills: 0, deaths: 0, playMs: 0, bossKills: 0, legendaries: 0 },
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

/** Habilidades que el personaje puede usar: básica, iniciales y del árbol. */
export function unlockedSkills(hero: HeroData): string[] {
  const cls = CLASSES[hero.classId];
  const tree = TREES[hero.classId];
  const out = new Set<string>(cls.startingSkills);
  for (const id of hero.tree) {
    const s = tree.nodes[id]?.skill;
    if (s) out.add(s);
  }
  return [...out];
}
