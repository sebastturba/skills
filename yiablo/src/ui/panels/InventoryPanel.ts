import { equipFromInventory, unequip } from '../../equipment/Equipment';
import { removeAt, sortInventory } from '../../inventory/Inventory';
import { MATERIAL_NAMES } from '../../items/crafting';
import { EQUIP_SLOTS, SLOT_NAMES, type EquipSlot } from '../../items/types';
import { button, el, fmt } from '../dom';
import { ICONS } from '../icons';
import { frame, type Panel, type PanelContext } from './Panel';
import { isUpgrade, itemSlot, itemTooltip } from './ItemView';

type Sel = { from: 'inv'; index: number } | { from: 'eq'; slot: EquipSlot } | null;

/** Inventario: muñeco de equipo, 40 casillas y ficha con comparación. */
export class InventoryPanel implements Panel {
  readonly root: HTMLElement;
  private readonly body: HTMLDivElement;
  private sel: Sel = null;
  private confirmDrop = false;

  constructor(private readonly ctx: PanelContext) {
    const f = frame('Inventario', ctx);
    this.root = f.overlay;
    this.body = f.body;
    this.render();
  }

  render(): void {
    const { hero } = this.ctx;
    this.body.innerHTML = '';
    const wrap = el('div', 'inv', '', this.body);

    const doll = el('div', 'doll', '', wrap);
    for (const slot of EQUIP_SLOTS) {
      const it = hero.equipment[slot];
      const s = itemSlot(it, hero);
      if (!it) el('span', 'lab', SLOT_NAMES[slot], s);
      if (this.sel?.from === 'eq' && this.sel.slot === slot) s.classList.add('sel');
      s.addEventListener('click', () => this.select({ from: 'eq', slot }));
      doll.appendChild(s);
    }

    const mid = el('div', 'col scroll', '', wrap);
    const grid = el('div', 'grid', '', mid);
    hero.inventory.forEach((it, i) => {
      const s = itemSlot(it, hero);
      if (it && isUpgrade(it, hero)) el('span', 'up', '▲', s);
      if (this.sel?.from === 'inv' && this.sel.index === i) s.classList.add('sel');
      s.addEventListener('click', () => this.select({ from: 'inv', index: i }));
      grid.appendChild(s);
    });
    const foot = el('div', 'row', '', mid);
    el('div', 'wallet', `${ICONS.gold.replace('<svg', '<svg width="14" height="14"')} ${fmt(hero.gold)} · Pociones ${hero.potions}`, foot);
    const mats = Object.entries(hero.materials).map(([k, v]) => `${MATERIAL_NAMES[k as keyof typeof MATERIAL_NAMES]} ${v}`).join(' · ');
    el('div', 'hint', mats, foot);
    button('btn small', 'Ordenar', () => {
      sortInventory(hero);
      this.sel = null;
      this.ctx.changed();
      this.render();
    }, foot);

    const detail = el('div', 'detail scroll', '', wrap);
    this.renderDetail(detail);
  }

  private select(s: Sel): void {
    const { hero } = this.ctx;
    const same = JSON.stringify(s) === JSON.stringify(this.sel);
    // Segundo toque: equipar / quitar.
    if (same && s) {
      if (s.from === 'inv' && hero.inventory[s.index]) this.equip(s.index);
      else if (s.from === 'eq' && hero.equipment[s.slot]) this.unequip(s.slot);
      return;
    }
    if (s?.from === 'inv') {
      const it = hero.inventory[s.index];
      if (it?.isNew) {
        it.isNew = false;
        this.ctx.changed();
      }
    }
    this.sel = s;
    this.confirmDrop = false;
    this.render();
  }

  private equip(index: number): void {
    const r = equipFromInventory(this.ctx.hero, index);
    if (!r.ok) this.ctx.toast(r.reason ?? 'No se puede equipar', 'warn');
    else {
      this.ctx.audio.sfx('equip');
      this.sel = null;
    }
    this.ctx.changed();
    this.render();
  }

  private unequip(slot: EquipSlot): void {
    const r = unequip(this.ctx.hero, slot);
    if (!r.ok) this.ctx.toast(r.reason ?? 'No se puede quitar', 'warn');
    else this.ctx.audio.sfx('equip');
    this.sel = null;
    this.ctx.changed();
    this.render();
  }

  private renderDetail(box: HTMLElement): void {
    const { hero } = this.ctx;
    const s = this.sel;
    const item = !s ? null : s.from === 'inv' ? hero.inventory[s.index] : hero.equipment[s.slot];
    if (!s || !item) {
      el('div', 'hint', 'Toca un objeto para ver su ficha. Toca dos veces para equiparlo o quitártelo. ▲ indica una mejora.', box);
      return;
    }
    box.appendChild(itemTooltip(item, hero, s.from === 'inv'));
    const row = el('div', 'row', '', box);
    if (s.from === 'inv') {
      button('btn', 'Equipar', () => this.equip(s.index), row);
      button(`btn danger`, this.confirmDrop ? '¿Seguro?' : 'Tirar', () => {
        if (!this.confirmDrop) {
          this.confirmDrop = true;
          this.render();
          return;
        }
        const it = removeAt(hero, s.index);
        if (it) this.ctx.hooks.dropItem(it);
        this.sel = null;
        this.ctx.changed();
        this.render();
      }, row);
    } else {
      button('btn', 'Quitar', () => this.unequip(s.slot), row);
    }
  }
}
