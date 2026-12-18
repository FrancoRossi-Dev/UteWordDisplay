# Caso de estudio · «Desafío: Comunicación Efectiva»

Carpeta de material para escribir más adelante el caso de estudio y llevar el registro del avance.
Tiene **capturas** (`capturas/`) y **notas** (este archivo). Se completa al cerrar cada etapa.

> Para el detalle técnico: `../PROGRESO.md` (estado y evidencia por etapa), `../DECISIONES.md` (cada decisión con su porqué) y `../log.md` (bitácora de las sesiones).

---

## 1. Contexto

- **Qué es:** una sala nueva de la app de pantallas en vivo de UTE (`/emocion`, `/opinion`). Es un juego de trivia por equipos con una sala de escape final, para un taller presencial de comunicación efectiva.
- **Antes:** el taller usaba 3 Microsoft Forms con QR, sin puntaje en vivo ni coordinación entre equipos.
- **Cómo se juega:** el facilitador crea una partida, la proyecta con un QR, cada equipo se conecta con un celular, responde preguntas con tiempo, argumenta y al final cada equipo tiene una pieza de la salida, así que tienen que hablar entre ellos para escapar.
- **Restricciones:** sin backend (solo Firebase Realtime Database y Netlify), en el mismo proyecto Firebase que ya está en producción, interfaz estrictamente en español, partidas que se borran a los 7 días.

## 2. Cómo se trabajó

- **Especificación primero.** Antes de escribir código había 4 documentos: spec funcional, diseño técnico, contenido y plan de desarrollo en 10 etapas (F0–F9), cada una con criterios de aceptación.
- **Desarrollo con un agente (Claude Code)** que sigue el plan etapa por etapa. Una persona aprueba en los puntos de control ★ (F3, F5 y F9) y hace todo lo que toca producción: publicar las reglas de Firebase y probar con el PIN real.
- **Controles automáticos en cada etapa** (`npm run verify`): compila, tests, cobertura ≥ 90 % de la lógica, lint, chequeo de textos en inglés en la interfaz, chequeo de que no se tocaron archivos fuera del alcance y reglas de arquitectura (por ejemplo, la hora siempre sale del servidor).
- **Pruebas en tres niveles:** tests unitarios de la lógica pura, scripts de integración contra el **emulador** de Firebase (y contra el proyecto real solo con permiso) y recorrido en el navegador.
- **Una rama por etapa** (`feat/escape-fN-…`) sobre `feature/escape-room`.

## 3. Registro del avance

| Etapa | Fecha | Qué quedó funcionando | Tests |
|---|---|---|---|
| F0 · Base de calidad | 15/12/2026 | Controles C1–C7, documentos en el repo, `content.js` | 40 |
| F1 · Dominio | 15/12/2026 | Puntaje, ranking, desempate, códigos de partida, vencimiento (lógica pura) | 90 |
| F2 · Banco de preguntas | 15/12/2026 | Editor de preguntas con validación por campo, varias correctas, vista previa del celular | 113 |
| F3 · Partidas ★ | 15–16/12/2026 | Crear/listar/eliminar partidas, presentación con QR, reglas con vencimiento a 7 días, publicadas y probadas en producción | 123 + 16 de reglas |
| F4 · Antesala | 16/12/2026 | Configurar equipos, conectar celulares, presencia en vivo, iniciar copiando el banco | 148 + 16 de reglas |
| F5 · Cuestionario ★ | 16/12/2026 | Responder y argumentar en el celular con temporizadores, avance en la presentación | 169 + 16 de reglas |
| Ajustes (pedido extra) | 16/12/2026 | Tiempos y puntos editables desde una pantalla, copiados en cada partida al iniciar | 184 + 16 de reglas |
| F6 · Panel en vivo | 16/12/2026 | El facilitador ve cada intento y argumento en vivo, evalúa, anula penalizaciones y ajusta puntos | 207 + 16 de reglas |
| F7 · Sala final | 16/12/2026 | Cada equipo recibe un ítem, los comparten en voz alta y escapan eligiendo en orden; puesto de salida en el celular, la presentación y el panel | 220 + 16 de reglas |
| F8 · Cierre | 16/12/2026 | Finalizar, desempate con un solo intento, podio en la pantalla grande y reinicio para el siguiente grupo | 233 + 16 de reglas |
| F9 · Pulido y entrega ★ | 16/12/2026 | Idioma, proyector de 2 a 6 equipos sin desplazar (de 720p a 1080p), animaciones de «falló» y «acertó», movimiento reducido y documentación. Falta el ensayo general | 233 + 16 de reglas |
| F10 · Rediseño tras la prueba manual | 17/12/2026 | Íconos en lugar de emojis, ilustraciones propias para la sala final, diseño con tokens y superficies sólidas, panel que no salta al evaluar, victoria sin puesto ni puntos, sala final sin pista y proyector sin orden de salida. En revisión | 244 + 16 de reglas |
| Revisión «qué puede fallar en la práctica» | 18/12/2026 | Desempate que no se traba, aviso de «Sin conexión», barrera para no quitarle el equipo a otro, quitar equipos ausentes al iniciar, penalización creciente en la sala final | 275 + 16 de reglas |
| Sala final con imágenes del responsable | 18/12/2026 | Imágenes propias en las puertas, llaves, mapas, luces y la victoria; 6 opciones por categoría; pantalla del paso pensada para 6 opciones; fondo con contraste suficiente; WebP | 276 + 16 de reglas |

