# Desafío: Comunicación Efectiva · Bitácora de trabajo

Registro cronológico de las sesiones de desarrollo con el agente. El detalle de cada feature (tareas, criterios, evidencia, checklist manual) está en `PROGRESO.md`; las decisiones, en `DECISIONES.md`. Esto es el **resumen de qué pasó, en qué orden y qué quedó pendiente**.

---

## Sesión del 15/12/2026

### Punto de partida
- La documentación del juego estaba en `.claude/v2/` (carpeta ignorada por git), con duplicados idénticos (`*_1.md`, un `.zip` y una carpeta `escape-room-docs/`).
- El repo no tenía tests, lint ni reglas de Firebase versionadas. La rama `v2_escapeRoom` era igual a `main`.
- Decisiones del responsable al arrancar: crear `feature/escape-room` (como pide el plan) y hacer la F0 completa.

### Ramas (apiladas, ninguna mergeada todavía)
```
main
 └─ feature/escape-room        (rama de integración, igual a main)
     └─ feat/escape-f0-base
         └─ feat/escape-f1-dominio
             └─ feat/escape-f2-banco
                 └─ feat/escape-f3-partidas   ← última
```
Abrir y mergear los PRs **en orden** (F0 → F1 → F2 → F3) hacia `feature/escape-room`; así cada PR muestra solo lo suyo. `gh` no está instalado: los PRs se abren desde GitHub.

### F0 · Base de calidad
- Documentos copiados a `docs/escape-room/` (sin duplicados); `content.js` a `src/escape/`.
- Herramientas: vitest + cobertura, ESLint solo sobre los archivos del juego, y los controles `check:es` (idioma), `check:scope` (alcance) y `check:arch` (arquitectura). Todo junto en `npm run verify` (C1–C7).
- Se probó que cada control falla con un caso malo puesto a propósito.

### F1 · Dominio puro
- `scoring.js` (puntaje, etapas, sala final, ranking, desempate), `gameCode.js` (códigos de 4 caracteres) y `expiry.js` (vencimiento), con los tests escritos antes que el código.
- Error encontrado por los tests: `0 × −3` daba `-0`. Corregido.

### F2 · Banco de preguntas (`/escape/preguntas`)
- Editor con PIN: agregar, editar, subir/bajar, quitar, desempate, restaurar originales, vista previa "como en el celular", errores en español junto a cada campo.
- Primera prueba contra Firebase: **permiso denegado** (las reglas de la consola solo abrían `words` y `feedback`). El responsable publicó una regla mínima para `escape/bank`.
- La extensión de Chrome tardó varios intentos en conectar; mientras tanto se probó la capa de datos con un script contra Firebase (9 casos, todo pasa; el banco quedó restaurado a las 7 preguntas originales).
- Después, en Chrome: revisión visual completa sin guardar cambios.
- **Pedido del responsable:** barra lateral de navegación (`EscapeLayout`) en las pantallas del facilitador. No va en el proyector ni en el celular.
- Problemas de entorno resueltos: la unidad `c:`/`C:` duplicaba archivos en la cobertura y dejaba en blanco el servidor de desarrollo (ver DECISIONES §F2.15); el título de la pestaña no se restauraba al salir.

### F3 · Partidas y vencimiento ★ (`/escape`, `/escape/jugar`, `/escape/{código}`)
- Crear y listar partidas, presentación con QR, campo "Código de partida", pantalla "no disponible", limpieza de vencidas al abrir `/escape`.
- `database.rules.json` con dos ajustes al diseño: `createdAt` inmutable (no se puede extender la vida de una partida) y `status` del índice actualizable (lo necesita F4).
- Emulador de Firebase (`firebase-tools`, `@firebase/rules-unit-testing` 3.x): `npm run test:rules` → 16 tests de reglas en verde. Requiere Java (instalado).
- Todo se probó contra el **emulador**, no contra el proyecto real: integración 10/10 y revisión en Chrome.
- Error encontrado y corregido: una partida recién creada decía "Vence en 8 días".

### Estado al cerrar la sesión
- `npm run verify` y `npm run test:rules` en verde en `feat/escape-f3-partidas`.
- Datos en el proyecto real: solo `escape/bank` con las 7 preguntas originales. No hay partidas.
- No quedó ningún proceso corriendo (servidores de desarrollo y emulador detenidos).

### Pendiente
1. **Control humano de F3 (★):** comparar `database.rules.json` con la consola y **publicarlo** (previsto para dentro de ~2 horas, fuera de horario de talleres). Pasos en el README, "Cómo publicar las reglas de Firebase", y checklist en `PROGRESO.md` §F3.
2. Después de publicar: probar `/emocion` y `/opinion`, y crear/eliminar partidas en `/escape` contra el proyecto real.
3. Probar una vez el **PIN correcto** en `/escape/preguntas` o `/escape` (el agente nunca escribió el PIN real).
4. Abrir los PRs F0 → F3 en orden.
5. Siguiente feature: **F4 · Antesala y conexión de equipos** (empieza cuando F3 esté aprobada).

### Notas para retomar
- Si el servidor de desarrollo queda en blanco con `__DEFINES__ is not defined`, arrancarlo con la raíz explícita: `npx vite C:/code/comoMeSientoHoy`.
- Para probar contra el emulador sin tocar el proyecto real: `npx firebase emulators:start --only database --project demo-escape` y, en otra terminal, el servidor de desarrollo con `VITE_FIREBASE_DATABASE_URL="http://127.0.0.1:9000/?ns=<namespace del proyecto>"`.
- Al detener servidores lanzados con `npx`, revisar que no quede el proceso hijo ocupando el puerto (pasó dos veces en esta sesión).

