import type { ClassId } from '../core/types';
import type { SkillMods } from '../skills/types';
import type { NodeKind, SkillTreeDef, TreeNode } from '../skills/SkillTree';
import type { StatBlock } from '../stats/StatBlock';

/**
 * Árboles de habilidades (estilo constelación). Cada clase tiene tres ramas
 * que salen del centro; las ramas se conectan entre sí cerca del centro.
 * Todos los nodos tienen efecto real: estadísticas, habilidades o
 * modificadores que SkillRunner aplica.
 */
interface N {
  id: string;
  name: string;
  kind?: NodeKind;
  stats?: StatBlock;
  skill?: string;
  mods?: Array<{ skill: string; m: Partial<SkillMods> }>;
  desc?: string;
  /** Rama lateral que sale de este nodo. */
  side?: N[];
  sideDir?: 1 | -1;
}

const SPINE_START = 80;
const SPINE_STEP = 70;
const SIDE_STEP = 64;

function addBranch(nodes: Record<string, TreeNode>, branch: string, angleDeg: number, start: string, spine: N[]): string[] {
  const a = (angleDeg * Math.PI) / 180;
  const dir = { x: Math.cos(a), y: Math.sin(a) };
  const perp = { x: -dir.y, y: dir.x };
  let prev = start;
  const ids: string[] = [];
  spine.forEach((n, i) => {
    const r = SPINE_START + i * SPINE_STEP;
    const node = mk(n, branch, dir.x * r, dir.y * r);
    link(nodes, node, prev);
    ids.push(n.id);
    prev = n.id;
    let sidePrev = n.id;
    (n.side ?? []).forEach((s, j) => {
      const off = (j + 1) * SIDE_STEP * (n.sideDir ?? 1);
      const outward = j * 18;
      const sn = mk(s, branch, dir.x * (r + outward) + perp.x * off, dir.y * (r + outward) + perp.y * off);
      link(nodes, sn, sidePrev);
      sidePrev = s.id;
    });
  });
  return ids;

  function mk(n: N, b: string, x: number, y: number): TreeNode {
    const kind: NodeKind = n.kind ?? (n.skill ? 'skill' : n.mods ? 'mod' : 'minor');
    const t: TreeNode = { id: n.id, name: n.name, kind, x: Math.round(x), y: Math.round(y), links: [], stats: n.stats, skill: n.skill, mods: n.mods, branch: b, desc: n.desc };
    nodes[n.id] = t;
    return t;
  }
}

function link(nodes: Record<string, TreeNode>, a: TreeNode | string, b: string): void {
  const na = typeof a === 'string' ? nodes[a] : a;
  const nb = nodes[b];
  if (!na.links.includes(b)) na.links.push(b);
  if (!nb.links.includes(na.id)) nb.links.push(na.id);
}

function buildTree(classId: ClassId, startName: string, branches: Array<{ id: string; name: string; color: string; angle: number; spine: N[] }>): SkillTreeDef {
  const nodes: Record<string, TreeNode> = {};
  const start = `${classId}_start`;
  nodes[start] = { id: start, name: startName, kind: 'start', x: 0, y: 0, links: [], branch: 'start' };
  const spines = branches.map((b) => addBranch(nodes, b.id, b.angle, start, b.spine));
  // Anillo interior: el segundo nodo de cada rama conecta con el de la siguiente.
  for (let i = 0; i < spines.length; i++) {
    const a = spines[i][1];
    const b = spines[(i + 1) % spines.length][1];
    if (a && b) link(nodes, a, b);
  }
  return { classId, nodes, start, branches: branches.map(({ id, name, color }) => ({ id, name, color })) };
}

