# Desafío: Comunicación Efectiva · Progreso

## F0 · Base de calidad — ESTADO: en revisión

### Tareas
- [x] Rama `feature/escape-room` (desde `main`) y rama de trabajo `feat/escape-f0-base`
- [x] Documentos en `docs/escape-room/` (copiados de `.claude/v2/`, sin duplicados)
- [x] `content.js` copiado a `src/escape/content.js` sin cambios
- [x] devDependencies permitidas: `vitest`, `@vitest/coverage-v8`, `eslint`, `@eslint/js`, `globals`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`
- [x] `vitest.config.js` con cobertura sobre `src/escape/*.js` (sin `use*.js` ni `escapeDb.js`) y umbral del 90 % en líneas y ramas
- [x] `eslint.config.js` (flat), solo sobre los archivos del juego, con `react-hooks` como error
- [x] `scripts/check-ui-es.mjs` (C5), `check-scope.mjs` (C6), `check-arch.mjs` (C7) y `check-utils.mjs`
- [x] Tests de los scripts de control (`scripts/check-scripts.test.mjs`)
- [x] Test de humo y tests de contenido (`src/escape/content.test.js`)
- [x] Scripts `test`, `test:coverage`, `lint`, `check:es`, `check:scope`, `check:arch` y `verify`
- [x] `PROGRESO.md` y `DECISIONES.md`

### Controles (npm run verify)
C1 ✅ C2 ✅ (40 tests) C3 ✅ 100 % líneas · 100 % ramas C4 ✅ C5 ✅ C6 ✅ C7 ✅

### Criterios de aceptación
| CA | Estado | Evidencia |
|---|---|---|
| `npm run verify` corre los 7 controles y termina en verde | cumple | Salida de `npm run verify` (código de salida 0) |
| C5 falla con un "Loading" en un JSX | cumple | Test `C5 check-ui-es › falla con "Loading"…` y ensayo manual: `src/pages/escape/Malo.jsx` → `✘ C5 … "Loading" en inglés` |
| C6 falla con un archivo fuera de alcance | cumple | Test `C6 check-scope › falla con un archivo fuera de alcance` y ensayo manual: `src/firebase.extra.js` → `✘ C6 …` |
| C7 falla con `Date.now()` en `src/escape/` | cumple | Test `C7 check-arch › falla con Date.now()…` y ensayo manual: `src/escape/malo.js` → `✘ C7 [date-now]` |
| C4 falla con un hook mal usado | cumple | Ensayo manual: `useState` dentro de un `if` → error `react-hooks/rules-of-hooks` |
| `npm run build` sigue funcionando | cumple | C1 en verde |
| `/emocion` y `/opinion` no cambiaron | cumple (por diff) | `git diff --name-only main` no incluye ningún archivo de esas salas; falta la verificación manual |
| Test de humo: `content.js` y `validateChallenge` sobre las preguntas por defecto | cumple | `content.test.js › preguntas por defecto (humo)` (7 preguntas + desempate) |

### Verificación manual (para el humano)
1. `npm install` y `npm run verify` → termina con `✔ C5`, `✔ C6` y `✔ C7`, y sin errores.
2. `npm run dev` → abrir `/`, `/emocion` y `/opinion` (y sus `/enviar`) → se ven y funcionan igual que en `main`.
3. Opcional: crear `src/pages/escape/Prueba.jsx` con `<p>Loading</p>`, correr `npm run check:es` (falla) y borrar el archivo.

### Decisiones y pendientes
- Ver `DECISIONES.md` §F0 (puntos 1 a 10).
- Pendiente para F3: test que compara `database.rules.json` con `CONFIG.gameTtlDays`.

## F1 · Dominio puro — ESTADO: en revisión

### Tareas
- [x] Tests escritos antes que el código (se vio el rojo: 3 suites sin módulo)
- [x] `scoring.js`: `isLate`, `questionPoints`, `computeScore`, `stageOf`, `finalRoomStep`, `ranking`, `leaders`, `tiebreakWinner` (+ `escapeOrder`)
- [x] `gameCode.js`: `generateCode(random)`, `normalizeCode`, `isValidCode`, alfabeto de 28 caracteres
- [x] `expiry.js`: `expiresAt`, `isExpired`, `daysLeft`, `expiredCodes`, `ttlMs`
- [x] Tests de contenido (ya hechos en F0)

### Controles (npm run verify)
C1 ✅ C2 ✅ (90 tests) C3 ✅ 100 % líneas · 98,5 % ramas C4 ✅ C5 ✅ C6 ✅ C7 ✅

### Criterios de aceptación
| CA | Estado | Evidencia |
|---|---|---|
| `questionPoints`: acierto al primer intento | cumple | `scoring.test.js › questionPoints › acierto al primer intento` |
| `questionPoints`: dos errores y acierto | cumple | `› dos errores y acierto` |
| `questionPoints`: argumento aprobado | cumple | `› argumento aprobado suma; no aprobado o sin evaluar no` |
| `questionPoints`: vencimiento solo en respuesta / solo en argumento / en ambas (−3 una vez) | cumple | `› vencimiento solo en la respuesta`, `› … solo en el argumento`, `› … en ambas etapas descuenta UNA sola vez` |
| `questionPoints`: penalización anulada | cumple | `› penalización anulada` |
| `questionPoints`: pregunta en curso que se vence con `now` | cumple | `› pregunta en curso que se vence…`, `› argumento en curso que se vence` |
| `computeScore` con ajustes y errores en la sala final | cumple | `computeScore › suma preguntas, evaluaciones, ajustes y errores en la sala final` |
| `finalRoomStep` con 2 y con 6 equipos | cumple | `finalRoomStep › con 2 equipos…`, `› con 6 equipos…` |
| `ranking` (escapados primero), `leaders` (solo escapados), `tiebreakWinner` | cumple | `ranking, leaders y escapeOrder › …`, `tiebreakWinner › …` |
| `generateCode`, `normalizeCode`, `isExpired` | cumple | `gameCode.test.js`, `expiry.test.js` |
| `isCorrectOption`, `validateChallenge`, contenido | cumple | `content.test.js` (F0) |
| C3 ≥ 90 % | cumple | 100 % líneas, 98,5 % ramas |
| `isLate` usa `!= null` y tiene test con `shownAt: 0` | cumple | `isLate › detecta la etapa de respuesta vencida aunque shownAt sea 0` |
| Test `database.rules.json` = `gameTtlDays` | pendiente F3 | El archivo de reglas se crea en F3 |

### Verificación manual (para el humano)
1. `npm run verify` → verde. `npx vitest run src/escape --reporter=verbose` lista los casos agrupados por archivo.
2. Revisar en `scoring.js` que las reglas coinciden con la spec §3 (no hay pantallas en esta feature).

### Decisiones y pendientes
- Ver `DECISIONES.md` §F1.

## F2 · Banco de preguntas — ESTADO: en revisión

### Tareas
- [x] `validateChallenge` devuelve también `byField` (errores por campo), con test primero
- [x] `bank.js` (puro): `sortChallenges`, `nextOrder`, `swapOrder`, `toBankChallenge`, `toFormChallenge`, `emptyChallenge`, `buildDefaultBank`, límites y textos de la lista, con tests
- [x] `escapeDb.js`: `ensureBankSeeded` (transacción), `listenBank`, `saveChallenge`, `deleteChallenge`, `moveChallenge`, `saveTiebreaker`, `restoreDefaultBank`
- [x] `useAdminPin` + `PinGate`
- [x] `Confirmar` (diálogo propio en español)
- [x] `PreguntaCard` (también para F5 y el desempate) y `PreguntaForm` (validación propia, contadores, vista previa)
- [x] `EscapePreguntas` y la ruta `/escape/preguntas`
- [x] Regla `escape/bank` publicada en la consola (por el responsable del proyecto)
- [x] Prueba de la capa de datos contra Firebase (ver "Resultado de la prueba")
- [x] Revisión visual en el navegador
- [x] Barra lateral de navegación del desafío (`EscapeLayout`), pedida por el cliente

### Controles (npm run verify)
C1 ✅ C2 ✅ (113 tests) C3 ✅ 100 % líneas · 97,9 % ramas C4 ✅ C5 ✅ C6 ✅ C7 ✅

### Criterios de aceptación
| CA | Estado | Evidencia |
|---|---|---|
| HU-15 CA1: pide el PIN y lista en orden | implementado, sin probar en el navegador | `PinGate` + `listenBank` → `sortChallenges` (test `sortChallenges`) |
| HU-15 CA2: formulario con situación, pregunta, 4 opciones, correctas y argumento | implementado, sin probar en el navegador | `PreguntaForm.jsx` |
| HU-15 CA3: no guarda sin pregunta, con opción vacía, repetidas o sin correcta; errores junto a cada campo | cumple (lógica) | tests `validateChallenge` y `… errores por campo`; el formulario no guarda si hay `errors` |
| HU-15 CA4: varias correctas | cumple (lógica) | casillas por opción; tests `toBankChallenge`, `validateChallenge … varias correctas` |
| HU-15 CA5: Subir / Bajar cambian el orden | cumple (lógica) | tests `swapOrder`; `moveChallenge` = un solo `update` |
| HU-15 CA6: Quitar con confirmación; límites 1–20 | cumple (lógica) | `Confirmar` + tests `límites del banco` |
| HU-15 CA7: desempate en su sección, no se quita | implementado, sin probar en el navegador | sección "Pregunta de desempate" sin botón "Quitar" |
| HU-15 CA8: Restaurar con confirmación | implementado, sin probar en el navegador | `restoreDefaultBank` + test `buildDefaultBank` |
| HU-15 CA9: Ver como en el celular | implementado, sin probar en el navegador | `PreguntaCard` dentro de la vista previa |
| Siembra una sola vez aunque se abran dos pestañas | implementado, sin probar en el navegador | transacción sobre todo `escape/bank` |
| Subir / Bajar tocan exactamente dos nodos | cumple (lógica) | test `swapOrder` (dos rutas `…/order`) |

### Verificación manual (para el humano)
1. `npm run dev` → abrir `/escape/preguntas` → pide el PIN. Un PIN incorrecto muestra "PIN incorrecto. Probá de nuevo."
2. Con el PIN correcto y el banco vacío → aparecen las 7 preguntas originales y la de desempate. En la consola de Firebase, `escape/bank` tiene `seededAt`, `challenges/d1…d7` y `tiebreaker`.
3. Abrir dos pestañas a la vez con el banco vacío (borrar `escape/bank` antes) → siguen siendo 7, no 14.
4. "Agregar pregunta" → "Guardar" vacío → errores en español junto a cada campo. Completar con B y D correctas → se guarda al final con "2 correctas (B, D)".
5. Marcar las 4 correctas → aviso "Todas las opciones están marcadas como correctas…", y se guarda igual.
6. "Ver como en el celular" → la pregunta se ve como en el celular, sin marcar las correctas.
7. "Subir" hasta el primer lugar → en Firebase cambian solo dos `order` por cada toque.
8. "Quitar" → diálogo "¿Quitar la pregunta N? No se puede deshacer." → "Cancelar" no hace nada; "Quitar" la borra. Con 1 sola pregunta, "Quitar" queda deshabilitado.
9. Editar la de desempate → se guarda y no tiene botón "Quitar".
10. "Restaurar preguntas originales" → confirmar → vuelven las 7 del docx.

### Resultado de la prueba (2026-12-15, proyecto `qr-word-app`)
En el navegador (antes de publicar la regla):
- `/escape/preguntas` pide el PIN; el título de la pestaña está en español; un PIN incorrecto muestra "PIN incorrecto. Probá de nuevo.".
- Con Firebase denegando el acceso, la pantalla muestra "No pudimos cargar las preguntas…" y el detalle va solo a la consola.
- El PIN correcto **no** se probó (el agente no escribe el PIN real): falta que lo pruebe una persona.

Capa de datos (`escapeDb.js` real, con un script contra Firebase; el banco quedó restaurado a las originales):
| Caso | Resultado |
|---|---|
| Banco vacío + 3 siembras simultáneas → commitea 1, quedan 7 preguntas y el desempate | pasa |
| Banco ya sembrado → no se vuelve a sembrar | pasa |
| Ids `d1…d7` en el orden del docx | pasa |
| Agregar con B y D correctas → queda al final, guarda `[B, D]`, limpia espacios, vacíos sin guardar, `updatedAt` del servidor | pasa |
| Subir → cambian exactamente dos `order` | pasa |
| Editar → conserva el `order` | pasa |
| Quitar → se borra | pasa |
| Editar el desempate | pasa |
| Restaurar → vuelven las 7 originales y el desempate | pasa |

En el navegador (con la regla publicada; ningún cambio guardado):
| Caso | Resultado |
|---|---|
| La lista carga las 7 preguntas y el desempate desde Firebase | pasa |
| "Guardar" vacío → un error en español junto a cada campo + "Revisá los campos marcados antes de guardar." | pasa |
| Opciones "Uno" y "uno" → "Hay opciones repetidas." en vivo | pasa |
| 4 correctas → aviso naranja "Todas las opciones están marcadas como correctas…" | pasa |
| "Ver como en el celular" → "Pregunta 8 de 8", opciones A–D, sin marcar las correctas | pasa |
| "Cancelar" → vuelve a la lista sin guardar (siguen 7) | pasa |
| "Subir" de la primera y "Bajar" de la última deshabilitados | pasa |
| "Quitar" → "¿Quitar la pregunta 7?" / "No se puede deshacer."; Esc cierra sin borrar | pasa |
| Barra lateral: "Preguntas" activa, "Partidas" marcada como "pronto", queda fija al desplazar; "Volver al inicio" lleva al Hub | pasa |
| Al volver al Hub, el título de la pestaña quedaba en "Preguntas · …" | **corregido**: la página restaura el título al salir |

Sigue pendiente para una persona: probar el PIN correcto (el agente no escribe el PIN real).

### Decisiones y pendientes
- Ver `DECISIONES.md` §F2.
- Pendiente para F3: el link "Partidas" (la ruta `/escape` todavía no existe).

## F3 · Partidas y vencimiento ★ — ESTADO: aprobada (control humano hecho)

### Tareas
- [x] `database.rules.json` (con `words`, `feedback` y `escape/bank`) + `firebase.json` para el emulador
- [x] Tests de reglas en el emulador (`npm run test:rules`, 16 casos) + test de que el TTL de las reglas = `gameTtlDays`
- [x] `escapeDb.js`: `createGame` (reserva con transacción, hasta 5 códigos), `listGames`, `sweepExpiredGames`, `deleteGame`, `listenGame`, `gameExists`
- [x] `partidas.js` (puro, con tests): título, estado, "Vence en N días", nombre limpio, partidas vigentes, fecha
- [x] Hooks: `usePartida`, `useServerNow` (adelantado de F5), `useTituloPestania`
- [x] Rutas `/escape`, `/escape/jugar` y `/escape/:codigo`; `EscapePartidas`, `EscapeIngresarCodigo`, `EscapePresentacion`, `PartidaNoDisponible`
- [x] "Partidas" habilitado en la barra lateral
- [x] README: "Cómo publicar las reglas de Firebase"
- [x] **Control humano ★**: reglas publicadas por el responsable (16/12/2026), verificadas contra el proyecto real y F3 aprobada

### Controles (npm run verify)
C1 ✅ C2 ✅ (123 tests) C3 ✅ 100 % líneas · 98 % ramas C4 ✅ C5 ✅ C6 ✅ C7 ✅ · `npm run test:rules` ✅ (16 casos)

### Criterios de aceptación
| CA | Estado | Evidencia |
|---|---|---|
| HU-10 CA1: con PIN, "Crear partida" genera un código de 4 caracteres sin ambiguos | cumple | navegador (emulador): partida `5JBS` creada; tests de `gameCode` |
| HU-10 CA1: …y abre la antesala | parcial | la antesala es F4; por ahora queda resaltada en la lista |
| HU-10 CA2: no repite el código de una partida vigente | cumple | integración (emulador): dos creaciones simultáneas con el mismo código sorteado → `2222` y `JJJJ` |
| HU-10 CA3: `/escape/jugar` con campo "Código de partida" | cumple | navegador: código corto → error; inexistente → "No encontramos una partida vigente…"; `5jbs` → `/escape/5JBS/jugar` |
| HU-11 CA1 (datos): partidas aisladas | cumple | cada partida vive en `escape/games/{código}`; la eliminación de `2222` no tocó `5JBS` |
| HU-11 CA3 (datos): eliminar una no afecta a las demás | cumple | integración + navegador |
| HU-12 CA1: a los 7 días no se lee ni se escribe, por reglas | cumple | `test:rules`: 8 días → lectura y escritura rechazadas, borrado permitido; límite de 7 días ±1 min |
| HU-12 CA2: las vencidas no aparecen en la lista | cumple | `activeGames` (test) + navegador |
| HU-12 CA3: los datos vencidos se borran | cumple | integración: la limpieza borró solo `VJ8D`; navegador: al abrir `/escape` se borró la vencida sembrada |
| HU-12 CA4: "Esta partida ya no está disponible. Las partidas duran 7 días." | cumple | navegador: `/escape/VJ8D` |
| Reglas: rechazan crear con un `createdAt` que no sea el del servidor | cumple | `test:rules` (futuro, pasado y sin `createdAt`) |
| Reglas: `words/` y `feedback/` igual que hoy | cumple | `test:rules` + `rules-config.test.js` |
| Reglas: no se puede extender la vida de una partida | cumple | `test:rules` + integración |

### Verificación manual (para el humano)
1. Leer `database.rules.json` y compararlo con las reglas de la consola (hoy: `words`, `feedback` y `escape/bank`).
2. Opcional: `npm run test:rules` (necesita Java) → 16 tests en verde.
3. Publicar las reglas (README → "Cómo publicar las reglas de Firebase").
4. `/emocion` y `/opinion`: mandar una respuesta en cada una → se ven en la pantalla grande.
5. `/escape` → PIN → crear 2 partidas, una con nombre y otra sin nombre ("Partida XXXX"). Las dos dicen "Vence en 7 días" y "En espera".
6. "Abrir presentación" de cada una → nombre, código grande y QR que apunta a `/escape/{código}/jugar`.
7. En el celular, `/escape/jugar` → un código inventado da error; el de una partida real lleva a `/escape/{código}/jugar` (esa pantalla llega en F4).
8. "Eliminar" una → diálogo → desaparece de la lista; su presentación muestra "Esta partida ya no está disponible…". La otra sigue igual.

### Resultado de la prueba (2026-12-15)
Todo contra el **emulador local** con las reglas del repo cargadas; no se tocó el proyecto real (sus reglas todavía no permiten `escape/index` ni `escape/games`).
- Integración (`escapeDb.js` real): 10/10. Creación simultánea con código repetido, índice y partida con hora del servidor, nombre limpio, lectura, inexistente → error, `gameExists`, vencida ilegible, limpieza selectiva, `createdAt` inmutable, eliminación aislada.
- Navegador: lista con la vencida ya borrada, creación con nombre, presentación (redirección de minúsculas, QR, título de pestaña), "no disponible", campo de código (3 casos) y eliminación con diálogo.
- Error encontrado y corregido: una partida recién creada decía "Vence en 8 días" (el reloj de la lista se actualiza cada 30 s). `daysLeft` ahora tiene tope en `gameTtlDays`, con test.

### Prueba contra el proyecto real (2026-12-16, reglas publicadas por el responsable)
Las reglas publicadas son idénticas a `database.rules.json`. Script con el `escapeDb.js` real: 12/12.
- `words` y `feedback` se leen (no se escribió en ellas para no aparecer en una pantalla en uso); `escape/bank` se lee con sus 7 preguntas.
- Crear partida (`JZYJ`) → índice con hora del servidor y partida legible; se puede escribir dentro de ella.
- Rechazadas por las reglas: cambiar `createdAt`, crear partida o índice con un `createdAt` inventado.
- Crear con `serverTimestamp` funciona; eliminar borra índice y partida. No quedó nada de la prueba en la base.
- Pendiente del humano: pasos 4–8 de la verificación manual en el sitio publicado.

### Decisiones y pendientes
- Ver `DECISIONES.md` §F3.
- F4: botón "Abrir panel", "Crear partida" → antesala, pantalla `/escape/{código}/jugar`.
- **Aprobada por el responsable el 16/12/2026.**

## F4 · Antesala y conexión de equipos — ESTADO: en revisión

### Tareas
- [x] `teams.js` (puro, con tests): `getTeams`, `canSetTeamCount`, `cleanTeamName`, `teamPresence`, `teamsWithoutRepresentative`, `gridColumns`, `phoneState`
- [x] `bank.js`: `buildGameCopy` (copia ordenada del banco, valida antes de iniciar)
- [x] `escapeDb.js`: `setTeamCount`, `setTeamName`, `releaseTeam`, `claimTeam`, `watchPresence` (`onDisconnect`), `startGame`, `EscapeUserError`
- [x] Hooks: `useTeamDevice` (deviceId + equipo por partida en localStorage), `usePresencia`
- [x] `EscapeFacilitador` con PIN y antesala (`AntesalaConfig`); marcador "El desafío está en juego" hasta F6
- [x] `EscapeJuego`: "elegir-equipo" (con "Continuar en este celular") y "esperando"; "¡El desafío comenzó!" como marcador hasta F5
- [x] Presentación: `AvanceEquipo` con la conexión, grilla de 2 a 6 equipos
- [x] Partidas: "Abrir panel" habilitado; "Crear partida" abre la antesala
- [x] Tarjeta del Hub
- [x] Rutas `/escape/:codigo/jugar` y `/escape/:codigo/facilitador`

### Controles (npm run verify)
C1 ✅ C2 ✅ (148 tests) C3 ✅ 100 % líneas · 98,6 % ramas C4 ✅ C5 ✅ C6 ✅ C7 ✅ · `npm run test:rules` ✅ (16 casos, sin cambios en las reglas)

### Criterios de aceptación
| CA | Estado | Evidencia |
|---|---|---|
| HU-1 CA1: el QR abre `/escape/{código}/jugar` y lista los equipos configurados | cumple | navegador: código en minúsculas redirige; lista de equipos |
| HU-1 CA2: al recargar vuelve al mismo equipo | cumple | navegador: recarga y reapertura después de iniciar → mismo equipo (`escape:{código}:equipo`) |
| HU-1 CA3: equipo con otro celular → aviso y "Continuar en este celular" | cumple | navegador (captura 09) + integración: el nuevo celular conserva `currentIndex` |
| HU-1 CA4: la presentación muestra "Conectado" | cumple | navegador |
| HU-13 CA1: arranca con 3 equipos, "Equipo 1" a "Equipo 3" | cumple | test de `getTeams` + navegador |
| HU-13 CA2: de 2 a 6 equipos y nombres, al instante | cumple | navegador: 4 equipos y "Los Escuchas" aparecen en la presentación y en el celular |
| HU-13 CA3: no se quita un equipo con representante; "Desconectar" lo libera | cumple | tests de `canSetTeamCount` + integración + navegador (captura 11) |
| HU-13 CA4: después de iniciar no se cambian cantidad ni nombres | cumple | integración: `setTeamCount` y `setTeamName` rechazados; la antesala desaparece |
| HU-13 CA5: una categoría por equipo | cumple | "Sala final: …" usa `itemsForGame(n)` (tests de F1) |
| HU-16 CA1: "Iniciar desafío" copia preguntas y desempate | cumple | tests de `buildGameCopy` + integración (7 preguntas en orden, sin `order`; editar el banco después no cambia la copia) |
| Cambiar la cantidad → el celular se actualiza en < 2 s | cumple | navegador: inmediato (onValue) |
| Cerrar el celular → "Sin representante" en < 1 min | cumple | navegador: ~3 s; integración con `goOffline` |
| `startGame` con banco inválido no inicia y muestra el error en español | cumple | integración + navegador: "La pregunta 2 del banco tiene errores (…). Corregila en «Preguntas»." |
| Tests mínimos: `getTeams` y `canSetTeamCount` | cumple | `teams.test.js` (19 tests) |

### Verificación manual (para el humano)
1. `/` → la tarjeta "Desafío: Comunicación Efectiva" lleva a `/escape`.
2. `/escape` → "Crear partida" → abre la antesala. "Abrir presentación" en otra pestaña (o en el proyector).
3. Con 3 celulares reales (o 3 navegadores distintos: el equipo se recuerda por navegador), escanear el QR y elegir un equipo cada uno → "Conectado" en la presentación y en el panel.
4. En el panel: pasar a 4 equipos y ponerle nombre al 4 → se ve al instante en la presentación y en la lista de los celulares.
5. Con un celular en el equipo 4, intentar bajar a 3 → aviso. "Desconectar" → ese celular vuelve a elegir equipo → bajar a 3.
6. Cerrar la pestaña de un celular → en la presentación pasa a "Sin representante" (en el panel, "Se desconectó").
7. "Iniciar desafío" → pide confirmación si falta algún representante → la presentación dice "¡El desafío comenzó!", el panel queda bloqueado y la lista de partidas dice "En juego".

### Resultado de la prueba (2026-12-16)
Todo contra el **emulador local**; no se tocó el proyecto real.
- Integración (`escapeDb.js` real): 19/19. Tomar equipo, subir a 5 con nombre, bajar bloqueado con mensaje, desconectar y bajar, nombre vacío, cambio de celular conservando el avance, presencia con `goOffline`/`goOnline`, celular desplazado que no baja la presencia del nuevo, banco inválido, copia del banco, índice "playing", doble inicio bloqueado (también simultáneo), configuración bloqueada, banco editado después de iniciar.
- Navegador: la demo de 04 completa. Los "otros celulares" se simularon escribiendo en el emulador: dos pestañas del mismo navegador comparten `localStorage` y la extensión no permite otros orígenes.
- Capturas en `caso-de-estudio/capturas/`.

### Decisiones y pendientes
- Ver `DECISIONES.md` §F4.
- F5: preguntas en el celular con temporizadores (reemplaza "¡El desafío comenzó!").

## F5 · Cuestionario con temporizadores ★ — ESTADO: aprobada por el responsable (16/12/2026)

### Tareas
- [x] `juego.js` (puro, con tests): `phoneState` (movido desde `teams.js`), `currentQuestion`, `timerState`, `teamProgress`, `formatPoints`, `wrongOptions`, `lastAttemptWrong`, `correctOption`, `answerWasLate`
- [x] `escapeDb.js`: `markShown`, `submitAttempt`, `submitArgument`, `advance` (todas idempotentes)
- [x] `useServerNow` (ya estaba desde F3) con tic de 250 ms en el celular
- [x] Componentes: `Temporizador`, `ArgumentoForm`, `PreguntaEnJuego` (usa `PreguntaCard`)
- [x] `EscapeJuego`: estados "respondiendo", "argumentando", "argumento-enviado"; marcadores para "sala-final", "escapamos" y "fin"
- [x] Presentación: marcas de avance por pregunta + sala final, "Pregunta N de M" / "Argumentando pregunta N"
- [x] Indicador de puntaje de depuración en el celular, solo en desarrollo
- [x] `CONFIG.time.warningSeconds` (15): últimos segundos del temporizador

### Controles (npm run verify)
C1 ✅ C2 ✅ (169 tests) C3 ✅ 100 % líneas · 98,1 % ramas C4 ✅ C5 ✅ C6 ✅ C7 ✅ · `npm run test:rules` sin cambios (las reglas no cambiaron)

### Criterios de aceptación
| CA | Estado | Evidencia |
|---|---|---|
| HU-2 CA1: "Responder" deshabilitado sin opción elegida | cumple | navegador (captura 21) |
| HU-2 CA2: incorrecta resta 3, tacha y permite otra; no pide argumento | cumple | navegador (captura 22) + puntaje de depuración |
| HU-2 CA3: correcta suma 4 y pasa a argumentar | cumple | navegador (captura 23) |
| HU-2 CA4: no se vuelve atrás | cumple | no hay control para volver; integración: `advance` nunca baja `currentIndex` |
| HU-2 CA5: un doble toque no genera dos intentos | cumple | integración (dos envíos simultáneos → 1 intento) + navegador (doble clic → 1 intento en la base) |
| HU-3 CA1: el argumento aparece solo después de acertar | cumple | `phoneState` (tests) + navegador |
| HU-3 CA2: "Enviar argumento" deshabilitado con < 10 caracteres; máximo 280 | cumple | navegador (contador 0/280, botón deshabilitado) |
| HU-3 CA3: se envía una vez y no se edita | cumple | integración: dos envíos simultáneos → uno solo; un tercero no cambia nada |
| HU-4 CA1: 1:00 desde que se muestra, con reintentos; 4:00 desde que acierta | cumple | `timerState` (tests) + navegador con tiempos reducidos |
| HU-4 CA2: recargar no reinicia el temporizador | cumple | navegador: 0:08 → recarga → 0:06; vencido sigue vencido |
| HU-4 CA3: vencida, se ve "Tiempo agotado" y se puede seguir | cumple | navegador (capturas 22, 24, 25) |
| HU-4 CA4: −3 una sola vez por pregunta | cumple | navegador: respuesta y argumento vencidos → tiempo −3 (no −6); solo argumento → −3 (captura 25); tests de `isLate` |
| HU-4 CA5: celular y facilitador coinciden (±1 s) | cumple en el celular | los dos usan la marca del servidor y `useServerNow`; el panel que lo muestra es F6 |
| HU-17 CA1: con B y D correctas, cualquiera suma +4 | cumple | `isCorrectOption` (tests de F1) es la que usa el celular |
| Presentación: avance por pregunta y "Argumentando pregunta N" | cumple | navegador (capturas 28 y 29) |
| Tiempos reducidos (10 s / 20 s): el −3 aparece al vencer cada etapa y no se repite | cumple | navegador con el indicador de depuración |
| Recargar en cada estado deja al equipo en el mismo lugar | cumple | navegador: recargas en "respondiendo" (vencido y en curso) y en "argumentando" |
| Dos toques rápidos en "Responder" o "Enviar argumento" → un solo registro | cumple | integración + navegador |

### ★ Control humano
1. Probar en **celulares reales**, en el salón o con la red del taller: 2 o 3 celulares, una partida con pocas preguntas.
2. Validar que **1 minuto** para responder y **4 minutos** para argumentar son razonables (se cambian en `CONFIG.time`).
3. Validar que los textos se entienden: "Tiempo para responder", "Incorrecta · −3 puntos. Elijan otra opción.", "Tiempo agotado · −3 puntos. Pueden seguir respondiendo.", "¡Correcta! +4 puntos", "Expliquen por qué esta es la respuesta correcta", "Argumento enviado. El facilitador lo va a evaluar (hasta +6 puntos).".
4. Recargar un celular a mitad de una pregunta y comprobar que vuelve al mismo punto.
5. Mirar la presentación mientras juegan: las marcas avanzan y no se ve si un equipo acertó o no.

### Resultado de la prueba (2026-12-16)
Todo contra el **emulador local**; no se tocó el proyecto real.
- Integración (`escapeDb.js` real): 16/16. `markShown` una sola vez, doble intento → uno, correcta marca `correctAt` una vez, doble argumento → uno, no se edita, `advance` idempotente y sin retroceso, puntaje derivado (+4 −3), dos etapas vencidas → −3 una vez.
- Navegador con `CONFIG.time` en 10 s / 20 s (revertido después) y un banco de 3 preguntas: errores, aciertos, las dos etapas vencidas, solo el argumento vencido, recargas, doble clic en "Responder", "Enviar argumento" y "Siguiente pregunta", y la presentación con el avance. Un segundo celular simulado escribiendo en el emulador. Sin errores en la consola.
- Capturas 21–29 en `caso-de-estudio/capturas/`.

### Decisiones y pendientes
- Ver `DECISIONES.md` §F5.
- F6: panel en vivo y evaluación (reemplaza el marcador "El desafío está en juego").

## Ajustes · tiempos y puntos editables (pedido del cliente) — ESTADO: en revisión

Fuera del plan F0–F9. Rama `feat/escape-ajustes` sobre F5 (F5 sigue esperando su control ★).

### Tareas
- [x] `ajustes.js` (puro, con tests): `resolveSettings`, `settingsOf`, `validateSettings`, formulario, resumen
- [x] `CONFIG.settingsLimits`; `CONFIG.time` y `CONFIG.points` pasan a ser los valores por defecto
- [x] `escapeDb.js`: `listenSettings`, `saveSettings`, `resetSettings`; `startGame` copia los ajustes; sembrar y "Restaurar preguntas originales" los conservan
- [x] Pantalla `/escape/ajustes` (PIN) + "Ajustes" en la barra lateral
- [x] El celular, el temporizador y el puntaje usan los ajustes **de la partida**
- [x] Resumen en la antesala (con "Cambiar") y en el panel

### Controles (npm run verify)
C1 ✅ C2 ✅ (184 tests) C3 ✅ 100 % líneas · 98 % ramas C4 ✅ C5 ✅ C6 ✅ C7 ✅ · reglas sin cambios (no hay que publicar nada)

### Verificación
- Integración en el emulador: 11/11. Ajustes guardados antes de sembrar se conservan; "Restaurar preguntas originales" no los toca; la partida los copia al iniciar (sin `updatedAt`); cambiarlos después no afecta a la partida; el puntaje y el vencimiento usan los de la partida; "Restaurar valores originales" vuelve a `CONFIG`; valores rotos en la base → `CONFIG`.
- Navegador: valores originales, errores por campo (10 s, aviso de 90 s, "-2"), guardado con "Se están usando valores modificados", resumen en la antesala, y en el celular temporizador de 1:30 e "Incorrecta · −2 puntos". Capturas 30–34.

### Verificación manual (para el humano)
1. `/escape/ajustes` → cambiar el tiempo para responder a 90 y la resta por incorrecta a 2 → "Guardar".
2. Crear una partida → la antesala muestra "Responder 1:30 · … · error −2".
3. Iniciarla y, con un celular, responder mal → "Incorrecta · −2 puntos", temporizador desde 1:30.
4. Con esa partida en juego, volver a cambiar los ajustes → la partida no cambia.
5. "Restaurar valores originales" → la próxima partida vuelve a 1:00 y −3.

## F6 · Panel en vivo y evaluación — ESTADO: en revisión

Rama `feat/escape-f6-panel`, sobre `feat/escape-ajustes` (que incluye F5).

### Tareas
- [x] `panel.js` (puro, con tests): `cardState`, `reviewCard`, `sortReviewCards`, `teamCards`, `pendingReviews`, `scoreRows`, `adjustmentList`, `validateAdjustment`, `formatElapsed`, `formatClock`
- [x] `scoring.js`: se exporta `questionParts` (desglose por pregunta para las tarjetas)
- [x] `escapeDb.js`: `setReview`, `addAdjustment`
- [x] Componentes: `PreguntaRevision`, `TablaPuntajes` (con "Ajustar puntos"), `Referencia`, `PanelJuego`
- [x] `EscapeFacilitador`: el panel reemplaza el marcador "El desafío está en juego"; ancho completo en juego
- [x] `CONFIG.adjustment` (máximo ±50 y 120 caracteres de motivo)

### Controles (npm run verify)
C1 ✅ C2 ✅ (207 tests) C3 ✅ 100 % líneas · 97,2 % ramas C4 ✅ C5 ✅ C6 ✅ C7 ✅ · reglas sin cambios

### Criterios de aceptación
| CA | Estado | Evidencia |
|---|---|---|
| HU-5 CA1: cada intento y argumento aparece en el panel en < 2 s | cumple | navegador: el intento del celular apareció en la tarjeta en menos de 1 s (onValue) |
| HU-5 CA2: argumento junto al de referencia; sin referencia → "Sin argumento de referencia" | cumple | navegador (captura 35); el texto alternativo está en `PreguntaRevision` |
| HU-5 CA3: "Aprobar (+6)" / "No aprobar (0)" se pueden cambiar y el total se recalcula al instante | cumple | integración (aprobar → +6, cambiar → vuelve) + navegador: total actualizado en 16 ms |
| HU-5 CA4: "Anular penalización" quita el −3 y se puede deshacer | cumple | integración + navegador (captura 36: "Deshacer") |
| HU-5 CA5: "Ajustar puntos" exige valor y motivo | cumple | `validateAdjustment` (tests) + navegador (captura 37) |
| HU-17 CA2: el panel muestra todas las correctas | cumple | "Correctas: B (…) · D (…)" en cada tarjeta y en la referencia |
| Estados Respondiendo → Argumentando → Por evaluar → Evaluada; por evaluar arriba con contador | cumple | `sortReviewCards` (tests) + navegador |
| La tarjeta que cambia de estado se destaca con una animación CSS | cumple | la clave de la tarjeta incluye el estado: al cambiar se vuelve a montar con la animación |
| Con 6 equipos, usable a 1280 px | cumple | navegador con la página a 1280 px: 3 columnas a la vista y desplazamiento horizontal (captura 39); filtro "Ver" para un solo equipo |
| Cambiar una evaluación actualiza el total en < 1 s | cumple | 16 ms medido en el navegador |
| Tests mínimos: `sortReviewCards` | cumple | `panel.test.js` |

### Verificación manual (para el humano)
1. Iniciar una partida con 2 celulares. En el panel, cada intento aparece con su hora y el tiempo corre en vivo.
2. Cuando un equipo envía el argumento: la tarjeta pasa arriba como "Por evaluar" y el contador sube. Comparar con el argumento de referencia y "Aprobar (+6)"; cambiar a "No aprobar (0)" y ver el total.
3. Dejar vencer un tiempo: aparece "Fuera de tiempo · −3". "Anular penalización" y después "Deshacer".
4. "Ajustar puntos" en la tabla: intentar guardar vacío (pide valor y motivo), después +2 con un motivo → aparece en "Ajustes realizados".
5. Abrir "Referencia" y comprobar las correctas, los argumentos y la sala final.
6. En una notebook de 1280 px con 6 equipos: desplazar las columnas y usar "Ver" para un equipo.

### Resultado de la prueba (2026-12-16)
Todo contra el **emulador local**; no se tocó el proyecto real.
- Integración (`escapeDb.js` real): 6/6. Aprobar, cambiar a no aprobar, anular y deshacer la penalización (conservando la evaluación), dos ajustes; el total y el contador en cada paso.
- Navegador: un celular real y un equipo simulado escribiendo en el emulador. Intento en vivo, evaluación (16 ms hasta el nuevo total), anulación, ajuste con validación, referencia, y una partida de 6 equipos a 1280 px con el filtro. Sin errores en la consola. Capturas 35–40.

### Decisiones y pendientes
- Ver `DECISIONES.md` §F6.
- F7: sala final (reemplaza "¡Llegaron a la sala final!"); el panel suma la sección de la sala final.

## F7 · Sala final — ESTADO: en revisión

Rama `feat/escape-f7-sala-final`, sobre `feat/escape-f6-panel`.

### Tareas
- [x] `salaFinal.js` (puro, con tests): `escapePosition`, `finalRoomView`, `choiceFor`, `finalRoomRows`, `finalRoomStatus`
- [x] `juego.js`: `ordinal`; `teamProgress` muestra "Sala final: paso K de N" y "¡Escapó! (N.º)"
- [x] `escapeDb.js`: `submitItemChoice` (clave categoría + opción, transacción) y `markEscaped` (`finishedAt` una sola vez)
- [x] `SalaFinal` en el celular: ítem encontrado fijo arriba, pasos resueltos, "Paso K de N", opciones como tarjetas, "No es esta · −3 puntos" / "¡Correcto!"
- [x] Pantalla de finalización "¡Escaparon! Salieron en el puesto N.º X." (sin puntajes)
- [x] `SalaFinalPanel` en el panel (spec §6.2 c): ítem recibido, paso y categoría actual, elecciones incorrectas, puesto
- [x] El indicador de depuración del celular suma el subtotal de la sala final

### Controles (npm run verify)
C1 ✅ C2 ✅ (220 tests) C3 ✅ 100 % líneas · 97,1 % ramas C4 ✅ C5 ✅ C6 ✅ C7 ✅ · reglas sin cambios

### Criterios de aceptación
| CA | Estado | Evidencia |
|---|---|---|
| HU-6 CA1: al terminar la última pregunta, el ítem encontrado siempre visible | cumple | navegador: barra fija arriba "Su equipo encontró la puerta: 🚪 Puerta azul" (capturas 41–43) |
| HU-6 CA2: categorías en orden, una por paso, tantas como equipos | cumple | `finalRoomView` / `finalRoomStep` con 2 y 6 equipos (tests); "Paso 1 de 3" en el navegador |
| HU-6 CA3: incorrecta resta 3 y deshabilita; correcta pasa al paso siguiente | cumple | integración + navegador (capturas 41, 42); el −3 entra en el puntaje (columna "Sala final") |
| HU-6 CA4: al acertar la última, escapa y ve su puesto | cumple | integración + navegador: "Salieron en el puesto N.º 2." (captura 45) |
| HU-6 CA5: el equipo k recibe el ítem de la categoría k | cumple | tests con 2 y 6 equipos; panel: puerta / llave / candado (captura 44) |
| HU-1 CA2: recargar vuelve al mismo paso | cumple | navegador: tras recargar, paso 2 con la opción descartada y su aviso (captura 43) |
| Puesto correcto aunque escapen con 1 s de diferencia | cumple | tests (1 ms de diferencia) + integración: dos escapes simultáneos a 7 ms → 2.º y 3.º según `finishedAt` |
| Con 2 y 6 equipos, cantidad de pasos e ítem de cada equipo correctos | cumple | `salaFinal.test.js` (`it.each([2, 6])`) |
| Presentación: "Sala final: paso K de N" y "¡Escapó! (N.º)" | cumple | navegador (capturas 46, 47) |
| Panel: sección de la sala final | cumple | navegador (captura 44) |
| Doble toque no genera dos elecciones | cumple | integración (dos envíos simultáneos → 1 registro) + navegador (doble clic en "Elegir esta opción" → 5 registros, sin duplicados) |

### Verificación manual (para el humano)
1. Partida de 3 equipos con 3 celulares; llevar a los 3 hasta "Ir a la sala final".
2. Cada celular muestra arriba su ítem (equipo 1 la puerta, 2 la llave, 3 el candado). Leerlos en voz alta.
3. Un equipo elige mal dos veces: ve "No es esta · −3 puntos", la tarjeta queda tachada, y en el panel aparecen "2 (−6)" y el total.
4. Recargar un celular a mitad de la sala final: vuelve al mismo paso.
5. Escapar con dos equipos: los celulares muestran el puesto; la presentación, "¡Escapó! (1.º)" / "(2.º)"; el panel, el puesto en la sección "Sala final".

### Resultado de la prueba (2026-12-16)
Todo contra el **emulador local**; no se tocó el proyecto real.
- Integración (`escapeDb.js` real): 12/12. Doble envío, avance de pasos, `finishedAt` solo al final y una sola vez, dos escapes simultáneos, sección del panel y ranking.
- Navegador: un celular real (equipo 1) y dos equipos simulados escribiendo en el emulador. Dos errores, recarga, escape en 2.º puesto con doble clic, panel y presentación en vivo. Sin errores en la consola. Capturas 41–47.

### Decisiones y pendientes
- Ver `DECISIONES.md` §F7.
- F8: ranking final, desempate, podio, "Finalizar desafío" y "Reiniciar partida" (que también debe borrar `finalRoom`).

## F8 · Cierre: ranking, desempate, podio y reinicio — ESTADO: en revisión

Rama `feat/escape-f8-cierre`, sobre `feat/escape-f7-sala-final`.

### Tareas
- [x] `cierre.js` (puro, con tests): `scoringNow` (puntajes congelados al finalizar), `finalRows`, `tiebreakState`, `podium`, `medal`
- [x] `juego.js`: `phoneState` con "desempate" y "desempate-enviado"; `teamProgress` con "No escapó" al finalizar
- [x] `salaFinal.js`: estado "no-escapo" en la sección del panel al finalizar
- [x] `escapeDb.js`: `endGame`, `setShowPodium`, `launchTiebreak`, `submitTiebreak`, `setTiebreakWinner`, `resetGame`
- [x] Panel: `ControlPartida` (Finalizar desafío · Mostrar/Ocultar podio · Reiniciar partida, con confirmaciones), `DesempatePanel`, columna "Puesto" en la tabla de puntajes
- [x] Presentación: `Podio` a pantalla completa; mensajes "El desafío terminó" / "¡Desempate en curso!"
- [x] Celular: `DesempateCelular` (un solo intento), "Respuesta enviada", "¡Ganaron el desempate!", pantalla de fin para los que no escaparon

### Controles (npm run verify)
C1 ✅ C2 ✅ (233 tests) C3 ✅ 100 % líneas · 97,3 % ramas C4 ✅ C5 ✅ C6 ✅ C7 ✅ · reglas sin cambios

### Criterios de aceptación
| CA | Estado | Evidencia |
|---|---|---|
| HU-8 CA1: ranking con los que escaparon primero, por puntaje, y después el resto | cumple | `podium` (tests) + tabla "Puesto" en el panel (capturas 48, 54); en la demo, Las Claves (+5) queda 3.º detrás de dos equipos con 0 que escaparon |
| HU-8 CA2: "Lanzar desempate" solo con empate en el primer puesto entre los que escaparon | cumple | `tiebreakState` (tests) + integración; deshabilitado en juego (captura 48), habilitado al finalizar |
| HU-8 CA3: solo los empatados ven la pregunta; gana el primero que acierta, en el panel y en el podio | cumple | integración (el 3.º no la ve) + navegador (capturas 51–56) |
| HU-8 CA4: nadie escapó → "Ningún equipo logró escapar" y el ranking por puntaje | cumple | tests + integración + navegador (captura 60) |
| HU-14 CA1: reiniciar borra equipos, intentos, argumentos, evaluaciones, ajustes, sala final y estado; conserva código, nombre, configuración y vencimiento | cumple | integración (10 nodos en `null`, `meta` y `config` intactos) + navegador (capturas 57–59) |
| HU-16 CA3: después de reiniciar, iniciar copia el banco **actual** | cumple | integración: pregunta y ajustes editados entre partidas aparecen al volver a iniciar |
| HU-11 CA3: reiniciar no afecta a otras partidas | cumple | integración ("la otra partida no se tocó") |
| Podio: los que no escaparon después, con "No escaparon" | cumple | navegador (captura 56) |
| Un solo intento en el desempate (doble toque) | cumple | integración (dos envíos simultáneos → uno) + navegador (doble clic) |

### Verificación manual (para el humano)
1. Jugar hasta que dos equipos escapen con el mismo puntaje (o igualarlos con "Ajustar puntos").
2. "Lanzar desempate" está deshabilitado mientras se juega: "Finalizar desafío" (confirmar) y lanzarlo.
3. Solo los celulares empatados ven la pregunta; responder con los dos. El panel muestra quién respondió y propone al primero que acertó: "Confirmar ganador".
4. "Mostrar podio en la presentación": el ganador arriba con "Ganó el desempate", y los que no escaparon debajo de "No escaparon".
5. "Reiniciar partida" (confirmar): vuelve a la antesala con los mismos nombres; la presentación muestra el QR y los celulares vuelven a elegir equipo.
6. Editar una pregunta en el banco, iniciar de nuevo y comprobar que aparece la versión nueva.

### Resultado de la prueba (2026-12-16)
Todo contra el **emulador local**; no se tocó el proyecto real.
- Integración (`escapeDb.js` real): 17/17. Se volvió a correr F7 (12/12).
- Navegador: celular real del equipo 1, dos equipos simulados. Finalizar, desempate (un solo intento con doble clic), ganador, podio, reinicio, y una segunda partida sin escapados. Sin errores en la consola. Capturas 48–60.
- **Error encontrado y corregido en el navegador:** el diálogo de confirmación quedaba recortado dentro de la barra de control (captura 49): `backdrop-filter` de `.esc-panel` crea un bloque contenedor para `position: fixed`. Se movieron los diálogos afuera de la sección.
- **Ajuste tras la demo:** la sección "Sala final" del panel seguía diciendo "Paso 2 de 3" para un equipo que no escapó después de finalizar (visible en la captura 54); ahora dice "No escapó (paso 2 de 3)".

### Decisiones y pendientes
- Ver `DECISIONES.md` §F8.
- F9 ★: pulido y entrega (auditoría de idioma, grilla de 2 a 6 equipos, legibilidad a 5 m, animaciones, accesibilidad, README/CLAUDE/AGENTS) y ensayo general con el equipo docente.

## F9 · Pulido y entrega ★ — ESTADO: en revisión (falta el ensayo general)

Rama `feat/escape-f9-pulido`, sobre `feat/escape-f8-cierre`.

### Tareas
- [x] Auditoría de idioma: C5 sobre el JSX + búsqueda de palabras en inglés en los textos de `src/escape/*.js` (mensajes de error y estados) + títulos de pestaña (`useTituloPestania`) + tarjeta del Hub. Sin hallazgos.
- [x] Animaciones de feedback en el celular: "falló" sacude el aviso y "acertó" lo hace crecer (preguntas y sala final); cada error nuevo repite la animación. El paso resuelto y la pantalla "¡Escaparon!" aparecen con el mismo efecto. En el panel, la tarjeta nueva ya destellaba desde F6.
- [x] Accesibilidad: `prefers-reduced-motion` apaga las animaciones y transiciones del juego (solo de sus clases: `/emocion` y `/opinion` no cambian). Foco visible, `aria-live` en los avisos y `aria-label` en español ya estaban desde las fases anteriores.
- [x] Legibilidad a 5 m: textos mínimos de la presentación subidos a ~24 px en 1920×1080 (número de equipo, estado y ayuda), estado en negrita y con más contraste.
- [x] Revisión visual de la grilla con 2 a 6 equipos en cinco tamaños de proyector: se corrigió un desbordamiento con 6 equipos en 1080p y en pantallas bajas (720p, 768p), y el «EQUIPO 4» repetido sobre «Equipo 4»
- [x] `README.md`: la sala en "Pantallas", sus rutas, el modelo de datos de `escape/`, `VITE_ADMIN_PIN` y los controles de calidad
- [x] `CLAUDE.md` y `AGENTS.md`: rutas actualizadas y sección del módulo (capas, datos, hora, reglas, idioma, alcance, emulador)
- [x] Cierre de `PROGRESO.md` y `DECISIONES.md`

### Controles (npm run verify)
C1 ✅ C2 ✅ (233 tests) C3 ✅ 100 % líneas · 97,3 % ramas C4 ✅ C5 ✅ C6 ✅ C7 ✅ · reglas sin cambios

### Criterios de aceptación
| CA | Estado | Evidencia |
|---|---|---|
| HU-9 CA1: ningún texto en inglés (botones, estados, errores, títulos de pestaña, `alt`, `aria-label`) | cumple | C5 + búsqueda en `src/escape/*.js` (solo aparecen palabras en español como "error" o claves internas) |
| HU-7 CA1: conexión, avance y estado de cada equipo en tiempo real | cumple | demos de F4 a F8; grilla de 2 a 6 equipos medida en el navegador sin desplazamiento de 1280×720 a 1920×1080 (capturas 61–63) |
| HU-7 CA2: la presentación no muestra puntajes, respuestas, ítems ni argumentos (salvo el podio) | cumple | `AvanceEquipo` solo recibe marcas y estado; el podio solo con la partida finalizada y `showPodium` |
| 02 §11: Definición de terminado | pendiente | Es el ensayo general (★), ver abajo |

### Verificación manual (para el humano): ensayo general ★
Con el equipo docente, en el deploy de prueba y con las reglas publicadas. Es la lista de `02-diseno-tecnico.md` §11:
1. **Temporizadores:** en Ajustes, bajar los tiempos (por ejemplo, 10 s y 20 s). Comprobar que el −3 aparece al vencer cada etapa, una sola vez por pregunta, que se puede seguir fuera de tiempo, que recargar no reinicia el temporizador y que "Anular penalización" funciona. Volver a los tiempos originales.
2. **Antesala:** pasar de 3 a 5 equipos y renombrar uno (se ve al instante en la presentación y en el celular); intentar bajar a 2 con el Equipo 3 conectado (se bloquea); desconectarlo; bajar; iniciar (la configuración queda bloqueada).
3. **Partida completa** con 3 celulares + presentación + panel: errores y aciertos, argumentos aprobados y no aprobados, un ajuste, una recarga a mitad de una etapa, sala final compartiendo ítems en voz alta (con al menos una elección incorrecta), desempate forzado entre dos equipos que escaparon y podio con un equipo que no escapó.
4. **Banco y copia:** agregar una pregunta con B y D correctas, subirla al principio, iniciar una partida (aparece primera y valen B y D), editarla con la partida en juego (la partida no cambia), quitarla y crear otra partida (ya no está). "Restaurar preguntas originales" vuelve a las 7.
5. **Dos partidas en paralelo:** nada se mezcla, y reiniciar una no afecta a la otra.
6. **Vencimiento:** ya probado en F3 con el emulador; en producción, una partida aparece como "Vence en N días" en la lista.
7. **Proyector:** desde el fondo del salón (~5 m), se leen el código, los nombres de los equipos y su estado. Probar con 6 equipos.
8. **Celulares:** el aviso de respuesta incorrecta se sacude y el de correcta crece; con "reducir movimiento" activado en el teléfono, no hay animaciones.
9. `/emocion` y `/opinion` funcionan igual que antes.

### Resultado de la prueba (2026-12-16)
Todo contra el **emulador local**; no se tocó el proyecto real.
- Presentación en un marco de tamaño exacto (1920×1080, 1366×768, 1280×800, 1280×720) con partidas de 2 a 6 equipos, nombres largos y estados mezclados: 3 columnas con 3, 5 y 6 equipos, 2 con 2 y 4; el título en una línea en 1080p; **0 px de desplazamiento en todos los casos**.
- **Error encontrado y corregido:** con 6 equipos en 1080p la presentación se desbordaba 31 px (captura 61), y 45 px en 720p y 768p. Se compactaron márgenes, título y código, con un ajuste extra para pantallas de poca altura (capturas 62 y 63).
- Celular (preguntas): dos errores seguidos → cada aviso es un nodo nuevo con la animación `esc-sacudir`; el acierto muestra `esc-festejo` (capturado a mitad de la animación, escala 1,04).
- Celular (sala final): dos elecciones incorrectas (sacuden) y una correcta (crece); el paso pasa de 2 a 3 de 4 y el paso resuelto aparece con la misma animación.
- Movimiento reducido: todo elemento animado del celular y del panel queda alcanzado por la regla. En la presentación quedan afuera solo las transiciones de mostrar/ocultar QR, que son de `QrPanel` (compartido con `/emocion`).
- Sin errores en la consola.

### Decisiones y pendientes- Ver `DECISIONES.md` §F9.
- Abrir los PR en orden (F0 → F9); `gh` no está instalado en esta máquina.
## F10 · Rediseño y ajustes tras la prueba manual — ESTADO: en revisión

Rama `feat/escape-f10-rediseno`, sobre `feat/escape-f9-pulido`. Sale de la prueba manual de punta a punta del responsable (pedido del 17/12/2026).

### Tareas
- [x] Pedido de ilustraciones: `docs/escape-room/ilustraciones.md` (19 imágenes, un bloque de estilo común, nombres de archivo)
- [x] Íconos con `lucide-react` (`Icono.jsx`, `IconoItem`): sin emojis ni símbolos de texto en el juego; categorías de la sala final con nombre de ícono en `content.js` (`ITEMS[].icon`); medallas del podio como ícono de color (`medal()` devuelve `oro` / `plata` / `bronce`)
- [x] Panel: resumen arriba (Puntajes y Sala final entre los controles y las columnas)
- [x] Panel: evaluar no mueve la tarjeta ni le quita el foco (`stableOrder`, clave por pregunta, destello por cambio de clase)
- [x] Sala final sin la pista sobre los otros equipos ("Los otros equipos encontraron los demás ítems." eliminada; no queda otra mención en el celular)
- [x] Pantalla "¡Escaparon!" con tiempo, correctas al primer intento e intentos incorrectos (con el detalle preguntas / sala final), sin puesto ni puntos (`teamSummary`, `formatDuration`)
- [x] Proyector: "¡Escapó!" sin el puesto de salida (`teamProgress`); el panel lo conserva en la sección "Sala final"
- [x] Ilustraciones propias en SVG (`Ilustraciones.jsx`): 16 dibujos por opción (puertas, llaves, linternas, mapas), candado, palabra secreta y la puerta abierta de "¡Escaparon!"
- [x] Sala final: opciones en grilla 2 × 2 con ilustración, marca de elegida, descartadas en gris y tachadas; ítem encontrado y pasos resueltos con miniatura; candado y palabra con un solo dibujo junto a la pregunta (`illustrationPerOption`)
- [x] Pasada general de diseño: tokens (`--esc-*`: fuente del sistema, colores de texto y de estado, radios 6 / 8 / 12, una sola sombra), superficies blancas sólidas con borde fino (sin `backdrop-filter`), estados como etiquetas de esquinas suaves, cabecera compacta en el celular (desafío + equipo), pantallas del celular alineadas a la izquierda, podio y tarjetas del proyector con borde en lugar de brillo

### Controles (npm run verify)
C1 ✅ C2 ✅ (244 tests) C3 ✅ C4 ✅ C5 ✅ C6 ✅ C7 ✅

### Resultado de la prueba (2026-12-17)
Todo contra el **emulador local**. Partida con 3 equipos y 3 argumentos por evaluar cada uno.
- **Causa del salto, reproducida con el panel anterior:** al tocar "Aprobar" en la primera tarjeta, la tarjeta bajó al final de la columna (`P1, P2, P3` → `P2, P3, P1`) y el foco quedó en la página (`BODY`). La posición no cambió, pero lo que estaba bajo el cursor sí, y el siguiente Tab o Enter arrancaba desde arriba.
- **Con el arreglo:** mismo clic → la tarjeta queda en su lugar (`P1 Evaluada, P2, P3`), el botón en el mismo punto de la pantalla, el desplazamiento igual (878 px) y el foco en "Aprobar" (marcado como elegido).
- Orden nuevo del panel verificado (Puntajes → Sala final → columnas) e íconos visibles. Sin errores en la consola. Captura 64.
- **Pantalla de victoria:** partida con el equipo 1 escapado (2 preguntas con un error antes del acierto y 1 elección incorrecta en la sala final). El celular muestra "Tiempo 18 min 42 s", "Correctas al primer intento 5 de 7" e "Intentos incorrectos 3 (2 en las preguntas · 1 en la sala final)"; sin puesto ni puntos. El tiempo se ajustó en el emulador para una captura realista (el guion tarda ~1 s). Captura 65.
- **Sin pista:** el celular del equipo 2 en la sala final no menciona a otros equipos. Captura 66.
- **Pasada de diseño e ilustraciones:** sala final recorrida en el celular (puertas → error en la roja, que queda gris y tachada → azul → llaves → candado), galería con las 19 ilustraciones para revisar que ninguna opción se vea "más correcta", pantalla de victoria, presentación medida de nuevo (2 a 6 equipos, 1280×720 a 1920×1080: 0 px de desplazamiento en los 14 casos), panel y lista de partidas. Sin errores en la consola. Capturas 67–73.
- **Ajustes tras revisar la galería:** el mapa D (la respuesta correcta) usaba cuatro colores y llamaba más la atención: pasó a un solo color como los otros; la linterna D tenía menos detalle que las demás y se completó; la llave de plata se oscureció porque casi no se veía sobre el fondo.

### Verificación manual (para el humano)
1. Recorrer la sala final con 6 equipos (para ver las seis categorías): las ilustraciones se distinguen en el celular y ninguna opción parece la correcta por el dibujo.
2. Con un error en la sala final, la opción queda gris y tachada y el aviso se sacude.
3. Escapar: la pantalla muestra la puerta abierta, el tiempo, las correctas al primer intento y los intentos incorrectos; ni puesto ni puntos.
4. En el panel, evaluar varias tarjetas seguidas: nada salta y el foco queda en el botón.
5. En el proyector, las tarjetas dicen "¡Escapó!" sin puesto.

### Barajado (pedido del 17/12/2026)
- [x] Opciones de las preguntas (y del desempate) en un orden distinto para cada equipo, sorteado al iniciar y guardado en `shuffle`: recargar no lo cambia
- [x] Qué pieza de la sala final recibe cada equipo, sorteado al iniciar
- [x] Orden de las cuatro opciones de cada categoría de la sala final, sorteado por partida
- [x] Opciones que dependen de su lugar ("Todas las anteriores", "Ninguna de las anteriores", "Ambas") quedan fijas
- [x] Pregunta 1: "Todas las anteriores" pasa a "Todas las otras respuestas" (tiene sentido en cualquier lugar)
- [x] Panel, desempate y referencia: las letras se muestran como las ve cada equipo; la referencia muestra el texto de la respuesta y qué equipo recibe cada pieza

**Controles:** C1 ✅ C2 ✅ (262 tests; `barajar.js` 100 %) C3 ✅ C4 ✅ C5 ✅ C6 ✅ C7 ✅

**Prueba en el navegador (emulador):** partida de 3 equipos. En la pregunta 1, la respuesta correcta aparece como C, A y D según el equipo. El equipo 1 eligió su B (incorrecta) y su C (correcta); se guardaron las letras originales A y D, y al recargar el orden se mantuvo. El panel muestra "✗ B · ✓ C" y "Correcta: C" para ese equipo. Piezas sorteadas: equipo 1 → candado, 2 → puerta, 3 → llave (la referencia lo refleja). En la sala final, las puertas salieron en el orden sorteado (verde, azul, roja, gris). Sin errores en la consola. Captura 74.

**Importante para producción:** el banco que ya está en Firebase conserva "Todas las anteriores" en la pregunta 1 (cambiar el valor por defecto no toca el banco guardado). Hay que editarla en `/escape/preguntas` o usar "Restaurar preguntas originales" (esto último pisa cualquier otra edición). Mientras tanto, esa opción queda fija en su lugar y sigue teniendo sentido.

**Verificación manual:**
1. Iniciar una partida y abrir dos celulares: la misma pregunta muestra las opciones en otro orden.
2. Responder en uno y mirar su tarjeta en el panel: las letras coinciden con las del celular.
3. Llegar a la sala final: cada equipo recibe una pieza que no es necesariamente la de su número; la referencia del panel dice cuál.
4. Reiniciar e iniciar de nuevo: el sorteo cambia.
