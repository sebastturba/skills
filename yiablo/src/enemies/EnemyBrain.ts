import type { EnemyDefinition } from '../core/types';

/**
 * Cerebro de enemigo cuerpo a cuerpo como máquina de estados pura
 * (sin Phaser), para poder probarla y reutilizarla en un servidor.
 *
 * idle ──(jugador en rango de aggro y visible)──▶ chase
 * chase ──(en rango de ataque y sin cooldown)──▶ windup
 * windup ──(termina la preparación)──▶ golpe ▶ recover
 * recover ──(pasa un momento)──▶ chase
 * cualquiera ──(recibe daño)──▶ stagger ▶ chase
 *
 * Aguante (poise): tras un aturdimiento hay STAGGER_IMMUNE_MS en los que los
 * golpes no vuelven a aturdir, y la preparación del golpe solo se interrumpe
 * con impactos fuertes (crítico o habilidad). Así el jugador no puede
 * bloquear a un enemigo para siempre pulsando ataque.
 */
export type BrainState = 'idle' | 'chase' | 'windup' | 'recover' | 'stagger' | 'dead';

export interface Brain {
  state: BrainState;
  timer: number;
  cooldown: number;
  /** Dirección de deambular en idle. */
  wanderAngle: number;
  /** Ms restantes de inmunidad al aturdimiento. */
  staggerImmune: number;
  /** Cazador: persigue al jugador sin importar la distancia (oleadas). */
  hunting: boolean;
}

export interface BrainInput {
  distToPlayer: number;
  canSeePlayer: boolean;
  playerAlive: boolean;
  dtMs: number;
  random: () => number;
}

export interface BrainOutput {
  /** Moverse hacia el jugador (true) o deambular (ángulo) o quedarse quieto. */
  move: 'toPlayer' | 'wander' | 'none';
  /** El golpe se ejecuta en este frame. */
  strike: boolean;
  /** Mirar hacia el jugador este frame. */
  facePlayer: boolean;
}

export const RECOVER_MS = 380;
export const STAGGER_MS = 220;
export const WANDER_CHANGE_MS = 1600;
/** Al perseguir, el enemigo no pierde el interés hasta este múltiplo del aggro. */
export const LEASH_MULT = 1.6;
export const STAGGER_IMMUNE_MS = 900;

export function createBrain(hunting = false): Brain {
  return { state: 'idle', timer: 0, cooldown: 0, wanderAngle: 0, staggerImmune: 0, hunting };
}

/** Devuelve true si el golpe aturdió al enemigo. */
export function stagger(brain: Brain, heavy: boolean): boolean {
  if (brain.state === 'dead' || brain.staggerImmune > 0) return false;
  if (brain.state === 'windup' && !heavy) return false;
  brain.state = 'stagger';
  brain.timer = STAGGER_MS;
  brain.staggerImmune = STAGGER_IMMUNE_MS;
  return true;
}

export function stepBrain(brain: Brain, def: EnemyDefinition, input: BrainInput): BrainOutput {
  const out: BrainOutput = { move: 'none', strike: false, facePlayer: false };
  if (brain.state === 'dead') return out;

  brain.cooldown = Math.max(0, brain.cooldown - input.dtMs);
  brain.timer -= input.dtMs;
  brain.staggerImmune = Math.max(0, brain.staggerImmune - input.dtMs);

  const inAggro =
    input.playerAlive && (brain.hunting || (input.canSeePlayer && input.distToPlayer <= def.aggroRange));

  switch (brain.state) {
    case 'idle': {
      if (inAggro) {
        brain.state = 'chase';
        break;
      }
      if (brain.timer <= 0) {
        brain.timer = WANDER_CHANGE_MS;
        brain.wanderAngle = input.random() * Math.PI * 2;
      }
      // Deambula la mitad del tiempo, descansa la otra mitad.
      out.move = brain.timer > WANDER_CHANGE_MS / 2 ? 'wander' : 'none';
      break;
    }
    case 'chase': {
      if (!input.playerAlive || (!brain.hunting && input.distToPlayer > def.aggroRange * LEASH_MULT)) {
        brain.state = 'idle';
        brain.timer = 0;
        break;
      }
      out.facePlayer = true;
      if (input.distToPlayer <= def.attackRange) {
        if (brain.cooldown <= 0) {
          brain.state = 'windup';
          brain.timer = def.attackWindupMs;
        }
      } else {
        out.move = 'toPlayer';
      }
      break;
    }
    case 'windup': {
      out.facePlayer = true;
      if (brain.timer <= 0) {
        out.strike = true;
        brain.state = 'recover';
        brain.timer = RECOVER_MS;
        brain.cooldown = def.attackCooldownMs;
      }
      break;
    }
    case 'recover':
    case 'stagger': {
      if (brain.timer <= 0) brain.state = 'chase';
      break;
    }
  }
  return out;
}
