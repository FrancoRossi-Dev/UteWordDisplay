# Desafío: Comunicación Efectiva · Documentación para el desarrollo

Sala nueva de la app UteWordDisplay: trivia por equipos con sala de escape final. Cada equipo responde desde el celular de su representante, argumenta sus aciertos contra reloj, el facilitador puntúa en vivo y, al final, los equipos tienen que juntar los ítems que encontró cada uno (puerta, llave, candado…) para escapar.

| Documento | Para qué |
|---|---|
| `01-spec-funcional.md` | Vistas, reglas, flujos, historias de usuario, criterios de aceptación y decisiones a confirmar |
| `02-diseno-tecnico.md` | Rutas, archivos, modelo de datos en Firebase, puntaje derivado, idioma, plan por fases y definición de terminado |
| `03-contenido.md` | Preguntas, puntaje, tiempos e ítems de la sala final, en versión legible |
| `04-plan-desarrollo.md` | Features en orden (F0–F9), ciclo de trabajo, controles de calidad y puntos de control humanos |
| `content.js` | Contenido + configuración ejecutable → va a `src/escape/content.js` |

**Vistas:** `/escape` (partidas: crear / listar, con PIN) · `/escape/preguntas` (banco de preguntas editable, con PIN) · `/escape/{codigo}` (presentación + QR) · `/escape/{codigo}/jugar` (celular) · `/escape/{codigo}/facilitador` (panel con PIN).

**Partidas:** puede haber varias en simultáneo, aisladas por su código, y cada una vence a los 7 días de creada (reglas de Firebase + limpieza automática).

---

## Prompt para el agente de desarrollo

```
Vas a implementar la sala "Desafío: Comunicación Efectiva" en este repo
(React + Vite + Firebase Realtime Database, sin backend).

1. Leé en orden: docs/escape-room/01-spec-funcional.md, 02-diseno-tecnico.md,
   03-contenido.md, 04-plan-desarrollo.md y content.js. Leé también src/firebase.js,
   src/App.jsx, src/pages/Hub.jsx, src/components/QrPanel.jsx y src/pages/FeedbackForm.jsx
   para seguir los patrones existentes.
2. Seguí 04-plan-desarrollo.md al pie de la letra: features F0 → F9 en orden, una rama y un PR
   por feature hacia feature/escape-room, y el ciclo de trabajo de §2 en cada una.
3. Al cerrar cada feature, `npm run verify` tiene que estar en verde (controles C1–C7)
   y PROGRESO.md tiene que estar actualizado con la evidencia de cada criterio
   y la checklist manual.
4. En las features marcadas con ★ (F3, F5, F9), DETENETE después del PR y esperá
   la aprobación humana. En las demás, seguí con la siguiente.
5. Usá la conexión de Firebase existente (`db` de src/firebase.js), sin modificar ese archivo.
   Escribí database.rules.json, pero NUNCA publiques reglas en la consola.
6. content.js es la única fuente de verdad de los tiempos, los puntos, los ítems y las
   preguntas iniciales. Las vistas leen las preguntas del banco o de la copia de la partida.
   El puntaje se DERIVA en scoring.js.
7. Toda la interfaz va estrictamente en español (02 §8).
8. Dependencias: solo las permitidas en 04 §3.3. No modifiques /emocion ni /opinion.
9. Las reglas para detenerte y preguntar están en 04 §2. Las ambigüedades menores se
   resuelven con la opción más simple y se anotan en DECISIONES.md.
```
