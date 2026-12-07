# Hoja de ruta

## Fase 1: Fundación ✅

Hecho y probado: proyecto Phaser 3 + TS + Vite, escenas, PWA, cámara isométrica, personaje, movimiento,
colisiones, joystick, enemigo básico, ataque, HUD inicial.

Adelantado de la Fase 2: esquiva, habilidad con recurso, IA por estados, críticos, resistencias (en el cálculo),
oleadas, muerte y reinicio.

## Fase 2: Combate (siguiente recomendada)

- Zombis (lentos, resistentes), arqueros (a distancia, huyen), bestias (carga), élites con afijos.
- Estados alterados: sangrado, quemadura, congelación, veneno (los tipos de daño ya existen).
- Pathfinding (A* sobre `TileMap`): hoy los enemigos se deslizan por las paredes y pueden atascarse tras columnas.
- Hojas de sprites con animaciones reales (caminar, atacar, morir) por dirección.
- Audio básico (impactos, golpes) con desbloqueo por toque en iOS.

## Fase 3: RPG

XP y niveles, puntos de atributos, Hechicero y Cazador, objetos con rarezas, inventario, equipo,
comparación, botín al morir, guardado (IndexedDB).

## Fase 4: Progresión

Árbol de habilidades, misiones, mazmorras de varias salas por semilla, 5 zonas, jefes con fases.

## Fase 5: Presentación · Fase 6: Publicación

Arte definitivo, efectos, música, optimización en dispositivo, despliegue HTTPS y pruebas en Safari iOS real.

## Problemas conocidos y límites de las pruebas

- **No probado en un iPhone real ni en WebKit.** Las pruebas usan Chromium emulando un iPhone 15 en horizontal
  (tamaño, densidad, toques multitáctiles). Falta confirmarlo en Safari iOS real.
- **Rendimiento no medido en dispositivo.** En el contenedor de pruebas (sin GPU) da unos 30–40 FPS; no es
  representativo del iPhone 15, que debería ir mejor, pero hay que medirlo.
- Los enemigos no tienen pathfinding: pueden quedarse atascados detrás de una columna.
- Arte provisional generado por código y sin animaciones por fotogramas (balanceo, giros y tintes).
- El service worker solo se activa sirviendo por HTTPS (o localhost).
- Sin sonido todavía.
