import { describe, it, expect } from 'vitest'
import { CODE_ALPHABET, CODE_LENGTH, generateCode, normalizeCode, isValidCode } from './gameCode.js'

// Generador determinístico que devuelve la secuencia dada, en ciclo.
const seq = (...values) => {
  let i = 0
  return () => values[i++ % values.length]
}

describe('alfabeto', () => {
  it('tiene 28 caracteres sin vocales ni ambiguos', () => {
    expect(CODE_ALPHABET).toHaveLength(28)
    expect(CODE_ALPHABET).not.toMatch(/[AEIOU01L]/)
    expect(new Set(CODE_ALPHABET).size).toBe(CODE_ALPHABET.length)
  })
})

describe('generateCode', () => {
  it('genera 4 caracteres del alfabeto', () => {
    for (let i = 0; i < 200; i++) {
      const code = generateCode()
      expect(code).toHaveLength(CODE_LENGTH)
      expect(isValidCode(code)).toBe(true)
    }
  })

  it('usa el generador recibido (extremos incluidos)', () => {
    expect(generateCode(seq(0))).toBe('2222')
    expect(generateCode(seq(0.999999))).toBe('ZZZZ')
    expect(generateCode(seq(0, 0.5, 0.999999, 0.25))).toBe(
      CODE_ALPHABET[0] + CODE_ALPHABET[14] + CODE_ALPHABET[27] + CODE_ALPHABET[7],
    )
  })

  it('no se sale del alfabeto si el generador devuelve 1', () => {
    expect(generateCode(seq(1))).toBe('ZZZZ')
  })

  it('nunca coincide con las rutas reservadas', () => {
    expect(isValidCode('JUGAR')).toBe(false)
    expect(isValidCode('PREGUNTAS')).toBe(false)
  })
})

describe('normalizeCode', () => {
  it('pasa a mayúsculas y quita espacios y guiones', () => {
    expect(normalizeCode(' k7mp ')).toBe('K7MP')
    expect(normalizeCode('k7-m p')).toBe('K7MP')
  })

  it('tolera valores vacíos', () => {
    expect(normalizeCode(undefined)).toBe('')
    expect(normalizeCode(null)).toBe('')
  })
})

describe('isValidCode', () => {
  it('acepta solo 4 caracteres del alfabeto, ya normalizados', () => {
    expect(isValidCode('K7MP')).toBe(true)
    expect(isValidCode('k7mp')).toBe(false)
    expect(isValidCode('K7M')).toBe(false)
    expect(isValidCode('K7MPX')).toBe(false)
    expect(isValidCode('K0MP')).toBe(false)
    expect(isValidCode('KAMP')).toBe(false)
    expect(isValidCode(undefined)).toBe(false)
  })
})
