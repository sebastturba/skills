import type { HeroData } from '../characters/HeroData';
import type { EnemyFamily } from '../enemies/types';
import { objectiveCount, QUEST_BY_ID, QUESTS, type QuestDef } from './QuestData';

/** Sucesos del juego que hacen avanzar misiones. */
export type QuestEvent =
  | { type: 'kill'; zone: number; enemy: string; family: EnemyFamily; elite: boolean }
  | { type: 'boss'; zone: number; boss: string }
  | { type: 'chest'; zone: number }
  | { type: 'resource'; zone: number; resource: string; amount: number }
  | { type: 'event'; zone: number };

/** Activa las misiones de las zonas desbloqueadas. */
export function syncQuests(hero: HeroData): void {
  for (const q of QUESTS) {
    if (q.zone <= hero.zones.unlocked && !hero.quests.some((p) => p.id === q.id)) {
      hero.quests.push({ id: q.id, state: 'active', progress: 0 });
    }
  }
}

function matches(q: QuestDef, e: QuestEvent): number {
  if (q.zone !== e.zone) return 0;
  const o = q.objective;
  switch (o.type) {
    case 'boss':
      return e.type === 'boss' && e.boss === o.boss ? 1 : 0;
    case 'kill_family':
      return e.type === 'kill' && e.family === o.family ? 1 : 0;
    case 'kill_enemy':
      return e.type === 'kill' && e.enemy === o.enemy ? 1 : 0;
    case 'kill_elites':
      return e.type === 'kill' && e.elite ? 1 : 0;
    case 'chests':
      return e.type === 'chest' ? 1 : 0;
    case 'resource':
      return e.type === 'resource' && e.resource === o.resource ? e.amount : 0;
    case 'events':
      return e.type === 'event' ? 1 : 0;
  }
}

/**
 * Aplica un suceso. Devuelve las misiones que se completan con él (su
 * estado pasa a 'done'; la recompensa la entrega quien llama).
 */
export function questEvent(hero: HeroData, e: QuestEvent): QuestDef[] {
  const completed: QuestDef[] = [];
  for (const p of hero.quests) {
    if (p.state !== 'active') continue;
    const q = QUEST_BY_ID[p.id];
    if (!q) continue;
    const inc = matches(q, e);
    if (inc <= 0) continue;
    p.progress = Math.min(objectiveCount(q.objective), p.progress + inc);
    if (p.progress >= objectiveCount(q.objective)) {
      p.state = 'done';
      completed.push(q);
    }
  }
  return completed;
}
