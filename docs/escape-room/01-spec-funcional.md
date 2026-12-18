# Desafío: Comunicación Efectiva · Especificación funcional

> Fuente del contenido: `COMUNICACIÓN - Dinámica ESCAPE ROOM.docx` y `ESCAPE ROOM.pptx` (proyecto "juego - taller de competencias y comunicacion").
> Este documento dice **qué** hace el juego. El **cómo** está en `02-diseno-tecnico.md`. Las preguntas y los ítems están en `03-contenido.md` y en `content.js`.

## 1. Objetivo

Es un taller presencial. Sus objetivos son comprender conceptos de comunicación, aplicarlos a situaciones concretas y analizar el impacto de las percepciones, las creencias y los sesgos.

El juego reemplaza los 3 Microsoft Forms + QR que preveía el docx por una sala nueva de la app existente (`UteWordDisplay`), que se suma en el Hub a "¿Cómo me siento hoy?" y "Retroalimentación del curso". Los datos se guardan en el **mismo Firebase** que ya usan esas salas.

## 2. Partidas y vistas

Cada taller juega una **partida**. Puede haber **varias partidas en simultáneo** (talleres en paralelo), totalmente aisladas entre sí: cada una tiene sus propios equipos, respuestas, puntajes y podio. Cada partida se identifica con un **código** corto (por ejemplo `K7MP`), que va en la URL y, por lo tanto, en el QR.

| # | Vista | Quién la usa | Dispositivo | Ruta |
|---|---|---|---|---|
| 0 | **Partidas** (crear / elegir) | Facilitador/a | Notebook (con PIN) | `/escape` |
| 1 | **Presentación + QR** | Todo el salón | Proyector | `/escape/{codigo}` |
| 2 | **Panel del facilitador** (antesala + juego) | Facilitador/a | Notebook (con PIN) | `/escape/{codigo}/facilitador` |
| 3 | **Cuestionario / juego** | El representante de cada equipo | Celular | `/escape/{codigo}/jugar` |
| 4 | **Preguntas** (banco de preguntas) | Docente / facilitador | Notebook (con PIN) | `/escape/preguntas` |

Cada equipo elige **un representante**, que escanea el QR con su celular. Hay un solo celular por equipo.

### Vista 0: Partidas

- Pide el PIN (`VITE_ADMIN_PIN`).
- **"Crear partida"**: pide un nombre opcional (por ejemplo "Taller Paysandú – mañana"), genera el código y lleva al panel de esa partida.
- Lista de **partidas vigentes** con nombre, código, fecha de creación, "Vence en N días" y estado (en espera / en juego / finalizada). Tiene los botones "Abrir panel", "Abrir presentación" y "Eliminar" (este último pide confirmación).
- Las partidas vencidas no aparecen en la lista.
- Botón **"Preguntas"**, que lleva a la vista 4.

### Vista 4: Preguntas (banco de preguntas)

Es el menú donde el docente **agrega, edita, quita y ordena** las preguntas del juego.

- **Un solo banco general**, compartido por todas las partidas. **No vence**: es contenido del taller, no datos de los participantes, así que la regla de los 7 días no se le aplica.
- La primera vez se carga con las 7 preguntas originales del docx y la de desempate.
- **Cada partida copia las preguntas del banco al tocar "Iniciar desafío".** Desde ese momento, editar el banco **no afecta** a esa partida, aunque esté en juego. Las partidas que se inicien después usan la versión nueva.

**Lista:**
- Muestra las preguntas en orden, con su número, el texto (recortado), la cantidad de correctas ("1 correcta" / "2 correctas") y los botones **"Editar"**, **"Subir" / "Bajar"** y **"Quitar"** (este último pide confirmación: "¿Quitar la pregunta N? No se puede deshacer.").
- Botón **"Agregar pregunta"**, que la agrega al final y abre el formulario.
- Una sección aparte, **"Pregunta de desempate"**, con una sola pregunta que se edita pero no se quita.
- Botón **"Restaurar preguntas originales"**, que pide confirmación y reemplaza todo el banco por las preguntas del docx.
- Límites: entre **1 y 20 preguntas**. "Quitar" se deshabilita si queda una sola, y "Agregar" si ya hay 20.

