import { describe, it, expect } from 'vitest'
import { CONFIG } from './content.js'
import {
  challengesOf,
  formatPoints,
  timerState,
  currentQuestion,
  wrongOptions,
  lastAttemptWrong,
  correctOption,
  answerWasLate,
  phoneState,
  teamProgress,
} from './juego.js'

const S = 1000
const { answerSeconds, argumentSeconds, warningSeconds } = CONFIG.time
const C = (id) => ({ id, question: `¿${id}?`, options: { A: 'a', B: 'b', C: 'c', D: 'd' }, correct: ['B'] })

// Partida en juego con 3 preguntas; team2 es "yo".
const partida = ({ status = 'playing', team = {}, progress, challenges = [C('q1'), C('q2'), C('q3')] } = {}) => ({
  config: { teamCount: 3 },
  session: { status },
  challenges,
  teams: { team2: { deviceId: 'yo', online: true, ...team } },
  progress: progress ? { team2: progress } : undefined,
})

describe('formatPoints', () => {
  it('positivo con +, negativo con signo menos tipográfico, cero sin signo', () => {
    expect(formatPoints(CONFIG.points.correct)).toBe('+4')
    expect(formatPoints(CONFIG.points.wrong)).toBe('−3')
    expect(formatPoints(0)).toBe('0')
  })
})

describe('timerState (temporizador)', () => {
  it('sin marca o sin hora del servidor muestra el tiempo completo', () => {
    expect(timerState(null, answerSeconds, 5 * S)).toEqual({ restanteMs: answerSeconds * S, fase: 'normal', texto: '1:00' })
    expect(timerState(0, argumentSeconds, null).texto).toBe('4:00')
  })

  it('cuenta regresiva redondeando hacia arriba', () => {
    expect(timerState(0, answerSeconds, 0.4 * S).texto).toBe('1:00')
    expect(timerState(0, answerSeconds, 1 * S).texto).toBe('0:59')
    expect(timerState(0, argumentSeconds, 95 * S).texto).toBe('2:25')
  })

  it(`los últimos ${warningSeconds} s cambian a "final"`, () => {
    expect(timerState(0, answerSeconds, (answerSeconds - warningSeconds - 1) * S).fase).toBe('normal')
    expect(timerState(0, answerSeconds, (answerSeconds - warningSeconds) * S).fase).toBe('final')
  })

  it('"agotado" recién cuando pasa el tiempo (mismo criterio que isLate)', () => {
    expect(timerState(0, answerSeconds, answerSeconds * S).fase).toBe('final')
    const pasado = timerState(0, answerSeconds, answerSeconds * S + 1)
    expect(pasado).toEqual({ restanteMs: 0, fase: 'agotado', texto: '0:00' })
  })

  it('un reloj atrasado (ahora < desde) no suma tiempo', () => {
    expect(timerState(10 * S, answerSeconds, 9 * S).texto).toBe('1:00')
  })
})

describe('currentQuestion', () => {
  it('pregunta en curso con su progreso', () => {
    const g = partida({ team: { currentIndex: 1 }, progress: { q2: { shownAt: 5 } } })
    expect(currentQuestion(g, 'team2')).toEqual({ index: 1, total: 3, challenge: C('q2'), progress: { shownAt: 5 } })
  })

  it('sin currentIndex arranca en la primera, sin progreso', () => {
    expect(currentQuestion(partida(), 'team2')).toMatchObject({ index: 0, progress: null })
  })

  it('después de la última → null; también acepta challenges como objeto', () => {
    expect(currentQuestion(partida({ team: { currentIndex: 3 } }), 'team2')).toBeNull()
    expect(challengesOf({ challenges: { 0: C('a'), 1: C('b') } }).map((c) => c.id)).toEqual(['a', 'b'])
    expect(challengesOf(undefined)).toEqual([])
  })
})

