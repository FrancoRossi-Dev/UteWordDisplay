import { describe, it, expect } from 'vitest'
import { DEFAULT_CHALLENGES, DEFAULT_TIEBREAKER, ITEMS, ITEM_OPTION_KEYS, itemsForGame, teamIds } from './content.js'
import {
  OPTION_KEYS,
  TIEBREAK_KEY,
  assignedItem,
  buildShuffle,
  displayLetter,
  displayOptions,
  isValidOrder,
  itemOptionOrder,
  itemReceivers,
  pinnedKeys,
  questionOrder,
  shuffleKeys,
} from './barajar.js'

// Generador determinista para los tests (LCG): misma semilla, mismo resultado.
const semilla = (s) => () => {
  s = (s * 1664525 + 1013904223) % 4294967296
  return s / 4294967296
}

describe('shuffleKeys', () => {
  it('devuelve una permutación de las mismas letras', () => {
    for (let s = 1; s < 30; s++) {
      expect([...shuffleKeys(OPTION_KEYS, semilla(s))].sort()).toEqual([...OPTION_KEYS])
    }
  })

  it('con distintas semillas aparecen distintos órdenes', () => {
    const vistos = new Set(Array.from({ length: 40 }, (_, s) => shuffleKeys(OPTION_KEYS, semilla(s + 1)).join('')))
    expect(vistos.size).toBeGreaterThan(5)
  })

  it('las fijas no se mueven', () => {
    for (let s = 1; s < 30; s++) expect(shuffleKeys(OPTION_KEYS, semilla(s), ['D'])[3]).toBe('D')
  })

  it('rng que devuelve 0 o casi 1 no rompe nada', () => {
    expect([...shuffleKeys(OPTION_KEYS, () => 0)].sort()).toEqual([...OPTION_KEYS])
    expect([...shuffleKeys(OPTION_KEYS, () => 0.9999)].sort()).toEqual([...OPTION_KEYS])
  })
})

describe('pinnedKeys', () => {
  it('"Todas las anteriores", "Ninguna de las anteriores" y "Ambas" quedan fijas', () => {
    expect(pinnedKeys({ A: 'x', B: 'y', C: 'z', D: 'Todas las anteriores' })).toEqual(['D'])
    expect(pinnedKeys({ A: 'x', B: 'Ninguna de las anteriores', C: 'Ambas son correctas', D: 'w' })).toEqual(['B', 'C'])
    expect(pinnedKeys({ A: 'Escuchar', B: 'Preguntar', C: 'Callar', D: 'Responder' })).toEqual([])
    expect(pinnedKeys(undefined)).toEqual([])
  })

  it('una opción fija no se mueve con el barajado', () => {
    const c = { options: { A: 'Escuchar', B: 'Preguntar', C: 'Callar', D: 'Todas las anteriores' } }
    for (let s = 1; s < 20; s++) {
      const juego = { shuffle: buildShuffle({ challenges: [{ id: 'q', ...c }], teamIds: ['team1'], items: [] }, semilla(s)) }
      expect(questionOrder(juego, 'team1', 'q')[3]).toBe('D')
    }
  })

  it('el banco por defecto no tiene opciones fijas: "Todas las otras respuestas" se puede mover', () => {
    for (const c of [...DEFAULT_CHALLENGES, DEFAULT_TIEBREAKER]) expect(pinnedKeys(c.options)).toEqual([])
    expect(DEFAULT_CHALLENGES[0].options.D).toBe('Todas las otras respuestas')
  })
})

