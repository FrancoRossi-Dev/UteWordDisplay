import { useState } from 'react'
import { Check, X } from 'lucide-react'
import Icono from './Icono'
import { displayLetter } from '../../escape/barajar'
import { formatPoints } from '../../escape/juego'
import { formatClock, formatElapsed } from '../../escape/panel'
import './escape-comun.css'
import './PreguntaRevision.css'

const ESTADO = {
  respondiendo: 'Respondiendo',
  argumentando: 'Argumentando',
  'por-evaluar': 'Por evaluar',
  evaluada: 'Evaluada',
}

const ERROR_GUARDADO = 'No pudimos guardar. Revisá la conexión e intentá de nuevo.'

// Tarjeta de una pregunta de un equipo en el panel (spec §6.2 b): intentos con su hora,
// tiempos, argumento junto al de referencia, penalización por tiempo con "Anular
// penalización" y "Aprobar" / "No aprobar". `card` sale de reviewCard (panel.js);
// `settings` son los tiempos y puntos de la partida. `onReview(parcial)` guarda.
// `orden`: cómo ve este equipo las opciones; las letras se muestran como las ve el equipo.
export default function PreguntaRevision({ card, settings, onReview, orden }) {
  const letra = (k) => displayLetter(orden, k)
  const [error, setError] = useState('')
  const { points } = settings
  const { challenge, estado, attempts, intentoCorrecto } = card
  const errores = attempts.filter((a) => !a.correct).length
  const enviado = estado === 'por-evaluar' || estado === 'evaluada'

  const guardar = (parcial) => {
    setError('')
    Promise.resolve(onReview(parcial)).catch((err) => {
      console.error('No se pudo guardar la evaluación', err)
      setError(ERROR_GUARDADO)
    })
  }

  return (
    <article className={`prv prv--${estado}`} aria-label={`Pregunta ${card.index + 1}: ${ESTADO[estado]}`}>
      <header className="prv-encabezado">
        <span className="prv-numero">Pregunta {card.index + 1}</span>
        <span className={`prv-estado prv-estado--${estado}`}>{ESTADO[estado]}</span>
        <span className="prv-puntos" title="Puntos de esta pregunta">
          {formatPoints(card.total)}
        </span>
      </header>

      <p className="prv-pregunta">{challenge.question}</p>
      <p className="prv-correctas">
        {challenge.correct.length === 1 ? 'Correcta' : 'Correctas'}:{' '}
        {[...challenge.correct]
          .sort((a, b) => letra(a).localeCompare(letra(b)))
          .map((k) => `${letra(k)} (${challenge.options?.[k]})`)
          .join(' · ')}
      </p>

      {attempts.length > 0 && (
        <ol className="prv-intentos" aria-label="Intentos">
          {attempts.map((a) => (
            <li key={a.option} className={a.correct ? 'prv-intento--bien' : 'prv-intento--mal'}>
              <Icono de={a.correct ? Check : X} /> {letra(a.option)}
              {a.ts != null && <span className="prv-hora"> · {formatClock(a.ts)}</span>}
            </li>
          ))}
        </ol>
      )}

      {intentoCorrecto == null ? (
        <p className="prv-dato">
          Respondiendo · <strong>{formatElapsed(card.respuestaMs)}</strong>
        </p>
      ) : (
        <p className="prv-dato">
          Correcta en el intento {intentoCorrecto} ({formatElapsed(card.respuestaMs)}) · automáticos{' '}
          <strong>
            {formatPoints(points.correct)}
            {errores > 0 && ` ${formatPoints(points.wrong)} × ${errores}`}
          </strong>
        </p>
      )}

      {estado === 'argumentando' && (
        <p className="prv-dato">
          Argumentando · <strong>{formatElapsed(card.argumentoMs)}</strong>
        </p>
      )}

      {enviado && (
        <div className="prv-argumentos">
          <div className="prv-argumento">
            <p className="prv-argumento-titulo">Argumento del equipo ({formatElapsed(card.argumentoMs)})</p>
            <p className="prv-argumento-texto">{card.argument}</p>
          </div>
          <div className="prv-argumento prv-argumento--referencia">
            <p className="prv-argumento-titulo">Argumento de referencia</p>
            <p className="prv-argumento-texto">{challenge.officialArgument || 'Sin argumento de referencia'}</p>
          </div>
        </div>
      )}

      {card.tarde && (
        <div className={`prv-tiempo${card.anulada ? ' prv-tiempo--anulada' : ''}`}>
          <span>
            {card.anulada ? 'Penalización por tiempo anulada' : `Fuera de tiempo · ${formatPoints(points.timeout)}`}
          </span>
          <button type="button" className="esc-btn prv-boton-chico" onClick={() => guardar({ timeoutWaived: !card.anulada })}>
            {card.anulada ? 'Deshacer' : 'Anular penalización'}
          </button>
        </div>
      )}

      {enviado && (
        <div className="prv-evaluacion" role="group" aria-label="Evaluación del argumento">
          <button
            type="button"
            className={`esc-btn prv-aprobar${card.argumentOk === true ? ' prv-elegido' : ''}`}
            aria-pressed={card.argumentOk === true}
            onClick={() => guardar({ argumentOk: true })}
          >
            Aprobar ({formatPoints(points.argument)})
          </button>
          <button
            type="button"
            className={`esc-btn prv-no-aprobar${card.argumentOk === false ? ' prv-elegido' : ''}`}
            aria-pressed={card.argumentOk === false}
            onClick={() => guardar({ argumentOk: false })}
          >
            No aprobar (0)
          </button>
        </div>
      )}

      {error && (
        <p className="esc-error" role="alert">
          {error}
        </p>
      )}
    </article>
  )
}
