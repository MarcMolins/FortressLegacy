# Fortress Legacy

Tower Defense + Merge medieval en pixel art, hecho con **SvelteKit 3 + Svelte 5 + TypeScript + Canvas**.
Sin gacha, sin energía, sin temporizadores, sin pagos: todo se desbloquea jugando.

```bash
npm install
npm run dev        # desarrollo
npm run check      # TypeScript + svelte-check
npm test           # tests de sistemas críticos y bots de balance
npm run build      # build estático en ./build (router por hash: funciona en cualquier hosting)
REPORT=r1 npx vitest run tests/balance-report.test.ts   # tabla de balance (REPORT=all: todo)
CALIBRATE=r1,r2 npx vitest run tests/calibrate.test.ts   # recalibrar regiones; CALIBRATE=collect escribe calibration.ts
FULL=1 npm test    # bots en los 100 niveles
```

## Estado actual: las 8 fases completadas (v1.0)

### Verificación y criterios de aceptación (Fase 8)
`npm run verify` = comprobación de tipos + tests + build. `npm run test:full` juega además los 100 niveles con bots.

| Requisito | Cómo se comprueba |
|---|---|
| 100 niveles, 10 regiones de 10, jefe en el 10.º | `tests/acceptance.test.ts`, `tests/campaign.test.ts` |
| 10 héroes desbloqueables jugando | acceptance: la campaña simulada de principio a fin desbloquea los 10 |
| 5 familias, fusión hasta nivel 6 · 12 enemigos · 10 jefes con fases | acceptance, `phase3`, `bosses` |
| Estrellas 1/2/3 (≥50% · ≥80% + objetivo) | acceptance |
| Sin gacha, cajas, energía, vidas, esperas, pagos ni azar | acceptance: escaneo del código, determinismo (misma partida = mismo resultado), simulación sin reloj real |
| Sin grind | recompensas únicas por nivel/estrella; la campaña da esencia para todo el árbol |
| Todo superable | bots sin héroe ni mejoras ganan los 100 niveles; un jugador simulado completa la campaña entera con héroes y mejoras |
| Guardado con versión, validación, migración y recuperación | `persistence`, acceptance (datos corruptos y manipulados), copia de seguridad exportable/importable |
| Rendimiento | simulación: ~0,3 ms por paso con 160 enemigos y 50 estructuras. Navegador con la CPU 4× más lenta y a ×2: ~20 ms por fotograma de media |
| Accesibilidad | axe-core (WCAG 2 A/AA) sin infracciones en menú, campaña, mejoras, progreso, héroes, ajustes, informe, partida y pausa; foco visible; se puede jugar solo con teclado (flechas + E); movimiento reducido; zoom permitido |
| Responsive | probado en 390×844 vertical y 844×390 horizontal (sin desbordes; HUD compacto en pantallas bajas) |

Otras mejoras de la fase: página de error amable (nunca un «500» sin salida), menú desplazable en pantallas bajas, contraste de textos corregido, recorte de trabajo de dibujo (viñeta en caché y gradación en el búfer de baja resolución).

**Limitaciones conocidas:** el arte y la música son procedurales (pensados para sustituirse por arte final mediante `registerSpriteOverride` y el módulo de audio). El balance está calibrado con bots, que juegan peor que una persona; conviene validarlo con jugadores reales. El rendimiento del navegador se ha medido en Chrome sin GPU, así que en dispositivos reales debería ir mejor. SvelteKit 3 marca el alias `$lib` como obsoleto.

**Jugable:** menú → campaña completa (100 niveles) o **Campo de pruebas** (todas las estructuras, 10 oleadas, un enemigo nuevo en cada una) → resultados → guardado.
**Herramientas internas** (`/tools`, enlace en el pie del menú): galería de todos los sprites con su clave de sustitución, tabla de DPS / DPS por oro / DPS contra armadura / amortización por nivel, y tabla de enemigos.

