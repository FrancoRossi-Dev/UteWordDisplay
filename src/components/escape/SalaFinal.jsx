import { useEffect, useRef, useState } from 'react'
import { Check, X } from 'lucide-react'
import Icono, { IconoItem } from './Icono'
import { markEscaped, submitItemChoice } from '../../escape/escapeDb'
import { formatPoints } from '../../escape/juego'
import { wrongItemPenalty } from '../../escape/scoring'
import { choiceFor, finalRoomView, illustrationPerOption } from '../../escape/salaFinal'
import { displayOptions, itemOptionOrder } from '../../escape/barajar'
import { IlustracionOpcion } from './Ilustraciones'
import './escape-comun.css'
import './PreguntaEnJuego.css'
import './SalaFinal.css'

const ERROR_CONEXION = 'No pudimos guardar. Revisá la conexión e intentá de nuevo.'
const PAUSA_ERROR_MS = 3000 // tras un error, la penalización queda a la vista y las opciones bloqueadas

// Sala final en el celular (spec §4 paso 5, HU-6). El ítem encontrado queda fijo arriba
// (el equipo decide qué hacer con él: la pantalla no sugiere hablar con otros); abajo, el paso actual con sus opciones
// como tarjetas. Todo sale de Firebase: recargar deja al equipo en el mismo paso.
// `ajustes`: tiempos y puntos de ESTA partida (settingsOf).
export default function SalaFinal({ codigo, teamId, datos, ajustes }) {
  const vista = finalRoomView(datos, teamId)
  const { encontrado, actual, stepIndex, total } = vista
  const base = ajustes.points.wrongItem
  const resta = Math.abs(base)
  // Penalización creciente: el k-ésimo error del paso actual resta k × base.
  const erroresPaso = vista.descartadas.length
  const porOpcion = actual ? illustrationPerOption(actual.id) : false
  const [elegida, setElegida] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  // Después de un error, unos segundos con la penalización a la vista y las opciones
  // bloqueadas: que se note lo que costó antes de probar otra.
  const [pausa, setPausa] = useState(false)
  const timerPausa = useRef(null)
  useEffect(() => () => clearTimeout(timerPausa.current), [])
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
      if (!eleccion.correct && resta > 0) {
        setPausa(true)
        clearTimeout(timerPausa.current)
        timerPausa.current = setTimeout(() => setPausa(false), PAUSA_ERROR_MS)
      }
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
        <IlustracionOpcion itemId={encontrado.item.id} opcion={encontrado.item.correct} className="sf-encontrado-ilu" />
        <div className="sf-encontrado-textos">
          <p className="sf-encontrado-etiqueta">Su equipo encontró {encontrado.item.name}</p>
          <p className="sf-encontrado-item">{encontrado.option.label}</p>
          {encontrado.option.detail && <p className="sf-encontrado-detalle">{encontrado.option.detail}</p>}
        </div>
      </div>

      <div className="pej-cuerpo">
        <h1 className="sf-titulo">Sala final</h1>
        <p className="sf-explicacion">
          Para escapar tienen que elegir la opción correcta de cada categoría, en orden.{' '}
          {resta === 0
            ? 'Las elecciones incorrectas no restan puntos.'
            : `En cada paso, cada error resta más que el anterior: ${resta}, ${2 * resta}, ${3 * resta}… puntos.`}
        </p>

        {vista.resueltos.length > 0 && (
          <ol className="sf-resueltos" aria-label="Pasos resueltos">
            {vista.resueltos.map(({ item, option }) => (
              <li key={item.id}>
                <IlustracionOpcion itemId={item.id} opcion={item.correct} className="sf-resuelto-ilu" />
                <span className="sf-resuelto-texto">{option.label}</span>
                <Icono de={Check} className="sf-tilde" />
              </li>
            ))}
          </ol>
        )}

        {actual ? (
          <>
            <div className="sf-paso">
              <div className="sf-paso-textos">
                <p className="sf-paso-numero">
                  <IconoItem item={actual} /> Paso {stepIndex + 1} de {total}
                </p>
                <h2 className="sf-pregunta">{actual.prompt}</h2>
              </div>
              {!porOpcion && <IlustracionOpcion itemId={actual.id} className="sf-paso-ilu" />}
            </div>
            <div className={`sf-opciones${porOpcion ? ' sf-opciones--ilustradas' : ''}`} role="group" aria-label="Opciones">
              {displayOptions(itemOptionOrder(datos, actual.id), Object.keys(actual.options)).map(({ key: k }) => {
                const opcion = actual.options[k]
                const descartada = vista.descartadas.includes(k)
                const marcada = elegida === k
                return (
                  <button
                    key={`${actual.id}-${k}`}
                    type="button"
                    className={`sf-opcion${marcada ? ' sf-opcion--elegida' : ''}${descartada ? ' sf-opcion--descartada' : ''}`}
                    aria-pressed={marcada}
                    disabled={enviando || pausa || descartada}
                    onClick={() => setElegida(k)}
                  >
                    {porOpcion && (
                      <span className="sf-opcion-escena">
                        <IlustracionOpcion itemId={actual.id} opcion={k} className="sf-opcion-ilu" />
                      </span>
                    )}
                    {marcada && <Icono de={Check} className="sf-opcion-marca" />}
                    {descartada && <Icono de={X} className="sf-opcion-tachada" />}
                    <span className="sf-opcion-textos">
                      <span className="sf-opcion-nombre">{opcion.label}</span>
                      {opcion.detail && <span className="sf-opcion-detalle">{opcion.detail}</span>}
                    </span>
                  </button>
                )
              })}
            </div>
            {/* Avisos y botón fijos abajo: con 6 opciones la grilla es larga, y así el botón y
                la penalización se ven siempre sin bajar. */}
            <div className="sf-acciones">
            <div className="pej-avisos" aria-live="polite">
              {/* key: cada elección nueva vuelve a montar el aviso y repite su animación. */}
              {vista.ultimo === 'incorrecto' && (
                <p
                  key={`mal-${stepIndex}-${erroresPaso}`}
                  className={`pej-aviso pej-aviso--mal${pausa ? ' sf-aviso-penalizacion' : ''}`}
                >
                  No es esta · {formatPoints(wrongItemPenalty(erroresPaso, base))} puntos.
                  {resta > 0 && ` Un nuevo error en este paso resta ${(erroresPaso + 1) * resta}.`}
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
              disabled={!elegida || enviando || pausa}
            >
              {enviando
                ? 'Enviando…'
                : elegida && actual.options[elegida]
                  ? `Elegir: ${actual.options[elegida].label}`
                  : 'Toquen una opción'}
            </button>
            </div>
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
