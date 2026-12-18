// ¿Se cortó la conexión con Firebase? Devuelve true mientras esté cortada.
// - Escucha .info/connected (el mismo dato que usa la presencia, watchPresence).
// - Solo avisa después de haber estado conectado una vez: al abrir la página la conexión
//   arranca en false, y mientras tanto ya se ve "Cargando partida…".
// - Espera `demoraMs` antes de avisar, para que un corte de un instante (bloquear y
//   desbloquear el celular) no haga parpadear el aviso.
// Mientras no hay conexión, Firebase guarda los envíos y los manda al reconectarse (si la
// página sigue abierta): por eso el aviso pide no recargar.
import { useEffect, useState } from 'react'
import { ref, onValue } from 'firebase/database'
import { db } from '../firebase'

export function useConexion(demoraMs = 2000) {
  const [sinConexion, setSinConexion] = useState(false)

  useEffect(() => {
    let estuvoConectado = false
    let espera = null
    const limpiar = () => {
      if (espera != null) clearTimeout(espera)
      espera = null
    }
    const off = onValue(ref(db, '.info/connected'), (snap) => {
      limpiar()
      if (snap.val() === true) {
        estuvoConectado = true
        setSinConexion(false)
      } else if (estuvoConectado) {
        espera = setTimeout(() => setSinConexion(true), demoraMs)
      }
    })
    return () => {
      limpiar()
      off()
    }
  }, [demoraMs])

  return sinConexion
}
