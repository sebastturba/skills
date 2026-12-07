# Diseño de juego

## Bucle

Campamento → Piedra de Viaje → mazmorra procedural de la zona (semilla nueva) → grupos de monstruos,
élites, cofres, eventos y recursos → jefe → botín y portal → campamento (vender, despiezar, forjar,
repartir puntos) → siguiente zona o dificultad más alta.

## Clases

| Clase | Recurso | Atributo principal | Estilo |
|---|---|---|---|
| Guerrero | Furia (se gana golpeando, decae fuera de combate) | Fuerza | Cuerpo a cuerpo, áreas, escudo |
| Hechicero | Maná (se regenera) | Inteligencia | Fuego, frío y rayo a distancia |
| Cazador | Concentración (se regenera) | Destreza | Arcos, trampas, veneno, movilidad |

Atributos: **Fuerza** +0,5 armadura/punto, **Destreza** +0,2 % crítico y +0,08 % esquiva,
**Inteligencia** +0,15 % resistencias, **Vitalidad** +5 vida. El atributo principal da +1 % de daño por punto.
Cada nivel: 5 puntos de atributo y 1 de habilidad (nivel máximo 50). Las misiones principales dan puntos extra.

## Combate

Daño = arma × multiplicador de la habilidad × (1 + daño % + atributo principal). Crítico ×(1,5 + bonus).
Armadura: reducción = A / (A + 100), máximo 75 %. Resistencias por elemento, máximo 75 %.
Esquiva y bloqueo con tope. Estados: quemadura, veneno (acumulable), sangrado, escalofrío → congelación,
electrocución (+daño recibido), aturdimiento. Los jefes no se congelan ni se aturden.
Esquiva del jugador con invulnerabilidad; los ataques enemigos se anuncian (destello rojo y marcas en el suelo).

## Botín

Rarezas: Normal, Mágico (1–2 afijos), Raro (3–4), Épico (4–5, mejores tiradas), Legendario (+ poder),
Único (fijo, de jefe o del mundo). 12 categorías: cascos, pecheras, guantes, pantalones, botas, espadas,
hachas, bastones, arcos, escudos, anillos y amuletos. La dificultad suma hallazgo mágico; los élites y
cofres dan más; cada jefe tiene únicos propios y garantiza un legendario la primera vez.

## Dificultades

Normal, Veterano, Pesadilla, Infierno y Tormento. Se desbloquean superando la anterior en esa zona.
Suben el nivel de los monstruos, su vida y daño, la experiencia y el hallazgo mágico; los élites ganan afijos.

## Zonas

| Zona | Niveles | Jefe | Recurso | Eventos |
|---|---|---|---|---|
| Bosque de los Condenados | 1–8 | Morvhal, el Ciervo Marchito | Hierba Sombría | santuarios, emboscadas, saqueador |
| Cripta de los Antiguos | 6–14 | Velkhar, el Rey de Hueso | Polvo de Hueso | santuarios, cofre maldito, emboscadas |
| Ruinas de Valtherion | 12–20 | Ysmera, la Bruja de Sangre | Fragmento Rúnico | santuarios, cofre maldito, saqueador, emboscadas |
| Tierras de Ceniza | 18–26 | Gorrath, Señor de las Brasas | Brasa Viva | todos |
| Fortaleza del Rey Caído | 24–32 | Aldren, el Rey Caído | Esquirla Real | todos |

Cada jefe tiene tres fases con ataques nuevos, invocaciones y una transición invulnerable.

## Campamento

- **Maelis**: historia según el avance y rellena pociones.
- **Oswin**: compra de pociones, venta de objetos, apuestas (objeto misterioso de la categoría elegida).
- **Brann**: despiece en materiales, templado (vuelve a tirar un afijo), forja con el recurso de cada zona
  (rareza mínima creciente por zona).
