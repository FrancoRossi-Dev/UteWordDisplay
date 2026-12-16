// Mantiene "Conectado" mientras `activo` (este celular es el representante del equipo).
// Al dejar de serlo, o al desmontar, cancela su onDisconnect (ver watchPresence).
import { useEffect } from 'react'
import { watchPresence } from './escapeDb'

export function usePresencia(codigo, teamId, deviceId, activo) {
  useEffect(() => {
    if (!activo || !teamId || !deviceId) return undefined
    return watchPresence(codigo, teamId, deviceId)
  }, [codigo, teamId, deviceId, activo])
}