### F0–F1 · Base y dominio
- La lógica del juego (puntaje, tiempos, ranking) quedó en funciones puras que reciben «ahora» como parámetro: se puede testear y el −3 por tiempo aparece en vivo sin guardar nada.
- Problemas: `0 × −3` daba `−0` en JavaScript; la cobertura contaba cada archivo dos veces porque Windows a veces escribe la unidad `c:` y a veces `C:`.

### F2 · Banco de preguntas
- El docente edita un banco único; cada partida **copia** las preguntas al iniciar, así editar no rompe un taller en curso.
- Problema real: la base de producción rechazaba la escritura. Hubo que publicar una regla mínima (lo hizo el responsable del proyecto, no el agente).
- Capturas 02–04.

### F3 · Partidas y vencimiento ★
- Códigos de 4 caracteres sin letras ambiguas; dos partidas creadas a la vez nunca comparten código (transacción).
- **Vencimiento sin backend:** las reglas de Firebase bloquean leer o escribir una partida a los 7 días, y la app borra las vencidas al abrir la lista.
- Hallazgo de seguridad: la regla del diseño original permitía cambiar la fecha de creación y alargar la vida de una partida. Se corrigió y se cubrió con tests en el emulador.
- Error encontrado en el navegador: una partida recién creada decía «Vence en 8 días». Se corrigió con un test primero.
- Control humano: las reglas se publicaron en producción y se verificaron 12 casos contra la base real, sin tocar `/emocion` ni `/opinion`.
- Capturas 05, 07, 20.

### F4 · Antesala y conexión de equipos
- El facilitador elige de 2 a 6 equipos y les pone nombre; todo se ve al instante en la presentación y en los celulares.
- No se puede quitar un equipo que tiene representante: hay que desconectarlo primero (captura 11).
- **Presencia:** cerrar la pestaña del celular pasa el equipo a «Sin representante» en unos 3 s (`onDisconnect` de Firebase). En el panel se distingue «Se desconectó» de «Sin representante» (capturas 13–14).
- Si un representante cambia de celular, «Continuar en este celular» lo pasa al nuevo sin perder el avance (captura 09). El celular anterior cancela su `onDisconnect` para no marcar al nuevo como desconectado: un caso que solo aparece pensando en dos celulares a la vez.
- **Iniciar** copia el banco en una sola transacción: dos pestañas no pueden iniciar la misma partida dos veces. Con el banco inválido no inicia y dice qué pregunta corregir.
- 19 casos de integración en el emulador, todos pasan.
- Capturas 06–19.

### F5 · Cuestionario con temporizadores ★
- El corazón del juego: el equipo responde, si se equivoca pierde 3 y reintenta; al acertar gana 4 y escribe por qué. Un minuto para responder y cuatro para argumentar; si se vence cualquiera de los dos, −3 **una sola vez** por pregunta, y se puede seguir.
- **Los relojes no se guardan como cuentas regresivas sino como marcas del servidor** («se mostró a las…», «acertó a las…»). Por eso recargar el celular no reinicia nada: en la prueba, 0:08 → recarga → 0:06.
- **A prueba de dobles toques:** cada intento se guarda con la opción como clave y cada marca se escribe una sola vez. En la prueba, un doble clic en «Responder», «Enviar argumento» o «Siguiente pregunta» dejó un solo registro.
- Detalle de diseño: si se vencen las dos etapas, el celular no vuelve a anunciar «−3» en la segunda (captura 24); si solo se vence el argumento, sí (captura 25).
- La presentación muestra el avance con marcas (hecha / en curso / pendiente) sin revelar si el equipo acertó (capturas 28–29).
- Para probar los tiempos se bajaron temporalmente a 10 s y 20 s, con un indicador de puntaje que solo existe en desarrollo.
- ★ Pendiente: prueba con celulares reales y validar si 1 y 4 minutos son tiempos razonables.
- Capturas 21–29.

### Ajustes · tiempos y puntos editables (pedido durante el desarrollo)
- Al revisar F5, el responsable preguntó si los tiempos y puntos estaban «hardcodeados». Estaban en un solo archivo de configuración, pero cambiarlos pedía un nuevo despliegue. Se decidió llevarlos a Firebase con una pantalla de «Ajustes».
- **Misma idea que con las preguntas:** cada partida copia los ajustes al iniciar, así cambiarlos no altera un taller en curso (ni el temporizador ni los puntajes ya calculados).
- **Sin tocar producción:** los ajustes se guardaron dentro del banco de preguntas, que las reglas publicadas ya permitían. Así no hubo que volver a publicar reglas.
- **Robusto ante errores:** si un valor guardado está mal, se usa el original para ese campo.
- Las penalizaciones se escriben en positivo («resta 2»): menos lugar para confundirse con el signo.
- Capturas 30–34.

### F6 · Panel en vivo y evaluación
- F5 fue aprobada por el responsable antes de empezar.
- **El facilitador ve el taller en tiempo real:** una columna por equipo con una tarjeta por pregunta, que va de «Respondiendo» a «Argumentando», «Por evaluar» y «Evaluada». Las que esperan evaluación suben arriba y un contador dice cuántas hay.
- **Evaluar es comparar:** el argumento del equipo aparece al lado del argumento de referencia. «Aprobar (+6)» / «No aprobar (0)» se pueden cambiar, y el total se recalcula en el acto (medido: 16 ms).
- **Criterio humano sobre las reglas automáticas:** «Anular penalización» (por ejemplo, si la culpa fue de la conexión) y «Ajustar puntos» con motivo obligatorio, que queda registrado.
- **Pensado para la notebook del facilitador:** con 6 equipos a 1280 px se ven 3 columnas y el resto con desplazamiento; un filtro deja ver un solo equipo.
- Una referencia plegable con las respuestas y la sala final, para ayudar a un equipo trabado.
- Capturas 35–40.

