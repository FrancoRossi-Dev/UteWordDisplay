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
  child,
  onDisconnect,
  serverTimestamp,
} from 'firebase/database'
import { db } from '../firebase'
import { CONFIG, DEFAULT_CHALLENGES, DEFAULT_TIEBREAKER, itemsForGame, teamIds } from './content.js'
import { buildDefaultBank, buildGameCopy, sortChallenges, swapOrder, toBankChallenge } from './bank.js'
import { canSetTeamCount, cleanTeamName, compactTeams, teamCountOf } from './teams.js'
import { buildShuffle } from './barajar.js'
import { resolveSettings } from './ajustes.js'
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
    // Conserva los ajustes si se guardaron antes de sembrar.
    return { ...(current ?? {}), ...defaultBankNode() }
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

// "Restaurar preguntas originales": reemplaza las preguntas y el desempate (después de
// confirmar). Los ajustes de tiempos y puntos no se tocan.
export const restoreDefaultBank = () => {
  const { seededAt, challenges, tiebreaker } = defaultBankNode()
  return update(ref(db, BANK), { seededAt, challenges, tiebreaker })
}

// ---- Ajustes de tiempos y puntos (escape/bank/settings; ver ajustes.js) ----
// Viven dentro de `bank` porque es contenido del taller, no vence, y las reglas
// publicadas ya lo permiten.

const SETTINGS = `${BANK}/settings`

// cb(ajustes guardados | null). Devuelve unsubscribe.
export const listenSettings = (cb, onError) => onValue(ref(db, SETTINGS), (snap) => cb(snap.val()), onError)

export const saveSettings = (settings) => set(ref(db, SETTINGS), { ...settings, updatedAt: serverTimestamp() })

// "Restaurar valores originales": sin ajustes guardados se usan los de CONFIG.
export const resetSettings = () => remove(ref(db, SETTINGS))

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

// ---- Antesala: equipos (solo mientras la partida está en espera) ----

// Error con un mensaje en español para mostrar tal cual (validaciones, no fallas de red).
export class EscapeUserError extends Error {}

const NOT_LOBBY = 'La partida ya comenzó: la configuración está bloqueada.'

async function assertLobby(code) {
  const status = (await get(ref(db, `${GAMES}/${code}/session/status`))).val()
  if (status != null && status !== 'lobby') throw new EscapeUserError(NOT_LOBBY)
}

// Cambia la cantidad de equipos. No deja quitar un equipo con representante (canSetTeamCount).
export async function setTeamCount(code, n) {
  await assertLobby(code)
  const [teams, config] = await Promise.all([
    get(ref(db, `${GAMES}/${code}/teams`)),
    get(ref(db, `${GAMES}/${code}/config`)),
  ])
  const check = canSetTeamCount(n, teams.val(), config.val())
  if (!check.ok) throw new EscapeUserError(check.error)
  await set(ref(db, `${GAMES}/${code}/config/teamCount`), n)
}

// Nombre propio de un equipo. Vacío → se borra y vuelve a "Equipo N".
export async function setTeamName(code, teamId, name) {
  await assertLobby(code)
  await set(ref(db, `${GAMES}/${code}/config/teamNames/${teamId}`), cleanTeamName(name))
}

// "Quitar equipos sin representante" (compactTeams): baja la cantidad a los equipos con
// celular y los renumera sin huecos. Transacción sobre la partida (como startGame): si un
// celular toma un equipo justo en ese momento, se recalcula con el dato nuevo.
export async function removeTeamsWithoutRepresentative(code) {
  let problema = null
  const result = await runTransaction(ref(db, `${GAMES}/${code}`), (game) => {
    if (game === null) return game // sin caché: que el servidor reintente con el dato real
    problema = null
    if (game.session?.status != null && game.session.status !== 'lobby') {
      problema = NOT_LOBBY
      return undefined
    }
    const r = compactTeams(game.config, game.teams)
    if (r.error) {
      problema = r.error
      return undefined
    }
    return { ...game, config: { ...(game.config ?? {}), teamCount: r.teamCount, teamNames: r.teamNames }, teams: r.teams }
  })
  if (problema) throw new EscapeUserError(problema)
  if (!result.committed) throw new Error(`No se pudieron quitar los equipos de la partida ${code}`)
}

