// Corre los tests de database.rules.json en el emulador de Realtime Database
// (proyecto "demo-escape": no toca ningún proyecto real) y borra los logs que deja
// el emulador, para que no aparezcan como archivos fuera de alcance (C6).
import { spawnSync } from 'node:child_process'
import { readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './check-utils.mjs'

const result = spawnSync(
  'npx',
  ['firebase', 'emulators:exec', '--only', 'database', '--project', 'demo-escape', '"npx vitest run"'],
  { cwd: ROOT, stdio: 'inherit', shell: true, env: { ...process.env, ESCAPE_REGLAS: '1' } },
)

for (const file of readdirSync(ROOT)) {
  if (/-debug\.log$/.test(file)) rmSync(join(ROOT, file))
}

process.exit(result.status ?? 1)
