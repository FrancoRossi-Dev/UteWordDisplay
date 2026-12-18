import { useRef, useState } from 'react'
import { Hourglass } from 'lucide-react'
import Icono from './Icono'
import { isCorrectOption } from '../../escape/content'
import { submitTiebreak } from '../../escape/escapeDb'
import PreguntaCard from './PreguntaCard'
import './escape-comun.css'
import './PreguntaEnJuego.css'

const ERROR_CONEXION = 'No pudimos guardar. Revisá la conexión e intentá de nuevo.'

// Desempate en el celular (spec §4 paso 7, HU-8 CA3): solo lo ven los equipos empatados.
// Un solo intento; gana el primero que acierta. `enviado`: ya respondió (no muestra si
// acertó: el ganador lo anuncia el facilitador).
export default function DesempateCelular({ codigo, teamId, pregunta, enviado, orden }) {
  const [elegida, setElegida] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const enCurso = useRef(false)

  if (enviado) {
    return (
      <section className="pej pej-enviado" aria-live="polite">
        <p className="pej-enviado-icono">
          <Icono de={Hourglass} tamano="1em" />
        </p>
        <h1 className="pej-enviado-titulo">Respuesta enviada</h1>
        <p className="pej-enviado-texto">El facilitador va a anunciar al ganador del desempate.</p>
      </section>
    )
  }

  if (!pregunta) {
    return (
      <section className="pej pej-enviado">
        <h1 className="pej-enviado-titulo">Desempate</h1>
        <p className="pej-enviado-texto">Esperen las indicaciones del facilitador.</p>
      </section>
    )
  }

  const responder = async () => {
    if (!elegida || enCurso.current) return
    enCurso.current = true
    setEnviando(true)
    setError('')
    try {
      await submitTiebreak(codigo, teamId, elegida, isCorrectOption(pregunta, elegida))
    } catch (err) {
      console.error('No se pudo enviar la respuesta del desempate', err)
      setError(ERROR_CONEXION)
      enCurso.current = false
      setEnviando(false)
    }
  }

  return (
    <section className="pej">
      <div className="pej-cuerpo">
        <p className="pej-aviso pej-aviso--tiempo">
          ¡Desempate! Su equipo está empatado en el primer puesto. Tienen un solo intento: gana el primer equipo que acierte.
        </p>
        <PreguntaCard
          challenge={pregunta}
          encabezado="Pregunta de desempate"
          seleccionada={elegida}
          deshabilitada={enviando}
          onElegir={setElegida}
          orden={orden}
        />
        {error && (
          <p className="esc-error" role="alert">
            {error}
          </p>
        )}
        <button type="button" className="esc-btn esc-btn--primario pej-boton" onClick={responder} disabled={!elegida || enviando}>
          {enviando ? 'Enviando…' : 'Responder'}
        </button>
      </div>
    </section>
  )
}