// "Desconectar": libera el equipo. Su celular vuelve a "elegir equipo".
export const releaseTeam = (code, teamId) => remove(ref(db, `${GAMES}/${code}/teams/${teamId}`))

// El celular toma un equipo. `currentIndex` arranca en 0 solo si el equipo no tenía avance
// (si otro celular lo tenía, "Continuar en este celular" sigue desde el mismo punto).
// Transacción: si dos celulares eligen el mismo equipo a la vez, queda uno solo.
export async function claimTeam(code, teamId, deviceId) {
  const result = await runTransaction(ref(db, `${GAMES}/${code}/teams/${teamId}`), (current) => ({
    ...(current ?? {}),
    deviceId,
    online: true,
    currentIndex: current?.currentIndex ?? 0,
  }))
  return result.snapshot.val()?.deviceId === deviceId
}

// Presencia ("Conectado") mientras este celular es el representante del equipo (02 §4.6).
// Al conectarse registra onDisconnect → online:false y marca online:true. Si algo lo pone
// en false mientras sigue conectado (por ejemplo, el onDisconnect atrasado de otro celular),
// lo vuelve a marcar. La limpieza cancela el onDisconnect: un celular que deja de ser el
// representante no debe tocar el estado del que lo reemplazó.
export function watchPresence(code, teamId, deviceId) {
  const teamRef = ref(db, `${GAMES}/${code}/teams/${teamId}`)
  const onlineRef = child(teamRef, 'online')
  let connected = false
  let team = null
  const log = (err) => console.error('No se pudo actualizar la presencia', err)
  const mark = () => {
    if (connected && team?.deviceId === deviceId && team.online !== true) set(onlineRef, true).catch(log)
  }
  const offConnected = onValue(ref(db, '.info/connected'), (snap) => {
    connected = snap.val() === true
    if (!connected) return
    onDisconnect(onlineRef)
      .set(false)
      .then(mark)
      .catch(log)
  })
  const offTeam = onValue(
    teamRef,
    (snap) => {
      team = snap.val()
      mark()
    },
    log,
  )
  return () => {
    offConnected()
    offTeam()
    onDisconnect(onlineRef).cancel().catch(() => {})
  }
}

// "Iniciar desafío" (HU-16 CA1): copia el banco a la partida (una lectura, `get`) y pasa a
// "playing" en una sola transacción sobre la partida, así dos pestañas no pueden iniciarla
// dos veces ni copiar dos bancos distintos. Banco vacío o inválido → EscapeUserError.
export async function startGame(code) {
  const bank = (await get(ref(db, BANK))).val()
  const copy = buildGameCopy(bank)
  if (copy.error) throw new EscapeUserError(copy.error)
  // Los tiempos y puntos también se copian: cambiarlos después no afecta a esta partida.
  const settings = resolveSettings(bank?.settings)
  // Los equipos de la partida no cambian después de iniciar: se sortea ahora el orden de las
  // opciones de cada equipo y qué pieza de la sala final recibe cada uno (barajar.js).
  const sortear = (config) => {
    const n = teamCountOf(config)
    return buildShuffle(
      { challenges: copy.challenges, tiebreaker: copy.tiebreaker, teamIds: teamIds(n), items: itemsForGame(n) },
      Math.random,
    )
  }
  let notLobby = false
  const result = await runTransaction(ref(db, `${GAMES}/${code}`), (game) => {
    // Sin caché local la primera llamada llega con null: devolverlo tal cual hace que el
    // servidor rechace por diferencia y reintente con los datos reales.
    if (game === null) return game
    notLobby = game.session?.status != null && game.session.status !== 'lobby'
    if (notLobby) return undefined
    return {
      ...game,
      challenges: copy.challenges,
      tiebreaker: copy.tiebreaker,
      settings,
      shuffle: sortear(game.config),
      session: { ...(game.session ?? {}), status: 'playing', startedAt: serverTimestamp() },
    }
  })
  if (notLobby) throw new EscapeUserError(NOT_LOBBY)
  if (!result.committed || !result.snapshot.exists()) {
    throw new Error(`No se pudo iniciar la partida ${code}`)
  }
  await update(ref(db, `${INDEX}/${code}`), { status: 'playing' })
}

