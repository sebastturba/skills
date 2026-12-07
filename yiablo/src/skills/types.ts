import type { ClassId, DamageType } from '../core/types';
import type { StatusId } from '../combat/Status';
import type { StatBlock } from '../stats/StatBlock';

export type SkillKind =
  | 'melee'
  | 'nova'
  | 'projectile'
  | 'chain'
  | 'dash'
  | 'leap'
  | 'buff'
  | 'ground'
  | 'trap'
  | 'blink'
  | 'spin';

export type SkillTag = 'attack' | 'spell' | 'area' | 'projectile' | 'movement' | 'buff';

export interface SkillZone {
  radius: number;
  durationMs: number;
  tickMs: number;
  mult: number;
}

/** Definición de habilidad: datos puros. El árbol aplica modificadores encima. */
export interface SkillDefinition {
  id: string;
  name: string;
  description: string;
  icon: string;
  classId: ClassId;
  kind: SkillKind;
  tags: SkillTag[];
  /** Ataque básico: sin coste ni enfriamiento, se repite al mantener. */
  basic?: boolean;
  cost: number;
  cooldownMs: number;
  /** Duración de la animación (bloquea otras acciones). Se divide por la velocidad de ataque. */
  castMs: number;
  /** Momento del impacto como fracción de castMs. */
  hitAt: number;
  anim: 'attack' | 'cast';
  /** Multiplicador sobre el daño del arma. */
  damageMult: number;
  type: DamageType;
  /** Alcance (melee, apuntado, distancia de embestida/salto). */
  range?: number;
  radius?: number;
  arcDeg?: number;
  knockback?: number;
  heavy?: boolean;
  status?: { id: StatusId; chance: number };
  projectile?: {
    texture: string;
    speed: number;
    radius: number;
    count?: number;
    spreadDeg?: number;
    pierce?: number;
    explodeRadius?: number;
    explodeMult?: number;
    chain?: number;
    chainRange?: number;
    homing?: number;
    scale?: number;
  };
  /** Retardo de la explosión (área en el suelo). */
  delayMs?: number;
  zone?: SkillZone;
  /** Golpes repetidos (torbellino). */
  ticks?: { count: number; intervalMs: number };
  buff?: { stats: StatBlock; durationMs: number };
  /** Recurso que genera al usarla (Grito de Guerra). */
  resourceGain?: number;
  /** Invulnerable mientras se ejecuta (embestidas, saltos, voltereta). */
  invulnerable?: boolean;
  /** Se puede mover mientras la ejecuta. */
  mobile?: boolean;
}

/** Modificadores que el árbol de habilidades aplica a una habilidad. */
export interface SkillMods {
  damage: number;
  cost: number;
  cooldown: number;
  radius: number;
  projectiles: number;
  pierce: number;
  chains: number;
  duration: number;
  statusChance: number;
  convert?: DamageType;
  addStatus?: { id: StatusId; chance: number };
  /** Deja zona ardiente / venenosa donde impacta. */
  leaveZone?: { type: DamageType; mult: number };
}

export function emptyMods(): SkillMods {
  return { damage: 0, cost: 0, cooldown: 0, radius: 0, projectiles: 0, pierce: 0, chains: 0, duration: 0, statusChance: 0 };
}
