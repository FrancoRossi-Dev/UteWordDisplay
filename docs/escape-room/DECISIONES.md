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
