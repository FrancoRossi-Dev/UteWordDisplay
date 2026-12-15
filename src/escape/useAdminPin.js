// PIN del facilitador (VITE_ADMIN_PIN). Es una barrera de uso, no de seguridad (spec §9).
// La aprobación dura lo que la pestaña (sessionStorage). Si la variable está vacía, las
// vistas quedan abiertas y muestran un aviso.
import { useCallback, useState } from 'react'

const KEY = 'escape:pin-ok'
const PIN = (import.meta.env.VITE_ADMIN_PIN ?? '').trim()

function readApproved() {
  try {
    return sessionStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

export function useAdminPin() {
  const [approved, setApproved] = useState(() => PIN === '' || readApproved())

  const tryPin = useCallback((input) => {
    const ok = PIN !== '' && String(input ?? '').trim() === PIN
    if (ok) {
      try {
        sessionStorage.setItem(KEY, '1')
      } catch {
        // sin sessionStorage: queda aprobado solo mientras la página esté abierta
      }
      setApproved(true)
    }
    return ok
  }, [])

  return { approved, pinConfigured: PIN !== '', tryPin }
}
