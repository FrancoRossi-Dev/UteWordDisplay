import { CONFIG } from '../../escape/content'
import { LockKeyhole } from 'lucide-react'
import Icono from './Icono'
import './AvanceEquipo.css'

const MARCA = { hecha: 'hecha', actual: 'en curso', pendiente: 'pendiente' }

// Tarjeta de un equipo en la presentación (spec §5): nombre, conexión, una marca por
// pregunta más la sala final (hecha / actual / pendiente) y el estado en texto.
// Nunca muestra puntajes, respuestas, aciertos, ítems ni temporizadores.
// `presencia`: "conectado" | "desconectado" | "sin-representante" (teamPresence).
// `progreso`: { marcas, estado } (teamProgress).
export default function AvanceEquipo({ equipo, presencia, progreso }) {
  const conectado = presencia === 'conectado'
  const { marcas, estado } = progreso
  const hechas = marcas.filter((m) => m === 'hecha').length
  // Con el nombre por defecto ("Equipo 4") el número ya está en el nombre: no se repite.
  const nombrePropio = equipo.name !== CONFIG.teams.defaultName(equipo.number)
  return (
    <article className={`aeq-tarjeta${conectado ? ' aeq-tarjeta--conectado' : ''}`}>
      {nombrePropio && <p className="aeq-numero">Equipo {equipo.number}</p>}
      <h2 className="aeq-nombre">{equipo.name}</h2>
      <p className={`aeq-conexion aeq-conexion--${conectado ? 'si' : 'no'}`}>
        <span className="aeq-punto" aria-hidden="true" />
        {conectado ? 'Conectado' : 'Sin representante'}
      </p>
      {marcas.length > 0 && (
        <ol className="aeq-marcas" aria-label={`Avance: ${hechas} de ${marcas.length} etapas`}>
          {marcas.map((m, i) => (
            <li
              key={i}
              className={`aeq-marca aeq-marca--${m}${i === marcas.length - 1 ? ' aeq-marca--final' : ''}`}
              title={i === marcas.length - 1 ? `Sala final: ${MARCA[m]}` : `Pregunta ${i + 1}: ${MARCA[m]}`}
            >
              {i === marcas.length - 1 && <Icono de={LockKeyhole} tamano="0.9em" />}
            </li>
          ))}
        </ol>
      )}
      {estado && <p className="aeq-estado">{estado}</p>}
    </article>
  )
}
