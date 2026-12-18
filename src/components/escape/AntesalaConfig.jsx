import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CONFIG, itemsForGame } from '../../escape/content'
import { IconoItem } from './Icono'
import { canSetTeamCount, compactTeams, getTeams, teamPresence, teamsWithoutRepresentative } from '../../escape/teams'
import {
  EscapeUserError,
  listenBank,
  listenSettings,
  releaseTeam,
  removeTeamsWithoutRepresentative,
  setTeamCount,
  setTeamName,
  startGame,
} from '../../escape/escapeDb'
import { isCustomized, resolveSettings, settingsSummary } from '../../escape/ajustes'
import Confirmar from './Confirmar'
import './escape-comun.css'
import './AntesalaConfig.css'

const ERROR_GUARDADO = 'No pudimos guardar. Revisá la conexión e intentá de nuevo.'
const ESPERA_NOMBRE_MS = 400 // pausa al escribir antes de guardar un nombre
const { min, max, maxNameLength } = CONFIG.teams
const CANTIDADES = Array.from({ length: max - min + 1 }, (_, i) => min + i)

const PRESENCIA = {
  conectado: 'Conectado',
  desconectado: 'Se desconectó',
  'sin-representante': 'Sin representante',
}

// Antesala de configuración (spec §6.1, HU-13): cantidad y nombres de los equipos,
// representantes conectados, preguntas que se van a usar e "Iniciar desafío".
// Todo se guarda al instante y se ve en vivo en la presentación y en los celulares.
export default function AntesalaConfig({ codigo, datos }) {
  const config = datos.config ?? {}
  const nodos = datos.teams ?? {}
  const equipos = getTeams(config)
  const cantidad = equipos.length

  const [errorCantidad, setErrorCantidad] = useState('')
  const [errorAccion, setErrorAccion] = useState('')
  const [borradores, setBorradores] = useState({})
  const [preguntas, setPreguntas] = useState(null)
  const [ajustes, setAjustes] = useState(null)
  const [confirmarInicio, setConfirmarInicio] = useState(false)
  const [iniciando, setIniciando] = useState(false)
  const [errorInicio, setErrorInicio] = useState('')
  const timers = useRef({})

  useEffect(
    () =>
      listenBank(
        (bank) => setPreguntas(bank.challenges.length),
        (err) => console.error('No se pudo leer el banco de preguntas', err),
      ),
    [],
  )

  useEffect(
    () =>
      listenSettings(
        (val) => setAjustes(resolveSettings(val)),
        (err) => console.error('No se pudieron leer los ajustes', err),
      ),
    [],
  )

  useEffect(() => {
    const pendientes = timers.current
    return () => Object.values(pendientes).forEach(clearTimeout)
  }, [])

  const fallo = (mensaje) => (err) => {
    console.error(mensaje, err)
    setErrorAccion(err instanceof EscapeUserError ? err.message : ERROR_GUARDADO)
  }

  const cambiarCantidad = (n) => {
    setErrorAccion('')
    const control = canSetTeamCount(n, nodos, config)
    if (!control.ok) {
      setErrorCantidad(control.error)
      return
    }
    setErrorCantidad('')
    setTeamCount(codigo, n).catch((err) => {
      if (err instanceof EscapeUserError) setErrorCantidad(err.message)
      else fallo('No se pudo cambiar la cantidad de equipos')(err)
    })
  }

  const guardarNombre = (id, texto) =>
    setTeamName(codigo, id, texto).catch(fallo('No se pudo guardar el nombre del equipo'))

  const escribirNombre = (id, texto) => {
    const valor = texto.slice(0, maxNameLength)
    setBorradores((b) => ({ ...b, [id]: valor }))
    clearTimeout(timers.current[id])
    timers.current[id] = setTimeout(() => guardarNombre(id, valor), ESPERA_NOMBRE_MS)
  }

  const terminarNombre = (id) => {
    clearTimeout(timers.current[id])
    if (borradores[id] === undefined) return
    guardarNombre(id, borradores[id])
    setBorradores((b) => {
      const resto = { ...b }
      delete resto[id]
      return resto
    })
  }

  const desconectar = (id) => {
    setErrorAccion('')
    setErrorCantidad('')
    releaseTeam(codigo, id).catch(fallo('No se pudo desconectar el equipo'))
  }

  const sinRepresentante = teamsWithoutRepresentative(config, nodos).length
  // Se pueden quitar los equipos sin celular si quedan al menos el mínimo (compactTeams).
  const compactado = compactTeams(config, nodos)
  const compactable = compactado.error ? null : compactado
  // Los que se quitarían: sin celular. Uno con el celular desconectado se queda (puede volver).
  const quitados = compactable ? cantidad - compactable.teamCount : 0

  const pedirInicio = () => {
    setErrorInicio('')
    if (sinRepresentante > 0) setConfirmarInicio(true)
    else iniciar()
  }

  // `quitar`: antes de iniciar, deja solo los equipos con representante (compactTeams).
  const iniciar = async (quitar = false) => {
    setIniciando(true)
    setErrorInicio('')
    try {
      if (quitar) await removeTeamsWithoutRepresentative(codigo)
      await startGame(codigo)
      // Al iniciar, la partida pasa a "playing" y esta antesala se desmonta.
    } catch (err) {
      console.error('No se pudo iniciar el desafío', err)
      setErrorInicio(
        err instanceof EscapeUserError ? err.message : 'No pudimos iniciar el desafío. Revisá la conexión e intentá de nuevo.',
      )
      setIniciando(false)
      setConfirmarInicio(false)
    }
  }

  return (
    <div className="ean">
      <section className="esc-panel ean-seccion" aria-labelledby="ean-cantidad">
        <h2 id="ean-cantidad">Cantidad de equipos</h2>
        <div className="ean-cantidades" role="group" aria-label="Cantidad de equipos">
          {CANTIDADES.map((n) => (
            <button
              key={n}
              type="button"
              className={`ean-cantidad${n === cantidad ? ' ean-cantidad--activa' : ''}`}
              aria-pressed={n === cantidad}
              onClick={() => n !== cantidad && cambiarCantidad(n)}
            >
              {n}
            </button>
          ))}
        </div>
        <p className="ean-ayuda">
          Sala final:{' '}
          {itemsForGame(cantidad).map((item, i) => (
            <span key={item.id} className="ean-item">
              {i > 0 && ' · '}
              <IconoItem item={item} /> {item.name}
            </span>
          ))}
        </p>
        {errorCantidad && (
          <p className="esc-error" role="alert">
            {errorCantidad}
          </p>
        )}
      </section>

      <section className="esc-panel ean-seccion" aria-labelledby="ean-equipos">
        <h2 id="ean-equipos">Equipos y representantes</h2>
        <p className="ean-ayuda">
          Los representantes se conectan escaneando el QR de la presentación. Si un nombre queda vacío, se usa «Equipo N».
        </p>
        <ul className="ean-equipos">
          {equipos.map((eq) => {
            const nodo = nodos[eq.id]
            const presencia = teamPresence(nodo)
            const idCampo = `ean-nombre-${eq.id}`
            return (
              <li key={eq.id} className="ean-equipo">
                <label htmlFor={idCampo} className="ean-numero">
                  Equipo {eq.number}
                </label>
                <input
                  id={idCampo}
                  className="esc-campo"
                  type="text"
                  value={borradores[eq.id] ?? config.teamNames?.[eq.id] ?? ''}
                  placeholder={CONFIG.teams.defaultName(eq.number)}
                  onChange={(e) => escribirNombre(eq.id, e.target.value)}
                  onBlur={() => terminarNombre(eq.id)}
                  onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                  autoComplete="off"
                />
                <span className={`ean-presencia ean-presencia--${presencia}`}>{PRESENCIA[presencia]}</span>
                <button
                  type="button"
                  className="esc-btn ean-desconectar"
                  onClick={() => desconectar(eq.id)}
                  disabled={!nodo?.deviceId}
                  aria-label={`Desconectar al representante de ${eq.name}`}
                >
                  Desconectar
                </button>
              </li>
            )
          })}
        </ul>
        {errorAccion && (
          <p className="esc-error" role="alert">
            {errorAccion}
          </p>
        )}
      </section>

      <section className="esc-panel ean-seccion" aria-labelledby="ean-preguntas">
        <h2 id="ean-preguntas">Preguntas</h2>
        <p>
          {preguntas == null
            ? 'Cargando preguntas…'
            : `Esta partida va a usar ${preguntas === 1 ? 'la pregunta' : `las ${preguntas} preguntas`} del banco.`}{' '}
          <Link to="/escape/preguntas" target="_blank" rel="noopener">
            Editar preguntas
          </Link>
        </p>
        <p className="ean-ayuda">Las preguntas se copian al iniciar: los cambios posteriores en el banco no afectan a esta partida.</p>
      </section>

      <section className="esc-panel ean-seccion" aria-labelledby="ean-ajustes">
        <h2 id="ean-ajustes">Tiempos y puntos</h2>
        <p>
          {ajustes == null ? 'Cargando ajustes…' : settingsSummary(ajustes)}{' '}
          <Link to="/escape/ajustes" target="_blank" rel="noopener">
            Cambiar
          </Link>
        </p>
        <p className="ean-ayuda">
          {ajustes != null && isCustomized(ajustes) ? 'Son valores modificados. ' : ''}
          También se copian al iniciar.
        </p>
      </section>

      <div className="ean-inicio">
        {errorInicio && (
          <p className="esc-error" role="alert">
            {errorInicio}
          </p>
        )}
        <button type="button" className="esc-btn esc-btn--primario ean-iniciar" onClick={pedirInicio} disabled={iniciando}>
          {iniciando ? 'Iniciando…' : 'Iniciar desafío'}
        </button>
        <p className="ean-ayuda">Al iniciar, la cantidad y los nombres de los equipos quedan bloqueados.</p>
      </div>

      {confirmarInicio && (
        <Confirmar
          titulo={`${sinRepresentante === 1 ? 'Hay 1 equipo sin representante' : `Hay ${sinRepresentante} equipos sin representante`}.${compactable ? '' : ' ¿Iniciar igual?'}`}
          mensaje={
            compactable
              ? `Cada equipo recibe una pieza de la sala final: la de un equipo que no juega no la tiene nadie, y los demás van a tener que adivinar ese paso. Si ${quitados === 1 ? 'el equipo que nunca se conectó no va' : `los ${quitados} equipos que nunca se conectaron no van`} a jugar, quitalos: quedan ${compactable.teamCount} equipos y cada uno conserva su nombre. Si van a llegar, iniciá igual: pueden conectarse después.`
              : 'Cada equipo recibe una pieza de la sala final: la de un equipo que no juega no la tiene nadie. Los representantes pueden conectarse después; su tiempo empieza a correr cuando ven la primera pregunta.'
          }
          textoConfirmar="Iniciar igual"
          ocupado={iniciando}
          onConfirmar={() => iniciar(false)}
          onCancelar={() => setConfirmarInicio(false)}
          alternativa={
            compactable
              ? {
                  texto: quitados === 1 ? 'Quitar 1 equipo e iniciar' : `Quitar ${quitados} equipos e iniciar`,
                  onClick: () => iniciar(true),
                }
              : null
          }
        />
      )}
    </div>
  )
}
