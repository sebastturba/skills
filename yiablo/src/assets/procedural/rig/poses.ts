import { ANIMS, NEUTRAL, type AnimName, type Pose } from './types';

/** Pose de cada fotograma. Mismas tablas para humanoides y bestias. */
export function poseFor(anim: AnimName, frame: number, weapon: string): Pose {
  const p: Pose = { ...NEUTRAL };
  const ranged = weapon === 'bow';
  const caster = weapon === 'staff';
  switch (anim) {
    case 'idle':
      p.bob = frame === 0 ? 0 : 0.8;
      p.armF = NEUTRAL.armF + (frame === 0 ? 0 : 0.05);
      break;
    case 'walk': {
      const ph = (frame / ANIMS.walk) * Math.PI * 2;
      p.legF = Math.sin(ph) * 0.55;
      p.legB = -Math.sin(ph) * 0.55;
      p.armB = -Math.sin(ph) * 0.4;
      p.armF = NEUTRAL.armF + Math.sin(ph) * 0.25;
      p.bob = Math.abs(Math.cos(ph)) * 1.5;
      p.lean = 0.06;
      break;
    }
    case 'attack': {
      if (ranged) {
        // Tensar y soltar el arco.
        const draw = [0.3, 0.8, 1, 0][frame];
        p.armF = 1.5;
        p.armB = -0.6 - draw * 0.4;
        p.glow = draw;
        p.lean = -0.05;
      } else {
        // Preparación por encima de la cabeza → tajo → final → recuperación.
        const arm = [2.7, 1.9, 0.45, 0.7][frame];
        const lean = [-0.12, 0.05, 0.22, 0.1][frame];
        p.armF = arm;
        p.lean = lean;
        p.legF = [0.1, 0.35, 0.5, 0.3][frame];
        p.legB = [0, -0.2, -0.35, -0.2][frame];
        p.armB = [-0.4, -0.2, 0.2, 0][frame];
      }
      break;
    }
    case 'cast': {
      p.armF = caster ? [1.2, 2.2, 1.7][frame] : [1.6, 2.6, 2.2][frame];
      p.armB = [-0.8, -1.6, -1.2][frame];
      p.glow = [0.3, 1, 0.6][frame];
      p.lean = [-0.05, -0.12, 0][frame];
      p.bob = [0, 1, 0.5][frame];
      break;
    }
    case 'death': {
      p.fall = [0.15, 0.45, 0.8, 1][frame];
      p.armF = 1 + frame * 0.4;
      p.armB = -0.6;
      p.legF = 0.2 * frame;
      break;
    }
  }
  return p;
}
