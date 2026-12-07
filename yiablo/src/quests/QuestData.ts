import type { EnemyFamily } from '../enemies/types';

export type QuestObjective =
  | { type: 'boss'; boss: string }
  | { type: 'kill_family'; family: EnemyFamily; count: number }
  | { type: 'kill_enemy'; enemy: string; count: number }
  | { type: 'kill_elites'; count: number }
  | { type: 'chests'; count: number }
  | { type: 'resource'; resource: string; count: number }
  | { type: 'events'; count: number };

export interface QuestDef {
  id: string;
  zone: number;
  kind: 'main' | 'side';
  title: string;
  giver: string;
  description: string;
  objective: QuestObjective;
  reward: { xp: number; gold: number; skillPoint?: boolean; potions?: number };
}

export const QUESTS: QuestDef[] = [
  // ---------------- Bosque ----------------
  { id: 'q_main_0', zone: 0, kind: 'main', title: 'La Maldición del Bosque', giver: 'Maelis',
    description: 'Algo pudre el bosque desde dentro. Encuentra a Morvhal, el Ciervo Marchito, y acaba con él.',
    objective: { type: 'boss', boss: 'boss_morvhal' }, reward: { xp: 600, gold: 150, skillPoint: true, potions: 2 } },
  { id: 'q_side_0a', zone: 0, kind: 'side', title: 'Colmillos en la niebla', giver: 'Oswin',
    description: 'Las bestias atacan nuestras provisiones. Mata 15 bestias en el Bosque de los Condenados.',
    objective: { type: 'kill_family', family: 'beast', count: 15 }, reward: { xp: 300, gold: 120 } },
  { id: 'q_side_0b', zone: 0, kind: 'side', title: 'Hierbas para Maelis', giver: 'Maelis',
    description: 'Recoge 6 Hierbas Sombrías: con ellas prepararé remedios contra la podredumbre.',
    objective: { type: 'resource', resource: 'hierba', count: 6 }, reward: { xp: 250, gold: 60, potions: 2 } },
  // ---------------- Cripta ----------------
  { id: 'q_main_1', zone: 1, kind: 'main', title: 'El Rey de Hueso', giver: 'Maelis',
    description: 'Velkhar se ha alzado en la cripta y su legión crece. Desciende y destrúyelo.',
    objective: { type: 'boss', boss: 'boss_velkhar' }, reward: { xp: 1400, gold: 300, skillPoint: true, potions: 2 } },
  { id: 'q_side_1a', zone: 1, kind: 'side', title: 'Descanso eterno', giver: 'Maelis',
    description: 'Devuelve al polvo a 30 no-muertos de la Cripta de los Antiguos.',
    objective: { type: 'kill_family', family: 'undead', count: 30 }, reward: { xp: 700, gold: 200 } },
  { id: 'q_side_1b', zone: 1, kind: 'side', title: 'Tesoros de la cripta', giver: 'Oswin',
    description: 'Los reyes antiguos se enterraron con sus riquezas. Abre 4 cofres en la cripta.',
    objective: { type: 'chests', count: 4 }, reward: { xp: 500, gold: 400 } },
  // ---------------- Ruinas ----------------
  { id: 'q_main_2', zone: 2, kind: 'main', title: 'La Bruja de Sangre', giver: 'Maelis',
    description: 'Ysmera dirige el culto desde las ruinas de la capital. Su ritual abrirá una grieta al abismo. Detenla.',
    objective: { type: 'boss', boss: 'boss_ysmera' }, reward: { xp: 2600, gold: 500, skillPoint: true, potions: 2 } },
  { id: 'q_side_2a', zone: 2, kind: 'side', title: 'Quebrar el culto', giver: 'Brann',
    description: 'Los campeones del culto protegen sus rituales. Abate a 5 élites en las Ruinas de Valtherion.',
    objective: { type: 'kill_elites', count: 5 }, reward: { xp: 1200, gold: 400, skillPoint: true } },
  { id: 'q_side_2b', zone: 2, kind: 'side', title: 'Ecos de Valtherion', giver: 'Maelis',
    description: 'Las ruinas guardan santuarios y secretos. Completa 2 eventos en las ruinas.',
    objective: { type: 'events', count: 2 }, reward: { xp: 1000, gold: 300 } },
  // ---------------- Ceniza ----------------
  { id: 'q_main_3', zone: 3, kind: 'main', title: 'El Señor de las Brasas', giver: 'Maelis',
    description: 'La grieta se ha abierto. Gorrath, Señor de las Brasas, guía a los demonios. Ciérrala con su muerte.',
    objective: { type: 'boss', boss: 'boss_gorrath' }, reward: { xp: 4200, gold: 800, skillPoint: true, potions: 2 } },
  { id: 'q_side_3a', zone: 3, kind: 'side', title: 'Purga infernal', giver: 'Brann',
    description: 'Mata 40 demonios en las Tierras de Ceniza.',
    objective: { type: 'kill_family', family: 'demon', count: 40 }, reward: { xp: 2000, gold: 600 } },
  { id: 'q_side_3b', zone: 3, kind: 'side', title: 'Fuego para la forja', giver: 'Brann',
    description: 'Tráeme 8 Brasas Vivas: forjaré con ellas acero capaz de herir demonios.',
    objective: { type: 'resource', resource: 'brasa', count: 8 }, reward: { xp: 1600, gold: 500, skillPoint: true } },
  // ---------------- Fortaleza ----------------
  { id: 'q_main_4', zone: 4, kind: 'main', title: 'El Juramento Roto', giver: 'Maelis',
    description: 'Aldren, el Rey Caído, sigue en su trono. Pon fin a su juramento y libera Valtherion.',
    objective: { type: 'boss', boss: 'boss_aldren' }, reward: { xp: 7000, gold: 1500, skillPoint: true, potions: 3 } },
  { id: 'q_side_4a', zone: 4, kind: 'side', title: 'Caballeros sin rey', giver: 'Brann',
    description: 'Derrota a 10 Caballeros de la Muerte en la fortaleza.',
    objective: { type: 'kill_enemy', enemy: 'death_knight', count: 10 }, reward: { xp: 3000, gold: 800 } },
  { id: 'q_side_4b', zone: 4, kind: 'side', title: 'Esquirlas del trono', giver: 'Oswin',
    description: 'Reúne 8 Esquirlas Reales de la fortaleza.',
    objective: { type: 'resource', resource: 'esquirla', count: 8 }, reward: { xp: 2600, gold: 1000, skillPoint: true } },
];

export const QUEST_BY_ID: Record<string, QuestDef> = Object.fromEntries(QUESTS.map((q) => [q.id, q]));

export function objectiveCount(o: QuestObjective): number {
  return o.type === 'boss' ? 1 : o.count;
}
