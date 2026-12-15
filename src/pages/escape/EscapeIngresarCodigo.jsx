import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CONFIG } from '../../escape/content'
import { CODE_LENGTH, isValidCode, normalizeCode } from '../../escape/gameCode'
import { gameExists } from '../../escape/escapeDb'
import { useTituloPestania } from '../../escape/useTituloPestania'
import '../../components/escape/escape-comun.css'
import './EscapeIngresarCodigo.css'

// /escape/jugar · Campo "Código de partida", alternativa al QR (HU-10 CA3). Celular.
export default function EscapeIngresarCodigo() {
  useTituloPestania(`Unirse · ${CONFIG.title}`)
  const navigate = useNavigate()
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState('')
  const [buscando, setBuscando] = useState(false)

  const entrar = async (e) => {
    e.preventDefault()
    if (buscando) return
    const normalizado = normalizeCode(codigo)
    if (!isValidCode(normalizado)) {
      setError(`El código tiene ${CODE_LENGTH} letras o números, por ejemplo K7MP.`)
      return
    }
    setBuscando(true)
    setError('')
    try {
      if (await gameExists(normalizado)) {
        navigate(`/escape/${normalizado}/jugar`)
        return
      }
      setError('No encontramos una partida vigente con ese código. Revisalo en la pantalla.')
    } catch (err) {
      console.error('No se pudo buscar la partida', err)
      setError('No pudimos conectarnos. Revisá la conexión e intentá de nuevo.')
    }
    setBuscando(false)
  }

  return (
    <div className="eic-page">
      <p className="eic-sala">{CONFIG.title}</p>
      <h1 className="eic-titulo">Unite al desafío</h1>
      <p className="eic-subtitulo">Escribí el código que aparece en la pantalla, debajo del QR.</p>

      <form className="eic-form" onSubmit={entrar} noValidate>
        <label htmlFor="eic-codigo" className="eic-etiqueta">
          Código de partida
        </label>
        <input
          id="eic-codigo"
          className="esc-campo eic-campo"
          type="text"
          value={codigo}
          onChange={(e) => {
            setCodigo(normalizeCode(e.target.value).slice(0, CODE_LENGTH))
            setError('')
          }}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          autoFocus
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={error ? 'eic-error' : undefined}
        />
        {error && (
          <p id="eic-error" className="esc-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="esc-btn esc-btn--primario eic-boton" disabled={buscando || !codigo}>
          {buscando ? 'Buscando…' : 'Entrar'}
        </button>
      </form>
    </div>
  )
}
