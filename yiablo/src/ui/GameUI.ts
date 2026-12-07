import type { HeroData } from '../characters/HeroData';
import { xpToNext } from '../classes/Progression';
import { EventBus, Events } from '../core/EventBus';
import { Session } from '../core/Session';
import type { AudioEngine } from '../audio/AudioEngine';
import type { BuiltLevel } from '../world/Level';
import { CharacterPanel } from './panels/CharacterPanel';
import { InventoryPanel } from './panels/InventoryPanel';
import { MapPanel } from './panels/MapPanel';
import { MenuPanel } from './panels/MenuPanel';
import { NpcPanel } from './panels/NpcPanel';
import { QuestsPanel } from './panels/QuestsPanel';
import { TreePanel } from './panels/TreePanel';
import type { Panel, PanelContext, SceneHooks } from './panels/Panel';
import { button, el, fmt } from './dom';
import { Hud } from './Hud';
import { ICONS } from './icons';
import { Minimap } from './Minimap';
import { TouchControls } from './TouchControls';

export type PanelName = 'inventory' | 'character' | 'tree' | 'map' | 'quests' | 'menu' | 'npc';

const MENU: Array<{ name: PanelName; icon: string; label: string; key: string }> = [
  { name: 'inventory', icon: ICONS.bag, label: 'Inventario', key: 'I' },
  { name: 'character', icon: ICONS.person, label: 'Personaje', key: 'C' },
  { name: 'tree', icon: ICONS.tree, label: 'Árbol de habilidades', key: 'T' },
  { name: 'map', icon: ICONS.map, label: 'Mapa', key: 'M' },
  { name: 'quests', icon: ICONS.scroll, label: 'Misiones', key: 'L' },
  { name: 'menu', icon: ICONS.menu, label: 'Menú', key: 'Esc' },
];

/**
 * Fachada de toda la interfaz DOM del juego. La escena de juego habla solo
 * con esta clase; los paneles hablan con la escena a través de SceneHooks.
 */
export class GameUI {
  readonly hud: Hud;
  readonly touch: TouchControls;
  readonly minimap: Minimap;
  private hooks: SceneHooks | null = null;
  private hero: HeroData | null = null;
  private panel: { name: PanelName; view: Panel } | null = null;
  private death: HTMLDivElement | null = null;
  private readonly badges = new Map<PanelName, HTMLSpanElement>();
  private fpsTimer = 0;
  /** Ajustes cambiados (la escena y el audio los aplican). */
  onSettings: (() => void) | null = null;

  constructor(private readonly app: HTMLElement, private readonly audio: AudioEngine) {
    this.hud = new Hud(app);
    this.minimap = new Minimap(this.hud.mapSlot);
    this.touch = new TouchControls(app);
    for (const m of MENU) {
      const b = button('menubtn', m.icon, () => this.toggle(m.name), this.hud.menu, `${m.label} (${m.key})`);
      b.title = `${m.label} (${m.key})`;
      if (m.name === 'character' || m.name === 'tree') {
        const s = el('span', 'badge hidden', '', b);
        this.badges.set(m.name, s);
      }
    }
    this.minimap.canvas.addEventListener('click', () => this.open('map'));
    EventBus.on(Events.UI_TOAST, (msg: string) => this.hud.toast(msg, 'warn'));
    EventBus.on(Events.GOLD_CHANGED, () => this.panel?.view.render());
    EventBus.on(Events.INVENTORY_CHANGED, () => {
      if (this.panel?.name === 'inventory') this.panel.view.render();
    });
    EventBus.on(Events.QUESTS_CHANGED, () => {
      if (this.panel?.name === 'quests') this.panel.view.render();
    });
    EventBus.on(Events.PLAYER_LEVEL, () => this.updateBadges());
    this.setInGame(false);
  }

  /** Muestra u oculta la interfaz de juego (oculta en la pantalla de título). */
  setInGame(v: boolean): void {
    this.hud.setVisible(v);
    this.touch.setVisible(v);
    if (!v) this.closeAll();
  }