---

## Sesión del 16/12/2026

### Control humano de F3 (★)
- El responsable publicó en la consola las reglas de `database.rules.json` (idénticas al archivo).
- Prueba contra el **proyecto real** con el `escapeDb.js` real: 12/12. `words` y `feedback` se leen (no se escribió en ellas, para no aparecer en una pantalla en uso), crear y borrar una partida de prueba, y las reglas rechazan cambiar `createdAt` o inventarlo. No quedó nada de la prueba en la base.
- **F3 aprobada** por el responsable.

### F4 · Antesala y conexión de equipos (`feat/escape-f4-antesala`)
- Antesala en `/escape/{código}/facilitador`: cantidad de equipos (2–6), nombres, representantes con "Desconectar", preguntas que se van a usar e "Iniciar desafío" (copia el banco en una transacción).
- Celular en `/escape/{código}/jugar`: elegir equipo, aviso si ya tiene representante ("Continuar en este celular"), espera; al recargar vuelve al mismo equipo.
- Presentación con una tarjeta por equipo y su conexión, en grilla de 2 a 6. Presencia con `onDisconnect`: al cerrar el celular, "Sin representante" en ~3 s.
- Tarjeta del desafío en el Hub; "Crear partida" ahora abre la antesala.
- Pruebas: 148 tests, integración en el emulador 19/19 (incluye cortes de conexión simulados y dos inicios simultáneos) y la demo completa en Chrome.
- Limitación de la prueba en el navegador: dos pestañas del mismo navegador comparten el `deviceId`, así que los otros celulares se simularon escribiendo en el emulador.

### Pedido del responsable: material para el caso de estudio
- Carpeta `docs/escape-room/caso-de-estudio/` con 20 capturas numeradas (F2–F4, tomadas contra el emulador) y `README.md` con contexto, método, registro por etapa, aprendizajes e índice de capturas. Se actualiza al cerrar cada etapa.

### F5 · Cuestionario con temporizadores ★ (`feat/escape-f5-cuestionario`)
- El responsable pidió seguir con F5 sin revisar F4 por separado.
- Celular: responder con reintentos, argumentar, "Siguiente pregunta" / "Ir a la sala final", con temporizadores que salen de marcas del servidor. Presentación: marcas de avance por pregunta.
- Intentos guardados con la opción como clave (un doble toque deja un solo intento) y todas las marcas escritas una sola vez con transacciones.
- Pruebas: 169 tests, integración en el emulador 16/16 y demo en Chrome con `CONFIG.time` reducido a 10 s / 20 s (revertido antes de confirmar).
- Capturas 21–29 sumadas al caso de estudio.

### Ajustes de tiempos y puntos (`feat/escape-ajustes`, pedido del responsable)
- Pregunta del responsable: ¿tiempos y puntos están hardcodeados? Respuesta: en `CONFIG` (`content.js`), un solo archivo, pero cambiarlos pedía redesplegar. Pedido: llevarlos a Firebase con una pantalla.
- Pantalla `/escape/ajustes` (PIN), guardado en `escape/bank/settings` (sin cambiar reglas), copia en cada partida al iniciar, `CONFIG` como valores por defecto y de respaldo.
- Pruebas: 184 tests, integración en el emulador 11/11 y recorrido en Chrome. Capturas 30–34.

### F5 aprobada · F6 · Panel en vivo y evaluación (`feat/escape-f6-panel`, sobre `feat/escape-ajustes`)
- El responsable aprobó F5 y pidió seguir con F6.
- Panel con una columna por equipo, tarjetas por pregunta (intentos con hora, tiempos en vivo, argumento junto al de referencia, aprobar / no aprobar, anular penalización), contador "por evaluar", tabla de puntajes con "Ajustar puntos" y referencia plegable.
- Pruebas: 207 tests, integración 6/6 y demo en Chrome (evaluación reflejada en el total en 16 ms; 6 equipos a 1280 px). Capturas 35–40.

### F7 · Sala final (`feat/escape-f7-sala-final`, sobre `feat/escape-f6-panel`)
- Después de compactar la conversación, el responsable pidió "continuar": se tomó como pase a F7.
- Celular: ítem encontrado fijo arriba, una categoría por paso con opciones como tarjetas, "No es esta · −3 puntos" / "¡Correcto!", y pantalla "¡Escaparon! Salieron en el puesto N.º X.". Presentación: "Sala final: paso K de N" y "¡Escapó! (N.º)". Panel: sección "Sala final".
- Elecciones guardadas con clave categoría + opción (un doble toque deja una sola) y `finishedAt` con la hora del servidor, una sola vez.
- Pruebas: 220 tests, integración 12/12 (dos escapes a 7 ms quedan en el orden correcto) y demo en Chrome. Capturas 41–47.

### F8 · Cierre (`feat/escape-f8-cierre`, sobre `feat/escape-f7-sala-final`)
- El responsable pidió seguir con F8.
- Panel: "Finalizar desafío" (puntajes congelados), "Mostrar podio", "Reiniciar partida", sección "Desempate" y columna "Puesto". Presentación: podio. Celular: desempate con un solo intento y pantallas de fin.
- Pruebas: 233 tests, integración 17/17 (y F7 12/12 de nuevo) y demo en Chrome. Capturas 48–60.
- Error encontrado en el navegador y corregido: diálogo de confirmación recortado por el `backdrop-filter` del panel.

