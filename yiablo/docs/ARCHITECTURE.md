# Arquitectura

## Principio central: simulación separada del render

Toda la lógica ocurre en **coordenadas de mundo cartesianas** (1 unidad = 1 celda). El render proyecta a
isométrico 2:1 con `worldToScreen` (`src/core/Iso.ts`). Consecuencias:

- Colisiones, IA, daño, botín, generación de mazmorras, progresión y economía son funciones puras
  **probadas sin Phaser** (`tests/`).
- El estado del personaje (`HeroData`) es JSON puro: se guarda tal cual y un servidor podría validarlo.
- La entrada se abstrae en `InputState` (táctil y teclado escriben, la escena solo lee): base para
  repeticiones o multijugador sin reescribir el juego. El multijugador **no** está implementado.

## Estructura

```
src/
├── main.ts                 Arranque: DPR, servicios (UI, audio, teclado), Phaser, API de pruebas, SW
├── config.ts               Phaser: WebGL con alternativa Canvas, escenas Boot → Title → Game
├── core/                   Constants, EventBus, Rng (mulberry32), Iso, Session (partida + autoguardado), Services
├── scenes/                 BootScene (texturas), TitleScene (menú), GameScene (bucle de juego)
├── data/                   Datos: clases, habilidades (22), árboles, enemigos y jefes, zonas, aspectos
├── characters/             Actor (base sim + vista), Player, HeroData (guardable), Build (equipo+árbol → stats)
├── classes/Progression.ts  XP, niveles, puntos
├── stats/                  StatBlock (claves y formato) y Derived (atributos → estadísticas)
├── combat/                 Damage, Status (estados alterados), CombatSystem, Projectiles, GroundEffects
├── skills/                 SkillRunner (11 tipos de habilidad), SkillTree (asignar/quitar/efectos)
├── enemies/                EnemyBrain (IA pura), Enemy, Affixes (élites), scaling (nivel, rango, dificultad)
├── bosses/Boss.ts          Fases, transiciones invulnerables, invocaciones, barra propia
├── items/                  Tipos y rarezas, bases, afijos, poderes legendarios, únicos, generador, stats, crafting
├── inventory/ equipment/   Inventario de 40 casillas, equipar/quitar (dos manos, anillos)
├── loot/                   Tablas de botín y botín en el suelo (recogida automática)
├── quests/                 15 misiones (principal + 2 secundarias por zona) y su avance
├── dungeons/               Generador de mazmorras por semilla y campamento
├── world/                  TileMap, FlowField (Dijkstra), DungeonView (render por trozos), Level, Interactables
├── fx/FxManager.ts         Efectos con presupuesto fijo (pools), números de daño, temblor
├── audio/AudioEngine.ts    Web Audio: efectos sintetizados y música generativa por zona
├── save/SaveSystem.ts      3 ranuras en localStorage, migración/validación, ajustes
├── input/                  InputState, KeyboardControls
├── ui/                     GameUI (fachada), Hud, TouchControls, Minimap, TitleScreen, panels/, ui.css
└── assets/procedural/      Arte generado por código (personajes con esqueleto, entorno, efectos, iconos)
tests/                      Vitest: combate, IA, RPG, economía, mazmorras, mundo
scripts/smoke.mjs           Partida completa en navegador real (iPhone 15 horizontal + escritorio)
public/                     manifest, service worker, iconos
```

Las carpetas del encargo (Core, Scenes, Characters, Classes, Combat, Enemies, Bosses, Skills, Items,
Inventory, Equipment, Loot, World, Dungeons, Quests, UI, Audio, SaveSystem, Data, Assets) existen todas
con código real (`save/` es el SaveSystem).

## Flujo de un frame (GameScene)

entrada → jugador → monstruos (los lejanos duermen) → proyectiles y efectos de suelo → separación →
botín → eventos de mazmorra → vista (trozos visibles) → interfaz (cada 100 ms).

Los grupos de monstruos se crean al acercarse (13 celdas) y no se simulan lejos (24 celdas).

## Interfaz

La escena solo habla con `GameUI` (`ui/GameUI.ts`). Los paneles reciben un `PanelContext` con el héroe y
unos `SceneHooks` (viajar, soltar objeto, salir…). Abrir un panel pausa la simulación.
Los cambios del personaje pasan por `changed()`: recalcula el `Build`, refresca el HUD y marca para guardar.

## Decisiones técnicas

| Decisión | Motivo |
|---|---|
| **Phaser 3.90** | Pedido explícito; última estable de la rama 3. |
| **Sin Arcade Physics** | Trabaja en espacio de pantalla; no sirve para isométrico. Colisión propia círculo-rejilla con subpasos. |
| **Interfaz en DOM/CSS** | `env(safe-area-inset-*)` para el iPhone, Pointer Events multitáctil, texto nítido. |
| **Lienzo a resolución física (DPR ≤ 2)** | Nítido en Retina sin gastar batería a 3×. |
| **Suelo con Blitter por trozos de 10×10 + descarte** | Mapas de 64×64 sin texturas enormes; solo se dibujan los trozos visibles. |
| **Flow field (Dijkstra) hacia el jugador** | Un cálculo sirve para todos los monstruos; rodean columnas y siguen pasillos. |
| **Habilidades por datos** | 11 tipos genéricos; el árbol y los legendarios aplican `SkillMods` sin código nuevo. |
| **Audio procedural** | Sin archivos ni licencias; se desbloquea con el primer toque (requisito de iOS). |
| **localStorage para guardar** | Síncrono y fiable en Safari/PWA; las partidas se validan al cargar. |
| **RNG con semilla** | Mazmorras reproducibles; cada viaje usa una semilla nueva. |
| **Paso de simulación ≤ 50 ms** | Tras pausas no hay saltos que atraviesen muros. |

## Cómo ampliar

- **Enemigo:** entrada en `data/enemies.ts` (ataques por datos) y aspecto en `data/looks.ts`; añadirlo a una zona.
- **Jefe:** entrada en `BOSSES` con fases y `uniqueDrops`; asignarlo a una zona.
- **Habilidad:** entrada en `data/skills.ts` con uno de los 11 tipos; desbloquearla con un nodo del árbol.
- **Objeto único / poder legendario:** `items/uniques.ts` / `items/powers.ts`.
- **Zona:** entrada en `data/zones.ts` (tema, enemigos, jefe, recurso, eventos) y sus misiones en `quests/QuestData.ts`.

## Depuración y pruebas

`window.__ASHENFALL__.snapshot()` devuelve un estado de solo lectura. Con `?test=1` se añaden
`quickStart`, `api()` (teletransporte, matar, dar XP…), `hero()` y `ui()`; los usa `scripts/smoke.mjs`.
