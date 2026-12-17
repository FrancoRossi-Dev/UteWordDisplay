import { useState } from 'react'
import { EscapeUserError, endGame, resetGame, setShowPodium } from '../../escape/escapeDb'
import Confirmar from './Confirmar'
import './escape-comun.css'
import './ControlPartida.css'

const ERROR_CONEXION = 'No pudimos guardar. Revisá la conexión e intentá de nuevo.'

// Control de la partida en juego (spec §6.2 a): "Finalizar desafío", "Mostrar podio en la
// presentación" y "Reiniciar partida" (los dos que no se deshacen piden confirmación).
export default function ControlPartida({ codigo, status, showPodium }) {
  const [dialogo, setDialogo] = useState(null) // "finalizar" | "reiniciar"
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const finalizada = status === 'finished'

  const ejecutar = async (accion, mensajeConsola) => {
    setOcupado(true)
    setError('')
    try {
      await accion()
      setDialogo(null)
    } catch (err) {
      console.error(mensajeConsola, err)
      setError(err instanceof EscapeUserError ? err.message : ERROR_CONEXION)
      setDialogo(null)
    } finally {
      setOcupado(false)
    }
  }

  return (
    <>
      <section className="esc-panel cpa" aria-label="Control de la partida">
        <p className={`cpa-estado${finalizada ? ' cpa-estado--fin' : ''}`} role="status">
          {finalizada ? 'El desafío terminó: los puntajes quedaron congelados.' : 'El desafío está en juego.'}
        </p>
        <div className="cpa-botones">
          {!finalizada && (
            <button type="button" className="esc-btn esc-btn--primario" onClick={() => setDialogo('finalizar')} disabled={ocupado}>
              Finalizar desafío
            </button>
          )}
          <button
            type="button"
            className={`esc-btn${finalizada ? ' esc-btn--primario' : ''}`}
            onClick={() => ejecutar(() => setShowPodium(codigo, !showPodium), 'No se pudo cambiar el podio')}
            disabled={!finalizada || ocupado}
            aria-pressed={showPodium === true}
          >
            {showPodium ? 'Ocultar podio' : 'Mostrar podio en la presentación'}
          </button>
          <button type="button" className="esc-btn esc-btn--peligro" onClick={() => setDialogo('reiniciar')} disabled={ocupado}>
            Reiniciar partida
          </button>
        </div>
        {error && (
          <p className="esc-error" role="alert">
            {error}
          </p>
        )}
      </section>

      {/* Fuera de .esc-panel: su backdrop-filter haría que el fondo fijo del diálogo
          quedara recortado dentro de la sección. */}
      {dialogo === 'finalizar' && (
        <Confirmar
          titulo="¿Finalizar el desafío?"
          mensaje="Los celulares dejan de responder y los puntajes quedan congelados. Los equipos que no escaparon quedan como «No escaparon». Después se puede mostrar el podio."
          textoConfirmar="Finalizar desafío"
          ocupado={ocupado}
          onConfirmar={() => ejecutar(() => endGame(codigo), 'No se pudo finalizar la partida')}
          onCancelar={() => setDialogo(null)}
        />
      )}
      {dialogo === 'reiniciar' && (
        <Confirmar
          titulo="¿Reiniciar la partida?"
          mensaje="Se borran los equipos conectados y todas las respuestas, argumentos, evaluaciones, ajustes, la sala final y el desempate. Se conservan el código, el nombre, la configuración y la fecha de vencimiento original. No afecta a otras partidas."
          textoConfirmar="Reiniciar partida"
          peligroso
          ocupado={ocupado}
          onConfirmar={() => ejecutar(() => resetGame(codigo), 'No se pudo reiniciar la partida')}
          onCancelar={() => setDialogo(null)}
        />
      )}
    </>
  )
}
