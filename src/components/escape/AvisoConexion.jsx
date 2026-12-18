import { WifiOff } from 'lucide-react'
import Icono from './Icono'
import { useConexion } from '../../escape/useConexion'
import './escape-comun.css'

// Aviso fijo arriba mientras se cortó la conexión con Firebase (useConexion). Lo que se
// envía mientras tanto se guarda al volver la señal, siempre que la página siga abierta.
// `texto`: qué hacer mientras tanto (cambia entre el celular y el panel).
export default function AvisoConexion({ texto = 'No cierren ni recarguen la página: lo que envíen se guarda al volver la señal.' }) {
  const sinConexion = useConexion()
  if (!sinConexion) return null
  return (
    <div className="esc-sin-conexion" role="status">
      <Icono de={WifiOff} className="esc-sin-conexion-icono" />
      <p>
        <strong>Sin conexión. Reconectando…</strong> {texto}
      </p>
    </div>
  )
}
