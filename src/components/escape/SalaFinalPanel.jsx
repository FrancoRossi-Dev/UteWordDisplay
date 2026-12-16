import { formatPoints } from '../../escape/juego'
import { finalRoomRows, finalRoomStatus } from '../../escape/salaFinal'
import './escape-comun.css'
import './SalaFinalPanel.css'

// Sección "Sala final" del panel (spec §6.2 c): por equipo, el ítem que recibió, el paso
// en el que está, las elecciones incorrectas y si escapó, con su puesto.
export default function SalaFinalPanel({ datos, ajustes }) {
  const filas = finalRoomRows(datos)
  const llegaron = filas.filter((f) => f.estado !== 'afuera').length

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
                  <span aria-hidden="true">{f.encontrado.item.emoji}</span> {f.encontrado.option.label}
                </td>
                <td>
                  <span className="sfp-estado">{finalRoomStatus(f)}</span>
                  {f.estado === 'jugando' && f.actual && (
                    <span className="sfp-actual">
                      {' '}
                      · <span aria-hidden="true">{f.actual.emoji}</span> {f.actual.name}
                    </span>
                  )}
                </td>
                <td className="sfp-errores">
                  {f.errores === 0 ? '—' : `${f.errores} (${formatPoints(f.errores * ajustes.points.wrongItem)})`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
