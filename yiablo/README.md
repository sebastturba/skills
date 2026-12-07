# ASHENFALL: Ecos de la Oscuridad

Action RPG isométrico de fantasía oscura para **iPhone (Safari / PWA)** y navegadores de escritorio.
Phaser 3 + TypeScript + Vite.

> Estado: **Fase 1 (Fundación) completada** y primer bucle de combate jugable. Ver [docs/ROADMAP.md](docs/ROADMAP.md).

## Ejecutar

```bash
npm install
npm run dev        # servidor de desarrollo en http://localhost:8080 (también accesible en la red local)
npm run build      # comprobación de tipos + build de producción en dist/
npm run preview    # sirve dist/ en http://localhost:4173
npm test           # pruebas unitarias (Vitest)
npm run smoke      # prueba en navegador real emulando iPhone 15 (requiere build y Playwright)
```

### Probar en el iPhone

1. `npm run dev` en el ordenador; el iPhone debe estar en la misma red Wi-Fi.
2. Abrir en Safari la URL `Network:` que muestra Vite (p. ej. `http://192.168.1.20:8080`).
3. Girar el iPhone en horizontal.

Para instalarlo en la pantalla de inicio como app (PWA con funcionamiento sin conexión) hace falta
servir la build por **HTTPS** (requisito de iOS para el service worker): publicar `dist/` en cualquier
hosting estático y en Safari usar *Compartir → Añadir a pantalla de inicio*.

## Controles

| Acción | iPhone | Escritorio |
|---|---|---|
| Moverse | Joystick: tocar en la mitad izquierda | WASD / flechas |
| Ataque básico (mantener) | Botón de espada | Espacio / J |
| Esquiva (invulnerable) | Botón de flechas circulares | Mayús / K |
| Golpe Sísmico | Habilidad 1 (cuesta 30 de Furia) | 1 |

## Qué funciona hoy

- Cripta isométrica generada por **semilla** (muros, esquinas derrumbadas, columnas, braseros con luz y brasas).
- **Guerrero** con atributos, vida derivada de Vitalidad, daño escalado por Fuerza y críticos.
- Ataque básico en arco con **autoapuntado** al enemigo cercano, empuje y números de daño.
- **Esquiva** con invulnerabilidad y enfriamiento.
- **Furia**: se gana al golpear, decae fuera de combate y alimenta **Golpe Sísmico** (daño en área + empuje).
- **Esqueletos** con IA por estados (deambular → perseguir → preparar golpe con aviso rojo → golpear),
  aguante frente al aturdimiento, barra de vida, animación de muerte.
- **Oleadas** crecientes con enemigos más fuertes.
- Muerte del jugador, pantalla de derrota y reinicio limpio.
- Interfaz táctil multitáctil con áreas seguras del iPhone, aviso de girar el dispositivo, HUD de vida y Furia.
- PWA: manifest, iconos, service worker (solo en build de producción).

Inventario, mapa y árbol de habilidades aparecen **bloqueados** en la interfaz y avisan de en qué fase llegan:
no se simulan.

## Documentación

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): estructura, decisiones técnicas y cómo ampliar.
- [docs/ROADMAP.md](docs/ROADMAP.md): fases, estado y problemas conocidos.
- [docs/SKILLS.md](docs/SKILLS.md): skills de agente instaladas y cómo se usan.
