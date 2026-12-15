import { useId, useState } from 'react'
import { CONFIG, validateChallenge } from '../../escape/content'
import PreguntaCard from './PreguntaCard'
import './escape-comun.css'
import './PreguntaForm.css'

const KEYS = CONFIG.editor.optionKeys
const ERROR_GUARDADO = 'No pudimos guardar. Revisá la conexión e intentá de nuevo.'

// Formulario del editor. Trabaja sobre una COPIA local (`inicial`), así los cambios que
// otra persona guarde en el banco no se mezclan mientras alguien escribe.
// `onGuardar(datos)` es async: si falla, el formulario muestra el error y no se cierra.
export default function PreguntaForm({ titulo, inicial, encabezadoVistaPrevia, onGuardar, onCancelar }) {
  const id = useId()
  const [datos, setDatos] = useState(inicial)
  const [intentoGuardar, setIntentoGuardar] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [errorGuardado, setErrorGuardado] = useState('')
  const [vistaPrevia, setVistaPrevia] = useState(false)
  const [eleccionPrevia, setEleccionPrevia] = useState(null)

  const { errors, warnings, byField } = validateChallenge(datos)
  const erroresDe = (campo) => (intentoGuardar ? byField[campo] ?? [] : [])
  // aria-invalid + aria-describedby para el control de un campo con su mensaje de error.
  const a11y = (campo, idControl) =>
    erroresDe(campo).length > 0
      ? { 'aria-invalid': 'true', 'aria-describedby': `${idControl}-error` }
      : { 'aria-invalid': 'false' }

  const cambiar = (campo, valor) => setDatos((d) => ({ ...d, [campo]: valor }))
  const cambiarOpcion = (k, valor) => setDatos((d) => ({ ...d, options: { ...d.options, [k]: valor } }))
  const alternarCorrecta = (k) =>
    setDatos((d) => ({
      ...d,
      correct: d.correct.includes(k) ? d.correct.filter((x) => x !== k) : [...d.correct, k],
    }))

  const guardar = async (e) => {
    e.preventDefault()
    setIntentoGuardar(true)
    setErrorGuardado('')
    if (errors.length > 0 || guardando) return
    setGuardando(true)
    try {
      await onGuardar(datos)
    } catch (err) {
      console.error('No se pudo guardar la pregunta', err)
      setErrorGuardado(ERROR_GUARDADO)
      setGuardando(false)
    }
  }

  const { editor } = CONFIG

  return (
    <form className="pf-form esc-panel" onSubmit={guardar} noValidate>
      <h2 className="pf-titulo">{titulo}</h2>

      <Campo
        id={`${id}-situacion`}
        etiqueta="Situación (opcional)"
        ayuda="Contexto previo, por ejemplo: «El supervisor explica una tarea…»"
        errores={erroresDe('scenario')}
        largo={datos.scenario.length}
        maximo={editor.maxScenarioLength}
      >
        <textarea
          id={`${id}-situacion`}
          {...a11y('scenario', `${id}-situacion`)}
          className="esc-campo"
          rows={3}
          value={datos.scenario}
          onChange={(e) => cambiar('scenario', e.target.value)}
        />
      </Campo>

      <Campo
        id={`${id}-pregunta`}
        etiqueta="Pregunta"
        errores={erroresDe('question')}
        largo={datos.question.length}
        maximo={editor.maxQuestionLength}
      >
        <textarea
          id={`${id}-pregunta`}
          {...a11y('question', `${id}-pregunta`)}
          className="esc-campo"
          rows={2}
          value={datos.question}
          onChange={(e) => cambiar('question', e.target.value)}
        />
      </Campo>

      <fieldset className="pf-opciones">
        <legend>Opciones y correctas</legend>
        <p className="pf-ayuda">
          Marcá una o varias correctas. El equipo elige una sola opción y vale cualquiera de las marcadas.
        </p>
        {KEYS.map((k) => {
          const errs = erroresDe(`options.${k}`)
          const idOpcion = `${id}-opcion-${k}`
          return (
            <div key={k} className="pf-opcion">
              <label className="pf-letra" htmlFor={idOpcion}>
                {k}
              </label>
              <div className="pf-opcion-campo">
                <input
                  id={idOpcion}
                  className="esc-campo"
                  type="text"
                  value={datos.options[k]}
                  onChange={(e) => cambiarOpcion(k, e.target.value)}
                  aria-invalid={errs.length > 0 ? 'true' : 'false'}
                  aria-describedby={errs.length > 0 ? `${idOpcion}-error` : undefined}
                />
                <Contador largo={datos.options[k].length} maximo={editor.maxOptionLength} />
                {errs.length > 0 && (
                  <p id={`${idOpcion}-error`} className="esc-error">
                    {errs.join(' ')}
                  </p>
                )}
              </div>
              <label className="pf-correcta">
                <input
                  type="checkbox"
                  checked={datos.correct.includes(k)}
                  onChange={() => alternarCorrecta(k)}
                />
                Correcta
              </label>
            </div>
          )
        })}
        {[...erroresDe('options'), ...erroresDe('correct')].map((m) => (
          <p key={m} className="esc-error">
            {m}
          </p>
        ))}
        {warnings.map((w) => (
          <p key={w} className="esc-aviso" role="status">
            {w}
          </p>
        ))}
      </fieldset>

      <Campo
        id={`${id}-argumento`}
        etiqueta="Argumento de referencia (opcional)"
        ayuda="Lo ve solo el facilitador, para compararlo con el argumento de cada equipo."
        errores={erroresDe('officialArgument')}
        largo={datos.officialArgument.length}
        maximo={editor.maxOfficialArgumentLength}
      >
        <textarea
          id={`${id}-argumento`}
          {...a11y('officialArgument', `${id}-argumento`)}
          className="esc-campo"
          rows={4}
          value={datos.officialArgument}
          onChange={(e) => cambiar('officialArgument', e.target.value)}
        />
      </Campo>

      {intentoGuardar && errors.length > 0 && (
        <p className="esc-error" role="alert">
          Revisá los campos marcados antes de guardar.
        </p>
      )}
      {errorGuardado && (
        <p className="esc-error" role="alert">
          {errorGuardado}
        </p>
      )}

      <div className="pf-botones">
        <button type="submit" className="esc-btn esc-btn--primario" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
        <button type="button" className="esc-btn" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </button>
        <button
          type="button"
          className="esc-btn pf-btn-vista"
          aria-expanded={vistaPrevia}
          onClick={() => setVistaPrevia((v) => !v)}
        >
          {vistaPrevia ? 'Ocultar vista previa' : 'Ver como en el celular'}
        </button>
      </div>

      {vistaPrevia && (
        <section className="pf-vista" aria-label="Vista previa en el celular">
          <div className="pf-celular">
            <PreguntaCard
              challenge={datos}
              encabezado={encabezadoVistaPrevia}
              seleccionada={eleccionPrevia}
              onElegir={setEleccionPrevia}
            />
          </div>
          <p className="pf-ayuda">El celular no muestra cuáles son las correctas.</p>
        </section>
      )}
    </form>
  )
}

function Contador({ largo, maximo }) {
  return (
    <span className={`pf-contador${largo > maximo ? ' pf-contador--excedido' : ''}`}>
      {largo}/{maximo}
    </span>
  )
}

function Campo({ id, etiqueta, ayuda, errores, largo, maximo, children }) {
  return (
    <div className="pf-campo">
      <label htmlFor={id} className="pf-etiqueta">
        {etiqueta}
      </label>
      {ayuda && <p className="pf-ayuda">{ayuda}</p>}
      {children}
      <Contador largo={largo} maximo={maximo} />
      {errores.length > 0 && (
        <p id={`${id}-error`} className="esc-error">
          {errores.join(' ')}
        </p>
      )}
    </div>
  )
}
