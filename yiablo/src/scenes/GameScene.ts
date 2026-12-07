import Phaser from 'phaser';
import { ENEMY, SIM, VIEW } from '../core/Constants';
import { EventBus, Events } from '../core/EventBus';
import { distance, screenDirToWorldDir, type Vec2 } from '../core/Iso';
import { Rng } from '../core/Rng';
import { SERVICES_KEY, type Services } from '../core/Services';
import { Session, type LevelRequest } from '../core/Session';
import { buildSheet } from '../assets/procedural/rig/Sheet';
import { Boss } from '../bosses/Boss';
import { Player, type PlayerCommands } from '../characters/Player';
import { grantXp, monsterXp, xpToNext } from '../classes/Progression';
import { CombatSystem } from '../combat/CombatSystem';
import { GroundEffects } from '../combat/GroundEffects';
import { ProjectileSystem } from '../combat/Projectiles';
import type { Combatant } from '../combat/Combatant';
import { BOSSES, ENEMIES } from '../data/enemies';
import { LOOKS } from '../data/looks';
import { ZONES } from '../data/zones';
import { roomAt } from '../dungeons/DungeonGenerator';
import { Enemy, type EnemyContext, type EnemyKilledPayload } from '../enemies/Enemy';
import { FxManager } from '../fx/FxManager';
import { mergeMove, type InputState } from '../input/InputState';
import { addItem } from '../inventory/Inventory';
import { generateItem } from '../items/generator';
import { RARITY_INFO, type Item } from '../items/types';
import { GroundLoot } from '../loot/GroundLoot';
import { bossDrops, chestDrops, monsterDrops, type Drop, type LootContext } from '../loot/LootTables';
import { questEvent, syncQuests, type QuestEvent } from '../quests/QuestSystem';
import type { QuestDef } from '../quests/QuestData';
import type { StatBlock } from '../stats/StatBlock';
import { FlowField } from '../world/FlowField';
import type { GameWorld } from '../world/GameWorld';
import { Interactable } from '../world/Interactables';
import { buildLevel, rollPack, type BuiltLevel, type PackMember } from '../world/Level';

/** Distancia a la que un grupo de monstruos aparece. */
const ACTIVATE_RANGE = 13;
/** Más allá, los monstruos inactivos ni se simulan ni se dibujan. */
const SLEEP_RANGE = 24;
const INTERACT_RANGE = 1.7;
const INPUT_BUFFER_MS = 260;
const LOOTER_ESCAPE_MS = 16000;

const SHRINES: Record<string, { name: string; stats: StatBlock }> = {
  furia: { name: 'Santuario de Furia: +35 % de daño', stats: { damage: 0.35 } },
  celeridad: { name: 'Santuario de Celeridad: más velocidad', stats: { attackSpeed: 0.25, moveSpeed: 0.2 } },
  proteccion: { name: 'Santuario de Protección: armadura y resistencias', stats: { armorPct: 0.5, resAll: 0.2 } },
  sabiduria: { name: 'Santuario de Sabiduría: +50 % de experiencia', stats: { xpGain: 0.5, cdr: 0.2 } },
  fortuna: { name: 'Santuario de Fortuna: más botín', stats: { magicFind: 0.75, goldFind: 1 } },
};
const SHRINE_MS = 45000;

interface AmbushState {
  room: BuiltLevel['events'][number]['room'];
  state: 'idle' | 'active' | 'done';
  wave: number;
  alive: Enemy[];
}

/**
 * Escena de juego. Orden fijo por frame:
 * entrada → jugador → monstruos → proyectiles/suelo → separación →
 * botín → interacción → eventos → vista → interfaz.
 */
export class GameScene extends Phaser.Scene {
  private services!: Services;
  private rng!: Rng;
  private level!: BuiltLevel;
  private fx!: FxManager;
  private world!: GameWorld;
  player!: Player;
  enemies: Enemy[] = [];
  private boss: Boss | null = null;
  private loot!: GroundLoot;
  private ctx!: EnemyContext;
  private skillBuffer = [0, 0, 0, 0];
  private hudTimer = 0;
  private explored!: Uint8Array;
  private ambushes: AmbushState[] = [];
  private cursed: { chest: Interactable; alive: Enemy[] } | null = null;
  private looter: { enemy: Enemy; timer: number } | null = null;
  private dead = false;
  private nearest: Interactable | Item | null = null;
  private bossPortal = false;

  constructor() {
    super('Game');
  }

  get hero() {
    return Session.hero!;
  }