**Formulario de una pregunta:**
| Campo | Obligatorio | Límite |
|---|---|---|
| Situación (contexto previo, por ejemplo "El supervisor explica una tarea…") | No | 400 caracteres |
| Pregunta | Sí | 300 |
| Opciones A, B, C y D: **siempre 4**, sin repetirse | Sí | 120 cada una |
| Correctas: una casilla por opción. **Se puede marcar una o varias** | Al menos 1 | — |
| Argumento de referencia (lo que el facilitador compara con el argumento del equipo) | No | 800 |

- **"Guardar"** valida y muestra los errores junto a cada campo, en español (por ejemplo "Marcá al menos una opción correcta."). **"Cancelar"** descarta los cambios.
- Si se marcan las 4 opciones como correctas, se guarda igual, pero con el aviso "Todas las opciones están marcadas como correctas: nadie puede equivocarse."
- **"Ver como en el celular"**: una vista previa de la pregunta tal como la va a ver el equipo.

**Varias correctas:** el equipo sigue eligiendo **una sola** opción, y vale **cualquiera** de las marcadas como correctas. El celular no avisa que hay más de una. Sirve para las preguntas en las que más de una opción es defendible (ver `03-contenido.md`).

### Vencimiento: 7 días como máximo

- Una partida **vence a los 7 días de creada**. Desde ese momento nadie puede verla ni escribir en ella, aunque tenga el link o el código.
- Los datos vencidos se **borran automáticamente** (ver `02-diseno-tecnico.md` §4.2).
- Si alguien abre una partida vencida o eliminada, ve: "Esta partida ya no está disponible. Las partidas duran 7 días."
- El facilitador puede eliminar una partida antes de que venza.

## 3. Reglas del juego (fuente de verdad para el desarrollo)

| Regla | Valor |
|---|---|
| Equipos | **3 por defecto**; el facilitador puede elegir **de 2 a 6** en la antesala, antes de iniciar |
| Preguntas | Las del **banco** (7 por defecto, de 1 a 20), de opción múltiple A–D, más 1 de desempate. Cada partida usa la copia que tomó al iniciar. Una pregunta puede tener **varias correctas**: cualquiera de ellas vale |
| Ritmo | Cada equipo avanza a su ritmo, **una pregunta por pantalla**, sin volver atrás |
| Responder | El equipo elige una opción. **Si es incorrecta, resta 3 y reintenta** (la opción descartada queda deshabilitada) hasta acertar. Las respuestas incorrectas **no piden argumento** |
| Argumentar | **Solo después de acertar**, el equipo escribe por qué es la correcta |
| Tiempo | **1 minuto para responder** (incluye los reintentos) y **4 minutos para argumentar**. Si se vence cualquiera de los dos, **−3 una sola vez por pregunta**. Se puede seguir respondiendo o argumentando fuera de tiempo |
| Puntos por pregunta | **+4** por la respuesta correcta (automático) · **+6** si el facilitador aprueba el argumento · **−3** por cada respuesta incorrecta · **−3** si se venció el tiempo |
| Ajustes | El facilitador puede sumar o restar puntos a un equipo en cualquier momento, con un motivo |
| Sala final | Al terminar todas las preguntas, cada equipo **recibe un ítem correcto** (uno la puerta, otro la llave, otro el código del candado…). Después tiene que **elegir en orden** la opción correcta de **cada categoría**. Cada elección incorrecta **resta cada vez más dentro del mismo paso: 6, 12, 18** |
| Escapar | Un equipo escapa cuando acierta **todas** las categorías |
| Ganador | **El mayor puntaje entre los equipos que escaparon.** Si hay empate, gana el primero que acierta la pregunta de desempate |

