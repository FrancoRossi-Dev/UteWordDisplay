// Ajustes de tiempos y puntos: funciones PURAS (sin Firebase).
// Los valores por defecto están en CONFIG.time / CONFIG.points (content.js). El facilitador
// los cambia en "Ajustes" (escape/bank/settings) y cada partida copia los vigentes al
// iniciar (games/{código}/settings), igual que las preguntas: cambiar los ajustes no
// altera una partida en juego.
import { CONFIG } from './content.js'
import { formatPoints } from './juego.js'

// Campos editables. `signo: -1` = penalización: se escribe en positivo ("resta 3") y se
// guarda en negativo.
export const SETTINGS_FIELDS = [
  { grupo: 'time', clave: 'answerSeconds', signo: 1, etiqueta: 'Tiempo para responder', unidad: 'segundos' },
  { grupo: 'time', clave: 'argumentSeconds', signo: 1, etiqueta: 'Tiempo para argumentar', unidad: 'segundos' },
  { grupo: 'time', clave: 'warningSeconds', signo: 1, etiqueta: 'Aviso de últimos segundos', unidad: 'segundos' },
  { grupo: 'points', clave: 'correct', signo: 1, etiqueta: 'Respuesta correcta: suma', unidad: 'puntos' },
  { grupo: 'points', clave: 'argument', signo: 1, etiqueta: 'Argumento aprobado: suma', unidad: 'puntos' },
  { grupo: 'points', clave: 'wrong', signo: -1, etiqueta: 'Respuesta incorrecta: resta', unidad: 'puntos' },
  { grupo: 'points', clave: 'timeout', signo: -1, etiqueta: 'Tiempo vencido: resta', unidad: 'puntos' },
  { grupo: 'points', clave: 'wrongItem', signo: -1, etiqueta: 'Sala final, primer error de cada paso: resta', unidad: 'puntos' },
]

const limitOf = (clave, limits) => limits[clave]
const inRange = (n, { min, max }) => Number.isInteger(n) && n >= min && n <= max

export const defaultSettings = () => ({ time: { ...CONFIG.time }, points: { ...CONFIG.points } })

// Lo guardado (o nada) → ajustes completos { time, points }. Cada valor que falte o esté
// fuera de rango vuelve al de CONFIG, así una partida nunca queda sin tiempos ni puntos.
export function resolveSettings(stored, limits = CONFIG.settingsLimits) {
  const out = defaultSettings()
  for (const { grupo, clave, signo } of SETTINGS_FIELDS) {
    const v = stored?.[grupo]?.[clave]
    if (typeof v === 'number' && inRange(v * signo, limitOf(clave, limits))) out[grupo][clave] = v
  }
  // El aviso de últimos segundos no puede ser mayor que el tiempo para responder.
  if (out.time.warningSeconds > out.time.answerSeconds) out.time.warningSeconds = CONFIG.time.warningSeconds
  return out
}

// Ajustes de una partida: los que copió al iniciar; si no tiene (antesala, o una partida
// iniciada antes de existir los ajustes), los de CONFIG.
export const settingsOf = (game) => resolveSettings(game?.settings)

// Ajustes → valores del formulario (texto, penalizaciones en positivo).
export function toSettingsForm(settings) {
  return Object.fromEntries(
    SETTINGS_FIELDS.map(({ grupo, clave, signo }) => [clave, String(settings[grupo][clave] * signo)]),
  )
}

// Valida el formulario. { errors, byField } en español; vacío = válido.
export function validateSettings(form, limits = CONFIG.settingsLimits) {
  const errors = []
  const byField = {}
  const add = (clave, message) => {
    errors.push(message)
    ;(byField[clave] ??= []).push(message)
  }
  const values = {}
  for (const { clave, unidad } of SETTINGS_FIELDS) {
    const texto = String(form?.[clave] ?? '').trim()
    const n = Number(texto)
    const { min, max } = limitOf(clave, limits)
    if (texto === '' || !/^\d+$/.test(texto)) add(clave, 'Escribí un número entero, sin signo.')
    else if (!inRange(n, { min, max })) add(clave, `Tiene que estar entre ${min} y ${max} ${unidad}.`)
    else values[clave] = n
  }
  if (values.warningSeconds != null && values.answerSeconds != null && values.warningSeconds > values.answerSeconds) {
    add('warningSeconds', 'No puede ser mayor que el tiempo para responder.')
  }
  return { errors, byField }
}

// Formulario válido → lo que se guarda en escape/bank/settings.
export function toStoredSettings(form) {
  const out = { time: {}, points: {} }
  for (const { grupo, clave, signo } of SETTINGS_FIELDS) out[grupo][clave] = Number(String(form[clave]).trim()) * signo
  return out
}

// 75 → "1:15"
export const formatDuration = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

const conSigno = formatPoints

// Resumen en una línea para la antesala y el panel.
export function settingsSummary({ time, points }) {
  return [
    `Responder ${formatDuration(time.answerSeconds)}`,
    `argumentar ${formatDuration(time.argumentSeconds)}`,
    `correcta ${conSigno(points.correct)}`,
    `argumento ${conSigno(points.argument)}`,
    `error ${conSigno(points.wrong)}`,
    `tiempo vencido ${conSigno(points.timeout)}`,
    `sala final ${conSigno(points.wrongItem)} (creciente)`,
  ].join(' · ')
}

// ¿Difieren de los valores por defecto? (para avisar en la antesala)
export const isCustomized = (settings) => JSON.stringify(settings) !== JSON.stringify(defaultSettings())
