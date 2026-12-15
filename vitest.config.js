import { defineConfig } from 'vitest/config'

// En Windows la unidad puede llegar como "c:" o "C:" según la terminal, y la cobertura
// cuenta cada archivo dos veces (una por cada forma). Se normaliza a mayúscula.
const root = process.cwd().replace(/^[a-z]:/, (unidad) => unidad.toUpperCase())

export default defineConfig({
  root,
  test: {
    environment: 'node',
    include: ['src/**/*.test.js', 'scripts/**/*.test.mjs'],
    coverage: {
      provider: 'v8',
      reporter: ['text'], // sin archivos: coverage/ quedaría fuera de alcance (C6)
      include: ['src/escape/*.js'],
      exclude: ['src/escape/use*.js', 'src/escape/escapeDb.js', '**/*.test.js'],
      thresholds: { lines: 90, branches: 90 },
    },
  },
})