const WARRIOR = buildTree('warrior', 'Corazón del Guerrero', [
  {
    id: 'armas', name: 'Maestría de Armas', color: '#e05a3a', angle: -90,
    spine: [
      { id: 'w_a1', name: 'Fuerza bruta', stats: { strength: 6 } },
      { id: 'w_a2', name: 'Filo afilado', stats: { dmgPhysical: 0.08 } },
      { id: 'w_a3', name: 'Desgarro', skill: 'rend', sideDir: 1, side: [
        { id: 'w_a3a', name: 'Heridas profundas', mods: [{ skill: 'rend', m: { damage: 0.35, duration: 0.3 } }] },
        { id: 'w_a3b', name: 'Tajo amplio', mods: [{ skill: 'cleave', m: { damage: 0.25 } }] },
      ] },
      { id: 'w_a4', name: 'Golpes veloces', stats: { attackSpeed: 0.06 } },
      { id: 'w_a5', name: 'Filo implacable', kind: 'notable', stats: { critChance: 0.04, critMulti: 0.25 } },
      { id: 'w_a6', name: 'Torbellino', skill: 'whirlwind', sideDir: -1, side: [
        { id: 'w_a6a', name: 'Vórtice de acero', mods: [{ skill: 'whirlwind', m: { damage: 0.3, radius: 0.2 } }] },
      ] },
      { id: 'w_a7', name: 'Fuerza titánica', stats: { strength: 10, damage: 0.05 } },
      { id: 'w_a8', name: 'Furia del Berserker', kind: 'keystone', stats: { damage: 0.3, attackSpeed: 0.1, armorPct: -0.25 }, desc: 'Todo en el ataque: menos armadura.' },
    ],
  },
  {
    id: 'bastion', name: 'Bastión', color: '#c9a25a', angle: 30,
    spine: [
      { id: 'w_b1', name: 'Constitución', stats: { vitality: 6 } },
      { id: 'w_b2', name: 'Piel de hierro', stats: { armorPct: 0.1 } },
      { id: 'w_b3', name: 'Grito de Guerra', skill: 'war_cry', sideDir: -1, side: [
        { id: 'w_b3a', name: 'Rugido eterno', mods: [{ skill: 'war_cry', m: { duration: 0.5, cooldown: -0.2 } }] },
        { id: 'w_b3b', name: 'Espinas de hierro', stats: { thorns: 12, armor: 20 } },
      ] },
      { id: 'w_b4', name: 'Aguante', stats: { resAll: 0.06 } },
      { id: 'w_b5', name: 'Muro de hierro', kind: 'notable', stats: { block: 0.08, armorPct: 0.15 } },
      { id: 'w_b6', name: 'Sangre caliente', stats: { lifeRegen: 4, life: 30 }, sideDir: 1, side: [
        { id: 'w_b6a', name: 'Sed de batalla', stats: { lifeOnHit: 5, lifeOnKill: 8 } },
      ] },
      { id: 'w_b7', name: 'Coloso', stats: { vitality: 10, lifePct: 0.06 } },
      { id: 'w_b8', name: 'Inquebrantable', kind: 'keystone', stats: { lifePct: 0.25, armorPct: 0.2, moveSpeed: -0.08, damage: -0.08 }, desc: 'Una muralla andante, algo más lenta.' },
    ],
  },
  {
    id: 'senor', name: 'Señor de la Guerra', color: '#e0a03a', angle: 150,
    spine: [
      { id: 'w_c1', name: 'Fuerza', stats: { strength: 6 } },
      { id: 'w_c2', name: 'Amplitud', stats: { area: 0.08 } },
      { id: 'w_c3', name: 'Carga', skill: 'charge', sideDir: 1, side: [
        { id: 'w_c3a', name: 'Embestida brutal', mods: [{ skill: 'charge', m: { damage: 0.4, cooldown: -0.2 } }] },
      ] },
      { id: 'w_c4', name: 'Sacudida', mods: [{ skill: 'seismic_slam', m: { radius: 0.3, damage: 0.2 } }] },
      { id: 'w_c5', name: 'Temblor', kind: 'notable', stats: { statusChance: 0.1, statusDuration: 0.2 }, mods: [{ skill: 'seismic_slam', m: { statusChance: 0.2 } }] },
      { id: 'w_c6', name: 'Salto Demoledor', skill: 'leap', sideDir: -1, side: [
        { id: 'w_c6a', name: 'Caída de meteoro', mods: [{ skill: 'leap', m: { damage: 0.3, cooldown: -0.15, radius: 0.2 } }] },
        { id: 'w_c6b', name: 'Furia creciente', stats: { resource: 25 } },
      ] },
      { id: 'w_c7', name: 'Tormenta de acero', stats: { cdr: 0.08 } },
      { id: 'w_c8', name: 'Señor del Terremoto', kind: 'keystone', mods: [{ skill: 'seismic_slam', m: { damage: 0.5, cost: 0.3, leaveZone: { type: 'fire', mult: 0.35 } } }], desc: 'El suelo arde donde golpeas.' },
    ],
  },
]);

