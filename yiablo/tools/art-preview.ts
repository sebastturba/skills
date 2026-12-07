// Herramienta de desarrollo (no forma parte de la build): dibuja todas las
// hojas de sprites para revisarlas. Abrir /tools/art-preview.html con `npm run dev`.
import { paintSheet, FRAME_W, FRAME_H } from '../src/assets/procedural/rig/Sheet';
import { LOOKS } from '../src/data/looks';

const out = document.getElementById('out')!;
const only = new URLSearchParams(location.search).get('only');
for (const [key, { spec }] of Object.entries(LOOKS)) {
  if (only && !only.split(',').includes(key)) continue;
  const h = document.createElement('h3');
  h.textContent = key;
  const c = document.createElement('canvas');
  const s = 2;
  c.width = FRAME_W * s * 17;
  c.height = FRAME_H * s * 2;
  paintSheet(c.getContext('2d')!, spec, s);
  out.append(h, c);
}
document.body.dataset.ready = '1';
