// Ludoteca v5.0 — Módulo Core (Config, Estado, Utilidades, Perfiles, Persistencia y Caché)
// =========================================================================
// 1. CONFIGURACIÓN OPCIONAL EN CÓDIGO (RECOMENDADO DEJAR VACÍO EN GITHUB PÚBLICO)
// =========================================================================
// Para privacidad en GitHub Pages público, deja esto tal cual y pega tu URL /exec
// + PIN secreto desde el botón superior de la app en tu móvil.
const GOOGLE_SHEETS_API_URL = "PEGA_AQUI_TU_URL_EXEC";
const APP_VERSION = 'v5.3';

// =========================================================================
// 2. CLAVES DE ALMACENAMIENTO LOCAL
// =========================================================================
const KEYS = {
  THEME: 'ludoteca_theme_v1',
  SHEETS_URL: 'ludoteca_sheets_url_v1',
  SHEETS_PIN: 'ludoteca_sheets_pin_v1',
  GAMES: 'ludoteca_games_v1',
  HISTORY: 'ludoteca_history_v1',
  DRAFT: 'ludoteca_draft_v1',
  PLAYERS: 'ludoteca_frequent_players_v1',
  DELETED_GAMES: 'ludoteca_deleted_games_v1',
  PENDING_DELETES: 'ludoteca_pending_deletes_v1',
  TIMER: 'ludoteca_timer_v1',
  TABLE_TOOLS: 'ludoteca_table_tools_v1',
  PLAYER_PROFILES: 'ludoteca_player_profiles_v1',
  CATALOG_META: 'ludoteca_catalog_meta_v1',
  SHELF_PROFILE: 'ludoteca_shelf_profile_v1',
  ACTIVE_VELADA: 'ludoteca_active_velada_v1',
};

// =========================================================================
// 3. LUDOTECA INICIAL (CON METADATOS Y MARCADORES INTEGRADOS)
// =========================================================================
const DEFAULT_GAMES = [
  {
    id: 'wyrmspan',
    name: 'Wyrmspan',
    color: '#831843',
    color2: '#500724',
    icon: 'dragon',
    scoringType: 'points',
    minPlayers: 1,
    maxPlayers: 5,
    defaultDuration: 90,
    extraType: 'wyrmspan',
    playModes: ['Multijugador', 'Solitario (Automa)'],
    quickCalc: 'wyrmspan',
    tagline: 'Cuevas y dragones',
  },
  {
    id: 'splendor_duel',
    name: 'Splendor Duel',
    color: '#2563EB',
    color2: '#1E3A8A',
    icon: 'gem',
    scoringType: 'points',
    minPlayers: 2,
    maxPlayers: 2,
    defaultDuration: 30,
    extraType: 'splendor',
    winModeLabel: 'Condición de victoria',
    winModes: ['20 puntos', '10 coronas', '10 de un color'],
    tagline: 'Duelo de gemas y coronas',
  },
  {
    id: 'terraforming_mars',
    name: 'Terraforming Mars',
    color: '#B4451F',
    color2: '#7A2A10',
    icon: 'planet',
    scoringType: 'points',
    minPlayers: 1,
    maxPlayers: 5,
    defaultDuration: 120,
    extraType: 'tfm',
    playModes: ['Multijugador', 'Solitario'],
    quickCalc: 'tfm',
    tagline: 'Corporaciones en Marte',
  },
  {
    id: 'harmonies',
    name: 'Harmonies',
    color: '#1F6E43',
    color2: '#12462A',
    icon: 'hex',
    scoringType: 'points',
    minPlayers: 1,
    maxPlayers: 4,
    defaultDuration: 30,
    extraType: 'harmonies',
    playModes: ['Multijugador', 'Solitario'],
    quickCalc: 'harmonies',
    tagline: 'Paisajes y hábitats',
  },
  {
    id: 'lotr_duel',
    name: 'Lord of the Rings: Duel',
    color: '#8A7336',
    color2: '#54451E',
    icon: 'ring',
    scoringType: 'winner_only',
    minPlayers: 2,
    maxPlayers: 2,
    defaultDuration: 30,
    extraType: 'lotr_duel',
    winModeLabel: 'Condición de victoria',
    winModes: ['Anillo / Monte', '6 Pueblos', '7 Regiones'],
    tagline: 'Duelo por la Tierra Media',
  },
  {
    id: 'lotr_battle',
    name: 'Lord of the Rings: Battle for Middle-earth',
    color: '#4D6B1E',
    color2: '#2A3D0E',
    icon: 'sword',
    scoringType: 'points',
    minPlayers: 2,
    maxPlayers: 4,
    defaultDuration: 45,
    extraType: 'none',
    tagline: 'Derrota villanos y suma puntos',
  },
  {
    id: 'jaipur',
    name: 'Jaipur',
    color: '#EAB308',
    color2: '#9A6E00',
    icon: 'camel',
    scoringType: 'points',
    minPlayers: 2,
    maxPlayers: 2,
    defaultDuration: 25,
    extraType: 'none',
    winModeLabel: 'Forma de victoria',
    winModes: ['2–0 Sellos', '2–1 Sellos', 'Por puntos'],
    allowCustomWinMode: true,
    tagline: 'Comercio y sellos del Maharajá',
  },
  {
    id: 'unstable_unicorns',
    name: 'Unstable Unicorns',
    color: '#D946EF',
    color2: '#86198F',
    icon: 'unicorn',
    scoringType: 'winner_only',
    minPlayers: 2,
    maxPlayers: 8,
    defaultDuration: 30,
    extraType: 'none',
    winModeLabel: 'Forma de victoria',
    winModes: ['7 unicornios', '6 unicornios (6+ jug.)'],
    allowCustomWinMode: true,
    tagline: 'Construye tu establo de unicornios',
  },
  {
    id: 'oceanos_de_papel',
    name: 'Sea Salt & Paper',
    color: '#035388',
    color2: '#083354',
    icon: 'origami',
    scoringType: 'points',
    minPlayers: 2,
    maxPlayers: 4,
    defaultDuration: 25,
    extraType: 'none',
    winModeLabel: 'Objetivo / Victoria',
    winModes: ['40 puntos', '35 puntos', '30 puntos', '4 Sirenas'],
    allowCustomWinMode: true,
    tagline: 'Origami, combos y sirenas',
  },
  {
    id: 'last_bullet',
    name: 'Last Bullet',
    color: '#5C3317',
    color2: '#331A0B',
    icon: 'target',
    scoringType: 'winner_only',
    minPlayers: 1,
    maxPlayers: 5,
    defaultDuration: 20,
    extraType: 'last_bullet',
    playModes: ['PvP', 'Cooperativo', 'Solitario'],
    tagline: 'PvP (2–5 jug.), cooperativo o solitario',
  },
  {
    id: 'splendor_marvel',
    name: 'Splendor Marvel',
    color: '#DC2626',
    color2: '#991B1B',
    icon: 'gauntlet',
    scoringType: 'points',
    minPlayers: 2,
    maxPlayers: 4,
    defaultDuration: 30,
    extraType: 'none',
    winModeLabel: 'Forma de victoria',
    winModes: ['16+ pts (Guantelete)', 'Desempate Vengadores', 'Desempate cartas'],
    allowCustomWinMode: true,
    tagline: 'Reúne las Gemas del Infinito',
  },
  {
    id: 'azul_duel',
    name: 'Azul Duel',
    color: '#1D2F6F',
    color2: '#111C45',
    icon: 'tile',
    scoringType: 'points',
    minPlayers: 2,
    maxPlayers: 2,
    defaultDuration: 45,
    extraType: 'none',
    winModeLabel: 'Forma de victoria',
    winModes: ['Por puntos', 'Desempate (bonos)'],
    allowCustomWinMode: true,
    tagline: 'Azulejos y cúpulas para 2',
  },
  {
    id: 'ttr_europa',
    name: 'Ticket to Ride: Europa',
    color: '#C27803',
    color2: '#7D4B00',
    icon: 'train',
    scoringType: 'points',
    minPlayers: 2,
    maxPlayers: 5,
    defaultDuration: 45,
    extraType: 'none',
    quickCalc: 'ttr',
    tagline: 'Rutas ferroviarias por Europa',
  },
  {
    id: 'monopoly_deal',
    name: 'Monopoly Deal',
    color: '#10B981',
    color2: '#047857',
    icon: 'bank',
    scoringType: 'winner_only',
    minPlayers: 2,
    maxPlayers: 5,
    defaultDuration: 15,
    extraType: 'none',
    winModeLabel: 'Forma de victoria',
    winModes: ['3 propiedades', '4 propiedades', '5 propiedades'],
    allowCustomWinMode: true,
    tagline: 'Sets completos de propiedades',
  },
  {
    id: 'skull_king',
    name: 'Skull King',
    color: '#334155',
    color2: '#0F172A',
    icon: 'skull',
    scoringType: 'points',
    minPlayers: 2,
    maxPlayers: 8,
    defaultDuration: 30,
    extraType: 'none',
    quickCalc: 'skullking',
    tagline: 'Bazas y apuestas · 10 rondas',
  },
  {
    id: 'faraway',
    name: 'Faraway',
    color: '#5EA2F5',
    color2: '#2563EB',
    icon: 'compass',
    scoringType: 'points',
    minPlayers: 2,
    maxPlayers: 6,
    defaultDuration: 25,
    extraType: 'none',
    quickCalc: 'faraway',
    tagline: 'Draft y puntuación inversa',
  },
  {
    id: 'trio',
    name: 'Trío',
    color: '#06B6D4',
    color2: '#0E7490',
    icon: 'trio',
    scoringType: 'winner_only',
    minPlayers: 3,
    maxPlayers: 6,
    defaultDuration: 15,
    extraType: 'trio',
    winModeLabel: 'Cómo se ganó',
    winModes: ['3 Tríos', 'Trío de Sietes', '2 Tríos conectados'],
    allowCustomWinMode: true,
    tagline: 'Deducción de tríos',
  },
  {
    id: 'virus',
    name: 'Virus!',
    color: '#84CC16',
    color2: '#4D7C0F',
    icon: 'virus',
    scoringType: 'winner_only',
    minPlayers: 2,
    maxPlayers: 6,
    defaultDuration: 15,
    extraType: 'none',
    winModeLabel: 'Forma de victoria',
    winModes: ['4 órganos', '5 órganos', '6 órganos'],
    allowCustomWinMode: true,
    tagline: 'Cuerpo sano sin virus',
  },
  {
    id: 'odin',
    name: 'Odín',
    color: '#4338CA',
    color2: '#281F85',
    icon: 'helmet',
    scoringType: 'points',
    lowestWins: true,
    minPlayers: 2,
    maxPlayers: 6,
    defaultDuration: 15,
    extraType: 'none',
    quickCalc: 'odin',
    tagline: 'Escalada · menos puntos gana',
  },
  {
    id: 'got_five',
    name: 'Got Five!',
    color: '#DB2777',
    color2: '#831843',
    icon: 'hand',
    scoringType: 'winner_only',
    minPlayers: 2,
    maxPlayers: 5,
    defaultDuration: 20,
    extraType: 'none',
    tagline: 'Deducción de 5 números',
  },
  {
    id: 'the_mind',
    name: 'The Mind',
    color: '#0F766E',
    color2: '#115E59',
    icon: 'mind',
    scoringType: 'coop',
    minPlayers: 2,
    maxPlayers: 4,
    defaultDuration: 15,
    extraType: 'themind',
    tagline: 'Cooperativo en silencio',
  },
  {
    id: 'flip_7',
    name: 'Flip 7',
    color: '#9333EA',
    color2: '#581C87',
    icon: 'cards',
    scoringType: 'points',
    minPlayers: 2,
    maxPlayers: 8,
    defaultDuration: 20,
    extraType: 'none',
    winModeLabel: 'Objetivo de puntos',
    winModes: ['200 puntos', '150 puntos', '300 puntos'],
    allowCustomWinMode: true,
    quickCalc: 'flip7',
    tagline: 'Tienta la suerte hasta 200',
  },
  {
    id: 'sleeping_queens',
    name: 'Sleeping Queens',
    color: '#F472B6',
    color2: '#BE185D',
    icon: 'crown',
    scoringType: 'points',
    minPlayers: 2,
    maxPlayers: 5,
    defaultDuration: 20,
    extraType: 'none',
    winModeLabel: 'Forma de victoria',
    winModes: ['50 puntos', '5 reinas', '40 puntos', '4 reinas'],
    allowCustomWinMode: true,
    tagline: 'Despierta reinas y suma puntos',
  },
  {
    id: 'exploding_kittens',
    name: 'Exploding Kittens',
    color: '#F97316',
    color2: '#C2410C',
    icon: 'cat',
    scoringType: 'winner_only',
    minPlayers: 2,
    maxPlayers: 10,
    defaultDuration: 15,
    extraType: 'none',
    tagline: 'Último superviviente',
  },
  {
    id: 'sushi_go',
    name: 'Sushi Go!',
    color: '#FB7185',
    color2: '#BE123C',
    icon: 'sushi',
    scoringType: 'points',
    minPlayers: 2,
    maxPlayers: 5,
    defaultDuration: 15,
    extraType: 'none',
    quickCalc: 'sushigo',
    tagline: 'Draft de 3 rondas',
  },
];

const LEGACY_GAME_COLORS_V1 = {
  wyrmspan: '#9B2C4E',
  terraforming_mars: '#C84B31',
  harmonies: '#2E7D4F',
  lotr_duel: '#B45309',
  lotr_battle: '#3F6212',
  jaipur: '#D97706',
  unstable_unicorns: '#A21CAF',
  oceanos_de_papel: '#0369A1',
  last_bullet: '#991B1B',
  splendor_marvel: '#B91C1C',
  azul_duel: '#1D4ED8',
  ttr_europa: '#D97706',
  monopoly_deal: '#15803D',
  skull_king: '#1E293B',
  faraway: '#0284C7',
  trio: '#0891B2',
  virus: '#16A34A',
  odin: '#4F46E5',
  the_mind: '#0D9488',
  flip_7: '#7C3AED',
  sleeping_queens: '#EC4899',
  exploding_kittens: '#EA580C',
  sushi_go: '#E11D48',
};

function migrateGamePaletteColors(gameList) {
  if (!Array.isArray(gameList)) return false;
  let changed = false;
  gameList.forEach((g) => {
    if (!g || !g.id) return;
    const def = DEFAULT_GAMES.find((d) => d.id === g.id);
    if (!def) return;
    const legacyHex = LEGACY_GAME_COLORS_V1[g.id];
    const curColor = String(g.color || '').trim().toLowerCase();
    if (!curColor || (legacyHex && curColor === legacyHex.toLowerCase())) {
      if (curColor !== def.color.toLowerCase() || String(g.color2 || '').trim().toLowerCase() !== (def.color2 || '').toLowerCase()) {
        g.color = def.color;
        g.color2 = def.color2;
        changed = true;
      }
    }
  });
  return changed;
}

const LEGACY_RULES_NOTES_V1 = {
  wyrmspan: '• Setup: 3 monedas, 1 huevo, 3 cartas de dragón y 3 de cueva (conserva 4 en total pagando el resto en recursos/cartas).\n• 4 rondas; al pasar ya no actúas hasta la siguiente ronda.\n• Desempate: más monedas > más recursos > más cartas en mano.',
  splendor_duel: '• 3 victorias inmediatas: 20 pts, 10 coronas o 10 pts de un mismo color.\n• Rellenar el tablero otorga 1 privilegio al rival.\n• Nunca puedes tener más de 10 gemas al final de tu turno.',
  terraforming_mars: '• Inicio: VT 20 (14 en solitario). En estándar compras cartas iniciales a 3 M€ c/u.\n• Hitos: 8 M€ (máx. 3 entre todos). Recompensas: 8 / 14 / 20 M€.\n• Fin al completar 14% O₂, +8 °C y 9 océanos (+ última fase de vegetación).\n• Desempate: más M€.',
  harmonies: '• 2 jug: quita 2 cartas de cada color si quieres partidas más tensas; bolsa estándar.\n• Fin: bolsa vacía o ≤2 espacios libres en algún tablero (se igualan turnos).\n• Desempate: más cubos de animal colocados.',
  lotr_duel: '• 3 victorias inmediatas: completar el Camino del Anillo, reunir 6 Pueblos distintos o controlar las 7 Regiones.\n• Si termina el Capítulo 3 sin victoria directa, gana quien controle más Regiones.',
  lotr_battle: '• Juego de cartas: derrota villanos para ir acumulando puntos.\n• Al final de la partida gana quien sume más puntos de victoria.',
  jaipur: '• Setup: 5 cartas por jugador; 3 camellos en el centro + 2 cartas del mazo.\n• Los camellos van a tu rebaño y no cuentan para el límite de mano (7).\n• Fin de ronda: 3 pilas vacías o mazo agotado. Al mejor de 3 Sellos.\n• Desempate de ronda: más fichas de bonificación > más fichas de mercancía.',
  unstable_unicorns: '• 2 jugadores: retira las cartas marcadas para 2p y gana el primero en reunir 7 unicornios.\n• 3–5 jugadores: 7 unicornios. 6–8 jugadores: 6 unicornios.\n• Límite de mano: 7 cartas al final de tu turno.',
  oceanos_de_papel: '• Objetivo estándar: 40 pts (2 jug.), 35 pts (3 jug.), 30 pts (4 jug.).\n• 4 Sirenas = victoria inmediata.\n• Puedes anunciar "Basta" o "Última oportunidad" a partir de 7 pts en mesa + mano.',
  last_bullet: '• Admite modo PvP (2–5 jug.), Cooperativo y Solitario.\n• Recuerda seleccionar el modo arriba antes de guardar para que cuente en tus estadísticas PvP o Coop.',
  splendor_marvel: '• Fin de partida al llegar a 16+ pts teniendo al menos 1 carta de cada color y la ficha verde (Gema del Tiempo) para reclamar el Guantelete.\n• Desempate: ficha de Vengadores > menos cartas compradas.',
  azul_duel: '• Duelo para 2 con cúpulas, fichas de bonificación y ronda de 5 fases.\n• Recuerda que losetas sobrantes caen al suelo y restan puntos.\n• Desempate: más fichas de bonificación completadas.',
  ttr_europa: '• Setup: 45 vagones, 3 estaciones, 4 cartas de vagón, 1 billete largo + 3 normales (quédate mínimo 2).\n• Cada estación sin usar vale +4 pts; ruta continua más larga = +10 pts.\n• Desempate: más billetes completados > más estaciones sin usar.',
  monopoly_deal: '• Setup: 5 cartas. En tu turno roba 2 y juega hasta 3 cartas.\n• Límite de mano: 7 cartas al terminar tu turno.\n• Gana el primero con 3 grupos completos de propiedades de distinto color.',
  skull_king: '• 10 rondas (de 1 a 10 cartas). Jerarquía: Sirena > Skull King > Piratas > Sirena.\n• Acertar apuesta: +20/baza (+bonus). Cero acertado: +10×ronda. Fallo: −10 por diferencia.',
  faraway: '• Mano constante de 3 cartas; se juegan 8 regiones de izquierda a derecha.\n• Si juegas un número mayor que el anterior, robas Santuario(s).\n• Puntuación inversa: voltea todas y revela de la 8 a la 1.',
  trio: '• Reparto: 3p = 9 cartas (9 mesa), 4p = 7 (8 mesa), 5p = 6 (6 mesa), 6p = 5 (6 mesa). Ordena tu mano de menor a mayor.\n• Victoria: 3 tríos o el trío de 7s (o 2 tríos conectados en modo picante).',
  virus: '• Mano siempre de 3 cartas. En tu turno juega 1 carta o descarta las que quieras y vuelve a robar hasta 3.\n• Gana el primero con 4 órganos sanos de distinto color (o 5/6 con expansiones).',
  odin: '• 9 cartas por jugador. Juega igual o +1 carta que la jugada anterior superando su valor numérico (mismo color o mismo número).\n• Al acabar una ronda: +1 pt por carta en mano. Fin al llegar a 15+ pts · gana el MENOR puntaje.',
  got_five: '• Deducción rápida de los 5 números secretos.\n• Marca con la corona al jugador que consiga resolver o imponerse primero.',
  the_mind: '• Niveles objetivo: 12 (2 jug.), 10 (3 jug.), 8 (4 jug.).\n• Sin hablar ni hacer gestos: jugad las cartas de menor a mayor.\n• Todos pueden proponer usar un Shuriken levantando la mano.',
  flip_7: '• Si robas un número que ya tienes delante haces Bust (0 pts en la ronda).\n• 7 números distintos = fin instantáneo de ronda y +15 pts extra.\n• El ×2 multiplica solo tus cartas de número antes de sumar modificadores (+2..+10). Objetivo: 200 pts.',
  sleeping_queens: '• 2–3 jugadores: gana quien despierte 5 reinas o sume 50 pts.\n• 4–5 jugadores: 4 reinas o 40 pts.\n• Recuerda que la Reina Rosa y la Reina Gato/Perro tienen restricciones entre sí.',
  exploding_kittens: '• Setup: 7 cartas + 1 Desactivación (Defuse) por jugador; mete (N−1) bombas en el mazo.\n• Puedes jugar tantas cartas de acción como quieras antes de robar 1 carta al final de tu turno.',
  sushi_go: '• 3 rondas. Reparto: 2p = 10 cartas, 3p = 9, 4p = 8, 5p = 7.\n• Wasabi multiplica ×3 el siguiente Nigiri que coloques encima.\n• Pudines se puntúan al final (+6 al mayor; −6 al menor solo con 3+ jugadores).',
};

