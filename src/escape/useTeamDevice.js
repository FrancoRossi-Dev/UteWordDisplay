// Identidad del celular y su equipo POR PARTIDA (02-diseno-tecnico §3 y §4).
// - deviceId: uno por navegador, en localStorage ("escape:dispositivo").
// - equipo: uno por partida, en localStorage ("escape:{codigo}:equipo"), así un celular que
//   jugó otra partida empieza de cero en la nueva (HU-11 CA2) y al recargar vuelve al mismo
//   equipo (HU-1 CA2).
// localStorage siempre con try/catch: sin él, todo funciona mientras la página esté abierta.
// Quien lo usa debe montarse con key={codigo}: el estado se toma una vez por partida.
import { useCallback, useState } from 'react'

const DEVICE_KEY = 'escape:dispositivo'
const teamKey = (codigo) => `escape:${codigo}:equipo`

const newId = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`

function read(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key, value) {
  try {
    if (value == null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    // sin localStorage: queda solo en memoria
  }
}

function deviceIdFromStorage() {
  const saved = read(DEVICE_KEY)
  if (saved) return saved
  const id = newId()
  write(DEVICE_KEY, id)
  return id
}

export function useTeamDevice(codigo) {
  const [deviceId] = useState(deviceIdFromStorage)
  const [teamId, setTeam] = useState(() => read(teamKey(codigo)))

  const setTeamId = useCallback(
    (id) => {
      write(teamKey(codigo), id)
      setTeam(id)
    },
    [codigo],
  )

  return { deviceId, teamId, setTeamId }
}