### F7 · Sala final
- **El cierre obliga a hablar entre equipos:** cada equipo termina el cuestionario con un solo ítem (la puerta, la llave, el código del candado…) y para escapar necesita la respuesta de todas las categorías. El ítem propio queda fijo arriba de la pantalla, para leerlo en voz alta (captura 41).
- **Adivinar cuesta:** cada elección incorrecta resta 3 y la tarjeta queda tachada; el primer equipo en llegar decide si arriesga o espera a los demás.
- **El puesto lo decide el servidor:** la hora de salida se guarda con el reloj de Firebase, no el del celular. En la prueba, dos equipos que escaparon a 7 ms de distancia quedaron en el orden correcto.
- **Mismo blindaje que en F5:** cada elección se guarda con «categoría + opción» como clave; un doble clic en la prueba no generó registros de más. Recargar el celular deja al equipo en el mismo paso (captura 43).
- **Caso borde pensado de antemano:** si la conexión se corta justo entre el último acierto y la hora de salida, el celular vuelve a registrarla al reconectarse.
- La presentación solo muestra el paso («Sala final: paso 1 de 3») y el puesto («¡Escapó! (2.º)»), nunca los ítems ni los errores (capturas 46–47). El panel sí muestra todo (captura 44).
- Capturas 41–47.

### F8 · Cierre: ranking, desempate, podio y reinicio
- **Escapar pesa más que los puntos:** el ranking pone primero a los que escaparon. En la demo, un equipo con +5 que no escapó quedó 3.º detrás de dos equipos con 0 que sí (capturas 54, 56).
- **Al finalizar, el reloj se congela:** si no, un equipo que quedó a mitad de una pregunta seguiría perdiendo puntos por tiempo después del cierre. Un caso que no estaba en la especificación y salió de pensar «¿qué pasa después?».
- **Desempate:** solo los equipos empatados ven la pregunta, con un solo intento (un doble clic no cuenta dos veces). El panel muestra quién respondió y propone al primero que acertó; el facilitador confirma (capturas 51–55).
- **Podio a pantalla completa** en el proyector, con medallas, «Ganó el desempate» y «No escaparon» (captura 56); si nadie escapó, lo dice y muestra el ranking (captura 60).
- **Reiniciar para el siguiente grupo** conserva el código, los nombres y el vencimiento, y vuelve a copiar el banco al iniciar: una pregunta editada entre talleres aparece en la nueva partida (probado en integración).
- **Error encontrado en el navegador:** el diálogo de «Finalizar desafío» quedaba recortado dentro de la barra de control (captura 49) por un detalle de CSS (`backdrop-filter`). Los tests no lo ven; la revisión visual sí.
- Capturas 48–60.

### F9 · Pulido y entrega
- **La pantalla grande se mide, no se adivina:** con 6 equipos en 1920×1080 la presentación se desbordaba 31 px y aparecía una barra de desplazamiento (captura 61). En un proyector eso significa que la última fila o el mensaje quedan cortados. Se compactó y se midió en cinco tamaños de proyector (de 1280×720 a 1920×1080) con 2, 4 y 6 equipos: ninguno desplaza (capturas 62 y 63).
- **Legibilidad a 5 m:** ningún texto del proyector baja de ~24 px en 1080p; en pantallas más chicas todo escala en proporción.
- **Repetición innecesaria:** un equipo sin nombre propio mostraba «EQUIPO 4» arriba de «Equipo 4». Ahora el número solo aparece si el equipo tiene nombre.
- **Feedback que se siente:** el aviso de respuesta incorrecta se sacude y el de correcta crece con un rebote. Cada error nuevo repite la sacudida (verificado midiendo la animación en el navegador).
- **Accesibilidad sin romper lo que ya andaba:** quien pide «reducir movimiento» en su teléfono no ve animaciones del juego, pero la regla se limitó a las clases del juego para no cambiar `/emocion`.
- Capturas 61–63.

### F10 · Rediseño tras la prueba manual (en revisión)
- **La prueba manual encontró lo que los tests no ven:** un diseño con aire genérico (emojis, tarjetas de vidrio), una pista que facilitaba de más la sala final, una pantalla de victoria que adelantaba puntos que todavía no evaluó el facilitador, y un panel que "saltaba" al evaluar.
- **Diagnosticar antes de arreglar:** el salto se reprodujo con el código anterior y se midió: la tarjeta evaluada bajaba al final de su columna y el foco volvía a la página. El arreglo mantiene el orden mientras el facilitador evalúa y solo reordena cuando el equipo trae trabajo nuevo (captura 64).
- **Menos ayuda, mejor desafío:** la pista «los otros equipos encontraron los demás ítems» resolvía de antemano la parte de comunicación del juego. Sin ella, darse cuenta es parte del ejercicio (captura 66).
- **Victoria sin puntos:** el celular ya no muestra el puesto ni puntos que todavía dependen de la evaluación del facilitador; muestra el tiempo, las correctas al primer intento y los errores (captura 65).
- **Barajar sin romper nada:** cada equipo ve las opciones en otro orden, pero en la base todo sigue con las letras originales; solo cambia cómo se muestran. Así los puntajes, los intentos y las reglas no se tocaron. «Todas las anteriores» dejó de tener sentido y se cambió por «Todas las otras respuestas» (captura 74).
- **Ilustraciones hechas por el agente:** en lugar de esperar imágenes generadas, el agente dibujó el set en SVG. Lo revisó entero en una galería (captura 70) con la regla «ninguna opción puede delatar la respuesta» y corrigió el mapa correcto, que era el más colorido.
- **Diseño menos genérico:** se cambiaron los rasgos típicos de una interfaz hecha por IA (emojis, vidrio esmerilado, sombras azules difusas, todo centrado) por tokens: fuente del sistema, superficies sólidas con borde, tres radios y una sola sombra (capturas 72 y 73).
- **Ilustraciones con pedido escrito:** el agente redactó un bloque de estilo y un prompt por imagen, con una regla clave para un juego: ninguna opción puede verse "más correcta" que las otras.

