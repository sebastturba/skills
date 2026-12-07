import Phaser from 'phaser';
import { makeTexture, poly, rgba } from './canvas';

/** Tamaño lógico de los sprites de personaje y posición de los pies. */
export const CHAR_W = 48;
export const CHAR_H = 64;
export const CHAR_FEET_Y = 60;

function steel(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, rgba(170, 172, 182));
  g.addColorStop(0.45, rgba(98, 100, 112));
  g.addColorStop(1, rgba(44, 44, 54));
  return g;
}

function cape(ctx: CanvasRenderingContext2D, covering: boolean): void {
  const g = ctx.createLinearGradient(0, 22, 0, 58);
  g.addColorStop(0, rgba(110, 18, 22));
  g.addColorStop(1, rgba(40, 6, 10));
  ctx.fillStyle = g;
  if (covering) {
    poly(ctx, [16, 23, 32, 23, 35, 56, 30, 54, 25, 57, 19, 54, 13, 56]);
  } else {
    poly(ctx, [17, 24, 26, 24, 22, 55, 15, 57, 10, 52]);
  }
  ctx.fill();
  // Bajo deshilachado.
  ctx.strokeStyle = rgba(20, 2, 4, 0.8);
  ctx.lineWidth = 0.8;
  ctx.stroke();
}

function legs(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = rgba(36, 30, 30);
  ctx.fillRect(19, 43, 4.5, 14);
  ctx.fillRect(25, 43, 4.5, 14);
  ctx.fillStyle = steel(ctx, 19, 44, 30, 56);
  ctx.fillRect(19.3, 46, 4, 7);
  ctx.fillRect(25.3, 46, 4, 7);
  // Botas.
  ctx.fillStyle = rgba(28, 20, 16);
  poly(ctx, [18.5, 56, 24, 56, 25, 60, 18, 60]);
  ctx.fill();
  poly(ctx, [24.8, 56, 30, 56, 31.5, 60, 24.8, 60]);
  ctx.fill();
}

