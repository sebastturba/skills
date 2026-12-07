import Phaser from 'phaser';
import type { Vec2 } from '../core/Iso';
import type { Team } from '../core/types';
import type { DamageSource } from '../combat/Combatant';
import type { HitOptions } from '../combat/CombatSystem';
import type { ProjectileSpec } from '../combat/Projectiles';
import type { DerivedStats } from '../stats/Derived';
import type { StatBlock } from '../stats/StatBlock';
import { opponents, type GameWorld } from '../world/GameWorld';
import { emptyMods, type SkillDefinition, type SkillMods } from './types';

/** Habilidad con todos los modificadores aplicados. */
export type ResolvedSkill = SkillDefinition & { mods: SkillMods };

export function resolveSkill(def: SkillDefinition, mods: SkillMods = emptyMods(), stats?: DerivedStats): ResolvedSkill {
  const area = stats?.area ?? 1;
  const cdr = stats?.cdr ?? 0;
  const extraProj = mods.projectiles + (stats?.projectiles ?? 0);
  const out: ResolvedSkill = {
    ...def,
    mods,
    type: mods.convert ?? def.type,
    damageMult: def.damageMult * (1 + mods.damage),
    cost: Math.max(0, Math.round(def.cost * (1 + mods.cost))),
    cooldownMs: def.cooldownMs * Math.max(0.2, 1 + mods.cooldown) * (1 - cdr),
    radius: def.radius !== undefined ? def.radius * (1 + mods.radius) * area : undefined,
    status: mods.addStatus && (!def.status || mods.addStatus.chance > def.status.chance) ? mods.addStatus : def.status,
  };
  if (def.status && out.status) out.status = { ...out.status, chance: out.status.chance + mods.statusChance };
  if (def.projectile) {
    out.projectile = {
      ...def.projectile,
      count: def.kind === 'chain' ? 1 : (def.projectile.count ?? 1) + extraProj,
      spreadDeg: def.projectile.spreadDeg ?? (extraProj > 0 ? 12 * extraProj : 0),
      pierce: (def.projectile.pierce ?? 0) + mods.pierce,
      chain: def.projectile.chain !== undefined ? def.projectile.chain + mods.chains : undefined,
      explodeRadius: def.projectile.explodeRadius !== undefined ? def.projectile.explodeRadius * (1 + mods.radius) * area : undefined,
    };
  }
  if (def.zone) {
    out.zone = { ...def.zone, radius: def.zone.radius * (1 + mods.radius) * area, durationMs: def.zone.durationMs * (1 + mods.duration) };
  }
  if (def.buff) out.buff = { ...def.buff, durationMs: def.buff.durationMs * (1 + mods.duration) };
  return out;
}

export interface Motion {
  dir: Vec2;
  distance: number;
  durationMs: number;
  /** Radio en el que arrolla enemigos durante el movimiento. */
  hitRadius?: number;
  onHit?: (targetId: number) => void;
  onEnd?: () => void;
  /** Salto: sin colisión lateral (pasa por encima de enemigos). */
  arc?: boolean;
}

/** Lo que una habilidad necesita de quien la lanza. */
export interface SkillCaster {
  pos: Vec2;
  facing: number;
  team: Team;
  stats: DerivedStats;
  source(): DamageSource;
  weaponRoll(): { min: number; max: number };
  startMotion(m: Motion): void;
  teleport(to: Vec2): void;
  addBuff(id: string, stats: StatBlock, durationMs: number): void;
  gainResource(n: number): void;
}

export interface Aim {
  angle: number;
  /** Punto objetivo (habilidades de suelo y salto). */
  point: Vec2;
}

function hitOpts(caster: SkillCaster, s: ResolvedSkill, multScale = 1): HitOptions {
  const w = caster.weaponRoll();
  return {
    min: w.min,
    max: w.max,
    type: s.type,
    mult: s.damageMult * multScale,
    knockback: s.knockback ?? 0,
    heavy: s.heavy,
    status: s.status,
    skillId: s.id,
  };
}