### Revisión «qué puede fallar en la práctica» (18/12/2026)
- **Una revisión distinta:** el responsable no pidió buscar errores, sino pensar en una clase real: celulares con mala señal, alumnos que tocan el equipo equivocado, equipos que no vienen, facilitadores apurados. El agente leyó el código sin cambiar nada y entregó una lista ordenada por impacto, con riesgos de diseño del juego separados de los errores de código. Después el responsable eligió qué arreglar, de a un punto por vez y en ramas separadas.
- **El desempate podía quedar trabado:** si un equipo empatado ya se había ido y el otro respondía mal, el panel no mostraba ningún botón. Era un caso que el diseño original no contemplaba: se suponía que todos los celulares siguen abiertos hasta el final. Ahora el facilitador siempre puede elegir al ganador o cancelar el desempate. El arreglo se probó primero por script contra el emulador y después en el navegador, con un equipo que nunca respondió.
- **Lo invisible también falla:** con mala señal, Firebase espera a reconectarse y el botón quedaba en «Enviando…» sin explicación. La tentación natural es recargar, y eso pierde lo que estaba esperando. Una franja «Sin conexión. Reconectando…» (que aparece después de 2 s, para no parpadear al bloquear el teléfono) le dice al equipo qué hacer. Se probó cortando el emulador a mitad de una partida.
- **Una barrera proporcional al riesgo:**
  - «Continuar en este celular» reemplazaba al representante con un toque, así que un toque equivocado sacaba a otro equipo del juego.
  - En lugar de bloquearlo, la barrera depende del caso:
    - si el otro celular sigue conectado (probablemente un error), hay que escribir el nombre del equipo;
    - si está desconectado (el caso legítimo: batería, cambio de teléfono), alcanza un toque.
  - Es una barrera contra errores, no contra la mala intención, y se dejó escrito así.
- **Un problema de diseño escondido en la configuración:**
  - Cada equipo recibe una pieza de la sala final. Si se configuraban más equipos que los presentes, una pieza no la tenía nadie y los demás tenían que adivinar ese paso.
  - El arreglo ofrece quitar los equipos ausentes al iniciar. Los equipos se renumeran sin huecos y conservan el nombre que ya veían («Equipo 3» sigue siendo «Equipo 3» aunque pase a ser el segundo).
  - Cada celular encuentra solo su número nuevo.
- **Las reglas del juego las decide el responsable:**
  - Para desalentar que se adivine en la sala final, el agente planteó tres mecánicas: una espera tras cada error, una penalización creciente o las dos juntas.
  - El responsable eligió la penalización creciente (−6, −12, −18 en el mismo paso). Cambió la espera larga por «unos pocos segundos mostrando la penalización».
  - Esa respuesta, más precisa que cualquiera de las opciones, quedó tal cual en el diseño.
- **Arreglos chicos que suman:** dos emojis que se habían escapado del rediseño, el texto «esperando respuesta…» en un desempate ya resuelto, y un diálogo con dos botones «Cancelar» distintos. Todos aparecieron al probar en el navegador.
- **Capturas:** al principio no se guardaron; se generaron después, a pedido del responsable (75 a 79; ver §5).

### Sala final con las imágenes del responsable (18/12/2026)
- **El responsable aportó su propio arte:** 24 imágenes (6 puertas, 6 llaves, 6 mapas y 6 luces) y, más tarde, una para la pantalla de victoria. Pidió 6 opciones por categoría con una sola correcta y un orden fijo de categorías.
- **Un pedido que ya estaba resuelto:** también pidió que cada equipo reciba una pieza al azar. El sorteo existía desde F10. En lugar de reconstruirlo, el agente lo comprobó con dos partidas de 6 equipos y lo mostró.
- **Completar opciones es escribir contenido:** pasar de 4 a 6 opciones obligó a inventar 2 distractores por categoría. El agente los tomó de las ideas que el taller cuestiona (imponer, interrumpir, rumor, juicio…), evitó que la correcta fuera la imagen «más simpática» (la llave del corazón) y dejó los textos marcados para que los revise el responsable.
- **Una consecuencia del orden pedido:** el candado, la única categoría imposible de deducir, pasó del paso 3 al 5. Con 4 equipos o menos, ya ninguna categoría obliga a preguntarles a los otros. El agente aplicó el orden pedido y avisó la consecuencia, sin cambiarlo por su cuenta.
- **«¿Colocaste la imagen solamente?»:**
  - La pregunta del responsable destapó que la primera versión solo había puesto las imágenes en la grilla pensada para los dibujos anteriores.
  - El agente lo reconoció y listó lo que no había pensado: estilos mezclados, tarjetas cuadradas para objetos anchos, un paso que con 6 opciones no entraba en la pantalla, estados sin probar, íconos y peso.
  - Con eso hizo una pasada de diseño:
    - escenas de alto fijo;
    - aviso y botón fijos abajo;
    - candado y palabra redibujados en el mismo estilo;
    - miniaturas en el panel;
    - imágenes en WebP: de 2,9 MB a 568 KB.
