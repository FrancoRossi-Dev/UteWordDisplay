// Acceso a Firebase de la sala "Desafío: Comunicación Efectiva".
// Usa la misma conexión que el resto de la app (`db` de src/firebase.js).
// Las vistas nunca importan firebase/database: pasan por acá (control C7).
import {
  ref,
  onValue,
  runTransaction,
  update,
  set,
  remove,
  push,
  serverTimestamp,
} from 'firebase/database'
import { db } from '../firebase'
import { DEFAULT_CHALLENGES, DEFAULT_TIEBREAKER } from './content.js'
import { buildDefaultBank, sortChallenges, swapOrder, toBankChallenge } from './bank.js'

const BANK = 'escape/bank'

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