// ---- Cuestionario (lo escribe SOLO el celular del equipo, en progress/{teamId}) ----
// Todas son idempotentes: recargar, un doble toque o una reconexión no duplican nada.

const progressRef = (code, teamId, challengeId, path = '') =>
  ref(db, `${GAMES}/${code}/progress/${teamId}/${challengeId}${path ? `/${path}` : ''}`)

// Escribe un valor con la hora del servidor solo si todavía no existe.
const writeOnce = (r) => runTransaction(r, (current) => (current == null ? serverTimestamp() : undefined))

// Inicio de la etapa de respuesta: se marca una sola vez, al mostrar la pregunta.
export const markShown = (code, teamId, challengeId) => writeOnce(progressRef(code, teamId, challengeId, 'shownAt'))

// Un intento. La clave es la opción (attempts/{A..D}), no un push: un doble toque, o el
// mismo intento enviado dos veces, deja un solo registro. Si es correcto, marca el
// inicio de la etapa de argumento (una sola vez).
export async function submitAttempt(code, teamId, challengeId, option, correct) {
  await runTransaction(progressRef(code, teamId, challengeId, `attempts/${option}`), (current) =>
    current == null ? { option, correct, ts: serverTimestamp() } : undefined,
  )
  if (correct) await writeOnce(progressRef(code, teamId, challengeId, 'correctAt'))
}

// Argumento: se envía una sola vez y no se edita (HU-3 CA3). Devuelve si quedó guardado
// este (false = ya había uno).
export async function submitArgument(code, teamId, challengeId, text) {
  const result = await runTransaction(progressRef(code, teamId, challengeId), (current) => {
    if (current?.argument != null) return undefined
    return { ...(current ?? {}), argument: text.trim(), argumentAt: serverTimestamp() }
  })
  return result.committed
}

// Pasar a la pregunta siguiente (o a la sala final). Nunca retrocede (HU-2 CA4).
export const advance = (code, teamId, nextIndex) =>
  runTransaction(ref(db, `${GAMES}/${code}/teams/${teamId}/currentIndex`), (current) =>
    (current ?? 0) < nextIndex ? nextIndex : undefined,
  )

// ---- Sala final (lo escribe SOLO el celular del equipo: finalRoom/{teamId} y su finishedAt) ----

// Escapar: la hora de salida del servidor, una sola vez (ordena los puestos, escapeOrder).
export const markEscaped = (code, teamId) => writeOnce(ref(db, `${GAMES}/${code}/teams/${teamId}/finishedAt`))

// Una elección en la sala final (choiceFor). La clave es categoría + opción, no un push
// (igual que los intentos de las preguntas): un doble toque deja un solo registro y no
// resta dos veces. Si es correcta y es la última categoría, el equipo escapa.
export async function submitItemChoice(code, teamId, { itemId, option, correct, last }) {
  await runTransaction(ref(db, `${GAMES}/${code}/finalRoom/${teamId}/attempts/${itemId}-${option}`), (current) =>
    current == null ? { itemId, option, correct, ts: serverTimestamp() } : undefined,
  )
  if (correct && last) await markEscaped(code, teamId)
}

// ---- Evaluación (lo escribe SOLO el facilitador, en reviews/ y adjustments/) ----

// Evaluación de una pregunta de un equipo: { argumentOk: true | false | null } y/o
// { timeoutWaived: boolean }. Se puede cambiar cuantas veces haga falta (HU-5 CA3, CA4).
export const setReview = (code, teamId, challengeId, partial) =>
  update(ref(db, `${GAMES}/${code}/reviews/${teamId}/${challengeId}`), partial)

