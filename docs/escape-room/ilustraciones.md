# Ilustraciones de la sala final · pedido de imágenes

> **Estado (18/12/2026):** el responsable aportó imágenes propias de puertas, llaves, mapas y luces, 6 de cada una, en `src/assets/escape` (`door_1…6`, `key_1…6`, `map_1…6`, `light_1…6`). Las PNG son el original. El juego usa las copias WebP: `npm run convert:escape` las regenera, y pesan 568 KB en total contra 2,9 MB.
>
> La pantalla "¡Escaparon!" usa `victoria.png`, una puerta azul abierta con papel picado que también aportó el responsable. El juego usa la copia WebP de 512 px y 24 KB, contra 850 KB del original de 1254 px. `npm run convert:escape` achica a 512 px las imágenes más grandes.
>
> El código del candado y la palabra secreta siguen como dibujos SVG en `src/components/escape/Ilustraciones.jsx`. Se redibujaron en el estilo de esas imágenes: formas redondeadas, volumen suave, marco beige y sin contorno. Para reemplazarlos por imágenes, alcanza con dejar `candado.png` o `palabra.png` en esa carpeta y correr `npm run convert:escape`: el juego las usa en lugar del dibujo.
>
> Lo de abajo es el pedido original del 17/12, que quedó como guía de estilo. Ahora los nombres y la carpeta son los de arriba.
>
> **Estado anterior (17/12/2026):** el responsable pidió que el agente dibuje las ilustraciones, en SVG.

Estas imágenes reemplazan los emojis de la sala final. Cada opción de cada categoría tiene su propia ilustración, así elegir se siente como elegir un objeto y no como leer un texto.

## Cómo entregarlas

1. Generar cada imagen con el **bloque de estilo** de abajo seguido del prompt de la imagen. Conviene usar el mismo modelo, y la misma semilla o la misma imagen de referencia, para todo el set.
2. Guardarlas en PNG, cuadradas (1024×1024), con el **nombre exacto** de la tabla.
3. Dejarlas en `src/components/escape/ilustraciones/`. El agente las convierte a WebP (`node scripts/convert-webp.mjs src/components/escape/ilustraciones`) y las conecta.
4. Si falta alguna, el juego muestra el ícono de la categoría en su lugar: se pueden entregar de a poco.

## Reglas para todo el set

- **Ninguna imagen puede delatar la respuesta correcta.** Las cuatro opciones de una categoría tienen que ser igual de atractivas, igual de detalladas y del mismo tamaño. Ninguna "brilla más" que las otras.
- **Sin texto, letras ni números legibles.** Las palabras grabadas, los códigos y los nombres van en la interfaz, debajo de la imagen.
- **Sin estética de mazmorra:** nada de piedra, antorchas, cadenas, calaveras ni madera vieja. El escenario es contemporáneo: un estudio de arquitectura, un edificio moderno, una oficina luminosa.

## Bloque de estilo (pegar al principio de cada prompt)

```
Flat geometric vector illustration, editorial style. Simple bold shapes with 2–3 tones per
object and a subtle paper grain texture. Palette: deep blue #004CBA, warm orange #F08219,
warm neutrals (#F4EFE6, #D9D2C5, #2B2B2B), plus the single identifying colour named below.
One centred object, three-quarter front view, soft light from the top left, a small soft
shadow under the object. Solid pure white background (#FFFFFF), no frame, no border.
Square 1:1. Contemporary, architectural, calm. No text, no letters, no numbers, no logos.
No dungeon, no stone walls, no torches, no chains, no medieval elements.
```

## Imágenes

| Archivo | Categoría · opción | Prompt (después del bloque de estilo) |
|---|---|---|
| `puerta-A.png` | Puerta · roja | `A modern tall rectangular door painted red (#D64545) with a slim vertical brushed-metal handle, set in a minimal white door frame, a thin engraved band across the middle with no readable text.` |
| `puerta-B.png` | Puerta · azul | `A modern door with a rounded arched top painted blue (#3A7BD5) with a round brass knob, set in a minimal white door frame, a thin engraved band across the middle with no readable text.` |
| `puerta-C.png` | Puerta · verde | `A modern double door, both leaves painted green (#3FA36B) with two short horizontal handles, set in a minimal white door frame, a thin engraved band across the middle with no readable text.` |
| `puerta-D.png` | Puerta · gris | `A modern pivot door painted grey (#8A8F98) with a small round porthole window, set in a minimal white door frame, a thin engraved band across the middle with no readable text.` |
| `llave-A.png` | Llave · plata | `A single large key in polished silver (#C9CED6) with a round open bow and simple teeth, lying diagonally, a small blank engraved plate on the shaft.` |
| `llave-B.png` | Llave · hierro | `A single large key in dark matte iron (#4A4E57) with a square bow and simple teeth, lying diagonally, a small blank engraved plate on the shaft.` |
| `llave-C.png` | Llave · dorada | `A single large key in warm gold (#E0B03A) with a clover-shaped bow and simple teeth, lying diagonally, a small blank engraved plate on the shaft.` |
| `llave-D.png` | Llave · bronce | `A single large key in bronze (#B0703A) with a triangular bow and simple teeth, lying diagonally, a small blank engraved plate on the shaft.` |
| `candado.png` | Código del candado | `A sturdy modern combination padlock in deep blue with an orange shackle, four rotating number dials on the front shown as plain blank rings with no visible digits.` |
| `linterna-A.png` | Linterna · ilumina solo las palabras | `A modern handheld flashlight casting a very narrow beam onto a few small floating abstract word-shaped bars, the rest of the space left dark grey.` |
| `linterna-B.png` | Linterna · ilumina lo que ya creías | `A modern handheld flashlight whose beam hits a round mirror and bounces straight back onto the flashlight itself, forming a small closed loop of light.` |
| `linterna-C.png` | Linterna · ilumina el contexto completo | `A modern handheld flashlight casting a wide soft cone of light over a small simple scene of abstract shapes: a table, two chairs and a plant.` |
| `linterna-D.png` | Linterna · ilumina la primera impresión | `A modern handheld flashlight giving off one short bright starburst flash right at its lens, the flash fading quickly into the background.` |
| `palabra.png` | Palabra secreta | `A modern rolled-out paper scroll held by two blue rods, the paper showing a few horizontal blank lines with no letters, a small orange wax-like seal in one corner.` |
| `mapa-A.png` | Mapa · atajo personal | `A folded paper map seen from above, with one short dashed line cutting straight across the folds from a single small figure marker to an exit marker.` |
| `mapa-B.png` | Mapa · camino de siempre | `A folded paper map seen from above, with one thick, worn, repeatedly traced path that loops around in the same circle back to its start.` |
| `mapa-C.png` | Mapa · ruta sin consultar | `A folded paper map seen from above, with one winding route drawn in a single colour and several blank question-mark-shaped markers left empty along it.` |
| `mapa-D.png` | Mapa · ruta compartida | `A folded paper map seen from above, with three routes in different colours, each starting from a separate figure marker and joining into one path to an exit marker.` |
| `escape-victoria.png` | Pantalla "¡Escaparon!" | `An open modern door seen from the front, warm orange light spilling out of the doorway onto the floor, a few simple geometric confetti shapes in blue and orange floating in the air.` |

Total: 19 imágenes. El candado y la palabra secreta tienen una sola imagen porque sus opciones son códigos y palabras, que se leen en el texto de cada tarjeta.
