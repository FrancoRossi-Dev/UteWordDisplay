# Desafío: Comunicación Efectiva · Decisiones

Decisiones de producto y de implementación tomadas durante el desarrollo, y contradicciones encontradas entre los documentos. Cada entrada dice en qué feature surgió.

## F0 · Base de calidad

1. **Ubicación de los documentos.** Los documentos llegaron en `.claude/v2/`, que está en `.gitignore`. Se copiaron a `docs/escape-room/` (la ruta que usan los documentos y el control C6) para que queden versionados. Los duplicados (`*_1.md`, el `.zip` y la carpeta `escape-room-docs/`) eran idénticos y no se copiaron.
2. **Rama de integración.** Se creó `feature/escape-room` desde `main`, como dice el plan. La rama `v2_escapeRoom` (idéntica a `main`) no se usa.
3. **Tests de contenido adelantados a F0.** El umbral de cobertura C3 (90 % de líneas y ramas en `src/escape/*.js`) aplica desde F0, y `content.js` tiene ramas de validación que el test de humo no recorre. Por eso los tests de contenido de 02 §10 (`validateChallenge`, `isCorrectOption`, `itemsForGame`, `itemForTeam`, `ITEMS`) se escribieron en F0. El test que compara `database.rules.json` con `gameTtlDays` queda para F3, cuando exista el archivo.
4. **Límites por fase de C6.** `check-scope.mjs` controla por nombre de archivo. Las restricciones que dependen del contenido o de la fase (`App.jsx` solo rutas, `Hub.jsx` solo la tarjeta, `README.md` desde F3, `CLAUDE.md` y `AGENTS.md` solo en F9) se controlan en la revisión del PR, no en el script.
5. **C6 cuenta también lo no commiteado.** Compara contra `merge-base main HEAD` e incluye cambios sin commitear y archivos nuevos sin seguimiento, para detectar problemas antes del commit.
6. **Cobertura sin archivos.** El reporte de cobertura es solo de texto: generar la carpeta `coverage/` la haría aparecer como fuera de alcance en C6, y `.gitignore` no está en la lista permitida.
7. **`vitest.config.js` aparte.** Se usa un archivo propio en lugar de tocar `vite.config.js`.
8. **Excepciones dentro de JSX.** Un `// es-ok` al final de una línea de texto JSX se mostraría en pantalla. Por eso, además de `// es-ok`, se acepta `{/* es-ok */}` (lo mismo para `arch-ok`).
9. **Alcance del lint.** ESLint se aplica a `src/escape/`, `src/pages/escape/`, `src/components/escape/` y `scripts/check-*.mjs`. `react-refresh/only-export-components` queda como advertencia (es lo habitual), y las dos reglas de `react-hooks` como error.
10. **C5 se basa en expresiones regulares.** No hay dependencias permitidas para parsear JSX. El script toma el texto entre etiquetas (sin expresiones `{…}`) y los literales de `aria-label`, `alt`, `title` y `placeholder`. Los textos dentro de expresiones (`{cond ? 'Loading' : …}`) no se detectan: los cubre la revisión visual de F9.

## F1 · Dominio puro

1. **Rama apilada.** F0 todavía no está mergeada en `feature/escape-room`, así que `feat/escape-f1-dominio` sale de `feat/escape-f0-base`. Su PR va hacia `feature/escape-room` después de mergear F0 (hasta entonces, el diff incluye los commits de F0).
2. **Formato de los datos.** Las funciones aceptan los nodos tal como llegan de Firebase: intentos y ajustes como `{ pushId: valor }` (también sirven arrays). `computeScore` recibe los nodos de **un** equipo: `progress/{teamId}`, `reviews/{teamId}`, `adjustments/{teamId}` y `finalRoom/{teamId}`.
3. **`finalRoomStep` devuelve dos campos extra:** `currentItemId` (la categoría del paso actual, o `null` al escapar) y `triedOptions` (las opciones ya descartadas en ese paso, para deshabilitarlas en el celular). Los aciertos se cuentan en orden: un acierto en una categoría posterior a la actual no avanza.
4. **`escapeOrder(teams)`** (orden de salida por `finishedAt` del servidor) se agregó en F1 por ser lógica pura. Lo usan F7 (puesto de salida) y `ranking`.
5. **Desempate en el orden del ranking.** A igual puntaje entre escapados, `ranking` pone primero al que salió antes, pero `leaders` los sigue marcando como empatados: el ganador lo define el desempate (spec §3). Entre los que no escaparon, el orden a igual puntaje es por número de equipo.
6. **Partida sin `createdAt` = vencida.** `isExpired` la trata como vencida, igual que las reglas (que no pueden sumar a `null`), así la limpieza borra entradas rotas del índice.
7. **`isValidCode`** se agregó en `gameCode.js` para el campo "Código de partida" (F3): `normalizeCode` solo pasa a mayúsculas y quita espacios y guiones, y la validación se hace aparte.
8. **Sin `-0`.** `0 × −3` en JS da `-0`, que podría mostrarse como "-0" en el panel. `scoring.js` multiplica con un helper que devuelve `0`.