const DEFAULT_RULES_NOTES = {
  wyrmspan: [
    '• Setup: 3 monedas, 1 huevo, 3 cartas de dragón y 3 de cueva; quédate 4 cartas en total (paga el resto con tus 3 recursos iniciales). Coloca 1 objetivo público por ronda (4 rondas).',
    '• Turno: 1 acción: Excavar cueva (1 moneda + coste), Atraer dragón (1 moneda + recursos/huevos) o Explorar cueva (1 moneda; el 2.º uso cuesta +1 huevo y el 3.º +2 huevos; máx. 3 exploraciones por cueva/ronda).',
    '• Claves: Al pasar ya no actúas hasta la nueva ronda (recibes 6 monedas y 1 huevo cada ronda). Límite al fin de turno: máx. 9 recursos y 9 cartas.',
    '• Fin y Puntos: Tras la 4.ª ronda suma Gremio, dragones, habilidades de fin, objetivos, huevos (1), almacenados (1), solapadas (1), monedas (1) y cada 4 recursos sobrantes (1).',
    '• Desempate: Más monedas > más recursos sobrantes > más cartas en mano.',
  ].join('\n'),
  splendor_duel: [
    '• Setup: Tablero 5×5 con 25 gemas en espiral, 3 filas de cartas (Niveles 1–3), 4 cartas reales y 3 privilegios. El 2.º jugador empieza con 1 privilegio.',
    '• Turno: Opcional antes de actuar: gastar privilegios (1 gema no oro c/u) o rellenar tablero (el rival gana 1 privilegio). Luego 1 acción: tomar hasta 3 gemas en línea sin oro (3 iguales o 2 perlas dan 1 privilegio al rival), comprar carta o reservar 1 carta + 1 oro.',
    '• Claves: Con 3 y 6 coronas eliges 1 carta real. Máximo 3 cartas reservadas y 10 gemas al terminar tu turno.',
    '• Victoria inmediata: Terminar tu turno con 20+ puntos, 10+ coronas o 10+ puntos en cartas de un mismo color.',
  ].join('\n'),
  terraforming_mars: [
    '• Setup: VT en 20 (14 en solitario). Eliges 1 de 2 corporaciones y compras las que quieras de tus 10 cartas iniciales a 3 M€ c/u.',
    '• Generación: 1) Orden de turno. 2) Investigación (robas 4 cartas, compras a 3 M€). 3) Acciones (1–2 por turno hasta que todos pasen). 4) Producción (energía sobrante pasa a calor y cobras VT + producción).',
    '• Claves: Hitos cuestan 8 M€ (+5 pts, máx. 3). Recompensas cuestan 8 / 14 / 20 M€ (+5 al 1.º, +2 al 2.º, máx. 3). 8 plantas = vegetación; 8 calor = +1 temperatura.',
    '• Fin y Desempate: Al completar 14 % O₂, +8 °C y 9 océanos (+ última fase de vegetación). Suma VT, hitos, recompensas, vegetaciones, ciudades (1 pt por vegetación adyacente) y cartas. Desempate: más M€.',
  ].join('\n'),
  harmonies: [
    '• Setup: Tablero en Cara A (Río) o Cara B (Islas), 3 fichas en cada espacio central y 5 cartas de animal visibles.',
    '• Turno: 1) Obligatorio: coge 3 fichas de un espacio y colócalas respetando alturas (Árbol: 0–2 marrones + verde; Montaña: 1–3 grises; Edificio: base gris/marrón/roja + roja). 2) Opcional: coger 1 carta de animal (máx. 4 activas) y colocar cubos en patrones completados.',
    '• Puntuación: Árboles (1/3/7), Montañas (1/3/7 solo si tocan otra montaña), Campos (5 pts por grupo de 2+ amarillas), Edificios (5 pts si tocan 3+ colores), Agua (Río: 2/5/8/11/15/+4; Islas: 5 c/u), Animales y Espíritu.',
    '• Fin y Desempate: Bolsa vacía o alguien queda con ≤2 espacios libres (se igualan turnos). Desempate: más cubos de animal colocados.',
  ].join('\n'),
  lotr_duel: [
    '• Setup: Comunidad vs Sauron. Prepara la Carrera del Anillo, las 7 Regiones con unidades iniciales, monedas iniciales, 3 losetas de Lugar y la pirámide del Capítulo 1.',
    '• Turno: Toma una carta descubierta de la pirámide (cómprala pagando recursos/monedas o descártala para ganar monedas según el capítulo) o adquiere una loseta de Lugar disponible.',
    '• Claves: Al reunir símbolos de una misma raza desbloqueas fichas de Alianza. En regiones con unidades de ambos bandos, estas se eliminan 1 a 1.',
    '• Victoria inmediata: Completar la Carrera del Anillo, reunir 6 Pueblos distintos o controlar/tener presencia en las 7 Regiones.',
    '• Fin del Capítulo 3: Si nadie logra victoria directa, gana quien tenga presencia en más Regiones.',
  ].join('\n'),
  lotr_battle: [
    '• Setup: Prepara el mazo de aventura y villanos y reparte la mano inicial de héroes y cartas de acción a cada jugador.',
    '• Turno: Juega cartas de tu mano para infligir daño a los villanos activos, activar efectos de apoyo o preparar combos de ataque.',
    '• Claves: Quien asesta el golpe definitivo captura la carta de villano y suma sus puntos de victoria; mide bien cuándo atacar para no dejar el remate servido al rival.',
    '• Fin y Victoria: Al derrotar al villano final o agotarse el mazo de enemigos, cada jugador suma los puntos de sus villanos derrotados. Gana quien obtenga más puntos.',
  ].join('\n'),
  jaipur: [
    '• Setup: 3 camellos + 2 cartas del mazo en el mercado central; 5 cartas por jugador (los camellos bajan a tu rebaño). Ordena las pilas de mercancía de mayor a menor y las bonificaciones (3, 4 y 5 cartas).',
    '• Turno: Toma cartas (1 mercancía, todos los camellos del mercado o intercambia 2+ cartas sin pasar de 7 en mano) O vende 1 tipo de mercancía (oro, plata y diamantes exigen mínimo 2 cartas) cobrando sus fichas + bono si vendes 3, 4 o 5.',
    '• Claves: Los camellos del rebaño NO cuentan para el límite de 7 cartas en mano. Mayor rebaño al final de la ronda suma la ficha de +5 pts.',
    '• Fin y Desempate: Ronda acaba con 3 pilas vacías o mazo agotado. Al mejor de 3 Sellos (2 rondas). Desempate de ronda: más fichas de bonificación > más fichas de mercancía.',
  ].join('\n'),
  unstable_unicorns: [
    '• Setup: En 2 jugadores retira las cartas marcadas para "2P". Todos empiezan con 1 Unicornio Bebé en su Establo y 5 cartas en mano.',
    '• Turno (4 fases): 1) Inicio de turno (efectos de tu Establo). 2) Roba 1 carta. 3) Acción: juega 1 carta de tu mano O roba otra carta. 4) Fin de turno: descarta hasta tener máximo 7 cartas.',
    '• Claves: Las cartas "Relincho" (Neigh) se juegan en cualquier momento para anular una carta rival (pueden encadenarse). Las Desventajas suelen jugarse en Establos enemigos.',
    '• Victoria: Primer jugador con 7 unicornios en su Establo (2–5 jug.) o 6 unicornios (6–8 jug.). Si se acaba el mazo gana quien tenga más unicornios.',
  ].join('\n'),
  oceanos_de_papel: [
    '• Setup: Baraja el mazo y voltea 2 cartas formando las 2 pilas de descarte; todos empiezan sin cartas en mano.',
    '• Turno: 1) Roba 2 cartas del mazo (te quedas 1 y descartas 1 en cualquier pila) O coge la superior de un descarte. 2) Opcional: baja parejas dúo (Cangrejos, Barcos, Peces o Tiburón+Nadador) para activar su poder (+1 pt c/u).',
    '• Fin de ronda: Con 7+ puntos (mano + mesa) puedes decir "STOP" (todos puntúan ya) o "ÚLTIMA OPORTUNIDAD" (los rivales juegan 1 turno; si sigues liderando cobras tus puntos + bonus de tu color mayoritario y ellos solo su bonus; si te superan, tú solo cobras tu bonus).',
    '• Victoria: Suma parejas, colecciones, multiplicadores y Sirenas (1 pt por carta de tu color mayoritario por cada Sirena; 4 Sirenas = victoria instantánea). Meta: 40 pts (2p), 35 pts (3p), 30 pts (4p).',
  ].join('\n'),
  last_bullet: [
    '• Modos: Admite PvP (2–5 jugadores), Cooperativo y Solitario; selecciona el modo arriba antes de guardar para separarlo en tus estadísticas.',
    '• Turno: Gestiona tus disparos, defensas, habilidades y recargas vigilando siempre las balas restantes del cargador para no quedar vendido.',
    '• Claves: Coordina el orden de acciones y guarda tus recursos defensivos para los turnos críticos de impacto.',
    '• Victoria: En PvP gana el último jugador en pie; en Cooperativo/Solitario ganáis al completar el objetivo antes de quedaros sin vidas ni munición.',
  ].join('\n'),
  splendor_marvel: [
    '• Setup: 4 cartas de cada nivel (1–3), losetas de Lugar según jugadores, loseta de Vengadores Unidos (+3 pts) y Guantelete. Fichas: 4 por color (2p), 5 (3p) o 7 (4p), más 5 grises y 1 verde (Gema del Tiempo).',
    '• Turno (1 acción): Tomar 3 fichas distintas, tomar 2 del mismo color (si quedan 4+), reservar 1 carta + 1 ficha gris (máx. 3 reservadas) o reclutar 1 personaje pagando con fichas y descuentos permanentes.',
    '• Claves: Máximo 10 fichas al acabar tu turno. Con 3+ iconos de Vengadores tomas la loseta (+3 pts), pero puede robártela quien te supere. Solo reclutar una carta de Nivel 3 otorga la ficha verde.',
    '• Fin y Desempate: Quien llegue a 16+ pts teniendo 1 carta de cada color y la ficha verde reclama el Guantelete (se igualan turnos). Desempate: loseta de Vengadores > menos cartas reclutadas.',
  ].join('\n'),
  azul_duel: [
    '• Setup: Tablero personal de cúpula, fichas de bonificación disponibles y pilas de discos/ofertas preparadas para 5 rondas.',
    '• Ronda: 1) Colocación de losetas de cúpula (boca arriba o apiladas para controlar la oferta). 2) Draft de fichas de color hacia tus líneas de patrón (1 color por línea; las sobrantes caen al suelo y restan puntos).',
    '• Claves: Al llenar una fila trasladas 1 ficha a tu cúpula puntuando por adyacencias verticales y horizontales. Completa los objetivos de tus fichas de bonificación para rematar la puntuación.',
    '• Fin y Desempate: Termina tras la 5.ª ronda sumando bonificaciones finales. Desempate: más fichas de bonificación completadas.',
  ].join('\n'),
  ttr_europa: [
    '• Setup: 45 vagones, 3 estaciones, 4 cartas de vagón, 1 billete largo y 3 normales (quédate mínimo 2; puedes descartar el largo). 5 cartas de vagón boca arriba.',
    '• Turno (1 acción): Robar 2 cartas (1 locomotora visible cuenta como tus 2 robos; 3 locomotoras visibles renuevan el mercado), cubrir 1 recorrido (en túneles revela 3 cartas del mazo y paga 1 extra por coincidencia), robar 3 billetes (quédate ≥1) o poner 1 estación (1/2/3 cartas iguales).',
    '• Claves: En 2–3 jugadores solo se usa una vía en rutas dobles. Cada estación sin usar vale +4 pts.',
    '• Fin y Desempate: Al quedar ≤2 vagones, todos juegan 1 último turno. Suma recorridos (1/2/4/7/15/21), billetes (+/−), estaciones (+4) y Expreso Europeo (+10). Desempate: más billetes completados > más estaciones sin usar.',
  ].join('\n'),
  monopoly_deal: [
    '• Setup: Reparte 5 cartas a cada jugador y deja el mazo en el centro.',
    '• Turno: Roba 2 cartas (5 si empiezas el turno sin cartas) y juega hasta 3 cartas en cualquier orden: dinero/acciones a tu Banco, propiedades a tu mesa o Acciones al centro.',
    '• Claves: Máximo 7 cartas en mano al terminar el turno. Nunca se devuelve cambio al pagar deudas y las cartas del Banco no vuelven a la mano. Reorganizar comodines en tu turno es gratis. "Di que no" anula cualquier acción contra ti.',
    '• Victoria: Gana al instante el primer jugador con 3 grupos completos de propiedades de colores distintos.',
  ].join('\n'),
  skull_king: [
    '• Setup: 10 rondas; en la ronda N se reparten N cartas a cada jugador.',
    '• Ronda: 1) Apuesta simultánea de cuántas bazas ganarás (0 a N). 2) Juego de bazas siguiendo el palo inicial (verde, morado, amarillo o negro/triunfo); las cartas especiales pueden jugarse en cualquier momento.',
    '• Jerarquía: Escape (pierde) < Colores < Negro (triunfo) < Piratas/Sirenas/Skull King. Triángulo: Pirata vence a Sirena, Skull King vence a Pirata y Sirena vence al Skull King (+40 bonus).',
    '• Puntuación: Acertar (>0): +20/baza + bonus (14 color +10, 14 negro +20, capturas +20/+30/+40). Fallar (>0): −10 por diferencia (sin bonus). Apostar 0: +10×ronda si aciertas, −10×ronda si fallas.',
  ].join('\n'),
  faraway: [
    '• Setup: 3 cartas de Región en mano por jugador y (N+1) cartas de Región visibles en el centro.',
    '• Ronda (8 rondas): 1) Todos eligen y revelan a la vez 1 Región y la añaden a la derecha de su fila. 2) En orden ascendente del número jugado, cada uno roba 1 nueva Región del centro (siempre 3 en mano).',
    '• Santuarios: Si tu número jugado es MAYOR que el de tu carta anterior, robas (1 + tus iconos de mapa) cartas de Santuario y te quedas 1 boca arriba.',
    '• Puntuación inversa: Al acabar las 8 rondas, voltea tus 8 Regiones y revélalas de derecha a izquierda (de la 8 a la 1); cada carta solo cuenta símbolos visibles en ese momento (ya reveladas + Santuarios). Desempate: menor suma de números de tus 8 Regiones.',
  ].join('\n'),
  trio: [
    '• Setup: 3p = 9 mano / 9 mesa; 4p = 7 / 8; 5p = 6 / 6; 6p = 5 / 6. Ordena tu mano de menor a mayor sin cambiar el orden.',
    '• Turno: Revela cartas de una en una pidiendo a cualquier jugador (o a ti mismo) su carta MÁS BAJA o MÁS ALTA, o volteando 1 de la mesa.',
    '• Claves: Si las cartas reveladas coinciden en número puedes seguir hasta juntar 3 iguales y ganar el trío. En cuanto aparezca un número diferente, termina tu turno y las cartas vuelven a su sitio.',
    '• Victoria: Modo Simple: 3 tríos O el trío de 7s. Modo Picante: 2 tríos conectados (números pequeños de la esquina) O el trío de 7s.',
  ].join('\n'),
  virus: [
    '• Setup: Reparte 3 cartas a cada jugador y deja el mazo en el centro.',
    '• Turno: Juega 1 carta (órgano propio sin repetir color, virus a un rival, medicina propia o Tratamiento) O descarta las cartas que quieras de tu mano. Al acabar, roba siempre hasta tener 3 cartas.',
    '• Claves: 1 virus infecta; 2.º virus extirpa el órgano. 1 medicina cura un virus o vacuna un órgano sano; 2.ª medicina lo INMUNIZA para siempre. Los comodines valen por cualquier color.',
    '• Victoria: Gana al instante quien consiga 4 órganos sanos de distinto color (5 o 6 con expansiones).',
  ].join('\n'),
  odin: [
    '• Setup: Reparte 9 cartas a cada jugador; las sobrantes no entran en la ronda.',
    '• Turno: Supera la jugada en mesa o pasa. Debes jugar el MISMO número de cartas o exactamente 1 carta MÁS; si juegas 2+, deben compartir color O número (se ordenan de mayor a menor para leer el número, ej. 7 y 4 = 74).',
    '• Claves: Tras superar una jugada, te llevas OBLIGATORIAMENTE 1 carta de la jugada anterior a tu mano (salvo si acabas de vaciar tu mano y ganar la ronda). Si todos pasan, quien jugó último limpia la mesa y sale libre.',
    '• Fin y Victoria: Al vaciar su mano alguien, el resto suma +1 pt por carta restante. Cuando alguien alcanza 15+ pts acaba la partida y gana el MENOR puntaje.',
  ].join('\n'),
  got_five: [
    '• Setup: Prepara los 5 números secretos y los soportes/cartas de deducción para cada jugador.',
    '• Turno: Formula preguntas o jugadas de descarte para acotar las posiciones y valores de los 5 números ocultos.',
    '• Claves: Contrasta las pistas abiertas con los extremos ya descartados antes de lanzar una adivinación definitiva.',
    '• Victoria: Gana el primer jugador que consiga deducir los 5 números o completar el objetivo de la partida.',
  ].join('\n'),
  the_mind: [
    '• Setup: Vidas iniciales = n.º de jugadores y 1 Shuriken. Niveles objetivo: 12 (2p), 10 (3p), 8 (4p). En el nivel N se reparten N cartas (1–100) por jugador.',
    '• Ronda: Prohibido hablar, gesticular o hacer señas. Jugad las cartas al centro en orden estrictamente ascendente según vuestra intuición del tiempo.',
    '• Claves: Si alguien tiene una carta menor que la jugada, grita "¡Alto!", perdéis 1 vida y se descartan todas las cartas inferiores antes de seguir. Si todos levantan la mano usáis 1 Shuriken (cada uno descarta su carta más baja boca arriba).',
    '• Recompensas y Fin: Al superar ciertos niveles recuperáis vidas (nv. 3, 6, 9) o Shurikens (nv. 2, 5, 8). Ganáis al completar el último nivel; perdéis con 0 vidas.',
  ].join('\n'),
  flip_7: [
    '• Setup: Mazo con copias igual a su valor (doce 12s, once 11s… hasta un 1 y un 0), modificadores (+2 a +10, ×2) y cartas de acción.',
    '• Turno: Por orden, cada jugador activo elige "Pedir" (roba carta) o "Plantarse" (asegura sus puntos y sale de la ronda).',
    '• Claves: Si robas un número que ya tienes delante haces BUST (0 pts en la ronda), salvo si tienes Segunda Oportunidad. Acciones: Congelar (planta a un jugador), Roba 3 (fuerza 3 robos), Segunda Oportunidad (salva 1 duplicado).',
    '• Puntuación y Fin: 7 números distintos = fin inmediato de ronda y +15 pts extra. El ×2 multiplica solo tus cartas de número antes de sumar modificadores. Al superar 200 pts al fin de una ronda, gana quien tenga más puntos.',
  ].join('\n'),
  sleeping_queens: [
    '• Setup: 12 Reinas boca abajo en el centro y 5 cartas en mano por jugador.',
    '• Turno (1 acción y robas hasta 5 cartas): Rey (despiertas 1 Reina), Caballero (robas Reina rival salvo Dragón), Poción (duermes Reina rival salvo Varita), Bufón (revelas 1 carta: acción = repites turno; número = cuentas desde ti para despertar Reina), o descartar números (1 carta, pareja igual o suma válida ej. 2+3=5).',
    '• Claves: La Reina Rosa despierta otra Reina gratis. No puedes tener a la vez la Reina Gato y la Reina Perro (si sale la segunda, vuelve boca abajo).',
    '• Victoria: 2–3 jugadores: 5 Reinas o 50 pts. 4–5 jugadores: 4 Reinas o 40 pts.',
  ].join('\n'),
  exploding_kittens: [
    '• Setup: Retira bombas y Defuse; reparte 7 cartas + 1 Defuse a cada jugador. Mete (N−1) Exploding Kittens y los Defuse sobrantes en el mazo y baraja.',
    '• Turno: 1) Juega tantas cartas de acción como quieras (o ninguna). 2) Roba 1 carta del mazo para cerrar tu turno.',
    '• Claves: Si robas bomba sin Defuse quedas eliminado; con Defuse la escondes donde quieras del mazo. 2 cartas iguales roban 1 carta al azar a un rival; 3 iguales piden una carta concreta. "Nope" anula casi cualquier carta salvo Defuse y bombas.',
    '• Victoria: Gana el último superviviente en mesa.',
  ].join('\n'),
  sushi_go: [
    '• Setup: 3 rondas. Cartas iniciales: 10 (2p), 9 (3p), 8 (4p) o 7 (5p).',
    '• Ronda: Todos eligen en secreto 1 carta, la revelan a la vez y pasan el resto de la mano a la izquierda hasta vaciarlas.',
    '• Puntuación: Tempura (pareja = 5), Sashimi (trío = 10), Gyoza (1/3/6/10/15), Nigiris (1/2/3; sobre Wasabi previo ×3 = 3/6/9), Maki (+6 al 1.º, +3 al 2.º; empates dividen redondeando abajo). Los Palillos permiten bajar 2 cartas en un turno posterior.',
    '• Pudines y Desempate: Se guardan hasta terminar la 3.ª ronda (+6 al que tenga más; −6 al que tenga menos solo con 3+ jugadores). Desempate: más Pudines.',
  ].join('\n'),
};

