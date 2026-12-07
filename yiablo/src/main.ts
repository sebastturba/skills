import Phaser from 'phaser';
import './ui/ui.css';
import { AudioEngine } from './audio/AudioEngine';
import { createHero } from './characters/HeroData';
import { createGameConfig } from './config';
import { MAX_DPR } from './core/Constants';
import { EventBus, Events } from './core/EventBus';
import { SERVICES_KEY, type Services } from './core/Services';
import { Session, type LevelRequest } from './core/Session';
import type { ClassId } from './core/types';
import { KeyboardControls } from './input/KeyboardControls';
import { syncQuests } from './quests/QuestSystem';
import type { GameScene } from './scenes/GameScene';
import { GameUI } from './ui/GameUI';

const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
const app = document.getElementById('app')!;
const gameEl = document.getElementById('game')!;

const audio = new AudioEngine();
audio.setVolumes(Session.settings.musicVolume, Session.settings.sfxVolume);
const ui = new GameUI(app, audio);
ui.onSettings = () => audio.setVolumes(Session.settings.musicVolume, Session.settings.sfxVolume);
const keyboard = new KeyboardControls();
keyboard.onPanelKey = (panel) => {
  if (!Session.hero || !gameScene()?.scene.isActive()) return;
  if (panel === 'menu' && ui.isPaused()) ui.closeAll();
  else ui.toggle(panel as Parameters<GameUI['toggle']>[0]);
};
const services: Services = { ui, keyboard, audio, dpr };

const game = new Phaser.Game(createGameConfig(gameEl, dpr));
game.registry.set(SERVICES_KEY, services);

function gameScene(): GameScene | null {
  return (game.scene.getScene('Game') as GameScene | null) ?? null;
}

// Redimensionado (rotación, barra de Safari): un ajuste por frame como máximo.
let resizeQueued = false;
function resize(): void {
  if (resizeQueued) return;
  resizeQueued = true;
  requestAnimationFrame(() => {
    resizeQueued = false;
    game.scale.resize(Math.round(window.innerWidth * dpr), Math.round(window.innerHeight * dpr));
  });
}
window.addEventListener('resize', resize);
window.visualViewport?.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 250));

// iOS: impedir zoom con gesto y doble toque; guardar al salir de la app.
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    Session.save();
    ui.touch.release();
  }
});
window.addEventListener('pagehide', () => Session.save());

EventBus.once(Events.GAME_READY, () => document.getElementById('loading')?.classList.add('done'));

// Acceso para pruebas automáticas y depuración. Las acciones solo con ?test=1.
const testMode = new URLSearchParams(location.search).has('test');
(window as unknown as { __ASHENFALL__: unknown }).__ASHENFALL__ = {
  snapshot: () => (gameScene()?.scene.isActive() ? gameScene()!.debugSnapshot() : { scene: 'title' }),
  ...(testMode
    ? {
        /** Crea un héroe en la ranura 2 y entra al campamento (o a una mazmorra). */
        quickStart: (classId: ClassId = 'warrior', level?: LevelRequest) => {
          const hero = createHero(classId, 'Prueba', 'test');
          syncQuests(hero);
          Session.start(hero, 2);
          if (level) Session.level = level;
          game.scene.getScenes(true).forEach((s) => s.scene.key !== 'Game' && s.scene.stop());
          game.scene.start('Game');
        },
        api: () => gameScene()?.debugApi(),
        hero: () => Session.hero,
        ui: () => ui,
      }
    : {}),
};

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('Service worker no registrado', err));
  });
}
