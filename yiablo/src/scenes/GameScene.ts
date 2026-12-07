import Phaser from 'phaser';
import { ENEMY, SIM, VIEW } from '../core/Constants';
import { EventBus, Events } from '../core/EventBus';
import { GameState } from '../core/GameState';
import { screenDirToWorldDir } from '../core/Iso';
import { Rng } from '../core/Rng';
import { SERVICES_KEY, type Services } from '../core/Services';
import { mergeMove, type InputState } from '../input/InputState';
import { Player, type PlayerCommands } from '../characters/Player';
import { Enemy, type EnemyWorld } from '../enemies/Enemy';
import { pickSpawnPoints, WaveSpawner } from '../enemies/WaveSpawner';
import { CombatSystem } from '../combat/CombatSystem';
import { FxManager } from '../fx/FxManager';
import { CLASSES } from '../data/classes';
import { ENEMIES } from '../data/enemies';
import { generateArena, type ArenaLayout } from '../world/ArenaGenerator';
import { DungeonView } from '../world/DungeonView';

/**
 * Escena principal. Orquesta los sistemas en un orden fijo cada frame:
 * entrada → jugador → enemigos → separación → oleadas → vista → interfaz.
 */
export class GameScene extends Phaser.Scene {
  private services!: Services;
  private rng!: Rng;
  private layout!: ArenaLayout;
  private dungeon!: DungeonView;
  private fx!: FxManager;
  private combat!: CombatSystem;
  private player!: Player;
  private enemies: Enemy[] = [];
  private spawner!: WaveSpawner;
  private enemyWorld!: EnemyWorld;

  constructor() {
    super('Game');
  }

  create(): void {
    this.services = this.registry.get(SERVICES_KEY) as Services;
    const seed = (Math.random() * 0xffffffff) >>> 0;
    GameState.reset(seed);
    this.rng = new Rng(seed);
    this.layout = generateArena(seed);
    this.enemies = [];

    this.dungeon = new DungeonView(this, this.layout);
    this.fx = new FxManager(this, Math.ceil(this.services.dpr * 1.5));
    this.combat = new CombatSystem(this.rng, this.fx);

    const warrior = CLASSES.warrior;
    if (!warrior) throw new Error('Falta la definición del Guerrero');
    this.player = new Player(this, this.layout.playerSpawn, warrior, this.fx);
    this.spawner = new WaveSpawner();
    this.enemyWorld = { map: this.layout.map, rng: this.rng, combat: this.combat, fx: this.fx, player: this.player };

    const cam = this.cameras.main;
    cam.setBackgroundColor('#050305');
    cam.startFollow(this.player.view, false, 0.14, 0.14);
    this.applyZoom();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.applyZoom, this);

    EventBus.on(Events.ENEMY_KILLED, this.onEnemyKilled, this);
    EventBus.on(Events.GAME_RESTART, this.onRestart, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);

