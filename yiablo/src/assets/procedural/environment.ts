import Phaser from 'phaser';
import { ISO } from '../../core/Constants';
import { Rng } from '../../core/Rng';
import { diamondPath, makeTexture, poly, rgba, speckle } from './canvas';

const TW = ISO.TILE_W;
const TH = ISO.TILE_H;
const WH = ISO.WALL_H;
/** Espacio extra sobre los muros (copas de árbol, almenas). */
export const WALL_EXTRA = 30;
export const WALL_TEX_H = TH + WH + WALL_EXTRA;

export const FLOOR_VARIANTS = 4;
export const WALL_VARIANTS = 3;

export type ThemeId = 'camp' | 'forest' | 'crypt' | 'ruins' | 'ash' | 'fortress';
type RGB = [number, number, number];

interface Theme {
  floor: 'grass' | 'flag' | 'dirt' | 'ash' | 'marble';
  floorColor: RGB;
  wall: 'tree' | 'stone' | 'ruin' | 'rock' | 'castle';
  wallColor: RGB;
  accent: RGB;
}

/** Paleta y estilo de cada ambiente. */
export const THEMES: Record<ThemeId, Theme> = {
  camp: { floor: 'grass', floorColor: [44, 46, 30], wall: 'tree', wallColor: [40, 34, 26], accent: [70, 90, 40] },
  forest: { floor: 'grass', floorColor: [30, 38, 28], wall: 'tree', wallColor: [30, 26, 22], accent: [60, 80, 50] },
  crypt: { floor: 'flag', floorColor: [32, 30, 36], wall: 'stone', wallColor: [36, 33, 40], accent: [50, 70, 40] },
  ruins: { floor: 'dirt', floorColor: [58, 48, 36], wall: 'ruin', wallColor: [86, 72, 56], accent: [90, 70, 50] },
  ash: { floor: 'ash', floorColor: [34, 28, 26], wall: 'rock', wallColor: [30, 24, 24], accent: [255, 110, 30] },
  fortress: { floor: 'marble', floorColor: [36, 38, 48], wall: 'castle', wallColor: [44, 46, 58], accent: [90, 60, 130] },
};