function torso(ctx: CanvasRenderingContext2D, back: boolean): void {
  ctx.fillStyle = steel(ctx, 16, 24, 32, 44);
  poly(ctx, [16.5, 24, 31.5, 24, 30, 44, 18, 44]);
  ctx.fill();
  if (!back) {
    // Tabardo carmesí con ribete dorado y emblema de ceniza.
    ctx.fillStyle = rgba(122, 20, 26);
    poly(ctx, [20.5, 28, 27.5, 28, 27, 51, 24, 49, 21, 51]);
    ctx.fill();
    ctx.strokeStyle = rgba(196, 150, 70);
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.fillStyle = rgba(220, 180, 100);
    poly(ctx, [24, 32, 25.6, 35.5, 24, 39, 22.4, 35.5]);
    ctx.fill();
  }
  // Cinturón.
  ctx.fillStyle = rgba(46, 30, 20);
  ctx.fillRect(17.6, 41, 12.8, 2.4);
  ctx.fillStyle = rgba(200, 160, 80);
  ctx.fillRect(23, 41, 2, 2.4);
  // Hombreras.
  ctx.fillStyle = steel(ctx, 12, 20, 22, 30);
  ctx.beginPath();
  ctx.ellipse(16.5, 26, 4.6, 3.6, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = steel(ctx, 28, 20, 36, 30);
  ctx.beginPath();
  ctx.ellipse(31.5, 26, 4.6, 3.6, 0.3, 0, Math.PI * 2);
  ctx.fill();
}

function helm(ctx: CanvasRenderingContext2D, back: boolean): void {
  ctx.fillStyle = steel(ctx, 18, 8, 30, 24);
  ctx.beginPath();
  ctx.moveTo(18.5, 23);
  ctx.lineTo(18.5, 14);
  ctx.quadraticCurveTo(24, 6, 29.5, 14);
  ctx.lineTo(29.5, 23);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(20, 20, 26, 0.9);
  ctx.lineWidth = 0.7;
  ctx.stroke();
  // Cresta.
  ctx.fillStyle = rgba(130, 22, 26);
  poly(ctx, [23, 9, 25, 9, 26, 3, 22, 5]);
  ctx.fill();
  if (!back) {
    // Visera en T con brillo tenue en los ojos.
    ctx.fillStyle = rgba(8, 6, 8);
    ctx.fillRect(20.5, 15.5, 8, 1.8);
    ctx.fillRect(24.4, 15.5, 1.6, 6);
    ctx.fillStyle = rgba(255, 140, 60, 0.7);
    ctx.fillRect(21.5, 15.9, 1.4, 1);
    ctx.fillRect(27, 15.9, 1.4, 1);
  }
}

function sword(ctx: CanvasRenderingContext2D): void {
  // Hoja en diagonal, sostenida en la mano derecha.
  ctx.save();
  ctx.translate(34, 40);
  ctx.rotate(-0.55);
  const blade = ctx.createLinearGradient(-1.5, 0, 1.5, 0);
  blade.addColorStop(0, rgba(120, 124, 136));
  blade.addColorStop(0.5, rgba(235, 238, 245));
  blade.addColorStop(1, rgba(90, 92, 104));
  ctx.fillStyle = blade;
  poly(ctx, [-1.6, -3, 1.6, -3, 1.4, -26, 0, -29, -1.4, -26]);
  ctx.fill();
  ctx.fillStyle = rgba(190, 150, 70);
  ctx.fillRect(-4.5, -3.5, 9, 2);
  ctx.fillStyle = rgba(50, 30, 20);
  ctx.fillRect(-1, -1.5, 2, 5);
  ctx.fillStyle = rgba(190, 150, 70);
  ctx.beginPath();
  ctx.arc(0, 4.2, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Guantelete.
  ctx.fillStyle = steel(ctx, 31, 37, 37, 43);
  ctx.beginPath();
  ctx.arc(34, 40, 2.6, 0, Math.PI * 2);
  ctx.fill();
}

function shield(ctx: CanvasRenderingContext2D): void {
  const wood = ctx.createLinearGradient(8, 28, 20, 48);
  wood.addColorStop(0, rgba(70, 44, 30));
  wood.addColorStop(1, rgba(34, 20, 14));
  ctx.fillStyle = wood;
  ctx.beginPath();
  ctx.moveTo(8, 29);
  ctx.lineTo(20, 29);
  ctx.lineTo(20, 38);
  ctx.quadraticCurveTo(19, 45, 14, 48);
  ctx.quadraticCurveTo(9, 45, 8, 38);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(150, 150, 160);
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // Sol de ceniza: emblema propio de la orden del jugador.
  ctx.fillStyle = rgba(200, 160, 80);
  ctx.beginPath();
  ctx.arc(14, 36.5, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(200, 160, 80, 0.9);
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(14 + Math.cos(a) * 3.2, 36.5 + Math.sin(a) * 3.2);
    ctx.lineTo(14 + Math.cos(a) * 5, 36.5 + Math.sin(a) * 5);
    ctx.stroke();
  }
}

function warrior(scene: Phaser.Scene): void {
  makeTexture(scene, 'player_warrior_front', CHAR_W, CHAR_H, (ctx) => {
    cape(ctx, false);
    legs(ctx);
    torso(ctx, false);
    helm(ctx, false);
    shield(ctx);
    sword(ctx);
  });
  makeTexture(scene, 'player_warrior_back', CHAR_W, CHAR_H, (ctx) => {
    shield(ctx);
    sword(ctx);
    legs(ctx);
    torso(ctx, true);
    cape(ctx, true);
    helm(ctx, true);
  });
}

function skeleton(scene: Phaser.Scene): void {
  const bone = rgba(214, 204, 180);
  const boneDark = rgba(150, 138, 112);
  makeTexture(scene, 'enemy_skeleton', CHAR_W, CHAR_H, (ctx) => {
    ctx.lineCap = 'round';
    // Piernas.
    ctx.strokeStyle = bone;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(22, 42);
    ctx.lineTo(20, 51);
    ctx.lineTo(20.5, 59);
    ctx.moveTo(26, 42);
    ctx.lineTo(28, 51);
    ctx.lineTo(28.5, 59);
    ctx.stroke();
    // Taparrabos raído.
    ctx.fillStyle = rgba(60, 46, 34);
    poly(ctx, [19, 40, 29, 40, 30, 47, 27, 45, 25, 49, 22, 45, 18, 47]);
    ctx.fill();
    // Pelvis.
    ctx.fillStyle = boneDark;
    ctx.beginPath();
    ctx.ellipse(24, 40, 5, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Columna.
    ctx.strokeStyle = boneDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(24, 39);
    ctx.lineTo(24, 22);
    ctx.stroke();
    // Costillas.
    ctx.strokeStyle = bone;
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 4; i++) {
      const y = 25 + i * 3.2;
      const w = 6.5 - i * 0.8;
      ctx.beginPath();
      ctx.ellipse(24, y, w, 1.9, 0, Math.PI * 0.05, Math.PI * 0.95);
      ctx.stroke();
    }
    // Brazos: el izquierdo cuelga, el derecho empuña la espada oxidada.
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(17.5, 23);
    ctx.lineTo(14, 32);
    ctx.lineTo(15, 40);
    ctx.moveTo(30.5, 23);
    ctx.lineTo(34, 31);
    ctx.lineTo(36, 37);
    ctx.stroke();
    ctx.save();
    ctx.translate(36, 37);
    ctx.rotate(-0.35);
    const rust = ctx.createLinearGradient(-1.5, 0, 1.5, 0);
    rust.addColorStop(0, rgba(90, 60, 40));
    rust.addColorStop(0.5, rgba(160, 120, 90));
    rust.addColorStop(1, rgba(70, 44, 30));
    ctx.fillStyle = rust;
    poly(ctx, [-1.3, -1, 1.3, -1, 1.6, -20, -0.4, -23, -1.5, -18]);
    ctx.fill();
    ctx.fillStyle = rgba(60, 40, 30);
    ctx.fillRect(-3, -1.5, 6, 1.6);
    ctx.restore();
    // Clavículas.
    ctx.strokeStyle = bone;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(17.5, 23);
    ctx.lineTo(30.5, 23);
    ctx.stroke();
    // Cráneo.
    const skull = ctx.createRadialGradient(23, 12, 1, 24, 15, 8);
    skull.addColorStop(0, rgba(236, 228, 206));
    skull.addColorStop(1, rgba(150, 138, 112));
    ctx.fillStyle = skull;
    ctx.beginPath();
    ctx.ellipse(24, 14.5, 5.6, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(20.6, 18, 6.8, 3.4);
    // Cuencas con brasas rojas.
    ctx.fillStyle = rgba(12, 6, 6);
    ctx.beginPath();
    ctx.ellipse(21.7, 14.5, 1.7, 1.9, 0, 0, Math.PI * 2);
    ctx.ellipse(26.3, 14.5, 1.7, 1.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgba(255, 70, 40, 0.95);
    ctx.fillRect(21.2, 14.3, 1, 1);
    ctx.fillRect(25.8, 14.3, 1, 1);
    // Dientes.
    ctx.strokeStyle = rgba(40, 30, 24, 0.9);
    ctx.lineWidth = 0.5;
    for (let x = 21.5; x <= 26.5; x += 1.25) {
      ctx.beginPath();
      ctx.moveTo(x, 19.5);
      ctx.lineTo(x, 21.4);
      ctx.stroke();
    }
  });
}

export function createCharacterTextures(scene: Phaser.Scene): void {
  warrior(scene);
  skeleton(scene);
}
