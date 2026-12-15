// C5 · Idioma: no puede haber textos visibles en inglés en las vistas del juego.
// Revisa el texto JSX y los atributos aria-label, alt, title y placeholder.
// Excepción: una línea que termina con `// es-ok` o `{/* es-ok */}` (justificarla en el PR).
import { walk, read, isMain, report } from './check-utils.mjs'

export const DIRS = ['src/pages/escape', 'src/components/escape']

export const BANNED = [
  'loading', 'submit', 'save', 'cancel', 'delete', 'edit', 'next', 'back', 'reset',
  'score', 'dashboard', 'timer', 'team', 'question', 'answer', 'error', 'start',
  'settings', 'ok', 'escape room',
]

const bannedRe = new RegExp(`\\b(${BANNED.map((w) => w.replace(' ', '\\s+')).join('|')})\\b`, 'gi')
const EXEMPT = /(\/\/\s*es-ok\b.*|\{\/\*\s*es-ok\b.*\*\/\})\s*$/

// Texto entre etiquetas: >texto<  (sin llaves, para no tomar expresiones JS).
const TEXT_NODE = />([^<>{}]+)</g
// Atributos visibles con literal: alt="…", title='…', placeholder={'…'}, aria-label={`…`}
const ATTR = /\b(aria-label|alt|title|placeholder)\s*=\s*(?:"([^"]*)"|'([^']*)'|\{\s*(['"`])([^'"`]*)\4\s*\})/g

const lineAt = (source, index) => source.slice(0, index).split('\n').length

export function checkSource(source, file = '<entrada>') {
  const lines = source.split('\n')
  const violations = []
  const scan = (text, index, where) => {
    const line = lineAt(source, index)
    if (EXEMPT.test(lines[line - 1])) return
    for (const m of text.matchAll(bannedRe)) {
      violations.push({ file, line, message: `"${m[0]}" en inglés (${where}): «${text.trim()}»` })
    }
  }
  for (const m of source.matchAll(TEXT_NODE)) {
    if (m[1].trim()) scan(m[1], m.index + 1, 'texto')
  }
  for (const m of source.matchAll(ATTR)) {
    scan(m[2] ?? m[3] ?? m[5] ?? '', m.index, m[1])
  }
  return violations
}

export function checkAll() {
  return DIRS.flatMap((dir) => walk(dir, (f) => f.endsWith('.jsx')))
    .flatMap((file) => checkSource(read(file), file))
}

if (isMain(import.meta.url)) report('C5 idioma (check:es)', checkAll())
