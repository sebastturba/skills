import Phaser from 'phaser';
import { ART_SCALE, DEPTH, ISO } from '../core/Constants';
import { isoDepth, worldToScreen, type Vec2 } from '../core/Iso';
import { Rng } from '../core/Rng';
import { FLOOR_VARIANTS, THEME_DECALS, WALL_EXTRA, WALL_TEX_H, WALL_VARIANTS, type ThemeId } from '../assets/procedural/environment';
import { Tile, type TileMap } from './TileMap';

const WALL_ORIGIN_Y = (WALL_EXTRA + ISO.TILE_H / 2 + ISO.WALL_H) / WALL_TEX_H;
const OCCLUDED_ALPHA = 0.3;
const OCCLUSION_RANGE = 3;
const CHUNK = 10;

export interface ViewOptions {
  theme: ThemeId;
  seed: number;
  lights: Array<{ pos: Vec2; prop: string; color: number }>;
  ambient?: 'leaves' | 'dust' | 'motes' | 'ash' | 'snow';
  quality: number;
}

interface Chunk {
  blitter: Phaser.GameObjects.Blitter;
  walls: Phaser.GameObjects.Image[];
  bounds: Phaser.Geom.Rectangle;
  visible: boolean;
}

interface Light {
  glow: Phaser.GameObjects.Image;
  phase: number;
}

/** Junta en una textura los suelos y decoraciones del ambiente (un Blitter por trozo). */
function floorAtlas(scene: Phaser.Scene, theme: ThemeId): string {
  const key = `floor_atlas_${theme}`;
  if (scene.textures.exists(key)) return key;
  const names = [...Array.from({ length: FLOOR_VARIANTS }, (_, i) => `floor_${theme}_${i}`), ...THEME_DECALS[theme]];
  const imgs = names.map((n) => scene.textures.get(n).getSourceImage() as HTMLCanvasElement);
  const w = imgs.reduce((s, i) => s + i.width, 0);
  const h = Math.max(...imgs.map((i) => i.height));
  const tex = scene.textures.createCanvas(key, w, h)!;
  const ctx = tex.getContext();
  let x = 0;
  names.forEach((n, i) => {
    ctx.drawImage(imgs[i], x, 0);
    tex.add(n, 0, x, 0, imgs[i].width, imgs[i].height);
    x += imgs[i].width;
  });
  tex.refresh();
  return key;
}

/**
 * Representación del nivel: suelo (Blitter por trozo), muros, luces y
 * partículas de ambiente. Los trozos fuera de cámara se ocultan.
 */
