// Prueba de humo en navegador real (Chromium de Playwright):
// sirve la build, emula un iPhone 15 en horizontal y juega con toques reales
// (CDP multitáctil): título → clase → campamento → mazmorra → combate →
// botín → equipo → atributos → árbol → jefe → muerte → guardado. Después,
// escritorio con teclado. Falla si algo no funciona.
//
// Uso: npm run build && npm run smoke
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
const PORT = 4173;
const URL = `http://localhost:${PORT}/?test=1`;
const SHOTS = 'screenshots';

const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'pipe' });
await new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error('vite preview no arrancó')), 20000);
  server.stdout.on('data', (d) => {
    if (String(d).includes(String(PORT))) {
      clearTimeout(t);
      resolve();
    }
  });
});

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
};

const browser = await chromium.launch();
try {
  await mkdir(SHOTS, { recursive: true });
  const { defaultBrowserType: _ignored, ...iphone } = devices['iPhone 15 landscape'];
  const ctx = await browser.newContext({ ...iphone });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const snap = () => page.evaluate(() => window.__ASHENFALL__.snapshot());
  const api = (fn, ...args) => page.evaluate(([f, a]) => window.__ASHENFALL__.api()[f](...a), [fn, args]);
  const hero = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__ASHENFALL__.hero())));

  // ---- Toques mediante CDP ----
  const cdp = await ctx.newCDPSession(page);
  const touches = new Map();
  const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...touches.entries()].map(([id, p]) => ({ id, x: p.x, y: p.y })) });
  const touchDown = async (id, x, y) => {
    touches.set(id, { x, y });
    await send('touchStart');
  };
  const touchMove = async (id, x, y) => {
    touches.set(id, { x, y });
    await send('touchMove');
  };
  const touchUp = async (id) => {
    touches.delete(id);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [...touches.entries()].map(([i, q]) => ({ id: i, x: q.x, y: q.y })) });
  };
  const center = async (sel) => {
    const b = await page.locator(sel).first().boundingBox();
    if (!b) throw new Error(`No se encuentra ${sel}`);
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };
  const tapSel = async (sel, id = 9) => {
    const c = await center(sel);
    await touchDown(id, c.x, c.y);
    await touchUp(id);
    await page.waitForTimeout(150);
  };

  // ================= Título y creación =================
  await page.goto(URL);
  await page.waitForFunction(() => document.getElementById('loading')?.classList.contains('done'), null, { timeout: 20000 });
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('[data-test=new]');
  check('Pantalla de título', await page.locator('.title h1').textContent() === 'ASHENFALL');
  await page.screenshot({ path: `${SHOTS}/01-titulo.png` });
  await page.tap('[data-test=new]');
  await page.tap('[data-test=class-warrior]');
  await page.fill('.title input[type=text]', 'Smoke');
  await page.screenshot({ path: `${SHOTS}/02-clases.png` });
  await page.tap('[data-test=start]');
  await page.waitForFunction(() => window.__ASHENFALL__.snapshot()?.level === 'camp', null, { timeout: 15000 });
  await page.waitForTimeout(600);
  const h0 = await hero();
  check('Se crea el héroe y entra al campamento', h0.name === 'Smoke' && h0.classId === 'warrior');
  await page.screenshot({ path: `${SHOTS}/03-campamento.png` });

  const vp = page.viewportSize();
  for (const sel of ['.btn-attack', '.btn-dodge', '.btn-skill-0', '.btn-skill-3', '.btn-potion', '.menubtn']) {
    const b = await page.locator(sel).first().boundingBox();
    check(`Control dentro de pantalla: ${sel}`, b && b.x >= 0 && b.y >= 0 && b.x + b.width <= vp.width && b.y + b.height <= vp.height);
  }
  const atk = await page.locator('.btn-attack').boundingBox();
  check('Botón de ataque ≥ 44 pt (guía de Apple)', atk.width >= 44 && atk.height >= 44, `${atk.width}px`);

  // ---- Joystick: arriba en pantalla => x+y del mundo disminuye ----
  const joy = { x: 150, y: vp.height - 90 };
  const s0 = await snap();
  await touchDown(1, joy.x, joy.y);
  await touchMove(1, joy.x, joy.y - 60);
  await page.waitForTimeout(600);
  const s1 = await snap();
  await touchUp(1);
  const dSum = s1.player.x + s1.player.y - (s0.player.x + s0.player.y);
  check('El joystick mueve al jugador hacia arriba en pantalla', dSum < -0.8, `Δ(x+y)=${dSum.toFixed(2)}`);

  // ---- Interactuar con un PNJ (botón contextual) ----
  const npcs = (await api('interactables')).filter((i) => i.kind === 'npc');
  check('El campamento tiene 3 personajes', npcs.length === 3);
  await api('teleport', npcs[0].x + 0.8, npcs[0].y + 0.8);
  await page.waitForSelector('.interact:not(.hidden)', { timeout: 3000 });
  await tapSel('.interact');
  check('El botón de interacción abre el diálogo del PNJ', (await page.locator('.overlay .panel-head h2').count()) === 1, await page.locator('.overlay .panel-head h2').textContent());
  await tapSel('.panel-close');

  // ================= Viaje a la mazmorra =================
  await tapSel('.menubtn:nth-child(4)'); // mapa
  await page.waitForSelector('.zone .tiers button');
  await page.screenshot({ path: `${SHOTS}/04-mapa.png` });
  await tapSel('.zone .tiers button');
  await page.waitForFunction(() => window.__ASHENFALL__.snapshot()?.level === 'dungeon', null, { timeout: 15000 });
  await page.waitForTimeout(800);
  const d0 = await snap();
  check('Viajar a una mazmorra procedural', d0.zone === 'bosque', `semilla ${d0.seed}`);

  // ---- Combate real: ir a por grupos y atacar con dos dedos ----
  await api('godMode');
  const atkC = await center('.btn-attack');
  const skC = await center('.btn-skill-0');
  const toScreenDir = (dx, dy) => {
    const sx = (dx - dy) * 32;
    const sy = (dx + dy) * 16;
    const l = Math.hypot(sx, sy) || 1;
    return { x: sx / l, y: sy / l };
  };
  let usedSkill = false;
  let shot = false;
  let rageSeen = 0;
  let farTime = 0;
  let exitReason = 'tiempo agotado';
  let iterations = 0;
  let lastKey = '';
  const deadline = Date.now() + 60000;
  await touchDown(1, joy.x, joy.y);
  while (Date.now() < deadline) {
    const s = await snap();
    iterations++;
    // La prueba mide el combate, no la supervivencia: cura cada ciclo.
    if (s.player.life < s.player.maxLife * 0.5) await api('heal');
    if (s.hero.kills >= 8) {
      exitReason = 'objetivo cumplido';
      break;
    }
    rageSeen = Math.max(rageSeen, s.player.resource);
    if (process.env.SMOKE_DEBUG) console.log('LOOP', s.enemies.length, s.paused, s.player.x.toFixed(1), s.player.y.toFixed(1));
    if (!s.enemies.some((e) => e.id !== 'looter')) {
      // Salta al siguiente grupo sin activar (como si caminara hasta él).
      const pack = (await api('packs')).find((p) => !p.activated);
      if (!pack) {
        exitReason = 'sin grupos';
        break;
      }
      await api('teleport', pack.x + 3, pack.y + 3);
      await page.waitForTimeout(250);
      continue;
    }
    let target = null;
    let best = Infinity;
    // El saqueador huye: no se persigue en esta prueba.
    for (const e of s.enemies) {
      if (e.id === 'looter') continue;
      const d = Math.hypot(e.x - s.player.x, e.y - s.player.y);
      if (d < best) [best, target] = [d, e];
    }
    if (!target) {
      const pack = (await api('packs')).find((p) => !p.activated);
      if (!pack) {
        exitReason = 'sin grupos (solo saqueador)';
        break;
      }
      await api('teleport', pack.x + 3, pack.y + 3);
      await page.waitForTimeout(250);
      continue;
    }
    // Si un objetivo queda lejos mucho rato (detrás de un muro), acercarse de golpe.
    // Sin progreso (el objetivo no pierde vida): suele ser una esquina entre ambos.
    const key = `${target.id}:${Math.round(target.life)}`;
    farTime = key === lastKey ? farTime + 1 : 0;
    lastKey = key;
    if (farTime > 40) {
      await api('teleport', target.x - 1, target.y - 1);
      farTime = 0;
    }
    if (process.env.SMOKE_DEBUG) console.log('DBG', s.hero.kills, target.id, target.state, Math.round(target.life), best.toFixed(1), s.player.x.toFixed(1), s.player.y.toFixed(1), Math.round(s.player.life));
    const dir = toScreenDir(target.x - s.player.x, target.y - s.player.y);
    const k = best > 1.2 ? 60 : 8;
    await touchMove(1, joy.x + dir.x * k, joy.y + dir.y * k);
    if (best < 2.4 && !touches.has(2)) await touchDown(2, atkC.x, atkC.y);
    if (best >= 2.4 && touches.has(2)) await touchUp(2);
    if (!shot && best < 1.8) {
      await page.screenshot({ path: `${SHOTS}/05-combate.png` });
      shot = true;
    }
    if (!usedSkill && s.player.resource >= 25 && best < 2.5) {
      await touchDown(4, skC.x, skC.y);
      await touchUp(4);
      await page.waitForTimeout(300);
      usedSkill = (await snap()).player.casts > s.player.casts;
    }
    await page.waitForTimeout(80);
  }
  if (touches.has(2)) await touchUp(2);
  await touchUp(1);
  const s3 = await snap();
  const h3 = await hero();
  check('El ataque mata enemigos', s3.hero.kills >= 3, `${s3.hero.kills} bajas, ${iterations} ciclos, fin: ${exitReason}`);
  check('Matar da experiencia', h3.xp > 0 || h3.level > 1, `nivel ${h3.level}, xp ${h3.xp}`);
  check('Los golpes generan Furia', rageSeen > 0, `máx ${Math.round(rageSeen)}`);
  check('El botón de habilidad lanza Golpe Sísmico', usedSkill);

  // ---- Subir de nivel, atributos y árbol ----
  await api('giveXp', 5000);
  await page.waitForTimeout(300);
  const h4 = await hero();
  check('Subir de nivel da puntos', h4.level > 1 && h4.attributePoints > 0 && h4.skillPoints > 0, `nivel ${h4.level}`);
  await tapSel('.menubtn:nth-child(2)');
  await page.locator('.attr .plus').first().tap();
  await page.waitForTimeout(150);
  check('Asignar un punto de Fuerza', (await hero()).allocated.strength === 1);
  await page.screenshot({ path: `${SHOTS}/07-personaje.png` });
  await tapSel('.panel-close');
  await tapSel('.menubtn:nth-child(3)');
  await page.waitForSelector('.tree svg');
  const nodes = page.locator('.tree svg circle[fill="transparent"]');
  const n = await nodes.count();
  let allocated = false;
  for (let i = 0; i < n && !allocated; i++) {
    await nodes.nth(i).click({ force: true });
    const btn = page.locator('.tree .info button:has-text("Asignar"):not([disabled])');
    if (await btn.count()) {
      await btn.click();
      allocated = (await hero()).tree.length > 1;
    }
  }
  check('Asignar un nodo del árbol', allocated, `${n} nodos`);
  await page.screenshot({ path: `${SHOTS}/08-arbol.png` });
  await tapSel('.panel-close');

  // ---- Equipar con doble toque (objeto raro de nivel actual) ----
  const given = await api('giveItem', 'sword', 'rare');
  await tapSel('.menubtn:nth-child(1)');
  await page.waitForSelector('.inv');
  const weaponBefore = (await hero()).equipment.weapon?.uid;
  const newSlot = page.locator('.grid .slot').nth(given);
  await newSlot.tap();
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${SHOTS}/06-inventario.png` });
  check('La ficha compara con lo equipado', (await page.locator('.detail .cmp').count()) === 1);
  await newSlot.tap();
  await page.waitForTimeout(200);
  const h45 = await hero();
  check('Doble toque equipa el objeto y el anterior vuelve al inventario', h45.equipment.weapon?.uid !== weaponBefore && h45.inventory.some((i) => i && i.uid === weaponBefore));
  await tapSel('.panel-close');

  // ================= Jefe =================
  const bp = await api('bossPos');
  await api('teleport', bp.x - 4, bp.y - 4);
  await page.waitForFunction(() => window.__ASHENFALL__.snapshot().boss !== null, null, { timeout: 5000 });
  let bossShot = false;
  let lastBoss = null;
  let phaseSeen = 0;
  await touchDown(1, joy.x, joy.y);
  await touchDown(2, atkC.x, atkC.y);
  const bossDeadline = Date.now() + 40000;
  while (Date.now() < bossDeadline) {
    const s = await snap();
    if (!s.boss?.alive) break;
    phaseSeen = Math.max(phaseSeen, s.boss.phase);
    const b = s.enemies.find((e) => e.rank === 'boss');
    if (b) lastBoss = b;
    if (b) {
      const d = Math.hypot(b.x - s.player.x, b.y - s.player.y);
      const dir = toScreenDir(b.x - s.player.x, b.y - s.player.y);
      await touchMove(1, joy.x + dir.x * (d > 1.6 ? 60 : 8), joy.y + dir.y * (d > 1.6 ? 60 : 8));
    }
    if (!bossShot && (await page.locator('.bossbar:not(.hidden)').count())) {
      await page.screenshot({ path: `${SHOTS}/09-jefe.png` });
      bossShot = true;
    }
    await api('heal');
    await page.waitForTimeout(120);
  }
  await touchUp(2);
  await touchUp(1);
  check('La barra del jefe aparece al enfrentarlo', bossShot);
  let sb = await snap();
  const bossAt = sb.enemies.find((e) => e.rank === 'boss') ?? lastBoss ?? (await api('bossPos'));
  // Remata (la transición de fase es invulnerable: se reintenta).
  for (let i = 0; i < 10 && (await snap()).boss?.alive; i++) {
    await api('killAll');
    await page.waitForTimeout(500);
  }
  await page.waitForTimeout(1500);
  sb = await snap();
  const h5 = await hero();
  check('El jefe cambia de fase durante el combate', phaseSeen >= 1, `fase máx ${phaseSeen + 1}`);
  check('Derrotar al jefe completa la zona y desbloquea la siguiente', h5.zones.cleared[0] >= 0 && h5.zones.unlocked >= 1);
  check('El jefe suelta botín', sb.loot > 0, `${sb.loot} objetos en el suelo`);
  await page.screenshot({ path: `${SHOTS}/10-victoria.png` });

  // ---- Recoger el botín del jefe ----
  const invBefore = (await hero()).inventory.filter(Boolean).length;
  await api('teleport', bossAt.x, bossAt.y);
  await page.waitForTimeout(1200);
  for (let i = 0; i < 12; i++) {
    await api('interact');
    await page.waitForTimeout(60);
  }
  const invAfter = (await hero()).inventory.filter(Boolean).length;
  check('Se recogen objetos del suelo', invAfter > invBefore, `${invBefore} → ${invAfter} objetos, ${(await hero()).gold} oro`);

  // ---- Portal de vuelta y guardado ----
  const portals = (await api('interactables')).filter((i) => i.kind === 'portal');
  check('Aparece el portal de vuelta junto al jefe', portals.some((p) => Math.hypot(p.x - bossAt.x, p.y - bossAt.y) < 6));
  await api('travel', { kind: 'camp' });
  await page.waitForFunction(() => window.__ASHENFALL__.snapshot()?.level === 'camp', null, { timeout: 15000 });
  await page.reload();
  await page.waitForSelector('[data-test=continue]', { timeout: 15000 });
  await page.tap('[data-test=continue]');
  await page.waitForFunction(() => window.__ASHENFALL__.snapshot()?.level === 'camp', null, { timeout: 15000 });
  const h6 = await hero();
  check('La partida se guarda y se continúa', h6.level === h5.level && h6.zones.unlocked === h5.zones.unlocked, `nivel ${h6.level}`);
  check('Sin errores en consola (iPhone)', errors.length === 0, errors.slice(0, 3).join(' | '));
  console.log(`FPS en el entorno de prueba (sin GPU, solo orientativo): ${(await snap()).fps}`);
  await ctx.close();

  // ================= Escritorio: teclado y muerte =================
  const desk = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const dp = await desk.newPage();
  const dErrors = [];
  dp.on('pageerror', (e) => dErrors.push(String(e)));
  dp.on('console', (m) => m.type() === 'error' && dErrors.push(m.text()));
  await dp.goto(URL);
  await dp.waitForFunction(() => document.getElementById('loading')?.classList.contains('done'));
  await dp.evaluate(() => window.__ASHENFALL__.quickStart('sorcerer', { kind: 'dungeon', zone: 0, tier: 4, seed: 99 }));
  await dp.waitForFunction(() => window.__ASHENFALL__.snapshot()?.level === 'dungeon', null, { timeout: 15000 });
  const k0 = await dp.evaluate(() => window.__ASHENFALL__.snapshot());
  await dp.keyboard.down('d');
  await dp.waitForTimeout(600);
  await dp.keyboard.up('d');
  const k1 = await dp.evaluate(() => window.__ASHENFALL__.snapshot());
  check('Escritorio: D mueve a la derecha en pantalla', k1.player.x - k1.player.y - (k0.player.x - k0.player.y) > 0.8);
  const touchVisible = await dp.locator('.joy-zone').isVisible();
  check('Escritorio: el joystick táctil se oculta', !touchVisible);
  await dp.keyboard.press('i');
  check('Escritorio: I abre el inventario', (await dp.locator('.inv').count()) === 1);
  await dp.keyboard.press('Escape');
  check('Escritorio: Esc cierra el panel', (await dp.locator('.overlay').count()) === 0);
  await dp.screenshot({ path: `${SHOTS}/11-escritorio.png` });
  // Tormento a nivel 1: los monstruos matan rápido. Recorre grupos hasta caer.
  const packs = await dp.evaluate(() => window.__ASHENFALL__.api().packs());
  for (const pk of packs) {
    await dp.evaluate(([x, y]) => window.__ASHENFALL__.api().teleport(x, y), [pk.x, pk.y]);
    const died = await dp.waitForSelector('.death', { timeout: 12000 }).then(() => true).catch(() => false);
    if (died) break;
  }
  const dead = await dp.evaluate(() => window.__ASHENFALL__.snapshot());
  check('Los enemigos dañan al jugador y puede morir', !dead.player.alive);
  await dp.screenshot({ path: `${SHOTS}/12-muerte.png` });
  await dp.click('.death button');
  await dp.waitForFunction(() => window.__ASHENFALL__.snapshot()?.level === 'camp', null, { timeout: 15000 }).catch(() => {});
  const reborn = await dp.evaluate(() => window.__ASHENFALL__.snapshot());
  check('Revivir lleva al campamento con vida completa', reborn.level === 'camp' && reborn.player.alive && reborn.player.life === reborn.player.maxLife);
  check('Escritorio: sin errores', dErrors.length === 0, dErrors.slice(0, 3).join(' | '));
  await desk.close();
} finally {
  await browser.close();
  server.kill();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} comprobaciones superadas`);
process.exit(failed.length ? 1 : 0);
