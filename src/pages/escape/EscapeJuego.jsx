import { useEffect, useState } from 'react'
import { LockKeyhole, Trophy } from 'lucide-react'
import { IlustracionVictoria } from '../../components/escape/Ilustraciones'
import Icono from '../../components/escape/Icono'
import { Navigate, useParams } from 'react-router-dom'
import { CONFIG } from '../../escape/content'
import { normalizeCode } from '../../escape/gameCode'
import { gameTitle } from '../../escape/partidas'
import { getTeams, ownTeamId, sameTeamName, teamPresence } from '../../escape/teams'
import { currentQuestion, formatPoints, phoneState } from '../../escape/juego'
import { computeScore } from '../../escape/scoring'
import { settingsOf } from '../../escape/ajustes'
import { claimTeam, releaseTeam } from '../../escape/escapeDb'
import { usePartida } from '../../escape/usePartida'
import { useServerNow } from '../../escape/useServerNow'
import { useTeamDevice } from '../../escape/useTeamDevice'
import { usePresencia } from '../../escape/usePresencia'
import { useTituloPestania } from '../../escape/useTituloPestania'
import PartidaNoDisponible from '../../components/escape/PartidaNoDisponible'
import AvisoConexion from '../../components/escape/AvisoConexion'
import PreguntaEnJuego from '../../components/escape/PreguntaEnJuego'
import SalaFinal from '../../components/escape/SalaFinal'
import DesempateCelular from '../../components/escape/DesempateCelular'
import { formatDuration, teamSummary } from '../../escape/salaFinal'
import { TIEBREAK_KEY, questionOrder } from '../../escape/barajar'
import '../../components/escape/escape-comun.css'
import '../../components/escape/SalaFinal.css'
import './EscapeJuego.css'

const ERROR_CONEXION = 'No pudimos conectarnos. Revisá la conexión e intentá de nuevo.'

// Vista 3 · Cuestionario (celular del representante): elegir equipo, esperar el inicio y
// responder y argumentar cada pregunta, la sala final y la pantalla de finalización
// (spec §4 pasos 1 a 7; HU-1 a HU-4, HU-6, HU-8): también el desempate y el fin.
export default function EscapeJuego() {
  const { codigo: param } = useParams()
  const codigo = normalizeCode(param)
  if (param !== codigo) return <Navigate to={`/escape/${codigo}/jugar`} replace />
  // key: el equipo guardado se lee una vez por partida (useTeamDevice).
  return <Juego key={codigo} codigo={codigo} />
}

function Juego({ codigo }) {
  const { estado, datos } = usePartida(codigo)
  const { deviceId, teamId: guardado, setTeamId } = useTeamDevice(codigo)
  // Si el facilitador quitó equipos sin representante, el de este celular pudo cambiar de
  // número: se usa el nuevo y se guarda (ownTeamId).
  const teamId = datos ? ownTeamId(datos.teams, guardado, deviceId) : guardado
  useEffect(() => {
    if (teamId !== guardado) setTeamId(teamId)
  }, [teamId, guardado, setTeamId])
  const fase =datos ? phoneState(datos, teamId, deviceId) : null
  usePresencia(codigo, teamId, deviceId, fase != null && fase !== 'elegir-equipo')
  useTituloPestania(`${datos ? gameTitle(datos.meta, codigo) : CONFIG.title} · Celular`)

  if (estado === 'cargando') return <p className="ej-cargando">Cargando partida…</p>
  if (estado === 'no-disponible') return <PartidaNoDisponible />

  const equipos = getTeams(datos.config)
  const miEquipo = equipos.find((t) => t.id === teamId)

  return (
    <div className="ej-page">
      <AvisoConexion />
      <header className="ej-cabecera">
        <span className="ej-cabecera-sala">
          <Icono de={LockKeyhole} /> {CONFIG.title}
        </span>
        {miEquipo && fase !== 'elegir-equipo' && <span className="ej-cabecera-equipo">{miEquipo.name}</span>}
      </header>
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
      {fase !== 'elegir-equipo' && fase !== 'esperando' && (
        <EnJuego codigo={codigo} datos={datos} teamId={teamId} fase={fase} equipo={miEquipo} />
      )}
    </div>
  )
}

