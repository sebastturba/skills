import type { ThemeId } from '../assets/procedural/environment';

export type DungeonEventKind = 'ambush' | 'shrine' | 'cursed_chest' | 'looter';

export interface ZoneDef {
  id: string;
  index: number;
  name: string;
  subtitle: string;
  description: string;
  theme: ThemeId;
  minLevel: number;
  maxLevel: number;
  /** Monstruos de la zona con su peso de aparición. */
  enemies: Array<{ id: string; weight: number }>;
  boss: string;
  /** Recurso exclusivo de la zona (forja dirigida). */
  resource: { id: string; name: string; color: number };
  rooms: [number, number];
  size: number;
  /** Color de fondo/niebla y de la luz ambiental. */
  fog: string;
  ambient: 'leaves' | 'dust' | 'motes' | 'ash' | 'snow';
  lightProp: 'mushrooms' | 'brazier' | 'lava_vent' | 'brazier_blue';
  lightColor: number;
  events: DungeonEventKind[];
}

export const ZONES: ZoneDef[] = [
  {
    id: 'bosque', index: 0, name: 'Bosque de los Condenados', subtitle: 'Donde los árboles aún gritan',
    description: 'Un bosque podrido por una maldición antigua. Lobos sombríos, cadáveres errantes y tejedoras acechan entre los troncos.',
    theme: 'forest', minLevel: 1, maxLevel: 8,
    enemies: [{ id: 'wolf', weight: 3 }, { id: 'zombie', weight: 3 }, { id: 'spider', weight: 2 }, { id: 'skeleton', weight: 2 }, { id: 'boar', weight: 1 }],
    boss: 'boss_morvhal', resource: { id: 'hierba', name: 'Hierba Sombría', color: 0x8fe060 },
    rooms: [7, 9], size: 62, fog: '#060a06', ambient: 'leaves', lightProp: 'mushrooms', lightColor: 0x60ffb0,
    events: ['shrine', 'ambush', 'looter'],
  },
  {
    id: 'cripta', index: 1, name: 'Cripta de los Antiguos', subtitle: 'Los muertos no descansan',
    description: 'Bajo el bosque yacen los reyes de una era olvidada. Su séquito de hueso sigue montando guardia.',
    theme: 'crypt', minLevel: 6, maxLevel: 14,
    enemies: [{ id: 'skeleton', weight: 4 }, { id: 'skeleton_archer', weight: 3 }, { id: 'ghoul', weight: 2 }, { id: 'zombie', weight: 2 }, { id: 'spider', weight: 1 }],
    boss: 'boss_velkhar', resource: { id: 'hueso', name: 'Polvo de Hueso', color: 0xe8e0c8 },
    rooms: [8, 10], size: 64, fog: '#050407', ambient: 'dust', lightProp: 'brazier', lightColor: 0xffa050,
    events: ['shrine', 'cursed_chest', 'ambush'],
  },
  {
    id: 'ruinas', index: 2, name: 'Ruinas de Valtherion', subtitle: 'La capital que ardió',
    description: 'Lo que fue la capital del reino es hoy territorio de un culto que practica magia de sangre.',
    theme: 'ruins', minLevel: 12, maxLevel: 20,
    enemies: [{ id: 'cultist', weight: 3 }, { id: 'skeleton_archer', weight: 2 }, { id: 'ghoul', weight: 2 }, { id: 'boar', weight: 2 }, { id: 'skeleton', weight: 1 }],
    boss: 'boss_ysmera', resource: { id: 'runa', name: 'Fragmento Rúnico', color: 0x7fb6ff },
    rooms: [8, 11], size: 66, fog: '#0a0705', ambient: 'motes', lightProp: 'brazier', lightColor: 0xffb060,
    events: ['shrine', 'cursed_chest', 'looter', 'ambush'],
  },
  {
    id: 'ceniza', index: 3, name: 'Tierras de Ceniza', subtitle: 'El mundo se quema',
    description: 'Una grieta abierta por el culto ha dejado pasar a los demonios. La tierra misma arde.',
    theme: 'ash', minLevel: 18, maxLevel: 26,
    enemies: [{ id: 'imp', weight: 4 }, { id: 'hellhound', weight: 3 }, { id: 'ash_demon', weight: 2 }, { id: 'brute_demon', weight: 1 }, { id: 'cultist', weight: 1 }],
    boss: 'boss_gorrath', resource: { id: 'brasa', name: 'Brasa Viva', color: 0xff7a30 },
    rooms: [9, 11], size: 68, fog: '#0c0403', ambient: 'ash', lightProp: 'lava_vent', lightColor: 0xff6a20,
    events: ['shrine', 'ambush', 'cursed_chest', 'looter'],
  },
  {
    id: 'fortaleza', index: 4, name: 'Fortaleza del Rey Caído', subtitle: 'El final del juramento',
    description: 'El último bastión de Valtherion. Su rey, Aldren, juró protegerlo para siempre... y la muerte no rompió su juramento.',
    theme: 'fortress', minLevel: 24, maxLevel: 32,
    enemies: [{ id: 'death_knight', weight: 3 }, { id: 'skeleton_archer', weight: 2 }, { id: 'brute_demon', weight: 2 }, { id: 'cultist', weight: 2 }, { id: 'ghoul', weight: 1 }],
    boss: 'boss_aldren', resource: { id: 'esquirla', name: 'Esquirla Real', color: 0xc070ff },
    rooms: [9, 12], size: 70, fog: '#05050a', ambient: 'snow', lightProp: 'brazier_blue', lightColor: 0x70a0ff,
    events: ['shrine', 'ambush', 'cursed_chest', 'looter'],
  },
];

/** Nivel de los monstruos: sigue al jugador dentro del rango de la zona. */
export function zoneMonsterLevel(zone: ZoneDef, heroLevel: number, levelBonus: number): number {
  return Math.min(zone.maxLevel, Math.max(zone.minLevel, heroLevel)) + levelBonus;
}
