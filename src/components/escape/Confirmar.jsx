import { useEffect, useId, useRef } from 'react'
import './escape-comun.css'

// Diálogo de confirmación propio: el confirm() del navegador puede mostrar sus botones
// en inglés ("OK" / "Cancel"), y la interfaz va estrictamente en español.
export default function Confirmar({
  titulo,
  mensaje,
  textoConfirmar,
  textoCancelar = 'Cancelar',
  peligroso = false,
  ocupado = false,
  onConfirmar,
  onCancelar,
  // Una tercera opción, opcional: { texto, onClick }. Va antes de la principal.
  alternativa = null,
}) {
  const idTitulo = useId()
  const idMensaje = useId()
  const cancelarRef = useRef(null)
  // El padre suele pasar una función nueva en cada render: se guarda en una ref para no
  // re-registrar el listener ni robar el foco con cada actualización en vivo.
  const onCancelarRef = useRef(onCancelar)
  useEffect(() => {
    onCancelarRef.current = onCancelar
  })

  useEffect(() => {
    cancelarRef.current?.focus()
  }, [])

  useEffect(() => {
    const alTeclear = (e) => {
      if (e.key === 'Escape' && !ocupado) onCancelarRef.current()
    }
    document.addEventListener('keydown', alTeclear)
    return () => document.removeEventListener('keydown', alTeclear)
  }, [ocupado])

  return (
    <div className="esc-dialogo-fondo">
      <div
        className="esc-dialogo"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        aria-describedby={mensaje ? idMensaje : undefined}
      >
        <h2 id={idTitulo}>{titulo}</h2>
        {mensaje && <p id={idMensaje}>{mensaje}</p>}
        <div className="esc-dialogo-botones">
          <button ref={cancelarRef} type="button" className="esc-btn" onClick={onCancelar} disabled={ocupado}>
            {textoCancelar}
          </button>
          {alternativa && (
            <button type="button" className="esc-btn" onClick={alternativa.onClick} disabled={ocupado}>
              {alternativa.texto}
            </button>
          )}
          <button
            type="button"
            className={`esc-btn esc-btn--primario${peligroso ? ' esc-btn--peligro' : ''}`}
            onClick={onConfirmar}
            disabled={ocupado}
          >
            {textoConfirmar}
          </button>
        </div>
      </div>
    </div>
  )
}