function EnJuego({ codigo, datos, teamId, fase, equipo }) {
  const ahora = useServerNow(250)
  const pregunta = currentQuestion(datos, teamId)
  const ajustes = settingsOf(datos) // los que copió la partida al iniciar

  return (
    <>
      {pregunta && (fase === 'respondiendo' || fase === 'argumentando' || fase === 'argumento-enviado') ? (
        <PreguntaEnJuego
          key={pregunta.challenge.id}
          codigo={codigo}
          teamId={teamId}
          fase={fase}
          pregunta={pregunta}
          ajustes={ajustes}
          ahora={ahora}
          orden={questionOrder(datos, teamId, pregunta.challenge.id)}
        />
      ) : fase === 'sala-final' ? (
        <SalaFinal codigo={codigo} teamId={teamId} datos={datos} ajustes={ajustes} />
      ) : fase === 'desempate' || fase === 'desempate-enviado' ? (
        <DesempateCelular
          codigo={codigo}
          teamId={teamId}
          pregunta={datos.tiebreaker ?? null}
          enviado={fase === 'desempate-enviado'}
          orden={questionOrder(datos, teamId, TIEBREAK_KEY)}
        />
      ) : fase === 'escapamos' ? (
        <Escaparon
          resumen={teamSummary(datos, teamId)}
          terminado={datos.session?.status === 'finished'}
          ganoDesempate={datos.session?.tiebreak?.winnerId === teamId}
        />
      ) : (
        <section className="ej-centro">
          <p className="ej-equipo-etiqueta">Representante de</p>
          <p className="ej-equipo-nombre">{equipo.name}</p>
          <h1 className="ej-titulo">El desafío terminó</h1>
          <p className="ej-texto">No llegaron a escapar esta vez. ¡Gracias por participar! Miren la pantalla para ver el podio.</p>
        </section>
      )}
      {import.meta.env.DEV && <DepuracionPuntaje datos={datos} teamId={teamId} ajustes={ajustes} ahora={ahora} />}
    </>
  )
}

// Pantalla de finalización (spec §4 paso 6). F10: sin puesto de salida ni puntos (los
// argumentos los evalúa el facilitador y el resultado se ve en el podio); solo datos del
// propio equipo: tiempo, correctas al primer intento e intentos incorrectos.
function Escaparon({ resumen, terminado, ganoDesempate }) {
  const { tiempoMs, primerIntento, preguntas, erroresPreguntas, erroresSala } = resumen
  const errores = erroresPreguntas + erroresSala
  return (
    <section className="pej sf-escaparon" aria-live="polite">
      <div className="sf-escaparon-icono">
        <IlustracionVictoria className="sf-escaparon-ilu" />
      </div>
      <h1 className="sf-escaparon-titulo">¡Escaparon!</h1>
      <dl className="sf-resumen">
        {tiempoMs != null && (
          <div className="sf-dato">
            <dt>Tiempo</dt>
            <dd>{formatDuration(tiempoMs)}</dd>
          </div>
        )}
        <div className="sf-dato">
          <dt>Correctas al primer intento</dt>
          <dd>
            {primerIntento} de {preguntas}
          </dd>
        </div>
        <div className="sf-dato">
          <dt>Intentos incorrectos</dt>
          <dd>{errores}</dd>
          {errores > 0 && (
            <dd className="sf-dato-detalle">
              {erroresPreguntas} en las preguntas · {erroresSala} en la sala final
            </dd>
          )}
        </div>
      </dl>
      {ganoDesempate && (
        <p className="sf-escaparon-desempate">
          <Icono de={Trophy} /> ¡Ganaron el desempate!
        </p>
      )}
      <p className="ej-texto">
        {terminado ? 'El desafío terminó. Miren la pantalla para ver el podio.' : 'Esperen a que el facilitador cierre el desafío.'}
      </p>
    </section>
  )
}