**Rango de puntos por pregunta:** el máximo es 10 (4 + 6). No hay piso: cada error resta 3 y el tiempo vencido resta 3 una vez más.

## 4. Vista 3: Cuestionario (celular)

1. **Elegir equipo.** Después de escanear el QR (que trae el código de la partida) aparece "¿De qué equipo sos representante?", con los equipos configurados. El celular recuerda la elección **para esa partida**: si se recarga, vuelve al mismo punto.
2. **Espera.** "Esperando que el facilitador inicie el desafío…". Si el facilitador cambia los equipos en la antesala, la lista se actualiza sola.
3. **Pregunta N de M: etapa de respuesta** (M = cantidad de preguntas de la partida)
   - Muestra "Pregunta N de M", la situación (si la hay), la pregunta, las opciones A–D y el temporizador **"Tiempo para responder: 1:00"**.
   - Tocar una opción la selecciona; **"Responder"** la envía.
   - **Incorrecta:** aparece "Incorrecta · −3 puntos", la opción queda tachada y deshabilitada, y el equipo elige otra. El temporizador **sigue corriendo**.
   - Si el temporizador llega a 0: aparece "Tiempo agotado · −3 puntos", pero el equipo puede seguir respondiendo.
4. **Pregunta N de M: etapa de argumento** (solo después de acertar)
   - "¡Correcta! +4 puntos", y debajo, "Expliquen por qué esta es la respuesta correcta".
   - Campo de argumento (entre 10 y 280 caracteres), temporizador **"Tiempo para argumentar: 4:00"** y botón **"Enviar argumento"**.
   - Si el temporizador llega a 0: aparece "Tiempo agotado". Si en esta pregunta todavía no se descontó el tiempo, también "−3 puntos". El equipo puede enviar igual.
   - Después de enviar: "Argumento enviado. El facilitador lo va a evaluar (hasta +6 puntos)." y el botón **"Siguiente pregunta"** (después de la última dice **"Ir a la sala final"**).
   - El celular **no** muestra el argumento de referencia ni si el argumento fue aprobado.
5. **Sala final**
   - **Ítem encontrado:** "Su equipo encontró: 🗝️ Llave dorada (grabado: RETROALIMENTACIÓN)". Queda **siempre visible** arriba, para poder compartirlo con otros equipos.
   - Explicación: "Para escapar tienen que elegir la opción correcta de cada categoría, en orden. En cada paso, cada error resta más que el anterior: 6, 12, 18… puntos." (F11: penalización creciente; la pista sobre los otros equipos se quitó en F10)
   - Muestra **"Paso K de N"** con el ícono y la pregunta de la categoría (por ejemplo, 🚪 "¿Por qué puerta salen?") y sus opciones como tarjetas (nombre + detalle).
   - **Incorrecta:** aparece "No es esta · −6 puntos. Un nuevo error en este paso resta 12." (con el valor de ese error), la tarjeta queda deshabilitada y, durante 3 segundos, las opciones quedan bloqueadas con la penalización destacada. Después el equipo elige otra.
   - **Correcta:** "¡Correcto!" y se pasa al paso siguiente. Arriba se ven los pasos ya resueltos.
   - La categoría del ítem propio también hay que elegirla (es un acierto seguro).
6. **Pantalla de finalización:** "¡Escaparon! Salieron en el puesto N.º X." No muestra puntajes.
7. **Desempate** (solo si el facilitador lo lanza y el equipo está empatado): aparece la pregunta de desempate, con un solo intento. Gana el primero que acierta.

## 5. Vista 1: Presentación + QR (proyector)

- Título "Desafío: Comunicación Efectiva", el nombre de la partida, el código visible y el QR hacia `/escape/{codigo}/jugar` (se reutiliza `QrPanel`, que se puede ocultar).
- Una tarjeta por equipo con:
  - nombre y estado de conexión ("Sin representante" / "Conectado");
  - avance: una marca por pregunta más la sala final (hecha / actual / pendiente), **sin distinguir aciertos de errores**;
  - estado: "Esperando inicio", "Pregunta N de M", "Argumentando pregunta N", "Sala final: paso K de N" o "¡Escapó! (1.º)".
