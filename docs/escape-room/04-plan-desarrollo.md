# Desafío: Comunicación Efectiva · Plan de desarrollo

> Este documento dice **en qué orden** se construye y **cómo se verifica** cada paso. El **qué** está en `01-spec-funcional.md` y el **cómo**, en `02-diseno-tecnico.md`. Si este plan contradice a esos documentos, mandan ellos: anotá la contradicción en `DECISIONES.md`.

## 1. Cómo está pensado el plan

- **Rebanadas verticales.** Cada feature atraviesa todas las capas necesarias (datos → lógica → pantalla) y termina en algo que se puede **ver o usar** en un deploy de prueba. Así, los errores de diseño aparecen en la segunda semana y no en la última.
- **Lo puro primero.** El puntaje, los tiempos, los códigos y el vencimiento son funciones sin Firebase ni React (F1). Se testean en milisegundos y todo lo demás se apoya en ellas.
- **Lo riesgoso, temprano.** Las reglas de Firebase (que pueden romper `/emocion` y `/opinion`) y el ciclo central de preguntas con temporizadores van en F3 y F5, con un punto de control humano después de cada una.
- **Cada feature deja el repo deployable.** Nunca queda una feature a medias en la rama principal del trabajo.

### Mapa de dependencias

```
F0 Base de calidad
 └─ F1 Dominio puro
     ├─ F2 Banco de preguntas ─────────────┐
     └─ F3 Partidas y vencimiento ★         │
         └─ F4 Antesala y conexión ◄────────┘  (al iniciar copia el banco)
             └─ F5 Cuestionario con temporizadores ★
                 ├─ F6 Panel en vivo y evaluación
                 └─ F7 Sala final
                     └─ F8 Cierre: ranking, desempate, podio, reinicio
                         └─ F9 Pulido y entrega ★
★ = punto de control humano obligatorio (§4)
```

F2 y F3 son independientes: se pueden hacer en cualquier orden, pero las dos tienen que estar terminadas antes de F4.

## 2. Ciclo de trabajo (se repite en cada feature)

1. **Leer** la ficha de la feature (§5) y las secciones de la spec y del diseño que cita.
2. **Planificar:** en `docs/escape-room/PROGRESO.md`, abrir la sección de la feature con la lista de tareas (ver la plantilla en §6).
3. **Rama:** `feat/escape-fN-nombre`, creada desde `feature/escape-room`.
4. **Implementar.** En la lógica pura, escribir **primero el test** y después el código. En la UI, construir pantalla por pantalla con datos reales de Firebase (proyecto de desarrollo o emulador).
5. **Verificar** los controles de calidad (§3). Si alguno falla, corregir y volver a correr **todos**.
6. **Autoevaluar** cada criterio de aceptación (CA) de la ficha: "cumple" o "no cumple", con la evidencia (test, captura o paso manual).
7. **Documentar** en `PROGRESO.md`: el estado, la checklist de verificación manual para el humano, las decisiones tomadas (y en `DECISIONES.md` si son de producto) y lo que quedó pendiente.
8. **Commit y PR:** commits con formato `feat(escape): …` / `test(escape): …` / `fix(escape): …`, y un PR hacia `feature/escape-room` con el resumen, los controles en verde y la checklist manual. Netlify genera un **deploy de prueba** para cada PR, que sirve para la revisión manual.
9. **Seguir o parar:** si la feature tiene ★, parar y esperar la revisión humana. Si no, seguir con la siguiente.

### Cuándo detenerse y preguntar

- Un control de calidad sigue fallando después de **3 intentos** distintos de arreglarlo.
- Una ambigüedad cambia el **comportamiento visible** o el **modelo de datos** y no se resuelve con la spec. Si es menor (un texto, un detalle visual), elegir lo más simple, anotarlo en `DECISIONES.md` y seguir.
- Hace falta una dependencia que no está en la lista permitida (§3.3).
- Hay que tocar archivos fuera del alcance permitido (control C6).
- Hay que **publicar reglas en la consola de Firebase**. Eso nunca lo hace el agente.

## 3. Controles de calidad

### 3.1 Automáticos: el agente los corre al final de **cada** feature

