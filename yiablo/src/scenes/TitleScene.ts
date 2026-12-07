import Phaser from 'phaser';
import { EventBus, Events } from '../core/EventBus';
import { SERVICES_KEY, type Services } from '../core/Services';
import { Session } from '../core/Session';
import { validateEquipment } from '../equipment/Equipment';
import { syncQuests } from '../quests/QuestSystem';
import { TitleScreen } from '../ui/TitleScreen';

/**
 * Pantalla de título: fondo animado de brasas en Phaser y menú en DOM.
 */
export class TitleScene extends Phaser.Scene {
  private screen: TitleScreen | null = null;

  constructor() {
    super('Title');
  }

  create(): void {
    const services = this.registry.get(SERVICES_KEY) as Services;
    services.ui.setInGame(false);
    services.audio.music('title');
    this.cameras.main.setBackgroundColor('#070405');
    const { width, height } = this.scale;
    // Resplandor y brasas que suben.
    const glow = this.add.image(width / 2, height * 0.95, 'fx_glow').setTint(0xff5a20).setAlpha(0.5).setBlendMode(Phaser.BlendModes.ADD);
    glow.setDisplaySize(width * 1.4, height * 0.9);
    this.add.particles(0, 0, 'fx_spark', {
      x: { min: 0, max: width },
      y: height + 10,
      lifespan: { min: 4000, max: 9000 },
      speedY: { min: -60 * services.dpr, max: -20 * services.dpr },
      speedX: { min: -15, max: 15 },
      scale: { start: services.dpr * 0.9, end: 0 },
      alpha: { start: 0.9, end: 0 },
      tint: [0xff8a30, 0xffc060, 0xff4a20],
      frequency: 90,
      blendMode: Phaser.BlendModes.ADD,
    });
    this.tweens.add({ targets: glow, alpha: 0.3, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    this.screen = new TitleScreen(
      document.getElementById('app')!,
      (hero, slot) => {
        validateEquipment(hero);
        syncQuests(hero);
        Session.start(hero, slot);
        this.screen?.hide();
        this.cameras.main.fadeOut(300, 0, 0, 0);
        this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('Game'));
      },
      () => services.audio.setVolumes(Session.settings.musicVolume, Session.settings.sfxVolume),
    );
    this.screen.show();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.screen?.hide();
      this.screen = null;
    });
    EventBus.emit(Events.GAME_READY);
  }
}
