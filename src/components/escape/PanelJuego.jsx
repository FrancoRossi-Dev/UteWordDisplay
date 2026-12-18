import { useEffect, useRef, useState } from 'react'
import { settingsOf, settingsSummary } from '../../escape/ajustes'
import { addAdjustment, setReview } from '../../escape/escapeDb'
import { challengesOf, formatPoints, teamProgress } from '../../escape/juego'
import { adjustmentList, pendingReviews, stableOrder, teamCards } from '../../escape/panel'
import { podium, scoringNow, tiebreakState } from '../../escape/cierre'
import { TIEBREAK_KEY, displayLetter, itemReceivers, questionOrder } from '../../escape/barajar'
import { teamIds } from '../../escape/content'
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

      {/* Resumen general arriba (puntajes y sala final), y después las columnas para evaluar. */}
      <TablaPuntajes
        filas={filas}
        ajustes={adjustmentList(datos)}
        onAjustar={(teamId, puntos, motivo) => addAdjustment(codigo, teamId, puntos, motivo)}
      />

      <SalaFinalPanel datos={datos} ajustes={ajustes} />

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
        {visibles.map((eq) => (
          <ColumnaEquipo
            key={eq.id}
            equipo={eq}
            tarjetas={teamCards(datos, eq.id, ahora, ajustes)}
            conectado={teamPresence(datos.teams?.[eq.id]) === 'conectado'}
            estado={teamProgress(datos, eq.id).estado}
            total={totales[eq.id] ?? 0}
            ajustes={ajustes}
            onReview={(cardId, parcial) => setReview(codigo, eq.id, cardId, parcial)}
            ordenDe={(cardId) => questionOrder(datos, eq.id, cardId)}
          />
        ))}
      </div>

      <DesempatePanel
        codigo={codigo}
        estado={tiebreakState(datos, ahora, ajustes)}
        nombres={nombres}
        pendientes={pendientes}
        letra={(teamId, key) => displayLetter(questionOrder(datos, teamId, TIEBREAK_KEY), key)}
      />

      <Referencia
        challenges={challengesOf(datos)}
        teamCount={equipos.length}
        receptores={itemReceivers(datos, teamIds(equipos.length))}
      />
    </div>
  )
}

// Columna de un equipo. Recuerda el orden en que mostró sus tarjetas para que evaluar no
// las mueva debajo del cursor (stableOrder); una pregunta o un argumento nuevo del equipo
// sí reordena. La clave de cada tarjeta es la pregunta: evaluarla no la vuelve a montar,
// así el botón conserva el foco.
function ColumnaEquipo({ equipo, tarjetas, conectado, estado, total, ajustes, onReview, ordenDe }) {
  const mostradas = useRef([])
  const ordenadas = stableOrder(mostradas.current, tarjetas)
  useEffect(() => {
    mostradas.current = ordenadas.map(({ id, estado: e }) => ({ id, estado: e }))
  })

  return (
    <section className="pjg-columna" aria-labelledby={`pjg-${equipo.id}`}>
      <header className="pjg-columna-encabezado">
        <h2 id={`pjg-${equipo.id}`}>{equipo.name}</h2>
        <span className="pjg-total" title="Puntaje total">
          {formatPoints(total)}
        </span>
        <p className="pjg-columna-estado">
          <span className={`pjg-punto${conectado ? ' pjg-punto--si' : ''}`} aria-hidden="true" />
          {conectado ? 'Conectado' : 'Sin representante'} · {estado}
        </p>
      </header>
      {ordenadas.length === 0 ? (
        <p className="pjg-vacio">Todavía no vio ninguna pregunta.</p>
      ) : (
        <div className="pjg-tarjetas">
          {ordenadas.map((card) => (
            <PreguntaRevision
              key={card.id}
              card={card}
              settings={ajustes}
              orden={ordenDe(card.id)}
              onReview={(parcial) => onReview(card.id, parcial)}
            />
          ))}
        </div>
      )}
    </section>
  )
}
