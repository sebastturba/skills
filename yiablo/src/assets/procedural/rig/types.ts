/** Poses y apariencias para el dibujo paramétrico de personajes. */

export interface Pose {
  /** Ángulo de cada pierna respecto a la vertical (rad, + hacia delante). */
  legF: number;
  legB: number;
  /** Ángulo del brazo del arma (rad, 0 = colgando, + hacia delante/arriba). */
  armF: number;
  /** Ángulo del brazo libre / escudo. */
  armB: number;
  /** Inclinación del torso (rad, + hacia delante). */
  lean: number;
  /** Desplazamiento vertical del cuerpo (px lógicos, + arriba). */
  bob: number;
  /** 0 = de pie, 1 = tendido en el suelo. */
  fall: number;
  /** Brillo de lanzamiento de hechizo 0..1. */
  glow: number;
}

export const NEUTRAL: Pose = { legF: 0, legB: 0, armF: 0.8, armB: -0.1, lean: 0, bob: 0, fall: 0, glow: 0 };

export type BodyStyle = 'armored' | 'robed' | 'leather' | 'skeleton' | 'zombie' | 'demon' | 'cultist';
export type HelmStyle = 'greathelm' | 'hood' | 'horned' | 'none' | 'crown' | 'cowl' | 'skull';
export type WeaponStyle = 'sword' | 'axe' | 'greatsword' | 'staff' | 'bow' | 'dagger' | 'claws' | 'spear' | 'mace' | 'none';
export type OffhandStyle = 'shield' | 'dagger' | 'orb' | 'none';

export interface HumanoidLook {
  body: BodyStyle;
  /** Colores CSS. */
  skin: string;
  primary: string;
  secondary: string;
  metal: string;
  helm: HelmStyle;
  weapon: WeaponStyle;
  offhand: OffhandStyle;
  cape?: string;
  /** Color de ojos brillantes (no-muertos, demonios). */
  eyes?: string;
  /** Color del brillo del arma o del hechizo. */
  aura?: string;
  horns?: boolean;
  wings?: boolean;
  /** Grosor relativo del cuerpo (1 = normal). */
  bulk?: number;
  /** Inclinación base (zombis encorvados). */
  hunch?: number;
}

export type BeastKind = 'wolf' | 'boar' | 'stag' | 'hound' | 'spider';

export interface BeastLook {
  kind: BeastKind;
  fur: string;
  belly: string;
  eyes: string;
  /** Detalle: astas, colmillos, llamas… */
  accent: string;
}

export const ANIMS = {
  idle: 2,
  walk: 4,
  attack: 4,
  cast: 3,
  death: 4,
} as const;

export type AnimName = keyof typeof ANIMS;
