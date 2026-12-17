import { useEffect, useRef, useState } from 'react'
import { CircleCheck } from 'lucide-react'
import Icono from './Icono'
import { isCorrectOption } from '../../escape/content'
import { advance, markShown, submitArgument, submitAttempt } from '../../escape/escapeDb'
import { answerWasLate, correctOption, formatPoints, lastAttemptWrong, timerState, wrongOptions } from '../../escape/juego'
import { displayLetter } from '../../escape/barajar'
import PreguntaCard from './PreguntaCard'
import ArgumentoForm from './ArgumentoForm'
import Temporizador from './Temporizador'
import './escape-comun.css'
import './PreguntaEnJuego.css'

const ERROR_CONEXION = 'No pudimos guardar. Revisá la conexión e intentá de nuevo.'

// Una pregunta en el celular (spec §4 pasos 3 y 4): etapa de respuesta, etapa de
// argumento y "argumento enviado". Todo sale de Firebase: recargar deja al equipo en el
// mismo punto y con el temporizador donde estaba. Montar con key={challenge.id}.
// `fase`: "respondiendo" | "argumentando" | "argumento-enviado" (phoneState).
// `ajustes`: tiempos y puntos de ESTA partida ({ time, points }, settingsOf).
// `orden`: cómo ve este equipo las opciones (questionOrder); se guarda la letra original.
export default function PreguntaEnJuego({ codigo, teamId, fase, pregunta, ajustes, ahora, orden }) {
  const { index, total, challenge, progress } = pregunta
  const shownAt = progress?.shownAt

  // Inicio de la etapa de respuesta: una sola vez, aunque se recargue (transacción).
  useEffect(() => {
    if (shownAt != null) return
    markShown(codigo, teamId, challenge.id).catch((err) => console.error('No se pudo marcar la pregunta', err))
  }, [codigo, teamId, challenge.id, shownAt])

  const encabezado = `Pregunta ${index + 1} de ${total}`

  if (fase === 'respondiendo') {
    return (
      <Respondiendo
        codigo={codigo}
        teamId={teamId}
        challenge={challenge}
        progress={progress}
        encabezado={encabezado}
        ajustes={ajustes}
        ahora={ahora}
        orden={orden}
      />
    )
  }
  if (fase === 'argumentando') {
    return (
      <Argumentando
        codigo={codigo}
        teamId={teamId}
        challenge={challenge}
        progress={progress}
        ajustes={ajustes}
        ahora={ahora}
        orden={orden}
      />
    )
  }
  return <ArgumentoEnviado codigo={codigo} teamId={teamId} index={index} total={total} ajustes={ajustes} />
}

function Respondiendo({ codigo, teamId, challenge, progress, encabezado, ajustes, ahora, orden }) {
  const { points: PUNTOS, time: TIEMPO } = ajustes
  const [elegida, setElegida] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const enCurso = useRef(false) // un doble toque llega antes de que se vuelva a dibujar (HU-2 CA5)

  const descartadas = wrongOptions(progress)
  const agotado = timerState(progress?.shownAt, TIEMPO.answerSeconds, ahora, TIEMPO.warningSeconds).fase === 'agotado'
  const fallo = lastAttemptWrong(progress)

  const responder = async () => {
    if (!elegida || enCurso.current) return
    enCurso.current = true
    setEnviando(true)
    setError('')
    try {
      await submitAttempt(codigo, teamId, challenge.id, elegida, isCorrectOption(challenge, elegida))
      setElegida(null)
    } catch (err) {
      console.error('No se pudo enviar la respuesta', err)
      setError(ERROR_CONEXION)
    } finally {
      enCurso.current = false
      setEnviando(false)
    }
  }

  return (
    <section className="pej">
      <Temporizador etiqueta="Tiempo para responder" desde={progress?.shownAt} segundos={TIEMPO.answerSeconds} aviso={TIEMPO.warningSeconds} ahora={ahora} />
      <div className="pej-cuerpo">
        <PreguntaCard
          challenge={challenge}
          encabezado={encabezado}
          seleccionada={elegida}
          descartadas={descartadas}
          deshabilitada={enviando}
          onElegir={setElegida}
          orden={orden}
        />
        <div className="pej-avisos" aria-live="polite">
          {fallo && (
            // key: cada error nuevo vuelve a montar el aviso y repite la animación de "falló".
            <p key={`mal-${descartadas.length}`} className="pej-aviso pej-aviso--mal">
              Incorrecta · {formatPoints(PUNTOS.wrong)} puntos. Elijan otra opción.
            </p>
          )}
          {agotado && (
            <p className="pej-aviso pej-aviso--tiempo">
              Tiempo agotado · {formatPoints(PUNTOS.timeout)} puntos. Pueden seguir respondiendo.
            </p>
          )}
          {error && (
            <p className="esc-error" role="alert">
              {error}
            </p>
          )}
        </div>
        <button type="button" className="esc-btn esc-btn--primario pej-boton" onClick={responder} disabled={!elegida || enviando}>
          {enviando ? 'Enviando…' : 'Responder'}
        </button>
      </div>
    </section>
  )
}

