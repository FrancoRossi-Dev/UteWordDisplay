// Cierre de la partida: funciones PURAS (sin Firebase, sin React, sin reloj). Spec §5,
// §6.2 a y e, HU-8. Ranking final, desempate y podio. Los puntajes siguen derivándose
// (scoreRows); acá solo se decide el orden final y quién ganó.
import { leaders, tiebreakWinner } from './scoring.js'
import { scoreRows } from './panel.js'
import { getTeams } from './teams.js'

const list = (v) => (v ? Object.values(v) : [])

// "Ahora" para calcular puntajes: al finalizar, el reloj se congela en `endedAt`. Así un
// equipo que quedó a mitad de una pregunta no sigue sumando tiempo vencido después del cierre.
export function scoringNow(game, now) {
  const endedAt = game?.session?.endedAt
  if (game?.session?.status === 'finished' && endedAt != null) return now == null ? endedAt : Math.min(now, endedAt)
  return now
}

// Ranking final (en orden) con los puntajes congelados al cierre.
export const finalRows = (game, now, settings) => scoreRows(game, scoringNow(game, now), settings)

// Estado del desempate para el panel (spec §6.2 e, HU-8 CA2–CA3).
// estado: "sin-empate" | "empate-en-juego" (todavía no se finalizó) | "disponible" |
//         "activo" | "resuelto"
export function tiebreakState(game, now, settings) {
  const rows = finalRows(game, now, settings)
  const empatados = leaders(rows)
  const tb = game?.session?.tiebreak
  const names = Object.fromEntries(getTeams(game?.config).map((t) => [t.id, t.name]))
  const teamIds = tb ? list(tb.teamIds) : empatados
  const answers = game?.tiebreakAnswers ?? {}
  const respuestas = teamIds.map((id) => ({
    teamId: id,
    name: names[id] ?? id,
    respondio: answers[id] != null,
    correct: answers[id]?.correct === true,
    option: answers[id]?.option ?? null,
    ts: answers[id]?.ts ?? null,
  }))
  let estado = 'sin-empate'
  if (tb?.winnerId) estado = 'resuelto'
  else if (tb?.active) estado = 'activo'
  else if (empatados.length > 1) estado = game?.session?.status === 'finished' ? 'disponible' : 'empate-en-juego'
  return {
    estado,
    empatados,
    teamIds,
    respuestas,
    propuesto: tiebreakWinner(answers, teamIds),
    ganador: tb?.winnerId ?? null,
    todosRespondieron: respuestas.length > 0 && respuestas.every((r) => r.respondio),
  }
}

// Podio de la presentación (spec §5, HU-8 CA1, CA3, CA4): primero los que escaparon,
// por puntaje (el ganador del desempate, arriba); después los que no escaparon.
// `empate`: hay empate en el primer puesto sin resolver.
export function podium(game, now, settings) {
  const rows = finalRows(game, now, settings)
  const winnerId = game?.session?.tiebreak?.winnerId ?? null
  let escaparon = rows.filter((r) => r.escaped)
  const ganador = escaparon.find((r) => r.teamId === winnerId)
  if (ganador) escaparon = [ganador, ...escaparon.filter((r) => r !== ganador)]
  const noEscaparon = rows.filter((r) => !r.escaped)
  const empatados = leaders(rows)
  return {
    escaparon: escaparon.map((r, i) => ({ ...r, puesto: i + 1, ganoDesempate: r.teamId === winnerId })),
    noEscaparon: noEscaparon.map((r, i) => ({ ...r, puesto: escaparon.length + i + 1 })),
    nadieEscapo: escaparon.length === 0,
    empate: !ganador && empatados.length > 1 ? empatados : [],
  }
}

// Medalla para los tres primeros puestos de los que escaparon.
// Medalla del podio para los tres primeros puestos (clase de color del ícono), o null.
export const medal = (puesto) => ['oro', 'plata', 'bronce'][puesto - 1] ?? null
