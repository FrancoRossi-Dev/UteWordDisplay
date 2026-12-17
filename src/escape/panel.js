// Panel del facilitador en juego: funciones PURAS (sin Firebase, sin React, sin reloj).
// Tarjetas por pregunta y por equipo, su orden, el contador "por evaluar", la tabla de
// puntajes y la validación de "Ajustar puntos" (spec §6.2, HU-5).
// `settings` = ajustes de la partida ({ time, points }, settingsOf).
import { CONFIG } from './content.js'
import { computeScore, isLate, questionParts, ranking, stageOf } from './scoring.js'
import { challengesOf } from './juego.js'
import { getTeams } from './teams.js'

const list = (v) => (v ? Object.values(v) : [])
const byTs = (a, b) => (a.ts ?? 0) - (b.ts ?? 0)
const sum = (obj) => Object.values(obj).reduce((a, b) => a + b, 0)

// Estado de la tarjeta: "respondiendo" → "argumentando" → "por-evaluar" → "evaluada".
// ("sin-mostrar" no tiene tarjeta: el equipo todavía no llegó a esa pregunta.)
export function cardState(progress, review) {
  const stage = stageOf(progress)
  if (stage !== 'completa') return stage
  return review?.argumentOk === true || review?.argumentOk === false ? 'evaluada' : 'por-evaluar'
}

// Última vez que pasó algo en la pregunta (para ordenar las que están en curso).
export const lastActivity = (progress) =>
  Math.max(
    progress?.shownAt ?? 0,
    progress?.correctAt ?? 0,
    progress?.argumentAt ?? 0,
    ...list(progress?.attempts).map((a) => a.ts ?? 0),
  )

// Una tarjeta: todo lo que muestra PreguntaRevision, ya calculado.
export function reviewCard({ challenge, index, progress, review, now, settings }) {
  const ahora = now ?? lastActivity(progress)
  const attempts = list(progress?.attempts).sort(byTs)
  const correctIndex = attempts.findIndex((a) => a.correct)
  const parts = questionParts(progress, review, ahora, settings)
  return {
    id: challenge.id,
    index,
    challenge,
    estado: cardState(progress, review),
    attempts,
    intentoCorrecto: correctIndex >= 0 ? correctIndex + 1 : null,
    respuestaMs: progress?.shownAt != null ? (progress.correctAt ?? ahora) - progress.shownAt : null,
    argumentoMs: progress?.correctAt != null ? (progress.argumentAt ?? ahora) - progress.correctAt : null,
    argument: progress?.argument ?? null,
    argumentAt: progress?.argumentAt ?? null,
    tarde: isLate(progress, ahora, settings.time),
    anulada: review?.timeoutWaived === true,
    argumentOk: review?.argumentOk ?? null,
    parts,
    total: sum(parts),
    ultimaActividad: lastActivity(progress),
  }
}

const ORDEN = { 'por-evaluar': 0, respondiendo: 1, argumentando: 1, evaluada: 2 }

// Orden de las tarjetas (02 §6): primero "por evaluar" (la que espera hace más tiempo,
// arriba); después las que están en curso, la más reciente arriba; al final, las
// evaluadas, también la más reciente arriba. A igualdad, por número de pregunta.
export function sortReviewCards(cards) {
  return [...cards].sort((a, b) => {
    const grupo = (ORDEN[a.estado] ?? 3) - (ORDEN[b.estado] ?? 3)
    if (grupo !== 0) return grupo
    const porTiempo =
      a.estado === 'por-evaluar' ? (a.argumentAt ?? 0) - (b.argumentAt ?? 0) : b.ultimaActividad - a.ultimaActividad
    return porTiempo || a.index - b.index
  })
}

// Orden estable mientras el facilitador evalúa (F10). `anterior`: [{ id, estado }] tal como
// se mostró la última vez; `ordenadas`: las tarjetas con el orden de sortReviewCards.
// - Si cambió algo que hizo el equipo (pregunta nueva, empezó a argumentar, mandó un
//   argumento), se usa el orden nuevo: hay trabajo nuevo y tiene que subir.
// - Si lo único que cambió es la evaluación (entrar o salir de "evaluada"), se mantiene el
//   orden anterior: la tarjeta que se acaba de evaluar no se mueve debajo del cursor.
// Devuelve las tarjetas en el orden a mostrar.
export function stableOrder(anterior, ordenadas) {
  const antes = new Map((anterior ?? []).map((c, i) => [c.id, { i, estado: c.estado }]))
  if (antes.size !== ordenadas.length) return ordenadas
  const cambioDelEquipo = ordenadas.some((c) => {
    const previa = antes.get(c.id)
    if (!previa) return true
    if (previa.estado === c.estado) return false
    return previa.estado !== 'evaluada' && c.estado !== 'evaluada'
  })
  if (cambioDelEquipo) return ordenadas
  return [...ordenadas].sort((a, b) => antes.get(a.id).i - antes.get(b.id).i)
}

