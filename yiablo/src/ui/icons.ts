/** Iconos SVG originales para la interfaz (sin recursos externos). */
const svg = (body: string) =>
  `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const F = 'fill="currentColor" fill-opacity=".2"';

export const ICONS = {
  // ---- Habilidades ----
  sword: svg(`<path d="M34 6h8v8L23 33l-8-8z" ${F}/><path d="M15 25l8 8M11 29l8 8M8 40l5-5"/>`),
  slam: svg(`<path d="M18 8h12l2 10H16z" ${F}/><path d="M16 18h16v6H16zM24 24v6"/><path d="M8 36l6-4 4 6 6-6 6 6 4-6 6 4M6 42h36"/>`),
  whirl: svg('<path d="M24 24m-4 0a4 4 0 1 0 8 0a8 8 0 1 0-16 0a12 12 0 1 0 24 0a16 16 0 1 0-32 0"/>'),
  charge: svg(`<path d="M30 14l12 10-12 10z" ${F}/><path d="M6 18h18M10 24h20M6 30h18"/>`),
  cry: svg(`<path d="M10 20h8l10-8v24l-10-8h-8z" ${F}/><path d="M34 16c3 3 3 13 0 16M38 12c5 5 5 19 0 24"/>`),
  leap: svg('<path d="M8 38c4-18 14-28 28-28"/><path d="M30 6l6 4-4 6"/><path d="M14 42h24M18 38l-3 4M30 38l3 4M24 36v6"/>'),
  rend: svg('<path d="M12 8l20 32M20 6l18 28M8 16l16 26"/><circle cx="36" cy="40" r="2" fill="currentColor"/><circle cx="40" cy="34" r="1.6" fill="currentColor"/>'),
  bolt: svg(`<path d="M24 6l14 18-14 18-14-18z" ${F}/><circle cx="24" cy="24" r="5"/>`),
  fireball: svg(`<circle cx="18" cy="30" r="10" ${F}/><path d="M26 22c6-8 12-10 16-10-2 4-4 8-10 12M24 18c2-6 6-10 10-12M30 28c6-2 10-2 12 0"/>`),
  nova: svg('<circle cx="24" cy="24" r="5"/><path d="M24 4v8M24 36v8M4 24h8M36 24h8M10 10l6 6M32 32l6 6M38 10l-6 6M16 32l-6 6"/>'),
  chain: svg('<path d="M6 10l10 8-4 4 12 8-4 4 16 8"/><circle cx="6" cy="10" r="2" fill="currentColor"/><circle cx="42" cy="42" r="2" fill="currentColor"/>'),
  meteor: svg(`<circle cx="30" cy="30" r="9" ${F}/><path d="M6 6l18 18M12 4l14 14M4 12l14 14"/>`),
  blink: svg('<circle cx="12" cy="24" r="5" stroke-dasharray="3 3"/><circle cx="36" cy="24" r="6"/><path d="M18 24h10M24 19l5 5-5 5"/>'),
  lance: svg(`<path d="M6 42L34 14l8-8-2 10-26 26z" ${F}/><path d="M30 10l8 8"/>`),
  arrow: svg('<path d="M8 40L38 10"/><path d="M28 10h10v10"/><path d="M8 40l2-8M8 40l8-2M12 36l2-6M12 36l6-2"/>'),
  multi: svg('<path d="M10 38L36 8M10 38L42 22M10 38L24 6"/><path d="M30 8h6v6M36 18l6 4-4 6M18 8l6-2 2 6"/>'),
  rain: svg('<path d="M10 6v12M18 4v12M26 6v12M34 4v12M14 22v10M22 20v10M30 22v10M38 20v10"/><path d="M6 42h36"/>'),
  trap: svg(`<ellipse cx="24" cy="30" rx="16" ry="8" ${F}/><path d="M10 26l4-8M18 24l2-9M28 24l-2-9M38 26l-4-8"/><circle cx="24" cy="30" r="3" fill="currentColor"/>`),
  pierce: svg('<path d="M4 24h40M36 16l8 8-8 8"/><circle cx="16" cy="24" r="5"/><circle cx="28" cy="24" r="5"/>'),
  dagger: svg(`<path d="M10 38l18-18 6 6-18 18z" ${F}/><path d="M28 20l12-12M30 14l4 4M38 30l-12-12"/>`),
  mark: svg('<circle cx="24" cy="24" r="14"/><circle cx="24" cy="24" r="6"/><path d="M24 4v10M24 34v10M4 24h10M34 24h10"/>'),
  dodge: svg('<path d="M10 30c0-9 7-16 16-16h8"/><path d="M30 8l6 6-6 6"/><path d="M38 20c0 9-7 16-16 16h-8"/><path d="M18 42l-6-6 6-6"/>'),
  // ---- Interfaz ----
  lock: svg('<rect x="12" y="22" width="24" height="18" rx="3"/><path d="M17 22v-6a7 7 0 0 1 14 0v6"/>'),
  bag: svg(`<path d="M12 18h24l-3 22H15z" ${F}/><path d="M18 18v-3a6 6 0 0 1 12 0v3M18 26h12"/>`),
  map: svg('<path d="M8 12l10-4 12 4 10-4v28l-10 4-12-4-10 4z"/><path d="M18 8v28M30 12v28"/>'),
  tree: svg('<circle cx="24" cy="10" r="4"/><circle cx="12" cy="26" r="4"/><circle cx="36" cy="26" r="4"/><circle cx="24" cy="40" r="4"/><path d="M21 13l-6 10M27 13l6 10M15 29l6 8M33 29l-6 8"/>'),
  person: svg(`<circle cx="24" cy="14" r="7" ${F}/><path d="M10 42c0-10 6-16 14-16s14 6 14 16"/>`),
  scroll: svg(`<path d="M14 8h22v28a6 6 0 0 1-6 6H12a6 6 0 0 0 6-6V8" ${F}/><path d="M20 16h10M20 22h10M20 28h6"/>`),
  menu: svg('<path d="M10 14h28M10 24h28M10 34h28"/>'),
  potion: svg(`<path d="M20 6h8v8l8 10a10 10 0 0 1-8 16h-8a10 10 0 0 1-8-16l8-10z" ${F}/><path d="M18 6h12M16 28h16"/>`),
  hand: svg(`<path d="M16 26V12a3 3 0 0 1 6 0v12V8a3 3 0 0 1 6 0v16V12a3 3 0 0 1 6 0v18c0 8-5 12-11 12s-9-3-12-8l-5-8a3 3 0 0 1 5-3z" ${F}/>`),
  close: svg('<path d="M12 12l24 24M36 12L12 36"/>'),
  gold: svg(`<ellipse cx="24" cy="30" rx="14" ry="6" ${F}/><path d="M10 30v-6c0-3 6-6 14-6s14 3 14 6v6"/><ellipse cx="24" cy="24" rx="14" ry="6"/>`),
  skull: svg(`<path d="M12 22a12 12 0 0 1 24 0v8l-4 2v6H16v-6l-4-2z" ${F}/><circle cx="19" cy="24" r="3"/><circle cx="29" cy="24" r="3"/>`),
} as const;

export type IconName = keyof typeof ICONS;

export function icon(name: string): string {
  return (ICONS as Record<string, string>)[name] ?? ICONS.lock;
}
