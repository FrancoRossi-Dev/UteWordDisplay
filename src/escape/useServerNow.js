// "Ahora" según el reloj del servidor de Firebase (reloj local + .info/serverTimeOffset).
// Los relojes de los celulares no coinciden entre sí: toda la hora del juego sale de acá.
// Devuelve null hasta conocer el desfase. Se actualiza cada `tickMs` (250 ms para los
// temporizadores; algo más espaciado para listas).
// Es el ÚNICO archivo del juego que puede usar Date.now() (control C7).
import { useEffect, useState } from 'react'
import { ref, onValue } from 'firebase/database'
import { db } from '../firebase'

export function useServerNow(tickMs = 250) {
  const [offset, setOffset] = useState(null)
  const [now, setNow] = useState(null)

  useEffect(
    () => onValue(ref(db, '.info/serverTimeOffset'), (snap) => setOffset(snap.val() ?? 0)),
    [],
  )

  useEffect(() => {
    if (offset === null) return undefined
    const tick = () => setNow(Date.now() + offset)
    tick()
    const id = setInterval(tick, tickMs)
    return () => clearInterval(id)
  }, [offset, tickMs])

  return offset === null ? null : now
}