## F2 · Banco de preguntas

1. **`validateChallenge` devuelve `byField`.** La spec pide los errores junto a cada campo, y la función solo daba una lista. Se agregó `byField` (campos: `question`, `scenario`, `options.A`…`options.D`, `options` para repetidas, `correct`, `officialArgument`) sin cambiar `errors` ni `warnings`. **Desde F2, la copia viva es `src/escape/content.js`**: `docs/escape-room/content.js` queda como el original entregado.
2. **Ids de las preguntas originales.** Al sembrar y al restaurar, las 7 originales usan su id (`d1`…`d7`) como clave, en lugar de `push()`. Así la siembra es determinística y restaurar siempre deja el mismo banco. Las preguntas nuevas usan `push()`.
3. **Siembra con transacción sobre todo `escape/bank`** (no solo sobre `seededAt`). Así no puede quedar un banco a medias (`seededAt` escrito pero sin preguntas) si falla la segunda escritura. No siembra si ya hay preguntas, aunque falte `seededAt`.
4. **Firmas de `escapeDb.js`.** `saveChallenge(id, data, { order })` recibe el `order` al crear (lo calcula la vista con `nextOrder`), y `moveChallenge(lista, id, dirección)` recibe la lista que ya tiene la vista. Así no hace falta leer el banco antes de escribir.
5. **`order` repetido.** Si dos personas agregan a la vez, dos preguntas pueden quedar con el mismo `order`. La lista desempata por id, y "Subir"/"Bajar" entre dos empatadas mueve solo una (±0,5).
6. **Diálogo de confirmación propio** (`Confirmar.jsx`) en lugar de `window.confirm`, porque los botones del navegador pueden aparecer en inglés ("OK"/"Cancel"). Se puede cerrar con Esc y arranca con el foco en "Cancelar".
7. **Lint de componentes.** Sin `eslint-plugin-react` (no está en la lista permitida), `no-unused-vars` no ve el uso en JSX. Se ignoran los nombres que empiezan con mayúscula, como en la plantilla oficial de Vite.
8. **Sin link a "Partidas" todavía.** La ruta `/escape` llega en F3. Hasta entonces, el editor se abre directamente por URL.
9. **PIN.** `PinGate` + `useAdminPin` (sessionStorage `escape:pin-ok`, con try/catch). Si `VITE_ADMIN_PIN` está vacía, la pantalla queda abierta con un aviso visible.
10. **Validación en el formulario.** Los errores aparecen después del primer intento de "Guardar" y desde ahí se actualizan en vivo. No se usa `maxLength` en los campos (cortaría el texto sin avisar): hay contadores visibles y el error dice el máximo.
11. **`PreguntaCard` pensada para F5.** Recibe `seleccionada`, `descartadas` (tachadas y deshabilitadas) y `onElegir`, así el celular y el desempate la reutilizan sin cambios.
12. **Firebase no guarda `null`.** Un campo vacío (situación o argumento de referencia) se escribe como `null` y en la base directamente no existe: al leerlo vuelve `undefined`. Todo el código de lectura usa `?? ''` o comprobaciones por verdad, así que da lo mismo. Verificado contra Firebase.
13. **Regla mínima para F2.** Para probar el banco antes de F3 se publicó en la consola solo `escape/bank` (lectura y escritura), además de `words` y `feedback` sin cambios. F3 la reemplaza por el `database.rules.json` completo.
14. **Barra lateral de navegación (pedido del cliente, no estaba en la spec).** `EscapeLayout` envuelve las pantallas del facilitador (Partidas, Preguntas y, desde F4, el panel) con una barra con "Partidas", "Preguntas" y "Volver al inicio". En pantallas de menos de 760 px pasa a ser una franja arriba. **No** se usa en la presentación (proyector) ni en el celular, que siguen sin navegación como pide la spec. "Partidas" aparece como "pronto" (sin link) hasta que F3 cree la ruta `/escape`; F3 la habilita cambiando `disponible` a `true`.
15. **Unidad de Windows en mayúscula.** Según la terminal, la carpeta llega como `c:\…` o `C:\…`. Eso duplicaba los archivos en la cobertura (C3 fallaba con 50 %) y rompía el servidor de desarrollo (`__DEFINES__ is not defined`). `vitest.config.js` normaliza la raíz a mayúscula. Para el servidor de desarrollo, si aparece ese error, arrancarlo con la raíz explícita: `npx vite C:/code/comoMeSientoHoy`.

