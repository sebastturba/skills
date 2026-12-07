import Phaser from 'phaser';
import type { ItemCategory } from '../../items/types';

/**
 * Iconos de objeto dibujados por código (32×32 lógicos). Se usan en el
 * suelo (texturas Phaser) y en la interfaz (data URL en caché).
 */
const S = 32;

function metal(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, '#f2f2f6');
  g.addColorStop(0.5, '#a8acb8');
  g.addColorStop(1, '#5a5e6a');
  return g;
}

export function drawItemIcon(ctx: CanvasRenderingContext2D, cat: ItemCategory, accent: string): void {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#120c0a';
  ctx.lineWidth = 1.5;
  const fillStroke = () => {
    ctx.fill();
    ctx.stroke();
  };
  switch (cat) {
    case 'sword': {
      ctx.fillStyle = metal(ctx, 8, 24, 24, 8);
      ctx.beginPath();
      ctx.moveTo(25, 4); ctx.lineTo(28, 7); ctx.lineTo(12, 23); ctx.lineTo(9, 20); ctx.closePath();
      fillStroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(6, 17); ctx.lineTo(15, 26); ctx.lineTo(13, 28); ctx.lineTo(4, 19); ctx.closePath();
      fillStroke();
      ctx.fillStyle = '#5a3a1e';
      ctx.beginPath();
      ctx.moveTo(9, 24); ctx.lineTo(5, 28); ctx.lineTo(4, 27); ctx.lineTo(8, 23); ctx.closePath();
      fillStroke();
      break;
    }
    case 'axe': {
      ctx.fillStyle = '#6a4424';
      ctx.beginPath();
      ctx.moveTo(22, 6); ctx.lineTo(24, 8); ctx.lineTo(8, 28); ctx.lineTo(6, 26); ctx.closePath();
      fillStroke();
      ctx.fillStyle = metal(ctx, 14, 4, 28, 18);
      ctx.beginPath();
      ctx.moveTo(17, 6); ctx.quadraticCurveTo(26, 2, 30, 10); ctx.quadraticCurveTo(26, 16, 22, 15); ctx.closePath();
      fillStroke();
      ctx.fillStyle = accent;
      ctx.fillRect(18, 9, 3, 3);
      break;
    }
    case 'staff': {
      ctx.strokeStyle = '#120c0a';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(7, 29); ctx.lineTo(22, 9); ctx.stroke();
      ctx.strokeStyle = '#7a5030';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(7, 29); ctx.lineTo(22, 9); ctx.stroke();
      const g = ctx.createRadialGradient(24, 7, 1, 24, 7, 6);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(1, accent);
      ctx.fillStyle = g;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(24, 7, 5, 0, Math.PI * 2);
      fillStroke();
      break;
    }
    case 'bow': {
      ctx.strokeStyle = '#120c0a';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(8, 8, 20, 0.05, Math.PI / 2 - 0.05); ctx.stroke();
      ctx.strokeStyle = '#8a5a2a';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(8, 8, 20, 0.05, Math.PI / 2 - 0.05); ctx.stroke();
      ctx.strokeStyle = '#ddd';
      ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(28, 9); ctx.lineTo(9, 28); ctx.stroke();
      ctx.fillStyle = accent;
      ctx.fillRect(16, 16, 3, 3);
      break;
    }
    case 'shield': {
      ctx.fillStyle = metal(ctx, 6, 4, 26, 28);
      ctx.beginPath();
      ctx.moveTo(6, 6); ctx.lineTo(26, 6); ctx.lineTo(26, 16); ctx.quadraticCurveTo(24, 26, 16, 30); ctx.quadraticCurveTo(8, 26, 6, 16); ctx.closePath();
      fillStroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(10, 10); ctx.lineTo(22, 10); ctx.lineTo(22, 16); ctx.quadraticCurveTo(20, 22, 16, 25); ctx.quadraticCurveTo(12, 22, 10, 16); ctx.closePath();
      fillStroke();
      break;
    }
    case 'helm': {
      ctx.fillStyle = metal(ctx, 6, 6, 26, 26);
      ctx.beginPath();
      ctx.moveTo(6, 26); ctx.lineTo(6, 14); ctx.quadraticCurveTo(16, 0, 26, 14); ctx.lineTo(26, 26); ctx.lineTo(20, 26); ctx.lineTo(20, 18); ctx.lineTo(12, 18); ctx.lineTo(12, 26); ctx.closePath();
      fillStroke();
      ctx.fillStyle = accent;
      ctx.fillRect(15, 4, 2, 10);
      break;
    }
    case 'chest': {
      ctx.fillStyle = metal(ctx, 4, 4, 28, 28);
      ctx.beginPath();
      ctx.moveTo(4, 8); ctx.lineTo(11, 5); ctx.quadraticCurveTo(16, 9, 21, 5); ctx.lineTo(28, 8); ctx.lineTo(25, 16); ctx.lineTo(24, 29); ctx.lineTo(8, 29); ctx.lineTo(7, 16); ctx.closePath();
      fillStroke();
      ctx.fillStyle = accent;
      ctx.fillRect(14, 12, 4, 14);
      ctx.strokeRect(14, 12, 4, 14);
      break;
    }
    case 'gloves': {
      ctx.fillStyle = metal(ctx, 6, 6, 26, 26);
      ctx.beginPath();
      ctx.moveTo(9, 29); ctx.lineTo(8, 15); ctx.lineTo(8, 7); ctx.lineTo(11, 6); ctx.lineTo(12, 13); ctx.lineTo(13, 5); ctx.lineTo(16, 5); ctx.lineTo(16, 13); ctx.lineTo(18, 6); ctx.lineTo(21, 7); ctx.lineTo(20, 14); ctx.lineTo(24, 11); ctx.lineTo(26, 13); ctx.lineTo(21, 22); ctx.lineTo(21, 29); ctx.closePath();
      fillStroke();
      ctx.fillStyle = accent;
      ctx.fillRect(9, 24, 12, 3);
      break;
    }
    case 'pants': {
      ctx.fillStyle = metal(ctx, 6, 4, 26, 28);
      ctx.beginPath();
      ctx.moveTo(7, 4); ctx.lineTo(25, 4); ctx.lineTo(27, 29); ctx.lineTo(19, 29); ctx.lineTo(16, 13); ctx.lineTo(13, 29); ctx.lineTo(5, 29); ctx.closePath();
      fillStroke();
      ctx.fillStyle = accent;
      ctx.fillRect(7, 4, 18, 3);
      break;
    }
    case 'boots': {
      ctx.fillStyle = metal(ctx, 4, 4, 28, 28);
      ctx.beginPath();
      ctx.moveTo(9, 4); ctx.lineTo(18, 4); ctx.lineTo(18, 19); ctx.lineTo(28, 23); ctx.lineTo(28, 28); ctx.lineTo(7, 28); ctx.closePath();
      fillStroke();
      ctx.fillStyle = accent;
      ctx.fillRect(9, 8, 9, 3);
      break;
    }
    case 'ring': {
      ctx.strokeStyle = '#120c0a';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.ellipse(16, 19, 9, 8, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#d4b060';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.ellipse(16, 19, 9, 8, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = accent;
      ctx.strokeStyle = '#120c0a';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(16, 5); ctx.lineTo(21, 10); ctx.lineTo(16, 14); ctx.lineTo(11, 10); ctx.closePath();
      fillStroke();
      break;
    }
    case 'amulet': {
      ctx.strokeStyle = '#d4b060';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(6, 4); ctx.quadraticCurveTo(16, 18, 26, 4); ctx.stroke();
      const g = ctx.createRadialGradient(16, 20, 1, 16, 21, 8);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(1, accent);
      ctx.fillStyle = g;
      ctx.strokeStyle = '#120c0a';
      ctx.beginPath(); ctx.moveTo(16, 12); ctx.lineTo(23, 20); ctx.lineTo(16, 29); ctx.lineTo(9, 20); ctx.closePath();
      fillStroke();
      break;
    }
  }
}

const urlCache = new Map<string, string>();

/** Icono como data URL para la interfaz HTML (en caché). */
export function itemIconUrl(cat: ItemCategory, accent: string): string {
  const key = `${cat}|${accent}`;
  let url = urlCache.get(key);
  if (!url) {
    const c = document.createElement('canvas');
    c.width = S * 2;
    c.height = S * 2;
    const ctx = c.getContext('2d')!;
    ctx.scale(2, 2);
    drawItemIcon(ctx, cat, accent);
    url = c.toDataURL();
    urlCache.set(key, url);
  }
  return url;
}

/** Texturas para objetos en el suelo. */
export function createItemTextures(scene: Phaser.Scene): void {
  const cats: ItemCategory[] = ['helm', 'chest', 'gloves', 'pants', 'boots', 'sword', 'axe', 'staff', 'bow', 'shield', 'ring', 'amulet'];
  for (const cat of cats) {
    const key = `icon_${cat}`;
    if (scene.textures.exists(key)) continue;
    const tex = scene.textures.createCanvas(key, S * 2, S * 2)!;
    const ctx = tex.getContext();
    ctx.scale(2, 2);
    drawItemIcon(ctx, cat, '#ffffff');
    tex.refresh();
  }
}
