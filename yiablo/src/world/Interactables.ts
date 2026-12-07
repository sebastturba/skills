import Phaser from 'phaser';
import { ART_SCALE, DEPTH } from '../core/Constants';
import { isoDepth, worldToScreen, type Vec2 } from '../core/Iso';
import { buildSheet, FEET_Y, FRAME_H, frameName } from '../assets/procedural/rig/Sheet';
import { LOOKS } from '../data/looks';

export type InteractKind = 'chest' | 'rich_chest' | 'cursed_chest' | 'shrine' | 'portal' | 'resource' | 'npc' | 'waypoint';

/**
 * Algo con lo que el jugador puede interactuar (botón «Usar» / tecla E).
 * La acción la decide la escena según el tipo.
 */
export class Interactable {
  active = true;
  readonly sprite: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image;
  private readonly glow: Phaser.GameObjects.Image | null = null;
  private readonly nameTag: Phaser.GameObjects.Text | null = null;
  private t = Math.random() * 10;

  constructor(
    scene: Phaser.Scene,
    readonly kind: InteractKind,
    readonly pos: Vec2,
    readonly label: string,
    readonly data: Record<string, unknown> = {},
    opts: { texture?: string; tint?: number; npcLook?: string; glow?: number; textRes?: number } = {},
  ) {
    const s = worldToScreen(pos.x, pos.y);
    const depth = DEPTH.WORLD_BASE + isoDepth(pos.x, pos.y);
    if (opts.npcLook) {
      const look = LOOKS[opts.npcLook];
      if (!scene.textures.exists(opts.npcLook)) buildSheet(scene, opts.npcLook, look.spec);
      this.sprite = scene.add.sprite(s.x, s.y, opts.npcLook, frameName('idle', 0, false)).setOrigin(0.5, FEET_Y / FRAME_H).setScale(1 / ART_SCALE).setDepth(depth);
      scene.add.image(s.x, s.y, 'shadow').setScale(1.1 / ART_SCALE).setDepth(depth - 0.1);
    } else {
      this.sprite = scene.add.image(s.x, s.y, opts.texture ?? 'chest').setOrigin(0.5, 0.85).setScale(1 / ART_SCALE).setDepth(depth);
      if (opts.tint !== undefined) this.sprite.setTint(opts.tint);
    }
    if (opts.glow !== undefined) {
      this.glow = scene.add.image(s.x, s.y - 8, 'fx_glow').setBlendMode(Phaser.BlendModes.ADD).setTint(opts.glow).setScale(1.6 / ART_SCALE).setDepth(DEPTH.FLOOR + 3);
    }
    if (kind === 'npc' || kind === 'waypoint' || kind === 'portal') {
      this.nameTag = scene.add
        .text(s.x, s.y - (kind === 'npc' ? 52 : 60), label, { fontFamily: 'Georgia, serif', fontSize: '10px', color: kind === 'npc' ? '#f2d58a' : '#a8d0ff', stroke: '#000', strokeThickness: 3, resolution: opts.textRes ?? 2 })
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.OVERLAY - 15);
    }
  }

  update(dtMs: number): void {
    this.t += dtMs / 1000;
    if (this.glow) this.glow.setAlpha(0.55 + Math.sin(this.t * 3) * 0.2);
    if (this.kind === 'npc' && this.sprite instanceof Phaser.GameObjects.Sprite) {
      this.sprite.setFrame(frameName('idle', Math.floor(this.t * 2) % 2, false));
    }
  }

  /** Desactiva (cofre abierto, santuario usado…). */
  consume(texture?: string): void {
    this.active = false;
    if (texture && this.sprite instanceof Phaser.GameObjects.Image) this.sprite.setTexture(texture);
    else this.sprite.setAlpha(0.5);
    this.glow?.destroy();
  }

  destroy(): void {
    this.sprite.destroy();
    this.glow?.destroy();
    this.nameTag?.destroy();
  }
}
