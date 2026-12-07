import type Phaser from 'phaser';
import type { Vec2 } from '../core/Iso';
import { Rng } from '../core/Rng';
import type { LevelRequest } from '../core/Session';
import { generateCamp, type CampLayout } from '../dungeons/CampGenerator';
import { generateDungeon, roomCells, type DungeonLayout, type Room } from '../dungeons/DungeonGenerator';
import { rareName, rollAffixes, type AffixId } from '../enemies/Affixes';
import { DIFFICULTIES, type DifficultyTier, type Rank } from '../enemies/scaling';
import { ZONES, zoneMonsterLevel, type DungeonEventKind, type ZoneDef } from '../data/zones';
import { DungeonView } from './DungeonView';
import { Interactable } from './Interactables';

export interface PackMember {
  def: string;
  rank: Rank;
  affixes?: AffixId[];
  name?: string;
}

export interface PackSpawn {
  pos: Vec2;
  members: PackMember[];
  activated: boolean;
  hunting?: boolean;
}

export interface RoomEvent {
  kind: DungeonEventKind;
  room: Room;
}

export interface BuiltLevel {
  request: LevelRequest;
  kind: 'camp' | 'dungeon';
  zone: ZoneDef | null;
  tier: DifficultyTier;
  monsterLevel: number;
  layout: DungeonLayout;
  camp?: CampLayout;
  spawn: Vec2;
  view: DungeonView;
  packs: PackSpawn[];
  interactables: Interactable[];
  events: RoomEvent[];
  boss?: { id: string; pos: Vec2; room: Room };
  fog: string;
  name: string;
  subtitle: string;
}

/** Elige un monstruo de la zona según su peso. */
function pickEnemy(rng: Rng, zone: ZoneDef, exclude = ''): string {
  const pool = zone.enemies.filter((e) => e.id !== exclude);
  const total = pool.reduce((s, e) => s + e.weight, 0);
  let r = rng.next() * total;
  for (const e of pool) {
    r -= e.weight;
    if (r <= 0) return e.id;
  }
  return pool[0].id;
}

/** Grupo de monstruos: normal, de campeones o con un raro y sus esbirros. */
export function rollPack(rng: Rng, zone: ZoneDef, tier: DifficultyTier, forceElite = false): PackMember[] {
  const roll = forceElite ? 0.75 + rng.next() * 0.25 : rng.next();
  const main = pickEnemy(rng, zone);
  if (roll < 0.72) {
    const n = rng.int(3, 5) + (tier.id >= 2 ? 1 : 0);
    const second = rng.chance(0.4) ? pickEnemy(rng, zone, main) : main;
    return Array.from({ length: n }, (_, i) => ({ def: i % 3 === 2 ? second : main, rank: 'normal' as Rank }));
  }
  if (roll < 0.87) {
    const affixes = rollAffixes(1 + tier.extraAffixes, () => rng.next());
    return Array.from({ length: rng.int(2, 3) }, () => ({ def: main, rank: 'champion' as Rank, affixes }));
  }
  const rare: PackMember = { def: main, rank: 'rare', affixes: rollAffixes(2 + tier.extraAffixes, () => rng.next()), name: rareName(() => rng.next()) };
  return [rare, ...Array.from({ length: rng.int(2, 4) }, () => ({ def: main, rank: 'minion' as Rank }))];
}

function spread(rng: Rng, cells: Vec2[], n: number, minDist: number, avoid: Vec2[] = []): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i < n * 20 && out.length < n && cells.length; i++) {
    const c = rng.pick(cells);
    if ([...out, ...avoid].every((o) => Math.hypot(o.x - c.x, o.y - c.y) >= minDist)) out.push(c);
  }
  return out;
}

/** Celdas pegadas a un muro (para luces y recursos). */
function wallSide(layout: DungeonLayout, cells: Vec2[]): Vec2[] {
  return cells.filter((c) => {
    const x = Math.floor(c.x);
    const y = Math.floor(c.y);
    return layout.map.isSolid(x - 1, y) || layout.map.isSolid(x, y - 1) || layout.map.isSolid(x + 1, y) || layout.map.isSolid(x, y + 1);
  });
}

