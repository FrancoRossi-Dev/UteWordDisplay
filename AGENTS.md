# AGENTS.md

This file provides guidance to coding agents (Codex and others) when working with code in this repository. It mirrors `CLAUDE.md`; keep both in sync.

## What This Is

A real-time interactive app for live events: a QR code on a display screen links participants to a mobile form. They pick or type a word, and it floats up on the display in real time. The UI is in Argentine Spanish.

Three rooms share the app: `/emocion` (emotions), `/opinion` (course feedback) and `/escape` (a team trivia with a final escape room, the largest module — see "Escape-room module").

## Stack

- React + Vite, plain CSS (no UI framework)
- Firebase Realtime Database for sync (no backend)
- Deployed on Netlify
- `qrcode.react` for QR generation, `react-router-dom` v6 for routing

## Dev Commands

```bash
npm install
npm run dev        # local dev server (localhost:5173)
npm run build      # production build → dist/
npm run preview    # preview dist/ at localhost:4173
npm run verify     # escape-room quality gate (C1–C7), stops at the first failure
npm test           # vitest
npm run test:rules # Firebase rules tests on the local emulator (needs Java)
```

## Routes

| Path | Component | Purpose |
|------|-----------|---------|
| `/` | `Hub.jsx` | Room picker for the facilitator |
| `/emocion` · `/emocion/enviar` | `Display.jsx` · `Form.jsx` | Big screen with orbiting emotions · mobile form |
| `/opinion` · `/opinion/enviar` | `FeedbackDisplay.jsx` · `FeedbackForm.jsx` | Course feedback gauge · mobile form |
| `/escape/**` | `src/pages/escape/` | "Desafío: Comunicación Efectiva" — see below |

## Escape-room module (`/escape`)

Team trivia with a final escape room. Specs, technical design, content, progress log and decisions live in `docs/escape-room/` (read `02-diseno-tecnico.md` before changing anything).

| Path | Page | Purpose |
|------|------|---------|
| `/escape` | `EscapePartidas` | Create / open / delete games (admin PIN) |
| `/escape/preguntas` · `/escape/ajustes` | `EscapePreguntas` · `EscapeAjustes` | Question bank · times and points (PIN) |
| `/escape/jugar` | `EscapeIngresarCodigo` | Phone: type the game code |
| `/escape/:codigo` | `EscapePresentacion` | Projector: QR, team progress, podium |
| `/escape/:codigo/jugar` | `EscapeJuego` | Team phone |
| `/escape/:codigo/facilitador` | `EscapeFacilitador` | Lobby + live panel (PIN) |

Rules for working on it:

- **Layers.** Pure logic in `src/escape/*.js` (tested, ≥ 90 % coverage). Only `src/escape/escapeDb.js` and the `src/escape/use*.js` hooks import `firebase/database`; views never talk to Firebase directly. `src/firebase.js` is not modified — import `db` from it.
- **Data.** Everything is under `escape/` (`bank/`, `index/{code}`, `games/{code}/…`). Scores are never stored: they are derived from `progress`, `reviews`, `adjustments` and `finalRoom`. Each node has a single writer; write-once values (`shownAt`, `correctAt`, `argument`, `finishedAt`, code reservation, seeding) use `runTransaction`. Timestamps use `serverTimestamp()`.
- **Time.** `Date.now()` only inside `useServerNow.js`; scoring functions receive `now` as a parameter.
- **Rules.** `database.rules.json` makes games expire after 7 days (must match `gameTtlDays` in `content.js`). Never publish rules to the console from an agent — the human does it (README, "Cómo publicar las reglas").
- **UI language.** Every visible string (including `aria-label`, `alt`, `title`, tab titles and error messages) is in Argentine Spanish; `npm run check:es` enforces it.
- **Scope.** `npm run check:scope` fails on files changed outside the allowlist (`04-plan-desarrollo.md` §3.4). `/emocion` and `/opinion` must not change.
- **Local testing.** Use the Firebase emulator (`npx firebase emulators:start --only database --project demo-escape` and point `VITE_FIREBASE_DATABASE_URL` at it), never the production database.
- **Env.** `VITE_ADMIN_PIN` is the facilitator PIN. Never print or commit it.

## Firebase Data Model (`/emocion`)

All word submissions overwrite a **single node** at `words/latest`:

```js
{ word: "Confianza", ts: 1718000000000 }
```

This is intentional — only the most recent word is kept, not a history. The Display page uses the `ts` field (plus a random suffix) as a unique React key so the same word submitted twice still triggers a new animation.

## Key Implementation Details

- **QR URL** is derived at runtime: `${window.location.origin}/submit` — no hardcoded URL needed.
- **`listenForWord(callback)`** returns the Firebase `unsubscribe` function directly; Display.jsx returns it from `useEffect` as the cleanup.
- **Word animation** lasts 4500ms (CSS keyframe ~4s + 500ms buffer before React state cleanup).
- **`public/_redirects`** must contain `/* /index.html 200` — required for Netlify SPA routing.

## Environment Variables

All in `.env.local` (gitignored). See `.env.example` for the template and `.claude/firebase.md` for setup steps.

```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_DATABASE_URL=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_APP_ID=
VITE_ADMIN_PIN=
```

On Netlify: **Site Settings → Environment Variables**. Redeploy after adding them.

## Constraints

- No backend — Firebase handles all sync via `onValue` (not `get`).
- Floating word animation is pure CSS keyframes — no animation library.
- Display and Form are fully independent pages with no shared state.
- Access env vars with `import.meta.env.VITE_*` (Vite convention).
