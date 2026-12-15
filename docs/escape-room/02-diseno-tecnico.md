# Desafío: Comunicación Efectiva · Diseño técnico

> Leer primero `01-spec-funcional.md`. Este documento define **cómo** construirlo dentro del repo existente sin romper las salas que ya funcionan.

## 1. Punto de partida (estado actual del repo)

- React 18 + Vite 5, `react-router-dom` v6, CSS plano, `qrcode.react`, Firebase Realtime Database y deploy en Netlify. No hay backend.
- Hub en `/`, con las salas `/emocion` y `/opinion`.
- `src/firebase.js` inicializa Firebase y exporta `db`. **La persistencia del juego usa ese mismo `db` y las mismas variables `VITE_FIREBASE_*`**: no se crea otro proyecto ni otra configuración.
- `src/components/QrPanel.jsx` arma el QR a partir de `window.location.origin`. Se reutiliza tal cual.
- Variables CSS en `src/App.css` (`--color-primary: #004CBA`, `--color-accent: #F08219`) y fondo institucional de UTE.
- `.env.example` ya declara `VITE_ADMIN_PIN`, que hoy no se usa: va a ser el PIN del facilitador.
- `index.html` ya tiene `lang="es"`.
- ⚠️ `CLAUDE.md` y `AGENTS.md` están desactualizados (describen `/` y `/submit`). Se actualizan en la Fase 6.

**Restricciones que se mantienen:** sin backend; sin framework de UI ni librería de animaciones; variables de entorno con `import.meta.env.VITE_*`; las otras salas no se tocan (salvo para sumar la tarjeta del Hub).

## 2. Rutas

| Ruta | Componente | Vista |
|---|---|---|
| `/escape` | `EscapePartidas` | Crear / listar partidas (PIN) |
| `/escape/preguntas` | `EscapePreguntas` | Banco de preguntas (PIN) |
| `/escape/jugar` | `EscapeIngresarCodigo` | Campo "Código de partida" (alternativa al QR) |
| `/escape/:codigo` | `EscapePresentacion` | Presentación + QR |
| `/escape/:codigo/jugar` | `EscapeJuego` | Cuestionario (celular) |
| `/escape/:codigo/facilitador` | `EscapeFacilitador` | Antesala + panel (PIN) |

- `:codigo` se normaliza a mayúsculas.
- `/escape/jugar` y `/escape/preguntas` se declaran **antes** que `/escape/:codigo`. Además, ningún código puede coincidir con esas palabras, porque los códigos tienen 4 caracteres sin vocales (§4.3).
- Las vistas con código usan `usePartida(codigo)` → `{ estado: "cargando" | "no-disponible" | "ok", datos }`. Así "vencida", "eliminada" e "inexistente" se resuelven en un solo lugar.

## 3. Archivos nuevos

```
src/escape/
  content.js          ← copiar de docs/escape-room/content.js
  scoring.js          ← puro: puntaje por pregunta, total, ranking, desempate, estado de etapas
  scoring.test.js
  gameCode.js         ← puro: generar y normalizar códigos de partida
  expiry.js           ← puro: isExpired(createdAt, now), expiresAt(createdAt)
  *.test.js           ← tests de gameCode, expiry y content
  escapeDb.js         ← acceso a Firebase de esta sala; importa `db` de src/firebase.js
  usePartida.js       ← onValue sobre escape/games/{codigo} + estado no-disponible
  useServerNow.js     ← "ahora" corregido con .info/serverTimeOffset, tick cada 250 ms
  useTeamDevice.js    ← deviceId + equipo POR PARTIDA en localStorage (con try/catch)
  useAdminPin.js      ← PIN aprobado en sessionStorage
src/pages/escape/
  EscapePartidas.jsx / .css
  EscapePreguntas.jsx / .css        ← lista + formulario + vista previa
  EscapeIngresarCodigo.jsx
  EscapePresentacion.jsx / .css
  EscapeJuego.jsx / .css
  EscapeFacilitador.jsx / .css      ← incluye la antesala (AntesalaConfig)
src/components/escape/
  PreguntaCard.jsx       ← situación + pregunta + opciones (celular, desempate y vista previa del editor)
  PreguntaForm.jsx       ← formulario del editor, valida con validateChallenge()
  ArgumentoForm.jsx
  Temporizador.jsx       ← recibe { desde, segundos, ahora }; normal / últimos 15 s / agotado
  SalaFinal.jsx          ← ítem encontrado + paso actual + pasos resueltos
  AvanceEquipo.jsx       ← tarjeta de la presentación
  PreguntaRevision.jsx   ← tarjeta de una pregunta de un equipo, en el panel
database.rules.json      ← (raíz del repo) reglas de RTDB versionadas (§4.2)
```

