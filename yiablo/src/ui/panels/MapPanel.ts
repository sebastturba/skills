import { ZONES } from '../../data/zones';
import { DIFFICULTIES } from '../../enemies/scaling';
import { BOSSES } from '../../data/enemies';
import type { Minimap } from '../Minimap';
import { button, el, escapeHtml } from '../dom';
import { frame, setActiveTab, type Panel, type PanelContext } from './Panel';

/** Dificultad más alta disponible en una zona: una por encima de la superada. */
export function maxTier(cleared: number): number {
  return Math.min(DIFFICULTIES.length - 1, cleared + 1);
}

/**
 * Mapa: la mazmorra actual (zonas exploradas) y la Piedra de Viaje para ir
 * a cualquier zona desbloqueada en la dificultad elegida (mazmorras
 * repetibles con semilla nueva cada vez).
 */
export class MapPanel implements Panel {
  readonly root: HTMLElement;
  private readonly body: HTMLDivElement;
  private readonly tabs: HTMLDivElement;
  private tab: 'map' | 'travel';
  private canvas: HTMLCanvasElement | null = null;

  constructor(private readonly ctx: PanelContext, private readonly minimap: Minimap, travelOnly: boolean) {
    const inDungeon = ctx.hooks.currentLevel().kind === 'dungeon';
    this.tab = inDungeon && !travelOnly ? 'map' : 'travel';
    const items: Array<[string, string]> = inDungeon ? [['map', 'Mazmorra'], ['travel', 'Viaje']] : [['travel', 'Viaje']];
    const f = frame('Mapa', ctx, {
      items,
      active: this.tab,
      onTab: (id) => {
        this.tab = id as 'map' | 'travel';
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
    if (this.tab === 'map') this.renderMap();
    else this.renderTravel();
  }

  private renderMap(): void {
    const level = this.ctx.hooks.currentLevel();
    const wrap = el('div', 'col', '', this.body);
    wrap.style.cssText = 'flex:1;padding:8px;min-height:0';
    const top = el('div', 'row', '', wrap);
    el('div', '', `<b style="color:var(--gold-hi);font-weight:normal">${escapeHtml(level.name)}</b> · ${escapeHtml(level.tier.name)} · Nivel de monstruos ${level.monsterLevel}`, top);
    const back = button('btn small', 'Portal al campamento', () => this.ctx.hooks.travel({ kind: 'camp' }), top);
    back.style.marginLeft = 'auto';
    this.canvas = el('canvas', '', '', wrap);
    this.canvas.style.cssText = 'flex:1;width:100%;min-height:0;background:rgba(0,0,0,.4);border-radius:6px';
    el('div', 'hint', 'Blanco: tú · Rojo: jefe · Amarillo: cofres · Azul: santuarios y portales · Celeste: recursos', wrap);
    requestAnimationFrame(() => {
      if (!this.canvas) return;
      this.minimap.render(this.canvas.getContext('2d')!, this.canvas, this.minimap.lastPos, this.minimap.lastMarkers, 1, true);
    });
  }

  private renderTravel(): void {
    const { hero } = this.ctx;
    const wrap = el('div', 'zones scroll', '', this.body);
    for (const z of ZONES) {
      const locked = z.index > hero.zones.unlocked;
      const card = el('div', `zone${locked ? ' locked' : ''}`, '', wrap);
      el('h3', '', escapeHtml(z.name), card);
      el('p', '', `${escapeHtml(z.subtitle)} · Niveles ${z.minLevel}–${z.maxLevel}`, card);
      if (locked) {
        el('p', '', 'Bloqueada: completa la misión principal de la zona anterior.', card);
        continue;
      }
      el('p', '', `Jefe: ${escapeHtml(BOSSES[z.boss]?.name ?? '?')} · Recurso: ${escapeHtml(z.resource.name)}`, card);
      const cleared = hero.zones.cleared[z.index];
      el('p', '', cleared >= 0 ? `Superada en ${DIFFICULTIES[cleared].name}` : 'Sin completar', card);
      const tiers = el('div', 'tiers', '', card);
      const top = maxTier(cleared);
      for (const t of DIFFICULTIES) {
        const b = button('btn small', t.name, () => {
          this.ctx.hooks.travel({ kind: 'dungeon', zone: z.index, tier: t.id, seed: (Math.random() * 0x7fffffff) | 0 });
        }, tiers);
        b.disabled = t.id > top;
        b.title = `Monstruos +${t.levelBonus} niveles · Experiencia ×${t.xp} · Hallazgo mágico +${Math.round(t.magicFind * 100)} %`;
      }
    }
    const level = this.ctx.hooks.currentLevel();
    if (level.kind === 'dungeon') {
      const camp = el('div', 'zone', '', wrap);
      el('h3', '', 'Campamento de los Últimos', camp);
      el('p', '', 'Comerciante, herrero y descanso. Rellena tus pociones.', camp);
      button('btn small', 'Volver', () => this.ctx.hooks.travel({ kind: 'camp' }), camp);
    }
  }
}
