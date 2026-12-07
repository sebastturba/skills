import Phaser from 'phaser';
import { ISO } from '../../core/Constants';
import { diamondPath, makeTexture, poly, rgba, speckle } from './canvas';

const TW = ISO.TILE_W;
const TH = ISO.TILE_H;
const WH = ISO.WALL_H;

export const FLOOR_VARIANTS = 4;
export const WALL_VARIANTS = 3;

/** Losas de cripta: piedra fría con grietas, juntas y musgo ocasional. */
function floorTile(scene: Phaser.Scene, key: string, seed: number, mossy: boolean): void {
  makeTexture(
    scene,
    key,
    TW,
    TH,
    (ctx, rng) => {
      diamondPath(ctx, TW / 2, TH / 2, TW, TH);
      ctx.save();
      ctx.clip();
      const base = 30 + rng.int(-4, 4);
      const g = ctx.createLinearGradient(0, 0, TW, TH);
      g.addColorStop(0, rgba(base + 10, base + 8, base + 12));
      g.addColorStop(1, rgba(base - 6, base - 8, base - 4));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, TW, TH);

      // Cuatro losas por celda: juntas en isométrico.
      ctx.strokeStyle = rgba(8, 7, 10, 0.85);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(TW / 4, TH / 4);
      ctx.lineTo((TW * 3) / 4, (TH * 3) / 4);
      ctx.moveTo((TW * 3) / 4, TH / 4);
      ctx.lineTo(TW / 4, (TH * 3) / 4);
      ctx.stroke();

      speckle(ctx, rng, 0, 0, TW, TH, 70, rgba(90, 86, 96, 0.35), rgba(0, 0, 0, 0.35));

      // Grietas.
      const cracks = rng.int(0, 2);
      ctx.strokeStyle = rgba(5, 4, 6, 0.9);
      for (let i = 0; i < cracks; i++) {
        let x = rng.range(10, TW - 10);
        let y = rng.range(6, TH - 6);
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let s = 0; s < 4; s++) {
          x += rng.range(-7, 7);
          y += rng.range(-3, 3);
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      if (mossy) {
        for (let i = 0; i < 26; i++) {
          ctx.fillStyle = rgba(40 + rng.int(0, 20), 58 + rng.int(0, 25), 30, rng.range(0.25, 0.55));
          ctx.beginPath();
          ctx.arc(rng.range(8, TW - 8), rng.range(4, TH - 4), rng.range(0.8, 2.6), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Bisel: luz arriba, sombra abajo.
      ctx.strokeStyle = rgba(110, 104, 118, 0.25);
      ctx.beginPath();
      ctx.moveTo(0.5, TH / 2);
      ctx.lineTo(TW / 2, 0.5);
      ctx.lineTo(TW - 0.5, TH / 2);
      ctx.stroke();
      ctx.strokeStyle = rgba(0, 0, 0, 0.6);
      ctx.beginPath();
      ctx.moveTo(0.5, TH / 2);
      ctx.lineTo(TW / 2, TH - 0.5);
      ctx.lineTo(TW - 0.5, TH / 2);
      ctx.stroke();
    },
    seed,
  );
}

/** Bloque de muro: sillares con caras iluminadas de forma distinta. */
function wallBlock(scene: Phaser.Scene, key: string, seed: number): void {
  makeTexture(
    scene,
    key,
    TW,
    TH + WH,
    (ctx, rng) => {
      const faces: Array<{ pts: number[]; light: number; flip: boolean }> = [
        { pts: [0, TH / 2, TW / 2, TH, TW / 2, TH + WH, 0, TH / 2 + WH], light: 34, flip: false },
        { pts: [TW / 2, TH, TW, TH / 2, TW, TH / 2 + WH, TW / 2, TH + WH], light: 22, flip: true },
      ];
      for (const f of faces) {
        poly(ctx, f.pts);
        ctx.save();
        ctx.clip();
        const g = ctx.createLinearGradient(0, TH / 2, 0, TH + WH);
        g.addColorStop(0, rgba(f.light + 14, f.light + 10, f.light + 18));
        g.addColorStop(1, rgba(f.light - 10, f.light - 12, f.light - 8));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, TW, TH + WH);
        // Hiladas de sillares siguiendo la pendiente de la cara.
        const slope = f.flip ? -0.5 : 0.5;
        const x0 = f.flip ? TW / 2 : 0;
        ctx.strokeStyle = rgba(6, 5, 8, 0.8);
        ctx.lineWidth = 1;
        const rows = 4;
        for (let r = 1; r < rows; r++) {
          const yOff = TH / 2 + (r * WH) / rows + (f.flip ? TH / 2 : 0);
          ctx.beginPath();
          ctx.moveTo(x0, yOff);
          ctx.lineTo(x0 + TW / 2, yOff + slope * (TW / 2));
          ctx.stroke();
        }
        for (let r = 0; r < rows; r++) {
          const offset = r % 2 === 0 ? 0 : 8;
          for (let c = offset + 10; c < TW / 2; c += 16) {
            const yTop = TH / 2 + (r * WH) / rows + (f.flip ? TH / 2 : 0) + slope * c;
            ctx.beginPath();
            ctx.moveTo(x0 + c, yTop);
            ctx.lineTo(x0 + c, yTop + WH / rows);
            ctx.stroke();
          }
        }
        speckle(ctx, rng, 0, TH / 2, TW, WH + TH / 2, 60, rgba(120, 112, 126, 0.25), rgba(0, 0, 0, 0.4));
        ctx.restore();
      }

      // Tapa superior.
      diamondPath(ctx, TW / 2, TH / 2, TW, TH);
      ctx.save();
      ctx.clip();
      const top = ctx.createLinearGradient(0, 0, 0, TH);
      top.addColorStop(0, rgba(72, 68, 78));
      top.addColorStop(1, rgba(52, 48, 58));
      ctx.fillStyle = top;
      ctx.fillRect(0, 0, TW, TH);
      speckle(ctx, rng, 0, 0, TW, TH, 50, rgba(140, 132, 146, 0.35), rgba(0, 0, 0, 0.35));
      ctx.restore();
      ctx.strokeStyle = rgba(150, 140, 160, 0.35);
      ctx.beginPath();
      ctx.moveTo(0.5, TH / 2);
      ctx.lineTo(TW / 2, 0.5);
      ctx.lineTo(TW - 0.5, TH / 2);
      ctx.stroke();
      // Arista frontal y base en sombra.
      ctx.strokeStyle = rgba(0, 0, 0, 0.55);
      ctx.beginPath();
      ctx.moveTo(TW / 2, TH);
      ctx.lineTo(TW / 2, TH + WH);
      ctx.stroke();
    },
    seed,
  );
}

function brazier(scene: Phaser.Scene): void {
  makeTexture(scene, 'brazier', 28, 40, (ctx) => {
    // Trípode de hierro.
    ctx.strokeStyle = rgba(30, 26, 26);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(14, 22);
    ctx.lineTo(5, 39);
    ctx.moveTo(14, 22);
    ctx.lineTo(23, 39);
    ctx.moveTo(14, 22);
    ctx.lineTo(14, 39);
    ctx.stroke();
    // Cuenco.
    const g = ctx.createLinearGradient(0, 14, 0, 26);
    g.addColorStop(0, rgba(70, 60, 56));
    g.addColorStop(1, rgba(22, 18, 18));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(14, 16, 12, 4, 0, 0, Math.PI);
    ctx.lineTo(20, 24);
    ctx.lineTo(8, 24);
    ctx.closePath();
    ctx.fill();
    // Brasas.
    const coals = ctx.createRadialGradient(14, 15, 1, 14, 15, 11);
    coals.addColorStop(0, rgba(255, 220, 140));
    coals.addColorStop(0.5, rgba(230, 90, 30));
    coals.addColorStop(1, rgba(80, 20, 10));
    ctx.fillStyle = coals;
    ctx.beginPath();
    ctx.ellipse(14, 15, 11, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** Restos en el suelo (huesos, cráneos, escombros) para ambientar. */
function decals(scene: Phaser.Scene): void {
  makeTexture(scene, 'decal_bones', 30, 16, (ctx, rng) => {
    ctx.strokeStyle = rgba(170, 160, 140, 0.8);
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const x = rng.range(4, 26);
      const y = rng.range(4, 12);
      const a = rng.range(0, Math.PI);
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(a) * 5, y - Math.sin(a) * 2.5);
      ctx.lineTo(x + Math.cos(a) * 5, y + Math.sin(a) * 2.5);
      ctx.stroke();
    }
    ctx.fillStyle = rgba(190, 180, 160, 0.9);
    ctx.beginPath();
    ctx.ellipse(18, 7, 3.6, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgba(10, 8, 8);
    ctx.fillRect(16.3, 6, 1.2, 1.2);
    ctx.fillRect(18.8, 6, 1.2, 1.2);
  }, 11);
  makeTexture(scene, 'decal_rubble', 30, 16, (ctx, rng) => {
    for (let i = 0; i < 9; i++) {
      const c = 40 + rng.int(0, 30);
      ctx.fillStyle = rgba(c, c - 2, c + 4);
      const x = rng.range(3, 27);
      const y = rng.range(3, 13);
      poly(ctx, [x - 2.5, y, x, y - 1.8, x + 2.5, y - 0.3, x + 1, y + 1.6]);
      ctx.fill();
    }
  }, 23);
}

export function createEnvironmentTextures(scene: Phaser.Scene): void {
  for (let i = 0; i < FLOOR_VARIANTS; i++) floorTile(scene, `floor_${i}`, 100 + i, i === FLOOR_VARIANTS - 1);
  for (let i = 0; i < WALL_VARIANTS; i++) wallBlock(scene, `wall_${i}`, 200 + i);
  brazier(scene);
  decals(scene);
}
