import { useEffect, useState } from 'react'
import { CONFIG } from '../../escape/content'
import {
  canAddChallenge,
  canRemoveChallenge,
  correctSummary,
  emptyChallenge,
  nextOrder,
  toFormChallenge,
  truncate,
} from '../../escape/bank'
import {
  deleteChallenge,
  ensureBankSeeded,
  listenBank,
  moveChallenge,
  restoreDefaultBank,
  saveChallenge,
  saveTiebreaker,
} from '../../escape/escapeDb'
import PinGate from '../../components/escape/PinGate'
import PreguntaForm from '../../components/escape/PreguntaForm'
import Confirmar from '../../components/escape/Confirmar'
import EscapeLayout from '../../components/escape/EscapeLayout'
import '../../components/escape/escape-comun.css'
import './EscapePreguntas.css'

const ERROR_GUARDADO = 'No pudimos guardar. Revisá la conexión e intentá de nuevo.'
const { minQuestions, maxQuestions } = CONFIG.editor

// Vista 4 · Banco de preguntas (spec §2, HU-15).
export default function EscapePreguntas() {
  useEffect(() => {
    const anterior = document.title
    document.title = `Preguntas · ${CONFIG.title}`
    return () => {
      document.title = anterior
    }
  }, [])

  return (
    <EscapeLayout>
      <div className="ep-page">
        <PinGate titulo="Preguntas del desafío">
          <BancoDePreguntas />
        </PinGate>
      </div>
    </EscapeLayout>
  )
}

