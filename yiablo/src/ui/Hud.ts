import { EventBus, Events, type PlayerHealthPayload } from '../core/EventBus';
import type { BossStatePayload } from '../bosses/Boss';
import { CLASSES } from '../data/classes';
import type { HeroData } from '../characters/HeroData';
import { escapeHtml, el, fmt } from './dom';
import { ICONS } from './icons';

const CLASS_ICON = { warrior: ICONS.sword, sorcerer: ICONS.bolt, hunter: ICONS.arrow } as const;
const BUFF_NAMES: Record<string, string> = {
  shrine: 'Santuario',
  war_cry: 'Grito',
  battle_cry: 'Grito',
  fortify: 'Fortificar',
};

/** Barra con relleno inmediato y «fantasma» que cae con retraso. */
class Bar {
  readonly root: HTMLDivElement;
  private readonly fill: HTMLDivElement;
  private readonly ghost: HTMLDivElement | null;
  private readonly txt: HTMLDivElement;
  private last = -1;

  constructor(parent: HTMLElement, cls: string, ghost = true) {
    this.root = el('div', `bar ${cls}`, '', parent);
    this.ghost = ghost ? el('div', 'ghost', '', this.root) : null;
    this.fill = el('div', 'fill', '', this.root);
    this.txt = el('div', 'txt', '', this.root);
  }

  set(cur: number, max: number, text: string | null = null): void {
    const f = max > 0 ? Math.max(0, Math.min(1, cur / max)) : 0;
    if (Math.abs(f - this.last) > 0.002) {
      this.fill.style.transform = `scaleX(${f})`;
      if (this.ghost) this.ghost.style.transform = `scaleX(${Math.max(f, 0)})`;
      this.last = f;
    }
    const t = text ?? `${fmt(cur)} / ${fmt(max)}`;
    if (this.txt.textContent !== t) this.txt.textContent = t;
  }

  color(css: string): void {
    this.fill.style.background = css;
  }
}

/**
 * Interfaz de juego superior: retrato, barras, mejoras activas, minimapa y
 * menús, título de zona, barra de jefe, avisos y carteles.
 */
export class Hud {
  readonly root: HTMLDivElement;
  readonly menu: HTMLDivElement;
  readonly mapSlot: HTMLDivElement;
  private readonly portrait: HTMLDivElement;
  private readonly lvl: HTMLSpanElement;
  private readonly name: HTMLDivElement;
  private readonly life: Bar;
  private readonly resource: Bar;
  private readonly xp: Bar;
  private readonly buffs: HTMLDivElement;
  private readonly zone: HTMLDivElement;
  private readonly boss: HTMLDivElement;
  private readonly bossBar: Bar;
  private readonly bossName: HTMLDivElement;
  private readonly bossMarks: HTMLDivElement;
  private readonly toasts: HTMLDivElement;
  private readonly bannerEl: HTMLDivElement;
  readonly fps: HTMLDivElement;
  private bossPhases = -1;
  private zoneTimer = 0;

  constructor(parent: HTMLElement) {
    this.root = el('div', '', '', parent);
    this.root.id = 'hud';
    const status = el('div', 'status', '', this.root);
    this.portrait = el('div', 'portrait', '', status);
    this.lvl = el('span', 'lvl', '1', this.portrait);
    const bars = el('div', 'bars', '', status);
    this.name = el('div', 'name', '', bars);
    this.life = new Bar(bars, 'life');
    this.resource = new Bar(bars, 'resource');
    this.xp = new Bar(bars, 'xp', false);
    this.buffs = el('div', 'buffs', '', bars);

    const tr = el('div', 'topright', '', this.root);
    this.menu = el('div', 'menubtns', '', tr);
    this.mapSlot = el('div', '', '', tr);

    this.zone = el('div', 'zone-title', '<h1></h1><p></p>', this.root);
    this.boss = el('div', 'bossbar hidden', '', this.root);
    this.bossName = el('div', 'bname', '', this.boss);
    this.bossBar = new Bar(this.boss, 'boss');
    this.bossMarks = el('div', 'marks', '', this.bossBar.root);
    this.toasts = el('div', 'toasts', '', this.root);
    this.bannerEl = el('div', 'banner', '', this.root);
    this.fps = el('div', 'fps hidden', '', this.root);

    EventBus.on(Events.PLAYER_HEALTH, (p: PlayerHealthPayload) => {
      this.life.set(p.current, p.max);
      this.life.root.classList.toggle('low', p.current / p.max < 0.3);
    });
    EventBus.on(Events.PLAYER_RESOURCE, (p: PlayerHealthPayload) => this.resource.set(p.current, p.max));
    EventBus.on(Events.PLAYER_BUFFS, (list: Array<{ id: string; remaining: number }>) => this.setBuffs(list));
  }

  setHero(hero: HeroData): void {
    const cls = CLASSES[hero.classId];
    this.portrait.innerHTML = CLASS_ICON[hero.classId];
    this.portrait.appendChild(this.lvl);
    this.lvl.textContent = String(hero.level);
    this.name.textContent = `${hero.name} · ${cls.name}`;
    this.resource.color(`linear-gradient(${cls.resourceColor}, ${cls.resourceColor}99)`);
  }

  setXp(level: number, xp: number, next: number): void {
    this.lvl.textContent = String(level);
    this.xp.set(xp, next, '');
  }

  private setBuffs(list: Array<{ id: string; remaining: number }>): void {
    const html = list.map((b) => `<span class="buff">${escapeHtml(BUFF_NAMES[b.id] ?? b.id.replace(/_/g, ' '))} ${Math.ceil(b.remaining / 1000)}s</span>`).join('');
    if (this.buffs.innerHTML !== html) this.buffs.innerHTML = html;
  }

  zoneTitle(name: string, sub: string): void {
    this.zone.querySelector('h1')!.textContent = name;
    this.zone.querySelector('p')!.textContent = sub;
    this.zone.classList.add('show');
    clearTimeout(this.zoneTimer);
    this.zoneTimer = window.setTimeout(() => this.zone.classList.remove('show'), 3200);
  }

  setBoss(s: BossStatePayload | null): void {
    if (!s) {
      this.boss.classList.add('hidden');
      this.bossPhases = -1;
      return;
    }
    this.boss.classList.remove('hidden');
    this.bossName.innerHTML = `${escapeHtml(s.name)}<small>${escapeHtml(s.title)} · ${escapeHtml(s.phaseName)}</small>`;
    this.bossBar.set(s.life, s.maxLife, '');
    if (this.bossPhases !== 3) {
      this.bossPhases = 3;
      this.bossMarks.innerHTML = '<i style="left:66.6%"></i><i style="left:33.3%"></i>';
    }
  }

  toast(msg: string, kind: 'info' | 'warn' | 'event' | 'item' = 'info', color?: string): void {
    const t = el('div', `toast ${kind}`, '', this.toasts);
    t.textContent = msg;
    if (color) {
      t.style.color = color;
      t.style.borderColor = color;
    }
    while (this.toasts.children.length > 4) this.toasts.firstChild!.remove();
    setTimeout(() => t.remove(), 2900);
  }

  banner(title: string, sub?: string): void {
    this.bannerEl.innerHTML = '';
    const d = el('div', '', '', this.bannerEl);
    el('h2', '', '', d).textContent = title;
    if (sub) el('p', '', '', d).textContent = sub;
    setTimeout(() => d.remove(), 3500);
  }

  setVisible(v: boolean): void {
    this.root.classList.toggle('hidden', !v);
  }
}