const SORCERER = buildTree('sorcerer', 'Corazón del Hechicero', [
  {
    id: 'fuego', name: 'Piromancia', color: '#ff7a30', angle: -90,
    spine: [
      { id: 's_a1', name: 'Intelecto', stats: { intelligence: 6 } },
      { id: 's_a2', name: 'Chispa', stats: { dmgFire: 0.08 } },
      { id: 's_a3', name: 'Llamarada', mods: [{ skill: 'fireball', m: { damage: 0.2, radius: 0.15 } }], sideDir: 1, side: [
        { id: 's_a3a', name: 'Ascuas', mods: [{ skill: 'fireball', m: { statusChance: 0.2 } }], stats: { statusDuration: 0.1 } },
      ] },
      { id: 's_a4', name: 'Meteoro', skill: 'meteor' },
      { id: 's_a5', name: 'Combustión', kind: 'notable', stats: { dmgFire: 0.15, statusChance: 0.06 } },
      { id: 's_a6', name: 'Lluvia ígnea', mods: [{ skill: 'meteor', m: { radius: 0.25, cooldown: -0.15 } }], sideDir: -1, side: [
        { id: 's_a6a', name: 'Fuego doble', mods: [{ skill: 'fireball', m: { projectiles: 1 } }] },
      ] },
      { id: 's_a7', name: 'Mente ardiente', stats: { intelligence: 10, critMulti: 0.15 } },
      { id: 's_a8', name: 'Corazón de Fénix', kind: 'keystone', stats: { resFire: 0.2 }, mods: [{ skill: 'fireball', m: { leaveZone: { type: 'fire', mult: 0.3 } } }, { skill: 'meteor', m: { cooldown: -0.3 } }], desc: 'Tus bolas de fuego dejan el suelo ardiendo.' },
    ],
  },
  {
    id: 'hielo', name: 'Criomancia', color: '#7fc8ff', angle: 30,
    spine: [
      { id: 's_b1', name: 'Templanza', stats: { vitality: 6 } },
      { id: 's_b2', name: 'Escarcha', stats: { dmgCold: 0.08 } },
      { id: 's_b3', name: 'Nova de Escarcha', skill: 'frost_nova', sideDir: -1, side: [
        { id: 's_b3a', name: 'Ventisca', mods: [{ skill: 'frost_nova', m: { radius: 0.3, cooldown: -0.15 } }] },
      ] },
      { id: 's_b4', name: 'Lanza de Hielo', skill: 'ice_lance' },
      { id: 's_b5', name: 'Invierno eterno', kind: 'notable', stats: { dmgCold: 0.15, statusDuration: 0.2 } },
      { id: 's_b6', name: 'Carámbano', mods: [{ skill: 'ice_lance', m: { pierce: 2, damage: 0.2 } }], sideDir: 1, side: [
        { id: 's_b6a', name: 'Armadura de hielo', stats: { armorPct: 0.2, resCold: 0.15 } },
      ] },
      { id: 's_b7', name: 'Sangre fría', stats: { life: 30, resAll: 0.06 } },
      { id: 's_b8', name: 'Corazón Helado', kind: 'keystone', stats: { lifePct: 0.15, armorPct: 0.25 }, mods: [{ skill: 'frost_nova', m: { cooldown: -0.3, damage: 0.3 } }], desc: 'El frío te protege.' },
    ],
  },
  {
    id: 'tormenta', name: 'Tormenta Arcana', color: '#c070ff', angle: 150,
    spine: [
      { id: 's_c1', name: 'Erudición', stats: { intelligence: 6 } },
      { id: 's_c2', name: 'Estática', stats: { dmgLightning: 0.08 } },
      { id: 's_c3', name: 'Cadena de Relámpagos', skill: 'chain_lightning', sideDir: 1, side: [
        { id: 's_c3a', name: 'Arco voltaico', mods: [{ skill: 'chain_lightning', m: { chains: 2 } }] },
      ] },
      { id: 's_c4', name: 'Saeta perfeccionada', mods: [{ skill: 'arcane_bolt', m: { damage: 0.25, projectiles: 1 } }] },
      { id: 's_c5', name: 'Sobrecarga', kind: 'notable', stats: { critChance: 0.04, critMulti: 0.2 } },
      { id: 's_c6', name: 'Teletransporte', skill: 'blink', sideDir: -1, side: [
        { id: 's_c6a', name: 'Desplazamiento', mods: [{ skill: 'blink', m: { cooldown: -0.3, damage: 0.5 } }] },
        { id: 's_c6b', name: 'Pozo de maná', stats: { resource: 30, resourceRegen: 2 } },
      ] },
      { id: 's_c7', name: 'Celeridad', stats: { attackSpeed: 0.08, cdr: 0.05 } },
      { id: 's_c8', name: 'Conducto Arcano', kind: 'keystone', stats: { resourceRegen: 4, cdr: 0.1, lifePct: -0.1 }, desc: 'Poder sin límite a costa de tu cuerpo.' },
    ],
  },
]);

