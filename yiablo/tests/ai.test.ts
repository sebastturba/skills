import { describe, expect, it } from 'vitest';
import { createBrain, setAttacks, stagger, stepBrain, LEASH_MULT, type BrainInput, type BrainParams } from '../src/enemies/EnemyBrain';

const melee: BrainParams = { aggroRange: 8, attacks: [{ kind: 'melee', range: 1.2, windupMs: 300, cooldownMs: 1000 }] };
const archer: BrainParams = { aggroRange: 10, keepDistance: 6, attacks: [{ kind: 'projectile', range: 9, windupMs: 400, cooldownMs: 1500 }] };
const zero = () => 0;
const input = (d: number, extra: Partial<BrainInput> = {}): BrainInput => ({ distToPlayer: d, canSeePlayer: true, playerAlive: true, dtMs: 16, random: () => 0.5, ...extra });

describe('Cerebro de monstruo', () => {
  it('pasa de reposo a persecución al ver al jugador', () => {
    const b = createBrain(melee, false, zero);
    stepBrain(b, melee, input(20));
    expect(b.state).toBe('idle');
    stepBrain(b, melee, input(5));
    expect(b.state).toBe('chase');
  });
  it('no aggro sin línea de visión, salvo cazando', () => {
    const b = createBrain(melee, false, zero);
    stepBrain(b, melee, input(3, { canSeePlayer: false }));
    expect(b.state).toBe('idle');
    const h = createBrain(melee, true, zero);
    stepBrain(h, melee, input(30, { canSeePlayer: false }));
    expect(h.state).toBe('chase');
  });
  it('prepara, golpea una vez y se recupera', () => {
    const b = createBrain(melee, false, zero);
    stepBrain(b, melee, input(1));
    stepBrain(b, melee, input(1));
    expect(b.state).toBe('windup');
    let strikes = 0;
    for (let i = 0; i < 40; i++) if (stepBrain(b, melee, input(1)).strike >= 0) strikes++;
    expect(strikes).toBe(1);
  });
  it('respeta el enfriamiento entre ataques', () => {
    const b = createBrain(melee, false, zero);
    let strikes = 0;
    for (let t = 0; t < 2000; t += 16) if (stepBrain(b, melee, input(1)).strike >= 0) strikes++;
    expect(strikes).toBeLessThanOrEqual(2);
    expect(strikes).toBeGreaterThanOrEqual(1);
  });
  it('se rinde si el jugador se aleja demasiado', () => {
    const b = createBrain(melee, false, zero);
    stepBrain(b, melee, input(5));
    stepBrain(b, melee, input(melee.aggroRange * LEASH_MULT + 1));
    expect(b.state).toBe('idle');
  });
  it('el arquero se aleja si el jugador se acerca', () => {
    const b = createBrain(archer, false, zero);
    b.cooldowns[0] = 99999;
    stepBrain(b, archer, input(5));
    expect(stepBrain(b, archer, input(1)).move).toBe('away');
    expect(stepBrain(b, archer, input(6)).move).toBe('strafe');
  });
  it('los golpes ligeros no interrumpen la preparación; los fuertes sí', () => {
    const b = createBrain(melee, false, zero);
    stepBrain(b, melee, input(1));
    stepBrain(b, melee, input(1));
    expect(b.state).toBe('windup');
    expect(stagger(b, false)).toBe(false);
    expect(stagger(b, true)).toBe(true);
    expect(b.state).toBe('stagger');
    // Inmunidad temporal tras un aturdimiento.
    b.state = 'chase';
    expect(stagger(b, true)).toBe(false);
  });
  it('los jefes (aguante ≥ 10) no se aturden', () => {
    const b = createBrain(melee, false, zero);
    expect(stagger(b, true, 10)).toBe(false);
  });
  it('setAttacks cambia el repertorio y cancela la preparación', () => {
    const b = createBrain(melee, false, zero);
    stepBrain(b, melee, input(1));
    stepBrain(b, melee, input(1));
    setAttacks(b, archer.attacks);
    expect(b.state).toBe('recover');
    expect(b.cooldowns.length).toBe(1);
  });
  it('los muertos no hacen nada', () => {
    const b = createBrain(melee, false, zero);
    b.state = 'dead';
    expect(stepBrain(b, melee, input(1))).toEqual({ move: 'none', strike: -1, facePlayer: false });
  });
});