const TFM_CORPS = [
  'Credicor', 'Ecoline', 'Helion', 'Interplanetary Cin.', 'Inventrix',
  'Mining Guild', 'Phobolog', 'Tharsis Republic', 'Thorgate',
  'UNMI', 'Saturn Systems', 'Teractor', 'Principiante', 'Otra'
];

const PALETTE_CHOICES = [
  { color: '#2E7D4F', color2: '#1B5E3A', label: 'Bosque' },
  { color: '#2563EB', color2: '#1E3A8A', label: 'Zafiro' },
  { color: '#C84B31', color2: '#8B2C18', label: 'Marte' },
  { color: '#7C3AED', color2: '#4C1D95', label: 'Amatista' },
  { color: '#A21CAF', color2: '#581C87', label: 'Orquídea' },
  { color: '#D97706', color2: '#9A4A06', label: 'Ámbar' },
  { color: '#E11D48', color2: '#9F1239', label: 'Carmesí' },
  { color: '#0D9488', color2: '#115E59', label: 'Turquesa' },
  { color: '#3F6212', color2: '#1A2E05', label: 'Oliva' },
  { color: '#475569', color2: '#1E293B', label: 'Pizarra' },
];

const ICON_CHOICES = ['dragon', 'gem', 'planet', 'hex', 'ring', 'sword', 'camel', 'origami', 'target', 'gauntlet', 'tile', 'unicorn', 'train', 'bank', 'skull', 'compass', 'trio', 'virus', 'helmet', 'hand', 'mind', 'cards', 'crown', 'cat', 'sushi', 'scales', 'meeple', 'dice'];

// =========================================================================
// 4. ESTADO GLOBAL DE LA APP
// =========================================================================
let games = [];
let deletedGameIds = [];
let matchHistory = [];
let frequentPlayers = [];
let playerProfiles = {}; // { [nameLower]: { name, color, initials } }
let pendingDeletes = [];
let activeVelada = null; // { id, name, startedAtMs }

const PLAYER_AVATAR_COLORS = [
  '#227554', '#D48A17', '#2563EB', '#D04E36', '#7C3AED',
  '#0D9488', '#E11D48', '#0284C7', '#A21CAF', '#65A30D',
  '#EA580C', '#475569'
];

let matchTimer = {
  running: false,
  startedAtMs: null,
  elapsedMs: 0,
  gameId: '',
};
let timerIntervalId = null;

let uiState = {
  activeTab: 'log', // 'log' | 'history' | 'stats' | 'shelf'
  historyProfileKey: 'all',
  historyFilterGame: 'all',
  historySearch: '',
  historyLimit: 30,
  expandedHistoryLedgerId: null,
  historyGroupMode: 'sessions', // 'sessions' (Días + Veladas) | 'flat' (Lista)
  collapsedSessionDates: {},
  collapsedVeladaIds: {},
  statsFilterGame: 'all',
  statsSubTab: 'overview', // 'overview' | 'ranking' | 'badges'
  rankingSeasonId: 'all', // 'all' (Histórico) | 'YYYY-Q1'..'YYYY-Q4'
  rankingResetPreviewOpen: false,
  statsSubTabDir: '',
  statsHeroDir: '',
  trophyHallSlide: 0,
  trophyHallDir: '',
  statsDonutMode: 'plays', // 'plays' | 'hours'
  statsRecentPointsMode: 'recent', // 'recent' | 'top'
  statsPlayerMode: 'all', // 'all' | 'single' | 'vs'
  statsPlayerA: '',
  statsPlayerB: '',
  logGameSearch: '',
  logSearchOpen: false,
  logGameMode: 'recent', // 'recent' | 'favorites' | 'all'
  shelfSearch: '',
  shelfSort: 'default', // 'default' | 'favorites' | 'rating' | 'most_played' | 'az' | 'calc'
  shelfProfileKey: 'all',
  lastPersonProfileKey: 'sebas',
  openCorpPickerIdx: -1,
  timerOpen: false,
  expandedMatchId: null,
  heatmapView: 'month', // 'month' | 'year'
  heatmapMonthKey: '', // 'YYYY-MM'
  heatmapScope: '12m', // '12m' | 'YYYY'
  heatmapSelectedDate: '',
  dustyTab: 'dusty', // 'dusty' | 'unplayed'
  dustyExpanded: false,
};

let tableToolsState = {
  activeTab: 'picker', // 'picker' | 'starter' | 'round' | 'turn'
  // Decisor "¿A qué jugar?"
  pickPlayers: 0, // 0 = cualquiera
  pickMaxTime: 0, // 0 = cualquiera
  pickType: 'all', // 'all' | 'competitive' | 'coop' | 'solo'
  pickOnlyFavs: false,
  pickDustyFirst: false,
  pickedGameId: null,
  isRollingGame: false,
  // Sorteo "¿Quién empieza?"
  starterCustomPlayers: [],
  starterSelected: [],
  starterWinner: '',
  starterOrder: [],
  isRollingStarter: false,
  // Contador de rondas y turnos
  roundNum: 1,
  turnIdx: 0,
  // Temporizador de turno
  turnPresetSec: 60,
  turnRemainingSec: 60,
  turnRunning: false,
  turnSound: true,
};
let turnTimerIntervalId = null;

let activeChartInstances = [];

function destroyActiveCharts() {
  activeChartInstances.forEach((ch) => {
    try { ch.destroy(); } catch (e) {}
  });
  activeChartInstances = [];
}

let syncState = {
  mode: 'local', // 'connecting' | 'sheets' | 'local'
  connected: false,
  apiUrl: '',
  pin: '',
  errorMessage: '',
  isSaving: false,
  isLoading: false,
  lastSyncedAt: null,
  catalogSupported: null, // null | true | false
  catalogDirty: false,
  catalogUpdatedAtMs: 0,
  catalogSyncedAtMs: 0,
  swStatus: 'checking', // 'checking' | 'active' | 'unsupported' | 'local_file' | 'error'
  serverVersion: 0,
  lastSwCheckAt: 0,
  updateAvailable: false,
};
let swRegistrationRef = null;
let swUpdateBannerDismissed = false;
let catalogPushTimerId = null;

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function createEmptyDraft(gameId = 'harmonies') {
  const g = games.find((x) => x.id === gameId) || DEFAULT_GAMES[0];
  const today = todayISO();
  return {
    editingMatchId: null,
    editingCreatedAtMs: null,
    editingOriginalSource: null,
    gameId: g.id,
    date: today,
    dateSetOn: today,
    manualDateOverride: false,
    duration: g.defaultDuration || 30,
    notes: '',
    veladaId: '',
    veladaName: '',
    // Extras por juego
    harmoniesSide: 'A',
    harmoniesSpirit: false,
    harmoniesBreakdown: null,
    scoreBreakdown: null,
    calcSnapshot: null,
    splendorWinType: '20 puntos',
    tfmMap: 'Tharsis',
    tfmGenerations: 10,
    wyrmspanSolo: false,
    lotrWinType: 'Anillo / Monte',
    trioWinType: '3 Tríos',
    winMode: '',
    customWinMode: '',
    playMode: '',
    coopWon: true,
    coopLevel: 8,
    // Jugadores
    players: [
      { name: '', score: '', winner: false, tag: '' },
      { name: '', score: '', winner: false, tag: '' },
    ],
    manualWinnerOverride: false,
  };
}

let draft = createEmptyDraft('harmonies');

function syncDraftDateToToday({ force = false } = {}) {
  if (draft.editingMatchId && !force) return false;
  const today = todayISO();
  const shouldReset = force || !draft.manualDateOverride || draft.dateSetOn !== today || !draft.date;
  if (!shouldReset) return false;
  const changed = draft.date !== today || draft.manualDateOverride || draft.dateSetOn !== today;
  draft.date = today;
  draft.dateSetOn = today;
  draft.manualDateOverride = false;
  if (changed) saveDraftLocal();
  return changed;
}

function getEffectivePlayMode(game) {
  if (!game || !Array.isArray(game.playModes) || game.playModes.length === 0) return '';
  if (draft.playMode && game.playModes.includes(draft.playMode)) return draft.playMode;
  return game.playModes[0];
}

function isDraftSoloMode(game) {
  const pm = getEffectivePlayMode(game).toLowerCase();
  return pm.includes('solitario') || pm.includes('automa');
}

function getEffectiveWinMode(game) {
  if (!game || !Array.isArray(game.winModes) || game.winModes.length === 0) return '';
  if (draft.winMode === '__custom__' && game.allowCustomWinMode) return '__custom__';
  if (draft.winMode && game.winModes.includes(draft.winMode)) return draft.winMode;
  return game.winModes[0];
}

function getResolvedWinModeText(game) {
  const wm = getEffectiveWinMode(game);
  if (!wm) return '';
  if (wm === '__custom__') return (draft.customWinMode || '').trim() || game.winModes[0];
  return wm;
}

function getEffectiveScoringType(game, playMode = null) {
  if (!game) return 'points';
  if (game.extraType === 'last_bullet') {
    const pm = String(playMode ?? getEffectivePlayMode(game)).toLowerCase();
    if (pm.includes('coop') || pm.includes('solitario') || pm.includes('automa')) return 'coop';
    return 'winner_only';
  }
  return game.scoringType || 'points';
}

function getMatchScoringType(match) {
  if (match && match.scoringType) return match.scoringType;
  const g = getGameById(match?.gameId);
  if (g.extraType === 'last_bullet') {
    const pm = String(match?.meta?.playMode || '').toLowerCase();
    if (pm.includes('pvp')) return 'winner_only';
    if (pm.includes('coop') || pm.includes('solitario') || match?.meta?.coopWon !== undefined) return 'coop';
    return 'winner_only';
  }
  return g.scoringType || 'points';
}

// Estado temporal para los marcadores en vivo
let flip7State = null;
let sushiState = null;
let skullKingState = null;
let farawayState = null;
let odinState = null;
let harmoniesState = null;
let wyrmspanState = null;
let tfmState = null;
let ttrState = null;

function resetAllCalculators() {
  flip7State = null;
  sushiState = null;
  skullKingState = null;
  farawayState = null;
  odinState = null;
  harmoniesState = null;
  wyrmspanState = null;
  tfmState = null;
  ttrState = null;
}


// =========================================================================
// MOTOR DE MEMOIZACIÓN POR VERSIÓN DE DATOS (v5.0)
// =========================================================================
let dataVersion = 1;
const _memoStore = new Map();

function invalidateDataCaches() {
  dataVersion += 1;
  _memoStore.clear();
}

function getMatchesMemoKey(matches) {
  if (!Array.isArray(matches) || matches.length === 0) return 'EMPTY';
  if (matches === matchHistory) return 'ALL';
  if (matches.length === matchHistory.length && matches[0]?.id === matchHistory[0]?.id && matches[matches.length - 1]?.id === matchHistory[matchHistory.length - 1]?.id) {
    return 'ALL_CLONE';
  }
  return `${matches.length}:${matches.map((m) => m.id).join(',')}`;
}

function memoizedCompute(key, fn) {
  if (_memoStore.has(key)) return _memoStore.get(key);
  const val = fn();
  if (_memoStore.size > 64) _memoStore.clear();
  _memoStore.set(key, val);
  return val;
}

// =========================================================================
// 5. PWA ICONO DINÁMICO + MANIFEST + TEMA OSCURO
// =========================================================================
function setupPwaAssets() {
  // En HTTPS / GitHub Pages usamos manifest.json e iconos PNG estáticos reales para iOS/Android
  if (location.protocol !== 'file:') return;
  try {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Fondo degradado esmeralda profundo elegante
    const bg = ctx.createLinearGradient(0, 0, size, size);
    bg.addColorStop(0, '#142620');
    bg.addColorStop(0.55, '#1F4236');
    bg.addColorStop(1, '#0D1B17');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Brillo cálido
    const glow = ctx.createRadialGradient(size * 0.5, size * 0.45, 24, size * 0.5, size * 0.5, 230);
    glow.addColorStop(0, 'rgba(217, 145, 30, 0.28)');
    glow.addColorStop(1, 'rgba(217, 145, 30, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);

    // Hexágono principal estilo loseta de mesa
    ctx.beginPath();
    const cx = 256, cy = 256, r = 165;
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      const x = cx + r * Math.cos(a);
      const y = cy + r * Math.sin(a);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(246, 243, 236, 0.10)';
    ctx.fill();
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#F6F3EC';
    ctx.stroke();

    // Tres fichas de colores (esmeralda, oro, coral)
    const dots = [
      { x: 204, y: 215, c: '#FBBF24' },
      { x: 308, y: 215, c: '#34D399' },
      { x: 256, y: 308, c: '#FB7185' },
    ];
    dots.forEach((d) => {
      ctx.beginPath();
      ctx.arc(d.x, d.y, 38, 0, Math.PI * 2);
      ctx.fillStyle = d.c;
      ctx.fill();
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#F6F3EC';
      ctx.stroke();
    });

    const pngUrl = canvas.toDataURL('image/png');
    const apple = document.getElementById('dynamic-apple-icon');
    const fav = document.getElementById('dynamic-favicon');
    if (apple) apple.href = pngUrl;
    if (fav) fav.href = pngUrl;

    const manifest = {
      name: 'Ludoteca — Diario de Partidas',
      short_name: 'Ludoteca',
      description: 'Registro de partidas, estadísticas y marcadores rápidos',
      start_url: window.location.pathname || './',
      display: 'standalone',
      orientation: 'portrait',
      background_color: '#F6F3EC',
      theme_color: '#142620',
      icons: [{ src: pngUrl, sizes: '512x512', type: 'image/png', purpose: 'any maskable' }],
    };
    const blob = new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' });
    const link = document.getElementById('dynamic-manifest');
    if (link) link.href = URL.createObjectURL(blob);
  } catch (e) {
    console.warn('PWA assets skip:', e);
  }
}

function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.documentElement.classList.toggle('dark', isDark);
  const sun = document.getElementById('icon-sun');
  const moon = document.getElementById('icon-moon');
  if (sun && moon) {
    sun.classList.toggle('hidden', !isDark);
    moon.classList.toggle('hidden', isDark);
  }
  const meta = document.getElementById('meta-theme-color');
  if (meta) meta.content = isDark ? '#060E0B' : '#081410';
  try { localStorage.setItem(KEYS.THEME, isDark ? 'dark' : 'light'); } catch (e) {}
  if (typeof uiState !== 'undefined' && uiState.activeTab === 'stats' && document.getElementById('view-stats')) {
    if (typeof ensureStatsAndRun === 'function') ensureStatsAndRun('renderStatsTab');
    else if (typeof renderStatsTab === 'function') renderStatsTab();
  }
}