## 4. Modelo de datos (Firebase RTDB, mismo proyecto)

```
escape/
  bank/                               ← banco general de preguntas: NO vence
    seededAt: <serverTs>              ← existe si ya se sembró con DEFAULT_*
    challenges/{challengeId}/         ← id generado con push()
      order: number                   ← para ordenar (ver §4.5)
      scenario: "texto" | null
      question: "texto"
      options/ { A, B, C, D }
      correct: ["B", "D"]             ← lista, al menos 1
      officialArgument: "texto" | null
      updatedAt: <serverTs>
    tiebreaker/ { scenario, question, options, correct, officialArgument, updatedAt }
  index/{codigo}/                     ← siempre legible; para listar y limpiar
    name, createdAt: <serverTs>, status
  games/{codigo}/                     ← las reglas lo BLOQUEAN a los 7 días de createdAt
    meta/ { name, createdAt: <serverTs> }
    config/                           ← editable solo en la antesala
      teamCount: 2..6
      teamNames/ { team1: "Los Escuchas", … }   ← opcional; por defecto "Equipo N"
    challenges/                       ← COPIA del banco, tomada en startGame (un array ordenado)
      [ { id, scenario, question, options, correct, officialArgument }, … ]
    tiebreaker/ { … }                 ← copia del desempate
    session/
      status: "lobby" | "playing" | "finished"
      startedAt, endedAt: <serverTs>
      showPodium: boolean
      tiebreak/ { active, teamIds: [...], winnerId }
    teams/{teamId}/
      deviceId, online: boolean
      currentIndex: 0..M              ← 0..M-1 = pregunta, M = sala final (M = challenges.length)
      finishedAt: <serverTs|null>     ← escapó
    progress/{teamId}/{challengeId}/  ← lo escribe SOLO el celular del equipo
      shownAt: <serverTs>             ← inicio de la etapa de respuesta (se escribe una vez)
      attempts/{pushId}/ { option, correct, ts }
      correctAt: <serverTs|null>      ← inicio de la etapa de argumento
      argument: "texto" | null
      argumentAt: <serverTs|null>
    reviews/{teamId}/{challengeId}/   ← lo escribe SOLO el facilitador
      argumentOk: true | false | null
      timeoutWaived: boolean
    adjustments/{teamId}/{pushId}/ { points, reason, ts }
    finalRoom/{teamId}/attempts/{pushId}/ { itemId, option, correct, ts }
    tiebreakAnswers/{teamId}/ { option, correct, ts }
```

### Decisiones de modelado (y por qué)

- **Los tiempos se guardan como marcas, no como duraciones.** Con `shownAt`, `correctAt` y `argumentAt` se puede calcular todo: el temporizador del celular, el tiempo que ve el facilitador y la penalización. Una duración guardada se perdería al recargar la página. Una marca, en cambio, permite reanudar desde donde estaba.
- **Todas las marcas usan `serverTimestamp()`.** Los relojes de los celulares no coinciden entre sí, y un minuto es poco margen. `useServerNow` corrige el reloj local con `.info/serverTimeOffset`, así el temporizador del celular y el del panel muestran lo mismo.
- **Escrituras de una sola vez:** `shownAt`, `correctAt` y el par `argument`/`argumentAt` se escriben con `runTransaction`, que no hace nada si ya existe un valor. Eso evita que recargar la página reinicie el temporizador, y que un doble toque duplique el acierto o el argumento.
- **Cada nodo tiene un solo autor.** El celular escribe en `progress` y `finalRoom`; el facilitador, en `reviews` y `adjustments`. Así no se pisan entre ellos ni hacen falta transacciones cruzadas.
- **El puntaje no se guarda: se deriva** (§4.5). Cambiar una evaluación, anular una penalización o ajustar `CONFIG.points` recalcula todo, sin migrar datos.
- **El equipo de cada celular** se guarda en `localStorage` con la clave `escape:{codigo}:equipo`, una por partida.
- **"Reiniciar partida"** es un `update` multipath que pone en `null` `challenges`, `tiebreaker`, `session`, `teams`, `progress`, `reviews`, `adjustments`, `finalRoom` y `tiebreakAnswers`, y conserva `meta` y `config`. Como `createdAt` no cambia, reiniciar no extiende el vencimiento.
- **"Eliminar partida"** es un `update` multipath que pone en `null` `games/{codigo}` e `index/{codigo}`.

