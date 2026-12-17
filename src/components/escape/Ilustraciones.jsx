// Ilustraciones de la sala final (F10), dibujadas en SVG: formas geométricas planas, la
// paleta de la app (azul #004CBA, naranja #F08219, neutros cálidos) y un color propio por
// opción. Reglas (docs/escape-room/ilustraciones.md):
// - ninguna opción se ve "más correcta" que las otras: mismo tamaño y mismo detalle;
// - sin texto ni números (las palabras y los códigos van en la tarjeta);
// - escenario contemporáneo, nada de mazmorra.
// Son decorativas (aria-hidden): el nombre de la opción está siempre al lado.

const FONDO = '#F4EFE6'
const LINEA = '#D9D2C5'
const OSCURO = '#2B2B2B'
const LUZ = '#FFE9A8'

function Lienzo({ children, className = '' }) {
  return (
    <svg viewBox="0 0 200 200" className={`ilu ${className}`.trim()} aria-hidden="true" focusable="false">
      <circle cx="100" cy="100" r="80" fill={FONDO} />
      <ellipse cx="100" cy="178" rx="58" ry="6" fill={OSCURO} opacity="0.1" />
      {children}
    </svg>
  )
}

// ---- Puertas: misma altura, cambian color y forma ----
const PUERTAS = {
  A: { color: '#D64545', sombra: '#B23838', banda: '#E88080' }, // alta, manija vertical
  B: { color: '#3A7BD5', sombra: '#2C62AE', banda: '#7FA9E6' }, // arco, pomo
  C: { color: '#3FA36B', sombra: '#318455', banda: '#7CC79D' }, // doble hoja
  D: { color: '#8A8F98', sombra: '#6E737B', banda: '#B5B9C0' }, // pivotante con ojo de buey
}

function Puerta({ opcion }) {
  const p = PUERTAS[opcion] ?? PUERTAS.A
  if (opcion === 'B') {
    return (
      <>
        <path d="M56 176 V78 A44 44 0 0 1 144 78 V176 Z" fill="#fff" stroke={LINEA} strokeWidth="3" />
        <path d="M64 176 V80 A36 36 0 0 1 136 80 V176 Z" fill={p.color} />
        <path d="M128 176 V80 A36 36 0 0 0 120 56 V176 Z" fill={p.sombra} />
        <rect x="74" y="126" width="52" height="7" rx="2" fill={p.banda} />
        <circle cx="118" cy="112" r="5" fill="#E0B03A" />
      </>
    )
  }
  return (
    <>
      <rect x="56" y="30" width="88" height="146" fill="#fff" stroke={LINEA} strokeWidth="3" />
      {opcion === 'C' ? (
        <>
          <rect x="64" y="38" width="35" height="138" fill={p.color} />
          <rect x="101" y="38" width="35" height="138" fill={p.color} />
          <rect x="128" y="38" width="8" height="138" fill={p.sombra} />
          <rect x="70" y="126" width="23" height="7" rx="2" fill={p.banda} />
          <rect x="107" y="126" width="23" height="7" rx="2" fill={p.banda} />
          <rect x="89" y="104" width="7" height="3" rx="1.5" fill="#C9CED6" />
          <rect x="104" y="104" width="7" height="3" rx="1.5" fill="#C9CED6" />
        </>
      ) : (
        <>
          <rect x="64" y="38" width="72" height="138" fill={p.color} />
          <rect x="128" y="38" width="8" height="138" fill={p.sombra} />
          <rect x="74" y="126" width="52" height="7" rx="2" fill={p.banda} />
          {opcion === 'D' ? (
            <>
              <circle cx="100" cy="74" r="14" fill="#CFE3F7" stroke={p.sombra} strokeWidth="4" />
              <rect x="118" y="96" width="4" height="22" rx="2" fill="#C9CED6" />
            </>
          ) : (
            <rect x="118" y="90" width="4" height="30" rx="2" fill="#C9CED6" />
          )}
        </>
      )}
    </>
  )
}

// ---- Llaves: mismo cuerpo, cambian metal y forma del ojo ----
const LLAVES = {
  A: { color: '#AEB5C0', sombra: '#848C99' }, // plata, ojo redondo
  B: { color: '#4A4E57', sombra: '#33363D' }, // hierro, ojo cuadrado
  C: { color: '#E0B03A', sombra: '#B98E25' }, // dorada, ojo de trébol
  D: { color: '#B0703A', sombra: '#8C5629' }, // bronce, ojo triangular
}