## F3 · Partidas y vencimiento

1. **Reglas de `games`: `createdAt` inmutable.** La regla del diseño (02 §4.2) permitía escribir en una partida vigente sin condiciones, así que cualquiera podía cambiar `meta/createdAt` a una fecha futura y extender su vida, justo lo que la spec quiere evitar. La regla exige que `meta/createdAt` no cambie. Cubierto por `test:rules`.
2. **Reglas de `index`: se permite actualizar.** La regla del diseño solo permitía crear y borrar, pero F4 necesita copiar `status` al índice (02 §5, `startGame`/`endGame`). Se permite actualizar mientras la partida está vigente y sin cambiar `createdAt`.
3. **Emulador para probar las reglas.** Se agregaron `firebase-tools` y `@firebase/rules-unit-testing` (permitidas en F3 si se usa el emulador). `@firebase/rules-unit-testing` va en la **3.x**, la versión compatible con `firebase` 10: la última pide `firebase` 13 y no se actualiza una dependencia de producción. Los tests corren con `npm run test:rules` (necesita Java) y **no** forman parte de `npm run verify`, para no exigir Java en cada feature. El proyecto del emulador es `demo-escape` (no existe: nunca toca el proyecto real). `scripts/test-rules.mjs` borra los `*-debug.log` que deja el emulador.
4. **Transacción + `serverTimestamp()`.** Se verificó en el SDK (y en el emulador) que una transacción envía el marcador de hora del servidor sin resolver, así que la reserva del código cumple la regla `createdAt === now`.
5. **Código ocupado por una partida vencida sin limpiar.** La transacción lo trata como ocupado y prueba otro (más estricto que "no repetir una vigente"). Si el índice estaba libre pero quedaba la partida vencida, las reglas rechazan la escritura: se libera el índice y se prueba otro código.
6. **`useServerNow` adelantado de F5.** La lista necesita la hora del servidor para ocultar y borrar las vencidas, y C7 no permite `Date.now()` fuera de ese hook. Devuelve `null` hasta conocer el desfase.
7. **`gameExists(código)`** (no estaba en 02 §5): el campo "Código de partida" comprueba que la partida exista antes de navegar, para dar un error claro en el celular.
8. **Nombre de la partida.** Hasta `CONFIG.gameNameMaxLength` (60) caracteres. Vacío → se guarda sin nombre y se muestra "Partida XXXX".
9. **Mientras no exista F4:** "Abrir panel" está deshabilitado; "Crear partida" deja la nueva resaltada en la lista en lugar de abrir la antesala; un código válido en `/escape/jugar` lleva a `/escape/{código}/jugar`, que todavía no existe.
10. **Hora en 24 h.** `es-UY` formatea con reloj de 12 h ("03:30 p. m."); se fuerza 24 h, que es lo habitual en Uruguay.
11. **"Abrir presentación" abre otra pestaña**, para llevarla al proyector sin perder la lista.

## F4 · Antesala y conexión de equipos

