import { grad, shade } from './color';
import type { HumanoidLook, Pose } from './types';

/**
 * Dibuja un humanoide en un recuadro de 48×64 (unidades lógicas), pies en
 * (24, 60), mirando a la derecha en 3/4. `back` = vista de espaldas.
 * Las extremidades son segmentos articulados para poder animarlas por pose.
 */
const FEET_Y = 60;
const HIP_Y = 42;
const SHOULDER_Y = 25;
const CX = 24;

interface Joint {
  x: number;
  y: number;
}

function limb(ctx: CanvasRenderingContext2D, from: Joint, angle: number, len: number, width: number, color: string | CanvasGradient): Joint {
  const to = { x: from.x + Math.sin(angle) * len, y: from.y + Math.cos(angle) * len };
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  return to;
}

function bodyPalette(look: HumanoidLook) {
  switch (look.body) {
    case 'skeleton':
      return { limbW: 1.9, legCol: '#d6ccb4', armCol: '#d6ccb4', torsoW: 0 };
    case 'demon':
      return { limbW: 4.2, legCol: look.skin, armCol: look.skin, torsoW: 1.25 };
    case 'zombie':
      return { limbW: 3.2, legCol: shade(look.primary, -0.3), armCol: look.skin, torsoW: 1 };
    case 'robed':
    case 'cultist':
      return { limbW: 3.4, legCol: shade(look.primary, -0.4), armCol: look.primary, torsoW: 1 };
    case 'leather':
      return { limbW: 3.6, legCol: shade(look.secondary, -0.3), armCol: look.primary, torsoW: 1 };
    default:
      return { limbW: 4.2, legCol: shade(look.metal, -0.2), armCol: look.metal, torsoW: 1.1 };
  }
}