### F9 · Pulido y entrega (`feat/escape-f9-pulido`, sobre `feat/escape-f8-cierre`)
- Después de compactar, el responsable pidió "continuar": se tomó como pase a F9.
- Auditoría de idioma sin hallazgos; animaciones de "falló" y "acertó" en el celular; movimiento reducido limitado a las clases del juego; textos de la presentación más grandes para leer a 5 m.
- README (sala, rutas, modelo de datos, PIN, controles), CLAUDE.md y AGENTS.md actualizados.
- Pruebas: 233 tests, `verify` en verde. Tras reconectar Chrome: presentación medida con 2 a 6 equipos de 720p a 1080p (se corrigió un desbordamiento con 6 equipos), animaciones y movimiento reducido verificados en el celular y el panel. Capturas 61–63.
- Commit `f583070` subido a `feat/escape-f9-pulido`. Queda detenida en el ★: el ensayo general es del equipo docente.

#### Notas de la sesión
- **Orden de trabajo:** primero lo que no necesitaba navegador (idioma, animaciones, accesibilidad, documentación), con `verify` en verde; la revisión visual quedó para el final.
- **Chrome no conectaba:** dos intentos fallaron ("extension not connected" y después ninguna instancia en `list_connected_browsers`). Se dejaron el emulador y el servidor corriendo con las partidas de prueba cargadas y se pidió al responsable reconectar. Funcionó después de **reiniciar Chrome**. No se publicó nada mientras tanto.
- **Partidas de prueba:** un script (`f9-setup.mjs`, en el scratchpad) crea cinco partidas de 2 a 6 equipos con un nombre largo (el máximo permitido), un equipo sin representante y estados mezclados (sala final, escapado, pregunta 3, pregunta 1). El primer intento falló porque, con `VITE_FIREBASE_DATABASE_URL` apuntando al emulador, el *namespace* para la API REST salía `127`; se corrió sin esa variable (`connectDatabaseEmulator` ya redirige el SDK).
- **Medir el proyector en una pantalla que no es la del proyector:** el navegador tenía zoom al 80 % (ventana de 2400×1181 px CSS). Se cargó la presentación dentro de un `iframe` de tamaño exacto (1920×1080, 1366×768, 1280×800, 1280×720) y se midió por código `scrollHeight − clientHeight`: así se comparan los cinco tamaños con números, no a ojo.
- **Hallazgos de la revisión visual:** desbordamiento de 31 px con 6 equipos en 1080p (45 px en 720p y 768p), "EQUIPO 4" repetido sobre "Equipo 4", y el logo de fondo transparentándose en la última tarjeta. Los tres corregidos y vueltos a medir: 0 px en los 12 casos.
- **Animaciones verificadas por código, no por captura:** una captura no garantiza agarrar una animación de 0,45 s. Se leyó `animationName` del aviso después de cada respuesta y se comprobó que cada error crea un nodo nuevo (por eso la sacudida se repite). El "acertó" se capturó a mitad de camino (escala 1,04).
- **Movimiento reducido:** no se puede activar desde el navegador automatizado, así que se comprobó que el selector de la regla alcanza a todo elemento animado. Solo quedan afuera las transiciones de mostrar/ocultar el QR, de `QrPanel` (compartido con `/emocion`, fuera de alcance).
- **Tropiezo técnico:** Vite no detectó una de dos ediciones seguidas del mismo archivo (el `import` de `CONFIG` en `AvanceEquipo.jsx`) y la presentación quedó en blanco con `CONFIG is not defined`, aunque el archivo en disco estaba bien. Se resolvió reiniciando el servidor con `--force`. No era un error del código.
- **Cierre:** pestaña cerrada, emulador y servidor detenidos, `*-debug.log` borrados, `verify` en verde de nuevo antes del commit.

### F10 · Rediseño tras la prueba manual (`feat/escape-f10-rediseno`, sobre `feat/escape-f9-pulido`)
- Después de probar todo de punta a punta, el responsable pidió: diseño menos "hecho por IA", íconos en lugar de emojis, ilustraciones para la sala final (sin estética de mazmorra), quitar la pista sobre los otros equipos, una pantalla de victoria sin puesto ni puntos, y en el panel no saltar al evaluar y subir el resumen.
- Se escribió un plan (modo plan) con cuatro decisiones del responsable: `lucide-react`, Puntajes + Sala final arriba, victoria con tiempo / correctas al primer intento / intentos incorrectos, y una ilustración por opción.
- Primero el pedido de imágenes (`ilustraciones.md`, 19 imágenes que genera el responsable). Mientras tanto, a pedido: íconos y arreglos del panel.
- El salto del panel se reprodujo con el código anterior (la tarjeta evaluada bajaba al final y el foco quedaba en la página) y se verificó el arreglo en Chrome. Chrome tardó en conectar: hubo que reiniciarlo y volver a conectar la extensión.
- Pruebas: 240 tests, `verify` en verde. Captura 64.
- Después, a pedido: pantalla "¡Escaparon!" con tiempo, correctas al primer intento e intentos incorrectos (sin puesto ni puntos) y sin la pista sobre los otros equipos en la sala final. 243 tests; verificado en Chrome con el emulador. Capturas 65–66.
- El responsable pidió quitar también el puesto del proyector: las tarjetas dicen "¡Escapó!"; el orden se ve recién en el podio.
- Pasada general de diseño con ilustraciones propias (el responsable pidió que el agente las haga en lugar de esperar las imágenes): 19 dibujos en SVG, sala final en grilla ilustrada, tokens de diseño en todo el CSS del juego, superficies sólidas, cabecera en el celular. Se revisó el set completo en una galería armada en el navegador y se emparejaron tres dibujos que destacaban. Presentación medida de nuevo sin desplazamiento. 244 tests. Capturas 67–73.
- Commits en `feat/escape-f10-rediseno`: `0fc490a` (íconos y panel), `867c523` (victoria y pista), `72e640e` (proyector sin puesto), `b7cd620` (diseño e ilustraciones). Queda en revisión.

