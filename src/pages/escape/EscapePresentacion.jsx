import { Navigate, useParams } from 'react-router-dom'
import { CONFIG } from '../../escape/content'
import { normalizeCode } from '../../escape/gameCode'
import { gameTitle } from '../../escape/partidas'
import { getTeams, gridColumns, teamPresence } from '../../escape/teams'
import { teamProgress } from '../../escape/juego'
import { usePartida } from '../../escape/usePartida'
import { useTituloPestania } from '../../escape/useTituloPestania'
import QrPanel from '../../components/QrPanel'
import AvanceEquipo from '../../components/escape/AvanceEquipo'
import PartidaNoDisponible from '../../components/escape/PartidaNoDisponible'
import './EscapePresentacion.css'

// Vista 1 · Presentación + QR (proyector): título, nombre, código, QR y una tarjeta por
// equipo con su conexión y su avance (sin aciertos ni puntajes).
// Nunca muestra navegación ni puntajes.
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
  const enEspera = (datos.session?.status ?? 'lobby') === 'lobby'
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

        <p className={`epr-espera${enEspera ? '' : ' epr-espera--en-juego'}`}>
          {enEspera ? 'Esperando que el facilitador inicie el desafío…' : '¡El desafío comenzó!'}
        </p>
      </main>
    </div>
  )
}
