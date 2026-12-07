/** Utilidades de color para sombrear a partir de un color base. */
export function parse(c: string): [number, number, number] {
  if (c.startsWith('#')) {
    const n = parseInt(c.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const m = c.match(/\d+(\.\d+)?/g);
  return m ? [Number(m[0]), Number(m[1]), Number(m[2])] : [128, 128, 128];
}

export function shade(c: string, f: number, a = 1): string {
  const [r, g, b] = parse(c);
  const k = (v: number) => Math.max(0, Math.min(255, Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f))));
  return `rgba(${k(r)},${k(g)},${k(b)},${a})`;
}

export function grad(ctx: CanvasRenderingContext2D, c: string, x0: number, y0: number, x1: number, y1: number): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, shade(c, 0.35));
  g.addColorStop(0.5, shade(c, 0));
  g.addColorStop(1, shade(c, -0.45));
  return g;
}
