import type { SkillDefinition } from '../core/types';

export const SKILLS: Record<string, SkillDefinition> = {
  seismic_slam: {
    id: 'seismic_slam',
    name: 'Golpe Sísmico',
    description: 'Golpea el suelo y daña y empuja a todos los enemigos cercanos.',
    icon: 'slam',
    cost: 30,
    cooldownMs: 5000,
    radius: 2.6,
    damage: { min: 18, max: 26, type: 'physical' },
    scaling: 1.2,
    knockback: 1.4,
    hitDelayMs: 180,
  },
};
