import { formatPoints, ordinal } from '../../escape/juego'
import { medal } from '../../escape/cierre'
import { Medal, Trophy } from 'lucide-react'
import Icono from './Icono'
import './Podio.css'

// Podio en la presentación (spec §5, HU-8 CA1, CA3, CA4). Solo aparece cuando el
// facilitador lo muestra. `podio` sale de podium(): primero los que escaparon, por puntaje
// (con el ganador del desempate arriba); después los que no, con "No escaparon".
export default function Podio({ podio }) {
  const { escaparon, noEscaparon, nadieEscapo, empate } = podio
  const nombres = Object.fromEntries([...escaparon, ...noEscaparon].map((r) => [r.teamId, r.name]))

  return (
    <section className="pod" aria-labelledby="pod-titulo">
      <h2 id="pod-titulo" className="pod-titulo">
        Podio
      </h2>

      {nadieEscapo ? (
        <p className="pod-nadie">Ningún equipo logró escapar</p>
      ) : (
        <ol className="pod-lista">
          {escaparon.map((r) => (
            <li key={r.teamId} className={`pod-fila pod-fila--${r.puesto <= 3 ? r.puesto : 'resto'}`}>
              <span className={`pod-medalla${medal(r.puesto) ? ` pod-medalla--${medal(r.puesto)}` : ''}`}>
                {medal(r.puesto) && <Icono de={Medal} tamano="0.95em" />}
                <span className="pod-ordinal">{ordinal(r.puesto)}</span>
              </span>
              <span className="pod-nombre">
                {r.name}
                {r.ganoDesempate && (
                  <span className="pod-desempate">
                    <Icono de={Trophy} /> Ganó el desempate
                  </span>
                )}
              </span>
              <span className="pod-puntos">{formatPoints(r.total)} puntos</span>
            </li>
          ))}
        </ol>
      )}

      {empate.length > 1 && (
        <p className="pod-empate">Empate en el primer puesto: {empate.map((id) => nombres[id]).join(' · ')}</p>
      )}

      {noEscaparon.length > 0 && (
        <>
          {!nadieEscapo && <h3 className="pod-subtitulo">No escaparon</h3>}
          <ol className="pod-lista pod-lista--resto" start={noEscaparon[0].puesto}>
            {noEscaparon.map((r) => (
              <li key={r.teamId} className="pod-fila pod-fila--resto">
                <span className="pod-medalla">
                  <span className="pod-ordinal">{ordinal(r.puesto)}</span>
                </span>
                <span className="pod-nombre">{r.name}</span>
                <span className="pod-puntos">{formatPoints(r.total)} puntos</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  )
}
