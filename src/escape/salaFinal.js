// Sala final: funciones PURAS (sin Firebase, sin React, sin reloj). Spec §4 paso 5,
// HU-6. La usan el celular (SalaFinal), el panel (sección "Sala final") y la presentación
// (a través de teamProgress). Los ítems vienen de content.js; el avance, de los intentos
// en finalRoom/{teamId}/attempts y de teams/{teamId}/finishedAt (hora del servidor).
import { itemsForGame } from './content.js'
import { assignedItem } from './barajar.js'
import { escapeOrder, finalRoomStep } from './scoring.js'
import { challengesOf, ordinal } from './juego.js'
import { getTeams, teamCountOf } from './teams.js'

const list = (v) => (v ? Object.values(v) : [])
const byTs = (a, b) => (a.ts ?? 0) - (b.ts ?? 0)

// Puesto de salida (1, 2, …) o null si el equipo no escapó. Por `finishedAt` del
// servidor: dos equipos que escapan con 1 s de diferencia quedan en el orden correcto.
export function escapePosition(teams, teamId) {
  const i = escapeOrder(teams).indexOf(teamId)
  return i < 0 ? null : i + 1
}

// Lo que ve el celular en la sala final.
// - encontrado: { item, option } — el ítem que recibió el equipo (siempre visible).
// - actual: la categoría del paso en curso (null si ya resolvió todas).
// - resueltos: [{ item, option }] — los pasos ya resueltos, en orden.
// - ultimo: "correcto" | "incorrecto" | null — el aviso tras la última elección.
export function finalRoomView(game, teamId) {
  const total = teamCountOf(game?.config)
  const items = itemsForGame(total)
  const attempts = game?.finalRoom?.[teamId]?.attempts
  const step = finalRoomStep(total, attempts)
  const actual = step.escaped ? null : items[step.stepIndex]
  const ordenados = list(attempts).sort(byTs)
  const last = ordenados[ordenados.length - 1]
  let ultimo = null
  if (last?.correct && step.stepIndex > 0) ultimo = 'correcto'
  else if (last && !last.correct && last.itemId === actual?.id) ultimo = 'incorrecto'
  return {
    encontrado: assignedItem(game, teamId),
    total,
    stepIndex: step.stepIndex,
    escaped: step.escaped,
    actual,
    descartadas: step.triedOptions,
    resueltos: step.solvedItemIds.map((id) => {
      const item = items.find((i) => i.id === id)
      return { item, option: item.options[item.correct] }
    }),
    ultimo,
    errores: ordenados.filter((a) => !a.correct).length,
  }
}

// Qué se guarda al elegir una opción en el paso actual: { itemId, option, correct, last }.
// `last` = es la última categoría (si además es correcta, el equipo escapa).
export function choiceFor(view, option) {
  if (!view?.actual) return null
  return {
    itemId: view.actual.id,
    option,
    correct: option === view.actual.correct,
    last: view.stepIndex === view.total - 1,
  }
}

// Sección "Sala final" del panel (spec §6.2 c): por equipo, el ítem que recibió, el paso
// en el que está, las elecciones incorrectas y si escapó, con su puesto.
// estado: "afuera" (todavía en las preguntas) | "jugando" | "escapo" | "no-escapo"
// (la partida terminó sin que escapara).
export function finalRoomRows(game) {
  const preguntas = challengesOf(game).length
  const terminada = game?.session?.status === 'finished'
  return getTeams(game?.config).map(({ id, name }) => {
    const team = game?.teams?.[id]
    const view = finalRoomView(game, id)
    const escapo = team?.finishedAt != null
    const llego = escapo || (team?.currentIndex ?? 0) >= preguntas
    let estado = escapo ? 'escapo' : llego ? 'jugando' : 'afuera'
    if (terminada && !escapo) estado = 'no-escapo'
    return {
      teamId: id,
      name,
      encontrado: view.encontrado,
      estado,
      llego,
      paso: Math.min(view.stepIndex + 1, view.total),
      total: view.total,
      actual: view.actual,
      errores: view.errores,
      puesto: escapePosition(game?.teams, id),
    }
  })
}

// Texto del estado de un equipo en la sala final, para el panel.
export function finalRoomStatus(row) {
  if (row.estado === 'escapo') return row.puesto ? `¡Escapó! (${ordinal(row.puesto)})` : '¡Escapó!'
  if (row.estado === 'afuera') return 'Todavía en las preguntas'
  if (row.estado === 'no-escapo') return row.llego ? `No escapó (paso ${row.paso} de ${row.total})` : 'No escapó (no llegó)'
  return `Paso ${row.paso} de ${row.total}`
}

// Resumen del equipo para la pantalla "¡Escaparon!" (F10). Solo datos propios y objetivos:
// sin puntos (los argumentos los evalúa el facilitador) ni puesto de salida.
// - tiempoMs: desde el inicio de la partida hasta que escaparon (hora del servidor), o null.
// - primerIntento: preguntas acertadas en el primer intento, de `preguntas`.
// - erroresPreguntas / erroresSala: intentos incorrectos en las preguntas y en la sala final.
export function teamSummary(game, teamId) {
  const progreso = game?.progress?.[teamId] ?? {}
  const preguntas = challengesOf(game)
  let primerIntento = 0
  let erroresPreguntas = 0
  for (const { id } of preguntas) {
    const intentos = list(progreso[id]?.attempts).sort(byTs)
    if (intentos[0]?.correct === true) primerIntento += 1
    erroresPreguntas += intentos.filter((a) => !a.correct).length
  }
  const erroresSala = list(game?.finalRoom?.[teamId]?.attempts).filter((a) => !a.correct).length
  const inicio = game?.session?.startedAt
  const salida = game?.teams?.[teamId]?.finishedAt
  const tiempoMs = typeof inicio === 'number' && typeof salida === 'number' && salida >= inicio ? salida - inicio : null
  return { tiempoMs, primerIntento, preguntas: preguntas.length, erroresPreguntas, erroresSala }
}

// Duración legible: 42 000 → "42 s"; 1 122 000 → "18 min 42 s"; 3 900 000 → "1 h 5 min".
export function formatDuration(ms) {
  const s = Math.max(0, Math.floor((ms ?? 0) / 1000))
  const h = Math.floor(s / 3600)
  const min = Math.floor((s % 3600) / 60)
  if (h > 0) return `${h} h ${min} min`
  if (min > 0) return `${min} min ${s % 60} s`
  return `${s} s`
}

// Categorías cuyas cuatro opciones comparten una sola ilustración: las opciones son
// códigos o palabras y se leen en el texto (F10). El resto tiene un dibujo por opción.
const SHARED_ILLUSTRATION = new Set(['candado', 'palabra'])
export const illustrationPerOption = (itemId) => !SHARED_ILLUSTRATION.has(itemId)