function syncIosStandaloneViewport() {
  try {
    const root = document.documentElement;
    const isIos = /iP(hone|ad|od)/i.test(navigator.userAgent || '')
      || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isStandalone = window.navigator.standalone === true
      || Boolean(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
    root.classList.toggle('ios-standalone', Boolean(isIos && isStandalone));
  } catch (e) {}
}

function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem(KEYS.THEME); } catch (e) {}
  if (saved === 'dark' || saved === 'light') {
    applyTheme(saved);
  } else {
    applyTheme('light');
  }
}

// =========================================================================
// 6. UTILIDADES E ICONOS SVG DE JUEGOS
// =========================================================================
function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getGameById(id) {
  return games.find((g) => g.id === id) || {
    id: id || 'custom',
    name: id || 'Juego',
    color: '#475569',
    color2: '#1E293B',
    icon: 'dice',
    scoringType: 'points',
    extraType: 'none',
    defaultDuration: 30,
  };
}

const COMPACT_GAME_NAMES = {
  lotr_duel: 'LOTR: Duel',
  lotr_battle: 'LOTR: Battle',
  ttr_europa: 'Ticket to Ride',
};

function getCompactGameName(g) {
  if (!g) return '';
  if (g.shortName && String(g.shortName).trim()) return String(g.shortName).trim();
  if (COMPACT_GAME_NAMES[g.id]) return COMPACT_GAME_NAMES[g.id];
  return String(g.name || '');
}

function gameIconSvg(iconName, cls = 'w-5 h-5') {
  const icons = {
    // Harmonies: hexágono con montaña, árbol y río
    hex: `<polygon points="12,2.2 20.6,7.1 20.6,16.9 12,21.8 3.4,16.9 3.4,7.1" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><path d="M5.5 15.8 9.2 10.5l2.6 3.5 2.4-3.1 4.3 4.9" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/><circle cx="15.3" cy="8.2" r="1.35" fill="currentColor"/>`,
    // Wyrmspan: dragón alado estilizado con cuerno y ala
    dragon: `<path d="M4.5 18.5c1.5-5.6 5.2-10.2 12.2-12.5-.8 3.1-1.3 5 2.3 5.9-2.8 1.8-4.7 3.8-4.8 7.6-3.2-.6-6.2-.5-9.7-1Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><path d="M9.5 13.5 5.2 9.2c2.8-.2 5 .7 6.8 2.2M14.2 7.5 13 4.2" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/><circle cx="14.6" cy="9.6" r="1.05" fill="currentColor"/>`,
    // Terraforming Mars: planeta rojo con órbita y cráteres
    planet: `<circle cx="12" cy="12" r="5.6" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85"/><ellipse cx="12" cy="12" rx="10.2" ry="3.6" transform="rotate(-24 12 12)" fill="none" stroke="currentColor" stroke-width="1.75"/><circle cx="10.2" cy="10.5" r="1.05" fill="currentColor"/><circle cx="13.8" cy="13.6" r="0.8" fill="currentColor"/>`,
    // Splendor Duel: diamante tallado + destello real
    gem: `<polygon points="6.2,4.5 17.8,4.5 21.5,9.8 12,20.8 2.5,9.8" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><path d="M2.5 9.8h19M12 20.8 8.4 9.8 12 4.5l3.6 5.3L12 20.8Z" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/><path d="M19.5 3.2v2.4M18.3 4.4h2.4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
    // Lord of the Rings: Duel: El Anillo Único con luz estelar
    ring: `<circle cx="12" cy="13.6" r="6.8" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="2.15"/><circle cx="12" cy="13.6" r="3.7" fill="none" stroke="currentColor" stroke-width="1.25" stroke-dasharray="2.1 1.9"/><path d="M12 2.4v3.4M10.3 4.1h3.4" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>`,
    // Lord of the Rings: Battle for Middle-earth: espadas cruzadas de batalla
    sword: `<path d="M5 19 17.8 6.2M19 19 6.2 6.2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M15.2 4.4 19.6 4.4 19.6 8.8M8.8 4.4 4.4 4.4 4.4 8.8" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.2 14.5 9.5 18.8M18.8 14.5 14.5 18.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
    // Jaipur: camello mercader estilizado
    camel: `<path d="M4.2 18.5v-5.2c0-1.4.8-2.3 2-2.6l1.3-.4c.8-2 2.3-3.1 3.7-2.6 1 .3 1.4 1.3 1.8 1.3s1-.9 2-1.1c1.3-.3 2.4.6 2.9 2.1l1.2-.8c.8-.5 1.8 0 1.8.9 0 .9-.7 1.6-1.5 1.8l-1.2.3v6.3M8 15.2v3.3M15.2 15.2v3.3M7.8 15.2h7.6" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/><circle cx="19.1" cy="10.2" r="0.7" fill="currentColor"/>`,
    // Sea Salt & Paper: barco de origami sobre ola
    origami: `<path d="M3.2 14.6 12 4.4l8.8 10.2-3.4 3.4H6.6l-3.4-3.4Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><path d="M12 4.4v13.6M3.2 14.6h17.6" stroke="currentColor" stroke-width="1.55"/><path d="M3.5 20.6c2-.9 3.6.9 5.6 0s3.6.9 5.6 0 3.6.9 5.8 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
    // Last Bullet: mira táctica + bala central
    target: `<circle cx="12" cy="12" r="7.8" fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-width="1.85"/><path d="M12 2.2v3.2M12 18.6v3.2M2.2 12h3.2M18.6 12h3.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M10.2 15.6v-4.2c0-1.5.8-2.8 1.8-3.5 1 .7 1.8 2 1.8 3.5v4.2h-3.6Z" fill="currentColor"/>`,
    // Splendor Marvel: escudo/guantelete con las 6 Gemas del Infinito
    gauntlet: `<path d="M12 2.8 4.4 6.2v5.6c0 4.7 3.2 8 7.6 9.4 4.4-1.4 7.6-4.7 7.6-9.4V6.2L12 2.8Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><circle cx="12" cy="11.4" r="2" fill="currentColor"/><circle cx="8.6" cy="8.6" r="1.05" fill="currentColor"/><circle cx="15.4" cy="8.6" r="1.05" fill="currentColor"/><circle cx="8.8" cy="14.4" r="1.05" fill="currentColor"/><circle cx="15.2" cy="14.4" r="1.05" fill="currentColor"/><circle cx="12" cy="16.5" r="0.95" fill="currentColor"/>`,
    // Azul Duel: azulejo portugués con estrella geométrica
    tile: `<rect x="3.6" y="3.6" width="16.8" height="16.8" rx="2.8" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="1.85"/><path d="M12 6 13.7 10.3 18 12l-4.3 1.7L12 18l-1.7-4.3L6 12l4.3-1.7L12 6Z" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>`,
    // Unstable Unicorns: cabeza de unicornio con cuerno en espiral
    unicorn: `<path d="M6.2 19.6c.4-3.4 1.3-6.2 3.2-8.4l1.1-1.3c1.6-.8 3.5-.6 5 .5l3.6 2.8c.8.6.7 1.8-.2 2.3l-2.6 1.3c-1.1.5-2.3.3-3.1-.5l-.7-.7c-.3 1.5-.3 2.8 0 4" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.6 9.8 18.2 3.4l-2.8 7.4" fill="currentColor" fill-opacity="0.25" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.8 9.9 8.4 7.2l2.6 1.4M6.8 14.2c-1.2.4-2 1.4-2.2 2.6" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/><circle cx="14.6" cy="12.3" r="0.95" fill="currentColor"/>`,
    // Ticket to Ride: Europa: locomotora clásica frontal
    train: `<rect x="5.2" y="3.8" width="13.6" height="12.6" rx="3.2" fill="currentColor" fill-opacity="0.15" stroke="currentColor" stroke-width="1.85"/><path d="M5.2 10.5h13.6M8.2 20.2l2.1-3.8M15.8 20.2l-2.1-3.8M6.8 19.2h10.4" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"/><circle cx="9.2" cy="13.5" r="1.15" fill="currentColor"/><circle cx="14.8" cy="13.5" r="1.15" fill="currentColor"/><path d="M9.5 6.8h5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`,
    // Monopoly Deal: banco / propiedad con columnas
    bank: `<path d="M3.2 9.4 12 3.8l8.8 5.6H3.2Z" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><path d="M5.4 9.8v7.4M9.8 9.8v7.4M14.2 9.8v7.4M18.6 9.8v7.4M3 20h18M4.2 17.4h15.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
    // Skull King: calavera pirata con parche y bandana
    skull: `<path d="M5.2 11.4a6.8 6.8 0 1 1 13.6 0c0 2.5-1.3 4.5-3.1 5.5v2.8H8.3v-2.8C6.5 15.9 5.2 13.9 5.2 11.4Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><circle cx="9.4" cy="11.5" r="1.35" fill="currentColor"/><rect x="13.1" y="10.2" width="2.8" height="2.6" rx="0.8" fill="currentColor"/><path d="M13 10.4 17.8 7.5M10.5 19.7v-2.2M13.5 19.7v-2.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`,
    // Faraway: rosa de los vientos de explorador
    compass: `<circle cx="12" cy="12" r="8.6" fill="currentColor" fill-opacity="0.13" stroke="currentColor" stroke-width="1.85"/><polygon points="15.8,8.2 13.8,13.8 8.2,15.8 10.2,10.2" fill="currentColor" fill-opacity="0.32" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/><circle cx="12" cy="12" r="1.15" fill="currentColor"/><path d="M12 4.5v1.3M12 18.2v1.3M4.5 12h1.3M18.2 12h1.3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
    // Trío: tres cartas/círculos en tríada perfecta
    trio: `<circle cx="12" cy="7.3" r="3.4" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.85"/><circle cx="7.4" cy="15.7" r="3.4" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85"/><circle cx="16.6" cy="15.7" r="3.4" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85"/>`,
    // Virus!: microbio con púas y núcleo
    virus: `<circle cx="12" cy="12" r="4.9" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.85"/><path d="M12 3.2v3.6M12 17.2v3.6M3.2 12h3.6M17.2 12h3.6M5.8 5.8l2.5 2.5M15.7 15.7l2.5 2.5M18.2 5.8l-2.5 2.5M8.3 15.7l-2.5 2.5" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"/><circle cx="10.4" cy="11.1" r="1.05" fill="currentColor"/><circle cx="13.8" cy="13.2" r="0.85" fill="currentColor"/>`,
    // Odín: yelmo vikingo con cuernos y protección nasal
    helmet: `<path d="M6.2 13a5.8 5.8 0 0 1 11.6 0v5.2H6.2V13Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><path d="M6.2 12.2C3.6 11.6 2.6 9.1 3.6 6.2c1 1.9 2.1 2.5 3.6 2.5M17.8 12.2c2.6-.6 3.6-3.1 2.6-6-1 1.9-2.1 2.5-3.6 2.5" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 7.2v11M6.2 14h11.6" stroke="currentColor" stroke-width="1.65"/>`,
    // Got Five!: ficha/carta con el número 5
    hand: `<rect x="3.8" y="3.8" width="16.4" height="16.4" rx="4.2" fill="currentColor" fill-opacity="0.15" stroke="currentColor" stroke-width="1.85"/><path d="M14.8 8.4H9.8l-.4 3.3c.7-.4 1.5-.6 2.4-.6 2 0 3.2 1.1 3.2 2.7 0 1.8-1.4 3-3.4 3-1.4 0-2.5-.5-3-1.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
    // The Mind: conexión telepática con ondas concéntricas
    mind: `<path d="M12 3.2a5.8 5.8 0 0 0-5.8 5.8c0 2.2 1.2 4 2.8 5v2.8a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2V14c1.6-1 2.8-2.8 2.8-5A5.8 5.8 0 0 0 12 3.2Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85"/><path d="M9.6 21h4.8M9.5 9.6c.7-.8 1.5-1.2 2.5-1.2s1.8.4 2.5 1.2" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/><circle cx="12" cy="11.5" r="1.05" fill="currentColor"/>`,
    // Flip 7: cartas en abanico con el 7 protagonista
    cards: `<rect x="4" y="4.8" width="11.4" height="15.2" rx="2.2" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85"/><path d="M15.4 6.8h2.6a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9.2a2 2 0 0 1-2-2v-.8" fill="none" stroke="currentColor" stroke-width="1.75"/><path d="M7.6 9.8h4.2l-2.3 5.8" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round"/>`,
    // Sleeping Queens: corona real con media luna
    crown: `<path d="M3.2 17.2 5.2 7.8l4.8 3.8 2-5.8 2 5.8 4.8-3.8 2 9.4H3.2Z" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><path d="M4.2 20.2h15.6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="12" cy="14.2" r="1.05" fill="currentColor"/>`,
    // Exploding Kittens: gato travieso con mecha encendida
    cat: `<path d="M5.2 9.6V4.4l4 2.9h5.6l4-2.9v5.2c1.2 1.2 2 2.8 2 4.7 0 4-3.8 6.9-8.8 6.9s-8.8-2.9-8.8-6.9c0-1.9.8-3.5 2-4.7Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><circle cx="9.2" cy="13.2" r="1.15" fill="currentColor"/><circle cx="14.8" cy="13.2" r="1.15" fill="currentColor"/><path d="M10.8 16c.6.6 1.8.6 2.4 0M12 2.2v2.4M10.4 3.2l.8.8M13.6 3.2l-.8.8" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"/>`,
    // Sushi Go!: rollo maki con palillos
    sushi: `<ellipse cx="12" cy="9.6" rx="7.2" ry="3.8" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85"/><path d="M4.8 9.6v5.8c0 2.1 3.2 3.8 7.2 3.8s7.2-1.7 7.2-3.8V9.6" fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-width="1.85"/><ellipse cx="12" cy="9.6" rx="2.9" ry="1.4" fill="currentColor"/><path d="M6 4.4 18.8 6.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
    // Extras para juegos personalizados
    scales: `<path d="M12 4v16M7 20h10M5 8h14" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M6 8 3.5 14a3 3 0 0 0 5 0L6 8ZM18 8l-2.5 6a3 3 0 0 0 5 0L18 8Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>`,
    meeple: `<circle cx="12" cy="5.5" r="2.4" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.85"/><path d="M6.2 10.6 12 9.1l5.8 1.5-2 4.4 2.4 5.4h-4.1l-2.1-3.4-2.1 3.4H5.8L8.2 15l-2-4.4Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/>`,
    dice: `<rect x="4" y="4" width="16" height="16" rx="3.6" fill="currentColor" fill-opacity="0.15" stroke="currentColor" stroke-width="1.85"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="9" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="9" cy="15" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/>`,
  };
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${icons[iconName] || icons.dice}</svg>`;
}

const MONTHS_SHORT_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function normalizeDateToISO(raw, fallbackMs = null) {
  const s = String(raw || '').trim();
  if (s) {
    // 1) Timestamp ISO con hora (ej. 2026-11-25T23:00:00.000Z) -> convertir a fecha local del dispositivo
    if (/^\d{4}-\d{2}-\d{2}T/.test(s)) {
      const dt = new Date(s);
      if (!isNaN(dt.getTime())) {
        return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      }
    }
    // 2) YYYY-MM-DD (o YYYY-M-D)
    const isoM = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (isoM) {
      return `${isoM[1]}-${String(Number(isoM[2])).padStart(2, '0')}-${String(Number(isoM[3])).padStart(2, '0')}`;
    }
    // 3) DD/MM/YYYY o DD-MM-YYYY
    const esM = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (esM) {
      return `${esM[3]}-${String(Number(esM[2])).padStart(2, '0')}-${String(Number(esM[1])).padStart(2, '0')}`;
    }
    // 4) "26 nov 2026" o "26 nov. 2026"
    const txtM = s.toLowerCase().match(/^(\d{1,2})\s+([a-z]{3})\.?\s+(\d{4})$/);
    if (txtM) {
      const mIdx = MONTHS_SHORT_ES.indexOf(txtM[2]);
      if (mIdx >= 0) {
        return `${txtM[3]}-${String(mIdx + 1).padStart(2, '0')}-${String(Number(txtM[1])).padStart(2, '0')}`;
      }
    }
  }
  if (fallbackMs) {
    const dt = new Date(Number(fallbackMs));
    if (!isNaN(dt.getTime())) {
      return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    }
  }
  return todayISO();
}

function formatDisplayDate(isoStr, createdAtMs) {
  const norm = normalizeDateToISO(isoStr, createdAtMs);
  const m = norm.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    const y = Number(m[1]);
    const mo = Number(m[2]) - 1;
    const d = Number(m[3]);
    if (mo >= 0 && mo < 12) {
      return `${d} ${MONTHS_SHORT_ES[mo]} ${y}`;
    }
  }
  return isoStr || 'Hoy';
}

function formatSessionDateLabel(isoStr, { shortWeekday = false } = {}) {
  const norm = normalizeDateToISO(isoStr);
  const m = norm.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return formatDisplayDate(isoStr);
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  const now = new Date();
  const todayStr = todayISO();
  const yestDt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const yestStr = `${yestDt.getFullYear()}-${String(yestDt.getMonth() + 1).padStart(2, '0')}-${String(yestDt.getDate()).padStart(2, '0')}`;
  const dayMonth = `${d} ${MONTHS_SHORT_ES[mo]}${y !== now.getFullYear() ? ` ${y}` : ''}`;
  if (norm === todayStr) return `Hoy · ${dayMonth}`;
  if (norm === yestStr) return `Ayer · ${dayMonth}`;
  const dt = new Date(y, mo, d);
  const wd = dt.toLocaleDateString('es-ES', { weekday: shortWeekday ? 'short' : 'long' }).replace('.', '');
  const wdCap = wd.charAt(0).toUpperCase() + wd.slice(1);
  return `${wdCap} ${dayMonth}`;
}