1. **Resuelve F3 §9.** "Crear partida" abre la antesala (HU-10 CA1) y "Abrir panel" está habilitado. Ya no hace falta resaltar la partida nueva en la lista.
2. **Presencia con tres estados en el panel.** `teamPresence` distingue "conectado", "desconectado" (tiene representante pero el celular se cerró) y "sin-representante". La presentación muestra solo "Conectado" / "Sin representante", como dice la spec; el panel muestra "Se desconectó" para que el facilitador sepa que ese equipo tiene dueño.
3. **Bajar equipos se bloquea por `deviceId`, no por `online`** (02 §5). Un celular cerrado sigue siendo el representante: hay que "Desconectar" antes de quitar el equipo. Más seguro que quitarlo solo porque se cortó la conexión.
4. **Cambio de celular.** "Continuar en este celular" reemplaza el `deviceId` con una transacción que conserva `currentIndex`. El celular anterior vuelve a "elegir equipo" con un aviso. Se avisa siempre que el equipo tiene otro `deviceId`, esté o no conectado.
5. **El celular desplazado cancela su `onDisconnect`.** Si no, al cerrarse marcaría `online: false` en el equipo que ya es de otro. `watchPresence` además vuelve a marcar `online: true` si, siendo todavía el representante y estando conectado, ve `false` (por ejemplo, un `onDisconnect` atrasado). Probado en integración.
6. **`startGame` en una sola transacción sobre la partida**, en lugar de varios `update`: así dos pestañas no la inician dos veces ni copian dos versiones del banco. La primera llamada de la transacción llega con `null` si no hay caché; se devuelve `null` tal cual para que el servidor la rechace y reintente con los datos reales. El `status` del índice se actualiza después, aparte (es solo para la lista).
7. **`EscapeUserError`** para los errores que se muestran tal cual (validaciones en español). Cualquier otro error muestra el mensaje genérico de conexión y el detalle va a la consola (02 §8).
8. **`buildGameCopy` valida el banco al iniciar** con `validateChallenge`, la cantidad (1–20) y el desempate, y dice qué pregunta corregir.
9. **"No es mi equipo: elegir otro"** en la espera del celular (no estaba en la spec). Si alguien tocó el equipo equivocado, puede corregirlo sin pedirle al facilitador que lo desconecte. Solo en la antesala.
10. **Nombres de equipo:** se guardan después de una pausa de 400 ms, al salir del campo o con Enter. El campo corta en 24 caracteres (`maxNameLength`); a diferencia del editor de preguntas, es un nombre corto y el corte se ve mientras se escribe.
11. **Marcadores provisorios:** el celular muestra "¡El desafío comenzó!" (F5 lo reemplaza) y el panel "El desafío está en juego" con la conexión de cada equipo (F6 lo reemplaza).
12. **`deviceId` por navegador** (`escape:dispositivo` en localStorage). Dos pestañas del mismo navegador son el mismo "celular": para probar con varios celulares hacen falta navegadores o perfiles distintos.
13. **Grilla de la presentación:** `gridColumns` (2 → 2, 3 → 3, 4 → 2×2, 5–6 → 3×2) como función pura con test; en pantallas angostas, 2 columnas.
14. **Carpeta `caso-de-estudio/`** (pedido del cliente): capturas numeradas y notas para escribir el caso de estudio y registrar el avance. Se actualiza al cerrar cada etapa.

## F5 · Cuestionario con temporizadores

1. **Intentos con la opción como clave** (`attempts/{A..D}`) en lugar de `push` (02 §4). Una opción incorrecta queda deshabilitada, así que nunca se intenta dos veces: usar la opción como clave hace que un doble toque, un reenvío o dos celulares a la vez dejen **un solo** intento, sin depender de la interfaz. `scoring.js` ya leía los intentos como lista, así que no cambió.
2. **Escrituras de una sola vez con transacciones:** `shownAt` y `correctAt` (solo si están vacíos), el argumento (transacción sobre la pregunta: si ya hay argumento, no hace nada) y `advance` (solo sube `currentIndex`). Probado con envíos simultáneos en el emulador.
3. **`juego.js`** junta lo que depende del juego en marcha (estado del celular, pregunta actual, temporizador, avance de la presentación). `phoneState` se movió ahí desde `teams.js`.
4. **"sin-mostrar" se muestra como "respondiendo"**: el celular dibuja la pregunta y escribe `shownAt` al mismo tiempo. Hasta que llega la marca, el temporizador muestra el tiempo completo.
5. **"Tiempo agotado" usa el mismo criterio que `isLate`** (pasó más del tiempo), así el aviso y el −3 aparecen juntos. El reloj muestra los segundos redondeados hacia arriba (con 0,4 s transcurridos todavía dice 1:00).
6. **`CONFIG.time.warningSeconds` (15)**: los últimos segundos del temporizador cambian de color (02 §9 los pide; faltaba el número en la configuración).
7. **El −3 de la etapa de argumento** se anuncia solo si la respuesta no se había vencido: el aviso dice "Tiempo agotado" a secas cuando la penalización de esa pregunta ya estaba (spec §4.4).
8. **"Incorrecta · −3 puntos"** sale de los datos (el último intento fue incorrecto), no de un estado local: se ve igual después de recargar.
9. **En la etapa de argumento** se muestran la pregunta y la opción con que acertaron, para que el equipo sepa qué está justificando.
10. **Indicador de puntaje de depuración** solo con `import.meta.env.DEV` (04 §F5): en el sitio publicado no existe. El celular real nunca muestra puntajes.
11. **Estados de la presentación que la spec no define:** "Sin empezar" para un equipo que todavía no vio la primera pregunta (incluye equipos sin celular); "Sala final" sin el paso hasta F7; "¡Escapó!" sin el puesto hasta F7.
12. **Prioridad de estados del celular:** "escapamos" antes que "fin" (un equipo que escapó sigue viendo su resultado cuando termina la partida); después, las preguntas.
13. **Marcadores provisorios:** sala final ("¡Llegaron a la sala final!", F7), "¡Escaparon!" y "El desafío terminó" (F7–F8). El panel muestra el estado de cada equipo hasta que F6 lo reemplace.
14. **Prueba con tiempos reducidos (antes de existir Ajustes):** `CONFIG.time` se bajó a 10 s / 20 s / 5 s solo para la prueba en el navegador y se volvió a 60 / 240 / 15 antes de confirmar (el diff de `content.js` en esta etapa es solo `warningSeconds`).

