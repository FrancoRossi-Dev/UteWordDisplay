import { describe, it, expect } from 'vitest'
import { DAY_MS, ttlMs } from './expiry.js'
import { CONFIG } from './content.js'
import { gameTitle, statusLabel, expiresText, cleanGameName, activeGames, formatDateTime } from './partidas.js'

describe('gameTitle', () => {
  it('usa el nombre o, si no hay, el código', () => {
    expect(gameTitle({ name: 'Taller Paysandú – mañana' }, 'K7MP')).toBe('Taller Paysandú – mañana')
    expect(gameTitle({ name: '' }, 'K7MP')).toBe('Partida K7MP')
    expect(gameTitle(null, 'K7MP')).toBe('Partida K7MP')
  })
})

describe('statusLabel', () => {
  it('traduce los estados', () => {
    expect(statusLabel('lobby')).toBe('En espera')
    expect(statusLabel('playing')).toBe('En juego')
    expect(statusLabel('finished')).toBe('Finalizada')
    expect(statusLabel(undefined)).toBe('En espera')
  })
})

describe('expiresText', () => {
  it('singular, plural y menos de un día', () => {
    expect(expiresText(0, 0)).toBe(`Vence en ${CONFIG.gameTtlDays} días`)
    expect(expiresText(0, ttlMs() - DAY_MS - 1)).toBe('Vence en 2 días')
    expect(expiresText(0, ttlMs() - DAY_MS)).toBe('Vence en 1 día')
    expect(expiresText(0, ttlMs() - 1000)).toBe('Vence en 1 día')
    expect(expiresText(0, ttlMs())).toBe('Vencida')
  })
})

describe('cleanGameName', () => {
  it('recorta espacios y el largo máximo; vacío → null', () => {
    expect(cleanGameName('  Taller  ')).toBe('Taller')
    expect(cleanGameName('   ')).toBeNull()
    expect(cleanGameName(undefined)).toBeNull()
    expect(cleanGameName('x'.repeat(CONFIG.gameNameMaxLength + 10))).toHaveLength(CONFIG.gameNameMaxLength)
  })
})

describe('activeGames', () => {
  const now = 10 * DAY_MS
  const index = {
    OLD8: { name: 'Vieja', createdAt: now - 8 * DAY_MS, status: 'finished' },
    NEW1: { name: 'Nueva', createdAt: now - DAY_MS, status: 'lobby' },
    NEW0: { name: '', createdAt: now - 1000, status: 'playing' },
  }

  it('solo las vigentes, de la más nueva a la más vieja, con su código', () => {
    expect(activeGames(index, now).map((g) => g.code)).toEqual(['NEW0', 'NEW1'])
    expect(activeGames(index, now)[0]).toMatchObject({ code: 'NEW0', status: 'playing' })
  })

  it('índice vacío', () => {
    expect(activeGames(null, now)).toEqual([])
  })
})

describe('formatDateTime', () => {
  it('fecha y hora en español', () => {
    const texto = formatDateTime(Date.UTC(2026, 11, 15, 15, 30), 'UTC')
    expect(texto).toMatch(/15/)
    expect(texto).toMatch(/dic/i)
    expect(texto).toMatch(/15:30/)
  })
})
