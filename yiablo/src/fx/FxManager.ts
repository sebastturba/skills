import Phaser from 'phaser';
import { ART_SCALE, DEPTH, FX } from '../core/Constants';
import { isoDepth, worldToScreen, type Vec2 } from '../core/Iso';
import { DAMAGE_COLORS, type DamageType } from '../core/types';

export type NumberKind = 'normal' | 'crit' | 'player' | 'heal' | 'dot';

const TINT: Record<DamageType, number> = {
  physical: 0xffd9a0,
  fire: 0xff7a30,
  cold: 0x9fd8ff,
  lightning: 0xfff27a,
  poison: 0x90e060,
};

/** Altura (px de pantalla) del centro del torso respecto a los pies. */
const TORSO_Y = -26;
const TEXT_POOL = 32;

/**
 * Efectos visuales con presupuesto fijo: textos reutilizados y emisores
 * compartidos. `quality` (0..1) reduce partículas en equipos modestos.
 */
export class FxManager {
  private readonly texts: Phaser.GameObjects.Text[] = [];
  private nextText = 0;
  private readonly sparks: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly shards: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly smoke: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly bolts: Phaser.GameObjects.Graphics;
  private boltTimer = 0;
  quality = 1;
  showNumbers = true;
  shakeEnabled = true;

  constructor(
    private readonly scene: Phaser.Scene,
    textResolution: number,
  ) {
    for (let i = 0; i < TEXT_POOL; i++) {
      this.texts.push(
        scene.add
          .text(0, 0, '', {
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#fff',
            stroke: '#120808',
            strokeThickness: 3,
            resolution: textResolution,
          })
          .setOrigin(0.5)
          .setDepth(DEPTH.OVERLAY)
          .setVisible(false),
      );
    }
    this.sparks = scene.add.particles(0, 0, 'fx_spark', {
      emitting: false,
      speed: { min: 40, max: 170 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.9 / ART_SCALE, end: 0 },
      lifespan: { min: 180, max: 420 },
      gravityY: 220,
      blendMode: Phaser.BlendModes.ADD,
      maxAliveParticles: 160,
    });
    this.sparks.setDepth(DEPTH.OVERLAY - 1);
    this.shards = scene.add.particles(0, 0, 'fx_shard', {
      emitting: false,
      speed: { min: 50, max: 150 },
      angle: { min: 200, max: 340 },
      rotate: { min: 0, max: 360 },
      scale: 1 / ART_SCALE,
      lifespan: 520,
      gravityY: 420,
      alpha: { start: 1, end: 0 },
      maxAliveParticles: 90,
    });
    this.shards.setDepth(DEPTH.OVERLAY - 2);
    this.smoke = scene.add.particles(0, 0, 'fx_glow', {
      emitting: false,
      speed: { min: 5, max: 30 },
      angle: { min: 240, max: 300 },
      scale: { start: 0.25 / ART_SCALE, end: 0.7 / ART_SCALE },
      alpha: { start: 0.55, end: 0 },
      lifespan: 600,
      blendMode: Phaser.BlendModes.ADD,
      maxAliveParticles: 60,
    });
    this.smoke.setDepth(DEPTH.OVERLAY - 3);
    this.bolts = scene.add.graphics().setDepth(DEPTH.OVERLAY - 1).setBlendMode(Phaser.BlendModes.ADD);
  }

  private count(n: number): number {
    return Math.max(1, Math.round(n * this.quality));
  }

  private takeText(): Phaser.GameObjects.Text {
    const t = this.texts[this.nextText];
    this.nextText = (this.nextText + 1) % this.texts.length;
    this.scene.tweens.killTweensOf(t);
    return t;
  }

  damageNumber(at: Vec2, amount: number, kind: NumberKind, type: DamageType = 'physical'): void {
    if (!this.showNumbers && kind !== 'player' && kind !== 'heal') return;
    const t = this.takeText();
    const s = worldToScreen(at.x, at.y);
    const color =
      kind === 'player' ? '#ff5a4a' : kind === 'heal' ? '#7aff8a' : kind === 'crit' ? '#ffb347' : DAMAGE_COLORS[type];
    const size = kind === 'crit' ? 18 : kind === 'dot' ? 10 : 13;
    const label = kind === 'heal' ? `+${Math.round(amount)}` : kind === 'crit' ? `${Math.round(amount)}!` : `${Math.round(amount)}`;
    t.setText(label)
      .setColor(color)
      .setFontSize(size)
      .setPosition(s.x + Phaser.Math.Between(-10, 10), s.y + TORSO_Y - 14)
      .setAlpha(kind === 'dot' ? 0.85 : 1)
      .setScale(kind === 'crit' ? 1.4 : 1)
      .setVisible(true);
    this.scene.tweens.add({
      targets: t,
      y: t.y - (kind === 'dot' ? 16 : 28),
      scale: 1,
      alpha: 0,
      duration: FX.DAMAGE_TEXT_MS,
      ease: 'Cubic.easeOut',
      onComplete: () => t.setVisible(false),
    });
  }

