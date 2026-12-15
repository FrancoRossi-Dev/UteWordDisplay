import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CONFIG } from '../../escape/content'
import { activeGames, expiresText, formatDateTime, gameTitle, statusLabel } from '../../escape/partidas'
import { createGame, deleteGame, ensureBankSeeded, listGames, sweepExpiredGames } from '../../escape/escapeDb'
import { useServerNow } from '../../escape/useServerNow'
import { useTituloPestania } from '../../escape/useTituloPestania'
import EscapeLayout from '../../components/escape/EscapeLayout'
import PinGate from '../../components/escape/PinGate'
import Confirmar from '../../components/escape/Confirmar'
import '../../components/escape/escape-comun.css'
import './EscapePartidas.css'

const ERROR_GUARDADO = 'No pudimos guardar. Revisá la conexión e intentá de nuevo.'

// Vista 0 · Partidas: crear y listar (spec §2, HU-10, HU-11, HU-12).
export default function EscapePartidas() {
  useTituloPestania(`Partidas · ${CONFIG.title}`)
  return (
    <EscapeLayout>
      <div className="epa-page">
        <PinGate titulo="Partidas del desafío">
          <ListaDePartidas />
        </PinGate>
      </div>
    </EscapeLayout>
  )
}

function ListaDePartidas() {
  const ahora = useServerNow(30_000)
  const [indice, setIndice] = useState(null)
  const [errorCarga, setErrorCarga] = useState(false)
  const [nombre, setNombre] = useState('')
  const [creando, setCreando] = useState(false)
  const [creada, setCreada] = useState(null)
  const [errorAccion, setErrorAccion] = useState('')
  const [aEliminar, setAEliminar] = useState(null)
  const [eliminando, setEliminando] = useState(false)
  const limpiezaHecha = useRef(false)

  useEffect(
    () =>
      listGames(setIndice, (err) => {
        console.error('No se pudo leer la lista de partidas', err)
        setErrorCarga(true)
      }),
    [],
  )

  // Limpieza de partidas vencidas: una vez por apertura, con la hora del servidor.
  useEffect(() => {
    if (ahora == null || limpiezaHecha.current) return
    limpiezaHecha.current = true
    sweepExpiredGames(ahora).catch((err) => console.error('No se pudieron borrar las partidas vencidas', err))
  }, [ahora])

  const crear = async (e) => {
    e.preventDefault()
    if (creando) return
    setCreando(true)
    setErrorAccion('')
    try {
      await ensureBankSeeded()
      const codigo = await createGame(nombre)
      setCreada(codigo)
      setNombre('')
    } catch (err) {
      console.error('No se pudo crear la partida', err)
      setErrorAccion(ERROR_GUARDADO)
    } finally {
      setCreando(false)
    }
  }

  const eliminar = async () => {
    setEliminando(true)
    setErrorAccion('')
    try {
      await deleteGame(aEliminar.code)
      if (creada === aEliminar.code) setCreada(null)
    } catch (err) {
      console.error('No se pudo eliminar la partida', err)
      setErrorAccion(ERROR_GUARDADO)
    } finally {
      setEliminando(false)
      setAEliminar(null)
    }
  }

  if (errorCarga) {
    return (
      <p className="esc-estado esc-panel" role="alert">
        No pudimos cargar las partidas. Revisá la conexión y recargá la página.
      </p>
    )
  }

  const partidas = indice && ahora != null ? activeGames(indice, ahora) : null

  return (
    <main className="epa-contenido">
      <header>
        <p className="epa-sala">{CONFIG.title}</p>
        <h1 className="epa-titulo">Partidas</h1>
        <p className="epa-subtitulo">
          Cada taller juega su propia partida, con su código. Las partidas duran {CONFIG.gameTtlDays} días y
          después se borran solas.
        </p>
      </header>

      <form className="esc-panel epa-crear" onSubmit={crear} noValidate>
        <label htmlFor="epa-nombre" className="epa-etiqueta">
          Nombre de la partida (opcional)
        </label>
        <div className="epa-crear-fila">
          <input
            id="epa-nombre"
            className="esc-campo"
            type="text"
            value={nombre}
            onChange={(e) => setNombre(e.target.value.slice(0, CONFIG.gameNameMaxLength))}
            placeholder="Por ejemplo: Taller Paysandú – mañana"
            autoComplete="off"
          />
          <button type="submit" className="esc-btn esc-btn--primario" disabled={creando}>
            {creando ? 'Creando…' : 'Crear partida'}
          </button>
        </div>
        {creada && (
          <p className="epa-creada" role="status">
            Partida <strong>{creada}</strong> creada. Abrí la presentación para mostrar el QR.
          </p>
        )}
      </form>

      {errorAccion && (
        <p className="esc-error" role="alert">
          {errorAccion}
        </p>
      )}

      <section className="esc-panel epa-seccion" aria-labelledby="epa-lista-titulo">
        <h2 id="epa-lista-titulo">Partidas vigentes</h2>
        {partidas == null ? (
          <p className="esc-estado">Cargando partidas…</p>
        ) : partidas.length === 0 ? (
          <p className="esc-estado">Todavía no hay partidas. Creá la primera con «Crear partida».</p>
        ) : (
          <ul className="epa-lista">
            {partidas.map((p) => (
              <li key={p.code} className={`epa-item${p.code === creada ? ' epa-item--nueva' : ''}`}>
                <span className="epa-codigo" aria-label={`Código ${p.code.split('').join(' ')}`}>
                  {p.code}
                </span>
                <div className="epa-datos">
                  <p className="epa-nombre">{gameTitle(p, p.code)}</p>
                  <p className="epa-detalle">
                    Creada el {formatDateTime(p.createdAt)} · {expiresText(p.createdAt, ahora)}
                  </p>
                </div>
                <span className={`epa-estado epa-estado--${p.status ?? 'lobby'}`}>{statusLabel(p.status)}</span>
                <div className="epa-acciones">
                  <button
                    type="button"
                    className="esc-btn"
                    disabled
                    title="El panel del facilitador llega en la próxima etapa."
                  >
                    Abrir panel
                  </button>
                  <Link className="esc-btn" to={`/escape/${p.code}`} target="_blank" rel="noopener">
                    Abrir presentación
                  </Link>
                  <button
                    type="button"
                    className="esc-btn esc-btn--peligro"
                    onClick={() => setAEliminar(p)}
                    aria-label={`Eliminar la partida ${p.code}`}
                  >
                    Eliminar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {aEliminar && (
        <Confirmar
          titulo={`¿Eliminar la partida ${aEliminar.code}?`}
          mensaje="Se borran sus equipos, respuestas y puntajes. No afecta a las demás partidas. No se puede deshacer."
          textoConfirmar="Eliminar"
          peligroso
          ocupado={eliminando}
          onConfirmar={eliminar}
          onCancelar={() => setAEliminar(null)}
        />
      )}
    </main>
  )
}