// Solo en desarrollo (04 §F5): el puntaje del equipo, para comprobar que el −3 por tiempo
// aparece al vencer cada etapa y una sola vez por pregunta. El celular real no muestra puntajes.
function DepuracionPuntaje({ datos, teamId, ajustes, ahora }) {
  if (ahora == null) return null
  const { total, subtotals } = computeScore({
    questions: datos.progress?.[teamId],
    reviews: datos.reviews?.[teamId],
    adjustments: datos.adjustments?.[teamId],
    finalRoom: datos.finalRoom?.[teamId],
    now: ahora,
    config: ajustes,
  })
  return (
    <p className="ej-depuracion" aria-hidden="true">
      Depuración · puntaje {formatPoints(total)} (aciertos {formatPoints(subtotals.aciertos)}, errores{' '}
      {formatPoints(subtotals.errores)}, tiempo {formatPoints(subtotals.tiempo)}, sala final{' '}
      {formatPoints(subtotals.salaFinal)})
    </p>
  )
}

function ElegirEquipo({ codigo, equipos, nodos, deviceId, anterior, onElegido }) {
  const [ocupado, setOcupado] = useState(null) // equipo con otro celular, esperando confirmación
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  // ¿Por qué volvió a esta pantalla? (el equipo guardado ya no es suyo)
  const aviso = anterior
    ? nodos[anterior.id]?.deviceId
      ? `Otro celular pasó a ser el representante de ${anterior.name}. Si fue un error, vuelvan a elegir su equipo: lo que respondieron no se pierde.`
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
      <TomarEquipo
        equipo={ocupado}
        conectado={teamPresence(nodos[ocupado.id]) === 'conectado'}
        guardando={guardando}
        error={error}
        onTomar={() => tomar(ocupado)}
        onVolver={() => {
          setOcupado(null)
          setError('')
        }}
      />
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
          const marca = teamPresence(nodos[eq.id]) === 'conectado' ? 'Ya tiene representante' : 'Representante desconectado'
          return (
            <li key={eq.id}>
              <button
                type="button"
                className={`ej-equipo${tomado ? ' ej-equipo--tomado' : ''}`}
                onClick={() => elegir(eq)}
                disabled={guardando}
              >
                <span className="ej-equipo-nombre-boton">{eq.name}</span>
                {tomado && <span className="ej-equipo-marca">{marca}</span>}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

// Tomar un equipo que ya tiene otro celular como representante.
// - Ese celular está desconectado (batería, cambio de teléfono): basta con confirmar.
// - Sigue conectado: probablemente se tocó el equipo equivocado. Para seguir hay que
//   escribir el nombre del equipo (sameTeamName): un toque al azar no saca a nadie.
function TomarEquipo({ equipo, conectado, guardando, error, onTomar, onVolver }) {
  const [nombre, setNombre] = useState('')
  const confirmado = !conectado || sameTeamName(nombre, equipo.name)

  const enviar = (e) => {
    e.preventDefault()
    if (confirmado && !guardando) onTomar()
  }

  return (
    <section className="ej-centro" aria-live="polite">
      <h1 className="ej-titulo">{equipo.name}</h1>
      {conectado ? (
        <>
          <p className="esc-aviso ej-aviso">
            Este equipo ya tiene un representante, y su celular sigue conectado. Si no son de este equipo, vuelvan y
            elijan el suyo.
          </p>
          <p className="ej-texto">
            Si son de este equipo y quieren seguir en este celular, escriban el nombre del equipo. El otro celular deja
            de participar.
          </p>
        </>
      ) : (
        <p className="ej-texto">
          El celular del representante de este equipo está desconectado. Si cambiaron de celular, pueden seguir en este:
          el equipo sigue desde donde estaba.
        </p>
      )}
      <form className="ej-tomar" onSubmit={enviar}>
        {conectado && (
          <label className="ej-tomar-campo">
            <span>Nombre del equipo</span>
            <input
              className="esc-campo"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder={equipo.name}
              autoComplete="off"
              autoCapitalize="words"
              disabled={guardando}
            />
          </label>
        )}
        {error && (
          <p className="esc-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="esc-btn esc-btn--primario ej-boton" disabled={!confirmado || guardando}>
          {guardando ? 'Conectando…' : 'Continuar en este celular'}
        </button>
        <button type="button" className="esc-btn ej-boton" onClick={onVolver} disabled={guardando}>
          Elegir otro equipo
        </button>
      </form>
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
