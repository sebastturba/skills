import type { StatBlock } from '../stats/StatBlock';

/**
 * Objetos únicos: nombre, estadísticas y poder fijos. Los jefes tienen
 * los suyos (ver BossDefinition.uniqueDrops); el resto cae en cualquier sitio.
 */
export interface UniqueDef {
  id: string;
  name: string;
  base: string;
  level: number;
  stats: StatBlock;
  power: string;
  flavor: string;
  /** Solo lo sueltan jefes. */
  bossOnly?: boolean;
}

const list: UniqueDef[] = [
  { id: 'astas_morvhal', name: 'Astas de Morvhal', base: 'helm2', level: 6, bossOnly: true, power: 'p_espinas', stats: { vitality: 10, lifeRegen: 3, resPoison: 0.2, thorns: 8 }, flavor: 'El bosque recuerda cada herida.' },
  { id: 'corazon_bosque', name: 'Corazón del Bosque Marchito', base: 'amulet1', level: 6, bossOnly: true, power: 'p_veneno', stats: { dmgPoison: 0.3, life: 25, statusChance: 0.08 }, flavor: 'Aún late, lento y podrido.' },
  { id: 'corona_velkhar', name: 'Corona del Rey de Hueso', base: 'helm3', level: 12, bossOnly: true, power: 'p_cadaver', stats: { strength: 12, intelligence: 12, resCold: 0.25, lifeOnKill: 12 }, flavor: 'Mil siervos se arrodillaron ante ella.' },
  { id: 'filo_osario', name: 'Filo del Osario', base: 'sword2', level: 12, bossOnly: true, power: 'p_sangre', stats: { damage: 0.35, critChance: 0.05, lifeOnHit: 4 }, flavor: 'Forjada con el fémur de un rey.' },
  { id: 'velo_ysmera', name: 'Velo de Ysmera', base: 'chest3', level: 18, bossOnly: true, power: 'p_brasas', stats: { intelligence: 18, resAll: 0.1, critMulti: 0.3 }, flavor: 'Tejido con cabellos de sus víctimas.' },
  { id: 'baculo_sangre', name: 'Báculo del Pacto de Sangre', base: 'staff3', level: 18, bossOnly: true, power: 'p_cometa', stats: { dmgFire: 0.4, resourceRegen: 4, cdr: 0.08 }, flavor: 'El precio siempre se paga.' },
  { id: 'yunque_gorrath', name: 'Yunque de Gorrath', base: 'shield3', level: 24, bossOnly: true, power: 'p_furia_ciega', stats: { armorPct: 0.4, block: 0.08, resFire: 0.3, life: 60 }, flavor: 'Aún humea.' },
  { id: 'brasa_eterna', name: 'Brasa Eterna', base: 'ring3', level: 24, bossOnly: true, power: 'p_brasas', stats: { dmgFire: 0.3, critChance: 0.05, resFire: 0.15 }, flavor: 'Una chispa del corazón del volcán.' },
  { id: 'corona_rey_caido', name: 'Corona del Rey Caído', base: 'helm5', level: 30, bossOnly: true, power: 'p_coloso', stats: { strength: 20, dexterity: 20, intelligence: 20, vitality: 20, resAll: 0.1 }, flavor: 'Pesa más que todos sus pecados.' },
  { id: 'juramento_roto', name: 'Juramento Roto', base: 'sword5', level: 30, bossOnly: true, power: 'p_ira_tormenta', stats: { damage: 0.5, attackSpeed: 0.12, critMulti: 0.4 }, flavor: '«Protegeré Valtherion hasta mi último aliento.»' },
  { id: 'manto_valtherion', name: 'Manto de Valtherion', base: 'chest5', level: 30, bossOnly: true, power: 'p_escarcha', stats: { lifePct: 0.15, armorPct: 0.3, resAll: 0.12, dodge: 0.05 }, flavor: 'Los colores de un reino que ya no existe.' },
  { id: 'botas_peregrino', name: 'Botas del Peregrino', base: 'boots2', level: 8, power: 'p_avaricia', stats: { moveSpeed: 0.12, dexterity: 10, dodge: 0.04 }, flavor: 'Han recorrido todos los caminos del reino.' },
  { id: 'arco_susurro', name: 'Susurro del Pantano', base: 'bow3', level: 14, power: 'p_veneno', stats: { dmgPoison: 0.4, dexterity: 15, attackSpeed: 0.1 }, flavor: 'Nadie oye la flecha que lo mata.' },
  { id: 'hacha_verdugo', name: 'La Última Palabra', base: 'axe3', level: 14, power: 'p_cadaver', stats: { strength: 15, critMulti: 0.5, lifeOnKill: 10 }, flavor: 'Siempre la tiene.' },
  { id: 'guanteletes_titan', name: 'Puños del Titán', base: 'gloves3', level: 18, power: 'p_furia_ciega', stats: { strength: 14, attackSpeed: 0.1, critChance: 0.04 }, flavor: 'Demasiado grandes para manos mortales.' },
  { id: 'anillo_eclipse', name: 'Anillo del Eclipse', base: 'ring2', level: 20, power: 'p_ira_tormenta', stats: { dmgLightning: 0.3, dmgCold: 0.3, cdr: 0.06 }, flavor: 'La luz y la sombra, enlazadas.' },
];

export const UNIQUES: Record<string, UniqueDef> = Object.fromEntries(list.map((u) => [u.id, u]));
export const WORLD_UNIQUES = list.filter((u) => !u.bossOnly).map((u) => u.id);
