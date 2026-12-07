import { createInputState, type InputState } from './InputState';

/**
 * Teclado para escritorio: WASD/flechas mover, Espacio/J atacar,
 * Mayús/K esquivar, 1-4 habilidades, E usar, Q poción, I/C/T/M/L paneles.
 */
const PANEL_KEYS: Record<string, string> = { i: 'inventory', c: 'character', t: 'tree', m: 'map', l: 'quests', escape: 'menu' };

export class KeyboardControls {
  readonly state: InputState = createInputState();
  /** Atajos de paneles (I, C, T, M, L, Esc). */
  onPanelKey: ((panel: string) => void) | null = null;
  private readonly down = new Set<string>();

  private readonly onDown = (e: KeyboardEvent) => {
    if (e.repeat) return;
    // No robar teclas a los campos de texto (nombre del personaje).
    if (e.target instanceof HTMLInputElement) return;
    const k = e.key.toLowerCase();
    this.down.add(k);
    if (k === 'shift' || k === 'k') this.state.dodgePressed = true;
    if (k === 'e' || k === 'f') this.state.interactPressed = true;
    if (k === 'q') this.state.potionPressed = true;
    const panel = PANEL_KEYS[k];
    if (panel) this.onPanelKey?.(panel);
    const n = Number(k);
    if (n >= 1 && n <= 4) this.state.skillPressed[n - 1] = true;
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    this.refresh();
  };

  private readonly onUp = (e: KeyboardEvent) => {
    this.down.delete(e.key.toLowerCase());
    this.refresh();
  };

  private readonly onBlur = () => {
    this.down.clear();
    this.refresh();
  };

  constructor() {
    window.addEventListener('keydown', this.onDown);
    window.addEventListener('keyup', this.onUp);
    window.addEventListener('blur', this.onBlur);
  }

  private refresh(): void {
    const has = (...keys: string[]) => keys.some((k) => this.down.has(k));
    const x = (has('d', 'arrowright') ? 1 : 0) - (has('a', 'arrowleft') ? 1 : 0);
    const y = (has('s', 'arrowdown') ? 1 : 0) - (has('w', 'arrowup') ? 1 : 0);
    const len = Math.hypot(x, y) || 1;
    this.state.moveX = x / len;
    this.state.moveY = y / len;
    this.state.attackHeld = has(' ', 'j');
  }

  destroy(): void {
    window.removeEventListener('keydown', this.onDown);
    window.removeEventListener('keyup', this.onUp);
    window.removeEventListener('blur', this.onBlur);
  }
}
