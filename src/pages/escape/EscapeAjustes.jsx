import { useEffect, useState } from 'react'
import { CONFIG } from '../../escape/content'
import {
  SETTINGS_FIELDS,
  defaultSettings,
  formatDuration,
  isCustomized,
  resolveSettings,
  toSettingsForm,
  toStoredSettings,
  validateSettings,
} from '../../escape/ajustes'
import { listenSettings, resetSettings, saveSettings } from '../../escape/escapeDb'
import { useTituloPestania } from '../../escape/useTituloPestania'
import EscapeLayout from '../../components/escape/EscapeLayout'
import PinGate from '../../components/escape/PinGate'
import Confirmar from '../../components/escape/Confirmar'
import '../../components/escape/escape-comun.css'
import './EscapeAjustes.css'

const ERROR_GUARDADO = 'No pudimos guardar. Revisá la conexión e intentá de nuevo.'
const ORIGINALES = toSettingsForm(defaultSettings())

// Ajustes · tiempos y puntos del juego (pedido del cliente; ver DECISIONES §Ajustes).
// Se guardan en escape/bank/settings. Cada partida copia los vigentes al tocar
// "Iniciar desafío": cambiarlos no afecta a las partidas que ya empezaron.
export default function EscapeAjustes() {
  useTituloPestania(`Ajustes · ${CONFIG.title}`)
  return (
    <EscapeLayout>
      <div className="eaj-page">
        <PinGate titulo="Ajustes del desafío">
          <Ajustes />
        </PinGate>
      </div>
    </EscapeLayout>
  )
}

