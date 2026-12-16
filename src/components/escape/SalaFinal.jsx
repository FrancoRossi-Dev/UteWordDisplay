import { useEffect, useRef, useState } from 'react'
import { CONFIG } from '../../escape/content'
import { markEscaped, submitItemChoice } from '../../escape/escapeDb'
import { formatPoints } from '../../escape/juego'
import { choiceFor, finalRoomView } from '../../escape/salaFinal'
import './escape-comun.css'
import './PreguntaEnJuego.css'
import './SalaFinal.css'

const ERROR_CONEXION = 'No pudimos guardar. Revisá la conexión e intentá de nuevo.'

// Sala final en el celular (spec §4 paso 5, HU-6). El ítem encontrado queda fijo arriba
// para poder compartirlo con los otros equipos; abajo, el paso actual con sus opciones
// como tarjetas. Todo sale de Firebase: recargar deja al equipo en el mismo paso.
// `ajustes`: tiempos y puntos de ESTA partida (settingsOf).
export default function SalaFinal({ codigo, teamId, datos, ajustes }) {
  const vista = finalRoomView(datos, teamId)
  const { encontrado, actual, stepIndex, total } = vista
  const resta = Math.abs(ajustes.points.wrongItem)
  const [elegida, setElegida] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const enCurso = useRef(false) // un doble toque llega antes de que se vuelva a dibujar

  // Resolvió todas las categorías pero la hora de salida no se guardó (se cortó la
  // conexión justo después del último acierto): se vuelve a intentar. Es idempotente.
  const finishedAt = datos.teams?.[teamId]?.finishedAt
  useEffect(() => {
    if (!vista.escaped || finishedAt != null) return
    markEscaped(codigo, teamId).catch((err) => console.error('No se pudo registrar la salida', err))
  }, [codigo, teamId, vista.escaped, finishedAt])

  const confirmar = async () => {
    const eleccion = choiceFor(vista, elegida)
    if (!eleccion || enCurso.current) return
    enCurso.current = true
    setEnviando(true)
    setError('')
    try {
      await submitItemChoice(codigo, teamId, eleccion)
      setElegida(null)
    } catch (err) {
      console.error('No se pudo guardar la elección', err)
      setError(ERROR_CONEXION)
    } finally {
      enCurso.current = false
      setEnviando(false)
    }
  }

  return (
    <section className="pej sf">
      <div className="sf-encontrado">
        <p className="sf-encontrado-etiqueta">Su equipo encontró {encontrado.item.name}:</p>
        <p className="sf-encontrado-item">
          <span aria-hidden="true">{encontrado.item.emoji}</span> {encontrado.option.label}
        </p>
        {encontrado.option.detail && <p className="sf-encontrado-detalle">{encontrado.option.detail}</p>}
      </div>

      <div className="pej-cuerpo">
        <h1 className="sf-titulo">Sala final</h1>
        <p className="sf-explicacion">
          Para escapar tienen que elegir la opción correcta de cada categoría, en orden. Cada elección
          incorrecta resta {resta} {resta === 1 ? 'punto' : 'puntos'}. Los otros equipos encontraron los demás ítems.
        </p>

        {vista.resueltos.length > 0 && (
          <ol className="sf-resueltos" aria-label="Pasos resueltos">
            {vista.resueltos.map(({ item, option }) => (
              <li key={item.id}>
                <span className="sf-tilde" aria-hidden="true">✓</span>
                <span aria-hidden="true">{item.emoji}</span> {option.label}
              </li>
            ))}
          </ol>
        )}

        {actual ? (
          <>
            <div className="sf-paso">
              <p className="sf-paso-numero">
                Paso {stepIndex + 1} de {total}
              </p>
              <h2 className="sf-pregunta">
                <span aria-hidden="true">{actual.emoji}</span> {actual.prompt}
              </h2>
            </div>
            <div className="sf-opciones" role="group" aria-label="Opciones">
              {CONFIG.editor.optionKeys.map((k) => {
                const opcion = actual.options[k]
                const descartada = vista.descartadas.includes(k)
                const marcada = elegida === k
                return (
                  <button
                    key={`${actual.id}-${k}`}
                    type="button"
                    className={`sf-opcion${marcada ? ' sf-opcion--elegida' : ''}${descartada ? ' sf-opcion--descartada' : ''}`}
                    aria-pressed={marcada}
                    disabled={enviando || descartada}
                    onClick={() => setElegida(k)}
                  >
                    <span className="sf-opcion-icono" aria-hidden="true">{actual.emoji}</span>
                    <span className="sf-opcion-textos">
                      <span className="sf-opcion-nombre">{opcion.label}</span>
                      {opcion.detail && <span className="sf-opcion-detalle">{opcion.detail}</span>}
                    </span>
                  </button>
                )
              })}
            </div>
            <div className="pej-avisos" aria-live="polite">
              {/* key: cada elección nueva vuelve a montar el aviso y repite su animación. */}
              {vista.ultimo === 'incorrecto' && (
                <p key={`mal-${stepIndex}-${vista.descartadas.length}`} className="pej-aviso pej-aviso--mal">
                  No es esta · {formatPoints(ajustes.points.wrongItem)} puntos. Elijan otra.
                </p>
              )}
              {vista.ultimo === 'correcto' && (
                <p key={`bien-${stepIndex}`} className="pej-aviso pej-aviso--bien">
                  ¡Correcto!
                </p>
              )}
              {error && (
                <p className="esc-error" role="alert">
                  {error}
                </p>
              )}
            </div>
            <button
              type="button"
              className="esc-btn esc-btn--primario pej-boton"
              onClick={confirmar}
              disabled={!elegida || enviando}
            >
              {enviando ? 'Enviando…' : 'Elegir esta opción'}
            </button>
          </>
        ) : (
          <p className="sf-explicacion" role="status">
            Abriendo la salida…
          </p>
        )}
      </div>
    </section>
  )
}
