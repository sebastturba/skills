import type { Vec2 } from '../core/Iso';

export const enum Tile {
  Floor = 0,
  Wall = 1,
  Void = 2,
}

/** Rejilla del nivel en coordenadas de mundo (1 celda = 1 unidad). */
export class TileMap {
  readonly tiles: Uint8Array;

  constructor(
    readonly width: number,
    readonly height: number,
    fill: Tile = Tile.Floor,
  ) {
    this.tiles = new Uint8Array(width * height).fill(fill);
  }

  inBounds(cx: number, cy: number): boolean {
    return cx >= 0 && cy >= 0 && cx < this.width && cy < this.height;
  }

  get(cx: number, cy: number): Tile {
    if (!this.inBounds(cx, cy)) return Tile.Void;
    return this.tiles[cy * this.width + cx] as Tile;
  }

  set(cx: number, cy: number, tile: Tile): void {
    if (this.inBounds(cx, cy)) this.tiles[cy * this.width + cx] = tile;
  }

  isSolid(cx: number, cy: number): boolean {
    return this.get(cx, cy) !== Tile.Floor;
  }

  /** ¿Choca un círculo (centro en mundo) con alguna celda sólida? */
  circleBlocked(x: number, y: number, r: number): boolean {
    const minX = Math.floor(x - r);
    const maxX = Math.floor(x + r);
    const minY = Math.floor(y - r);
    const maxY = Math.floor(y + r);
    for (let cy = minY; cy <= maxY; cy++) {
      for (let cx = minX; cx <= maxX; cx++) {
        if (!this.isSolid(cx, cy)) continue;
        // Distancia del centro del círculo al rectángulo de la celda.
        const nx = Math.max(cx, Math.min(x, cx + 1));
        const ny = Math.max(cy, Math.min(y, cy + 1));
        if ((x - nx) ** 2 + (y - ny) ** 2 < r * r) return true;
      }
    }
    return false;
  }

  /**
   * Mueve un círculo resolviendo colisiones eje por eje, para que se deslice
   * a lo largo de las paredes en vez de quedarse pegado.
   */
  move(pos: Vec2, r: number, dx: number, dy: number): Vec2 {
    let { x, y } = pos;
    // Subpasos para no atravesar paredes con movimientos rápidos (esquiva).
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / (r * 0.9)));
    const sx = dx / steps;
    const sy = dy / steps;
    for (let i = 0; i < steps; i++) {
      if (!this.circleBlocked(x + sx, y, r)) x += sx;
      if (!this.circleBlocked(x, y + sy, r)) y += sy;
    }
    return { x, y };
  }

  /** ¿Hay línea de visión entre dos puntos? (muestreo simple) */
  lineOfSight(a: Vec2, b: Vec2): boolean {
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.ceil(dist * 3);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this.isSolid(Math.floor(a.x + (b.x - a.x) * t), Math.floor(a.y + (b.y - a.y) * t))) {
        return false;
      }
    }
    return true;
  }
}
