import Phaser from 'phaser';
import { ENEMY } from '../core/Constants';
import { EventBus, Events } from '../core/EventBus';
import { distance, type Vec2 } from '../core/Iso';
import type { Rng } from '../core/Rng';
import type { EnemyDefinition } from '../core/types';
import { Actor } from '../characters/Actor';
import type { Combatant } from '../combat/Combatant';
import type { CombatSystem } from '../combat/CombatSystem';
import type { FxManager } from '../fx/FxManager';
import type { TileMap } from '../world/TileMap';
import { createBrain, stagger, stepBrain, type Brain } from './EnemyBrain';

export interface EnemyWorld {
  map: TileMap;
  rng: Rng;
  combat: CombatSystem;
  fx: FxManager;
  player: Combatant;
}

const SPAWN_MS = 650;
/** Altura de la barra de vida sobre los pies, en px de pantalla. */
const BAR_Y = -64;
/** Margen extra de alcance del golpe: el jugador no esquiva por milímetros. */
const STRIKE_SLACK = 0.35;
/** Arco del golpe enemigo (grados). */
const STRIKE_ARC = 150;

let nextId = 1;

export class Enemy extends Actor implements Combatant {
  readonly id = nextId++;
  readonly brain: Brain;
  /** Lista para retirar de la escena (cadáver ya desvanecido). */
  removable = false;
  private spawnTimer = SPAWN_MS;
  private readonly bar: Phaser.GameObjects.Graphics;

  constructor(
    scene: Phaser.Scene,
    spawn: Vec2,
    readonly def: EnemyDefinition,
    /** Multiplicador de dificultad de la oleada. */
    readonly level: number,
    private readonly fx: FxManager,
    hunting = false,
  ) {
    const scale = 1 + (level - 1) * 0.15;
    super(
      scene,
      spawn,
      {
        maxHealth: Math.round(def.maxHealth * scale),
        armor: def.armor,
        resistances: def.resistances,
        critChance: 0.05,
        critMultiplier: 1.5,
        moveSpeed: def.moveSpeed,
      },
      def.radius,
      def.texture,
    );
    this.brain = createBrain(hunting);
    this.bar = scene.add.graphics();
    this.bar.setVisible(false);
    this.view.add(this.bar);
    // Emerge del suelo.
    this.body.setAlpha(0);
    this.body.y = 18;
    scene.tweens.add({ targets: this.body, alpha: 1, duration: SPAWN_MS, ease: 'Quad.easeOut' });
  }

  update(dtMs: number, world: EnemyWorld): void {
    if (!this.alive) return;
    const dt = dtMs / 1000;
    this.updateFlash(dtMs);
    this.updateKnockback(world.map, dt);

    if (this.spawnTimer > 0) {
      this.spawnTimer -= dtMs;
      this.body.y = Math.max(0, (this.spawnTimer / SPAWN_MS) * 18);
      return;
    }

    const player = world.player;
    const dist = distance(this.pos, player.pos);
    const out = stepBrain(this.brain, this.def, {
      distToPlayer: dist,
      canSeePlayer: dist < this.def.aggroRange * 1.7 && world.map.lineOfSight(this.pos, player.pos),
      playerAlive: player.alive,
      dtMs,
      random: () => world.rng.next(),
    });

    if (out.facePlayer) this.facing = Math.atan2(player.pos.y - this.pos.y, player.pos.x - this.pos.x);

    if (out.move === 'toPlayer') {
      const d = dist || 1;
      const sp = this.stats.moveSpeed * dt;
      this.moveBy(world.map, ((player.pos.x - this.pos.x) / d) * sp, ((player.pos.y - this.pos.y) / d) * sp);
    } else if (out.move === 'wander') {
      const sp = this.stats.moveSpeed * 0.35 * dt;
      this.facing = this.brain.wanderAngle;
      this.moveBy(world.map, Math.cos(this.facing) * sp, Math.sin(this.facing) * sp);
    }

    // Aviso del golpe: se tiñe de rojo y se echa hacia atrás.
    if (this.brain.state === 'windup' && this.flashTimer <= 0) {
      const t = 1 - this.brain.timer / this.def.attackWindupMs;
      this.body.setTint(Phaser.Display.Color.GetColor(255, Math.round(255 - t * 150), Math.round(255 - t * 150)));
      this.body.angle = (this.screenFacing().x >= 0 ? -1 : 1) * t * 10;
    } else if (this.flashTimer <= 0) {
      this.body.clearTint();
      this.body.angle *= 0.7;
    }

    if (out.strike) this.strike(world, dist);
  }