- **Nunca muestra** puntajes, respuestas, ítems ni temporizadores individuales.
- Al finalizar, el facilitador puede mostrar el **podio** (§6.2): primero los equipos que escaparon, ordenados por puntaje; después los que no escaparon, con la leyenda "No escaparon".

## 6. Vista 2: Panel del facilitador

Pide el PIN (`VITE_ADMIN_PIN`). Tiene dos momentos: la **antesala** (antes de iniciar) y el **juego** (después de iniciar).

### 6.1 Antesala de configuración (estado "en espera")

Mientras el facilitador configura, la presentación ya muestra el QR, así que los representantes se pueden ir conectando.

- **Cantidad de equipos:** selector de 2 a 6, con 3 por defecto. La cantidad define también cuántas categorías tiene la sala final (una por equipo). Al lado se muestra la lista, por ejemplo: "Sala final: 🚪 puerta · 🗝️ llave · 🔒 candado".
- **Nombres de equipos:** un campo por equipo, con "Equipo N" por defecto y un máximo de 24 caracteres. Si queda vacío, vuelve a "Equipo N".
- **Representantes:** "Conectado" / "Sin representante" junto a cada equipo, con un botón **"Desconectar"** que libera el equipo (su celular vuelve a "elegir equipo").
- **No se puede bajar la cantidad** si un equipo que quedaría afuera tiene un representante conectado. Se avisa: "El Equipo 5 ya tiene un representante conectado. Desconectalo antes de quitar el equipo."
- Los cambios se guardan al instante y se ven en vivo en la presentación y en los celulares.
- **Preguntas:** "Esta partida va a usar las N preguntas del banco" y un link "Editar preguntas" (abre la vista 4 en otra pestaña). Las preguntas se copian al iniciar.
- **"Iniciar desafío"**: si hay equipos sin representante, pide confirmación ("Hay N equipos sin representante. ¿Iniciar igual?"). Al iniciar, la configuración queda **bloqueada**. "Reiniciar partida" vuelve a la antesala y conserva la última configuración.

### 6.2 Juego (después de iniciar)

**a) Control:** el encabezado muestra el nombre de la partida, el código, "Vence el {fecha}" y un link a "Partidas". Botones: "Finalizar desafío" · "Mostrar podio en la presentación" · "Reiniciar partida" (con confirmación: borra equipos y respuestas, y conserva el código, el nombre, la configuración y la fecha de vencimiento original; no afecta a otras partidas ni a otras salas).

**b) Respuestas en vivo** (la zona principal):
- Una columna por equipo (hasta 3 en pantalla; con más equipos, desplazamiento horizontal o filtro por equipo). Todo aparece **en el momento** en que pasa, sin recargar.
- Una tarjeta por pregunta y por equipo, que se va completando:
  - **mientras responde:** las opciones intentadas, con ✗ y la hora de cada una, y el tiempo transcurrido de la etapa;
  - **al acertar:** "Correcta en el intento N (0:48)" y los puntos automáticos (+4, −3 × errores);
  - **al argumentar:** el argumento del equipo y, al lado, el **argumento de referencia** (si la pregunta lo tiene) para comparar, con el tiempo que tardó;
  - **tiempo:** si se venció alguna etapa, "Fuera de tiempo · −3" y un botón **"Anular penalización"** (por ejemplo, si el atraso fue culpa de la conexión);
  - **evaluación:** **"Aprobar (+6)"** / **"No aprobar (0)"**, que se pueden cambiar.
- Estados de la tarjeta: **Respondiendo** → **Argumentando** → **Por evaluar** (resaltada) → **Evaluada**. Las tarjetas por evaluar van arriba, con el contador "N argumentos por evaluar".

**c) Sala final:** por equipo, el ítem que recibió, el paso en el que está, las elecciones incorrectas (−3 cada una) y si escapó, con su puesto.

