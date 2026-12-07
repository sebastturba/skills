import Phaser from 'phaser';
import { ART_SCALE } from '../../core/Constants';
import { Rng } from '../../core/Rng';

export type Draw = (ctx: CanvasRenderingContext2D, rng: Rng) => void;

/**
 * Crea una textura dibujando en un canvas. El dibujo se hace en unidades
 * lógicas; el canvas real es ART_SCALE veces mayor.
 */
export function makeTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: Draw,
  seed = 1,
): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, Math.ceil(width * ART_SCALE), Math.ceil(height * ART_SCALE));
  if (!tex) throw new Error(`No se pudo crear la textura ${key}`);
  const ctx = tex.getContext();
  ctx.save();
  ctx.scale(ART_SCALE, ART_SCALE);
  draw(ctx, new Rng(seed));
  ctx.restore();
  tex.refresh();
}

export function diamondPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
}

export function poly(ctx: CanvasRenderingContext2D, pts: number[]): void {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
}

export function rgba(r: number, g: number, b: number, a = 1): string {
  return `rgba(${r | 0},${g | 0},${b | 0},${a})`;
}

/** Salpica puntos de ruido dentro del trazado actual (ya recortado). */
export function speckle(
  ctx: CanvasRenderingContext2D,
  rng: Rng,
  x: number,
  y: number,
  w: number,
  h: number,
  count: number,
  light: string,
  dark: string,
): void {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = rng.chance(0.5) ? light : dark;
    const s = rng.range(0.6, 1.8);
    ctx.fillRect(x + rng.next() * w, y + rng.next() * h, s, s * 0.7);
  }
}
