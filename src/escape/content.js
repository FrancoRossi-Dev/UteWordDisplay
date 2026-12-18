// Contenido y configuración del juego "Desafío: Comunicación Efectiva".
// Destino final: src/escape/content.js. ÚNICA fuente de verdad del juego:
// la lógica no puede tener textos, puntajes, tiempos ni ítems hardcodeados.
//
// Fuentes: "COMUNICACIÓN - Dinámica ESCAPE ROOM.docx" (preguntas y opciones)
// y "ESCAPE ROOM.pptx" (argumentos oficiales). Ítems de la sala final: propuesta
// del analista, a validar por el cliente.

export const CONFIG = {
  title: 'Desafío: Comunicación Efectiva',
  // Vida máxima de una partida. Debe coincidir con database.rules.json (604800000 ms).
  gameTtlDays: 7,
  // Largo máximo del nombre opcional de una partida ("Taller Paysandú – mañana").
  gameNameMaxLength: 60,

  // Cantidad de equipos: el facilitador la elige en la antesala, antes de iniciar.
  // max = cantidad de categorías de ITEMS (cada equipo conoce una categoría).
  teams: {
    default: 3,
    min: 2,
    max: 6,
    defaultName: (n) => `Equipo ${n}`, // ids: team1..teamN
    maxNameLength: 24,
  },

  // Tiempos y puntos: estos son los valores POR DEFECTO. El facilitador los puede cambiar
  // en "Ajustes" (se guardan en escape/bank/settings) y cada partida copia los vigentes al
  // iniciar. Ver ajustes.js.
  // Tiempos por pregunta (segundos). Vencerlos no bloquea: se puede seguir fuera de tiempo.
  time: {
    answerSeconds: 60,     // desde que se muestra la pregunta hasta acertar (incluye reintentos)
    argumentSeconds: 240,  // desde que acierta hasta enviar el argumento
    warningSeconds: 15,    // el temporizador cambia de color en los últimos segundos
  },

  minArgumentLength: 10,
  maxArgumentLength: 280,

  // Límites del editor de preguntas (menú "Preguntas").
  editor: {
    minQuestions: 1,
    maxQuestions: 20,
    maxScenarioLength: 400,
    maxQuestionLength: 300,
    maxOptionLength: 120,
    maxOfficialArgumentLength: 800,
    optionKeys: ['A', 'B', 'C', 'D'], // siempre 4 opciones
  },

  points: {
    correct: 4,       // respuesta correcta (automático)
    argument: 6,      // argumento aprobado por el facilitador
    wrong: -3,        // cada respuesta incorrecta (automático)
    timeout: -3,      // UNA vez por pregunta si se venció el minuto o los 4 minutos (automático)
    wrongItem: -6,    // cada elección incorrecta en la sala final (automático)
  },

  // "Ajustar puntos" del panel: valor entero distinto de 0, hasta ±maxPoints, con motivo.
  adjustment: { maxPoints: 50, maxReasonLength: 120 },

  // Rangos permitidos en "Ajustes" (enteros). Las penalizaciones se escriben en positivo
  // ("resta 3") y se guardan en negativo.
  settingsLimits: {
    answerSeconds: { min: 15, max: 600 },
    argumentSeconds: { min: 30, max: 1800 },
    warningSeconds: { min: 0, max: 60 },
    correct: { min: 0, max: 20 },
    argument: { min: 0, max: 20 },
    wrong: { min: 0, max: 20 },
    timeout: { min: 0, max: 20 },
    wrongItem: { min: 0, max: 20 },
  },
}

