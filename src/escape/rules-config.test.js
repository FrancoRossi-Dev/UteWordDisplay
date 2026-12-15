import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { ttlMs } from './expiry.js'

const rules = JSON.parse(readFileSync(new URL('../../database.rules.json', import.meta.url), 'utf8'))
const text = JSON.stringify(rules)

describe('database.rules.json', () => {
  it('el vencimiento de las reglas es igual a CONFIG.gameTtlDays', () => {
    const ttls = [...text.matchAll(/\+ (\d+) > now/g)].map((m) => Number(m[1]))
    expect(ttls.length).toBeGreaterThanOrEqual(3) // index (escritura), games (lectura y escritura)
    for (const t of ttls) expect(t).toBe(ttlMs())
  })

  it('conserva el acceso de /emocion y /opinion', () => {
    expect(rules.rules.words).toEqual({ '.read': true, '.write': true })
    expect(rules.rules.feedback).toEqual({ '.read': true, '.write': true })
  })
})
