# Hoja de ruta

| Fase | Estado | Qué incluye |
|---|---|---|
| 1. Fundación | ✅ | Phaser 3 + TS + Vite, escenas, PWA, cámara isométrica, movimiento, colisiones, joystick, HUD |
| 2. Combate | ✅ | Ataque básico, 22 habilidades, enfriamientos, esquiva, críticos, 5 elementos, resistencias, 7 estados, avisos, barras de vida, animaciones, 14 enemigos (esqueletos, zombis, demonios, arqueros, bestias…), élites con 8 afijos, IA con flow field |
| 3. RPG | ✅ | 3 clases, XP y niveles, atributos y puntos, 6 rarezas, 12 categorías, poderes legendarios, únicos, inventario, equipo, comparación, recoger/tirar |
| 4. Progresión | ✅ | Árbol de habilidades visual, 5 zonas, mazmorras por semilla, eventos, 5 jefes con 3 fases, 5 dificultades, 15 misiones, campamento con comercio y forja, autoguardado en 3 ranuras |
| 5. Presentación | ✅ | Interfaz completa (HUD, paneles, título), efectos visuales, música y efectos procedurales, animaciones por esqueleto, calidad gráfica ajustable |
| 6. Publicación | ✅ (salvo prueba en iPhone real) | Build, PWA (service worker v1.0.0), pruebas unitarias y partida completa automatizada |

## Cómo se ha probado

- `npm test`: 80 pruebas unitarias (daño, estados, IA, objetos, equipo, progresión, árbol, misiones,
  botín, guardado, economía del campamento, mazmorras, mundo).
- `npm run smoke`: Chromium emulando un **iPhone 15 en horizontal** con toques multitáctiles reales:
  título → crear héroe → campamento → hablar con un PNJ → mapa → mazmorra → combate con joystick y
  botones → habilidad → subir de nivel → atributos → árbol → equipar con doble toque → jefe (barra y
  cambio de fase) → botín → portal → guardar y continuar. Después, escritorio con teclado, paneles y muerte.

## Problemas conocidos y límites

- **No probado en un iPhone real ni en WebKit/Safari.** Las pruebas usan Chromium emulando el iPhone 15
  (tamaño, densidad, multitáctil). Antes de darlo por publicado hay que probarlo en Safari iOS.
- **Rendimiento en dispositivo sin medir.** En el contenedor de pruebas da ~60 FPS, pero no es representativo.
- La prueba automatizada usa atajos de depuración (`?test=1`) para teletransportarse entre grupos y al
  jefe; recorrer la mazmorra entera a pie no está cubierto por la prueba automática.
- El equilibrio (vida de jefes, curva de experiencia, precios) está ajustado a ojo, no con jugadores.
- El service worker solo funciona servido por HTTPS (o localhost).
- Multijugador: no implementado (la arquitectura lo permite: simulación pura y entrada abstraída).