function formatSessionDuration(totalMins) {
  const mins = Math.max(0, Math.round(Number(totalMins) || 0));
  if (mins <= 0) return '';
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${h}h ${rem}m` : `${h}h`;
}

function normalizeStarRating(raw) {
  const cleaned = typeof raw === 'string' ? raw.trim().replace(',', '.') : raw;
  const n = Number(cleaned);
  if (!n || isNaN(n) || n <= 0) return 0;
  // Migración suave de notas antiguas en escala 5–10 a 1–5 en pasos de 0.5
  let val = n > 5 ? (Math.round(n) / 2) : n;
  val = Math.round(val * 2) / 2;
  return Math.min(5, Math.max(1, val));
}

const DEFAULT_OWNER_KEY = 'sebas';
const DEFAULT_OWNER_NAME = 'Sebas';
const SHELF_HOME_KEY = 'all';

function isFourMermaidsMatch(match) {
  if (!match || match.gameId !== 'oceanos_de_papel') return false;
  const wt = String(match.meta?.winType || '');
  const ex = String(match.extraLabel || '');
  return /4\s*sirenas/i.test(wt) || /4\s*sirenas/i.test(ex);
}

function getGameAverageRating(g) {
  if (!g) return { avg: 0, count: 0 };
  const map = (g.ratingsByPlayer && typeof g.ratingsByPlayer === 'object') ? g.ratingsByPlayer : {};
  const vals = Object.values(map)
    .map((v) => normalizeStarRating(v))
    .filter((v) => v > 0);
  if (vals.length === 0) {
    const leg = normalizeStarRating(g.rating);
    return leg > 0 ? { avg: leg, count: 1 } : { avg: 0, count: 0 };
  }
  const sum = vals.reduce((a, b) => a + b, 0);
  return { avg: sum / vals.length, count: vals.length };
}

function formatAverageRating(avg) {
  if (!avg || avg <= 0) return '';
  return Number(avg).toFixed(1);
}

function isGameFavoriteByAny(g) {
  if (!g) return false;
  if (g.favoritesByPlayer && typeof g.favoritesByPlayer === 'object') {
    if (Object.values(g.favoritesByPlayer).some(Boolean)) return true;
  }
  return Boolean(g.favorite);
}

function isShelfHomeMode() {
  return normName(uiState.shelfProfileKey) === SHELF_HOME_KEY;
}

function migrateGameRatingsToProfiles(gameList) {
  if (!Array.isArray(gameList)) return false;
  let changed = false;
  gameList.forEach((g) => {
    if (!g || typeof g !== 'object') return;
    if (!g.ratingsByPlayer || typeof g.ratingsByPlayer !== 'object' || Array.isArray(g.ratingsByPlayer)) {
      g.ratingsByPlayer = {};
      changed = true;
    }
    if (!g.favoritesByPlayer || typeof g.favoritesByPlayer !== 'object' || Array.isArray(g.favoritesByPlayer)) {
      g.favoritesByPlayer = {};
      changed = true;
    }

    // Normaliza valores existentes en ratingsByPlayer
    Object.keys(g.ratingsByPlayer).forEach((k) => {
      const cleanK = normName(k);
      const val = normalizeStarRating(g.ratingsByPlayer[k]);
      if (!cleanK || val <= 0) {
        delete g.ratingsByPlayer[k];
        changed = true;
      } else {
        if (cleanK !== k) {
          delete g.ratingsByPlayer[k];
          changed = true;
        }
        if (g.ratingsByPlayer[cleanK] !== val) {
          g.ratingsByPlayer[cleanK] = val;
          changed = true;
        }
      }
    });

    // Normaliza claves existentes en favoritesByPlayer
    Object.keys(g.favoritesByPlayer).forEach((k) => {
      const cleanK = normName(k);
      const val = Boolean(g.favoritesByPlayer[k]);
      if (!cleanK || !val) {
        delete g.favoritesByPlayer[k];
        changed = true;
      } else if (cleanK !== k) {
        delete g.favoritesByPlayer[k];
        g.favoritesByPlayer[cleanK] = true;
        changed = true;
      }
    });

    // Migra rating/favorite planos al perfil principal (Sebas) si aún no estaban ahí
    const legacyRating = normalizeStarRating(g.rating);
    if (legacyRating > 0 && !g.ratingsByPlayer[DEFAULT_OWNER_KEY]) {
      g.ratingsByPlayer[DEFAULT_OWNER_KEY] = legacyRating;
      changed = true;
    }
    if (g.favorite === true && !g.favoritesByPlayer[DEFAULT_OWNER_KEY]) {
      g.favoritesByPlayer[DEFAULT_OWNER_KEY] = true;
      changed = true;
    }

    // Mantiene espejados g.rating y g.favorite con Sebas para compatibilidad con columnas de Sheets
    const ownerRating = normalizeStarRating(g.ratingsByPlayer[DEFAULT_OWNER_KEY]);
    if (ownerRating > 0) {
      if (g.rating !== ownerRating) { g.rating = ownerRating; changed = true; }
    } else if (g.rating !== undefined) {
      delete g.rating;
      changed = true;
    }
    const ownerFav = Boolean(g.favoritesByPlayer[DEFAULT_OWNER_KEY]);
    if (Boolean(g.favorite) !== ownerFav) {
      g.favorite = ownerFav;
      changed = true;
    }
  });
  return changed;
}

function getGameRatingFor(g, profileKey = null) {
  if (!g) return 0;
  const key = normName(profileKey || getActiveShelfProfile().key) || DEFAULT_OWNER_KEY;
  if (g.ratingsByPlayer && typeof g.ratingsByPlayer === 'object' && g.ratingsByPlayer[key] !== undefined) {
    return normalizeStarRating(g.ratingsByPlayer[key]);
  }
  if (key === DEFAULT_OWNER_KEY) return normalizeStarRating(g.rating);
  return 0;
}

function setGameRatingFor(g, rating, profileKey = null) {
  if (!g) return false;
  const key = normName(profileKey || getActiveShelfProfile().key) || DEFAULT_OWNER_KEY;
  if (!g.ratingsByPlayer || typeof g.ratingsByPlayer !== 'object') g.ratingsByPlayer = {};
  if (!g.ratingUpdatedAtByPlayer || typeof g.ratingUpdatedAtByPlayer !== 'object') g.ratingUpdatedAtByPlayer = {};
  const prev = getGameRatingFor(g, key);
  const norm = normalizeStarRating(rating);
  if (prev === norm) return false;
  if (norm > 0) g.ratingsByPlayer[key] = norm;
  else delete g.ratingsByPlayer[key];
  g.ratingUpdatedAtByPlayer[key] = Date.now();
  if (key === DEFAULT_OWNER_KEY) {
    if (norm > 0) g.rating = norm;
    else delete g.rating;
  }
  return true;
}

function isGameFavoriteFor(g, profileKey = null) {
  if (!g) return false;
  const key = normName(profileKey || getActiveShelfProfile().key) || DEFAULT_OWNER_KEY;
  if (g.favoritesByPlayer && typeof g.favoritesByPlayer === 'object' && key in g.favoritesByPlayer) {
    return Boolean(g.favoritesByPlayer[key]);
  }
  if (key === DEFAULT_OWNER_KEY) return Boolean(g.favorite);
  return false;
}

function setGameFavoriteFor(g, isFav, profileKey = null) {
  if (!g) return false;
  const key = normName(profileKey || getActiveShelfProfile().key) || DEFAULT_OWNER_KEY;
  if (!g.favoritesByPlayer || typeof g.favoritesByPlayer !== 'object') g.favoritesByPlayer = {};
  if (!g.favoriteUpdatedAtByPlayer || typeof g.favoriteUpdatedAtByPlayer !== 'object') g.favoriteUpdatedAtByPlayer = {};
  const prev = isGameFavoriteFor(g, key);
  const next = Boolean(isFav);
  if (prev === next) return false;
  if (next) g.favoritesByPlayer[key] = true;
  else delete g.favoritesByPlayer[key];
  g.favoriteUpdatedAtByPlayer[key] = Date.now();
  if (key === DEFAULT_OWNER_KEY) g.favorite = next;
  return true;
}

// Fusión determinista y segura por perfil entre dos copias del mismo juego (local vs remoto)
function mergeSingleGameRecords(localG, remoteG, preferLocalOnTie = false) {
  if (!localG) return JSON.parse(JSON.stringify(remoteG));
  if (!remoteG) return JSON.parse(JSON.stringify(localG));

  const loc = JSON.parse(JSON.stringify(localG));
  const rem = JSON.parse(JSON.stringify(remoteG));
  migrateGameRatingsToProfiles([loc, rem]);

  const locMetaTs = Number(loc.metaUpdatedAt) || 0;
  const remMetaTs = Number(rem.metaUpdatedAt) || 0;
  const base = (locMetaTs > remMetaTs || (locMetaTs === remMetaTs && preferLocalOnTie)) ? loc : rem;
  const merged = JSON.parse(JSON.stringify(base));

  // Reglas: gana la edición más reciente
  const locRulesTs = Number(loc.rulesUpdatedAt) || 0;
  const remRulesTs = Number(rem.rulesUpdatedAt) || 0;
  if (locRulesTs > remRulesTs) {
    merged.rulesNotes = loc.rulesNotes;
    merged.rulesUpdatedAt = locRulesTs;
  } else if (remRulesTs > locRulesTs) {
    merged.rulesNotes = rem.rulesNotes;
    merged.rulesUpdatedAt = remRulesTs;
  }

  // Estrellas por persona: cada clave se resuelve de forma independiente por timestamp
  const mergedRatings = {};
  const mergedRatingTs = {};
  const allRatingKeys = new Set([
    ...Object.keys(loc.ratingsByPlayer || {}),
    ...Object.keys(rem.ratingsByPlayer || {}),
    ...Object.keys(loc.ratingUpdatedAtByPlayer || {}),
    ...Object.keys(rem.ratingUpdatedAtByPlayer || {}),
  ]);
  let localWonAny = false;
  allRatingKeys.forEach((rawK) => {
    const k = normName(rawK);
    if (!k) return;
    const lTs = Number(loc.ratingUpdatedAtByPlayer?.[k]) || 0;
    const rTs = Number(rem.ratingUpdatedAtByPlayer?.[k]) || 0;
    const lVal = normalizeStarRating(loc.ratingsByPlayer?.[k]);
    const rVal = normalizeStarRating(rem.ratingsByPlayer?.[k]);
    let winVal = 0;
    let winTs = 0;

    if (lTs > rTs) {
      winVal = lVal; winTs = lTs;
      if (lVal !== rVal) localWonAny = true;
    } else if (rTs > lTs) {
      winVal = rVal; winTs = rTs;
    } else {
      // Sin timestamp (datos legados): nunca perder una nota existente
      if (lVal > 0 && rVal === 0) { winVal = lVal; localWonAny = true; }
      else if (rVal > 0 && lVal === 0) { winVal = rVal; }
      else { winVal = preferLocalOnTie ? lVal : rVal; }
    }
    if (winVal > 0) mergedRatings[k] = winVal;
    if (winTs > 0) mergedRatingTs[k] = winTs;
  });

  // Favoritos por persona: cada clave se resuelve de forma independiente por timestamp
  const mergedFavs = {};
  const mergedFavTs = {};
  const allFavKeys = new Set([
    ...Object.keys(loc.favoritesByPlayer || {}),
    ...Object.keys(rem.favoritesByPlayer || {}),
    ...Object.keys(loc.favoriteUpdatedAtByPlayer || {}),
    ...Object.keys(rem.favoriteUpdatedAtByPlayer || {}),
  ]);
  allFavKeys.forEach((rawK) => {
    const k = normName(rawK);
    if (!k) return;
    const lTs = Number(loc.favoriteUpdatedAtByPlayer?.[k]) || 0;
    const rTs = Number(rem.favoriteUpdatedAtByPlayer?.[k]) || 0;
    const lFav = Boolean(loc.favoritesByPlayer?.[k]);
    const rFav = Boolean(rem.favoritesByPlayer?.[k]);
    let winFav = false;
    let winTs = 0;

    if (lTs > rTs) {
      winFav = lFav; winTs = lTs;
      if (lFav !== rFav) localWonAny = true;
    } else if (rTs > lTs) {
      winFav = rFav; winTs = rTs;
    } else {
      // Sin timestamp (datos legados): conservar si cualquiera lo tenía marcado
      winFav = lFav || rFav;
      if (lFav && !rFav) localWonAny = true;
    }
    if (winFav) mergedFavs[k] = true;
    if (winTs > 0) mergedFavTs[k] = winTs;
  });

  merged.ratingsByPlayer = mergedRatings;
  merged.ratingUpdatedAtByPlayer = mergedRatingTs;
  merged.favoritesByPlayer = mergedFavs;
  merged.favoriteUpdatedAtByPlayer = mergedFavTs;
  merged.metaUpdatedAt = Math.max(locMetaTs, remMetaTs);
  migrateGameRatingsToProfiles([merged]);
  return { game: merged, localWonAny };
}

function getShelfProfileCandidates() {
  const map = new Map();
  const addCandidate = (rawName) => {
    const clean = String(rawName || '').trim();
    const key = clean.toLowerCase();
    if (!key) return;
    if (!map.has(key)) {
      const prof = getPlayerProfile(clean);
      map.set(key, { key, name: prof.name || clean, color: prof.color, initials: prof.initials, ratedCount: 0, favCount: 0 });
    }
  };

  // Dueño principal siempre primero
  const ownerSaved = playerProfiles[DEFAULT_OWNER_KEY]?.name || DEFAULT_OWNER_NAME;
  addCandidate(ownerSaved);

  // Jugadores del historial ordenados por frecuencia
  getAllPlayersWithCounts().forEach((p) => addCandidate(p.name));
  // Perfiles personalizados y frecuentes
  Object.values(playerProfiles || {}).forEach((p) => addCandidate(p?.name));
  (frequentPlayers || []).forEach((n) => addCandidate(n));
  // Cualquier clave con valoraciones o favoritos guardados
  games.forEach((g) => {
    Object.keys(g.ratingsByPlayer || {}).forEach((k) => {
      const pretty = playerProfiles[k]?.name || (k.charAt(0).toUpperCase() + k.slice(1));
      addCandidate(pretty);
    });
    Object.keys(g.favoritesByPlayer || {}).forEach((k) => {
      const pretty = playerProfiles[k]?.name || (k.charAt(0).toUpperCase() + k.slice(1));
      addCandidate(pretty);
    });
  });

  // Cuenta cuántas valoraciones/favoritos tiene cada persona
  games.forEach((g) => {
    map.forEach((cand) => {
      if (getGameRatingFor(g, cand.key) > 0) cand.ratedCount += 1;
      if (isGameFavoriteFor(g, cand.key)) cand.favCount += 1;
    });
  });

  return Array.from(map.values());
}

function getActiveShelfProfile() {
  const candidates = getShelfProfileCandidates();
  const rawKey = normName(uiState.shelfProfileKey);
  const wanted = (rawKey && rawKey !== SHELF_HOME_KEY)
    ? rawKey
    : (normName(uiState.lastPersonProfileKey) || DEFAULT_OWNER_KEY);
  const found = candidates.find((c) => c.key === wanted) || candidates[0];
  if (found) {
    uiState.lastPersonProfileKey = found.key;
    if (rawKey && rawKey !== SHELF_HOME_KEY && rawKey !== found.key) {
      uiState.shelfProfileKey = found.key;
    }
  }
  return found || {
    key: DEFAULT_OWNER_KEY,
    name: DEFAULT_OWNER_NAME,
    color: getPlayerColor(DEFAULT_OWNER_NAME),
    initials: computeDefaultInitials(DEFAULT_OWNER_NAME),
    ratedCount: 0,
    favCount: 0,
  };
}

function setActiveShelfProfile(key) {
  const cleanKey = normName(key) || SHELF_HOME_KEY;
  uiState.shelfProfileKey = cleanKey;
  if (cleanKey !== SHELF_HOME_KEY) {
    uiState.lastPersonProfileKey = cleanKey;
    try { localStorage.setItem(KEYS.SHELF_PROFILE, cleanKey); } catch (e) {}
  }
}

// Motor FLIP ligero para píldora deslizante en controles segmentados
const segThumbPrevState = {};
function syncSegmentedControls() {
  document.querySelectorAll('.seg-control[data-seg-id]').forEach((wrap) => {
    const id = wrap.dataset.segId;
    const thumb = wrap.querySelector(':scope > .seg-thumb');
    const activeBtn = wrap.querySelector(':scope > .seg-btn[data-seg-active="true"]');
    if (!thumb || !activeBtn) return;

    const targetX = activeBtn.offsetLeft - 2;
    const targetW = activeBtn.offsetWidth;
    if (targetW <= 0) return;

    const prev = segThumbPrevState[id];
    if (prev && (Math.abs(prev.x - targetX) > 0.5 || Math.abs(prev.w - targetW) > 0.5)) {
      thumb.style.transition = 'none';
      thumb.style.width = `${prev.w}px`;
      thumb.style.transform = `translate3d(${prev.x}px, 0, 0)`;
      void thumb.offsetWidth;
      thumb.style.transition = '';
      thumb.style.width = `${targetW}px`;
      thumb.style.transform = `translate3d(${targetX}px, 0, 0)`;
    } else {
      thumb.style.transition = 'none';
      thumb.style.width = `${targetW}px`;
      thumb.style.transform = `translate3d(${targetX}px, 0, 0)`;
      requestAnimationFrame(() => { thumb.style.transition = ''; });
    }
    segThumbPrevState[id] = { x: targetX, w: targetW };
  });
}

function formatStarRating(raw) {
  const val = normalizeStarRating(raw);
  if (!val) return '';
  return val.toFixed(1);
}

function renderStarSvg(state, uid, sizeCls = 'w-9 h-9') {
  // state: 'full' | 'half' | 'empty'
  const starPath = 'M12 2.35l2.96 5.98 6.6.96-4.78 4.65 1.13 6.57L12 17.4l-5.91 3.11 1.13-6.57-4.78-4.65 6.6-.96L12 2.35z';
  if (state === 'full') {
    return `<svg class="${sizeCls}" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="starFull_${uid}" x1="0" y1="0" x2="0.2" y2="1"><stop offset="0%" stop-color="#FDE047"/><stop offset="55%" stop-color="#F59E0B"/><stop offset="100%" stop-color="#D97706"/></linearGradient></defs><path d="${starPath}" fill="url(#starFull_${uid})" stroke="#B45309" stroke-width="1.25" stroke-linejoin="round"/></svg>`;
  }
  if (state === 'half') {
    return `<svg class="${sizeCls}" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="starHalf_${uid}" x1="0" y1="0" x2="1" y2="0"><stop offset="50%" stop-color="#F59E0B"/><stop offset="50%" stop-color="rgba(148,163,184,0.18)"/></linearGradient></defs><path d="${starPath}" fill="url(#starHalf_${uid})" stroke="#D97706" stroke-width="1.25" stroke-linejoin="round"/></svg>`;
  }
  return `<svg class="${sizeCls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${starPath}" fill="rgba(148,163,184,0.14)" stroke="rgba(148,163,184,0.45)" stroke-width="1.35" stroke-linejoin="round"/></svg>`;
}

function getStarVerdictLabel(val) {
  const n = normalizeStarRating(val);
  if (!n) return 'Desliza o toca';
  const map = {
    1.0: 'No es para mí',
    1.5: 'Flojo',
    2.0: 'Pasable',
    2.5: 'Correcto',
    3.0: 'Entretenido',
    3.5: 'Muy bueno',
    4.0: 'Gran juego',
    4.5: 'Imprescindible',
    5.0: 'Obra maestra',
  };
  return map[n] || 'Valorado';
}

function renderStarScrubberHtml({ uid, rating = 0, profileName = '', avgText = '', clearAttr = '' }) {
  const val = normalizeStarRating(rating);
  const railPct = val > 0 ? Math.round((val / 5) * 100) : 0;
  const verdict = getStarVerdictLabel(val);

  return `
    <div class="star-rater-stage space-y-2" data-star-stage="${esc(uid)}">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5 min-w-0">
          <span class="text-[10.5px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55 truncate">
            ${profileName ? `Nota de ${esc(profileName)}` : 'Valoración'}
          </span>
          ${avgText ? `<span class="px-1.5 py-0.5 rounded-md bg-amber-500/14 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold tabular-nums shrink-0">Media ★ ${esc(avgText)}</span>` : ''}
        </div>
        <button type="button" ${clearAttr} data-star-clear-btn
          class="btn-tap text-[11px] font-bold text-coralBrand shrink-0 ${val > 0 ? '' : 'hidden'}">
          Quitar
        </button>
      </div>

      <div class="flex items-center justify-center gap-2.5 pt-0.5">
        <span data-star-score-val class="font-display text-3xl font-extrabold tabular-nums leading-none ${val > 0 ? 'text-goldBrand dark:text-amber-300' : 'text-inkMuted/50 dark:text-white/30'}">
          ${val > 0 ? formatStarRating(val) : '—'}
        </span>
        <span data-star-verdict class="star-verdict-pill ${val > 0 ? '' : 'is-empty'}">
          ${esc(verdict)}
        </span>
      </div>

      <div data-star-scrubber="${esc(uid)}" data-current-rating="${val}" role="slider" aria-label="Valoración de 1 a 5 estrellas" aria-valuemin="1" aria-valuemax="5" aria-valuenow="${val || 0}"
        class="star-scrubber-track">
        ${[1, 2, 3, 4, 5].map((n) => {
          const st = val >= n ? 'full' : (val >= n - 0.5 ? 'half' : 'empty');
          return `
            <span data-star-slot="${n}" class="star-scrubber-item ${st !== 'empty' ? 'is-lit' : ''}">
              ${renderStarSvg(st, `${uid}_${n}`, 'w-10 h-10')}
            </span>
          `;
        }).join('')}
      </div>

      <div class="star-rail-track">
        <div data-star-rail-fill class="star-rail-fill" style="width:${railPct}%;"></div>
      </div>

      <p class="text-[10px] text-center text-inkMuted dark:text-white/45 pt-0.5">
        Desliza el dedo sobre las estrellas o toca su mitad izquierda / derecha
      </p>
    </div>
  `;
}

function bindStarScrubber(rootEl, { onPreview = null, onCommit = null } = {}) {
  if (!rootEl) return;
  const track = rootEl.querySelector('[data-star-scrubber]');
  const stage = rootEl.querySelector('[data-star-stage]');
  if (!track || !stage) return;

  const uid = track.dataset.starScrubber || 'sr';
  const scoreEl = stage.querySelector('[data-star-score-val]');
  const verdictEl = stage.querySelector('[data-star-verdict]');
  const railEl = stage.querySelector('[data-star-rail-fill]');
  const clearBtn = stage.querySelector('[data-star-clear-btn]');
  const slots = Array.from(track.querySelectorAll('[data-star-slot]'));

  let activePointerId = null;
  let lastVal = Number(track.dataset.currentRating) || 0;

  const paintRating = (val, popStarIdx = 0) => {
    const norm = normalizeStarRating(val);
    track.dataset.currentRating = String(norm);
    track.setAttribute('aria-valuenow', String(norm));

    slots.forEach((slotEl, idx) => {
      const n = idx + 1;
      const st = norm >= n ? 'full' : (norm >= n - 0.5 ? 'half' : 'empty');
      slotEl.innerHTML = renderStarSvg(st, `${uid}_${n}`, 'w-10 h-10');
      slotEl.classList.toggle('is-lit', st !== 'empty');
      slotEl.classList.toggle('is-pop', popStarIdx === n);
    });

    if (scoreEl) {
      scoreEl.textContent = norm > 0 ? formatStarRating(norm) : '—';
      scoreEl.className = `font-display text-3xl font-extrabold tabular-nums leading-none ${norm > 0 ? 'text-goldBrand dark:text-amber-300' : 'text-inkMuted/50 dark:text-white/30'}`;
    }
    if (verdictEl) {
      verdictEl.textContent = getStarVerdictLabel(norm);
      verdictEl.classList.toggle('is-empty', norm <= 0);
    }
    if (railEl) {
      railEl.style.width = `${norm > 0 ? Math.round((norm / 5) * 100) : 0}%`;
    }
    if (clearBtn) {
      clearBtn.classList.toggle('hidden', norm <= 0);
    }
  };

  const calcFromClientX = (clientX) => {
    const rect = track.getBoundingClientRect();
    if (!rect.width) return 1.0;
    const rel = Math.max(0.001, Math.min(1, (clientX - rect.left) / rect.width));
    const halfStep = Math.ceil(rel * 10) / 2;
    return Math.max(1.0, Math.min(5.0, halfStep));
  };

  track.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    activePointerId = e.pointerId;
    try { track.setPointerCapture(e.pointerId); } catch (err) {}
    const nextVal = calcFromClientX(e.clientX);
    if (nextVal !== lastVal) {
      lastVal = nextVal;
      try { if (navigator.vibrate) navigator.vibrate(8); } catch (err) {}
    }
    paintRating(nextVal, Math.ceil(nextVal));
    if (typeof onPreview === 'function') onPreview(nextVal);
  });

  track.addEventListener('pointermove', (e) => {
    if (activePointerId !== e.pointerId) return;
    e.stopPropagation();
    const nextVal = calcFromClientX(e.clientX);
    if (nextVal !== lastVal) {
      lastVal = nextVal;
      try { if (navigator.vibrate) navigator.vibrate(6); } catch (err) {}
      paintRating(nextVal, Math.ceil(nextVal));
      if (typeof onPreview === 'function') onPreview(nextVal);
    }
  });

  const finishScrub = (e) => {
    if (activePointerId !== e.pointerId) return;
    activePointerId = null;
    try { track.releasePointerCapture(e.pointerId); } catch (err) {}
    paintRating(lastVal, 0);
    if (typeof onCommit === 'function' && lastVal > 0) onCommit(lastVal);
  };

  track.addEventListener('pointerup', finishScrub);
  track.addEventListener('pointercancel', finishScrub);
}

function showToast(msg, tone = 'neutral') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  const cls = {
    success: 'bg-emeraldBrand text-white',
    danger: 'bg-coralBrand text-white',
    milestone: 'toast-milestone',
    neutral: 'bg-pine text-white dark:bg-white dark:text-pine',
  }[tone] || 'bg-pine text-white';
  el.className = `${cls} px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold shadow-elevated anim-in text-center`;
  el.textContent = msg;
  container.appendChild(el);
  const holdMs = tone === 'milestone' ? 3400 : 2400;
  setTimeout(() => {
    el.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
    el.style.opacity = '0';
    el.style.transform = 'translateY(-6px)';
    setTimeout(() => el.remove(), 260);
  }, holdMs);
}

function launchCelebrationSparkles() {
  const palette = ['#FBBF24', '#34D399', '#FDE68A', '#F59E0B', '#6EE7B7'];
  const count = 16;
  for (let i = 0; i < count; i++) {
    const dot = document.createElement('span');
    dot.className = 'ludo-sparkle';
    const angle = (-Math.PI * 0.85) + (i / (count - 1)) * (Math.PI * 0.7) + (Math.random() - 0.5) * 0.18;
    const dist = 54 + Math.random() * 68;
    const sx = Math.round(Math.cos(angle) * dist);
    const sy = Math.round(Math.sin(angle) * dist * 0.65 + 32 + Math.random() * 34);
    const sr = Math.round((Math.random() - 0.5) * 260);
    dot.style.background = palette[i % palette.length];
    dot.style.setProperty('--sx', `${sx}px`);
    dot.style.setProperty('--sy', `${sy}px`);
    dot.style.setProperty('--sr', `${sr}deg`);
    dot.style.animationDelay = `${Math.round(Math.random() * 140)}ms`;
    document.body.appendChild(dot);
    setTimeout(() => dot.remove(), 1400);
  }
}

function triggerMilestoneCelebration(msg) {
  showToast(msg, 'milestone');
  launchCelebrationSparkles();
}

let modalNavStack = [];
let currentModalRestoreFn = null;
let _restoringFromModalStack = false;

function ensureModalBackButton() {
  let btn = document.getElementById('modal-back-btn');
  if (btn) return btn;
  const titleEl = document.getElementById('modal-title');
  const titleContainer = titleEl?.parentElement;
  const headerBar = titleContainer?.parentElement;
  if (!headerBar || !titleContainer) return null;

  btn = document.createElement('button');
  btn.id = 'modal-back-btn';
  btn.type = 'button';
  btn.className = 'modal-back-btn btn-tap hidden';
  btn.title = 'Volver al panel anterior';
  btn.setAttribute('aria-label', 'Volver');
  btn.innerHTML = `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;
  btn.addEventListener('click', () => popModalHistory());
  headerBar.insertBefore(btn, titleContainer);
  return btn;
}

