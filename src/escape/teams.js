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

// "Quitar equipos sin representante" (antesala): cada equipo recibe una pieza de la sala
// final, y la de un equipo que no juega no la tiene nadie. Deja solo los equipos con
// representante, renumerados sin huecos (team1…teamK), y cada uno conserva el nombre que
// ya veía (si "Equipo 3" pasa a ser el 2.º, se sigue llamando "Equipo 3").
// Devuelve { teamCount, teamNames, teams, moves: { idViejo: idNuevo } } o
// { error } si quedarían menos equipos que el mínimo o no hay nada que quitar.
export function compactTeams(config, teams) {
  const equipos = getTeams(config)
  const presentes = equipos.filter((t) => teams?.[t.id]?.deviceId)
  if (presentes.length === equipos.length) return { error: 'Todos los equipos tienen representante.' }
  if (presentes.length < min) {
    return { error: `Hacen falta al menos ${min} equipos con representante para quitar los demás.` }
  }
  const teamNames = {}
  const nuevos = {}
  const moves = {}
  presentes.forEach((t, i) => {
    const id = `team${i + 1}`
    moves[t.id] = id
    nuevos[id] = teams[t.id]
    if (t.name !== defaultName(i + 1)) teamNames[id] = t.name
  })
  return { teamCount: presentes.length, teamNames, teams: nuevos, moves }
}

// Equipo de este celular según la partida: el guardado si sigue siendo suyo; si no, el
// equipo cuyo representante es este celular (al quitar equipos sin representante, los
// equipos se renumeran). null si ninguno. Solo se busca si había un equipo guardado: un
// celular que eligió "No es mi equipo" no vuelve solo al que acaba de soltar.
export function ownTeamId(teams, savedTeamId, deviceId) {
  if (!savedTeamId || !deviceId) return savedTeamId ?? null
  if (teams?.[savedTeamId]?.deviceId === deviceId) return savedTeamId
  const found = Object.entries(teams ?? {}).find(([, t]) => t?.deviceId === deviceId)
  return found ? found[0] : savedTeamId
}

// Columnas de la grilla de la presentación (02 §9): 2 → 2, 3 → 3, 4 → 2×2, 5–6 → 3×2.
export const gridColumns = (count) => (count === 2 || count === 4 ? 2 : 3)

// El estado del celular (phoneState) está en juego.js.
