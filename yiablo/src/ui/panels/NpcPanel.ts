import { MAX_POTIONS } from '../../characters/HeroData';
import { Rng } from '../../core/Rng';
import { ZONES } from '../../data/zones';
import {
  buyPotion,
  FORGE_COST,
  forge,
  forgeGold,
  forgeOptions,
  gamble,
  gamblePrice,
  MATERIAL_NAMES,
  potionPrice,
  salvage,
  salvageYield,
  sell,
  sellPrice,
  temper,
  temperCost,
} from '../../items/crafting';
import { CATEGORIES, RARITY_INFO, type ItemCategory } from '../../items/types';
import { QUEST_BY_ID } from '../../quests/QuestData';
import { formatStat } from '../../stats/StatBlock';
import { button, el, escapeHtml, fmt } from '../dom';
import { frame, setActiveTab, type Panel, type PanelContext } from './Panel';
import { itemSlot, itemTooltip } from './ItemView';

const NPCS: Record<string, { name: string; title: string; tabs: Array<[string, string]> }> = {
  maelis: { name: 'Maelis', title: 'Vidente del campamento', tabs: [['talk', 'Hablar']] },
  oswin: { name: 'Oswin', title: 'Comerciante', tabs: [['talk', 'Hablar'], ['buy', 'Comprar'], ['sell', 'Vender'], ['gamble', 'Apostar']] },
  brann: { name: 'Brann', title: 'Herrero', tabs: [['talk', 'Hablar'], ['salvage', 'Despiezar'], ['temper', 'Templar'], ['forge', 'Forjar']] },
};

/** Historia de Maelis según el avance de la campaña. */
const STORY = [
  'El bosque murió primero, viajero. Algo late bajo sus raíces: Morvhal, el ciervo que la maldición pudrió. Mátalo y abriremos el camino a la Cripta.',
  'Bajo el bosque duermen los reyes antiguos. Velkhar, el Rey de Hueso, se ha levantado y sus legiones lo siguen. Rompe su corona.',
  'Valtherion ardió hace cien años. Hoy sus ruinas pertenecen a Ysmera y a su culto de sangre. Ella sabe de dónde viene la ceniza.',
  'Más allá de las ruinas, la tierra es ceniza y fuego. Gorrath, Señor de las Brasas, abrió las puertas a los demonios. Ciérralas.',
  'Solo queda la Fortaleza. Aldren, el Rey Caído, fue nuestro rey: la oscuridad lo ha vaciado y ahora es su voz. Libéralo… o únete a él.',
  'Lo has logrado. Aldren descansa y Valtherion respira. Pero la oscuridad nunca se rinde: las dificultades más altas te esperan en la Piedra de Viaje.',
];

/** Personajes del campamento: historia, tienda y herrería. */
export class NpcPanel implements Panel {
  readonly root: HTMLElement;
  private readonly body: HTMLDivElement;
  private readonly tabs: HTMLDivElement;
  private tab = 'talk';
  private sel = -1;
  private affix = 0;
  private category: ItemCategory = 'ring';
  private readonly rng = new Rng((Date.now() ^ (Math.random() * 0x7fffffff)) >>> 0);

  constructor(private readonly ctx: PanelContext, private readonly npc: string) {
    const info = NPCS[npc] ?? NPCS.maelis;
    const f = frame(`${info.name} · ${info.title}`, ctx, {
      items: info.tabs,
      active: this.tab,
      onTab: (id) => {
        this.tab = id;
        this.sel = -1;
        setActiveTab(this.tabs, id);
        this.render();
      },
    });
    this.root = f.overlay;
    this.body = f.body;
    this.tabs = f.tabs;
    this.render();
  }

  render(): void {
    this.body.innerHTML = '';
    const wrap = el('div', 'npc', '', this.body);
    const left = el('div', 'col scroll', '', wrap);
    const right = el('div', 'shop scroll', '', wrap);
    const { hero } = this.ctx;
    const wallet = el('div', 'wallet', '', left);
    wallet.textContent = `Oro ${fmt(hero.gold)} · ${Object.entries(hero.materials).map(([k, v]) => `${MATERIAL_NAMES[k as keyof typeof MATERIAL_NAMES]} ${v}`).join(' · ')}`;
    switch (this.tab) {
      case 'talk':
        return this.talk(left, right);
      case 'buy':
        return this.buy(left);
      case 'sell':
      case 'salvage':
        return this.inventoryAction(left, right);
      case 'gamble':
        return this.gamble(left, right);
      case 'temper':
        return this.temper(left, right);
      case 'forge':
        return this.forge(left, right);
    }
  }

