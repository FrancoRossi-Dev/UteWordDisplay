import { useState } from 'react'
import { useAdminPin } from '../../escape/useAdminPin'
import './escape-comun.css'

// Pide el PIN del facilitador antes de mostrar `children`.
export default function PinGate({ titulo, children }) {
  const { approved, pinConfigured, tryPin } = useAdminPin()
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')

  if (approved) {
    return (
      <>
        {!pinConfigured && (
          <p className="esc-aviso esc-pin-aviso" role="status">
            No hay un PIN configurado (VITE_ADMIN_PIN): esta pantalla queda abierta para cualquiera.
          </p>
        )}
        {children}
      </>
    )
  }

  const ingresar = (e) => {
    e.preventDefault()
    if (!tryPin(pin)) {
      setError('PIN incorrecto. Probá de nuevo.')
      setPin('')
    }
  }

  return (
    <form className="esc-pin esc-panel" onSubmit={ingresar} noValidate>
      <h1>{titulo}</h1>
      <label htmlFor="esc-pin-campo">PIN del facilitador</label>
      <input
        id="esc-pin-campo"
        className="esc-campo"
        type="password"
        inputMode="numeric"
        autoComplete="off"
        autoFocus
        value={pin}
        onChange={(e) => {
          setPin(e.target.value)
          setError('')
        }}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? 'esc-pin-error' : undefined}
      />
      {error && (
        <p id="esc-pin-error" className="esc-error" role="alert">
          {error}
        </p>
      )}
      <button className="esc-btn esc-btn--primario" type="submit" disabled={!pin.trim()}>
        Ingresar
      </button>
    </form>
  )
}
