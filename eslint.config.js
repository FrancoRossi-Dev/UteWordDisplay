import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'

// El lint se aplica SOLO a los archivos del juego (04-plan-desarrollo §5, F0):
// el código existente queda fuera de alcance.
export default [
  {
    files: ['src/escape/**/*.{js,jsx}', 'src/pages/escape/**/*.{js,jsx}', 'src/components/escape/**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...js.configs.recommended.rules,
      // Sin eslint-plugin-react (no está permitido), no-unused-vars no ve el uso en JSX:
      // se ignoran los nombres en mayúscula (componentes), como en la plantilla de Vite.
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  {
    files: ['scripts/check-*.mjs'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: globals.node },
    rules: { ...js.configs.recommended.rules },
  },
]
