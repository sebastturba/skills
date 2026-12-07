import type { HeroData } from '../../characters/HeroData';
import type { LevelRequest } from '../../core/Session';
import type { Item } from '../../items/types';
import type { BuiltLevel } from '../../world/Level';
import type { AudioEngine } from '../../audio/AudioEngine';
import { button, el } from '../dom';
import { ICONS } from '../icons';

/** Lo que la escena de juego ofrece a la interfaz. */
export interface SceneHooks {
  heroChanged(): void;
  travel(req: LevelRequest): void;
  respawn(): void;
  dropItem(item: Item): void;
  usePotion(): void;
  currentLevel(): BuiltLevel;
  quit(): void;
}

/** Contexto común de los paneles. */
export interface PanelContext {
  hero: HeroData;
  hooks: SceneHooks;
  audio: AudioEngine;
  /** Avisa de un cambio en el personaje (recalcula, guarda y refresca). */
  changed(): void;
  toast(msg: string, kind?: 'info' | 'warn' | 'event' | 'item', color?: string): void;
  close(): void;
  open(name: string, arg?: string): void;
}

export interface Panel {
  readonly root: HTMLElement;
  /** Vuelve a pintar (tras un cambio externo). */
  render(): void;
  destroy?(): void;
}

/** Marco común: cabecera con título, pestañas opcionales y botón de cerrar. */
export function frame(
  title: string,
  ctx: PanelContext,
  tabs?: { items: Array<[string, string]>; active: string; onTab: (id: string) => void },
): { overlay: HTMLDivElement; body: HTMLDivElement; head: HTMLDivElement; tabs: HTMLDivElement } {
  const overlay = el('div', 'overlay');
  overlay.addEventListener('pointerdown', (e) => {
    if (e.target === overlay) ctx.close();
  });
  const panel = el('div', 'panel', '', overlay);
  const head = el('div', 'panel-head', '', panel);
  el('h2', '', '', head).textContent = title;
  const tabsEl = el('div', 'tabs', '', head);
  if (tabs) {
    for (const [id, label] of tabs.items) {
      const b = button(`btn small${id === tabs.active ? ' on' : ''}`, '', () => tabs.onTab(id), tabsEl);
      b.textContent = label;
      b.dataset.tab = id;
    }
  }
  button('panel-close', ICONS.close, () => ctx.close(), head, 'Cerrar');
  const body = el('div', 'panel-body', '', panel);
  return { overlay, body, head, tabs: tabsEl };
}

export function setActiveTab(tabs: HTMLDivElement, id: string): void {
  for (const b of Array.from(tabs.children) as HTMLElement[]) b.classList.toggle('on', b.dataset.tab === id);
}
