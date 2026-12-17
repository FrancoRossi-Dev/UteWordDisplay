# Como me siento hoy

App interactiva en tiempo real para eventos y cursos. Los participantes escanean un QR con su teléfono y sus respuestas aparecen en pantalla al instante.

**Sitio publicado:** [utemostrarpalabras.netlify.app](https://utemostrarpalabras.netlify.app) (Netlify). El Desafío está en [utemostrarpalabras.netlify.app/escape](https://utemostrarpalabras.netlify.app/escape).

## Pantallas

Hay tres modos de uso, accesibles desde el hub central (`/`):

### 😊 ¿Cómo me siento hoy? — `/emocion`
Los participantes escanean el QR y eligen una emoción. Los íconos aparecen orbitando en la pantalla grande en tiempo real.

- **Pantalla grande:** `/emocion`
- **Formulario móvil:** `/emocion/enviar`

### 📊 Retroalimentación del curso — `/opinion`
Al final del curso, los participantes califican su experiencia del 1 al 5 y dejan un comentario opcional. La pantalla muestra un velocímetro con el promedio y los comentarios flotan como burbujas.

- **Pantalla grande:** `/opinion`
- **Formulario móvil:** `/opinion/enviar`

Los comentarios de la última hora se muestran de forma continua. Las respuestas anteriores a 60 minutos se ignoran automáticamente.

### 🔐 Desafío: Comunicación Efectiva — `/escape`
Trivia por equipos con sala de escape final. Cada equipo juega desde un celular; el facilitador evalúa los argumentos en vivo y el proyector muestra el avance y, al final, el podio. Puede haber varias partidas a la vez (cada una con su código de 4 caracteres) y cada partida vence a los 7 días.

- **Partidas (facilitador, con PIN):** `/escape` → crear, abrir o eliminar partidas
- **Presentación (proyector):** `/escape/{código}` → QR, código y avance de los equipos
- **Celular de cada equipo:** `/escape/{código}/jugar` (o `/escape/jugar` para escribir el código)
- **Panel del facilitador:** `/escape/{código}/facilitador`
- **Banco de preguntas y ajustes:** `/escape/preguntas` y `/escape/ajustes`

Las ilustraciones de la sala final son SVG dibujados en código (`src/components/escape/Ilustraciones.jsx`, guía de estilo en `docs/escape-room/ilustraciones.md`) y los íconos son de `lucide-react`.

El PIN del facilitador se configura en `.env.local` con `VITE_ADMIN_PIN` (y en Netlify, como las demás variables). Las especificaciones, el diseño técnico, el contenido y el registro de decisiones están en [`docs/escape-room/`](docs/escape-room/).

## Stack

- **Frontend:** React + Vite
- **Sincronización en tiempo real:** Firebase Realtime Database
- **Deploy:** Netlify
- **QR:** `qrcode.react`
- **Estilos:** CSS plano (sin framework)

## Configuración local

### 1. Clonar e instalar

```bash
git clone <repo-url>
cd como-me-siento-hoy
npm install
```

### 2. Crear el proyecto en Firebase

1. Ir a [console.firebase.google.com](https://console.firebase.google.com)
2. Crear un proyecto nuevo
3. Activar **Realtime Database** → crear en modo test
4. En **Configuración del proyecto → General → Tus apps**, registrar una app web y copiar el objeto `firebaseConfig`

### 3. Variables de entorno

Crear `.env.local` en la raíz del proyecto (ya está en `.gitignore`):

```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_DATABASE_URL=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_APP_ID=
VITE_ADMIN_PIN=        # PIN del facilitador del Desafío (/escape)
```

Ver `.env.example` como referencia.

### 4. Correr en desarrollo

```bash
npm run dev       # servidor local en localhost:5173
npm run build     # build de producción → dist/
npm run preview   # previsualizar el build en localhost:4173
```

### 5. Controles de calidad (Desafío)

```bash
npm run verify      # los 7 controles, corta en el primero que falla
npm test            # tests (vitest)
npm run test:rules  # tests de las reglas en el emulador (requiere Java)
```

`verify` corre, en orden: build (C1), tests (C2), cobertura ≥ 90 % de `src/escape/*.js` (C3), lint (C4), textos de la interfaz en español (C5), alcance de los cambios respecto de `main` (C6) y reglas de arquitectura (C7). Los detalles están en `docs/escape-room/04-plan-desarrollo.md` §3.

## Deploy en Netlify

1. Subir el repo a GitHub
2. En [app.netlify.com](https://app.netlify.com) → **Add new site → Import an existing project**
3. Conectar el repo. Netlify detecta Vite automáticamente:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
4. En **Site Settings → Environment Variables**, agregar las mismas variables de `.env.local`
5. Hacer redeploy

El archivo `public/_redirects` ya tiene la regla `/* /index.html 200` necesaria para que el ruteo de React funcione en Netlify.

## Modelo de datos en Firebase

```
words/
  latest/               ← emoción más reciente (se sobreescribe)
    emotionId: "emotion_3"
    ts: 1718000000000

feedback/
  responses/
    {id}/               ← cada respuesta de la retroalimentación
      score: 4          ← número del 1 al 5
      comment: "Muy bueno"
      ts: 1718000000000

escape/
  bank/                 ← banco de preguntas compartido (lo edita el facilitador)
    challenges/{id}     ← pregunta, opciones A–D, correctas, argumento de referencia, orden
    tiebreaker          ← pregunta de desempate
    settings            ← tiempos y puntos por defecto
  index/{código}        ← lista de partidas (nombre, createdAt, estado)
  games/{código}/       ← una partida (vence a los 7 días de meta/createdAt)
    meta, config        ← nombre, createdAt · cantidad y nombres de equipos
    challenges, tiebreaker, settings   ← copia del banco al iniciar
    session             ← estado (lobby | playing | finished), podio, desempate
    teams/{teamId}      ← celular conectado, pregunta actual, hora de salida
    progress, reviews, adjustments     ← respuestas, evaluaciones y ajustes
    finalRoom, tiebreakAnswers         ← elecciones de la sala final y del desempate
```

Los puntajes no se guardan: se calculan siempre a partir de estos datos (`src/escape/scoring.js`).

## Cómo publicar las reglas de Firebase

Las reglas de Realtime Database están versionadas en [`database.rules.json`](database.rules.json). Son **obligatorias** para el Desafío: Comunicación Efectiva (`/escape`), porque hacen que cada partida venza a los 7 días. Además conservan el acceso de `/emocion` (`words/`) y `/opinion` (`feedback/`).

> ⚠️ Publicar reglas reemplaza las que están en la consola. Si faltara `words` o `feedback`, las otras salas dejarían de funcionar. Hacerlo en un momento sin talleres en curso.

1. **Comparar.** Consola de Firebase → Realtime Database → **Reglas**. Revisar que lo que hay hoy (por ejemplo, alguna regla agregada a mano) esté contemplado en `database.rules.json`.
2. **Probar.** Con Java instalado, `npm run test:rules` corre los tests de las reglas en el emulador local (no toca el proyecto real). Opcional: probar en el **Rules Playground** de la consola, por ejemplo leer `escape/games/XXXX` de una partida vieja (debe fallar).
3. **Publicar.** Copiar el contenido de `database.rules.json` en el editor de reglas de la consola y tocar **Publicar**.
4. **Verificar.** Abrir `/emocion` y `/opinion` y mandar una respuesta en cada una; abrir `/escape`, crear una partida y abrir su presentación.

Qué garantizan:

| Ruta | Lectura | Escritura |
|---|---|---|
| `words/`, `feedback/` | Libre | Libre (igual que antes) |
| `escape/bank/` (banco de preguntas) | Libre | Libre (no vence) |
| `escape/index/{código}` | Libre (lista de partidas) | Crear solo con la hora del servidor; actualizar mientras está vigente sin cambiar `createdAt`; borrar siempre |
| `escape/games/{código}` | Solo durante 7 días desde `meta/createdAt` | Igual que el índice: la vida de una partida no se puede extender |
| Cualquier otra ruta | Cerrada | Cerrada |

Los datos vencidos quedan bloqueados en el momento en que vencen, y se borran la próxima vez que alguien abre `/escape`. El vencimiento (604800000 ms = 7 días) tiene que coincidir con `gameTtlDays` en `src/escape/content.js`: un test lo controla. Sin autenticación, estas reglas no protegen contra alguien malintencionado; lo que garantizan es el vencimiento.

## Rutas completas

| Path | Componente | Uso |
|------|------------|-----|
| `/` | `Hub` | Selector de pantalla (para el facilitador) |
| `/emocion` | `Display` | Pantalla grande — emociones orbitando |
| `/emocion/enviar` | `Form` | Formulario móvil — elegir emoción |
| `/opinion` | `FeedbackDisplay` | Pantalla grande — velocímetro + burbujas |
| `/opinion/enviar` | `FeedbackForm` | Formulario móvil — calificación y comentario |
| `/escape` | `EscapePartidas` | Partidas del Desafío (con PIN) |
| `/escape/preguntas` | `EscapePreguntas` | Banco de preguntas (con PIN) |
| `/escape/ajustes` | `EscapeAjustes` | Tiempos y puntos (con PIN) |
| `/escape/jugar` | `EscapeIngresarCodigo` | Celular — escribir el código de la partida |
| `/escape/:codigo` | `EscapePresentacion` | Proyector — QR, avance y podio |
| `/escape/:codigo/jugar` | `EscapeJuego` | Celular del equipo |
| `/escape/:codigo/facilitador` | `EscapeFacilitador` | Antesala y panel en vivo (con PIN) |

## Notas

- El QR se genera en tiempo de ejecución con `window.location.origin`, sin URL hardcodeada.
- No hay backend — Firebase maneja toda la sincronización vía `onValue` / `onChildAdded`.
- Las animaciones son CSS puro, sin librería de animaciones.
