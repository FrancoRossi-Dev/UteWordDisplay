import { DoorOpen, Flashlight, KeyRound, LockKeyhole, Map as Mapa, ScrollText } from 'lucide-react'

// Íconos del juego (lucide-react). Un solo tamaño de trazo para todo el set y, por
// defecto, decorativos (aria-hidden): el texto de al lado ya dice lo que significan.
// Uso: <Icono de={Trophy} /> · con significado propio: <Icono de={Check} etiqueta="Correcta" />.
export default function Icono({ de, tamano = '1.1em', etiqueta, className = '' }) {
  const Componente = de
  return (
    <Componente
      className={`esc-icono ${className}`.trim()}
      size={tamano}
      strokeWidth={2}
      aria-hidden={etiqueta ? undefined : true}
      aria-label={etiqueta}
      role={etiqueta ? 'img' : undefined}
      focusable="false"
    />
  )
}

// Íconos de las categorías de la sala final: `content.js` guarda el nombre (ITEMS[].icon)
// para no depender de React; acá se resuelve al componente.
const ICONOS_ITEM = { DoorOpen, Flashlight, KeyRound, LockKeyhole, Map: Mapa, ScrollText }

export function IconoItem({ item, tamano, className }) {
  const Componente = ICONOS_ITEM[item?.icon] ?? LockKeyhole
  return <Icono de={Componente} tamano={tamano} className={className} />
}
