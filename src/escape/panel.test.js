import { describe, it, expect } from 'vitest'
import { CONFIG } from './content.js'
import { defaultSettings } from './ajustes.js'
import {
  cardState,
  lastActivity,
  reviewCard,
  sortReviewCards,
  stableOrder,
  teamCards,
  pendingReviews,
  scoreRows,
  adjustmentList,
  validateAdjustment,
  formatClock,
  formatElapsed,
} from './panel.js'

const S = 1000
const settings = defaultSettings()
const { answerSeconds } = CONFIG.time
const C = (id, correct = ['B']) => ({ id, question: `¿${id}?`, options: { A: 'a', B: 'b', C: 'c', D: 'd' }, correct })

describe('cardState', () => {
  it('respondiendo → argumentando → por-evaluar → evaluada', () => {
    expect(cardState({ shownAt: 1 })).toBe('respondiendo')
    expect(cardState({ shownAt: 1, correctAt: 2 })).toBe('argumentando')
    const completa = { shownAt: 1, correctAt: 2, argumentAt: 3 }
    expect(cardState(completa)).toBe('por-evaluar')
    expect(cardState(completa, { argumentOk: null, timeoutWaived: true })).toBe('por-evaluar')
    expect(cardState(completa, { argumentOk: true })).toBe('evaluada')
    expect(cardState(completa, { argumentOk: false })).toBe('evaluada')
    expect(cardState(undefined)).toBe('sin-mostrar')
  })
})

describe('reviewCard', () => {
  it('intentos ordenados, intento correcto, tiempos y puntos', () => {
    const progress = {
      shownAt: 0,
      attempts: { D: { option: 'D', correct: true, ts: 48 * S }, A: { option: 'A', correct: false, ts: 10 * S } },
      correctAt: 48 * S,
      argumentAt: 168 * S,
      argument: 'Porque sí.',
    }
    const card = reviewCard({ challenge: C('q1'), index: 0, progress, review: { argumentOk: true }, now: 500 * S, settings })
    expect(card.attempts.map((a) => a.option)).toEqual(['A', 'D'])
    expect(card.intentoCorrecto).toBe(2)
    expect(card.respuestaMs).toBe(48 * S)
    expect(card.argumentoMs).toBe(120 * S)
    expect(card.estado).toBe('evaluada')
    expect(card.parts).toEqual({ aciertos: 4, argumentos: 6, errores: -3, tiempo: 0 })
    expect(card.total).toBe(7)
    expect(card.tarde).toBe(false)
  })

  it('en curso: los tiempos corren con "now" y la penalización aparece al vencer', () => {
    const progress = { shownAt: 0 }
    const antes = reviewCard({ challenge: C('q1'), index: 0, progress, now: answerSeconds * S, settings })
    expect(antes).toMatchObject({ estado: 'respondiendo', respuestaMs: answerSeconds * S, tarde: false, intentoCorrecto: null })
    const despues = reviewCard({ challenge: C('q1'), index: 0, progress, now: answerSeconds * S + 1, settings })
    expect(despues.tarde).toBe(true)
    expect(despues.parts.tiempo).toBe(CONFIG.points.timeout)
    expect(despues.argumentoMs).toBeNull()
  })

  it('penalización anulada: sigue "tarde" pero no descuenta', () => {
    const progress = { shownAt: 0, correctAt: (answerSeconds + 5) * S }
    const card = reviewCard({ challenge: C('q1'), index: 0, progress, review: { timeoutWaived: true }, now: 1e9, settings })
    expect(card).toMatchObject({ tarde: true, anulada: true })
    expect(card.parts.tiempo).toBe(0)
  })

  it('sin "now" (hora del servidor todavía no llegó) usa la última actividad', () => {
    const card = reviewCard({ challenge: C('q1'), index: 0, progress: { shownAt: 5 * S }, now: null, settings })
    expect(card.respuestaMs).toBe(0)
  })

  it('usa los puntos de la partida', () => {
    const custom = { ...settings, points: { ...settings.points, correct: 5 } }
    const card = reviewCard({ challenge: C('q1'), index: 0, progress: { shownAt: 0, correctAt: 1 }, now: 2, settings: custom })
    expect(card.parts.aciertos).toBe(5)
  })
})

describe('lastActivity', () => {
  it('la marca más reciente, incluidos los intentos', () => {
    expect(lastActivity({ shownAt: 1, attempts: { a: { ts: 9 } }, correctAt: 5 })).toBe(9)
    expect(lastActivity(undefined)).toBe(0)
  })
})

