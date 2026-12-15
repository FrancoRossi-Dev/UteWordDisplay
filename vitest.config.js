import { defineConfig } from 'vitest/config'

// En Windows la unidad puede llegar como "c:" o "C:" según la terminal, y la cobertura
// cuenta cada archivo dos veces (una por cada forma). Se normaliza a mayúscula.
const root = process.cwd().replace(/^[a-z]:/, (unidad) => unidad.toUpperCase())

export default defineConfig({
  root,
  test: {
    environment: 'node',
    // `npm run test:rules` (ESCAPE_REGLAS=1) corre SOLO los tests de reglas, dentro del emulador.
    include: process.env.ESCAPE_REGLAS
      ? ['scripts/rules/*.emu.mjs']
      : ['src/**/*.test.js', 'scripts/**/*.test.mjs'],
    testTimeout: process.env.ESCAPE_REGLAS ? 20_000 : 5_000,
    coverage: {
      provider: 'v8',
      reporter: ['text'], // sin archivos: coverage/ quedaría fuera de alcance (C6)
      include: ['src/escape/*.js'],
      exclude: ['src/escape/use*.js', 'src/escape/escapeDb.js', '**/*.test.js'],
      thresholds: { lines: 90, branches: 90 },
    },
  },
})
