import type { BossDefinition, EnemyDefinition } from '../enemies/types';

/**
 * Bestiario. Valores a nivel 1: `scaleForLevel` los adapta a la zona.
 * Cada monstruo tiene una forma de pelear distinta que el jugador aprende a leer.
 */
const list: EnemyDefinition[] = [
  // ---------------- No-muertos ----------------
  {
    id: 'skeleton', name: 'Esqueleto Errante', family: 'undead', look: 'skeleton',
    life: 40, armor: 12, res: { cold: 0.2, poison: 0.5 }, speed: 2.1, damage: { min: 5, max: 9 }, radius: 0.3, aggroRange: 8, xp: 12,
    attacks: [{ kind: 'melee', range: 1.05, arcDeg: 120, windupMs: 460, cooldownMs: 1300, mult: 1, type: 'physical', knockback: 0.2 }],
  },
  {
    id: 'skeleton_archer', name: 'Arquero Óseo', family: 'undead', look: 'skeleton_archer',
    life: 30, armor: 6, res: { cold: 0.2, poison: 0.5 }, speed: 2.0, damage: { min: 5, max: 8 }, radius: 0.3, aggroRange: 9, keepDistance: 5.5, xp: 14,
    attacks: [{ kind: 'projectile', range: 8, windupMs: 620, cooldownMs: 1700, mult: 1, type: 'physical', texture: 'proj_arrow', speed: 10 }],
  },
  {
    id: 'zombie', name: 'Cadáver Hambriento', family: 'undead', look: 'zombie',
    life: 70, armor: 4, res: { poison: 0.6, cold: 0.1 }, speed: 1.35, damage: { min: 7, max: 12 }, radius: 0.34, aggroRange: 7, xp: 15, poise: 1.5,
    attacks: [{ kind: 'melee', range: 1.05, arcDeg: 110, windupMs: 620, cooldownMs: 1600, mult: 1, type: 'poison', status: { id: 'poison', chance: 0.4 } }],
  },
  {
    id: 'ghoul', name: 'Necrófago', family: 'undead', look: 'ghoul',
    life: 46, armor: 6, res: { poison: 0.4 }, speed: 2.8, damage: { min: 6, max: 10 }, radius: 0.3, aggroRange: 9, xp: 16, dodge: 0.1,
    attacks: [
      { kind: 'charge', range: 5, minRange: 2.5, windupMs: 520, cooldownMs: 4200, mult: 1.3, type: 'physical', distance: 4.5, durationMs: 340 },
      { kind: 'melee', range: 1.05, arcDeg: 120, windupMs: 360, cooldownMs: 1000, mult: 0.8, type: 'physical', status: { id: 'bleed', chance: 0.3 } },
    ],
  },
  {
    id: 'death_knight', name: 'Caballero de la Muerte', family: 'undead', look: 'death_knight',
    life: 120, armor: 40, res: { cold: 0.4, poison: 0.5, fire: 0.1 }, speed: 1.9, damage: { min: 10, max: 16 }, radius: 0.36, aggroRange: 8, xp: 34, poise: 2.5, lootBonus: 0.3,
    attacks: [
      { kind: 'melee', range: 1.3, arcDeg: 160, windupMs: 700, cooldownMs: 1700, mult: 1.2, type: 'physical', knockback: 0.6 },
      { kind: 'nova', range: 2, radius: 2.4, windupMs: 900, cooldownMs: 7000, mult: 1.4, type: 'cold', status: { id: 'chill', chance: 1 }, knockback: 0.8, anim: 'cast' },
    ],
  },

  // ---------------- Bestias ----------------
  {
    id: 'wolf', name: 'Lobo Sombrío', family: 'beast', look: 'wolf',
    life: 30, armor: 4, speed: 3.4, damage: { min: 4, max: 7 }, radius: 0.32, aggroRange: 10, xp: 10, dodge: 0.08,
    attacks: [{ kind: 'melee', range: 1.0, arcDeg: 100, windupMs: 300, cooldownMs: 1000, mult: 1, type: 'physical', status: { id: 'bleed', chance: 0.25 } }],
  },
  {
    id: 'spider', name: 'Tejedora Pálida', family: 'beast', look: 'spider',
    life: 32, armor: 6, res: { poison: 0.7 }, speed: 2.6, damage: { min: 4, max: 7 }, radius: 0.32, aggroRange: 9, keepDistance: 3.5, xp: 13,
    attacks: [
      { kind: 'projectile', range: 6.5, windupMs: 500, cooldownMs: 2200, mult: 0.9, type: 'poison', texture: 'proj_poison', speed: 7, status: { id: 'poison', chance: 0.8 } },
      { kind: 'melee', range: 1.0, arcDeg: 100, windupMs: 340, cooldownMs: 1100, mult: 1, type: 'poison', status: { id: 'poison', chance: 0.5 } },
    ],
  },
  {
    id: 'boar', name: 'Jabalí Putrefacto', family: 'beast', look: 'boar',
    life: 75, armor: 18, speed: 2.4, damage: { min: 8, max: 13 }, radius: 0.38, aggroRange: 8, xp: 20, poise: 2,
    attacks: [
      { kind: 'charge', range: 6, minRange: 2.5, windupMs: 700, cooldownMs: 4500, mult: 1.5, type: 'physical', distance: 6, durationMs: 520 },
      { kind: 'melee', range: 1.1, arcDeg: 110, windupMs: 480, cooldownMs: 1400, mult: 1, type: 'physical', knockback: 0.8 },
    ],
  },
  {
    id: 'hellhound', name: 'Sabueso Infernal', family: 'demon', look: 'hellhound',
    life: 55, armor: 14, res: { fire: 0.6 }, speed: 3.6, damage: { min: 7, max: 11 }, radius: 0.34, aggroRange: 10, xp: 20, dodge: 0.1,
    attacks: [
      { kind: 'charge', range: 5, minRange: 2.2, windupMs: 480, cooldownMs: 3800, mult: 1.3, type: 'fire', distance: 5, durationMs: 360, status: { id: 'burn', chance: 0.6 } },
      { kind: 'melee', range: 1.0, arcDeg: 100, windupMs: 300, cooldownMs: 950, mult: 1, type: 'fire', status: { id: 'burn', chance: 0.25 } },
    ],
  },

  // ---------------- Demonios ----------------
  {
    id: 'imp', name: 'Diablillo de Brasa', family: 'demon', look: 'imp',
    life: 28, armor: 6, res: { fire: 0.5 }, speed: 3.2, damage: { min: 4, max: 8 }, radius: 0.28, aggroRange: 9, xp: 11, dodge: 0.15,
    attacks: [{ kind: 'melee', range: 0.95, arcDeg: 100, windupMs: 280, cooldownMs: 900, mult: 1, type: 'fire', status: { id: 'burn', chance: 0.3 } }],
  },
  {
    id: 'ash_demon', name: 'Engendro de Ceniza', family: 'demon', look: 'ash_demon',
    life: 60, armor: 10, res: { fire: 0.7, cold: -0.2 }, speed: 2.2, damage: { min: 8, max: 13 }, radius: 0.32, aggroRange: 10, keepDistance: 5, xp: 24, lootBonus: 0.15,
    attacks: [
      { kind: 'ground', range: 7.5, radius: 1.7, delayMs: 900, windupMs: 650, cooldownMs: 3200, mult: 1.4, type: 'fire', zone: { durationMs: 2500, mult: 0.2 }, anim: 'cast' },
      { kind: 'projectile', range: 7, windupMs: 520, cooldownMs: 2000, mult: 0.9, type: 'fire', texture: 'proj_fire', speed: 8, anim: 'cast' },
    ],
  },
  {
    id: 'brute_demon', name: 'Bruto Abisal', family: 'demon', look: 'brute_demon',
    life: 140, armor: 28, res: { fire: 0.4 }, speed: 1.8, damage: { min: 12, max: 19 }, radius: 0.42, aggroRange: 8, xp: 36, poise: 3, lootBonus: 0.3,
    attacks: [
      { kind: 'nova', range: 2.2, radius: 2.6, windupMs: 950, cooldownMs: 4500, mult: 1.6, type: 'physical', knockback: 1.2, status: { id: 'stun', chance: 0.35 } },
      { kind: 'melee', range: 1.35, arcDeg: 150, windupMs: 620, cooldownMs: 1500, mult: 1.1, type: 'physical', knockback: 0.8 },
    ],
  },

  // ---------------- Humanos corruptos ----------------
  {
    id: 'cultist', name: 'Acólito de la Ceniza', family: 'human', look: 'cultist',
    life: 38, armor: 6, res: { fire: 0.3, lightning: 0.2 }, speed: 2.1, damage: { min: 6, max: 10 }, radius: 0.3, aggroRange: 9, keepDistance: 5.5, xp: 18, lootBonus: 0.1,
    attacks: [
      { kind: 'projectile', range: 7.5, windupMs: 600, cooldownMs: 1900, mult: 1, type: 'fire', texture: 'proj_shadow', speed: 7.5, anim: 'cast' },
      { kind: 'summon', range: 9, windupMs: 900, cooldownMs: 11000, mult: 0, type: 'physical', minion: 'skeleton', count: 2, maxAlive: 4, anim: 'cast' },
    ],
  },
  // ---------------- Evento ----------------
  {
    id: 'looter', name: 'Saqueador Furtivo', family: 'human', look: 'looter',
    life: 90, armor: 10, speed: 3.1, damage: { min: 1, max: 2 }, radius: 0.3, aggroRange: 7, keepDistance: 30, xp: 40, lootBonus: 3, dodge: 0.1,
    attacks: [],
  },
];

