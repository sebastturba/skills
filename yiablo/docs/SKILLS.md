# Skills de agente instaladas

Están en `.claude/skills/` (Claude Code las carga al trabajar en esta carpeta) y registradas en
`skills-lock.json`. Para restaurarlas en otra máquina: `npx skills experimental_install`.

| Skill | Origen | Uso en este proyecto |
|---|---|---|
| `game-development` | `sickn33/agentic-awesome-skills` | Guía general con sub-guías: `web-games` (PWA, audio, pausa), `mobile-games` (táctil, batería), `2d-games`, `game-design`, `engine-selection`. |
| `phaser` | `opusgamelabs/game-creator` | Convenciones Phaser: `core/` con EventBus, GameState y Constants; escenas Boot/Title/Game; limpieza en `shutdown`; rendimiento; lienzo a resolución física. |
| `game-dev-reference` | `davila7/claude-code-templates` | Se llamaba también `game-development`; se instaló con otro nombre (`--rename`) para no sobrescribir la anterior. Referencia de bucle de juego, colisiones y sensación de juego. |

Desviaciones conscientes de la skill `phaser`:
- Usa Phaser 3 con Vite + TS, pero sin la plantilla `template-vite-ts` (proyecto creado a mano, sin archivos sobrantes).
- No usa Arcade Physics (no encaja con isométrico) ni el widget Play.fun (no aplica).
- La skill dice "sin HUD de puntuación"; aquí sí hay HUD porque un ARPG lo necesita.
