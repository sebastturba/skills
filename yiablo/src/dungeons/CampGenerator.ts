import type { Vec2 } from '../core/Iso';
import { Rng } from '../core/Rng';
import { Tile, TileMap } from '../world/TileMap';
import type { DungeonLayout } from './DungeonGenerator';

export interface CampLayout extends DungeonLayout {
  npcs: Record<'maelis' | 'brann' | 'oswin', Vec2>;
  portal: Vec2;
  campfire: Vec2;
  props: Array<{ key: string; pos: Vec2 }>;
}

const SIZE = 26;

/** Campamento de los exiliados: un claro en el bosque, siempre igual. */
export function generateCamp(): CampLayout {
  const rng = new Rng(7331);
  const map = new TileMap(SIZE, SIZE, Tile.Wall);
  const c = SIZE / 2;
  // Claro elíptico con borde irregular.
  for (let y = 1; y < SIZE - 1; y++) {
    for (let x = 1; x < SIZE - 1; x++) {
      const d = Math.hypot((x + 0.5 - c) / 10.5, (y + 0.5 - c) / 10.5);
      if (d < 1 - rng.range(0, 0.12)) map.set(x, y, Tile.Floor);
    }
  }
  const floor: Vec2[] = [];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (!map.isSolid(x, y)) floor.push({ x: x + 0.5, y: y + 0.5 });
  const room = { id: 0, x: 2, y: 2, w: SIZE - 4, h: SIZE - 4, kind: 'start' as const, center: { x: c, y: c } };
  return {
    seed: 7331,
    map,
    rooms: [room],
    start: room,
    boss: room,
    floor,
    campfire: { x: c, y: c },
    npcs: { maelis: { x: c - 2.5, y: c - 1 }, brann: { x: c + 5, y: c - 4 }, oswin: { x: c - 5, y: c + 4 } },
    portal: { x: c + 1, y: c - 7.5 },
    props: [
      { key: 'tent', pos: { x: c - 6.5, y: c + 6 } },
      { key: 'anvil', pos: { x: c + 6, y: c - 2.6 } },
      { key: 'tent', pos: { x: c + 7, y: c + 3 } },
    ],
  };
}
