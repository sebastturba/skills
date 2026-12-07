import { grad, shade } from './color';
import type { BeastLook, Pose } from './types';

/**
 * Cuadrúpedo en vista lateral (48×64, pies en y=60, mirando a la derecha).
 * La pose reutiliza los campos humanoides: legF/legB = patas delanteras y
 * traseras, lean = embestida, armF = apertura de la mandíbula.
 */
const FEET_Y = 60;

function leg(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, len: number, w: number, col: string): void {
  const kx = x + Math.sin(angle) * len * 0.55;
  const ky = y + Math.cos(angle) * len * 0.55;
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(kx, ky);
  ctx.lineTo(kx + Math.sin(angle * 0.3) * len * 0.45, Math.min(FEET_Y, ky + len * 0.45));
  ctx.stroke();
}

export function drawBeast(ctx: CanvasRenderingContext2D, look: BeastLook, pose: Pose): void {
  const spider = look.kind === 'spider';
  const big = look.kind === 'boar' || look.kind === 'stag' ? 1.12 : 1;
  ctx.save();
  if (pose.fall > 0) {
    // Vuelca y queda boca arriba con las patas al aire (lectura clara de "muerto").
    ctx.translate(24, 42 + pose.fall * 10);
    ctx.rotate(Math.PI * pose.fall);
    ctx.translate(-24, -42);
    pose = { ...pose, legF: 0.4 * pose.fall, legB: 0.5 * pose.fall, armF: 0.8 };
  } else {
    pose = { ...pose, legF: pose.legF * 1.4, legB: pose.legB * 1.4 };
  }
  ctx.translate(pose.lean * 6, -pose.bob);

  const bodyY = spider ? 46 : 40;
  const legLen = spider ? 12 : 19 * big;
  const dark = shade(look.fur, -0.35);

  if (spider) {
    for (let i = 0; i < 4; i++) {
      const a = (i - 1.5) * 0.5 + (i % 2 === 0 ? pose.legF : pose.legB);
      for (const side of [-1, 1]) {
        ctx.strokeStyle = side < 0 ? dark : look.fur;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        const x0 = 22 + i * 2;
        ctx.moveTo(x0, bodyY);
        const kx = x0 + side * 4 + Math.sin(a) * 9;
        ctx.lineTo(kx, bodyY - 9);
        ctx.lineTo(kx + Math.sin(a) * 6 + side * 3, FEET_Y);
        ctx.stroke();
      }
    }
  } else {
    // Patas del lado lejano.
    leg(ctx, 14, bodyY + 2, -pose.legB, legLen, 3.2 * big, dark);
    leg(ctx, 32, bodyY + 1, pose.legF, legLen, 3.2 * big, dark);
  }

  // Cola.
  if (!spider) {
    ctx.strokeStyle = look.fur;
    ctx.lineWidth = look.kind === 'wolf' || look.kind === 'hound' ? 3.4 : 1.6;
    ctx.beginPath();
    ctx.moveTo(10, bodyY - 3);
    ctx.quadraticCurveTo(3, bodyY - 1 + pose.legB * 4, 2, bodyY + 6);
    ctx.stroke();
  }

  // Cuerpo.
  ctx.fillStyle = grad(ctx, look.fur, 0, bodyY - 10, 0, bodyY + 8);
  ctx.beginPath();
  if (spider) {
    ctx.ellipse(18, bodyY - 1, 10, 8, 0, 0, Math.PI * 2);
  } else {
    ctx.ellipse(22, bodyY - 1, 14 * big, 8 * big, -0.05, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.fillStyle = look.belly;
  ctx.beginPath();
  ctx.ellipse(spider ? 18 : 22, bodyY + 4 * big, (spider ? 6 : 10) * big, 3 * big, 0, 0, Math.PI);
  ctx.fill();
  if (look.kind === 'boar' || look.kind === 'hound') {
    // Cresta de púas / pelaje erizado.
    ctx.strokeStyle = look.kind === 'hound' ? look.accent : dark;
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(14 + i * 3, bodyY - 8 * big);
      ctx.lineTo(13 + i * 3, bodyY - 12 * big);
      ctx.stroke();
    }
  }

  // Cabeza.
  const hx = spider ? 29 : 37 * big;
  const hy = spider ? bodyY - 1 : bodyY - 6 * big;
  ctx.fillStyle = grad(ctx, look.fur, hx - 6, hy - 6, hx + 6, hy + 6);
  ctx.beginPath();
  ctx.ellipse(hx, hy, spider ? 5 : 6.5 * big, spider ? 4.5 : 5.5 * big, 0.2, 0, Math.PI * 2);
  ctx.fill();
  if (!spider) {
    // Hocico con mandíbula articulada.
    const jaw = pose.armF * 0.5;
    ctx.fillStyle = look.fur;
    ctx.beginPath();
    ctx.moveTo(hx + 3, hy - 3);
    ctx.lineTo(hx + 11 * big, hy - 1);
    ctx.lineTo(hx + 11 * big, hy + 1);
    ctx.lineTo(hx + 3, hy + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(hx + 3, hy + 2);
    ctx.lineTo(hx + 10 * big, hy + 2 + jaw * 6);
    ctx.lineTo(hx + 3, hy + 4 + jaw * 3);
    ctx.closePath();
    ctx.fill();
    if (jaw > 0.1) {
      ctx.fillStyle = '#5a0e0e';
      ctx.beginPath();
      ctx.moveTo(hx + 4, hy + 2);
      ctx.lineTo(hx + 10 * big, hy + 1.5);
      ctx.lineTo(hx + 9 * big, hy + 2 + jaw * 5);
      ctx.closePath();
      ctx.fill();
    }
    // Orejas.
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(hx - 2, hy - 4);
    ctx.lineTo(hx - 1, hy - 10);
    ctx.lineTo(hx + 2, hy - 4);
    ctx.closePath();
    ctx.fill();
  }
  // Ojos brillantes.
  ctx.fillStyle = look.eyes;
  if (spider) {
    for (let i = 0; i < 3; i++) ctx.fillRect(hx + 1 + i * 1.3, hy - 2 + (i % 2), 1, 1);
  } else {
    ctx.fillRect(hx + 3, hy - 2.5, 1.6, 1.2);
  }
  // Detalles por especie.
  ctx.strokeStyle = look.accent;
  ctx.fillStyle = look.accent;
  if (look.kind === 'stag') {
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(hx, hy - 4);
    ctx.lineTo(hx - 3, hy - 16);
    ctx.moveTo(hx - 1.5, hy - 10);
    ctx.lineTo(hx - 8, hy - 14);
    ctx.moveTo(hx - 2.5, hy - 14);
    ctx.lineTo(hx + 3, hy - 20);
    ctx.moveTo(hx + 2, hy - 4);
    ctx.lineTo(hx + 6, hy - 15);
    ctx.stroke();
  } else if (look.kind === 'boar') {
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(hx + 8, hy + 2);
    ctx.quadraticCurveTo(hx + 11, hy, hx + 10, hy - 3);
    ctx.stroke();
  } else if (look.kind === 'hound') {
    // Llamas en el lomo (sabueso infernal).
    for (let i = 0; i < 4; i++) {
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.moveTo(14 + i * 4, bodyY - 7);
      ctx.quadraticCurveTo(15 + i * 4, bodyY - 15 - (i % 2) * 3, 17 + i * 4, bodyY - 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (spider) {
    ctx.beginPath();
    ctx.arc(14, bodyY - 3, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (!spider) {
    // Patas del lado cercano.
    leg(ctx, 16, bodyY + 3, pose.legF, legLen, 3.6 * big, look.fur);
    leg(ctx, 34, bodyY + 2, -pose.legB, legLen, 3.6 * big, look.fur);
  }
  ctx.restore();
}
