import type { Vec2 } from '../core/Iso';
import type { DamageType, Team } from '../core/types';
import type { DerivedStats } from '../stats/Derived';
import type { StatusSet } from './Status';

/** Daño ya mitigado que llega a un objetivo. */
export interface IncomingDamage {
  amount: number;
  type: DamageType;
  crit: boolean;
  from: Vec2;
  knockback: number;
  /** Impacto fuerte: interrumpe preparaciones de ataque. */
  heavy: boolean;
  /** Daño por estado (sin empuje ni aturdimiento). */
  dot: boolean;
  blocked: boolean;
  source?: Combatant;
}

/** Cualquier cosa que puede recibir daño. */
export interface Combatant {
  readonly id: number;
  readonly team: Team;
  pos: Vec2;
  readonly radius: number;
  alive: boolean;
  stats: DerivedStats;
  readonly statuses: StatusSet;
  readonly isBoss: boolean;
  receiveDamage(d: IncomingDamage): void;
  /** Avisa de que se esquivó un golpe (texto flotante). */
  onDodged(): void;
}

/** Quien inflige daño. Se toma una instantánea al disparar proyectiles. */
export interface DamageSource {
  team: Team;
  pos: Vec2;
  stats: DerivedStats;
  entity?: Combatant & {
    onDamageDealt?(amount: number, target: Combatant, opts: { skillId?: string }, crit: boolean): void;
    onKill?(target: Combatant): void;
  };
}
