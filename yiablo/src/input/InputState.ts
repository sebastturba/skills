/**
 * Estado de entrada abstracto. Los controles táctiles y el teclado escriben
 * aquí; la escena de juego solo lee. Así la lógica no sabe de dónde vienen
 * las órdenes (útil para repeticiones o multijugador en el futuro).
 */
export interface InputState {
  /** Dirección de movimiento en espacio de pantalla, magnitud 0..1. */
  moveX: number;
  moveY: number;
  attackHeld: boolean;
  /** Pulsaciones de un solo uso: el consumidor las pone en false. */
  dodgePressed: boolean;
  skillPressed: [boolean, boolean, boolean, boolean];
  interactPressed: boolean;
  potionPressed: boolean;
}

export function createInputState(): InputState {
  return {
    moveX: 0,
    moveY: 0,
    attackHeld: false,
    dodgePressed: false,
    skillPressed: [false, false, false, false],
    interactPressed: false,
    potionPressed: false,
  };
}

/** Combina dos fuentes (táctil + teclado): gana la de mayor magnitud. */
export function mergeMove(
  a: { x: number; y: number },
  b: { x: number; y: number },
): { x: number; y: number } {
  return Math.hypot(a.x, a.y) >= Math.hypot(b.x, b.y) ? a : b;
}
