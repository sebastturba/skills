import type { ClassId, DamageType } from '../core/types';
import type { SkillMods } from '../skills/types';
import type { StatBlock } from '../stats/StatBlock';

/** Efecto que dispara un poder legendario. */
export type PowerEffect =
  | { kind: 'nova'; type: DamageType; radius: number; mult: number }
  | { kind: 'bolts'; texture: string; type: DamageType; mult: number; count: number; speed: number }
  | { kind: 'chain'; type: DamageType; mult: number; jumps: number }
  | { kind: 'zone'; type: DamageType; radius: number; mult: number; durationMs: number }
  | { kind: 'heal'; pct: number }
  | { kind: 'resource'; amount: number }
  | { kind: 'buff'; stats: StatBlock; durationMs: number };

export type PowerTriggerOn = 'hit' | 'crit' | 'kill' | 'dodge' | 'hurt' | 'cast';

export interface PowerDef {
  id: string;
  name: string;
  description: string;
  /** Solo aparece en objetos de esta clase. */
  classId?: ClassId;
  skillMods?: Record<string, Partial<SkillMods>>;
  stats?: StatBlock;
  trigger?: { on: PowerTriggerOn; chance: number; cooldownMs: number; effect: PowerEffect };
}

/**
 * Poderes legendarios (habilidades especiales de los objetos). Todos tienen
 * efecto real: modifican habilidades, estadísticas o disparan efectos.
 */
const list: PowerDef[] = [
  // --- Genéricos ---
  { id: 'p_ira_tormenta', name: 'de la Tormenta', description: 'Al golpear, 12 % de probabilidad de lanzar un rayo que salta entre 4 enemigos.', trigger: { on: 'hit', chance: 0.12, cooldownMs: 400, effect: { kind: 'chain', type: 'lightning', mult: 0.8, jumps: 4 } } },
  { id: 'p_cadaver', name: 'del Osario', description: 'Los enemigos que matas estallan e infligen daño físico a su alrededor.', trigger: { on: 'kill', chance: 1, cooldownMs: 150, effect: { kind: 'nova', type: 'physical', radius: 2.2, mult: 0.9 } } },
  { id: 'p_brasas', name: 'de las Brasas', description: 'Los golpes críticos dejan una zona ardiente bajo el enemigo.', trigger: { on: 'crit', chance: 0.5, cooldownMs: 600, effect: { kind: 'zone', type: 'fire', radius: 1.4, mult: 0.25, durationMs: 3000 } } },
  { id: 'p_escarcha', name: 'del Invierno', description: 'Al esquivar liberas una nova de escarcha que congela.', trigger: { on: 'dodge', chance: 1, cooldownMs: 1500, effect: { kind: 'nova', type: 'cold', radius: 2.6, mult: 0.7 } } },
  { id: 'p_sangre', name: 'Sanguinario', description: 'Al matar recuperas un 4 % de la vida máxima.', trigger: { on: 'kill', chance: 1, cooldownMs: 0, effect: { kind: 'heal', pct: 0.04 } } },
  { id: 'p_espinas', name: 'del Erizo', description: 'Al recibir daño, disparas 6 púas óseas a tu alrededor.', trigger: { on: 'hurt', chance: 0.35, cooldownMs: 900, effect: { kind: 'bolts', texture: 'proj_bone', type: 'physical', mult: 0.6, count: 6, speed: 9 } } },
  { id: 'p_veneno', name: 'Pestífero', description: 'Al golpear, 15 % de probabilidad de crear una nube venenosa.', trigger: { on: 'hit', chance: 0.15, cooldownMs: 800, effect: { kind: 'zone', type: 'poison', radius: 1.8, mult: 0.3, durationMs: 3500 } } },
  { id: 'p_furia_ciega', name: 'de la Furia Ciega', description: 'Al recibir daño ganas un 25 % de velocidad de ataque durante 4 s.', trigger: { on: 'hurt', chance: 1, cooldownMs: 6000, effect: { kind: 'buff', stats: { attackSpeed: 0.25 }, durationMs: 4000 } } },
  { id: 'p_avaricia', name: 'del Avaro', description: '+60 % de oro encontrado y +25 % de hallazgo mágico.', stats: { goldFind: 0.6, magicFind: 0.25 } },
  { id: 'p_coloso', name: 'del Coloso', description: '+15 % de vida máxima y +10 % de reducción de enfriamiento.', stats: { lifePct: 0.15, cdr: 0.1 } },
  // --- Guerrero ---
  { id: 'p_terremoto', name: 'del Terremoto', classId: 'warrior', description: 'Golpe Sísmico tiene un 40 % más de área y deja la tierra en llamas.', skillMods: { seismic_slam: { radius: 0.4, leaveZone: { type: 'fire', mult: 0.3 } } } },
  { id: 'p_remolino', name: 'del Remolino', classId: 'warrior', description: 'Torbellino inflige un 50 % más de daño y cuesta un 30 % menos.', skillMods: { whirlwind: { damage: 0.5, cost: -0.3 } } },
  { id: 'p_ariete', name: 'del Ariete', classId: 'warrior', description: 'Carga y Salto Demoledor se recargan un 40 % más rápido e infligen +60 % de daño.', skillMods: { charge: { cooldown: -0.4, damage: 0.6 }, leap: { cooldown: -0.4, damage: 0.6 } } },
  // --- Hechicero ---
  { id: 'p_fenix', name: 'del Fénix', classId: 'sorcerer', description: 'Bola de Fuego lanza 2 proyectiles adicionales.', skillMods: { fireball: { projectiles: 2 } } },
  { id: 'p_glaciar', name: 'del Glaciar', classId: 'sorcerer', description: 'Lanza de Hielo atraviesa 4 enemigos más y Nova de Escarcha tiene +50 % de área.', skillMods: { ice_lance: { pierce: 4 }, frost_nova: { radius: 0.5 } } },
  { id: 'p_tormenta_viva', name: 'de la Tormenta Viva', classId: 'sorcerer', description: 'Cadena de Relámpagos salta 4 veces más.', skillMods: { chain_lightning: { chains: 4, damage: 0.2 } } },
  { id: 'p_cometa', name: 'del Cometa', classId: 'sorcerer', description: 'Meteoro inflige +80 % de daño y su enfriamiento se reduce un 35 %.', skillMods: { meteor: { damage: 0.8, cooldown: -0.35 } } },
  // --- Cazador ---
  { id: 'p_lluvia_eterna', name: 'del Cielo Plomizo', classId: 'hunter', description: 'Lluvia de Flechas dura un 60 % más y cubre un 30 % más de área.', skillMods: { arrow_rain: { duration: 0.6, radius: 0.3 } } },
  { id: 'p_abanico', name: 'del Abanico', classId: 'hunter', description: 'Disparo Múltiple lanza 3 flechas más y las flechas atraviesan a un enemigo.', skillMods: { multishot: { projectiles: 3, pierce: 1 } } },
  { id: 'p_trampero', name: 'del Trampero', classId: 'hunter', description: 'Trampa Venenosa se recarga un 50 % más rápido y su nube dura el doble.', skillMods: { poison_trap: { cooldown: -0.5, duration: 1 } } },
];

export const POWERS: Record<string, PowerDef> = Object.fromEntries(list.map((p) => [p.id, p]));
export const POWER_IDS = list.map((p) => p.id);
