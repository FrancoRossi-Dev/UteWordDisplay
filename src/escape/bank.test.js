import { describe, it, expect } from 'vitest'
import { CONFIG, DEFAULT_CHALLENGES, DEFAULT_TIEBREAKER, validateChallenge } from './content.js'
import {
  sortChallenges,
  nextOrder,
  swapOrder,
  toBankChallenge,
  toFormChallenge,
  emptyChallenge,
  buildDefaultBank,
  canAddChallenge,
  canRemoveChallenge,
  correctSummary,
  truncate,
  buildGameCopy,
} from './bank.js'

const { minQuestions, maxQuestions } = CONFIG.editor

describe('buildGameCopy (copia del banco al iniciar)', () => {
  const bank = () => buildDefaultBank(DEFAULT_CHALLENGES, DEFAULT_TIEBREAKER)

  it('copia las preguntas en orden, con su id y sin order ni updatedAt', () => {
    const node = bank()
    node.challenges.d7.order = -1 // d7 pasa a ser la primera
    node.challenges.d1.updatedAt = 123
    const { challenges, tiebreaker, error } = buildGameCopy(node)
    expect(error).toBeUndefined()
    expect(challenges.map((c) => c.id)).toEqual(['d7', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6'])
    expect(challenges[1]).toEqual({ id: 'd1', ...toBankChallenge(DEFAULT_CHALLENGES[0]) })
    expect(challenges.every((c) => !('order' in c) && !('updatedAt' in c))).toBe(true)
    expect(tiebreaker).toEqual(toBankChallenge(DEFAULT_TIEBREAKER))
  })

  it('conserva varias correctas', () => {
    const node = bank()
    node.challenges.d1.correct = ['B', 'D']
    expect(buildGameCopy(node).challenges[0].correct).toEqual(['B', 'D'])
  })

  it('banco vacío o inexistente → error y no inicia', () => {
    expect(buildGameCopy({ challenges: {} }).error).toMatch(/no tiene preguntas/)
    expect(buildGameCopy(null).error).toMatch(/no tiene preguntas/)
  })

  it('más preguntas que el máximo → error', () => {
    const many = Object.fromEntries(
      Array.from({ length: maxQuestions + 1 }, (_, i) => [`q${i}`, { ...toBankChallenge(DEFAULT_CHALLENGES[0]), order: i }]),
    )
    expect(buildGameCopy({ challenges: many, tiebreaker: DEFAULT_TIEBREAKER }).error).toMatch(/máximo es 20/)
  })

  it('una pregunta inválida → error con su número', () => {
    const node = bank()
    node.challenges.d3.correct = []
    expect(buildGameCopy(node).error).toBe(
      'La pregunta 3 del banco tiene errores (Marcá al menos una opción correcta.). Corregila en «Preguntas».',
    )
  })

  it('desempate faltante o inválido → error', () => {
    const sinDesempate = bank()
    delete sinDesempate.tiebreaker
    expect(buildGameCopy(sinDesempate).error).toMatch(/desempate/)
    const malo = bank()
    malo.tiebreaker.question = ''
    expect(buildGameCopy(malo).error).toMatch(/desempate/)
  })
})

describe('sortChallenges', () => {
  it('convierte el nodo de Firebase en una lista ordenada por `order`, con su id', () => {
    const node = { x: { order: 2, question: 'c' }, y: { order: 0, question: 'a' }, z: { order: 1, question: 'b' } }
    expect(sortChallenges(node).map((c) => [c.id, c.question])).toEqual([['y', 'a'], ['z', 'b'], ['x', 'c']])
  })

  it('a igual `order` desempata por id, y sin `order` va al final', () => {
    const node = { b: { order: 1 }, a: { order: 1 }, sin: {} }
    expect(sortChallenges(node).map((c) => c.id)).toEqual(['a', 'b', 'sin'])
  })

  it('nodo vacío', () => {
    expect(sortChallenges(null)).toEqual([])
    expect(sortChallenges(undefined)).toEqual([])
  })
})

describe('nextOrder', () => {
  it('max(order) + 1, o 0 si la lista está vacía', () => {
    expect(nextOrder([])).toBe(0)
    expect(nextOrder([{ order: 0 }, { order: 7 }, { order: 3 }])).toBe(8)
  })

  it('ignora preguntas sin `order`', () => {
    expect(nextOrder([{ order: 2 }, {}])).toBe(3)
  })
})

describe('swapOrder', () => {
  const list = [
    { id: 'a', order: 0 },
    { id: 'b', order: 1 },
    { id: 'c', order: 5 },
  ]

  it('"arriba" intercambia el order con la anterior (dos nodos)', () => {
    expect(swapOrder(list, 'c', 'arriba')).toEqual({ 'c/order': 1, 'b/order': 5 })
  })

  it('"abajo" intercambia el order con la siguiente (dos nodos)', () => {
    expect(swapOrder(list, 'a', 'abajo')).toEqual({ 'a/order': 1, 'b/order': 0 })
  })

  it('en los extremos o con un id inexistente no hay nada que mover', () => {
    expect(swapOrder(list, 'a', 'arriba')).toBeNull()
    expect(swapOrder(list, 'c', 'abajo')).toBeNull()
    expect(swapOrder(list, 'zzz', 'abajo')).toBeNull()
  })

  it('con order repetido (dos altas simultáneas) igual mueve', () => {
    const tied = [{ id: 'a', order: 3 }, { id: 'b', order: 3 }]
    const up = swapOrder(tied, 'b', 'arriba')
    const down = swapOrder(tied, 'a', 'abajo')
    expect(up['b/order']).toBeLessThan(3)
    expect(down['a/order']).toBeGreaterThan(3)
    // aplicado, el orden se invierte
    const apply = (l, upd) =>
      sortChallenges(Object.fromEntries(l.map((c) => [c.id, { order: upd[`${c.id}/order`] ?? c.order }])))
        .map((c) => c.id)
    expect(apply(tied, up)).toEqual(['b', 'a'])
    expect(apply(tied, down)).toEqual(['b', 'a'])
  })
})

describe('toBankChallenge / toFormChallenge', () => {
  it('limpia espacios, vacíos a null y ordena las correctas', () => {
    const form = {
      scenario: '   ',
      question: '  ¿Qué?  ',
      options: { A: ' a ', B: 'b', C: 'c', D: 'd ' },
      correct: ['D', 'B', 'D', 'X'],
      officialArgument: '',
      extra: 'se descarta',
    }
    expect(toBankChallenge(form)).toEqual({
      scenario: null,
      question: '¿Qué?',
      options: { A: 'a', B: 'b', C: 'c', D: 'd' },
      correct: ['B', 'D'],
      officialArgument: null,
    })
  })

  it('tolera campos ausentes', () => {
    expect(toBankChallenge({})).toEqual({
      scenario: null,
      question: '',
      options: { A: '', B: '', C: '', D: '' },
      correct: [],
      officialArgument: null,
    })
  })

  it('toFormChallenge da strings editables y una copia de las correctas', () => {
    const bank = { id: 'x', order: 3, updatedAt: 1, ...toBankChallenge(DEFAULT_CHALLENGES[0]) }
    const form = toFormChallenge(bank)
    expect(form).toEqual({
      scenario: '',
      question: DEFAULT_CHALLENGES[0].question,
      options: DEFAULT_CHALLENGES[0].options,
      correct: ['D'],
      officialArgument: DEFAULT_CHALLENGES[0].officialArgument,
    })
    form.correct.push('A')
    form.options.A = 'cambiada'
    expect(bank.correct).toEqual(['D'])
    expect(bank.options.A).toBe(DEFAULT_CHALLENGES[0].options.A)
  })

  it('toFormChallenge tolera una pregunta incompleta', () => {
    expect(toFormChallenge({})).toEqual(emptyChallenge())
  })

  it('ida y vuelta conserva el contenido', () => {
    for (const c of DEFAULT_CHALLENGES) {
      expect(toBankChallenge(toFormChallenge(toBankChallenge(c)))).toEqual(toBankChallenge(c))
    }
  })

  it('emptyChallenge no es válida hasta completarla', () => {
    expect(validateChallenge(emptyChallenge()).errors.length).toBeGreaterThan(0)
  })
})

describe('buildDefaultBank', () => {
  const bank = buildDefaultBank(DEFAULT_CHALLENGES, DEFAULT_TIEBREAKER)

  it('usa los ids originales como claves y el orden del docx', () => {
    const list = sortChallenges(bank.challenges)
    expect(list.map((c) => c.id)).toEqual(DEFAULT_CHALLENGES.map((c) => c.id))
    expect(list.map((c) => c.order)).toEqual(DEFAULT_CHALLENGES.map((_, i) => i))
  })

  it('guarda las preguntas y el desempate normalizados y válidos', () => {
    for (const c of Object.values(bank.challenges)) expect(validateChallenge(c).errors).toEqual([])
    expect(bank.tiebreaker).toEqual(toBankChallenge(DEFAULT_TIEBREAKER))
    expect(validateChallenge(bank.tiebreaker).errors).toEqual([])
  })
})

describe('límites del banco', () => {
  it(`se puede agregar mientras haya menos de ${maxQuestions}`, () => {
    expect(canAddChallenge(maxQuestions - 1)).toBe(true)
    expect(canAddChallenge(maxQuestions)).toBe(false)
  })

  it(`se puede quitar mientras haya más de ${minQuestions}`, () => {
    expect(canRemoveChallenge(minQuestions + 1)).toBe(true)
    expect(canRemoveChallenge(minQuestions)).toBe(false)
  })
})

describe('textos de la lista', () => {
  it('correctSummary', () => {
    expect(correctSummary(['B'])).toBe('1 correcta (B)')
    expect(correctSummary(['B', 'D'])).toBe('2 correctas (B, D)')
    expect(correctSummary(undefined)).toBe('Sin correcta')
  })

  it('truncate recorta con "…" sin pasarse del máximo', () => {
    expect(truncate('corto', 10)).toBe('corto')
    const t = truncate('una frase bastante larga para la lista', 12)
    expect(t.length).toBeLessThanOrEqual(12)
    expect(t.endsWith('…')).toBe(true)
    expect(truncate(null, 5)).toBe('')
  })
})