function BancoDePreguntas() {
  const [banco, setBanco] = useState(null)
  const [errorCarga, setErrorCarga] = useState(false)
  const [edicion, setEdicion] = useState(null)
  const [confirmacion, setConfirmacion] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const [errorAccion, setErrorAccion] = useState('')

  useEffect(() => {
    const fallo = (err) => {
      console.error('No se pudo leer el banco de preguntas', err)
      setErrorCarga(true)
    }
    ensureBankSeeded().catch(fallo)
    return listenBank(setBanco, fallo)
  }, [])

  // Acciones de la lista: deshabilitan los botones mientras esperan (evita el doble toque).
  const ejecutar = async (accion) => {
    setOcupado(true)
    setErrorAccion('')
    try {
      await accion()
    } catch (err) {
      console.error('Falló una acción del banco', err)
      setErrorAccion(ERROR_GUARDADO)
    } finally {
      setOcupado(false)
    }
  }

  if (errorCarga) {
    return (
      <p className="esc-estado esc-panel" role="alert">
        No pudimos cargar las preguntas. Revisá la conexión y recargá la página.
      </p>
    )
  }

  // Mientras no hay datos, o el banco todavía se está sembrando por primera vez.
  if (!banco || (!banco.seeded && banco.challenges.length === 0)) {
    return <p className="esc-estado">Cargando preguntas…</p>
  }

  const lista = banco.challenges
  const total = lista.length

  if (edicion) {
    const guardar = async (datos) => {
      if (edicion.tipo === 'desempate') await saveTiebreaker(datos)
      else if (edicion.tipo === 'nueva') await saveChallenge(null, datos, { order: nextOrder(lista) })
      else await saveChallenge(edicion.id, datos)
      setEdicion(null)
    }
    return (
      <PreguntaForm
        key={edicion.id ?? edicion.tipo}
        titulo={edicion.titulo}
        inicial={edicion.inicial}
        encabezadoVistaPrevia={edicion.encabezado}
        onGuardar={guardar}
        onCancelar={() => setEdicion(null)}
      />
    )
  }

  const editar = (c, i) =>
    setEdicion({
      tipo: 'pregunta',
      id: c.id,
      titulo: `Editar la pregunta ${i + 1}`,
      encabezado: `Pregunta ${i + 1} de ${total}`,
      inicial: toFormChallenge(c),
    })

  const agregar = () =>
    setEdicion({
      tipo: 'nueva',
      titulo: `Nueva pregunta (será la ${total + 1})`,
      encabezado: `Pregunta ${total + 1} de ${total + 1}`,
      inicial: emptyChallenge(),
    })

  const editarDesempate = () =>
    setEdicion({
      tipo: 'desempate',
      titulo: 'Editar la pregunta de desempate',
      encabezado: 'Pregunta de desempate',
      inicial: banco.tiebreaker ? toFormChallenge(banco.tiebreaker) : emptyChallenge(),
    })

  const pedirQuitar = (c, i) =>
    setConfirmacion({
      titulo: `¿Quitar la pregunta ${i + 1}?`,
      mensaje: 'No se puede deshacer.',
      textoConfirmar: 'Quitar',
      accion: () => deleteChallenge(c.id),
    })

  const pedirRestaurar = () =>
    setConfirmacion({
      titulo: '¿Restaurar las preguntas originales?',
      mensaje:
        'Se reemplazan todas las preguntas del banco, incluida la de desempate, por las originales del taller. No se puede deshacer.',
      textoConfirmar: 'Restaurar',
      accion: restoreDefaultBank,
    })

  const confirmar = async () => {
    await ejecutar(confirmacion.accion)
    setConfirmacion(null)
  }

  const puedeAgregar = canAddChallenge(total)
  const puedeQuitar = canRemoveChallenge(total)

  return (
    <main className="ep-contenido">
      <header className="ep-encabezado">
        <p className="ep-sala">{CONFIG.title}</p>
        <h1 className="ep-titulo">Preguntas</h1>
        <p className="ep-subtitulo">
          Cada partida copia estas preguntas al tocar «Iniciar desafío». Los cambios no afectan a las
          partidas que ya empezaron.
        </p>
      </header>

      {errorAccion && (
        <p className="esc-error ep-error" role="alert">
          {errorAccion}
        </p>
      )}

      <section className="esc-panel ep-seccion" aria-labelledby="ep-lista-titulo">
        <div className="ep-seccion-cabecera">
          <h2 id="ep-lista-titulo">
            {total} {total === 1 ? 'pregunta' : 'preguntas'}
            <span className="ep-limite">
              {' '}
              (de {minQuestions} a {maxQuestions})
            </span>
          </h2>
          <button
            type="button"
            className="esc-btn esc-btn--primario"
            onClick={agregar}
            disabled={!puedeAgregar || ocupado}
          >
            Agregar pregunta
          </button>
        </div>
        {!puedeAgregar && (
          <p className="ep-nota">Llegaste al máximo de {maxQuestions} preguntas.</p>
        )}

        <ol className="ep-lista">
          {lista.map((c, i) => (
            <li key={c.id} className="ep-item">
              <span className="ep-numero" aria-hidden="true">
                {i + 1}
              </span>
              <div className="ep-texto">
                {c.scenario && <p className="ep-situacion">{truncate(c.scenario, 90)}</p>}
                <p className="ep-pregunta">{truncate(c.question, 140)}</p>
                <p className="ep-correctas">{correctSummary(c.correct)}</p>
              </div>
              <div className="ep-acciones">
                <button type="button" className="esc-btn" onClick={() => editar(c, i)} disabled={ocupado}>
                  Editar
                </button>
                <button
                  type="button"
                  className="esc-btn"
                  onClick={() => ejecutar(() => moveChallenge(lista, c.id, 'arriba'))}
                  disabled={i === 0 || ocupado}
                  aria-label={`Subir la pregunta ${i + 1}`}
                >
                  Subir
                </button>
                <button
                  type="button"
                  className="esc-btn"
                  onClick={() => ejecutar(() => moveChallenge(lista, c.id, 'abajo'))}
                  disabled={i === total - 1 || ocupado}
                  aria-label={`Bajar la pregunta ${i + 1}`}
                >
                  Bajar
                </button>
                <button
                  type="button"
                  className="esc-btn esc-btn--peligro"
                  onClick={() => pedirQuitar(c, i)}
                  disabled={!puedeQuitar || ocupado}
                  aria-label={`Quitar la pregunta ${i + 1}`}
                  title={puedeQuitar ? undefined : `Tiene que quedar al menos ${minQuestions} pregunta.`}
                >
                  Quitar
                </button>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="esc-panel ep-seccion" aria-labelledby="ep-desempate-titulo">
        <div className="ep-seccion-cabecera">
          <h2 id="ep-desempate-titulo">Pregunta de desempate</h2>
          <button type="button" className="esc-btn" onClick={editarDesempate} disabled={ocupado}>
            Editar
          </button>
        </div>
        <p className="ep-nota">Se usa solo si hay empate en el primer puesto. No se puede quitar.</p>
        {banco.tiebreaker ? (
          <div className="ep-texto ep-desempate">
            <p className="ep-pregunta">{truncate(banco.tiebreaker.question, 140)}</p>
            <p className="ep-correctas">{correctSummary(banco.tiebreaker.correct)}</p>
          </div>
        ) : (
          <p className="esc-aviso">Falta la pregunta de desempate. Tocá «Editar» para cargarla.</p>
        )}
      </section>

      <section className="ep-restaurar">
        <button type="button" className="esc-btn esc-btn--peligro" onClick={pedirRestaurar} disabled={ocupado}>
          Restaurar preguntas originales
        </button>
      </section>

      {confirmacion && (
        <Confirmar
          titulo={confirmacion.titulo}
          mensaje={confirmacion.mensaje}
          textoConfirmar={confirmacion.textoConfirmar}
          peligroso
          ocupado={ocupado}
          onConfirmar={confirmar}
          onCancelar={() => setConfirmacion(null)}
        />
      )}
    </main>
  )
}