- **«¿Es suficiente contraste?»:**
  - Otra pregunta del responsable. El fondo crema elegido «para combinar» se confundía con los marcos de las puertas y el papel de los mapas.
  - En lugar de opinar, el agente midió: el contraste iba de 1,05 a 1,25, cuando la pauta es 3.
  - Comparó cuatro fondos en el navegador (captura 92) y explicó por qué ningún fondo claro llega a 3 contra el crema.
  - Eligió separar por tono (gris azulado frío) y por silueta (contorno de sombra), y rehízo las capturas afectadas.
- **La proporción importa:** la imagen de victoria llegó en 1254 px y 850 KB para mostrarse a 168 px. El script de conversión sumó un tope de 512 px: quedó en 24 KB, y las próximas imágenes se achican solas.
- **Un tropiezo con la base de producción:**
  - Para comparar fondos, el agente levantó el servidor sin la variable que lo conecta al emulador, así que apuntaba a producción.
  - Lo detectó, verificó que la única pantalla abierta no lee ni escribe en la base, lo reinició bien y lo dejó registrado con una regla para la próxima vez.
- Capturas 80 a 92.

## 4. Aprendizajes (para el caso)

1. **Especificar antes de construir rindió:** cada etapa tenía criterios de aceptación verificables, y el agente podía decir «cumple / no cumple» con evidencia.
2. **Controles automáticos como red de seguridad:** el chequeo de alcance y el de idioma atraparon problemas antes de que llegaran a una revisión humana.
3. **El humano en los puntos críticos:** publicar reglas en producción y usar el PIN real quedaron siempre del lado de la persona responsable.
4. **Probar en el emulador antes que en producción:** permitió simular partidas vencidas, desconexiones y conflictos sin riesgo para las salas que ya se usan.
5. **Lo difícil no fue la interfaz sino la concurrencia:** dos facilitadores, dos celulares para el mismo equipo, una conexión que se corta. Cada caso se resolvió con transacciones o con el diseño de quién escribe qué.
6. **Revisión en el navegador:** encontró errores que los tests no veían («8 días», títulos de pestaña que no se restauraban).
7. **La prueba manual de punta a punta del responsable encontró otra clase de problemas:** no errores, sino decisiones de experiencia. Una pista que facilitaba de más, puntos mostrados antes de que el facilitador evaluara, un panel incómodo al evaluar y un diseño con aire genérico. Ningún control automático podía detectarlos.
8. **Un plan con preguntas antes de un cambio grande:** convertir una lista de observaciones en un plan, con las decisiones del responsable explícitas (incluida una excepción a las reglas de dependencias), evitó rehacer trabajo.
9. **Reproducir antes de arreglar:** volver al código anterior para medir el salto del panel mostró la causa real (la tarjeta se movía y perdía el foco), que no era la que sugería la descripción («se desplaza hacia arriba»).
10. **El arte de un juego también tiene reglas de juego:** en una sala de escape, un dibujo puede delatar la respuesta. Revisar el set completo junto fue la forma de detectarlo.
11. **Preguntar «qué puede fallar en una clase real» encuentra otra capa:**
    - Los tests prueban que el código hace lo que dice la especificación. Esta pregunta prueba la especificación contra la realidad: personas que se van, señales que se cortan, toques equivocados, equipos que no vienen.
    - Cuatro de los cinco problemas encontrados no eran errores de programación sino supuestos del diseño («todos los celulares siguen abiertos», «la cantidad de equipos es la correcta»).
12. **Una lista priorizada y arreglos de a uno:** el responsable eligió qué arreglar y en qué orden, cada arreglo fue una rama con su prueba en el navegador y sus notas. Es más lento que arreglar todo junto, pero cada cambio se puede revisar y revertir por separado.
13. **Las mecánicas del juego son una decisión pedagógica, no técnica:** el agente puede plantear opciones con sus consecuencias («adivinar las tres incorrectas costaría…»), pero cuánto castigar un error o cuánto ayudar lo decide quien conoce al grupo. La respuesta del responsable mejoró las opciones propuestas.
14. **Las preguntas cortas del responsable valieron tanto como los pedidos:** «¿colocaste la imagen solamente?» y «¿es suficiente contraste?» encontraron trabajo que el agente había dado por terminado. Responderlas con honestidad (qué se hizo y qué no) y con evidencia (una medición, una comparación lado a lado) convirtió una duda en una mejora concreta.
15. **Medir antes de opinar sobre diseño:** «se ve bien» no es un criterio. El contraste medido (1,05 contra una pauta de 3) y una comparación en el navegador hicieron que la decisión fuera fácil de evaluar y de explicar.
16. **El arte que aporta otra persona cambia las reglas de la pantalla:** los dibujos propios estaban hechos a medida de la grilla; las imágenes externas traen otras proporciones, otros colores y otro peso. Integrarlas bien es diseño, no solo cargar archivos.
17. **Los errores del agente también se registran:** el servidor apuntando a producción no tuvo consecuencias, pero quedó escrito con su causa y su regla. Es la misma lógica que el «humano en los puntos críticos»: la base real se protege con hábitos, no con suerte.

## 5. Índice de capturas

Todas tomadas el 16/12/2026 contra el **emulador local** (datos de prueba; los «otros celulares» se simularon escribiendo en la base del emulador). Partida de ejemplo: «Taller Paysandú – mañana», código `PTX4`.