- **Las preguntas se copian a la partida al iniciar** (`challenges`), en lugar de leerse del banco en vivo. Si se leyeran del banco, un docente que corrige una pregunta mientras otro taller está jugando le cambiaría el texto o la correcta a mitad de la partida, y hasta podría alterar puntajes ya calculados. La copia hace que cada partida sea **inmutable una vez iniciada**, y además se borra a los 7 días junto con la partida. Copiar 20 preguntas pesa unos pocos KB.
- **`progress` se indexa por el `id` de la pregunta, no por su posición.** El `id` sale de la copia, así que el avance y las evaluaciones nunca se confunden aunque el banco cambie de orden después.

### 4.1 Por qué `index` y `games` están separados

Las reglas bloquean la lectura de una partida vencida. Si la lista y la limpieza leyeran `games/`, no podrían ver justamente las partidas que tienen que borrar. Por eso `index` guarda solo nombre, fecha y estado, se puede leer siempre, y es lo que usan la lista y la limpieza.

### 4.2 Vencimiento a los 7 días (sin backend)

Realtime Database no tiene TTL nativo, así que el vencimiento se resuelve en dos capas:

**Capa 1: bloqueo inmediato con reglas.** Las reglas tienen acceso a `now` (la hora del servidor), así que una partida vencida deja de poder leerse o escribirse en el instante en que vence.

**Capa 2: borrado diferido.** Cada vez que se abre `/escape`, la app lee `escape/index` y borra en un solo `update` multipath todas las partidas con `createdAt + 7 días < ahora`.

> ⚠️ **Límite de la capa 2:** si nadie abre `/escape` durante un tiempo, los datos vencidos quedan guardados pero **bloqueados e inaccesibles** hasta la próxima vez. **Opción B (decisión del cliente):** una Netlify Scheduled Function diaria que use `firebase-admin` con una cuenta de servicio y haga la misma limpieza. Es un backend mínimo. La lógica que decide qué está vencido vive en `expiry.js`, así las dos opciones la comparten.

**Reglas (`database.rules.json`).** Son **obligatorias**, porque sin ellas no hay bloqueo. Además **conservan el acceso actual a `words/` y `feedback/`**: si se publicaran sin incluirlos, `/emocion` y `/opinion` dejarían de funcionar.

```json
{
  "rules": {
    "words":    { ".read": true, ".write": true },
    "feedback": { ".read": true, ".write": true },
    "escape": {
      "bank": { ".read": true, ".write": true },
      "index": {
        ".read": true,
        "$codigo": {
          ".write": "(!data.exists() && newData.child('createdAt').val() === now) || !newData.exists()"
        }
      },
      "games": {
        "$codigo": {
          ".read": "data.child('meta/createdAt').val() + 604800000 > now",
          ".write": "(!data.exists() && newData.child('meta/createdAt').val() === now) || (data.exists() && data.child('meta/createdAt').val() + 604800000 > now) || !newData.exists()"
        }
      }
    }
  }
}
```

