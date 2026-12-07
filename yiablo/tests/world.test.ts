import { describe, expect, it } from 'vitest';
import { Tile, TileMap } from '../src/world/TileMap';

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
