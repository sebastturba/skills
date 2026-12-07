import type { ClassDefinition, ClassId } from '../core/types';

/**
 * Definiciones de clase. Solo el Guerrero es jugable en esta fase; Hechicero
 * y Cazador se añadirán en la Fase 3 con sus propias habilidades.
 */
export const CLASSES: Partial<Record<ClassId, ClassDefinition>> = {
  warrior: {
    id: 'warrior',
    name: 'Guerrero',
    resourceName: 'Furia',
    baseAttributes: { strength: 25, dexterity: 12, intelligence: 8, vitality: 22 },
    baseArmor: 30,
    baseMoveSpeed: 3.4,
    baseCritChance: 0.08,
    resourceMax: 100,
    resourceOnHit: 9,
    resourceDecayPerSec: 1.5,
    basicAttack: {
      name: 'Tajo',
      damage: { min: 9, max: 15, type: 'physical' },
      range: 1.5,
      arcDegrees: 130,
      cooldownMs: 480,
      hitDelayMs: 140,
      knockback: 0.35,
    },
    skills: ['seismic_slam', null, null, null],
  },
};