### Arte, audio y pulido (Fase 7)
- **Música procedural original** (`audio/compose.ts`, `audio/music.ts`): 12 temas (menú, uno por región y jefe), cada uno con su modo, tempo, progresión, timbres y percusión. Las melodías se generan con reglas y una semilla fija (deterministas, sin obras de terceros). Secuenciador WebAudio con planificación anticipada, reverberación y tres capas (base, ritmo, melodía): en preparación suena en calma y en combate entran percusión y melodía; al aparecer un jefe hay fundido cruzado a su tema; silencio al terminar para que suenen los efectos de victoria o derrota.
- **Clima y ambientación por región** (`rendering/ambient.ts`): polen y mariposas, luciérnagas y hojas, polvo y chispas, nieve, tormenta de arena, esporas, lluvia, brasas y ceniza, niebla, motas doradas; más una gradación de color y sombras de nubes propias de cada región.
- **Animaciones**: rótulos de oleada, última oleada, aparición de jefe (nombre y título) y cambio de fase; fuegos artificiales sobre la fortaleza al ganar y humo al perder; estandartes ondeantes en estructuras de nivel 4+ y destellos en nivel 6; números de daño; transición suave entre pantallas.
- **Ajustes**: volumen de música independiente, números de daño, temblor de pantalla y modo de efectos reducidos (sin clima y con un tercio de partículas). Se respetan las preferencias de movimiento reducido del sistema.

### Mejoras permanentes y progreso (Fase 6)
- **Árbol de mejoras** (`data/upgrades`, `progression/upgrades.ts`, ruta `/upgrades`): 5 ramas (Fortaleza, Ofensiva, Control y tropas, Economía, Héroes), 18 nodos y 64 rangos. Se pagan con esencia; las 4 mejoras de élite cuestan además medallas. Cada nodo tiene requisitos dentro de su rama y costes fijos y visibles.
- Efectos aplicados en el motor mediante `SimModifiers` (`engine/modifiers.ts`): vida y regeneración de la fortaleza, vida de estructuras, daño, alcance, duración del control, vida/daño de tropas, oro inicial, botín, ingresos, venta, reparación, y vida/daño/recarga del héroe. El campo de pruebas no las usa.
- **Reiniciar el árbol es gratis** y devuelve el 100% de lo invertido.
- Economía sin grind: completar los 100 niveles da 2837 de esencia (más 1500 por estrellas) y el árbol cuesta 3495; las medallas de objetivos (110) cubren las de élite (44). Repetir niveles no da recompensas duplicadas. Los tests lo comprueban.
- La campaña se puede completar sin mejoras (bots sin héroe ni mejoras); con el árbol completo los bots ganan con más margen.
- **Pantalla de progreso** (`/progress`): porcentaje global, niveles, estrellas, objetivos, héroes, rangos, tabla por región con jefes derrotados y próximo héroe.
- El menú muestra cuántas mejoras se pueden comprar; el informe de nivel muestra el oro extra y los rangos activos; la pantalla de resultados enlaza a Mejoras.
- **Las estructuras no se pueden recolocar**: la casilla elegida es definitiva. Solo se pueden fusionar (arrastrando sobre una gemela), mejorar o vender.

