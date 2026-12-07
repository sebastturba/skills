import Phaser from 'phaser';

/**
 * Bus de eventos global. Los sistemas se comunican sin referencias directas.
 * Convención de nombres: `dominio:accion`.
 */
export const EventBus = new Phaser.Events.EventEmitter();

export const Events = {
  PLAYER_HEALTH: 'player:health',
  PLAYER_RESOURCE: 'player:resource',
  PLAYER_DIED: 'player:died',
  PLAYER_COOLDOWNS: 'player:cooldowns',
  ENEMY_KILLED: 'enemy:killed',
  WAVE_STARTED: 'wave:started',
  GAME_RESTART: 'game:restart',
  GAME_READY: 'game:ready',
  UI_TOAST: 'ui:toast',
  PLAYER_BUFFS: 'player:buffs',
  PLAYER_POTIONS: 'player:potions',
  PLAYER_DODGE: 'player:dodge',
  PLAYER_HURT: 'player:hurt',
  PLAYER_XP: 'player:xp',
  PLAYER_LEVEL: 'player:level',
  SKILL_CAST: 'skill:cast',
  LOOT_PICKUP: 'loot:pickup',
  GOLD_CHANGED: 'gold:changed',
  INVENTORY_CHANGED: 'inventory:changed',
  QUESTS_CHANGED: 'quests:changed',
  ZONE_ENTERED: 'zone:entered',
  BOSS_ENGAGED: 'boss:engaged',
  BOSS_HEALTH: 'boss:health',
  BOSS_DEFEATED: 'boss:defeated',
} as const;

export interface PlayerHealthPayload {
  current: number;
  max: number;
}

export interface CooldownPayload {
  /** Clave de la acción (attack, dodge, skill1…) → fracción restante 0..1. */
  [action: string]: number;
}
