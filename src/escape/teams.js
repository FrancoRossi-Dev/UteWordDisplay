// Equipos de una partida: funciones PURAS (sin Firebase). Las usan la antesala, la
// presentación y el celular (spec §6.1, HU-1, HU-13; 02-diseno-tecnico §5 y §6).
import { CONFIG, teamIds } from './content.js'

const { min, max, defaultName, maxNameLength } = CONFIG.teams

const isValidCount = (n) => Number.isInteger(n) && n >= min && n <= max

// Cantidad de equipos de la configuración (la de por defecto si falta o es inválida).
export const teamCountOf = (config) =>
  isValidCount(config?.teamCount) ? config.teamCount : CONFIG.teams.default

export const teamNumber = (teamId) => Number(String(teamId).replace('team', ''))

// config → [{ id: "team1", number: 1, name: "Equipo 1" | nombre propio }, …]
export function getTeams(config) {
  return teamIds(teamCountOf(config)).map((id, i) => ({
    id,
    number: i + 1,
    name: config?.teamNames?.[id]?.trim() || defaultName(i + 1),
  }))
}

// Nombre para guardar: recortado al máximo. Vacío → null ("Equipo N").
export function cleanTeamName(name) {
  const t = (name ?? '').trim().slice(0, maxNameLength).trim()
  return t || null
}

// ¿Se puede pasar a `n` equipos? No se puede quitar un equipo que tiene representante
// (`deviceId`). Devuelve { ok: true } o { ok: false, error } con el mensaje en español.
export function canSetTeamCount(n, teams, config) {
  if (!isValidCount(n)) return { ok: false, error: `La cantidad de equipos va de ${min} a ${max}.` }
  const blocked = Object.entries(teams ?? {})
    .filter(([id, t]) => t?.deviceId && teamNumber(id) > n)
    .map(([id]) => teamNumber(id))
    .sort((a, b) => a - b)
  if (blocked.length === 0) return { ok: true }
  const number = blocked[0]
  const custom = config?.teamNames?.[`team${number}`]?.trim()
  const who = custom ? `El equipo «${custom}» (equipo ${number})` : `El ${defaultName(number)}`
  return { ok: false, error: `${who} ya tiene un representante conectado. Desconectalo antes de quitar el equipo.` }
}

// Presencia de un equipo: "conectado" (celular abierto), "desconectado" (tiene
// representante pero su celular se cerró o perdió la conexión) o "sin-representante".
export function teamPresence(team) {
  if (!team?.deviceId) return 'sin-representante'
  return team.online === true ? 'conectado' : 'desconectado'
}

// Para tomar un equipo cuyo representante sigue conectado hay que escribir su nombre (así
// un toque equivocado no saca a otro equipo del juego). Compara sin mayúsculas, tildes ni
// espacios de más: "equipo  1" vale para "Equipo 1".
const normalizeName = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()

export const sameTeamName = (input, name) => normalizeName(input) !== '' && normalizeName(input) === normalizeName(name)

// Equipos configurados que no tienen un celular conectado en este momento.
export const teamsWithoutRepresentative = (config, teams) =>
  getTeams(config).filter((t) => teamPresence(teams?.[t.id]) !== 'conectado')

// Columnas de la grilla de la presentación (02 §9): 2 → 2, 3 → 3, 4 → 2×2, 5–6 → 3×2.
export const gridColumns = (count) => (count === 2 || count === 4 ? 2 : 3)

// El estado del celular (phoneState) está en juego.js.
