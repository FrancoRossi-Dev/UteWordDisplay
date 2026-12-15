import { Link } from 'react-router-dom'
import { CONFIG } from '../../escape/content'
import './escape-comun.css'

// Partida vencida, eliminada o inexistente (spec §2, HU-12 CA4).
export default function PartidaNoDisponible({ conIngresarCodigo = false }) {
  return (
    <div className="esc-no-disponible esc-panel" role="alert">
      <span className="esc-no-disponible-icono" aria-hidden="true">⌛</span>
      <p className="esc-no-disponible-titulo">Esta partida ya no está disponible.</p>
      <p>Las partidas duran {CONFIG.gameTtlDays} días.</p>
      {conIngresarCodigo && (
        <Link className="esc-btn" to="/escape/jugar">
          Ingresar otro código
        </Link>
      )}
    </div>
  )
}