  private talk(left: HTMLElement, right: HTMLElement): void {
    const { hero } = this.ctx;
    const t = el('div', 'talk', '', left);
    if (this.npc === 'maelis') {
      const chapter = hero.zones.cleared.filter((c) => c >= 0).length;
      t.innerHTML = `<b>Maelis:</b> ${escapeHtml(STORY[Math.min(chapter, STORY.length - 1)])}`;
      // Maelis cura y rellena pociones.
      button('btn', 'Pedir remedios (rellenar pociones)', () => {
        hero.potions = MAX_POTIONS;
        this.ctx.changed();
        this.ctx.toast('Pociones rellenadas', 'info');
        this.render();
      }, left);
    } else if (this.npc === 'oswin') {
      t.innerHTML = '<b>Oswin:</b> Todo tiene un precio, amigo. Pociones, objetos misteriosos… y compro lo que traigas de ahí abajo.';
    } else {
      t.innerHTML = '<b>Brann:</b> Tráeme hierro roto y lo convierto en algo útil. Con los recursos de cada zona forjo piezas dignas de un rey.';
    }
    el('div', 'hint', 'Misiones activas', right);
    for (const p of hero.quests.filter((q) => q.state === 'active')) {
      const q = QUEST_BY_ID[p.id];
      if (q) el('div', 'quest', `<h3>${escapeHtml(q.title)}</h3>${escapeHtml(q.description)}`, right);
    }
  }

  private buy(left: HTMLElement): void {
    const { hero } = this.ctx;
    const price = potionPrice(hero);
    el('div', '', `Poción de vida — ${fmt(price)} oro (llevas ${hero.potions}/${MAX_POTIONS})`, left);
    const b = button('btn', 'Comprar poción', () => {
      const r = buyPotion(hero);
      if (!r.ok) this.ctx.toast(r.reason!, 'warn');
      else this.ctx.audio.sfx('gold');
      this.ctx.changed();
      this.render();
    }, left);
    b.disabled = hero.potions >= MAX_POTIONS || hero.gold < price;
  }

  /** Lista del inventario para vender o despiezar. */
  private inventoryAction(left: HTMLElement, right: HTMLElement): void {
    const { hero } = this.ctx;
    const selling = this.tab === 'sell';
    el('div', 'hint', selling ? 'Elige un objeto para venderlo.' : 'Elige un objeto para despiezarlo en materiales.', left);
    const grid = el('div', 'grid', '', left);
    hero.inventory.forEach((it, i) => {
      const s = itemSlot(it, hero, i === this.sel ? 'sel' : '');
      s.addEventListener('click', () => {
        this.sel = it ? i : -1;
        this.render();
      });
      grid.appendChild(s);
    });
    const item = hero.inventory[this.sel];
    if (!item) return;
    right.appendChild(itemTooltip(item, hero));
    if (selling) {
      button('btn', `Vender por ${fmt(sellPrice(item))} oro`, () => {
        sell(hero, this.sel);
        this.ctx.audio.sfx('gold');
        this.sel = -1;
        this.ctx.changed();
        this.render();
      }, right);
    } else {
      const y = Object.entries(salvageYield(item)).map(([k, v]) => `${v} ${MATERIAL_NAMES[k as keyof typeof MATERIAL_NAMES]}`).join(', ');
      button('btn', `Despiezar (+${y})`, () => {
        salvage(hero, this.sel);
        this.ctx.audio.sfx('salvage');
        this.sel = -1;
        this.ctx.changed();
        this.render();
      }, right);
    }
  }

  private categoryPicker(parent: HTMLElement): void {
    const row = el('div', 'row', '', parent);
    for (const [id, c] of Object.entries(CATEGORIES) as Array<[ItemCategory, (typeof CATEGORIES)[ItemCategory]]>) {
      if (c.classes && !c.classes.includes(this.ctx.hero.classId)) continue;
      button(`btn small${this.category === id ? ' on' : ''}`, c.plural, () => {
        this.category = id;
        this.render();
      }, row);
    }
  }

