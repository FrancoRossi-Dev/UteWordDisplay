import './AvanceEquipo.css'

// Tarjeta de un equipo en la presentación (spec §5). En F4 muestra solo el nombre, la
// conexión y "Esperando inicio"; el avance por pregunta llega en F5–F7.
// Nunca muestra puntajes, respuestas, ítems ni temporizadores.
// `presencia`: "conectado" | "desconectado" | "sin-representante" (teamPresence).
export default function AvanceEquipo({ equipo, presencia, estado }) {
  const conectado = presencia === 'conectado'
  return (
    <article className={`aeq-tarjeta${conectado ? ' aeq-tarjeta--conectado' : ''}`}>
      <p className="aeq-numero">Equipo {equipo.number}</p>
      <h2 className="aeq-nombre">{equipo.name}</h2>
      <p className={`aeq-conexion aeq-conexion--${conectado ? 'si' : 'no'}`}>
        <span className="aeq-punto" aria-hidden="true" />
        {conectado ? 'Conectado' : 'Sin representante'}
      </p>
      {estado && <p className="aeq-estado">{estado}</p>}
    </article>
  )
}