| # | Archivo | Qué muestra | Etapa |
|---|---|---|---|
| 01 | `01-hub-con-la-nueva-sala.jpg` | Inicio de la app con la tarjeta del desafío junto a las dos salas existentes | F4 |
| 02 | `02-banco-de-preguntas.jpg` | Banco con las 7 preguntas originales: orden, correctas, editar, subir, bajar, quitar | F2 |
| 03 | `03-pregunta-errores-por-campo.jpg` | Pregunta nueva con dos correctas (B y D) y el error junto al campo vacío | F2 |
| 04 | `04-pregunta-vista-previa-celular.jpg` | «Ver como en el celular»: la pregunta tal como la ve el equipo | F2 |
| 05 | `05-partidas-lista.png` | Lista de partidas con código, vencimiento, estado «En juego» y acciones | F3–F4 |
| 06 | `06-antesala-nueva.jpg` | Antesala recién creada: 3 equipos, sala final, preguntas, «Iniciar desafío» | F4 |
| 07 | `07-presentacion-sin-representantes.jpg` | Proyector: QR, código grande y equipos «Sin representante» | F3–F4 |
| 08 | `08-celular-elegir-equipo.png` | Celular: «¿De qué equipo sos representante?» con dos equipos ya tomados | F4 |
| 09 | `09-celular-equipo-ocupado.png` | Aviso «Este equipo ya tiene un representante» y «Continuar en este celular» | F4 |
| 10 | `10-celular-esperando.png` | Celular esperando el inicio | F4 |
| 11 | `11-antesala-bajar-bloqueado.jpg` | 4 equipos, uno con nombre propio, e intento de bajar a 3 bloqueado | F4 |
| 12 | `12-presentacion-4-equipos.jpg` | Proyector con grilla 2×2 y el nombre propio en vivo | F4 |
| 13 | `13-presentacion-celular-cerrado.jpg` | Equipo 1 pasa a «Sin representante» al cerrar su celular | F4 |
| 14 | `14-antesala-se-desconecto.jpg` | En el panel, el mismo equipo figura «Se desconectó» | F4 |
| 15 | `15-confirmar-inicio.jpg` | «Hay 1 equipo sin representante. ¿Iniciar igual?» | F4 |
| 16 | `16-panel-en-juego.png` | Panel después de iniciar: preguntas copiadas, configuración bloqueada (marcador hasta F6) | F4 |
| 17 | `17-presentacion-en-juego.jpg` | Proyector: «¡El desafío comenzó!» | F4 |
| 18 | `18-celular-en-juego.png` | Celular al reabrirlo: vuelve a su equipo, ya en juego (marcador hasta F5) | F4 |
| 19 | `19-celular-ingresar-codigo.png` | Alternativa al QR: campo «Código de partida» | F3 |
| 20 | `20-partida-no-disponible.png` | Partida inexistente, vencida o eliminada | F3 |

Capturas 21–29 (16/12/2026, emulador, partida «Demo F5» con 3 preguntas y tiempos reducidos a 10 s / 20 s solo para la prueba; el recuadro punteado «Depuración» existe solo en desarrollo):

| # | Archivo | Qué muestra | Etapa |
|---|---|---|---|
| 21 | `21-celular-respondiendo.png` | Pregunta 1 de 3 con «Tiempo para responder» y «Responder» deshabilitado | F5 |
| 22 | `22-celular-incorrecta-y-tiempo-agotado.png` | Opción tachada, «Incorrecta · −3 puntos» y «Tiempo agotado · −3 puntos» | F5 |
| 23 | `23-celular-argumentando.png` | «¡Correcta! +4 puntos», la respuesta elegida y el campo de argumento (0/280) | F5 |
| 24 | `24-celular-argumento-vencido-sin-repetir-penalizacion.png` | Argumento vencido cuando la respuesta ya se había vencido: sin un segundo −3 | F5 |
| 25 | `25-celular-solo-vence-el-argumento.png` | Solo se venció el argumento: «Tiempo agotado · −3 puntos» | F5 |
| 26 | `26-celular-argumento-enviado.png` | «Argumento enviado» y «Siguiente pregunta» | F5 |
| 27 | `27-celular-ir-a-la-sala-final.png` | Después de la última pregunta: «Ir a la sala final» | F5 |
| 28 | `28-presentacion-avance-por-pregunta.jpg` | Proyector: marcas de avance y «Argumentando pregunta 3» | F5 |
| 29 | `29-presentacion-sala-final.jpg` | Proyector: un equipo en la sala final y otro en la pregunta 1 | F5 |

Capturas 30–34 (16/12/2026, emulador):

| # | Archivo | Qué muestra | Etapa |
|---|---|---|---|
| 30 | `30-ajustes-valores-originales.jpg` | Pantalla «Ajustes» con los valores originales, rangos y equivalencia en minutos | Ajustes |
| 31 | `31-ajustes-errores-por-campo.jpg` | Errores junto a cada campo: tiempo fuera de rango y penalización con signo | Ajustes |
| 32 | `32-ajustes-guardados.jpg` | Guardado: 1:30 para responder, resta 2 por error, «Se están usando valores modificados» | Ajustes |
| 33 | `33-antesala-tiempos-y-puntos.jpg` | La antesala resume los tiempos y puntos que va a copiar la partida | Ajustes |
| 34 | `34-celular-con-ajustes-modificados.png` | El celular con temporizador de 1:30 e «Incorrecta · −2 puntos» | Ajustes |

Capturas 35–40 (16/12/2026, emulador; un celular real y equipos simulados):

