import type { ClassId } from '../core/types';
import type { Rng } from '../core/Rng';
import { affixesFor, affixTier, affixValue, type AffixDef } from './affixes';
import { BASES, BASE_BY_ID, baseScale, type ItemBase } from './bases';
import { POWERS, POWER_IDS } from './powers';
import { UNIQUES, WORLD_UNIQUES } from './uniques';
import { CATEGORIES, RARITIES, RARITY_INFO, type Item, type ItemAffix, type ItemCategory, type Rarity } from './types';

export interface RollOptions {
  itemLevel: number;
  /** Hallazgo mágico (0.5 = +50 %). */
  magicFind?: number;
  category?: ItemCategory;
  rarity?: Rarity;
  minRarity?: Rarity;
  /** Sesgo hacia objetos que la clase puede usar. */
  classId?: ClassId;
}

const BASE_WEIGHTS: Record<Exclude<Rarity, 'unique'>, number> = {
  normal: 58,
  magic: 29,
  rare: 9.5,
  epic: 2.6,
  legendary: 0.9,
};

/** Calidad del daño o armadura de la base según la rareza. */
const RARITY_QUALITY: Record<Rarity, number> = { normal: 1, magic: 1.05, rare: 1.1, epic: 1.18, legendary: 1.25, unique: 1.3 };
/** Potencia de los afijos según la rareza. */
const AFFIX_BOOST: Record<Rarity, number> = { normal: 1, magic: 1.05, rare: 1, epic: 1.15, legendary: 1.2, unique: 1 };

export function rollRarity(rng: Rng, magicFind = 0, minRarity: Rarity = 'normal'): Rarity {
  const minIdx = RARITIES.indexOf(minRarity);
  const w: Array<[Rarity, number]> = [
    ['normal', BASE_WEIGHTS.normal],
    ['magic', BASE_WEIGHTS.magic * (1 + magicFind)],
    ['rare', BASE_WEIGHTS.rare * (1 + magicFind * 1.2)],
    ['epic', BASE_WEIGHTS.epic * (1 + magicFind * 1.5)],
    ['legendary', BASE_WEIGHTS.legendary * (1 + magicFind * 1.5)],
  ];
  const pool = w.filter(([r]) => RARITIES.indexOf(r) >= minIdx);
  const total = pool.reduce((s, [, x]) => s + x, 0);
  let roll = rng.next() * total;
  for (const [r, x] of pool) {
    roll -= x;
    if (roll <= 0) return r;
  }
  return pool[pool.length - 1][0];
}

function usableCategories(classId: ClassId): ItemCategory[] {
  return (Object.keys(CATEGORIES) as ItemCategory[]).filter((c) => {
    const cls = CATEGORIES[c].classes;
    return !cls || cls.includes(classId);
  });
}

function pickCategory(rng: Rng, opts: RollOptions): ItemCategory {
  if (opts.category) return opts.category;
  const all = Object.keys(CATEGORIES) as ItemCategory[];
  // 70 % de los objetos son utilizables por la clase del jugador: menos frustración.
  if (opts.classId && rng.chance(0.7)) return rng.pick(usableCategories(opts.classId));
  return rng.pick(all);
}

/** La mejor base disponible para el nivel, con un 30 % de bajar una. */
function pickBase(rng: Rng, category: ItemCategory, itemLevel: number): ItemBase {
  const options = BASES.filter((b) => b.category === category && b.level <= itemLevel).sort((a, b) => b.level - a.level);
  if (options.length === 0) return BASES.find((b) => b.category === category)!;
  if (options.length > 1 && rng.chance(0.3)) return options[1];
  return options[0];
}

let uidCounter = 0;
function makeUid(rng: Rng): string {
  uidCounter = (uidCounter + 1) % 1296;
  return `${Math.floor(rng.next() * 2 ** 32).toString(36)}${uidCounter.toString(36)}`;
}

const RARE_A = ['Desgarro', 'Augurio', 'Lamento', 'Ruina', 'Presagio', 'Ocaso', 'Grito', 'Ceniza', 'Juicio', 'Pesadumbre', 'Vigilia', 'Agonía', 'Penumbra', 'Ira'];
const RARE_B = ['Sombrío', 'Carmesí', 'Eterno', 'del Cuervo', 'de Hueso', 'Ancestral', 'Maldito', 'de Hierro', 'del Alba', 'Abisal', 'del Lobo', 'Sepulcral'];

/** Sufijo para objetos mágicos según su afijo principal. */
const MAGIC_SUFFIX: Partial<Record<string, string>> = {
  strength: 'del Oso', dexterity: 'del Halcón', intelligence: 'del Búho', vitality: 'de la Ballena',
  life: 'de Vigor', lifeRegen: 'de Regeneración', armor: 'de Protección', resFire: 'de la Salamandra',
  resCold: 'del Yeti', resLightning: 'del Pararrayos', resPoison: 'del Antídoto', critChance: 'del Verdugo',
  critMulti: 'de la Masacre', attackSpeed: 'de Celeridad', moveSpeed: 'del Viajero', damage: 'de Ruina',
  dmgFire: 'Ardiente', dmgCold: 'Helado', dmgLightning: 'Tronante', dmgPoison: 'Venenoso', lifeOnHit: 'Vampírico',
  goldFind: 'de la Avaricia', magicFind: 'de la Fortuna', thorns: 'de Espinas', cdr: 'de la Prisa',
};