// Tarjetas de un equipo, ya ordenadas. Solo las preguntas que el equipo ya vio.
export function teamCards(game, teamId, now, settings) {
  const progress = game?.progress?.[teamId] ?? {}
  const reviews = game?.reviews?.[teamId] ?? {}
  const cards = challengesOf(game)
    .map((challenge, index) => ({ challenge, index }))
    .filter(({ challenge }) => progress[challenge.id]?.shownAt != null)
    .map(({ challenge, index }) =>
      reviewCard({ challenge, index, progress: progress[challenge.id], review: reviews[challenge.id], now, settings }),
    )
  return sortReviewCards(cards)
}

// Cantidad de argumentos por evaluar, en los equipos configurados.
export function pendingReviews(game) {
  let n = 0
  for (const { id } of getTeams(game?.config)) {
    const progress = game?.progress?.[id] ?? {}
    const reviews = game?.reviews?.[id] ?? {}
    for (const challenge of challengesOf(game)) {
      if (cardState(progress[challenge.id], reviews[challenge.id]) === 'por-evaluar') n++
    }
  }
  return n
}

// Tabla de puntajes: una fila por equipo configurado, en orden de ranking (los que
// escaparon primero, después por puntaje).
export function scoreRows(game, now, settings) {
  const teams = getTeams(game?.config)
  const scores = Object.fromEntries(
    teams.map(({ id }) => [
      id,
      computeScore({
        questions: game?.progress?.[id],
        reviews: game?.reviews?.[id],
        adjustments: game?.adjustments?.[id],
        finalRoom: game?.finalRoom?.[id],
        now,
        config: settings,
      }),
    ]),
  )
  const order = ranking(Object.fromEntries(teams.map(({ id }) => [id, game?.teams?.[id] ?? {}])), scores)
  const byId = Object.fromEntries(teams.map((t) => [t.id, t]))
  return order.map(({ teamId, escaped }) => ({
    teamId,
    name: byId[teamId].name,
    number: byId[teamId].number,
    escaped,
    subtotals: scores[teamId].subtotals,
    total: scores[teamId].total,
  }))
}

// Ajustes de puntos de todos los equipos, del más reciente al más viejo.
export function adjustmentList(game) {
  const names = Object.fromEntries(getTeams(game?.config).map((t) => [t.id, t.name]))
  return Object.entries(game?.adjustments ?? {})
    .filter(([teamId]) => names[teamId])
    .flatMap(([teamId, node]) => Object.entries(node ?? {}).map(([id, a]) => ({ id, teamId, team: names[teamId], ...a })))
    .sort((a, b) => (b.ts ?? 0) - (a.ts ?? 0))
}

// "Ajustar puntos": valor entero distinto de 0 (con signo) y motivo obligatorio (HU-5 CA5).
// Devuelve { errors: { valor?, motivo? }, value } en español.
export function validateAdjustment(valor, motivo, { maxPoints, maxReasonLength } = CONFIG.adjustment) {
  const errors = {}
  const texto = String(valor ?? '').trim().replace('−', '-')
  const n = Number(texto)
  if (!/^[+-]?\d+$/.test(texto)) errors.valor = 'Escribí un número entero, por ejemplo 2 o -2.'
  else if (n === 0) errors.valor = 'El ajuste no puede ser 0.'
  else if (Math.abs(n) > maxPoints) errors.valor = `Hasta ${maxPoints} puntos, para sumar o para restar.`
  const razon = String(motivo ?? '').trim()
  if (!razon) errors.motivo = 'Escribí el motivo del ajuste.'
  else if (razon.length > maxReasonLength) errors.motivo = `El motivo puede tener hasta ${maxReasonLength} caracteres.`
  return { errors, value: errors.valor ? null : n, reason: razon }
}

// Hora de un intento: "14:05:09" (24 h).
export const formatClock = (ts, timeZone) =>
  new Intl.DateTimeFormat('es-UY', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone }).format(ts)

// 48 000 ms → "0:48"; 135 000 → "2:15"
export function formatElapsed(ms) {
  const s = Math.max(0, Math.floor((ms ?? 0) / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
