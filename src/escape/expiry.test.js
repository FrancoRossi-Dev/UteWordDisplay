import { describe, it, expect } from 'vitest'
import { CONFIG } from './content.js'
import { DAY_MS, ttlMs, expiresAt, isExpired, daysLeft, expiredCodes } from './expiry.js'

const TTL = CONFIG.gameTtlDays * DAY_MS

describe('expiresAt / ttlMs', () => {
  it('vence gameTtlDays después de crearse', () => {
    expect(ttlMs()).toBe(TTL)
    expect(expiresAt(1000)).toBe(1000 + TTL)
    expect(expiresAt(1000, 1)).toBe(1000 + DAY_MS)
  })
})

describe('isExpired', () => {
  it('igual que las reglas: vigente mientras createdAt + TTL > now', () => {
    expect(isExpired(0, TTL - 1)).toBe(false)
    expect(isExpired(0, TTL)).toBe(true)
    expect(isExpired(0, TTL + 1)).toBe(true)
  })

  it('una partida de hace 1 día está vigente y una de hace 8 días vencida', () => {
    const now = 100 * DAY_MS
    expect(isExpired(now - DAY_MS, now)).toBe(false)
    expect(isExpired(now - 8 * DAY_MS, now)).toBe(true)
  })

  it('sin createdAt se considera vencida', () => {
    expect(isExpired(undefined, 0)).toBe(true)
    expect(isExpired(null, 0)).toBe(true)
  })
})

describe('daysLeft', () => {
  it('redondea hacia arriba los días que faltan', () => {
    expect(daysLeft(0, 0)).toBe(CONFIG.gameTtlDays)
    expect(daysLeft(0, 1)).toBe(CONFIG.gameTtlDays)
    expect(daysLeft(0, DAY_MS)).toBe(CONFIG.gameTtlDays - 1)
    expect(daysLeft(0, TTL - 1)).toBe(1)
  })

  it('nunca pasa de gameTtlDays aunque "ahora" vaya un poco atrás de createdAt', () => {
    // La lista actualiza su reloj cada 30 s: una partida recién creada puede tener un
    // createdAt algo posterior a ese "ahora".
    expect(daysLeft(30_000, 0)).toBe(CONFIG.gameTtlDays)
  })

  it('vencida o sin fecha: 0', () => {
    expect(daysLeft(0, TTL)).toBe(0)
    expect(daysLeft(0, TTL * 2)).toBe(0)
    expect(daysLeft(null, 0)).toBe(0)
  })
})

describe('expiredCodes', () => {
  it('devuelve los códigos vencidos del índice', () => {
    const now = 10 * DAY_MS
    const index = {
      K7MP: { name: 'Vigente', createdAt: now - DAY_MS },
      BCDF: { name: 'Vieja', createdAt: now - 8 * DAY_MS },
      GHJK: { name: 'Rota' },
    }
    expect(expiredCodes(index, now)).toEqual(['BCDF', 'GHJK'])
  })

  it('índice vacío', () => {
    expect(expiredCodes(null, 0)).toEqual([])
    expect(expiredCodes({}, 0)).toEqual([])
  })
})