- Después, a pedido: barajar las respuestas (distinto para cada equipo) y qué pieza de la sala final recibe cada equipo, también el orden de las opciones de la sala final. A mitad del trabajo, el responsable pidió cambiar "Todas las anteriores" por "Todas las otras respuestas". 262 tests; verificado en Chrome. Captura 74.

#### Notas de la sesión
- **De la prueba manual a un plan:** el pedido del responsable llegó como una lista de observaciones después de probar todo de punta a punta. Antes de tocar código se armó un plan en modo plan y se le hicieron cuatro preguntas (biblioteca de íconos, qué subir en el panel, qué datos mostrar al escapar, cuántas ilustraciones). La biblioteca de íconos necesitaba aprobación explícita porque las reglas del proyecto (04 §3.3) no permiten dependencias de producción nuevas.
- **Trabajo por partes, cada una verificada y subida:** primero el pedido de imágenes; mientras el responsable las generaba, íconos y panel; después victoria y pista; después el proyector; al final el diseño. Cuatro commits, cada uno con `verify` en verde y revisión en Chrome.
- **Diagnosticar antes de arreglar el salto del panel:** se volvió temporalmente al código anterior (`git stash` de tres archivos), se evaluó una tarjeta y se midió: la tarjeta bajaba al final de su columna y el foco volvía a la página. Con el arreglo, el mismo clic deja la tarjeta, el botón y el desplazamiento en su lugar.
- **Las ilustraciones cambiaron de plan a mitad de camino:** primero iban a ser imágenes generadas por el responsable a partir de un pedido escrito; después pidió que el agente las hiciera. Se dibujaron en SVG siguiendo ese mismo pedido como guía de estilo.
- **Revisar el set completo junto:** para ver las 19 ilustraciones a la vez se montaron en el navegador con los módulos del propio servidor de desarrollo (sin crear una página nueva en el proyecto). Así se vio que la opción correcta del mapa era la más colorida, y se emparejó.
- **La pasada de diseño se hizo con reemplazos mecánicos y revisión visual:** primero se definieron tokens `--esc-*`, después un script reemplazó en todo el CSS del juego los radios, grises, sombras y fuentes sueltos, y por último se ajustaron a mano el celular, la sala final, el podio y el proyector. La presentación se volvió a medir (14 combinaciones de tamaño y cantidad de equipos, 0 px de desplazamiento).
- **Tropiezos:**
  - Chrome se desconectó dos veces; una vez volvió solo con reiniciar el navegador y otra hubo que reconectar la extensión.
  - La herramienta de recorte de capturas recortaba mal el marco del celular; se usaron capturas completas recortadas con `System.Drawing`.
  - Una medición en el navegador superó los 45 s de límite y se dividió en dos.
  - Un emulador lanzado desde Bash quedó vivo después de que su terminal terminó, y el segundo falló por puerto ocupado: se usó el que ya estaba.
  - Un `push` tardó más de dos minutos y terminó bien en segundo plano.
- **Cierre:** pestañas cerradas, emulador y servidor detenidos, `*-debug.log` borrados, nada fuera del juego modificado.

#### Notas de la sesión · barajado (17/12/2026)
- **Pedido:** barajar las respuestas de las preguntas y qué equipo recibe qué pieza de la sala final (el responsable escribió el pedido en español; desde ahí, las respuestas también).
- **Dos preguntas antes de empezar:**
  - ¿Barajar una vez por partida o distinto para cada equipo? El responsable eligió **por equipo**, para que "¡es la B!" no le sirva a otro equipo. Esto obligaba a que el panel muestre las letras de cada equipo.
  - ¿Barajar también las cuatro opciones de la sala final? **Sí, por partida**: los equipos las nombran por su nombre ("la puerta azul"), no por letra.
- **Decisión de diseño clave:** en la base se siguen guardando las letras ORIGINALES de cada opción; solo cambia cómo se muestran. Así no se tocaron intentos, correctas, puntajes, evaluaciones ni reglas de Firebase. El orden de cada equipo se sortea una vez al iniciar (en la misma transacción que copia el banco) y se guarda en `shuffle`: recargar no lo cambia y reiniciar lo vuelve a sortear. Las partidas sin `shuffle` se ven como antes.
- **Código:** `barajar.js` puro (el azar entra por parámetro, para testearlo con una semilla fija), 17 tests y 100 % de cobertura. Al iniciar se usa `Math.random`.
- **Un detalle que apareció al revisar el banco:** la pregunta 1 tenía la opción "Todas las anteriores", que deja de tener sentido si se mueve. Se resolvió dejando fijas las opciones que dependen de su lugar ("anteriores", "ambas", "todas las opciones").
- **Pedido a mitad del trabajo:** el responsable pidió cambiar esa opción por "Todas las otras respuestas", que sí se puede barajar. Se cambió en el banco por defecto (`content.js`) y en los documentos de contenido (`docs/escape-room/content.js` y `03-contenido.md`). La regla de opciones fijas quedó para preguntas que el docente cargue en el futuro.
- **Verificación en Chrome (emulador), partida de 3 equipos:**
  - en la pregunta 1, la respuesta correcta apareció como C, A y D según el equipo;
  - el equipo 1 eligió su B (incorrecta) y su C (correcta), y se guardaron A y D (las letras del banco);
  - después de recargar, el orden fue el mismo;
  - el panel mostró "✗ B · ✓ C" y "Correcta: C" para ese equipo;
  - la referencia mostró qué equipo recibe cada pieza (candado → equipo 1, puerta → 2, llave → 3);
  - las puertas salieron en el orden sorteado.
  - Captura 74.