describe('intentos', () => {
  const p = { shownAt: 0, attempts: { x: { option: 'A', correct: false, ts: 2 }, y: { option: 'C', correct: false, ts: 5 } } }

  it('wrongOptions: las opciones tachadas', () => {
    expect(wrongOptions(p)).toEqual(['A', 'C'])
    expect(wrongOptions(null)).toEqual([])
  })

  it('lastAttemptWrong: el último por hora fue incorrecto y todavía no acertó', () => {
    expect(lastAttemptWrong(p)).toBe(true)
    expect(lastAttemptWrong({ ...p, correctAt: 9 })).toBe(false)
    expect(lastAttemptWrong({ shownAt: 0 })).toBe(false)
    const desordenado = { attempts: { b: { option: 'B', correct: true, ts: 9 }, a: { option: 'A', correct: false, ts: 1 } } }
    expect(lastAttemptWrong(desordenado)).toBe(false)
  })

  it('correctOption: con qué acertó', () => {
    expect(correctOption({ attempts: { a: { option: 'A', correct: false }, b: { option: 'D', correct: true } } })).toBe('D')
    expect(correctOption(p)).toBeNull()
  })

  it('answerWasLate: solo si acertó después del tiempo de respuesta', () => {
    expect(answerWasLate({ shownAt: 0, correctAt: answerSeconds * S + 1 })).toBe(true)
    expect(answerWasLate({ shownAt: 0, correctAt: answerSeconds * S })).toBe(false)
    expect(answerWasLate({ shownAt: 0 })).toBe(false)
    expect(answerWasLate(null)).toBe(false)
  })
})

describe('phoneState (estado del celular)', () => {
  it('sin equipo, equipo fuera de la configuración, otro celular o sin deviceId → elegir-equipo', () => {
    expect(phoneState(partida(), null, 'yo')).toBe('elegir-equipo')
    expect(phoneState(partida(), 'team5', 'yo')).toBe('elegir-equipo')
    expect(phoneState(partida({ team: { deviceId: 'otro' } }), 'team2', 'yo')).toBe('elegir-equipo')
    expect(phoneState({ ...partida(), teams: {} }, 'team2', 'yo')).toBe('elegir-equipo')
    expect(phoneState(partida(), 'team2', null)).toBe('elegir-equipo')
  })

  it('antesala (o sin session) → esperando', () => {
    expect(phoneState(partida({ status: 'lobby' }), 'team2', 'yo')).toBe('esperando')
    expect(phoneState({ ...partida(), session: undefined }, 'team2', 'yo')).toBe('esperando')
  })

  it('pregunta sin mostrar o sin acertar → respondiendo', () => {
    expect(phoneState(partida(), 'team2', 'yo')).toBe('respondiendo')
    expect(phoneState(partida({ progress: { q1: { shownAt: 1 } } }), 'team2', 'yo')).toBe('respondiendo')
  })

  it('acertó → argumentando; envió el argumento → argumento-enviado', () => {
    expect(phoneState(partida({ progress: { q1: { shownAt: 1, correctAt: 2 } } }), 'team2', 'yo')).toBe('argumentando')
    expect(phoneState(partida({ progress: { q1: { shownAt: 1, correctAt: 2, argumentAt: 3 } } }), 'team2', 'yo')).toBe(
      'argumento-enviado',
    )
  })

  it('después de la última pregunta → sala-final', () => {
    expect(phoneState(partida({ team: { currentIndex: 3 } }), 'team2', 'yo')).toBe('sala-final')
    expect(phoneState(partida({ challenges: [] }), 'team2', 'yo')).toBe('sala-final')
  })

  it('escapó → escapamos (aunque la partida haya terminado); terminada sin escapar → fin', () => {
    expect(phoneState(partida({ team: { finishedAt: 9, currentIndex: 3 } }), 'team2', 'yo')).toBe('escapamos')
    expect(phoneState(partida({ status: 'finished', team: { finishedAt: 9 } }), 'team2', 'yo')).toBe('escapamos')
    expect(phoneState(partida({ status: 'finished', team: { currentIndex: 1 } }), 'team2', 'yo')).toBe('fin')
  })

  it('desempate activo: solo los equipos empatados; después de responder → desempate-enviado', () => {
    const g = partida({ status: 'finished', team: { finishedAt: 9 } })
    g.session.tiebreak = { active: true, teamIds: ['team1', 'team2'] }
    expect(phoneState(g, 'team2', 'yo')).toBe('desempate')
    expect(phoneState({ ...g, tiebreakAnswers: { team2: { option: 'A', correct: false, ts: 1 } } }, 'team2', 'yo')).toBe(
      'desempate-enviado',
    )
    // No empatado, o desempate cerrado → pantalla normal.
    g.session.tiebreak = { active: true, teamIds: { 0: 'team1', 1: 'team3' } }
    expect(phoneState(g, 'team2', 'yo')).toBe('escapamos')
    g.session.tiebreak = { active: false, teamIds: ['team2'], winnerId: 'team2' }
    expect(phoneState(g, 'team2', 'yo')).toBe('escapamos')
  })
})

