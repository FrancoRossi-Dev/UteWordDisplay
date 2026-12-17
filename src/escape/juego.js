// Estado del juego en marcha: funciones PURAS (sin Firebase, sin React, sin reloj).
// Las usan el celular (02-diseno-tecnico §6), la presentación y el panel. `now` y los
// datos de la partida llegan siempre por parámetro.
import { CONFIG } from './content.js'
import { finalRoomStep, stageOf } from './scoring.js'
import { getTeams, teamCountOf } from './teams.js'

const list = (v) => (v ? Object.values(v) : [])
const byTs = (a, b) => (a.ts ?? 0) - (b.ts ?? 0)

// Copia de las preguntas de la partida (Firebase devuelve el array como array u objeto).
export const challengesOf = (game) => list(game?.challenges)

// Puntos con signo, con el signo menos tipográfico: +4, −3, 0.
export const formatPoints = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0')

// Puesto como ordinal: 1 → "1.º".
export const ordinal = (n) => `${n}.º`

// Temporizador: cuenta regresiva desde `desde` (marca del servidor). Sin `desde` o sin
// hora del servidor muestra el tiempo completo. "agotado" usa el mismo criterio que
// isLate (pasó más del tiempo), así el aviso y el −3 coinciden.
export function timerState(desde, segundos, ahora, warningSeconds = CONFIG.time.warningSeconds) {
  const totalMs = segundos * 1000
  const transcurrido = desde == null || ahora == null ? 0 : Math.max(0, ahora - desde)
  const restanteMs = Math.max(0, totalMs - transcurrido)
  const fase = transcurrido > totalMs ? 'agotado' : restanteMs <= warningSeconds * 1000 ? 'final' : 'normal'
  const s = Math.ceil(restanteMs / 1000)
  return { restanteMs, fase, texto: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
}

// Pregunta actual de un equipo: { index, total, challenge, progress } o null si ya
// terminó las preguntas (o la partida no tiene).
export function currentQuestion(game, teamId) {
  const challenges = challengesOf(game)
  const index = game?.teams?.[teamId]?.currentIndex ?? 0
  if (index >= challenges.length) return null
  const challenge = challenges[index]
  return { index, total: challenges.length, challenge, progress: game?.progress?.[teamId]?.[challenge.id] ?? null }
}

// Opciones ya intentadas sin acertar (quedan tachadas).
export const wrongOptions = (progress) =>
  list(progress?.attempts).filter((a) => !a.correct).map((a) => a.option)

// ¿El último intento fue incorrecto? (muestra "Incorrecta · −3 puntos")
export function lastAttemptWrong(progress) {
  if (progress?.correctAt != null) return false
  const attempts = list(progress?.attempts).sort(byTs)
  return attempts.length > 0 && !attempts[attempts.length - 1].correct
}

// Opción con la que acertó el equipo.
export const correctOption = (progress) => list(progress?.attempts).find((a) => a.correct)?.option ?? null

// ¿Se venció la etapa de respuesta? (para no repetir el −3 en la de argumento)
export const answerWasLate = (progress, time = CONFIG.time) =>
  progress?.shownAt != null &&
  progress?.correctAt != null &&
  progress.correctAt - progress.shownAt > time.answerSeconds * 1000

// Estado del celular (02-diseno-tecnico §6): elegir-equipo | esperando | desempate |
// desempate-enviado | escapamos | fin | sala-final | respondiendo | argumentando |
// argumento-enviado.
export function phoneState(game, teamId, deviceId) {
  const mine = teamId && getTeams(game?.config).some((t) => t.id === teamId)
  if (!mine || !deviceId || game?.teams?.[teamId]?.deviceId !== deviceId) return 'elegir-equipo'
  const status = game?.session?.status ?? 'lobby'
  if (status === 'lobby') return 'esperando'
  // Desempate (HU-8 CA3): solo los equipos empatados, con un solo intento.
  const tb = game.session?.tiebreak
  if (tb?.active && list(tb.teamIds).includes(teamId)) {
    return game.tiebreakAnswers?.[teamId] != null ? 'desempate-enviado' : 'desempate'
  }
  if (game.teams[teamId].finishedAt != null) return 'escapamos'
  if (status === 'finished') return 'fin'
  const q = currentQuestion(game, teamId)
  if (!q) return 'sala-final'
  const stage = stageOf(q.progress)
  if (stage === 'argumentando') return 'argumentando'
  if (stage === 'completa') return 'argumento-enviado'
  return 'respondiendo' // "sin-mostrar" también: el celular escribe shownAt al mostrarla
}

// Avance de un equipo para la presentación y el panel (spec §5): una marca por pregunta
// más la sala final ("hecha" / "actual" / "pendiente") y el estado en texto. Nunca dice
// si acertó o no: en la sala final solo el paso ("Sala final: paso K de N") y, al
// escapar, "¡Escapó!" sin el puesto (F10: el orden de salida se ve en el podio; el
// facilitador lo ve en la sección "Sala final" del panel).
export function teamProgress(game, teamId) {
  const status = game?.session?.status ?? 'lobby'
  if (status === 'lobby') return { marcas: [], estado: 'Esperando inicio' }
  const total = challengesOf(game).length
  const team = game?.teams?.[teamId]
  const index = Math.min(team?.currentIndex ?? 0, total)
  const enSalaFinal = index >= total
  const marcas = [
    ...Array.from({ length: total }, (_, i) => (i < index ? 'hecha' : i === index ? 'actual' : 'pendiente')),
    team?.finishedAt != null ? 'hecha' : enSalaFinal ? 'actual' : 'pendiente',
  ]
  let estado
  if (team?.finishedAt != null) {
    estado = '¡Escapó!'
  } else if (status === 'finished') {
    estado = 'No escapó'
  } else if (enSalaFinal) {
    const pasos = teamCountOf(game?.config)
    const { stepIndex } = finalRoomStep(pasos, game?.finalRoom?.[teamId]?.attempts)
    // Resolvió todo pero todavía no llegó finishedAt (un instante): queda en el último paso.
    estado = `Sala final: paso ${Math.min(stepIndex + 1, pasos)} de ${pasos}`
  } else {
    const stage = stageOf(currentQuestion(game, teamId)?.progress)
    if (stage === 'sin-mostrar' && index === 0) estado = 'Sin empezar'
    else if (stage === 'argumentando') estado = `Argumentando pregunta ${index + 1}`
    else estado = `Pregunta ${index + 1} de ${total}`
  }
  return { marcas, estado }
}