- `604800000` son 7 días en milisegundos. Tiene que coincidir con `CONFIG.gameTtlDays`, y hay un test que compara el número del JSON con la config.
- Exigir `=== now` al crear obliga a usar `serverTimestamp()`. Así nadie puede poner una fecha futura para extender la vida de una partida.
- Borrar siempre está permitido, porque lo necesitan "Eliminar" y la limpieza.
- `bank` no tiene vencimiento: es contenido del taller, no datos de los participantes.
- Sin autenticación, estas reglas **no protegen** contra alguien malicioso. Lo que garantizan es el vencimiento (ver §7).
- **Antes de publicarlas**, hay que compararlas con las reglas que están hoy en la consola (las de modo de prueba suelen tener una fecha de expiración propia) y probarlas en el *Rules Playground*. Publicarlas le corresponde al responsable del proyecto Firebase: el agente solo deja el archivo y las instrucciones en el README.

### 4.3 Código de partida

- 4 caracteres del alfabeto `23456789BCDFGHJKMNPQRSTVWXYZ`: sin 0/O, sin 1/I/L y sin vocales. Son 28⁴ ≈ 614 000 combinaciones.
- Se crea con `runTransaction` sobre `escape/index/{codigo}`: si el código ya existe, se descarta y se genera otro (hasta 5 intentos). Después se escriben `games/{codigo}/meta` y `config.teamCount = CONFIG.teams.default`.
- `gameCode.js` exporta `generateCode(random = Math.random)`, que recibe el generador como parámetro para poder testearlo, y `normalizeCode(input)`.

### 4.4 Banco de preguntas

- **Siembra:** al abrir `/escape/preguntas` o al crear una partida, si `bank/seededAt` no existe, se escriben `DEFAULT_CHALLENGES` y `DEFAULT_TIEBREAKER` con una transacción sobre `bank/seededAt`, para que dos facilitadores no siembren dos veces.
- **Restaurar:** un `set` de `bank` con las preguntas por defecto (después de confirmar).
- **Validación:** `validateChallenge()` de `content.js`, la misma para el formulario y para los tests.
- **Concurrencia:** se guarda con `update` sobre `bank/challenges/{id}`. Si dos personas editan la misma pregunta a la vez, queda la última que guardó (aceptado, spec §8.9). El formulario, al abrirse, toma una copia local, así que los cambios ajenos no se meten mientras alguien está escribiendo.
- **Límites:** 1 a 20 preguntas (`CONFIG.editor`), controlados en la UI.

### 4.5 Orden de las preguntas

Cada pregunta tiene un `order` numérico. "Subir" y "Bajar" **intercambian** el `order` con la vecina en un solo `update` multipath (dos campos). Agregar usa `max(order) + 1`. Así un cambio de orden toca solo dos nodos y no hay que reescribir la lista. La copia de la partida es un array ya ordenado.

### 4.6 Presencia ("Conectado")

Se usa `.info/connected`: al conectarse, el celular hace `set(teams/{id}/online, true)` y registra `onDisconnect().set(false)`.

### 4.7 Puntaje (`scoring.js`, funciones puras)

```js
// Penalización de tiempo de UNA pregunta (una sola vez, aunque se venzan las dos etapas)
// Usar `!= null` y no `q.shownAt &&`: un timestamp 0 (típico en tests) es falsy en JS.
isLate(q, now, time) =
     (q.shownAt != null && ((q.correctAt ?? now) - q.shownAt) > time.answerSeconds * 1000)
  || (q.correctAt != null && ((q.argumentAt ?? now) - q.correctAt) > time.argumentSeconds * 1000)

questionPoints(q, review, now, { points, time }) = q ? (
    (q.correctAt ? points.correct : 0)                       // +4
  + count(q.attempts, a => !a.correct) * points.wrong        // −3 por error
  + (review?.argumentOk ? points.argument : 0)               // +6
  + (isLate(q, now, time) && !review?.timeoutWaived ? points.timeout : 0)  // −3 una vez
) : 0

computeScore({ questions, reviews, adjustments, finalRoom, now }) → {
  total, byQuestion: { d1: n, … },
  subtotals: { aciertos, argumentos, errores, tiempo, salaFinal, ajustes }
}
// salaFinal = intentos incorrectos en finalRoom × points.wrongItem

stageOf(q) → "sin-mostrar" | "respondiendo" | "argumentando" | "completa"
finalRoomStep(teamCount, finalRoomAttempts) → { stepIndex, solvedItemIds, escaped }
ranking(teams, scores) → [{ teamId, escaped, total }]   // escapados primero, por total desc; después el resto
leaders(ranking) → teamIds empatados en el primer puesto ENTRE LOS ESCAPADOS
tiebreakWinner(tiebreakAnswers, teamIds) → primer teamId correcto (por ts)
```