### Campaña (Fase 5)
- **100 niveles en 10 regiones** (`data/levels/regionN.ts`): Las Tierras Verdes, Bosque Maldito, Tierras de Hierro, Montañas Heladas, Desierto Rojo, Tierras Corruptas, Reino Hundido, Tierras de Ceniza, Frontera Oscura y El Trono Caído. Cada región tiene paleta, decoración, una a tres estructuras nuevas y un jefe en el nivel 10.
- Mapas diseñados por puntos de paso (`campaign/mapgen.ts`): rutas a mano, decoración procedural con semilla fija (determinista). Los tests validan cada mapa: casillas construibles, rutas que llegan a la fortaleza y longitud real igual a la diseñada.
- Oleadas deterministas desde recetas (`campaign/waves.ts`): presupuesto por nivel, mezcla de enemigos de la región, enemigo destacado y presentación gradual de tipos. Cada nivel tiene un objetivo secundario (sin fugas, sin pérdidas, límite de estructuras, prohibir una estructura, fusionar, bajas del héroe, matar al jefe en tiempo…).
- **10 jefes con fases** (`data/enemies/bosses.ts`, `enemies/boss.ts`): carga, invocación, congelar torres, excavar (reaparece en otra ruta sin atajar), bombardeo, escudo, curación limitada por fase, pisotón y vuelo; además caparazón, auras y frío. Barra de jefe con fases y estado.
- Calibración (`tests/calibrate.test.ts`, `data/levels/calibration.ts`): cada nivel se juega con dos bots de referencia sin héroe ni mejoras y se ajusta la presión hasta que al menos uno gana con ≥35% de fortaleza. Los 10 jefes los vence algún bot sin héroe.

### Héroes (10, Fase 4)
Aldric (tanque), Lyra (distancia), Borin (apoyo), Freya (control), Kael (daño físico), Morgana (debilitamiento), Theron (antiaéreo), Ignis (área), Selene (curación) y Arkhon (equilibrado). Cada uno con estadísticas, rol, historia, pasiva propia y habilidad activa con enfriamiento:
Escudo real, Lluvia de flechas, Reparación de emergencia, Tormenta glacial, Embestida, Maldición, Disparo perforante, Meteoro, Luz restauradora y Última defensa.
- **Control:** toca al héroe (o `H`) y luego el mapa para moverlo; clic derecho también lo mueve. `Q` lanza la habilidad (las de área o línea se apuntan con el puntero y muestran su radio/alcance).
- Los cuerpo a cuerpo bloquean enemigos; los de distancia atacan solos. Al caer reaparecen en 12 s delante de la fortaleza.
- **Progresión:** experiencia por partida (2 por baja + 40-70 por victoria, 15 en derrota), 10 niveles: +7% vida/daño y +5% potencia de habilidad por nivel.
- **Desbloqueo:** Aldric desde el inicio; el resto al completar el nivel 10 de cada región (Lyra en el 10, Borin en el 20… Arkhon en el 90). Opcionalmente se adelantan con un coste fijo de medallas. Sin azar.
- El héroe se elige en el informe de cada nivel; ningún nivel lo exige. Guardado v2 con migración automática desde v1.

### Estructuras (16, cinco familias, 6 niveles cada una con evolución visual)

| Familia | Estructuras | Mecánica |
|---|---|---|
| Ofensivas | Arqueros, Ballesteros, Cañón, Fuego | individual · perforante en línea · área antiarmadura · quemadura que ignora armadura |
| Control | Hielo, Ralentización, Trampas | ralentiza y congela cada N impactos (determinista) · pulso de área que ralentiza y debilita · cepos en el camino que inmovilizan y se rearman |
| Unidades | Barracas, Lanceros, Caballería | soldados que bloquean y combaten · lanceros ×2 contra grandes · jinetes con carga ×3 |
| Apoyo | Torre de vigilancia, Santuario, Herrería | +alcance (ballesteros +50%) · cura unidades y repara estructuras · +daño físico |
| Económicas | Mina, Molino, Almacén | oro por oleada · potencia minas cercanas · interés sobre el oro ahorrado con capacidad |

### Sinergias (`data/synergies`)
- De proximidad (radio = alcance de la estructura de apoyo). Una regla solo cuenta su **fuente más fuerte** (dos herrerías no se suman); reglas distintas se suman con **topes globales** (daño +40%, alcance +1.2, armadura de unidades +30%, ingresos +60%).
- De combate: enemigos ralentizados/congelados reciben +25% de daño de área (hielo/campana + cañón/fuego); el debilitamiento resta armadura y potencia todo el daño físico.
- Al seleccionar una estructura se dibujan sus enlaces y el bono que aporta o recibe.

