import { createInputState, type InputState } from '../input/InputState';
import { SKILLS } from '../data/skills';
import { el } from './dom';
import { ICONS, icon } from './icons';

/** Radio máximo del recorrido del joystick, en px CSS. */
const JOY_RADIUS = 52;
const DEAD_ZONE = 0.14;

interface ActionButton {
  el: HTMLButtonElement;
  cd: HTMLDivElement;
  lastFraction: number;
}

export interface SlotView {
  id: string | null;
  cooldown: number;
  affordable: boolean;
}

/**
 * Controles táctiles en DOM: joystick dinámico a la izquierda (aparece donde
 * se toca), ataque, esquiva, 4 habilidades, poción y botón contextual de
 * interacción a la derecha. Pointer Events: varios dedos a la vez.
 */
export class TouchControls {
  readonly state: InputState = createInputState();
  readonly root: HTMLDivElement;
  private readonly buttons = new Map<string, ActionButton>();
  private readonly zone: HTMLDivElement;
  private readonly base: HTMLDivElement;
  private readonly knob: HTMLDivElement;
  private readonly interactBtn: HTMLButtonElement;
  private readonly interactText: HTMLSpanElement;
  private readonly potionCount: HTMLSpanElement;
  private joyPointer: number | null = null;
  private origin = { x: 0, y: 0 };
  private slotIds: Array<string | null | undefined> = [undefined, undefined, undefined, undefined];
  private lastInteract: string | null = '';
  private lastPotions = -1;