- **Pendiente en producción:** el banco guardado en Firebase sigue con "Todas las anteriores": cambiar el valor por defecto no modifica un banco existente. Lo tiene que editar el responsable en `/escape/preguntas`. El agente no escribe en la base de producción. Mientras tanto, esa opción queda fija y sigue teniendo sentido.
- **Tropiezo:** el primer `push` se cortó a los 100 s sin subir nada (la rama quedó 2 commits adelante). Se detectó comparando con `origin` y se reintentó en segundo plano, con éxito.
- **Commits:** `d452929` (barajado). `da17137` (notas anteriores) subió en el mismo push.
- **Cierre:** pestaña cerrada, emulador y servidor detenidos, `*-debug.log` borrados.

### Revisión "qué puede fallar en la práctica" y arreglos (`fix/escape-desempate-conexion`, sobre `feat/escape-f10-rediseno`, 18/12/2026)
- **Pedido:** revisar el juego buscando qué puede fallar en una clase real. Se leyó el código (capa de Firebase, celular, sala final, desempate, panel, reglas) sin cambiar nada y se entregó una lista priorizada:
  1. el desempate se podía trabar;
  2. el celular no avisaba cuando perdía la conexión;
  3. "Continuar en este celular" deja que un equipo le quite el lugar a otro por error;
  4. se podía lanzar el desempate con argumentos sin evaluar;
  5. la sala final se resuelve fácil adivinando (−3 por error);
  6. la cantidad de equipos configurada tiene que coincidir con los presentes;
  7–9. antes de la clase: integrar las ramas a `main` (Netlify publica `main`), `VITE_ADMIN_PIN` en Netlify y la pregunta 1 del banco de producción;
  - menores: dos emojis olvidados en F10, una salida registrada después del cierre y reglas abiertas (ya aceptado).
- **El responsable pidió arreglar:** el desempate (1 y 4), el aviso de conexión (2), los emojis, y subir la penalización de la sala final a 6. Los puntos 3, 5 (salvo la penalización), 6 y los menores quedan como riesgos conocidos.
- **Desempate** (`DesempatePanel.jsx`):
  - **El problema:** "Declarar ganador a…" solo aparecía si nadie acertó Y respondieron todos. Si un equipo empatado ya no tenía el celular y el otro respondía mal, no había ningún botón y tampoco forma de cancelar.
  - **Ahora:** mientras está activo y nadie acertó, el facilitador siempre puede elegir al ganador. El texto explica el caso ("Si un equipo no puede responder…").
  - **Botón "Cancelar desempate":** con confirmación. Borra el desempate, las respuestas y el ganador (`cancelTiebreak` en `escapeDb.js`). Los celulares vuelven a su pantalla final y se puede relanzar.
  - **Aviso de argumentos sin evaluar** antes de lanzar ("el empate todavía puede cambiar"). Avisa, no bloquea.
  - **Ajustes menores:** con el desempate resuelto, el equipo que no respondió dice "no respondió" en lugar de "esperando respuesta…". `Confirmar` acepta `textoCancelar`, para que el diálogo diga "Volver" en vez de "Cancelar" al lado de "Cancelar desempate".
- **Aviso de conexión:** `useConexion.js` escucha `.info/connected` y `AvisoConexion.jsx` muestra una franja fija "Sin conexión. Reconectando…".
  - Aparece en el celular y en el panel.
  - Sale solo si el corte dura más de 2 s, para que bloquear y desbloquear el teléfono no la haga parpadear.
  - No sale durante la primera carga.
  - Pide no recargar: Firebase guarda lo enviado y lo manda al reconectarse mientras la página siga abierta.
- **Emojis:** ⏳ (desempate enviado) y ⌛ (partida no disponible) pasaron al ícono `Hourglass` de lucide. En el Desafío ya no queda ninguno.
- **Penalización de la sala final: −3 → −6:**
  - se cambió en `content.js`, en su copia en `docs/` y en el test del resumen de ajustes;
  - también en la spec (`01-spec-funcional.md`: tabla, texto del celular, aviso, HU-6 CA3, dilema del primer equipo) y en `03-contenido.md`;
  - las entradas históricas de DECISIONES y PROGRESO no se tocaron.
  - **Ojo en producción:** si hay ajustes guardados en `/escape/ajustes`, mandan sobre el valor por defecto.
- **Verificación:**
  - `npm run verify` pasa C1–C7 (262 tests).
  - **Script contra el emulador** (`f11-desempate-check.mjs`): lanzar → el equipo 1 responde mal → cancelar → relanzar → ganador a mano → cancelar después de resuelto. Los estados del panel y de los celulares fueron los esperados en cada paso.
  - **Chrome (partida J363, sembrada con `f11-desempate.mjs`):** se vieron el aviso de 14 argumentos pendientes, los botones de ganador con un equipo sin responder, el diálogo de cancelar, "Ganó el desempate: Equipo 2", el reloj de arena en el celular y en "no disponible". Al cortar el emulador apareció la franja en el celular y en el panel; al volver, desapareció. Sin errores en la consola.
  - **Límite de la prueba:** al reiniciar, el emulador arranca vacío, así que no se pudo ver "se corta y sigue en la misma partida".
