import { useState } from 'react'
import { settingsOf, settingsSummary } from '../../escape/ajustes'
import { addAdjustment, setReview } from '../../escape/escapeDb'
import { challengesOf, formatPoints, teamProgress } from '../../escape/juego'
import { adjustmentList, pendingReviews, teamCards } from '../../escape/panel'
import { podium, scoringNow, tiebreakState } from '../../escape/cierre'
import ControlPartida from './ControlPartida'
import DesempatePanel from './DesempatePanel'
import { getTeams, teamPresence } from '../../escape/teams'
import { useServerNow } from '../../escape/useServerNow'
import PreguntaRevision from './PreguntaRevision'
import TablaPuntajes from './TablaPuntajes'
import SalaFinalPanel from './SalaFinalPanel'
import Referencia from './Referencia'
import './escape-comun.css'
import './PanelJuego.css'

const TODOS = 'todos'

// Panel del facilitador con la partida en juego o finalizada (spec §6.2 a–e y referencia;
// HU-5, HU-8). Todo sale de la partida en vivo: los intentos y argumentos aparecen al
// instante, y el puntaje se recalcula con cada evaluación.
export default function PanelJuego({ codigo, datos }) {
  // Al finalizar, el reloj de los puntajes y de las tarjetas se congela en el cierre.
  const ahora = scoringNow(datos, useServerNow(1000))
  const [filtro, setFiltro] = useState(TODOS)
  const ajustes = settingsOf(datos)
  const equipos = getTeams(datos.config)
  const visibles = filtro === TODOS ? equipos : equipos.filter((e) => e.id === filtro)
  const pendientes = pendingReviews(datos)
  // Orden final: los que escaparon (el ganador del desempate primero) y después el resto.
  const { escaparon, noEscaparon } = podium(datos, ahora, ajustes)
  const filas = [...escaparon, ...noEscaparon]
  const totales = Object.fromEntries(filas.map((f) => [f.teamId, f.total]))
  const nombres = Object.fromEntries(equipos.map((e) => [e.id, e.name]))

  return (
    <div className="pjg">
      <ControlPartida codigo={codigo} status={datos.session?.status} showPodium={datos.session?.showPodium === true} />

      <div className="pjg-barra">
        <p className={`pjg-pendientes${pendientes > 0 ? ' pjg-pendientes--hay' : ''}`} role="status">
          {pendientes === 0
            ? 'No hay argumentos por evaluar'
            : `${pendientes} ${pendientes === 1 ? 'argumento' : 'argumentos'} por evaluar`}
        </p>
        <label className="pjg-filtro">
          <span>Ver</span>
          <select className="esc-campo" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
            <option value={TODOS}>Todos los equipos</option>
            {equipos.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="pjg-ajustes">Tiempos y puntos de esta partida: {settingsSummary(ajustes)}.</p>

      <div className={`pjg-columnas${visibles.length === 1 ? ' pjg-columnas--una' : ''}`}>
        {visibles.map((eq) => {
          const tarjetas = teamCards(datos, eq.id, ahora, ajustes)
          const conectado = teamPresence(datos.teams?.[eq.id]) === 'conectado'
          return (
            <section key={eq.id} className="pjg-columna" aria-labelledby={`pjg-${eq.id}`}>
              <header className="pjg-columna-encabezado">
                <h2 id={`pjg-${eq.id}`}>{eq.name}</h2>
                <span className="pjg-total" title="Puntaje total">
                  {formatPoints(totales[eq.id] ?? 0)}
                </span>
                <p className="pjg-columna-estado">
                  <span className={`pjg-punto${conectado ? ' pjg-punto--si' : ''}`} aria-hidden="true" />
                  {conectado ? 'Conectado' : 'Sin representante'} · {teamProgress(datos, eq.id).estado}
                </p>
              </header>
              {tarjetas.length === 0 ? (
                <p className="pjg-vacio">Todavía no vio ninguna pregunta.</p>
              ) : (
                <div className="pjg-tarjetas">
                  {tarjetas.map((card) => (
                    // La clave incluye el estado: al cambiar, la tarjeta se vuelve a montar
                    // y se destaca con la animación CSS (02 §6).
                    <PreguntaRevision
                      key={`${card.id}-${card.estado}`}
                      card={card}
                      settings={ajustes}
                      onReview={(parcial) => setReview(codigo, eq.id, card.id, parcial)}
                    />
                  ))}
                </div>
              )}
            </section>
          )
        })}
      </div>

      <SalaFinalPanel datos={datos} ajustes={ajustes} />

      <TablaPuntajes
        filas={filas}
        ajustes={adjustmentList(datos)}
        onAjustar={(teamId, puntos, motivo) => addAdjustment(codigo, teamId, puntos, motivo)}
      />

      <DesempatePanel codigo={codigo} estado={tiebreakState(datos, ahora, ajustes)} nombres={nombres} />

      <Referencia challenges={challengesOf(datos)} teamCount={equipos.length} />
    </div>
  )
}
