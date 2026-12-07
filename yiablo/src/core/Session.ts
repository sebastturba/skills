import type { HeroData } from '../characters/HeroData';
import { SaveSystem, type Settings } from '../save/SaveSystem';

/** Qué nivel cargar al (re)arrancar la escena de juego. */
export type LevelRequest = { kind: 'camp' } | { kind: 'dungeon'; zone: number; tier: number; seed: number };

const AUTOSAVE_MS = 30000;

/**
 * Partida en curso: personaje, ranura, ajustes y nivel. Sobrevive a los
 * reinicios de escena (cambiar de zona, morir) y decide cuándo guardar.
 */
class SessionStore {
  hero: HeroData | null = null;
  slot = 0;
  settings: Settings = SaveSystem.loadSettings();
  level: LevelRequest = { kind: 'camp' };
  private dirty = false;
  private sinceSave = 0;

  start(hero: HeroData, slot: number): void {
    this.hero = hero;
    this.slot = slot;
    this.level = { kind: 'camp' };
    this.save();
  }

  /** Marca cambios para el siguiente guardado automático. */
  markDirty(): void {
    this.dirty = true;
  }

  tick(dtMs: number): void {
    if (!this.hero) return;
    this.hero.stats.playMs += dtMs;
    this.sinceSave += dtMs;
    if (this.sinceSave >= AUTOSAVE_MS && this.dirty) this.save();
  }

  save(): boolean {
    if (!this.hero) return false;
    this.dirty = false;
    this.sinceSave = 0;
    return SaveSystem.save(this.slot, this.hero);
  }

  saveSettings(): void {
    SaveSystem.saveSettings(this.settings);
  }
}

export const Session = new SessionStore();
