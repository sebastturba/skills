import Phaser from 'phaser';
import { ART_SCALE, DEPTH, PLAYER } from '../core/Constants';
import { isoDepth, worldToScreen, type Vec2 } from '../core/Iso';
import type { CombatStats } from '../core/types';
import { CHAR_FEET_Y, CHAR_H } from '../assets/procedural';
import type { TileMap } from '../world/TileMap';

/**
 * Base de todo personaje: estado de simulación en coordenadas de mundo
 * + una vista (contenedor con sombra y cuerpo) proyectada en isométrico.
 */
export abstract class Actor {
  pos: Vec2;
  /** Ángulo de orientación en el mundo (radianes). */
  facing = Math.PI / 4;
  health: number;
  alive = true;
  /** Empuje recibido, en celdas/segundo; decae con el tiempo. */
  protected knock: Vec2 = { x: 0, y: 0 };
  protected flashTimer = 0;
  protected walkPhase = 0;
  protected movedThisFrame = 0;

  readonly view: Phaser.GameObjects.Container;
  protected readonly body: Phaser.GameObjects.Image;
  protected readonly shadow: Phaser.GameObjects.Image;

  constructor(
    protected readonly scene: Phaser.Scene,
    spawn: Vec2,
    public stats: CombatStats,
    readonly radius: number,
    texture: string,
  ) {
    this.pos = { ...spawn };
    this.health = stats.maxHealth;
    this.shadow = scene.add.image(0, 0, 'shadow').setScale(1 / ART_SCALE);
    this.body = scene.add
      .image(0, 0, texture)
      .setOrigin(0.5, CHAR_FEET_Y / CHAR_H)
      .setScale(1 / ART_SCALE);
    this.view = scene.add.container(0, 0, [this.shadow, this.body]);
    this.syncView();
  }

  get maxHealth(): number {
    return this.stats.maxHealth;
  }

  /** Desplaza al actor respetando colisiones con el mapa. */
  protected moveBy(map: TileMap, dx: number, dy: number): void {
    const before = this.pos;
    this.pos = map.move(this.pos, this.radius, dx, dy);
    this.movedThisFrame += Math.hypot(this.pos.x - before.x, this.pos.y - before.y);
  }

  applyKnockback(dirX: number, dirY: number, strength: number): void {
    this.knock.x += dirX * strength * 6;
    this.knock.y += dirY * strength * 6;
  }

  protected updateKnockback(map: TileMap, dt: number): void {
    if (Math.abs(this.knock.x) + Math.abs(this.knock.y) < 0.01) return;
    this.moveBy(map, this.knock.x * dt, this.knock.y * dt);
    const decay = Math.exp(-dt * 12);
    this.knock.x *= decay;
    this.knock.y *= decay;
  }

  flash(): void {
    this.flashTimer = PLAYER.HIT_FLASH_MS;
    this.body.setTintFill(0xffffff);
  }

  protected updateFlash(dtMs: number): void {
    if (this.flashTimer <= 0) return;
    this.flashTimer -= dtMs;
    if (this.flashTimer <= 0) this.body.clearTint();
  }

  /** Dirección de la orientación proyectada en pantalla. */
  protected screenFacing(): Vec2 {
    return worldToScreen(Math.cos(this.facing), Math.sin(this.facing));
  }

  /** Proyecta posición, profundidad, giro y balanceo al caminar. */
  syncView(): void {
    const s = worldToScreen(this.pos.x, this.pos.y);
    this.view.setPosition(s.x, s.y);
    this.view.setDepth(DEPTH.WORLD_BASE + isoDepth(this.pos.x, this.pos.y));
    this.body.setFlipX(this.screenFacing().x < 0);

    if (this.movedThisFrame > 0) {
      this.walkPhase += this.movedThisFrame * 9;
      const bob = Math.abs(Math.sin(this.walkPhase));
      this.body.y = -bob * 2.2;
      this.body.scaleY = (1 - bob * 0.03) / ART_SCALE;
    } else {
      // Respiración en reposo.
      this.body.y *= 0.8;
      this.body.scaleY = 1 / ART_SCALE;
    }
    this.movedThisFrame = 0;
  }

  destroy(): void {
    this.view.destroy();
  }
}
