import { describe, expect, it } from 'vitest';
import { Rng, seedFromString } from '../src/core/Rng';
import { screenDirToWorldDir, screenToWorld, worldToScreen } from '../src/core/Iso';

describe('Rng', () => {
  it('es determinista con la misma semilla', () => {
    const a = new Rng(42);
    const b = new Rng(42);
    for (let i = 0; i < 100; i++) expect(a.next()).toBe(b.next());
  });
  it('int respeta los límites', () => {
    const r = new Rng(1);
    for (let i = 0; i < 1000; i++) {
      const v = r.int(3, 7);
      expect(v).toBeGreaterThanOrEqual(3);
      expect(v).toBeLessThanOrEqual(7);
    }
  });
  it('semillas de texto distintas dan secuencias distintas', () => {
    expect(seedFromString('cripta-1')).not.toBe(seedFromString('cripta-2'));
  });
});

describe('Iso', () => {
  it('worldToScreen y screenToWorld son inversas', () => {
    const w = { x: 7.25, y: -3.5 };
    const s = worldToScreen(w.x, w.y);
    const back = screenToWorld(s.x, s.y);
    expect(back.x).toBeCloseTo(w.x);
    expect(back.y).toBeCloseTo(w.y);
  });
  it('arriba en el joystick mueve hacia arriba en pantalla', () => {
    const d = screenDirToWorldDir(0, -1);
    const s = worldToScreen(d.x, d.y);
    expect(s.y).toBeLessThan(0);
    expect(Math.abs(s.x)).toBeLessThan(1e-6);
  });
  it('derecha en el joystick mueve hacia la derecha en pantalla', () => {
    const d = screenDirToWorldDir(1, 0);
    const s = worldToScreen(d.x, d.y);
    expect(s.x).toBeGreaterThan(0);
    expect(Math.abs(s.y)).toBeLessThan(1e-6);
    expect(Math.hypot(d.x, d.y)).toBeCloseTo(1);
  });
});
