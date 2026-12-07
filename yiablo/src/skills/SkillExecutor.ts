import type { SkillDefinition } from '../core/types';
import type { Combatant } from '../combat/Combatant';
import type { CombatSystem, HitReport } from '../combat/CombatSystem';
import type { RollOptions } from '../combat/Damage';
import type { FxManager } from '../fx/FxManager';
import type { Vec2 } from '../core/Iso';

export interface SkillCaster {
  pos: Vec2;
  facing: number;
  rollOptions(scaling: number): RollOptions;
}

export interface SkillWorld {
  combat: CombatSystem;
  fx: FxManager;
  enemies: ReadonlyArray<Combatant>;
}

/** Efecto de cada habilidad; se ejecuta en el instante del impacto. */
type SkillEffect = (caster: SkillCaster, def: SkillDefinition, world: SkillWorld) => HitReport;

const EFFECTS: Record<string, SkillEffect> = {
  seismic_slam(caster, def, world) {
    world.fx.ring(caster.pos, def.radius);
    world.fx.shardsAt(caster.pos, 18);
    world.fx.shake(0.008, 180);
    return world.combat.attack(
      { origin: caster.pos, damage: def.damage, roll: caster.rollOptions(def.scaling), knockback: def.knockback },
      { kind: 'circle', radius: def.radius },
      world.enemies,
    );
  },
};

export function hasSkillEffect(id: string): boolean {
  return id in EFFECTS;
}

export function executeSkill(caster: SkillCaster, def: SkillDefinition, world: SkillWorld): HitReport {
  const effect = EFFECTS[def.id];
  if (!effect) throw new Error(`Habilidad sin efecto implementado: ${def.id}`);
  return effect(caster, def, world);
}