| # | Control | Comando | Criterio |
|---|---|---|---|
| C1 | Build | `npm run build` | Sin errores. Sin advertencias nuevas respecto de la feature anterior |
| C2 | Tests | `npm test` | Todos en verde. Cada función pura nueva tiene test |
| C3 | Cobertura del dominio | `npm run test:coverage` | ≥ 90 % de líneas y ramas en `src/escape/*.js` (sin contar hooks ni `escapeDb.js`) |
| C4 | Lint | `npm run lint` | 0 errores. Incluye `react-hooks/rules-of-hooks` y `react-hooks/exhaustive-deps` como error |
| C5 | Idioma | `npm run check:es` | 0 textos visibles en inglés en `src/pages/escape/` y `src/components/escape/` (ver §3.4) |
| C6 | Alcance | `npm run check:scope` | Fuera de lo permitido, no hay cambios respecto de `main` (ver §3.4) |
| C7 | Reglas de arquitectura | `npm run check:arch` | Ver §3.4 |

Todos se ejecutan juntos con **`npm run verify`**, que corta en el primer error. El PR solo se abre con `verify` en verde.

### 3.2 Revisión del agente: checklist al cerrar cada feature

- [ ] Cada CA de la ficha está marcado como "cumple", con su evidencia.
- [ ] Todos los listeners de Firebase devuelven su `unsubscribe` y se limpian en el `useEffect`.
- [ ] Ninguna escritura de "una sola vez" (`shownAt`, `correctAt`, `argument`, `finishedAt`, siembra, reserva de código) se hace sin `runTransaction`.
- [ ] Todas las marcas de tiempo que se guardan usan `serverTimestamp()`.
- [ ] Los estados de carga, error y "no disponible" de las pantallas nuevas están resueltos, con textos en español.
- [ ] Botones con acción asíncrona: se deshabilitan mientras esperan (para evitar el doble toque).
- [ ] Accesibilidad básica: los controles se pueden usar con teclado, los botones tienen texto o `aria-label` en español y el contraste es AA.
- [ ] `PROGRESO.md` está actualizado y la checklist manual es concreta (pasos y resultado esperado).

### 3.3 Dependencias permitidas

Solo `devDependencies`: `vitest`, `@vitest/coverage-v8`, `eslint`, `@eslint/js`, `globals`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`. **Ninguna dependencia de producción nueva.** Opcional, en F3: `firebase-tools` para el emulador. Cualquier otra dependencia es motivo para detenerse y preguntar.

### 3.4 Scripts de control (se crean en F0, en `scripts/`)

- **`check-ui-es.mjs` (C5).** Recorre los `.jsx` de `src/pages/escape/` y `src/components/escape/`, toma el texto JSX y los literales de los atributos `aria-label`, `alt`, `title` y `placeholder`, y los compara contra una lista de palabras prohibidas en inglés (por ejemplo: *loading, submit, save, cancel, delete, edit, next, back, reset, score, dashboard, timer, team, question, answer, error, start, settings, ok, escape room*), buscando palabras completas y sin distinguir mayúsculas. Una línea que termina con `// es-ok` queda exceptuada, para casos legítimos que deben quedar justificados en el PR.
- **`check-scope.mjs` (C6).** Corre `git diff --name-only main...HEAD` y falla si aparece un archivo fuera de esta lista: `src/escape/**`, `src/pages/escape/**`, `src/components/escape/**`, `src/App.jsx` (solo rutas), `src/pages/Hub.jsx` (solo la tarjeta), `docs/escape-room/**`, `scripts/**`, `database.rules.json`, `firebase.json`, `.firebaserc`, `package.json`, `package-lock.json`, `eslint.config.js`, `vitest.config.js` (o `vite.config.js` solo para `test`), `README.md` (desde F3, para la sección de reglas), y `CLAUDE.md` y `AGENTS.md` (solo en F9). **`src/firebase.js` no se toca**: solo se importa `db` desde ahí.
- **`check-arch.mjs` (C7).** Busca en el código lo que la arquitectura prohíbe:
  - `Date.now()` en `src/escape/` y en las páginas del juego, salvo dentro de `useServerNow.js` (la hora siempre se corrige con la del servidor, y el puntaje recibe `now` por parámetro);
  - `DEFAULT_CHALLENGES` / `DEFAULT_TIEBREAKER` importados fuera de `escapeDb.js` y de los tests (las vistas leen el banco o la copia de la partida);
  - imports de `firebase/database` fuera de `escapeDb.js`, de los hooks de `src/escape/` y de `src/firebase.js` (las vistas no hablan con Firebase directamente);
  - números de puntaje o de tiempo hardcodeados (`[-+]?[3-6]\b` cerca de `points`, `60`/`240` cerca de `time`) en `scoring.js` y en los componentes. Es una heurística: se puede exceptuar con `// arch-ok` y una justificación.