describe('stableOrder (el panel no salta al evaluar)', () => {
  const c = (id, estado) => ({ id, estado })
  const ids = (cards) => cards.map((x) => x.id)

  it('sin orden anterior usa el orden nuevo', () => {
    expect(ids(stableOrder(undefined, [c('q1', 'por-evaluar')]))).toEqual(['q1'])
    expect(ids(stableOrder([], [c('q1', 'por-evaluar'), c('q2', 'evaluada')]))).toEqual(['q1', 'q2'])
  })

  it('evaluar una tarjeta no la mueve', () => {
    const antes = [c('q1', 'por-evaluar'), c('q2', 'por-evaluar'), c('q3', 'evaluada')]
    const ordenadas = [c('q2', 'por-evaluar'), c('q1', 'evaluada'), c('q3', 'evaluada')]
    expect(ids(stableOrder(antes, ordenadas))).toEqual(['q1', 'q2', 'q3'])
  })

  it('cambiar una evaluación ya hecha tampoco la mueve', () => {
    const antes = [c('q3', 'evaluada'), c('q1', 'evaluada')]
    expect(ids(stableOrder(antes, [c('q1', 'evaluada'), c('q3', 'evaluada')]))).toEqual(['q3', 'q1'])
  })

  it('un argumento nuevo del equipo vuelve a ordenar', () => {
    const antes = [c('q1', 'evaluada'), c('q2', 'argumentando')]
    const ordenadas = [c('q2', 'por-evaluar'), c('q1', 'evaluada')]
    expect(ids(stableOrder(antes, ordenadas))).toEqual(['q2', 'q1'])
  })

  it('una pregunta nueva vuelve a ordenar', () => {
    const antes = [c('q1', 'evaluada')]
    const ordenadas = [c('q2', 'respondiendo'), c('q1', 'evaluada')]
    expect(ids(stableOrder(antes, ordenadas))).toEqual(['q2', 'q1'])
  })

  it('si cambian las tarjetas (otro filtro o reinicio) usa el orden nuevo', () => {
    const antes = [c('q9', 'evaluada')]
    expect(ids(stableOrder(antes, [c('q1', 'evaluada')]))).toEqual(['q1'])
  })
})

describe('sortReviewCards (orden de las tarjetas)', () => {
  const card = (id, estado, extra = {}) => ({ id, index: Number(id.slice(1)), estado, ultimaActividad: 0, argumentAt: null, ...extra })

  it('primero por evaluar, después en curso, al final evaluadas', () => {
    const cards = [card('q1', 'evaluada'), card('q2', 'respondiendo'), card('q3', 'por-evaluar'), card('q4', 'argumentando')]
    expect(sortReviewCards(cards).map((c) => c.estado)).toEqual(['por-evaluar', 'respondiendo', 'argumentando', 'evaluada'])
  })

  it('por evaluar: la que espera hace más tiempo, arriba', () => {
    const cards = [card('q1', 'por-evaluar', { argumentAt: 50 }), card('q2', 'por-evaluar', { argumentAt: 10 })]
    expect(sortReviewCards(cards).map((c) => c.id)).toEqual(['q2', 'q1'])
  })

  it('en curso y evaluadas: la más reciente arriba; a igualdad, por número', () => {
    const cards = [
      card('q1', 'argumentando', { ultimaActividad: 5 }),
      card('q2', 'respondiendo', { ultimaActividad: 9 }),
      card('q3', 'evaluada', { ultimaActividad: 1 }),
      card('q4', 'evaluada', { ultimaActividad: 1 }),
    ]
    expect(sortReviewCards(cards).map((c) => c.id)).toEqual(['q2', 'q1', 'q3', 'q4'])
  })

  it('no modifica la lista original y tolera estados desconocidos al final', () => {
    const cards = [card('q2', 'otro'), card('q1', 'respondiendo')]
    expect(sortReviewCards(cards).map((c) => c.id)).toEqual(['q1', 'q2'])
    expect(cards[0].id).toBe('q2')
  })
})

// Partida con 2 equipos y 3 preguntas.
const partida = () => ({
  config: { teamCount: 2 },
  session: { status: 'playing' },
  challenges: [C('q1'), C('q2'), C('q3', ['B', 'D'])],
  teams: { team1: { currentIndex: 2 }, team2: { currentIndex: 0 } },
  progress: {
    team1: {
      q1: { shownAt: 0, correctAt: 10 * S, argumentAt: 20 * S, argument: 'x', attempts: { B: { option: 'B', correct: true, ts: 10 * S } } },
      q2: { shownAt: 30 * S, correctAt: 40 * S, argumentAt: 50 * S, argument: 'y', attempts: { B: { option: 'B', correct: true, ts: 40 * S } } },
      q3: { shownAt: 60 * S },
    },
    team2: { q1: { shownAt: 0 } },
    team9: { q1: { shownAt: 0, correctAt: 1, argumentAt: 2 } }, // equipo fuera de la configuración
  },
  reviews: { team1: { q1: { argumentOk: true } } },
  adjustments: { team2: { a1: { points: 2, reason: 'Ayudó a otro equipo', ts: 5 } }, team9: { z: { points: 99, reason: 'x', ts: 9 } } },
})

describe('teamCards y pendingReviews', () => {
  it('solo las preguntas ya mostradas, ordenadas', () => {
    expect(teamCards(partida(), 'team1', 70 * S, settings).map((c) => [c.id, c.estado])).toEqual([
      ['q2', 'por-evaluar'],
      ['q3', 'respondiendo'],
      ['q1', 'evaluada'],
    ])
    expect(teamCards(partida(), 'team2', 70 * S, settings).map((c) => c.id)).toEqual(['q1'])
    expect(teamCards({}, 'team1', 0, settings)).toEqual([])
  })

  it('cuenta los argumentos por evaluar solo de los equipos configurados', () => {
    expect(pendingReviews(partida())).toBe(1)
    expect(pendingReviews({})).toBe(0)
  })
})

