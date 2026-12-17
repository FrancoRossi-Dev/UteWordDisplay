// C7 · Reglas de arquitectura (04-plan-desarrollo §3.4).
// Excepción: una línea que termina con `// arch-ok` (con una justificación al lado).
import { walk, read, isMain, report } from './check-utils.mjs'

const EXEMPT = /(\/\/\s*arch-ok\b.*|\{\/\*\s*arch-ok\b.*\*\/\})\s*$/
const isTest = (p) => /\.test\.(js|jsx|mjs)$/.test(p)
const inGame = (p) => /^src\/(escape|pages\/escape|components\/escape)\//.test(p)

export const RULES = [
  {
    id: 'date-now',
    message: 'Date.now() prohibido: usar useServerNow o recibir `now` por parámetro',
    applies: (p) => inGame(p) && !p.endsWith('/useServerNow.js'),
    test: (line) => /\bDate\.now\s*\(/.test(line),
  },
  {
    id: 'default-content',
    message: 'DEFAULT_CHALLENGES/DEFAULT_TIEBREAKER solo en content.js, escapeDb.js y tests: las vistas leen el banco o la copia de la partida',
    applies: (p) =>
      p.startsWith('src/') && !isTest(p) &&
      !['src/escape/content.js', 'src/escape/escapeDb.js'].includes(p),
    test: (line) => /\bDEFAULT_(CHALLENGES|TIEBREAKER)\b/.test(line),
  },
  {
    id: 'firebase-import',
    message: 'firebase/database solo desde escapeDb.js, los hooks de src/escape/ y src/firebase.js',
    applies: (p) =>
      inGame(p) && !isTest(p) &&
      p !== 'src/escape/escapeDb.js' && !/^src\/escape\/use[^/]*\.js$/.test(p),
    test: (line) => /['"]firebase\/database['"]/.test(line),
  },
  {
    id: 'hardcoded-numbers',
    message: 'posible puntaje o tiempo hardcodeado: usar CONFIG.points / CONFIG.time',
    applies: (p) =>
      !isTest(p) && (p === 'src/escape/scoring.js' || p.startsWith('src/components/escape/')),
    test: (line) =>
      (/points/i.test(line) && /(?<![\w.])[-+]?[3-6](?![\w.])/.test(line)) ||
      (/time/i.test(line) && /(?<![\w.])(60|240)(?![\w.])/.test(line)),
  },
]

export function checkSource(source, file) {
  const violations = []
  const rules = RULES.filter((r) => r.applies(file))
  source.split('\n').forEach((line, i) => {
    if (EXEMPT.test(line)) return
    for (const r of rules) {
      if (r.test(line)) violations.push({ file, line: i + 1, message: `[${r.id}] ${r.message}` })
    }
  })
  return violations
}

export function checkAll() {
  return walk('src', (f) => /\.(js|jsx)$/.test(f)).flatMap((file) => checkSource(read(file), file))
}

if (isMain(import.meta.url)) report('C7 arquitectura (check:arch)', checkAll())