## Ajustes · tiempos y puntos editables (pedido del cliente, fuera del plan F0–F9)

Rama `feat/escape-ajustes`, sobre F5. Cambia una premisa de los documentos: `content.js` deja de ser la fuente **única** de tiempos y puntos; pasa a tener los valores **por defecto**.

1. **Dónde se guardan:** en `escape/bank/settings`. Es contenido del taller (como las preguntas), no vence, y las reglas publicadas ya permiten leer y escribir `escape/bank`: **no hace falta volver a publicar reglas**. Un nodo propio (`escape/settings`) habría pedido una regla nueva y, hasta publicarla, "Iniciar desafío" no podría leer los ajustes.
2. **Se copian al iniciar** (`games/{código}/settings`), igual que las preguntas (HU-16): cambiar los ajustes con una partida en juego no le cambia ni el temporizador ni el puntaje. Las partidas que no tienen copia (en la antesala, o iniciadas antes de este cambio) usan los de `CONFIG`.
3. **`resolveSettings` nunca falla:** cada valor que falte o esté fuera de rango vuelve al de `CONFIG`, campo por campo. Un dato roto en la base no deja una partida sin tiempos ni puntos (probado en el emulador).
4. **Qué se puede editar:** tiempo para responder y para argumentar, aviso de últimos segundos, y los 5 puntajes (correcta, argumento, incorrecta, tiempo vencido, error en la sala final). Rangos en `CONFIG.settingsLimits` (por ejemplo, 15–600 s para responder, 0–20 puntos). El aviso no puede superar el tiempo para responder.
5. **Las penalizaciones se escriben en positivo** ("resta 3") y se guardan en negativo, para que nadie tenga que escribir el signo. El formulario rechaza signos, decimales y texto con "Escribí un número entero, sin signo.".
6. **Qué queda en el código:** los largos de textos, la cantidad de equipos, los límites del editor y el vencimiento de 7 días (que además está en las reglas). No son parte del pedido y cambiarlos tiene más consecuencias.
7. **"Restaurar valores originales"** borra `escape/bank/settings` (después de confirmar). **"Restaurar preguntas originales"** ahora usa `update` y no toca los ajustes; la siembra del banco también los conserva.
8. **Pantalla `/escape/ajustes`** con PIN y entrada "Ajustes" en la barra lateral. La antesala muestra un resumen ("Responder 1:30 · … · error −2 …") con el link "Cambiar", y el panel muestra los de la partida en juego.
9. **Pendiente para F8:** `resetGame` tiene que poner en `null` también `settings`, para que al volver a iniciar se copien los ajustes vigentes.
## F6 · Panel en vivo y evaluación

1. **`panel.js`** concentra lo que calcula el panel (tarjetas, orden, contador, tabla, validación del ajuste), sin React ni Firebase, con tests. `scoring.js` exporta `questionParts` para que la tarjeta muestre el mismo desglose que suma el total.
2. **Orden de las tarjetas** (02 §6 no fija el orden dentro de cada grupo): "por evaluar" de la que espera hace más tiempo a la más nueva (es la cola del facilitador); en curso y evaluadas, la más reciente arriba; a igualdad, por número de pregunta.
3. **Solo hay tarjeta de las preguntas que el equipo ya vio** (`shownAt`): un equipo sin empezar muestra "Todavía no vio ninguna pregunta.".
4. **El tiempo corre en vivo** en las tarjetas en curso con `useServerNow(1000)`: el −3 aparece en el panel en el mismo segundo en que se vence en el celular (HU-4 CA5).
5. **La animación al cambiar de estado** se logra con la clave `{pregunta}-{estado}`: la tarjeta se vuelve a montar y corre la animación CSS. No se guarda nada extra.
6. **Una evaluación se puede cambiar libremente** (`update` parcial): aprobar, no aprobar y anular/deshacer la penalización son independientes. No hay botón para volver a "por evaluar" (no lo pide la spec).
7. **"Ajustar puntos"**: entero con signo (acepta `+`, `-` y el `−` tipográfico), distinto de 0, hasta ±50 (`CONFIG.adjustment`), motivo obligatorio de hasta 120 caracteres. Los ajustes no se editan ni se borran: para corregir uno se hace otro ajuste en sentido contrario (queda el registro de ambos en "Ajustes realizados").
8. **Tabla de puntajes en orden de ranking** (`ranking` de F1: los que escaparon primero, después por puntaje). El podio y el desempate siguen siendo F8.
9. **Columnas y filtro:** columnas de al menos 340 px, tres a la vista y desplazamiento horizontal con más equipos; el filtro "Ver" muestra un solo equipo. Los dos argumentos se apilan cuando la tarjeta es angosta (consulta de contenedor, no de ventana).
10. **Referencia plegable** con las correctas, los argumentos de referencia y la opción correcta de cada categoría de la sala final, indicando qué equipo la recibe.

