// Genera los iconos PNG de la PWA a partir de un SVG original, con el
// Chromium de Playwright (sin dependencias nuevas del proyecto).
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';

// Playwright no es dependencia del juego: se usa la instalación global.
const { chromium } = createRequire(import.meta.url)('playwright');

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="bg" cx="50%" cy="45%" r="70%">
      <stop offset="0" stop-color="#3a1210"/><stop offset=".6" stop-color="#120608"/><stop offset="1" stop-color="#050305"/>
    </radialGradient>
    <linearGradient id="blade" x1="0" x2="1"><stop offset="0" stop-color="#7a7e8c"/><stop offset=".5" stop-color="#f0f2f6"/><stop offset="1" stop-color="#5c5f6c"/></linearGradient>
    <radialGradient id="ember" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd48a"/><stop offset=".5" stop-color="#e2601e" stop-opacity=".7"/><stop offset="1" stop-color="#e2601e" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <circle cx="256" cy="300" r="150" fill="url(#ember)"/>
  <path d="M256 70 L278 110 L272 330 L256 350 L240 330 L234 110 Z" fill="url(#blade)"/>
  <rect x="180" y="330" width="152" height="22" rx="6" fill="#c9a25a"/>
  <rect x="245" y="352" width="22" height="70" rx="4" fill="#3a2214"/>
  <circle cx="256" cy="436" r="16" fill="#c9a25a"/>
  <g stroke="#c9a25a" stroke-width="10" stroke-linecap="round" opacity=".9">
    <path d="M120 400 L160 380"/><path d="M392 400 L352 380"/>
  </g>
</svg>`;

await mkdir('public/icons', { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size] of [['icon-192', 192], ['icon-512', 512], ['apple-touch-icon', 180]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
  await page.screenshot({ path: `public/icons/${name}.png`, omitBackground: false });
  console.log(`public/icons/${name}.png`);
}
await browser.close();
