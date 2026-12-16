import { Link, Navigate, useParams } from 'react-router-dom'
import { CONFIG } from '../../escape/content'
import { normalizeCode } from '../../escape/gameCode'
import { expiresAt } from '../../escape/expiry'
import { formatDateTime, gameTitle, statusLabel } from '../../escape/partidas'
import { getTeams, teamPresence } from '../../escape/teams'
import { teamProgress } from '../../escape/juego'
import { settingsOf, settingsSummary } from '../../escape/ajustes'
import { usePartida } from '../../escape/usePartida'
import { useTituloPestania } from '../../escape/useTituloPestania'
import EscapeLayout from '../../components/escape/EscapeLayout'
import PinGate from '../../components/escape/PinGate'
import AntesalaConfig from '../../components/escape/AntesalaConfig'
import PartidaNoDisponible from '../../components/escape/PartidaNoDisponible'
import '../../components/escape/escape-comun.css'
import './EscapeFacilitador.css'

// Vista 2 · Panel del facilitador (spec §6). Con la partida en espera muestra la antesala;
// después de iniciar, el panel de juego (respuestas en vivo: F6).
export default function EscapeFacilitador() {
  const { codigo: param } = useParams()
  const codigo = normalizeCode(param)
  useTituloPestania(`Panel ${codigo} · ${CONFIG.title}`)
  if (param !== codigo) return <Navigate to={`/escape/${codigo}/facilitador`} replace />
  return (
    <EscapeLayout>
      <div className="efa-page">
        <PinGate titulo="Panel del facilitador">
          <Panel codigo={codigo} />
        </PinGate>
      </div>
    </EscapeLayout>
  )
}

function Panel({ codigo }) {
  const { estado, datos } = usePartida(codigo)

  if (estado === 'cargando') return <p className="esc-estado">Cargando partida…</p>
  if (estado === 'no-disponible') return <PartidaNoDisponible />

  const status = datos.session?.status ?? 'lobby'
  const enEspera = status === 'lobby'

  return (
    <main className="efa-contenido">
      <header className="efa-encabezado">
        <div>
          <p className="efa-sala">
            {CONFIG.title} · {enEspera ? 'Antesala' : statusLabel(status)}
          </p>
          <h1 className="efa-titulo">{gameTitle(datos.meta, codigo)}</h1>
          <p className="efa-detalle">
            Código <strong className="efa-codigo">{codigo}</strong> · Vence el {formatDateTime(expiresAt(datos.meta.createdAt))}
          </p>
        </div>
        <div className="efa-acciones">
          <Link className="esc-btn" to="/escape">
            ← Partidas
          </Link>
          <Link className="esc-btn" to={`/escape/${codigo}`} target="_blank" rel="noopener">
            Abrir presentación
          </Link>
        </div>
      </header>

      {enEspera ? <AntesalaConfig codigo={codigo} datos={datos} /> : <EnJuego datos={datos} />}
    </main>
  )
}

// Marcador provisorio hasta F6 (respuestas en vivo, evaluación y puntajes).
function EnJuego({ datos }) {
  const equipos = getTeams(datos.config)
  return (
    <section className="esc-panel efa-en-juego" aria-labelledby="efa-en-juego">
      <h2 id="efa-en-juego">El desafío está en juego</h2>
      <p className="efa-ayuda">
        Se copiaron {datos.challenges?.length ?? 0} preguntas del banco. La configuración de equipos quedó bloqueada.
      </p>
      <p className="efa-ayuda">Tiempos y puntos de esta partida: {settingsSummary(settingsOf(datos))}.</p>
      <ul className="efa-equipos">
        {equipos.map((eq) => {
          const conectado = teamPresence(datos.teams?.[eq.id]) === 'conectado'
          return (
            <li key={eq.id}>
              <strong>{eq.name}</strong> · {conectado ? 'Conectado' : 'Sin representante'} ·{' '}
              {teamProgress(datos, eq.id).estado}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
