// Utilidades compartidas por los scripts de control (C5–C7).
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = fileURLToPath(new URL('..', import.meta.url))

// Ruta relativa a la raíz, siempre con "/".
export const rel = (abs) => relative(ROOT, abs).split(sep).join('/')

// Lista recursiva de archivos bajo `dir` (relativo a la raíz) que cumplen `filter`.
export function walk(dir, filter = () => true) {
  const abs = join(ROOT, dir)
  if (!existsSync(abs)) return []
  const out = []
  for (const name of readdirSync(abs)) {
    const full = join(abs, name)
    if (statSync(full).isDirectory()) out.push(...walk(rel(full), filter))
    else if (filter(full)) out.push(rel(full))
  }
  return out
}

export const read = (relPath) => readFileSync(join(ROOT, relPath), 'utf8')

// ¿Se está ejecutando este módulo como script (y no importado por un test)?
export const isMain = (metaUrl) =>
  process.argv[1] && fileURLToPath(metaUrl) === process.argv[1]

export function report(name, violations) {
  if (violations.length === 0) {
    console.log(`✔ ${name}: sin problemas`)
    return
  }
  console.error(`✘ ${name}: ${violations.length} problema(s)`)
  for (const v of violations) console.error(`  ${v.file}${v.line ? `:${v.line}` : ''}  ${v.message}`)
  process.exitCode = 1
}
