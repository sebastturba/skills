import Phaser from 'phaser';
import { ART_SCALE, DEPTH } from '../core/Constants';
import { distance, isoDepth, worldToScreen, type Vec2 } from '../core/Iso';
import type { Rng } from '../core/Rng';
import { RARITY_INFO, type Item } from '../items/types';
import type { TileMap } from '../world/TileMap';
import type { Drop } from './LootTables';

interface Entry {
  drop: Drop;
  pos: Vec2;
  sprite: Phaser.GameObjects.Image;
  label?: Phaser.GameObjects.Text;
  beam?: Phaser.GameObjects.Image;
  age: number;
}

export interface LootHandlers {
  gold(amount: number): void;
  globe(): void;
  /** Devuelve false si no se pudo recoger (p. ej. pociones al máximo). */
  potion(): boolean;
  item(item: Item): boolean;
  resource(id: string, amount: number): void;
}

const AUTO_RADIUS = 1.1;
const ITEM_RADIUS = 0.8;
/** Tras caer, un momento antes de poder recogerse (se ve el botín saltar). */
const PICKUP_DELAY_MS = 350;
const MAX_ENTRIES = 120;

/**
 * Botín en el suelo. Oro, orbes y pociones se recogen solos al pasar; los
 * objetos mágicos o mejores también (configurable); los normales, con el
 * botón de interacción.
 */
export class GroundLoot {
  private entries: Entry[] = [];
  autoPickupItems = true;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly textResolution: number,
  ) {}

  get count(): number {
    return this.entries.length;
  }

  drop(origin: Vec2, d: Drop, rng: Rng, map: TileMap): void {
    if (this.entries.length >= MAX_ENTRIES) {
      // Lo más viejo y menos valioso desaparece primero.
      const idx = this.entries.findIndex((e) => e.drop.kind !== 'item' || e.drop.item.rarity === 'normal');
      this.remove(this.entries[idx >= 0 ? idx : 0]);
    }
    let pos = { ...origin };
    for (let i = 0; i < 6; i++) {
      const a = rng.range(0, Math.PI * 2);
      const r = rng.range(0.3, 1.3);
      const p = { x: origin.x + Math.cos(a) * r, y: origin.y + Math.sin(a) * r };
      if (!map.circleBlocked(p.x, p.y, 0.2)) {
        pos = p;
        break;
      }
    }
    const s = worldToScreen(pos.x, pos.y);
    const key = d.kind === 'gold' ? 'pickup_gold' : d.kind === 'globe' ? 'pickup_globe' : d.kind === 'potion' ? 'pickup_potion' : d.kind === 'resource' ? 'resource' : `icon_${d.item.category}`;
    const scale = d.kind === 'item' ? 0.55 / ART_SCALE : d.kind === 'resource' ? 0.8 / ART_SCALE : 1 / ART_SCALE;
    const sprite = this.scene.add.image(s.x, s.y - 4, key).setScale(scale).setDepth(DEPTH.WORLD_BASE + isoDepth(pos.x, pos.y) - 0.5);
    const entry: Entry = { drop: d, pos, sprite, age: 0 };
    if (d.kind === 'item') {
      const color = RARITY_INFO[d.item.rarity].color;
      sprite.setTint(Phaser.Display.Color.HexStringToColor(color).color);
      entry.label = this.scene.add
        .text(s.x, s.y - 16, d.item.name, {
          fontFamily: 'Georgia, serif',
          fontSize: '9px',
          color,
          backgroundColor: 'rgba(0,0,0,0.6)',
          padding: { x: 3, y: 1 },
          resolution: this.textResolution,
        })
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.OVERLAY - 10);
      if (['legendary', 'unique', 'epic', 'rare'].includes(d.item.rarity)) {
        entry.beam = this.scene.add
          .image(s.x, s.y, 'fx_beam')
          .setOrigin(0.5, 1)
          .setScale(0.6 / ART_SCALE, (d.item.rarity === 'rare' ? 0.7 : 1.2) / ART_SCALE)
          .setTint(Phaser.Display.Color.HexStringToColor(color).color)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setAlpha(0.8)
          .setDepth(DEPTH.WORLD_BASE + isoDepth(pos.x, pos.y) - 0.6);
      }
    } else if (d.kind === 'resource') {
      sprite.setTint(0xffffff);
    }
    // Salto al caer.
    sprite.y -= 14;
    this.scene.tweens.add({ targets: sprite, y: s.y - 4, duration: 380, ease: 'Bounce.easeOut' });
    this.entries.push(entry);
  }

  update(dtMs: number, player: Vec2, handlers: LootHandlers): void {
    const done: Entry[] = [];
    for (const e of this.entries) {
      e.age += dtMs;
      if (e.beam) e.beam.setAlpha(0.55 + Math.sin(e.age / 300) * 0.25);
      if (e.age < PICKUP_DELAY_MS) continue;
      const d = distance(e.pos, player);
      const k = e.drop.kind;
      if (k === 'item') {
        if (!this.autoPickupItems || e.drop.item.rarity === 'normal' || d > ITEM_RADIUS) continue;
        if (handlers.item(e.drop.item)) done.push(e);
        else e.age = -1500; // inventario lleno: no insistir cada frame
        continue;
      }
      if (d > AUTO_RADIUS) continue;
      if (k === 'gold') handlers.gold(e.drop.amount);
      else if (k === 'globe') handlers.globe();
      else if (k === 'resource') handlers.resource(e.drop.id, e.drop.amount);
      else if (k === 'potion' && !handlers.potion()) continue;
      done.push(e);
    }
    for (const e of done) this.remove(e);
  }

  /** Objeto más cercano dentro del alcance de interacción. */
  nearestItem(pos: Vec2, range = 1.6): Item | null {
    let best: Entry | null = null;
    let bd = range;
    for (const e of this.entries) {
      if (e.drop.kind !== 'item') continue;
      const d = distance(e.pos, pos);
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    return best && best.drop.kind === 'item' ? best.drop.item : null;
  }

  take(item: Item): void {
    const e = this.entries.find((x) => x.drop.kind === 'item' && x.drop.item === item);
    if (e) this.remove(e);
  }

  private remove(e: Entry | undefined): void {
    if (!e) return;
    this.scene.tweens.killTweensOf(e.sprite);
    e.sprite.destroy();
    e.label?.destroy();
    e.beam?.destroy();
    this.entries = this.entries.filter((x) => x !== e);
  }

  clear(): void {
    for (const e of [...this.entries]) this.remove(e);
  }
}