describe('teamProgress (avance en la presentación)', () => {
  it('antesala: sin marcas, "Esperando inicio"', () => {
    expect(teamProgress(partida({ status: 'lobby' }), 'team2')).toEqual({ marcas: [], estado: 'Esperando inicio' })
  })

  it('equipo que todavía no vio la primera → "Sin empezar"; también un equipo sin celular', () => {
    expect(teamProgress(partida(), 'team2')).toEqual({
      marcas: ['actual', 'pendiente', 'pendiente', 'pendiente'],
      estado: 'Sin empezar',
    })
    expect(teamProgress(partida(), 'team3').estado).toBe('Sin empezar')
  })

  it('respondiendo → "Pregunta N de M", con las anteriores hechas', () => {
    const g = partida({ team: { currentIndex: 1 }, progress: { q2: { shownAt: 1 } } })
    expect(teamProgress(g, 'team2')).toEqual({ marcas: ['hecha', 'actual', 'pendiente', 'pendiente'], estado: 'Pregunta 2 de 3' })
  })

  it('argumentando → "Argumentando pregunta N"; argumento enviado → vuelve a "Pregunta N de M"', () => {
    const arg = partida({ team: { currentIndex: 2 }, progress: { q3: { shownAt: 1, correctAt: 2 } } })
    expect(teamProgress(arg, 'team2').estado).toBe('Argumentando pregunta 3')
    const env = partida({ team: { currentIndex: 2 }, progress: { q3: { shownAt: 1, correctAt: 2, argumentAt: 3 } } })
    expect(teamProgress(env, 'team2').estado).toBe('Pregunta 3 de 3')
  })

  it('primera pregunta ya mostrada → "Pregunta 1 de M"', () => {
    expect(teamProgress(partida({ progress: { q1: { shownAt: 1 } } }), 'team2').estado).toBe('Pregunta 1 de 3')
  })

  it('sala final: "Sala final: paso K de N" (N = cantidad de equipos)', () => {
    expect(teamProgress(partida({ team: { currentIndex: 3 } }), 'team2')).toEqual({
      marcas: ['hecha', 'hecha', 'hecha', 'actual'],
      estado: 'Sala final: paso 1 de 3',
    })
    const intentos = { a: { itemId: 'puerta', option: 'A', correct: false, ts: 1 }, b: { itemId: 'puerta', option: 'B', correct: true, ts: 2 } }
    const g = { ...partida({ team: { currentIndex: 3 } }), finalRoom: { team2: { attempts: intentos } } }
    expect(teamProgress(g, 'team2').estado).toBe('Sala final: paso 2 de 3')
    // Resolvió todo pero finishedAt todavía no llegó: se queda en el último paso.
    const todo = {
      ...intentos,
      c: { itemId: 'llave', option: 'C', correct: true, ts: 3 },
      d: { itemId: 'candado', option: 'D', correct: true, ts: 4 },
    }
    expect(teamProgress({ ...g, finalRoom: { team2: { attempts: todo } } }, 'team2').estado).toBe('Sala final: paso 3 de 3')
  })

  it('escapó: "¡Escapó! (N.º)" con el puesto por finishedAt del servidor', () => {
    expect(teamProgress(partida({ team: { currentIndex: 3, finishedAt: 9 } }), 'team2')).toEqual({
      marcas: ['hecha', 'hecha', 'hecha', 'hecha'],
      estado: '¡Escapó! (1.º)',
    })
    const g = partida({ team: { currentIndex: 3, finishedAt: 2000 } })
    g.teams.team1 = { finishedAt: 1999 } // salió 1 ms antes
    expect(teamProgress(g, 'team2').estado).toBe('¡Escapó! (2.º)')
    expect(teamProgress(g, 'team1').estado).toBe('¡Escapó! (1.º)')
  })

  it('partida finalizada: "No escapó" para los que no escaparon; el puesto se mantiene para los demás', () => {
    expect(teamProgress(partida({ status: 'finished', team: { currentIndex: 3 } }), 'team2').estado).toBe('No escapó')
    expect(teamProgress(partida({ status: 'finished', team: { currentIndex: 3, finishedAt: 5 } }), 'team2').estado).toBe(
      '¡Escapó! (1.º)',
    )
  })

  it('un currentIndex fuera de rango no genera marcas de más', () => {
    expect(teamProgress(partida({ team: { currentIndex: 9 } }), 'team2').marcas).toHaveLength(4)
  })
})