function Argumentando({ codigo, teamId, challenge, progress, ajustes, ahora, orden }) {
  const { points: PUNTOS, time: TIEMPO } = ajustes
  const [error, setError] = useState('')
  const agotado = timerState(progress?.correctAt, TIEMPO.argumentSeconds, ahora, TIEMPO.warningSeconds).fase === 'agotado'
  // El −3 por tiempo es uno solo por pregunta: si ya se venció la respuesta, acá no se repite.
  const descuenta = agotado && !answerWasLate(progress, TIEMPO)
  const opcion = correctOption(progress)

  const enviar = async (texto) => {
    setError('')
    try {
      await submitArgument(codigo, teamId, challenge.id, texto)
    } catch (err) {
      console.error('No se pudo enviar el argumento', err)
      setError(ERROR_CONEXION)
    }
  }

  return (
    <section className="pej">
      <Temporizador etiqueta="Tiempo para argumentar" desde={progress?.correctAt} segundos={TIEMPO.argumentSeconds} aviso={TIEMPO.warningSeconds} ahora={ahora} />
      <div className="pej-cuerpo">
        <p className="pej-aviso pej-aviso--bien">¡Correcta! {formatPoints(PUNTOS.correct)} puntos</p>
        <div className="pej-resumen">
          <p className="pej-resumen-pregunta">{challenge.question}</p>
          {opcion && (
            <p className="pej-resumen-respuesta">
              <strong>{displayLetter(orden, opcion)}.</strong> {challenge.options?.[opcion]}
            </p>
          )}
        </div>
        {agotado && (
          <p className="pej-aviso pej-aviso--tiempo" aria-live="polite">
            Tiempo agotado{descuenta ? ` · ${formatPoints(PUNTOS.timeout)} puntos` : ''}. Pueden enviar igual.
          </p>
        )}
        <ArgumentoForm onEnviar={enviar} />
        {error && (
          <p className="esc-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </section>
  )
}

function ArgumentoEnviado({ codigo, teamId, index, total, ajustes }) {
  const { points: PUNTOS } = ajustes
  const [avanzando, setAvanzando] = useState(false)
  const [error, setError] = useState('')
  const enCurso = useRef(false)
  const ultima = index + 1 >= total

  const siguiente = async () => {
    if (enCurso.current) return
    enCurso.current = true
    setAvanzando(true)
    setError('')
    try {
      await advance(codigo, teamId, index + 1)
    } catch (err) {
      console.error('No se pudo pasar a la siguiente pregunta', err)
      setError(ERROR_CONEXION)
      enCurso.current = false
      setAvanzando(false)
    }
  }

  return (
    <section className="pej pej-enviado">
      <p className="pej-enviado-icono">
        <Icono de={CircleCheck} tamano="1em" />
      </p>
      <h1 className="pej-enviado-titulo">Argumento enviado</h1>
      <p className="pej-enviado-texto">
        El facilitador lo va a evaluar (hasta {formatPoints(PUNTOS.argument)} puntos).
      </p>
      {error && (
        <p className="esc-error" role="alert">
          {error}
        </p>
      )}
      <button type="button" className="esc-btn esc-btn--primario pej-boton" onClick={siguiente} disabled={avanzando}>
        {ultima ? 'Ir a la sala final' : 'Siguiente pregunta'}
      </button>
    </section>
  )
}