function drawLeg(ctx: CanvasRenderingContext2D, look: HumanoidLook, hip: Joint, angle: number, col: string, w: number): void {
  const knee = limb(ctx, hip, angle, 9.5, w, col);
  const foot = limb(ctx, knee, angle * 0.4 - Math.abs(angle) * 0.25, 8.5, w * 0.9, col);
  if (look.body !== 'skeleton') {
    ctx.fillStyle = look.body === 'demon' ? shade(look.skin, -0.5) : '#1c1410';
    ctx.beginPath();
    ctx.ellipse(foot.x + 1.4, foot.y + 0.6, 3, 1.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWeapon(ctx: CanvasRenderingContext2D, look: HumanoidLook, hand: Joint, angle: number, pose: Pose): void {
  ctx.save();
  ctx.translate(hand.x, hand.y);
  // La hoja forma un ángulo fijo con el antebrazo (empuñadura natural):
  // el eje local +y del arma se orienta a "ángulo del antebrazo + desfase".
  const offset = look.weapon === 'staff' ? 2.5 : look.weapon === 'claws' ? 0 : 1.0;
  ctx.rotate(-(angle + offset));
  const metal = look.metal;
  const glow = look.aura;
  switch (look.weapon) {
    case 'sword':
    case 'greatsword': {
      const L = look.weapon === 'greatsword' ? 30 : 22;
      const W = look.weapon === 'greatsword' ? 2.2 : 1.6;
      ctx.fillStyle = grad(ctx, metal, -W, 0, W, 0);
      ctx.beginPath();
      ctx.moveTo(-W, 3);
      ctx.lineTo(W, 3);
      ctx.lineTo(W * 0.8, 3 + L);
      ctx.lineTo(0, 6 + L);
      ctx.lineTo(-W * 0.8, 3 + L);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = look.secondary;
      ctx.fillRect(-4.5, 1.5, 9, 2);
      ctx.fillStyle = '#2a1a10';
      ctx.fillRect(-1, -3, 2, 5);
      break;
    }
    case 'axe': {
      ctx.strokeStyle = '#4a3020';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.lineTo(0, 22);
      ctx.stroke();
      ctx.fillStyle = grad(ctx, metal, 0, 14, 9, 24);
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.quadraticCurveTo(10, 13, 10, 18);
      ctx.quadraticCurveTo(10, 24, 0, 23);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'mace': {
      ctx.strokeStyle = '#3a2a1a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.lineTo(0, 16);
      ctx.stroke();
      ctx.fillStyle = grad(ctx, metal, -4, 15, 4, 23);
      ctx.beginPath();
      ctx.arc(0, 19, 4.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'spear': {
      ctx.strokeStyle = '#4a3020';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(0, 26);
      ctx.stroke();
      ctx.fillStyle = metal;
      ctx.beginPath();
      ctx.moveTo(-2, 26);
      ctx.lineTo(2, 26);
      ctx.lineTo(0, 34);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'dagger': {
      ctx.fillStyle = grad(ctx, metal, -1, 0, 1, 0);
      ctx.beginPath();
      ctx.moveTo(-1.2, 2);
      ctx.lineTo(1.2, 2);
      ctx.lineTo(0, 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = look.secondary;
      ctx.fillRect(-3, 1, 6, 1.5);
      break;
    }
    case 'staff': {
      ctx.strokeStyle = '#3b2616';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(0, 22);
      ctx.stroke();
      const g = ctx.createRadialGradient(0, 24, 0, 0, 24, 6 + pose.glow * 5);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, glow ?? '#7fb6ff');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 24, 6 + pose.glow * 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = look.secondary;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 24, 3.4, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'claws': {
      ctx.strokeStyle = '#e8e0d0';
      ctx.lineWidth = 1;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 1.4, 1);
        ctx.quadraticCurveTo(i * 2.4 + 2, 5, i * 1.6 + 1, 8);
        ctx.stroke();
      }
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

function drawBow(ctx: CanvasRenderingContext2D, look: HumanoidLook, hand: Joint, draw: number): void {
  ctx.save();
  ctx.translate(hand.x, hand.y);
  ctx.strokeStyle = '#5a3a20';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.quadraticCurveTo(7, 0, 0, 12);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(230,220,200,0.85)';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(-draw * 6, 0);
  ctx.lineTo(0, 12);
  ctx.stroke();
  if (draw > 0.2) {
    ctx.strokeStyle = look.metal;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-draw * 6, 0);
    ctx.lineTo(10, 0);
    ctx.stroke();
  }
  ctx.restore();
}

function drawShield(ctx: CanvasRenderingContext2D, look: HumanoidLook, at: Joint): void {
  ctx.save();
  ctx.translate(at.x - 2, at.y - 4);
  ctx.fillStyle = grad(ctx, look.primary, -6, -8, 6, 10);
  ctx.beginPath();
  ctx.moveTo(-6, -8);
  ctx.lineTo(6, -8);
  ctx.lineTo(6, 1);
  ctx.quadraticCurveTo(5, 8, 0, 11);
  ctx.quadraticCurveTo(-5, 8, -6, 1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = look.metal;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = look.secondary;
  ctx.beginPath();
  ctx.arc(0, -0.5, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawOrb(ctx: CanvasRenderingContext2D, look: HumanoidLook, at: Joint, glow: number): void {
  const r = 3 + glow * 2;
  const g = ctx.createRadialGradient(at.x, at.y - 3, 0, at.x, at.y - 3, r * 2);
  g.addColorStop(0, '#fff');
  g.addColorStop(0.4, look.aura ?? '#a070ff');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(at.x, at.y - 3, r * 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawTorso(ctx: CanvasRenderingContext2D, look: HumanoidLook, back: boolean, bulk: number, pose: Pose): void {
  const w = 7 * bulk;
  const top = SHOULDER_Y - 1;
  if (look.body === 'skeleton') {
    ctx.strokeStyle = '#a89878';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(CX, HIP_Y);
    ctx.lineTo(CX, top);
    ctx.stroke();
    ctx.strokeStyle = '#d8ceb6';
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(CX, top + 3 + i * 3.1, 6 - i * 0.8, 1.9, 0, Math.PI * 0.05, Math.PI * 0.95);
      ctx.stroke();
    }
    ctx.fillStyle = '#8e7e60';
    ctx.beginPath();
    ctx.ellipse(CX, HIP_Y, 5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shade(look.primary, -0.2);
    ctx.beginPath();
    ctx.moveTo(CX - 5, HIP_Y - 1);
    ctx.lineTo(CX + 5, HIP_Y - 1);
    ctx.lineTo(CX + 6, HIP_Y + 6);
    ctx.lineTo(CX + 2, HIP_Y + 4);
    ctx.lineTo(CX - 1, HIP_Y + 7);
    ctx.lineTo(CX - 6, HIP_Y + 5);
    ctx.closePath();
    ctx.fill();
    return;
  }

  const robe = look.body === 'robed' || look.body === 'cultist';
  const bottom = robe ? FEET_Y - 3 : HIP_Y + 2;
  const sway = robe ? (pose.legF - pose.legB) * 3 : 0;
  const main = look.body === 'armored' ? look.metal : look.body === 'demon' ? look.skin : look.primary;
  ctx.fillStyle = grad(ctx, main, CX - w, top, CX + w, bottom);
  ctx.beginPath();
  ctx.moveTo(CX - w, top);
  ctx.lineTo(CX + w, top);
  ctx.lineTo(CX + w * (robe ? 1.35 : 0.85) + sway, bottom);
  ctx.lineTo(CX - w * (robe ? 1.35 : 0.85) + sway, bottom);
  ctx.closePath();
  ctx.fill();

  if (look.body === 'demon') {
    // Musculatura y taparrabos.
    ctx.strokeStyle = shade(look.skin, -0.45, 0.8);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(CX, top + 3);
    ctx.lineTo(CX, top + 14);
    ctx.moveTo(CX - 4, top + 8);
    ctx.lineTo(CX + 4, top + 8);
    ctx.stroke();
    ctx.fillStyle = look.primary;
    ctx.fillRect(CX - w * 0.85, HIP_Y - 1, w * 1.7, 6);
  } else if (look.body === 'zombie') {
    // Ropa hecha jirones con piel a la vista.
    ctx.fillStyle = look.skin;
    ctx.beginPath();
    ctx.moveTo(CX + 1, top + 4);
    ctx.lineTo(CX + 5, top + 9);
    ctx.lineTo(CX + 2, top + 15);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(80,20,20,0.7)';
    ctx.fillRect(CX - 3, top + 10, 2, 3);
  } else if (!back) {
    // Tabardo / pechera.
    ctx.fillStyle = look.body === 'armored' ? look.primary : shade(look.primary, -0.25);
    ctx.beginPath();
    ctx.moveTo(CX - 3.5, top + 3);
    ctx.lineTo(CX + 3.5, top + 3);
    ctx.lineTo(CX + 3, robe ? bottom - 2 : HIP_Y + 8);
    ctx.lineTo(CX, robe ? bottom : HIP_Y + 6);
    ctx.lineTo(CX - 3, robe ? bottom - 2 : HIP_Y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = look.secondary;
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }
  // Cinturón.
  if (look.body !== 'demon') {
    ctx.fillStyle = '#2e1e14';
    ctx.fillRect(CX - w * 0.9, HIP_Y - 1.5, w * 1.8, 2.4);
    ctx.fillStyle = look.secondary;
    ctx.fillRect(CX - 1, HIP_Y - 1.5, 2, 2.4);
  }
  // Hombreras.
  if (look.body === 'armored') {
    for (const sx of [-1, 1]) {
      ctx.fillStyle = grad(ctx, look.metal, CX + sx * w - 4, top - 4, CX + sx * w + 4, top + 4);
      ctx.beginPath();
      ctx.ellipse(CX + sx * (w - 1), top + 1.5, 4.4, 3.4, sx * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawHead(ctx: CanvasRenderingContext2D, look: HumanoidLook, back: boolean): void {
  const hy = SHOULDER_Y - 9;
  if (look.body === 'skeleton' || look.helm === 'skull') {
    const g = ctx.createRadialGradient(CX - 1, hy - 2, 1, CX, hy, 7);
    g.addColorStop(0, '#efe6cf');
    g.addColorStop(1, '#9a8a6a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(CX, hy, 5.4, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(CX - 3.4, hy + 3, 6.8, 3.2);
    if (!back) {
      ctx.fillStyle = '#120808';
      ctx.beginPath();
      ctx.ellipse(CX - 2.2, hy, 1.6, 1.8, 0, 0, Math.PI * 2);
      ctx.ellipse(CX + 2.4, hy, 1.6, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
      if (look.eyes) {
        ctx.fillStyle = look.eyes;
        ctx.fillRect(CX - 2.7, hy - 0.3, 1, 1);
        ctx.fillRect(CX + 1.9, hy - 0.3, 1, 1);
      }
    }
  } else {
    ctx.fillStyle = look.skin;
    ctx.beginPath();
    ctx.ellipse(CX, hy, 4.8, 5.4, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!back && look.helm !== 'greathelm') {
      ctx.fillStyle = look.eyes ?? '#1a0e0a';
      ctx.fillRect(CX + 0.5, hy - 1, 1.3, 1.1);
      ctx.fillRect(CX + 3, hy - 1, 1.1, 1.1);
    }
  }
  switch (look.helm) {
    case 'greathelm': {
      ctx.fillStyle = grad(ctx, look.metal, CX - 6, hy - 7, CX + 6, hy + 7);
      ctx.beginPath();
      ctx.moveTo(CX - 5.6, hy + 6);
      ctx.lineTo(CX - 5.6, hy - 2);
      ctx.quadraticCurveTo(CX, hy - 11, CX + 5.6, hy - 2);
      ctx.lineTo(CX + 5.6, hy + 6);
      ctx.closePath();
      ctx.fill();
      if (!back) {
        ctx.fillStyle = '#080608';
        ctx.fillRect(CX - 3.6, hy - 0.5, 8, 1.6);
        ctx.fillRect(CX + 0.2, hy - 0.5, 1.4, 5.5);
        ctx.fillStyle = look.eyes ?? 'rgba(255,140,60,0.7)';
        ctx.fillRect(CX - 2.6, hy - 0.2, 1.2, 0.9);
        ctx.fillRect(CX + 2.6, hy - 0.2, 1.2, 0.9);
      }
      ctx.fillStyle = look.cape ?? look.primary;
      ctx.beginPath();
      ctx.moveTo(CX - 1, hy - 8);
      ctx.lineTo(CX + 1, hy - 8);
      ctx.lineTo(CX + 2, hy - 13);
      ctx.lineTo(CX - 2, hy - 11);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'hood':
    case 'cowl': {
      ctx.fillStyle = grad(ctx, look.primary, CX - 7, hy - 8, CX + 7, hy + 8);
      ctx.beginPath();
      ctx.moveTo(CX - 7, hy + 7);
      ctx.quadraticCurveTo(CX - 7, hy - 9, CX + 1, hy - 9);
      ctx.quadraticCurveTo(CX + 8, hy - 7, CX + 6.5, hy + 7);
      ctx.closePath();
      ctx.fill();
      if (!back) {
        ctx.fillStyle = 'rgba(0,0,0,0.85)';
        ctx.beginPath();
        ctx.ellipse(CX + 1.5, hy + 0.5, 3.6, 4.4, 0, 0, Math.PI * 2);
        ctx.fill();
        if (look.eyes || look.helm === 'cowl') {
          ctx.fillStyle = look.eyes ?? '#ffd27a';
          ctx.fillRect(CX + 0.3, hy - 0.5, 1, 0.9);
          ctx.fillRect(CX + 2.7, hy - 0.5, 1, 0.9);
        }
      }
      break;
    }
    case 'horned': {
      ctx.fillStyle = grad(ctx, look.metal, CX - 6, hy - 6, CX + 6, hy + 4);
      ctx.beginPath();
      ctx.ellipse(CX, hy - 2, 5.8, 4.6, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'crown': {
      ctx.fillStyle = '#d4a640';
      ctx.beginPath();
      ctx.moveTo(CX - 5, hy - 4);
      for (let i = 0; i <= 4; i++) {
        ctx.lineTo(CX - 5 + i * 2.5, hy - (i % 2 === 0 ? 10 : 6));
      }
      ctx.lineTo(CX + 5, hy - 4);
      ctx.closePath();
      ctx.fill();
      break;
    }
    default:
      break;
  }
  if (look.horns || look.helm === 'horned') {
    ctx.strokeStyle = look.horns ? '#2a1612' : '#d8ceb6';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(CX - 4, hy - 4);
    ctx.quadraticCurveTo(CX - 10, hy - 6, CX - 8, hy - 13);
    ctx.moveTo(CX + 4, hy - 4);
    ctx.quadraticCurveTo(CX + 10, hy - 6, CX + 8, hy - 13);
    ctx.stroke();
  }
}

function drawCape(ctx: CanvasRenderingContext2D, look: HumanoidLook, back: boolean, pose: Pose): void {
  if (!look.cape) return;
  const flow = -Math.abs(pose.legF - pose.legB) * 3 - 1;
  ctx.fillStyle = grad(ctx, look.cape, 0, SHOULDER_Y, 0, FEET_Y);
  ctx.beginPath();
  if (back) {
    ctx.moveTo(CX - 8, SHOULDER_Y - 1);
    ctx.lineTo(CX + 8, SHOULDER_Y - 1);
    ctx.lineTo(CX + 11 + flow * 0.3, FEET_Y - 4);
    ctx.lineTo(CX + 4, FEET_Y - 6);
    ctx.lineTo(CX - 1, FEET_Y - 3);
    ctx.lineTo(CX - 6, FEET_Y - 6);
    ctx.lineTo(CX - 11 + flow, FEET_Y - 4);
  } else {
    ctx.moveTo(CX - 7, SHOULDER_Y);
    ctx.lineTo(CX + 2, SHOULDER_Y);
    ctx.lineTo(CX - 2, FEET_Y - 5);
    ctx.lineTo(CX - 9 + flow, FEET_Y - 3);
    ctx.lineTo(CX - 13 + flow, FEET_Y - 8);
  }
  ctx.closePath();
  ctx.fill();
}

function drawWings(ctx: CanvasRenderingContext2D, look: HumanoidLook, pose: Pose): void {
  if (!look.wings) return;
  const flap = Math.sin(pose.bob * 2) * 2;
  ctx.fillStyle = shade(look.skin, -0.55, 0.9);
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(CX + sx * 3, SHOULDER_Y + 2);
    ctx.lineTo(CX + sx * 18, SHOULDER_Y - 10 - flap);
    ctx.lineTo(CX + sx * 15, SHOULDER_Y + 2);
    ctx.lineTo(CX + sx * 19, SHOULDER_Y + 8);
    ctx.lineTo(CX + sx * 6, SHOULDER_Y + 10);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawHumanoid(ctx: CanvasRenderingContext2D, look: HumanoidLook, pose: Pose, back: boolean): void {
  const bulk = look.bulk ?? 1;
  const pal = bodyPalette(look);
  const lean = pose.lean + (look.hunch ?? 0);

  ctx.save();
  // Caída (muerte): gira alrededor de los pies.
  if (pose.fall > 0) {
    // Gira alrededor de la cadera y baja hasta el suelo: el cuerpo tendido
    // queda centrado en el fotograma.
    ctx.translate(CX, HIP_Y + pose.fall * 12);
    ctx.rotate(-pose.fall * 1.45);
    ctx.translate(-CX, -HIP_Y);
  }
  ctx.translate(0, -pose.bob);

  const hipF = { x: CX + 2.2, y: HIP_Y };
  const hipB = { x: CX - 2.2, y: HIP_Y };

  if (back) drawCape(ctx, look, false, pose);
  else drawWings(ctx, look, pose);

  // Pierna trasera, brazo trasero (detrás del torso).
  const robe = look.body === 'robed' || look.body === 'cultist';
  drawLeg(ctx, look, hipB, -pose.legB, shade(pal.legCol, -0.25), pal.limbW * 0.95);
  if (!robe) drawLeg(ctx, look, hipF, pose.legF, pal.legCol, pal.limbW);

  ctx.save();
  // El torso se inclina desde la cadera.
  ctx.translate(CX, HIP_Y);
  ctx.rotate(lean);
  ctx.translate(-CX, -HIP_Y);

  const shoulderB = { x: CX - 6 * pal.torsoW, y: SHOULDER_Y + 1 };
  const shoulderF = { x: CX + 6 * pal.torsoW, y: SHOULDER_Y + 1 };

  const backArmCol = shade(pal.armCol, -0.3);
  const elbowB = limb(ctx, shoulderB, -pose.armB, 7.5, pal.limbW * 0.9, backArmCol);
  const handB = limb(ctx, elbowB, -pose.armB * 1.2, 7, pal.limbW * 0.8, backArmCol);

  drawTorso(ctx, look, back, bulk, pose);
  if (!back) drawCape(ctx, look, true, pose);
  else drawWings(ctx, look, pose);
  drawHead(ctx, look, back);

  // Brazo delantero (arma).
  const elbowF = limb(ctx, shoulderF, pose.armF, 7.5, pal.limbW, pal.armCol);
  const handF = limb(ctx, elbowF, pose.armF * 1.15, 7, pal.limbW * 0.85, pal.armCol);
  if (look.body !== 'skeleton') {
    ctx.fillStyle = look.body === 'armored' ? shade(look.metal, 0.1) : look.skin;
    ctx.beginPath();
    ctx.arc(handF.x, handF.y, pal.limbW * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  if (look.weapon === 'bow') drawBow(ctx, look, handF, pose.glow);
  else drawWeapon(ctx, look, handF, pose.armF * 1.15, pose);

  if (look.offhand === 'shield') drawShield(ctx, look, back ? handF : handB);
  else if (look.offhand === 'dagger' && !back) {
    drawWeapon(ctx, { ...look, weapon: 'dagger' }, handB, pose.armB, pose);
  } else if (look.offhand === 'orb') drawOrb(ctx, look, back ? handF : handB, pose.glow);

  ctx.restore();

  if (robe) {
    // La túnica oculta las piernas: solo asoman los pies.
    ctx.fillStyle = '#1a120e';
    ctx.beginPath();
    ctx.ellipse(CX + 3 + pose.legF * 6, FEET_Y - 0.5, 3, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
