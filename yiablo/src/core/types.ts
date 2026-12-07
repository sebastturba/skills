/** Tipos compartidos por los sistemas de juego. */

export type DamageType = 'physical' | 'fire' | 'cold' | 'lightning' | 'poison';

export type Resistances = Partial<Record<Exclude<DamageType, 'physical'>, number>>;

export interface Attributes {
  strength: number;
  dexterity: number;
  intelligence: number;
  vitality: number;
}

/** Estadísticas de combate ya calculadas (derivadas de atributos + equipo). */
export interface CombatStats {
  maxHealth: number;
  armor: number;
  resistances: Resistances;
  critChance: number;
  critMultiplier: number;
  moveSpeed: number;
}

export interface DamageRoll {
  min: number;
  max: number;
  type: DamageType;
}

export interface HitResult {
  amount: number;
  crit: boolean;
  type: DamageType;
}

export type ClassId = 'warrior' | 'sorcerer' | 'hunter';

export interface ClassDefinition {
  id: ClassId;
  name: string;
  resourceName: string;
  baseAttributes: Attributes;
  baseArmor: number;
  baseMoveSpeed: number;
  baseCritChance: number;
  resourceMax: number;
  /** Recurso ganado por golpe acertado (furia) o regenerado por segundo (maná). */
  resourceOnHit: number;
  resourceDecayPerSec: number;
  basicAttack: BasicAttackDefinition;
  /** Habilidades de los cuatro botones; null = espacio aún vacío. */
  skills: [string | null, string | null, string | null, string | null];
}

export interface BasicAttackDefinition {
  name: string;
  damage: DamageRoll;
  /** Alcance en celdas. */
  range: number;
  /** Ángulo total del arco frontal, en grados. */
  arcDegrees: number;
  cooldownMs: number;
  /** Momento del golpe dentro de la animación. */
  hitDelayMs: number;
  knockback: number;
}

export interface SkillDefinition {
  id: string;
  name: string;
  description: string;
  icon: string;
  cost: number;
  cooldownMs: number;
  radius: number;
  damage: DamageRoll;
  /** Multiplicador sobre el bono de atributo principal. */
  scaling: number;
  knockback: number;
  hitDelayMs: number;
}

export type EnemyBehavior = 'melee';

export interface EnemyDefinition {
  id: string;
  name: string;
  texture: string;
  behavior: EnemyBehavior;
  maxHealth: number;
  armor: number;
  resistances: Resistances;
  moveSpeed: number;
  aggroRange: number;
  attackRange: number;
  attackWindupMs: number;
  attackCooldownMs: number;
  damage: DamageRoll;
  radius: number;
  xp: number;
}
