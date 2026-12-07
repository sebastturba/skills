import type { HeroData } from '../../characters/HeroData';
import { itemIconUrl } from '../../assets/procedural/items';
import { canEquip, compareItems, itemScore, tooltipLines } from '../../items/stats';
import { CATEGORIES, RARITY_INFO, type Item } from '../../items/types';
import { targetSlot } from '../../equipment/Equipment';
import { CLASSES } from '../../data/classes';
import { el, escapeHtml } from '../dom';

/** Casilla con icono del objeto (inventario, muñeco, tiendas). */
export function itemSlot(item: Item | null | undefined, hero: HeroData, extra = ''): HTMLDivElement {
  const s = el('div', `slot ${extra}`);
  if (!item) return s;
  s.classList.add(`r-${item.rarity}`);
  const img = el('img', '', '', s);
  img.src = itemIconUrl(item.category, RARITY_INFO[item.rarity].color);
  img.alt = item.name;
  img.draggable = false;
  if (!canEquip(item, hero.classId, hero.level).ok) s.classList.add('bad');
  if (item.isNew) el('i', 'new', '', s);
  return s;
}

/** ¿Mejora lo equipado? (flecha verde en el inventario). */
export function isUpgrade(item: Item, hero: HeroData): boolean {
  if (!canEquip(item, hero.classId, hero.level).ok) return false;
  const eq = hero.equipment[targetSlot(hero, item)];
  const primary = CLASSES[hero.classId].primary;
  return !eq || itemScore(item, primary) > itemScore(eq, primary) * 1.03;
}

/** Ficha del objeto con comparación contra lo equipado. */
export function itemTooltip(item: Item, hero: HeroData, compare = true): HTMLDivElement {
  const box = el('div', 'tip');
  const h = el('h3', '', '', box);
  h.textContent = item.name;
  h.style.color = RARITY_INFO[item.rarity].color;
  for (const l of tooltipLines(item, hero.classId, hero.level)) {
    el('div', `line ${l.kind}`, '', box).textContent = l.text;
  }
  if (CATEGORIES[item.category].twoHanded) el('div', 'line base', 'A dos manos', box);
  if (compare) {
    const slot = targetSlot(hero, item);
    const eq = hero.equipment[slot];
    if (eq && eq.uid !== item.uid) {
      const diff = compareItems(item, eq);
      const c = el('div', 'cmp', '', box);
      el('div', 'muted', `Comparado con: ${escapeHtml(eq.name)}`, c);
      for (const d of diff.slice(0, 10)) {
        const v = d.pct ? `${d.delta > 0 ? '+' : '−'}${(Math.abs(d.delta) * 100).toFixed(1)} %` : `${d.delta > 0 ? '+' : '−'}${Math.abs(Math.round(d.delta * 10) / 10)}`;
        el('div', d.delta > 0 ? 'good' : 'bad', `${v} ${escapeHtml(d.label)}`, c);
      }
    } else if (!eq) {
      el('div', 'cmp good', 'Hueco vacío: mejora segura', box);
    }
  }
  return box;
}
