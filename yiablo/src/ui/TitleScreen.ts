import { createHero, type HeroData } from '../characters/HeroData';
import type { ClassId } from '../core/types';
import { Session } from '../core/Session';
import { CLASSES } from '../data/classes';
import { LOOKS } from '../data/looks';
import { ZONES } from '../data/zones';
import { FRAME_H, FRAME_W, FRAMES_PER_ROW, paintSheet } from '../assets/procedural/rig/Sheet';
import { SaveSystem, SLOT_COUNT } from '../save/SaveSystem';
import { settingsForm } from './panels/MenuPanel';
import { button, el, escapeHtml } from './dom';

const PREVIEW_SCALE = 2;
const CLASS_ORDER: ClassId[] = ['warrior', 'sorcerer', 'hunter'];

/** Dibuja la hoja de un héroe una vez y devuelve un lienzo con ella. */
const sheetCache = new Map<string, HTMLCanvasElement>();
function heroSheet(classId: ClassId): HTMLCanvasElement {
  let c = sheetCache.get(classId);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = FRAME_W * PREVIEW_SCALE * FRAMES_PER_ROW;
  c.height = FRAME_H * PREVIEW_SCALE * 2;
  paintSheet(c.getContext('2d')!, LOOKS[CLASSES[classId].look].spec, PREVIEW_SCALE);
  sheetCache.set(classId, c);
  return c;
}

/**
 * Pantalla de título en DOM: continuar, nueva partida (clase + nombre),
 * cargar/borrar ranuras y ajustes.
 */
export class TitleScreen {
  private root: HTMLDivElement | null = null;
  private anim = 0;
  private cls: ClassId = 'warrior';

  constructor(private readonly app: HTMLElement, private readonly onStart: (hero: HeroData, slot: number) => void, private readonly onSettings: () => void) {}

  show(): void {
    this.hide();
    this.root = el('div', 'title', '', this.app);
    this.main();
  }

  hide(): void {
    clearInterval(this.anim);
    this.root?.remove();
    this.root = null;
  }

  private clear(): HTMLDivElement {
    clearInterval(this.anim);
    this.root!.innerHTML = '';
    return this.root!;
  }

  private logo(r: HTMLElement): void {
    el('div', 'logo', '<h1>ASHENFALL</h1><p>ECOS DE LA OSCURIDAD</p>', r);
  }

  private main(): void {
    const r = this.clear();
    this.logo(r);
    const menu = el('div', 'menu', '', r);
    const last = SaveSystem.lastSlot();
    const lastHero = last >= 0 ? SaveSystem.load(last) : null;
    if (lastHero) {
      const b = button('btn', '', () => this.onStart(lastHero, last), menu);
      b.innerHTML = `Continuar<br><small class="muted">${escapeHtml(lastHero.name)} · ${CLASSES[lastHero.classId].name} nv. ${lastHero.level}</small>`;
      b.dataset.test = 'continue';
    }
    button('btn', 'Nueva partida', () => this.newGame(), menu).dataset.test = 'new';
    if (SaveSystem.list().some(Boolean)) button('btn', 'Cargar partida', () => this.load(), menu);
    button('btn', 'Ajustes', () => this.settings(), menu);
    el('div', 'credits', 'Juego original · arte, música y efectos generados por código', r);
  }