`now` es un parámetro, no `Date.now()` adentro de la función: así el puntaje se puede testear y la penalización de tiempo aparece en vivo mientras corre el reloj, en el panel y en el celular. En una pregunta en curso, `isLate` usa `now` como extremo, así que el −3 aparece en el momento exacto en que el temporizador llega a 0.

## 5. Funciones de `escapeDb.js`

Todas reciben `codigo` como primer parámetro (en la tabla se omite).

| Función | Qué hace |
|---|---|
| `createGame(name)` | Genera el código, reserva el índice con una transacción y escribe `meta` y `config`. Devuelve el código. |
| `listGames(cb)` / `sweepExpiredGames()` | Escucha `escape/index` y borra las partidas vencidas (§4.2). |
| `deleteGame()` / `resetGame()` | Ver §4. |
| `listenGame(cb, onError)` | `onValue` sobre `escape/games/{codigo}`. Un `PERMISSION_DENIED` o un snapshot vacío se marcan como "no-disponible". Devuelve el `unsubscribe`. |
| `setTeamCount(n)` / `setTeamName(teamId, name)` | Solo en "lobby". `setTeamCount` valida `min ≤ n ≤ max` y que ningún equipo con un número mayor a `n` tenga `deviceId`. |
| `releaseTeam(teamId)` | Borra `teams/{teamId}`; el celular de ese equipo vuelve a "elegir-equipo". |
| `claimTeam(teamId, deviceId)` | Escribe `deviceId` y la presencia; pone `currentIndex: 0` solo si el equipo no existía. |
| `markShown(teamId, challengeId)` | Transacción: escribe `shownAt` solo si está vacío. Se llama al mostrar la pregunta. |
| `submitAttempt(teamId, challengeId, option, correct)` | Hace `push` del intento. Si es correcto, escribe `correctAt` con una transacción (solo si está vacío). |
| `submitArgument(teamId, challengeId, text)` | Transacción: escribe `argument` y `argumentAt` solo si `argument` está vacío. |
| `advance(teamId, nextIndex)` | Idempotente: solo escribe si `currentIndex < nextIndex`. |
| `submitItemChoice(teamId, itemId, option, correct)` | Hace `push` en `finalRoom`. Si la elección es correcta y es la última categoría, escribe `finishedAt` (solo si está vacío). |
| `setReview(teamId, challengeId, partial)` | `update` de `reviews/…` (`argumentOk`, `timeoutWaived`). |
| `addAdjustment(teamId, points, reason)` | `push` en `adjustments`. |
| `ensureBankSeeded()` | Siembra con transacción si hace falta (§4.4). |
| `listenBank(cb)` | `onValue` sobre `escape/bank`; devuelve las preguntas ordenadas por `order`. |
| `saveChallenge(id \| null, data)` / `deleteChallenge(id)` / `moveChallenge(id, "arriba" \| "abajo")` / `saveTiebreaker(data)` / `restoreDefaultBank()` | Edición del banco. `data.updatedAt = serverTimestamp()`. |
| `startGame()` | Lee el banco **una vez** (`get`) y, en un solo `update` multipath, escribe `challenges` (array ordenado, sin `order` ni `updatedAt`), `tiebreaker`, `session.status = "playing"` y `startedAt`. Si el banco está vacío o es inválido, no inicia y muestra un error. |
| `endGame()`, `setShowPodium()`, `launchTiebreak()`, `submitTiebreak()`, `setTiebreakWinner()` | Control de la sesión. `startGame` y `endGame` copian `status` a `index`. |

La corrección se calcula en el cliente: para las preguntas, con `isCorrectOption(challenge, option)` sobre la **copia** de la partida; para los ítems, con `content.js` (ver §7).

## 6. Estado de cada vista (derivado, nunca guardado aparte)

**EscapeJuego (celular)**, como máquina de estados:

