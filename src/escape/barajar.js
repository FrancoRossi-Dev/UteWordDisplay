// Barajado de opciones y de piezas de la sala final: funciones PURAS (sin Firebase, sin
// React). El azar llega como parámetro (`rng`, una función que devuelve [0, 1)) para poder
// testearlo; escapeDb usa Math.random al iniciar la partida.
//
// Idea: en la base todo se guarda con las letras ORIGINALES de cada opción (intentos,
// correctas, puntajes no cambian). Lo único que se baraja es cómo se MUESTRA: un orden por
// equipo y por pregunta, guardado una vez al iniciar en `shuffle`, así una recarga no lo
// cambia. Un orden es un texto como "CABD": en el lugar A se muestra la opción original C,
// en el B la A, etc. Una partida sin `shuffle` (anterior a esto) se ve en el orden original.
import { CONFIG, ITEMS, itemForTeam } from './content.js'

export const OPTION_KEYS = CONFIG.editor.optionKeys
const IDENTIDAD = OPTION_KEYS.join('')

// Clave del desempate dentro del orden de cada equipo (los ids de preguntas son de Firebase).
export const TIEBREAK_KEY = 'desempate'

// Opciones que dependen de su lugar ("Todas las anteriores", "Ninguna de las anteriores",
// "Ambas"): no se mueven, así siguen teniendo sentido.
const DEPENDE_DEL_LUGAR = /\banteriores\b|\bambas\b|\btodas las opciones\b/i

export function pinnedKeys(options) {
  return OPTION_KEYS.filter((k) => DEPENDE_DEL_LUGAR.test(String(options?.[k] ?? '')))
}

// Permutación de `keys` con Fisher–Yates; las de `pinned` quedan en su posición.
export function shuffleKeys(keys, rng, pinned = []) {
  const libres = keys.filter((k) => !pinned.includes(k))
  for (let i = libres.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[libres[i], libres[j]] = [libres[j], libres[i]]
  }
  return keys.map((k) => (pinned.includes(k) ? k : libres.shift()))
}

// ¿Es un orden válido? (una permutación exacta de las letras)
export const isValidOrder = (order) =>
  typeof order === 'string' && order.length === OPTION_KEYS.length && [...order].sort().join('') === IDENTIDAD

const ordenDe = (options, rng) => shuffleKeys(OPTION_KEYS, rng, pinnedKeys(options)).join('')

// Todo lo que se sortea al iniciar una partida.
// - questions[teamId][challengeId | "desempate"]: orden de las opciones para ese equipo.
// - items[teamId]: id de la categoría cuya pieza recibe el equipo (una por equipo).
// - itemOptions[itemId]: orden de las cuatro opciones de esa categoría (igual para todos).
export function buildShuffle({ challenges, tiebreaker, teamIds, items }, rng) {
  const questions = {}
  for (const teamId of teamIds) {
    questions[teamId] = {}
    for (const c of challenges) questions[teamId][c.id] = ordenDe(c.options, rng)
    if (tiebreaker) questions[teamId][TIEBREAK_KEY] = ordenDe(tiebreaker.options, rng)
  }
  const piezas = shuffleKeys(
    items.map((i) => i.id),
    rng,
  )
  const asignacion = Object.fromEntries(teamIds.map((t, i) => [t, piezas[i]]))
  const itemOptions = Object.fromEntries(items.map((i) => [i.id, ordenDe(null, rng)]))
  return { questions, items: asignacion, itemOptions }
}

// Orden de las opciones de una pregunta para un equipo (el original si no hay o no es válido).
export function questionOrder(game, teamId, challengeId) {
  const order = game?.shuffle?.questions?.[teamId]?.[challengeId]
  return isValidOrder(order) ? order : IDENTIDAD
}

// Orden de las opciones de una categoría de la sala final.
export function itemOptionOrder(game, itemId) {
  const order = game?.shuffle?.itemOptions?.[itemId]
  return isValidOrder(order) ? order : IDENTIDAD
}

// Opciones en el orden en que se muestran: [{ letra: "A", key: "C" }, …].
// `letra` es la que ve el equipo; `key`, la original (la que se guarda).
export function displayOptions(order) {
  const o = isValidOrder(order) ? order : IDENTIDAD
  return OPTION_KEYS.map((letra, i) => ({ letra, key: o[i] }))
}

// Letra con la que el equipo ve una opción original. "C" con "CABD" → "A".
export function displayLetter(order, key) {
  const o = isValidOrder(order) ? order : IDENTIDAD
  const i = o.indexOf(key)
  return i < 0 ? key : OPTION_KEYS[i]
}

// Pieza que recibe un equipo: { item, option } con la respuesta correcta de su categoría.
// Con barajado, la categoría sorteada; sin él (o si no es válida), la de siempre (team k → k).
export function assignedItem(game, teamId) {
  const item = ITEMS.find((i) => i.id === game?.shuffle?.items?.[teamId])
  return item ? { item, option: item.options[item.correct] } : itemForTeam(teamId)
}

// Número de equipo que recibe cada categoría: { itemId: teamNumber } (para la referencia).
export function itemReceivers(game, teamIds) {
  return Object.fromEntries(teamIds.map((t, i) => [assignedItem(game, t).item.id, i + 1]))
}
