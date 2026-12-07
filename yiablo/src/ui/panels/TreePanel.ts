import { unlockedSkills } from '../../characters/HeroData';
import { CLASSES } from '../../data/classes';
import { SKILLS } from '../../data/skills';
import { TREES } from '../../data/trees';
import { respecCost } from '../../items/crafting';
import { canAllocate, canRefund, nodeEffects, type TreeNode } from '../../skills/SkillTree';
import { button, el, escapeHtml, fmt } from '../dom';
import { icon } from '../icons';
import { frame, type Panel, type PanelContext } from './Panel';

const NS = 'http://www.w3.org/2000/svg';
const R: Record<TreeNode['kind'], number> = { start: 20, minor: 9, mod: 11, skill: 15, notable: 14, keystone: 19 };

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, parent?: Element): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  parent?.appendChild(e);
  return e;
}

/** Coste en oro de quitar un nodo (los puntos se recuperan). */
function refundCost(level: number): number {
  return 5 + level * 3;
}

/**
 * Árbol de habilidades visual (constelación). Arrastrar para mover,
 * pellizcar o rueda para acercar. Debajo, el reparto de los 4 botones.
 */
export class TreePanel implements Panel {
  readonly root: HTMLElement;
  private readonly body: HTMLDivElement;
  private readonly area: HTMLDivElement;
  private readonly svg: SVGSVGElement;
  private readonly g: SVGGElement;
  private readonly info: HTMLDivElement;
  private readonly pts: HTMLDivElement;
  private readonly loadout: HTMLDivElement;
  private selected: string | null = null;
  private slot = 0;
  private view = { x: 0, y: 0, k: 0.55 };
  private pointers = new Map<number, { x: number; y: number }>();
  private moved = 0;
  private pinch = 0;

  constructor(private readonly ctx: PanelContext) {
    const f = frame('Árbol de habilidades', ctx);
    this.root = f.overlay;
    this.body = f.body;
    this.area = el('div', 'tree', '', this.body);
    this.svg = svgEl('svg', {}, this.area) as SVGSVGElement;
    this.g = svgEl('g', {}, this.svg);
    this.pts = el('div', 'pts', '', this.area);
    this.info = el('div', 'info hidden', '', this.area);
    this.loadout = el('div', 'loadout', '', this.area);
    this.bindPanZoom();
    requestAnimationFrame(() => this.center());
    this.render();
  }

  private center(): void {
    const r = this.area.getBoundingClientRect();
    this.view.k = Math.max(0.3, Math.min(1, Math.min(r.width / 1200, r.height / 760)));
    this.view.x = r.width / 2;
    this.view.y = r.height / 2 - 20;
    this.applyView();
  }

  private applyView(): void {
    this.g.setAttribute('transform', `translate(${this.view.x},${this.view.y}) scale(${this.view.k})`);
  }

