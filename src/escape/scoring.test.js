import { describe, it, expect } from 'vitest'
import { CONFIG } from './content.js'
import {
  isLate,
  questionPoints,
  computeScore,
  stageOf,
  finalRoomStep,
  ranking,
  leaders,
  tiebreakWinner,
  escapeOrder,
  wrongItemPenalty,
  finalRoomPenalty,
} from './scoring.js'

describe('sala final: penalización creciente por paso', () => {
  it('el k-ésimo error de un paso resta k × la penalización', () => {
    expect(wrongItemPenalty(1, -6)).toBe(-6)
    expect(wrongItemPenalty(2, -6)).toBe(-12)
    expect(wrongItemPenalty(3, -6)).toBe(-18)
    expect(Object.is(wrongItemPenalty(0, -6), 0)).toBe(true) // sin -0
  })

  it('suma 1 + 2 + … por categoría; cada categoría empieza de nuevo', () => {
    const attempts = {
      a: { itemId: 'puerta', option: 'A', correct: false, ts: 1 },
      b: { itemId: 'puerta', option: 'B', correct: false, ts: 2 },
      c: { itemId: 'puerta', option: 'C', correct: false, ts: 3 },
      d: { itemId: 'puerta', option: 'D', correct: true, ts: 4 },
      e: { itemId: 'llave', option: 'A', correct: false, ts: 5 },
    }
    expect(finalRoomPenalty(attempts, -6)).toBe(-6 - 12 - 18 - 6)
  })

  it('sin errores (o sin intentos) es 0, nunca -0', () => {
    expect(Object.is(finalRoomPenalty(undefined, -6), 0)).toBe(true)
    expect(Object.is(finalRoomPenalty({ a: { itemId: 'puerta', option: 'A', correct: true } }, -6), 0)).toBe(true)
    expect(Object.is(finalRoomPenalty({ a: { itemId: 'puerta', option: 'B', correct: false } }, 0), 0)).toBe(true)
  })
})

const { points: P, time: T } = CONFIG
const ANSWER_MS = T.answerSeconds * 1000
const ARGUMENT_MS = T.argumentSeconds * 1000

// Atajos para armar el progreso de una pregunta (las marcas parten de 0 a propósito).
const attempts = (...list) =>
  Object.fromEntries(list.map(([option, correct], i) => [`a${i}`, { option, correct, ts: i }]))
const answered = (extra = {}) => ({
  shownAt: 0,
  attempts: attempts(['B', true]),
  correctAt: 10_000,
  argument: 'Porque sí, con fundamento.',
  argumentAt: 20_000,
  ...extra,
})

describe('isLate', () => {
  it('detecta la etapa de respuesta vencida aunque shownAt sea 0', () => {
    expect(isLate({ shownAt: 0, correctAt: ANSWER_MS + 1 }, ANSWER_MS + 1, T)).toBe(true)
    expect(isLate({ shownAt: 0, correctAt: ANSWER_MS }, ANSWER_MS, T)).toBe(false)
  })

  it('usa `now` como extremo mientras la etapa está en curso', () => {
    const q = { shownAt: 0 }
    expect(isLate(q, ANSWER_MS, T)).toBe(false)
    expect(isLate(q, ANSWER_MS + 1, T)).toBe(true)
  })

  it('detecta la etapa de argumento vencida', () => {
    const q = { shownAt: 0, correctAt: 1000 }
    expect(isLate(q, 1000 + ARGUMENT_MS, T)).toBe(false)
    expect(isLate(q, 1000 + ARGUMENT_MS + 1, T)).toBe(true)
    expect(isLate({ ...q, argumentAt: 1000 + ARGUMENT_MS + 1 }, 0, T)).toBe(true)
  })

  it('una pregunta sin mostrar no está vencida', () => {
    expect(isLate({}, 10 ** 12, T)).toBe(false)
    expect(isLate(null, 10 ** 12, T)).toBe(false)
  })
})