**d) Puntajes:** tabla por equipo con el total y su desglose (aciertos, argumentos, errores, tiempo, sala final, ajustes) y un botón **"Ajustar puntos"** (valor ± y motivo obligatorio). Ranking: primero los que escaparon, por puntaje.

**e) Desempate:** botón "Lanzar desempate", que se habilita cuando hay empate en el primer puesto **entre los equipos que escaparon**. Muestra quién respondió y quién ganó.

**Referencia (plegable):** las respuestas correctas, los argumentos de referencia y la opción correcta de cada categoría de la sala final, para ayudar a un equipo trabado.

## 7. Historias de usuario y criterios de aceptación

**HU-1 Conectarse.** Como representante, quiero elegir mi equipo al escanear el QR.
- CA1: El QR abre `/escape/{codigo}/jugar` y se listan los equipos configurados.
- CA2: Al recargar, el celular vuelve al mismo equipo y al mismo punto (pregunta, etapa o paso de la sala final).
- CA3: Si el equipo ya tiene representante en otro celular, se avisa "Este equipo ya tiene un representante conectado" y se ofrece "Continuar en este celular".
- CA4: La presentación muestra el equipo como "Conectado".

**HU-2 Responder.** Como representante, quiero responder cada pregunta hasta acertar.
- CA1: "Responder" se deshabilita si no hay ninguna opción elegida.
- CA2: Una respuesta incorrecta resta 3, tacha la opción y permite elegir otra. No pide argumento.
- CA3: Una respuesta correcta suma 4 y pasa a la etapa de argumento.
- CA4: No hay forma de volver a una pregunta anterior.
- CA5: Un doble toque no genera dos intentos.

**HU-3 Argumentar.** Como representante, quiero justificar la respuesta correcta.
- CA1: El campo de argumento aparece solo después de acertar.
- CA2: "Enviar argumento" se deshabilita si el texto tiene menos de 10 caracteres. El máximo es 280.
- CA3: El argumento se envía una sola vez y después no se puede editar.

**HU-4 Tiempos.** Como representante, quiero saber cuánto tiempo me queda en cada etapa.
- CA1: La etapa de respuesta tiene 1:00 desde que se muestra la pregunta, con los reintentos incluidos. La etapa de argumento tiene 4:00 desde que se acierta.
- CA2: Recargar no reinicia los temporizadores.
- CA3: Si se vence una etapa, se ve "Tiempo agotado" y se puede seguir.
- CA4: La penalización por tiempo es −3 **una sola vez por pregunta**, aunque se venzan las dos etapas.
- CA5: El temporizador del celular y el tiempo que ve el facilitador coinciden (±1 s).

**HU-5 Seguir en vivo y evaluar.** Como facilitador, quiero ver qué hace cada equipo en el momento y evaluar sus argumentos.
- CA1: Cada intento y cada argumento aparecen en el panel en menos de 2 s, sin recargar.
- CA2: El argumento del equipo se ve junto al argumento de referencia. Si la pregunta no tiene uno, dice "Sin argumento de referencia".
- CA3: "Aprobar (+6)" / "No aprobar (0)" se pueden cambiar después, y el total se recalcula al instante.
- CA4: "Anular penalización" quita el −3 por tiempo de esa pregunta (y se puede deshacer).
- CA5: "Ajustar puntos" exige un valor y un motivo.

**HU-6 Sala final.** Como representante, quiero usar lo que encontraron todos los equipos para escapar.
- CA1: Al terminar la última pregunta, el equipo ve su ítem encontrado, siempre visible.
- CA2: Las categorías aparecen en orden, una por paso. Hay tantas como equipos.
- CA3: Una elección incorrecta resta k × 6 (k = errores en ese paso, contando este) y deshabilita esa opción. Una correcta pasa al paso siguiente.
- CA4: Al acertar la última categoría, el equipo escapa y ve la pantalla de finalización con su puesto de salida.
- CA5: El equipo k recibe siempre el ítem de la categoría k (equipo 1 → la primera, y así).