  private showResult(right: HTMLElement, r: { ok: boolean; reason?: string; item?: { rarity: string } }): void {
    if (!r.ok) {
      this.ctx.toast(r.reason ?? 'No es posible', 'warn');
      return;
    }
    if (r.item && (r.item.rarity === 'legendary' || r.item.rarity === 'unique')) this.ctx.audio.sfx('legendary');
    else this.ctx.audio.sfx('forge');
    this.ctx.changed();
    this.render();
    void right;
  }

  private gamble(left: HTMLElement, right: HTMLElement): void {
    const { hero } = this.ctx;
    const price = gamblePrice(hero);
    el('div', 'talk', `<b>Oswin:</b> Un objeto envuelto en tela. Mágico como mínimo… ¿y si es legendario? ${fmt(price)} oro.`, left);
    this.categoryPicker(left);
    const b = button('btn', `Apostar (${fmt(price)} oro)`, () => {
      const r = gamble(hero, this.category, this.rng);
      if (r.ok && r.item) this.ctx.toast(r.item.name, 'item', RARITY_INFO[r.item.rarity].color);
      this.showResult(right, r);
    }, left);
    b.disabled = hero.gold < price;
  }

  private temper(left: HTMLElement, right: HTMLElement): void {
    const { hero } = this.ctx;
    el('div', 'hint', 'Templar vuelve a tirar un afijo del objeto elegido (inventario o equipado).', left);
    const pool = [...hero.inventory.map((it, i) => ({ it, key: i })), ...Object.values(hero.equipment).map((it, i) => ({ it, key: 100 + i }))];
    const grid = el('div', 'grid', '', left);
    for (const { it, key } of pool) {
      if (!it || it.rarity === 'normal' || it.rarity === 'unique') continue;
      const s = itemSlot(it, hero, key === this.sel ? 'sel' : '');
      s.addEventListener('click', () => {
        this.sel = key;
        this.affix = 0;
        this.render();
      });
      grid.appendChild(s);
    }
    const item = pool.find((p) => p.key === this.sel)?.it;
    if (!item) return;
    right.appendChild(itemTooltip(item, hero, false));
    const row = el('div', 'col', '', right);
    item.affixes.forEach((a, i) => {
      button(`btn small${i === this.affix ? ' on' : ''}`, formatStat(a.stat, a.value), () => {
        this.affix = i;
        this.render();
      }, row);
    });
    const cost = temperCost(item);
    const mats = Object.entries(cost.mats).map(([k, v]) => `${v} ${MATERIAL_NAMES[k as keyof typeof MATERIAL_NAMES]}`).join(', ');
    button('btn', `Templar (${fmt(cost.gold)} oro, ${mats})`, () => {
      const r = temper(hero, item, this.affix, this.rng);
      this.showResult(right, r);
    }, right);
  }

  private forge(left: HTMLElement, right: HTMLElement): void {
    const { hero } = this.ctx;
    el('div', 'talk', `<b>Brann:</b> Con ${FORGE_COST} unidades del recurso de una zona te forjo una pieza. Cuanto más profunda la zona, mejor la pieza.`, left);
    this.categoryPicker(left);
    for (const o of forgeOptions()) {
      if (o.zone > hero.zones.unlocked) continue;
      const have = hero.shards[o.resource] ?? 0;
      const gold = forgeGold(hero, o.zone);
      const row = el('div', 'attr', '', right);
      const b = el('b', '', escapeHtml(o.name), row);
      el('small', '', `${escapeHtml(ZONES[o.zone].name)} · mínimo ${RARITY_INFO[o.minRarity].name} · tienes ${have}`, b);
      const btn = button('btn small', `Forjar (${fmt(gold)} oro)`, () => {
        const r = forge(hero, o.zone, this.category, this.rng);
        if (r.ok && r.item) this.ctx.toast(r.item.name, 'item', RARITY_INFO[r.item.rarity].color);
        this.showResult(right, r);
      }, row);
      btn.disabled = have < FORGE_COST || hero.gold < gold;
    }
  }
}
