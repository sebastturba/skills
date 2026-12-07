import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/Rng';
import { ARMOR_K, MAX_MITIGATION, inArc, reduction, resolveDot, resolveHit, rollAmount } from '../src/combat/Damage';
import { StatusSet } from '../src/combat/Status';
import { computeBuild } from '../src/characters/Build';
import { createHero } from '../src/characters/HeroData';
import { CLASSES } from '../src/data/classes';
import { ATTR, deriveStats } from '../src/stats/Derived';
import { DIFFICULTIES, monsterStats } from '../src/enemies/scaling';
import { ENEMIES } from '../src/data/enemies';

const res0 = { fire: 0, cold: 0, lightning: 0, poison: 0 };
const noAvoid = { armor: 0, res: res0, dodge: 0, block: 0 };

describe('Daño', () => {
  it('ARMOR_K de armadura reduce el daño físico a la mitad', () => {
    expect(reduction('physical', { armor: ARMOR_K, res: res0 })).toBeCloseTo(0.5);
  });
  it('las resistencias tienen tope', () => {
    expect(reduction('fire', { armor: 0, res: { ...res0, fire: 2 } })).toBe(MAX_MITIGATION);
    expect(reduction('physical', { armor: 1e9, res: res0 })).toBe(MAX_MITIGATION);
  });
  it('el daño elemental ignora la armadura', () => {
    expect(reduction('cold', { armor: 1000, res: { ...res0, cold: 0.25 } })).toBeCloseTo(0.25);
  });
  it('un crítico multiplica el daño', () => {
    const hit = rollAmount(10, 10, 1, 1, 2, 'physical', new Rng(7));
    expect(hit.crit).toBe(true);
    expect(hit.amount).toBe(20);
  });
  it('resolveHit aplica mitigación, mínimo 1 y esquiva', () => {
    const rng = new Rng(1);
    expect(resolveHit({ amount: 100, crit: false, type: 'physical' }, { ...noAvoid, armor: ARMOR_K }, 1, rng).amount).toBe(50);
    expect(resolveHit({ amount: 0.1, crit: false, type: 'physical' }, noAvoid, 1, rng).amount).toBe(1);
    let dodged = 0;
    for (let i = 0; i < 500; i++) if (resolveHit({ amount: 100, crit: false, type: 'fire' }, { ...noAvoid, dodge: 1 }, 1, rng).dodged) dodged++;
    expect(dodged).toBeGreaterThan(0);
    expect(dodged).toBeLessThan(500); // la esquiva tiene tope
    // Electrocutado: recibe más daño.
    expect(resolveHit({ amount: 100, crit: false, type: 'fire' }, noAvoid, 1.2, rng).amount).toBe(120);
  });
  it('el sangrado (físico por estado) ignora la armadura', () => {
    expect(resolveDot(10, 'physical', { armor: 500, res: res0 }, 1)).toBe(10);
  });
  it('el arco frontal detecta delante y no detrás', () => {
    expect(inArc(0, 0, 0, Math.PI / 2, 1.5, 1, 0, 0.3)).toBe(true);
    expect(inArc(0, 0, 0, Math.PI / 2, 1.5, -1, 0, 0.3)).toBe(false);
    expect(inArc(0, 0, 0, Math.PI / 2, 1.5, 3, 0, 0.3)).toBe(false);
  });
});

describe('Estados alterados', () => {
  it('el veneno se acumula y hace daño con el tiempo', () => {
    const s = new StatusSet();
    s.apply('poison', 100);
    s.apply('poison', 100);
    const dmg = s.tick(1000);
    expect(dmg.poison ?? 0).toBeGreaterThan(0);
    expect(s.has('poison')).toBe(true);
  });
  it('escalofríos repetidos congelan, pero no a un jefe', () => {
    const a = new StatusSet();
    for (let i = 0; i < 6; i++) a.apply('chill', 10);
    expect(a.has('freeze')).toBe(true);
    const boss = new StatusSet(true);
    for (let i = 0; i < 6; i++) boss.apply('chill', 10);
    expect(boss.has('freeze')).toBe(false);
    boss.apply('stun', 10);
    expect(boss.has('stun')).toBe(false);
  });
  it('los estados caducan', () => {
    const s = new StatusSet();
    s.apply('burn', 50);
    s.tick(60000);
    expect(s.has('burn')).toBe(false);
  });
});

describe('Estadísticas derivadas', () => {
  it('la vitalidad da vida y el atributo principal da daño', () => {
    const hero = createHero('warrior', 'T', 't');
    const b0 = computeBuild(hero);
    const s0 = deriveStats(b0.base, b0.block);
    hero.allocated.vitality += 10;
    hero.allocated.strength += 10;
    const b1 = computeBuild(hero);
    const s1 = deriveStats(b1.base, b1.block);
    expect(s1.maxLife - s0.maxLife).toBeCloseTo(10 * ATTR.LIFE_PER_VIT);
    expect(s1.dmgMult.physical).toBeGreaterThan(s0.dmgMult.physical);
    expect(s1.armor).toBeGreaterThan(s0.armor);
  });
  it('cada clase tiene un recurso y estadísticas válidas', () => {
    for (const id of ['warrior', 'sorcerer', 'hunter'] as const) {
      const b = computeBuild(createHero(id, 'T', 't'));
      const s = deriveStats(b.base, b.block);
      expect(s.maxLife).toBeGreaterThan(0);
      expect(s.maxResource).toBeGreaterThan(0);
      expect(s.critChance).toBeGreaterThan(0);
      expect(CLASSES[id].startingSkills.length).toBeGreaterThan(0);
    }
  });
  it('los monstruos escalan con nivel, rango y dificultad', () => {
    const def = ENEMIES.skeleton;
    const a = monsterStats(def, 1, 'normal', DIFFICULTIES[0]);
    const b = monsterStats(def, 10, 'normal', DIFFICULTIES[0]);
    const c = monsterStats(def, 10, 'rare', DIFFICULTIES[0]);
    const d = monsterStats(def, 10, 'rare', DIFFICULTIES[3]);
    expect(b.stats.maxLife).toBeGreaterThan(a.stats.maxLife);
    expect(c.stats.maxLife).toBeGreaterThan(b.stats.maxLife);
    expect(d.stats.maxLife).toBeGreaterThan(c.stats.maxLife);
    expect(d.damage.max).toBeGreaterThan(c.damage.max);
  });
});