**HU-7 Presentación.** Como participante, quiero ver el avance de todos los equipos en la pantalla grande.
- CA1: Se ven la conexión, el avance y el estado de cada equipo en tiempo real.
- CA2: No se ven puntajes, respuestas, aciertos, ítems ni argumentos (salvo el podio al final, cuando el facilitador lo muestra).

**HU-8 Ganador y desempate.** Como facilitador, quiero saber quién ganó.
- CA1: El ranking ordena primero a los que escaparon, por puntaje, y después a los que no escaparon.
- CA2: "Lanzar desempate" se habilita solo si hay empate en el primer puesto entre los que escaparon.
- CA3: Solo los equipos empatados ven la pregunta. Gana el primero que acierta, y se muestra en el panel y en el podio.
- CA4: Si nadie escapó, el podio dice "Ningún equipo logró escapar" y muestra el ranking por puntaje.

**HU-9 Idioma.** Como participante, quiero toda la interfaz en español.
- CA1: No aparece ningún texto en inglés en ninguna vista: botones, estados, errores, títulos de pestaña, `alt` ni `aria-label` (ver `02-diseno-tecnico.md` §8).

**HU-10 Crear partida.** Como facilitador, quiero crear una partida para mi taller.
- CA1: Desde `/escape`, con PIN, "Crear partida" genera un código único de 4 caracteres sin caracteres ambiguos y abre la antesala de esa partida.
- CA2: El código no repite el de ninguna partida vigente.
- CA3: Un celular que entra a `/escape/jugar` sin código ve un campo "Código de partida" como alternativa al QR.

**HU-11 Partidas simultáneas.** Como organización, quiero correr varios talleres a la vez sin que se mezclen.
- CA1: Dos partidas en paralelo no comparten equipos, respuestas, puntajes, desempate ni podio.
- CA2: Un celular que jugó en una partida y escanea el QR de otra empieza de cero en la nueva.
- CA3: Reiniciar o eliminar una partida no afecta a las demás.

**HU-12 Vencimiento.** Como organización, quiero que los datos de cada partida duren 7 días como máximo.
- CA1: A los 7 días de creada, la partida no se puede leer ni escribir. Lo bloquean las reglas de Firebase, no solo la interfaz.
- CA2: Las partidas vencidas no aparecen en la lista.
- CA3: Los datos vencidos se borran automáticamente (`02-diseno-tecnico.md` §4.2).
- CA4: Al abrir una partida vencida se ve "Esta partida ya no está disponible. Las partidas duran 7 días."

**HU-13 Configurar equipos.** Como facilitador, quiero elegir cuántos equipos juegan antes de empezar.
- CA1: Una partida nueva arranca con 3 equipos, del "Equipo 1" al "Equipo 3".
- CA2: En la antesala se puede elegir de 2 a 6 equipos y cambiarles el nombre, y los cambios se ven al instante.
- CA3: No se puede quitar un equipo que tiene representante conectado. "Desconectar" lo libera.
- CA4: Después de iniciar, la cantidad y los nombres no se pueden cambiar.
- CA5: La sala final tiene una categoría por equipo y cada equipo recibe el ítem correcto de una categoría distinta.

**HU-15 Editar el banco de preguntas.** Como docente, quiero agregar, quitar, editar y ordenar las preguntas.
- CA1: `/escape/preguntas` pide el PIN y lista las preguntas del banco en orden.
- CA2: "Agregar pregunta" abre un formulario con situación (opcional), pregunta, 4 opciones, casillas de correctas y argumento de referencia (opcional).
- CA3: No se puede guardar sin pregunta, con alguna opción vacía, con opciones repetidas o sin ninguna correcta. Los errores aparecen en español junto a cada campo.
- CA4: Se pueden marcar varias correctas.
- CA5: "Subir" y "Bajar" cambian el orden, que se respeta en las partidas nuevas.
- CA6: "Quitar" pide confirmación. No se puede bajar de 1 pregunta ni pasar de 20.
- CA7: La pregunta de desempate se edita en su propia sección y no se puede quitar.
- CA8: "Restaurar preguntas originales" pide confirmación y deja el banco como en el docx.
- CA9: "Ver como en el celular" muestra la pregunta tal como la va a ver el equipo.

