import type { DamageType } from '../core/types';

/**
 * Estados alterados. Cada uno tiene una regla clara:
 * - Quemadura (fuego): daño por segundo, se renueva con el golpe más fuerte.
 * - Veneno: daño por segundo acumulable hasta MAX_POISON acumulaciones.
 * - Sangrado (físico, solo ciertas habilidades): daño por segundo.
 * - Escalofrío (frío): ralentiza; 3 acumulaciones congelan.
 * - Congelación: inmóvil; luego inmunidad temporal a congelarse.
 * - Electrocución (rayo): recibe más daño.
 * - Aturdimiento: inmóvil (habilidades pesadas).
 */
export type StatusId = 'burn' | 'poison' | 'bleed' | 'chill' | 'freeze' | 'shock' | 'stun';

export const STATUS_RULES = {
  BURN_MS: 3000,
  BURN_DPS_FRAC: 0.3,
  POISON_MS: 4000,
  POISON_DPS_FRAC: 0.2,
  MAX_POISON: 8,
  BLEED_MS: 3000,
  BLEED_DPS_FRAC: 0.25,
  CHILL_MS: 2500,
  CHILL_SLOW: 0.3,
  CHILL_STACKS_TO_FREEZE: 3,
  FREEZE_MS: 1200,
  FREEZE_IMMUNE_MS: 3500,
  SHOCK_MS: 3000,
  SHOCK_AMP: 0.15,
  STUN_MS: 700,
  /** Los jefes sufren la mitad de duración y no se congelan ni aturden. */
  BOSS_DURATION: 0.5,
} as const;

/** Estado que puede provocar cada tipo de daño, y su probabilidad base. */
export const STATUS_BY_TYPE: Record<DamageType, { id: StatusId; chance: number } | null> = {
  physical: null,
  fire: { id: 'burn', chance: 0.2 },
  cold: { id: 'chill', chance: 0.35 },
  lightning: { id: 'shock', chance: 0.2 },
  poison: { id: 'poison', chance: 0.45 },
};

export const STATUS_DOT_TYPE: Partial<Record<StatusId, DamageType>> = {
  burn: 'fire',
  poison: 'poison',
  bleed: 'physical',
};

interface Effect {
  remaining: number;
  /** Daño por segundo (DoT) o acumulaciones (escalofrío). */
  value: number;
  stacks: number;
}

export class StatusSet {
  private readonly effects = new Map<StatusId, Effect>();
  private poisonStacks: { remaining: number; dps: number }[] = [];
  private freezeImmune = 0;

  constructor(private readonly boss = false) {}

  has(id: StatusId): boolean {
    if (id === 'poison') return this.poisonStacks.length > 0;
    return this.effects.has(id);
  }

  /** Para la interfaz y los efectos visuales. */
  active(): StatusId[] {
    const out = [...this.effects.keys()];
    if (this.poisonStacks.length) out.push('poison');
    return out;
  }