### 3.5 Verificación manual (humano)

Cada feature deja en `PROGRESO.md` una **checklist manual** para probar en el deploy de prueba del PR. Las features con ★ **no avanzan** hasta que el humano la marca como aprobada. En las demás, el humano la puede revisar más tarde, en grupo.

## 4. Puntos de control humanos (★)

| Después de | Qué se valida | Por qué ahí |
|---|---|---|
| **F3** | Las reglas (`database.rules.json`) contra las de la consola, probadas en el *Rules Playground*. Que `/emocion` y `/opinion` sigan funcionando con las reglas nuevas. Crear, listar, eliminar y vencer partidas | Publicar reglas mal rompe salas que ya están en uso. Mejor descubrirlo antes de construir encima |
| **F5** | Una partida real con 2 o 3 celulares: preguntas, temporizadores, recargas y penalizaciones | Es el corazón del juego. Si el ritmo o los tiempos no funcionan en un salón, hay que ajustarlo antes de construir el panel y la sala final |
| **F9** | El ensayo general completo (§11 del diseño técnico) | Es la aceptación final |

## 5. Features

Formato de cada ficha: **objetivo** · **depende de** · **incluye** · **queda afuera** · **criterios de aceptación** (referencias a la spec + específicos) · **tests mínimos** · **demo** (lo que se puede mostrar al terminar).

---

### F0 · Base de calidad

- **Objetivo:** que todos los controles de §3 existan y corran antes de escribir lógica de negocio.
- **Depende de:** nada.
- **Incluye:**
  - Rama `feature/escape-room`.
  - `vitest` + `@vitest/coverage-v8`, y los scripts `test`, `test:coverage` (con umbral 90 % sobre `src/escape/*.js`, excluyendo `use*.js` y `escapeDb.js`).
  - ESLint (flat config) con `react-hooks` como error y `react-refresh`. Script `lint`. El lint se aplica **solo a los archivos nuevos del juego**, para no obligar a arreglar el código existente fuera de alcance.
  - `scripts/check-ui-es.mjs`, `check-scope.mjs` y `check-arch.mjs`. Scripts `check:es`, `check:scope`, `check:arch` y `verify`.
  - Copiar `docs/escape-room/content.js` → `src/escape/content.js`.
  - Crear `docs/escape-room/PROGRESO.md` y `DECISIONES.md`.
- **Queda afuera:** rutas, pantallas y Firebase.
- **Criterios de aceptación:**
  - `npm run verify` corre los 7 controles y termina en verde.
  - Cada script de control **falla** si se le mete a propósito un caso malo (un "Loading" en un JSX, un archivo fuera de alcance, un `Date.now()` en `src/escape/`). Esto se prueba con tests de los propios scripts o con un ensayo documentado en el PR.
  - `npm run build` sigue funcionando y `/emocion` y `/opinion` no cambiaron.
- **Tests mínimos:** un test de humo que importa `content.js` y valida las preguntas por defecto con `validateChallenge`.
- **Demo:** la salida de `npm run verify`.

### F1 · Dominio puro

- **Objetivo:** toda la lógica del juego, testeada y sin depender de UI ni de Firebase.
- **Depende de:** F0.
- **Incluye:** `scoring.js` (`isLate`, `questionPoints`, `computeScore`, `stageOf`, `finalRoomStep`, `ranking`, `leaders`, `tiebreakWinner`), `gameCode.js`, `expiry.js` y los tests de contenido. Detalle en el diseño técnico, §4.7 y §10 (punto 1).
- **Queda afuera:** todo lo que toca Firebase o React.
- **Criterios de aceptación:**
  - Todos los casos de test listados en el diseño técnico, §10 (punto 1), existen y pasan.
  - C3 ≥ 90 % sobre estos archivos.
  - `isLate` usa `!= null` (no truthiness) y tiene un test con `shownAt: 0`.