function Llave({ opcion }) {
  const k = LLAVES[opcion] ?? LLAVES.A
  const ojo = {
    A: <circle cx="56" cy="100" r="17" fill="none" stroke={k.color} strokeWidth="12" />,
    B: (
      <path d="M36 80 H76 V120 H36 Z M48 92 V108 H64 V92 Z" fill={k.color} fillRule="evenodd" />
    ),
    C: (
      <>
        <circle cx="56" cy="84" r="13" fill={k.color} />
        <circle cx="42" cy="108" r="13" fill={k.color} />
        <circle cx="70" cy="108" r="13" fill={k.color} />
        <circle cx="56" cy="100" r="6" fill={FONDO} />
      </>
    ),
    D: <path d="M32 120 L56 76 L80 120 Z M48 110 L56 95 L64 110 Z" fill={k.color} fillRule="evenodd" />,
  }[opcion]
  return (
    <g transform="rotate(-35 100 100)">
      {ojo}
      <rect x="72" y="94" width="88" height="12" rx="3" fill={k.color} />
      <rect x="72" y="102" width="88" height="4" fill={k.sombra} />
      <rect x="138" y="106" width="8" height="14" fill={k.color} />
      <rect x="150" y="106" width="8" height="9" fill={k.color} />
      <rect x="98" y="90" width="22" height="20" rx="3" fill={k.sombra} />
      <rect x="101" y="93" width="16" height="14" rx="2" fill={k.color} opacity="0.7" />
    </g>
  )
}

// ---- Candado (una sola imagen: las opciones son códigos) ----
function Candado() {
  return (
    <>
      <path d="M74 92 V70 A26 26 0 0 1 126 70 V92" fill="none" stroke="#F08219" strokeWidth="12" strokeLinecap="round" />
      <rect x="56" y="88" width="88" height="78" rx="14" fill="#004CBA" />
      <rect x="56" y="140" width="88" height="26" rx="14" fill="#003D96" />
      {[75, 92, 109, 126].map((x) => (
        <circle key={x} cx={x} cy="124" r="7" fill={FONDO} stroke="#003D96" strokeWidth="3" />
      ))}
    </>
  )
}

// ---- Linternas: misma linterna, cambia lo que ilumina ----
function Linterna({ opcion }) {
  const haz = {
    A: (
      <>
        <rect x="128" y="62" width="50" height="76" rx="10" fill="#C9C2B4" />
        <polygon points="100,96 166,90 166,110 100,108" fill={LUZ} />
        <rect x="140" y="94" width="10" height="4" rx="2" fill={OSCURO} opacity="0.7" />
        <rect x="153" y="94" width="8" height="4" rx="2" fill={OSCURO} opacity="0.7" />
        <rect x="140" y="102" width="18" height="4" rx="2" fill={OSCURO} opacity="0.7" />
      </>
    ),
    B: (
      <>
        <polygon points="100,94 146,96 146,108 100,110" fill={LUZ} />
        <circle cx="158" cy="102" r="15" fill="#C9CED6" stroke="#8A8F98" strokeWidth="4" />
        <path d="M150 116 C140 152 66 150 58 118" fill="none" stroke={LUZ} strokeWidth="9" strokeLinecap="round" />
      </>
    ),
    C: (
      <>
        <polygon points="100,90 176,56 176,148 100,114" fill={LUZ} opacity="0.9" />
        <rect x="136" y="114" width="28" height="4" rx="2" fill="#B0703A" />
        <rect x="140" y="118" width="3" height="16" fill="#B0703A" />
        <rect x="157" y="118" width="3" height="16" fill="#B0703A" />
        <rect x="126" y="108" width="7" height="26" rx="2" fill="#3A7BD5" />
        <rect x="168" y="108" width="7" height="26" rx="2" fill="#3A7BD5" />
        <circle cx="150" cy="84" r="9" fill="#3FA36B" />
        <rect x="148" y="90" width="4" height="22" fill="#318455" />
      </>
    ),
    D: (
      <>
        <polygon
          points="104,102 122,96 132,74 136,98 160,92 140,106 158,124 134,112 126,134 120,110 104,118 116,104"
          fill={LUZ}
        />
        <circle cx="124" cy="104" r="8" fill="#F08219" opacity="0.6" />
        <circle cx="150" cy="74" r="3" fill={LUZ} />
        <circle cx="160" cy="132" r="2.5" fill={LUZ} />
        <circle cx="168" cy="104" r="2" fill="#F08219" opacity="0.5" />
        <rect x="136" y="140" width="30" height="4" rx="2" fill="#C9C2B4" />
      </>
    ),
  }[opcion]
  return (
    <>
      {haz}
      <rect x="34" y="92" width="48" height="20" rx="6" fill="#004CBA" />
      <rect x="50" y="88" width="12" height="5" rx="2" fill="#F08219" />
      <polygon points="82,88 98,82 98,122 82,116" fill="#003D96" />
      <rect x="97" y="84" width="5" height="36" rx="2" fill={LUZ} />
    </>
  )
}