// ---- Preguntas INICIALES ----
// El juego NO lee estas constantes directamente: las preguntas viven en el banco de
// Firebase (escape/bank), que el docente edita desde el menú "Preguntas".
// Esto es solo el contenido con que se siembra el banco la primera vez y el que se
// recupera con "Restaurar preguntas originales".
// `correct` es una LISTA: puede haber varias correctas y cualquiera de ellas vale.
export const DEFAULT_CHALLENGES = [
  {
    id: 'd1',
    scenario: null,
    question: 'Durante una conversación laboral, ¿qué puede influir más en la interpretación de un mensaje?',
    options: {
      A: 'Las palabras utilizadas',
      B: 'El tono de voz',
      C: 'El contexto y las señales no verbales',
      D: 'Todas las otras respuestas',
    },
    correct: ['D'],
    officialArgument:
      'La interpretación de un mensaje no depende únicamente de las palabras que se utilizan. También influyen el tono de voz, que puede transmitir emociones o intenciones, y el contexto junto con las señales no verbales, que aportan información adicional sobre el significado del mensaje. Por eso, para comprender adecuadamente una comunicación, es necesario considerar todos estos elementos en conjunto.',
  },
  {
    id: 'd2',
    scenario: null,
    question: '¿Cuál de las siguientes conductas favorece más la comunicación efectiva?',
    options: {
      A: 'Escuchar para responder',
      B: 'Escuchar para comprender',
      C: 'Evitar los desacuerdos',
      D: 'Transmitir rápidamente la información',
    },
    correct: ['B'],
    officialArgument:
      'La comunicación efectiva requiere comprender el mensaje de la otra persona antes de elaborar una respuesta. Escuchar para comprender implica prestar atención, interpretar el significado del mensaje y verificar si se entendió correctamente. Esto reduce malentendidos, favorece el diálogo y mejora la calidad de las interacciones.',
  },
  {
    id: 'd3',
    scenario: 'El supervisor explica una tarea. Al finalizar, tres integrantes del equipo describen instrucciones diferentes.',
    question: '¿Cuál es la causa más probable?',
    options: {
      A: 'Falta de capacidad técnica',
      B: 'Ausencia de retroalimentación y verificación de comprensión',
      C: 'Demasiada información',
      D: 'Suposición de que todos entendieron lo mismo',
    },
    correct: ['B'],
    officialArgument:
      'Si después de recibir la misma explicación, los integrantes del equipo interpretan la tarea de manera diferente, es probable que no se haya comprobado si todos comprendieron el mensaje de la misma forma. La retroalimentación y la verificación de comprensión permiten detectar dudas, corregir interpretaciones erróneas y alinear el entendimiento antes de ejecutar la tarea.',
  },
  {
    id: 'd4',
    scenario: 'Durante una reunión, un integrante permanece en silencio. Al finalizar, varios compañeros concluyen que estaba en desacuerdo con lo conversado.',
    question: '¿Cuál es la mejor conclusión?',
    options: {
      A: 'Seguramente no estaba conforme.',
      B: 'El silencio indica desacuerdo.',
      C: 'Debería haber expresado su posición.',
      D: 'No se puede saber qué pensaba realmente.',
    },
    correct: ['D'],
    officialArgument:
      'El silencio, por sí solo, no permite conocer con certeza lo que una persona piensa o siente. Puede deberse a diferentes motivos, como estar reflexionando, sentirse insegura para intervenir, no tener observaciones o simplemente preferir escuchar. La comunicación efectiva implica evitar suposiciones y buscar información antes de sacar conclusiones sobre las intenciones o opiniones de los demás.',
  },
  {
    id: 'd5',
    scenario: 'Dos operarios tienen opiniones distintas sobre cómo resolver una tarea. Conversan, intercambian argumentos y acuerdan una solución.',
    question: '¿Qué explica mejor la situación?',
    options: {
      A: 'El conflicto desapareció.',
      B: 'La discrepancia fue constructiva.',
      C: 'Uno de los dos cedió.',
      D: 'Se evitó el problema.',
    },
    correct: ['B'],
    officialArgument:
      'La situación muestra que, a pesar de tener opiniones diferentes, los operarios pudieron intercambiar puntos de vista, escuchar argumentos y llegar a una solución común. Esto refleja un uso constructivo de la discrepancia, donde las diferencias no generan conflicto negativo, sino que contribuyen a analizar alternativas y mejorar la toma de decisiones.',
  },
  {
    id: 'd6',
    scenario: 'Un trabajador considera que un compañero es poco comprometido. Cuando lo ve llegar tarde una vez, entiende que eso confirma su opinión.',
    question: '¿Qué puede estar influyendo?',
    options: {
      A: 'Percepción selectiva',
      B: 'Sesgo de confirmación',
      C: 'Atribución basada en impresiones',
      D: 'Evaluación objetiva de los hechos',
    },
    correct: ['B'],
    officialArgument:
      'El trabajador ya tenía una opinión previa sobre su compañero y, al observar un hecho aislado (llegar tarde una vez), le da más importancia porque coincide con lo que ya creía. Esto es un ejemplo de sesgo de confirmación, que consiste en buscar, interpretar o recordar información de forma que confirme nuestras creencias previas, dejando de lado otras posibles explicaciones o evidencias.',
  },
  {
    id: 'd7',
    scenario: 'Dos personas escuchan exactamente la misma observación de su encargado. Una la interpreta como ayuda y la otra como crítica.',
    question: '¿Qué explica mejor la diferencia?',
    options: {
      A: 'Las percepciones y experiencias previas de cada persona',
      B: 'El marco de referencia de cada individuo.',
      C: 'La interpretación del contexto.',
      D: 'La atención que cada uno prestó al mensaje.',
    },
    correct: ['A'],
    officialArgument:
      'Aunque ambas personas escucharon exactamente el mismo mensaje, cada una lo interpretó de forma diferente porque las personas no reciben la información de manera totalmente objetiva. Las experiencias previas, creencias, expectativas y percepciones influyen en cómo se comprende un mensaje. Por eso, una misma observación puede ser vista como una ayuda por una persona y como una crítica por otra.',
  },
]