function Ajustes() {
  const [guardados, setGuardados] = useState(undefined) // undefined = cargando
  const [errorCarga, setErrorCarga] = useState(false)
  const [form, setForm] = useState(null)
  const [intentado, setIntentado] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  const [confirmarRestaurar, setConfirmarRestaurar] = useState(false)

  useEffect(
    () =>
      listenSettings(
        (val) => setGuardados(val),
        (err) => {
          console.error('No se pudieron leer los ajustes', err)
          setErrorCarga(true)
        },
      ),
    [],
  )

  // El formulario toma una copia local la primera vez: los cambios de otra persona no se
  // meten mientras alguien está escribiendo (mismo criterio que el editor de preguntas).
  useEffect(() => {
    if (guardados !== undefined && form === null) setForm(toSettingsForm(resolveSettings(guardados)))
  }, [guardados, form])

  if (errorCarga) {
    return (
      <p className="esc-estado esc-panel" role="alert">
        No pudimos cargar los ajustes. Revisá la conexión y recargá la página.
      </p>
    )
  }
  if (form === null) return <p className="esc-estado">Cargando ajustes…</p>

  const { byField } = validateSettings(form)
  const hayErrores = Object.keys(byField).length > 0
  const vigentes = resolveSettings(guardados)

  const cambiar = (clave, valor) => {
    setForm((f) => ({ ...f, [clave]: valor }))
    setMensaje('')
  }

  const guardar = async (e) => {
    e.preventDefault()
    setIntentado(true)
    setError('')
    setMensaje('')
    if (hayErrores) return
    setGuardando(true)
    try {
      await saveSettings(toStoredSettings(form))
      setMensaje('Guardado. Se usa en las partidas que se inicien desde ahora.')
    } catch (err) {
      console.error('No se pudieron guardar los ajustes', err)
      setError(ERROR_GUARDADO)
    } finally {
      setGuardando(false)
    }
  }

  const restaurar = async () => {
    setGuardando(true)
    setError('')
    try {
      await resetSettings()
      setForm({ ...ORIGINALES })
      setIntentado(false)
      setMensaje('Se restauraron los valores originales.')
    } catch (err) {
      console.error('No se pudieron restaurar los ajustes', err)
      setError(ERROR_GUARDADO)
    } finally {
      setGuardando(false)
      setConfirmarRestaurar(false)
    }
  }

  const campo = (f) => {
    const errores = intentado ? byField[f.clave] : undefined
    const id = `eaj-${f.clave}`
    const n = Number(form[f.clave])
    const duracion = f.grupo === 'time' && Number.isInteger(n) && n > 0 ? formatDuration(n) : null
    return (
      <div key={f.clave} className="eaj-campo">
        <label htmlFor={id} className="eaj-etiqueta">
          {f.etiqueta}
        </label>
        <div className="eaj-fila">
          <input
            id={id}
            className="esc-campo eaj-numero"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={form[f.clave]}
            onChange={(e) => cambiar(f.clave, e.target.value)}
            aria-invalid={errores ? 'true' : 'false'}
            aria-describedby={`${id}-ayuda`}
          />
          <span className="eaj-unidad">
            {f.unidad}
            {duracion && <span className="eaj-duracion"> ({duracion})</span>}
          </span>
        </div>
        <p id={`${id}-ayuda`} className="eaj-ayuda">
          Original: {ORIGINALES[f.clave]} · entre {CONFIG.settingsLimits[f.clave].min} y {CONFIG.settingsLimits[f.clave].max}
        </p>
        {errores?.map((m) => (
          <p key={m} className="esc-error">
            {m}
          </p>
        ))}
      </div>
    )
  }

  return (
    <main className="eaj-contenido">
      <header>
        <p className="eaj-sala">{CONFIG.title}</p>
        <h1 className="eaj-titulo">Ajustes</h1>
        <p className="eaj-subtitulo">
          Tiempos y puntos del juego. Cada partida los copia al tocar «Iniciar desafío»: los cambios no afectan a las
          partidas que ya empezaron.
        </p>
        <p className={`eaj-estado-actual${isCustomized(vigentes) ? ' eaj-estado-actual--cambiado' : ''}`}>
          {isCustomized(vigentes) ? 'Se están usando valores modificados.' : 'Se están usando los valores originales.'}
        </p>
      </header>

      <form className="eaj-form" onSubmit={guardar} noValidate>
        <section className="esc-panel eaj-seccion" aria-labelledby="eaj-tiempos">
          <h2 id="eaj-tiempos">Tiempos por pregunta</h2>
          <p className="eaj-nota">
            Vencer un tiempo no bloquea: el equipo puede seguir, y se descuenta una sola vez por pregunta.
          </p>
          <div className="eaj-grilla">{SETTINGS_FIELDS.filter((f) => f.grupo === 'time').map(campo)}</div>
        </section>

        <section className="esc-panel eaj-seccion" aria-labelledby="eaj-puntos">
          <h2 id="eaj-puntos">Puntos</h2>
          <p className="eaj-nota">Las penalizaciones se escriben en positivo: «resta 3» descuenta 3 puntos.</p>
          <div className="eaj-grilla">{SETTINGS_FIELDS.filter((f) => f.grupo === 'points').map(campo)}</div>
        </section>

        <div className="eaj-acciones">
          {intentado && hayErrores && (
            <p className="esc-error" role="alert">
              Revisá los campos marcados antes de guardar.
            </p>
          )}
          {error && (
            <p className="esc-error" role="alert">
              {error}
            </p>
          )}
          {mensaje && (
            <p className="eaj-mensaje" role="status">
              {mensaje}
            </p>
          )}
          <div className="eaj-botones">
            <button type="submit" className="esc-btn esc-btn--primario" disabled={guardando}>
              {guardando ? 'Guardando…' : 'Guardar'}
            </button>
            <button
              type="button"
              className="esc-btn esc-btn--peligro"
              onClick={() => setConfirmarRestaurar(true)}
              disabled={guardando}
            >
              Restaurar valores originales
            </button>
          </div>
        </div>
      </form>

      {confirmarRestaurar && (
        <Confirmar
          titulo="¿Restaurar los valores originales?"
          mensaje="Vuelven los tiempos y puntos del taller original. Las partidas que ya empezaron no cambian."
          textoConfirmar="Restaurar"
          peligroso
          ocupado={guardando}
          onConfirmar={restaurar}
          onCancelar={() => setConfirmarRestaurar(false)}
        />
      )}
    </main>
  )
}
