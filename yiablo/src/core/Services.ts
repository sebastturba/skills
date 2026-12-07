import type { KeyboardControls } from '../input/KeyboardControls';
import type { Hud } from '../ui/Hud';
import type { TouchControls } from '../ui/TouchControls';

/**
 * Servicios que viven fuera de las escenas (DOM, entrada) y sobreviven a los
 * reinicios. Se registran en `game.registry` bajo SERVICES_KEY.
 */
export interface Services {
  touch: TouchControls;
  keyboard: KeyboardControls;
  hud: Hud;
  /** Densidad de píxeles usada por el lienzo. */
  dpr: number;
}

export const SERVICES_KEY = 'services';