export const DEFAULT_TIEBREAKER = {
  id: 'desempate',
  scenario: null,
  question: '¿Cuál de las siguientes afirmaciones refleja mejor el espíritu de la comunicación efectiva?',
  options: {
    A: 'Lo importante es expresar claramente lo que pienso.',
    B: 'Lo importante es que el otro esté de acuerdo.',
    C: 'Lo importante es construir una comprensión compartida del mensaje.',
    D: 'Lo importante es evitar discrepancias.',
  },
  correct: ['C'],
  officialArgument: null, // no hay argumento oficial en las fuentes
}

// ---- Sala final ----
// Una categoría por equipo: en una partida de N equipos se usan las N primeras, en este
// orden (2 equipos → puerta y llave; 6 → todas). Al iniciar se sortea qué categoría recibe
// cada equipo (barajar.js): siempre se reparten todas las que están en juego.
// Las categorías se resuelven EN ESTE ORDEN, una tras otra. Cada una tiene 6 opciones y
// una sola correcta.
// Diseño: hay categorías "deducibles" desde lo aprendido (puerta, llave…) y otras
// imposibles de adivinar (código del candado), así que conviene hablar con los otros equipos.
// `image`: nombre del archivo en src/assets/escape (sin ".png"). Sin `image`, la categoría
// usa un solo dibujo para todas sus opciones (código y palabra: se leen en el texto).
export const ITEM_OPTION_KEYS = ['A', 'B', 'C', 'D', 'E', 'F']

export const ITEMS = [
  {
    id: 'puerta',
    icon: 'DoorOpen',
    name: 'la puerta',
    prompt: '¿Por qué puerta salen?',
    options: {
      A: { label: 'Puerta verde', detail: 'Tiene grabada la palabra EVITAR', image: 'door_1' },
      B: { label: 'Puerta violeta', detail: 'Tiene grabada la palabra IMPONER', image: 'door_2' },
      C: { label: 'Puerta amarilla', detail: 'Tiene grabada la palabra INTERRUMPIR', image: 'door_3' },
      D: { label: 'Puerta gris', detail: 'Tiene grabada la palabra APURAR', image: 'door_4' },
      E: { label: 'Puerta azul', detail: 'Tiene grabada la palabra COMPRENDER', image: 'door_5' },
      F: { label: 'Puerta roja', detail: 'Tiene grabada la palabra RESPONDER', image: 'door_6' },
    },
    correct: 'E',
  },
  {
    id: 'llave',
    icon: 'KeyRound',
    name: 'la llave',
    prompt: '¿Qué llave abre la puerta?',
    options: {
      A: { label: 'Llave del trébol', detail: 'Grabado: SUPOSICIÓN', image: 'key_1' },
      B: { label: 'Llave de la pica', detail: 'Grabado: SILENCIO', image: 'key_2' },
      C: { label: 'Llave del corazón', detail: 'Grabado: PRISA', image: 'key_3' },
      D: { label: 'Llave del rombo', detail: 'Grabado: RETROALIMENTACIÓN', image: 'key_4' },
      E: { label: 'Llave de la estrella', detail: 'Grabado: RUMOR', image: 'key_5' },
      F: { label: 'Llave de la luna', detail: 'Grabado: JUICIO', image: 'key_6' },
    },
    correct: 'D',
  },
  {
    id: 'mapa',
    icon: 'Map',
    name: 'el mapa',
    prompt: '¿Qué mapa los lleva a la salida?',
    options: {
      A: { label: 'Mapa de la ruta sin consultar', detail: null, image: 'map_1' },
      B: { label: 'Mapa de la ruta adivinada', detail: null, image: 'map_2' },
      C: { label: 'Mapa del camino de siempre', detail: null, image: 'map_3' },
      D: { label: 'Mapa de la ruta compartida', detail: null, image: 'map_4' },
      E: { label: 'Mapa de la ruta impuesta', detail: null, image: 'map_5' },
      F: { label: 'Mapa del atajo personal', detail: null, image: 'map_6' },
    },
    correct: 'D',
  },
  {
    // El id sigue siendo "linterna" (partidas guardadas); en pantalla es "la luz".
    id: 'linterna',
    icon: 'Lightbulb',
    name: 'la luz',
    prompt: '¿Qué luz ilumina el pasillo?',
    options: {
      A: { label: 'Vela', detail: 'Ilumina solo las palabras', image: 'light_1' },
      B: { label: 'Lámpara de aceite', detail: 'Ilumina lo que ya creías', image: 'light_2' },
      C: { label: 'Farol de camping', detail: 'Ilumina el contexto completo', image: 'light_3' },
      D: { label: 'Linterna', detail: 'Ilumina la primera impresión', image: 'light_4' },
      E: { label: 'Farol antiguo', detail: 'Ilumina solo lo que querés ver', image: 'light_5' },
      F: { label: 'Antorcha', detail: 'Ilumina solo a quien habla más fuerte', image: 'light_6' },
    },
    correct: 'C',
  },
  {
    id: 'candado',
    icon: 'LockKeyhole',
    name: 'el código del candado',
    prompt: '¿Cuál es el código del candado?',
    options: {
      A: { label: '3 · 8 · 1 · 5', detail: null },
      B: { label: '8 · 3 · 5 · 1', detail: null },
      C: { label: '1 · 5 · 3 · 8', detail: null },
      D: { label: '5 · 1 · 8 · 3', detail: null },
      E: { label: '8 · 1 · 3 · 5', detail: null },
      F: { label: '3 · 5 · 8 · 1', detail: null },
    },
    correct: 'D',
  },
  {
    id: 'palabra',
    icon: 'ScrollText',
    name: 'la palabra secreta',
    prompt: '¿Cuál es la palabra secreta del guardián?',
    options: {
      A: { label: 'DIÁLOGO', detail: null },
      B: { label: 'CERTEZA', detail: null },
      C: { label: 'OBEDIENCIA', detail: null },
      D: { label: 'VELOCIDAD', detail: null },
      E: { label: 'CONTROL', detail: null },
      F: { label: 'VICTORIA', detail: null },
    },
    correct: 'A',
  },
]

