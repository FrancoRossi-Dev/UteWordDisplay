// Título de la pestaña mientras la pantalla está abierta; al salir se restaura el anterior.
import { useEffect } from 'react'

export function useTituloPestania(titulo) {
  useEffect(() => {
    const anterior = document.title
    document.title = titulo
    return () => {
      document.title = anterior
    }
  }, [titulo])
}