// ---- Palabra secreta (una sola imagen: las opciones son palabras) ----
function Palabra() {
  return (
    <>
      <rect x="56" y="58" width="88" height="88" fill="#fff" stroke={LINEA} strokeWidth="3" />
      <rect x="48" y="50" width="104" height="11" rx="5.5" fill="#004CBA" />
      <rect x="48" y="142" width="104" height="11" rx="5.5" fill="#004CBA" />
      {[
        [76, 64],
        [88, 52],
        [100, 60],
        [112, 40],
      ].map(([y, w]) => (
        <rect key={y} x="68" y={y} width={w} height="4" rx="2" fill={LINEA} />
      ))}
      <circle cx="128" cy="128" r="9" fill="#F08219" />
      <circle cx="128" cy="128" r="4" fill="#D96E0C" />
    </>
  )
}

// ---- Mapas: mismo mapa plegado, cambia el recorrido ----
function Mapa({ opcion }) {
  const figura = (x, y, color = '#004CBA') => <circle cx={x} cy={y} r="6" fill={color} />
  const salida = (x, y) => <rect x={x - 6} y={y - 6} width="12" height="12" rx="2" fill="#F08219" />
  const ruta = {
    A: (
      <>
        <path d="M58 140 L142 70" stroke="#F08219" strokeWidth="4" strokeDasharray="7 6" strokeLinecap="round" />
        {figura(58, 140)}
        {salida(142, 70)}
      </>
    ),
    B: (
      <>
        <ellipse cx="100" cy="106" rx="36" ry="28" fill="none" stroke="#B0703A" strokeWidth="9" opacity="0.75" />
        <ellipse cx="102" cy="104" rx="36" ry="28" fill="none" stroke="#8C5629" strokeWidth="2" />
        {figura(64, 106)}
        {salida(140, 62)}
      </>
    ),
    C: (
      <>
        <path d="M54 150 C82 124 66 96 98 98 S128 64 140 66" fill="none" stroke="#3A7BD5" strokeWidth="4" strokeLinecap="round" />
        {[
          [74, 126],
          [98, 98],
          [122, 76],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="7" fill="#fff" stroke="#8A8F98" strokeWidth="2.5" />
        ))}
        {figura(54, 150)}
        {salida(146, 64)}
      </>
    ),
    D: (
      <>
        <path d="M54 148 L100 112 M100 156 L100 112 M146 148 L100 112 M100 112 L100 66" fill="none" stroke="#3A7BD5" strokeWidth="4" strokeLinecap="round" />
        {figura(54, 148)}
        {figura(100, 156)}
        {figura(146, 148)}
        {salida(100, 62)}
      </>
    ),
  }[opcion]
  return (
    <>
      <polygon points="38,52 80,42 80,162 38,172" fill="#fff" stroke={LINEA} strokeWidth="2" />
      <polygon points="80,42 120,52 120,172 80,162" fill="#EEE8DC" stroke={LINEA} strokeWidth="2" />
      <polygon points="120,52 162,42 162,162 120,172" fill="#fff" stroke={LINEA} strokeWidth="2" />
      {ruta}
    </>
  )
}

const DIBUJOS = { puerta: Puerta, llave: Llave, candado: Candado, linterna: Linterna, palabra: Palabra, mapa: Mapa }

// Ilustración de una opción (o de la categoría, si comparte imagen). null si no hay dibujo.
export function IlustracionOpcion({ itemId, opcion, className }) {
  const Dibujo = DIBUJOS[itemId]
  if (!Dibujo) return null
  return (
    <Lienzo className={className}>
      <Dibujo opcion={opcion} />
    </Lienzo>
  )
}

// Pantalla "¡Escaparon!": una puerta abierta con luz y papel picado.
export function IlustracionVictoria({ className }) {
  return (
    <Lienzo className={className}>
      <polygon points="70,160 130,160 168,186 32,186" fill="#F08219" opacity="0.3" />
      <rect x="66" y="36" width="68" height="128" fill="#fff" stroke={LINEA} strokeWidth="3" />
      <rect x="72" y="42" width="56" height="118" fill={LUZ} />
      <polygon points="72,42 52,52 52,170 72,160" fill="#004CBA" />
      <circle cx="58" cy="108" r="3.5" fill="#E0B03A" />
      {[
        [40, 52, '#004CBA', 20],
        [150, 44, '#F08219', -25],
        [160, 92, '#004CBA', 40],
        [34, 96, '#F08219', -10],
        [146, 130, '#3A7BD5', 15],
        [100, 24, '#F08219', 60],
      ].map(([x, y, color, giro]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="9" height="5" rx="1" fill={color} transform={`rotate(${giro} ${x + 4} ${y + 2})`} />
      ))}
    </Lienzo>
  )
}
