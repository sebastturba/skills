import { describe, expect, it } from 'vitest';
import { generateDungeon, reachableCells } from '../src/dungeons/DungeonGenerator';
import { generateCamp } from '../src/dungeons/CampGenerator';
import { ZONES } from '../src/data/zones';

describe('generador de mazmorras', () => {
  for (const zone of ZONES) {
    it(`${zone.name}: conectada, con inicio y jefe distintos`, () => {
      for (const seed of [1, 42, 999, 123456]) {
        const d = generateDungeon(seed, { size: zone.size, rooms: zone.rooms, style: 'organic' });
        expect(d.start).not.toBe(d.boss);
        expect(d.rooms.length).toBeGreaterThanOrEqual(zone.rooms[0]);
        const reach = reachableCells(d.map, d.start.center);
        expect(reach.size).toBe(d.floor.length);
        // El centro del jefe es suelo alcanzable.
        const b = d.boss.center;
        expect(reach.has(Math.floor(b.y) * d.map.width + Math.floor(b.x))).toBe(true);
        expect(d.rooms.some((r) => r.kind === 'treasure')).toBe(true);
      }
    });
  }

  it('es determinista por semilla', () => {
    const a = generateDungeon(77, { size: 64, rooms: [8, 10], style: 'built' });
    const b = generateDungeon(77, { size: 64, rooms: [8, 10], style: 'built' });
    expect(Array.from(a.map.tiles)).toEqual(Array.from(b.map.tiles));
    const c = generateDungeon(78, { size: 64, rooms: [8, 10], style: 'built' });
    expect(Array.from(a.map.tiles)).not.toEqual(Array.from(c.map.tiles));
  });

  it('el campamento es transitable entre PNJ y portal', () => {
    const camp = generateCamp();
    const reach = reachableCells(camp.map, camp.start.center);
    for (const p of [...Object.values(camp.npcs), camp.portal]) {
      expect(reach.has(Math.floor(p.y) * camp.map.width + Math.floor(p.x))).toBe(true);
    }
  });
});