  attachScene(hooks: SceneHooks): void {
    this.hooks = hooks;
  }

  detachScene(): void {
    this.hooks = null;
    this.closeAll();
    this.hideDeath();
  }

  enterLevel(level: BuiltLevel, hero: HeroData): void {
    this.hero = hero;
    this.hideDeath();
    this.setInGame(true);
    this.hud.setHero(hero);
    this.hud.setXp(hero.level, hero.xp, xpToNext(hero.level));
    this.hud.zoneTitle(level.name, level.subtitle);
    this.updateBadges();
    this.applySettings();
  }

  /** Ajustes que afectan a la interfaz. */
  applySettings(): void {
    this.hud.fps.classList.toggle('hidden', !Session.settings.showFps);
  }

  /** Contador de FPS (lo llama la escena). */
  tickFps(dt: number, fps: number): void {
    if (!Session.settings.showFps) return;
    this.fpsTimer -= dt;
    if (this.fpsTimer > 0) return;
    this.fpsTimer = 500;
    this.hud.fps.textContent = `${Math.round(fps)} FPS`;
  }

  private updateBadges(): void {
    const h = this.hero;
    if (!h) return;
    const set = (n: PanelName, v: number) => {
      const b = this.badges.get(n)!;
      b.textContent = String(v);
      b.classList.toggle('hidden', v <= 0);
    };
    set('character', h.attributePoints);
    set('tree', h.skillPoints);
  }

  isPaused(): boolean {
    return this.panel !== null || this.death !== null;
  }

  private context(): PanelContext {
    return {
      hero: this.hero!,
      hooks: this.hooks!,
      audio: this.audio,
      changed: () => {
        this.hooks?.heroChanged();
        this.updateBadges();
        if (this.hero) this.hud.setHero(this.hero);
      },
      toast: (m, k, c) => this.hud.toast(m, k, c),
      close: () => this.closeAll(),
      open: (n, a) => this.open(n, a),
    };
  }

  toggle(name: PanelName): void {
    if (this.panel?.name === name) this.closeAll();
    else this.open(name);
  }

  open(name: string, arg?: string): void {
    if (!this.hooks || !this.hero || this.death) return;
    this.closeAll();
    const ctx = this.context();
    let view: Panel;
    switch (name as PanelName) {
      case 'inventory':
        view = new InventoryPanel(ctx);
        break;
      case 'character':
        view = new CharacterPanel(ctx);
        break;
      case 'tree':
        view = new TreePanel(ctx);
        break;
      case 'map':
        view = new MapPanel(ctx, this.minimap, arg === 'travel' || this.hooks.currentLevel().kind === 'camp');
        break;
      case 'quests':
        view = new QuestsPanel(ctx);
        break;
      case 'npc':
        view = new NpcPanel(ctx, arg ?? 'maelis');
        break;
      case 'menu':
      default:
        view = new MenuPanel(ctx, () => {
          this.applySettings();
          this.hooks?.heroChanged();
          this.onSettings?.();
        });
        name = 'menu';
    }
    this.touch.release();
    this.app.appendChild(view.root);
    this.panel = { name: name as PanelName, view };
    this.audio.sfx('open');
  }

  closeAll(): void {
    if (!this.panel) return;
    this.panel.view.destroy?.();
    this.panel.view.root.remove();
    this.panel = null;
    this.hooks?.heroChanged();
  }

  showDeath(lostGold: number): void {
    this.closeAll();
    this.hideDeath();
    this.touch.release();
    const d = el('div', 'death', '', this.app);
    el('h1', '', 'HAS CAÍDO', d);
    el('div', 'muted', lostGold > 0 ? `Pierdes ${fmt(lostGold)} de oro.` : 'La oscuridad te reclama… por ahora.', d);
    button('btn', 'Revivir en el campamento', () => {
      this.hideDeath();
      this.hooks?.respawn();
    }, d);
    this.death = d;
  }

  private hideDeath(): void {
    this.death?.remove();
    this.death = null;
  }
}
