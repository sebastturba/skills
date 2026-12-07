import type { Vec2 } from '../core/Iso';
import { Rng } from '../core/Rng';
import { Tile, TileMap } from '../world/TileMap';

export type RoomKind = 'start' | 'combat' | 'treasure' | 'event' | 'boss';

export interface Room {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: RoomKind;
  center: Vec2;
}

export interface DungeonLayout {
  seed: number;
  map: TileMap;
  rooms: Room[];
  start: Room;
  boss: Room;
  /** Celdas de suelo (centros), útiles para colocar cosas. */
  floor: Vec2[];
}

export interface DungeonOptions {
  size: number;
  rooms: [number, number];
  style: 'organic' | 'built' | 'broken';
}

function overlaps(a: { x: number; y: number; w: number; h: number }, b: Room, pad: number): boolean {
  return a.x - pad < b.x + b.w && a.x + a.w + pad > b.x && a.y - pad < b.y + b.h && a.y + a.h + pad > b.y;
}

function carveRect(map: TileMap, x: number, y: number, w: number, h: number): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) map.set(i, j, Tile.Floor);
}

/** Pasillo en L de ancho `width` entre dos puntos. */
function carveCorridor(map: TileMap, rng: Rng, a: Vec2, b: Vec2, width: number): void {
  const ax = Math.floor(a.x);
  const ay = Math.floor(a.y);
  const bx = Math.floor(b.x);
  const by = Math.floor(b.y);
  const horizontalFirst = rng.chance(0.5);
  const h = (y: number, x0: number, x1: number) => {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let k = 0; k < width; k++) map.set(x, y + k, Tile.Floor);
  };
  const v = (x: number, y0: number, y1: number) => {
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let k = 0; k < width; k++) map.set(x + k, y, Tile.Floor);
  };
  if (horizontalFirst) {
    h(ay, ax, bx);
    v(bx, ay, by);
  } else {
    v(ax, ay, by);
    h(by, ax, bx);
  }
}

/** Celdas alcanzables desde `from` (inundación 4-vecinos). */
export function reachableCells(map: TileMap, from: Vec2): Set<number> {
  const seen = new Set<number>();
  const sx = Math.floor(from.x);
  const sy = Math.floor(from.y);
  if (map.isSolid(sx, sy)) return seen;
  const stack = [sy * map.width + sx];
  seen.add(stack[0]);
  while (stack.length) {
    const idx = stack.pop()!;
    const x = idx % map.width;
    const y = (idx - x) / map.width;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      const n = ny * map.width + nx;
      if (!seen.has(n) && !map.isSolid(nx, ny)) {
        seen.add(n);
        stack.push(n);
      }
    }
  }
  return seen;
}

/**
 * Mazmorra por semilla: salas rectangulares unidas por un árbol de
 * expansión mínima (más algún bucle), sala de jefe grande lo más lejos
 * posible del inicio, obstáculos interiores y bordes erosionados según el
 * estilo. Garantiza que todo el suelo es alcanzable desde el inicio.
 */