  constructor(parent: HTMLElement) {
    this.root = el('div', '', '', parent);
    this.root.id = 'controls';

    this.zone = el('div', 'joy-zone', '', this.root);
    this.base = el('div', 'joy-base idle', '', this.zone);
    this.knob = el('div', 'joy-knob', '', this.base);

    const actions = el('div', 'actions', '', this.root);
    actions.appendChild(this.makeButton('attack', 'btn-attack', ICONS.sword, 'Atacar (Espacio)'));
    actions.appendChild(this.makeButton('dodge', 'btn-dodge', ICONS.dodge, 'Esquivar (Mayús)'));
    for (let i = 0; i < 4; i++) actions.appendChild(this.makeButton(`skill${i}`, `btn-skill btn-skill-${i}`, ICONS.lock, `Habilidad ${i + 1}`));
    const potion = this.makeButton('potion', 'btn-potion', ICONS.potion, 'Poción (Q)');
    this.potionCount = el('span', 'count', '0', potion);
    actions.appendChild(potion);

    this.interactBtn = el('button', 'interact hidden', ICONS.hand, this.root);
    this.interactBtn.type = 'button';
    this.interactText = el('span', '', '', this.interactBtn);
    this.interactBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.state.interactPressed = true;
    });

    this.zone.addEventListener('pointerdown', this.onJoyDown);
    this.zone.addEventListener('pointermove', this.onJoyMove);
    this.zone.addEventListener('pointerup', this.onJoyUp);
    this.zone.addEventListener('pointercancel', this.onJoyUp);
  }

  private makeButton(action: string, cls: string, svg: string, label: string): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `abtn ${cls}`;
    b.setAttribute('aria-label', label);
    b.innerHTML = svg;
    const cd = el('div', 'cd', '', b);
    const press = (e: PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        b.setPointerCapture(e.pointerId);
      } catch {
        /* algunos navegadores no lo permiten en botones */
      }
      b.classList.add('pressed');
      if (action === 'attack') this.state.attackHeld = true;
      else if (action === 'dodge') this.state.dodgePressed = true;
      else if (action === 'potion') this.state.potionPressed = true;
      else this.state.skillPressed[Number(action.slice(5))] = true;
    };
    const release = () => {
      b.classList.remove('pressed');
      if (action === 'attack') this.state.attackHeld = false;
    };
    b.addEventListener('pointerdown', press);
    b.addEventListener('pointerup', release);
    b.addEventListener('pointercancel', release);
    b.addEventListener('lostpointercapture', release);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    this.buttons.set(action, { el: b, cd, lastFraction: -1 });
    return b;
  }

  private readonly onJoyDown = (e: PointerEvent) => {
    if (this.joyPointer !== null) return;
    e.preventDefault();
    this.joyPointer = e.pointerId;
    this.zone.setPointerCapture(e.pointerId);
    const r = this.zone.getBoundingClientRect();
    this.origin = { x: e.clientX, y: e.clientY };
    this.base.style.left = `${e.clientX - r.left}px`;
    this.base.style.top = `${e.clientY - r.top}px`;
    this.base.classList.remove('idle');
    this.setKnob(0, 0);
  };

  private readonly onJoyMove = (e: PointerEvent) => {
    if (e.pointerId !== this.joyPointer) return;
    let dx = e.clientX - this.origin.x;
    let dy = e.clientY - this.origin.y;
    const len = Math.hypot(dx, dy);
    if (len > JOY_RADIUS) {
      // El origen sigue al dedo si se pasa del radio: cambio de dirección rápido.
      const over = len - JOY_RADIUS;
      this.origin.x += (dx / len) * over;
      this.origin.y += (dy / len) * over;
      const r = this.zone.getBoundingClientRect();
      this.base.style.left = `${this.origin.x - r.left}px`;
      this.base.style.top = `${this.origin.y - r.top}px`;
      dx = (dx / len) * JOY_RADIUS;
      dy = (dy / len) * JOY_RADIUS;
    }
    this.setKnob(dx, dy);
    const mag = Math.min(1, len / JOY_RADIUS);
    if (mag < DEAD_ZONE) {
      this.state.moveX = 0;
      this.state.moveY = 0;
    } else {
      const k = (mag - DEAD_ZONE) / (1 - DEAD_ZONE) / (Math.hypot(dx, dy) || 1);
      this.state.moveX = dx * k;
      this.state.moveY = dy * k;
    }
  };

  private readonly onJoyUp = (e: PointerEvent) => {
    if (e.pointerId !== this.joyPointer) return;
    this.release();
  };

  /** Suelta todo (al abrir un panel o perder el foco). */
  release(): void {
    this.joyPointer = null;
    this.state.moveX = 0;
    this.state.moveY = 0;
    this.state.attackHeld = false;
    this.setKnob(0, 0);
    this.base.classList.add('idle');
    this.base.style.left = '';
    this.base.style.top = '';
    for (const b of this.buttons.values()) b.el.classList.remove('pressed');
  }

  private setKnob(dx: number, dy: number): void {
    this.knob.style.transform = `translate(${dx}px, ${dy}px)`;
  }

  private setFraction(action: string, frac: number): void {
    const btn = this.buttons.get(action);
    if (!btn) return;
    const f = Math.round(Math.max(0, Math.min(1, frac)) * 40) / 40;
    if (f === btn.lastFraction) return;
    btn.lastFraction = f;
    btn.cd.style.setProperty('--p', `${f * 100}%`);
  }

  /** Estado de los botones: icono, enfriamiento y si hay recurso. Sin trabajo de DOM si nada cambia. */
  setSlots(slots: SlotView[], dodgeFrac: number, potionFrac: number, potions: number): void {
    slots.forEach((s, i) => {
      const btn = this.buttons.get(`skill${i}`)!;
      if (this.slotIds[i] !== s.id) {
        this.slotIds[i] = s.id;
        const def = s.id ? SKILLS[s.id] : null;
        btn.el.innerHTML = def ? icon(def.icon) : ICONS.lock;
        btn.el.appendChild(btn.cd);
        if (def && def.cost > 0) el('span', 'cost', String(def.cost), btn.el);
        btn.el.classList.toggle('empty', !def);
        btn.el.setAttribute('aria-label', def ? def.name : `Hueco ${i + 1} vacío`);
        btn.lastFraction = -1;
      }
      btn.el.classList.toggle('poor', !!s.id && !s.affordable);
      this.setFraction(`skill${i}`, s.cooldown);
    });
    this.setFraction('dodge', dodgeFrac);
    this.setFraction('potion', potionFrac);
    if (potions !== this.lastPotions) {
      this.lastPotions = potions;
      this.potionCount.textContent = String(potions);
      this.buttons.get('potion')!.el.classList.toggle('empty', potions <= 0);
    }
  }

  setInteract(label: string | null): void {
    if (label === this.lastInteract) return;
    this.lastInteract = label;
    this.interactBtn.classList.toggle('hidden', !label);
    this.interactText.textContent = label ? `${label}` : '';
  }

  setVisible(v: boolean): void {
    this.root.classList.toggle('hidden', !v);
    if (!v) this.release();
  }
}
