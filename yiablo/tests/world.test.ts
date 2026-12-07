import { describe, expect, it } from 'vitest';
import { Tile, TileMap } from '../src/world/TileMap';
import { generateArena } from '../src/world/ArenaGenerator';

describe('TileMap', () => {
  it('no deja atravesar una pared', () => {
    const map = new TileMap(5, 5);
    map.set(3, 2, Tile.Wall);
    let pos = { x: 1.5, y: 2.5 };
    for (let i = 0; i < 20; i++) pos = map.move(pos, 0.3, 0.2, 0);
    expect(pos.x).toBeLessThanOrEqual(3 - 0.3 + 1e-6);
  });
  it('un movimiento rápido tampoco atraviesa paredes', () => {
    const map = new TileMap(6, 3);
    map.set(3, 1, Tile.Wall);
    const pos = map.move({ x: 1.5, y: 1.5 }, 0.3, 4, 0);
    expect(pos.x).toBeLessThan(3);
  });
  it('se desliza a lo largo de la pared', () => {
    const map = new TileMap(5, 5);
    for (let y = 0; y < 5; y++) map.set(3, y, Tile.Wall);
    const pos = map.move({ x: 2.6, y: 2 }, 0.3, 0.5, 0.5);
    expect(pos.y).toBeCloseTo(2.5);
  });
  it('fuera del mapa cuenta como sólido', () => {
    const map = new TileMap(2, 2);
    expect(map.isSolid(-1, 0)).toBe(true);
  });
});

describe('ArenaGenerator', () => {
  it('la misma semilla genera el mismo mapa', () => {
    const a = generateArena(123);
    const b = generateArena(123);
    expect(Array.from(a.map.tiles)).toEqual(Array.from(b.map.tiles));
  });
  it('semillas distintas generan mapas distintos', () => {
    expect(Array.from(generateArena(1).map.tiles)).not.toEqual(Array.from(generateArena(2).map.tiles));
  });
  it('el jugador aparece en suelo libre y todo el suelo es alcanzable', () => {
    for (let seed = 0; seed < 30; seed++) {
      const { map, playerSpawn, floorCells } = generateArena(seed);
      expect(map.circleBlocked(playerSpawn.x, playerSpawn.y, 0.3)).toBe(false);
      // Relleno por inundación desde el punto de aparición.
      const seen = new Set<number>();
      const stack = [[Math.floor(playerSpawn.x), Math.floor(playerSpawn.y)]];
      while (stack.length) {
        const [x, y] = stack.pop()!;
        const k = y * map.width + x;
        if (seen.has(k) || map.isSolid(x, y)) continue;
        seen.add(k);
        stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
      }
      expect(seen.size).toBe(floorCells.length);
    }
  });
});
