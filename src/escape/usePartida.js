// Datos en vivo de una partida: { estado: "cargando" | "no-disponible" | "ok", datos }.
// "No disponible" cubre en un solo lugar: código inválido, inexistente, eliminada y vencida
// (las reglas la bloquean, y además se controla con la hora del servidor por si vence
// mientras la pantalla está abierta).
import { useEffect, useState } from 'react'
import { listenGame } from './escapeDb'
import { isValidCode } from './gameCode'
import { isExpired } from './expiry'
import { useServerNow } from './useServerNow'

export function usePartida(codigo) {
  const valido = isValidCode(codigo)
  const [resultado, setResultado] = useState({ codigo: null, datos: null, error: false })
  const ahora = useServerNow(30_000)

  useEffect(() => {
    if (!valido) return undefined
    return listenGame(
      codigo,
      (datos) => setResultado({ codigo, datos, error: false }),
      (err) => {
        console.error(`No se pudo leer la partida ${codigo}`, err)
        setResultado({ codigo, datos: null, error: true })
      },
    )
  }, [codigo, valido])

  if (!valido) return { estado: 'no-disponible', datos: null }
  if (resultado.codigo !== codigo) return { estado: 'cargando', datos: null }
  const { datos, error } = resultado
  const vencida = ahora != null && isExpired(datos?.meta?.createdAt, ahora)
  if (error || !datos || vencida) return { estado: 'no-disponible', datos: null }
  return { estado: 'ok', datos }
}
