import { ZONES } from '../../data/zones';
import { QUEST_BY_ID, objectiveCount } from '../../quests/QuestData';
import { el, escapeHtml, fmt } from '../dom';
import { frame, type Panel, type PanelContext } from './Panel';

/** Diario de misiones: principales y secundarias por zona, con progreso. */
export class QuestsPanel implements Panel {
  readonly root: HTMLElement;
  private readonly body: HTMLDivElement;

  constructor(private readonly ctx: PanelContext) {
    const f = frame('Misiones', ctx);
    this.root = f.overlay;
    this.body = f.body;
    this.render();
  }

  render(): void {
    const { hero } = this.ctx;
    this.body.innerHTML = '';
    const wrap = el('div', 'quests scroll', '', this.body);
    const list = [...hero.quests].sort((a, b) => {
      const qa = QUEST_BY_ID[a.id];
      const qb = QUEST_BY_ID[b.id];
      const done = Number(a.state === 'done') - Number(b.state === 'done');
      if (done) return done;
      if (qa.zone !== qb.zone) return qb.zone - qa.zone;
      return qa.kind === 'main' ? -1 : 1;
    });
    if (!list.length) el('div', 'hint', 'Sin misiones todavía.', wrap);
    for (const p of list) {
      const q = QUEST_BY_ID[p.id];
      if (!q) continue;
      const total = objectiveCount(q.objective);
      const box = el('div', `quest${p.state === 'done' ? ' done' : ''}`, '', wrap);
      el('h3', '', `${q.kind === 'main' ? '◆ ' : ''}${escapeHtml(q.title)}${p.state === 'done' ? ' — Completada' : ''}`, box);
      el('div', 'muted', `${escapeHtml(ZONES[q.zone].name)} · ${q.kind === 'main' ? 'Principal' : 'Secundaria'} · ${escapeHtml(q.giver)}`, box);
      el('div', '', escapeHtml(q.description), box);
      el('div', 'muted', `Recompensa: ${fmt(q.reward.xp)} XP · ${fmt(q.reward.gold)} oro${q.reward.skillPoint ? ' · 1 punto de habilidad' : ''}${q.reward.potions ? ` · ${q.reward.potions} pociones` : ''}`, box);
      if (p.state !== 'done') {
        const prog = Math.min(p.progress, total);
        el('div', 'muted', `Progreso: ${prog} / ${total}`, box);
        const bar = el('div', 'prog', '', box);
        el('i', '', '', bar).style.width = `${(prog / total) * 100}%`;
      }
    }
  }
}