## F7 · Sala final

1. **`salaFinal.js`** concentra lo que calculan el celular y el panel en la sala final (vista, elección, filas del panel, puesto), sin React ni Firebase, con tests. Importa `juego.js` y no al revés: `teamProgress` usa directamente `finalRoomStep` y `escapeOrder`, para no armar una dependencia circular.
2. **Clave de cada elección = `{categoría}-{opción}`** (`finalRoom/{equipo}/attempts/puerta-A`), no un `push` como dice 02 §4.5. Es el mismo criterio que los intentos de las preguntas (F5): un doble toque o un reenvío deja un solo registro y no resta dos veces. Todo lo que lee los intentos usa `Object.values`, así que la clave no cambia nada más.
3. **`submitItemChoice` recibe el resultado de `choiceFor`** (`{ itemId, option, correct, last }`): el celular decide si es correcta y si es la última categoría con el contenido de `content.js`; la base solo guarda. Si es correcta y es la última, `markEscaped` escribe `finishedAt` con la hora del servidor, una sola vez (transacción).
4. **Recuperación del escape:** si el equipo resolvió todas las categorías pero `finishedAt` no quedó guardado (se cortó la conexión entre las dos escrituras), el celular lo vuelve a intentar al mostrarse. Mientras tanto la presentación lo deja en el último paso, nunca en "paso N+1".
5. **Selección + confirmación** ("Elegir esta opción"), igual que "Responder" en las preguntas. La spec dice "opciones como tarjetas" sin aclarar si un toque confirma; como cada error resta 3, se eligió no confirmar con un solo toque.
6. **Avisos:** "No es esta · −3 puntos. Elijan otra." mientras el último intento del paso actual sea incorrecto; "¡Correcto!" después de un acierto, hasta la próxima elección. Un intento de otra categoría (no debería pasar desde la interfaz) resta pero no muestra aviso.
7. **Ítem encontrado:** "Su equipo encontró {categoría}:" + emoji y nombre, con el detalle (grabado) en una segunda línea. Indica la categoría para que el equipo sepa en qué paso usarlo.
8. **Pantalla de finalización:** "¡Escaparon! Salieron en el puesto N.º X." como dice la spec, y "Esperen a que el facilitador cierre el desafío." Sin puntajes.
9. **Puesto:** posición en `escapeOrder` (por `finishedAt` del servidor; a igual hora, por número de equipo). Formato "1.º" (`ordinal`) en la presentación y en el panel.
10. **Panel, sección "Sala final":** una fila por equipo con el ítem que recibió, el estado ("Todavía en las preguntas" / "Paso K de N · categoría actual" / "¡Escapó! (N.º)") y las elecciones incorrectas con su descuento ("2 (−6)"). Va entre las columnas y la tabla de puntajes.
11. **Pendiente para F8:** "Reiniciar partida" debe poner en `null` también `finalRoom` (ya está en 02 §4.5) y los `finishedAt` (se borran con `teams`). → Hecho en F8.

## F8 · Cierre: ranking, desempate, podio y reinicio

