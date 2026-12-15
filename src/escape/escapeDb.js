// Acceso a Firebase de la sala "Desafío: Comunicación Efectiva".
// Usa la misma conexión que el resto de la app (`db` de src/firebase.js).
// Las vistas nunca importan firebase/database: pasan por acá (control C7).
import {
  ref,
  get,
  onValue,
  runTransaction,
  update,
  set,
  remove,
  push,
  serverTimestamp,
} from 'firebase/database'
import { db } from '../firebase'
import { CONFIG, DEFAULT_CHALLENGES, DEFAULT_TIEBREAKER } from './content.js'
import { buildDefaultBank, sortChallenges, swapOrder, toBankChallenge } from './bank.js'
import { generateCode } from './gameCode.js'
import { expiredCodes } from './expiry.js'
import { cleanGameName } from './partidas.js'

const BANK = 'escape/bank'
const INDEX = 'escape/index'
const GAMES = 'escape/games'
const CODE_ATTEMPTS = 5

const isPermissionDenied = (err) => /permission/i.test(`${err?.code ?? ''} ${err?.message ?? ''}`)

// ---- Banco de preguntas (no vence) ----

function defaultBankNode() {
  const { challenges, tiebreaker } = buildDefaultBank(DEFAULT_CHALLENGES, DEFAULT_TIEBREAKER)
  const now = serverTimestamp()
  return {
    seededAt: now,
    challenges: Object.fromEntries(
      Object.entries(challenges).map(([id, c]) => [id, { ...c, updatedAt: now }]),
    ),
    tiebreaker: { ...tiebreaker, updatedAt: now },
  }
}

// Siembra el banco con las preguntas originales si nunca se sembró. Es una transacción
// sobre TODO el nodo (pesa pocos KB): si dos pestañas lo intentan a la vez, siembra una sola
// y no queda nunca un banco a medias. Si ya tiene preguntas, no lo toca.
export async function ensureBankSeeded() {
  const result = await runTransaction(ref(db, BANK), (current) => {
    if (current?.seededAt != null || current?.challenges) return undefined // abortar: no hay nada que hacer
    return defaultBankNode()
  })
  return result.committed
}

// Escucha el banco. cb({ challenges: [...ordenadas], tiebreaker, seeded }). Devuelve unsubscribe.
export function listenBank(cb, onError) {
  return onValue(
    ref(db, BANK),
    (snap) => {
      const val = snap.val() ?? {}
      cb({
        challenges: sortChallenges(val.challenges),
        tiebreaker: val.tiebreaker ?? null,
        seeded: val.seededAt != null,
      })
    },
    onError,
  )
}

// Crea (id = null) o actualiza una pregunta. Al crear hace falta `order` (nextOrder de la lista).
// Se usa `update` para no pisar `order` al editar. Devuelve el id.
export async function saveChallenge(id, data, { order } = {}) {
  const fields = { ...toBankChallenge(data), updatedAt: serverTimestamp() }
  if (id) {
    await update(ref(db, `${BANK}/challenges/${id}`), fields)
    return id
  }
  const newRef = push(ref(db, `${BANK}/challenges`))
  await set(newRef, { ...fields, order })
  return newRef.key
}

export const deleteChallenge = (id) => remove(ref(db, `${BANK}/challenges/${id}`))

// "Subir" / "Bajar": un solo update multipath que toca solo los `order` de las dos preguntas.
export async function moveChallenge(list, id, direction) {
  const updates = swapOrder(list, id, direction)
  if (!updates) return false
  await update(ref(db, `${BANK}/challenges`), updates)
  return true
}

export const saveTiebreaker = (data) =>
  set(ref(db, `${BANK}/tiebreaker`), { ...toBankChallenge(data), updatedAt: serverTimestamp() })

// "Restaurar preguntas originales": reemplaza todo el banco (después de confirmar).
export const restoreDefaultBank = () => set(ref(db, BANK), defaultBankNode())

// ---- Partidas (vencen a los CONFIG.gameTtlDays días; ver database.rules.json) ----

// Crea una partida y devuelve su código. El código se reserva con una transacción sobre
// escape/index/{código}: si ya existe (aunque esté vencida y sin limpiar), se prueba otro.
// `createdAt` siempre es serverTimestamp(): las reglas exigen que sea igual a `now`.
export async function createGame(name, random = Math.random) {
  const cleanName = cleanGameName(name)
  for (let i = 0; i < CODE_ATTEMPTS; i++) {
    const code = generateCode(random)
    const reserved = await runTransaction(ref(db, `${INDEX}/${code}`), (current) =>
      current ? undefined : { name: cleanName, createdAt: serverTimestamp(), status: 'lobby' },
    )
    if (!reserved.committed) continue
    try {
      await set(ref(db, `${GAMES}/${code}`), {
        meta: { name: cleanName, createdAt: serverTimestamp() },
        config: { teamCount: CONFIG.teams.default },
      })
      return code
    } catch (err) {
      // No dejar un índice huérfano. Si quedaba una partida vencida sin limpiar con ese
      // código, las reglas rechazan la escritura: se prueba con otro código.
      await remove(ref(db, `${INDEX}/${code}`)).catch(() => {})
      if (!isPermissionDenied(err)) throw err
    }
  }
  throw new Error(`No se pudo reservar un código libre en ${CODE_ATTEMPTS} intentos`)
}

// Escucha escape/index (siempre legible). cb(índice). Devuelve unsubscribe.
export const listGames = (cb, onError) =>
  onValue(ref(db, INDEX), (snap) => cb(snap.val() ?? {}), onError)

const deletePaths = (codes) =>
  Object.fromEntries(codes.flatMap((c) => [[`index/${c}`, null], [`games/${c}`, null]]))

// Borra en un solo update todas las partidas vencidas. Devuelve los códigos borrados.
export async function sweepExpiredGames(now) {
  const snap = await get(ref(db, INDEX))
  const codes = expiredCodes(snap.val(), now)
  if (codes.length > 0) await update(ref(db, 'escape'), deletePaths(codes))
  return codes
}

export const deleteGame = (code) => update(ref(db, 'escape'), deletePaths([code]))

// Escucha una partida. cb(datos | null): null = no existe. Una partida vencida o
// inexistente llega como error PERMISSION_DENIED (onError). Devuelve unsubscribe.
export const listenGame = (code, cb, onError) =>
  onValue(ref(db, `${GAMES}/${code}`), (snap) => cb(snap.exists() ? snap.val() : null), onError)

// ¿Existe una partida vigente con ese código? (para el campo "Código de partida")
export async function gameExists(code) {
  try {
    return (await get(ref(db, `${GAMES}/${code}`))).exists()
  } catch (err) {
    if (isPermissionDenied(err)) return false
    throw err
  }
}