  /**
   * Aplica un estado. `hitAmount` es el daño del golpe que lo provoca (para
   * los DoT). `durationMult` viene de la estadística statusDuration.
   */
  apply(id: StatusId, hitAmount: number, durationMult = 1): void {
    const bossMult = this.boss ? STATUS_RULES.BOSS_DURATION : 1;
    const d = (ms: number) => ms * durationMult * bossMult;
    switch (id) {
      case 'burn': {
        const dps = hitAmount * STATUS_RULES.BURN_DPS_FRAC;
        const cur = this.effects.get('burn');
        this.effects.set('burn', { remaining: d(STATUS_RULES.BURN_MS), value: Math.max(dps, cur?.value ?? 0), stacks: 1 });
        break;
      }
      case 'bleed': {
        const dps = hitAmount * STATUS_RULES.BLEED_DPS_FRAC;
        const cur = this.effects.get('bleed');
        this.effects.set('bleed', { remaining: d(STATUS_RULES.BLEED_MS), value: Math.max(dps, cur?.value ?? 0), stacks: 1 });
        break;
      }
      case 'poison': {
        this.poisonStacks.push({ remaining: d(STATUS_RULES.POISON_MS), dps: hitAmount * STATUS_RULES.POISON_DPS_FRAC });
        if (this.poisonStacks.length > STATUS_RULES.MAX_POISON) {
          this.poisonStacks.sort((a, b) => b.dps - a.dps);
          this.poisonStacks.length = STATUS_RULES.MAX_POISON;
        }
        break;
      }
      case 'chill': {
        if (this.effects.has('freeze')) break;
        const cur = this.effects.get('chill');
        const stacks = (cur?.stacks ?? 0) + 1;
        if (!this.boss && stacks >= STATUS_RULES.CHILL_STACKS_TO_FREEZE && this.freezeImmune <= 0) {
          this.effects.delete('chill');
          this.effects.set('freeze', { remaining: d(STATUS_RULES.FREEZE_MS), value: 0, stacks: 1 });
          this.freezeImmune = STATUS_RULES.FREEZE_IMMUNE_MS;
        } else {
          this.effects.set('chill', { remaining: d(STATUS_RULES.CHILL_MS), value: 0, stacks: Math.min(stacks, STATUS_RULES.CHILL_STACKS_TO_FREEZE) });
        }
        break;
      }
      case 'freeze': {
        if (this.boss || this.freezeImmune > 0) {
          this.apply('chill', hitAmount, durationMult);
          break;
        }
        this.effects.set('freeze', { remaining: d(STATUS_RULES.FREEZE_MS), value: 0, stacks: 1 });
        this.freezeImmune = STATUS_RULES.FREEZE_IMMUNE_MS;
        break;
      }
      case 'shock':
        this.effects.set('shock', { remaining: d(STATUS_RULES.SHOCK_MS), value: 0, stacks: 1 });
        break;
      case 'stun':
        if (this.boss) break;
        this.effects.set('stun', { remaining: d(STATUS_RULES.STUN_MS), value: 0, stacks: 1 });
        break;
    }
  }

  /**
   * Avanza el tiempo. Devuelve el daño por estado acumulado en este paso,
   * por tipo (el actor lo aplica con su mitigación).
   */
  tick(dtMs: number): Partial<Record<DamageType, number>> {
    const dmg: Partial<Record<DamageType, number>> = {};
    const dt = dtMs / 1000;
    this.freezeImmune = Math.max(0, this.freezeImmune - dtMs);
    for (const [id, e] of this.effects) {
      const dotType = STATUS_DOT_TYPE[id];
      if (dotType) dmg[dotType] = (dmg[dotType] ?? 0) + e.value * dt;
      e.remaining -= dtMs;
      if (e.remaining <= 0) this.effects.delete(id);
    }
    if (this.poisonStacks.length) {
      let p = 0;
      for (const s of this.poisonStacks) {
        p += s.dps * dt;
        s.remaining -= dtMs;
      }
      this.poisonStacks = this.poisonStacks.filter((s) => s.remaining > 0);
      dmg.poison = (dmg.poison ?? 0) + p;
    }
    return dmg;
  }

  /** Multiplicador de velocidad (1 = normal, 0 = inmóvil). */
  get speedMult(): number {
    if (this.incapacitated) return 0;
    return this.effects.has('chill') ? 1 - STATUS_RULES.CHILL_SLOW : 1;
  }

  get incapacitated(): boolean {
    return this.effects.has('freeze') || this.effects.has('stun');
  }

  get damageTakenMult(): number {
    return this.effects.has('shock') ? 1 + STATUS_RULES.SHOCK_AMP : 1;
  }

  get poisonCount(): number {
    return this.poisonStacks.length;
  }

  clear(): void {
    this.effects.clear();
    this.poisonStacks = [];
  }
}
