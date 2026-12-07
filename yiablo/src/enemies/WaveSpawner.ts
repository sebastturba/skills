import { ENEMY, SPAWN } from '../core/Constants';
import { distance, type Vec2 } from '../core/Iso';
import type { Rng } from '../core/Rng';

/**
 * Controla las oleadas: cuando no quedan enemigos vivos espera un momento
 * y lanza la siguiente, más numerosa. Lógica pura y probable.
 */
export class WaveSpawner {
  wave = 0;
  private waitMs = 0;
  private waiting = false;

  /** Devuelve cuántos enemigos generar en este frame (0 casi siempre). */
  update(dtMs: number, aliveCount: number): number {
    if (aliveCount > 0) return 0;
    if (!this.waiting) {
      this.waiting = true;
      this.waitMs = this.wave === 0 ? 600 : SPAWN.WAVE_DELAY_MS;
      return 0;
    }
    this.waitMs -= dtMs;
    if (this.waitMs > 0) return 0;
    this.waiting = false;
    this.wave++;
    return Math.min(ENEMY.MAX_ALIVE, SPAWN.FIRST_WAVE + (this.wave - 1) * SPAWN.WAVE_GROWTH);
  }
}

/** Elige celdas de aparición lejos del jugador y separadas entre sí. */
export function pickSpawnPoints(rng: Rng, floor: readonly Vec2[], player: Vec2, count: number): Vec2[] {
  const far = floor.filter((c) => distance(c, player) >= SPAWN.MIN_DIST_FROM_PLAYER);
  const pool = far.length >= count ? far : [...floor];
  const out: Vec2[] = [];
  let attempts = 0;
  while (out.length < count && attempts < count * 30) {
    attempts++;
    const c = rng.pick(pool);
    if (out.every((o) => distance(o, c) > 1.2)) out.push(c);
  }
  return out;
}
