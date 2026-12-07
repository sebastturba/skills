import type { SkillDefinition } from '../skills/types';

/**
 * Las 22 habilidades del juego. El daño se calcula como
 * daño del arma × damageMult × bonificaciones del personaje.
 */
const list: SkillDefinition[] = [
  // ======================= GUERRERO =======================
  {
    id: 'cleave', name: 'Tajo', classId: 'warrior', kind: 'melee', tags: ['attack'], basic: true, icon: 'sword',
    description: 'Golpe en arco frontal. Genera Furia al acertar.',
    cost: 0, cooldownMs: 0, castMs: 440, hitAt: 0.4, anim: 'attack', damageMult: 1, type: 'physical',
    range: 1.55, arcDeg: 140, knockback: 0.3,
  },
  {
    id: 'seismic_slam', name: 'Golpe Sísmico', classId: 'warrior', kind: 'nova', tags: ['attack', 'area'], icon: 'slam',
    description: 'Golpea el suelo: daña, empuja y puede aturdir a los enemigos cercanos.',
    cost: 30, cooldownMs: 5000, castMs: 520, hitAt: 0.55, anim: 'attack', damageMult: 1.7, type: 'physical',
    radius: 2.6, knockback: 1.4, heavy: true, status: { id: 'stun', chance: 0.35 },
  },
  {
    id: 'whirlwind', name: 'Torbellino', classId: 'warrior', kind: 'spin', tags: ['attack', 'area'], icon: 'whirl',
    description: 'Gira con el arma golpeando repetidamente a todo lo que te rodea. Puedes moverte.',
    cost: 35, cooldownMs: 7000, castMs: 1500, hitAt: 0, anim: 'attack', damageMult: 0.55, type: 'physical',
    radius: 1.9, knockback: 0.2, ticks: { count: 6, intervalMs: 250 }, mobile: true,
  },
  {
    id: 'charge', name: 'Carga', classId: 'warrior', kind: 'dash', tags: ['attack', 'movement'], icon: 'charge',
    description: 'Embiste hacia delante, arrollando y apartando a los enemigos del camino.',
    cost: 20, cooldownMs: 6000, castMs: 360, hitAt: 0, anim: 'attack', damageMult: 1.3, type: 'physical',
    range: 5, radius: 0.9, knockback: 1.6, heavy: true, invulnerable: true,
  },
  {
    id: 'war_cry', name: 'Grito de Guerra', classId: 'warrior', kind: 'buff', tags: ['buff'], icon: 'cry',
    description: 'Ruge con furia: +25 % de daño y +40 % de armadura durante 8 s. Genera 30 de Furia.',
    cost: 0, cooldownMs: 15000, castMs: 400, hitAt: 0.5, anim: 'cast', damageMult: 0, type: 'physical',
    buff: { stats: { damage: 0.25, armorPct: 0.4 }, durationMs: 8000 }, resourceGain: 30,
  },
  {
    id: 'leap', name: 'Salto Demoledor', classId: 'warrior', kind: 'leap', tags: ['attack', 'area', 'movement'], icon: 'leap',
    description: 'Salta hacia el enemigo y aplasta el suelo al caer.',
    cost: 40, cooldownMs: 9000, castMs: 620, hitAt: 0, anim: 'attack', damageMult: 2.1, type: 'physical',
    range: 6, radius: 2.2, knockback: 1.2, heavy: true, invulnerable: true, status: { id: 'stun', chance: 0.6 },
  },
  {
    id: 'rend', name: 'Desgarro', classId: 'warrior', kind: 'melee', tags: ['attack'], icon: 'rend',
    description: 'Tajo amplio que provoca sangrado.',
    cost: 15, cooldownMs: 3000, castMs: 460, hitAt: 0.45, anim: 'attack', damageMult: 0.9, type: 'physical',
    range: 1.7, arcDeg: 200, knockback: 0.2, status: { id: 'bleed', chance: 1 },
  },

  // ======================= HECHICERO =======================
  {
    id: 'arcane_bolt', name: 'Saeta Arcana', classId: 'sorcerer', kind: 'projectile', tags: ['spell', 'projectile'], basic: true, icon: 'bolt',
    description: 'Proyectil de energía que busca al enemigo cercano.',
    cost: 0, cooldownMs: 0, castMs: 420, hitAt: 0.55, anim: 'cast', damageMult: 0.95, type: 'lightning',
    range: 9, projectile: { texture: 'proj_arcane', speed: 11, radius: 0.25, homing: 2.5 },
  },
  {
    id: 'fireball', name: 'Bola de Fuego', classId: 'sorcerer', kind: 'projectile', tags: ['spell', 'projectile', 'area'], icon: 'fireball',
    description: 'Lanza una bola de fuego que estalla y quema a los enemigos.',
    cost: 22, cooldownMs: 0, castMs: 520, hitAt: 0.6, anim: 'cast', damageMult: 1.6, type: 'fire',
    range: 10, projectile: { texture: 'proj_fire', speed: 9, radius: 0.3, explodeRadius: 1.8, explodeMult: 1 },
  },
  {
    id: 'frost_nova', name: 'Nova de Escarcha', classId: 'sorcerer', kind: 'nova', tags: ['spell', 'area'], icon: 'nova',
    description: 'Onda de frío que ralentiza y puede congelar a los enemigos cercanos.',
    cost: 25, cooldownMs: 6000, castMs: 420, hitAt: 0.5, anim: 'cast', damageMult: 0.9, type: 'cold',
    radius: 3, knockback: 0.3, status: { id: 'freeze', chance: 0.6 },
  },
  {
    id: 'chain_lightning', name: 'Cadena de Relámpagos', classId: 'sorcerer', kind: 'chain', tags: ['spell', 'projectile'], icon: 'chain',
    description: 'Un rayo que salta entre varios enemigos.',
    cost: 18, cooldownMs: 0, castMs: 480, hitAt: 0.55, anim: 'cast', damageMult: 1.1, type: 'lightning',
    range: 9, projectile: { texture: 'proj_lightning', speed: 18, radius: 0.3, chain: 4, chainRange: 4 },
  },
  {
    id: 'meteor', name: 'Meteoro', classId: 'sorcerer', kind: 'ground', tags: ['spell', 'area'], icon: 'meteor',
    description: 'Invoca un meteoro que cae tras un instante y deja el suelo en llamas.',
    cost: 45, cooldownMs: 8000, castMs: 560, hitAt: 0.6, anim: 'cast', damageMult: 3.2, type: 'fire',
    range: 8, radius: 2.2, delayMs: 900, heavy: true, zone: { radius: 1.8, durationMs: 3000, tickMs: 500, mult: 0.25 },
  },
  {
    id: 'blink', name: 'Teletransporte', classId: 'sorcerer', kind: 'blink', tags: ['spell', 'movement'], icon: 'blink',
    description: 'Te teletransporta hacia delante dejando una explosión de escarcha.',
    cost: 15, cooldownMs: 5000, castMs: 200, hitAt: 0.5, anim: 'cast', damageMult: 0.4, type: 'cold',
    range: 5, radius: 1.6, status: { id: 'chill', chance: 1 },
  },
  {
    id: 'ice_lance', name: 'Lanza de Hielo', classId: 'sorcerer', kind: 'projectile', tags: ['spell', 'projectile'], icon: 'lance',
    description: 'Una lanza helada que atraviesa a varios enemigos.',
    cost: 16, cooldownMs: 0, castMs: 460, hitAt: 0.55, anim: 'cast', damageMult: 1.25, type: 'cold',
    range: 10, projectile: { texture: 'proj_frost', speed: 15, radius: 0.3, pierce: 3 },
  },

  // ======================= CAZADOR =======================
  {
    id: 'quick_shot', name: 'Disparo Rápido', classId: 'hunter', kind: 'projectile', tags: ['attack', 'projectile'], basic: true, icon: 'arrow',
    description: 'Dispara una flecha. Genera Concentración al acertar.',
    cost: 0, cooldownMs: 0, castMs: 380, hitAt: 0.6, anim: 'attack', damageMult: 1, type: 'physical',
    range: 10, projectile: { texture: 'proj_arrow', speed: 17, radius: 0.22 },
  },
  {
    id: 'multishot', name: 'Disparo Múltiple', classId: 'hunter', kind: 'projectile', tags: ['attack', 'projectile'], icon: 'multi',
    description: 'Dispara un abanico de cinco flechas.',
    cost: 20, cooldownMs: 0, castMs: 480, hitAt: 0.6, anim: 'attack', damageMult: 0.8, type: 'physical',
    range: 9, projectile: { texture: 'proj_arrow', speed: 16, radius: 0.22, count: 5, spreadDeg: 50 },
  },
  {
    id: 'arrow_rain', name: 'Lluvia de Flechas', classId: 'hunter', kind: 'ground', tags: ['attack', 'area'], icon: 'rain',
    description: 'Una lluvia de flechas castiga una zona durante 2,5 s.',
    cost: 30, cooldownMs: 6000, castMs: 420, hitAt: 0.6, anim: 'attack', damageMult: 0, type: 'physical',
    range: 8, radius: 2.4, delayMs: 300, zone: { radius: 2.4, durationMs: 2500, tickMs: 300, mult: 0.45 },
  },
  {
    id: 'poison_trap', name: 'Trampa Venenosa', classId: 'hunter', kind: 'trap', tags: ['attack', 'area'], icon: 'trap',
    description: 'Coloca una trampa que estalla en una nube venenosa al pisarla.',
    cost: 20, cooldownMs: 4000, castMs: 320, hitAt: 0.5, anim: 'cast', damageMult: 1.2, type: 'poison',
    range: 1.2, radius: 2, zone: { radius: 2, durationMs: 3000, tickMs: 500, mult: 0.3 }, status: { id: 'poison', chance: 1 },
  },
  {
    id: 'roll', name: 'Voltereta', classId: 'hunter', kind: 'dash', tags: ['movement', 'buff'], icon: 'dodge',
    description: 'Rueda para ponerte a salvo y gana un 30 % de velocidad de ataque durante 3 s.',
    cost: 10, cooldownMs: 3000, castMs: 260, hitAt: 0, anim: 'attack', damageMult: 0, type: 'physical',
    range: 3.5, invulnerable: true, buff: { stats: { attackSpeed: 0.3 }, durationMs: 3000 },
  },
  {
    id: 'piercing_shot', name: 'Disparo Perforante', classId: 'hunter', kind: 'projectile', tags: ['attack', 'projectile'], icon: 'pierce',
    description: 'Una flecha potente que atraviesa a todos los enemigos en línea.',
    cost: 18, cooldownMs: 2500, castMs: 540, hitAt: 0.65, anim: 'attack', damageMult: 1.9, type: 'physical',
    range: 12, knockback: 0.5, projectile: { texture: 'proj_arrow', speed: 24, radius: 0.3, pierce: 8, scale: 1.4 },
  },
  {
    id: 'venom_blades', name: 'Dagas Envenenadas', classId: 'hunter', kind: 'melee', tags: ['attack'], icon: 'dagger',
    description: 'Tajo rápido con dagas que envenena seguro.',
    cost: 10, cooldownMs: 1500, castMs: 320, hitAt: 0.45, anim: 'attack', damageMult: 0.9, type: 'poison',
    range: 1.4, arcDeg: 170, status: { id: 'poison', chance: 1 },
  },
  {
    id: 'hunters_mark', name: 'Marca del Cazador', classId: 'hunter', kind: 'buff', tags: ['buff'], icon: 'mark',
    description: '+15 % de probabilidad de crítico y +50 % de daño crítico durante 8 s.',
    cost: 15, cooldownMs: 14000, castMs: 350, hitAt: 0.5, anim: 'cast', damageMult: 0, type: 'physical',
    buff: { stats: { critChance: 0.15, critMulti: 0.5 }, durationMs: 8000 },
  },
];

export const SKILLS: Record<string, SkillDefinition> = Object.fromEntries(list.map((s) => [s.id, s]));
