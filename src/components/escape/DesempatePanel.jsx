import { useState } from 'react'
import { Check, Trophy, X } from 'lucide-react'
import Icono from './Icono'
import Confirmar from './Confirmar'
import { cancelTiebreak, launchTiebreak, setTiebreakWinner } from '../../escape/escapeDb'
import { formatClock } from '../../escape/panel'
import './escape-comun.css'
import './DesempatePanel.css'

const ERROR_CONEXION = 'No pudimos guardar. Revisá la conexión e intentá de nuevo.'

// Sección "Desempate" del panel (spec §6.2 e, HU-8 CA2–CA3). `estado` sale de
// tiebreakState. "Lanzar desempate" se habilita con empate en el primer puesto entre los
// que escaparon, una vez finalizado el desafío. Muestra quién respondió y quién ganó.
// `pendientes`: argumentos sin evaluar (si hay, el empate todavía puede cambiar).
// El facilitador siempre puede elegir al ganador o cancelar el desempate: si un equipo
// empatado ya no tiene el celular, el desempate no queda trabado.
export default function DesempatePanel({ codigo, estado, nombres, letra, pendientes = 0 }) {
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const [cancelando, setCancelando] = useState(false)
  const nombre = (id) => nombres[id] ?? id
  const empatados = estado.empatados.map(nombre).join(' · ')
  const activo = estado.estado === 'activo'

  const ejecutar = async (accion) => {
    setOcupado(true)
    setError('')
    try {
      await accion()
      return true
    } catch (err) {
      console.error('No se pudo guardar el desempate', err)
      setError(ERROR_CONEXION)
      return false
    } finally {
      setOcupado(false)
    }
  }

  const avisoPendientes =
    pendientes > 0 ? (
      <p className="esc-aviso dsp-aviso" role="status">
        Quedan {pendientes} {pendientes === 1 ? 'argumento' : 'argumentos'} por evaluar: el empate todavía puede cambiar.
        Conviene evaluarlos antes.
      </p>
    ) : null

  return (
    <>
      <section className="esc-panel dsp" aria-labelledby="dsp-titulo">
        <h2 id="dsp-titulo">Desempate</h2>

        {estado.estado === 'sin-empate' && (
          <p className="dsp-texto">No hay empate en el primer puesto entre los equipos que escaparon.</p>
        )}

        {(estado.estado === 'empate-en-juego' || estado.estado === 'disponible') && (
          <>
            <p className="dsp-texto">
              Empate en el primer puesto: <strong>{empatados}</strong>.
            </p>
            {estado.estado === 'empate-en-juego' && (
              <p className="dsp-nota">El desempate se puede lanzar después de finalizar el desafío.</p>
            )}
            {estado.estado === 'disponible' && avisoPendientes}
            <button
              type="button"
              className="esc-btn esc-btn--primario"
              disabled={estado.estado !== 'disponible' || ocupado}
              onClick={() => ejecutar(() => launchTiebreak(codigo, estado.empatados))}
            >
              Lanzar desempate
            </button>
          </>
        )}

        {(activo || estado.estado === 'resuelto') && (
          <>
            <ul className="dsp-respuestas">
              {estado.respuestas.map((r) => (
                <li key={r.teamId} className={`dsp-respuesta${r.teamId === estado.ganador ? ' dsp-respuesta--ganador' : ''}`}>
                  <strong>{r.name}</strong>
                  {r.respondio ? (
                    <span className={r.correct ? 'dsp-bien' : 'dsp-mal'}>
                      {' '}
                      respondió {letra ? letra(r.teamId, r.option) : r.option} · {r.correct ? 'correcta' : 'incorrecta'}{' '}
                      <Icono de={r.correct ? Check : X} />
                      {r.ts != null && <span className="dsp-hora"> · {formatClock(r.ts)}</span>}
                    </span>
                  ) : (
                    <span className="dsp-esperando">{activo ? ' esperando respuesta…' : ' no respondió'}</span>
                  )}
                </li>
              ))}
            </ul>

            {estado.estado === 'resuelto' && (
              <p className="dsp-ganador" role="status">
                <Icono de={Trophy} /> Ganó el desempate: <strong>{nombre(estado.ganador)}</strong>
              </p>
            )}

            {activo && estado.propuesto && (
              <div className="dsp-cierre">
                <p className="dsp-texto">
                  Primero en acertar: <strong>{nombre(estado.propuesto)}</strong>.
                </p>
                <button
                  type="button"
                  className="esc-btn esc-btn--primario"
                  disabled={ocupado}
                  onClick={() => ejecutar(() => setTiebreakWinner(codigo, estado.propuesto))}
                >
                  Confirmar ganador
                </button>
              </div>
            )}

            {activo && !estado.propuesto && (
              <div className="dsp-cierre">
                <p className="dsp-texto">
                  {estado.todosRespondieron
                    ? 'Nadie acertó. Elegí al ganador:'
                    : 'Si un equipo no puede responder (por ejemplo, ya no tiene el celular), podés elegir al ganador:'}
                </p>
                <div className="dsp-botones">
                  {estado.teamIds.map((id) => (
                    <button
                      key={id}
                      type="button"
                      className="esc-btn"
                      disabled={ocupado}
                      onClick={() => ejecutar(() => setTiebreakWinner(codigo, id))}
                    >
                      Declarar ganador a {nombre(id)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button type="button" className="esc-btn dsp-cancelar" disabled={ocupado} onClick={() => setCancelando(true)}>
              Cancelar desempate
            </button>
          </>
        )}

        {error && (
          <p className="esc-error" role="alert">
            {error}
          </p>
        )}
      </section>

      {cancelando && (
        <Confirmar
          titulo="¿Cancelar el desempate?"
          mensaje="Se borran el desempate, sus respuestas y el ganador, si lo había. Los celulares vuelven a su pantalla final. Después se puede volver a lanzar."
          textoConfirmar="Cancelar desempate"
          textoCancelar="Volver"
          peligroso
          ocupado={ocupado}
          onConfirmar={async () => {
            if (await ejecutar(() => cancelTiebreak(codigo))) setCancelando(false)
          }}
          onCancelar={() => setCancelando(false)}
        />
      )}
    </>
  )
}