export function generateDungeon(seed: number, opts: DungeonOptions): DungeonLayout {
  const rng = new Rng(seed);
  const S = opts.size;
  const map = new TileMap(S, S, Tile.Wall);
  const rooms: Room[] = [];
  const target = rng.int(opts.rooms[0], opts.rooms[1]);

  // Sala del jefe primero (grande), luego el resto.
  const bossSize = 15;
  const bx = rng.int(3, S - bossSize - 3);
  const by = rng.int(3, S - bossSize - 3);
  rooms.push({ id: 0, x: bx, y: by, w: bossSize, h: bossSize, kind: 'boss', center: { x: bx + bossSize / 2, y: by + bossSize / 2 } });
  for (let attempt = 0; attempt < 400 && rooms.length < target + 1; attempt++) {
    const w = rng.int(7, 12);
    const h = rng.int(7, 12);
    const x = rng.int(2, S - w - 2);
    const y = rng.int(2, S - h - 2);
    const cand = { x, y, w, h };
    if (rooms.some((r) => overlaps(cand, r, 3))) continue;
    rooms.push({ id: rooms.length, x, y, w, h, kind: 'combat', center: { x: x + w / 2, y: y + h / 2 } });
  }

  // Inicio: la sala más lejana del jefe.
  const boss = rooms[0];
  let start = rooms[1];
  for (const r of rooms.slice(1)) {
    if (Math.hypot(r.center.x - boss.center.x, r.center.y - boss.center.y) > Math.hypot(start.center.x - boss.center.x, start.center.y - boss.center.y)) start = r;
  }
  start.kind = 'start';

  for (const r of rooms) carveRect(map, r.x, r.y, r.w, r.h);

  // Árbol de expansión mínima (Prim) sobre los centros.
  const width = opts.style === 'built' ? 3 : 2;
  const connected = new Set<number>([start.id]);
  const edges: Array<[Room, Room]> = [];
  while (connected.size < rooms.length) {
    let best: [Room, Room] | null = null;
    let bd = Infinity;
    for (const a of rooms) {
      if (!connected.has(a.id)) continue;
      for (const b of rooms) {
        if (connected.has(b.id)) continue;
        // El jefe no debe ser un nodo de paso: penaliza conectar a través de él.
        const pen = a.kind === 'boss' ? 40 : 0;
        const d = Math.hypot(a.center.x - b.center.x, a.center.y - b.center.y) + pen;
        if (d < bd) {
          bd = d;
          best = [a, b];
        }
      }
    }
    if (!best) break;
    connected.add(best[1].id);
    edges.push(best);
  }
  // Algún bucle extra para que no sea un árbol perfecto.
  const extra = Math.max(1, Math.floor(rooms.length * 0.2));
  for (let i = 0; i < extra; i++) {
    const a = rng.pick(rooms);
    const b = rng.pick(rooms);
    if (a !== b && a.kind !== 'boss' && b.kind !== 'boss') edges.push([a, b]);
  }
  for (const [a, b] of edges) carveCorridor(map, rng, a.center, b.center, width);

  // Erosión de bordes (bosque, ruinas): rompe la forma rectangular.
  if (opts.style !== 'built') {
    const erode = opts.style === 'organic' ? 0.35 : 0.2;
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 2; y < S - 2; y++) {
        for (let x = 2; x < S - 2; x++) {
          if (!map.isSolid(x, y)) continue;
          let floorN = 0;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!map.isSolid(x + dx, y + dy)) floorN++;
          if (floorN >= 2 && rng.chance(erode)) map.set(x, y, Tile.Floor);
        }
      }
    }
  }

  // Obstáculos interiores (columnas, árboles, rocas) en salas de combate.
  const isClear = (x: number, y: number) => {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (map.isSolid(x + dx, y + dy)) return false;
    return true;
  };
  for (const r of rooms) {
    if (r.kind === 'start') continue;
    const n = r.kind === 'boss' ? 4 : Math.floor((r.w * r.h) / 30);
    for (let i = 0; i < n; i++) {
      const x = rng.int(r.x + 2, r.x + r.w - 3);
      const y = rng.int(r.y + 2, r.y + r.h - 3);
      // Nunca en el centro (jefe, cofres) ni pegado a otros obstáculos.
      if (Math.abs(x + 0.5 - r.center.x) < 2.5 && Math.abs(y + 0.5 - r.center.y) < 2.5) continue;
      if (isClear(x, y)) map.set(x, y, Tile.Wall);
    }
  }

  // Bordes del mapa siempre sólidos.
  for (let i = 0; i < S; i++) {
    map.set(i, 0, Tile.Wall);
    map.set(i, S - 1, Tile.Wall);
    map.set(0, i, Tile.Wall);
    map.set(S - 1, i, Tile.Wall);
  }

  // Conectividad: rellena lo que no sea alcanzable desde el inicio.
  const reach = reachableCells(map, start.center);
  const floor: Vec2[] = [];
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      if (map.isSolid(x, y)) continue;
      if (!reach.has(y * S + x)) map.set(x, y, Tile.Wall);
      else floor.push({ x: x + 0.5, y: y + 0.5 });
    }
  }

  // Tipos de sala: un tesoro y uno o dos eventos entre las de combate.
  const combat = rooms.filter((r) => r.kind === 'combat');
  for (let i = combat.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [combat[i], combat[j]] = [combat[j], combat[i]];
  }
  if (combat[0]) combat[0].kind = 'treasure';
  if (combat[1]) combat[1].kind = 'event';
  if (combat[2] && rooms.length > 8) combat[2].kind = 'event';

  return { seed, map, rooms, start, boss, floor };
}

/** Celdas de suelo dentro de una sala. */
export function roomCells(layout: DungeonLayout, room: Room, margin = 1): Vec2[] {
  return layout.floor.filter((c) => c.x > room.x + margin && c.x < room.x + room.w - margin && c.y > room.y + margin && c.y < room.y + room.h - margin);
}

/** Sala que contiene un punto (o null si está en un pasillo). */
export function roomAt(rooms: readonly Room[], p: Vec2): Room | null {
  return rooms.find((r) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h) ?? null;
}