function pushCurrentModalToStack(restoreFn) {
  if (typeof restoreFn === 'function') {
    modalNavStack.push(restoreFn);
  }
}

function popModalHistory() {
  if (modalNavStack.length === 0) {
    closeModal();
    return;
  }
  const restore = modalNavStack.pop();
  _restoringFromModalStack = true;
  try {
    if (typeof restore === 'function') restore();
  } finally {
    _restoringFromModalStack = false;
  }
}

function openModal({ title, subtitle = '', bodyHtml, actions = [], onRestore = null, resetStack = false }) {
  const backdrop = document.getElementById('modal-backdrop');
  const wasClosed = backdrop.classList.contains('hidden');
  if ((wasClosed || resetStack) && !_restoringFromModalStack) {
    modalNavStack = [];
  }
  currentModalRestoreFn = typeof onRestore === 'function' ? onRestore : null;

  const backBtn = ensureModalBackButton();
  if (backBtn) {
    backBtn.classList.toggle('hidden', modalNavStack.length === 0);
  }

  document.getElementById('modal-title').textContent = title;
  const subEl = document.getElementById('modal-subtitle');
  if (subtitle) {
    subEl.textContent = subtitle;
    subEl.classList.remove('hidden');
  } else {
    subEl.classList.add('hidden');
  }
  const modalBodyEl = document.getElementById('modal-body');
  modalBodyEl.onclick = null;
  modalBodyEl.innerHTML = bodyHtml;

  const actionsEl = document.getElementById('modal-actions');
  actionsEl.innerHTML = '';
  if (actions.length === 0) {
    actionsEl.classList.add('hidden');
  } else {
    actionsEl.classList.remove('hidden');
    actions.forEach((act) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = act.label;
      btn.className = act.className || 'btn-tap px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-white dark:bg-surfaceDarkAlt border border-[#E2DACE] dark:border-white/15 text-ink dark:text-white';
      btn.addEventListener('click', () => {
        if (!act.keepOpen) closeModal();
        if (typeof act.onClick === 'function') act.onClick();
      });
      actionsEl.appendChild(btn);
    });
  }

  const card = document.getElementById('modal-card');
  if (card) {
    card.classList.remove('is-dragging', 'is-snapping');
    card.style.transform = '';
  }
  backdrop.style.backgroundColor = '';
  backdrop.classList.remove('hidden');
  backdrop.classList.add('flex');
  requestAnimationFrame(syncSegmentedControls);
}

function closeModal() {
  modalNavStack = [];
  currentModalRestoreFn = null;
  const backBtn = document.getElementById('modal-back-btn');
  if (backBtn) backBtn.classList.add('hidden');

  const backdrop = document.getElementById('modal-backdrop');
  const card = document.getElementById('modal-card');
  if (card) {
    card.classList.remove('is-dragging', 'is-snapping');
    card.style.transform = '';
  }
  backdrop.style.backgroundColor = '';
  backdrop.classList.add('hidden');
  backdrop.classList.remove('flex');
  if (turnTimerIntervalId && !tableToolsState.turnRunning) {
    clearInterval(turnTimerIntervalId);
    turnTimerIntervalId = null;
  }
}

