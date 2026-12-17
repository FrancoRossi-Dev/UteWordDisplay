import { useState } from 'react'
import { Check, Trophy, X } from 'lucide-react'
import Icono from './Icono'
import { launchTiebreak, setTiebreakWinner } from '../../escape/escapeDb'
import { formatClock } from '../../escape/panel'
import './escape-comun.css'
import './DesempatePanel.css'

const ERROR_CONEXION = 'No pudimos guardar. Revisá la conexión e intentá de nuevo.'

// Sección "Desempate" del panel (spec §6.2 e, HU-8 CA2–CA3). `estado` sale de
// tiebreakState. "Lanzar desempate" se habilita con empate en el primer puesto entre los
// que escaparon, una vez finalizado el desafío. Muestra quién respondió y quién ganó.
export default function DesempatePanel({ codigo, estado, nombres, letra }) {
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const nombre = (id) => nombres[id] ?? id
  const empatados = estado.empatados.map(nombre).join(' · ')

  const ejecutar = async (accion) => {
    setOcupado(true)
    setError('')
    try {
      await accion()
    } catch (err) {
      console.error('No se pudo guardar el desempate', err)
      setError(ERROR_CONEXION)
    } finally {
      setOcupado(false)
    }
  }

  return (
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

      {(estado.estado === 'activo' || estado.estado === 'resuelto') && (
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
                  <span className="dsp-esperando"> esperando respuesta…</span>
                )}
              </li>
            ))}
          </ul>

          {estado.estado === 'resuelto' && (
            <p className="dsp-ganador" role="status">
              <Icono de={Trophy} /> Ganó el desempate: <strong>{nombre(estado.ganador)}</strong>
            </p>
          )}

          {estado.estado === 'activo' && estado.propuesto && (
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

          {estado.estado === 'activo' && !estado.propuesto && estado.todosRespondieron && (
            <div className="dsp-cierre">
              <p className="dsp-texto">Nadie acertó. Elegí al ganador:</p>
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
        </>
      )}

      {error && (
        <p className="esc-error" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}
