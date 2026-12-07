import Phaser from 'phaser';
import { ART_SCALE, DEPTH, FX, ISO } from '../core/Constants';
import { isoDepth, worldToScreen, type Vec2 } from '../core/Iso';
import { Rng } from '../core/Rng';
import { FLOOR_VARIANTS, WALL_VARIANTS } from '../assets/procedural';
import type { ArenaLayout } from './ArenaGenerator';
import { Tile } from './TileMap';

const WALL_ORIGIN_Y = (ISO.TILE_H / 2 + ISO.WALL_H) / (ISO.TILE_H + ISO.WALL_H);
/** Alfa de un muro que tapa al jugador. */
const OCCLUDED_ALPHA = 0.35;
const OCCLUSION_RANGE = 3;

interface Light {
  glow: Phaser.GameObjects.Image;
  phase: number;
}

/**
 * Representación visual del nivel: suelo, muros, decoración y luces.
 * No contiene lógica de juego; lee el TileMap.
 */
export class DungeonView {
  private readonly walls: (Phaser.GameObjects.Image | null)[];
  private readonly lights: Light[] = [];
  private readonly fadedWalls = new Set<Phaser.GameObjects.Image>();
  private readonly playerGlow: Phaser.GameObjects.Image;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly layout: ArenaLayout,
  ) {
    const { map } = layout;
    const rng = new Rng(layout.seed ^ 0x9e3779b9);
    this.walls = new Array(map.width * map.height).fill(null);
    const inv = 1 / ART_SCALE;

    // Suelo y decoración se hornean en una sola textura: ~700 objetos menos
    // que dibujar por frame. Se dibuja a ART_SCALE para seguir nítida.
    const minX = -map.height * (ISO.TILE_W / 2);
    const width = (map.width + map.height) * (ISO.TILE_W / 2);
    const height = (map.width + map.height) * (ISO.TILE_H / 2);
    const floor = scene.add
      .renderTexture(minX, 0, width * ART_SCALE, height * ART_SCALE)
      .setOrigin(0, 0)
      .setScale(inv)
      .setDepth(DEPTH.FLOOR);
    const decals: Array<{ key: string; x: number; y: number }> = [];
    floor.beginDraw();
    for (let cy = 0; cy < map.height; cy++) {
      for (let cx = 0; cx < map.width; cx++) {
        const tile = map.get(cx, cy);
        const s = worldToScreen(cx + 0.5, cy + 0.5);
        if (tile === Tile.Floor) {
          const variant = rng.chance(0.12) ? FLOOR_VARIANTS - 1 : rng.int(0, FLOOR_VARIANTS - 2);
          floor.batchDrawFrame(
            `floor_${variant}`,
            undefined,
            (s.x - minX - ISO.TILE_W / 2) * ART_SCALE,
            (s.y - ISO.TILE_H / 2) * ART_SCALE,
          );
          if (rng.chance(0.06)) {
            decals.push({
              key: rng.chance(0.5) ? 'decal_bones' : 'decal_rubble',
              x: s.x + rng.range(-8, 8),
              y: s.y + rng.range(-3, 3),
            });
          }
        } else if (tile === Tile.Wall) {
          const img = scene.add
            .image(s.x, s.y, `wall_${rng.int(0, WALL_VARIANTS - 1)}`)
            .setOrigin(0.5, WALL_ORIGIN_Y)
            .setScale(inv)
            .setDepth(DEPTH.WORLD_BASE + isoDepth(cx + 0.5, cy + 0.5));
          this.walls[cy * map.width + cx] = img;
        }
      }
    }
    // Las decoraciones van después para quedar encima de todas las losas.
    for (const d of decals) {
      const frame = scene.textures.getFrame(d.key);
      floor.batchDrawFrame(
        d.key,
        undefined,
        (d.x - minX) * ART_SCALE - frame.width / 2,
        d.y * ART_SCALE - frame.height / 2,
        0.85,
      );
    }
    floor.endDraw();

    for (const b of layout.braziers) this.addBrazier(b);

    // Luz tenue que acompaña al jugador: la cripta está a oscuras.
    this.playerGlow = scene.add
      .image(0, 0, 'fx_glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(2.6 / ART_SCALE)
      .setAlpha(0.35)
      .setDepth(DEPTH.FLOOR + 2);
  }

  private addBrazier(at: Vec2): void {
    const s = worldToScreen(at.x, at.y);
    this.scene.add
      .image(s.x, s.y, 'brazier')
      .setOrigin(0.5, 0.95)
      .setScale(1 / ART_SCALE)
      .setDepth(DEPTH.WORLD_BASE + isoDepth(at.x, at.y));
    const glow = this.scene.add
      .image(s.x, s.y, 'fx_glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(3.2 / ART_SCALE)
      .setDepth(DEPTH.FLOOR + 2);
    this.lights.push({ glow, phase: Math.random() * 10 });
    const embers = this.scene.add.particles(s.x, s.y - 16, 'fx_spark', {
      frequency: 260,
      quantity: 1,
      lifespan: { min: 600, max: 1100 },
      speedY: { min: -40, max: -18 },
      speedX: { min: -8, max: 8 },
      scale: { start: 0.5 / ART_SCALE, end: 0 },
      alpha: { start: 1, end: 0 },
      blendMode: Phaser.BlendModes.ADD,
      maxAliveParticles: Math.floor(FX.MAX_EMBERS / Math.max(1, this.layout.braziers.length)),
    });
    embers.setDepth(DEPTH.WORLD_BASE + isoDepth(at.x, at.y) + 1);
  }

  /** Parpadeo de las llamas. */
  updateLights(timeMs: number, player: Vec2): void {
    for (const l of this.lights) {
      const t = timeMs / 1000 + l.phase;
      const flicker = 0.85 + Math.sin(t * 7.3) * 0.06 + Math.sin(t * 13.1) * 0.05;
      l.glow.setAlpha(flicker);
    }
    const s = worldToScreen(player.x, player.y);
    this.playerGlow.setPosition(s.x, s.y);
  }

  /** Muros delante del jugador que lo taparían se vuelven translúcidos. */
  updateOcclusion(player: Vec2): void {
    const { map } = this.layout;
    const pcx = Math.floor(player.x);
    const pcy = Math.floor(player.y);
    const nowFaded = new Set<Phaser.GameObjects.Image>();
    for (let dy = 0; dy <= OCCLUSION_RANGE; dy++) {
      for (let dx = 0; dx <= OCCLUSION_RANGE; dx++) {
        if (dx === 0 && dy === 0) continue;
        const cx = pcx + dx;
        const cy = pcy + dy;
        if (!map.inBounds(cx, cy)) continue;
        const wall = this.walls[cy * map.width + cx];
        if (!wall) continue;
        // Solo los que quedan aproximadamente en la vertical del jugador.
        const sx = worldToScreen(cx + 0.5 - player.x, cy + 0.5 - player.y).x;
        if (Math.abs(sx) < ISO.TILE_W * 0.9) nowFaded.add(wall);
      }
    }
    for (const w of this.fadedWalls) if (!nowFaded.has(w)) w.setAlpha(1);
    for (const w of nowFaded) w.setAlpha(OCCLUDED_ALPHA);
    this.fadedWalls.clear();
    for (const w of nowFaded) this.fadedWalls.add(w);
  }
}
