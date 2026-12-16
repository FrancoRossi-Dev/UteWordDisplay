import { Navigate, useParams } from 'react-router-dom'
import { CONFIG } from '../../escape/content'
import { normalizeCode } from '../../escape/gameCode'
import { gameTitle } from '../../escape/partidas'
import { getTeams, gridColumns, teamPresence } from '../../escape/teams'
import { teamProgress } from '../../escape/juego'
import { podium, scoringNow } from '../../escape/cierre'
import { settingsOf } from '../../escape/ajustes'
import Podio from '../../components/escape/Podio'
import { usePartida } from '../../escape/usePartida'
import { useTituloPestania } from '../../escape/useTituloPestania'
import QrPanel from '../../components/QrPanel'
import AvanceEquipo from '../../components/escape/AvanceEquipo'
import PartidaNoDisponible from '../../components/escape/PartidaNoDisponible'
import './EscapePresentacion.css'

// Vista 1 · Presentación + QR (proyector): título, nombre, código, QR y una tarjeta por
// equipo con su conexión y su avance (sin aciertos ni puntajes). Al final, si el
// facilitador lo muestra, el podio: es lo único que muestra puntajes (HU-7 CA2).
// Nunca muestra navegación.
export default function EscapePresentacion() {
  const { codigo: param } = useParams()
  const codigo = normalizeCode(param)
  const { estado, datos } = usePartida(codigo)
  const titulo = datos ? gameTitle(datos.meta, codigo) : CONFIG.title
  useTituloPestania(`${titulo} · Presentación`)

  if (param !== codigo) return <Navigate to={`/escape/${codigo}`} replace />
  if (estado === 'cargando') return <p className="epr-cargando">Cargando partida…</p>
  if (estado === 'no-disponible') return <PartidaNoDisponible />

  const host = window.location.host
  const equipos = getTeams(datos.config)
  const status = datos.session?.status ?? 'lobby'
  const enEspera = status === 'lobby'
  // El podio (con puntajes) solo con la partida finalizada y cuando el facilitador lo muestra.
  // Los puntajes se calculan al momento del cierre (scoringNow sin reloj → endedAt).
  if (status === 'finished' && datos.session?.showPodium === true) {
    return (
      <main className="epr-podio">
        <p className="epr-sala">{CONFIG.title}</p>
        <h1 className="epr-nombre">{titulo}</h1>
        <Podio podio={podium(datos, scoringNow(datos, null), settingsOf(datos))} />
      </main>
    )
  }
  const tiebreakActivo = datos.session?.tiebreak?.active === true
  const mensaje = enEspera
    ? 'Esperando que el facilitador inicie el desafío…'
    : status === 'finished'
      ? tiebreakActivo
        ? '¡Desempate en curso!'
        : 'El desafío terminó'
      : '¡El desafío comenzó!'
  return (
    <div className="split-screen">
      <QrPanel url={`${window.location.origin}/escape/${codigo}/jugar`} label="Escaneá con el celular de tu equipo" />
      <main className="results-panel epr-principal">
        <header className="epr-encabezado">
          <p className="epr-sala">{CONFIG.title}</p>
          <h1 className="epr-nombre">{titulo}</h1>
          <div className="epr-codigo-fila">
            <p className="epr-codigo-etiqueta">Código de la partida</p>
            <p className="epr-codigo" aria-label={`Código ${codigo.split('').join(' ')}`}>
              {codigo}
            </p>
          </div>
          <p className="epr-ayuda">
            Sin QR: entrá a <strong>{host}/escape/jugar</strong> y escribí el código.
          </p>
        </header>

        <section
          className="epr-equipos"
          style={{ '--epr-columnas': gridColumns(equipos.length) }}
          aria-label="Equipos"
        >
          {equipos.map((eq) => (
            <AvanceEquipo
              key={eq.id}
              equipo={eq}
              presencia={teamPresence(datos.teams?.[eq.id])}
              progreso={teamProgress(datos, eq.id)}
            />
          ))}
        </section>

        <p className={`epr-espera${enEspera ? '' : ' epr-espera--en-juego'}`}>{mensaje}</p>
      </main>
    </div>
  )
}
