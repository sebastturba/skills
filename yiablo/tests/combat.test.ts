import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/Rng';
import { ARMOR_K, inArc, mitigate, rollHit } from '../src/combat/Damage';
import { computeStats, damageMultiplier } from '../src/classes/Stats';
import { CLASSES } from '../src/data/classes';

describe('Daño', () => {
  it('la armadura igual a ARMOR_K reduce el daño físico a la mitad', () => {
    expect(mitigate({ amount: 100, crit: false, type: 'physical' }, ARMOR_K, {})).toBe(50);
  });
  it('la resistencia elemental no usa armadura', () => {
    expect(mitigate({ amount: 100, crit: false, type: 'cold' }, 1000, { cold: 0.25 })).toBe(75);
  });
  it('la mitigación tiene tope y el daño mínimo es 1', () => {
    expect(mitigate({ amount: 100, crit: false, type: 'fire' }, 0, { fire: 5 })).toBe(25);
    expect(mitigate({ amount: 0.1, crit: false, type: 'physical' }, 0, {})).toBe(1);
  });
  it('un crítico multiplica el daño', () => {
    const rng = new Rng(7);
    const hit = rollHit({ min: 10, max: 10, type: 'physical' }, { multiplier: 1, critChance: 1, critMultiplier: 2 }, rng);
    expect(hit.crit).toBe(true);
    expect(hit.amount).toBe(20);
  });
  it('el arco frontal detecta delante y no detrás', () => {
    expect(inArc(0, 0, 0, Math.PI / 2, 1.5, 1, 0, 0.3)).toBe(true);
    expect(inArc(0, 0, 0, Math.PI / 2, 1.5, -1, 0, 0.3)).toBe(false);
    expect(inArc(0, 0, 0, Math.PI / 2, 1.5, 3, 0, 0.3)).toBe(false);
  });
});

describe('Estadísticas', () => {
  it('el guerrero escala con fuerza y tiene vida derivada de vitalidad', () => {
    const w = CLASSES.warrior!;
    const stats = computeStats(w, w.baseAttributes);
    expect(stats.maxHealth).toBe(40 + w.baseAttributes.vitality * 4);
    expect(damageMultiplier(w, w.baseAttributes)).toBeCloseTo(1.25);
  });
});
