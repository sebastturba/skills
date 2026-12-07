import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import { TitleScene } from './scenes/TitleScene';

/**
 * El lienzo se dimensiona a píxeles físicos (CSS × dpr) y se muestra con
 * zoom 1/dpr: nítido en Retina. El tamaño se ajusta a mano en main.ts.
 */
export function createGameConfig(parent: HTMLElement, dpr: number): Phaser.Types.Core.GameConfig {
  return {
    // WebGL si está disponible; Canvas como alternativa.
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#050305',
    scale: {
      mode: Phaser.Scale.NONE,
      width: Math.round(window.innerWidth * dpr),
      height: Math.round(window.innerHeight * dpr),
      zoom: 1 / dpr,
    },
    render: {
      antialias: true,
      roundPixels: false,
      powerPreference: 'default',
    },
    fps: { target: 60, smoothStep: true },
    input: { keyboard: false, mouse: false, touch: false },
    disableContextMenu: true,
    banner: false,
    scene: [BootScene, TitleScene, GameScene],
  };
}
