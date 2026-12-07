import type { DerivedStats } from '../stats/Derived';

/**
 * Afijos de élite. Cada uno cambia cómo se pelea contra el monstruo,
 * no solo sus números. El comportamiento vive en Enemy (ganchos por id).
 */
export type AffixId = 'robusto' | 'veloz' | 'igneo' | 'gelido' | 'vampirico' | 'blindado' | 'electrico' | 'pestilente';

export interface EliteAffix {
  id: AffixId;
  name: string;
  description: string;
  color: string;
  /** Ajuste de estadísticas al crearse. */
  modify?(s: DerivedStats): void;
}

export const AFFIXES: Record<AffixId, EliteAffix> = {
  robusto: { id: 'robusto', name: 'Robusto', description: '+60 % de vida', color: '#d8c8a8', modify: (s) => (s.maxLife = Math.round(s.maxLife * 1.6)) },
  veloz: { id: 'veloz', name: 'Veloz', description: 'Se mueve y ataca más rápido', color: '#e8e8a0', modify: (s) => ((s.moveSpeed *= 1.35), (s.attackSpeed *= 1.3)) },
  igneo: { id: 'igneo', name: 'Ígneo', description: 'Hace llover fuego sobre ti', color: '#ff8a3a', modify: (s) => (s.res.fire = Math.min(0.75, s.res.fire + 0.3)) },
  gelido: { id: 'gelido', name: 'Gélido', description: 'Lanza novas de escarcha', color: '#8fd0ff', modify: (s) => (s.res.cold = Math.min(0.75, s.res.cold + 0.3)) },
  vampirico: { id: 'vampirico', name: 'Vampírico', description: 'Se cura al golpearte', color: '#d04050' },
  blindado: {
    id: 'blindado', name: 'Blindado', description: 'Armadura y resistencias muy altas', color: '#a0a8b8',
    modify: (s) => {
      s.armor *= 2;
      for (const k of ['fire', 'cold', 'lightning', 'poison'] as const) s.res[k] = Math.min(0.75, s.res[k] + 0.25);
    },
  },
  electrico: { id: 'electrico', name: 'Eléctrico', description: 'Suelta chispas al recibir golpes', color: '#f4ef7a', modify: (s) => (s.res.lightning = Math.min(0.75, s.res.lightning + 0.3)) },
  pestilente: { id: 'pestilente', name: 'Pestilente', description: 'Deja charcos venenosos', color: '#8fe060', modify: (s) => (s.res.poison = Math.min(0.75, s.res.poison + 0.3)) },
};

export const AFFIX_IDS = Object.keys(AFFIXES) as AffixId[];

const FIRST = ['Vrask', 'Morgul', 'Thalia', 'Ezrah', 'Karn', 'Ulvane', 'Seth', 'Nyx', 'Draven', 'Hask', 'Oruk', 'Belis', 'Grenn', 'Ishka'];
const LAST = ['el Maldito', 'Sangrenegra', 'Rompehuesos', 'el Hambriento', 'la Sombra', 'el Impío', 'Ojohueco', 'Pielhendida', 'el Olvidado', 'Cenizagris'];

export function rareName(random: () => number): string {
  return `${FIRST[Math.floor(random() * FIRST.length)]} ${LAST[Math.floor(random() * LAST.length)]}`;
}

/** Elige `n` afijos distintos. */
export function rollAffixes(n: number, random: () => number): AffixId[] {
  const pool = [...AFFIX_IDS];
  const out: AffixId[] = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  return out;
}