- **Tropiezos:**
  - la extensión de Chrome estuvo desconectada dos veces (el responsable la reconectó);
  - C6 falló una vez solo por los `*-debug.log` del emulador en marcha y pasó al borrarlos.
- **Cierre:** pestañas cerradas, emulador y servidor detenidos, `*-debug.log` borrados.

### "Continuar en este celular" con barrera (`fix/escape-tomar-equipo`, sobre `fix/escape-desempate-conexion`, 18/12/2026)
- **Problema (punto 3 de la revisión):** tocar un equipo que ya tenía representante y después "Continuar en este celular" reemplazaba al representante sin más. Un toque equivocado sacaba a otro equipo del juego, y los dos celulares podían quitarse el lugar uno al otro.
- **Decisión:** la barrera depende de si el celular del representante actual sigue conectado (`teamPresence`).
  - **Conectado:** lo más probable es un error. El celular lo avisa ("Si no son de este equipo, vuelvan y elijan el suyo"). Para seguir hay que escribir el nombre del equipo; "Continuar en este celular" queda deshabilitado hasta que coincida.
  - **Desconectado** (batería, cambio de teléfono, que es el caso legítimo): alcanza con un toque, como antes.
  - Es una barrera contra errores, no contra mala intención: quien quiera puede escribir el nombre. El celular que perdió el lugar lo recupera de la misma forma.
- **Cambios:**
  - `sameTeamName` en `teams.js`: compara sin mayúsculas, tildes ni espacios de más. Lleva 2 tests y `teams.js` sigue al 100 %.
  - `TomarEquipo` en `EscapeJuego.jsx`.
  - En la lista, cada equipo tomado muestra "Ya tiene representante" o "Representante desconectado".
  - El celular reemplazado ahora dice "Si fue un error, vuelvan a elegir su equipo: lo que respondieron no se pierde".
- **Verificación:**
  - `npm run verify` pasa C1–C7 (264 tests).
  - Prueba en Chrome sobre el emulador, con la partida W9KS sembrada por `f11-tomar.mjs`:
    1. Equipo 1 conectado: el botón arrancó deshabilitado, siguió así con "equipo 2" y se habilitó con "EQUIPO  1". El celular siguió en el argumento de la pregunta 1, con el temporizador corriendo.
    2. Equipo 2 desconectado: alcanzó un toque.
    3. El celular original del equipo 1 mostró el aviso nuevo.
  - El único error de consola vino de la página que arma la vista de celular para la prueba, no de la app.
- **Cierre:** pestaña cerrada, emulador y servidor detenidos, `*-debug.log` borrados.

### Quitar equipos sin representante al iniciar (`fix/escape-equipos-presentes`, sobre `fix/escape-tomar-equipo`, 18/12/2026)
- **Problema (punto 6 de la revisión):** cada equipo recibe una pieza de la sala final. Si se configuraban más equipos que los presentes, la pieza de un equipo ausente no la tenía nadie y los demás tenían que adivinar ese paso. El diálogo de inicio ya avisaba "Hay N equipos sin representante. ¿Iniciar igual?", pero no explicaba esto ni ofrecía arreglarlo.
- **Decisión:** el diálogo explica lo de la pieza y suma una tercera opción, "Quitar N equipos e iniciar". Esa opción baja la cantidad a los equipos con celular, los renumera sin huecos (`team1…teamK`) y después inicia.
  - Se sigue pudiendo "Iniciar igual", para un equipo que llega tarde.
  - Cada equipo conserva el nombre que veía: si el "Equipo 3" pasa a ser el 2.º, se guarda "Equipo 3" como nombre propio. Los nombres propios se mantienen.
  - Solo se quitan los equipos que nunca tuvieron celular. Uno con el celular desconectado se queda, porque puede volver.
  - Si quedarían menos del mínimo (2), la opción no aparece.
- **El celular se reubica solo:** `ownTeamId` busca el equipo que tiene su `deviceId` cuando el guardado ya no es suyo, y guarda el número nuevo. Solo busca si había un equipo guardado: un celular que eligió "No es mi equipo" no vuelve solo al que acaba de soltar. Si no aparece en ningún equipo (lo reemplazaron o lo liberaron), se ve el aviso de siempre.
- **Cambios:**
  - `compactTeams` y `ownTeamId` en `teams.js`, con 8 tests; `teams.js` sigue al 100 %.
  - `removeTeamsWithoutRepresentative` en `escapeDb.js`: transacción sobre la partida, solo en la antesala.
  - `Confirmar` acepta una tercera opción (`alternativa`).
  - Diálogo nuevo en `AntesalaConfig.jsx`; reubicación en `EscapeJuego.jsx`.
- **Verificación:**
  - `npm run verify` pasa C1–C7 (272 tests).
  - Prueba en Chrome sobre el emulador, con la partida TPYB sembrada por `f11-presentes.mjs`. Había 4 equipos: el 2 sin nadie, el 4 llamado "Los Tigres" y el celular del 3 abierto en otra pestaña.
    1. Al apretar "Iniciar desafío" apareció "Quitar 1 equipo e iniciar".
    2. El panel quedó con Equipo 1, Equipo 3 y Los Tigres.
    3. El celular siguió como "Equipo 3" y pasó a la pregunta 1.
    4. En la base quedaron 3 equipos, 3 piezas repartidas entre ellos, sin nodos sueltos, y el celular guardó `team2`.
  - Después de la prueba se le sacó "¿Iniciar igual?" al título cuando hay tres opciones (pasó los controles; no se volvió a mirar en el navegador).
