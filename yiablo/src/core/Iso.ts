import { ISO } from './Constants';

/**
 * Matemática isométrica. La simulación ocurre en coordenadas de mundo
 * cartesianas (celdas); solo el render proyecta a pantalla. Separar ambas
 * cosas mantiene la lógica simple y la hace apta para red en el futuro.
 */
export interface Vec2 {
  x: number;
  y: number;
}

const HW = ISO.TILE_W / 2;
const HH = ISO.TILE_H / 2;

export function worldToScreen(wx: number, wy: number): Vec2 {
  return { x: (wx - wy) * HW, y: (wx + wy) * HH };
}

export function screenToWorld(sx: number, sy: number): Vec2 {
  return { x: (sx / HW + sy / HH) / 2, y: (sy / HH - sx / HW) / 2 };
}

/**
 * Convierte una dirección en pantalla (joystick: derecha = +x, abajo = +y)
 * a una dirección normalizada en el mundo, para que "arriba en el joystick"
 * sea "arriba en la pantalla".
 */
export function screenDirToWorldDir(dx: number, dy: number): Vec2 {
  const w = screenToWorld(dx * HW, dy * HH * 2);
  const len = Math.hypot(w.x, w.y);
  if (len < 1e-6) return { x: 0, y: 0 };
  return { x: w.x / len, y: w.y / len };
}

/** Profundidad de dibujo: lo que está más "abajo" en pantalla se dibuja encima. */
export function isoDepth(wx: number, wy: number): number {
  return (wx + wy) * 100;
}

export function length(v: Vec2): number {
  return Math.hypot(v.x, v.y);
}

export function normalize(v: Vec2): Vec2 {
  const l = Math.hypot(v.x, v.y);
  return l < 1e-6 ? { x: 0, y: 0 } : { x: v.x / l, y: v.y / l };
}

export function distance(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
