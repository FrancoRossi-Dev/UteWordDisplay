import { timerState } from '../../escape/juego'
import './Temporizador.css'

// Cuenta regresiva fija arriba (02 §9). Recibe la marca de inicio del servidor (`desde`),
// la duración y "ahora" (useServerNow): recargar no la reinicia. Tres estados: normal,
// últimos segundos (`aviso`) y agotado. Vencida, se puede seguir igual.
export default function Temporizador({ etiqueta, desde, segundos, aviso, ahora }) {
  const { texto, fase } = timerState(desde, segundos, ahora, aviso)
  return (
    <div className={`tmp tmp--${fase}`} role="timer" aria-live="off">
      <span className="tmp-etiqueta">{fase === 'agotado' ? 'Tiempo agotado' : etiqueta}</span>
      <span className="tmp-valor">{texto}</span>
    </div>
  )
}
