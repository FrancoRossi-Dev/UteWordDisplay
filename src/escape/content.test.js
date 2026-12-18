import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import {
  CONFIG,
  DEFAULT_CHALLENGES,
  DEFAULT_TIEBREAKER,
  ITEMS,
  ITEM_OPTION_KEYS,
  teamIds,
  itemsForGame,
  itemForTeam,
  isCorrectOption,
  validateChallenge,
} from './content.js'

const KEYS = CONFIG.editor.optionKeys

const valid = () => ({
  scenario: null,
  question: '¿Pregunta de prueba?',
  options: { A: 'Uno', B: 'Dos', C: 'Tres', D: 'Cuatro' },
  correct: ['B'],
  officialArgument: null,
})

describe('preguntas por defecto (humo)', () => {
  it.each([...DEFAULT_CHALLENGES, DEFAULT_TIEBREAKER].map((c) => [c.id, c]))(
    '%s pasa validateChallenge sin errores ni avisos',
    (_, c) => {
      expect(validateChallenge(c)).toMatchObject({ errors: [], warnings: [] })
    },
  )

  it('cada correcta está entre las opciones', () => {
    for (const c of [...DEFAULT_CHALLENGES, DEFAULT_TIEBREAKER]) {
      for (const k of c.correct) expect(Object.keys(c.options)).toContain(k)
    }
  })

  it('el banco inicial respeta los límites del editor', () => {
    expect(DEFAULT_CHALLENGES.length).toBeGreaterThanOrEqual(CONFIG.editor.minQuestions)
    expect(DEFAULT_CHALLENGES.length).toBeLessThanOrEqual(CONFIG.editor.maxQuestions)
  })
})

describe('validateChallenge', () => {
  const errorsOf = (patch) => validateChallenge({ ...valid(), ...patch }).errors

  it('una pregunta válida no tiene errores', () => {
    expect(validateChallenge(valid())).toMatchObject({ errors: [], warnings: [] })
  })

  it('exige la pregunta', () => {
    expect(errorsOf({ question: '   ' })).toContain('Escribí la pregunta.')
    expect(errorsOf({ question: undefined })).toContain('Escribí la pregunta.')
  })

  it('limita el largo de la pregunta, la situación y el argumento de referencia', () => {
    const { maxQuestionLength, maxScenarioLength, maxOfficialArgumentLength } = CONFIG.editor
    expect(errorsOf({ question: 'x'.repeat(maxQuestionLength + 1) })[0]).toMatch(/pregunta puede tener/)
    expect(errorsOf({ scenario: 'x'.repeat(maxScenarioLength + 1) })[0]).toMatch(/situación puede tener/)
    expect(errorsOf({ officialArgument: 'x'.repeat(maxOfficialArgumentLength + 1) })[0]).toMatch(
      /argumento de referencia puede tener/,
    )
    expect(errorsOf({ question: 'x'.repeat(maxQuestionLength) })).toEqual([])
  })

  it('exige las 4 opciones y limita su largo', () => {
    expect(errorsOf({ options: { A: 'Uno', B: '', C: 'Tres', D: 'Cuatro' } })).toContain('Completá la opción B.')
    expect(errorsOf({ options: undefined })).toEqual(
      expect.arrayContaining(KEYS.map((k) => `Completá la opción ${k}.`)),
    )
    const long = 'x'.repeat(CONFIG.editor.maxOptionLength + 1)
    expect(errorsOf({ options: { A: long, B: 'Dos', C: 'Tres', D: 'Cuatro' } })[0]).toMatch(/opción A puede tener/)
  })

  it('rechaza opciones repetidas (sin distinguir mayúsculas ni espacios)', () => {
    expect(errorsOf({ options: { A: 'Uno', B: ' uno ', C: 'Tres', D: 'Cuatro' } })).toContain('Hay opciones repetidas.')
  })

  it('exige al menos una correcta', () => {
    expect(errorsOf({ correct: [] })).toContain('Marcá al menos una opción correcta.')
    expect(errorsOf({ correct: undefined })).toContain('Marcá al menos una opción correcta.')
  })

  it('acepta varias correctas y avisa si están marcadas las 4', () => {
    expect(validateChallenge({ ...valid(), correct: ['B', 'D'] })).toMatchObject({ errors: [], warnings: [] })
    const r = validateChallenge({ ...valid(), correct: [...KEYS] })
    expect(r.errors).toEqual([])
    expect(r.warnings).toEqual(['Todas las opciones están marcadas como correctas: nadie puede equivocarse.'])
  })
})

