// Ilustraciones de la sala final.
// - Puerta, llave, mapa y luz: una imagen por opción en src/assets/escape (`image` de cada
//   opción en content.js). Las aportó el responsable (18/12/2026) en PNG; se usan las
//   copias WebP (`npm run convert:escape`), que pesan cerca de un quinto.
// - "¡Escaparon!": imagen `victoria` de la misma carpeta (la aportó el responsable).
// - Código del candado y palabra secreta: dibujos SVG en el mismo estilo (formas
//   redondeadas, volumen suave, marcos beige, sin contorno). Si en la carpeta hay una imagen
//   `candado` o `palabra`, se usa esa en lugar del dibujo. El SVG de "victoria" queda de
//   respaldo por si falta la imagen.
// Reglas (docs/escape-room/ilustraciones.md): ninguna opción se ve "más correcta" que las
// otras, sin texto ni números, nada de mazmorra.
// Son decorativas (aria-hidden, alt vacío): el nombre de la opción está siempre al lado.
import { useId } from 'react'
import { ITEMS } from '../../escape/content'

// { door_1: url, … } — Vite resuelve las URL al compilar.
const IMAGENES = Object.fromEntries(
  Object.entries(import.meta.glob('../../assets/escape/*.webp', { eager: true, import: 'default' })).map(([ruta, url]) => [
    ruta.split('/').pop().replace(/\.webp$/, ''),
    url,
  ]),
)

function Imagen({ src, className }) {
  return <img src={src} alt="" aria-hidden="true" className={`ilu ilu-imagen ${className}`.trim()} draggable="false" />
}

// Lienzo SVG con los degradados que comparten los dibujos. `id` único por dibujo: puede
// haber varios en la misma pantalla.
function Lienzo({ children, className = '' }) {
  const id = useId().replace(/:/g, '')
  const g = (nombre) => `url(#${id}-${nombre})`
  return (
    <svg viewBox="0 0 200 200" className={`ilu ${className}`.trim()} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-azul`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2F74DA" />
          <stop offset="1" stopColor="#0B47A8" />
        </linearGradient>
        <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8E96A3" />
          <stop offset="0.45" stopColor="#D9DEE5" />
          <stop offset="1" stopColor="#7E8693" />
        </linearGradient>
        <linearGradient id={`${id}-papel`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FBF3E2" />
          <stop offset="1" stopColor="#EADBC0" />
        </linearGradient>
        <linearGradient id={`${id}-madera`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#B9824A" />
          <stop offset="1" stopColor="#7E5128" />
        </linearGradient>
        <linearGradient id={`${id}-luz`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF4C9" />
          <stop offset="1" stopColor="#FFD77A" />
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="182" rx="56" ry="6" fill="#2B2B2B" opacity="0.12" />
      {children(g)}
    </svg>
  )
}

// ---- Candado (una sola imagen: las opciones son códigos) ----
const candado = (g) => (
  <>
    <path d="M70 96 V68 A30 30 0 0 1 130 68 V96" fill="none" stroke={g('metal')} strokeWidth="14" strokeLinecap="round" />
    <rect x="44" y="88" width="112" height="90" rx="18" fill={g('azul')} />
    <rect x="52" y="94" width="96" height="10" rx="5" fill="#fff" opacity="0.18" />
    <rect x="56" y="118" width="88" height="34" rx="10" fill="#0A3A8A" />
    {[70, 90, 110, 130].map((x) => (
      <g key={x}>
        <rect x={x - 8} y="122" width="16" height="26" rx="5" fill={g('metal')} />
        <rect x={x - 8} y="133" width="16" height="3" fill="#6E7682" opacity="0.6" />
      </g>
    ))}
    <circle cx="100" cy="166" r="4" fill="#F08219" />
  </>
)

// ---- Palabra secreta (una sola imagen: las opciones son palabras) ----
const palabra = (g) => (
  <>
    <rect x="52" y="44" width="96" height="124" rx="6" fill={g('papel')} />
    <rect x="40" y="34" width="120" height="18" rx="9" fill={g('madera')} />
    <rect x="40" y="160" width="120" height="18" rx="9" fill={g('madera')} />
    <rect x="44" y="37" width="112" height="4" rx="2" fill="#fff" opacity="0.25" />
    {[
      [70, 60],
      [84, 50],
      [98, 58],
      [112, 40],
    ].map(([y, w]) => (
      <rect key={y} x="66" y={y} width={w} height="5" rx="2.5" fill="#CDBB98" />
    ))}
    <circle cx="124" cy="138" r="14" fill="#F08219" />
    <circle cx="124" cy="138" r="8" fill="#D96E0C" />
    <path d="M118 150 l-4 14 l8 -5 l4 7 l2 -14" fill="#D96E0C" />
  </>
)

// ---- "¡Escaparon!": una puerta abierta con luz ----
const victoria = (g) => (
  <>
    <polygon points="72,172 128,172 170,188 30,188" fill="#FFD77A" opacity="0.45" />
    <path d="M58 176 V52 A42 42 0 0 1 142 52 V176 Z" fill="#EADBC4" />
    <path d="M68 176 V56 A32 32 0 0 1 132 56 V176 Z" fill={g('luz')} />
    <path d="M68 176 V56 L40 70 V186 Z" fill={g('azul')} />
    <circle cx="48" cy="124" r="4" fill="#E0B03A" />
    {[
      [30, 44, '#2F74DA', 20],
      [156, 40, '#F08219', -25],
      [166, 92, '#2F74DA', 40],
      [24, 100, '#F08219', -10],
      [152, 132, '#E0B03A', 15],
      [100, 16, '#F08219', 60],
    ].map(([x, y, color, giro]) => (
      <rect key={`${x}-${y}`} x={x} y={y} width="10" height="6" rx="1.5" fill={color} transform={`rotate(${giro} ${x + 5} ${y + 3})`} />
    ))}
  </>
)

const DIBUJOS = { candado, palabra, victoria }

function Dibujo({ nombre, className }) {
  if (IMAGENES[nombre]) return <Imagen src={IMAGENES[nombre]} className={className} />
  const dibujo = DIBUJOS[nombre]
  if (!dibujo) return null
  return <Lienzo className={className}>{dibujo}</Lienzo>
}

// Ilustración de una opción (o de la categoría, si comparte dibujo). null si no hay.
export function IlustracionOpcion({ itemId, opcion, className = '' }) {
  const imagen = IMAGENES[ITEMS.find((i) => i.id === itemId)?.options?.[opcion]?.image]
  if (imagen) return <Imagen src={imagen} className={className} />
  return <Dibujo nombre={itemId} className={className} />
}

// Pantalla "¡Escaparon!".
export function IlustracionVictoria({ className = '' }) {
  return <Dibujo nombre="victoria" className={className} />
}
