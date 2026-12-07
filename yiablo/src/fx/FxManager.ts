import Phaser from 'phaser';
import { ART_SCALE, DEPTH, FX } from '../core/Constants';
import { isoDepth, worldToScreen, type Vec2 } from '../core/Iso';

export type NumberKind = 'normal' | 'crit' | 'player';

const NUMBER_STYLE: Record<NumberKind, { color: string; size: number }> = {
  normal: { color: '#f2e6d0', size: 13 },
  crit: { color: '#ffb347', size: 18 },
  player: { color: '#ff5a4a', size: 14 },
};

/** Altura (px de pantalla) del centro del torso respecto a los pies. */
const TORSO_Y = -26;
const NUMBER_POOL = 24;

/**
 * Efectos visuales con presupuesto fijo: textos reutilizados, un único
 * emisor de chispas y otro de fragmentos. Nada se crea por golpe salvo
 * los tajos y ondas, que se destruyen al acabar su animación.
 */
export class FxManager {
  private readonly numbers: Phaser.GameObjects.Text[] = [];
  private nextNumber = 0;
  private readonly sparks: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly shards: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor(private readonly scene: Phaser.Scene, textResolution: number) {
    for (let i = 0; i < NUMBER_POOL; i++) {
      const t = scene.add
        .text(0, 0, '', {
          fontFamily: '"Cinzel", Georgia, serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#fff',
          stroke: '#120808',
          strokeThickness: 3,
          resolution: textResolution,
        })
        .setOrigin(0.5)
        .setDepth(DEPTH.OVERLAY)
        .setVisible(false);
      this.numbers.push(t);
    }

    this.sparks = scene.add.particles(0, 0, 'fx_spark', {
      emitting: false,
      speed: { min: 40, max: 160 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.9 / ART_SCALE, end: 0 },
      lifespan: { min: 180, max: 380 },
      gravityY: 220,
      blendMode: Phaser.BlendModes.ADD,
      maxAliveParticles: 120,
    });
    this.sparks.setDepth(DEPTH.OVERLAY - 1);

    this.shards = scene.add.particles(0, 0, 'fx_shard', {
      emitting: false,
      speed: { min: 50, max: 140 },
      angle: { min: 200, max: 340 },
      rotate: { min: 0, max: 360 },
      scale: 1 / ART_SCALE,
      lifespan: 520,
      gravityY: 420,
      alpha: { start: 1, end: 0 },
      maxAliveParticles: 80,
    });
    this.shards.setDepth(DEPTH.OVERLAY - 2);
  }

  damageNumber(at: Vec2, amount: number, kind: NumberKind): void {
    const t = this.numbers[this.nextNumber];
    this.nextNumber = (this.nextNumber + 1) % this.numbers.length;
    this.scene.tweens.killTweensOf(t);
    const s = worldToScreen(at.x, at.y);
    const style = NUMBER_STYLE[kind];
    t.setText(kind === 'crit' ? `${amount}!` : `${amount}`)
      .setColor(style.color)
      .setFontSize(style.size)
      .setPosition(s.x + Phaser.Math.Between(-8, 8), s.y + TORSO_Y - 14)
      .setAlpha(1)
      .setScale(kind === 'crit' ? 1.4 : 1)
      .setVisible(true);
    this.scene.tweens.add({
      targets: t,
      y: t.y - 28,
      scale: 1,
      alpha: 0,
      duration: FX.DAMAGE_TEXT_MS,
      ease: 'Cubic.easeOut',
      onComplete: () => t.setVisible(false),
    });
  }

  /** Tajo en media luna orientado según el ángulo de mundo. */
  slash(at: Vec2, worldAngle: number, reach: number): void {
    const s = worldToScreen(at.x, at.y);
    const dir = worldToScreen(Math.cos(worldAngle), Math.sin(worldAngle));
    const screenAngle = Math.atan2(dir.y, dir.x);
    const img = this.scene.add
      .image(s.x, s.y + TORSO_Y * 0.6, 'fx_slash')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setRotation(screenAngle)
      .setScale((reach * 0.55) / ART_SCALE, (reach * 0.4) / ART_SCALE)
      .setDepth(DEPTH.WORLD_BASE + isoDepth(at.x, at.y) + 50)
      .setAlpha(0.95);
    this.scene.tweens.add({
      targets: img,
      rotation: screenAngle + 0.5,
      alpha: 0,
      duration: 200,
      ease: 'Quad.easeOut',
      onComplete: () => img.destroy(),
    });
  }

  /** Onda de choque en el suelo (elipse isométrica). */
  ring(at: Vec2, worldRadius: number): void {
    const s = worldToScreen(at.x, at.y);
    // El radio en mundo r ocupa 2r·32 px de ancho en pantalla.
    const target = (worldRadius * 64) / 128;
    const img = this.scene.add
      .image(s.x, s.y, 'fx_ring')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.1, 0.05)
      .setDepth(DEPTH.WORLD_BASE + isoDepth(at.x, at.y) - 60);
    this.scene.tweens.add({
      targets: img,
      scaleX: target,
      scaleY: target / 2,
      alpha: { from: 1, to: 0 },
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => img.destroy(),
    });
  }

  sparksAt(at: Vec2, count: number): void {
    const s = worldToScreen(at.x, at.y);
    this.sparks.explode(count, s.x, s.y + TORSO_Y);
  }

  shardsAt(at: Vec2, count: number): void {
    const s = worldToScreen(at.x, at.y);
    this.shards.explode(count, s.x, s.y + TORSO_Y);
  }

  shake(intensity: number, durationMs = 120): void {
    this.scene.cameras.main.shake(durationMs, intensity);
  }
}