const HUNTER = buildTree('hunter', 'Corazón del Cazador', [
  {
    id: 'tirador', name: 'Tirador', color: '#d0c060', angle: -90,
    spine: [
      { id: 'h_a1', name: 'Puntería', stats: { dexterity: 6 } },
      { id: 'h_a2', name: 'Ojo certero', stats: { critChance: 0.03 } },
      { id: 'h_a3', name: 'Disparo Perforante', skill: 'piercing_shot', sideDir: 1, side: [
        { id: 'h_a3a', name: 'Punta de acero', mods: [{ skill: 'piercing_shot', m: { damage: 0.3, cooldown: -0.2 } }] },
      ] },
      { id: 'h_a4', name: 'Flechas rápidas', mods: [{ skill: 'quick_shot', m: { damage: 0.2 } }], stats: { attackSpeed: 0.04 } },
      { id: 'h_a5', name: 'Ojo de halcón', kind: 'notable', stats: { critMulti: 0.3 } },
      { id: 'h_a6', name: 'Marca del Cazador', skill: 'hunters_mark', sideDir: -1, side: [
        { id: 'h_a6a', name: 'Lluvia de acero', mods: [{ skill: 'multishot', m: { projectiles: 2, damage: 0.1 } }] },
      ] },
      { id: 'h_a7', name: 'Precisión', stats: { dexterity: 10, damage: 0.05 } },
      { id: 'h_a8', name: 'Disparo Mortal', kind: 'keystone', stats: { critMulti: 0.4, critChance: 0.05, lifePct: -0.15 }, desc: 'Cada flecha puede ser la última.' },
    ],
  },
  {
    id: 'trampero', name: 'Trampero', color: '#80d050', angle: 30,
    spine: [
      { id: 'h_b1', name: 'Resistencia', stats: { vitality: 6 } },
      { id: 'h_b2', name: 'Toxinas', stats: { dmgPoison: 0.1 } },
      { id: 'h_b3', name: 'Trampa Venenosa', skill: 'poison_trap', sideDir: -1, side: [
        { id: 'h_b3a', name: 'Nube densa', mods: [{ skill: 'poison_trap', m: { radius: 0.3, duration: 0.3 } }] },
      ] },
      { id: 'h_b4', name: 'Dagas Envenenadas', skill: 'venom_blades' },
      { id: 'h_b5', name: 'Veneno letal', kind: 'notable', stats: { statusChance: 0.12, statusDuration: 0.15 } },
      { id: 'h_b6', name: 'Lluvia de Flechas', skill: 'arrow_rain', sideDir: 1, side: [
        { id: 'h_b6a', name: 'Cielo oscuro', mods: [{ skill: 'arrow_rain', m: { duration: 0.4, radius: 0.2 } }] },
      ] },
      { id: 'h_b7', name: 'Supervivencia', stats: { life: 30, resPoison: 0.15 } },
      { id: 'h_b8', name: 'Plaga', kind: 'keystone', stats: { dmgPoison: 0.3, statusDuration: 0.3 }, mods: [{ skill: 'quick_shot', m: { addStatus: { id: 'poison', chance: 0.4 } } }], desc: 'Tus disparos rápidos envenenan.' },
    ],
  },
  {
    id: 'acrobata', name: 'Acróbata', color: '#60c0c0', angle: 150,
    spine: [
      { id: 'h_c1', name: 'Agilidad', stats: { dexterity: 6 } },
      { id: 'h_c2', name: 'Paso ligero', stats: { dodge: 0.03 } },
      { id: 'h_c3', name: 'Voltereta', skill: 'roll', sideDir: 1, side: [
        { id: 'h_c3a', name: 'Rodar y disparar', mods: [{ skill: 'roll', m: { cooldown: -0.3, duration: 0.5 } }] },
      ] },
      { id: 'h_c4', name: 'Velocidad', stats: { moveSpeed: 0.06 } },
      { id: 'h_c5', name: 'Danza de sombras', kind: 'notable', stats: { dodge: 0.05, attackSpeed: 0.1 } },
      { id: 'h_c6', name: 'Abanico', mods: [{ skill: 'multishot', m: { damage: 0.25, cost: -0.2 } }], sideDir: -1, side: [
        { id: 'h_c6a', name: 'Concentración', stats: { resource: 25, resourceRegen: 2 } },
      ] },
      { id: 'h_c7', name: 'Reflejos', stats: { dexterity: 10, cdr: 0.05 } },
      { id: 'h_c8', name: 'Fantasma', kind: 'keystone', stats: { dodge: 0.08, moveSpeed: 0.12, armorPct: -0.2 }, desc: 'Nadie alcanza lo que no ve.' },
    ],
  },
]);

export const TREES: Record<ClassId, SkillTreeDef> = { warrior: WARRIOR, sorcerer: SORCERER, hunter: HUNTER };
