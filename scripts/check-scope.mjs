// C6 · Alcance: fuera de la lista permitida no puede haber cambios respecto de `main`.
// Cuenta lo commiteado, lo modificado sin commitear y los archivos nuevos sin seguimiento.
// Los límites por fase (README desde F3, CLAUDE.md/AGENTS.md solo en F9, App.jsx solo
// rutas, Hub.jsx solo la tarjeta) no se pueden ver por nombre: se controlan en la revisión.
import { execSync } from 'node:child_process'
import { ROOT, isMain, report } from './check-utils.mjs'

export const ALLOWED = [
  /^src\/escape\//,
  /^src\/pages\/escape\//,
  /^src\/components\/escape\//,
  /^src\/assets\/escape\//, // imágenes de la sala final (aportadas por el responsable)
  /^src\/App\.jsx$/,
  /^src\/pages\/Hub\.jsx$/,
  /^docs\/escape-room\//,
  /^scripts\//,
  /^database\.rules\.json$/,
  /^firebase\.json$/,
  /^\.firebaserc$/,
  /^package(-lock)?\.json$/,
  /^eslint\.config\.js$/,
  /^vitest\.config\.js$/,
  /^README\.md$/,
  /^CLAUDE\.md$/,
  /^AGENTS\.md$/,
]

export const isAllowed = (path) => ALLOWED.some((re) => re.test(path))

export const checkPaths = (paths) =>
  paths.filter((p) => !isAllowed(p)).map((file) => ({ file, message: 'archivo fuera del alcance permitido' }))

const git = (cmd) => execSync(`git ${cmd}`, { cwd: ROOT, encoding: 'utf8' }).trim()

function baseRef() {
  for (const ref of ['main', 'origin/main']) {
    try {
      return git(`merge-base ${ref} HEAD`)
    } catch {
      // probar con la siguiente referencia
    }
  }
  throw new Error('No se encontró la rama main ni origin/main para comparar.')
}

export function changedFiles() {
  const lines = (s) => s.split('\n').filter(Boolean)
  const changed = lines(git(`diff --name-only ${baseRef()}`))
  const untracked = lines(git('ls-files --others --exclude-standard'))
  return [...new Set([...changed, ...untracked])]
}

if (isMain(import.meta.url)) report('C6 alcance (check:scope)', checkPaths(changedFiles()))
