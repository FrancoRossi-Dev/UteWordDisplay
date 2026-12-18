import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import Icono from '../../components/escape/Icono'
import { CONFIG } from '../../escape/content'
import { normalizeCode } from '../../escape/gameCode'
import { expiresAt } from '../../escape/expiry'
import { formatDateTime, gameTitle, statusLabel } from '../../escape/partidas'
import { usePartida } from '../../escape/usePartida'
import { useTituloPestania } from '../../escape/useTituloPestania'
import EscapeLayout from '../../components/escape/EscapeLayout'
import PinGate from '../../components/escape/PinGate'
import AntesalaConfig from '../../components/escape/AntesalaConfig'
import PanelJuego from '../../components/escape/PanelJuego'
import PartidaNoDisponible from '../../components/escape/PartidaNoDisponible'
import AvisoConexion from '../../components/escape/AvisoConexion'
import '../../components/escape/escape-comun.css'
import './EscapeFacilitador.css'

// Vista 2 · Panel del facilitador (spec §6). Con la partida en espera muestra la antesala;
// después de iniciar, el panel de juego (respuestas en vivo, evaluación y puntajes).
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
    <main className={`efa-contenido${enEspera ? '' : ' efa-contenido--juego'}`}>
      <AvisoConexion texto="No recargues la página: las evaluaciones y los cambios se guardan al volver la señal." />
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
            <Icono de={ArrowLeft} /> Partidas
          </Link>
          <Link className="esc-btn" to={`/escape/${codigo}`} target="_blank" rel="noopener">
            Abrir presentación
          </Link>
        </div>
      </header>

      {enEspera ? <AntesalaConfig codigo={codigo} datos={datos} /> : <PanelJuego codigo={codigo} datos={datos} />}
    </main>
  )
}