export function buildLevel(scene: Phaser.Scene, req: LevelRequest, heroLevel: number, quality: number, textRes: number): BuiltLevel {
  if (req.kind === 'camp') return buildCamp(scene, req, quality, textRes);
  const zone = ZONES[req.zone];
  const tier = DIFFICULTIES[req.tier] ?? DIFFICULTIES[0];
  const rng = new Rng(req.seed);
  const layout = generateDungeon(req.seed, { size: zone.size, rooms: zone.rooms, style: zone.theme === 'fortress' || zone.theme === 'crypt' ? 'built' : zone.theme === 'ruins' ? 'broken' : 'organic' });
  const packs: PackSpawn[] = [];
  const interactables: Interactable[] = [];
  const events: RoomEvent[] = [];
  const lights: Array<{ pos: Vec2; prop: string; color: number }> = [];
  const eventPool = [...zone.events];

  for (const room of layout.rooms) {
    const cells = roomCells(layout, room, 1);
    if (!cells.length) continue;
    // Luces junto a las paredes.
    for (const p of spread(rng, wallSide(layout, cells), Math.max(2, Math.floor((room.w * room.h) / 40)), 3)) lights.push({ pos: p, prop: zone.lightProp, color: zone.lightColor });

    switch (room.kind) {
      case 'start':
        interactables.push(new Interactable(scene, 'portal', { x: room.center.x + 1.5, y: room.center.y - 1.5 }, 'Portal al campamento', {}, { texture: 'portal', glow: 0x80b0ff, textRes }));
        break;
      case 'combat': {
        const n = 1 + (room.w * room.h > 80 ? 1 : 0) + (rng.chance(0.35) ? 1 : 0);
        for (const p of spread(rng, cells, n, 4)) packs.push({ pos: p, members: rollPack(rng, zone, tier), activated: false });
        if (rng.chance(0.4)) {
          const p = spread(rng, wallSide(layout, cells), 1, 1)[0];
          if (p) interactables.push(new Interactable(scene, 'chest', p, 'Abrir cofre', {}, { texture: 'chest', textRes }));
        }
        break;
      }
      case 'treasure':
        interactables.push(new Interactable(scene, 'rich_chest', { ...room.center }, 'Abrir cofre del tesoro', {}, { texture: 'chest', tint: 0xffe0a0, glow: 0xffc060, textRes }));
        packs.push({ pos: { x: room.center.x + 2, y: room.center.y + 1 }, members: rollPack(rng, zone, tier, true), activated: false });
        break;
      case 'event': {
        const kind = eventPool.length ? eventPool.splice(rng.int(0, eventPool.length - 1), 1)[0] : 'shrine';
        events.push({ kind, room });
        if (kind === 'shrine') {
          const types = ['furia', 'celeridad', 'proteccion', 'sabiduria', 'fortuna'];
          const t = rng.pick(types);
          const tints: Record<string, number> = { furia: 0xff5040, celeridad: 0x60ffd0, proteccion: 0x80a0ff, sabiduria: 0xd080ff, fortuna: 0xffd040 };
          interactables.push(new Interactable(scene, 'shrine', { ...room.center }, 'Tocar santuario', { shrine: t }, { texture: 'shrine', tint: tints[t], glow: tints[t], textRes }));
          packs.push({ pos: spread(rng, cells, 1, 0, [room.center])[0] ?? room.center, members: rollPack(rng, zone, tier), activated: false });
        } else if (kind === 'cursed_chest') {
          interactables.push(new Interactable(scene, 'cursed_chest', { ...room.center }, 'Abrir cofre maldito', {}, { texture: 'chest', tint: 0xc080ff, glow: 0xa040ff, textRes }));
        } else if (kind === 'looter') {
          packs.push({ pos: { ...room.center }, members: [{ def: 'looter', rank: 'normal' }], activated: false });
        }
        // La emboscada se gestiona al entrar en la sala (DungeonEvents).
        break;
      }
      case 'boss':
        break;
    }
  }

  // Recursos de la zona.
  const combatRooms = layout.rooms.filter((r) => r.kind === 'combat' || r.kind === 'event');
  for (let i = 0; i < 3 && combatRooms.length; i++) {
    const room = rng.pick(combatRooms);
    const p = spread(rng, wallSide(layout, roomCells(layout, room, 1)), 1, 1)[0];
    if (p) interactables.push(new Interactable(scene, 'resource', p, `Recoger ${zone.resource.name}`, { resource: zone.resource.id }, { texture: 'resource', tint: zone.resource.color, glow: zone.resource.color, textRes }));
  }

  const view = new DungeonView(scene, layout.map, { theme: zone.theme, seed: req.seed, lights, ambient: zone.ambient, quality });
  return {
    request: req,
    kind: 'dungeon',
    zone,
    tier,
    monsterLevel: zoneMonsterLevel(zone, heroLevel, tier.levelBonus),
    layout,
    spawn: { ...layout.start.center },
    view,
    packs,
    interactables,
    events,
    boss: { id: zone.boss, pos: { ...layout.boss.center }, room: layout.boss },
    fog: zone.fog,
    name: zone.name,
    subtitle: tier.id > 0 ? `${zone.subtitle} · ${tier.name}` : zone.subtitle,
  };
}

function buildCamp(scene: Phaser.Scene, req: LevelRequest, quality: number, textRes: number): BuiltLevel {
  const camp = generateCamp();
  const view = new DungeonView(scene, camp.map, {
    theme: 'camp',
    seed: camp.seed,
    lights: [{ pos: camp.campfire, prop: 'campfire', color: 0xffa040 }],
    ambient: 'motes',
    quality,
  });
  for (const p of camp.props) view.addProp(p.pos, p.key);
  const interactables = [
    new Interactable(scene, 'npc', camp.npcs.maelis, 'Maelis, la Vidente', { npc: 'maelis' }, { npcLook: 'maelis', textRes }),
    new Interactable(scene, 'npc', camp.npcs.brann, 'Brann, el Herrero', { npc: 'brann' }, { npcLook: 'brann', textRes }),
    new Interactable(scene, 'npc', camp.npcs.oswin, 'Oswin, el Mercader', { npc: 'oswin' }, { npcLook: 'oswin', textRes }),
    new Interactable(scene, 'waypoint', camp.portal, 'Piedra de Viaje', {}, { texture: 'portal', glow: 0x80b0ff, textRes }),
  ];
  return {
    request: req,
    kind: 'camp',
    zone: null,
    tier: DIFFICULTIES[0],
    monsterLevel: 1,
    layout: camp,
    camp,
    spawn: { x: camp.campfire.x + 0.5, y: camp.campfire.y + 2.5 },
    view,
    packs: [],
    interactables,
    events: [],
    fog: '#070605',
    name: 'Campamento de los Exiliados',
    subtitle: 'Un refugio entre las cenizas',
  };
}
