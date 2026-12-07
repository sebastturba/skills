import { Session } from '../../core/Session';
import type { Settings } from '../../save/SaveSystem';
import { button, el } from '../dom';
import { frame, setActiveTab, type Panel, type PanelContext } from './Panel';

/** Controles de ajustes reutilizados en la pantalla de título. */
export function settingsForm(parent: HTMLElement, settings: Settings, onChange: () => void): void {
  const wrap = el('div', 'settings scroll', '', parent);
  const range = (label: string, key: 'musicVolume' | 'sfxVolume') => {
    const l = el('label', '', label, wrap);
    const i = el('input', '', '', l);
    i.type = 'range';
    i.min = '0';
    i.max = '1';
    i.step = '0.05';
    i.value = String(settings[key]);
    i.addEventListener('input', () => {
      settings[key] = Number(i.value);
      onChange();
    });
  };
  const check = (label: string, key: 'damageNumbers' | 'autoPickup' | 'screenShake' | 'showFps') => {
    const l = el('label', '', '', wrap);
    const i = el('input', '', '', l);
    i.type = 'checkbox';
    i.checked = settings[key];
    l.append(label);
    i.addEventListener('change', () => {
      settings[key] = i.checked;
      onChange();
    });
  };
  range('Música', 'musicVolume');
  range('Efectos', 'sfxVolume');
  const q = el('label', '', 'Calidad gráfica', wrap);
  const row = el('div', 'row', '', q);
  const names = ['Baja', 'Media', 'Alta'];
  const btns = names.map((n, i) =>
    button(`btn small${settings.quality === i ? ' on' : ''}`, n, () => {
      settings.quality = i;
      btns.forEach((b, j) => b.classList.toggle('on', j === i));
      onChange();
    }, row),
  );
  el('div', 'hint', 'La calidad se aplica al cambiar de zona (partículas, luces y niebla).', wrap);
  check('Números de daño', 'damageNumbers');
  check('Recoger objetos automáticamente', 'autoPickup');
  check('Temblor de cámara', 'screenShake');
  check('Mostrar FPS', 'showFps');
}

/** Menú de pausa: ajustes, guardar y salir al título. */
export class MenuPanel implements Panel {
  readonly root: HTMLElement;
  private readonly body: HTMLDivElement;
  private readonly tabs: HTMLDivElement;
  private tab = 'game';

  constructor(private readonly ctx: PanelContext, private readonly onSettings: () => void) {
    const f = frame('Pausa', ctx, {
      items: [['game', 'Partida'], ['settings', 'Ajustes'], ['help', 'Controles']],
      active: this.tab,
      onTab: (id) => {
        this.tab = id;
        setActiveTab(this.tabs, id);
        this.render();
      },
    });
    this.root = f.overlay;
    this.body = f.body;
    this.tabs = f.tabs;
    this.render();
  }

  render(): void {
    this.body.innerHTML = '';
    if (this.tab === 'settings') {
      settingsForm(this.body, Session.settings, () => {
        Session.saveSettings();
        this.onSettings();
      });
      return;
    }
    const wrap = el('div', 'settings', '', this.body);
    if (this.tab === 'help') {
      el('div', '', '<b>Táctil:</b> joystick a la izquierda (aparece donde tocas). A la derecha: ataque (mantener), esquiva, 4 habilidades y poción. El botón de mano interactúa con cofres, portales y personajes.', wrap);
      el('div', '', '<b>Teclado:</b> WASD/flechas mover · Espacio/J atacar · Mayús/K esquivar · 1–4 habilidades · Q poción · E interactuar · I inventario · C personaje · T árbol · M mapa · L misiones · Esc menú.', wrap);
      el('div', 'hint', 'El juego se guarda solo cada 30 segundos, al cambiar de zona, al subir de nivel y al derrotar jefes.', wrap);
      return;
    }
    button('btn', 'Continuar', () => this.ctx.close(), wrap);
    button('btn', 'Guardar ahora', () => {
      this.ctx.toast(Session.save() ? 'Partida guardada' : 'No se pudo guardar', 'info');
    }, wrap);
    if (this.ctx.hooks.currentLevel().kind === 'dungeon') {
      button('btn', 'Portal al campamento', () => this.ctx.hooks.travel({ kind: 'camp' }), wrap);
    }
    button('btn danger', 'Guardar y salir al título', () => this.ctx.hooks.quit(), wrap);
  }
}