### Enemigos (12)
Soldado, Corredor, Acorazado, Bruto (aplasta unidades), Asaltante (no se deja bloquear), Arquero enemigo (dispara a unidades y estructuras), Gárgola (vuela en línea recta), Sanador, Invocador (esqueletos con tope), Asediador (derriba estructuras junto al camino), Zapador explosivo y Esqueleto. Las estructuras tienen vida, pueden destruirse y repararse con oro.

### Balance
- El DPS por oro es casi plano entre niveles (test: no crece más de un 10% por nivel): fusionar compra alcance, perforación, vida y espacio, no eficiencia gratis.
- Bots (`tests/balance-report.test.ts`): `spread`, `mergeAll`, `balanced` y `mixed`. En el campo de pruebas, llenar el mapa de torres de nivel 1 cerca del camino pierde decenas de estructuras ante arqueros, asediadores y zapadores.
- Pendiente: en el campo de pruebas (dos caminos que convergen) concentrar fusiones en el punto de unión sigue siendo muy fuerte. Los mapas de campaña de la Fase 5 deben usar rutas que no converjan pronto.

## Arquitectura

```
src/lib/
  game/                 lógica pura (sin DOM salvo rendering/ y audio/)
    types.ts            tipos centrales
    engine/             simulation.ts (estado + reglas), loop.ts (paso fijo)
    combat/             damage.ts (armadura, perforación, resistencias)
    merge/              reglas de fusión
    economy/            valor, reembolso, mejora, reparación
    waves/              cola de apariciones y resúmenes
    pathfinding/        BFS sobre el mapa + PathLine (movimiento por distancia)
    maps/               parser de mapas ASCII y trasposición
    progression/        estrellas, desbloqueos, recompensas, árbol de mejoras y resumen de progreso
    persistence/        guardado versionado
    balance/            bots y tablas de análisis (report.ts)
    buildings/          auras/sinergias y colocación (puntos de reunión, trampas)
    units/              IA de las unidades de barracas
    heroes/             IA del héroe, habilidades y efectos diferidos
    enemies/            IA de enemigos (asedio, vuelo, curación, invocación, explosión)
    rendering/          renderer (búfer 16 px/casilla + capa HD), efectos, terreno,
                        sprites/ (generadores pixel art + registro sustituible)
    audio/              síntesis de efectos y música procedural (compose.ts + music.ts)
  data/                 buildings, enemies, synergies, regions, levels (un fichero por región + sandbox)
  components/           game/, hud/, menus/, common/
  stores/               save.svelte.ts (runas)
routes/                 / (menú), /campaign, /heroes, /game/[levelId], /tools
tests/                  simulación, merge, combate, economía, guardado, bots
```

- La simulación no conoce el Canvas: los tests y los bots la ejecutan a velocidad arbitraria.
- La interfaz se comunica con el motor mediante **comandos** (`build`, `merge`, `upgrade`, `sell`, `repair`…) y **eventos** (`hit`, `death`, `merge`…) que consumen el renderer y el audio.
- Todos los sprites pasan por `rendering/sprites/registry.ts`; `registerSpriteOverride(clave, fábrica)` permite sustituirlos por spritesheets dibujados a mano sin tocar el resto.
- `statsOf(building)` es el único punto donde se calculan estadísticas efectivas: ahí se engancharán mejoras permanentes (ya soportadas vía `SimModifiers`) y sinergias.

### Balance
`tests/balance-report.test.ts` juega cada nivel con cuatro bots (`idle`, `spread`, `mergeAll`, `balanced`).
Situación actual: sin defensas se pierde siempre; en el nivel 3 solo construir sin fusionar deja la fortaleza al 60%, mientras que fusionar llega al 100% (los acorazados premian la perforación de los niveles 4+).

Nota técnica: SvelteKit 3 marca como obsoleto el alias `$lib`; el proyecto lo declara explícitamente en `vite.config.ts` (`alias`) y puede migrarse a imports `#lib` cuando TypeScript resuelva bien esos subpaths.
