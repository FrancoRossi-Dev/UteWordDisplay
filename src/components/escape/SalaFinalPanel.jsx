import { formatPoints } from '../../escape/juego'
import { finalRoomPenalty } from '../../escape/scoring'
import { IlustracionOpcion } from './Ilustraciones'
import { finalRoomRows, finalRoomStatus } from '../../escape/salaFinal'
import './escape-comun.css'
import './SalaFinalPanel.css'

// Sección "Sala final" del panel (spec §6.2 c): por equipo, el ítem que recibió, el paso
// en el que está, las elecciones incorrectas y si escapó, con su puesto.
export default function SalaFinalPanel({ datos, ajustes }) {
  const filas = finalRoomRows(datos)
  const llegaron = filas.filter((f) => f.llego).length

  return (
    <section className="esc-panel sfp" aria-labelledby="sfp-titulo">
      <header className="sfp-encabezado">
        <h2 id="sfp-titulo">Sala final</h2>
        <p className="sfp-resumen">
          {llegaron === 0
            ? 'Ningún equipo llegó todavía.'
            : `${llegaron} de ${filas.length} ${filas.length === 1 ? 'equipo llegó' : 'equipos llegaron'}`}
        </p>
      </header>
      <div className="sfp-tabla-contenedor">
        <table className="sfp-tabla">
          <thead>
            <tr>
              <th scope="col">Equipo</th>
              <th scope="col">Ítem que recibió</th>
              <th scope="col">Estado</th>
              <th scope="col">Elecciones incorrectas</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.teamId} className={`sfp-fila sfp-fila--${f.estado}`}>
                <th scope="row">{f.name}</th>
                <td>
                  <span className="sfp-item">
                    <IlustracionOpcion itemId={f.encontrado.item.id} opcion={f.encontrado.item.correct} className="sfp-miniatura" />
                    {f.encontrado.option.label}
                  </span>
                </td>
                <td>
                  <span className="sfp-estado">{finalRoomStatus(f)}</span>
                  {f.estado === 'jugando' && f.actual && (
                    <span className="sfp-actual">
                      {' '}
                      · {f.actual.name}
                    </span>
                  )}
                </td>
                <td className="sfp-errores">
                  {f.errores === 0
                    ? '—'
                    : `${f.errores} (${formatPoints(finalRoomPenalty(datos.finalRoom?.[f.teamId]?.attempts, ajustes.points.wrongItem))})`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
