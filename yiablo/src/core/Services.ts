import type { KeyboardControls } from '../input/KeyboardControls';
import type { GameUI } from '../ui/GameUI';
import type { AudioEngine } from '../audio/AudioEngine';

/** Servicios compartidos entre escenas (interfaz DOM, entrada, audio). */
export interface Services {
  ui: GameUI;
  keyboard: KeyboardControls;
  audio: AudioEngine;
  dpr: number;
}

export const SERVICES_KEY = 'services';
