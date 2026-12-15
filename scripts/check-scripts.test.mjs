// Ensayo de los controles C5–C7: cada uno tiene que FALLAR con un caso malo a propósito
// y pasar con uno bueno (criterio de aceptación de F0).
import { describe, it, expect } from 'vitest'
import { checkSource as checkEs } from './check-ui-es.mjs'
import { checkPaths, isAllowed } from './check-scope.mjs'
import { checkSource as checkArch } from './check-arch.mjs'

describe('C5 check-ui-es', () => {
  it('falla con "Loading" en el texto JSX', () => {
    const v = checkEs('const A = () => <p>Loading…</p>\n')
    expect(v).toHaveLength(1)
    expect(v[0].message).toMatch(/loading/i)
  })

  it('falla con inglés en aria-label, alt, title y placeholder', () => {
    const src = [
      '<button aria-label="Submit">x</button>',
      '<img alt="Team logo" />',
      "<div title='Reset'></div>",
      "<input placeholder={'Your answer'} />",
    ].join('\n')
    expect(checkEs(src).map((v) => v.line)).toEqual([1, 2, 3, 4])
  })

  it('detecta "Escape Room" aunque tenga dos palabras', () => {
    expect(checkEs('<h1>Escape Room</h1>')).toHaveLength(1)
  })

  it('pasa con texto en español y con palabras que solo contienen las prohibidas', () => {
    const src = '<p>Cargando… Elegí tu equipo y respondé</p>\n<button aria-label="Enviar argumento">Enviar</button>'
    expect(checkEs(src)).toEqual([])
  })

  it('no mira expresiones ni nombres de variables', () => {
    expect(checkEs('<p>{error}</p>\n<Comp onSubmit={save} />')).toEqual([])
  })

  it('respeta la excepción es-ok', () => {
    expect(checkEs('<p>OK</p> // es-ok: sigla del producto')).toEqual([])
    expect(checkEs('<p>OK</p>{/* es-ok: sigla */}')).toEqual([])
  })
})

describe('C6 check-scope', () => {
  it('falla con un archivo fuera de alcance', () => {
    const v = checkPaths(['src/escape/scoring.js', 'src/firebase.js', 'src/pages/Display.jsx'])
    expect(v.map((x) => x.file)).toEqual(['src/firebase.js', 'src/pages/Display.jsx'])
  })

  it('pasa con los archivos permitidos', () => {
    const ok = [
      'src/escape/content.js', 'src/pages/escape/EscapeJuego.jsx', 'src/components/escape/Temporizador.jsx',
      'src/App.jsx', 'src/pages/Hub.jsx', 'docs/escape-room/PROGRESO.md', 'scripts/check-arch.mjs',
      'database.rules.json', 'firebase.json', '.firebaserc', 'package.json', 'package-lock.json',
      'eslint.config.js', 'vitest.config.js', 'README.md', 'CLAUDE.md', 'AGENTS.md',
    ]
    expect(ok.filter((p) => !isAllowed(p))).toEqual([])
  })

  it('no acepta parecidos', () => {
    expect(isAllowed('vite.config.js')).toBe(false)
    expect(isAllowed('src/escapeX/a.js')).toBe(false)
    expect(isAllowed('docs/otro/a.md')).toBe(false)
  })
})

describe('C7 check-arch', () => {
  it('falla con Date.now() en src/escape/', () => {
    const v = checkArch('const t = Date.now()\n', 'src/escape/x.js')
    expect(v).toHaveLength(1)
    expect(v[0].message).toMatch(/date-now/)
  })

  it('permite Date.now() en useServerNow.js y fuera del juego', () => {
    expect(checkArch('Date.now()', 'src/escape/useServerNow.js')).toEqual([])
    expect(checkArch('Date.now()', 'src/pages/Display.jsx')).toEqual([])
  })

  it('falla si una vista importa DEFAULT_CHALLENGES', () => {
    const src = "import { DEFAULT_CHALLENGES } from '../../escape/content'"
    expect(checkArch(src, 'src/pages/escape/EscapeJuego.jsx')).toHaveLength(1)
    expect(checkArch(src, 'src/escape/escapeDb.js')).toEqual([])
    expect(checkArch(src, 'src/escape/content.test.js')).toEqual([])
  })

  it('falla si una vista importa firebase/database', () => {
    const src = "import { ref } from 'firebase/database'"
    expect(checkArch(src, 'src/pages/escape/EscapeJuego.jsx')).toHaveLength(1)
    expect(checkArch(src, 'src/escape/escapeDb.js')).toEqual([])
    expect(checkArch(src, 'src/escape/usePartida.js')).toEqual([])
  })

  it('detecta puntajes y tiempos hardcodeados en scoring.js y componentes', () => {
    expect(checkArch('total += points - 3', 'src/escape/scoring.js')).toHaveLength(1)
    expect(checkArch('const timeLeft = 60 - s', 'src/components/escape/Temporizador.jsx')).toHaveLength(1)
    expect(checkArch('total += points.wrong', 'src/escape/scoring.js')).toEqual([])
    expect(checkArch('total += points - 3 // arch-ok: ejemplo', 'src/escape/scoring.js')).toEqual([])
  })
})
