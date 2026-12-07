/**
 * Bloque de estadísticas: la moneda común entre clase, atributos, objetos y
 * árbol de habilidades. Todos los porcentajes son fracciones (0.1 = 10 %).
 */
export const STAT_KEYS = [
  'strength',
  'dexterity',
  'intelligence',
  'vitality',
  'life',
  'lifePct',
  'lifeRegen',
  'lifeOnHit',
  'lifeOnKill',
  'resource',
  'resourceRegen',
  'armor',
  'armorPct',
  'resFire',
  'resCold',
  'resLightning',
  'resPoison',
  'resAll',
  'critChance',
  'critMulti',
  'attackSpeed',
  'moveSpeed',
  'damage',
  'dmgPhysical',
  'dmgFire',
  'dmgCold',
  'dmgLightning',
  'dmgPoison',
  'weaponMin',
  'weaponMax',
  'cdr',
  'area',
  'projectiles',
  'statusChance',
  'statusDuration',
  'goldFind',
  'magicFind',
  'xpGain',
  'thorns',
  'dodge',
  'block',
] as const;

export type StatKey = (typeof STAT_KEYS)[number];
export type StatBlock = Partial<Record<StatKey, number>>;

export function addStats(target: StatBlock, source: StatBlock, times = 1): StatBlock {
  for (const k in source) {
    const key = k as StatKey;
    target[key] = (target[key] ?? 0) + (source[key] ?? 0) * times;
  }
  return target;
}

export function sumStats(blocks: readonly StatBlock[]): StatBlock {
  const out: StatBlock = {};
  for (const b of blocks) addStats(out, b);
  return out;
}

export function stat(block: StatBlock, key: StatKey): number {
  return block[key] ?? 0;
}

/** Cómo mostrar cada estadística en la interfaz. `pct` = se muestra como %. */
export const STAT_LABELS: Record<StatKey, { label: string; pct: boolean }> = {
  strength: { label: 'Fuerza', pct: false },
  dexterity: { label: 'Destreza', pct: false },
  intelligence: { label: 'Inteligencia', pct: false },
  vitality: { label: 'Vitalidad', pct: false },
  life: { label: 'Vida', pct: false },
  lifePct: { label: 'Vida aumentada', pct: true },
  lifeRegen: { label: 'Regeneración de vida/s', pct: false },
  lifeOnHit: { label: 'Vida por golpe', pct: false },
  lifeOnKill: { label: 'Vida por muerte', pct: false },
  resource: { label: 'Recurso máximo', pct: false },
  resourceRegen: { label: 'Regeneración de recurso/s', pct: false },
  armor: { label: 'Armadura', pct: false },
  armorPct: { label: 'Armadura aumentada', pct: true },
  resFire: { label: 'Resistencia al fuego', pct: true },
  resCold: { label: 'Resistencia al frío', pct: true },
  resLightning: { label: 'Resistencia al rayo', pct: true },
  resPoison: { label: 'Resistencia al veneno', pct: true },
  resAll: { label: 'Todas las resistencias', pct: true },
  critChance: { label: 'Probabilidad de crítico', pct: true },
  critMulti: { label: 'Daño crítico', pct: true },
  attackSpeed: { label: 'Velocidad de ataque', pct: true },
  moveSpeed: { label: 'Velocidad de movimiento', pct: true },
  damage: { label: 'Daño', pct: true },
  dmgPhysical: { label: 'Daño físico', pct: true },
  dmgFire: { label: 'Daño de fuego', pct: true },
  dmgCold: { label: 'Daño de frío', pct: true },
  dmgLightning: { label: 'Daño de rayo', pct: true },
  dmgPoison: { label: 'Daño de veneno', pct: true },
  weaponMin: { label: 'Daño mínimo del arma', pct: false },
  weaponMax: { label: 'Daño máximo del arma', pct: false },
  cdr: { label: 'Reducción de enfriamiento', pct: true },
  area: { label: 'Área de efecto', pct: true },
  projectiles: { label: 'Proyectiles adicionales', pct: false },
  statusChance: { label: 'Prob. de estado alterado', pct: true },
  statusDuration: { label: 'Duración de estados', pct: true },
  goldFind: { label: 'Oro encontrado', pct: true },
  magicFind: { label: 'Hallazgo mágico', pct: true },
  xpGain: { label: 'Experiencia', pct: true },
  thorns: { label: 'Espinas', pct: false },
  dodge: { label: 'Esquiva', pct: true },
  block: { label: 'Bloqueo', pct: true },
};

export function formatStat(key: StatKey, value: number): string {
  const info = STAT_LABELS[key];
  const sign = value >= 0 ? '+' : '−';
  const abs = Math.abs(value);
  if (info.pct) return `${sign}${Math.round(abs * 1000) / 10} % ${info.label}`;
  return `${sign}${Math.round(abs * 10) / 10} ${info.label}`;
}
