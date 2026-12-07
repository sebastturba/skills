import type { Vec2 } from '../core/Iso';
import type { TileMap } from '../world/TileMap';

const MARK_COLORS: Record<string, string> = {
  chest: '#f2d04a',
  rich_chest: '#ffb040',
  cursed_chest: '#c060ff',
  shrine: '#60e0ff',
  portal: '#80b0ff',
  waypoint: '#80b0ff',
  resource: '#a0e0ff',
  npc: '#f0e0a0',
  elite: '#ff9040',
  boss: '#ff3020',
};

/**
 * Minimapa isométrico: dibuja las celdas exploradas en un lienzo propio
 * (fondo cacheado, solo se repinta lo nuevo) y encima los marcadores.
 */
export class Minimap {
  readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly bg: HTMLCanvasElement;
  private readonly bgCtx: CanvasRenderingContext2D;
  private map: TileMap | null = null;
  private explored: Uint8Array | null = null;
  private painted: Uint8Array | null = null;
  private readonly scale = 2.2;
  private readonly dpr = Math.min(2, window.devicePixelRatio || 1);

  constructor(parent: HTMLElement) {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'minimap';
    parent.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d')!;
    this.bg = document.createElement('canvas');
    this.bgCtx = this.bg.getContext('2d')!;
  }

  setLevel(map: TileMap, explored: Uint8Array): void {
    this.map = map;
    this.explored = explored;
    this.painted = new Uint8Array(explored.length);
    const s = this.scale;
    this.bg.width = Math.ceil((map.width + map.height) * s) + 4;
    this.bg.height = Math.ceil(((map.width + map.height) * s) / 2) + 4;
    this.bgCtx.clearRect(0, 0, this.bg.width, this.bg.height);
  }

  /** Proyección isométrica del minimapa (misma orientación que el juego). */
  private project(x: number, y: number): { x: number; y: number } {
    const s = this.scale;
    const h = this.map!.height;
    return { x: (x - y + h) * s + 2, y: ((x + y) * s) / 2 + 2 };
  }

  private paintExplored(): void {
    const map = this.map!;
    const ex = this.explored!;
    const done = this.painted!;
    const c = this.bgCtx;
    const s = this.scale;
    c.fillStyle = 'rgba(190,170,130,0.55)';
    for (let i = 0; i < ex.length; i++) {
      if (!ex[i] || done[i]) continue;
      done[i] = 1;
      const x = i % map.width;
      const y = (i / map.width) | 0;
      if (map.isSolid(x, y)) continue;
      const p = this.project(x, y);
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.lineTo(p.x + s, p.y + s / 2);
      c.lineTo(p.x, p.y + s);
      c.lineTo(p.x - s, p.y + s / 2);
      c.closePath();
      c.fill();
    }
  }

  lastPos: Vec2 = { x: 0, y: 0 };
  lastMarkers: Array<{ pos: Vec2; kind: string }> = [];

  get hasLevel(): boolean {
    return this.map !== null;
  }

  draw(pos: Vec2, markers: Array<{ pos: Vec2; kind: string }>): void {
    if (!this.map) return;
    this.lastPos = pos;
    this.lastMarkers = markers;
    this.paintExplored();
    this.render(this.ctx, this.canvas, pos, markers, 1);
  }

  /** Pinta centrado en `pos` sobre cualquier lienzo (minimapa o mapa grande). */
  render(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, pos: Vec2, markers: Array<{ pos: Vec2; kind: string }>, zoom: number, fit = false): void {
    const cssW = canvas.clientWidth || 112;
    const cssH = canvas.clientHeight || 76;
    const w = Math.round(cssW * this.dpr);
    const h = Math.round(cssH * this.dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    let z = zoom * this.dpr;
    let cx: number;
    let cy: number;
    if (fit) {
      z = Math.min(w / this.bg.width, h / this.bg.height) * 0.95;
      cx = this.bg.width / 2;
      cy = this.bg.height / 2;
    } else {
      const p = this.project(pos.x, pos.y);
      cx = p.x;
      cy = p.y;
    }
    ctx.setTransform(z, 0, 0, z, w / 2 - cx * z, h / 2 - cy * z);
    ctx.drawImage(this.bg, 0, 0);
    for (const m of markers) {
      const p = this.project(m.pos.x, m.pos.y);
      ctx.fillStyle = MARK_COLORS[m.kind] ?? '#fff';
      const r = (m.kind === 'boss' ? 3.2 : 2.2) / Math.max(0.6, z / this.dpr);
      ctx.beginPath();
      ctx.arc(p.x, p.y + 1, r * (fit ? 1.6 : 1), 0, Math.PI * 2);
      ctx.fill();
    }
    const pp = this.project(pos.x, pos.y);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1 / z;
    ctx.beginPath();
    ctx.arc(pp.x, pp.y + 1, (fit ? 4 : 2.6) / (z / this.dpr), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}
