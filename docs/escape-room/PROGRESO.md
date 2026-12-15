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
