import { useState } from 'react'
import { CONFIG } from '../../escape/content'
import { formatPoints, ordinal } from '../../escape/juego'
import { formatClock, validateAdjustment } from '../../escape/panel'
import './escape-comun.css'
import './TablaPuntajes.css'

const ERROR_GUARDADO = 'No pudimos guardar. Revisá la conexión e intentá de nuevo.'
const COLUMNAS = [
  ['aciertos', 'Aciertos'],
  ['argumentos', 'Argumentos'],
  ['errores', 'Errores'],
  ['tiempo', 'Tiempo'],
  ['salaFinal', 'Sala final'],
  ['ajustes', 'Ajustes'],
]

// Puntajes por equipo con su desglose y "Ajustar puntos" (spec §6.2 d, HU-5 CA5).
// `filas` sale de podium (ranking final, con puesto); `ajustes`, de adjustmentList.
// `onAjustar(teamId, puntos, motivo)` guarda.
export default function TablaPuntajes({ filas, ajustes, onAjustar }) {
  const [abierto, setAbierto] = useState(null) // teamId del formulario abierto

  return (
    <section className="esc-panel tpu" aria-labelledby="tpu-titulo">
      <h2 id="tpu-titulo">Puntajes</h2>
      <div className="tpu-scroll">
        <table className="tpu-tabla">
          <thead>
            <tr>
              <th scope="col">Puesto</th>
              <th scope="col">Equipo</th>
              {COLUMNAS.map(([k, t]) => (
                <th key={k} scope="col" className="tpu-num">
                  {t}
                </th>
              ))}
              <th scope="col" className="tpu-num">
                Total
              </th>
              <th scope="col">
                <span className="tpu-oculto">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.teamId}>
                <td className="tpu-puesto">{f.puesto != null ? ordinal(f.puesto) : ''}</td>
                <th scope="row">
                  {f.name}
                  {f.escaped && <span className="tpu-escapo"> · escapó</span>}
                  {f.ganoDesempate && <span className="tpu-escapo"> · ganó el desempate</span>}
                </th>
                {COLUMNAS.map(([k]) => (
                  <td key={k} className="tpu-num">
                    {formatPoints(f.subtotals[k])}
                  </td>
                ))}
                <td className="tpu-num tpu-total">{formatPoints(f.total)}</td>
                <td>
                  <button
                    type="button"
                    className="esc-btn tpu-boton"
                    onClick={() => setAbierto(abierto === f.teamId ? null : f.teamId)}
                    aria-expanded={abierto === f.teamId}
                  >
                    Ajustar puntos
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {abierto && (
        <AjustarPuntos
          key={abierto}
          equipo={filas.find((f) => f.teamId === abierto)}
          onGuardar={async (puntos, motivo) => {
            await onAjustar(abierto, puntos, motivo)
            setAbierto(null)
          }}
          onCancelar={() => setAbierto(null)}
        />
      )}

      {ajustes.length > 0 && (
        <div className="tpu-ajustes">
          <h3>Ajustes realizados</h3>
          <ul>
            {ajustes.map((a) => (
              <li key={`${a.teamId}-${a.id}`}>
                <strong>{formatPoints(a.points)}</strong> {a.team} · {a.reason}
                {a.ts != null && <span className="tpu-hora"> · {formatClock(a.ts)}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

function AjustarPuntos({ equipo, onGuardar, onCancelar }) {
  const [valor, setValor] = useState('')
  const [motivo, setMotivo] = useState('')
  const [intentado, setIntentado] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const { errors, value, reason } = validateAdjustment(valor, motivo)
  const mostrar = intentado ? errors : {}

  const guardar = async (e) => {
    e.preventDefault()
    setIntentado(true)
    if (Object.keys(errors).length > 0 || guardando) return
    setGuardando(true)
    setError('')
    try {
      await onGuardar(value, reason)
    } catch (err) {
      console.error('No se pudo guardar el ajuste', err)
      setError(ERROR_GUARDADO)
      setGuardando(false)
    }
  }

  return (
    <form className="tpu-form" onSubmit={guardar} noValidate>
      <h3>Ajustar puntos · {equipo.name}</h3>
      <div className="tpu-form-fila">
        <label className="tpu-campo">
          <span>Puntos (con signo: 2 suma, -2 resta)</span>
          <input
            className="esc-campo tpu-valor"
            type="text"
            inputMode="numeric"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            aria-invalid={mostrar.valor ? 'true' : 'false'}
            autoFocus
          />
          {mostrar.valor && <span className="esc-error">{mostrar.valor}</span>}
        </label>
        <label className="tpu-campo tpu-campo--motivo">
          <span>Motivo</span>
          <input
            className="esc-campo"
            type="text"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value.slice(0, CONFIG.adjustment.maxReasonLength))}
            placeholder="Por ejemplo: ayudaron a otro equipo"
            aria-invalid={mostrar.motivo ? 'true' : 'false'}
          />
          {mostrar.motivo && <span className="esc-error">{mostrar.motivo}</span>}
        </label>
      </div>
      {error && (
        <p className="esc-error" role="alert">
          {error}
        </p>
      )}
      <div className="tpu-form-botones">
        <button type="submit" className="esc-btn esc-btn--primario" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar ajuste'}
        </button>
        <button type="button" className="esc-btn" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </button>
      </div>
    </form>
  )
}