```
sin equipo, o mi equipo no está en getTeams(config),
  o teams/{miEquipo}.deviceId ≠ mi deviceId      → "elegir-equipo"
session.status === "lobby"                        → "esperando"
tiebreak.active && estoy empatado && no respondí  → "desempate"
teams/{yo}.finishedAt                             → "escapamos"
currentIndex 0..M-1, según stageOf(progress[yo][challenges[i].id]):
  "sin-mostrar"  → llamar markShown y mostrar   → "respondiendo"
  "respondiendo"                                  → "respondiendo"  (Temporizador desde shownAt, 60 s)
  "argumentando"                                  → "argumentando"  (Temporizador desde correctAt, 240 s)
  "completa"                                      → "argumento-enviado" ("Siguiente pregunta")
currentIndex === M                                → "sala-final" (paso = finalRoomStep(...))
session.status === "finished" y sin escapar       → "fin" (sin puntajes)
```

Como todo sale de Firebase, recargar en cualquier momento deja al equipo exactamente donde estaba, con el temporizador en el mismo punto.

**EscapePresentacion**: lee `config`, `teams`, `session`, y `stageOf()` / `finalRoomStep()` para mostrar el estado de cada equipo. **Nunca** lee si un intento fue correcto, ni argumentos, ni puntajes, salvo en el podio cuando `session.showPodium` está activo.

**EscapeFacilitador**:
- Si `session.status` está vacío o es "lobby", muestra la antesala (`AntesalaConfig`). Si no, muestra el panel.
- El PIN se compara con `import.meta.env.VITE_ADMIN_PIN` y la aprobación se guarda en `sessionStorage`. Si la variable está vacía, el panel queda abierto con un aviso visible.
- Las tarjetas `PreguntaRevision` se ordenan así: primero "por evaluar"; después las que están en curso, por la más reciente; al final, las evaluadas. Una tarjeta que cambia de estado se destaca brevemente con una animación CSS.

## 7. Seguridad: lo que sí y lo que no

- Las respuestas correctas y los ítems viajan en el bundle. Se acepta: es un taller presencial con facilitador.
- Las reglas de RTDB (§4.2) son obligatorias por el vencimiento. Validar tipos y largos es un extra opcional.
- Sin autenticación, cualquiera que conozca un código puede entrar a la partida, y alguien técnico podría borrar partidas. Se acepta. Si hiciera falta más, el siguiente paso sería Firebase Anonymous Auth con reglas por `auth.uid`, pero queda fuera de alcance.
- `localStorage` y `sessionStorage` siempre dentro de `try/catch`.

## 8. Idioma: interfaz estrictamente en español

- **Todo** texto visible va en español: títulos de pestaña (`document.title`), `alt`, `aria-label`, `placeholder`, estados vacíos, errores y confirmaciones. Están prohibidos términos como "Dashboard", "Score", "Reset", "Loading", "OK", "Submit", "Timer" o "Escape Room".
- Glosario: panel del facilitador · antesala · puntaje · temporizador · tiempo agotado · reiniciar · cargando… · responder · enviar argumento · siguiente pregunta · sala final · ítem encontrado · paso · escaparon · desempate · podio · representante · ajustar puntos · por evaluar / evaluada · aprobar / no aprobar · anular penalización.
- Voseo, como el resto de la app ("Elegí"). Al equipo como grupo se le habla en plural ("Expliquen", "Vuelvan a intentarlo").
- No usar los mensajes de validación nativos del navegador: la validación va en React, con mensajes propios.
- Los errores de Firebase nunca se muestran tal cual. En pantalla: "No pudimos guardar. Revisá la conexión e intentá de nuevo."; el detalle va a la consola.
- Los nombres de rutas, archivos y código pueden quedar en inglés.

## 9. UI / estilo