- **Demo:** la salida de los tests, agrupada por archivo.

### F2 · Banco de preguntas

- **Objetivo:** que el docente pueda administrar las preguntas antes de que exista el juego.
- **Depende de:** F1.
- **Incluye:**
  - Funciones del banco en `escapeDb.js`: `ensureBankSeeded`, `listenBank`, `saveChallenge`, `deleteChallenge`, `moveChallenge`, `saveTiebreaker`, `restoreDefaultBank`.
  - `useAdminPin`.
  - La ruta `/escape/preguntas` con `EscapePreguntas`, `PreguntaForm` y `PreguntaCard` (para la vista previa).
- **Queda afuera:** partidas, celulares, la tarjeta del Hub.
- **Criterios de aceptación:** spec HU-15 (CA1–CA9) y HU-17 (CA1 se valida en F5). Además:
  - Abrir el menú con el banco vacío siembra las 7 preguntas originales una sola vez, aunque se abran dos pestañas a la vez.
  - "Subir" y "Bajar" modifican exactamente dos nodos (se ve en el panel de Firebase).
- **Tests mínimos:** la lógica de orden extraída a una función pura (`swapOrder`, `nextOrder`) con sus tests.
- **Demo:** crear una pregunta con B y D correctas, moverla al primer lugar, editarla, quitarla y restaurar las originales.

### F3 · Partidas y vencimiento ★

- **Objetivo:** que existan partidas aisladas, con código, que venzan a los 7 días y no rompan las otras salas.
- **Depende de:** F1.
- **Incluye:**
  - `createGame`, `listGames`, `sweepExpiredGames`, `deleteGame` y `listenGame`.
  - `usePartida`.
  - Rutas `/escape`, `/escape/jugar` y `/escape/:codigo` (la presentación por ahora muestra solo el título, el nombre, el código y el QR).
  - `EscapePartidas` y `EscapeIngresarCodigo`.
  - La pantalla "Esta partida ya no está disponible…".
  - `database.rules.json` y, si se usa el emulador, `firebase.json` y `.firebaserc`.
  - En el README, la sección **"Cómo publicar las reglas"**.
- **Queda afuera:** equipos, celulares (más allá del campo de código), el Hub.
- **Criterios de aceptación:** spec HU-10, HU-11 (CA1 y CA3 a nivel de datos) y HU-12. Además:
  - La creación de dos partidas a la vez nunca da el mismo código: la reserva se hace con transacción.
  - Las reglas, probadas con el emulador o con el Rules Playground, cumplen:
    - con una partida de `createdAt` de hace 8 días, rechazan leer y escribir y permiten borrar;
    - con una de hace 1 día, permiten las tres cosas;
    - rechazan crear con un `createdAt` que no sea el del servidor;
    - permiten `words/` y `feedback/` igual que hoy.
  - Si hay emulador: un test automático de las reglas con `@firebase/rules-unit-testing` (dependencia permitida solo si se usa el emulador). Si no lo hay, el resultado del Playground queda documentado con capturas.
- **Demo:** crear 2 partidas, abrir la presentación de cada una, eliminar una, y mostrar una partida vencida (con `createdAt` viejo en el emulador) que no abre y desaparece de la lista.
- **★ Control humano:** comparar las reglas con las de la consola, publicarlas en un proyecto de prueba (o en producción, en una ventana sin talleres) y verificar `/emocion` y `/opinion`.

### F4 · Antesala y conexión de equipos

- **Objetivo:** que el facilitador configure la partida y los representantes se conecten desde el celular.
- **Depende de:** F2 y F3.
- **Incluye:**
  - `setTeamCount`, `setTeamName`, `releaseTeam`, `claimTeam` y la presencia (`onDisconnect`).
  - `startGame`, que copia el banco a `challenges` y `tiebreaker`.
  - `useTeamDevice`.
  - `EscapeFacilitador` con el PIN y la antesala (`AntesalaConfig`).
  - En `EscapeJuego`, los estados "elegir-equipo" y "esperando".
  - En la presentación, `AvanceEquipo` mostrando solo la conexión.
  - La tarjeta del Hub.
