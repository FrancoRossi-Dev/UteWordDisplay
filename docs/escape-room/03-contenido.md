# Desafío: Comunicación Efectiva · Contenido

> La versión ejecutable de este documento es `content.js`. Si cambiás algo acá, cambialo también allá, o editá solo `content.js`.

## Preguntas (contenido inicial del banco)

Estas son las preguntas con las que se **siembra** el banco la primera vez y las que vuelven con "Restaurar preguntas originales". Después, el docente las administra desde el menú **Preguntas** (agregar, quitar, editar, ordenar y marcar una o varias correctas).

| # | Pregunta (resumen) | Correcta |
|---|---|---|
| 1 | ¿Qué influye más en la interpretación de un mensaje? | D. Todas las otras respuestas |
| 2 | ¿Qué conducta favorece más la comunicación efectiva? | B. Escuchar para comprender |
| 3 | Tres integrantes describen instrucciones diferentes | B. Ausencia de retroalimentación y verificación de comprensión |
| 4 | Un integrante permanece en silencio en la reunión | D. No se puede saber qué pensaba realmente |
| 5 | Dos operarios discrepan y acuerdan una solución | B. La discrepancia fue constructiva |
| 6 | Lo ve llegar tarde una vez y "confirma" su opinión | B. Sesgo de confirmación |
| 7 | La misma observación se interpreta como ayuda o como crítica | A. Las percepciones y experiencias previas |
| Desempate | Espíritu de la comunicación efectiva | C. Construir una comprensión compartida |

Los textos completos y los argumentos de referencia (del pptx) están en `content.js` (`DEFAULT_CHALLENGES`). Los argumentos de referencia solo se ven en el panel del facilitador.

## Puntaje y tiempos

| Concepto | Puntos | Quién lo decide |
|---|---|---|
| Respuesta correcta | +4 | Automático |
| Argumento aprobado | +6 | Facilitador |
| Cada respuesta incorrecta | −3 | Automático |
| Tiempo vencido (1' para responder o 4' para argumentar) | −3, **una vez por pregunta** | Automático; el facilitador lo puede anular |
| Cada elección incorrecta en la sala final | −6 × el número de error en ese paso (−6, −12, −18) | Automático |
| Ajuste libre | ± | Facilitador, con motivo |

## Sala final: ítems (propuesta, a validar)

Hay una categoría por equipo: una partida de N equipos usa las **N primeras**, en este orden. **Al iniciar se sortea qué categoría recibe cada equipo** (siempre se reparten todas las que están en juego), y cada equipo recibe la respuesta correcta de la suya al terminar el cuestionario.

Desde el 18/12/2026 cada categoría tiene **6 opciones y una sola correcta**. Puerta, llave, mapa y luz muestran una imagen por opción (`src/assets/escape`, aportadas por el responsable); código y palabra secreta, un solo dibujo y las opciones en texto. El orden de las categorías lo definió el responsable.

| # | Categoría | Pregunta en pantalla | Opciones | Correcta | ¿Se puede deducir? |
|---|---|---|---|---|---|
| 1 | Puerta | ¿Por qué puerta salen? | verde EVITAR · violeta IMPONER · amarilla INTERRUMPIR · gris APURAR · **azul COMPRENDER** · roja RESPONDER | E. Puerta azul | Sí (pregunta 2) |
| 2 | Llave | ¿Qué llave abre la puerta? | trébol SUPOSICIÓN · pica SILENCIO · corazón PRISA · **rombo RETROALIMENTACIÓN** · estrella RUMOR · luna JUICIO | D. Llave del rombo | Sí (pregunta 3) |
| 3 | Mapa | ¿Qué mapa los lleva a la salida? | ruta sin consultar · ruta adivinada · camino de siempre · **ruta compartida** · ruta impuesta · atajo personal | D | Sí (desempate) |
| 4 | Luz | ¿Qué luz ilumina el pasillo? | vela (solo las palabras) · lámpara de aceite (lo que ya creías) · **farol de camping (el contexto completo)** · linterna (la primera impresión) · farol antiguo (solo lo que querés ver) · antorcha (solo a quien habla más fuerte) | C | Sí (preguntas 1 y 6) |
| 5 | Código del candado | ¿Cuál es el código del candado? | 3·8·1·5 · 8·3·5·1 · 1·5·3·8 · **5·1·8·3** · 8·1·3·5 · 3·5·8·1 | D. 5·1·8·3 | **No** |
| 6 | Palabra secreta | ¿Cuál es la palabra secreta del guardián? | **DIÁLOGO** · CERTEZA · OBEDIENCIA · VELOCIDAD · CONTROL · VICTORIA | A. DIÁLOGO | Más o menos (pregunta 5) |

