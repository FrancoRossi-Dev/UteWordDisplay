import { describe, it, expect } from 'vitest'
import { CONFIG } from './content.js'
import {
  SETTINGS_FIELDS,
  defaultSettings,
  resolveSettings,
  settingsOf,
  toSettingsForm,
  validateSettings,
  toStoredSettings,
  formatDuration,
  settingsSummary,
  isCustomized,
} from './ajustes.js'

const formOk = () => toSettingsForm(defaultSettings())

describe('resolveSettings / settingsOf', () => {
  it('sin nada guardado → los valores de CONFIG', () => {
    expect(resolveSettings(undefined)).toEqual({ time: CONFIG.time, points: CONFIG.points })
    expect(settingsOf({})).toEqual(defaultSettings())
  })

  it('usa lo guardado si es válido', () => {
    const s = resolveSettings({ time: { answerSeconds: 90 }, points: { correct: 5, wrong: -2 } })
    expect(s.time).toEqual({ ...CONFIG.time, answerSeconds: 90 })
    expect(s.points).toEqual({ ...CONFIG.points, correct: 5, wrong: -2 })
  })

  it('un valor inválido vuelve al de CONFIG, campo por campo', () => {
    const s = resolveSettings({
      time: { answerSeconds: 5, argumentSeconds: 120.5, warningSeconds: '10' },
      points: { correct: 99, wrong: 3, timeout: -4 },
    })
    expect(s.time).toEqual(CONFIG.time)
    expect(s.points).toEqual({ ...CONFIG.points, timeout: -4 })
  })

  it('un aviso mayor que el tiempo para responder vuelve al de CONFIG', () => {
    expect(resolveSettings({ time: { answerSeconds: 20, warningSeconds: 30 } }).time.warningSeconds).toBe(
      CONFIG.time.warningSeconds,
    )
  })

  it('la partida usa su copia', () => {
    expect(settingsOf({ settings: { points: { argument: 8 } } }).points.argument).toBe(8)
  })
})

describe('formulario', () => {
  it('toSettingsForm muestra las penalizaciones en positivo', () => {
    const form = formOk()
    expect(form.answerSeconds).toBe(String(CONFIG.time.answerSeconds))
    expect(form.wrong).toBe(String(-CONFIG.points.wrong))
    expect(Object.keys(form)).toEqual(SETTINGS_FIELDS.map((f) => f.clave))
  })

  it('los valores por defecto son válidos', () => {
    expect(validateSettings(formOk()).errors).toEqual([])
  })

  it('vacío, con signo, decimal o texto → "número entero"', () => {
    for (const v of ['', ' ', '-3', '2.5', 'abc']) {
      expect(validateSettings({ ...formOk(), wrong: v }).byField.wrong).toEqual(['Escribí un número entero, sin signo.'])
    }
  })

  it('fuera de rango → mensaje con el rango y la unidad', () => {
    const { min, max } = CONFIG.settingsLimits.answerSeconds
    expect(validateSettings({ ...formOk(), answerSeconds: String(min - 1) }).byField.answerSeconds).toEqual([
      `Tiene que estar entre ${min} y ${max} segundos.`,
    ])
    expect(validateSettings({ ...formOk(), argument: '21' }).byField.argument[0]).toMatch(/puntos\.$/)
  })

  it('el aviso no puede superar el tiempo para responder', () => {
    const r = validateSettings({ ...formOk(), answerSeconds: '20', warningSeconds: '30' })
    expect(r.byField.warningSeconds).toEqual(['No puede ser mayor que el tiempo para responder.'])
  })

  it('toStoredSettings vuelve a poner el signo de las penalizaciones', () => {
    const stored = toStoredSettings({ ...formOk(), answerSeconds: ' 90 ', wrong: '2' })
    expect(stored.time.answerSeconds).toBe(90)
    expect(stored.points.wrong).toBe(-2)
    expect(resolveSettings(stored)).toEqual(stored)
  })

  it('ida y vuelta: lo guardado vuelve igual al formulario', () => {
    expect(toStoredSettings(formOk())).toEqual(defaultSettings())
  })
})

describe('textos', () => {
  it('formatDuration', () => {
    expect(formatDuration(60)).toBe('1:00')
    expect(formatDuration(75)).toBe('1:15')
    expect(formatDuration(240)).toBe('4:00')
  })

  it('settingsSummary resume tiempos y puntos', () => {
    expect(settingsSummary(defaultSettings())).toBe(
      'Responder 1:00 · argumentar 4:00 · correcta +4 · argumento +6 · error −3 · tiempo vencido −3 · sala final −6 (creciente)',
    )
  })

  it('isCustomized', () => {
    expect(isCustomized(defaultSettings())).toBe(false)
    expect(isCustomized(resolveSettings({ points: { correct: 5 } }))).toBe(true)
  })
})
