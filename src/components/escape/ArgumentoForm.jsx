import { useId, useRef, useState } from 'react'
import { CONFIG } from '../../escape/content'
import './escape-comun.css'
import './ArgumentoForm.css'

const { minArgumentLength: MIN, maxArgumentLength: MAX } = CONFIG

// Campo de argumento (HU-3): entre MIN y MAX caracteres. "Enviar argumento" se
// deshabilita con menos de MIN (sin contar espacios de los bordes). `onEnviar(texto)`
// devuelve una promesa; mientras tanto el botón queda deshabilitado (un solo envío).
export default function ArgumentoForm({ onEnviar }) {
  const id = useId()
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const enCurso = useRef(false) // un doble toque llega antes de que se vuelva a dibujar
  const largo = texto.trim().length
  const corto = largo < MIN

  const enviar = async (e) => {
    e.preventDefault()
    if (corto || enCurso.current) return
    enCurso.current = true
    setEnviando(true)
    try {
      await onEnviar(texto)
    } finally {
      enCurso.current = false
      setEnviando(false)
    }
  }

  return (
    <form className="arg-form" onSubmit={enviar} noValidate>
      <label htmlFor={id} className="arg-etiqueta">
        Expliquen por qué esta es la respuesta correcta
      </label>
      <textarea
        id={id}
        className="esc-campo arg-campo"
        rows={5}
        value={texto}
        onChange={(e) => setTexto(e.target.value.slice(0, MAX))}
        placeholder="Escriban acá el argumento del equipo"
        disabled={enviando}
        aria-describedby={`${id}-ayuda`}
      />
      <p id={`${id}-ayuda`} className="arg-ayuda">
        {corto ? `Mínimo ${MIN} caracteres.` : 'Listo para enviar.'} <span className="arg-contador">{texto.length}/{MAX}</span>
      </p>
      <button type="submit" className="esc-btn esc-btn--primario arg-boton" disabled={corto || enviando}>
        {enviando ? 'Enviando…' : 'Enviar argumento'}
      </button>
    </form>
  )
}
