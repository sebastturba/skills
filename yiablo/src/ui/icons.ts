/** Iconos SVG originales para la interfaz (sin recursos externos). */
const svg = (body: string) =>
  `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const ICONS = {
  sword: svg(
    '<path d="M34 6l8 0 0 8-19 19-8-8z" fill="currentColor" fill-opacity=".18"/><path d="M15 25l8 8M11 29l8 8M8 40l5-5M17 31l-4 4"/>',
  ),
  slam: svg(
    '<path d="M18 8h12l2 10H16z" fill="currentColor" fill-opacity=".2"/><path d="M16 18h16v6H16zM24 24v6"/><path d="M8 36l6-4 4 6 6-6 6 6 4-6 6 4M6 42h36"/>',
  ),
  dodge: svg(
    '<path d="M10 30c0-9 7-16 16-16h8"/><path d="M30 8l6 6-6 6"/><path d="M38 20c0 9-7 16-16 16h-8"/><path d="M18 42l-6-6 6-6"/>',
  ),
  lock: svg('<rect x="12" y="22" width="24" height="18" rx="3"/><path d="M17 22v-6a7 7 0 0 1 14 0v6"/>'),
  bag: svg(
    '<path d="M12 18h24l-3 22H15z" fill="currentColor" fill-opacity=".15"/><path d="M18 18v-3a6 6 0 0 1 12 0v3M18 26h12"/>',
  ),
  map: svg('<path d="M8 12l10-4 12 4 10-4v28l-10 4-12-4-10 4z"/><path d="M18 8v28M30 12v28"/>'),
  tree: svg(
    '<circle cx="24" cy="10" r="4"/><circle cx="12" cy="26" r="4"/><circle cx="36" cy="26" r="4"/><circle cx="24" cy="40" r="4"/><path d="M21 13l-6 10M27 13l6 10M15 29l6 8M33 29l-6 8"/>',
  ),
} as const;

export type IconName = keyof typeof ICONS;
