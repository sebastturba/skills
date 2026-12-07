import type { ClassId } from '../core/types';
import { formatStat, type StatBlock, type StatKey } from '../stats/StatBlock';
import { SKILLS } from '../data/skills';
import type { SkillMods } from './types';

export type NodeKind = 'start' | 'minor' | 'notable' | 'skill' | 'mod' | 'keystone';

export interface TreeNode {
  id: string;
  name: string;
  kind: NodeKind;
  x: number;
  y: number;
  links: string[];
  stats?: StatBlock;
  /** Desbloquea esta habilidad activa. */
  skill?: string;
  /** Modificadores a habilidades concretas. */
  mods?: Array<{ skill: string; m: Partial<SkillMods> }>;
  /** Rama a la que pertenece (para colorear). */
  branch: string;
  desc?: string;
}

export interface SkillTreeDef {
  classId: ClassId;
  nodes: Record<string, TreeNode>;
  start: string;
  branches: Array<{ id: string; name: string; color: string }>;
}

/** ¿Se puede asignar? Debe estar conectado a un nodo ya asignado. */
export function canAllocate(tree: SkillTreeDef, allocated: ReadonlySet<string>, id: string): boolean {
  const node = tree.nodes[id];
  if (!node || allocated.has(id)) return false;
  return node.links.some((l) => allocated.has(l));
}

/**
 * ¿Se puede quitar sin dejar nodos desconectados del inicio?
 * Recorre el grafo desde el inicio sin pasar por el nodo.
 */
export function canRefund(tree: SkillTreeDef, allocated: ReadonlySet<string>, id: string): boolean {
  if (id === tree.start || !allocated.has(id)) return false;
  const seen = new Set<string>([tree.start]);
  const stack = [tree.start];
  while (stack.length) {
    const cur = stack.pop()!;
    for (const l of tree.nodes[cur].links) {
      if (l === id || seen.has(l) || !allocated.has(l)) continue;
      seen.add(l);
      stack.push(l);
    }
  }
  return seen.size === allocated.size - 1;
}

/** Texto de efecto de un nodo, generado de sus datos reales. */
export function nodeEffects(node: TreeNode): string[] {
  const out: string[] = [];
  if (node.desc) out.push(node.desc);
  if (node.skill) out.push(`Desbloquea: ${SKILLS[node.skill]?.name ?? node.skill}`);
  for (const [k, v] of Object.entries(node.stats ?? {})) out.push(formatStat(k as StatKey, v as number));
  for (const { skill, m } of node.mods ?? []) {
    const name = SKILLS[skill]?.name ?? skill;
    out.push(`${name}: ${describeMods(m)}`);
  }
  return out;
}

export function describeMods(m: Partial<SkillMods>): string {
  const p = (v: number) => `${v > 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)} %`;
  const parts: string[] = [];
  if (m.damage) parts.push(`${p(m.damage)} daño`);
  if (m.cost) parts.push(`${p(m.cost)} coste`);
  if (m.cooldown) parts.push(`${p(m.cooldown)} enfriamiento`);
  if (m.radius) parts.push(`${p(m.radius)} área`);
  if (m.duration) parts.push(`${p(m.duration)} duración`);
  if (m.statusChance) parts.push(`${p(m.statusChance)} prob. de estado`);
  if (m.projectiles) parts.push(`+${m.projectiles} proyectiles`);
  if (m.pierce) parts.push(`atraviesa ${m.pierce} más`);
  if (m.chains) parts.push(`+${m.chains} saltos`);
  if (m.convert) parts.push(`convierte el daño a ${m.convert}`);
  if (m.addStatus) parts.push(`${Math.round(m.addStatus.chance * 100)} % de aplicar ${m.addStatus.id}`);
  if (m.leaveZone) parts.push(`deja una zona de ${m.leaveZone.type}`);
  return parts.join(', ');
}