describe('questionPoints', () => {
  const cfg = CONFIG
  const NOW = 10 ** 9

  it('sin progreso vale 0', () => {
    expect(questionPoints(undefined, undefined, NOW, cfg)).toBe(0)
  })

  it('acierto al primer intento', () => {
    expect(questionPoints(answered(), undefined, NOW, cfg)).toBe(P.correct)
  })

  it('dos errores y acierto', () => {
    const q = answered({ attempts: attempts(['A', false], ['C', false], ['B', true]) })
    expect(questionPoints(q, undefined, NOW, cfg)).toBe(P.correct + 2 * P.wrong)
  })

  it('también acepta los intentos como array', () => {
    const q = answered({ attempts: [{ option: 'A', correct: false }, { option: 'B', correct: true }] })
    expect(questionPoints(q, undefined, NOW, cfg)).toBe(P.correct + P.wrong)
  })

  it('argumento aprobado suma; no aprobado o sin evaluar no', () => {
    expect(questionPoints(answered(), { argumentOk: true }, NOW, cfg)).toBe(P.correct + P.argument)
    expect(questionPoints(answered(), { argumentOk: false }, NOW, cfg)).toBe(P.correct)
    expect(questionPoints(answered(), { argumentOk: null }, NOW, cfg)).toBe(P.correct)
  })

  it('vencimiento solo en la respuesta', () => {
    const q = answered({ correctAt: ANSWER_MS + 1, argumentAt: ANSWER_MS + 2 })
    expect(questionPoints(q, undefined, NOW, cfg)).toBe(P.correct + P.timeout)
  })

  it('vencimiento solo en el argumento', () => {
    const q = answered({ correctAt: 1000, argumentAt: 1000 + ARGUMENT_MS + 1 })
    expect(questionPoints(q, undefined, NOW, cfg)).toBe(P.correct + P.timeout)
  })

  it('vencimiento en ambas etapas descuenta UNA sola vez', () => {
    const q = answered({ correctAt: ANSWER_MS + 1, argumentAt: ANSWER_MS + 1 + ARGUMENT_MS + 1 })
    expect(questionPoints(q, undefined, NOW, cfg)).toBe(P.correct + P.timeout)
  })

  it('penalización anulada', () => {
    const q = answered({ correctAt: ANSWER_MS + 1, argumentAt: ANSWER_MS + 2 })
    expect(questionPoints(q, { timeoutWaived: true }, NOW, cfg)).toBe(P.correct)
    expect(questionPoints(q, { timeoutWaived: false }, NOW, cfg)).toBe(P.correct + P.timeout)
  })

  it('pregunta en curso que se vence a medida que avanza `now`', () => {
    const q = { shownAt: 0, attempts: attempts(['A', false]) }
    expect(questionPoints(q, undefined, ANSWER_MS, cfg)).toBe(P.wrong)
    expect(questionPoints(q, undefined, ANSWER_MS + 1, cfg)).toBe(P.wrong + P.timeout)
  })

  it('argumento en curso que se vence', () => {
    const q = { shownAt: 0, attempts: attempts(['B', true]), correctAt: 1000 }
    expect(questionPoints(q, undefined, 1000 + ARGUMENT_MS, cfg)).toBe(P.correct)
    expect(questionPoints(q, undefined, 1000 + ARGUMENT_MS + 1, cfg)).toBe(P.correct + P.timeout)
  })

  it('usa los puntos y tiempos que recibe por parámetro', () => {
    const custom = { points: { ...P, correct: 100 }, time: { answerSeconds: 1, argumentSeconds: 1 } }
    expect(questionPoints(answered(), undefined, NOW, custom)).toBe(100 + P.timeout)
  })
})