describe('validateChallenge · errores por campo', () => {
  it('una pregunta válida no tiene errores por campo', () => {
    expect(validateChallenge(valid()).byField).toEqual({})
  })

  it('agrupa cada error con su campo', () => {
    const long = 'x'.repeat(CONFIG.editor.maxScenarioLength + 1)
    const r = validateChallenge({
      scenario: long,
      question: '',
      options: { A: 'Uno', B: '', C: 'uno', D: 'Cuatro' },
      correct: [],
      officialArgument: 'x'.repeat(CONFIG.editor.maxOfficialArgumentLength + 1),
    })
    expect(Object.keys(r.byField).sort()).toEqual(
      ['correct', 'officialArgument', 'options', 'options.B', 'question', 'scenario'].sort(),
    )
    expect(r.byField['options.B']).toEqual(['Completá la opción B.'])
    expect(r.byField.options).toEqual(['Hay opciones repetidas.'])
    expect(r.byField.correct).toEqual(['Marcá al menos una opción correcta.'])
    // la lista plana sigue teniendo todos los errores
    expect(r.errors).toHaveLength(Object.values(r.byField).flat().length)
  })
})

describe('isCorrectOption', () => {
  it('con una correcta', () => {
    const c = { correct: ['B'] }
    expect(isCorrectOption(c, 'B')).toBe(true)
    expect(isCorrectOption(c, 'A')).toBe(false)
  })

  it('con varias correctas vale cualquiera', () => {
    const c = { correct: ['B', 'D'] }
    expect(isCorrectOption(c, 'B')).toBe(true)
    expect(isCorrectOption(c, 'D')).toBe(true)
    expect(isCorrectOption(c, 'C')).toBe(false)
  })
})

describe('equipos e ítems de la sala final', () => {
  it('cada categoría tiene un ícono con nombre de lucide (sin emojis)', () => {
    for (const item of ITEMS) {
      expect(item.icon).toMatch(/^[A-Z][A-Za-z]+$/)
      expect(item.emoji).toBeUndefined()
    }
  })

  it('hay al menos una categoría por equipo posible', () => {
    expect(ITEMS.length).toBeGreaterThanOrEqual(CONFIG.teams.max)
  })

  it('cada ítem tiene 6 opciones (A–F), una sola correcta, y opciones distintas', () => {
    for (const item of ITEMS) {
      expect(Object.keys(item.options)).toEqual(ITEM_OPTION_KEYS)
      expect(ITEM_OPTION_KEYS).toContain(item.correct)
      const labels = Object.values(item.options).map((o) => o.label)
      expect(new Set(labels).size).toBe(labels.length)
    }
  })

  it('las imágenes de las opciones existen en src/assets/escape, sin repetirse', () => {
    const dir = fileURLToPath(new URL('../assets/escape/', import.meta.url))
    const usadas = []
    for (const item of ITEMS) {
      const imagenes = Object.values(item.options).map((o) => o.image).filter(Boolean)
      // O todas las opciones tienen imagen, o ninguna (comparten un dibujo).
      expect([0, ITEM_OPTION_KEYS.length]).toContain(imagenes.length)
      for (const nombre of imagenes) {
        expect(existsSync(`${dir}${nombre}.png`)).toBe(true) // original
        expect(existsSync(`${dir}${nombre}.webp`)).toBe(true) // la que se usa (npm run convert:escape)
        usadas.push(nombre)
      }
    }
    expect(new Set(usadas).size).toBe(usadas.length)
  })

  it('los ids de ítems son únicos', () => {
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length)
  })

  it('teamIds genera team1..teamN', () => {
    expect(teamIds(3)).toEqual(['team1', 'team2', 'team3'])
  })

  it('itemsForGame devuelve las N primeras categorías en orden', () => {
    expect(itemsForGame(3).map((i) => i.id)).toEqual(['puerta', 'llave', 'mapa'])
    // Orden pedido por el responsable: puerta, llave, mapa, luz, código, palabra secreta.
    expect(itemsForGame(6).map((i) => i.id)).toEqual(['puerta', 'llave', 'mapa', 'linterna', 'candado', 'palabra'])
    expect(itemsForGame(CONFIG.teams.max)).toHaveLength(CONFIG.teams.max)
  })

  it('itemsForGame falla si hay más equipos que categorías', () => {
    expect(() => itemsForGame(ITEMS.length + 1)).toThrow(/categorías/)
  })

  it('itemForTeam da a cada equipo la correcta de una categoría distinta', () => {
    for (let n = CONFIG.teams.min; n <= CONFIG.teams.max; n++) {
      const given = teamIds(n).map(itemForTeam)
      expect(new Set(given.map((g) => g.item.id)).size).toBe(n)
      given.forEach((g, i) => {
        expect(g.item).toBe(ITEMS[i])
        expect(g.option).toBe(ITEMS[i].options[ITEMS[i].correct])
      })
    }
  })
})
