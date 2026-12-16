import { NavLink } from 'react-router-dom'
import { CONFIG } from '../../escape/content'
import './EscapeLayout.css'

// Navegación del desafío para las pantallas del facilitador (partidas, preguntas, panel).
// La presentación (proyector) y el celular NO la usan: no deben mostrar navegación.
// `disponible: false` = la ruta todavía no existe; se muestra sin link.
const SECCIONES = [
  { to: '/escape', texto: 'Partidas', icono: '🗂️', disponible: true },
  { to: '/escape/preguntas', texto: 'Preguntas', icono: '📝', disponible: true },
  { to: '/escape/ajustes', texto: 'Ajustes', icono: '⚙️', disponible: true },
]

export default function EscapeLayout({ children }) {
  return (
    <div className="el-layout">
      <aside className="el-barra">
        <p className="el-marca">
          <span aria-hidden="true">🔐</span> {CONFIG.title}
        </p>
        <nav aria-label="Secciones del desafío">
          <ul className="el-lista">
            {SECCIONES.map(({ to, texto, icono, disponible }) => (
              <li key={to}>
                {disponible ? (
                  <NavLink
                    to={to}
                    end
                    className={({ isActive }) => `el-item${isActive ? ' el-item--activo' : ''}`}
                  >
                    <span className="el-icono" aria-hidden="true">{icono}</span>
                    {texto}
                  </NavLink>
                ) : (
                  <span className="el-item el-item--pronto" aria-disabled="true">
                    <span className="el-icono" aria-hidden="true">{icono}</span>
                    {texto}
                    <span className="el-pronto">pronto</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <NavLink to="/" className="el-item el-volver">
          <span className="el-icono" aria-hidden="true">←</span>
          Volver al inicio
        </NavLink>
      </aside>
      <div className="el-contenido">{children}</div>
    </div>
  )
}
