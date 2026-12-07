import { EventBus, Events } from '../core/EventBus';

/**
 * Audio 100 % procedural con Web Audio: efectos sintetizados y música
 * generativa por zona (sin archivos ni recursos de terceros).
 * Safari iOS exige un gesto del usuario: `unlock()` se engancha al primer toque.
 */
type MusicTheme = 'title' | 'camp' | 'forest' | 'crypt' | 'ruins' | 'ash' | 'fortress' | 'boss';

interface ThemeDef {
  root: number; // MIDI
  scale: number[];
  /** Pulso del arpegio en ms. */
  step: number;
  /** Probabilidad de nota por pulso. */
  density: number;
  drone: number; // ganancia del pedal
  wave: OscillatorType;
  cutoff: number;
  drums?: boolean;
}

const MINOR = [0, 2, 3, 5, 7, 8, 10];
const PHRYGIAN = [0, 1, 3, 5, 7, 8, 10];
const HARMONIC = [0, 2, 3, 5, 7, 8, 11];
const DORIAN = [0, 2, 3, 5, 7, 9, 10];

const THEMES: Record<MusicTheme, ThemeDef> = {
  title: { root: 45, scale: HARMONIC, step: 520, density: 0.45, drone: 0.5, wave: 'triangle', cutoff: 900 },
  camp: { root: 50, scale: DORIAN, step: 600, density: 0.4, drone: 0.35, wave: 'triangle', cutoff: 1200 },
  forest: { root: 43, scale: MINOR, step: 560, density: 0.35, drone: 0.45, wave: 'sine', cutoff: 800 },
  crypt: { root: 40, scale: PHRYGIAN, step: 700, density: 0.3, drone: 0.6, wave: 'sine', cutoff: 600 },
  ruins: { root: 46, scale: HARMONIC, step: 480, density: 0.4, drone: 0.45, wave: 'triangle', cutoff: 900 },
  ash: { root: 41, scale: PHRYGIAN, step: 420, density: 0.45, drone: 0.55, wave: 'sawtooth', cutoff: 700 },
  fortress: { root: 38, scale: HARMONIC, step: 460, density: 0.45, drone: 0.6, wave: 'sawtooth', cutoff: 650 },
  boss: { root: 40, scale: PHRYGIAN, step: 230, density: 0.6, drone: 0.6, wave: 'sawtooth', cutoff: 1100, drums: true },
};

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfxBus!: GainNode;
  private musicBus!: GainNode;
  private reverb!: ConvolverNode;
  private noise!: AudioBuffer;
  private musicVol = 0.5;
  private sfxVol = 0.8;
  private theme: MusicTheme | null = null;
  private baseTheme: MusicTheme = 'title';
  private drone: { stop(): void } | null = null;
  private timer = 0;
  private nextNote = 0;
  private stepIndex = 0;
  private readonly last = new Map<string, number>();
  private voices = 0;

  constructor() {
    const unlock = () => this.unlock();
    window.addEventListener('pointerdown', unlock, { capture: true });
    window.addEventListener('keydown', unlock, { capture: true });
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) void this.ctx.suspend();
      else void this.ctx.resume();
    });
    EventBus.on(Events.SKILL_CAST, (p: { type: string; kind: string }) => this.sfx(p.kind === 'melee' || p.kind === 'spin' || p.kind === 'leap' || p.kind === 'dash' ? 'swing' : `cast_${p.type}`));
    EventBus.on(Events.PLAYER_HURT, () => this.sfx('hurt'));
    EventBus.on(Events.PLAYER_DODGE, () => this.sfx('dodge'));
    EventBus.on(Events.ENEMY_KILLED, () => this.sfx('kill'));
    EventBus.on(Events.LOOT_PICKUP, () => this.sfx('pickup'));
    EventBus.on(Events.BOSS_ENGAGED, () => {
      this.sfx('roar');
      this.music('boss');
    });
  }

  get unlocked(): boolean {
    return this.ctx !== null && this.ctx.state === 'running';
  }

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state !== 'running') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    this.master.connect(comp).connect(ctx.destination);
    this.sfxBus = ctx.createGain();
    this.musicBus = ctx.createGain();
    this.sfxBus.connect(this.master);
    this.musicBus.connect(this.master);
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this.impulse(2.6);
    const wet = ctx.createGain();
    wet.gain.value = 0.35;
    this.reverb.connect(wet).connect(this.master);
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.applyVolumes();
    // iOS: un búfer vacío desbloquea la salida.
    const b = ctx.createBufferSource();
    b.buffer = ctx.createBuffer(1, 1, 22050);
    b.connect(ctx.destination);
    b.start(0);
    void ctx.resume();
    const t = this.theme ?? this.baseTheme;
    this.theme = null;
    this.music(t);
  }

  private impulse(seconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4);
    }
    return buf;
  }

  setVolumes(music: number, sfx: number): void {
    this.musicVol = music;
    this.sfxVol = sfx;
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.musicBus.gain.setTargetAtTime(this.musicVol * 0.55, t, 0.1);
    this.sfxBus.gain.setTargetAtTime(this.sfxVol * 0.9, t, 0.05);
  }

  // ------------------------------------------------------------------ música
  music(theme: string): void {
    const t = (theme in THEMES ? theme : 'crypt') as MusicTheme;
    if (t !== 'boss') this.baseTheme = t;
    if (!this.ctx) {
      this.theme = t;
      return;
    }
    if (this.theme === t) return;
    this.theme = t;
    this.drone?.stop();
    clearInterval(this.timer);
    const def = THEMES[t];
    this.drone = this.startDrone(def);
    this.nextNote = this.ctx.currentTime + 0.3;
    this.stepIndex = 0;
    this.timer = window.setInterval(() => this.schedule(def), 120);
  }

  /** Vuelve a la música de la zona tras un jefe. */
  endBoss(): void {
    this.music(this.baseTheme);
  }

  private startDrone(def: ThemeDef): { stop(): void } {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.setTargetAtTime(def.drone * 0.22, ctx.currentTime, 1.5);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = def.cutoff * 0.5;
    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    lfo.frequency.value = 0.07;
    lfoG.gain.value = def.cutoff * 0.25;
    lfo.connect(lfoG).connect(f.frequency);
    const oscs = [0, 7, -12].map((iv, i) => {
      const o = ctx.createOscillator();
      o.type = i === 2 ? 'sine' : def.wave;
      o.frequency.value = mtof(def.root + iv - 12);
      o.detune.value = (i - 1) * 7;
      o.connect(f);
      o.start();
      return o;
    });
    f.connect(g).connect(this.musicBus);
    g.connect(this.reverb);
    lfo.start();
    return {
      stop: () => {
        const t = ctx.currentTime;
        g.gain.cancelScheduledValues(t);
        g.gain.setTargetAtTime(0, t, 0.6);
        for (const o of [...oscs, lfo]) o.stop(t + 3);
      },
    };
  }

  private schedule(def: ThemeDef): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    while (this.nextNote < ctx.currentTime + 0.4) {
      const t = this.nextNote;
      const i = this.stepIndex++;
      if (def.drums) {
        if (i % 4 === 0) this.drum(t, 0.9);
        else if (i % 4 === 2 && Math.random() < 0.5) this.drum(t, 0.5);
        if (i % 2 === 1) this.hat(t);
      }
      if (Math.random() < def.density) {
        const deg = Math.floor(Math.random() * def.scale.length);
        const oct = Math.random() < 0.3 ? 12 : 0;
        this.pluck(t, mtof(def.root + 12 + def.scale[deg] + oct), def);
      }
      // Cada 16 pasos, un acorde grave que cambia la armonía.
      if (i % 16 === 0) {
        const deg = [0, 5, 3, 4][(i / 16) % 4] ?? 0;
        this.pad(t, def.root + def.scale[deg % def.scale.length], (def.step / 1000) * 14, def);
      }
      this.nextNote += (def.step / 1000) * (0.9 + Math.random() * 0.2);
    }
  }

  private pluck(t: number, freq: number, def: ThemeDef): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    o.type = def.wave === 'sawtooth' ? 'triangle' : def.wave;
    o.frequency.value = freq;
    f.type = 'lowpass';
    f.frequency.value = def.cutoff * 2;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 1.8);
    o.connect(f).connect(g);
    g.connect(this.musicBus);
    g.connect(this.reverb);
    o.start(t);
    o.stop(t + 1.9);
  }

  private pad(t: number, midi: number, dur: number, def: ThemeDef): void {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = def.cutoff;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.05, t + dur * 0.3);
    g.gain.linearRampToValueAtTime(0, t + dur);
    f.connect(g);
    g.connect(this.musicBus);
    g.connect(this.reverb);
    for (const iv of [0, 3, 7]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = mtof(midi + iv);
      o.detune.value = Math.random() * 10 - 5;
      o.connect(f);
      o.start(t);
      o.stop(t + dur + 0.1);
    }
  }

  private drum(t: number, v: number): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(38, t + 0.25);
    g.gain.setValueAtTime(0.45 * v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    o.connect(g).connect(this.musicBus);
    o.start(t);
    o.stop(t + 0.45);
  }

  private hat(t: number): void {
    const ctx = this.ctx!;
    const s = ctx.createBufferSource();
    s.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 6000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.04, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    s.connect(f).connect(g).connect(this.musicBus);
    s.start(t, Math.random() * 0.5, 0.08);
  }

  // ------------------------------------------------------------------ efectos
  /** Tono con envolvente y barrido de frecuencia. */
  private tone(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, delay = 0, wet = 0): void {
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g).connect(this.sfxBus);
    if (wet) {
      const w = ctx.createGain();
      w.gain.value = wet;
      g.connect(w).connect(this.reverb);
    }
    o.start(t);
    o.stop(t + dur + 0.02);
    this.track(dur + delay);
  }

  /** Ráfaga de ruido filtrado. */
  private burst(filter: BiquadFilterType, f0: number, f1: number, dur: number, vol: number, delay = 0, q = 1): void {
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    const s = ctx.createBufferSource();
    s.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = filter;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f).connect(g).connect(this.sfxBus);
    s.start(t, Math.random() * 0.5, dur + 0.05);
    this.track(dur + delay);
  }

  private track(seconds: number): void {
    this.voices++;
    setTimeout(() => this.voices--, seconds * 1000 + 50);
  }

  private arp(notes: number[], gap: number, type: OscillatorType, dur: number, vol: number): void {
    notes.forEach((m, i) => this.tone(type, mtof(m), mtof(m) * 1.002, dur, vol, i * gap, 0.4));
  }

  sfx(name: string): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || this.sfxVol <= 0) return;
    const now = performance.now();
    const minGap = name === 'kill' || name === 'hurt' || name === 'swing' ? 70 : 35;
    if (now - (this.last.get(name) ?? 0) < minGap || this.voices > 28) return;
    this.last.set(name, now);
    switch (name) {
      case 'swing':
        this.burst('bandpass', 2600, 500, 0.16, 0.35, 0, 1.5);
        break;
      case 'cast_physical':
        this.burst('bandpass', 1800, 300, 0.2, 0.35);
        this.tone('triangle', 300, 120, 0.15, 0.15);
        break;
      case 'cast_fire':
        this.burst('lowpass', 1800, 200, 0.45, 0.4);
        this.tone('sawtooth', 160, 60, 0.35, 0.1);
        break;
      case 'cast_cold':
        this.tone('sine', 1800, 900, 0.35, 0.12, 0, 0.5);
        this.burst('highpass', 5000, 2500, 0.3, 0.15);
        break;
      case 'cast_lightning':
        this.burst('highpass', 3000, 800, 0.25, 0.3);
        this.tone('square', 900, 120, 0.18, 0.08);
        break;
      case 'cast_poison':
        this.burst('bandpass', 700, 300, 0.4, 0.3, 0, 4);
        this.tone('sine', 220, 180, 0.3, 0.1);
        break;
      case 'hurt':
        this.tone('square', 180, 70, 0.16, 0.12);
        this.burst('lowpass', 900, 200, 0.12, 0.3);
        break;
      case 'dodge':
        this.burst('bandpass', 900, 2400, 0.22, 0.25, 0, 2);
        break;
      case 'kill':
        this.burst('lowpass', 1200, 120, 0.3, 0.3);
        this.tone('triangle', 140, 50, 0.25, 0.12);
        break;
      case 'pickup':
        this.tone('triangle', 880, 1320, 0.12, 0.12);
        break;
      case 'gold':
        this.tone('square', 1800, 1800, 0.06, 0.05);
        this.tone('square', 2400, 2400, 0.09, 0.05, 0.05);
        break;
      case 'globe':
      case 'potion':
        this.tone('sine', 400, 900, 0.3, 0.15, 0, 0.4);
        break;
      case 'chest':
        this.burst('lowpass', 600, 150, 0.35, 0.3);
        this.arp([72, 76, 79], 0.07, 'triangle', 0.5, 0.1);
        break;
      case 'legendary':
        this.arp([67, 71, 74, 79, 83], 0.09, 'triangle', 1.2, 0.12);
        this.tone('sine', 98, 98, 1.5, 0.15, 0, 0.6);
        break;
      case 'levelup':
        this.arp([60, 64, 67, 72, 76], 0.08, 'square', 0.7, 0.07);
        break;
      case 'quest':
        this.arp([62, 66, 69, 74], 0.11, 'triangle', 0.9, 0.1);
        break;
      case 'victory':
        this.arp([57, 60, 64, 69, 72, 76], 0.14, 'sawtooth', 1.4, 0.06);
        this.tone('sine', 55, 55, 2.5, 0.2, 0, 0.5);
        setTimeout(() => this.endBoss(), 2500);
        break;
      case 'curse':
        this.tone('sawtooth', 220, 55, 1.2, 0.12, 0, 0.6);
        this.tone('sawtooth', 233, 58, 1.2, 0.1, 0, 0.6);
        break;
      case 'shrine':
        this.arp([69, 73, 76, 81], 0.06, 'sine', 1.5, 0.12);
        break;
      case 'death':
        this.tone('sawtooth', 200, 40, 2.4, 0.15, 0, 0.7);
        this.tone('sine', 110, 30, 2.4, 0.2);
        break;
      case 'roar':
        this.burst('lowpass', 500, 80, 1.3, 0.55, 0, 2);
        this.tone('sawtooth', 90, 45, 1.2, 0.2, 0, 0.5);
        break;
      case 'equip':
        this.burst('bandpass', 1400, 900, 0.12, 0.3, 0, 6);
        break;
      case 'allocate':
        this.tone('triangle', 660, 990, 0.25, 0.12, 0, 0.4);
        break;
      case 'salvage':
        this.burst('bandpass', 2500, 600, 0.3, 0.35, 0, 3);
        this.burst('bandpass', 1800, 400, 0.25, 0.3, 0.1, 3);
        break;
      case 'forge':
        this.tone('square', 1200, 1100, 0.25, 0.08, 0, 0.5);
        this.burst('bandpass', 3000, 2000, 0.2, 0.25, 0, 8);
        break;
      case 'open':
        this.burst('bandpass', 800, 1600, 0.08, 0.12, 0, 2);
        break;
      default:
        this.tone('sine', 600, 600, 0.08, 0.08);
    }
  }
}