// "Ajustar puntos": suma o resta con un motivo (validateAdjustment antes).
export const addAdjustment = (code, teamId, points, reason) =>
  push(ref(db, `${GAMES}/${code}/adjustments/${teamId}`), { points, reason, ts: serverTimestamp() })

// ---- Cierre: control de la sesión (lo escribe SOLO el facilitador, salvo las respuestas
// del desempate, que escribe cada celular en tiebreakAnswers/{teamId}) ----

const sessionRef = (code, path = '') => ref(db, `${GAMES}/${code}/session${path ? `/${path}` : ''}`)

// "Finalizar desafío": la partida pasa a "finished" y los puntajes se congelan en `endedAt`
// (scoringNow). Solo desde "playing"; el estado se copia al índice.
export async function endGame(code) {
  let committed = false
  await runTransaction(sessionRef(code), (session) => {
    if (session === null) return session // sin caché: que el servidor reintente con el dato real
    if (session.status !== 'playing') return undefined
    committed = true
    return { ...session, status: 'finished', endedAt: serverTimestamp() }
  })
  if (!committed) throw new EscapeUserError('La partida no está en juego.')
  await update(ref(db, `${INDEX}/${code}`), { status: 'finished' })
}

// "Mostrar podio en la presentación" / "Ocultar podio".
export const setShowPodium = (code, show) => set(sessionRef(code, 'showPodium'), show === true)

// "Lanzar desempate" entre los equipos empatados (tiebreakState). Borra respuestas viejas.
export const launchTiebreak = (code, teamIds) =>
  update(ref(db, `${GAMES}/${code}`), {
    'session/tiebreak': { active: true, teamIds, winnerId: null, launchedAt: serverTimestamp() },
    tiebreakAnswers: null,
  })

// Respuesta de un equipo al desempate: un solo intento (transacción; un doble toque o
// una recarga no la cambian).
export async function submitTiebreak(code, teamId, option, correct) {
  const result = await runTransaction(ref(db, `${GAMES}/${code}/tiebreakAnswers/${teamId}`), (current) =>
    current == null ? { option, correct, ts: serverTimestamp() } : undefined,
  )
  return result.committed
}

// Cierra el desempate con un ganador (el primero que acertó, o el que elija el facilitador
// si nadie acertó). Los celulares vuelven a su pantalla de finalización.
export const setTiebreakWinner = (code, teamId) =>
  update(sessionRef(code, 'tiebreak'), { active: false, winnerId: teamId })

// "Cancelar desempate": lo borra junto con sus respuestas. Los celulares vuelven a su
// pantalla de finalización y el desempate se puede volver a lanzar (por ejemplo, después
// de evaluar los argumentos que faltaban).
export const cancelTiebreak = (code) =>
  update(ref(db, `${GAMES}/${code}`), { 'session/tiebreak': null, tiebreakAnswers: null })

// "Reiniciar partida" (HU-14): vuelve a la antesala. Borra la copia del banco y de los
// ajustes, los equipos conectados, los intentos, argumentos, evaluaciones, ajustes, sala
// final y desempate. Conserva meta (código, nombre, vencimiento original) y config.
export async function resetGame(code) {
  await update(ref(db, `${GAMES}/${code}`), {
    challenges: null,
    tiebreaker: null,
    settings: null,
    session: null,
    teams: null,
    progress: null,
    reviews: null,
    adjustments: null,
    finalRoom: null,
    tiebreakAnswers: null,
    shuffle: null,
  })
  await update(ref(db, `${INDEX}/${code}`), { status: 'lobby' })
}

// ¿Existe una partida vigente con ese código? (para el campo "Código de partida")
export async function gameExists(code) {
  try {
    return (await get(ref(db, `${GAMES}/${code}`))).exists()
  } catch (err) {
    if (isPermissionDenied(err)) return false
    throw err
  }
}
