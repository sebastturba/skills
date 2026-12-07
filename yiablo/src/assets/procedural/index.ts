import Phaser from 'phaser';
import { createCharacterTextures } from './characters';
import { createEffectTextures } from './effects';
import { createEnvironmentTextures } from './environment';

/**
 * Genera todas las texturas de la fase actual. Son arte provisional hecho
 * por código; se sustituirán por hojas de sprites animadas (atlas) en la
 * Fase 5 sin cambiar las claves de textura.
 */
export function createAllTextures(scene: Phaser.Scene): void {
  createEnvironmentTextures(scene);
  createCharacterTextures(scene);
  createEffectTextures(scene);
}

export { CHAR_FEET_Y, CHAR_H, CHAR_W } from './characters';
export { FLOOR_VARIANTS, WALL_VARIANTS } from './environment';