export class DungeonView {
  private readonly chunks: Chunk[] = [];
  private readonly wallAt: (Phaser.GameObjects.Image | null)[];
  private readonly lights: Light[] = [];
  private readonly faded = new Set<Phaser.GameObjects.Image>();
  private readonly playerGlow: Phaser.GameObjects.Image;
  private ambient: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  private readonly objects: Phaser.GameObjects.GameObject[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly map: TileMap,
    opts: ViewOptions,
  ) {
    const rng = new Rng(opts.seed ^ 0x9e3779b9);
    const atlas = floorAtlas(scene, opts.theme);
    const decals = THEME_DECALS[opts.theme];
    this.wallAt = new Array(map.width * map.height).fill(null);
    const inv = 1 / ART_SCALE;
    const TWh = ISO.TILE_W / 2;
    const THh = ISO.TILE_H / 2;

    for (let cy0 = 0; cy0 < map.height; cy0 += CHUNK) {
      for (let cx0 = 0; cx0 < map.width; cx0 += CHUNK) {
        const blitter = scene.add.blitter(0, 0, atlas).setScale(inv).setDepth(DEPTH.FLOOR);
        const walls: Phaser.GameObjects.Image[] = [];
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        const decalList: Array<{ f: string; x: number; y: number }> = [];
        for (let cy = cy0; cy < Math.min(map.height, cy0 + CHUNK); cy++) {
          for (let cx = cx0; cx < Math.min(map.width, cx0 + CHUNK); cx++) {
            const tile = map.get(cx, cy);
            const s = worldToScreen(cx + 0.5, cy + 0.5);
            if (tile === Tile.Floor) {
              const v = rng.chance(0.12) ? FLOOR_VARIANTS - 1 : rng.int(0, FLOOR_VARIANTS - 2);
              blitter.create((s.x - TWh) * ART_SCALE, (s.y - THh) * ART_SCALE, `floor_${opts.theme}_${v}`);
              if (rng.chance(0.07)) decalList.push({ f: rng.pick(decals), x: s.x + rng.range(-8, 8), y: s.y + rng.range(-3, 3) });
            } else if (tile === Tile.Wall && this.touchesFloor(cx, cy)) {
              const img = scene.add
                .image(s.x, s.y, `wall_${opts.theme}_${rng.int(0, WALL_VARIANTS - 1)}`)
                .setOrigin(0.5, WALL_ORIGIN_Y)
                .setScale(inv)
                .setDepth(DEPTH.WORLD_BASE + isoDepth(cx + 0.5, cy + 0.5));
              walls.push(img);
              this.wallAt[cy * map.width + cx] = img;
            } else continue;
            minX = Math.min(minX, s.x - TWh);
            maxX = Math.max(maxX, s.x + TWh);
            minY = Math.min(minY, s.y - ISO.WALL_H - WALL_EXTRA - THh);
            maxY = Math.max(maxY, s.y + THh);
          }
        }
        for (const d of decalList) {
          const fr = scene.textures.getFrame(atlas, d.f);
          blitter.create(d.x * ART_SCALE - fr.width / 2, d.y * ART_SCALE - fr.height / 2, d.f).setAlpha(0.85);
        }
        if (blitter.children.length === 0 && walls.length === 0) {
          blitter.destroy();
          continue;
        }
        this.chunks.push({ blitter, walls, bounds: new Phaser.Geom.Rectangle(minX, minY, maxX - minX, maxY - minY), visible: true });
      }
    }

    for (const l of opts.lights) this.addLight(l.pos, l.prop, l.color);

    this.playerGlow = scene.add
      .image(0, 0, 'fx_glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(2.8 / ART_SCALE)
      .setAlpha(0.3)
      .setDepth(DEPTH.FLOOR + 2);
    this.objects.push(this.playerGlow);
    if (opts.ambient && opts.quality > 0) this.ambient = this.makeAmbient(opts.ambient, opts.quality);
  }

  private touchesFloor(cx: number, cy: number): boolean {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!this.map.isSolid(cx + dx, cy + dy)) return true;
    return false;
  }

  /** Accesorio decorativo sin luz (tiendas, yunque…). */
  addProp(at: Vec2, key: string, originY = 0.9): Phaser.GameObjects.Image {
    const s = worldToScreen(at.x, at.y);
    const img = this.scene.add.image(s.x, s.y, key).setOrigin(0.5, originY).setScale(1 / ART_SCALE).setDepth(DEPTH.WORLD_BASE + isoDepth(at.x, at.y));
    this.objects.push(img);
    return img;
  }

