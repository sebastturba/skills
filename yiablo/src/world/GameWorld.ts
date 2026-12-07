import type Phaser from 'phaser';
import type { Rng } from '../core/Rng';
import type { CombatSystem } from '../combat/CombatSystem';
import type { GroundEffects } from '../combat/GroundEffects';
import type { ProjectileSystem } from '../combat/Projectiles';
import type { Combatant } from '../combat/Combatant';
import type { FxManager } from '../fx/FxManager';
import type { FlowField } from './FlowField';
import type { TileMap } from './TileMap';

/**
 * Todo lo que los sistemas de una partida comparten. Se pasa por parámetro
 * (sin singletons) para que cada escena tenga su propio mundo.
 */
export interface GameWorld {
  scene: Phaser.Scene;
  map: TileMap;
  rng: Rng;
  fx: FxManager;
  combat: CombatSystem;
  projectiles: ProjectileSystem;
  ground: GroundEffects;
  flow: FlowField;
  /** Jugador (o jugadores, en el futuro). */
  heroes(): ReadonlyArray<Combatant>;
  /** Enemigos vivos o en animación de muerte. */
  foes(): ReadonlyArray<Combatant>;
  /** Tiempo de simulación en ms. */
  time: number;
}

export function opponents(world: GameWorld, team: Combatant['team']): ReadonlyArray<Combatant> {
  return team === 'player' ? world.foes() : world.heroes();
}
