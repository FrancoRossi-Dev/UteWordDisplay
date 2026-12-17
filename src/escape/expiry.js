// Vencimiento de partidas: funciones PURAS (02-diseno-tecnico §4.2).
// Misma condición que database.rules.json: una partida está vigente mientras
// createdAt + TTL > now. La usan la lista, la limpieza y la pantalla "no disponible".
import { CONFIG } from './content.js'

export const DAY_MS = 24 * 60 * 60 * 1000

export const ttlMs = (ttlDays = CONFIG.gameTtlDays) => ttlDays * DAY_MS

export const expiresAt = (createdAt, ttlDays = CONFIG.gameTtlDays) => createdAt + ttlMs(ttlDays)

// Sin createdAt (dato roto) se considera vencida, igual que en las reglas.
export const isExpired = (createdAt, now, ttlDays = CONFIG.gameTtlDays) =>
  createdAt == null || expiresAt(createdAt, ttlDays) <= now

// Para "Vence en N días".
export function daysLeft(createdAt, now, ttlDays = CONFIG.gameTtlDays) {
  if (isExpired(createdAt, now, ttlDays)) return 0
  // Tope en ttlDays: si "ahora" va un poco atrás de createdAt (reloj de la lista), no muestra 8.
  return Math.min(ttlDays, Math.ceil((expiresAt(createdAt, ttlDays) - now) / DAY_MS))
}

// Códigos vencidos de escape/index, para borrarlos en un solo update.
export const expiredCodes = (index, now, ttlDays = CONFIG.gameTtlDays) =>
  Object.entries(index ?? {})
    .filter(([, entry]) => isExpired(entry?.createdAt, now, ttlDays))
    .map(([code]) => code)