| # | Archivo | Qué muestra | Etapa |
|---|---|---|---|
| 35 | `35-panel-argumento-por-evaluar.jpg` | Panel: «1 argumento por evaluar», intentos con hora, argumento junto al de referencia, «Fuera de tiempo · −3» | F6 |
| 36 | `36-panel-evaluado-y-penalizacion-anulada.jpg` | La misma tarjeta aprobada, con la penalización anulada («Deshacer») y el contador en cero | F6 |
| 37 | `37-ajustar-puntos-campos-obligatorios.jpg` | «Ajustar puntos» sin datos: pide el valor y el motivo | F6 |
| 38 | `38-puntajes-y-ajustes-realizados.jpg` | Tabla de puntajes con desglose y el ajuste registrado con su motivo y hora | F6 |
| 39 | `39-panel-6-equipos-a-1280px.jpg` | 6 equipos a 1280 px: 3 columnas a la vista y barra de desplazamiento | F6 |
| 40 | `40-panel-referencia.jpg` | Referencia abierta: correctas, argumentos y sala final | F6 |
| 41 | `41-celular-sala-final-eleccion-incorrecta.jpg` | Celular en la sala final: ítem encontrado fijo arriba, «No es esta · −3 puntos» y la tarjeta tachada | F7 |
| 42 | `42-celular-sala-final-paso-2-correcto.jpg` | «¡Correcto!», paso resuelto arriba y paso 2 (la llave) | F7 |
| 43 | `43-celular-sala-final-tras-recargar.jpg` | Después de recargar: mismo paso, opción descartada y aviso | F7 |
| 44 | `44-panel-seccion-sala-final.jpg` | Panel: sección «Sala final» (ítem, paso, errores, «¡Escapó! (1.º)») y puntajes con la columna de sala final | F7 |
| 45 | `45-celular-escaparon-puesto-2.jpg` | Pantalla de finalización: «¡Escaparon! Salieron en el puesto N.º 2.» | F7 |
| 46 | `46-presentacion-escapo-con-puesto.jpg` | Presentación con dos equipos escapados y su puesto | F7 |
| 47 | `47-presentacion-sala-final-paso.png` | Tarjetas de la presentación: «¡Escapó! (2.º)», «(1.º)» y «Sala final: paso 1 de 3» | F7 |
| 48 | `48-panel-control-en-juego.jpg` | Barra de control, tabla con «Puesto» y desempate deshabilitado mientras se juega | F8 |
| 49 | `49-error-dialogo-recortado.jpg` | Error encontrado: el diálogo de confirmación recortado dentro de la barra de control | F8 |
| 50 | `50-panel-confirmar-finalizar.jpg` | Ya corregido: «¿Finalizar el desafío?» sobre toda la página | F8 |
| 51 | `51-celular-desempate.jpg` | Celular de un equipo empatado: pregunta de desempate, un solo intento | F8 |
| 52 | `52-celular-desempate-respuesta-enviada.jpg` | «Respuesta enviada»: el celular no dice si acertó | F8 |
| 53 | `53-panel-desempate-primero-en-acertar.jpg` | Panel: quién respondió y «Primero en acertar» con «Confirmar ganador» | F8 |
| 54 | `54-panel-ganador-del-desempate.jpg` | Ganador confirmado, primero en la tabla; podio visible (antes del ajuste «No escapó» en la sala final) | F8 |
| 55 | `55-celular-ganaron-el-desempate.jpg` | Celular del ganador: puesto de salida y «¡Ganaron el desempate!» | F8 |
| 56 | `56-presentacion-podio.jpg` | Podio: el ganador del desempate arriba y «No escaparon» abajo | F8 |
| 57 | `57-panel-confirmar-reiniciar.jpg` | «¿Reiniciar la partida?» con lo que se borra y lo que se conserva | F8 |
| 58 | `58-panel-antesala-tras-reiniciar.jpg` | Después de reiniciar: antesala con los mismos nombres y sin representantes | F8 |
| 59 | `59-presentacion-tras-reiniciar.jpg` | Presentación de nuevo con el QR y «Esperando inicio» | F8 |
| 60 | `60-presentacion-podio-nadie-escapo.jpg` | Podio sin escapados: «Ningún equipo logró escapar» y el ranking por puntaje | F8 |
| 61 | `61-presentacion-6-equipos-desbordaba.jpg` | Error encontrado: con 6 equipos en 1920×1080 la presentación pedía desplazar (barra a la derecha) | F9 |
| 62 | `62-presentacion-6-equipos-1080p.jpg` | Corregido: 6 equipos en 1920×1080 sin desplazar, sin «EQUIPO 4» repetido | F9 |
| 63 | `63-presentacion-6-equipos-720p.jpg` | 6 equipos en un proyector de 1280×720 | F9 |
| 64 | `64-panel-resumen-arriba-con-iconos.jpg` | Panel con Puntajes y Sala final arriba e íconos en lugar de emojis | F10 |
| 65 | `65-celular-escaparon-resumen.png` | «¡Escaparon!» con tiempo, correctas al primer intento e intentos incorrectos; sin puesto ni puntos | F10 |
| 66 | `66-celular-sala-final-sin-pista.png` | Sala final con íconos y sin la pista sobre los otros equipos | F10 |
| 67 | `67-celular-sala-final-puertas-ilustradas.jpg` | Puertas ilustradas en grilla; la roja (error) queda gris y tachada | F10 |
| 68 | `68-celular-sala-final-llaves.jpg` | Llaves ilustradas y la puerta resuelta como miniatura | F10 |
| 69 | `69-celular-sala-final-candado.jpg` | Candado: un dibujo junto a la pregunta y los códigos como texto | F10 |
| 70 | `70-ilustraciones-set-completo.jpg` | Las 19 ilustraciones juntas, para revisar que ninguna opción destaque | F10 |
| 71 | `71-celular-escaparon-ilustrado.jpg` | «¡Escaparon!» con la puerta abierta (antes de quitar el nombre repetido) | F10 |
| 72 | `72-presentacion-6-equipos-rediseno.jpg` | Proyector con la fuente del sistema, tarjetas con borde y «¡Escapó!» sin puesto | F10 |
| 73 | `73-panel-rediseno.jpg` | Panel con superficies sólidas, tablas y etiquetas de estado | F10 |
| 74 | `74-celular-sala-final-barajada.jpg` | Sala final barajada: el equipo 2 recibió la puerta y las puertas salen en otro orden | F10 |

