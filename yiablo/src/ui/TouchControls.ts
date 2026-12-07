import { createInputState, type InputState } from '../input/InputState';
import { ICONS, type IconName } from './icons';

/** Radio máximo del recorrido del joystick, en px CSS. */
const JOY_RADIUS = 52;
const DEAD_ZONE = 0.14;

export interface ActionButton {
  el: HTMLButtonElement;
  cooldown: HTMLDivElement;
  lastFraction: number;
}

/**
 * Controles táctiles en DOM: joystick dinámico a la izquierda (aparece donde
 * se toca) y botones a la derecha. Usa Pointer Events, así que moverse y
 * atacar a la vez funciona con varios dedos.
 */
export class TouchControls {
  readonly state: InputState = createInputState();
  readonly root: HTMLDivElement;
  readonly buttons = new Map<string, ActionButton>();
  private readonly zone: HTMLDivElement;
  private readonly base: HTMLDivElement;
  private readonly knob: HTMLDivElement;
  private joyPointer: number | null = null;
  private origin = { x: 0, y: 0 };

  constructor(parent: HTMLElement, skillIcons: (IconName | null)[], skillCosts: (number | null)[]) {
    this.root = document.createElement('div');
    this.root.id = 'controls';

    this.zone = document.createElement('div');
    this.zone.className = 'joy-zone';
    this.base = document.createElement('div');
    this.base.className = 'joy-base idle';
    this.knob = document.createElement('div');
    this.knob.className = 'joy-knob';
    this.base.appendChild(this.knob);
    this.zone.appendChild(this.base);
    this.root.appendChild(this.zone);

    const actions = document.createElement('div');
    actions.className = 'actions';
    actions.appendChild(this.makeButton('attack', 'btn-attack', ICONS.sword, 'Atacar', null));
    actions.appendChild(this.makeButton('dodge', 'btn-dodge', ICONS.dodge, 'Esquivar', null));
    skillIcons.forEach((icon, i) => {
      const locked = icon === null;
      const btn = this.makeButton(`skill${i}`, `btn-skill btn-skill-${i}${locked ? ' locked' : ''}`, locked ? ICONS.lock : ICONS[icon], locked ? 'Habilidad bloqueada' : `Habilidad ${i + 1}`, skillCosts[i]);
      actions.appendChild(btn);
    });
    this.root.appendChild(actions);
    parent.appendChild(this.root);

    this.zone.addEventListener('pointerdown', this.onJoyDown);
    this.zone.addEventListener('pointermove', this.onJoyMove);
    this.zone.addEventListener('pointerup', this.onJoyUp);
    this.zone.addEventListener('pointercancel', this.onJoyUp);
  }

  private makeButton(action: string, cls: string, icon: string, label: string, cost: number | null): HTMLButtonElement {
    const el = document.createElement('button');
    el.className = `action ${cls}`;
    el.setAttribute('aria-label', label);
    el.dataset.action = action;
    el.innerHTML = icon;
    const cd = document.createElement('div');
    cd.className = 'cd';
    el.appendChild(cd);
    if (cost !== null) {
      const c = document.createElement('span');
      c.className = 'cost';
      c.textContent = String(cost);
      el.appendChild(c);
    }
    const press = (e: PointerEvent) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      el.classList.add('pressed');
      if (action === 'attack') this.state.attackHeld = true;
      else if (action === 'dodge') this.state.dodgePressed = true;
      else this.state.skillPressed[Number(action.slice(5))] = true;
    };
    const release = () => {
      el.classList.remove('pressed');
      if (action === 'attack') this.state.attackHeld = false;
    };
    el.addEventListener('pointerdown', press);
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('lostpointercapture', release);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    this.buttons.set(action, { el, cooldown: cd, lastFraction: -1 });
    return el;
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
    this.joyPointer = null;
    this.state.moveX = 0;
    this.state.moveY = 0;
    this.setKnob(0, 0);
    this.base.classList.add('idle');
    this.base.style.left = '';
    this.base.style.top = '';
  };

  private setKnob(dx: number, dy: number): void {
    this.knob.style.transform = `translate(${dx}px, ${dy}px)`;
  }

  /** Actualiza las capas de cooldown solo si cambian (evita trabajo de DOM). */
  setCooldowns(fractions: Record<string, number>): void {
    for (const [action, btn] of this.buttons) {
      const f = Math.round((fractions[action] ?? 0) * 50) / 50;
      if (f === btn.lastFraction) continue;
      btn.lastFraction = f;
      btn.cooldown.style.background =
        f > 0 ? `conic-gradient(rgba(5,2,4,.72) ${f * 360}deg, transparent 0)` : 'transparent';
      btn.el.classList.toggle('cooling', f > 0);
    }
  }

  /** Marca habilidades sin recurso suficiente. */
  setAffordable(slot: number, affordable: boolean): void {
    this.buttons.get(`skill${slot}`)?.el.classList.toggle('starved', !affordable);
  }
}