**HU-16 Copia por partida.** Como docente, quiero editar preguntas sin romper un taller que está en curso.
- CA1: Al tocar "Iniciar desafío", la partida copia las preguntas y el desempate del banco.
- CA2: Editar, agregar o quitar preguntas del banco no cambia ninguna partida ya iniciada: ni lo que ven los celulares ni el puntaje.
- CA3: "Reiniciar partida" descarta la copia, y la próxima vez que se inicie se copia el banco actual.

**HU-17 Varias correctas.** Como docente, quiero aceptar más de una respuesta en las preguntas ambiguas.
- CA1: Si una pregunta tiene B y D marcadas como correctas, elegir B o elegir D suma +4 y pasa a la etapa de argumento.
- CA2: El panel del facilitador muestra todas las correctas de la pregunta.

**HU-14 Reiniciar.** Como facilitador, quiero dejar la partida lista para otro grupo.
- CA1: "Reiniciar partida" borra los equipos conectados, los intentos, los argumentos, las evaluaciones, los ajustes, la sala final y el estado. Conserva el código, el nombre, la configuración y el vencimiento original.
- CA2: No afecta a otras partidas ni a `/emocion` ni a `/opinion`.

## 8. Decisiones tomadas por el analista (confirmar)

1. **El temporizador de respuesta incluye los reintentos.** Si un equipo falla dos veces y acierta al minuto y diez, se venció el tiempo.
2. **El tiempo se descuenta automáticamente** y el facilitador lo puede anular (por ejemplo, si el atraso fue por problemas de conexión).
3. **La aprobación del argumento es de todo o nada:** +6 o 0. Para un punto intermedio, el facilitador usa "Ajustar puntos".
4. **El ítem que recibe cada equipo depende de su número, no de su orden de llegada.** El equipo 1 siempre recibe la primera categoría. Es más simple y predecible, y el facilitador sabe de antemano quién tiene qué.
5. **Las categorías se resuelven en un orden fijo** (puerta → llave → candado → …), igual para todos.
6. **Algunos ítems se pueden deducir a partir de lo aprendido** (la puerta "COMPRENDER", la llave "RETROALIMENTACIÓN"). Otros, como el código del candado, no se pueden adivinar. Así, un equipo puede arriesgarse a adivinar, pero sale más barato hablar con los otros equipos. Ver `03-contenido.md`.
7. **El celular no muestra el argumento de referencia ni si el argumento fue aprobado.** El facilitador trabaja los argumentos en el cierre.
8. **El primer equipo en llegar a la sala final** solo conoce su propio ítem: para lo demás, adivina (pagando −6, −12, −18 por errores sucesivos en el mismo paso) o espera a los otros. Ese dilema es parte del juego.
9. **El banco tiene un solo nivel:** no hay bancos distintos por docente ni por taller. Todos los que tienen el PIN editan el mismo banco. Si dos personas editan la misma pregunta a la vez, queda guardada la última que toca "Guardar".
10. **Las preguntas no se pueden editar dentro de una partida.** Para usar otras preguntas en un taller, se edita el banco antes de iniciar.
11. **Los ítems de la sala final no se editan desde el menú:** están en `content.js`. Además, algunos son "deducibles" porque se apoyan en las preguntas originales (por ejemplo, la puerta COMPRENDER sale de la pregunta 2). Si el banco cambia mucho, esa pista se pierde, pero el juego funciona igual.

## 9. Fuera de alcance

- Autenticación real: el PIN es una barrera de uso, no de seguridad.
- Ocultar las respuestas en el código del cliente: están en el bundle. Se acepta para un taller presencial.
- Cuentas de facilitador: cualquiera que tenga el PIN ve y gestiona todas las partidas vigentes.
- Exportar resultados.
