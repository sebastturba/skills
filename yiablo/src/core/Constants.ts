/**
 * Todas las constantes de configuración del juego.
 * Ningún sistema debe tener números mágicos: se definen aquí.
 */

/** Proyección isométrica 2:1. Una celda del mundo mide 1×1 unidades. */
export const ISO = {
  TILE_W: 64,
  TILE_H: 32,
  WALL_H: 44,
} as const;

/** Límite de densidad de píxeles: 3x en iPhone cuesta batería sin ganancia visible. */
export const MAX_DPR = 2;

/** Altura visible objetivo en píxeles de diseño; la cámara ajusta el zoom. */
export const VIEW = {
  DESIGN_HEIGHT: 400,
  MIN_ZOOM: 0.8,
  MAX_ZOOM: 1.6,
} as const;

export const SIM = {
  /** Paso máximo en ms: evita saltos tras pausas o caídas de FPS. */
  MAX_DELTA_MS: 50,
} as const;

export const PLAYER = {
  RADIUS: 0.3,
  DODGE_SPEED_MULT: 3.2,
  DODGE_DURATION_MS: 260,
  DODGE_COOLDOWN_MS: 900,
  /** Distancia a la que el ataque básico se orienta solo hacia el enemigo más cercano. */
  AUTO_AIM_RANGE: 2.6,
  HIT_FLASH_MS: 120,
  INVULN_AFTER_HIT_MS: 350,
} as const;

export const ENEMY = {
  MAX_ALIVE: 12,
  SEPARATION: 0.7,
  CORPSE_FADE_MS: 900,
  HEALTHBAR_W: 34,
  HEALTHBAR_H: 4,
} as const;

export const SPAWN = {
  FIRST_WAVE: 4,
  WAVE_GROWTH: 2,
  WAVE_DELAY_MS: 2500,
  MIN_DIST_FROM_PLAYER: 6,
} as const;

export const ARENA = {
  WIDTH: 26,
  HEIGHT: 26,
  PILLAR_ATTEMPTS: 22,
  BRAZIERS: 6,
} as const;

export const FX = {
  DAMAGE_TEXT_MS: 700,
  MAX_EMBERS: 40,
} as const;

/** Orden de dibujo: el mundo isométrico usa x+y; las capas fijas quedan por encima. */
export const DEPTH = {
  FLOOR: -100000,
  WORLD_BASE: 0,
  OVERLAY: 900000,
  LIGHTING: 950000,
} as const;

/**
 * Las texturas procedurales se dibujan a esta escala y los sprites se
 * muestran a 1/ART_SCALE: nitidez en pantallas Retina sin cambiar tamaños lógicos.
 */
export const ART_SCALE = 2;
