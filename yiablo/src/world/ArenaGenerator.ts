import { ARENA } from '../core/Constants';
import type { Vec2 } from '../core/Iso';
import { Rng } from '../core/Rng';
import { Tile, TileMap } from './TileMap';

export interface ArenaLayout {
  map: TileMap;
  playerSpawn: Vec2;
  braziers: Vec2[];
  /** Celdas de suelo libres, útiles para generar enemigos. */
  floorCells: Vec2[];
  seed: number;
}

/**
 * Sala de cripta generada por semilla: muros perimetrales, esquinas
 * derrumbadas y columnas dispersas. Es la base que la Fase 4 ampliará a
 * mazmorras de varias salas.
 */
export function generateArena(seed: number): ArenaLayout {
  const rng = new Rng(seed);
  const W = ARENA.WIDTH;
  const H = ARENA.HEIGHT;
  const map = new TileMap(W, H, Tile.Floor);

  for (let x = 0; x < W; x++) {
    map.set(x, 0, Tile.Wall);
    map.set(x, H - 1, Tile.Wall);
  }
  for (let y = 0; y < H; y++) {
    map.set(0, y, Tile.Wall);
    map.set(W - 1, y, Tile.Wall);
  }

  // Esquinas derrumbadas: rompen la forma rectangular.
  const corners: Vec2[] = [
    { x: 1, y: 1 },
    { x: W - 2, y: 1 },
    { x: 1, y: H - 2 },
    { x: W - 2, y: H - 2 },
  ];
  for (const c of corners) {
    const size = rng.int(1, 3);
    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size - i; j++) {
        map.set(c.x + (c.x === 1 ? i : -i), c.y + (c.y === 1 ? j : -j), Tile.Wall);
      }
    }
  }

  const center: Vec2 = { x: Math.floor(W / 2), y: Math.floor(H / 2) };

  // Columnas: nunca en el centro (zona de aparición) ni pegadas al muro.
  for (let i = 0; i < ARENA.PILLAR_ATTEMPTS; i++) {
    const px = rng.int(3, W - 4);
    const py = rng.int(3, H - 4);
    if (Math.abs(px - center.x) < 3 && Math.abs(py - center.y) < 3) continue;
    // Evita columnas adyacentes para no crear pasillos cerrados.
    let crowded = false;
    for (let dy = -1; dy <= 1 && !crowded; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (map.isSolid(px + dx, py + dy)) {
          crowded = true;
          break;
        }
      }
    }
    if (!crowded) map.set(px, py, Tile.Wall);
  }

  const floorCells: Vec2[] = [];
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      if (!map.isSolid(x, y)) floorCells.push({ x: x + 0.5, y: y + 0.5 });
    }
  }

  // Braseros junto a los muros interiores.
  const braziers: Vec2[] = [];
  const candidates = floorCells.filter(
    (c) => (c.x < 3 || c.y < 3 || c.x > W - 3 || c.y > H - 3) && !map.isSolid(Math.floor(c.x), Math.floor(c.y)),
  );
  for (let i = 0; i < ARENA.BRAZIERS && candidates.length > 0; i++) {
    const idx = rng.int(0, candidates.length - 1);
    braziers.push(candidates[idx]);
    candidates.splice(idx, 1);
  }

  return {
    map,
    playerSpawn: { x: center.x + 0.5, y: center.y + 0.5 },
    braziers,
    floorCells,
    seed,
  };
}