  private strike(world: EnemyWorld, dist: number): void {
    this.body.angle = (this.screenFacing().x >= 0 ? 1 : -1) * 14;
    world.fx.slash(this.pos, this.facing, this.def.attackRange);
    const player = world.player;
    if (!player.alive || dist > this.def.attackRange + STRIKE_SLACK) return;
    const dx = player.pos.x - this.pos.x;
    const dy = player.pos.y - this.pos.y;
    let diff = Math.atan2(dy, dx) - this.facing;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    if (Math.abs(diff) > Phaser.Math.DegToRad(STRIKE_ARC) / 2) return;
    world.combat.strike(
      {
        origin: this.pos,
        damage: { ...this.def.damage, min: this.def.damage.min * this.levelScale(), max: this.def.damage.max * this.levelScale() },
        roll: { multiplier: 1, critChance: this.stats.critChance, critMultiplier: this.stats.critMultiplier },
        knockback: 0.25,
      },
      player,
    );
  }

  private levelScale(): number {
    return 1 + (this.level - 1) * 0.1;
  }

  takeHit(amount: number, crit: boolean, from: Vec2, knockback: number): void {
    if (!this.alive) return;
    this.health = Math.max(0, this.health - amount);
    this.flash();
    // Críticos y empujones fuertes (habilidades) cortan la preparación del golpe.
    stagger(this.brain, crit || knockback >= 1);
    const dx = this.pos.x - from.x;
    const dy = this.pos.y - from.y;
    const d = Math.hypot(dx, dy) || 1;
    this.applyKnockback(dx / d, dy / d, knockback);
    this.drawBar();
    // Los números se muestran aquí para que cualquier fuente de daño los tenga.
    this.fx.damageNumber(this.pos, amount, crit ? 'crit' : 'normal');
    if (this.health <= 0) this.die();
  }

  private drawBar(): void {
    const w = ENEMY.HEALTHBAR_W;
    const h = ENEMY.HEALTHBAR_H;
    const frac = this.health / this.maxHealth;
    this.bar.clear();
    this.bar.fillStyle(0x000000, 0.75);
    this.bar.fillRect(-w / 2 - 1, BAR_Y - 1, w + 2, h + 2);
    this.bar.fillStyle(0x5a0a0a, 1);
    this.bar.fillRect(-w / 2, BAR_Y, w, h);
    this.bar.fillStyle(0xd6312b, 1);
    this.bar.fillRect(-w / 2, BAR_Y, w * frac, h);
    this.bar.setVisible(this.alive);
  }

  private die(): void {
    this.alive = false;
    this.brain.state = 'dead';
    this.bar.setVisible(false);
    this.body.setTint(0x777777);
    this.fx.shardsAt(this.pos, 10);
    EventBus.emit(Events.ENEMY_KILLED, { id: this.def.id, xp: this.def.xp, pos: { ...this.pos } });
    const side = this.screenFacing().x >= 0 ? -1 : 1;
    this.scene.tweens.add({
      targets: this.body,
      angle: side * 85,
      y: 6,
      duration: 260,
      ease: 'Quad.easeIn',
    });
    this.scene.tweens.add({
      targets: this.view,
      alpha: 0,
      delay: ENEMY.CORPSE_FADE_MS - 300,
      duration: 300,
      onComplete: () => {
        this.removable = true;
      },
    });
  }
}