describe('buildShuffle', () => {
  const challenges = DEFAULT_CHALLENGES.map((c, i) => ({ id: `q${i}`, ...c }))
  const ids = teamIds(4)
  const items = itemsForGame(4)
  const s = buildShuffle({ challenges, tiebreaker: DEFAULT_TIEBREAKER, teamIds: ids, items }, semilla(42))

  it('un orden válido por equipo, por pregunta y para el desempate', () => {
    for (const t of ids) {
      for (const c of challenges) expect(isValidOrder(s.questions[t][c.id])).toBe(true)
      expect(isValidOrder(s.questions[t][TIEBREAK_KEY])).toBe(true)
    }
  })

  it('los equipos no ven todos el mismo orden', () => {
    const ordenes = new Set(ids.flatMap((t) => challenges.map((c) => `${c.id}:${s.questions[t][c.id]}`)))
    expect(ordenes.size).toBeGreaterThan(challenges.length)
  })

  it('cada equipo recibe una pieza distinta, de las categorías de la partida', () => {
    const piezas = ids.map((t) => s.items[t])
    expect(new Set(piezas).size).toBe(4)
    expect([...piezas].sort()).toEqual(items.map((i) => i.id).sort())
  })

  it('las opciones de cada categoría de la sala final tienen un orden válido', () => {
    for (const i of items) {
      expect(s.itemOptions[i.id]).toHaveLength(6)
      expect(isValidOrder(s.itemOptions[i.id], ITEM_OPTION_KEYS)).toBe(true)
    }
  })

  it('sin desempate, no hay orden de desempate', () => {
    const sin = buildShuffle({ challenges, teamIds: ['team1'], items: [] }, semilla(1))
    expect(sin.questions.team1[TIEBREAK_KEY]).toBeUndefined()
  })
})

describe('lectura del orden', () => {
  const juego = {
    shuffle: { questions: { team1: { q1: 'CABD', q2: 'AAAA' } }, items: { team1: 'mapa', team2: 'nada' }, itemOptions: { puerta: 'FEDCBA', llave: 'DCBA' } },
  }

  it('questionOrder: el guardado si es válido; si no, el original', () => {
    expect(questionOrder(juego, 'team1', 'q1')).toBe('CABD')
    expect(questionOrder(juego, 'team1', 'q2')).toBe('ABCD')
    expect(questionOrder(juego, 'team2', 'q1')).toBe('ABCD')
    expect(questionOrder(undefined, 'team1', 'q1')).toBe('ABCD')
  })

  it('itemOptionOrder', () => {
    expect(itemOptionOrder(juego, 'puerta')).toBe('FEDCBA')
    // Un orden de 4 letras (partida anterior a las 6 opciones) no vale: orden original.
    expect(itemOptionOrder(juego, 'llave')).toBe('ABCDEF')
    expect(itemOptionOrder(juego, 'mapa')).toBe('ABCDEF')
    expect(itemOptionOrder(juego, 'no-existe')).toBe('')
  })

  it('displayOptions y displayLetter traducen entre la letra que se ve y la original', () => {
    expect(displayOptions('CABD')).toEqual([
      { letra: 'A', key: 'C' },
      { letra: 'B', key: 'A' },
      { letra: 'C', key: 'B' },
      { letra: 'D', key: 'D' },
    ])
    expect(displayLetter('CABD', 'C')).toBe('A')
    expect(displayLetter('CABD', 'A')).toBe('B')
    expect(displayLetter('XYZW', 'B')).toBe('B')
    expect(displayLetter('CABD', 'Z')).toBe('Z')
    expect(displayOptions(null).map((o) => o.key).join('')).toBe('ABCD')
    expect(displayOptions('FEDCBA', ITEM_OPTION_KEYS).map((o) => o.key).join('')).toBe('FEDCBA')
    expect(displayOptions('ABCD', ITEM_OPTION_KEYS).map((o) => o.key).join('')).toBe('ABCDEF')
  })

  it('assignedItem: la pieza sorteada, o la de siempre si no hay o no es válida', () => {
    expect(assignedItem(juego, 'team1').item.id).toBe('mapa')
    const mapa = ITEMS.find((i) => i.id === 'mapa')
    expect(assignedItem(juego, 'team1').option).toBe(mapa.options[mapa.correct])
    expect(assignedItem(juego, 'team2').item).toBe(ITEMS[1])
    expect(assignedItem({}, 'team3').item).toBe(ITEMS[2])
  })

  it('itemReceivers: qué número de equipo recibe cada categoría', () => {
    const j = { shuffle: { items: { team1: 'llave', team2: 'puerta' } } }
    expect(itemReceivers(j, ['team1', 'team2'])).toEqual({ llave: 1, puerta: 2 })
    expect(itemReceivers({}, ['team1', 'team2'])).toEqual({ puerta: 1, llave: 2 })
  })
})
