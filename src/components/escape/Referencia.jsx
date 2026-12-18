import { itemsForGame } from '../../escape/content'
import { ArrowRight } from 'lucide-react'
import Icono from './Icono'
import { IlustracionOpcion } from './Ilustraciones'
import './Referencia.css'

// Referencia plegable del panel (spec §6.2): respuestas correctas, argumentos de
// referencia y la opción correcta de cada categoría de la sala final, para ayudar a un
// equipo trabado. Solo la ve el facilitador.
// Las letras de las opciones cambian por equipo (barajar.js): acá se muestra el texto de
// la respuesta correcta. `receptores`: { itemId: número de equipo que recibe esa pieza }.
export default function Referencia({ challenges, teamCount, receptores }) {
  return (
    <details className="esc-panel ref">
      <summary>Referencia: respuestas correctas y sala final</summary>
      <p className="ref-nota">Cada equipo ve las opciones en otro orden: acá va el texto de la respuesta, no la letra.</p>
      <ol className="ref-preguntas">
        {challenges.map((c) => (
          <li key={c.id}>
            <p className="ref-pregunta">{c.question}</p>
            <p className="ref-correctas">
              {c.correct.map((k) => c.options?.[k]).join(' · ')}
            </p>
            {c.officialArgument && <p className="ref-argumento">{c.officialArgument}</p>}
          </li>
        ))}
      </ol>
      <h3>Sala final</h3>
      <ul className="ref-items">
        {itemsForGame(teamCount).map((item, i) => {
          const equipo = receptores?.[item.id] ?? i + 1
          const opcion = item.options[item.correct]
          return (
            <li key={item.id}>
              <IlustracionOpcion itemId={item.id} opcion={item.correct} className="ref-miniatura" /> {item.prompt} <Icono de={ArrowRight} /> <strong>{opcion.label}</strong>
              {opcion.detail && ` (${opcion.detail})`} · lo recibe el equipo {equipo}
            </li>
          )
        })}
      </ul>
    </details>
  )
}
