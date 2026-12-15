// Códigos de partida: funciones PURAS (02-diseno-tecnico §4.3).
// 4 caracteres sin 0/O, sin 1/I/L y sin vocales: no se confunden al dictarlos y nunca
// coinciden con las rutas reservadas (/escape/jugar, /escape/preguntas).

export const CODE_ALPHABET = '23456789BCDFGHJKMNPQRSTVWXYZ'
export const CODE_LENGTH = 4

const VALID = new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`)

// `random` se recibe por parámetro para poder testearlo.
export function generateCode(random = Math.random) {
  let code = ''
  for (let i = 0; i < CODE_LENGTH; i++) {
    const index = Math.min(Math.floor(random() * CODE_ALPHABET.length), CODE_ALPHABET.length - 1)
    code += CODE_ALPHABET[index]
  }
  return code
}

// Lo que escribe una persona (o viene en la URL) → forma canónica.
export const normalizeCode = (input) => String(input ?? '').toUpperCase().replace(/[\s-]/g, '')

export const isValidCode = (code) => typeof code === 'string' && VALID.test(code)