function floorTile(scene: Phaser.Scene, key: string, seed: number, theme: Theme, special: boolean): void {
  makeTexture(scene, key, TW, TH, (ctx, rng) => {
    diamondPath(ctx, TW / 2, TH / 2, TW, TH);
    ctx.save();
    ctx.clip();
    const [r, g, b] = theme.floorColor;
    const v = rng.int(-4, 4);
    const grad = ctx.createLinearGradient(0, 0, TW, TH);
    grad.addColorStop(0, rgba(r + 10 + v, g + 8 + v, b + 10 + v));
    grad.addColorStop(1, rgba(r - 6 + v, g - 8 + v, b - 4 + v));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, TW, TH);

    switch (theme.floor) {
      case 'grass': {
        speckle(ctx, rng, 0, 0, TW, TH, 90, rgba(r + 30, g + 40, b + 10, 0.35), rgba(0, 0, 0, 0.3));
        ctx.lineWidth = 0.8;
        for (let i = 0; i < 26; i++) {
          const x = rng.range(4, TW - 4);
          const y = rng.range(3, TH - 3);
          ctx.strokeStyle = rgba(r + 20 + rng.int(0, 30), g + 35 + rng.int(0, 30), b + 5, 0.6);
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + rng.range(-1.5, 1.5), y - rng.range(2, 4));
          ctx.stroke();
        }
        if (special) {
          // Flores pálidas o tierra removida.
          for (let i = 0; i < 6; i++) {
            ctx.fillStyle = rng.chance(0.5) ? rgba(200, 190, 210, 0.8) : rgba(150, 60, 60, 0.7);
            ctx.beginPath();
            ctx.arc(rng.range(10, TW - 10), rng.range(5, TH - 5), 1.2, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (rng.chance(0.4)) {
          ctx.fillStyle = rgba(r + 14, g + 6, b, 0.4);
          ctx.beginPath();
          ctx.ellipse(rng.range(18, TW - 18), rng.range(8, TH - 8), rng.range(6, 12), rng.range(3, 5), 0, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'flag':
      case 'marble': {
        ctx.strokeStyle = theme.floor === 'marble' ? rgba(10, 10, 16, 0.6) : rgba(8, 7, 10, 0.85);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(TW / 4, TH / 4);
        ctx.lineTo((TW * 3) / 4, (TH * 3) / 4);
        ctx.moveTo((TW * 3) / 4, TH / 4);
        ctx.lineTo(TW / 4, (TH * 3) / 4);
        ctx.stroke();
        speckle(ctx, rng, 0, 0, TW, TH, 70, rgba(r + 60, g + 56, b + 64, 0.3), rgba(0, 0, 0, 0.35));
        if (theme.floor === 'marble') {
          // Vetas del mármol.
          ctx.strokeStyle = rgba(r + 50, g + 50, b + 60, 0.25);
          for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            let x = rng.range(0, TW);
            let y = rng.range(0, TH);
            ctx.moveTo(x, y);
            for (let s = 0; s < 5; s++) {
              x += rng.range(-8, 8);
              y += rng.range(-3, 3);
              ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
        }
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
        if (special) {
          const [ar, ag, ab] = theme.accent;
          for (let i = 0; i < 24; i++) {
            ctx.fillStyle = rgba(ar + rng.int(-10, 10), ag + rng.int(-10, 20), ab, rng.range(0.25, 0.55));
            ctx.beginPath();
            ctx.arc(rng.range(8, TW - 8), rng.range(4, TH - 4), rng.range(0.8, 2.6), 0, Math.PI * 2);
            ctx.fill();
          }
        }
        break;
      }
      case 'dirt': {
        speckle(ctx, rng, 0, 0, TW, TH, 110, rgba(r + 40, g + 34, b + 24, 0.35), rgba(0, 0, 0, 0.3));
        for (let i = 0; i < 7; i++) {
          const c = rng.int(60, 100);
          ctx.fillStyle = rgba(c, c - 10, c - 22, 0.8);
          const x = rng.range(6, TW - 6);
          const y = rng.range(4, TH - 4);
          poly(ctx, [x - 1.8, y, x, y - 1.2, x + 1.8, y, x, y + 1.2]);
          ctx.fill();
        }
        if (special) {
          // Restos de mosaico antiguo.
          for (let i = 0; i < 8; i++) {
            ctx.fillStyle = rng.chance(0.5) ? rgba(120, 60, 40, 0.8) : rgba(60, 90, 110, 0.8);
            const x = TW / 2 + rng.range(-14, 14);
            const y = TH / 2 + rng.range(-6, 6);
            poly(ctx, [x - 3, y, x, y - 1.5, x + 3, y, x, y + 1.5]);
            ctx.fill();
          }
        }
        break;
      }
      case 'ash': {
        speckle(ctx, rng, 0, 0, TW, TH, 90, rgba(90, 84, 80, 0.3), rgba(0, 0, 0, 0.4));
        const glowCracks = special ? 3 : rng.int(0, 1);
        for (let i = 0; i < glowCracks; i++) {
          let x = rng.range(10, TW - 10);
          let y = rng.range(6, TH - 6);
          ctx.strokeStyle = rgba(255, 120 + rng.int(0, 60), 30, 0.85);
          ctx.lineWidth = 1.2;
          ctx.shadowColor = 'rgba(255,100,20,0.9)';
          ctx.shadowBlur = 4;
          ctx.beginPath();
          ctx.moveTo(x, y);
          for (let s = 0; s < 5; s++) {
            x += rng.range(-7, 7);
            y += rng.range(-3, 3);
            ctx.lineTo(x, y);
          }
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
        break;
      }
    }
    ctx.restore();

    ctx.strokeStyle = rgba(160, 150, 170, 0.14);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0.5, TH / 2);
    ctx.lineTo(TW / 2, 0.5);
    ctx.lineTo(TW - 0.5, TH / 2);
    ctx.stroke();
    ctx.strokeStyle = rgba(0, 0, 0, 0.45);
    ctx.beginPath();
    ctx.moveTo(0.5, TH / 2);
    ctx.lineTo(TW / 2, TH - 0.5);
    ctx.lineTo(TW - 0.5, TH / 2);
    ctx.stroke();
  }, seed);
}

/** Caras laterales de un bloque (izquierda clara, derecha oscura). */
function blockFaces(ctx: CanvasRenderingContext2D, rng: Rng, c: RGB, top: number, rows: number, mortar: string, jagged = 0): void {
  const y0 = WALL_EXTRA;
  const faces = [
    { pts: [0, y0 + TH / 2, TW / 2, y0 + TH, TW / 2, y0 + TH + WH, 0, y0 + TH / 2 + WH], light: 1.15, flip: false },
    { pts: [TW / 2, y0 + TH, TW, y0 + TH / 2, TW, y0 + TH / 2 + WH, TW / 2, y0 + TH + WH], light: 0.75, flip: true },
  ];
  for (const f of faces) {
    poly(ctx, f.pts);
    ctx.save();
    ctx.clip();
    const g = ctx.createLinearGradient(0, y0 + TH / 2 - top, 0, y0 + TH + WH);
    g.addColorStop(0, rgba(c[0] * f.light + 14, c[1] * f.light + 12, c[2] * f.light + 16));
    g.addColorStop(1, rgba(c[0] * f.light * 0.6, c[1] * f.light * 0.6, c[2] * f.light * 0.6));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, TW, WALL_TEX_H);
    const slope = f.flip ? -0.5 : 0.5;
    const x0 = f.flip ? TW / 2 : 0;
    ctx.strokeStyle = mortar;
    ctx.lineWidth = 1;
    for (let r = 1; r < rows; r++) {
      const yOff = y0 + TH / 2 + (r * WH) / rows + (f.flip ? TH / 2 : 0);
      ctx.beginPath();
      ctx.moveTo(x0, yOff + rng.range(-jagged, jagged));
      ctx.lineTo(x0 + TW / 2, yOff + slope * (TW / 2) + rng.range(-jagged, jagged));
      ctx.stroke();
    }
    for (let r = 0; r < rows; r++) {
      const offset = r % 2 === 0 ? 0 : 8;
      for (let col = offset + 10; col < TW / 2; col += 16) {
        const yTop = y0 + TH / 2 + (r * WH) / rows + (f.flip ? TH / 2 : 0) + slope * col;
        ctx.beginPath();
        ctx.moveTo(x0 + col, yTop);
        ctx.lineTo(x0 + col, yTop + WH / rows);
        ctx.stroke();
      }
    }
    speckle(ctx, rng, 0, y0, TW, WH + TH, 60, rgba(c[0] + 70, c[1] + 64, c[2] + 70, 0.22), rgba(0, 0, 0, 0.4));
    ctx.restore();
  }
}

function blockTop(ctx: CanvasRenderingContext2D, rng: Rng, c: RGB, lift = 0): void {
  const y0 = WALL_EXTRA - lift;
  diamondPath(ctx, TW / 2, y0 + TH / 2, TW, TH);
  ctx.save();
  ctx.clip();
  const top = ctx.createLinearGradient(0, y0, 0, y0 + TH);
  top.addColorStop(0, rgba(c[0] + 36, c[1] + 34, c[2] + 38));
  top.addColorStop(1, rgba(c[0] + 16, c[1] + 14, c[2] + 18));
  ctx.fillStyle = top;
  ctx.fillRect(0, y0, TW, TH);
  speckle(ctx, rng, 0, y0, TW, TH, 50, rgba(c[0] + 100, c[1] + 96, c[2] + 104, 0.3), rgba(0, 0, 0, 0.35));
  ctx.restore();
}

function wallBlock(scene: Phaser.Scene, key: string, seed: number, theme: Theme): void {
  makeTexture(scene, key, TW, WALL_TEX_H, (ctx, rng) => {
    const c = theme.wallColor;
    switch (theme.wall) {
      case 'stone':
        blockFaces(ctx, rng, c, 0, 4, rgba(6, 5, 8, 0.8));
        blockTop(ctx, rng, c);
        break;
      case 'castle': {
        blockFaces(ctx, rng, c, 0, 5, rgba(10, 10, 18, 0.8));
        blockTop(ctx, rng, c);
        // Almenas.
        for (const [x, y] of [[TW * 0.28, WALL_EXTRA + TH * 0.36], [TW * 0.72, WALL_EXTRA + TH * 0.36], [TW * 0.5, WALL_EXTRA + TH * 0.7]]) {
          ctx.fillStyle = rgba(c[0] + 10, c[1] + 10, c[2] + 18);
          ctx.fillRect(x - 5, y - 10, 10, 10);
          ctx.fillStyle = rgba(c[0] + 34, c[1] + 34, c[2] + 44);
          ctx.fillRect(x - 5, y - 12, 10, 3);
        }
        if (rng.chance(0.5)) {
          // Estandarte del reino caído.
          ctx.fillStyle = rgba(80, 30, 110, 0.9);
          poly(ctx, [TW * 0.18, WALL_EXTRA + TH * 0.62, TW * 0.32, WALL_EXTRA + TH * 0.7, TW * 0.32, WALL_EXTRA + TH + 24, TW * 0.25, WALL_EXTRA + TH + 18, TW * 0.18, WALL_EXTRA + TH + 20]);
          ctx.fill();
          ctx.fillStyle = rgba(212, 166, 64, 0.9);
          ctx.fillRect(TW * 0.23, WALL_EXTRA + TH + 2, 3, 6);
        }
        break;
      }
      case 'ruin': {
        blockFaces(ctx, rng, c, 0, 3, rgba(40, 30, 20, 0.7), 1.5);
        blockTop(ctx, rng, c);
        // Borde superior roto: se borran mordiscos.
        ctx.globalCompositeOperation = 'destination-out';
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(rng.range(4, TW - 4), WALL_EXTRA + rng.range(0, TH * 0.6), rng.range(4, 9), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
        // Hiedra.
        for (let i = 0; i < 10; i++) {
          ctx.fillStyle = rgba(50 + rng.int(0, 30), 80 + rng.int(0, 30), 40, 0.7);
          ctx.beginPath();
          ctx.arc(rng.range(2, TW - 2), WALL_EXTRA + rng.range(TH * 0.6, TH + WH * 0.6), rng.range(1.5, 3), 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'rock': {
        // Basalto irregular con vetas de lava.
        const cx = TW / 2;
        const base = WALL_EXTRA + TH + WH * 0.5;
        const pts: number[] = [];
        const n = 11;
        for (let i = 0; i < n; i++) {
          const a = Math.PI + (Math.PI * i) / (n - 1);
          const rx = TW / 2 - 1;
          const ry = (WH + TH * 0.6) * rng.range(0.75, 1.1);
          pts.push(cx + Math.cos(a) * rx * rng.range(0.85, 1), base + Math.sin(a) * ry);
        }
        pts.push(TW - 1, base + TH * 0.3, cx, base + TH * 0.55, 1, base + TH * 0.3);
        poly(ctx, pts);
        const g = ctx.createLinearGradient(0, WALL_EXTRA, TW, base);
        g.addColorStop(0, rgba(c[0] + 34, c[1] + 28, c[2] + 28));
        g.addColorStop(1, rgba(c[0] - 10, c[1] - 10, c[2] - 10));
        ctx.fillStyle = g;
        ctx.fill();
        ctx.save();
        ctx.clip();
        speckle(ctx, rng, 0, 0, TW, WALL_TEX_H, 80, rgba(90, 80, 80, 0.3), rgba(0, 0, 0, 0.5));
        ctx.strokeStyle = rgba(255, 110, 30, 0.8);
        ctx.shadowColor = 'rgba(255,90,20,1)';
        ctx.shadowBlur = 5;
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 2; i++) {
          let x = rng.range(10, TW - 10);
          let y = base + rng.range(-10, 10);
          ctx.beginPath();
          ctx.moveTo(x, y);
          for (let s = 0; s < 4; s++) {
            x += rng.range(-6, 6);
            y -= rng.range(3, 8);
            ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        ctx.restore();
        break;
      }
      case 'tree': {
        // Base de raíces y tierra.
        const y0 = WALL_EXTRA;
        diamondPath(ctx, TW / 2, y0 + TH + WH - TH / 2, TW * 0.9, TH * 0.9);
        ctx.fillStyle = rgba(20, 18, 14, 0.85);
        ctx.fill();
        // Tronco retorcido.
        const trunkX = TW / 2 + rng.range(-4, 4);
        const bottom = y0 + TH + WH - TH / 2;
        const tg = ctx.createLinearGradient(trunkX - 7, 0, trunkX + 7, 0);
        tg.addColorStop(0, rgba(c[0] + 30, c[1] + 22, c[2] + 14));
        tg.addColorStop(1, rgba(c[0] - 10, c[1] - 10, c[2] - 10));
        ctx.fillStyle = tg;
        poly(ctx, [trunkX - 8, bottom, trunkX - 5, bottom - 30, trunkX - 3, bottom - 52, trunkX + 4, bottom - 52, trunkX + 5, bottom - 30, trunkX + 9, bottom]);
        ctx.fill();
        ctx.strokeStyle = rgba(10, 8, 6, 0.6);
        ctx.lineWidth = 0.8;
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.moveTo(trunkX + rng.range(-4, 4), bottom - rng.range(4, 20));
          ctx.lineTo(trunkX + rng.range(-3, 3), bottom - rng.range(26, 48));
          ctx.stroke();
        }
        // Copa: masas superpuestas de follaje oscuro.
        const [ar, ag, ab] = THEMES.forest.accent;
        for (let i = 0; i < 9; i++) {
          const fx = TW / 2 + rng.range(-20, 20);
          const fy = y0 + rng.range(2, 30);
          const rad = rng.range(10, 17);
          const fg = ctx.createRadialGradient(fx - 3, fy - 4, 2, fx, fy, rad);
          const k = rng.range(0.6, 1);
          fg.addColorStop(0, rgba(ar * k, ag * k, ab * k));
          fg.addColorStop(1, rgba(ar * 0.25, ag * 0.3, ab * 0.25));
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(fx, fy, rad, 0, Math.PI * 2);
          ctx.fill();
        }
        speckle(ctx, rng, 6, y0 - 10, TW - 12, 44, 40, rgba(120, 140, 90, 0.3), rgba(0, 0, 0, 0.35));
        break;
      }
    }
  }, seed);
}

function makeProps(scene: Phaser.Scene): void {
  makeTexture(scene, 'brazier', 28, 40, (ctx) => {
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
    const coals = ctx.createRadialGradient(14, 15, 1, 14, 15, 11);
    coals.addColorStop(0, rgba(255, 220, 140));
    coals.addColorStop(0.5, rgba(230, 90, 30));
    coals.addColorStop(1, rgba(80, 20, 10));
    ctx.fillStyle = coals;
    ctx.beginPath();
    ctx.ellipse(14, 15, 11, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  makeTexture(scene, 'mushrooms', 26, 20, (ctx, rng) => {
    for (let i = 0; i < 5; i++) {
      const x = rng.range(4, 22);
      const h = rng.range(5, 12);
      ctx.fillStyle = rgba(200, 200, 180);
      ctx.fillRect(x - 0.8, 20 - h, 1.6, h);
      const cg = ctx.createRadialGradient(x, 20 - h, 0, x, 20 - h, 4);
      cg.addColorStop(0, rgba(190, 255, 200));
      cg.addColorStop(1, rgba(40, 140, 110));
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(x, 20 - h, rng.range(2.5, 4), 2, 0, Math.PI, 0);
      ctx.fill();
    }
  }, 5);
  makeTexture(scene, 'lava_vent', 30, 16, (ctx) => {
    const g = ctx.createRadialGradient(15, 8, 1, 15, 8, 13);
    g.addColorStop(0, rgba(255, 240, 160));
    g.addColorStop(0.4, rgba(255, 120, 30));
    g.addColorStop(1, rgba(60, 10, 0, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(15, 8, 14, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  makeTexture(scene, 'campfire', 30, 22, (ctx) => {
    ctx.strokeStyle = rgba(60, 40, 24);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(6, 20);
    ctx.lineTo(24, 14);
    ctx.moveTo(6, 14);
    ctx.lineTo(24, 20);
    ctx.stroke();
    const g = ctx.createRadialGradient(15, 13, 1, 15, 12, 9);
    g.addColorStop(0, rgba(255, 240, 170));
    g.addColorStop(0.5, rgba(255, 130, 40));
    g.addColorStop(1, rgba(120, 30, 10, 0));
    ctx.fillStyle = g;
    poly(ctx, [8, 17, 12, 6, 15, 1, 18, 7, 22, 17]);
    ctx.fill();
  });
  // Cofres.
  for (const open of [false, true]) {
    makeTexture(scene, open ? 'chest_open' : 'chest', 30, 26, (ctx) => {
      ctx.fillStyle = rgba(70, 40, 20);
      poly(ctx, [3, 14, 15, 20, 27, 14, 27, 23, 15, 26, 3, 23]);
      ctx.fill();
      ctx.fillStyle = rgba(90, 54, 28);
      poly(ctx, [3, 14, 15, 20, 15, 26, 3, 23]);
      ctx.fill();
      ctx.strokeStyle = rgba(200, 160, 70);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(9, 17);
      ctx.lineTo(9, 24.5);
      ctx.moveTo(21, 17);
      ctx.lineTo(21, 24.5);
      ctx.stroke();
      if (open) {
        ctx.fillStyle = rgba(40, 22, 10);
        poly(ctx, [3, 14, 15, 8, 27, 14, 15, 20]);
        ctx.fill();
        ctx.fillStyle = rgba(255, 210, 90, 0.9);
        ctx.beginPath();
        ctx.ellipse(15, 14, 7, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = rgba(90, 54, 28);
        poly(ctx, [3, 14, 15, 8, 15, 1, 3, 7]);
        ctx.fill();
      } else {
        ctx.fillStyle = rgba(110, 66, 34);
        poly(ctx, [3, 14, 15, 8, 27, 14, 15, 20]);
        ctx.fill();
        ctx.fillStyle = rgba(130, 80, 40);
        poly(ctx, [3, 14, 15, 8, 15, 4, 3, 10]);
        ctx.fill();
        ctx.fillStyle = rgba(220, 180, 80);
        ctx.fillRect(13.5, 17, 3, 4);
      }
    });
  }
  // Santuario: obelisco con cristal (se tiñe según el tipo).
  makeTexture(scene, 'shrine', 24, 46, (ctx) => {
    ctx.fillStyle = rgba(60, 56, 66);
    poly(ctx, [4, 40, 12, 44, 20, 40, 20, 44, 12, 46, 4, 44]);
    ctx.fill();
    const g = ctx.createLinearGradient(6, 0, 18, 0);
    g.addColorStop(0, rgba(90, 86, 96));
    g.addColorStop(1, rgba(40, 38, 46));
    ctx.fillStyle = g;
    poly(ctx, [7, 41, 8, 14, 12, 10, 16, 14, 17, 41]);
    ctx.fill();
    const cg = ctx.createRadialGradient(12, 8, 1, 12, 8, 7);
    cg.addColorStop(0, rgba(255, 255, 255));
    cg.addColorStop(1, rgba(255, 255, 255, 0));
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(12, 8, 7, 0, Math.PI * 2);
    ctx.fill();
  });
  // Portal (puerta de regreso / acceso a zona).
  makeTexture(scene, 'portal', 40, 56, (ctx) => {
    ctx.fillStyle = rgba(50, 46, 56);
    poly(ctx, [4, 54, 8, 12, 20, 2, 32, 12, 36, 54, 30, 54, 28, 16, 20, 9, 12, 16, 10, 54]);
    ctx.fill();
    const g = ctx.createLinearGradient(0, 10, 0, 54);
    g.addColorStop(0, rgba(140, 200, 255, 0.95));
    g.addColorStop(1, rgba(70, 40, 160, 0.7));
    ctx.fillStyle = g;
    poly(ctx, [10, 54, 12, 16, 20, 9, 28, 16, 30, 54]);
    ctx.fill();
  });
  // Nodos de recurso de zona (se tiñen por zona).
  makeTexture(scene, 'resource', 22, 22, (ctx, rng) => {
    for (let i = 0; i < 5; i++) {
      const x = 11 + rng.range(-6, 6);
      const h = rng.range(7, 15);
      const g = ctx.createLinearGradient(x - 3, 0, x + 3, 0);
      g.addColorStop(0, rgba(255, 255, 255));
      g.addColorStop(1, rgba(150, 150, 160));
      ctx.fillStyle = g;
      poly(ctx, [x - 3, 21, x, 21 - h, x + 3, 21]);
      ctx.fill();
    }
  }, 3);
  // Tienda / yunque / tablón del campamento.
  makeTexture(scene, 'tent', 60, 46, (ctx) => {
    ctx.fillStyle = rgba(90, 70, 50);
    poly(ctx, [4, 40, 30, 4, 56, 40, 30, 46]);
    ctx.fill();
    ctx.fillStyle = rgba(120, 96, 66);
    poly(ctx, [4, 40, 30, 4, 30, 46]);
    ctx.fill();
    ctx.fillStyle = rgba(20, 14, 10);
    poly(ctx, [24, 44, 30, 22, 36, 44]);
    ctx.fill();
  });
  makeTexture(scene, 'anvil', 26, 18, (ctx) => {
    ctx.fillStyle = rgba(70, 70, 78);
    poly(ctx, [3, 6, 23, 6, 20, 10, 16, 10, 16, 15, 10, 15, 10, 10, 6, 10]);
    ctx.fill();
    ctx.fillStyle = rgba(120, 120, 130);
    ctx.fillRect(3, 5, 20, 2);
    ctx.fillStyle = rgba(60, 40, 24);
    ctx.fillRect(8, 15, 10, 3);
  });
}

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
  makeTexture(scene, 'decal_leaves', 30, 16, (ctx, rng) => {
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = rng.chance(0.5) ? rgba(110, 70, 30, 0.8) : rgba(70, 60, 30, 0.8);
      ctx.beginPath();
      ctx.ellipse(rng.range(3, 27), rng.range(3, 13), 2, 1, rng.range(0, Math.PI), 0, Math.PI * 2);
      ctx.fill();
    }
  }, 31);
  makeTexture(scene, 'decal_blood', 30, 16, (ctx, rng) => {
    ctx.fillStyle = rgba(90, 10, 10, 0.7);
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(15 + rng.range(-8, 8), 8 + rng.range(-3, 3), rng.range(2, 5), rng.range(1, 2.5), 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 41);
  makeTexture(scene, 'decal_ember', 30, 16, (ctx, rng) => {
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = rgba(255, 120 + rng.int(0, 80), 30, rng.range(0.4, 0.9));
      ctx.beginPath();
      ctx.arc(rng.range(3, 27), rng.range(3, 13), rng.range(0.6, 1.6), 0, Math.PI * 2);
      ctx.fill();
    }
  }, 53);
}

/** Decoración de suelo de cada ambiente. */
export const THEME_DECALS: Record<ThemeId, string[]> = {
  camp: ['decal_leaves'],
  forest: ['decal_leaves', 'decal_bones'],
  crypt: ['decal_bones', 'decal_rubble', 'decal_blood'],
  ruins: ['decal_rubble', 'decal_bones'],
  ash: ['decal_ember', 'decal_bones'],
  fortress: ['decal_blood', 'decal_rubble', 'decal_bones'],
};

export function createEnvironmentTextures(scene: Phaser.Scene): void {
  let seed = 100;
  for (const id of Object.keys(THEMES) as ThemeId[]) {
    const t = THEMES[id];
    for (let i = 0; i < FLOOR_VARIANTS; i++) floorTile(scene, `floor_${id}_${i}`, seed++, t, i === FLOOR_VARIANTS - 1);
    for (let i = 0; i < WALL_VARIANTS; i++) wallBlock(scene, `wall_${id}_${i}`, seed++, t);
  }
  makeProps(scene);
  decals(scene);
}