- **Celular:** mobile first. Opciones como botones grandes (al menos 56 px de alto) en una columna. El temporizador queda fijo arriba, con su etiqueta ("Tiempo para responder" / "Tiempo para argumentar"), y cambia de color en los últimos 15 s y al agotarse. En la sala final, el ítem encontrado queda fijo arriba y las opciones se muestran como tarjetas con emoji, nombre y detalle.
- **Presentación:** grilla que se adapta de 2 a 6 equipos (2 → 2 columnas, 3 → 3, 4 → 2×2, 5–6 → 3×2), legible a 5 m.
- **Panel:** pensado para notebook. Una columna por equipo desde 1200 px, con desplazamiento horizontal si hay más de 3 equipos, y filtro por equipo en pantallas más chicas.
- Paleta UTE y lenguaje visual de `FeedbackForm`. Animaciones solo con CSS.
- Tarjeta en el Hub: `emoji: '🔐'`, título "Desafío: Comunicación Efectiva", descripción "Trivia por equipos con sala de escape final.", path `/escape`.

## 10. Tests de dominio requeridos

> El **orden de construcción**, las features y los controles de calidad están en `04-plan-desarrollo.md`. Esta sección solo lista los tests que exige la feature F1 (y sus sucesoras), para que el plan los pueda citar.

1. **Base:** mover `content.js` a `src/escape/`. Las vistas nunca importan `DEFAULT_CHALLENGES`: las preguntas salen de la copia de la partida o del banco. Crear `scoring.js`, `gameCode.js` y `expiry.js` con tests (sumar `vitest` como devDependency y el script `"test": "vitest run"`). Los tests tienen que cubrir:
   - `questionPoints`: acierto al primer intento (+4); dos errores y acierto (+4 −6); argumento aprobado (+6); vencimiento solo en la respuesta, solo en el argumento y en ambas (−3 **una** vez); penalización anulada; pregunta en curso que se vence a medida que avanza `now`;
   - `computeScore`: con ajustes y errores en la sala final;
   - `finalRoomStep` con 2 y con 6 equipos;
   - `ranking`: los escapados primero; `leaders` cuenta solo a los escapados; `tiebreakWinner`;
   - `generateCode`, `normalizeCode`, `isExpired`;
   - `isCorrectOption` con una y con varias correctas; `validateChallenge` (cada error y el aviso de 4 correctas); las preguntas por defecto pasan la validación;
   - contenido: `ITEMS.length >= CONFIG.teams.max`; cada ítem tiene 4 opciones y su `correct` existe; cada pregunta por defecto tiene sus `correct` entre sus opciones; `itemForTeam` devuelve categorías distintas para cada equipo; el número de `database.rules.json` es igual a `gameTtlDays`.

## 11. Definición de terminado

- Se cumplen todos los criterios de aceptación de `01-spec-funcional.md` §7.
- `npm run build` y `npm test` pasan.
- **Temporizadores:** con `CONFIG.time` reducido temporalmente (por ejemplo, 10 s y 20 s), verificar que el −3 aparece al vencer cada etapa, que no se aplica dos veces en la misma pregunta, que se puede seguir fuera de tiempo, que recargar no reinicia el temporizador y que la anulación funciona.
- **Antesala:** pasar de 3 a 5 equipos y renombrar uno (se ve al instante en la presentación y en el celular); intentar bajar a 2 con el Equipo 3 conectado (se bloquea); desconectarlo; bajar; iniciar (la configuración queda bloqueada).
- **Partida completa** con 3 pestañas de celular + presentación + panel: errores y aciertos, argumentos aprobados y no aprobados, un ajuste, recarga a mitad de una etapa, sala final resuelta compartiendo ítems entre equipos (con al menos una elección incorrecta), desempate forzado entre equipos que escaparon, y podio que incluya un equipo que no escapó.
- **Banco y copia:** agregar una pregunta con B y D correctas, moverla al principio, iniciar una partida (aparece primera y vale tanto B como D), editarla con la partida en juego (la partida no cambia), quitarla y crear otra partida (ya no está). "Restaurar preguntas originales" vuelve a las 7 del docx.
- **Dos partidas en paralelo:** nada se mezcla, y reiniciar una no afecta a la otra.
- **Vencimiento:** con un `createdAt` viejo (en el emulador o bajando `gameTtlDays` y las reglas), la partida no abre, no aparece en la lista y se borra.
- Una búsqueda (`grep`) en el JSX no encuentra textos visibles en inglés.
- `/emocion` y `/opinion` funcionan igual que antes, también con las reglas nuevas publicadas.