- **Queda afuera:** las preguntas en el celular (el estado `playing` muestra "El desafío comenzó" como marcador provisorio).
- **Criterios de aceptación:** spec HU-1, HU-13 y HU-16 (CA1). Además:
  - Al cambiar la cantidad de equipos, la lista del celular se actualiza sola en menos de 2 s.
  - Cerrar la pestaña del celular pasa el equipo a "Sin representante" en la presentación en menos de 1 minuto (es el comportamiento de `onDisconnect`).
  - `startGame` con el banco inválido no inicia y muestra el error en español.
- **Tests mínimos:** `getTeams(config)` y la validación de bajar equipos (función pura `canSetTeamCount(n, teams)`).
- **Demo:** 3 pestañas de celular que se conectan, cambio a 4 equipos con un nombre personalizado, intento de bajar con un equipo conectado (bloqueado), desconectar, iniciar.

### F5 · Cuestionario con temporizadores ★

- **Objetivo:** el ciclo central del juego en el celular.
- **Depende de:** F4.
- **Incluye:**
  - `useServerNow`.
  - `markShown`, `submitAttempt`, `submitArgument` y `advance`.
  - Los estados "respondiendo", "argumentando" y "argumento-enviado" de `EscapeJuego`.
  - `PreguntaCard`, `ArgumentoForm` y `Temporizador`.
  - En la presentación, el avance por pregunta y el estado "Argumentando pregunta N".
  - Al terminar la última pregunta, el estado "sala-final" muestra un marcador provisorio.
- **Queda afuera:** el panel en vivo y la sala final real.
- **Criterios de aceptación:** spec HU-2, HU-3, HU-4 y HU-17 (CA1). Además:
  - Con `CONFIG.time` reducido (10 s / 20 s), el −3 aparece al vencer cualquiera de las dos etapas y **no se aplica dos veces** en la misma pregunta (se ve en un indicador de depuración de puntaje del equipo, visible solo en desarrollo, o en la consola).
  - Recargar en cada estado deja al equipo en el mismo lugar, con el temporizador en el mismo punto (±1 s).
  - Dos toques rápidos en "Responder" o "Enviar argumento" generan un solo registro.
- **Demo:** una partida de 3 preguntas con 2 celulares: errores, aciertos, tiempos vencidos y recargas.
- **★ Control humano:** probarlo en celulares reales, en el salón o con la red del taller. Validar que 1 minuto y 4 minutos son tiempos razonables y que los textos se entienden.

### F6 · Panel en vivo y evaluación

- **Objetivo:** que el facilitador vea todo en tiempo real y asigne puntos.
- **Depende de:** F5.
- **Incluye:**
  - `setReview` y `addAdjustment`.
  - `PreguntaRevision` (estados, intentos, argumento junto al de referencia, Aprobar / No aprobar, Anular penalización).
  - Contador "por evaluar", tabla de puntajes con desglose, "Ajustar puntos" y la referencia plegable.
- **Queda afuera:** la sección de la sala final del panel, el ranking final y el desempate.
- **Criterios de aceptación:** spec HU-5 y HU-17 (CA2). Además:
  - Con 6 equipos, el panel es usable a 1280 px de ancho (con desplazamiento horizontal o filtro).
  - Cambiar una evaluación actualiza el total del equipo en menos de 1 s.
- **Tests mínimos:** el orden de las tarjetas (función pura `sortReviewCards`).
- **Demo:** dos equipos respondiendo mientras el facilitador evalúa en vivo, anula una penalización y hace un ajuste.

### F7 · Sala final

- **Objetivo:** el cierre de escape room.
- **Depende de:** F5. Puede hacerse en paralelo con F6, pero se integra después.
- **Incluye:**
  - `submitItemChoice`.
  - `SalaFinal` (ítem encontrado fijo, pasos, opciones como tarjetas).
  - El estado "escapamos" con el puesto de salida.
  - En la presentación, "Sala final: paso K de N" y "¡Escapó! (N.º)".
  - En el panel, la sección de sala final.
