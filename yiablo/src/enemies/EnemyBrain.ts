/**
 * Cerebro de monstruo como máquina de estados pura (sin Phaser), probada
 * en tests/ai.test.ts y reutilizable en un servidor en el futuro.
 *
 * idle ──(jugador a la vista en rango de aggro)──▶ chase
 * chase ──(algún ataque disponible en rango)──▶ windup
 * windup ──(termina el aviso)──▶ golpe ▶ recover ▶ chase
 * chase/recover ──(golpe)──▶ stagger ▶ chase
 *
 * - Cada ataque tiene su propio enfriamiento; se elige por peso entre los
 *   disponibles. Los ataques a distancia exigen línea de visión.
 * - Los tiradores (keepDistance) se alejan si el jugador se acerca y
 *   rodean (strafe) cuando están a su distancia.
 * - Aguante (poise): tras un aturdimiento hay inmunidad temporal, y el
 *   aviso de un ataque solo se interrumpe con golpes fuertes.
 */
export type BrainState = 'idle' | 'chase' | 'windup' | 'recover' | 'stagger' | 'dead';

export interface BrainAttack {
  range: number;
  minRange?: number;
  windupMs: number;
  cooldownMs: number;
  weight?: number;
  kind: string;
}

export interface BrainParams {
  aggroRange: number;
  keepDistance?: number;
  attacks: ReadonlyArray<BrainAttack>;
  /** 1 = normal; ≥ 10 nunca se aturde (jefes). */
  poise?: number;
}

export interface Brain {
  state: BrainState;
  timer: number;
  cooldowns: number[];
  /** Ataque en preparación o recién ejecutado. */
  attack: number;
  windupTotal: number;
  wanderAngle: number;
  staggerImmune: number;
  /** Persigue sin límite de distancia (emboscadas, jefes, salas cerradas). */
  hunting: boolean;
  strafeDir: 1 | -1;
  strafeTimer: number;
}

export interface BrainInput {
  distToPlayer: number;
  canSeePlayer: boolean;
  playerAlive: boolean;
  dtMs: number;
  random: () => number;
}

export type BrainMove = 'toPlayer' | 'away' | 'strafe' | 'wander' | 'none';

export interface BrainOutput {
  move: BrainMove;
  /** Índice del ataque que golpea en este frame, o -1. */
  strike: number;
  facePlayer: boolean;
}

export const RECOVER_MS = 380;
export const STAGGER_MS = 240;
export const WANDER_CHANGE_MS = 1600;
export const LEASH_MULT = 1.8;
export const STAGGER_IMMUNE_MS = 900;
const STRAFE_CHANGE_MS = 1400;

export function createBrain(params: BrainParams, hunting = false, random: () => number = Math.random): Brain {
  return {
    state: 'idle',
    timer: 0,
    // Enfriamientos iniciales escalonados: un grupo no ataca al unísono.
    cooldowns: params.attacks.map((a) => a.cooldownMs * 0.5 * random()),
    attack: -1,
    windupTotal: 0,
    wanderAngle: 0,
    staggerImmune: 0,
    hunting,
    strafeDir: random() < 0.5 ? 1 : -1,
    strafeTimer: STRAFE_CHANGE_MS,
  };
}

/** Cambia el repertorio (fases de jefe) conservando el estado. */
export function setAttacks(brain: Brain, attacks: ReadonlyArray<BrainAttack>): void {
  brain.cooldowns = attacks.map((a) => Math.min(a.cooldownMs * 0.4, 1500));
  if (brain.state === 'windup') {
    brain.state = 'recover';
    brain.timer = RECOVER_MS;
  }
  brain.attack = -1;
}

/** Devuelve true si el golpe aturdió al monstruo. */
export function stagger(brain: Brain, heavy: boolean, poise = 1): boolean {
  if (brain.state === 'dead' || brain.staggerImmune > 0 || poise >= 10) return false;
  if (brain.state === 'windup' && !heavy) return false;
  brain.state = 'stagger';
  brain.timer = STAGGER_MS;
  brain.staggerImmune = STAGGER_IMMUNE_MS * poise;
  brain.attack = -1;
  return true;
}

function chooseAttack(brain: Brain, p: BrainParams, input: BrainInput): number {
  let total = 0;
  const ok: number[] = [];
  p.attacks.forEach((a, i) => {
    if (brain.cooldowns[i] > 0) return;
    if (input.distToPlayer > a.range || input.distToPlayer < (a.minRange ?? 0)) return;
    // Todo salvo invocar necesita ver al jugador.
    if (a.kind !== 'summon' && !input.canSeePlayer) return;
    ok.push(i);
    total += a.weight ?? 1;
  });
  if (ok.length === 0) return -1;
  let r = input.random() * total;
  for (const i of ok) {
    r -= p.attacks[i].weight ?? 1;
    if (r <= 0) return i;
  }
  return ok[ok.length - 1];
}

/** Distancia a la que un luchador cuerpo a cuerpo deja de acercarse. */
function meleeStop(p: BrainParams): number {
  let r = Infinity;
  for (const a of p.attacks) if (a.kind === 'melee' || a.kind === 'nova') r = Math.min(r, a.range);
  return r === Infinity ? 1 : r * 0.8;
}

export function stepBrain(brain: Brain, p: BrainParams, input: BrainInput): BrainOutput {
  const out: BrainOutput = { move: 'none', strike: -1, facePlayer: false };
  if (brain.state === 'dead') return out;

  for (let i = 0; i < brain.cooldowns.length; i++) brain.cooldowns[i] = Math.max(0, brain.cooldowns[i] - input.dtMs);
  brain.timer -= input.dtMs;
  brain.staggerImmune = Math.max(0, brain.staggerImmune - input.dtMs);

  const inAggro = input.playerAlive && (brain.hunting || (input.canSeePlayer && input.distToPlayer <= p.aggroRange));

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
      out.move = brain.timer > WANDER_CHANGE_MS / 2 ? 'wander' : 'none';
      break;
    }
    case 'chase': {
      if (!input.playerAlive || (!brain.hunting && input.distToPlayer > p.aggroRange * LEASH_MULT)) {
        brain.state = 'idle';
        brain.timer = 0;
        break;
      }
      out.facePlayer = true;
      const pick = chooseAttack(brain, p, input);
      if (pick >= 0) {
        brain.state = 'windup';
        brain.attack = pick;
        brain.windupTotal = p.attacks[pick].windupMs;
        brain.timer = brain.windupTotal;
        break;
      }
      const d = input.distToPlayer;
      if (p.keepDistance) {
        brain.strafeTimer -= input.dtMs;
        if (brain.strafeTimer <= 0) {
          brain.strafeTimer = STRAFE_CHANGE_MS;
          brain.strafeDir = input.random() < 0.5 ? 1 : -1;
        }
        if (d < p.keepDistance * 0.6) out.move = 'away';
        else if (d > p.keepDistance * 1.15 || !input.canSeePlayer) out.move = 'toPlayer';
        else out.move = 'strafe';
      } else {
        out.move = d > meleeStop(p) || !input.canSeePlayer ? 'toPlayer' : 'none';
      }
      break;
    }
    case 'windup': {
      out.facePlayer = true;
      if (brain.timer <= 0) {
        out.strike = brain.attack;
        brain.cooldowns[brain.attack] = p.attacks[brain.attack].cooldownMs;
        brain.state = 'recover';
        brain.timer = RECOVER_MS;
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
