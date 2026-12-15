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
