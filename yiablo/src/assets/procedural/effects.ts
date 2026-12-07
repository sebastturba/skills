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

  // ---------- Proyectiles (apuntan a +x; se rotan al disparar) ----------
  makeTexture(scene, 'proj_arrow', 26, 6, (ctx) => {
    ctx.strokeStyle = rgba(120, 84, 50);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(2, 3);
    ctx.lineTo(21, 3);
    ctx.stroke();
    ctx.fillStyle = rgba(210, 214, 224);
    ctx.beginPath();
    ctx.moveTo(26, 3);
    ctx.lineTo(20, 0.5);
    ctx.lineTo(20, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = rgba(200, 60, 50);
    ctx.fillRect(1, 1, 4, 1.2);
    ctx.fillRect(1, 3.8, 4, 1.2);
  });
  const orb = (key: string, core: [number, number, number], edge: [number, number, number], size = 20, tail = true) =>
    makeTexture(scene, key, size * (tail ? 1.8 : 1), size, (ctx) => {
      const r = size / 2;
      const cx = tail ? size * 1.3 : r;
      if (tail) {
        const t = ctx.createLinearGradient(0, r, cx, r);
        t.addColorStop(0, rgba(edge[0], edge[1], edge[2], 0));
        t.addColorStop(1, rgba(edge[0], edge[1], edge[2], 0.7));
        ctx.fillStyle = t;
        ctx.beginPath();
        ctx.moveTo(0, r);
        ctx.lineTo(cx, r - r * 0.6);
        ctx.lineTo(cx, r + r * 0.6);
        ctx.closePath();
        ctx.fill();
      }
      const g = ctx.createRadialGradient(cx, r, 0, cx, r, r);
      g.addColorStop(0, rgba(255, 255, 255, 1));
      g.addColorStop(0.3, rgba(core[0], core[1], core[2], 1));
      g.addColorStop(0.75, rgba(edge[0], edge[1], edge[2], 0.6));
      g.addColorStop(1, rgba(edge[0], edge[1], edge[2], 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, r, r, 0, Math.PI * 2);
      ctx.fill();
    });
  orb('proj_fire', [255, 200, 90], [230, 70, 20], 22);
  orb('proj_frost', [200, 240, 255], [70, 150, 255], 18);
  orb('proj_lightning', [255, 255, 200], [200, 200, 60], 16);
  orb('proj_arcane', [230, 200, 255], [140, 70, 255], 16);
  orb('proj_poison', [200, 255, 150], [60, 160, 40], 16);
  orb('proj_shadow', [220, 160, 255], [90, 20, 140], 22);
  makeTexture(scene, 'proj_bone', 22, 8, (ctx) => {
    ctx.fillStyle = rgba(225, 215, 190);
    ctx.beginPath();
    ctx.moveTo(22, 4);
    ctx.lineTo(4, 1);
    ctx.lineTo(0, 4);
    ctx.lineTo(4, 7);
    ctx.closePath();
    ctx.fill();
  });

  // ---------- Suelo ----------
  // Aviso de ataque de área: anillo y relleno blancos que se tiñen.
  makeTexture(scene, 'fx_telegraph', 128, 128, (ctx) => {
    ctx.strokeStyle = rgba(255, 255, 255, 0.95);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(64, 64, 61, 0, Math.PI * 2);
    ctx.stroke();
  });
  makeTexture(scene, 'fx_disc', 128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, rgba(255, 255, 255, 0.55));
    g.addColorStop(0.85, rgba(255, 255, 255, 0.35));
    g.addColorStop(1, rgba(255, 255, 255, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(64, 64, 64, 0, Math.PI * 2);
    ctx.fill();
  });
  // Mancha irregular para zonas persistentes (fuego, veneno, escarcha).
  makeTexture(scene, 'fx_blot', 128, 128, (ctx, rng) => {
    for (let i = 0; i < 40; i++) {
      const a = rng.next() * Math.PI * 2;
      const d = rng.next() * 40;
      const r = rng.range(10, 26);
      const g = ctx.createRadialGradient(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 0, 64 + Math.cos(a) * d, 64 + Math.sin(a) * d, r);
      g.addColorStop(0, rgba(255, 255, 255, 0.22));
      g.addColorStop(1, rgba(255, 255, 255, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    }
  }, 77);
  // Trampa del cazador.
  makeTexture(scene, 'fx_trap', 32, 18, (ctx) => {
    ctx.strokeStyle = rgba(170, 170, 180);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(16, 9, 12, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(16 + Math.cos(a) * 12, 9 + Math.sin(a) * 6);
      ctx.lineTo(16 + Math.cos(a) * 8, 9 + Math.sin(a) * 4 - 3);
      ctx.stroke();
    }
    ctx.fillStyle = rgba(90, 200, 60);
    ctx.beginPath();
    ctx.arc(16, 9, 2.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Recogibles.
  makeTexture(scene, 'pickup_gold', 18, 12, (ctx, rng) => {
    for (let i = 0; i < 6; i++) {
      const x = rng.range(4, 14);
      const y = rng.range(4, 9);
      const g = ctx.createRadialGradient(x - 1, y - 1, 0.5, x, y, 3);
      g.addColorStop(0, rgba(255, 245, 180));
      g.addColorStop(1, rgba(200, 140, 30));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y, 3, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 9);
  makeTexture(scene, 'pickup_globe', 16, 16, (ctx) => {
    const g = ctx.createRadialGradient(6, 6, 1, 8, 8, 7);
    g.addColorStop(0, rgba(255, 200, 200));
    g.addColorStop(0.5, rgba(220, 30, 40));
    g.addColorStop(1, rgba(90, 0, 10));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(8, 8, 7, 0, Math.PI * 2);
    ctx.fill();
  });
  makeTexture(scene, 'pickup_potion', 14, 20, (ctx) => {
    ctx.fillStyle = rgba(90, 70, 50);
    ctx.fillRect(5, 1, 4, 4);
    const g = ctx.createRadialGradient(6, 12, 1, 7, 13, 7);
    g.addColorStop(0, rgba(255, 140, 140));
    g.addColorStop(1, rgba(150, 10, 20));
    ctx.fillStyle = g;
    ctx.strokeStyle = rgba(220, 220, 230, 0.8);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(5, 5);
    ctx.lineTo(5, 8);
    ctx.arc(7, 13, 6, -2.2, 0.94 + Math.PI);
    ctx.lineTo(9, 8);
    ctx.lineTo(9, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });
  // Haz de luz vertical para objetos valiosos.
  makeTexture(scene, 'fx_beam', 16, 96, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 96);
    g.addColorStop(0, rgba(255, 255, 255, 0));
    g.addColorStop(0.7, rgba(255, 255, 255, 0.5));
    g.addColorStop(1, rgba(255, 255, 255, 0.9));
    const h = ctx.createLinearGradient(0, 0, 16, 0);
    ctx.fillStyle = g;
    ctx.fillRect(4, 0, 8, 96);
    h.addColorStop(0, rgba(0, 0, 0, 1));
    void h;
  });
  // Hoja cayendo, ceniza, mota de polvo (partículas ambientales).
  makeTexture(scene, 'fx_leaf', 8, 6, (ctx) => {
    ctx.fillStyle = rgba(150, 90, 40);
    ctx.beginPath();
    ctx.ellipse(4, 3, 3.5, 1.8, 0.4, 0, Math.PI * 2);
    ctx.fill();
  });
  makeTexture(scene, 'fx_flake', 6, 6, (ctx) => {
    const g = ctx.createRadialGradient(3, 3, 0, 3, 3, 3);
    g.addColorStop(0, rgba(255, 255, 255, 1));
    g.addColorStop(1, rgba(255, 255, 255, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 6, 6);
  });
}