  private addLight(at: Vec2, prop: string, color: number): void {
    const s = worldToScreen(at.x, at.y);
    const key = prop === 'brazier_blue' ? 'brazier' : prop;
    const onFloor = key === 'lava_vent';
    const img = this.scene.add
      .image(s.x, s.y, key)
      .setOrigin(0.5, onFloor ? 0.5 : 0.95)
      .setScale(1 / ART_SCALE)
      .setDepth(onFloor ? DEPTH.FLOOR + 1 : DEPTH.WORLD_BASE + isoDepth(at.x, at.y));
    if (prop === 'brazier_blue') img.setTint(0x9fc0ff);
    if (onFloor) img.setBlendMode(Phaser.BlendModes.ADD);
    const glow = this.scene.add
      .image(s.x, s.y, 'fx_glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(color)
      .setScale(3 / ART_SCALE)
      .setDepth(DEPTH.FLOOR + 2);
    this.objects.push(img, glow);
    this.lights.push({ glow, phase: Math.random() * 10 });
  }

  private makeAmbient(kind: NonNullable<ViewOptions['ambient']>, quality: number): Phaser.GameObjects.Particles.ParticleEmitter {
    const cfg: Record<string, Phaser.Types.GameObjects.Particles.ParticleEmitterConfig> = {
      leaves: { speedY: { min: 14, max: 30 }, speedX: { min: -20, max: 8 }, rotate: { min: 0, max: 360 }, lifespan: 5000, tint: [0x8a5a2a, 0x6a4a20, 0x9a6a30], scale: 0.9 / ART_SCALE },
      dust: { speedY: { min: -4, max: 4 }, speedX: { min: -4, max: 4 }, lifespan: 4000, tint: 0xc8c0b0, alpha: { start: 0.35, end: 0 }, scale: 0.5 / ART_SCALE },
      motes: { speedY: { min: -10, max: -3 }, speedX: { min: -4, max: 4 }, lifespan: 4500, tint: 0xffd080, alpha: { start: 0.6, end: 0 }, scale: 0.5 / ART_SCALE, blendMode: 'ADD' },
      ash: { speedY: { min: 10, max: 26 }, speedX: { min: -10, max: 10 }, lifespan: 5000, tint: [0x888080, 0xff7020], alpha: { start: 0.8, end: 0 }, scale: 0.55 / ART_SCALE },
      snow: { speedY: { min: 12, max: 24 }, speedX: { min: -8, max: 4 }, lifespan: 6000, tint: 0xdde6ff, alpha: { start: 0.8, end: 0 }, scale: 0.6 / ART_SCALE },
    };
    const texture = kind === 'leaves' ? 'fx_leaf' : 'fx_flake';
    const e = this.scene.add.particles(0, 0, texture, {
      ...cfg[kind],
      frequency: quality >= 2 ? 120 : 260,
      emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(-420, -300, 840, 520), quantity: 1 } as Phaser.Types.GameObjects.Particles.ParticleEmitterRandomZoneConfig,
      maxAliveParticles: quality >= 2 ? 50 : 22,
    });
    e.setDepth(DEPTH.OVERLAY - 20);
    this.objects.push(e);
    return e;
  }

  update(timeMs: number, player: Vec2, camera: Phaser.Cameras.Scene2D.Camera): void {
    for (const l of this.lights) {
      const t = timeMs / 1000 + l.phase;
      l.glow.setAlpha(0.8 + Math.sin(t * 7.3) * 0.07 + Math.sin(t * 13.1) * 0.05);
    }
    const s = worldToScreen(player.x, player.y);
    this.playerGlow.setPosition(s.x, s.y);
    if (this.ambient) this.ambient.setPosition(s.x, s.y);
    this.cull(camera);
    this.updateOcclusion(player);
  }

  /** Oculta los trozos fuera de cámara (con margen). */
  private cull(camera: Phaser.Cameras.Scene2D.Camera): void {
    const v = camera.worldView;
    const view = new Phaser.Geom.Rectangle(v.x - 64, v.y - 64, v.width + 128, v.height + 128);
    for (const c of this.chunks) {
      const vis = Phaser.Geom.Intersects.RectangleToRectangle(view, c.bounds);
      if (vis === c.visible) continue;
      c.visible = vis;
      c.blitter.setVisible(vis);
      for (const w of c.walls) w.setVisible(vis);
    }
  }

  visibleChunks(): number {
    return this.chunks.reduce((n, c) => n + (c.visible ? 1 : 0), 0);
  }

  private updateOcclusion(player: Vec2): void {
    const pcx = Math.floor(player.x);
    const pcy = Math.floor(player.y);
    const now = new Set<Phaser.GameObjects.Image>();
    for (let dy = 0; dy <= OCCLUSION_RANGE; dy++) {
      for (let dx = 0; dx <= OCCLUSION_RANGE; dx++) {
        if (dx === 0 && dy === 0) continue;
        const cx = pcx + dx;
        const cy = pcy + dy;
        if (!this.map.inBounds(cx, cy)) continue;
        const wall = this.wallAt[cy * this.map.width + cx];
        if (!wall) continue;
        const sx = worldToScreen(cx + 0.5 - player.x, cy + 0.5 - player.y).x;
        if (Math.abs(sx) < ISO.TILE_W * 0.9) now.add(wall);
      }
    }
    for (const w of this.faded) if (!now.has(w)) w.setAlpha(1);
    for (const w of now) w.setAlpha(OCCLUDED_ALPHA);
    this.faded.clear();
    for (const w of now) this.faded.add(w);
  }
}
