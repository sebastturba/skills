import type { EnemyDefinition } from '../core/types';

export const ENEMIES: Record<string, EnemyDefinition> = {
  skeleton: {
    id: 'skeleton',
    name: 'Esqueleto Errante',
    texture: 'enemy_skeleton',
    behavior: 'melee',
    maxHealth: 42,
    armor: 10,
    resistances: { cold: 0.25, poison: 0.5 },
    moveSpeed: 2.0,
    aggroRange: 7.5,
    attackRange: 0.95,
    attackWindupMs: 480,
    attackCooldownMs: 1300,
    damage: { min: 6, max: 10, type: 'physical' },
    radius: 0.3,
    xp: 12,
  },
};
