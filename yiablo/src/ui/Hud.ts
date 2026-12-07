import { EventBus, Events, type PlayerHealthPayload } from '../core/EventBus';
import { ICONS } from './icons';

interface MenuEntry {
  id: string;
  icon: keyof typeof ICONS;
  label: string;
  phase: string;
}

/** Accesos del menú. Aún no implementados: se muestran bloqueados, no simulados. */
const MENU: MenuEntry[] = [
  { id: 'inventory', icon: 'bag', label: 'Inventario', phase: 'Fase 3' },
  { id: 'map', icon: 'map', label: 'Mapa', phase: 'Fase 4' },
  { id: 'skills', icon: 'tree', label: 'Árbol de habilidades', phase: 'Fase 4' },
];

const TOAST_MS = 1800;

/**
 * Interfaz superpuesta (DOM). Escucha el EventBus; nunca accede a la escena.
 */
export class Hud {
  private readonly root: HTMLDivElement;
  private readonly healthFill: HTMLDivElement;
  private readonly healthText: HTMLSpanElement;
  private readonly resFill: HTMLDivElement;
  private readonly resText: HTMLSpanElement;
  private readonly waveText: HTMLDivElement;
  private readonly toast: HTMLDivElement;
  private readonly death: HTMLDivElement;
  private readonly deathStats: HTMLParagraphElement;
  private toastTimer = 0;
  private kills = 0;
  private wave = 0;

  constructor(parent: HTMLElement, className: string, resourceName: string) {
    this.root = document.createElement('div');
    this.root.id = 'hud';
    this.root.innerHTML = `
      <div class="status">
        <div class="portrait" aria-hidden="true">${ICONS.sword}</div>
        <div class="bars">
          <div class="name">${className} <span class="lvl">Nv 1</span></div>
          <div class="bar health"><div class="fill"></div><span class="txt"></span></div>
          <div class="bar resource" title="${resourceName}"><div class="fill"></div><span class="txt"></span></div>
        </div>
      </div>
      <div class="wave"></div>
      <div class="menu">${MENU.map(
        (m) => `<button class="menu-btn locked" data-id="${m.id}" aria-label="${m.label} (bloqueado)">${ICONS[m.icon]}<span class="badge">${ICONS.lock}</span></button>`,
      ).join('')}</div>
    `;
    parent.appendChild(this.root);

    this.healthFill = this.root.querySelector('.health .fill')!;
    this.healthText = this.root.querySelector('.health .txt')!;
    this.resFill = this.root.querySelector('.resource .fill')!;
    this.resText = this.root.querySelector('.resource .txt')!;
    this.waveText = this.root.querySelector('.wave')!;

    for (const btn of this.root.querySelectorAll<HTMLButtonElement>('.menu-btn')) {
      const entry = MENU.find((m) => m.id === btn.dataset.id)!;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.showToast(`${entry.label}: llega en la ${entry.phase}`);
      });
    }

    this.toast = document.createElement('div');
    this.toast.className = 'toast';
    parent.appendChild(this.toast);

    this.death = document.createElement('div');
    this.death.className = 'death hidden';
    this.death.innerHTML = `
      <h1>Has caído</h1>
      <p class="stats"></p>
      <button class="rise">Levantarse de nuevo</button>`;
    this.deathStats = this.death.querySelector('.stats')!;
    this.death.querySelector('.rise')!.addEventListener('click', () => {
      this.death.classList.add('hidden');
      EventBus.emit(Events.GAME_RESTART);
    });
    parent.appendChild(this.death);

    EventBus.on(Events.PLAYER_HEALTH, (p: PlayerHealthPayload) => this.setHealth(p.current, p.max));
    EventBus.on(Events.PLAYER_RESOURCE, (p: PlayerHealthPayload) => this.setResource(p.current, p.max));
    EventBus.on(Events.WAVE_STARTED, (wave: number) => {
      this.wave = wave;
      this.renderWave();
      this.showToast(`Oleada ${wave}`);
    });
    EventBus.on(Events.ENEMY_KILLED, () => {
      this.kills++;
      this.renderWave();
    });
    EventBus.on(Events.UI_TOAST, (msg: string) => this.showToast(msg));
    EventBus.on(Events.PLAYER_DIED, () => {
      this.deathStats.textContent = `Oleada ${this.wave} · ${this.kills} enemigos derrotados`;
      window.setTimeout(() => this.death.classList.remove('hidden'), 900);
    });
  }

  /** Vuelve a cero los contadores al reiniciar la partida. */
  resetRun(): void {
    this.kills = 0;
    this.wave = 0;
    this.renderWave();
  }

  setHealth(current: number, max: number): void {
    this.healthFill.style.transform = `scaleX(${Math.max(0, current / max)})`;
    this.healthText.textContent = `${Math.ceil(current)} / ${max}`;
    this.root.classList.toggle('low-health', current / max < 0.3);
  }

  setResource(current: number, max: number): void {
    this.resFill.style.transform = `scaleX(${Math.max(0, current / max)})`;
    this.resText.textContent = `${Math.floor(current)}`;
  }

  private renderWave(): void {
    this.waveText.textContent = this.wave > 0 ? `Oleada ${this.wave} · Bajas ${this.kills}` : '';
  }

  showToast(msg: string): void {
    this.toast.textContent = msg;
    this.toast.classList.add('show');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toast.classList.remove('show'), TOAST_MS);
  }
}