Con 3 equipos (el valor por defecto), la sala final es puerta → llave → mapa. Las letras de la tabla son las de la base: en pantalla las opciones salen en un orden sorteado en cada partida.

### Por qué está armado así

- **Mezcla de ítems deducibles y no deducibles.** Si todos se pudieran deducir de lo aprendido, nadie necesitaría hablar con los otros equipos. Si ninguno se pudiera deducir, adivinar sería pura suerte. El **candado** solo se resuelve preguntando o pagando −6, −12, −18 por errores sucesivos. Desde el 18/12/2026 está en la posición 5: entra recién en las partidas de 5 o 6 equipos, así que con menos equipos todas las categorías se pueden deducir (lo que empuja a hablar con los otros equipos es la penalización creciente y que cada uno tiene una sola respuesta segura). Los ítems deducibles premian a quien aprendió, pero arriesgarse cuesta cada vez más. Eso deja a cada equipo ante una decisión real: **colaborar o arriesgarse**.
- **Opciones con ideas del taller.** Los distractores son justamente los conceptos que el taller cuestiona (suposición, silencio, prisa, "lo que ya creías"), así que equivocarse también deja algo para discutir en el cierre.
- **La respuesta correcta está en distintas posiciones** (A, B, C y D aparecen todas), para que no se pueda adivinar por patrón.
- **El máximo de equipos sale de la cantidad de categorías.** Hay 6 categorías, así que el máximo es 6 equipos. Para permitir más equipos, alcanza con agregar categorías a `ITEMS` y subir `CONFIG.teams.max`.

## Diferencias entre las fuentes (resueltas así)

| Tema | docx | pptx | Se usa |
|---|---|---|---|
| Orden de opciones de la pregunta 1 | B tono, C contexto | B no verbal, C tono | docx (la correcta es D en ambas) |
| Texto de la pregunta 3, opción B | "…y verificación de comprensión" | "Ausencia de retroalimentación" | docx (más completo) |
| Puntaje | 7 + 3 | 10 por respuesta y argumento | **4 + 6** (decisión del cliente) |
| Tiempo | 1' por pregunta | 1' por pregunta | 1' para responder + 4' para argumentar (decisión del cliente) |
| Sala final | — | ordenar claves por "etapas" | ítems temáticos por equipo (decisión del cliente) |

## Preguntas que van a generar discusión

En tres preguntas hay más de una opción defendible:

- **Pregunta 3:** la D ("Suposición de que todos entendieron lo mismo") es casi la otra cara de la B.
- **Pregunta 6:** la A ("Percepción selectiva") está muy cerca del sesgo de confirmación.
- **Pregunta 7:** la B ("marco de referencia") dice casi lo mismo que la A.

Con la mecánica actual, un equipo que elige la D en la pregunta 3 pierde 3 puntos y no puede argumentarla, porque solo se argumenta la correcta. **Ahora el docente lo puede resolver desde el menú Preguntas**: marcar también la D como correcta (cualquiera de las dos vale, y el equipo argumenta la que eligió) o reescribir las opciones. Las preguntas por defecto se dejaron **tal como en el docx**, con una sola correcta: la decisión es del docente.