- **Queda afuera:** el ranking y el podio.
- **Criterios de aceptación:** spec HU-6. Además:
  - El puesto de salida es correcto aunque dos equipos escapen con 1 s de diferencia (se ordena por `finishedAt` del servidor).
  - Con 2 equipos y con 6 equipos, la cantidad de pasos y el ítem de cada equipo son los correctos.
- **Demo:** 3 equipos que se pasan los ítems en voz alta y escapan; uno se equivoca dos veces.

### F8 · Cierre: ranking, desempate, podio y reinicio

- **Objetivo:** terminar la partida y poder repetirla.
- **Depende de:** F6 y F7.
- **Incluye:**
  - `endGame`, `setShowPodium`, `launchTiebreak`, `submitTiebreak`, `setTiebreakWinner` y `resetGame`.
  - El ranking en el panel, el podio en la presentación, el desempate en el celular y el estado "fin".
- **Criterios de aceptación:** spec HU-8, HU-14 y HU-16 (CA3). Además:
  - El podio lista a los equipos que no escaparon después de los que sí, con "No escaparon". Si nadie escapó, muestra "Ningún equipo logró escapar".
  - Después de reiniciar, iniciar de nuevo copia el banco **actual** (si se editó una pregunta en el medio, aparece la versión nueva).
- **Demo:** forzar un empate entre dos equipos que escaparon, resolverlo con el desempate, mostrar el podio y reiniciar.

### F9 · Pulido y entrega ★

- **Objetivo:** dejarlo listo para un taller real.
- **Depende de:** F8.
- **Incluye:**
  - Auditoría de idioma (C5 más una revisión visual de cada pantalla).
  - Grilla de la presentación para 2 a 6 equipos, legibilidad a 5 m, animaciones CSS de feedback (falló, acertó, tarjeta nueva en el panel) y revisión de accesibilidad.
  - Actualización de `README.md`, `CLAUDE.md` y `AGENTS.md` (rutas, modelo de datos, cómo publicar las reglas, cómo correr `verify`).
  - Cierre de `PROGRESO.md` y `DECISIONES.md`.
- **Criterios de aceptación:** toda la sección §11 (Definición de terminado) del diseño técnico, y spec HU-9 y HU-7.
- **★ Control humano:** el ensayo general con el equipo docente.

## 6. Plantilla de `PROGRESO.md`

```markdown
## F3 · Partidas y vencimiento — ESTADO: en curso | en revisión | aprobada

### Tareas
- [x] createGame con reserva por transacción
- [ ] …

### Controles (npm run verify)
C1 ✅ C2 ✅ C3 ✅ 94 % C4 ✅ C5 ✅ C6 ✅ C7 ✅

### Criterios de aceptación
| CA | Estado | Evidencia |
|---|---|---|
| HU-12 CA1 | cumple | test de reglas `expira a los 7 días` |

### Verificación manual (para el humano)
1. Abrir {deploy de prueba}/escape, ingresar el PIN, "Crear partida" → se ve el código de 4 caracteres.
2. …

### Decisiones y pendientes
- …
```

## 7. Por qué este orden (para el equipo)

- **F0 antes que todo:** si los controles se agregan al final, aparecen 200 errores de una vez y nadie los arregla. Puestos desde el principio, cada feature paga solo los suyos.
- **El banco (F2) antes que el juego:** la partida copia el banco al iniciar, así que sin banco no hay juego. Además le da al docente algo útil apenas termina F2: puede ir cargando sus preguntas mientras se construye el resto.
- **Las reglas en F3 y no en F9:** son lo único del proyecto que puede romper algo que hoy funciona (`/emocion` y `/opinion`). Conviene descubrirlo cuando todavía hay poco construido encima.
- **El celular (F5) antes que el panel (F6):** el panel muestra lo que hacen los celulares. Construirlo antes obligaría a inventar datos de prueba que después no coinciden con los reales.
- **Los puntos ★** van donde un error cuesta caro de corregir más adelante: las reglas, el ciclo central y la entrega.