Capturas 75–91 (18/12/2026, emulador). Muestran la revisión «qué puede fallar en la práctica» y la sala final con las imágenes del responsable. Hay partidas de 3 a 6 equipos, con los otros celulares simulados escribiendo en la base. El recuadro punteado «Depuración» existe solo en desarrollo.

| # | Archivo | Qué muestra | Etapa |
|---|---|---|---|
| 75 | `75-panel-desempate-sin-respuesta.png` | Desempate: el equipo 1 respondió mal y el 2 nunca respondió. Antes no había ningún botón; ahora aparecen «Declarar ganador a…» y «Cancelar desempate» | Revisión |
| 76 | `76-panel-cancelar-desempate.png` | «¿Cancelar el desempate?» con «Volver» (no dos botones «Cancelar») | Revisión |
| 77 | `77-sin-conexion-celular-y-panel.png` | Corte de conexión (emulador detenido): franja «Sin conexión. Reconectando…» en el celular y en el panel, cada una con su texto | Revisión |
| 78 | `78-celular-tomar-equipo-conectado.png` | Tomar un equipo cuyo celular sigue conectado: aviso y campo «Nombre del equipo»; el botón espera el nombre | Revisión |
| 79 | `79-antesala-quitar-equipos-sin-representante.png` | Inicio con 2 equipos sin celular: explica lo de la pieza y ofrece «Quitar 2 equipos e iniciar» | Revisión |
| 80 | `80-celular-sala-final-6-puertas.png` | Sala final con 6 opciones: puertas con imagen sobre un fondo gris azulado parejo, ítem encontrado arriba y botón fijo abajo | Sala final con imágenes |
| 81 | `81-celular-opcion-elegida.png` | Opción elegida: fondo azul, tilde y botón «Elegir: Puerta roja» | Sala final con imágenes |
| 82 | `82-celular-opcion-descartada-penalizacion.png` | Tras un error: la puerta en gris, punteada y con cruz; «No es esta · −6 puntos. Un nuevo error en este paso resta 12.» en la barra de abajo | Sala final con imágenes |
| 83 | `83-celular-llaves.png` | Llaves: todas plateadas, cambia la cabeza; las anchas se ven parejas con el resto. Son las de menos contraste con el fondo: las delinea el contorno de sombra | Sala final con imágenes |
| 84 | `84-celular-mapas.png` | Mapas: cambia el recorrido | Sala final con imágenes |
| 85 | `85-celular-luces.png` | Luces: seis objetos distintos con lo que ilumina cada uno | Sala final con imágenes |
| 86 | `86-celular-candado-y-pasos-resueltos.png` | Pasos resueltos con miniaturas y el candado redibujado en el estilo de las imágenes | Sala final con imágenes |
| 87 | `87-celular-palabra-secreta.png` | Palabra secreta: pergamino redibujado y las 6 palabras en texto | Sala final con imágenes |
| 88 | `88-celular-escaparon-puerta-nueva.png` | «¡Escaparon!» con la imagen del responsable: puerta azul abierta con papel picado | Sala final con imágenes |
| 89 | `89-panel-sala-final-miniaturas.png` | Panel: la pieza sorteada de cada equipo con su miniatura | Sala final con imágenes |
| 90 | `90-panel-referencia-miniaturas.png` | Referencia: la correcta de cada categoría, con miniatura y quién la recibe | Sala final con imágenes |
| 91 | `91-celular-chico-360x640.png` | Celular chico (360 × 640): la grilla de 6 y el botón fijo siguen entrando | Sala final con imágenes |
| 92 | `92-comparacion-fondos-de-las-imagenes.png` | Comparación de fondos para las imágenes. A: crema (el primero), donde los marcos y el papel se perdían. B: crema con sombra. C y D: gris azulado frío con sombra. Se eligió D | Sala final con imágenes |

**Por qué cambió el fondo de las imágenes (captura 92):** el primer fondo era crema, para combinar con las imágenes, y justamente por eso se confundía con sus partes claras: marcos de las puertas, papel de los mapas, cera de la vela. El contraste medido era de 1,05 a 1,25, cuando la pauta para la forma de un objeto es 3. Ningún fondo claro llega a 3 contra el crema, y uno oscuro pierde contraste con la puerta gris. Por eso la separación se buscó por tono (gris azulado frío contra crema cálido) y con un contorno de sombra suave que delinea cualquier silueta. Las capturas 77 y 80 a 91 ya muestran el fondo nuevo.

**Detalle visto en la captura 77:** en el celular, la franja «Sin conexión» tapa la franja del ítem encontrado mientras dura el corte. Como es temporal, quedó así; si molesta, se puede bajar la franja del ítem.

**Pendiente de captura:** el error al iniciar con el banco inválido (probado en el navegador y en integración, sin captura guardada).

## 6. Cómo seguir sumando material

- Al cerrar cada etapa: agregar una fila en §3, un apartado con problemas y decisiones, y las capturas numeradas a continuación (`21-…`).
- Tomar las capturas contra el emulador (`npm run test:rules` necesita Java; para la app: emulador + `VITE_FIREBASE_DATABASE_URL=http://127.0.0.1:9000/?ns=…`), nunca con datos reales de participantes.
- Ideas para el caso: tiempos por etapa, cantidad de errores atrapados por cada control, comparación con el flujo anterior de Microsoft Forms, opinión de los facilitadores después del primer taller real.