    this.services.hud.resetRun();
    EventBus.emit(Events.PLAYER_HEALTH, { current: this.player.health, max: this.player.maxHealth });
    EventBus.emit(Events.PLAYER_RESOURCE, { current: 0, max: warrior.resourceMax });
    EventBus.emit(Events.GAME_READY);
  }

  /** Zoom para ver una altura fija del mundo en cualquier pantalla. */
  private applyZoom(): void {
    const cssHeight = this.scale.height / this.services.dpr;
    const zoom = Phaser.Math.Clamp(cssHeight / VIEW.DESIGN_HEIGHT, VIEW.MIN_ZOOM, VIEW.MAX_ZOOM);
    this.cameras.main.setZoom(zoom * this.services.dpr);
  }

  private readCommands(): PlayerCommands {
    const { touch, keyboard } = this.services;
    const t = touch.state;
    const k = keyboard.state;
    const move = mergeMove({ x: t.moveX, y: t.moveY }, { x: k.moveX, y: k.moveY });
    const amount = Math.min(1, Math.hypot(move.x, move.y));
    const cmd: PlayerCommands = {
      move: screenDirToWorldDir(move.x, move.y),
      moveAmount: amount,
      attack: t.attackHeld || k.attackHeld,
      dodge: t.dodgePressed || k.dodgePressed,
      skills: t.skillPressed.map((p, i) => p || k.skillPressed[i]),
    };
    consume(t);
    consume(k);
    return cmd;
  }

  update(time: number, delta: number): void {
    const dt = Math.min(delta, SIM.MAX_DELTA_MS);
    const world = { map: this.layout.map, combat: this.combat, fx: this.fx, enemies: this.enemies };

    this.player.update(dt, this.readCommands(), world);
    for (const e of this.enemies) e.update(dt, this.enemyWorld);
    this.separate();

    // Retirar cadáveres desvanecidos.
    if (this.enemies.some((e) => e.removable)) {
      this.enemies = this.enemies.filter((e) => {
        if (!e.removable) return true;
        e.destroy();
        return false;
      });
    }

    const alive = this.enemies.reduce((n, e) => n + (e.alive ? 1 : 0), 0);
    if (this.player.alive) {
      const toSpawn = this.spawner.update(dt, alive);
      if (toSpawn > 0) this.spawnWave(toSpawn);
    }

    this.player.syncView();
    for (const e of this.enemies) e.syncView();
    this.dungeon.updateLights(time, this.player.pos);
    this.dungeon.updateOcclusion(this.player.pos);

    const touch = this.services.touch;
    touch.setCooldowns(this.player.cooldownFractions());
    this.player.skillDefs.forEach((def, i) => {
      if (def) touch.setAffordable(i, this.player.resource >= def.cost);
    });
  }

  private spawnWave(count: number): void {
    GameState.wave = this.spawner.wave;
    const points = pickSpawnPoints(this.rng, this.layout.floorCells, this.player.pos, count);
    for (const p of points) {
      this.enemies.push(new Enemy(this, p, ENEMIES.skeleton, this.spawner.wave, this.fx, true));
    }
    EventBus.emit(Events.WAVE_STARTED, this.spawner.wave);
  }

  /** Empuja a los enemigos para que no se amontonen ni atraviesen al jugador. */
  private separate(): void {
    const map = this.layout.map;
    const list = this.enemies;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (!b.alive) continue;
        const dx = b.pos.x - a.pos.x;
        const dy = b.pos.y - a.pos.y;
        const d = Math.hypot(dx, dy);
        if (d >= ENEMY.SEPARATION || d < 1e-5) continue;
        const push = (ENEMY.SEPARATION - d) / 2;
        a.pos = map.move(a.pos, a.radius, (-dx / d) * push, (-dy / d) * push);
        b.pos = map.move(b.pos, b.radius, (dx / d) * push, (dy / d) * push);
      }
      const p = this.player;
      const dx = a.pos.x - p.pos.x;
      const dy = a.pos.y - p.pos.y;
      const d = Math.hypot(dx, dy);
      const min = a.radius + p.radius;
      if (d < min && d > 1e-5 && !p.isDodging) {
        a.pos = map.move(a.pos, a.radius, (dx / d) * (min - d), (dy / d) * (min - d));
      }
    }
  }

  private onEnemyKilled(payload: { xp: number }): void {
    GameState.kills++;
    GameState.xp += payload.xp;
  }

  private onRestart(): void {
    this.scene.restart();
  }

  private cleanup(): void {
    EventBus.off(Events.ENEMY_KILLED, this.onEnemyKilled, this);
    EventBus.off(Events.GAME_RESTART, this.onRestart, this);
    this.scale.off(Phaser.Scale.Events.RESIZE, this.applyZoom, this);
    for (const e of this.enemies) e.destroy();
    this.enemies = [];
  }

  /** Estado legible para pruebas automáticas y depuración. */
  debugSnapshot() {
    return {
      seed: GameState.seed,
      wave: GameState.wave,
      kills: GameState.kills,
      player: {
        x: this.player.pos.x,
        y: this.player.pos.y,
        health: this.player.health,
        resource: this.player.resource,
        alive: this.player.alive,
        facing: this.player.facing,
        ...this.player.debugCounters,
      },
      enemies: this.enemies.filter((e) => e.alive).map((e) => ({ x: e.pos.x, y: e.pos.y, health: e.health, state: e.brain.state })),
      fps: Math.round(this.game.loop.actualFps),
    };
  }
}

function consume(s: InputState): void {
  s.dodgePressed = false;
  s.skillPressed.fill(false);
}
