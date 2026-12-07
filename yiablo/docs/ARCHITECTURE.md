# Arquitectura

## Principio central: simulación separada del render

Toda la lógica ocurre en **coordenadas de mundo cartesianas** (1 unidad = 1 celda). El render proyecta a
isométrico 2:1 con `worldToScreen` (`src/core/Iso.ts`). Consecuencias:

- Colisiones, IA, alcance de ataques y generación de mapas son matemática 2D simple y **probable sin Phaser**.
- La simulación podría ejecutarse en un servidor en el futuro (multijugador) sin reescribirla.
- La entrada se abstrae en `InputState`; la escena traduce la dirección del joystick (pantalla) a dirección de mundo.

## Estructura

```
src/
├── main.ts                 Arranque: DPR, servicios DOM, juego Phaser, redimensionado, service worker
├── config.ts               Configuración de Phaser (WebGL con fallback a Canvas)
├── core/                   Constants, EventBus, GameState, Rng (semillas), Iso, tipos, Services
├── data/                   Definiciones de clases, habilidades y enemigos (datos, no código)
├── classes/Stats.ts        Atributos → estadísticas de combate
├── characters/             Actor (base sim + vista), Player
├── enemies/                EnemyBrain (IA pura), Enemy, WaveSpawner
├── combat/                 Damage (tiradas, mitigación, arcos), CombatSystem, Combatant
├── skills/SkillExecutor.ts Efecto de cada habilidad por id
├── world/                  TileMap (colisiones), ArenaGenerator (procedural), DungeonView (render)
├── fx/FxManager.ts         Efectos con presupuesto fijo (pools)
├── input/                  InputState, KeyboardControls
├── ui/                     Hud, TouchControls, iconos SVG, hud.css
├── assets/procedural/      Arte provisional generado por código
└── scenes/                 BootScene, GameScene
tests/                      Pruebas unitarias (Vitest)
scripts/smoke.mjs           Prueba en navegador real (Playwright, iPhone 15 horizontal)
scripts/make-icons.mjs      Genera los iconos PNG de la PWA
public/                     manifest, service worker, iconos
```

Carpetas pedidas que **aún no existen** porque no tienen código real todavía: `bosses/`, `items/`, `inventory/`,
`equipment/`, `loot/`, `dungeons/`, `quests/`, `audio/`, `save/`. Se crearán en su fase.

## Decisiones técnicas

| Decisión | Motivo |
|---|---|
| **Phaser 3.90** (no 4) | Pedido explícito; es la última versión estable de la rama 3. |
| **Sin Arcade Physics** | La física de Phaser trabaja en espacio de pantalla, que no sirve para isométrico. Colisión propia círculo-contra-rejilla con deslizamiento por ejes y subpasos (no atraviesa muros). |
| **Interfaz en DOM/CSS** | `env(safe-area-inset-*)` resuelve las áreas seguras del iPhone directamente; Pointer Events da multitáctil fiable; texto nítido. |
| **Lienzo a resolución física** | Lienzo = CSS × DPR con zoom 1/DPR: nítido en Retina. DPR limitado a 2 por batería (iPhone 15 es 3x). |
| **Zoom por altura** | Se ve la misma porción de mundo en vertical en cualquier pantalla (`VIEW.DESIGN_HEIGHT`). |
| **Suelo horneado en una RenderTexture** | Pasó de 753 a 182 objetos en escena; +40 % de FPS en la prueba sin GPU. |
| **Texturas procedurales a ×2** | Arte provisional coherente sin recursos externos ni protegidos; mismas claves de textura para cambiarlo por atlas en la Fase 5. |
| **EventBus `dominio:accion`** | Los sistemas y la interfaz no se referencian entre sí (convención de la skill `phaser`). |
| **IA como máquina de estados pura** | Probable y reutilizable; aguante (poise) para que el jugador no pueda bloquear enemigos pulsando ataque. |
| **RNG con semilla (mulberry32)** | Mapas reproducibles; base para mazmorras y botín por semilla. |
| **Service worker escrito a mano** | Evita dependencias; red primero para la página, caché primero para `assets/` con hash. |
| **Paso de simulación limitado a 50 ms** | Tras pausas o tirones no hay saltos que atraviesen muros. |

## Cómo ampliar

- **Nuevo enemigo:** añadir una entrada en `src/data/enemies.ts` y su textura. Comportamientos nuevos: ampliar `EnemyBehavior` y `EnemyBrain`.
- **Nueva habilidad:** definirla en `src/data/skills.ts`, registrar su efecto en `SkillExecutor.ts` y asignarla a un espacio de la clase.
- **Nueva clase:** definirla en `src/data/classes.ts` (`Stats.ts` ya conoce el atributo principal de las tres).
- **Arte definitivo:** sustituir `src/assets/procedural/*` por la carga de atlas en `BootScene` con las mismas claves.

## Depuración

`window.__ASHENFALL__.snapshot()` devuelve un estado de solo lectura (posición, vida, enemigos, FPS).
Lo usa la prueba de humo.
