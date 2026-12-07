import Phaser from 'phaser';
import './ui/hud.css';
import { createGameConfig } from './config';
import { MAX_DPR } from './core/Constants';
import { EventBus, Events } from './core/EventBus';
import { SERVICES_KEY, type Services } from './core/Services';
import { CLASSES } from './data/classes';
import { SKILLS } from './data/skills';
import { KeyboardControls } from './input/KeyboardControls';
import { Hud } from './ui/Hud';
import type { IconName } from './ui/icons';
import { TouchControls } from './ui/TouchControls';
import type { GameScene } from './scenes/GameScene';

const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
const app = document.getElementById('app')!;
const gameEl = document.getElementById('game')!;

const warrior = CLASSES.warrior!;
const skillDefs = warrior.skills.map((id) => (id ? SKILLS[id] : null));
const services: Services = {
  hud: new Hud(app, warrior.name, warrior.resourceName),
  touch: new TouchControls(
    app,
    skillDefs.map((d) => (d ? (d.icon as IconName) : null)),
    skillDefs.map((d) => (d ? d.cost : null)),
  ),
  keyboard: new KeyboardControls(),
  dpr,
};

const game = new Phaser.Game(createGameConfig(gameEl, dpr));
game.registry.set(SERVICES_KEY, services);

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

// iOS: impedir zoom con gesto y doble toque.
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());

EventBus.once(Events.GAME_READY, () => document.getElementById('loading')?.classList.add('done'));

// Acceso de solo lectura para pruebas automáticas y depuración.
(window as unknown as { __ASHENFALL__: unknown }).__ASHENFALL__ = {
  snapshot: () => (game.scene.getScene('Game') as GameScene | null)?.debugSnapshot(),
};

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('Service worker no registrado', err));
  });
}