// =========================================================================
// 7. PERSISTENCIA LOCAL
// =========================================================================
function loadLocalData() {
  try {
    const rawGames = localStorage.getItem(KEYS.GAMES);
    if (rawGames) {
      const parsed = JSON.parse(rawGames);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Merge defaults if new fields were added
        games = parsed;
      } else {
        games = JSON.parse(JSON.stringify(DEFAULT_GAMES));
      }
    } else {
      games = JSON.parse(JSON.stringify(DEFAULT_GAMES));
    }
  } catch (e) {
    games = JSON.parse(JSON.stringify(DEFAULT_GAMES));
  }

  try {
    const rawHist = localStorage.getItem(KEYS.HISTORY);
    matchHistory = rawHist ? JSON.parse(rawHist) : [];
    if (!Array.isArray(matchHistory)) matchHistory = [];
    matchHistory.forEach((m) => {
      if (m && m.date) m.date = normalizeDateToISO(m.date, m.createdAtMs);
    });
  } catch (e) {
    matchHistory = [];
  }

  try {
    const rawPl = localStorage.getItem(KEYS.PLAYERS);
    frequentPlayers = rawPl ? JSON.parse(rawPl) : [];
    if (!Array.isArray(frequentPlayers)) frequentPlayers = [];
  } catch (e) {
    frequentPlayers = [];
  }

  try {
    const rawProf = localStorage.getItem(KEYS.PLAYER_PROFILES);
    const parsedProf = rawProf ? JSON.parse(rawProf) : {};
    playerProfiles = (parsedProf && typeof parsedProf === 'object' && !Array.isArray(parsedProf)) ? parsedProf : {};
  } catch (e) {
    playerProfiles = {};
  }

  try {
    const rawDraft = localStorage.getItem(KEYS.DRAFT);
    if (rawDraft) {
      const d = JSON.parse(rawDraft);
      if (d && d.gameId && Array.isArray(d.players)) {
        draft = { ...createEmptyDraft(d.gameId), ...d };
      }
    }
  } catch (e) {}

  // Al abrir la app, si no estamos editando una partida pasada, la fecha arranca en hoy
  if (!draft.editingMatchId) {
    syncDraftDateToToday({ force: true });
  }

  try {
    const rawDel = localStorage.getItem(KEYS.DELETED_GAMES);
    deletedGameIds = rawDel ? JSON.parse(rawDel) : [];
    if (!Array.isArray(deletedGameIds)) deletedGameIds = [];
  } catch (e) {
    deletedGameIds = [];
  }

  try {
    const rawCatMeta = localStorage.getItem(KEYS.CATALOG_META);
    if (rawCatMeta) {
      const parsedMeta = JSON.parse(rawCatMeta);
      if (parsedMeta && typeof parsedMeta === 'object') {
        syncState.catalogDirty = Boolean(parsedMeta.dirty);
        syncState.catalogUpdatedAtMs = Number(parsedMeta.updatedAtMs) || 0;
        syncState.catalogSyncedAtMs = Number(parsedMeta.syncedAtMs) || 0;
      }
    }
  } catch (e) {}

  try {
    const rawPendDel = localStorage.getItem(KEYS.PENDING_DELETES);
    pendingDeletes = rawPendDel ? JSON.parse(rawPendDel) : [];
    if (!Array.isArray(pendingDeletes)) pendingDeletes = [];
  } catch (e) {
    pendingDeletes = [];
  }

  try {
    const rawVel = localStorage.getItem(KEYS.ACTIVE_VELADA);
    const parsedVel = rawVel ? JSON.parse(rawVel) : null;
    if (parsedVel && parsedVel.id && parsedVel.name) {
      activeVelada = {
        id: String(parsedVel.id),
        name: String(parsedVel.name),
        startedAtMs: Number(parsedVel.startedAtMs) || Date.now(),
      };
    } else {
      activeVelada = null;
    }
  } catch (e) {
    activeVelada = null;
  }

  try {
    const rawTimer = localStorage.getItem(KEYS.TIMER);
    if (rawTimer) {
      const parsedT = JSON.parse(rawTimer);
      if (parsedT && typeof parsedT === 'object') {
        matchTimer = {
          running: Boolean(parsedT.running),
          startedAtMs: parsedT.startedAtMs ? Number(parsedT.startedAtMs) : null,
          elapsedMs: Math.max(0, Number(parsedT.elapsedMs) || 0),
          gameId: String(parsedT.gameId || ''),
        };
      }
    }
  } catch (e) {}

  try {
    const rawTools = localStorage.getItem(KEYS.TABLE_TOOLS);
    if (rawTools) {
      const parsedTools = JSON.parse(rawTools);
      if (parsedTools && typeof parsedTools === 'object') {
        tableToolsState.roundNum = Math.max(1, Number(parsedTools.roundNum) || 1);
        tableToolsState.turnIdx = Math.max(0, Number(parsedTools.turnIdx) || 0);
        tableToolsState.turnPresetSec = Math.max(10, Number(parsedTools.turnPresetSec) || 60);
        tableToolsState.turnRemainingSec = tableToolsState.turnPresetSec;
        if (typeof parsedTools.turnSound === 'boolean') tableToolsState.turnSound = parsedTools.turnSound;
      }
    }
  } catch (e) {}

  // Migración suave si aún estaba Ticket to Ride: Iberia sin partidas registradas
  let gamesChanged = false;
  const iberiaIdx = games.findIndex((g) => g.id === 'ttr_iberia');
  const hasIberiaMatches = matchHistory.some((m) => m.gameId === 'ttr_iberia');
  if (iberiaIdx >= 0 && !hasIberiaMatches && !games.some((g) => g.id === 'ttr_europa') && !deletedGameIds.includes('ttr_europa')) {
    const europaDef = DEFAULT_GAMES.find((d) => d.id === 'ttr_europa');
    if (europaDef) {
      games[iberiaIdx] = JSON.parse(JSON.stringify(europaDef));
      gamesChanged = true;
    }
  }

  // Añade automáticamente los juegos nuevos del catálogo base si no existen y no fueron borrados por el usuario
  DEFAULT_GAMES.forEach((def) => {
    const existing = games.find((g) => g.id === def.id);
    if (!existing && !deletedGameIds.includes(def.id)) {
      games.push(JSON.parse(JSON.stringify(def)));
      gamesChanged = true;
    } else if (existing) {
      if (def.quickCalc && !existing.quickCalc) {
        existing.quickCalc = def.quickCalc;
        gamesChanged = true;
      }
      if (def.lowestWins && !existing.lowestWins) {
        existing.lowestWins = def.lowestWins;
        gamesChanged = true;
      }
      if (def.extraType && def.extraType !== 'none' && (!existing.extraType || existing.extraType === 'none')) {
        existing.extraType = def.extraType;
        gamesChanged = true;
      }
      if (Array.isArray(def.winModes) && (!Array.isArray(existing.winModes) || existing.winModes.length === 0)) {
        existing.winModes = [...def.winModes];
        if (def.winModeLabel) existing.winModeLabel = def.winModeLabel;
        if (def.allowCustomWinMode) existing.allowCustomWinMode = true;
        gamesChanged = true;
      }
      if (Array.isArray(def.playModes) && (!Array.isArray(existing.playModes) || existing.playModes.length === 0)) {
        existing.playModes = [...def.playModes];
        gamesChanged = true;
      }
      // Migración específica: corrige Battle for Middle-earth (solo puntos por villanos) y actualiza icono de Jaipur
      if (def.id === 'lotr_battle' && Array.isArray(existing.winModes) && existing.winModes.includes('Anillo / Misión')) {
        delete existing.winModes;
        delete existing.winModeLabel;
        delete existing.allowCustomWinMode;
        existing.tagline = def.tagline;
        gamesChanged = true;
      }
      if (def.id === 'jaipur' && existing.icon === 'scales') {
        existing.icon = 'camel';
        gamesChanged = true;
      }
      if (def.id === 'last_bullet' && (!Array.isArray(existing.playModes) || !existing.playModes.includes('PvP') || existing.maxPlayers !== 5 || existing.tagline === 'Duelo PvP, cooperativo o solitario')) {
        existing.playModes = [...def.playModes];
        existing.scoringType = def.scoringType;
        existing.extraType = 'last_bullet';
        existing.maxPlayers = 5;
        existing.tagline = def.tagline;
        gamesChanged = true;
      }
      if (!existing.minPlayers && def.minPlayers) {
        existing.minPlayers = def.minPlayers;
        gamesChanged = true;
      }
      if (!existing.maxPlayers && def.maxPlayers) {
        existing.maxPlayers = def.maxPlayers;
        gamesChanged = true;
      }
    }
  });
  // Renombra Océanos de Papel -> Sea Salt & Paper conservando su ID e historial
  const sspGame = games.find((g) => g.id === 'oceanos_de_papel');
  if (sspGame && sspGame.name === 'Océanos de Papel') {
    sspGame.name = 'Sea Salt & Paper';
    gamesChanged = true;
  }
  let historyRenamed = false;
  matchHistory.forEach((m) => {
    if (m.gameId === 'oceanos_de_papel' && m.gameName === 'Océanos de Papel') {
      m.gameName = 'Sea Salt & Paper';
      historyRenamed = true;
    }
  });
  if (historyRenamed) saveHistoryLocal();

  try {
    const savedShelfProf = localStorage.getItem(KEYS.SHELF_PROFILE);
    if (savedShelfProf && savedShelfProf.trim() && savedShelfProf.trim().toLowerCase() !== SHELF_HOME_KEY) {
      uiState.lastPersonProfileKey = savedShelfProf.trim().toLowerCase();
    }
  } catch (e) {}
  uiState.shelfProfileKey = SHELF_HOME_KEY;

  // Migra valoraciones/favoritos a perfiles por persona (tus notas actuales pasan a Sebas)
  if (migrateGameRatingsToProfiles(games)) gamesChanged = true;

  // Migra paleta de colores v1 -> v2 (25 tonos únicos respetando colores personalizados)
  const paletteMigrated = migrateGamePaletteColors(games);
  if (paletteMigrated) gamesChanged = true;

  // Inyecta o actualiza chuletas base de reglas (respeta cualquier nota editada por el usuario)
  games.forEach((g) => {
    if (!DEFAULT_RULES_NOTES[g.id]) return;
    const curNotes = typeof g.rulesNotes === 'string' ? g.rulesNotes.trim() : '';
    const legacyNotes = LEGACY_RULES_NOTES_V1[g.id] ? LEGACY_RULES_NOTES_V1[g.id].trim() : '';
    if (g.rulesNotes === undefined || curNotes === '' || (legacyNotes && curNotes === legacyNotes)) {
      g.rulesNotes = DEFAULT_RULES_NOTES[g.id];
      gamesChanged = true;
    }
  });
  // Nunca marcar catalogDirty en una migración automática al arrancar,
  // para que un dispositivo sin puntuaciones jamás sobrescriba tu catálogo real en Sheets.
  if (gamesChanged) saveGamesLocal(false);

  // Asegura que el borrador apunte a un juego existente
  if (games.length > 0 && !games.some((g) => g.id === draft.gameId)) {
    draft.gameId = games[0].id;
    draft.duration = games[0].defaultDuration || 30;
  }

  rebuildFrequentPlayersFromHistory();
  invalidateDataCaches();
}

function saveCatalogMetaLocal() {
  try {
    localStorage.setItem(KEYS.CATALOG_META, JSON.stringify({
      dirty: syncState.catalogDirty,
      updatedAtMs: syncState.catalogUpdatedAtMs,
      syncedAtMs: syncState.catalogSyncedAtMs,
    }));
  } catch (e) {}
}

function markCatalogDirty() {
  syncState.catalogDirty = true;
  syncState.catalogUpdatedAtMs = Date.now();
  saveCatalogMetaLocal();
  if (syncState.connected && syncState.apiUrl && syncState.catalogSupported !== false) {
    clearTimeout(catalogPushTimerId);
    catalogPushTimerId = setTimeout(() => {
      pushCatalogToSheets({ silent: true });
    }, 900);
  }
}

function saveGamesLocal(markDirty = true) {
  try { localStorage.setItem(KEYS.GAMES, JSON.stringify(games)); } catch (e) {}
  invalidateDataCaches();
  if (markDirty) markCatalogDirty();
}

function saveDeletedGamesLocal(markDirty = true) {
  try { localStorage.setItem(KEYS.DELETED_GAMES, JSON.stringify(deletedGameIds)); } catch (e) {}
  invalidateDataCaches();
  if (markDirty) markCatalogDirty();
}

function saveHistoryLocal() {
  try { localStorage.setItem(KEYS.HISTORY, JSON.stringify(matchHistory)); } catch (e) {}
  invalidateDataCaches();
}

function saveDraftLocal() {
  try { localStorage.setItem(KEYS.DRAFT, JSON.stringify(draft)); } catch (e) {}
}

function savePlayerProfilesLocal(markDirty = true) {
  try { localStorage.setItem(KEYS.PLAYER_PROFILES, JSON.stringify(playerProfiles)); } catch (e) {}
  invalidateDataCaches();
  if (markDirty) markCatalogDirty();
}

function hashStringIndex(str, mod) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % mod;
}

function computeDefaultInitials(name) {
  const clean = String(name || '').trim();
  if (!clean) return '?';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

function getPlayerProfile(name) {
  const clean = String(name || '').trim();
  const key = clean.toLowerCase();
  const saved = key ? playerProfiles[key] : null;
  const defaultColor = key
    ? PLAYER_AVATAR_COLORS[hashStringIndex(key, PLAYER_AVATAR_COLORS.length)]
    : '#64748B';
  return {
    key,
    name: saved?.name || clean || 'Jugador',
    color: saved?.color || defaultColor,
    initials: (saved?.initials && saved.initials.trim()) ? saved.initials.trim().slice(0, 2).toUpperCase() : computeDefaultInitials(clean),
    isCustom: Boolean(saved),
  };
}

function getPlayerColor(name) {
  return getPlayerProfile(name).color;
}

const PLAYER_DARK_SURFACE_COLORS = {
  '#227554': '#34D399',
  '#d48a17': '#FBBF24',
  '#2563eb': '#60A5FA',
  '#d04e36': '#F87171',
  '#7c3aed': '#A78BFA',
  '#0d9488': '#2DD4BF',
  '#e11d48': '#FB7185',
  '#0284c7': '#38BDF8',
  '#a21caf': '#E879F9',
  '#65a30d': '#A3E635',
  '#ea580c': '#FB923C',
  '#475569': '#CBD5E1',
};

function getPlayerColorOnDark(name) {
  const hex = String(getPlayerColor(name) || '#34D399').trim().toLowerCase();
  if (PLAYER_DARK_SURFACE_COLORS[hex]) return PLAYER_DARK_SURFACE_COLORS[hex];
  const m = hex.match(/^#([0-9a-f]{6})$/);
  if (!m) return hex;
  const r = parseInt(m[1].slice(0, 2), 16);
  const g = parseInt(m[1].slice(2, 4), 16);
  const b = parseInt(m[1].slice(4, 6), 16);
  // Mezcla suave hacia blanco para garantizar contraste nítido sobre fondos oscuros
  const lift = (c) => Math.min(255, Math.round(c + (255 - c) * 0.42));
  return `rgb(${lift(r)}, ${lift(g)}, ${lift(b)})`;
}

function renderPlayerAvatarHtml(name, sizeClass = 'w-6 h-6 text-[10px]') {
  const prof = getPlayerProfile(name);
  return `<span class="${sizeClass} rounded-full inline-flex items-center justify-center font-display font-extrabold text-white shrink-0 shadow-2xs select-none" style="background:${prof.color};" title="${esc(prof.name)}">${esc(prof.initials)}</span>`;
}

function renameOrMergePlayer(oldName, newName) {
  const oldClean = String(oldName || '').trim();
  const newClean = String(newName || '').trim();
  const oldKey = oldClean.toLowerCase();
  const newKey = newClean.toLowerCase();
  if (!oldKey || !newKey) return { updatedMatches: 0 };
  if (oldClean === newClean) return { updatedMatches: 0 };

  const hasSheetsUrl = Boolean(syncState.apiUrl || getSavedSheetsUrl());
  let updatedMatches = 0;

  matchHistory.forEach((m) => {
    let changed = false;
    (m.players || []).forEach((p) => {
      if (normName(p.name) === oldKey) {
        p.name = newClean;
        changed = true;
      }
    });

    // Evita duplicados si fusionamos dos perfiles que ya estaban juntos en la misma partida
    if (changed && Array.isArray(m.players)) {
      const seenKeys = new Set();
      m.players = m.players.filter((p) => {
        const pk = normName(p.name);
        if (seenKeys.has(pk)) return false;
        seenKeys.add(pk);
        return true;
      });
    }

    if (changed && Array.isArray(m.meta?.breakdown)) {
      m.meta.breakdown.forEach((b) => {
        if (normName(b.jugador) === oldKey) b.jugador = newClean;
      });
    }

    if (changed) {
      // Reconstruye winnerLabel si contenía el nombre antiguo
      const g = getGameById(m.gameId);
      if (getMatchScoringType(m) !== 'coop') {
        const winners = (m.players || []).filter((p) => p.winner);
        if ((m.players || []).length === 1) {
          m.winnerLabel = `${m.players[0].name} (Solitario)`;
        } else if (winners.length > 1) {
          m.winnerLabel = `Empate: ${winners.map((w) => w.name).join(' y ')}`;
        } else if (winners.length === 1) {
          m.winnerLabel = winners[0].name;
        }
      }
      if (hasSheetsUrl) {
        if (m.source === 'sheets' && !m.pendingReplaceId) {
          m.pendingReplaceId = m.id;
        }
        m.pendingSync = true;
      }
      updatedMatches++;
    }
  });

  // Actualiza el borrador actual si contenía al jugador antiguo
  let draftChanged = false;
  (draft.players || []).forEach((p) => {
    if (normName(p.name) === oldKey) {
      p.name = newClean;
      draftChanged = true;
    }
  });
  if (draftChanged) saveDraftLocal();

  // Migra valoraciones, favoritos y marcas de tiempo de Ludoteca al nuevo perfil
  let gamesProfileMoved = false;
  const moveNow = Date.now();
  games.forEach((g) => {
    if (g.ratingsByPlayer && g.ratingsByPlayer[oldKey] !== undefined) {
      if (!g.ratingUpdatedAtByPlayer) g.ratingUpdatedAtByPlayer = {};
      if (g.ratingsByPlayer[newKey] === undefined) {
        g.ratingsByPlayer[newKey] = g.ratingsByPlayer[oldKey];
        g.ratingUpdatedAtByPlayer[newKey] = moveNow;
      }
      if (oldKey !== newKey) {
        delete g.ratingsByPlayer[oldKey];
        g.ratingUpdatedAtByPlayer[oldKey] = moveNow;
      }
      gamesProfileMoved = true;
    }
    if (g.favoritesByPlayer && g.favoritesByPlayer[oldKey]) {
      if (!g.favoriteUpdatedAtByPlayer) g.favoriteUpdatedAtByPlayer = {};
      g.favoritesByPlayer[newKey] = true;
      g.favoriteUpdatedAtByPlayer[newKey] = moveNow;
      if (oldKey !== newKey) {
        delete g.favoritesByPlayer[oldKey];
        g.favoriteUpdatedAtByPlayer[oldKey] = moveNow;
      }
      gamesProfileMoved = true;
    }
  });
  if (gamesProfileMoved) {
    migrateGameRatingsToProfiles(games);
    saveGamesLocal();
  }
  if (normName(uiState.shelfProfileKey) === oldKey) {
    setActiveShelfProfile(newKey);
  }

  // Actualiza filtros de Stats si apuntaban al nombre antiguo
  if (normName(uiState.statsPlayerA) === oldKey) uiState.statsPlayerA = newClean;
  if (normName(uiState.statsPlayerB) === oldKey) uiState.statsPlayerB = newClean;

  // Actualiza perfiles guardados
  const oldProf = playerProfiles[oldKey];
  const existingNewProf = playerProfiles[newKey];
  if (oldKey !== newKey) {
    if (oldProf && !existingNewProf) {
      playerProfiles[newKey] = {
        name: newClean,
        color: oldProf.color,
        initials: computeDefaultInitials(newClean),
      };
    } else if (existingNewProf) {
      existingNewProf.name = newClean;
    }
    delete playerProfiles[oldKey];
  } else if (oldProf) {
    oldProf.name = newClean;
  }

  // Actualiza lista de frecuentes
  frequentPlayers = frequentPlayers.map((n) => (normName(n) === oldKey ? newClean : n));
  savePlayerProfilesLocal();
  saveHistoryLocal();
  rebuildFrequentPlayersFromHistory();
  renderSyncBadge();
  return { updatedMatches };
}

function openPlayerProfilesModal() {
  const collectAllPlayers = () => {
    const statsMap = new Map();
    // Desde el historial
    matchHistory.forEach((m) => {
      (m.players || []).forEach((p) => {
        const clean = String(p.name || '').trim();
        const key = clean.toLowerCase();
        if (!key) return;
        if (!statsMap.has(key)) statsMap.set(key, { key, name: clean, plays: 0, wins: 0 });
        const st = statsMap.get(key);
        st.plays += 1;
        if (p.winner) st.wins += 1;
      });
    });
    // Desde perfiles guardados y frecuentes
    Object.values(playerProfiles).forEach((prof) => {
      const clean = String(prof.name || '').trim();
      const key = clean.toLowerCase();
      if (key && !statsMap.has(key)) statsMap.set(key, { key, name: clean, plays: 0, wins: 0 });
    });
    frequentPlayers.forEach((n) => {
      const clean = String(n || '').trim();
      const key = clean.toLowerCase();
      if (key && !statsMap.has(key)) statsMap.set(key, { key, name: clean, plays: 0, wins: 0 });
    });
    return Array.from(statsMap.values()).sort((a, b) => (b.plays - a.plays) || a.name.localeCompare(b.name, 'es'));
  };

  let editingKey = null;
  let tempColor = '';
  let tempInitials = '';
  let tempRename = '';
  let tempMergeTarget = '';

  const renderProfilesModal = () => {
    const list = collectAllPlayers();

    if (editingKey) {
      const item = list.find((x) => x.key === editingKey);
      if (!item) { editingKey = null; renderProfilesModal(); return; }
      const prof = getPlayerProfile(item.name);
      if (!tempColor) tempColor = prof.color;
      if (!tempInitials) tempInitials = prof.initials;
      if (!tempRename) tempRename = item.name;
      const otherPlayers = list.filter((x) => x.key !== editingKey);

      const bodyHtml = `
        <div class="space-y-4">
          <!-- Cabecera del perfil editado -->
          <div class="p-4 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-[#E7E0D4] dark:border-white/10 flex items-center gap-3.5">
            <span id="pp-preview-avatar" class="w-12 h-12 rounded-2xl inline-flex items-center justify-center font-display text-lg font-extrabold text-white shrink-0 shadow-sm" style="background:${tempColor};">
              ${esc(tempInitials || computeDefaultInitials(tempRename))}
            </span>
            <div class="min-w-0 flex-1">
              <div class="font-display text-base font-extrabold text-ink dark:text-white truncate">${esc(item.name)}</div>
              <div class="text-xs text-inkMuted dark:text-white/55 tabular-nums">${item.wins}V / ${item.plays}P registradas</div>
            </div>
            <button type="button" data-pp="back" class="btn-tap px-2.5 py-1.5 rounded-xl bg-canvas dark:bg-surfaceDark border border-black/[0.08] dark:border-white/12 text-xs font-bold text-inkMuted dark:text-white/75">
              ← Lista
            </button>
          </div>

          <!-- Color fijo -->
          <div class="space-y-2">
            <div class="text-[11px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55">Color fijo en gráficas y avatares</div>
            <div class="grid grid-cols-6 gap-2">
              ${PLAYER_AVATAR_COLORS.map((col) => `
                <button type="button" data-pp="pick-color" data-val="${col}"
                  class="btn-tap h-9 rounded-xl border-2 flex items-center justify-center ${tempColor === col ? 'border-ink dark:border-white scale-105 shadow-xs' : 'border-transparent'}"
                  style="background:${col};" aria-label="Color ${col}">
                  ${tempColor === col ? `<svg class="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>` : ''}
                </button>
              `).join('')}
            </div>
          </div>

          <!-- Iniciales y Nombre -->
          <div class="grid grid-cols-[1fr_92px] gap-2.5">
            <div>
              <label for="pp-rename-input" class="block text-[11px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55 mb-1.5">Nombre</label>
              <input id="pp-rename-input" type="text" maxlength="24" value="${esc(tempRename)}"
                class="w-full h-10 input-pro rounded-xl px-3 text-xs font-bold text-ink dark:text-white outline-none" />
            </div>
            <div>
              <label for="pp-initials-input" class="block text-[11px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55 mb-1.5">Iniciales</label>
              <input id="pp-initials-input" type="text" maxlength="2" value="${esc(tempInitials)}" placeholder="AB"
                class="w-full h-10 text-center uppercase input-pro rounded-xl px-2 text-xs font-extrabold text-ink dark:text-white outline-none" />
            </div>
          </div>

          ${otherPlayers.length > 0 ? `
            <!-- Fusionar duplicado -->
            <div class="p-3.5 rounded-2xl bg-amber-50/75 dark:bg-amber-500/10 border border-amber-400/35 space-y-2.5">
              <div>
                <div class="text-xs font-extrabold text-amber-950 dark:text-amber-200">Fusionar duplicado</div>
                <p class="text-[11px] text-amber-900/75 dark:text-amber-200/70 mt-0.5 leading-relaxed">
                  Si <strong>${esc(item.name)}</strong> es la misma persona que otro jugador, mueve todas sus partidas a ese perfil.
                </p>
              </div>
              <div class="flex flex-wrap gap-1.5">
                ${otherPlayers.map((op) => {
                  const sel = tempMergeTarget === op.name;
                  return `
                    <button type="button" data-pp="pick-merge" data-val="${esc(op.name)}"
                      class="btn-tap inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                        sel
                          ? 'bg-amber-600 text-white border-transparent shadow-xs'
                          : 'bg-white dark:bg-surfaceDark text-ink dark:text-white border-amber-400/35'
                      }">
                      ${renderPlayerAvatarHtml(op.name, 'w-5 h-5 text-[9px] ring-1 ring-white/25')}
                      <span>${esc(op.name)}</span>
                      <span class="text-[10px] opacity-75 tabular-nums">${op.plays}P</span>
                    </button>
                  `;
                }).join('')}
              </div>
              ${tempMergeTarget ? `
                <button type="button" data-pp="do-merge"
                  class="btn-tap w-full h-9 px-3 rounded-xl bg-amber-600 text-white text-xs font-extrabold">
                  Confirmar fusión en ${esc(tempMergeTarget)}
                </button>
              ` : ''}
            </div>
          ` : ''}
        </div>
      `;

      openModal({
        title: 'Editar Perfil de Jugador',
        subtitle: 'Color constante en gráficas, iniciales y renombrado',
        bodyHtml,
        actions: [
          {
            label: 'Volver',
            keepOpen: true,
            onClick: () => {
              editingKey = null;
              tempColor = '';
              tempInitials = '';
              tempRename = '';
              tempMergeTarget = '';
              renderProfilesModal();
            },
          },
          {
            label: 'Guardar perfil',
            className: 'btn-tap px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-emeraldBrand text-white',
            keepOpen: true,
            onClick: () => {
              const renInp = document.getElementById('pp-rename-input');
              const iniInp = document.getElementById('pp-initials-input');
              const finalName = (renInp?.value || tempRename || item.name).trim();
              if (!finalName) {
                showToast('Escribe un nombre válido', 'danger');
                return;
              }
              const finalInitials = (iniInp?.value || '').trim().slice(0, 2).toUpperCase() || computeDefaultInitials(finalName);

              let movedCount = 0;
              if (finalName !== item.name) {
                const res = renameOrMergePlayer(item.name, finalName);
                movedCount = res.updatedMatches;
              }
              const finalKey = finalName.toLowerCase();
              playerProfiles[finalKey] = {
                name: finalName,
                color: tempColor || getPlayerColor(finalName),
                initials: finalInitials,
                updatedAtMs: Date.now(),
              };
              savePlayerProfilesLocal();
              rebuildFrequentPlayersFromHistory();

              editingKey = null;
              tempColor = '';
              tempInitials = '';
              tempRename = '';
              tempMergeTarget = '';
              renderActiveTab();
              renderProfilesModal();
              showToast(
                movedCount > 0
                  ? `Perfil actualizado (${movedCount} ${movedCount === 1 ? 'partida actualizada' : 'partidas actualizadas'})`
                  : `Perfil de ${finalName} guardado`,
                'success'
              );
            },
          },
        ],
      });

      const bodyEl = document.getElementById('modal-body');
      const renInp = document.getElementById('pp-rename-input');
      const iniInp = document.getElementById('pp-initials-input');
      if (renInp) renInp.addEventListener('input', (e) => { tempRename = e.target.value; });
      if (iniInp) {
        iniInp.addEventListener('input', (e) => {
          tempInitials = e.target.value.toUpperCase();
          const prev = document.getElementById('pp-preview-avatar');
          if (prev) prev.textContent = tempInitials || computeDefaultInitials(tempRename);
        });
      }

      bodyEl.onclick = (e) => {
        const el = e.target.closest('[data-pp]');
        if (!el) return;
        const act = el.dataset.pp;
        if (act === 'back') {
          editingKey = null; tempColor = ''; tempInitials = ''; tempRename = ''; tempMergeTarget = '';
          renderProfilesModal();
        } else if (act === 'pick-color') {
          tempColor = el.dataset.val;
          renderProfilesModal();
        } else if (act === 'pick-merge') {
          tempMergeTarget = tempMergeTarget === el.dataset.val ? '' : el.dataset.val;
          renderProfilesModal();
        } else if (act === 'do-merge') {
          const target = (tempMergeTarget || '').trim();
          if (!target) {
            showToast('Elige el jugador destino para fusionar', 'neutral');
            return;
          }
          const res = renameOrMergePlayer(item.name, target);
          editingKey = null; tempColor = ''; tempInitials = ''; tempRename = ''; tempMergeTarget = '';
          renderActiveTab();
          renderProfilesModal();
          showToast(`Fusionado en ${target} (${res.updatedMatches} ${res.updatedMatches === 1 ? 'partida' : 'partidas'})`, 'success');
        }
      };
      return;
    }

    // Vista principal: lista de perfiles + añadir jugador fijo
    const bodyHtml = `
      <div class="space-y-4">
        <div class="flex items-center gap-2">
          <input id="pp-new-player-input" type="text" maxlength="24" placeholder="Nuevo jugador habitual..."
            class="flex-1 h-10 input-pro rounded-xl px-3 text-xs font-semibold text-ink dark:text-white outline-none" />
          <button type="button" data-pp="create-player"
            class="btn-tap h-10 px-3.5 rounded-xl bg-pine dark:bg-emeraldBrand text-white text-xs font-extrabold shrink-0">
            + Añadir
          </button>
        </div>

        ${list.length > 0 ? `
          <div class="space-y-2">
            ${list.map((p) => {
              const prof = getPlayerProfile(p.name);
              return `
                <button type="button" data-pp="edit-player" data-key="${esc(p.key)}"
                  class="btn-tap w-full p-3 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-[#E7E0D4] dark:border-white/10 hover:border-emeraldBrand flex items-center justify-between gap-3 text-left">
                  <div class="flex items-center gap-3 min-w-0">
                    <span class="w-10 h-10 rounded-xl inline-flex items-center justify-center font-display text-sm font-extrabold text-white shrink-0 shadow-xs" style="background:${prof.color};">
                      ${esc(prof.initials)}
                    </span>
                    <div class="min-w-0">
                      <div class="text-sm font-extrabold text-ink dark:text-white truncate">${esc(p.name)}</div>
                      <div class="text-[11px] text-inkMuted dark:text-white/55 tabular-nums">${p.wins}V / ${p.plays}P · Toca para color, iniciales o fusionar</div>
                    </div>
                  </div>
                  <svg class="w-4 h-4 text-inkMuted shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m9 18 6-6-6-6"/></svg>
                </button>
              `;
            }).join('')}
          </div>
        ` : `
          <div class="p-6 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-dashed border-[#DFD8CB] dark:border-white/15 text-center text-xs text-inkMuted dark:text-white/55">
            Añade tus jugadores habituales arriba o registra tu primera partida para personalizar colores e iniciales.
          </div>
        `}
      </div>
    `;

    openModal({
      title: 'Perfiles de Jugadores',
      subtitle: 'Color constante en gráficas, iniciales y fusión de duplicados',
      bodyHtml,
      actions: [{ label: 'Cerrar' }],
    });

    const bodyEl = document.getElementById('modal-body');
    const newInp = document.getElementById('pp-new-player-input');
    const createNewProfile = () => {
      const val = (newInp?.value || '').trim();
      if (!val) return;
      const key = val.toLowerCase();
      if (!playerProfiles[key]) {
        playerProfiles[key] = {
          name: val,
          color: getPlayerColor(val),
          initials: computeDefaultInitials(val),
          updatedAtMs: Date.now(),
        };
        savePlayerProfilesLocal();
      }
      if (!frequentPlayers.some((x) => normName(x) === key)) {
        frequentPlayers.push(val);
        try { localStorage.setItem(KEYS.PLAYERS, JSON.stringify(frequentPlayers)); } catch (e) {}
      }
      renderActiveTab();
      renderProfilesModal();
      showToast(`Jugador ${val} añadido`, 'success');
    };
    if (newInp) {
      newInp.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') { ev.preventDefault(); createNewProfile(); }
      });
    }

    bodyEl.onclick = (e) => {
      const el = e.target.closest('[data-pp]');
      if (!el) return;
      const act = el.dataset.pp;
      if (act === 'create-player') {
        createNewProfile();
      } else if (act === 'edit-player') {
        editingKey = el.dataset.key;
        tempColor = ''; tempInitials = ''; tempRename = ''; tempMergeTarget = '';
        renderProfilesModal();
      }
    };
  };

  renderProfilesModal();
}

