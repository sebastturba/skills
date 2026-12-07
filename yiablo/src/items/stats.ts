import type { ClassId } from '../core/types';
import { addStats, formatStat, type StatBlock, type StatKey } from '../stats/StatBlock';
import { BASE_BY_ID } from './bases';
import { POWERS } from './powers';
import { CATEGORIES, RARITY_INFO, type Item } from './types';

/** Estadísticas totales que aporta un objeto equipado. */
export function itemStats(item: Item): StatBlock {
  const out: StatBlock = {};
  addStats(out, item.implicit);
  for (const a of item.affixes) out[a.stat] = (out[a.stat] ?? 0) + a.value;
  if (item.armor) out.armor = (out.armor ?? 0) + item.armor;
  const power = item.power ? POWERS[item.power] : undefined;
  if (power?.stats) addStats(out, power.stats);
  return out;
}

export function canEquip(item: Item, classId: ClassId, level: number): { ok: boolean; reason?: string } {
  const cls = CATEGORIES[item.category].classes;
  if (cls && !cls.includes(classId)) return { ok: false, reason: 'Tu clase no puede usarlo' };
  if (level < item.reqLevel) return { ok: false, reason: `Requiere nivel ${item.reqLevel}` };
  return { ok: true };
}

export function weaponStyle(item: Item | undefined): string | undefined {
  return item ? BASE_BY_ID[item.base]?.style : undefined;
}

export function averageDamage(item: Item): number {
  return item.damage ? (item.damage.min + item.damage.max) / 2 : 0;
}

/** Líneas de texto de un objeto para la ficha de la interfaz. */
export interface TooltipLine {
  text: string;
  kind: 'base' | 'affix' | 'implicit' | 'power' | 'flavor' | 'req' | 'bad';
}

export function tooltipLines(item: Item, classId?: ClassId, level?: number): TooltipLine[] {
  const lines: TooltipLine[] = [];
  const cat = CATEGORIES[item.category];
  lines.push({ text: `${RARITY_INFO[item.rarity].name} · ${cat.name} · Nv. objeto ${item.itemLevel}`, kind: 'base' });
  if (item.damage) lines.push({ text: `Daño: ${item.damage.min}–${item.damage.max}`, kind: 'base' });
  if (item.armor) lines.push({ text: `Armadura: ${item.armor}`, kind: 'base' });
  for (const [k, v] of Object.entries(item.implicit)) lines.push({ text: formatStat(k as StatKey, v as number), kind: 'implicit' });
  for (const a of item.affixes) lines.push({ text: formatStat(a.stat, a.value), kind: 'affix' });
  if (item.power) {
    const p = POWERS[item.power];
    if (p) lines.push({ text: p.description, kind: 'power' });
  }
  if (item.flavor) lines.push({ text: `«${item.flavor}»`, kind: 'flavor' });
  if (classId !== undefined && level !== undefined) {
    const eq = canEquip(item, classId, level);
    if (!eq.ok) lines.push({ text: eq.reason!, kind: 'bad' });
    else lines.push({ text: `Requiere nivel ${item.reqLevel}`, kind: 'req' });
  }
  return lines;
}

/**
 * Diferencias entre un objeto y el equipado (positivo = mejora).
 * Incluye daño medio del arma y armadura además de los afijos.
 */
export function compareItems(candidate: Item, equipped: Item | undefined): Array<{ label: string; delta: number; pct: boolean }> {
  const a = itemStats(candidate);
  const b = equipped ? itemStats(equipped) : {};
  const out: Array<{ label: string; delta: number; pct: boolean }> = [];
  const dmgDelta = averageDamage(candidate) - (equipped ? averageDamage(equipped) : 0);
  if (candidate.damage || equipped?.damage) out.push({ label: 'Daño medio del arma', delta: Math.round(dmgDelta * 10) / 10, pct: false });
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<StatKey>;
  for (const k of keys) {
    const d = (a[k] ?? 0) - (b[k] ?? 0);
    if (Math.abs(d) < 1e-6) continue;
    out.push({ label: formatStat(k, d).replace(/^[+−]\S+\s(%\s)?/, ''), delta: d, pct: formatStat(k, 1).includes('%') });
  }
  return out;
}

/** Puntuación aproximada para la flecha de mejora/empeora del inventario. */
export function itemScore(item: Item, primary: 'strength' | 'dexterity' | 'intelligence'): number {
  const s = itemStats(item);
  const v = (k: StatKey) => s[k] ?? 0;
  return (
    averageDamage(item) * 3 +
    (item.armor ?? 0) * 0.5 +
    v(primary) * 1.2 +
    v('vitality') * 1 +
    v('life') * 0.25 +
    (v('damage') + v('critChance') * 2 + v('critMulti') * 0.6 + v('attackSpeed') * 1.5) * 100 +
    (v('resFire') + v('resCold') + v('resLightning') + v('resPoison') + v('resAll') * 4) * 40 +
    v('lifePct') * 150 +
    v('armorPct') * 60 +
    v('moveSpeed') * 120 +
    v('cdr') * 150 +
    (item.power ? 25 : 0)
  );
}