describe('computeScore', () => {
  const NOW = 10 ** 9

  it('equipo sin datos: todo en 0', () => {
    expect(computeScore({ now: NOW })).toEqual({
      total: 0,
      byQuestion: {},
      subtotals: { aciertos: 0, argumentos: 0, errores: 0, tiempo: 0, salaFinal: 0, ajustes: 0 },
    })
  })

  it('suma preguntas, evaluaciones, ajustes y errores en la sala final', () => {
    const questions = {
      d1: answered({ attempts: attempts(['A', false], ['D', true]) }),
      d2: answered({ correctAt: ANSWER_MS + 5, argumentAt: ANSWER_MS + 6 }),
      d3: { shownAt: 0, attempts: attempts(['C', false]) }, // en curso, sin vencer
    }
    const reviews = { d1: { argumentOk: true }, d2: { argumentOk: false } }
    const adjustments = { x: { points: 2, reason: 'Buen trabajo' }, y: { points: -1, reason: 'Ruido' } }
    const finalRoom = {
      attempts: {
        f1: { itemId: 'puerta', option: 'A', correct: false, ts: 1 },
        f2: { itemId: 'puerta', option: 'B', correct: true, ts: 2 },
        f3: { itemId: 'llave', option: 'A', correct: false, ts: 3 },
        f4: { itemId: 'llave', option: 'C', correct: false, ts: 4 },
      },
    }
    const s = computeScore({ questions, reviews, adjustments, finalRoom, now: 1000 })

    expect(s.byQuestion).toEqual({
      d1: P.correct + P.wrong + P.argument,
      d2: P.correct + P.timeout,
      d3: P.wrong,
    })
    expect(s.subtotals).toEqual({
      aciertos: 2 * P.correct,
      argumentos: P.argument,
      errores: 2 * P.wrong,
      tiempo: P.timeout,
      // puerta: 1 error (×1); llave: 2 errores (×1 + ×2)
      salaFinal: 4 * P.wrongItem,
      ajustes: 1,
    })
    const sum = Object.values(s.subtotals).reduce((a, b) => a + b, 0)
    expect(s.total).toBe(sum)
    expect(s.total).toBe(
      Object.values(s.byQuestion).reduce((a, b) => a + b, 0) + 4 * P.wrongItem + 1,
    )
  })

  it('la penalización anulada no cuenta en el subtotal de tiempo', () => {
    const questions = { d1: answered({ correctAt: ANSWER_MS + 5, argumentAt: ANSWER_MS + 6 }) }
    const s = computeScore({ questions, reviews: { d1: { timeoutWaived: true } }, now: NOW })
    expect(s.subtotals.tiempo).toBe(0)
    expect(s.total).toBe(P.correct)
  })

  it('ignora ajustes con puntos no numéricos', () => {
    const s = computeScore({ adjustments: { a: { points: '3' }, b: { points: 2 } }, now: NOW })
    expect(s.subtotals.ajustes).toBe(2)
  })
})

describe('stageOf', () => {
  it('recorre las cuatro etapas', () => {
    expect(stageOf(undefined)).toBe('sin-mostrar')
    expect(stageOf({})).toBe('sin-mostrar')
    expect(stageOf({ shownAt: 0 })).toBe('respondiendo')
    expect(stageOf({ shownAt: 0, attempts: attempts(['A', false]) })).toBe('respondiendo')
    expect(stageOf({ shownAt: 0, correctAt: 5 })).toBe('argumentando')
    expect(stageOf(answered())).toBe('completa')
  })
})

describe('finalRoomStep', () => {
  const att = (list) =>
    Object.fromEntries(list.map(([itemId, option, correct, ts], i) => [`p${i}`, { itemId, option, correct, ts }]))

  it('sin intentos: paso 0, nada resuelto', () => {
    expect(finalRoomStep(3, undefined)).toEqual({
      stepIndex: 0,
      solvedItemIds: [],
      escaped: false,
      currentItemId: 'puerta',
      triedOptions: [],
    })
  })

  it('con 2 equipos: dos pasos, puerta y llave', () => {
    const half = finalRoomStep(2, att([['puerta', 'A', false, 1], ['puerta', 'B', true, 2]]))
    expect(half).toMatchObject({ stepIndex: 1, solvedItemIds: ['puerta'], escaped: false, currentItemId: 'llave' })

    const done = finalRoomStep(2, att([['puerta', 'B', true, 1], ['llave', 'C', true, 2]]))
    expect(done).toEqual({
      stepIndex: 2,
      solvedItemIds: ['puerta', 'llave'],
      escaped: true,
      currentItemId: null,
      triedOptions: [],
    })
  })

  it('con 6 equipos: seis pasos y escapa al resolver el último', () => {
    const ids = ['puerta', 'llave', 'mapa', 'linterna', 'candado', 'palabra']
    const five = ids.slice(0, 5).map((id, i) => [id, 'X', true, i])
    expect(finalRoomStep(6, att(five))).toMatchObject({ stepIndex: 5, escaped: false, currentItemId: 'palabra' })
    expect(finalRoomStep(6, att([...five, ['palabra', 'A', true, 9]]))).toMatchObject({
      stepIndex: 6,
      solvedItemIds: ids,
      escaped: true,
    })
  })

  it('lista las opciones ya descartadas del paso actual', () => {
    const r = finalRoomStep(3, att([
      ['puerta', 'B', true, 1],
      ['llave', 'A', false, 2],
      ['llave', 'D', false, 3],
    ]))
    expect(r).toMatchObject({ stepIndex: 1, currentItemId: 'llave', triedOptions: ['A', 'D'] })
  })

  it('las categorías se resuelven en orden: un acierto salteado no cuenta', () => {
    const r = finalRoomStep(3, att([['llave', 'C', true, 1]]))
    expect(r).toMatchObject({ stepIndex: 0, solvedItemIds: [], currentItemId: 'puerta' })
  })
})

