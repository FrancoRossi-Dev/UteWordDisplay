import { describe, it, expect } from 'vitest'
import { ITEMS } from './content.js'
import {
  choiceFor,
  escapePosition,
  finalRoomRows,
  finalRoomStatus,
  finalRoomView,
  formatDuration,
  illustrationPerOption,
  teamSummary,
} from './salaFinal.js'

const C = (id) => ({ id, question: `¿${id}?`, options: { A: 'a', B: 'b', C: 'c', D: 'd' }, correct: ['B'] })
const correcta = (item) => item.correct
const incorrecta = (item) => ['A', 'B', 'C', 'D'].find((k) => k !== item.correct)

// Intentos con hora creciente: [[itemId, opción, correcta], …]
const intentos = (lista) =>
  Object.fromEntries(lista.map(([itemId, option, correct], i) => [`${itemId}-${option}`, { itemId, option, correct, ts: i + 1 }]))

// Resolver los n primeros pasos, sin errores.
const resolver = (n) => ITEMS.slice(0, n).map((item) => [item.id, correcta(item), true])

const partida = ({ teamCount = 3, teams = {}, finalRoom } = {}) => ({
  config: { teamCount },
  session: { status: 'playing' },
  challenges: [C('q1'), C('q2')],
  teams,
  finalRoom,
})

describe('escapePosition (puesto de salida)', () => {
  it('por finishedAt del servidor, aunque la diferencia sea de 1 s', () => {
    const teams = { team1: { finishedAt: 5000 }, team2: { finishedAt: 4000 }, team3: {} }
    expect(escapePosition(teams, 'team2')).toBe(1)
    expect(escapePosition(teams, 'team1')).toBe(2)
    expect(escapePosition(teams, 'team3')).toBeNull()
    expect(escapePosition(undefined, 'team1')).toBeNull()
  })
})

describe('finalRoomView (celular)', () => {
  it('al llegar: su ítem encontrado, paso 1 con la primera categoría, sin avisos', () => {
    const v = finalRoomView(partida(), 'team2')
    expect(v.encontrado.item.id).toBe('llave')
    expect(v.encontrado.option).toBe(ITEMS[1].options[ITEMS[1].correct])
    expect(v).toMatchObject({ total: 3, stepIndex: 0, escaped: false, descartadas: [], resueltos: [], ultimo: null, errores: 0 })
    expect(v.actual.id).toBe('puerta')
  })

  it('una elección incorrecta: "incorrecto", opción descartada, un error', () => {
    const p = ITEMS[0]
    const v = finalRoomView(partida({ finalRoom: { team1: { attempts: intentos([['puerta', incorrecta(p), false]]) } } }), 'team1')
    expect(v).toMatchObject({ stepIndex: 0, ultimo: 'incorrecto', errores: 1, descartadas: [incorrecta(p)] })
  })

  it('una correcta: pasa al paso siguiente con "correcto" y lo muestra como resuelto', () => {
    const p = ITEMS[0]
    const attempts = intentos([['puerta', incorrecta(p), false], ['puerta', correcta(p), true]])
    const v = finalRoomView(partida({ finalRoom: { team3: { attempts } } }), 'team3')
    expect(v).toMatchObject({ stepIndex: 1, ultimo: 'correcto', errores: 1, descartadas: [] })
    expect(v.actual.id).toBe('llave')
    expect(v.resueltos).toEqual([{ item: p, option: p.options[p.correct] }])
  })

  it('una incorrecta de otra categoría no se muestra como aviso del paso actual', () => {
    const v = finalRoomView(partida({ finalRoom: { team1: { attempts: intentos([['llave', 'A', false]]) } } }), 'team1')
    expect(v.ultimo).toBeNull()
    expect(v.errores).toBe(1) // igual resta
    // Un acierto fuera de orden tampoco cuenta ni avisa.
    const fuera = finalRoomView(partida({ finalRoom: { team1: { attempts: intentos([['llave', 'C', true]]) } } }), 'team1')
    expect(fuera).toMatchObject({ stepIndex: 0, ultimo: null })
  })

  it.each([2, 6])('con %i equipos: %i pasos y el ítem de cada equipo es el de su categoría', (n) => {
    for (let k = 1; k <= n; k++) {
      const v = finalRoomView(partida({ teamCount: n }), `team${k}`)
      expect(v.total).toBe(n)
      expect(v.encontrado.item).toBe(ITEMS[k - 1])
    }
    const fin = finalRoomView(partida({ teamCount: n, finalRoom: { team1: { attempts: intentos(resolver(n)) } } }), 'team1')
    expect(fin).toMatchObject({ escaped: true, actual: null, stepIndex: n })
    expect(fin.resueltos.map((r) => r.item.id)).toEqual(ITEMS.slice(0, n).map((i) => i.id))
  })
})

describe('choiceFor', () => {
  it('correcta / incorrecta y si es el último paso', () => {
    const v = finalRoomView(partida({ teamCount: 2 }), 'team1')
    expect(choiceFor(v, correcta(ITEMS[0]))).toEqual({ itemId: 'puerta', option: correcta(ITEMS[0]), correct: true, last: false })
    expect(choiceFor(v, incorrecta(ITEMS[0])).correct).toBe(false)
    const ultimo = finalRoomView(partida({ teamCount: 2, finalRoom: { team1: { attempts: intentos(resolver(1)) } } }), 'team1')
    expect(choiceFor(ultimo, correcta(ITEMS[1]))).toMatchObject({ itemId: 'llave', correct: true, last: true })
  })

  it('sin paso actual (ya escapó o sin vista) → null', () => {
    const fin = finalRoomView(partida({ teamCount: 2, finalRoom: { team1: { attempts: intentos(resolver(2)) } } }), 'team1')
    expect(choiceFor(fin, 'A')).toBeNull()
    expect(choiceFor(null, 'A')).toBeNull()
  })
})