describe('scoreRows (tabla de puntajes)', () => {
  it('una fila por equipo, con desglose y en orden de puntaje', () => {
    const rows = scoreRows(partida(), 70 * S, settings)
    expect(rows.map((r) => [r.teamId, r.total])).toEqual([
      ['team1', 14], // +4 +6 +4
      ['team2', -1], // +2 ajuste, −3 tiempo vencido en q1
    ])
    expect(rows[1]).toMatchObject({ name: 'Equipo 2', number: 2, escaped: false })
    expect(rows[1].subtotals).toMatchObject({ ajustes: 2, tiempo: -3 })
  })

  it('el que escapó va primero aunque tenga menos puntos', () => {
    const g = partida()
    g.teams.team2.finishedAt = 100
    expect(scoreRows(g, 70 * S, settings)[0].teamId).toBe('team2')
  })
})

describe('adjustmentList', () => {
  it('ajustes de los equipos configurados, el más reciente primero', () => {
    const g = partida()
    g.adjustments.team1 = { b: { points: -1, reason: 'Celular', ts: 8 } }
    expect(adjustmentList(g).map((a) => [a.team, a.points])).toEqual([
      ['Equipo 1', -1],
      ['Equipo 2', 2],
    ])
    expect(adjustmentList({})).toEqual([])
  })
})

describe('casos borde', () => {
  it('scoreRows sin datos: equipos por defecto en 0', () => {
    const rows = scoreRows(undefined, 0, settings)
    expect(rows).toHaveLength(CONFIG.teams.default)
    expect(rows.every((r) => r.total === 0 && !r.escaped)).toBe(true)
  })

  it('adjustmentList tolera nodos vacíos y ajustes sin hora', () => {
    const g = { config: { teamCount: 2 }, adjustments: { team1: null, team2: { a: { points: 1, reason: 'x' }, b: { points: 2, reason: 'y', ts: 3 } } } }
    expect(adjustmentList(g).map((a) => a.points)).toEqual([2, 1])
  })

  it('por evaluar sin argumentAt y tarjetas sin intentos', () => {
    const a = { id: 'q1', index: 0, estado: 'por-evaluar', ultimaActividad: 0, argumentAt: null }
    const b = { id: 'q2', index: 1, estado: 'por-evaluar', ultimaActividad: 0, argumentAt: 5 }
    expect(sortReviewCards([b, a]).map((c) => c.id)).toEqual(['q1', 'q2'])
    expect(sortReviewCards([{ ...b, argumentAt: null }, a]).map((c) => c.id)).toEqual(['q1', 'q2'])
    const card = reviewCard({ challenge: C('q1'), index: 0, progress: { shownAt: 0, attempts: { A: { option: 'A', correct: false } } }, now: 1, settings })
    expect(card.attempts).toHaveLength(1)
    expect(card.argument).toBeNull()
  })
})

describe('validateAdjustment (Ajustar puntos)', () => {
  it('acepta enteros con signo (también el menos tipográfico) y un motivo', () => {
    expect(validateAdjustment('2', ' Ayudó ')).toEqual({ errors: {}, value: 2, reason: 'Ayudó' })
    expect(validateAdjustment('-3', 'x').value).toBe(-3)
    expect(validateAdjustment('−3', 'x').value).toBe(-3)
    expect(validateAdjustment('+4', 'x').value).toBe(4)
  })

  it('exige un valor (entero, distinto de 0, dentro del máximo) y un motivo (HU-5 CA5)', () => {
    expect(validateAdjustment('', 'x').errors.valor).toMatch(/número entero/)
    expect(validateAdjustment('1.5', 'x').errors.valor).toMatch(/número entero/)
    expect(validateAdjustment('0', 'x').errors.valor).toBe('El ajuste no puede ser 0.')
    expect(validateAdjustment(String(CONFIG.adjustment.maxPoints + 1), 'x').errors.valor).toMatch(/^Hasta/)
    expect(validateAdjustment('2', '   ').errors).toEqual({ motivo: 'Escribí el motivo del ajuste.' })
    expect(validateAdjustment('2', 'x'.repeat(CONFIG.adjustment.maxReasonLength + 1)).errors.motivo).toMatch(/hasta/)
    expect(validateAdjustment(undefined, undefined).value).toBeNull()
  })
})

describe('formatClock', () => {
  it('hora de 24 h con segundos', () => {
    expect(formatClock(Date.UTC(2026, 11, 16, 14, 5, 9), 'UTC')).toBe('14:05:09')
  })
})

describe('formatElapsed', () => {
  it('m:ss, nunca negativo', () => {
    expect(formatElapsed(48 * S)).toBe('0:48')
    expect(formatElapsed(135 * S + 999)).toBe('2:15')
    expect(formatElapsed(-5)).toBe('0:00')
    expect(formatElapsed(null)).toBe('0:00')
  })
})