describe('ranking, leaders y escapeOrder', () => {
  const teams = {
    team1: { finishedAt: 500 },
    team2: {},
    team3: { finishedAt: 300 },
    team4: { finishedAt: 400 },
  }
  const scores = { team1: { total: 20 }, team2: { total: 50 }, team3: { total: 20 }, team4: { total: 10 } }

  it('ordena primero a los que escaparon, por puntaje; después al resto', () => {
    expect(ranking(teams, scores)).toEqual([
      { teamId: 'team3', escaped: true, total: 20 },
      { teamId: 'team1', escaped: true, total: 20 },
      { teamId: 'team4', escaped: true, total: 10 },
      { teamId: 'team2', escaped: false, total: 50 },
    ])
  })

  it('un equipo sin puntaje cuenta como 0, y los no escapados se ordenan por puntaje', () => {
    const r = ranking({ team1: {}, team2: {}, team10: {} }, { team2: { total: 5 } })
    expect(r.map((x) => [x.teamId, x.total])).toEqual([['team2', 5], ['team1', 0], ['team10', 0]])
  })

  it('leaders: los empatados en el primer puesto ENTRE LOS ESCAPADOS', () => {
    expect(leaders(ranking(teams, scores))).toEqual(['team3', 'team1'])
  })

  it('leaders: un solo líder, o ninguno si nadie escapó', () => {
    expect(leaders(ranking({ a: { finishedAt: 1 }, b: { finishedAt: 2 } }, { a: { total: 5 }, b: { total: 3 } })))
      .toEqual(['a'])
    expect(leaders(ranking({ a: {}, b: {} }, { a: { total: 9 }, b: { total: 9 } }))).toEqual([])
  })

  it('escapeOrder: orden de salida por finishedAt del servidor', () => {
    expect(escapeOrder(teams)).toEqual(['team3', 'team4', 'team1'])
    expect(escapeOrder({ a: { finishedAt: 1001 }, b: { finishedAt: 1000 } })).toEqual(['b', 'a'])
    expect(escapeOrder(undefined)).toEqual([])
  })
})

describe('tiebreakWinner', () => {
  const answers = {
    team1: { option: 'C', correct: true, ts: 300 },
    team2: { option: 'A', correct: false, ts: 100 },
    team3: { option: 'C', correct: true, ts: 200 },
    team4: { option: 'C', correct: true, ts: 50 },
  }

  it('gana el primer equipo empatado que acierta', () => {
    expect(tiebreakWinner(answers, ['team1', 'team2', 'team3'])).toBe('team3')
  })

  it('ignora a los que no estaban empatados', () => {
    expect(tiebreakWinner(answers, ['team1', 'team3'])).toBe('team3')
    expect(tiebreakWinner(answers, ['team1'])).toBe('team1')
  })

  it('sin aciertos todavía: null', () => {
    expect(tiebreakWinner(answers, ['team2'])).toBeNull()
    expect(tiebreakWinner(undefined, ['team1'])).toBeNull()
  })
})
