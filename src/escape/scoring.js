// Puntaje y estado del juego: funciones PURAS (sin Firebase, sin React, sin reloj).
// El puntaje no se guarda: se deriva de las marcas de tiempo, los intentos, las
// evaluaciones y los ajustes (02-diseno-tecnico §4.7). `now` siempre llega por parámetro.
import { CONFIG, itemsForGame } from './content.js'

// Firebase devuelve las listas como objetos { pushId: valor }; en tests suelen ser arrays.
const list = (v) => (v ? Object.values(v) : [])
const wrongCount = (attempts) => list(attempts).filter((a) => !a.correct).length
// n × puntos, sin devolver -0 (0 × -3 en JS es -0).
const times = (n, pts) => (n === 0 ? 0 : n * pts)

// ¿Se venció alguna etapa de la pregunta? Una sola penalización por pregunta.
// Se usa `!= null` y no truthiness: un timestamp 0 es válido.
export function isLate(q, now, time) {
  if (!q) return false
  const answerLate = q.shownAt != null && (q.correctAt ?? now) - q.shownAt > time.answerSeconds * 1000
  const argumentLate =
    q.correctAt != null && (q.argumentAt ?? now) - q.correctAt > time.argumentSeconds * 1000
  return answerLate || argumentLate
}

// Desglose de una pregunta: lo comparten questionPoints, computeScore y el panel.
export function questionParts(q, review, now, { points, time }) {
  if (!q) return { aciertos: 0, argumentos: 0, errores: 0, tiempo: 0 }
  return {
    aciertos: q.correctAt != null ? points.correct : 0,
    argumentos: review?.argumentOk === true ? points.argument : 0,
    errores: times(wrongCount(q.attempts), points.wrong),
    tiempo: isLate(q, now, time) && !review?.timeoutWaived ? points.timeout : 0,
  }
}

const sum = (obj) => Object.values(obj).reduce((a, b) => a + b, 0)

export const questionPoints = (q, review, now, config = CONFIG) =>
  sum(questionParts(q, review, now, config))

// Sala final: la penalización crece dentro de cada paso, para que adivinar no convenga.
// El k-ésimo error en una misma categoría resta k × wrongItem: con −6, el primero −6, el
// segundo −12, el tercero −18. Cada categoría empieza de nuevo.
export const wrongItemPenalty = (k, wrongItem) => times(k, wrongItem)

// Total de la sala final de un equipo: por categoría, 1 + 2 + … + n errores.
export function finalRoomPenalty(attempts, wrongItem) {
  const porCategoria = {}
  for (const a of list(attempts)) {
    if (!a.correct) porCategoria[a.itemId] = (porCategoria[a.itemId] ?? 0) + 1
  }
  return Object.values(porCategoria).reduce((total, n) => total + times((n * (n + 1)) / 2, wrongItem), 0)
}

// Puntaje total de UN equipo.
// questions: progress/{teamId}   ({ challengeId: progreso })
// reviews:   reviews/{teamId}    ({ challengeId: { argumentOk, timeoutWaived } })
// adjustments: adjustments/{teamId} ({ pushId: { points, reason } })
// finalRoom: finalRoom/{teamId}  ({ attempts: { pushId: { itemId, option, correct } } })
export function computeScore({ questions, reviews, adjustments, finalRoom, now, config = CONFIG }) {
  const subtotals = { aciertos: 0, argumentos: 0, errores: 0, tiempo: 0, salaFinal: 0, ajustes: 0 }
  const byQuestion = {}

  for (const [id, q] of Object.entries(questions ?? {})) {
    const parts = questionParts(q, reviews?.[id], now, config)
    for (const k in parts) subtotals[k] += parts[k]
    byQuestion[id] = sum(parts)
  }

  subtotals.salaFinal = finalRoomPenalty(finalRoom?.attempts, config.points.wrongItem)
  subtotals.ajustes = list(adjustments)
    .map((a) => a?.points)
    .filter((p) => typeof p === 'number' && Number.isFinite(p))
    .reduce((a, b) => a + b, 0)

  return { total: sum(subtotals), byQuestion, subtotals }
}

// Etapa de una pregunta para un equipo.
export function stageOf(q) {
  if (q?.shownAt == null) return 'sin-mostrar'
  if (q.correctAt == null) return 'respondiendo'
  if (q.argumentAt == null) return 'argumentando'
  return 'completa'
}

// Avance en la sala final. Las categorías se resuelven EN ORDEN: un acierto en una
// categoría posterior a la actual no cuenta.
export function finalRoomStep(teamCount, finalRoomAttempts) {
  const items = itemsForGame(teamCount)
  const attempts = list(finalRoomAttempts)
  const solved = new Set(attempts.filter((a) => a.correct).map((a) => a.itemId))

  const solvedItemIds = []
  for (const item of items) {
    if (!solved.has(item.id)) break
    solvedItemIds.push(item.id)
  }

  const stepIndex = solvedItemIds.length
  const escaped = stepIndex === items.length
  const currentItemId = escaped ? null : items[stepIndex].id
  const triedOptions = attempts
    .filter((a) => a.itemId === currentItemId && !a.correct)
    .map((a) => a.option)

  return { stepIndex, solvedItemIds, escaped, currentItemId, triedOptions }
}

const byTeamNumber = (a, b) => a.localeCompare(b, 'es', { numeric: true })

// Orden de salida de los equipos que escaparon (por `finishedAt` del servidor).
export function escapeOrder(teams) {
  return Object.entries(teams ?? {})
    .filter(([, t]) => t?.finishedAt != null)
    .sort(([a, ta], [b, tb]) => ta.finishedAt - tb.finishedAt || byTeamNumber(a, b))
    .map(([id]) => id)
}

// Ranking: primero los que escaparon (por puntaje), después el resto (por puntaje).
// `teams` debe tener una entrada por cada equipo configurado, aunque esté vacía.
// A igual puntaje, entre los escapados va primero el que salió antes (el empate real
// se resuelve con el desempate); entre los demás, por número de equipo.
export function ranking(teams, scores) {
  return Object.entries(teams ?? {})
    .map(([teamId, t]) => ({
      teamId,
      escaped: t?.finishedAt != null,
      total: scores?.[teamId]?.total ?? 0,
      finishedAt: t?.finishedAt ?? null,
    }))
    .sort(
      (a, b) =>
        Number(b.escaped) - Number(a.escaped) ||
        b.total - a.total ||
        (a.escaped ? a.finishedAt - b.finishedAt : 0) ||
        byTeamNumber(a.teamId, b.teamId),
    )
    .map(({ teamId, escaped, total }) => ({ teamId, escaped, total }))
}

// Equipos empatados en el primer puesto ENTRE LOS QUE ESCAPARON.
// Un solo elemento = no hay empate; vacío = nadie escapó.
export function leaders(rank) {
  const escaped = rank.filter((r) => r.escaped)
  if (escaped.length === 0) return []
  const top = escaped[0].total
  return escaped.filter((r) => r.total === top).map((r) => r.teamId)
}

// Ganador del desempate: el primer equipo empatado que acertó (por `ts`).
export function tiebreakWinner(tiebreakAnswers, teamIds) {
  const winner = Object.entries(tiebreakAnswers ?? {})
    .filter(([id, a]) => teamIds.includes(id) && a?.correct)
    .sort(([, a], [, b]) => a.ts - b.ts)[0]
  return winner ? winner[0] : null
}
