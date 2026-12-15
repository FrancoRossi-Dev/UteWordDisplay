// Tests de database.rules.json contra el emulador de Realtime Database.
// Se corren con `npm run test:rules` (necesita Java). No usan el proyecto real.
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing'

const DIA = 24 * 60 * 60 * 1000
const SV = { '.sv': 'timestamp' } // serverTimestamp() en el formato que viaja al servidor
const hace = (dias) => Date.now() - dias * DIA

let env
let db // cliente sin autenticación, como la app

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-escape',
    database: { rules: readFileSync(new URL('../../database.rules.json', import.meta.url), 'utf8') },
  })
  db = env.unauthenticatedContext().database()
})
afterAll(() => env?.cleanup())
beforeEach(() => env.clearDatabase())

const sembrar = (datos) => env.withSecurityRulesDisabled((ctx) => ctx.database().ref().set(datos))
const partida = (createdAt) => ({ meta: { name: 'Prueba', createdAt }, config: { teamCount: 3 } })
const indice = (createdAt) => ({ name: 'Prueba', createdAt, status: 'lobby' })

describe('escape/games', () => {
  it('partida de hace 8 días: no se lee ni se escribe, pero se borra', async () => {
    await sembrar({ escape: { games: { VJ8D: partida(hace(8)) } } })
    await assertFails(db.ref('escape/games/VJ8D').once('value'))
    await assertFails(db.ref('escape/games/VJ8D/config').once('value'))
    await assertFails(db.ref('escape/games/VJ8D/config/teamCount').set(4))
    await assertSucceeds(db.ref('escape/games/VJ8D').remove())
  })

  it('partida de hace 1 día: se lee, se escribe y se borra', async () => {
    await sembrar({ escape: { games: { NW1D: partida(hace(1)) } } })
    await assertSucceeds(db.ref('escape/games/NW1D').once('value'))
    await assertSucceeds(db.ref('escape/games/NW1D/config/teamCount').set(4))
    await assertSucceeds(db.ref('escape/games/NW1D/teams/team1').set({ deviceId: 'x', online: true }))
    await assertSucceeds(db.ref('escape/games/NW1D').remove())
  })

  it('vence justo a los 7 días', async () => {
    await sembrar({ escape: { games: { CS7D: partida(hace(7) + 60_000), PS7D: partida(hace(7) - 60_000) } } })
    await assertSucceeds(db.ref('escape/games/CS7D').once('value'))
    await assertFails(db.ref('escape/games/PS7D').once('value'))
  })

  it('crear exige el createdAt del servidor', async () => {
    await assertSucceeds(db.ref('escape/games/BCDF').set(partida(SV)))
    await assertFails(db.ref('escape/games/GHJK').set(partida(Date.now() + DIA)))
    await assertFails(db.ref('escape/games/MNPQ').set(partida(Date.now() - 1000)))
    await assertFails(db.ref('escape/games/RSTV').set({ config: { teamCount: 3 } }))
  })

  it('no se puede cambiar el createdAt de una partida vigente (no se extiende la vida)', async () => {
    await sembrar({ escape: { games: { NW1D: partida(hace(1)) } } })
    await assertFails(db.ref('escape/games/NW1D/meta/createdAt').set(Date.now() + 30 * DIA))
    await assertFails(db.ref('escape/games/NW1D/meta/createdAt').set(SV))
    await assertFails(db.ref('escape/games/NW1D/meta').remove())
  })

  it('una partida que no existe no se puede leer (→ "no disponible")', async () => {
    await assertFails(db.ref('escape/games/ZZZZ').once('value'))
  })

  it('la limpieza borra índice y partida vencidos en un solo update', async () => {
    await sembrar({ escape: { index: { VJ8D: indice(hace(8)) }, games: { VJ8D: partida(hace(8)) } } })
    await assertSucceeds(db.ref('escape').update({ 'index/VJ8D': null, 'games/VJ8D': null }))
  })

  it('reiniciar (multipath a null) conserva meta y config', async () => {
    await sembrar({ escape: { games: { NW1D: { ...partida(hace(1)), teams: { team1: { deviceId: 'x' } } } } } })
    await assertSucceeds(db.ref('escape/games/NW1D').update({ teams: null, session: null, progress: null }))
  })
})

describe('escape/index', () => {
  it('se lee siempre, aunque tenga partidas vencidas', async () => {
    await sembrar({ escape: { index: { VJ8D: indice(hace(8)), NW1D: indice(hace(1)) } } })
    await assertSucceeds(db.ref('escape/index').once('value'))
  })

  it('crear exige el createdAt del servidor', async () => {
    await assertSucceeds(db.ref('escape/index/BCDF').set(indice(SV)))
    await assertFails(db.ref('escape/index/GHJK').set(indice(Date.now() + DIA)))
  })

  it('el estado se actualiza mientras está vigente, sin tocar createdAt', async () => {
    await sembrar({ escape: { index: { NW1D: indice(hace(1)), VJ8D: indice(hace(8)) } } })
    await assertSucceeds(db.ref('escape/index/NW1D/status').set('playing'))
    await assertFails(db.ref('escape/index/NW1D/createdAt').set(Date.now() + 30 * DIA))
    await assertFails(db.ref('escape/index/VJ8D/status').set('playing'))
  })

  it('borrar siempre está permitido', async () => {
    await sembrar({ escape: { index: { VJ8D: indice(hace(8)) } } })
    await assertSucceeds(db.ref('escape/index/VJ8D').remove())
  })

  it('no se puede escribir el índice entero de una vez', async () => {
    await assertFails(db.ref('escape/index').set({ BCDF: indice(SV) }))
  })
})

describe('el resto de la base', () => {
  it('words y feedback siguen abiertos (/emocion y /opinion)', async () => {
    await assertSucceeds(db.ref('words/history').push({ emotionId: 'x', ts: 1 }))
    await assertSucceeds(db.ref('words/history').once('value'))
    await assertSucceeds(db.ref('feedback/responses/a').set({ score: 5, comment: '', ts: 1 }))
    await assertSucceeds(db.ref('feedback').once('value'))
  })

  it('el banco de preguntas se lee y se escribe', async () => {
    await assertSucceeds(db.ref('escape/bank/challenges/x').set({ question: '¿?' }))
    await assertSucceeds(db.ref('escape/bank').once('value'))
  })

  it('cualquier otra ruta está cerrada', async () => {
    await assertFails(db.ref('otra').set(1))
    await assertFails(db.ref('otra').once('value'))
    await assertFails(db.ref('escape/otra').set(1))
    await assertFails(db.ref('escape/games').once('value'))
    await assertFails(db.ref().once('value'))
  })
})
