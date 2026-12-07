import type { DamageType } from '../core/types';
import type { StatusId } from '../combat/Status';

interface AttackBase {
  /** Distancia desde la que se usa (celdas). */
  range: number;
  /** Distancia mínima (p. ej. embestidas). */
  minRange?: number;
  /** Aviso antes del golpe: el jugador puede reaccionar. */
  windupMs: number;
  cooldownMs: number;
  /** Multiplicador sobre el daño base del monstruo. */
  mult: number;
  type: DamageType;
  status?: { id: StatusId; chance: number };
  /** Peso al elegir entre varios ataques disponibles. */
  weight?: number;
  /** Animación (ataque o conjuro). */
  anim?: 'attack' | 'cast';
}

export type EnemyAttack =
  | (AttackBase & { kind: 'melee'; arcDeg: number; knockback?: number })
  | (AttackBase & {
      kind: 'projectile';
      texture: string;
      speed: number;
      count?: number;
      spreadDeg?: number;
      explodeRadius?: number;
      /** Ráfaga: proyectiles que salen girando en círculo. */
      ring?: boolean;
    })
  | (AttackBase & { kind: 'charge'; distance: number; durationMs: number })
  | (AttackBase & { kind: 'ground'; radius: number; delayMs: number; count?: number; scatter?: number; zone?: { durationMs: number; mult: number } })
  | (AttackBase & { kind: 'nova'; radius: number; knockback?: number })
  | (AttackBase & { kind: 'summon'; minion: string; count: number; maxAlive: number });

export type EnemyFamily = 'undead' | 'beast' | 'demon' | 'human';

/** Definición de monstruo a nivel 1. El nivel de la zona lo escala. */
export interface EnemyDefinition {
  id: string;
  name: string;
  family: EnemyFamily;
  /** Clave de aspecto (LOOKS) y de hoja de sprites. */
  look: string;
  life: number;
  armor: number;
  res?: Partial<Record<'fire' | 'cold' | 'lightning' | 'poison', number>>;
  /** Celdas por segundo. */
  speed: number;
  damage: { min: number; max: number };
  radius: number;
  aggroRange: number;
  /** Arqueros y lanzadores: distancia que intentan mantener. */
  keepDistance?: number;
  attacks: EnemyAttack[];
  xp: number;
  /** Modificador de probabilidad de botín. */
  lootBonus?: number;
  dodge?: number;
  /** Aguante: 1 = normal. Mayor = se aturde menos. */
  poise?: number;
}

/** Fase de un jefe: cambia sus ataques al bajar de cierta vida. */
export interface BossPhase {
  /** Fracción de vida en la que empieza (1 = desde el inicio). */
  at: number;
  name: string;
  attacks: EnemyAttack[];
  speedMult?: number;
  /** Esbirros que invoca al entrar en la fase. */
  summon?: { minion: string; count: number };
  /** Grito al entrar en la fase. */
  shout?: string;
}

export interface BossDefinition extends EnemyDefinition {
  title: string;
  phases: BossPhase[];
  /** Objeto único que puede soltar (id de UNIQUES). */
  uniqueDrops: string[];
}
