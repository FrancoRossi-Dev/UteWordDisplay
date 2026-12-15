import { defineConfig } from 'vitest/config'

export default defineConfig({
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