  private newGame(): void {
    const r = this.clear();
    el('h2', '', 'Elige tu clase', r).style.cssText = 'font-weight:normal;color:var(--gold-hi);letter-spacing:.12em;font-size:16px';
    const grid = el('div', 'classes', '', r);
    const canvases: Array<{ id: ClassId; c: HTMLCanvasElement }> = [];
    for (const id of CLASS_ORDER) {
      const cls = CLASSES[id];
      const card = el('button', `cls${id === this.cls ? ' sel' : ''}`, '', grid);
      card.type = 'button';
      card.dataset.test = `class-${id}`;
      const c = el('canvas', '', '', card);
      c.width = FRAME_W * PREVIEW_SCALE;
      c.height = FRAME_H * PREVIEW_SCALE;
      canvases.push({ id, c });
      el('h3', '', cls.name, card);
      el('p', '', escapeHtml(cls.description), card);
      el('p', '', `Recurso: ${escapeHtml(cls.resourceName)}`, card);
      card.addEventListener('click', () => {
        this.cls = id;
        for (const ch of Array.from(grid.children)) ch.classList.remove('sel');
        card.classList.add('sel');
      });
    }
    // Animación de reposo / ataque en las tarjetas.
    let frame = 0;
    const draw = () => {
      frame++;
      for (const { id, c } of canvases) {
        const ctx = c.getContext('2d')!;
        ctx.clearRect(0, 0, c.width, c.height);
        const sel = id === this.cls;
        // idle: columnas 0-1; attack: columnas 6-9.
        const col = sel && frame % 12 >= 8 ? 6 + (frame % 4) : frame % 2;
        const fw = FRAME_W * PREVIEW_SCALE;
        ctx.drawImage(heroSheet(id), col * fw, 0, fw, FRAME_H * PREVIEW_SCALE, 0, 0, fw, FRAME_H * PREVIEW_SCALE);
      }
    };
    draw();
    this.anim = window.setInterval(draw, 260);

    const row = el('div', 'row', '', r);
    const input = el('input', '', '', row);
    input.type = 'text';
    input.maxLength = 16;
    input.placeholder = 'Nombre del héroe';
    input.value = '';
    input.setAttribute('aria-label', 'Nombre del héroe');
    const start = button('btn', 'Comenzar', () => {
      const name = input.value.trim() || CLASSES[this.cls].name;
      const slots = SaveSystem.list();
      const free = slots.findIndex((s) => !s);
      if (free >= 0) this.create(name, free);
      else this.pickSlot(name);
    }, row);
    start.dataset.test = 'start';
    button('btn', 'Volver', () => this.main(), row);
  }

  private create(name: string, slot: number): void {
    const hero = createHero(this.cls, name, `h${Date.now().toString(36)}`);
    this.onStart(hero, slot);
  }

  private pickSlot(name: string): void {
    const r = this.clear();
    el('div', 'muted', 'Las tres ranuras están ocupadas. Elige una para sobrescribir:', r);
    this.slotList(r, (slot) => this.create(name, slot), 'Sobrescribir');
    button('btn', 'Volver', () => this.newGame(), r);
  }

  private load(): void {
    const r = this.clear();
    el('h2', '', 'Cargar partida', r).style.cssText = 'font-weight:normal;color:var(--gold-hi);letter-spacing:.12em;font-size:16px';
    this.slotList(r, (slot) => {
      const h = SaveSystem.load(slot);
      if (h) this.onStart(h, slot);
    }, 'Jugar', true);
    button('btn', 'Volver', () => this.main(), r);
  }

  private slotList(r: HTMLElement, onPick: (slot: number) => void, label: string, allowDelete = false): void {
    const list = el('div', 'slots', '', r);
    for (let i = 0; i < SLOT_COUNT; i++) {
      const h = SaveSystem.load(i);
      const row = el('div', 'slotrow', '', list);
      const info = el('div', 'info', '', row);
      if (!h) {
        info.innerHTML = `Ranura ${i + 1}<small>Vacía</small>`;
        if (label === 'Sobrescribir') button('btn small', 'Usar', () => onPick(i), row);
        continue;
      }
      const zone = ZONES[Math.min(h.zones.unlocked, ZONES.length - 1)].name;
      const hours = Math.floor(h.stats.playMs / 3600000);
      const mins = Math.floor((h.stats.playMs / 60000) % 60);
      info.innerHTML = `${escapeHtml(h.name)} · ${CLASSES[h.classId].name} nv. ${h.level}<small>${escapeHtml(zone)} · ${hours} h ${mins} min · ${new Date(h.updatedAt).toLocaleDateString('es-ES')}</small>`;
      button('btn small', label, () => onPick(i), row);
      if (allowDelete) {
        let armed = false;
        const del = button('btn small danger', 'Borrar', () => {
          if (!armed) {
            armed = true;
            del.textContent = '¿Seguro?';
            return;
          }
          SaveSystem.remove(i);
          this.load();
        }, row);
      }
    }
  }

  private settings(): void {
    const r = this.clear();
    const box = el('div', 'panel', '', r);
    box.style.cssText = 'max-width:520px;max-height:70vh';
    settingsForm(box, Session.settings, () => {
      Session.saveSettings();
      this.onSettings();
    });
    button('btn', 'Volver', () => this.main(), r);
  }
}