function leaveZone(caster: SkillCaster, s: ResolvedSkill, world: GameWorld, at: Vec2): void {
  const z = s.mods.leaveZone;
  if (!z) return;
  const w = caster.weaponRoll();
  world.ground.zone(caster.source(), at, {
    radius: (s.radius ?? 1.5) * 0.8,
    durationMs: 2500,
    tickMs: 500,
    hit: { min: w.min, max: w.max, type: z.type, mult: z.mult },
  });
}

/**
 * Ejecuta el efecto de una habilidad en su instante de impacto.
 * Devuelve cuántos objetivos alcanzó de forma inmediata.
 */
export function executeSkill(caster: SkillCaster, s: ResolvedSkill, world: GameWorld, aim: Aim, tick = 0): number {
  const foes = opponents(world, caster.team);
  const src = caster.source();
  const hitAll = (targets: ReturnType<typeof world.combat.inCircle>, mult = 1) => {
    let n = 0;
    for (const t of targets) if (world.combat.hit(src, t, hitOpts(caster, s, mult)) >= 0) n++;
    return n;
  };

  switch (s.kind) {
    case 'melee': {
      world.fx.slash(caster.pos, aim.angle, s.range ?? 1.5, s.type === 'poison' ? 0xa0ff80 : 0xffffff);
      const n = hitAll(world.combat.inArc(foes, caster.pos, aim.angle, Phaser.Math.DegToRad(s.arcDeg ?? 120), s.range ?? 1.5));
      if (n > 0) leaveZone(caster, s, world, caster.pos);
      return n;
    }
    case 'spin': {
      if (tick % 2 === 0) world.fx.whirl(caster.pos, (s.radius ?? 1.8) * 1.2);
      return hitAll(world.combat.inCircle(foes, caster.pos, s.radius ?? 1.8));
    }
    case 'nova': {
      world.fx.explosion(caster.pos, s.radius ?? 2.5, s.type);
      if (s.heavy) world.fx.shake(0.008, 180);
      leaveZone(caster, s, world, caster.pos);
      return hitAll(world.combat.inCircle(foes, caster.pos, s.radius ?? 2.5));
    }
    case 'projectile':
    case 'chain': {
      const p = s.projectile!;
      const count = p.count ?? 1;
      const spread = Phaser.Math.DegToRad(p.spreadDeg ?? 0);
      const w = caster.weaponRoll();
      const spec: ProjectileSpec = {
        texture: p.texture,
        speed: p.speed,
        radius: p.radius,
        range: s.range ?? 9,
        pierce: p.pierce,
        homing: p.homing,
        scale: p.scale,
        hit: { min: w.min, max: w.max, type: s.type, mult: s.damageMult, knockback: s.knockback ?? 0, heavy: s.heavy, status: s.status, skillId: s.id },
        explode: p.explodeRadius ? { radius: p.explodeRadius, mult: p.explodeMult ?? 1 } : undefined,
        chain: p.chain ? { count: p.chain, range: p.chainRange ?? 4 } : undefined,
        zone: s.mods.leaveZone
          ? { radius: 1.4, durationMs: 2500, tickMs: 500, hit: { min: w.min, max: w.max, type: s.mods.leaveZone.type, mult: s.mods.leaveZone.mult } }
          : undefined,
      };
      for (let i = 0; i < count; i++) {
        const off = count === 1 ? 0 : -spread / 2 + (spread * i) / (count - 1);
        world.projectiles.fire(src, caster.pos, aim.angle + off, spec);
      }
      return 0;
    }
    case 'ground': {
      const w = caster.weaponRoll();
      const zone = s.zone
        ? { radius: s.zone.radius, durationMs: s.zone.durationMs, tickMs: s.zone.tickMs, hit: { min: w.min, max: w.max, type: s.type, mult: s.zone.mult, status: s.status } }
        : undefined;
      if (s.damageMult > 0) {
        world.ground.telegraph(src, aim.point, { radius: s.radius ?? 2, delayMs: s.delayMs ?? 600, hit: hitOpts(caster, s), zone });
      } else if (zone) {
        world.ground.zone(src, aim.point, zone);
      }
      return 0;
    }
    case 'trap': {
      const w = caster.weaponRoll();
      const at = { x: caster.pos.x + Math.cos(aim.angle) * (s.range ?? 1), y: caster.pos.y + Math.sin(aim.angle) * (s.range ?? 1) };
      const safe = world.map.circleBlocked(at.x, at.y, 0.2) ? { ...caster.pos } : at;
      world.ground.trap(src, safe, {
        triggerRadius: 0.9,
        radius: s.radius ?? 2,
        armMs: 400,
        lifeMs: 20000,
        hit: hitOpts(caster, s),
        zone: s.zone ? { radius: s.zone.radius, durationMs: s.zone.durationMs, tickMs: s.zone.tickMs, hit: { min: w.min, max: w.max, type: s.type, mult: s.zone.mult } } : undefined,
      });
      return 0;
    }
    case 'blink': {
      world.fx.explosion(caster.pos, s.radius ?? 1.5, s.type);
      const n = hitAll(world.combat.inCircle(foes, caster.pos, s.radius ?? 1.5));
      const dir = { x: Math.cos(aim.angle), y: Math.sin(aim.angle) };
      const dist = s.range ?? 5;
      // Avanza a pasos hasta chocar con un muro.
      let to = { ...caster.pos };
      for (let d = 0.25; d <= dist; d += 0.25) {
        const p = { x: caster.pos.x + dir.x * d, y: caster.pos.y + dir.y * d };
        if (world.map.circleBlocked(p.x, p.y, 0.3)) break;
        to = p;
      }
      caster.teleport(to);
      world.fx.sparksAt(to, 12, s.type);
      return n;
    }
    case 'dash': {
      const hitIds = new Set<number>();
      caster.startMotion({
        dir: { x: Math.cos(aim.angle), y: Math.sin(aim.angle) },
        distance: s.range ?? 4,
        durationMs: s.castMs,
        hitRadius: s.damageMult > 0 ? s.radius ?? 0.8 : undefined,
        onHit: (id) => {
          if (hitIds.has(id)) return;
          hitIds.add(id);
          const t = foes.find((f) => f.id === id);
          if (t) world.combat.hit(src, t, hitOpts(caster, s));
        },
      });
      if (s.buff) caster.addBuff(s.id, s.buff.stats, s.buff.durationMs);
      return 0;
    }
    case 'leap': {
      const dx = aim.point.x - caster.pos.x;
      const dy = aim.point.y - caster.pos.y;
      const dist = Math.min(s.range ?? 6, Math.hypot(dx, dy));
      caster.startMotion({
        dir: { x: Math.cos(aim.angle), y: Math.sin(aim.angle) },
        distance: dist,
        durationMs: s.castMs,
        arc: true,
        onEnd: () => {
          world.fx.explosion(caster.pos, s.radius ?? 2, s.type);
          world.fx.shake(0.01, 200);
          world.fx.shardsAt(caster.pos, 16);
          hitAll(world.combat.inCircle(opponents(world, caster.team), caster.pos, s.radius ?? 2));
          leaveZone(caster, s, world, caster.pos);
        },
      });
      return 0;
    }
    case 'buff': {
      if (s.buff) caster.addBuff(s.id, s.buff.stats, s.buff.durationMs);
      if (s.resourceGain) caster.gainResource(s.resourceGain);
      world.fx.explosion(caster.pos, 1.6, s.type === 'physical' ? 'fire' : s.type);
      return 0;
    }
  }
}