describe('finalRoomRows y finalRoomStatus (panel)', () => {
  const g = partida({
    teams: {
      team1: { currentIndex: 2, finishedAt: 7000 },
      team2: { currentIndex: 2 },
      team3: { currentIndex: 1 },
    },
    finalRoom: {
      team1: { attempts: intentos([...resolver(3), ['puerta', 'A', false]]) },
      team2: { attempts: intentos([['puerta', 'A', false], ['puerta', 'C', false], ['puerta', 'B', true]]) },
    },
  })

  it('una fila por equipo: ítem recibido, paso, errores y puesto', () => {
    const [t1, t2, t3] = finalRoomRows(g)
    expect(t1).toMatchObject({ teamId: 'team1', name: 'Equipo 1', estado: 'escapo', paso: 3, total: 3, errores: 1, puesto: 1 })
    expect(t1.encontrado.item.id).toBe('puerta')
    expect(t2).toMatchObject({ estado: 'jugando', paso: 2, errores: 2, puesto: null })
    expect(t2.actual.id).toBe('llave')
    expect(t3).toMatchObject({ estado: 'afuera', paso: 1, errores: 0 })
  })

  it('textos de estado', () => {
    const [t1, t2, t3] = finalRoomRows(g)
    expect(finalRoomStatus(t1)).toBe('¡Escapó! (1.º)')
    expect(finalRoomStatus({ ...t1, puesto: null })).toBe('¡Escapó!')
    expect(finalRoomStatus(t2)).toBe('Paso 2 de 3')
    expect(finalRoomStatus(t3)).toBe('Todavía en las preguntas')
  })

  it('partida finalizada: los que no escaparon → "No escapó" (con el paso si llegaron)', () => {
    const fin = { ...g, session: { status: 'finished' } }
    const [t1, t2, t3] = finalRoomRows(fin)
    expect(t1.estado).toBe('escapo')
    expect([t2.estado, t3.estado]).toEqual(['no-escapo', 'no-escapo'])
    expect(finalRoomStatus(t2)).toBe('No escapó (paso 2 de 3)')
    expect(finalRoomStatus(t3)).toBe('No escapó (no llegó)')
  })

  it('sin partida: equipos por defecto, ninguno llegó', () => {
    const rows = finalRoomRows(undefined)
    expect(rows).toHaveLength(3)
    // Sin preguntas, currentIndex 0 ya es la sala final.
    expect(rows.every((r) => r.estado === 'jugando')).toBe(true)
  })
})

describe('teamSummary (pantalla "¡Escaparon!")', () => {
  const at = (option, correct, ts) => ({ option, correct, ts })
  const juego = {
    challenges: [{ id: 'q1' }, { id: 'q2' }, { id: 'q3' }],
    session: { status: 'playing', startedAt: 1_000_000 },
    teams: { team1: { finishedAt: 1_000_000 + 1_122_000 } },
    progress: {
      team1: {
        // q1: bien al primer intento; q2: el primero (por hora) fue un error; q3: sin intentos.
        q1: { attempts: { a: at('B', true, 10) } },
        q2: { attempts: { x: at('C', true, 30), y: at('A', false, 20), z: at('D', false, 25) } },
      },
    },
    finalRoom: { team1: { attempts: { 'puerta-A': at('A', false, 40), 'puerta-B': at('B', true, 50) } } },
  }

  it('tiempo, correctas al primer intento e intentos incorrectos por separado', () => {
    expect(teamSummary(juego, 'team1')).toEqual({
      tiempoMs: 1_122_000,
      primerIntento: 1,
      preguntas: 3,
      erroresPreguntas: 2,
      erroresSala: 1,
    })
  })

  it('sin hora de inicio o de salida, el tiempo es null; sin datos, todo en cero', () => {
    expect(teamSummary({ ...juego, session: {} }, 'team1').tiempoMs).toBeNull()
    expect(teamSummary({ ...juego, teams: {} }, 'team1').tiempoMs).toBeNull()
    expect(teamSummary({ ...juego, teams: { team1: { finishedAt: 5 } } }, 'team1').tiempoMs).toBeNull()
    expect(teamSummary(undefined, 'team1')).toEqual({ tiempoMs: null, primerIntento: 0, preguntas: 0, erroresPreguntas: 0, erroresSala: 0 })
  })
})

describe('formatDuration', () => {
  it('segundos, minutos y horas', () => {
    expect(formatDuration(42_000)).toBe('42 s')
    expect(formatDuration(1_122_000)).toBe('18 min 42 s')
    expect(formatDuration(3_900_000)).toBe('1 h 5 min')
    expect(formatDuration(null)).toBe('0 s')
    expect(formatDuration(-5)).toBe('0 s')
  })
})

describe('illustrationPerOption', () => {
  it('un dibujo por opción salvo el candado y la palabra secreta', () => {
    expect(ITEMS.filter((i) => illustrationPerOption(i.id)).map((i) => i.id)).toEqual(['puerta', 'llave', 'linterna', 'mapa'])
  })
})

describe('finalRoomView con piezas barajadas', () => {
  it('el ítem encontrado es el sorteado para el equipo, no el de su número', () => {
    const juego = { config: { teamCount: 3 }, shuffle: { items: { team1: 'candado', team2: 'puerta', team3: 'llave' } } }
    const v = finalRoomView(juego, 'team1')
    expect(v.encontrado.item.id).toBe('candado')
    expect(v.encontrado.option).toBe(v.encontrado.item.options[v.encontrado.item.correct])
    // El orden de los pasos no cambia: siempre empieza por la puerta.
    expect(v.actual.id).toBe('puerta')
  })
})
