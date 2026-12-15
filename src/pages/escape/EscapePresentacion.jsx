import { Navigate, useParams } from 'react-router-dom'
import { CONFIG } from '../../escape/content'
import { normalizeCode } from '../../escape/gameCode'
import { gameTitle } from '../../escape/partidas'
import { usePartida } from '../../escape/usePartida'
import { useTituloPestania } from '../../escape/useTituloPestania'
import QrPanel from '../../components/QrPanel'
import PartidaNoDisponible from '../../components/escape/PartidaNoDisponible'
import './EscapePresentacion.css'

// Vista 1 · Presentación + QR (proyector). En F3 muestra título, nombre, código y QR;
// el avance de los equipos llega en F4–F7. Nunca muestra navegación ni puntajes.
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
  return (
    <div className="split-screen">
      <QrPanel url={`${window.location.origin}/escape/${codigo}/jugar`} label="Escaneá con el celular de tu equipo" />
      <main className="results-panel epr-principal">
        <p className="epr-sala">{CONFIG.title}</p>
        <h1 className="epr-nombre">{titulo}</h1>
        <p className="epr-codigo-etiqueta">Código de la partida</p>
        <p className="epr-codigo" aria-label={`Código ${codigo.split('').join(' ')}`}>
          {codigo}
        </p>
        <p className="epr-ayuda">
          Sin QR: entrá a <strong>{host}/escape/jugar</strong> y escribí el código.
        </p>
        <p className="epr-espera">Esperando que el facilitador inicie el desafío…</p>
      </main>
    </div>
  )
}
