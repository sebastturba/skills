// Prueba de humo en navegador real (Chromium de Playwright):
// compila, sirve la build, emula un iPhone 15 en horizontal y juega con
// toques reales (joystick + botones, multitáctil). Falla si algo no funciona.
//
// Uso: npm run build && node scripts/smoke.mjs
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
const PORT = 4173;
const URL = `http://localhost:${PORT}/`;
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
  results.push({ name, ok, detail });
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

  await page.goto(URL);
  await page.waitForFunction(() => document.getElementById('loading')?.classList.contains('done'), null, { timeout: 15000 });
  const snap = () => page.evaluate(() => window.__ASHENFALL__.snapshot());
  const s0 = await snap();
  check('El juego arranca y la escena está activa', !!s0 && s0.player.alive, `semilla ${s0?.seed}`);

  // ---- Toques mediante CDP (Playwright no tiene arrastre táctil nativo) ----
  const cdp = await ctx.newCDPSession(page);
  const touches = new Map();
  const send = async (type) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: [...touches.entries()].map(([id, p]) => ({ id, x: p.x, y: p.y })),
    });
  const touchDown = async (id, x, y) => {
    touches.set(id, { x, y });
    await send('touchStart');
  };
  const touchMove = async (id, x, y) => {
    touches.set(id, { x, y });
    await send('touchMove');
  };
  const touchUp = async (id) => {
    const p = touches.get(id);
    touches.delete(id);
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [...touches.entries()].map(([i, q]) => ({ id: i, x: q.x, y: q.y })),
    });
    return p;
  };
  const center = async (sel) => {
    const b = await page.locator(sel).boundingBox();
    if (!b) throw new Error(`No se encuentra ${sel}`);
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };

  // Los controles no deben quedar fuera de la pantalla.
  const vp = page.viewportSize();
  for (const sel of ['.btn-attack', '.btn-dodge', '.btn-skill-0', '.btn-skill-3', '.menu-btn']) {
    const b = await page.locator(sel).first().boundingBox();
    check(`Control visible dentro de pantalla: ${sel}`, !!b && b.x >= 0 && b.y >= 0 && b.x + b.width <= vp.width && b.y + b.height <= vp.height);
  }
  const atk = await page.locator('.btn-attack').boundingBox();
  check('Botón de ataque ≥ 44 pt (guía de Apple)', atk.width >= 44 && atk.height >= 44, `${atk.width}px`);

  await page.screenshot({ path: `${SHOTS}/01-inicio.png` });

  // ---- Joystick: arriba en pantalla => x+y del mundo disminuye ----
  const joy = { x: 140, y: vp.height - 90 };
  await touchDown(1, joy.x, joy.y);
  await touchMove(1, joy.x, joy.y - 60);
  await page.waitForTimeout(700);
  const s1 = await snap();
  await touchUp(1);
  const dSum = s1.player.x + s1.player.y - (s0.player.x + s0.player.y);
  const dDiff = s1.player.x - s1.player.y - (s0.player.x - s0.player.y);
  check('El joystick mueve al jugador hacia arriba en pantalla', dSum < -0.8 && Math.abs(dDiff) < 0.3, `Δ(x+y)=${dSum.toFixed(2)}`);

  // ---- Multitáctil: moverse mientras se mantiene el ataque ----
  const atkC = await center('.btn-attack');
  await touchDown(1, joy.x, joy.y);
  await touchMove(1, joy.x + 60, joy.y);
  await touchDown(2, atkC.x, atkC.y);
  await page.waitForTimeout(600);
  const pressed = await page.locator('.btn-attack.pressed').count();
  const s2 = await snap();
  await touchUp(2);
  await touchUp(1);
  check('Moverse y atacar a la vez (dos dedos)', pressed === 1 && Math.abs(s2.player.x - s1.player.x) + Math.abs(s2.player.y - s1.player.y) > 0.3);

  // ---- Esquiva ----
  const before = await snap();
  const dodgeC = await center('.btn-dodge');
  await touchDown(3, dodgeC.x, dodgeC.y);
  await touchUp(3);
  await page.waitForTimeout(400);
  const after = await snap();
  const dodged = Math.hypot(after.player.x - before.player.x, after.player.y - before.player.y);
  check('La esquiva desplaza al jugador', dodged > 0.8, `${dodged.toFixed(2)} celdas`);

  // ---- Combate: perseguir enemigos y atacar hasta matar varios ----
  await page.waitForFunction(() => window.__ASHENFALL__.snapshot().enemies.length > 0, null, { timeout: 5000 });
  check('Aparece la primera oleada de enemigos', true, `${(await snap()).enemies.length} enemigos`);

  const toScreenDir = (dx, dy) => {
    const sx = (dx - dy) * 32;
    const sy = (dx + dy) * 16;
    const l = Math.hypot(sx, sy) || 1;
    return { x: sx / l, y: sy / l };
  };
  let shot = false;
  let usedSkill = false;
  let resourceSeen = 0;
  const deadline = Date.now() + 35000;
  await touchDown(1, joy.x, joy.y);
  while (Date.now() < deadline) {
    const s = await snap();
    if (!s.player.alive || s.kills >= 6) break;
    resourceSeen = Math.max(resourceSeen, s.player.resource);
    let target = null;
    let best = Infinity;
    for (const e of s.enemies) {
      const d = Math.hypot(e.x - s.player.x, e.y - s.player.y);
      if (d < best) {
        best = d;
        target = e;
      }
    }
    if (target) {
      const dir = toScreenDir(target.x - s.player.x, target.y - s.player.y);
      const k = best > 1.1 ? 60 : 0;
      await touchMove(1, joy.x + dir.x * k, joy.y + dir.y * k);
      if (best < 2.2 && !touches.has(2)) await touchDown(2, atkC.x, atkC.y);
      if (best >= 2.2 && touches.has(2)) await touchUp(2);
      if (!shot && best < 1.6) {
        await page.screenshot({ path: `${SHOTS}/02-combate.png` });
        shot = true;
      }
      if (!usedSkill && s.player.resource >= 30) {
        const sk = await center('.btn-skill-0');
        await touchDown(4, sk.x, sk.y);
        await touchUp(4);
        await page.waitForTimeout(250);
        const s2b = await snap();
        usedSkill = s2b.player.resource < s.player.resource;
        if (usedSkill) await page.screenshot({ path: `${SHOTS}/03-golpe-sismico.png` });
      }
    } else if (touches.has(2)) {
      await touchUp(2);
    }
    await page.waitForTimeout(80);
  }
  if (touches.has(2)) await touchUp(2);
  await touchUp(1);
  const s3 = await snap();
  check('El ataque mata enemigos', s3.kills >= 3, `${s3.kills} bajas, oleada ${s3.wave}`);
  check('Los golpes generan Furia', resourceSeen > 0, `máx ${Math.round(resourceSeen)}`);
  check('Golpe Sísmico consume Furia al usarse', usedSkill);
  const hp = await page.locator('.bar.health .txt').textContent();
  check('La barra de vida del HUD refleja la vida', hp.startsWith(String(Math.ceil(s3.player.health))), hp);

  // ---- Botones bloqueados no fingen funcionar ----
  const inv = await center('.menu-btn[data-id="inventory"]');
  await touchDown(5, inv.x, inv.y);
  await touchUp(5);
  await page.waitForTimeout(200);
  const toast = await page.locator('.toast.show').textContent();
  check('Inventario bloqueado avisa de su fase', /Fase 3/.test(toast ?? ''), toast);

  // ---- Muerte y reinicio ----
  await page.evaluate(() => {
    const scene = window.__ASHENFALL__.snapshot && document.querySelector('canvas') ? true : false;
    return scene;
  });
  await page.screenshot({ path: `${SHOTS}/04-hud.png` });

  check('Sin errores en consola', errors.length === 0, errors.slice(0, 3).join(' | '));
  const fps = (await snap()).fps;
  console.log(`FPS en el entorno de prueba (sin GPU, solo orientativo): ${fps}`);
  await ctx.close();

  // ---- Escritorio: teclado ----
  const desk = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const dp = await desk.newPage();
  const dErrors = [];
  dp.on('pageerror', (e) => dErrors.push(String(e)));
  await dp.goto(URL);
  await dp.waitForFunction(() => document.getElementById('loading')?.classList.contains('done'));
  const d0 = await dp.evaluate(() => window.__ASHENFALL__.snapshot());
  await dp.keyboard.down('d');
  await dp.waitForTimeout(600);
  await dp.keyboard.up('d');
  const d1 = await dp.evaluate(() => window.__ASHENFALL__.snapshot());
  check('Escritorio: D mueve a la derecha en pantalla', d1.player.x - d1.player.y - (d0.player.x - d0.player.y) > 0.8);
  await dp.screenshot({ path: `${SHOTS}/05-escritorio.png` });

  // ---- Los enemigos hacen daño: quieto sin atacar hasta morir ----
  const hp0 = d1.player.health;
  await dp.waitForFunction(() => !window.__ASHENFALL__.snapshot().player.alive, null, { timeout: 90000 }).catch(() => {});
  const dead = await dp.evaluate(() => window.__ASHENFALL__.snapshot());
  check('Los enemigos dañan al jugador y puede morir', !dead.player.alive, `vida ${hp0} → ${dead.player.health}`);
  await dp.waitForSelector('.death:not(.hidden)', { timeout: 5000 });
  await dp.screenshot({ path: `${SHOTS}/06-muerte.png` });
  await dp.click('.death .rise');
  await dp.waitForTimeout(800);
  const reborn = await dp.evaluate(() => window.__ASHENFALL__.snapshot());
  check('Reiniciar tras morir crea una partida nueva', reborn.player.alive && reborn.player.health === hp0 && reborn.kills === 0, `semilla ${reborn.seed}`);
  check('Escritorio: sin errores', dErrors.length === 0, dErrors.join(' | '));
  await desk.close();
} finally {
  await browser.close();
  server.kill();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} comprobaciones superadas`);
process.exit(failed.length ? 1 : 0);
