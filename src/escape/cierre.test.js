import { describe, it, expect } from 'vitest'
import { settingsOf } from './ajustes.js'
import { finalRows, medal, podium, scoringNow, tiebreakState } from './cierre.js'

const S = 1000
const ajustes = settingsOf({})
const C = (id) => ({ id, question: `¿${id}?`, options: { A: 'a', B: 'b', C: 'c', D: 'd' }, correct: ['B'] })
const adj = (points) => ({ x: { points, reason: 'prueba', ts: 1 } })

// 4 equipos: 1, 2 y 3 escaparon (en ese orden); 1 y 2 empatan arriba con 10; el 4 no escapó y tiene 20.
const partida = ({ status = 'finished', session = {}, ...resto } = {}) => ({
  config: { teamCount: 4 },
  session: { status, endedAt: 50 * S, ...session },
  challenges: [C('q1')],
  teams: {
    team1: { currentIndex: 1, finishedAt: 10 * S },
    team2: { currentIndex: 1, finishedAt: 20 * S },
    team3: { currentIndex: 1, finishedAt: 30 * S },
    team4: { currentIndex: 0 },
  },
  adjustments: { team1: adj(10), team2: adj(10), team3: adj(5), team4: adj(20) },
  ...resto,
})

describe('scoringNow (reloj de los puntajes)', () => {
  it('en juego: ahora; finalizada: congelado en endedAt', () => {
    expect(scoringNow(partida({ status: 'playing' }), 99 * S)).toBe(99 * S)
    expect(scoringNow(partida(), 99 * S)).toBe(50 * S)
    expect(scoringNow(partida(), 40 * S)).toBe(40 * S) // reloj local atrasado
    expect(scoringNow(partida(), null)).toBe(50 * S)
    expect(scoringNow(partida({ session: { endedAt: null } }), 7)).toBe(7)
    expect(scoringNow(undefined, 7)).toBe(7)
  })

  it('un equipo a mitad de pregunta no suma tiempo vencido después del cierre', () => {
    const progress = { team4: { q1: { shownAt: 0 } } } // respuesta: 60 s; se cerró a los 50 s
    const total4 = (g) => finalRows(g, 1000 * S, ajustes).find((r) => r.teamId === 'team4').subtotals.tiempo
    expect(total4(partida({ progress }))).toBe(0)
    expect(total4(partida({ progress, status: 'playing' }))).toBe(ajustes.points.timeout)
  })
})

describe('tiebreakState (desempate en el panel)', () => {
  it('empate entre escapados: en juego no se puede lanzar; al finalizar, sí', () => {
    expect(tiebreakState(partida({ status: 'playing' }), 0, ajustes)).toMatchObject({ estado: 'empate-en-juego', empatados: ['team1', 'team2'] })
    const t = tiebreakState(partida(), 0, ajustes)
    expect(t).toMatchObject({ estado: 'disponible', teamIds: ['team1', 'team2'], propuesto: null, ganador: null, todosRespondieron: false })
    expect(t.respuestas.map((r) => r.name)).toEqual(['Equipo 1', 'Equipo 2'])
  })

  it('sin empate (un solo líder o nadie escapó)', () => {
    expect(tiebreakState(partida({ adjustments: { team1: adj(11) } }), 0, ajustes).estado).toBe('sin-empate')
    expect(tiebreakState(partida({ teams: {} }), 0, ajustes)).toMatchObject({ estado: 'sin-empate', empatados: [] })
  })

  it('activo: respuestas de los empatados y el primero que acierta como ganador propuesto', () => {
    const g = partida({
      session: { tiebreak: { active: true, teamIds: { 0: 'team1', 1: 'team2' } } },
      tiebreakAnswers: { team1: { option: 'A', correct: false, ts: 3 } },
    })
    expect(tiebreakState(g, 0, ajustes)).toMatchObject({ estado: 'activo', propuesto: null, todosRespondieron: false })
    g.tiebreakAnswers.team2 = { option: 'B', correct: true, ts: 5 }
    const t = tiebreakState(g, 0, ajustes)
    expect(t).toMatchObject({ propuesto: 'team2', todosRespondieron: true })
    expect(t.respuestas).toEqual([
      { teamId: 'team1', name: 'Equipo 1', respondio: true, correct: false, option: 'A', ts: 3 },
      { teamId: 'team2', name: 'Equipo 2', respondio: true, correct: true, option: 'B', ts: 5 },
    ])
  })

  it('resuelto: conserva los equipos del desempate aunque el puntaje cambie después', () => {
    const g = partida({
      session: { tiebreak: { active: false, teamIds: ['team1', 'team9'], winnerId: 'team1' } },
      adjustments: { team1: adj(30) },
    })
    const t = tiebreakState(g, 0, ajustes)
    expect(t).toMatchObject({ estado: 'resuelto', ganador: 'team1', teamIds: ['team1', 'team9'] })
    expect(t.respuestas[1].name).toBe('team9')
  })
})

describe('podium (podio de la presentación)', () => {
  it('escaparon por puntaje (a igual puntaje, el que salió antes) y después los que no, con su puesto', () => {
    const p = podium(partida(), 0, ajustes)
    expect(p.escaparon.map((r) => [r.teamId, r.puesto, r.total])).toEqual([['team1', 1, 10], ['team2', 2, 10], ['team3', 3, 5]])
    expect(p.noEscaparon.map((r) => [r.teamId, r.puesto, r.total])).toEqual([['team4', 4, 20]])
    expect(p).toMatchObject({ nadieEscapo: false, empate: ['team1', 'team2'] })
  })

  it('el ganador del desempate va primero y el empate queda resuelto', () => {
    const p = podium(partida({ session: { tiebreak: { active: false, teamIds: ['team1', 'team2'], winnerId: 'team2' } } }), 0, ajustes)
    expect(p.escaparon.map((r) => r.teamId)).toEqual(['team2', 'team1', 'team3'])
    expect(p.escaparon[0]).toMatchObject({ puesto: 1, ganoDesempate: true })
    expect(p.empate).toEqual([])
  })

  it('nadie escapó: "Ningún equipo logró escapar" y el ranking por puntaje', () => {
    const p = podium(partida({ teams: {} }), 0, ajustes)
    expect(p.nadieEscapo).toBe(true)
    expect(p.noEscaparon.map((r) => r.teamId)).toEqual(['team4', 'team1', 'team2', 'team3'])
    expect(p.noEscaparon[0].puesto).toBe(1)
  })

  it('medallas para los tres primeros', () => {
    expect([1, 2, 3, 4].map(medal)).toEqual(['oro', 'plata', 'bronce', null])
  })
})
