import { describe, expect, it } from 'vitest';
import { createBrain, stagger, stepBrain, STAGGER_IMMUNE_MS, STAGGER_MS } from '../src/enemies/EnemyBrain';
import { ENEMIES } from '../src/data/enemies';

const def = ENEMIES.skeleton;
const input = (dist: number, dtMs = 16) => ({
  distToPlayer: dist,
  canSeePlayer: true,
  playerAlive: true,
  dtMs,
  random: () => 0.5,
});

describe('EnemyBrain', () => {
  it('persigue al ver al jugador en rango', () => {
    const b = createBrain();
    stepBrain(b, def, input(5));
    expect(b.state).toBe('chase');
    expect(stepBrain(b, def, input(5)).move).toBe('toPlayer');
  });
  it('ignora al jugador fuera de rango o sin línea de visión', () => {
    const b = createBrain();
    stepBrain(b, def, input(20));
    expect(b.state).toBe('idle');
    stepBrain(b, def, { ...input(3), canSeePlayer: false });
    expect(b.state).toBe('idle');
  });
  it('prepara el golpe, golpea una vez y respeta el cooldown', () => {
    const b = createBrain();
    stepBrain(b, def, input(5));
    stepBrain(b, def, input(0.5));
    expect(b.state).toBe('windup');
    let strikes = 0;
    for (let t = 0; t < def.attackCooldownMs; t += 16) {
      if (stepBrain(b, def, input(0.5)).strike) strikes++;
    }
    expect(strikes).toBe(1);
  });
  it('un golpe normal no interrumpe la preparación del golpe', () => {
    const b = createBrain();
    stepBrain(b, def, input(5));
    stepBrain(b, def, input(0.5));
    expect(stagger(b, false)).toBe(false);
    expect(b.state).toBe('windup');
  });
  it('un golpe fuerte interrumpe la preparación del golpe', () => {
    const b = createBrain();
    stepBrain(b, def, input(5));
    stepBrain(b, def, input(0.5));
    expect(stagger(b, true)).toBe(true);
    expect(b.state).toBe('stagger');
    // Durante el aturdimiento no golpea aunque se cumpla el tiempo de preparación.
    const out = stepBrain(b, def, input(0.5, STAGGER_MS - 1));
    expect(out.strike).toBe(false);
    expect(b.state).toBe('stagger');
    stepBrain(b, def, input(0.5, 2));
    expect(b.state).toBe('chase');
  });
  it('tras un aturdimiento hay inmunidad: no se le puede bloquear para siempre', () => {
    const b = createBrain();
    stepBrain(b, def, input(5));
    expect(stagger(b, false)).toBe(true);
    stepBrain(b, def, input(3, STAGGER_MS + 1));
    expect(stagger(b, true)).toBe(false);
    stepBrain(b, def, input(3, STAGGER_IMMUNE_MS));
    expect(stagger(b, false)).toBe(true);
  });
  it('un enemigo ataca aunque el jugador ataque sin parar', () => {
    const b = createBrain();
    let strikes = 0;
    // El jugador golpea cada 480 ms durante 5 s.
    for (let t = 0; t < 5000; t += 16) {
      if (t % 480 < 16) stagger(b, false);
      if (stepBrain(b, def, input(0.5)).strike) strikes++;
    }
    expect(strikes).toBeGreaterThan(0);
  });
  it('un cazador persigue desde cualquier distancia y sin línea de visión', () => {
    const b = createBrain(true);
    stepBrain(b, def, { ...input(40), canSeePlayer: false });
    expect(b.state).toBe('chase');
    expect(stepBrain(b, def, input(40)).move).toBe('toPlayer');
  });
});