  private bindPanZoom(): void {
    const a = this.area;
    a.addEventListener('pointerdown', (e) => {
      if ((e.target as Element).closest('.info, .loadout')) return;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.moved = 0;
      if (this.pointers.size === 2) this.pinch = this.pinchDist();
    });
    a.addEventListener('pointermove', (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      if (this.pointers.size === 1) {
        this.moved += Math.abs(dx) + Math.abs(dy);
        // Captura solo al arrastrar: un toque simple sigue llegando al nodo.
        if (this.moved > 8 && !a.hasPointerCapture(e.pointerId)) a.setPointerCapture(e.pointerId);
        this.view.x += dx;
        this.view.y += dy;
      } else if (this.pointers.size === 2) {
        const d = this.pinchDist();
        if (this.pinch > 0) this.zoomAt(d / this.pinch, this.pinchCenter());
        this.pinch = d;
        this.moved = 99;
      }
      this.applyView();
    });
    const up = (e: PointerEvent) => {
      this.pointers.delete(e.pointerId);
      this.pinch = this.pointers.size === 2 ? this.pinchDist() : 0;
    };
    a.addEventListener('pointerup', up);
    a.addEventListener('pointercancel', up);
    a.addEventListener('wheel', (e) => {
      e.preventDefault();
      const r = a.getBoundingClientRect();
      this.zoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, { x: e.clientX - r.left, y: e.clientY - r.top });
      this.applyView();
    }, { passive: false });
  }

  private pinchDist(): number {
    const [a, b] = [...this.pointers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }

  private pinchCenter(): { x: number; y: number } {
    const [a, b] = [...this.pointers.values()];
    const r = this.area.getBoundingClientRect();
    return { x: (a.x + b.x) / 2 - r.left, y: (a.y + b.y) / 2 - r.top };
  }

  private zoomAt(f: number, at: { x: number; y: number }): void {
    const k = Math.max(0.25, Math.min(2.2, this.view.k * f));
    const real = k / this.view.k;
    this.view.x = at.x - (at.x - this.view.x) * real;
    this.view.y = at.y - (at.y - this.view.y) * real;
    this.view.k = k;
  }

  render(): void {
    const { hero } = this.ctx;
    const tree = TREES[hero.classId];
    const alloc = new Set(hero.tree);
    const color = Object.fromEntries(tree.branches.map((b) => [b.id, b.color]));
    this.g.innerHTML = '';
    // Enlaces.
    const drawn = new Set<string>();
    for (const n of Object.values(tree.nodes)) {
      for (const l of n.links) {
        const key = n.id < l ? `${n.id}|${l}` : `${l}|${n.id}`;
        if (drawn.has(key)) continue;
        drawn.add(key);
        const m = tree.nodes[l];
        const on = alloc.has(n.id) && alloc.has(l);
        const can = (alloc.has(n.id) || alloc.has(l)) && !on;
        svgEl('line', { x1: n.x, y1: n.y, x2: m.x, y2: m.y, stroke: on ? '#f2d58a' : can ? '#8a6a3a' : '#3a2a20', 'stroke-width': on ? 6 : 4 }, this.g);
      }
    }
    // Nodos.
    for (const n of Object.values(tree.nodes)) {
      const on = alloc.has(n.id);
      const can = canAllocate(tree, alloc, n.id);
      const gN = svgEl('g', { transform: `translate(${n.x},${n.y})`, style: 'cursor:pointer' }, this.g);
      const r = R[n.kind];
      const bc = color[n.branch] ?? '#c9a25a';
      if (n.id === this.selected) svgEl('circle', { r: r + 9, fill: 'none', stroke: '#fff', 'stroke-width': 3, opacity: 0.8 }, gN);
      if (can && hero.skillPoints > 0) svgEl('circle', { r: r + 5, fill: 'none', stroke: '#f2d58a', 'stroke-width': 2, opacity: 0.7, 'stroke-dasharray': '4 4' }, gN);
      const shape = n.kind === 'keystone' || n.kind === 'notable' ? 'rect' : 'circle';
      if (shape === 'rect') {
        svgEl('rect', { x: -r, y: -r, width: r * 2, height: r * 2, transform: 'rotate(45)', fill: on ? bc : '#140c0a', stroke: on ? '#f2d58a' : bc, 'stroke-width': 3 }, gN);
      } else {
        svgEl('circle', { r, fill: on ? bc : '#140c0a', stroke: on ? '#f2d58a' : n.kind === 'start' ? '#c9a25a' : bc, 'stroke-width': n.kind === 'minor' ? 2 : 3 }, gN);
      }
      if (n.skill) {
        const fo = svgEl('foreignObject', { x: -11, y: -11, width: 22, height: 22 }, gN);
        const d = document.createElement('div');
        d.style.cssText = `width:22px;height:22px;color:${on ? '#140c0a' : '#f2d58a'}`;
        d.innerHTML = icon(SKILLS[n.skill]?.icon ?? 'lock');
        fo.appendChild(d);
      }
      // Área de toque generosa.
      const hit = svgEl('circle', { r: Math.max(r + 8, 22), fill: 'transparent' }, gN);
      hit.addEventListener('click', () => {
        if (this.moved > 8) return;
        this.selected = n.id;
        this.render();
      });
    }
    this.pts.textContent = `Puntos de habilidad: ${hero.skillPoints}`;
    this.renderInfo();
    this.renderLoadout();
  }

  private renderInfo(): void {
    const { hero } = this.ctx;
    const tree = TREES[hero.classId];
    const n = this.selected ? tree.nodes[this.selected] : null;
    this.info.classList.toggle('hidden', !n);
    if (!n) return;
    const alloc = new Set(hero.tree);
    this.info.innerHTML = '';
    el('h3', '', escapeHtml(n.name), this.info);
    const kinds: Record<string, string> = { start: 'Inicio', minor: 'Menor', mod: 'Modificador', skill: 'Habilidad', notable: 'Notable', keystone: 'Piedra angular' };
    el('div', 'hint', `${kinds[n.kind]} · ${tree.branches.find((b) => b.id === n.branch)?.name ?? ''}`, this.info);
    for (const line of nodeEffects(n)) el('div', '', escapeHtml(line), this.info);
    if (n.skill) {
      const s = SKILLS[n.skill];
      if (s) el('div', 'hint', escapeHtml(s.description), this.info);
    }
    const row = el('div', 'row', '', this.info);
    row.style.marginTop = '6px';
    if (!alloc.has(n.id)) {
      const b = button('btn small', 'Asignar (1 punto)', () => {
        if (hero.skillPoints <= 0) return this.ctx.toast('No tienes puntos de habilidad', 'warn');
        if (!canAllocate(tree, alloc, n.id)) return this.ctx.toast('Debe estar conectado a un nodo asignado', 'warn');
        hero.tree.push(n.id);
        hero.skillPoints--;
        // Habilidad nueva: al primer hueco libre.
        if (n.skill && !hero.loadout.includes(n.skill)) {
          const free = hero.loadout.indexOf(null);
          if (free >= 0) hero.loadout[free] = n.skill;
        }
        this.ctx.audio.sfx('allocate');
        this.ctx.changed();
        this.render();
      }, row);
      b.disabled = hero.skillPoints <= 0 || !canAllocate(tree, alloc, n.id);
    } else if (n.id !== tree.start) {
      const cost = refundCost(hero.level);
      const b = button('btn small danger', `Quitar (${cost} oro)`, () => {
        if (!canRefund(tree, alloc, n.id)) return this.ctx.toast('Dejaría nodos desconectados', 'warn');
        if (hero.gold < cost) return this.ctx.toast('Oro insuficiente', 'warn');
        hero.gold -= cost;
        hero.tree = hero.tree.filter((id) => id !== n.id);
        hero.skillPoints++;
        this.cleanLoadout();
        this.ctx.changed();
        this.render();
      }, row);
      b.disabled = !canRefund(tree, alloc, n.id);
    }
    const all = hero.tree.length - 1;
    if (all > 0) {
      const cost = respecCost(hero);
      button('btn small danger', `Reiniciar árbol (${fmt(cost)})`, () => {
        if (hero.gold < cost) return this.ctx.toast('Oro insuficiente', 'warn');
        hero.gold -= cost;
        hero.skillPoints += all;
        hero.tree = [tree.start];
        this.cleanLoadout();
        this.selected = null;
        this.ctx.changed();
        this.render();
      }, row);
    }
  }

  /** Quita de los botones las habilidades que ya no están desbloqueadas. */
  private cleanLoadout(): void {
    const hero = this.ctx.hero;
    const ok = new Set(unlockedSkills(hero));
    hero.loadout = hero.loadout.map((id) => (id && ok.has(id) ? id : null));
  }

  private renderLoadout(): void {
    const { hero } = this.ctx;
    const cls = CLASSES[hero.classId];
    this.loadout.innerHTML = '';
    el('div', 'hint', `Botones de habilidad (básico: ${SKILLS[cls.basicSkill].name})`, this.loadout);
    const slots = el('div', 'lslots', '', this.loadout);
    hero.loadout.forEach((id, i) => {
      const s = button(`lslot${i === this.slot ? ' sel' : ''}`, id ? icon(SKILLS[id].icon) : '', () => {
        this.slot = i;
        this.renderLoadout();
      }, slots, id ? SKILLS[id].name : `Hueco ${i + 1}`);
      el('span', 'k', String(i + 1), s);
    });
    const avail = el('div', 'skills-avail', '', this.loadout);
    for (const id of unlockedSkills(hero)) {
      const s = SKILLS[id];
      const b = button(`btn small${hero.loadout[this.slot] === id ? ' on' : ''}`, `${s.name}`, () => {
        const prev = hero.loadout.indexOf(id);
        if (prev >= 0) hero.loadout[prev] = hero.loadout[this.slot];
        hero.loadout[this.slot] = id;
        this.ctx.changed();
        this.renderLoadout();
      }, avail);
      b.title = s.description;
    }
    if (hero.loadout[this.slot]) {
      button('btn small danger', 'Vaciar', () => {
        hero.loadout[this.slot] = null;
        this.ctx.changed();
        this.renderLoadout();
      }, avail);
    }
  }
}
