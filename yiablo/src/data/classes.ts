import type { ClassId } from '../core/types';

export interface Attributes {
  strength: number;
  dexterity: number;
  intelligence: number;
  vitality: number;
}

export interface ClassDefinition {
  id: ClassId;
  name: string;
  description: string;
  resourceName: string;
  /** Color CSS de la barra de recurso. */
  resourceColor: string;
  primary: 'strength' | 'dexterity' | 'intelligence';
  baseAttributes: Attributes;
  /** Crecimiento automático por nivel (además de los puntos libres). */
  attributesPerLevel: Attributes;
  baseLife: number;
  baseResource: number;
  /** Recurso por segundo (maná, concentración). */
  baseResourceRegen: number;
  /** Recurso por objetivo alcanzado con el ataque básico. */
  resourceOnHit: number;
  /** Pérdida por segundo fuera de combate (furia). */
  resourceDecay: number;
  baseArmor: number;
  baseMoveSpeed: number;
  baseCrit: number;
  /** Daño de arma sin equipar. */
  unarmed: { min: number; max: number };
  basicSkill: string;
  /** Habilidades disponibles al empezar. */
  startingSkills: string[];
  /** Clave de aspecto (LOOKS). */
  look: string;
}

export const CLASSES: Record<ClassId, ClassDefinition> = {
  warrior: {
    id: 'warrior',
    name: 'Guerrero',
    description: 'Combatiente cuerpo a cuerpo de gran resistencia. Genera Furia golpeando y la gasta en ataques devastadores de área.',
    resourceName: 'Furia',
    resourceColor: '#e0702a',
    primary: 'strength',
    baseAttributes: { strength: 25, dexterity: 12, intelligence: 8, vitality: 22 },
    attributesPerLevel: { strength: 2, dexterity: 1, intelligence: 0, vitality: 2 },
    baseLife: 60,
    baseResource: 100,
    baseResourceRegen: 0,
    resourceOnHit: 8,
    resourceDecay: 4,
    baseArmor: 30,
    baseMoveSpeed: 3.3,
    baseCrit: 0.05,
    unarmed: { min: 4, max: 7 },
    basicSkill: 'cleave',
    startingSkills: ['seismic_slam'],
    look: 'warrior',
  },
  sorcerer: {
    id: 'sorcerer',
    name: 'Hechicero',
    description: 'Maestro del fuego, el hielo y el rayo. Frágil, pero controla a las multitudes y destruye a distancia.',
    resourceName: 'Maná',
    resourceColor: '#3f7fe0',
    primary: 'intelligence',
    baseAttributes: { strength: 8, dexterity: 12, intelligence: 26, vitality: 16 },
    attributesPerLevel: { strength: 0, dexterity: 1, intelligence: 3, vitality: 1 },
    baseLife: 45,
    baseResource: 120,
    baseResourceRegen: 9,
    resourceOnHit: 0,
    resourceDecay: 0,
    baseArmor: 10,
    baseMoveSpeed: 3.4,
    baseCrit: 0.05,
    unarmed: { min: 3, max: 6 },
    basicSkill: 'arcane_bolt',
    startingSkills: ['fireball'],
    look: 'sorcerer',
  },
  hunter: {
    id: 'hunter',
    name: 'Cazador',
    description: 'Ágil tirador con arcos y dagas. Golpes críticos, trampas y venenos; gran movilidad.',
    resourceName: 'Concentración',
    resourceColor: '#7ac04a',
    primary: 'dexterity',
    baseAttributes: { strength: 10, dexterity: 26, intelligence: 10, vitality: 18 },
    attributesPerLevel: { strength: 1, dexterity: 3, intelligence: 0, vitality: 1 },
    baseLife: 50,
    baseResource: 100,
    baseResourceRegen: 6,
    resourceOnHit: 4,
    resourceDecay: 0,
    baseArmor: 18,
    baseMoveSpeed: 3.7,
    baseCrit: 0.08,
    unarmed: { min: 3, max: 6 },
    basicSkill: 'quick_shot',
    startingSkills: ['multishot'],
    look: 'hunter',
  },
};
