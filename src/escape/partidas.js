// Partidas: funciones PURAS para la lista y la presentación (sin Firebase).
import { CONFIG } from './content.js'
import { daysLeft, isExpired } from './expiry.js'

export const gameTitle = (meta, code) => meta?.name?.trim() || `Partida ${code}`

const STATUS = { lobby: 'En espera', playing: 'En juego', finished: 'Finalizada' }
export const statusLabel = (status) => STATUS[status] ?? STATUS.lobby

export function expiresText(createdAt, now) {
  const days = daysLeft(createdAt, now)
  if (days === 0) return 'Vencida'
  return `Vence en ${days} ${days === 1 ? 'día' : 'días'}`
}

export function cleanGameName(name) {
  const t = (name ?? '').trim().slice(0, CONFIG.gameNameMaxLength).trim()
  return t || null
}

// escape/index → partidas vigentes, de la más nueva a la más vieja.
export function activeGames(index, now) {
  return Object.entries(index ?? {})
    .filter(([, g]) => !isExpired(g?.createdAt, now))
    .map(([code, g]) => ({ code, ...g }))
    .sort((a, b) => b.createdAt - a.createdAt)
}

export const formatDateTime = (ts, timeZone) =>
  new Intl.DateTimeFormat('es-UY', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone,
  }).format(ts)
