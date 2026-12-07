/** Tipos compartidos por los sistemas de juego. */

export type DamageType = 'physical' | 'fire' | 'cold' | 'lightning' | 'poison';
export type ElementalType = Exclude<DamageType, 'physical'>;
export type Team = 'player' | 'enemy';
export type ClassId = 'warrior' | 'sorcerer' | 'hunter';

export interface DamageRoll {
  min: number;
  max: number;
  type: DamageType;
}

export const DAMAGE_COLORS: Record<DamageType, string> = {
  physical: '#f2e6d0',
  fire: '#ff8a3a',
  cold: '#8fd0ff',
  lightning: '#f4ef7a',
  poison: '#8fe060',
};

export const DAMAGE_NAMES: Record<DamageType, string> = {
  physical: 'físico',
  fire: 'fuego',
  cold: 'frío',
  lightning: 'rayo',
  poison: 'veneno',
};
