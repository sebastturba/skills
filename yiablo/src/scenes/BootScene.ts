import Phaser from 'phaser';
import { createAllTextures } from '../assets/procedural';

/** Prepara recursos (por ahora, texturas procedurales) y arranca el juego. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    createAllTextures(this);
    this.scene.start('Game');
  }
}
