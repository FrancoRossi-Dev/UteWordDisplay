import { itemsForGame } from '../../escape/content'
import './Referencia.css'

// Referencia plegable del panel (spec §6.2): respuestas correctas, argumentos de
// referencia y la opción correcta de cada categoría de la sala final, para ayudar a un
// equipo trabado. Solo la ve el facilitador.
export default function Referencia({ challenges, teamCount }) {
  return (
    <details className="esc-panel ref">
      <summary>Referencia: respuestas correctas y sala final</summary>
      <ol className="ref-preguntas">
        {challenges.map((c) => (
          <li key={c.id}>
            <p className="ref-pregunta">{c.question}</p>
            <p className="ref-correctas">
              {c.correct.map((k) => `${k}. ${c.options?.[k]}`).join(' · ')}
            </p>
            {c.officialArgument && <p className="ref-argumento">{c.officialArgument}</p>}
          </li>
        ))}
      </ol>
      <h3>Sala final</h3>
      <ul className="ref-items">
        {itemsForGame(teamCount).map((item, i) => {
          const opcion = item.options[item.correct]
          return (
            <li key={item.id}>
              <span aria-hidden="true">{item.emoji}</span> {item.prompt} → <strong>{opcion.label}</strong>
              {opcion.detail && ` (${opcion.detail})`} · lo recibe el equipo {i + 1}
            </li>
          )
        })}
      </ul>
    </details>
  )
}