- **Cierre:** pestañas cerradas, emulador y servidor detenidos, `*-debug.log` borrados.

### Sala final con penalización creciente (`fix/escape-sala-final-creciente`, sobre `fix/escape-equipos-presentes`, 18/12/2026)
- **Problema (punto 5 de la revisión):** cada error en la sala final restaba lo mismo y se podía volver a probar enseguida, así que probar las 4 opciones era rápido y barato.
- **Opciones que se plantearon:** una espera después de cada error, una penalización creciente, o las dos juntas.
  - El responsable eligió la **penalización creciente**.
  - En lugar de una espera larga, pidió **unos pocos segundos mostrando la penalización**.
- **Regla nueva:** el k-ésimo error en un mismo paso resta k × la penalización base. Con −6, eso da −6, −12, −18, y cada paso empieza de nuevo. Probar las 4 opciones de un paso puede costar −36.
  - La base se sigue configurando en Ajustes, con la etiqueta "Sala final, primer error de cada paso: resta".
  - El resumen de ajustes dice "sala final −6 (creciente)".
- **Celular (`SalaFinal.jsx`):**
  - La explicación dice "En cada paso, cada error resta más que el anterior: 6, 12, 18… puntos".
  - El aviso muestra lo que restó ese error y cuánto restaría el siguiente.
  - Durante 3 s (`PAUSA_ERROR_MS`), el aviso se ve más grande y las opciones y el botón quedan bloqueados. Es solo visual: al recargar no hay pausa.
- **Puntaje:**
  - `finalRoomPenalty` y `wrongItemPenalty` en `scoring.js`, con 3 tests nuevos y el test del puntaje total actualizado.
  - El panel ("Sala final") usa el mismo cálculo.
  - Los puntajes se derivan, no se guardan, así que una partida en curso se recalcula con la regla nueva.
- **Docs:** spec (tabla, explicación, aviso, HU-6 CA3, dilema del primer equipo) y `03-contenido.md`.
- **Verificación:**
  - `npm run verify` pasa C1–C7 (275 tests).
  - En Chrome sobre el emulador (partida 998R, sembrada con `f11-creciente.mjs`):
    1. Error 1 en el paso 1: −6, aviso grande y 4 opciones bloqueadas; a los 3 s solo quedó bloqueada la descartada.
    2. Error 2 en el mismo paso: −12, total −18.
    3. Acierto y error en el paso 2: −6 otra vez, total −24.
    4. El panel mostró "3 (−24)" y "sala final −6 (creciente)".
    5. Sin errores en la consola.
- **Cierre:** pestaña cerrada, emulador y servidor detenidos, `*-debug.log` borrados.

### Sala final con las imágenes del responsable (`feat/escape-sala-final-imagenes`, sobre `fix/escape-sala-final-creciente`, 18/12/2026)

**Notas del caso de estudio y capturas**
- Al caso de estudio se sumaron la sesión de revisión: una fila en §3, un apartado con lo encontrado y los aprendizajes 11 a 13.
- **Capturas 75 a 92:** al principio la sesión no había guardado imágenes. El responsable preguntó dónde ver capturas para evaluar las decisiones, y se generaron contra el emulador:
  - 75–79: revisión;
  - 80–91: sala final con imágenes;
  - 92: comparación de fondos.

**Las imágenes**
- **Pedido:** el responsable dejó 24 PNG en `src/assets/escape`: puertas, llaves, mapas y luces, 6 de cada una. Pidió usarlas con 6 opciones por categoría y una sola correcta, en este orden: puerta, llave, mapa, luz, código y palabra secreta.
- **Reparto de piezas:** también pidió que cada equipo reciba una pieza al azar. Eso ya se hacía desde el barajado de F10, y se confirmó con dos partidas de 6 equipos: todas las piezas repartidas, y un reparto distinto en cada partida.
- **Contenido (`content.js`):**
  - Cada opción tiene `image`, con el nombre del archivo.
  - Se agregaron 2 opciones por categoría con distractores del taller: puertas violeta IMPONER y amarilla INTERRUMPIR; llaves estrella RUMOR y luna JUICIO; mapas de la ruta adivinada y de la ruta impuesta; luces con lo que ilumina cada una; dos códigos más; CONTROL y VICTORIA. Esos textos los tiene que revisar el responsable.
  - "La linterna" pasó a llamarse "la luz", pero el id sigue siendo `linterna` por las partidas guardadas.
  - Para no delatar la respuesta, la llave correcta no es la del corazón.
- **Barajado:** ahora el orden se valida contra las letras de cada categoría (A–F). Una partida iniciada con 4 opciones se muestra en el orden original.
- **Consecuencia que se avisó:** el candado, la única categoría que no se puede deducir, pasó del paso 3 al 5. Con 4 equipos o menos, todas las categorías se pueden deducir.

**Pasada de diseño (pedida después de preguntar si solo se habían colocado las imágenes)**
- **Celular:**
  - Las opciones se ven en una grilla de 2 × 3, cada una sobre una escena de alto fijo, así llaves anchas y puertas altas quedan parejas.
  - El aviso y el botón quedan fijos abajo, y el botón dice qué opción se eligió.
  - La franja del ítem encontrado es más compacta.
  - Elegida: azul con tilde. Descartada: gris, punteada y con cruz.