1. **`cierre.js`** concentra el ranking final, el desempate y el podio, sin React ni Firebase, con tests. El panel (tabla con "Puesto") y la presentación (podio) usan la misma función `podium`, así el orden es siempre el mismo.
2. **Puntajes congelados al finalizar** (`scoringNow`): "Finalizar desafío" guarda `session.endedAt` (hora del servidor) y desde ahí el reloj de los puntajes y de las tarjetas no avanza. Sin esto, un equipo que quedó a mitad de una pregunta seguiría "sumando" el −3 por tiempo después del cierre. El facilitador sí puede seguir evaluando y ajustando puntos.
3. **"Lanzar desempate" solo con la partida finalizada.** La spec dice que se habilita con empate en el primer puesto entre los que escaparon; mientras se juega el empate puede cambiar (otro equipo escapa, se evalúa un argumento), así que el panel lo avisa pero deja el botón deshabilitado hasta finalizar.
4. **El ganador lo confirma el facilitador** (`setTiebreakWinner`): el panel propone al primero que acertó (`tiebreakWinner`, por la hora del servidor) y el facilitador toca "Confirmar ganador". Así el nodo `session` sigue teniendo un solo autor (el facilitador). Si todos los empatados respondieron mal, el panel ofrece "Declarar ganador a …" para cada uno (la spec no dice qué pasa en ese caso, y no hay una segunda pregunta de desempate).
5. **Los equipos del desempate quedan guardados** (`session.tiebreak.teamIds`) al lanzarlo: si después cambia algún puntaje, el desempate sigue siendo entre los mismos equipos. Lanzarlo borra respuestas viejas.
6. **Un solo intento** en el desempate: `tiebreakAnswers/{equipo}` se escribe una sola vez (transacción). El celular no dice si acertó: muestra "Respuesta enviada" hasta que el facilitador confirma al ganador; después, el ganador ve "¡Ganaron el desempate!".
7. **El podio reemplaza toda la presentación** (sin QR), solo con la partida finalizada y "Mostrar podio" activo. Medallas para los tres primeros que escaparon; "No escaparon" con su puesto y sus puntos; "Ningún equipo logró escapar" con el ranking por puntaje. Si hay empate sin resolver, lo dice debajo.
8. **Estados nuevos sin texto en la spec:** presentación "No escapó" (finalizada sin escapar), "El desafío terminó", "¡Desempate en curso!"; celular sin escapar al finalizar: "No llegaron a escapar esta vez. ¡Gracias por participar!".
9. **"Reiniciar partida"** borra en un solo `update` `challenges`, `tiebreaker`, `settings` (pendiente de Ajustes), `session`, `teams`, `progress`, `reviews`, `adjustments`, `finalRoom` y `tiebreakAnswers`, y pasa el índice a "lobby". Se puede reiniciar en juego o finalizada; siempre con confirmación. Los celulares vuelven a "elegir equipo" con el aviso de equipo liberado.
10. **Diálogos de confirmación fuera de `.esc-panel`:** su `backdrop-filter` crea un bloque contenedor para `position: fixed` y el fondo del diálogo quedaba recortado dentro de la sección (error encontrado en el navegador, captura 49). Los demás diálogos ya estaban afuera.
## F9 · Pulido y entrega

1. **Movimiento reducido solo en el juego.** La regla `prefers-reduced-motion` de `escape-comun.css` se limita a los prefijos de clase del juego (`aeq`, `pej`, `sf-`, `esc-`, …). Una regla global (`*`) también apagaría la animación de `/emocion`, que no se toca. Si se agrega un prefijo nuevo, hay que sumarlo a esa lista (está comentado ahí).
2. **Animaciones de feedback con CSS puro.** "Falló" sacude el aviso (0,45 s) y "acertó" lo hace crecer con un rebote (0,5 s). Para que un segundo error vuelva a sacudir, el aviso se monta con `key` = cantidad de opciones descartadas. No se agregan sonidos ni vibración: no están en la spec y en un salón con 6 celulares serían ruido.
3. **"Tarjeta nueva en el panel"** ya estaba cubierta por el destello de `PreguntaRevision` al montarse (F6); no se cambió.
4. **Legibilidad a 5 m.** Criterio: ningún texto de la presentación por debajo de ~24 px en 1920×1080 (≈ 1,25 vw). Se subieron el número de equipo, el estado y la ayuda; el estado pasa a negrita y a un gris más oscuro. Lo demás ya cumplía (nombre ~42 px, código ~115 px).
5. **`AGENTS.md` es un espejo de `CLAUDE.md`** con su propio encabezado; los dos tenían rutas viejas (`/submit`) que se corrigieron. `.claude/CLAUDE.md` no está en la lista de C6 y no se tocó.
6. **README en español, CLAUDE/AGENTS en inglés,** siguiendo el idioma que ya tenía cada archivo.7. **La presentación no debe desplazarse nunca.** En un proyector nadie va a hacer scroll. Se midió con un marco de tamaño exacto (1280×720 a 1920×1080) y 2 a 6 equipos; para pantallas de poca altura (`max-height: 820px`) hay un ajuste que compacta márgenes, código y tarjetas sin bajar las letras.
8. **El número de equipo solo con nombre propio.** "EQUIPO 4" arriba de "Equipo 4" repetía lo mismo y ocupaba una línea; si el nombre es el de por defecto, se muestra solo el nombre.
9. **Tarjetas opacas.** El logo de fondo de la app se veía a través de la tarjeta del último equipo; ahora el fondo de la tarjeta es blanco sólido.
10. **`QrPanel` no se toca.** Sus transiciones de mostrar/ocultar quedan afuera de la regla de movimiento reducido porque el componente es de `/emocion` y está fuera de alcance.
## F10 · Rediseño y ajustes tras la prueba manual

