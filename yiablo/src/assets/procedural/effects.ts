import Phaser from 'phaser';
import { makeTexture, rgba } from './canvas';

export function createEffectTextures(scene: Phaser.Scene): void {
  // Sombra suave bajo los personajes.
  makeTexture(scene, 'shadow', 40, 16, (ctx) => {
    const g = ctx.createRadialGradient(20, 8, 1, 20, 8, 20);
    g.addColorStop(0, rgba(0, 0, 0, 0.6));
    g.addColorStop(1, rgba(0, 0, 0, 0));
    ctx.fillStyle = g;
    ctx.save();
    ctx.scale(1, 0.4);
    ctx.beginPath();
    ctx.arc(20, 20, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Tajo en media luna: se rota hacia la dirección del golpe.
  makeTexture(scene, 'fx_slash', 96, 96, (ctx) => {
    const cx = 48;
    const cy = 48;
    for (let i = 0; i < 14; i++) {
      const t = i / 13;
      ctx.strokeStyle = rgba(255, 230 - t * 120, 170 - t * 150, 0.9 - t * 0.6);
      ctx.lineWidth = 9 - t * 7;
      ctx.beginPath();
      ctx.arc(cx, cy, 38 - t * 3, -1.15 + t * 0.12, 1.15 - t * 0.12);
      ctx.stroke();
    }
    ctx.strokeStyle = rgba(255, 255, 245, 0.95);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 40, -1.0, 1.0);
    ctx.stroke();
  });

  // Onda de choque para Golpe Sísmico.
  makeTexture(scene, 'fx_ring', 128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 40, 64, 64, 62);
    g.addColorStop(0, rgba(255, 160, 60, 0));
    g.addColorStop(0.7, rgba(255, 140, 50, 0.65));
    g.addColorStop(0.85, rgba(255, 220, 160, 0.9));
    g.addColorStop(1, rgba(255, 120, 40, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(64, 64, 62, 0, Math.PI * 2);
    ctx.fill();
  });

  // Chispa / brasa para partículas.
  makeTexture(scene, 'fx_spark', 8, 8, (ctx) => {
    const g = ctx.createRadialGradient(4, 4, 0, 4, 4, 4);
    g.addColorStop(0, rgba(255, 250, 220, 1));
    g.addColorStop(0.4, rgba(255, 170, 70, 0.9));
    g.addColorStop(1, rgba(255, 80, 20, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 8, 8);
  });

  // Fragmento de hueso/piedra para impactos.
  makeTexture(scene, 'fx_shard', 6, 4, (ctx) => {
    ctx.fillStyle = rgba(200, 190, 170);
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(3, 0);
    ctx.lineTo(6, 2);
    ctx.lineTo(3, 4);
    ctx.closePath();
    ctx.fill();
  });

  // Halo de luz cálida (modo aditivo).
  makeTexture(scene, 'fx_glow', 128, 64, (ctx) => {
    ctx.save();
    ctx.scale(1, 0.5);
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    g.addColorStop(0, rgba(255, 170, 80, 0.55));
    g.addColorStop(0.5, rgba(220, 90, 30, 0.18));
    g.addColorStop(1, rgba(120, 30, 10, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    ctx.restore();
  });
}