- **Estilo:** el candado y la palabra secreta se redibujaron en SVG con el estilo de las imágenes.
- **Panel y referencia:** muestran miniaturas de las piezas. El ícono de la luz pasó a ser una lamparita.
- **Proyector:** no muestra qué pieza tiene cada equipo. Sería una pista, como la que se quitó en F10.
- **WebP:** `npm run convert:escape` las genera (el script de conversión se generalizó sin cambiar lo que hace para `/emocion`). Pasaron de 2,9 MB a 568 KB, y el build lleva solo las WebP.
- **Control de alcance:** se permitió `src/assets/escape/` en `check-scope`.

**Contraste del fondo (pregunta del responsable)**
- El primer fondo era crema y se confundía con las partes claras de las imágenes (marcos, papel, cera). El contraste medido iba de 1,05 a 1,25.
- Se compararon cuatro fondos en el navegador (captura 92) y se eligió un gris azulado frío con contorno de sombra. La separación sale del tono y de la silueta, porque ningún fondo claro llega a 3:1 contra el crema.
- La opción elegida pasó a un azul más saturado, para no confundirse con el fondo nuevo.
- Las variables `--sf-escena` y `--sf-contorno` están en `escape-comun.css`.
- Se rehicieron las capturas afectadas.

**Imagen de victoria**
- El responsable agregó `Open blue door victory.png`. Se renombró `victoria.png` y el juego la usa en "¡Escaparon!"; el SVG queda de respaldo.
- El script de conversión suma `--max 512`: pasó de 1254 px y 850 KB a 512 px y 24 KB.

**Verificación**
- `npm run verify` pasa C1–C7 (276 tests): el contenido controla 6 opciones distintas y una sola correcta, y que cada imagen exista en PNG y en WebP.
- Navegador: las seis categorías, los estados, el panel, la referencia y un celular de 360 × 640. Sin errores en la consola.

**Tropiezo**
- Para comparar fondos se levantó el servidor sin `VITE_FIREBASE_DATABASE_URL`, así que apuntaba a la base de producción.
- Solo se abrió la pantalla de ingresar código, que no lee ni escribe hasta enviar un código, y se reemplazó enseguida. No se tocaron datos.
- Se reinició apuntando al emulador antes de abrir cualquier partida.
- **Regla para las próximas veces:** el servidor de pruebas se levanta siempre con la variable del emulador, aunque sea para mirar imágenes.

**Cierre:** pestañas cerradas, emulador y servidor detenidos, `*-debug.log` borrados.

### Caso de estudio y nombres de la sala final (`docs/escape-caso-imagenes`, sobre `feat/escape-sala-final-imagenes`, 18/12/2026)
- **Caso de estudio:** se sumaron la fila «Sala final con imágenes del responsable» en §3, un apartado con lo que pasó en la sesión y los aprendizajes 14 a 17. Los aprendizajes tratan de las preguntas cortas del responsable que encontraron trabajo inconcluso, de medir antes de opinar sobre diseño, de integrar arte ajeno y de registrar los errores del propio agente. Se corrigió la línea que decía «sin capturas guardadas», porque ya estaban (75 a 79).
- **Nombres pedidos por el responsable:**
  - «Farol de camping» pasó a «Farol» (sigue «Farol antiguo», que se distingue igual).
  - «Llave de la estrella» pasó a «Llave estrella».
  - El agente preguntó si llevar las otras llaves al mismo formato y el responsable dijo que sí: quedaron «Llave trébol», «Llave pica», «Llave corazón», «Llave rombo» y «Llave luna».
  - Los cambios están en `content.js`, en su copia en `docs/` y en `03-contenido.md`.
  - Las capturas 80 a 92 muestran todavía los nombres viejos; no se rehicieron.
- **Verificación:** `npm run verify` pasa C1–C7 (276 tests).

### Pendiente
1. Revisar F6, F7, F8 (no son ★; pasos en `PROGRESO.md`) y Ajustes (§Ajustes).
2. F9 ★: **ensayo general con el equipo docente** (lista en `PROGRESO.md` §F9).
3. F10 en revisión: recorrer los pasos de `PROGRESO.md` §F10 (incluido el barajado).
4. En producción: cambiar la opción D de la pregunta 1 del banco a "Todas las otras respuestas" desde `/escape/preguntas` (el valor por defecto no cambia el banco ya guardado). Revisar también en `/escape/ajustes` que la sala final reste 6.
5. Abrir los PRs en orden: F0 → F5, Ajustes, F6, F7, F8, F9, F10, `fix/escape-desempate-conexion`, `fix/escape-tomar-equipo`, `fix/escape-equipos-presentes`, `fix/escape-sala-final-creciente`, `feat/escape-sala-final-imagenes` y `docs/escape-caso-imagenes`.
8. Revisar los textos nuevos de la sala final (dos opciones más por categoría) y, si se quiere, generar `candado.png` y `palabra.png` en el estilo de las demás.
6. Antes de usarlo en clase: integrar a `main` (Netlify publica `main`), confirmar `VITE_ADMIN_PIN` en Netlify y abrir la presentación desde la dirección publicada (el QR usa esa dirección).
7. Ya se arreglaron todos los puntos de la revisión "qué puede fallar en la práctica", salvo los menores aceptados (salida registrada después del cierre; reglas abiertas).