1. **Excepción a 04 §3.3: `lucide-react` como dependencia de producción**, aprobada por el responsable para reemplazar los emojis por un set de íconos coherente. Se usa siempre a través de `Icono.jsx` (mismo trazo, decorativos por defecto con `aria-hidden`).
2. **`content.js` guarda el nombre del ícono** (`ITEMS[].icon`, por ejemplo `DoorOpen`) y no el componente, para seguir sin depender de React; `IconoItem` lo resuelve. La copia de `docs/escape-room/content.js` queda como la fuente original.
3. **La página de inicio (`Hub.jsx`) conserva sus emojis:** sus otras tarjetas son de `/emocion` y `/opinion`, que no se tocan.
4. **Panel: Puntajes y Sala final arriba**, entre los controles y las columnas, a pedido del responsable. Desempate y Referencia quedan abajo.
5. **Orden estable de las tarjetas (`stableOrder`):** evaluar (entrar o salir de "evaluada") no reordena; una pregunta nueva o un argumento nuevo del equipo sí. Al recargar, se vuelve al orden de 02 §6 (las evaluadas al final). La clave de cada tarjeta pasó a ser la pregunta, así evaluarla no la vuelve a montar y el botón conserva el foco. El destello de "argumento nuevo" se dispara con otro nombre de animación en `.prv--por-evaluar`, y las evaluadas no destellan.
6. **Ilustraciones dentro de `src/components/escape/ilustraciones/`** y no en `public/`: así quedan dentro del alcance de C6 y Vite las versiona con hash. Si falta una imagen, se muestra el ícono de la categoría.
7. **Sin pista en la sala final:** se quitó "Los otros equipos encontraron los demás ítems.". Descubrir que hay que hablar con los otros equipos es parte del desafío de comunicación.
8. **Pantalla "¡Escaparon!" sin puesto ni puntos.** Los puntos dependen de la evaluación de los argumentos, que hace el facilitador, y el puesto se ve en el podio. El celular muestra solo datos propios y objetivos: tiempo (de `session.startedAt` a `finishedAt`, ambos del servidor), correctas al primer intento (el primer intento por hora) e intentos incorrectos, con el detalle entre preguntas y sala final. Si falta alguna hora, el tiempo no se muestra. "¡Ganaron el desempate!" se mantiene porque lo confirma el facilitador.
9. **El proyector tampoco muestra el puesto de salida:** las tarjetas de equipo dicen solo "¡Escapó!" (confirmado por el responsable). El orden se revela en el podio, cuando el facilitador lo muestra. El facilitador sigue viendo el puesto en la sección "Sala final" del panel y en la columna "Puesto" de la tabla.
10. **Ilustraciones propias en SVG en lugar de imágenes generadas** (pedido del responsable): son componentes de React (`Ilustraciones.jsx`), sin archivos ni dependencias, nítidas en cualquier tamaño y livianas (~10 KB en el paquete). `ilustraciones.md` queda como guía de estilo por si más adelante se reemplazan por imágenes. Las cuatro opciones de cada categoría tienen el mismo tamaño, cantidad de colores y nivel de detalle; se revisaron juntas en una galería y se corrigieron el mapa D, la linterna D y la llave de plata.
11. **Candado y palabra secreta con una sola ilustración** junto a la pregunta: sus opciones son códigos y palabras, y cuatro dibujos iguales no ayudarían a elegir. Las demás categorías usan una grilla de 2 × 2 con un dibujo por opción.
12. **Tokens de diseño `--esc-*` en `escape-comun.css`:** fuente del sistema (Segoe UI en Windows, San Francisco en Apple, Roboto en Android), tres radios, una sola sombra, colores de texto y de estado. Se reemplazaron en todo el CSS del juego los valores sueltos (7 radios distintos, ~15 sombras, grises `#333`–`#777`). Los paneles dejan el vidrio esmerilado (`backdrop-filter`) por superficies blancas con borde: además de verse menos genérico, elimina la causa del diálogo recortado de F8.
13. **Celular:** cabecera compacta con el desafío y el nombre del equipo, y pantallas alineadas a la izquierda (se leen mejor en un teléfono). La pantalla de victoria no repite el nombre del equipo, que ya está en la cabecera.
