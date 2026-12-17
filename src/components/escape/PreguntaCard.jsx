import { displayOptions } from '../../escape/barajar'
import './PreguntaCard.css'

// Situación + pregunta + opciones A–D, tal como las ve el equipo en el celular.
// La usan el celular (F5), el desempate (F8) y la vista previa del editor.
// Nunca muestra cuáles son las correctas. `orden`: cómo se barajan las opciones para este
// equipo ("CABD"; sin orden, A–D). Las letras que se ven son A–D en pantalla, pero
// `seleccionada`, `descartadas` y `onElegir` usan siempre la letra ORIGINAL.
export default function PreguntaCard({
  challenge,
  encabezado,
  seleccionada = null,
  descartadas = [],
  deshabilitada = false,
  onElegir,
  orden,
}) {
  return (
    <article className="pc-card">
      {encabezado && <p className="pc-encabezado">{encabezado}</p>}
      {challenge.scenario && <p className="pc-situacion">{challenge.scenario}</p>}
      <h2 className="pc-pregunta">{challenge.question}</h2>
      <div className="pc-opciones" role="group" aria-label="Opciones">
        {displayOptions(orden).map(({ letra, key: k }) => {
          const descartada = descartadas.includes(k)
          const elegida = seleccionada === k
          return (
            <button
              key={k}
              type="button"
              className={`pc-opcion${elegida ? ' pc-opcion--elegida' : ''}${descartada ? ' pc-opcion--descartada' : ''}`}
              aria-pressed={elegida}
              disabled={deshabilitada || descartada}
              onClick={() => onElegir?.(k)}
            >
              <span className="pc-letra" aria-hidden="true">{letra}</span>
              <span className="pc-texto">{challenge.options?.[k]}</span>
            </button>
          )
        })}
      </div>
    </article>
  )
}
