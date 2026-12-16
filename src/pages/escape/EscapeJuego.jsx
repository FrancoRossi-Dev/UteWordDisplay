import { useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { CONFIG } from '../../escape/content'
import { normalizeCode } from '../../escape/gameCode'
import { gameTitle } from '../../escape/partidas'
import { getTeams, phoneState } from '../../escape/teams'
import { claimTeam, releaseTeam } from '../../escape/escapeDb'
import { usePartida } from '../../escape/usePartida'
import { useTeamDevice } from '../../escape/useTeamDevice'
import { usePresencia } from '../../escape/usePresencia'
import { useTituloPestania } from '../../escape/useTituloPestania'
import PartidaNoDisponible from '../../components/escape/PartidaNoDisponible'
import '../../components/escape/escape-comun.css'
import './EscapeJuego.css'

const ERROR_CONEXION = 'No pudimos conectarnos. Revisá la conexión e intentá de nuevo.'

// Vista 3 · Cuestionario (celular del representante). En F4: elegir equipo y esperar el
// inicio (spec §4 pasos 1 y 2, HU-1). Las preguntas llegan en F5.
export default function EscapeJuego() {
  const { codigo: param } = useParams()
  const codigo = normalizeCode(param)
  if (param !== codigo) return <Navigate to={`/escape/${codigo}/jugar`} replace />
  // key: el equipo guardado se lee una vez por partida (useTeamDevice).
  return <Juego key={codigo} codigo={codigo} />
}

function Juego({ codigo }) {
  const { estado, datos } = usePartida(codigo)
  const { deviceId, teamId, setTeamId } = useTeamDevice(codigo)
  const fase = datos ? phoneState(datos, teamId, deviceId) : null
  usePresencia(codigo, teamId, deviceId, fase === 'esperando' || fase === 'en-juego')
  useTituloPestania(`${datos ? gameTitle(datos.meta, codigo) : CONFIG.title} · Celular`)

  if (estado === 'cargando') return <p className="ej-cargando">Cargando partida…</p>
  if (estado === 'no-disponible') return <PartidaNoDisponible />

  const equipos = getTeams(datos.config)
  const miEquipo = equipos.find((t) => t.id === teamId)

  return (
    <div className="ej-page">
      <p className="ej-sala">{CONFIG.title}</p>
      {fase === 'elegir-equipo' && (
        <ElegirEquipo
          codigo={codigo}
          equipos={equipos}
          nodos={datos.teams ?? {}}
          deviceId={deviceId}
          anterior={miEquipo}
          onElegido={setTeamId}
        />
      )}
      {fase === 'esperando' && (
        <Esperando codigo={codigo} equipo={miEquipo} onCambiar={() => setTeamId(null)} />
      )}
      {fase === 'en-juego' && (
        <section className="ej-centro">
          <p className="ej-equipo-etiqueta">Representante de</p>
          <p className="ej-equipo-nombre">{miEquipo.name}</p>
          <h1 className="ej-titulo">¡El desafío comenzó!</h1>
        </section>
      )}
    </div>
  )
}

function ElegirEquipo({ codigo, equipos, nodos, deviceId, anterior, onElegido }) {
  const [ocupado, setOcupado] = useState(null) // equipo con otro celular, esperando confirmación
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  // ¿Por qué volvió a esta pantalla? (el equipo guardado ya no es suyo)
  const aviso = anterior
    ? nodos[anterior.id]?.deviceId
      ? `Otro celular pasó a ser el representante de ${anterior.name}.`
      : `El facilitador liberó a ${anterior.name}. Elegí tu equipo de nuevo.`
    : null

  const tomar = async (equipo) => {
    if (guardando) return
    setGuardando(true)
    setError('')
    try {
      if (await claimTeam(codigo, equipo.id, deviceId)) {
        onElegido(equipo.id)
        return
      }
      setError(ERROR_CONEXION)
    } catch (err) {
      console.error('No se pudo tomar el equipo', err)
      setError(ERROR_CONEXION)
    }
    setGuardando(false)
    setOcupado(null)
  }

  const elegir = (equipo) => {
    const otro = nodos[equipo.id]?.deviceId
    if (otro && otro !== deviceId) setOcupado(equipo)
    else tomar(equipo)
  }

  if (ocupado) {
    return (
      <section className="ej-centro" aria-live="polite">
        <h1 className="ej-titulo">{ocupado.name}</h1>
        <p className="esc-aviso ej-aviso">Este equipo ya tiene un representante conectado.</p>
        <p className="ej-texto">
          Si el representante cambió de celular, pueden seguir en este. El otro celular deja de participar.
        </p>
        {error && (
          <p className="esc-error" role="alert">
            {error}
          </p>
        )}
        <button type="button" className="esc-btn esc-btn--primario ej-boton" onClick={() => tomar(ocupado)} disabled={guardando}>
          {guardando ? 'Conectando…' : 'Continuar en este celular'}
        </button>
        <button type="button" className="esc-btn ej-boton" onClick={() => setOcupado(null)} disabled={guardando}>
          Elegir otro equipo
        </button>
      </section>
    )
  }

  return (
    <section className="ej-elegir">
      <h1 className="ej-titulo">¿De qué equipo sos representante?</h1>
      {aviso && (
        <p className="esc-aviso ej-aviso" role="status">
          {aviso}
        </p>
      )}
      {error && (
        <p className="esc-error" role="alert">
          {error}
        </p>
      )}
      <ul className="ej-equipos">
        {equipos.map((eq) => {
          const tomado = Boolean(nodos[eq.id]?.deviceId) && nodos[eq.id].deviceId !== deviceId
          return (
            <li key={eq.id}>
              <button
                type="button"
                className={`ej-equipo${tomado ? ' ej-equipo--tomado' : ''}`}
                onClick={() => elegir(eq)}
                disabled={guardando}
              >
                <span className="ej-equipo-nombre-boton">{eq.name}</span>
                {tomado && <span className="ej-equipo-marca">Ya tiene representante</span>}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Esperando({ codigo, equipo, onCambiar }) {
  // Primero se olvida el equipo en este celular (así no aparece el aviso de "liberado")
  // y después se libera en la base. Si la liberación falla, el equipo queda tomado por
  // este mismo celular: puede volver a elegirlo sin aviso.
  const cambiar = () => {
    onCambiar()
    releaseTeam(codigo, equipo.id).catch((err) => console.error('No se pudo liberar el equipo', err))
  }

  return (
    <section className="ej-centro">
      <p className="ej-equipo-etiqueta">Sos representante de</p>
      <p className="ej-equipo-nombre">{equipo.name}</p>
      <p className="ej-espera" role="status">
        Esperando que el facilitador inicie el desafío…
      </p>
      <p className="ej-texto">Dejen esta pantalla abierta: las preguntas aparecen acá.</p>
      <button type="button" className="esc-btn ej-boton-chico" onClick={cambiar}>
        No es mi equipo: elegir otro
      </button>
    </section>
  )
}
