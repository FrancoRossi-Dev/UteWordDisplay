// Banco de preguntas: funciones PURAS (sin Firebase). escapeDb.js las usa para leer y
// escribir escape/bank, y el editor para mostrar la lista (02-diseno-tecnico §4.4 y §4.5).
import { CONFIG, validateChallenge } from './content.js'

const KEYS = CONFIG.editor.optionKeys
const ORDER_LAST = Number.POSITIVE_INFINITY

// Nodo escape/bank/challenges ({ id: pregunta }) → lista ordenada por `order`, con su id.
// A igual `order` (dos altas simultáneas) desempata el id; sin `order`, al final.
export function sortChallenges(node) {
  return Object.entries(node ?? {})
    .map(([id, c]) => ({ ...c, id }))
    .sort((a, b) => (a.order ?? ORDER_LAST) - (b.order ?? ORDER_LAST) || (a.id < b.id ? -1 : 1))
}

// `order` para una pregunta nueva: queda al final.
export function nextOrder(list) {
  const orders = list.map((c) => c.order).filter((o) => typeof o === 'number')
  return orders.length ? Math.max(...orders) + 1 : 0
}

// "Subir" / "Bajar": intercambia el `order` con la vecina. Devuelve las rutas a escribir
// (relativas a escape/bank/challenges) para un único update multipath, o null si no hay
// vecina. Si las dos tienen el mismo `order`, alcanza con mover una sola.
export function swapOrder(list, id, direction) {
  const i = list.findIndex((c) => c.id === id)
  const j = direction === 'arriba' ? i - 1 : i + 1
  if (i < 0 || j < 0 || j >= list.length) return null
  const current = list[i]
  const neighbor = list[j]
  if (current.order === neighbor.order) {
    const delta = direction === 'arriba' ? -0.5 : 0.5
    return { [`${current.id}/order`]: neighbor.order + delta }
  }
  return { [`${current.id}/order`]: neighbor.order, [`${neighbor.id}/order`]: current.order }
}

const clean = (v) => (typeof v === 'string' ? v.trim() : '')

// Formulario → lo que se guarda en el banco (sin id, order ni updatedAt).
export function toBankChallenge(data) {
  const correct = Array.isArray(data.correct) ? data.correct : []
  return {
    scenario: clean(data.scenario) || null,
    question: clean(data.question),
    options: Object.fromEntries(KEYS.map((k) => [k, clean(data.options?.[k])])),
    correct: KEYS.filter((k) => correct.includes(k)),
    officialArgument: clean(data.officialArgument) || null,
  }
}

// Pregunta del banco → copia local editable del formulario (no comparte referencias).
export function toFormChallenge(c) {
  return {
    scenario: c.scenario ?? '',
    question: c.question ?? '',
    options: Object.fromEntries(KEYS.map((k) => [k, c.options?.[k] ?? ''])),
    correct: Array.isArray(c.correct) ? [...c.correct] : [],
    officialArgument: c.officialArgument ?? '',
  }
}

export const emptyChallenge = () => toFormChallenge({})

// Contenido de escape/bank para sembrar o restaurar. Las preguntas originales conservan
// su id (d1…d7) como clave y el orden del docx. escapeDb.js le suma `seededAt` y `updatedAt`.
export function buildDefaultBank(challenges, tiebreaker) {
  return {
    challenges: Object.fromEntries(
      challenges.map((c, order) => [c.id, { ...toBankChallenge(c), order }]),
    ),
    tiebreaker: toBankChallenge(tiebreaker),
  }
}

// "Iniciar desafío": el banco (escape/bank, tal como se lee) → copia de la partida:
// `challenges` es un array ya ordenado con el id de cada pregunta y sin `order` ni
// `updatedAt` (02 §5). Si el banco está vacío o tiene algo inválido, devuelve
// { error } en español y la partida no se inicia.
export function buildGameCopy(bankNode) {
  const list = sortChallenges(bankNode?.challenges)
  const { minQuestions, maxQuestions } = CONFIG.editor
  if (list.length < minQuestions) {
    return { error: 'El banco no tiene preguntas. Agregá al menos una en «Preguntas».' }
  }
  if (list.length > maxQuestions) {
    return { error: `El banco tiene ${list.length} preguntas y el máximo es ${maxQuestions}. Quitá algunas en «Preguntas».` }
  }
  for (const [i, c] of list.entries()) {
    const { errors } = validateChallenge(c)
    if (errors.length > 0) {
      return { error: `La pregunta ${i + 1} del banco tiene errores (${errors[0]}). Corregila en «Preguntas».` }
    }
  }
  const tiebreaker = bankNode?.tiebreaker
  if (!tiebreaker || validateChallenge(tiebreaker).errors.length > 0) {
    return { error: 'La pregunta de desempate tiene errores. Corregila en «Preguntas».' }
  }
  return {
    challenges: list.map((c) => ({ id: c.id, ...toBankChallenge(c) })),
    tiebreaker: toBankChallenge(tiebreaker),
  }
}

export const canAddChallenge = (count) => count < CONFIG.editor.maxQuestions
export const canRemoveChallenge = (count) => count > CONFIG.editor.minQuestions

export function correctSummary(correct) {
  const list = Array.isArray(correct) ? correct : []
  if (list.length === 0) return 'Sin correcta'
  return `${list.length} ${list.length === 1 ? 'correcta' : 'correctas'} (${list.join(', ')})`
}

export function truncate(text, max) {
  const t = (text ?? '').trim()
  return t.length <= max ? t : `${t.slice(0, max - 1).trimEnd()}…`
}
