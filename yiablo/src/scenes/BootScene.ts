import Phaser from 'phaser';
import { createEffectTextures } from '../assets/procedural/effects';
import { createEnvironmentTextures } from '../assets/procedural/environment';
import { createItemTextures } from '../assets/procedural/items';

/** Genera las texturas procedurales comunes y pasa al título. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    createEnvironmentTextures(this);
    createEffectTextures(this);
    createItemTextures(this);
    this.scene.start('Title');
  }
}