export const ENEMIES: Record<string, EnemyDefinition> = Object.fromEntries(list.map((e) => [e.id, e]));

/**
 * Los cinco jefes. Cada fase cambia el patrón de ataques; sus avisos en el
 * suelo y animaciones largas son la forma de leerlos.
 */
const bosses: BossDefinition[] = [
  {
    id: 'boss_morvhal', name: 'Morvhal', title: 'el Ciervo Marchito', family: 'beast', look: 'boss_morvhal',
    life: 720, armor: 20, res: { poison: 0.4 }, speed: 2.4, damage: { min: 9, max: 15 }, radius: 0.8, aggroRange: 12, xp: 400, poise: 99, lootBonus: 1,
    attacks: [],
    uniqueDrops: ['astas_morvhal', 'corazon_bosque'],
    phases: [
      {
        at: 1, name: 'Furia del bosque', attacks: [
          { kind: 'melee', range: 2.0, arcDeg: 140, windupMs: 650, cooldownMs: 1600, mult: 1.1, type: 'physical', knockback: 1 },
          { kind: 'charge', range: 8, minRange: 3, windupMs: 900, cooldownMs: 6000, mult: 1.6, type: 'physical', distance: 8, durationMs: 650, weight: 2 },
        ],
      },
      {
        at: 0.6, name: 'Raíces de podredumbre', shout: '¡El bosque te reclama!', summon: { minion: 'wolf', count: 3 }, speedMult: 1.1, attacks: [
          { kind: 'melee', range: 2.0, arcDeg: 140, windupMs: 600, cooldownMs: 1500, mult: 1.1, type: 'physical', knockback: 1 },
          { kind: 'charge', range: 8, minRange: 3, windupMs: 800, cooldownMs: 5500, mult: 1.6, type: 'physical', distance: 8, durationMs: 600 },
          { kind: 'ground', range: 9, radius: 1.6, delayMs: 1000, count: 4, scatter: 3, windupMs: 700, cooldownMs: 6000, mult: 1.2, type: 'poison', zone: { durationMs: 3000, mult: 0.25 }, status: { id: 'poison', chance: 1 }, anim: 'cast', weight: 2 },
        ],
      },
      {
        at: 0.25, name: 'Agonía', shout: 'Mis raíces... arden...', speedMult: 1.25, attacks: [
          { kind: 'nova', range: 3, radius: 3.6, windupMs: 1000, cooldownMs: 5000, mult: 1.8, type: 'poison', knockback: 1.4, status: { id: 'poison', chance: 1 }, weight: 2 },
          { kind: 'charge', range: 9, minRange: 2.5, windupMs: 700, cooldownMs: 4000, mult: 1.6, type: 'physical', distance: 9, durationMs: 600 },
          { kind: 'melee', range: 2.0, arcDeg: 160, windupMs: 550, cooldownMs: 1300, mult: 1.1, type: 'physical', knockback: 1 },
        ],
      },
    ],
  },
  {
    id: 'boss_velkhar', name: 'Velkhar', title: 'el Rey de Hueso', family: 'undead', look: 'boss_velkhar',
    life: 1300, armor: 40, res: { cold: 0.4, poison: 0.6 }, speed: 2.0, damage: { min: 12, max: 19 }, radius: 0.7, aggroRange: 12, xp: 700, poise: 99, lootBonus: 1,
    attacks: [],
    uniqueDrops: ['corona_velkhar', 'filo_osario'],
    phases: [
      {
        at: 1, name: 'Señor de la cripta', attacks: [
          { kind: 'melee', range: 2.0, arcDeg: 170, windupMs: 750, cooldownMs: 1700, mult: 1.2, type: 'physical', knockback: 1 },
          { kind: 'projectile', range: 9, windupMs: 700, cooldownMs: 4500, mult: 0.8, type: 'cold', texture: 'proj_bone', speed: 8, count: 5, spreadDeg: 70, status: { id: 'chill', chance: 0.5 }, anim: 'cast' },
        ],
      },
      {
        at: 0.65, name: 'Legión ósea', shout: '¡Levantaos, mis siervos!', summon: { minion: 'skeleton', count: 4 }, attacks: [
          { kind: 'melee', range: 2.0, arcDeg: 170, windupMs: 700, cooldownMs: 1600, mult: 1.2, type: 'physical', knockback: 1 },
          { kind: 'projectile', range: 9, windupMs: 800, cooldownMs: 5000, mult: 0.7, type: 'cold', texture: 'proj_bone', speed: 7, count: 12, ring: true, anim: 'cast', weight: 2 },
          { kind: 'summon', range: 12, windupMs: 900, cooldownMs: 14000, mult: 0, type: 'physical', minion: 'skeleton_archer', count: 2, maxAlive: 6, anim: 'cast' },
        ],
      },
      {
        at: 0.3, name: 'Tumba helada', shout: 'Tu tumba ya está cavada.', speedMult: 1.2, attacks: [
          { kind: 'nova', range: 3, radius: 3.2, windupMs: 950, cooldownMs: 5500, mult: 1.6, type: 'cold', status: { id: 'freeze', chance: 0.5 }, knockback: 1, anim: 'cast', weight: 2 },
          { kind: 'ground', range: 10, radius: 1.5, delayMs: 900, count: 5, scatter: 3.5, windupMs: 700, cooldownMs: 6000, mult: 1.3, type: 'cold', status: { id: 'chill', chance: 1 }, anim: 'cast' },
          { kind: 'melee', range: 2.0, arcDeg: 170, windupMs: 620, cooldownMs: 1400, mult: 1.3, type: 'physical', knockback: 1 },
        ],
      },
    ],
  },
  {
    id: 'boss_ysmera', name: 'Ysmera', title: 'la Bruja de Sangre', family: 'human', look: 'boss_ysmera',
    life: 1700, armor: 25, res: { fire: 0.3, lightning: 0.3, cold: 0.3 }, speed: 2.3, damage: { min: 14, max: 22 }, radius: 0.6, aggroRange: 12, keepDistance: 5, xp: 1000, poise: 99, lootBonus: 1,
    attacks: [],
    uniqueDrops: ['velo_ysmera', 'baculo_sangre'],
    phases: [
      {
        at: 1, name: 'Ritual', attacks: [
          { kind: 'projectile', range: 9, windupMs: 600, cooldownMs: 2200, mult: 0.9, type: 'lightning', texture: 'proj_arcane', speed: 9, count: 3, spreadDeg: 30, anim: 'cast' },
          { kind: 'ground', range: 9, radius: 1.8, delayMs: 950, windupMs: 600, cooldownMs: 4000, mult: 1.4, type: 'fire', zone: { durationMs: 3000, mult: 0.25 }, anim: 'cast' },
        ],
      },
      {
        at: 0.6, name: 'Pacto de sangre', shout: '¡Que hierva tu sangre!', summon: { minion: 'cultist', count: 2 }, speedMult: 1.1, attacks: [
          { kind: 'projectile', range: 10, windupMs: 700, cooldownMs: 4500, mult: 0.7, type: 'fire', texture: 'proj_shadow', speed: 6.5, count: 16, ring: true, anim: 'cast', weight: 2 },
          { kind: 'projectile', range: 9, windupMs: 550, cooldownMs: 2000, mult: 0.9, type: 'lightning', texture: 'proj_arcane', speed: 10, count: 3, spreadDeg: 30, anim: 'cast' },
          { kind: 'ground', range: 9, radius: 1.6, delayMs: 900, count: 3, scatter: 2.5, windupMs: 600, cooldownMs: 5000, mult: 1.3, type: 'fire', anim: 'cast' },
        ],
      },
      {
        at: 0.25, name: 'Desesperación', shout: '¡No caeré ante un mortal!', speedMult: 1.25, attacks: [
          { kind: 'projectile', range: 10, windupMs: 600, cooldownMs: 3200, mult: 0.75, type: 'fire', texture: 'proj_shadow', speed: 7, count: 20, ring: true, anim: 'cast', weight: 2 },
          { kind: 'ground', range: 10, radius: 1.7, delayMs: 850, count: 6, scatter: 4, windupMs: 600, cooldownMs: 5000, mult: 1.3, type: 'lightning', anim: 'cast' },
          { kind: 'summon', range: 12, windupMs: 900, cooldownMs: 12000, mult: 0, type: 'physical', minion: 'ghoul', count: 3, maxAlive: 5, anim: 'cast' },
        ],
      },
    ],
  },
  {
    id: 'boss_gorrath', name: 'Gorrath', title: 'Señor de las Brasas', family: 'demon', look: 'boss_gorrath',
    life: 2400, armor: 60, res: { fire: 0.75, cold: -0.1 }, speed: 2.0, damage: { min: 18, max: 28 }, radius: 0.9, aggroRange: 12, xp: 1500, poise: 99, lootBonus: 1,
    attacks: [],
    uniqueDrops: ['yunque_gorrath', 'brasa_eterna'],
    phases: [
      {
        at: 1, name: 'Martillo infernal', attacks: [
          { kind: 'melee', range: 2.3, arcDeg: 160, windupMs: 800, cooldownMs: 1800, mult: 1.3, type: 'fire', knockback: 1.2, status: { id: 'burn', chance: 0.5 } },
          { kind: 'nova', range: 3, radius: 3.4, windupMs: 1100, cooldownMs: 6500, mult: 1.6, type: 'fire', knockback: 1.5, status: { id: 'stun', chance: 0.4 } },
        ],
      },
      {
        at: 0.6, name: 'Lluvia de ceniza', shout: '¡Arded!', summon: { minion: 'imp', count: 4 }, attacks: [
          { kind: 'ground', range: 11, radius: 1.8, delayMs: 1000, count: 6, scatter: 4.5, windupMs: 700, cooldownMs: 5500, mult: 1.3, type: 'fire', zone: { durationMs: 3000, mult: 0.25 }, anim: 'cast', weight: 2 },
          { kind: 'melee', range: 2.3, arcDeg: 160, windupMs: 750, cooldownMs: 1700, mult: 1.3, type: 'fire', knockback: 1.2 },
          { kind: 'charge', range: 9, minRange: 3, windupMs: 900, cooldownMs: 6000, mult: 1.5, type: 'fire', distance: 8, durationMs: 700 },
        ],
      },
      {
        at: 0.3, name: 'Corazón del volcán', shout: '¡EL FUEGO ES ETERNO!', speedMult: 1.2, attacks: [
          { kind: 'projectile', range: 11, windupMs: 700, cooldownMs: 3800, mult: 0.8, type: 'fire', texture: 'proj_fire', speed: 7, count: 18, ring: true, anim: 'cast', weight: 2 },
          { kind: 'nova', range: 3, radius: 3.8, windupMs: 1000, cooldownMs: 5000, mult: 1.7, type: 'fire', knockback: 1.5 },
          { kind: 'ground', range: 11, radius: 1.8, delayMs: 900, count: 7, scatter: 5, windupMs: 650, cooldownMs: 5000, mult: 1.3, type: 'fire', anim: 'cast' },
        ],
      },
    ],
  },
  {
    id: 'boss_aldren', name: 'Aldren', title: 'el Rey Caído', family: 'undead', look: 'boss_aldren',
    life: 3400, armor: 80, res: { cold: 0.4, fire: 0.3, lightning: 0.3, poison: 0.4 }, speed: 2.3, damage: { min: 22, max: 34 }, radius: 0.8, aggroRange: 13, xp: 2500, poise: 99, lootBonus: 1.5,
    attacks: [],
    uniqueDrops: ['corona_rey_caido', 'juramento_roto', 'manto_valtherion'],
    phases: [
      {
        at: 1, name: 'El rey en su trono', attacks: [
          { kind: 'melee', range: 2.2, arcDeg: 180, windupMs: 700, cooldownMs: 1500, mult: 1.3, type: 'physical', knockback: 1.2 },
          { kind: 'charge', range: 9, minRange: 3, windupMs: 750, cooldownMs: 5000, mult: 1.5, type: 'physical', distance: 8, durationMs: 500 },
          { kind: 'projectile', range: 9, windupMs: 650, cooldownMs: 4500, mult: 0.9, type: 'cold', texture: 'proj_frost', speed: 9, count: 5, spreadDeg: 60, anim: 'cast' },
        ],
      },
      {
        at: 0.65, name: 'Guardia eterna', shout: '¡Caballeros, a mí!', summon: { minion: 'death_knight', count: 2 }, attacks: [
          { kind: 'ground', range: 11, radius: 1.8, delayMs: 950, count: 5, scatter: 4, windupMs: 650, cooldownMs: 5000, mult: 1.4, type: 'lightning', status: { id: 'shock', chance: 1 }, anim: 'cast', weight: 2 },
          { kind: 'melee', range: 2.2, arcDeg: 180, windupMs: 650, cooldownMs: 1400, mult: 1.3, type: 'physical', knockback: 1.2 },
          { kind: 'nova', range: 3, radius: 3.4, windupMs: 950, cooldownMs: 6000, mult: 1.6, type: 'cold', status: { id: 'freeze', chance: 0.4 }, knockback: 1.2, anim: 'cast' },
        ],
      },
      {
        at: 0.3, name: 'Juramento roto', shout: 'Juré proteger este reino... y lo protegeré de TI.', speedMult: 1.3, attacks: [
          { kind: 'projectile', range: 11, windupMs: 650, cooldownMs: 3500, mult: 0.8, type: 'lightning', texture: 'proj_lightning', speed: 8, count: 20, ring: true, anim: 'cast', weight: 2 },
          { kind: 'charge', range: 10, minRange: 2.5, windupMs: 600, cooldownMs: 3800, mult: 1.6, type: 'physical', distance: 9, durationMs: 500 },
          { kind: 'ground', range: 11, radius: 1.9, delayMs: 850, count: 7, scatter: 5, windupMs: 600, cooldownMs: 4500, mult: 1.4, type: 'cold', status: { id: 'chill', chance: 1 }, anim: 'cast' },
          { kind: 'melee', range: 2.2, arcDeg: 180, windupMs: 550, cooldownMs: 1200, mult: 1.4, type: 'physical', knockback: 1.2 },
        ],
      },
    ],
  },
];

export const BOSSES: Record<string, BossDefinition> = Object.fromEntries(bosses.map((b) => [b.id, b]));
