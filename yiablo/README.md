# ASHENFALL: Ecos de la Oscuridad

Action RPG isométrico de fantasía oscura para **iPhone (Safari / PWA)** y navegadores de escritorio.
Phaser 3 + TypeScript + Vite. Juego original: el arte, la música y los efectos de sonido se generan por código.

> Estado: **fases 1–6 implementadas** y probadas en navegador emulando un iPhone 15 en horizontal y en escritorio.
> Falta probarlo en un iPhone real: ver [docs/ROADMAP.md](docs/ROADMAP.md).

## Ejecutar

```bash
npm install
npm run dev        # desarrollo en http://localhost:8080 (también accesible en la red local)
npm run build      # comprobación de tipos + build de producción en dist/
npm run preview    # sirve dist/ en http://localhost:4173
npm test           # pruebas unitarias (Vitest)
npm run smoke      # partida completa en navegador real (requiere build y Playwright)
```

### Probar e instalar en el iPhone

1. `npm run dev` en el ordenador; el iPhone en la misma red Wi-Fi.
2. Abrir en Safari la URL `Network:` que muestra Vite y girar el iPhone en horizontal.

Para instalarlo como app (PWA, funciona sin conexión) hay que servir `dist/` por **HTTPS** (requisito de iOS
para el service worker) en cualquier hosting estático y en Safari usar *Compartir → Añadir a pantalla de inicio*.

## Controles

| Acción | iPhone | Escritorio |
|---|---|---|
| Moverse | Joystick (tocar en la mitad izquierda) | WASD / flechas |
| Ataque básico (mantener) | Botón grande de espada | Espacio / J |
| Esquiva (invulnerable) | Botón de flechas | Mayús / K |
| Habilidades 1–4 | Botones redondos | 1 2 3 4 |
| Poción | Botón rojo | Q |
| Interactuar (cofres, portales, PNJ) | Botón de mano (aparece al acercarse) | E |
| Inventario · Personaje · Árbol · Mapa · Misiones · Menú | Botones de arriba a la derecha | I · C · T · M · L · Esc |

## Contenido

- **3 clases**: Guerrero (Furia), Hechicero (Maná) y Cazador (Concentración), con 22 habilidades,
  atributos (Fuerza, Inteligencia, Destreza, Vitalidad), niveles hasta el 50 y puntos que repartir.
- **Combate** en tiempo real: ataque básico, habilidades con enfriamiento y coste, esquiva, críticos,
  daño elemental, resistencias, 7 estados alterados, avisos de ataque enemigo, números de daño y barras de vida.
- **Árbol de habilidades** visual de constelación por clase (3 ramas, notables y piedras angulares); todos
  los nodos tienen efecto real. Reparto de habilidades en los 4 botones.
- **Botín** con 6 rarezas (Normal, Mágico, Raro, Épico, Legendario, Único), 12 categorías, poderes
  legendarios, únicos de jefe; inventario de 40 casillas, equipar, comparar, recoger y tirar.
- **5 zonas** con mazmorras procedurales por semilla, enemigos propios, recursos, cofres, santuarios,
  emboscadas, cofres malditos, saqueadores y un **jefe con 3 fases** cada una.
- **5 dificultades** repetibles (Normal → Tormento) y **15 misiones** (principal + secundarias).
- **Campamento** con vidente, comerciante (pociones, venta, apuestas) y herrero (despiece, templado, forja).
- **Guardado** automático en 3 ranuras, ajustes de audio, calidad, números de daño y temblor.
- **Audio** procedural: efectos sintetizados y música generativa distinta por zona y para los jefes.
- **PWA** instalable con service worker.

## Documentación

- [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md): reglas, clases, botín, zonas y economía.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): estructura, decisiones técnicas y cómo ampliar.
- [docs/ROADMAP.md](docs/ROADMAP.md): fases, estado de las pruebas y problemas conocidos.
- [docs/SKILLS.md](docs/SKILLS.md): skills de agente instaladas y cómo se usan.