  /** Texto flotante (Esquivado, Bloqueado, ¡Congelado!, ¡Nivel!). */
  label(at: Vec2, text: string, color = '#e8dcc0', size = 12, rise = 30, durationMs = 900): void {
    const t = this.takeText();
    const s = worldToScreen(at.x, at.y);
    t.setText(text).setColor(color).setFontSize(size).setPosition(s.x, s.y + TORSO_Y - 30).setAlpha(1).setScale(1).setVisible(true);
    this.scene.tweens.add({
      targets: t,
      y: t.y - rise,
      alpha: 0,
      duration: durationMs,
      ease: 'Cubic.easeOut',
      onComplete: () => t.setVisible(false),
    });
  }

  impact(at: Vec2, type: DamageType, crit: boolean): void {
    const s = worldToScreen(at.x, at.y);
    this.sparks.setParticleTint(TINT[type]);
    this.sparks.explode(this.count(crit ? 14 : 6), s.x, s.y + TORSO_Y);
    if (crit) this.shake(0.004, 90);
  }

  puff(at: Vec2, type: DamageType): void {
    const s = worldToScreen(at.x, at.y);
    this.smoke.setParticleTint(TINT[type]);
    this.smoke.explode(this.count(2), s.x, s.y - 6);
  }

  explosion(at: Vec2, worldRadius: number, type: DamageType): void {
    const s = worldToScreen(at.x, at.y);
    const target = (worldRadius * 64) / 128;
    const img = this.scene.add
      .image(s.x, s.y, 'fx_ring')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(TINT[type])
      .setScale(0.1, 0.05)
      .setDepth(DEPTH.WORLD_BASE + isoDepth(at.x, at.y) - 60);
    this.scene.tweens.add({
      targets: img,
      scaleX: target,
      scaleY: target / 2,
      alpha: { from: 1, to: 0 },
      duration: 380,
      ease: 'Cubic.easeOut',
      onComplete: () => img.destroy(),
    });
    this.sparks.setParticleTint(TINT[type]);
    this.sparks.explode(this.count(10 + worldRadius * 4), s.x, s.y - 8);
    this.smoke.setParticleTint(TINT[type]);
    this.smoke.explode(this.count(3), s.x, s.y - 4);
  }

  /** Rayo quebrado entre dos puntos (dura unos instantes). */
  lightning(a: Vec2, b: Vec2): void {
    const sa = worldToScreen(a.x, a.y);
    const sb = worldToScreen(b.x, b.y);
    const g = this.bolts;
    for (const [w, c, al] of [[4, 0x8070ff, 0.5], [1.6, 0xffffe0, 1]] as const) {
      g.lineStyle(w, c, al);
      g.beginPath();
      g.moveTo(sa.x, sa.y + TORSO_Y);
      const steps = 6;
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        g.lineTo(sa.x + (sb.x - sa.x) * t + Phaser.Math.Between(-7, 7), sa.y + (sb.y - sa.y) * t + TORSO_Y + Phaser.Math.Between(-7, 7));
      }
      g.lineTo(sb.x, sb.y + TORSO_Y);
      g.strokePath();
    }
    this.boltTimer = 110;
  }

  /** Tajo en media luna orientado según el ángulo de mundo. */
  slash(at: Vec2, worldAngle: number, reach: number, tint = 0xffffff): void {
    const s = worldToScreen(at.x, at.y);
    const dir = worldToScreen(Math.cos(worldAngle), Math.sin(worldAngle));
    const screenAngle = Math.atan2(dir.y, dir.x);
    const img = this.scene.add
      .image(s.x, s.y + TORSO_Y * 0.6, 'fx_slash')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setRotation(screenAngle)
      .setTint(tint)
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

  /** Destello en espiral (torbellino). */
  whirl(at: Vec2, radius: number): void {
    for (let i = 0; i < 3; i++) this.slash(at, (i / 3) * Math.PI * 2 + Math.random(), radius);
  }

  sparksAt(at: Vec2, count: number, type: DamageType = 'physical'): void {
    const s = worldToScreen(at.x, at.y);
    this.sparks.setParticleTint(TINT[type]);
    this.sparks.explode(this.count(count), s.x, s.y + TORSO_Y);
  }

  shardsAt(at: Vec2, count: number): void {
    const s = worldToScreen(at.x, at.y);
    this.shards.explode(this.count(count), s.x, s.y + TORSO_Y);
  }

  shake(intensity: number, durationMs = 120): void {
    if (!this.shakeEnabled) return;
    this.scene.cameras.main.shake(durationMs, intensity);
  }

  update(dtMs: number): void {
    if (this.boltTimer > 0) {
      this.boltTimer -= dtMs;
      if (this.boltTimer <= 0) this.bolts.clear();
    }
  }
}
