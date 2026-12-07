import { CLASSES } from '../data/classes';
import { TREES } from '../data/trees';
import { LIFE_PER_LEVEL } from '../classes/Progression';
import { itemStats, weaponStyle } from '../items/stats';
import { POWERS, type PowerDef } from '../items/powers';
import type { Item } from '../items/types';
import type { DeriveBase } from '../stats/Derived';
import { addStats, type StatBlock } from '../stats/StatBlock';
import { emptyMods, type SkillMods } from '../skills/types';
import { unlockedSkills, type HeroData } from './HeroData';

export interface Build {
  base: DeriveBase;
  /** Estadísticas sin bonificaciones temporales. */
  block: StatBlock;
  skills: string[];
  mods: Record<string, SkillMods>;
  powers: PowerDef[];
  weaponStyle?: string;
  hasShield: boolean;
}

function mergeMods(target: SkillMods, m: Partial<SkillMods>): void {
  target.damage += m.damage ?? 0;
  target.cost += m.cost ?? 0;
  target.cooldown += m.cooldown ?? 0;
  target.radius += m.radius ?? 0;
  target.projectiles += m.projectiles ?? 0;
  target.pierce += m.pierce ?? 0;
  target.chains += m.chains ?? 0;
  target.duration += m.duration ?? 0;
  target.statusChance += m.statusChance ?? 0;
  if (m.convert) target.convert = m.convert;
  if (m.addStatus && (!target.addStatus || m.addStatus.chance > target.addStatus.chance)) target.addStatus = m.addStatus;
  if (m.leaveZone) target.leaveZone = m.leaveZone;
}

/**
 * Calcula todo lo que aporta el personaje: clase, nivel, atributos
 * asignados, equipo, árbol y poderes legendarios. Función pura (probada).
 */
export function computeBuild(hero: HeroData): Build {
  const cls = CLASSES[hero.classId];
  const tree = TREES[hero.classId];
  const block: StatBlock = {};
  const lv = hero.level - 1;
  addStats(block, cls.baseAttributes);
  addStats(block, cls.attributesPerLevel, lv);
  addStats(block, hero.allocated);

  const mods: Record<string, SkillMods> = {};
  const modFor = (id: string) => (mods[id] ??= emptyMods());

  for (const id of hero.tree) {
    const node = tree.nodes[id];
    if (!node) continue;
    if (node.stats) addStats(block, node.stats);
    for (const { skill, m } of node.mods ?? []) mergeMods(modFor(skill), m);
  }

  const powers: PowerDef[] = [];
  const equipped = Object.values(hero.equipment).filter((x): x is Item => !!x);
  for (const item of equipped) {
    addStats(block, itemStats(item));
    const p = item.power ? POWERS[item.power] : undefined;
    if (p) {
      powers.push(p);
      for (const [skill, m] of Object.entries(p.skillMods ?? {})) mergeMods(modFor(skill), m);
    }
  }

  // Daño del arma: base del arma o desarmado, más daño plano de afijos.
  const weapon = hero.equipment.weapon;
  const wmin = weapon?.damage?.min ?? cls.unarmed.min;
  const wmax = weapon?.damage?.max ?? cls.unarmed.max;
  block.weaponMin = (block.weaponMin ?? 0) + wmin;
  block.weaponMax = (block.weaponMax ?? 0) + wmax;

  return {
    base: {
      baseLife: cls.baseLife + LIFE_PER_LEVEL * lv,
      baseResource: cls.baseResource,
      baseResourceRegen: cls.baseResourceRegen,
      baseArmor: cls.baseArmor,
      baseMoveSpeed: cls.baseMoveSpeed,
      baseCrit: cls.baseCrit,
      primary: cls.primary,
    },
    block,
    skills: unlockedSkills(hero),
    mods,
    powers,
    weaponStyle: weaponStyle(weapon),
    hasShield: hero.equipment.offhand?.category === 'shield',
  };
}
