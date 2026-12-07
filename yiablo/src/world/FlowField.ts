import type { Vec2 } from '../core/Iso';
import type { TileMap } from './TileMap';

const UNREACHED = 0xffff;
/** Vecinos: 4 ortogonales (coste 10) + 4 diagonales (coste 14). */
const NEIGHBORS: Array<[number, number, number]> = [
  [1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10],
  [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14],
];

/**
 * Mapa de flujo hacia el jugador: una sola búsqueda (Dijkstra con costes
 * 10/14) sirve a todos los enemigos. Se recalcula solo cuando el jugador
 * cambia de celda. Las diagonales no pueden cortar esquinas de muros.
 */
export class FlowField {
  readonly dist: Uint16Array;
  private target = { x: -1, y: -1 };

  constructor(
    private readonly map: TileMap,
    private readonly maxCost = 10 * 40,
  ) {
    this.dist = new Uint16Array(map.width * map.height).fill(UNREACHED);
  }

  /** Recalcula si el objetivo cambió de celda. Devuelve true si recalculó. */
  update(target: Vec2): boolean {
    const tx = Math.floor(target.x);
    const ty = Math.floor(target.y);
    if (tx === this.target.x && ty === this.target.y) return false;
    this.target = { x: tx, y: ty };
    const { map, dist } = this;
    dist.fill(UNREACHED);
    if (map.isSolid(tx, ty)) return true;
    // Cola de prioridad sencilla por cubos (los costes son pequeños y enteros).
    const buckets: number[][] = [];
    const start = ty * map.width + tx;
    dist[start] = 0;
    buckets[0] = [start];
    for (let cost = 0; cost <= this.maxCost; cost++) {
      const bucket = buckets[cost];
      if (!bucket) continue;
      for (const idx of bucket) {
        if (dist[idx] !== cost) continue;
        const x = idx % map.width;
        const y = (idx - x) / map.width;
        for (const [dx, dy, c] of NEIGHBORS) {
          const nx = x + dx;
          const ny = y + dy;
          if (map.isSolid(nx, ny)) continue;
          if (dx !== 0 && dy !== 0 && (map.isSolid(x + dx, y) || map.isSolid(x, y + dy))) continue;
          const nIdx = ny * map.width + nx;
          const nc = cost + c;
          if (nc < dist[nIdx] && nc <= this.maxCost) {
            dist[nIdx] = nc;
            (buckets[nc] ??= []).push(nIdx);
          }
        }
      }
    }
    return true;
  }

  distanceAt(cx: number, cy: number): number {
    if (!this.map.inBounds(cx, cy)) return UNREACHED;
    return this.dist[cy * this.map.width + cx];
  }

  reachable(pos: Vec2): boolean {
    return this.distanceAt(Math.floor(pos.x), Math.floor(pos.y)) !== UNREACHED;
  }

  /**
   * Dirección normalizada para acercarse al objetivo desde `pos`: hacia el
   * centro de la celda vecina con menor distancia. null si no hay camino.
   */
  direction(pos: Vec2): Vec2 | null {
    const cx = Math.floor(pos.x);
    const cy = Math.floor(pos.y);
    const here = this.distanceAt(cx, cy);
    if (here === UNREACHED) return null;
    if (here === 0) return null;
    let best = here;
    let bx = 0;
    let by = 0;
    for (const [dx, dy] of NEIGHBORS) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (dx !== 0 && dy !== 0 && (this.map.isSolid(cx + dx, cy) || this.map.isSolid(cx, cy + dy))) continue;
      const d = this.distanceAt(nx, ny);
      if (d < best) {
        best = d;
        bx = nx;
        by = ny;
      }
    }
    if (best === here) return null;
    const vx = bx + 0.5 - pos.x;
    const vy = by + 0.5 - pos.y;
    const l = Math.hypot(vx, vy) || 1;
    return { x: vx / l, y: vy / l };
  }
}