function rollAffixes(rng: Rng, category: ItemCategory, itemLevel: number, rarity: Rarity): ItemAffix[] {
  const [lo, hi] = RARITY_INFO[rarity].affixes;
  const n = rng.int(lo, hi);
  const pool = [...affixesFor(category)];
  const out: ItemAffix[] = [];
  // Rarezas altas tiran con mejor suelo de calidad.
  const floor = rarity === 'legendary' ? 0.35 : rarity === 'epic' ? 0.25 : 0;
  while (out.length < n && pool.length) {
    const total = pool.reduce((s, a) => s + a.weight, 0);
    let r = rng.next() * total;
    let idx = 0;
    for (; idx < pool.length; idx++) {
      r -= pool[idx].weight;
      if (r <= 0) break;
    }
    const def: AffixDef = pool.splice(Math.min(idx, pool.length - 1), 1)[0];
    const roll = floor + rng.next() * (1 - floor);
    out.push({ stat: def.stat, value: affixValue(def, itemLevel, roll, AFFIX_BOOST[rarity]), tier: affixTier(roll) });
  }
  return out;
}

function pickPower(rng: Rng, classId?: ClassId): string {
  const usable = POWER_IDS.filter((id) => !POWERS[id].classId || POWERS[id].classId === classId);
  return rng.pick(classId ? usable : POWER_IDS);
}

function scaled(base: ItemBase, itemLevel: number, rarity: Rarity): Pick<Item, 'damage' | 'armor'> {
  const k = baseScale(base, itemLevel) * RARITY_QUALITY[rarity];
  return {
    damage: base.damage ? { min: Math.round(base.damage[0] * k), max: Math.round(base.damage[1] * k) } : undefined,
    armor: base.armor ? Math.round(base.armor * k) : undefined,
  };
}

export function requiredLevel(itemLevel: number, base: ItemBase): number {
  return Math.max(1, base.level, Math.round(itemLevel * 0.85));
}

/** Genera un objeto aleatorio. Determinista para una misma secuencia del Rng. */
export function generateItem(rng: Rng, opts: RollOptions): Item {
  const itemLevel = Math.max(1, Math.round(opts.itemLevel));
  const rarity = opts.rarity ?? rollRarity(rng, opts.magicFind ?? 0, opts.minRarity);
  if (rarity === 'unique') return generateUnique(rng, rng.pick(WORLD_UNIQUES), itemLevel);
  const category = pickCategory(rng, opts);
  const base = pickBase(rng, category, itemLevel);
  const affixes = rollAffixes(rng, category, itemLevel, rarity);
  const power = rarity === 'legendary' ? pickPower(rng, opts.classId) : undefined;

  let name = base.name;
  if (rarity === 'magic') {
    const suffix = affixes.map((a) => MAGIC_SUFFIX[a.stat]).find(Boolean);
    if (suffix) name = `${base.name} ${suffix}`;
  } else if (rarity === 'rare' || rarity === 'epic') {
    name = `${rng.pick(RARE_A)} ${rng.pick(RARE_B)}`;
  } else if (rarity === 'legendary' && power) {
    name = `${base.name} ${POWERS[power].name}`;
  }

  return {
    uid: makeUid(rng),
    base: base.id,
    category,
    name,
    rarity,
    itemLevel,
    reqLevel: requiredLevel(itemLevel, base),
    ...scaled(base, itemLevel, rarity),
    implicit: { ...(base.implicit ?? {}) },
    affixes,
    power,
  };
}

/** Crea un único concreto. Su nivel no baja del nivel de diseño. */
export function generateUnique(rng: Rng, uniqueId: string, itemLevel = 1): Item {
  const u = UNIQUES[uniqueId];
  if (!u) throw new Error(`Único desconocido: ${uniqueId}`);
  const base = BASE_BY_ID[u.base];
  const ilvl = Math.max(u.level, itemLevel);
  // Los únicos escalan un poco con el nivel en que caen.
  const k = 1 + (ilvl - u.level) * 0.03;
  const affixes: ItemAffix[] = Object.entries(u.stats).map(([stat, value]) => ({
    stat: stat as ItemAffix['stat'],
    value: Number.isInteger(value) ? Math.round((value as number) * k) : Math.round((value as number) * 1000) / 1000,
    tier: 1,
  }));
  return {
    uid: makeUid(rng),
    base: base.id,
    category: base.category,
    name: u.name,
    rarity: 'unique',
    itemLevel: ilvl,
    reqLevel: requiredLevel(u.level, base),
    ...scaled(base, ilvl, 'unique'),
    implicit: { ...(base.implicit ?? {}) },
    affixes,
    power: u.power,
    uniqueId: u.id,
    flavor: u.flavor,
  };
}

/** Precio de venta en oro. */
export function itemValue(item: Item): number {
  return Math.round((4 + item.itemLevel * 2.5) * RARITY_INFO[item.rarity].value);
}
