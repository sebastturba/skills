import { createHero, INVENTORY_SIZE, type HeroData } from '../characters/HeroData';
import { TREES } from '../data/trees';

/**
 * Guardado en localStorage (disponible en Safari iOS, también instalado en
 * pantalla de inicio). Tres ranuras de personaje y los ajustes aparte.
 * Los datos se validan al cargar: una partida corrupta no rompe el juego.
 */
export const SLOT_COUNT = 3;
const SLOT_KEY = (i: number) => `ashenfall.slot.${i}`;
const SETTINGS_KEY = 'ashenfall.settings';
const LAST_KEY = 'ashenfall.last';

export interface Settings {
  musicVolume: number;
  sfxVolume: number;
  /** 0 bajo, 1 medio, 2 alto. */
  quality: number;
  damageNumbers: boolean;
  autoPickup: boolean;
  screenShake: boolean;
  showFps: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  musicVolume: 0.5,
  sfxVolume: 0.8,
  quality: 2,
  damageNumbers: true,
  autoPickup: true,
  screenShake: true,
  showFps: false,
};

function storage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

/** Completa campos que falten (partidas de versiones anteriores). */
export function migrate(raw: unknown): HeroData | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<HeroData>;
  if (r.version !== 1 || !r.classId || !(r.classId in TREES) || typeof r.level !== 'number') return null;
  const base = createHero(r.classId, r.name ?? 'Héroe', r.id ?? 'x');
  const hero: HeroData = { ...base, ...r } as HeroData;
  if (!Array.isArray(hero.inventory)) hero.inventory = base.inventory;
  while (hero.inventory.length < INVENTORY_SIZE) hero.inventory.push(null);
  hero.zones = { ...base.zones, ...(r.zones ?? {}) };
  hero.stats = { ...base.stats, ...(r.stats ?? {}) };
  hero.materials = { ...base.materials, ...(r.materials ?? {}) };
  hero.tree = Array.isArray(r.tree) && r.tree.length ? r.tree.filter((id) => id in TREES[hero.classId].nodes) : base.tree;
  if (!hero.tree.includes(TREES[hero.classId].start)) hero.tree.unshift(TREES[hero.classId].start);
  return hero;
}

export const SaveSystem = {
  load(slot: number): HeroData | null {
    const s = storage();
    if (!s) return null;
    try {
      const txt = s.getItem(SLOT_KEY(slot));
      return txt ? migrate(JSON.parse(txt)) : null;
    } catch (err) {
      console.warn('Partida dañada en la ranura', slot, err);
      return null;
    }
  },

  save(slot: number, hero: HeroData): boolean {
    const s = storage();
    if (!s) return false;
    try {
      hero.updatedAt = Date.now();
      s.setItem(SLOT_KEY(slot), JSON.stringify(hero));
      s.setItem(LAST_KEY, String(slot));
      return true;
    } catch (err) {
      console.warn('No se pudo guardar', err);
      return false;
    }
  },

  remove(slot: number): void {
    storage()?.removeItem(SLOT_KEY(slot));
  },

  list(): Array<HeroData | null> {
    return Array.from({ length: SLOT_COUNT }, (_, i) => this.load(i));
  },

  lastSlot(): number {
    const v = Number(storage()?.getItem(LAST_KEY));
    return Number.isInteger(v) && v >= 0 && v < SLOT_COUNT ? v : -1;
  },

  loadSettings(): Settings {
    try {
      const txt = storage()?.getItem(SETTINGS_KEY);
      return { ...DEFAULT_SETTINGS, ...(txt ? JSON.parse(txt) : {}) };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  },

  saveSettings(settings: Settings): void {
    try {
      storage()?.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      /* sin espacio: los ajustes no son críticos */
    }
  },
};