  create(): void {
    this.services = this.registry.get(SERVICES_KEY) as Services;
    const req = Session.level;
    const seed = req.kind === 'dungeon' ? req.seed : 7331;
    this.rng = new Rng(seed ^ 0x51ed);
    this.enemies = [];
    this.boss = null;
    this.ambushes = [];
    this.cursed = null;
    this.looter = null;
    this.dead = false;
    this.bossPortal = false;
    this.skillBuffer = [0, 0, 0, 0];
    const quality = Session.settings.quality;
    const textRes = Math.ceil(this.services.dpr * 1.5);

    this.level = buildLevel(this, req, this.hero.level, quality, textRes);
    this.fx = new FxManager(this, textRes);
    this.fx.quality = quality >= 2 ? 1 : quality === 1 ? 0.6 : 0.35;
    this.fx.showNumbers = Session.settings.damageNumbers;
    this.fx.shakeEnabled = Session.settings.screenShake;
    const combat = new CombatSystem(this.rng, this.fx);
    const flow = new FlowField(this.level.layout.map, 10 * 45);
    const world: GameWorld = {
      scene: this,
      map: this.level.layout.map,
      rng: this.rng,
      fx: this.fx,
      combat,
      projectiles: new ProjectileSystem(() => this.world),
      ground: new GroundEffects(() => this.world),
      flow,
      heroes: () => (this.player ? [this.player] : []),
      foes: () => this.enemies,
      time: 0,
    };
    this.world = world;
    this.loot = new GroundLoot(this, textRes);
    this.loot.autoPickupItems = Session.settings.autoPickup;
    this.player = new Player(this, this.fx, this.level.spawn, this.hero);
    this.ctx = {
      summon: (minion, count, near, owner) => this.summon(minion, count, near, owner),
      alert: (from) => this.alert(from),
    };
    this.explored = new Uint8Array(this.level.layout.map.width * this.level.layout.map.height);
    for (const e of this.level.events) if (e.kind === 'ambush') this.ambushes.push({ room: e.room, state: 'idle', wave: 0, alive: [] });

    const cam = this.cameras.main;
    cam.setBackgroundColor(this.level.fog);
    cam.startFollow(this.player.view, false, 0.14, 0.14);
    cam.setRoundPixels(false);
    this.applyZoom();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.applyZoom, this);

    EventBus.on(Events.ENEMY_KILLED, this.onEnemyKilled, this);
    EventBus.on(Events.PLAYER_DIED, this.onPlayerDied, this);
    EventBus.on(Events.BOSS_DEFEATED, this.onBossDefeated, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);

