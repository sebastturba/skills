import Phaser from 'phaser';
import { ART_SCALE } from '../../../core/Constants';
import { drawBeast } from './Beast';
import { drawHumanoid } from './Humanoid';
import { poseFor } from './poses';
import { ANIMS, type AnimName, type BeastLook, type HumanoidLook } from './types';

/** Ancho del fotograma: el dibujo ocupa 48 en el centro; el margen da sitio a armas y caídas. */
export const FRAME_W = 64;
const DRAW_OFFSET_X = (FRAME_W - 48) / 2;
export const FRAME_H = 64;
export const FEET_Y = 60;

export type Look = { rig: 'humanoid'; look: HumanoidLook } | { rig: 'beast'; look: BeastLook };

const ORDER: AnimName[] = ['idle', 'walk', 'attack', 'cast', 'death'];
export const FRAMES_PER_ROW = ORDER.reduce((n, a) => n + ANIMS[a], 0);

export function frameName(anim: AnimName, frame: number, back: boolean): string {
  return `${anim}${frame}${back ? 'b' : 'f'}`;
}

/** Dibuja la hoja completa en un contexto 2D (también lo usa la vista previa). */
export function paintSheet(ctx: CanvasRenderingContext2D, spec: Look, scale: number): void {
  const fw = FRAME_W * scale;
  const fh = FRAME_H * scale;
  for (let row = 0; row < 2; row++) {
    const back = row === 1;
    let col = 0;
    for (const anim of ORDER) {
      for (let f = 0; f < ANIMS[anim]; f++) {
        ctx.save();
        ctx.translate(col * fw, row * fh);
        ctx.scale(scale, scale);
        ctx.translate(DRAW_OFFSET_X, 0);
        const weapon = spec.rig === 'humanoid' ? spec.look.weapon : 'none';
        const pose = poseFor(anim, f, weapon);
        if (spec.rig === 'humanoid') drawHumanoid(ctx, spec.look, pose, back);
        else drawBeast(ctx, spec.look, pose);
        ctx.restore();
        col++;
      }
    }
  }
}

/**
 * Genera (o regenera) una hoja de sprites en el gestor de texturas, con un
 * fotograma con nombre por animación/fotograma/vista.
 * `scale` permite personajes más grandes (jefes) con el mismo esqueleto.
 */
export function buildSheet(scene: Phaser.Scene, key: string, spec: Look, scale = 1): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const px = ART_SCALE * scale;
  const fw = Math.ceil(FRAME_W * px);
  const fh = Math.ceil(FRAME_H * px);
  const tex = scene.textures.createCanvas(key, fw * FRAMES_PER_ROW, fh * 2);
  if (!tex) throw new Error(`No se pudo crear la hoja ${key}`);
  const ctx = tex.getContext();
  paintSheet(ctx, spec, px);
  tex.refresh();
  for (let row = 0; row < 2; row++) {
    let col = 0;
    for (const anim of ORDER) {
      for (let f = 0; f < ANIMS[anim]; f++) {
        tex.add(frameName(anim, f, row === 1), 0, col * fw, row * fh, fw, fh);
        col++;
      }
    }
  }
}