function savePendingDeletesLocal() {
  try { localStorage.setItem(KEYS.PENDING_DELETES, JSON.stringify(pendingDeletes)); } catch (e) {}
}

function saveActiveVeladaLocal() {
  try {
    if (activeVelada && activeVelada.id) {
      localStorage.setItem(KEYS.ACTIVE_VELADA, JSON.stringify(activeVelada));
    } else {
      localStorage.removeItem(KEYS.ACTIVE_VELADA);
    }
  } catch (e) {}
}

function saveTimerLocal() {
  try { localStorage.setItem(KEYS.TIMER, JSON.stringify(matchTimer)); } catch (e) {}
}

function saveTableToolsLocal() {
  try {
    localStorage.setItem(KEYS.TABLE_TOOLS, JSON.stringify({
      roundNum: tableToolsState.roundNum,
      turnIdx: tableToolsState.turnIdx,
      turnPresetSec: tableToolsState.turnPresetSec,
      turnSound: tableToolsState.turnSound,
    }));
  } catch (e) {}
}

function playTurnDoneAlert() {
  try {
    if (navigator.vibrate) navigator.vibrate([180, 90, 220]);
  } catch (e) {}
  if (!tableToolsState.turnSound) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.12);
      gain.gain.setValueAtTime(0.001, now + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.16, now + i * 0.12 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.26);
    });
  } catch (e) {}
}

function matchChronoKey(m) {
  const iso = normalizeDateToISO(m?.date, m?.createdAtMs);
  return `${iso}|${String(Number(m?.createdAtMs) || 0).padStart(15, '0')}`;
}

function getLatestPlayDateISO(gameId) {
  let latestIso = '';
  matchHistory.forEach((m) => {
    if (m.gameId !== gameId) return;
    const iso = normalizeDateToISO(m.date, m.createdAtMs);
    if (iso && (!latestIso || iso > latestIso)) latestIso = iso;
  });
  return latestIso || null;
}

function getDaysSinceLastPlay(gameId) {
  const latestIso = getLatestPlayDateISO(gameId);
  if (!latestIso) return null;
  const parts = latestIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!parts) return 0;
  const matchMidnight = new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3])).getTime();
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.max(0, Math.round((todayMidnight - matchMidnight) / 86400000));
}

function formatDustyLabel(days) {
  if (days === null) return 'Sin estrenar';
  if (days === 0) return 'Jugado hoy';
  if (days === 1) return 'Hace 1 día';
  if (days < 30) return `Hace ${days} días`;
  const months = Math.floor(days / 30);
  return months === 1 ? 'Hace 1 mes' : `Hace ${months} meses`;
}

function gameSupportsModeType(g, type) {
  if (type === 'all') return true;
  const pmLower = Array.isArray(g.playModes) ? g.playModes.map((x) => x.toLowerCase()) : [];
  const hasSolo = (Number(g.minPlayers) || 2) <= 1 || pmLower.some((p) => p.includes('solitario') || p.includes('automa'));
  const hasCoop = g.scoringType === 'coop' || pmLower.some((p) => p.includes('coop'));
  const hasComp = g.scoringType !== 'coop' || g.extraType === 'last_bullet';
  if (type === 'solo') return hasSolo;
  if (type === 'coop') return hasCoop;
  if (type === 'competitive') return hasComp;
  return true;
}

function getActiveTablePlayerPool() {
  const draftNames = draft.players.map((p) => p.name.trim()).filter(Boolean);
  const base = draftNames.length > 0 ? draftNames : frequentPlayers.slice(0, 6);
  const merged = [...new Set([...base, ...tableToolsState.starterCustomPlayers])].filter(Boolean);
  return merged;
}

function toggleFavoriteGame(gameId, profileKey = null) {
  const g = games.find((x) => x.id === gameId);
  if (!g) return;
  const prof = profileKey
    ? (getShelfProfileCandidates().find((c) => c.key === normName(profileKey)) || getActiveShelfProfile())
    : getActiveShelfProfile();
  const next = !isGameFavoriteFor(g, prof.key);
  setGameFavoriteFor(g, next, prof.key);
  saveGamesLocal();
  renderActiveTab();
  showToast(
    next ? `★ ${g.name} añadido a favoritos (${prof.name})` : `${g.name} quitado de favoritos (${prof.name})`,
    'neutral'
  );
}

function getPendingSyncCount() {
  const unsyncedMatches = matchHistory.filter((m) => m.pendingSync).length;
  return unsyncedMatches + pendingDeletes.length;
}

function getTimerElapsedMs() {
  const base = Number(matchTimer.elapsedMs) || 0;
  if (matchTimer.running && matchTimer.startedAtMs) {
    return base + Math.max(0, Date.now() - matchTimer.startedAtMs);
  }
  return base;
}

function formatTimerClock(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

function updateTimerDisplays() {
  const ms = getTimerElapsedMs();
  const formatted = formatTimerClock(ms);
  const minsRounded = Math.max(1, Math.round(ms / 60000));

  const liveEl = document.getElementById('live-timer-display');
  if (liveEl) liveEl.textContent = formatted;

  const applyBtn = document.getElementById('btn-apply-timer');
  if (applyBtn) applyBtn.textContent = `Aplicar (${minsRounded} min)`;

  const hdrBtn = document.getElementById('btn-header-timer');
  const hdrTxt = document.getElementById('header-timer-text');
  if (hdrBtn && hdrTxt) {
    hdrTxt.textContent = formatted;
    hdrBtn.classList.toggle('hidden', !matchTimer.running);
  }
}

function ensureTimerTick() {
  updateTimerDisplays();
  if (matchTimer.running && !timerIntervalId) {
    timerIntervalId = setInterval(updateTimerDisplays, 1000);
  } else if (!matchTimer.running && timerIntervalId) {
    clearInterval(timerIntervalId);
    timerIntervalId = null;
  }
}

function toggleMatchTimer() {
  if (matchTimer.running) {
    matchTimer.elapsedMs = getTimerElapsedMs();
    matchTimer.running = false;
    matchTimer.startedAtMs = null;
  } else {
    matchTimer.running = true;
    matchTimer.startedAtMs = Date.now();
    matchTimer.gameId = draft.gameId;
    uiState.timerOpen = true;
  }
  saveTimerLocal();
  ensureTimerTick();
  if (uiState.activeTab === 'log') renderLogTab();
}

function resetMatchTimer() {
  matchTimer = { running: false, startedAtMs: null, elapsedMs: 0, gameId: '' };
  saveTimerLocal();
  ensureTimerTick();
  if (uiState.activeTab === 'log') renderLogTab();
}

function applyMatchTimerToDuration() {
  const ms = getTimerElapsedMs();
  if (ms < 5000) {
    showToast('Inicia el cronómetro primero', 'neutral');
    return;
  }
  const mins = Math.max(1, Math.min(600, Math.round(ms / 60000)));
  draft.duration = mins;
  matchTimer = { running: false, startedAtMs: null, elapsedMs: 0, gameId: '' };
  uiState.timerOpen = false;
  saveDraftLocal();
  saveTimerLocal();
  ensureTimerTick();
  renderLogTab();
  showToast(`Duración fijada en ${mins} min`, 'success');
}

function rebuildFrequentPlayersFromHistory() {
  const counts = {};
  frequentPlayers.forEach((n) => {
    const clean = String(n || '').trim();
    if (clean) counts[clean] = (counts[clean] || 0);
  });
  matchHistory.forEach((m) => {
    (m.players || []).forEach((p) => {
      const clean = String(p.name || '').trim();
      if (clean) counts[clean] = (counts[clean] || 0) + 1;
    });
  });
  frequentPlayers = Object.keys(counts)
    .sort((a, b) => counts[b] - counts[a])
    .slice(0, 14);
  try { localStorage.setItem(KEYS.PLAYERS, JSON.stringify(frequentPlayers)); } catch (e) {}
}


// Utilidades base de nombres y conteo de jugadores (memoizado)
function normName(n) {
  return String(n || '').trim().toLowerCase();
}

function getAllPlayersWithCounts() {
  return memoizedCompute(`playersCount:${dataVersion}`, () => {
    const map = new Map();
    matchHistory.forEach((m) => {
      (m.players || []).forEach((p) => {
        const clean = String(p.name || '').trim();
        const key = clean.toLowerCase();
        if (!key) return;
        if (!map.has(key)) map.set(key, { key, name: clean, plays: 0, wins: 0 });
        const entry = map.get(key);
        entry.plays += 1;
        if (p.winner) entry.wins += 1;
      });
    });
    return Array.from(map.values()).sort((a, b) => (b.plays - a.plays) || (b.wins - a.wins) || a.name.localeCompare(b.name));
  });
}