    syncQuests(this.hero);
    const ui = this.services.ui;
    ui.attachScene({
      heroChanged: () => this.heroChanged(),
      travel: (r) => this.travel(r),
      respawn: () => this.travel({ kind: 'camp' }),
      dropItem: (item) => this.dropFromInventory(item),
      usePotion: () => this.player.usePotion(),
      currentLevel: () => this.level,
      quit: () => this.quitToTitle(),
    });
    ui.enterLevel(this.level, this.hero);
    ui.minimap.setLevel(this.level.layout.map, this.explored);
    this.services.audio.music(this.level.kind === 'camp' ? 'camp' : (this.level.zone?.theme ?? 'crypt'));
    this.player.emitBars(true);
    this.pushHud(true);
    EventBus.emit(Events.ZONE_ENTERED, { name: this.level.name, kind: this.level.kind });
    EventBus.emit(Events.GAME_READY);
  }

  /** Zoom para ver una altura fija del mundo en cualquier pantalla. */
  private applyZoom(): void {
    const cssHeight = this.scale.height / this.services.dpr;
    const zoom = Phaser.Math.Clamp(cssHeight / VIEW.DESIGN_HEIGHT, VIEW.MIN_ZOOM, VIEW.MAX_ZOOM);
    this.cameras.main.setZoom(zoom * this.services.dpr);
  }

  // ------------------------------------------------------------------ entrada
  private readCommands(dt: number): PlayerCommands {
    const t = this.services.ui.touch.state;
    const k = this.services.keyboard.state;
    const move = mergeMove({ x: t.moveX, y: t.moveY }, { x: k.moveX, y: k.moveY });
    const amount = Math.min(1, Math.hypot(move.x, move.y));
    for (let i = 0; i < 4; i++) {
      if (t.skillPressed[i] || k.skillPressed[i]) this.skillBuffer[i] = INPUT_BUFFER_MS;
      else this.skillBuffer[i] = Math.max(0, this.skillBuffer[i] - dt);
    }
    const cmd: PlayerCommands = {
      move: screenDirToWorldDir(move.x, move.y),
      moveAmount: amount,
      attack: t.attackHeld || k.attackHeld,
      dodge: t.dodgePressed || k.dodgePressed,
      skills: this.skillBuffer.map((b) => b > 0),
      potion: t.potionPressed || k.potionPressed,
    };
    if (t.interactPressed || k.interactPressed) this.interact();
    consume(t);
    consume(k);
    return cmd;
  }

  // ------------------------------------------------------------------ bucle
  update(time: number, delta: number): void {
    const dt = Math.min(delta, SIM.MAX_DELTA_MS);
    const ui = this.services.ui;
    if (ui.isPaused()) {
      consume(ui.touch.state);
      consume(this.services.keyboard.state);
      return;
    }
    Session.tick(dt);
    this.world.time += dt;
    const p = this.player;

    const casts = p.debug.casts;
    p.update(dt, this.readCommands(dt), this.world);
    if (p.debug.casts !== casts) this.skillBuffer.fill(0);
    if (p.alive) this.world.flow.update(p.pos);

    this.activatePacks();
    for (const e of this.enemies) {
      const d = distance(e.pos, p.pos);
      const asleep = d > SLEEP_RANGE && e.brain.state === 'idle';
      e.view.setVisible(d < SLEEP_RANGE + 2);
      if (!asleep) e.update(dt, this.world, this.ctx);
    }
    this.world.projectiles.update(dt);
    this.world.ground.update(dt);
    this.separate();

    this.loot.update(dt, p.pos, {
      gold: (n) => this.addGold(n),
      globe: () => {
        p.heal(p.maxLife * 0.2);
        this.services.audio.sfx('globe');
      },
      potion: () => {
        const ok = p.addPotion();
        if (ok) this.fx.label(p.pos, '+1 poción', '#ff9090', 10, 20, 700);
        return ok;
      },
      item: (item) => this.pickUp(item),
      resource: (id, n) => this.gatherResource(id, n),
    });

    this.updateEvents(dt);
    this.removeDead();

    for (const it of this.level.interactables) it.update(dt);
    p.syncView();
    for (const e of this.enemies) if (e.view.visible) e.syncView();
    this.level.view.update(time, p.pos, this.cameras.main);
    this.fx.update(dt);

    this.hudTimer -= dt;
    if (this.hudTimer <= 0) {
      this.hudTimer = 100;
      this.pushHud(false);
    }
  }

  private pushHud(force: boolean): void {
    const ui = this.services.ui;
    const p = this.player;
    ui.touch.setSlots(
      [0, 1, 2, 3].map((i) => p.slotState(i)),
      p.dodgeFraction(),
      p.potionFraction(),
      this.hero.potions,
    );
    // Objeto o elemento interactivo más cercano.
    this.nearest = this.findNearest();
    const label = !this.nearest ? null : this.nearest instanceof Interactable ? this.nearest.label : `Recoger ${this.nearest.name}`;
    ui.touch.setInteract(label);
    // Minimapa.
    this.reveal(p.pos);
    const markers: Array<{ pos: Vec2; kind: string }> = [];
    for (const it of this.level.interactables) if (it.active) markers.push({ pos: it.pos, kind: it.kind });
    if (this.level.boss && (this.explored[Math.floor(this.level.boss.pos.y) * this.level.layout.map.width + Math.floor(this.level.boss.pos.x)] || force)) {
      markers.push({ pos: this.level.boss.pos, kind: 'boss' });
    }
    for (const e of this.enemies) if (e.alive && (e.isElite || e.isBoss) && distance(e.pos, p.pos) < 16) markers.push({ pos: e.pos, kind: e.isBoss ? 'boss' : 'elite' });
    ui.minimap.draw(p.pos, markers);
  }

  private reveal(pos: Vec2): void {
    const map = this.level.layout.map;
    const R = 9;
    const cx = Math.floor(pos.x);
    const cy = Math.floor(pos.y);
    for (let y = cy - R; y <= cy + R; y++) {
      for (let x = cx - R; x <= cx + R; x++) {
        if (!map.inBounds(x, y) || (x - cx) ** 2 + (y - cy) ** 2 > R * R) continue;
        this.explored[y * map.width + x] = 1;
      }
    }
  }

  // ------------------------------------------------------------------ monstruos
  private ensureSheet(look: string): void {
    if (this.textures.exists(look)) return;
    const l = LOOKS[look];
    buildSheet(this, look, l.spec, l.scale ?? 1);
  }

  spawnEnemy(defId: string, pos: Vec2, m: Omit<PackMember, 'def'>, hunting = false): Enemy {
    const def = ENEMIES[defId];
    this.ensureSheet(def.look);
    const e = new Enemy(this, this.fx, pos, def, {
      level: this.level.monsterLevel,
      rank: m.rank,
      tier: this.level.tier,
      affixes: m.affixes,
      name: m.name,
      hunting,
    }, () => this.rng.next());
    this.enemies.push(e);
    return e;
  }

  private spawnPack(members: PackMember[], center: Vec2, hunting = false): Enemy[] {
    const out: Enemy[] = [];
    members.forEach((m, i) => {
      const a = (i / members.length) * Math.PI * 2 + this.rng.range(0, 0.6);
      const r = i === 0 ? 0 : this.rng.range(0.8, 1.8);
      let pos = { x: center.x + Math.cos(a) * r, y: center.y + Math.sin(a) * r };
      if (this.world.map.circleBlocked(pos.x, pos.y, 0.35)) pos = { ...center };
      out.push(this.spawnEnemy(m.def, pos, m, hunting));
    });
    return out;
  }

  private activatePacks(): void {
    const p = this.player.pos;
    for (const pack of this.level.packs) {
      if (pack.activated || distance(pack.pos, p) > ACTIVATE_RANGE) continue;
      pack.activated = true;
      const spawned = this.spawnPack(pack.members, pack.pos, pack.hunting);
      const looter = spawned.find((e) => e.def.id === 'looter');
      if (looter) {
        this.looter = { enemy: looter, timer: LOOTER_ESCAPE_MS };
        this.services.ui.hud.toast('¡Un Saqueador Furtivo! Atrápalo antes de que escape', 'event');
      }
    }
    const b = this.level.boss;
    if (b && !this.boss && distance(b.pos, p) < 11) {
      const def = BOSSES[b.id];
      this.ensureSheet(def.look);
      this.boss = new Boss(this, this.fx, b.pos, def, { level: this.level.monsterLevel + 2, tier: this.level.tier }, () => this.rng.next());
      this.enemies.push(this.boss);
    }
  }

  private summon(minion: string, count: number, near: Vec2, owner: Enemy): void {
    const def = ENEMIES[minion];
    if (!def) return;
    for (let i = 0; i < count; i++) {
      const a = this.rng.range(0, Math.PI * 2);
      const pos = { x: near.x + Math.cos(a) * 1.6, y: near.y + Math.sin(a) * 1.6 };
      if (this.world.map.circleBlocked(pos.x, pos.y, 0.35)) continue;
      const e = this.spawnEnemy(minion, pos, { rank: 'minion' }, true);
      e.owner = owner;
      owner.minionsAlive++;
    }
  }

  private alert(from: Enemy): void {
    for (const e of this.enemies) {
      if (e !== from && e.alive && e.brain.state === 'idle' && distance(e.pos, from.pos) < 6) e.brain.state = 'chase';
    }
  }

  /** Empuja a los monstruos para que no se amontonen ni atraviesen al jugador. */
  private separate(): void {
    const map = this.world.map;
    const list = this.enemies;
    const p = this.player;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (!a.alive || !a.view.visible) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (!b.alive) continue;
        const dx = b.pos.x - a.pos.x;
        const dy = b.pos.y - a.pos.y;
        const min = Math.max(ENEMY.SEPARATION, a.radius + b.radius);
        if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
        const d = Math.hypot(dx, dy);
        if (d >= min) continue;
        if (d < 1e-5) {
          // Superpuestos exactamente: separa en una dirección fija.
          b.pos = map.move(b.pos, b.radius, 0.05, 0.03);
          continue;
        }
        const push = (min - d) / 2;
        const wa = a.isBoss ? 0.1 : 1;
        const wb = b.isBoss ? 0.1 : 1;
        a.pos = map.move(a.pos, a.radius, (-dx / d) * push * wa, (-dy / d) * push * wa);
        b.pos = map.move(b.pos, b.radius, (dx / d) * push * wb, (dy / d) * push * wb);
      }
      if (p.isGhost || !p.alive) continue;
      const dx = a.pos.x - p.pos.x;
      const dy = a.pos.y - p.pos.y;
      const d = Math.hypot(dx, dy);
      const min = a.radius + p.radius;
      if (d <= 1e-5) a.pos = map.move(a.pos, a.radius, 0.05, 0.03);
      else if (d < min) {
        if (a.isBoss) p.pos = map.move(p.pos, p.radius, (-dx / d) * (min - d), (-dy / d) * (min - d));
        else a.pos = map.move(a.pos, a.radius, (dx / d) * (min - d), (dy / d) * (min - d));
      }
    }
  }

  private removeDead(): void {
    if (!this.enemies.some((e) => e.removable)) return;
    this.enemies = this.enemies.filter((e) => {
      if (!e.removable) return true;
      e.destroy();
      return false;
    });
  }

  // ------------------------------------------------------------------ recompensas
  private lootCtx(level: number, bonus = 0): LootContext {
    const tier = this.level.tier;
    return {
      level,
      classId: this.hero.classId,
      magicFind: this.player.stats.magicFind + tier.magicFind,
      goldFind: this.player.stats.goldFind,
      lootBonus: bonus,
    };
  }

  private spill(at: Vec2, drops: Drop[]): void {
    for (const d of drops) this.loot.drop(at, d, this.rng, this.world.map);
    if (drops.some((d) => d.kind === 'item' && (d.item.rarity === 'legendary' || d.item.rarity === 'unique'))) {
      this.services.audio.sfx('legendary');
    }
  }

  private onEnemyKilled({ enemy }: EnemyKilledPayload): void {
    const hero = this.hero;
    hero.stats.kills++;
    const tier = this.level.tier;
    const xp = monsterXp(enemy.xpValue, enemy.level, hero.level) * tier.xp * (1 + this.player.stats.xpGain);
    this.giveXp(xp);
    if (enemy.def.id === 'looter') {
      this.spill(enemy.pos, [
        ...chestDrops(this.rng, this.lootCtx(enemy.level), 'rich'),
        { kind: 'gold', amount: Math.round(80 * (1 + enemy.level * 0.6)) },
      ]);
      this.looter = null;
      this.services.ui.hud.toast('¡Saqueador abatido! Recoge su botín', 'event');
      this.completeEvent();
    } else if (!enemy.isBoss) {
      this.spill(enemy.pos, monsterDrops(this.rng, enemy.rank, this.lootCtx(enemy.level, enemy.def.lootBonus ?? 0)));
    }
    if (this.level.zone && !enemy.isBoss) {
      this.quest({ type: 'kill', zone: this.level.zone.index, enemy: enemy.def.id, family: enemy.def.family, elite: enemy.isElite });
    }
    Session.markDirty();
  }

  private onBossDefeated(): void {
    const boss = this.boss;
    const zone = this.level.zone;
    if (!boss || !zone) return;
    const hero = this.hero;
    const firstKill = hero.zones.cleared[zone.index] < 0;
    hero.stats.bossKills++;
    hero.zones.cleared[zone.index] = Math.max(hero.zones.cleared[zone.index], this.level.tier.id);
    this.spill(boss.pos, bossDrops(this.rng, boss.bossDef.uniqueDrops, this.lootCtx(boss.level), firstKill));
    this.quest({ type: 'boss', zone: zone.index, boss: boss.bossDef.id });
    const ui = this.services.ui;
    ui.hud.setBoss(null);
    ui.hud.banner(`${boss.bossDef.name} ha caído`, firstKill ? 'Mazmorra completada' : `Dificultad ${this.level.tier.name} superada`);
    this.services.audio.sfx('victory');
    this.services.audio.music(zone.theme);
    // Portal de regreso en el centro de la sala.
    if (!this.bossPortal) {
      this.bossPortal = true;
      this.level.interactables.push(new Interactable(this, 'portal', { x: boss.pos.x + 2, y: boss.pos.y - 2 }, 'Portal al campamento', {}, { texture: 'portal', glow: 0x80b0ff }));
    }
    if (zone.index === ZONES.length - 1 && firstKill) {
      this.time.delayedCall(2500, () => ui.hud.banner('Valtherion es libre', 'Nuevas dificultades disponibles en la Piedra de Viaje'));
    }
    Session.save();
  }

  giveXp(amount: number): void {
    const hero = this.hero;
    const gained = grantXp(hero, amount);
    const ui = this.services.ui;
    if (gained > 0) {
      this.player.refresh();
      this.player.heal(this.player.maxLife, false);
      this.player.gainResource(this.player.stats.maxResource);
      ui.hud.banner(`Nivel ${hero.level}`, 'Tienes puntos de atributo y de habilidad por asignar');
      this.fx.explosion(this.player.pos, 2, 'lightning');
      this.services.audio.sfx('levelup');
      EventBus.emit(Events.PLAYER_LEVEL, hero.level);
      Session.save();
    }
    ui.hud.setXp(hero.level, hero.xp, xpToNext(hero.level));
  }

  private quest(e: QuestEvent): void {
    const done = questEvent(this.hero, e);
    for (const q of done) this.rewardQuest(q);
    EventBus.emit(Events.QUESTS_CHANGED);
  }

  private rewardQuest(q: QuestDef): void {
    const hero = this.hero;
    const ui = this.services.ui;
    hero.gold += q.reward.gold;
    if (q.reward.skillPoint) {
      hero.skillPoints++;
      hero.bonusSkillPoints++;
    }
    if (q.reward.potions) this.player.addPotion(q.reward.potions);
    ui.hud.banner(`Misión completada: ${q.title}`, `+${q.reward.xp} XP · +${q.reward.gold} oro${q.reward.skillPoint ? ' · +1 punto de habilidad' : ''}`);
    this.services.audio.sfx('quest');
    if (q.kind === 'main' && q.zone + 1 < ZONES.length && hero.zones.unlocked <= q.zone) {
      hero.zones.unlocked = q.zone + 1;
      syncQuests(hero);
      this.time.delayedCall(2600, () => ui.hud.toast(`Nueva zona: ${ZONES[q.zone + 1].name}`, 'event'));
    }
    this.giveXp(q.reward.xp);
    EventBus.emit(Events.GOLD_CHANGED, hero.gold);
  }

  private addGold(n: number): void {
    this.hero.gold += n;
    this.fx.label(this.player.pos, `+${n} oro`, '#f2d04a', 9, 18, 600);
    this.services.audio.sfx('gold');
    EventBus.emit(Events.GOLD_CHANGED, this.hero.gold);
  }

  private pickUp(item: Item): boolean {
    if (addItem(this.hero, { ...item, isNew: true }) < 0) {
      this.services.ui.hud.toast('Inventario lleno', 'warn');
      return false;
    }
    this.loot.take(item);
    if (item.rarity === 'legendary' || item.rarity === 'unique') this.hero.stats.legendaries++;
    this.services.ui.hud.toast(item.name, 'item', RARITY_INFO[item.rarity].color);
    EventBus.emit(Events.LOOT_PICKUP, item);
    EventBus.emit(Events.INVENTORY_CHANGED);
    Session.markDirty();
    return true;
  }

  private gatherResource(id: string, n: number): void {
    const hero = this.hero;
    hero.shards[id] = (hero.shards[id] ?? 0) + n;
    const zone = this.level.zone;
    if (zone) {
      this.services.ui.hud.toast(`+${n} ${zone.resource.name}`, 'item', '#a0e0ff');
      this.quest({ type: 'resource', zone: zone.index, resource: id, amount: n });
    }
    Session.markDirty();
  }

  // ------------------------------------------------------------------ interacción
  private findNearest(): Interactable | Item | null {
    const p = this.player.pos;
    let best: Interactable | null = null;
    let bd = INTERACT_RANGE;
    for (const it of this.level.interactables) {
      if (!it.active) continue;
      const d = distance(it.pos, p);
      if (d < bd) {
        bd = d;
        best = it;
      }
    }
    return best ?? this.loot.nearestItem(p, INTERACT_RANGE);
  }

  interact(): void {
    if (!this.player.alive) return;
    const target = this.findNearest();
    if (!target) return;
    if (!(target instanceof Interactable)) {
      this.pickUp(target);
      return;
    }
    const ui = this.services.ui;
    const zoneLevel = this.level.monsterLevel;
    switch (target.kind) {
      case 'chest':
      case 'rich_chest':
        target.consume('chest_open');
        this.spill(target.pos, chestDrops(this.rng, this.lootCtx(zoneLevel), target.kind === 'rich_chest' ? 'rich' : 'normal'));
        this.services.audio.sfx('chest');
        if (this.level.zone) this.quest({ type: 'chest', zone: this.level.zone.index });
        break;
      case 'cursed_chest': {
        target.consume('chest_open');
        this.services.audio.sfx('curse');
        ui.hud.banner('¡Cofre maldito!', 'Sobrevive a sus guardianes');
        const zone = this.level.zone!;
        const alive = [
          ...this.spawnPack(rollPack(this.rng, zone, this.level.tier, true), { x: target.pos.x + 2.5, y: target.pos.y }, true),
          ...this.spawnPack(rollPack(this.rng, zone, this.level.tier, true), { x: target.pos.x - 2.5, y: target.pos.y }, true),
        ];
        this.cursed = { chest: target, alive };
        break;
      }
      case 'shrine': {
        const s = SHRINES[target.data.shrine as string];
        target.consume();
        this.player.addBuff('shrine', s.stats, SHRINE_MS);
        ui.hud.banner(s.name.split(':')[0], s.name.split(':')[1]?.trim());
        this.services.audio.sfx('shrine');
        this.completeEvent();
        break;
      }
      case 'resource': {
        target.consume();
        this.gatherResource(target.data.resource as string, this.rng.int(1, 2));
        this.fx.sparksAt(target.pos, 12, 'cold');
        break;
      }
      case 'portal':
        this.travel({ kind: 'camp' });
        break;
      case 'waypoint':
        ui.open('map');
        break;
      case 'npc':
        ui.open('npc', target.data.npc as string);
        break;
    }
    Session.markDirty();
  }

  private completeEvent(): void {
    if (this.level.zone) this.quest({ type: 'event', zone: this.level.zone.index });
  }

  private updateEvents(dt: number): void {
    const p = this.player;
    // Emboscadas: al entrar en la sala salen tres oleadas.
    for (const a of this.ambushes) {
      if (a.state === 'done') continue;
      if (a.state === 'idle') {
        if (roomAt([a.room], p.pos)) {
          a.state = 'active';
          this.services.ui.hud.banner('¡Emboscada!', 'Resiste las oleadas');
          this.services.audio.sfx('curse');
        } else continue;
      }
      a.alive = a.alive.filter((e) => e.alive);
      if (a.alive.length === 0) {
        if (a.wave >= 3) {
          a.state = 'done';
          this.spill(a.room.center, chestDrops(this.rng, this.lootCtx(this.level.monsterLevel), 'rich'));
          this.services.ui.hud.banner('Emboscada superada', 'Has ganado un tesoro');
          this.completeEvent();
          continue;
        }
        a.wave++;
        const members = rollPack(this.rng, this.level.zone!, this.level.tier, a.wave === 3);
        const ang = this.rng.range(0, Math.PI * 2);
        const c = { x: a.room.center.x + Math.cos(ang) * 3, y: a.room.center.y + Math.sin(ang) * 3 };
        a.alive = this.spawnPack(members, this.world.map.circleBlocked(c.x, c.y, 0.4) ? a.room.center : c, true);
      }
    }
    if (this.cursed) {
      this.cursed.alive = this.cursed.alive.filter((e) => e.alive);
      if (this.cursed.alive.length === 0) {
        this.spill(this.cursed.chest.pos, chestDrops(this.rng, this.lootCtx(this.level.monsterLevel + 1), 'rich'));
        this.spill(this.cursed.chest.pos, chestDrops(this.rng, this.lootCtx(this.level.monsterLevel + 1), 'rich'));
        this.services.ui.hud.banner('La maldición se rompe', 'El cofre revela su tesoro');
        this.cursed = null;
        this.completeEvent();
      }
    }
    if (this.looter) {
      const l = this.looter;
      if (l.enemy.brain.state !== 'idle') l.timer -= dt;
      if (l.timer <= 0 && l.enemy.alive) {
        l.enemy.alive = false;
        l.enemy.removable = true;
        this.fx.explosion(l.enemy.pos, 1.2, 'poison');
        this.services.ui.hud.toast('El saqueador ha escapado...', 'warn');
        this.looter = null;
      }
    }
    // Barra del jefe.
    if (this.boss?.alive && this.boss.engaged) this.services.ui.hud.setBoss(this.boss.state());
  }

  // ------------------------------------------------------------------ jugador / sesión
  private heroChanged(): void {
    this.player.refresh();
    this.loot.autoPickupItems = Session.settings.autoPickup;
    this.fx.showNumbers = Session.settings.damageNumbers;
    this.fx.shakeEnabled = Session.settings.screenShake;
    this.pushHud(false);
    Session.markDirty();
  }

  private dropFromInventory(item: Item): void {
    this.loot.drop(this.player.pos, { kind: 'item', item }, this.rng, this.world.map);
  }

  private onPlayerDied(): void {
    if (this.dead) return;
    this.dead = true;
    const hero = this.hero;
    hero.stats.deaths++;
    const lost = Math.floor(hero.gold * 0.1);
    hero.gold -= lost;
    this.services.audio.sfx('death');
    this.services.ui.showDeath(lost);
    Session.save();
  }

  travel(req: LevelRequest): void {
    Session.level = req;
    if (req.kind === 'camp') this.hero.potions = Math.max(this.hero.potions, 3);
    Session.save();
    this.services.ui.closeAll();
    this.cameras.main.fadeOut(250, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.restart());
  }

  private quitToTitle(): void {
    Session.save();
    this.services.ui.closeAll();
    this.scene.start('Title');
  }

  private cleanup(): void {
    EventBus.off(Events.ENEMY_KILLED, this.onEnemyKilled, this);
    EventBus.off(Events.PLAYER_DIED, this.onPlayerDied, this);
    EventBus.off(Events.BOSS_DEFEATED, this.onBossDefeated, this);
    this.scale.off(Phaser.Scale.Events.RESIZE, this.applyZoom, this);
    this.world.projectiles.clear();
    this.world.ground.clear();
    this.loot.clear();
    for (const e of this.enemies) e.destroy();
    this.enemies = [];
    this.services.ui.hud.setBoss(null);
    this.services.ui.detachScene();
  }

  // ------------------------------------------------------------------ depuración
  /** Estado legible para pruebas automáticas y depuración. */
  debugSnapshot() {
    const p = this.player;
    return {
      level: this.level.kind,
      zone: this.level.zone?.id ?? null,
      tier: this.level.tier.id,
      monsterLevel: this.level.monsterLevel,
      seed: this.level.request.kind === 'dungeon' ? this.level.request.seed : 0,
      hero: { level: this.hero.level, xp: this.hero.xp, gold: this.hero.gold, items: this.hero.inventory.filter(Boolean).length, kills: this.hero.stats.kills, potions: this.hero.potions },
      player: { x: p.pos.x, y: p.pos.y, life: p.life, maxLife: p.maxLife, resource: p.resource, alive: p.alive, ...p.debug },
      enemies: this.enemies.filter((e) => e.alive).map((e) => ({ id: e.def.id, x: e.pos.x, y: e.pos.y, life: e.life, rank: e.rank, state: e.brain.state })),
      boss: this.boss ? { alive: this.boss.alive, life: this.boss.life, phase: this.boss.phaseIndex } : null,
      loot: this.loot.count,
      projectiles: this.world.projectiles.activeCount(),
      ground: this.world.ground.count(),
      chunks: this.level.view.visibleChunks(),
      objects: this.children.length,
      fps: Math.round(this.game.loop.actualFps),
      paused: this.services.ui.isPaused(),
    };
  }

  /** Atajos para pruebas automáticas (?test=1). */
  debugApi() {
    return {
      /** Teletransporte a la celda libre más cercana (nunca dentro de un muro). */
      teleport: (x: number, y: number) => {
        const map = this.world.map;
        for (let r = 0; r < 12; r++) {
          for (let dy = -r; dy <= r; dy++) {
            for (let dx = -r; dx <= r; dx++) {
              if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
              const p = { x: Math.floor(x) + dx + 0.5, y: Math.floor(y) + dy + 0.5 };
              if (!map.circleBlocked(p.x, p.y, this.player.radius)) return (this.player.pos = p);
            }
          }
        }
        return this.player.pos;
      },
      bossPos: () => this.level.boss?.pos ?? null,
      packs: () => this.level.packs.map((p) => ({ ...p.pos, activated: p.activated })),
      interactables: () => this.level.interactables.map((i) => ({ kind: i.kind, x: i.pos.x, y: i.pos.y, active: i.active })),
      giveXp: (n: number) => this.giveXp(n),
      heal: () => this.player.heal(this.player.maxLife, false),
      godMode: () => {
        this.player.stats.armor = 1e6;
        for (const k of ['fire', 'cold', 'lightning', 'poison'] as const) this.player.stats.res[k] = 0.75;
      },
      killAll: (radius = 99) => {
        for (const e of [...this.enemies]) {
          if (e.alive && distance(e.pos, this.player.pos) < radius) {
            e.receiveDamage({ amount: 1e9, type: 'physical', crit: false, from: this.player.pos, knockback: 0, heavy: true, dot: false, blocked: false, source: this.player as Combatant });
          }
        }
      },
      travel: (r: LevelRequest) => this.travel(r),
      interact: () => this.interact(),
      /** Mete en el inventario un objeto generado (pruebas de equipo). */
      giveItem: (category: Item['category'], rarity: Item['rarity'], level = this.hero.level) => {
        const item = generateItem(this.rng, { itemLevel: level, category, rarity, classId: this.hero.classId });
        const i = addItem(this.hero, { ...item, isNew: true });
        EventBus.emit(Events.INVENTORY_CHANGED);
        return i;
      },
    };
  }
}

function consume(s: InputState): void {
  s.dodgePressed = false;
  s.interactPressed = false;
  s.potionPressed = false;
  s.skillPressed.fill(false);
}