// ---- Helpers puros (testeables, sin Firebase) ----

export const teamIds = (count) => Array.from({ length: count }, (_, i) => `team${i + 1}`)

// Categorías de la sala final para una partida de `count` equipos, en orden.
export const itemsForGame = (count) => {
  if (count > ITEMS.length) {
    throw new Error(`Hay ${ITEMS.length} categorías de ítems: máximo ${ITEMS.length} equipos`)
  }
  return ITEMS.slice(0, count)
}

// Ítem que recibe un equipo al terminar el cuestionario: la respuesta correcta
// de "su" categoría. team1 → ITEMS[0], team2 → ITEMS[1], …
export const itemForTeam = (teamId) => {
  const item = ITEMS[Number(teamId.replace('team', '')) - 1]
  return { item, option: item.options[item.correct] }
}

// ¿La opción elegida es correcta? (cualquiera de las marcadas vale)
export const isCorrectOption = (challenge, option) => challenge.correct.includes(option)

// Validación de una pregunta del editor. Devuelve una lista de errores en español
// (vacía = válida), avisos que no bloquean el guardado, y los mismos errores
// agrupados por campo (`byField`) para mostrarlos junto a cada uno en el formulario.
// Campos: question, scenario, options.A…options.D, options (repetidas), correct, officialArgument.
export const validateChallenge = (c, { editor } = CONFIG) => {
  const errors = []
  const warnings = []
  const byField = {}
  const add = (field, message) => {
    errors.push(message)
    ;(byField[field] ??= []).push(message)
  }
  const text = (v) => (v ?? '').trim()
  if (!text(c.question)) add('question', 'Escribí la pregunta.')
  if (text(c.question).length > editor.maxQuestionLength)
    add('question', `La pregunta puede tener hasta ${editor.maxQuestionLength} caracteres.`)
  if (text(c.scenario).length > editor.maxScenarioLength)
    add('scenario', `La situación puede tener hasta ${editor.maxScenarioLength} caracteres.`)
  for (const k of editor.optionKeys) {
    if (!text(c.options?.[k])) add(`options.${k}`, `Completá la opción ${k}.`)
    else if (text(c.options[k]).length > editor.maxOptionLength)
      add(`options.${k}`, `La opción ${k} puede tener hasta ${editor.maxOptionLength} caracteres.`)
  }
  const labels = editor.optionKeys.map((k) => text(c.options?.[k]).toLowerCase()).filter(Boolean)
  if (new Set(labels).size !== labels.length) add('options', 'Hay opciones repetidas.')
  if (!Array.isArray(c.correct) || c.correct.length === 0)
    add('correct', 'Marcá al menos una opción correcta.')
  else if (c.correct.length === editor.optionKeys.length)
    warnings.push('Todas las opciones están marcadas como correctas: nadie puede equivocarse.')
  if (text(c.officialArgument).length > editor.maxOfficialArgumentLength)
    add('officialArgument', `El argumento de referencia puede tener hasta ${editor.maxOfficialArgumentLength} caracteres.`)
  return { errors, warnings, byField }
}
