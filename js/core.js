// =========================================================================
// RECETARIO v1.0 — Módulo Core (Estado, Catálogo, Iconos, Perfiles y Persistencia)
// =========================================================================
const GOOGLE_SHEETS_API_URL = "PEGA_AQUI_TU_URL_EXEC";
const APP_VERSION = 'v1.0';
const DEFAULT_OWNER_KEY = 'sebas';
const DEFAULT_OWNER_NAME = 'Sebas';
const SHELF_HOME_KEY = 'all';

// =========================================================================
// 1. CLAVES DE ALMACENAMIENTO LOCAL
// =========================================================================
const KEYS = {
  THEME: 'recetario_theme_v1',
  SHEETS_URL: 'recetario_sheets_url_v1',
  SHEETS_PIN: 'recetario_sheets_pin_v1',
  RECIPES: 'recetario_recipes_v1',
  HISTORY: 'recetario_history_v1',
  DRAFT: 'recetario_draft_v1',
  DINERS: 'recetario_frequent_diners_v1',
  DELETED_RECIPES: 'recetario_deleted_recipes_v1',
  PENDING_DELETES: 'recetario_pending_deletes_v1',
  PENDING_PHOTOS: 'recetario_pending_photos_v1',
  TIMER: 'recetario_timer_v1',
  KITCHEN_TOOLS: 'recetario_kitchen_tools_v1',
  PROFILES: 'recetario_profiles_v1',
  CATALOG_META: 'recetario_catalog_meta_v1',
  SHELF_PROFILE: 'recetario_shelf_profile_v1',
};

// =========================================================================
// 2. TAXONOMÍA CULINARIA, PALETA Y RECETAS BASE DE EJEMPLO
// =========================================================================
const RECIPE_CATEGORIES = [
  'Desayunos', 'Comidas', 'Cenas', 'Postres', 'Snacks', 'Salsas', 'Bebidas'
];

const COOK_METHODS = [
  'Air fryer', 'Sartén', 'Horno', 'Olla', 'Sin fuego', 'Microondas', 'Plancha'
];

const DIFFICULTY_LEVELS = ['Fácil', 'Media', 'Elaborada'];

const PALETTE_CHOICES = [
  { color: '#C2412D', color2: '#7F2316', label: 'Terracota' },
  { color: '#D98A1C', color2: '#8F5609', label: 'Azafrán' },
  { color: '#3F6B43', color2: '#234226', label: 'Oliva' },
  { color: '#7C2D12', color2: '#431407', label: 'Espresso' },
  { color: '#9D174D', color2: '#500724', label: 'Frambuesa' },
  { color: '#B45309', color2: '#78350F', label: 'Miel' },
  { color: '#0F766E', color2: '#115E59', label: 'Romero' },
  { color: '#6D28D9', color2: '#4C1D95', label: 'Berenjena' },
  { color: '#1D4ED8', color2: '#1E3A8A', label: 'Arándano' },
  { color: '#475569', color2: '#1E293B', label: 'Hierro' },
];

const ICON_CHOICES = [
  'airfryer', 'pan', 'pot', 'oven', 'bowl', 'pasta', 'pizza', 'burger',
  'rice', 'fish', 'meat', 'salad', 'soup', 'cake', 'cookie', 'coffee',
  'bread', 'taco', 'egg', 'chili'
];

const DEFAULT_RECIPES = [
  {
    "id": "pizza_casera_masa",
    "name": "Pizza casera (y masa)",
    "category": "Cenas",
    "methods": [
      "Horno",
      "Air fryer"
    ],
    "color": "#C2412D",
    "color2": "#7F2316",
    "icon": "pizza",
    "prepMin": 20,
    "cookMin": 12,
    "defaultDuration": 32,
    "servings": 2,
    "difficulty": "Media",
    "tagline": "Masa crujiente por fuera y aireada en los bordes",
    "ingredients": [
      {
        "item": "Harina de fuerza (o todo uso)",
        "qty": 250,
        "unit": "g"
      },
      {
        "item": "Agua tibia",
        "qty": 155,
        "unit": "ml"
      },
      {
        "item": "Levadura seca de panadero (o 10 g fresca)",
        "qty": 4,
        "unit": "g"
      },
      {
        "item": "Aceite de oliva virgen extra",
        "qty": 1,
        "unit": "cda"
      },
      {
        "item": "Sal fina",
        "qty": 5,
        "unit": "g"
      },
      {
        "item": "Tomate triturado con orégano",
        "qty": 120,
        "unit": "g"
      },
      {
        "item": "Queso mozzarella rallado o fresco",
        "qty": 150,
        "unit": "g"
      },
      {
        "item": "Toppings al gusto (pepperoni, jamón, champiñones)",
        "qty": null,
        "unit": ""
      }
    ],
    "steps": [
      "Disuelve la levadura en el agua tibia y mezcla con la harina, el aceite y la sal hasta integrar.",
      "Amasa 8–10 min hasta obtener una bola lisa y elástica; deja levar tapada 1 h (o 24 h en nevera para más sabor).",
      "Divide en 2 bolas, estira con las manos sobre papel de horno dejando el borde un poco más grueso.",
      "Añade tomate, mozzarella y toppings; hornea al máximo (240–250 °C) 10–12 min hasta que el borde burbujee y dore."
    ],
    "notes": "Si precalientas la bandeja del horno dentro y deslizas la pizza encima con el papel, la base queda súper crujiente.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "salchipapa_barranquillera",
    "name": "Salchipapa barranquillera",
    "category": "Cenas",
    "methods": [
      "Air fryer",
      "Sartén"
    ],
    "color": "#D98A1C",
    "color2": "#8F5609",
    "icon": "chili",
    "prepMin": 15,
    "cookMin": 20,
    "defaultDuration": 35,
    "servings": 2,
    "difficulty": "Fácil",
    "tagline": "Papas crujientes, salchicha, lechuga, ripio, queso y salsas",
    "ingredients": [
      {
        "item": "Patatas para freír cortadas en bastones",
        "qty": 500,
        "unit": "g"
      },
      {
        "item": "Salchichas tipo ranchera o manguera en rodajas",
        "qty": 250,
        "unit": "g"
      },
      {
        "item": "Pechuga de pollo desmechada (opcional)",
        "qty": 150,
        "unit": "g"
      },
      {
        "item": "Lechuga iceberg cortada en juliana muy fina",
        "qty": 80,
        "unit": "g"
      },
      {
        "item": "Queso costeño o mozzarella rallado",
        "qty": 100,
        "unit": "g"
      },
      {
        "item": "Patatas paja (papita ripio) crujiente",
        "qty": 50,
        "unit": "g"
      },
      {
        "item": "Salsa tártara costeña y salsa de piña/rosada",
        "qty": 4,
        "unit": "cda"
      },
      {
        "item": "Aceite de oliva y sal",
        "qty": 1,
        "unit": "cda"
      }
    ],
    "steps": [
      "Seca bien las patatas, úntalas con aceite y sal, y cocínalas en air fryer a 200 °C unos 18–20 min agitando a mitad (o fríelas hasta dorar).",
      "Saltea las rodajas de salchicha (y el pollo desmechado si usas) en sartén bien caliente hasta que queden tostadas por los bordes.",
      "Monta en capas sobre una fuente: cama de patatas calientes, salchicha, pollo, lechuga finita y bastante queso rallado.",
      "Corona con abundante salsa tártara, salsa rosada o de piña y termina con lluvia generosa de papita ripio."
    ],
    "notes": "El truco barranquillero está en la lechuga bien fría cortada súper fina, el toque de salsa tártara con cilantro y no escatimar con la papita ripio.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "nocilla_casera_sin_aceite",
    "name": "Crema de avellana y cacao (Nocilla sin aceite)",
    "category": "Desayunos",
    "methods": [
      "Sin fuego",
      "Horno"
    ],
    "color": "#7C2D12",
    "color2": "#431407",
    "icon": "bowl",
    "prepMin": 15,
    "cookMin": 10,
    "defaultDuration": 25,
    "servings": 6,
    "difficulty": "Fácil",
    "tagline": "Cremosa, intensa y 100 % natural sin aceite añadido",
    "ingredients": [
      {
        "item": "Avellanas tostadas sin piel",
        "qty": 200,
        "unit": "g"
      },
      {
        "item": "Cacao puro desgrasado en polvo",
        "qty": 30,
        "unit": "g"
      },
      {
        "item": "Dátiles Medjool deshuesados (o 45 g azúcar/sirope)",
        "qty": 80,
        "unit": "g"
      },
      {
        "item": "Leche o bebida vegetal (ajustar textura)",
        "qty": 100,
        "unit": "ml"
      },
      {
        "item": "Esencia de vainilla",
        "qty": 1,
        "unit": "cdta"
      },
      {
        "item": "Pizca de sal fina",
        "qty": null,
        "unit": ""
      }
    ],
    "steps": [
      "Si las avellanas están crudas, tuéstalas 10 min a 180 °C (o 6 min en air fryer) y frótalas con un paño para quitar la piel.",
      "Tritura las avellanas templadas en procesador potente con pausas hasta que suelten su propio aceite natural y formen una crema fluida.",
      "Añade el cacao, los dátiles previamente remojados 5 min en agua caliente, la vainilla y la pizca de sal.",
      "Agrega la leche poco a poco mientras bates hasta lograr textura untable y guarda en tarro hermético en nevera."
    ],
    "notes": "Al enfriar en nevera espesa un poco más; si te gusta más fluida añade 1–2 cucharadas extra de leche. Dura 7–10 días refrigerada.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "arepas_caseras",
    "name": "Arepas caseras",
    "category": "Desayunos",
    "methods": [
      "Plancha",
      "Sartén",
      "Air fryer"
    ],
    "color": "#D98A1C",
    "color2": "#8F5609",
    "icon": "bread",
    "prepMin": 10,
    "cookMin": 14,
    "defaultDuration": 24,
    "servings": 2,
    "difficulty": "Fácil",
    "tagline": "Costra crujiente y centro suave con harina precocida",
    "ingredients": [
      {
        "item": "Harina de maíz precocida (tipo P.A.N.)",
        "qty": 160,
        "unit": "g"
      },
      {
        "item": "Agua tibia",
        "qty": 220,
        "unit": "ml"
      },
      {
        "item": "Sal fina",
        "qty": 0.5,
        "unit": "cdta"
      },
      {
        "item": "Mantequilla ablandada (opcional)",
        "qty": 15,
        "unit": "g"
      },
      {
        "item": "Queso rallado o en lonchas para masa/relleno",
        "qty": 80,
        "unit": "g"
      }
    ],
    "steps": [
      "Disuelve la sal en el agua tibia, vierte la harina poco a poco removiendo y amasa 2 min hasta que no queden grumos.",
      "Deja reposar la masa 5 min para que hidrate bien; si se agrieta al formar una bola, añade un chorrito mínimo de agua.",
      "Forma 4 discos de 1,5 cm de grosor (puedes mezclar queso y mantequilla en la masa o dejarla neutra para rellenar).",
      "Dora en plancha o sartén ligeramente engrasada 5–6 min por cada lado a fuego medio-bajo; termina 4 min en air fryer a 190 °C si quieres que se inflen."
    ],
    "notes": "Al darles golpecitos con los dedos deben sonar huecas por dentro. Ábrelas en caliente con cuchillo de sierra y ponles mantequilla y queso al instante.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "cinnamon_rolls",
    "name": "Cinnamon Rolls (Roles de canela)",
    "category": "Postres",
    "methods": [
      "Horno",
      "Air fryer"
    ],
    "color": "#B45309",
    "color2": "#78350F",
    "icon": "cookie",
    "prepMin": 30,
    "cookMin": 22,
    "defaultDuration": 52,
    "servings": 6,
    "difficulty": "Media",
    "tagline": "Esponjosos, bañados en canela y glaseado de queso crema",
    "ingredients": [
      {
        "item": "Harina de fuerza (o trigo todo uso)",
        "qty": 320,
        "unit": "g"
      },
      {
        "item": "Leche entera tibia",
        "qty": 140,
        "unit": "ml"
      },
      {
        "item": "Huevo M",
        "qty": 1,
        "unit": "ud"
      },
      {
        "item": "Mantequilla en pomada (masa + relleno)",
        "qty": 95,
        "unit": "g"
      },
      {
        "item": "Azúcar blanco (para la masa)",
        "qty": 40,
        "unit": "g"
      },
      {
        "item": "Levadura seca de panadero",
        "qty": 5,
        "unit": "g"
      },
      {
        "item": "Azúcar moreno (relleno)",
        "qty": 75,
        "unit": "g"
      },
      {
        "item": "Canela molida",
        "qty": 2,
        "unit": "cda"
      },
      {
        "item": "Queso crema + 50 g azúcar glas (glaseado)",
        "qty": 80,
        "unit": "g"
      }
    ],
    "steps": [
      "Mezcla leche tibia, levadura y 1 cda de azúcar; añade harina, huevo, resto del azúcar y 45 g de mantequilla. Amasa 8 min y deja levar 1 h tapado.",
      "Estira la masa en rectángulo, unta 50 g de mantequilla blanda y reparte el azúcar moreno mezclado con la canela.",
      "Enrolla apretado por el lado largo, corta 6–8 piezas (con hilo dental quedan perfectas) y deja reposar 30 min en molde engrasado.",
      "Hornea a 180 °C unos 20–22 min hasta dorar suavemente; bate el queso crema con el azúcar glas y unta sobre los roles aún tibios."
    ],
    "notes": "Truco viral: vierte 50 ml de nata líquida tibia por encima justo antes de meterlos al horno para que queden ultra jugosos estilo Cinnabon.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "tarta_de_la_abuela",
    "name": "Tarta de la abuela",
    "category": "Postres",
    "methods": [
      "Sin fuego",
      "Olla"
    ],
    "color": "#7C2D12",
    "color2": "#431407",
    "icon": "cake",
    "prepMin": 25,
    "cookMin": 10,
    "defaultDuration": 35,
    "servings": 6,
    "difficulty": "Fácil",
    "tagline": "Capas de galleta María, natillas cremosas y chocolate negro",
    "ingredients": [
      {
        "item": "Galletas María (unos 2 paquetes)",
        "qty": 300,
        "unit": "g"
      },
      {
        "item": "Leche entera (crema + remojar galletas)",
        "qty": 650,
        "unit": "ml"
      },
      {
        "item": "Chocolate negro 55–70 % para fundir",
        "qty": 200,
        "unit": "g"
      },
      {
        "item": "Nata para montar 35 % MG (cobertura)",
        "qty": 200,
        "unit": "ml"
      },
      {
        "item": "Yemas de huevo (o 1 sobre preparado flan/natillas)",
        "qty": 3,
        "unit": "ud"
      },
      {
        "item": "Azúcar",
        "qty": 70,
        "unit": "g"
      },
      {
        "item": "Maicena",
        "qty": 30,
        "unit": "g"
      },
      {
        "item": "Mantequilla",
        "qty": 20,
        "unit": "g"
      }
    ],
    "steps": [
      "Calienta 500 ml de leche con vainilla/canela; mezcla aparte las yemas, azúcar, maicena y un chorrito de leche fría, vuelca al cazo y cuece removiendo hasta espesar.",
      "Prepara el chocolate calentando la nata hasta casi hervir, apaga el fuego y funde el chocolate troceado con la mantequilla hasta tener una ganache brillante.",
      "Baña brevemente las galletas en el resto de leche (con un toque de cacao o café opcional) y forma una base en tu fuente.",
      "Alterna capas de galleta, crema de natillas y capa final generosa de chocolate; refrigera mínimo 6 horas (mejor de un día para otro)."
    ],
    "notes": "No remojes las galletas más de 2 segundos para que no se deshagan; en la nevera absorben la humedad exacta de la crema.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "pastel_tres_leches",
    "name": "Pastel Tres Leches clásico",
    "category": "Postres",
    "methods": [
      "Horno"
    ],
    "color": "#9D174D",
    "color2": "#500724",
    "icon": "cake",
    "prepMin": 20,
    "cookMin": 25,
    "defaultDuration": 45,
    "servings": 6,
    "difficulty": "Media",
    "tagline": "Bizcocho esponja empapado en tres leches con nata y canela",
    "ingredients": [
      {
        "item": "Huevos L",
        "qty": 4,
        "unit": "ud"
      },
      {
        "item": "Azúcar blanco",
        "qty": 120,
        "unit": "g"
      },
      {
        "item": "Harina de trigo tamizada",
        "qty": 120,
        "unit": "g"
      },
      {
        "item": "Levadura química",
        "qty": 1,
        "unit": "cdta"
      },
      {
        "item": "Leche condensada",
        "qty": 200,
        "unit": "g"
      },
      {
        "item": "Leche evaporada",
        "qty": 200,
        "unit": "ml"
      },
      {
        "item": "Leche entera (o nata líquida)",
        "qty": 150,
        "unit": "ml"
      },
      {
        "item": "Nata para montar fría + 2 cdas azúcar (cobertura)",
        "qty": 250,
        "unit": "ml"
      },
      {
        "item": "Canela molida y vainilla",
        "qty": null,
        "unit": ""
      }
    ],
    "steps": [
      "Bate los huevos con el azúcar y vainilla 6–8 min hasta blanquear y triplicar volumen; integra la harina con levadura en movimientos envolventes.",
      "Hornea en fuente rectangular engrasada a 175 °C durante 22–25 min hasta que al pinchar salga limpio.",
      "Mezcla la leche condensada, evaporada y entera; pincha todo el bizcocho tibio con un tenedor y vierte la mezcla despacio para que empape uniforme.",
      "Refrigera al menos 4 horas, cubre con nata montada bien firme y espolvorea canela por encima."
    ],
    "notes": "Cuanto más aire montes en los huevos, mejor absorbe las tres leches sin apelmazarse. Fresquito al día siguiente está aún mejor.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "burritos_texmex",
    "name": "Burritos rellenos Tex-Mex",
    "category": "Cenas",
    "methods": [
      "Sartén",
      "Plancha"
    ],
    "color": "#C2412D",
    "color2": "#7F2316",
    "icon": "taco",
    "prepMin": 15,
    "cookMin": 15,
    "defaultDuration": 30,
    "servings": 2,
    "difficulty": "Fácil",
    "tagline": "Tortilla tostada con carne o pollo, arroz, frijoles, queso y aguacate",
    "ingredients": [
      {
        "item": "Tortillas de trigo grandes (tamaño burrito)",
        "qty": 2,
        "unit": "ud"
      },
      {
        "item": "Carne picada de ternera o pollo en tiras",
        "qty": 300,
        "unit": "g"
      },
      {
        "item": "Arroz cocido",
        "qty": 120,
        "unit": "g"
      },
      {
        "item": "Frijoles negros cocidos y escurridos",
        "qty": 120,
        "unit": "g"
      },
      {
        "item": "Queso cheddar o mozzarella rallado",
        "qty": 80,
        "unit": "g"
      },
      {
        "item": "Aguacate maduro o guacamole",
        "qty": 1,
        "unit": "ud"
      },
      {
        "item": "Comino, pimentón ahumado, ajo en polvo y sal",
        "qty": 1,
        "unit": "cda"
      },
      {
        "item": "Tomate picado y zumo de lima",
        "qty": null,
        "unit": ""
      }
    ],
    "steps": [
      "Dora la carne o el pollo a fuego fuerte con las especias tex-mex y un chorrito de tomate o agua para que quede jugoso.",
      "Calienta las tortillas 15 segundos para que no se rompan al doblar; coloca en el centro el queso, arroz, frijoles, carne y aguacate.",
      "Dobla primero los laterales hacia adentro y enrolla firme desde abajo cerrando bien el paquete.",
      "Sella el burrito en sartén o plancha seca 2 min por cada lado empezando por el pliegue hasta que quede dorado y el queso fundido."
    ],
    "notes": "No sobrecargues los bordes de la tortilla o costará cerrarlo; sellarlo en la sartén hace que quede crujiente como de taquería.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "desgranado_barranquillero",
    "name": "Desgranado (Mazorcada) barranquillero",
    "category": "Cenas",
    "methods": [
      "Sartén",
      "Air fryer"
    ],
    "color": "#D98A1C",
    "color2": "#8F5609",
    "icon": "bowl",
    "prepMin": 15,
    "cookMin": 15,
    "defaultDuration": 30,
    "servings": 2,
    "difficulty": "Fácil",
    "tagline": "Maíz dulce salteado, pollo, butifarra/chorizo, queso fundido y ripio",
    "ingredients": [
      {
        "item": "Maíz dulce desgranado y escurrido",
        "qty": 300,
        "unit": "g"
      },
      {
        "item": "Pechuga de pollo en cubos pequeños",
        "qty": 250,
        "unit": "g"
      },
      {
        "item": "Chorizo, butifarra o salchicha troceada",
        "qty": 150,
        "unit": "g"
      },
      {
        "item": "Queso mozzarella y/o queso costeño rallado",
        "qty": 120,
        "unit": "g"
      },
      {
        "item": "Lechuga iceberg en juliana fina",
        "qty": 60,
        "unit": "g"
      },
      {
        "item": "Patatas paja (papita ripio)",
        "qty": 60,
        "unit": "g"
      },
      {
        "item": "Mantequilla con ajo y perejil",
        "qty": 15,
        "unit": "g"
      },
      {
        "item": "Salsa tártara costeña y salsa de piña/rosada",
        "qty": 4,
        "unit": "cda"
      }
    ],
    "steps": [
      "Saltea el pollo sazonado con ajo, comino y sal en sartén caliente; añade el chorizo o salchicha hasta dorar bien.",
      "En la misma sartén añade la mantequilla y saltea el maíz dulce 3–4 min hasta que tome color dorado en algunos granos.",
      "Mezcla el maíz con las carnes, añade queso encima y tapa 1 min (o gratina 3 min en air fryer) para que funda.",
      "Sirve en plato hondo con lechuga fresca, salsas generosas y bastante papita ripio por encima."
    ],
    "notes": "Si tienes bacon crujiente en trocitos, añádelo al final junto al queso: le da un toque ahumado brutal.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "smash_burgers",
    "name": "Smash Burgers con salsa secreta",
    "category": "Cenas",
    "methods": [
      "Plancha",
      "Sartén"
    ],
    "color": "#7C2D12",
    "color2": "#431407",
    "icon": "burger",
    "prepMin": 10,
    "cookMin": 8,
    "defaultDuration": 18,
    "servings": 2,
    "difficulty": "Fácil",
    "tagline": "Bordes crujientes caramelizados, doble cheddar y pan brioche",
    "ingredients": [
      {
        "item": "Carne picada de ternera (20 % grasa)",
        "qty": 320,
        "unit": "g"
      },
      {
        "item": "Pan brioche de hamburguesa",
        "qty": 2,
        "unit": "ud"
      },
      {
        "item": "Lonchas de queso cheddar",
        "qty": 4,
        "unit": "ud"
      },
      {
        "item": "Cebolla cortada muy fina (opcional)",
        "qty": 0.5,
        "unit": "ud"
      },
      {
        "item": "Pepinillos picados",
        "qty": 4,
        "unit": "ud"
      },
      {
        "item": "Mayonesa + 1 cda ketchup + 1 cdta mostaza (salsa)",
        "qty": 3,
        "unit": "cda"
      },
      {
        "item": "Mantequilla para tostar el pan, sal y pimienta",
        "qty": 15,
        "unit": "g"
      }
    ],
    "steps": [
      "Mezcla mayonesa, ketchup, mostaza, pepinillo picado y una pizca de ajo en polvo; tuesta los panes con mantequilla en sartén.",
      "Forma 4 bolas de carne de 80 g sin apretar demasiado.",
      "Pon la sartén o plancha a fuego muy fuerte sin aceite, coloca 2 bolas, salpimienta y aplástalas bien finas durante 10 segundos con espátula firme.",
      "Cuando los bordes estén bien dorados y crujientes (90 seg), da la vuelta, pon cheddar encima y cocina 45 seg más. Monta doble en el pan con la salsa."
    ],
    "notes": "Usa papel de horno entre la espátula y la carne al aplastar para que no se pegue y salga súper fina.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "patacones_hogao",
    "name": "Patacones crujientes con hogao y guacamole",
    "category": "Snacks",
    "methods": [
      "Air fryer",
      "Sartén"
    ],
    "color": "#3F6B43",
    "color2": "#234226",
    "icon": "chili",
    "prepMin": 15,
    "cookMin": 18,
    "defaultDuration": 33,
    "servings": 2,
    "difficulty": "Fácil",
    "tagline": "Plátano macho verde aplastado y dorado con sofrito colombiano",
    "ingredients": [
      {
        "item": "Plátano macho verde",
        "qty": 2,
        "unit": "ud"
      },
      {
        "item": "Tomate maduro rallado o muy picado (hogao)",
        "qty": 2,
        "unit": "ud"
      },
      {
        "item": "Cebolleta o cebolla larga picada",
        "qty": 2,
        "unit": "ud"
      },
      {
        "item": "Diente de ajo picado y comino",
        "qty": 1,
        "unit": "ud"
      },
      {
        "item": "Aguacate maduro con lima y sal",
        "qty": 1,
        "unit": "ud"
      },
      {
        "item": "Aceite para pincelar/freír y sal gruesa",
        "qty": 2,
        "unit": "cda"
      }
    ],
    "steps": [
      "Pela los plátanos verdes y córtalos en cilindros de 3 cm. Cocínalos en aceite medio 6 min (o en air fryer 10 min a 180 °C pincelados con aceite) hasta ablandar.",
      "Aplasta cada trozo aún caliente entre dos tablas o con una pataconera hasta dejar discos finos.",
      "Pásalos brevemente por agua con sal y ajo y vuelve a freír 3 min (o air fryer 7 min a 200 °C) hasta que queden súper crujientes.",
      "Mientras, sofríe la cebolleta, ajo, tomate, sal y comino 8 min a fuego lento para el hogao; sirve los patacones con hogao y guacamole."
    ],
    "notes": "El remojo relámpago en agua con ajo y sal antes de la segunda cocción evita que queden secos y dispara el sabor.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "tacos_pollo_chipotle",
    "name": "Tacos de pollo al chipotle y queso",
    "category": "Cenas",
    "methods": [
      "Sartén",
      "Olla"
    ],
    "color": "#C2412D",
    "color2": "#7F2316",
    "icon": "taco",
    "prepMin": 10,
    "cookMin": 18,
    "defaultDuration": 28,
    "servings": 2,
    "difficulty": "Fácil",
    "tagline": "Pollo desmechado ahumado en salsa cremosa y tortillas doradas",
    "ingredients": [
      {
        "item": "Pechuga o contramuslo de pollo",
        "qty": 350,
        "unit": "g"
      },
      {
        "item": "Tortillas pequeñas de maíz o trigo",
        "qty": 6,
        "unit": "ud"
      },
      {
        "item": "Tomate triturado",
        "qty": 150,
        "unit": "g"
      },
      {
        "item": "Salsa chipotle o pimentón ahumado picante",
        "qty": 1,
        "unit": "cda"
      },
      {
        "item": "Queso rallado para fundir",
        "qty": 80,
        "unit": "g"
      },
      {
        "item": "Cebolla morada, cilantro y lima",
        "qty": null,
        "unit": ""
      }
    ],
    "steps": [
      "Cocina el pollo con sal, ajo y un poco de agua 12 min y desméchalo con dos tenedores.",
      "Sofríe el tomate con el chipotle (o pimentón ahumado), comino y el pollo desmechado 5 min hasta que quede jugoso.",
      "Calienta las tortillas en sartén, pon queso y pollo en cada una y dóblalas ligeramente si quieres efecto quesataco crujiente.",
      "Sirve con cebolla morada picada, cilantro fresco y un buen chorro de lima."
    ],
    "notes": "Si no tienes chipotle en lata, mezcla pimentón ahumado de la Vera con una pizca de cayena y 1 cda de salsa barbacoa.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "fajitas_pollo_pimientos",
    "name": "Fajitas de pollo y pimientos",
    "category": "Cenas",
    "methods": [
      "Sartén"
    ],
    "color": "#B45309",
    "color2": "#78350F",
    "icon": "pan",
    "prepMin": 10,
    "cookMin": 12,
    "defaultDuration": 22,
    "servings": 2,
    "difficulty": "Fácil",
    "tagline": "Cena rápida en una sola sartén llena de color y especias",
    "ingredients": [
      {
        "item": "Pechuga de pollo en tiras",
        "qty": 320,
        "unit": "g"
      },
      {
        "item": "Pimiento rojo y pimiento verde en tiras",
        "qty": 2,
        "unit": "ud"
      },
      {
        "item": "Cebolla en juliana",
        "qty": 1,
        "unit": "ud"
      },
      {
        "item": "Tortillas de trigo medianas",
        "qty": 4,
        "unit": "ud"
      },
      {
        "item": "Sazonador fajitas (comino, pimentón, ajo, orégano)",
        "qty": 2,
        "unit": "cdta"
      },
      {
        "item": "Aceite de oliva, sal y lima",
        "qty": 2,
        "unit": "cda"
      }
    ],
    "steps": [
      "Mezcla las tiras de pollo con 1 cda de aceite y las especias.",
      "Saltea los pimientos y la cebolla a fuego vivo 5 min para que queden al dente y ligeramente tostados; retira.",
      "Dora el pollo en la misma sartén 5–6 min, devuelve las verduras y mezcla 1 min con un chorrito de lima.",
      "Sirve directo en la mesa con las tortillas calientes y queso o yogur natural/crema agria."
    ],
    "notes": "Cocinar verduras y pollo por separado evita que suelten agua y logra ese toque salteado de plancha.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "lasana_bolonesa",
    "name": "Lasaña boloñesa gratinada",
    "category": "Comidas",
    "methods": [
      "Horno",
      "Sartén"
    ],
    "color": "#C2412D",
    "color2": "#7F2316",
    "icon": "oven",
    "prepMin": 25,
    "cookMin": 30,
    "defaultDuration": 55,
    "servings": 4,
    "difficulty": "Media",
    "tagline": "Capas de ragú casero, bechamel suave y costra de queso dorado",
    "ingredients": [
      {
        "item": "Placas de lasaña precocidas",
        "qty": 12,
        "unit": "ud"
      },
      {
        "item": "Carne picada mixta (ternera y cerdo)",
        "qty": 450,
        "unit": "g"
      },
      {
        "item": "Tomate frito o triturado",
        "qty": 400,
        "unit": "g"
      },
      {
        "item": "Cebolla y zanahoria picadas finas",
        "qty": 1,
        "unit": "ud"
      },
      {
        "item": "Leche entera (para bechamel)",
        "qty": 500,
        "unit": "ml"
      },
      {
        "item": "Mantequilla + 40 g harina (bechamel)",
        "qty": 40,
        "unit": "g"
      },
      {
        "item": "Queso rallado para gratinar y parmesano",
        "qty": 140,
        "unit": "g"
      },
      {
        "item": "Nuez moscada, orégano, sal y pimienta",
        "qty": null,
        "unit": ""
      }
    ],
    "steps": [
      "Sofríe cebolla y zanahoria 6 min, añade la carne picada, dora bien y agrega el tomate con orégano; cocina 15 min a fuego medio.",
      "Para la bechamel, funde la mantequilla, tuesta la harina 1 min y añade la leche caliente poco a poco sin dejar de batir con nuez moscada y sal.",
      "Monta en fuente: base de bechamel, placas, boloñesa, bechamel y repite 3 capas; cubre con bechamel y queso abundante.",
      "Hornea a 190 °C unos 25–30 min y gratina los últimos 4 min hasta dorar la superficie; deja reposar 10 min antes de cortar."
    ],
    "notes": "Dejarla reposar 10 min fuera del horno hace que las porciones salgan enteras sin desmoronarse.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "pasta_carbonara_real",
    "name": "Pasta carbonara italiana auténtica",
    "category": "Comidas",
    "methods": [
      "Olla",
      "Sartén"
    ],
    "color": "#D98A1C",
    "color2": "#8F5609",
    "icon": "pasta",
    "prepMin": 10,
    "cookMin": 12,
    "defaultDuration": 22,
    "servings": 2,
    "difficulty": "Media",
    "tagline": "Sin nata: crema sedosa de yemas, pecorino/parmesano y pimienta",
    "ingredients": [
      {
        "item": "Espaguetis o rigatoni",
        "qty": 200,
        "unit": "g"
      },
      {
        "item": "Guanciale o panceta curada en tiras",
        "qty": 100,
        "unit": "g"
      },
      {
        "item": "Yemas de huevo + 1 huevo entero",
        "qty": 2,
        "unit": "ud"
      },
      {
        "item": "Queso pecorino o parmesano rallado fino",
        "qty": 60,
        "unit": "g"
      },
      {
        "item": "Pimienta negra recién molida abundante",
        "qty": 1,
        "unit": "cdta"
      }
    ],
    "steps": [
      "Cuece la pasta en agua con menos sal de lo habitual y reserva una taza del agua de cocción.",
      "Dora el guanciale o panceta en sartén fría a fuego medio hasta que quede crujiente y suelte su grasa.",
      "En un bol bate las yemas, el huevo, el queso rallado y mucha pimienta negra hasta hacer una pasta espesa.",
      "Apaga el fuego de la sartén, vuelca la pasta escurrida, añade la mezcla de huevo y un chorrito de agua de cocción removiendo enérgicamente hasta emulsionar sin cuajar."
    ],
    "notes": "Clave total: mezcla siempre con el fuego apagado; el calor residual de la pasta y el agua con almidón crean la crema perfecta.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "arroz_frito_chaufa",
    "name": "Arroz frito estilo chaufa / chino",
    "category": "Comidas",
    "methods": [
      "Sartén"
    ],
    "color": "#B45309",
    "color2": "#78350F",
    "icon": "rice",
    "prepMin": 10,
    "cookMin": 12,
    "defaultDuration": 22,
    "servings": 2,
    "difficulty": "Fácil",
    "tagline": "Arroz salteado a fuego fuerte con pollo, huevo, soja y cebolleta",
    "ingredients": [
      {
        "item": "Arroz blanco cocido y frío (mejor del día anterior)",
        "qty": 300,
        "unit": "g"
      },
      {
        "item": "Pechuga de pollo o langostinos en trocitos",
        "qty": 200,
        "unit": "g"
      },
      {
        "item": "Huevos M",
        "qty": 2,
        "unit": "ud"
      },
      {
        "item": "Salsa de soja",
        "qty": 3,
        "unit": "cda"
      },
      {
        "item": "Cebolleta china o verde picada",
        "qty": 2,
        "unit": "ud"
      },
      {
        "item": "Ajo y jengibre rallado",
        "qty": 1,
        "unit": "cdta"
      },
      {
        "item": "Aceite de sésamo o girasol",
        "qty": 2,
        "unit": "cda"
      }
    ],
    "steps": [
      "Haz una tortilla revuelta rápida con los huevos en la sartén, trocéala y resérvala.",
      "Dora el pollo a fuego muy alto con el ajo y jengibre 4 min.",
      "Añade el arroz frío bien suelto y saltea 3–4 min sin parar para que tome sabor tostado.",
      "Vierte la salsa de soja por los bordes de la sartén, incorpora el huevo y la cebolleta verde y sirve al momento."
    ],
    "notes": "Usar arroz frío de la nevera es el secreto para que quede suelto y no se apelmace.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "alitas_bbq_airfryer",
    "name": "Alitas BBQ miel y ajo en air fryer",
    "category": "Snacks",
    "methods": [
      "Air fryer",
      "Horno"
    ],
    "color": "#C2412D",
    "color2": "#7F2316",
    "icon": "airfryer",
    "prepMin": 10,
    "cookMin": 22,
    "defaultDuration": 32,
    "servings": 2,
    "difficulty": "Fácil",
    "tagline": "Piel súper crujiente glaseada en salsa barbacoa y miel",
    "ingredients": [
      {
        "item": "Alitas de pollo partidas",
        "qty": 600,
        "unit": "g"
      },
      {
        "item": "Levadura química o maicena (para crujiente)",
        "qty": 1,
        "unit": "cda"
      },
      {
        "item": "Pimentón ahumado, ajo en polvo, sal y pimienta",
        "qty": 2,
        "unit": "cdta"
      },
      {
        "item": "Salsa barbacoa",
        "qty": 3,
        "unit": "cda"
      },
      {
        "item": "Miel",
        "qty": 1,
        "unit": "cda"
      }
    ],
    "steps": [
      "Seca muy bien las alitas con papel de cocina y mézclalas con la maicena, especias y sal.",
      "Colócalas en una sola capa en la air fryer a 190 °C durante 18 min, dándoles la vuelta a mitad de tiempo.",
      "Mezcla la salsa barbacoa con la miel, pincela las alitas por ambos lados y dale 4 min finales a 200 °C para caramelizar."
    ],
    "notes": "Secar la piel antes de sazonar es lo que consigue que queden crujientes como fritas sin apenas aceite.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "salmon_miel_soja",
    "name": "Salmón glaseado con miel y soja",
    "category": "Comidas",
    "methods": [
      "Air fryer",
      "Sartén"
    ],
    "color": "#0F766E",
    "color2": "#115E59",
    "icon": "fish",
    "prepMin": 5,
    "cookMin": 10,
    "defaultDuration": 15,
    "servings": 2,
    "difficulty": "Fácil",
    "tagline": "Caramelizado por fuera y jugoso en 10 min de air fryer",
    "ingredients": [
      {
        "item": "Lomos de salmón fresco",
        "qty": 2,
        "unit": "ud"
      },
      {
        "item": "Salsa de soja",
        "qty": 2,
        "unit": "cda"
      },
      {
        "item": "Miel",
        "qty": 1.5,
        "unit": "cda"
      },
      {
        "item": "Diente de ajo rallado y pizca de jengibre",
        "qty": 1,
        "unit": "ud"
      },
      {
        "item": "Zumo de medio limón y semillas de sésamo",
        "qty": null,
        "unit": ""
      }
    ],
    "steps": [
      "Mezcla la soja, la miel, el ajo y el limón en un cuenco.",
      "Pincela generosamente los lomos de salmón y deja reposar 5 min si tienes tiempo.",
      "Cocina en air fryer a 190 °C durante 9–10 min (o a la plancha 3–4 min por lado) bañando con el resto de glaseado a mitad.",
      "Termina con sésamo tostado y acompaña con arroz blanco o patatas."
    ],
    "notes": "No lo pases de 10 min en air fryer para que el centro quede tierno y se deshaga en lascas.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "brownie_fudgy",
    "name": "Brownie de chocolate súper fudgy",
    "category": "Postres",
    "methods": [
      "Horno",
      "Air fryer"
    ],
    "color": "#7C2D12",
    "color2": "#431407",
    "icon": "cookie",
    "prepMin": 15,
    "cookMin": 22,
    "defaultDuration": 37,
    "servings": 6,
    "difficulty": "Fácil",
    "tagline": "Costra brillante craquelada e interior denso y fundente",
    "ingredients": [
      {
        "item": "Chocolate negro 70 % troceado",
        "qty": 180,
        "unit": "g"
      },
      {
        "item": "Mantequilla sin sal",
        "qty": 110,
        "unit": "g"
      },
      {
        "item": "Azúcar (mitad blanco, mitad moreno)",
        "qty": 160,
        "unit": "g"
      },
      {
        "item": "Huevos M",
        "qty": 3,
        "unit": "ud"
      },
      {
        "item": "Harina de trigo",
        "qty": 65,
        "unit": "g"
      },
      {
        "item": "Cacao puro en polvo",
        "qty": 25,
        "unit": "g"
      },
      {
        "item": "Pizca de sal y nueces o chips (opcional)",
        "qty": null,
        "unit": ""
      }
    ],
    "steps": [
      "Funde el chocolate con la mantequilla al baño María o en microondas en tandas de 30 seg y deja templar.",
      "Bate los huevos con el azúcar 3 min hasta que espumen bien (esto crea la costra crujiente brillante).",
      "Incorpora el chocolate fundido y luego tamiza encima harina, cacao y sal mezclando suavemente sin sobrebatir.",
      "Hornea en molde cuadrado forrado a 175 °C unos 20–22 min; el palillo debe salir con migas húmedas. Enfría antes de cortar."
    ],
    "notes": "Sírvelo ligeramente tibio con una bola de helado de vainilla: combinación imbatible.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "cookies_ny_chocolate",
    "name": "Cookies estilo Nueva York",
    "category": "Postres",
    "methods": [
      "Horno",
      "Air fryer"
    ],
    "color": "#B45309",
    "color2": "#78350F",
    "icon": "cookie",
    "prepMin": 15,
    "cookMin": 11,
    "defaultDuration": 26,
    "servings": 6,
    "difficulty": "Fácil",
    "tagline": "Gorditas, crujientes por fuera y corazón blando con chispas",
    "ingredients": [
      {
        "item": "Mantequilla fría en dados",
        "qty": 115,
        "unit": "g"
      },
      {
        "item": "Azúcar moreno",
        "qty": 95,
        "unit": "g"
      },
      {
        "item": "Azúcar blanco",
        "qty": 45,
        "unit": "g"
      },
      {
        "item": "Huevo M",
        "qty": 1,
        "unit": "ud"
      },
      {
        "item": "Harina de trigo",
        "qty": 225,
        "unit": "g"
      },
      {
        "item": "Maicena + 0.5 cdta bicarbonato + pizca sal",
        "qty": 1,
        "unit": "cda"
      },
      {
        "item": "Chocolate negro o con leche en trozos gruesos",
        "qty": 160,
        "unit": "g"
      }
    ],
    "steps": [
      "Bate la mantequilla fría con los azúcares hasta integrar, añade el huevo y vainilla.",
      "Incorpora harina, maicena, bicarbonato, sal y el chocolate troceado sin amasar en exceso.",
      "Forma 6 bolas grandes y altas (sin aplastar) y mételas 20 min al congelador para que no se desparramen.",
      "Hornea separadas a 190 °C durante 10–11 min (en air fryer 8–9 min a 175 °C) hasta dorar los bordes; deja reposar 10 min en la bandeja."
    ],
    "notes": "Al sacarlas parecen algo crudas en el centro: es justo el punto exacto para que al enfriar queden blanditas por dentro.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "tiramisu_clasico",
    "name": "Tiramisú clásico italiano",
    "category": "Postres",
    "methods": [
      "Sin fuego"
    ],
    "color": "#7C2D12",
    "color2": "#431407",
    "icon": "cake",
    "prepMin": 20,
    "cookMin": 0,
    "defaultDuration": 20,
    "servings": 6,
    "difficulty": "Fácil",
    "tagline": "Mascarpone sedoso, bizcochos al café y lluvia de cacao puro",
    "ingredients": [
      {
        "item": "Queso mascarpone frío",
        "qty": 250,
        "unit": "g"
      },
      {
        "item": "Nata para montar 35 % MG muy fría (o claras montadas)",
        "qty": 200,
        "unit": "ml"
      },
      {
        "item": "Yemas de huevo pasteurizadas o frescas",
        "qty": 3,
        "unit": "ud"
      },
      {
        "item": "Azúcar",
        "qty": 70,
        "unit": "g"
      },
      {
        "item": "Bizcochos de soletilla (savoiardi)",
        "qty": 200,
        "unit": "g"
      },
      {
        "item": "Café espresso fuerte frío",
        "qty": 200,
        "unit": "ml"
      },
      {
        "item": "Cacao puro en polvo para espolvorear",
        "qty": 2,
        "unit": "cda"
      }
    ],
    "steps": [
      "Bate las yemas con el azúcar hasta que estén pálidas y cremosas; añade el mascarpone poco a poco integrando suavemente.",
      "Monta la nata bien fría e incorpórala a la crema de mascarpone con movimientos envolventes.",
      "Moja rápidamente cada soletilla en el café frío (1 segundo por lado) y forma la primera capa en la fuente.",
      "Cubre con mitad de crema, repite otra capa de bizcochos y crema, refrigera mínimo 6 horas y espolvorea cacao justo antes de servir."
    ],
    "notes": "Espolvorea el cacao puro al momento de servir para que no se humedezca en la nevera.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "crepes_caseros",
    "name": "Crepes finos en sartén",
    "category": "Desayunos",
    "methods": [
      "Sartén"
    ],
    "color": "#D98A1C",
    "color2": "#8F5609",
    "icon": "egg",
    "prepMin": 5,
    "cookMin": 12,
    "defaultDuration": 17,
    "servings": 2,
    "difficulty": "Fácil",
    "tagline": "Perfectos con tu Nocilla casera, plátano o versión salada",
    "ingredients": [
      {
        "item": "Harina de trigo",
        "qty": 125,
        "unit": "g"
      },
      {
        "item": "Leche",
        "qty": 250,
        "unit": "ml"
      },
      {
        "item": "Huevos M",
        "qty": 2,
        "unit": "ud"
      },
      {
        "item": "Mantequilla fundida",
        "qty": 20,
        "unit": "g"
      },
      {
        "item": "Azúcar (omitir si son salados) y pizca de sal",
        "qty": 1,
        "unit": "cda"
      }
    ],
    "steps": [
      "Bate todos los ingredientes hasta lograr una masa líquida sin grumos y deja reposar 10 min.",
      "Calienta una sartén antiadherente a fuego medio con una gota de mantequilla y vierte un cucharón fino girando la sartén.",
      "Cocina 1 min hasta despegar los bordes, da la vuelta 30 seg y rellena al gusto (Nocilla casera + fruta o jamón y queso)."
    ],
    "notes": "La primera crepe siempre es la de prueba para calibrar la temperatura; a partir de la segunda salen perfectas.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "french_toast",
    "name": "Tostadas francesas caramelizadas",
    "category": "Desayunos",
    "methods": [
      "Sartén"
    ],
    "color": "#B45309",
    "color2": "#78350F",
    "icon": "bread",
    "prepMin": 5,
    "cookMin": 10,
    "defaultDuration": 15,
    "servings": 2,
    "difficulty": "Fácil",
    "tagline": "Pan brioche empapado en leche, canela y vainilla a la mantequilla",
    "ingredients": [
      {
        "item": "Rebanadas gruesas de pan brioche",
        "qty": 4,
        "unit": "ud"
      },
      {
        "item": "Huevos M",
        "qty": 2,
        "unit": "ud"
      },
      {
        "item": "Leche entera",
        "qty": 120,
        "unit": "ml"
      },
      {
        "item": "Azúcar moreno + 1 cdta canela",
        "qty": 1,
        "unit": "cda"
      },
      {
        "item": "Mantequilla para dorar y esencia de vainilla",
        "qty": 20,
        "unit": "g"
      }
    ],
    "steps": [
      "Bate los huevos con la leche, el azúcar, la canela y la vainilla en un plato hondo.",
      "Empapa cada rebanada de brioche 10–15 segundos por lado sin que llegue a romperse.",
      "Dora en sartén a fuego medio-bajo con mantequilla 2–3 min por lado hasta caramelizar y sirve con fruta, sirope o crema de avellanas."
    ],
    "notes": "Si el pan brioche es del día anterior absorbe la mezcla mucho mejor sin deshacerse.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "salsas_costenas_combo",
    "name": "Salsa tártara costeña + salsa rosada",
    "category": "Salsas",
    "methods": [
      "Sin fuego"
    ],
    "color": "#3F6B43",
    "color2": "#234226",
    "icon": "bowl",
    "prepMin": 8,
    "cookMin": 0,
    "defaultDuration": 8,
    "servings": 4,
    "difficulty": "Fácil",
    "tagline": "El dúo imprescindible para salchipapas, desgranados y burgers",
    "ingredients": [
      {
        "item": "Mayonesa (dividida para ambas salsas)",
        "qty": 180,
        "unit": "g"
      },
      {
        "item": "Cilantro fresco picado muy fino (tártara)",
        "qty": 2,
        "unit": "cda"
      },
      {
        "item": "Cebolla blanca o cebolleta muy picada (tártara)",
        "qty": 2,
        "unit": "cda"
      },
      {
        "item": "Diente de ajo pequeño triturado (tártara)",
        "qty": 0.5,
        "unit": "ud"
      },
      {
        "item": "Zumo de medio limón y pizca de azúcar (tártara)",
        "qty": null,
        "unit": ""
      },
      {
        "item": "Ketchup (para la salsa rosada)",
        "qty": 3,
        "unit": "cda"
      },
      {
        "item": "Unas gotas de salsa inglesa y limón (rosada)",
        "qty": null,
        "unit": ""
      }
    ],
    "steps": [
      "Para la tártara costeña, mezcla 100 g de mayonesa con cilantro, cebolla picadísima, ajo, limón, pizca de sal y azúcar (puedes licuarla si la prefieres verde y lisa).",
      "Para la salsa rosada, mezcla los 80 g restantes de mayonesa con el ketchup, unas gotas de limón y salsa inglesa.",
      "Refrigera 15 min en biberones o botes antes de servir para que se integren los sabores."
    ],
    "notes": "Licuar la tártara con un chorrito de leche la deja exacta a la de puesto callejero barranquillero.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "guacamole_casero",
    "name": "Guacamole casero perfecto",
    "category": "Salsas",
    "methods": [
      "Sin fuego"
    ],
    "color": "#3F6B43",
    "color2": "#234226",
    "icon": "salad",
    "prepMin": 8,
    "cookMin": 0,
    "defaultDuration": 8,
    "servings": 4,
    "difficulty": "Fácil",
    "tagline": "Fresco, cremoso con trocitos y toque de lima y cilantro",
    "ingredients": [
      {
        "item": "Aguacates maduros",
        "qty": 2,
        "unit": "ud"
      },
      {
        "item": "Tomate maduro en cubitos sin semillas",
        "qty": 1,
        "unit": "ud"
      },
      {
        "item": "Cebolla morada picada fina",
        "qty": 0.25,
        "unit": "ud"
      },
      {
        "item": "Cilantro fresco picado",
        "qty": 2,
        "unit": "cda"
      },
      {
        "item": "Zumo de lima (o limón)",
        "qty": 1,
        "unit": "ud"
      },
      {
        "item": "Sal y jalapeño/picante al gusto",
        "qty": null,
        "unit": ""
      }
    ],
    "steps": [
      "Machaca la pulpa del aguacate con tenedor dejando algunos trocitos para que tenga textura.",
      "Añade inmediatamente el zumo de lima y sal para evitar que se oxide.",
      "Integra el tomate, la cebolla morada, el cilantro y picante opcional; sirve con nachos, patacones o burritos."
    ],
    "notes": "Si sobra, cúbrelo con film transparente tocando directamente la superficie del guacamole para que no se oscurezca.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "limonada_de_coco",
    "name": "Limonada de coco cremosa",
    "category": "Bebidas",
    "methods": [
      "Sin fuego"
    ],
    "color": "#0F766E",
    "color2": "#115E59",
    "icon": "coffee",
    "prepMin": 5,
    "cookMin": 0,
    "defaultDuration": 5,
    "servings": 2,
    "difficulty": "Fácil",
    "tagline": "Refrescante, espumosa y estilo Caribe en 5 minutos",
    "ingredients": [
      {
        "item": "Leche o crema de coco (lata bien fría)",
        "qty": 200,
        "unit": "ml"
      },
      {
        "item": "Zumo de lima o limón recién exprimido",
        "qty": 70,
        "unit": "ml"
      },
      {
        "item": "Agua fría",
        "qty": 150,
        "unit": "ml"
      },
      {
        "item": "Azúcar o leche condensada al gusto",
        "qty": 3,
        "unit": "cda"
      },
      {
        "item": "Hielo abundante",
        "qty": 10,
        "unit": "ud"
      }
    ],
    "steps": [
      "Exprime las limas sin apretar demasiado la cáscara para que no amargue.",
      "Licúa a máxima potencia la leche de coco, el zumo, el agua, el azúcar y bastante hielo durante 40 segundos hasta obtener textura frappé y espumosa.",
      "Sirve al instante en vasos fríos con una rodajita de lima y un poco de ralladura."
    ],
    "notes": "Usar leche condensada en vez de azúcar la deja aún más cremosa y con sabor de restaurante costeño.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "pollo_crujiente_airfryer",
    "name": "Pollo crujiente especiado",
    "category": "Cenas",
    "methods": [
      "Air fryer"
    ],
    "color": "#C2412D",
    "color2": "#7F2316",
    "icon": "airfryer",
    "prepMin": 10,
    "cookMin": 16,
    "defaultDuration": 26,
    "servings": 2,
    "difficulty": "Fácil",
    "tagline": "Jugoso por dentro y dorado en air fryer",
    "ingredients": [
      {
        "item": "Pechuga o contramuslo de pollo en dados",
        "qty": 350,
        "unit": "g"
      },
      {
        "item": "Aceite de oliva virgen extra",
        "qty": 1,
        "unit": "cda"
      },
      {
        "item": "Pimentón dulce o ahumado",
        "qty": 1,
        "unit": "cdta"
      },
      {
        "item": "Ajo en polvo",
        "qty": 1,
        "unit": "cdta"
      },
      {
        "item": "Maicena o pan rallado",
        "qty": 2,
        "unit": "cda"
      },
      {
        "item": "Sal y pimienta al gusto",
        "qty": null,
        "unit": ""
      }
    ],
    "steps": [
      "Seca bien el pollo con papel absorbente y mézclalo en un bol con el aceite, las especias y la sal.",
      "Añade la maicena y remueve hasta que todos los trozos queden ligeramente cubiertos.",
      "Cocina en air fryer a 195 °C durante 15–16 min, agitando la cesta a mitad de tiempo."
    ],
    "notes": "Si usas contramuslo queda todavía más jugoso; añade unas gotas de limón justo al servir.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "pasta_cremosa_tomate",
    "name": "Pasta cremosa al tomate",
    "category": "Comidas",
    "methods": [
      "Olla",
      "Sartén"
    ],
    "color": "#B45309",
    "color2": "#78350F",
    "icon": "pasta",
    "prepMin": 5,
    "cookMin": 15,
    "defaultDuration": 20,
    "servings": 2,
    "difficulty": "Fácil",
    "tagline": "Salsa sedosa con parmesano y albahaca",
    "ingredients": [
      {
        "item": "Pasta corta (rigatoni o penne)",
        "qty": 200,
        "unit": "g"
      },
      {
        "item": "Tomate triturado o passata",
        "qty": 250,
        "unit": "g"
      },
      {
        "item": "Queso crema o nata para cocinar",
        "qty": 80,
        "unit": "g"
      },
      {
        "item": "Dientes de ajo picados",
        "qty": 2,
        "unit": "ud"
      },
      {
        "item": "Parmesano rallado",
        "qty": 40,
        "unit": "g"
      },
      {
        "item": "Albahaca fresca y orégano",
        "qty": null,
        "unit": ""
      }
    ],
    "steps": [
      "Cuece la pasta en abundante agua con sal y reserva medio vaso del agua de cocción.",
      "Sofríe el ajo en una sartén con un chorrito de aceite 1 min sin que se queme y añade el tomate.",
      "Reduce 6–8 min a fuego medio, integra el queso crema, el parmesano y un poco de agua de pasta.",
      "Vuelca la pasta escurrida, mezcla bien 1 min y termina con albahaca."
    ],
    "notes": "El agua de cocción hace que la salsa emulsione sin quedar pesada.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "tortitas_avena_platano",
    "name": "Tortitas de avena y plátano",
    "category": "Desayunos",
    "methods": [
      "Sartén"
    ],
    "color": "#D98A1C",
    "color2": "#8F5609",
    "icon": "egg",
    "prepMin": 5,
    "cookMin": 10,
    "defaultDuration": 15,
    "servings": 2,
    "difficulty": "Fácil",
    "tagline": "Sin azúcar añadido, listas en 15 min",
    "ingredients": [
      {
        "item": "Plátano maduro",
        "qty": 1,
        "unit": "ud"
      },
      {
        "item": "Huevos L",
        "qty": 2,
        "unit": "ud"
      },
      {
        "item": "Copos o harina de avena",
        "qty": 70,
        "unit": "g"
      },
      {
        "item": "Leche o bebida vegetal",
        "qty": 60,
        "unit": "ml"
      },
      {
        "item": "Levadura química (polvo de hornear)",
        "qty": 0.5,
        "unit": "cdta"
      },
      {
        "item": "Canela y pizca de sal",
        "qty": null,
        "unit": ""
      }
    ],
    "steps": [
      "Tritura todos los ingredientes hasta obtener una masa homogénea y deja reposar 3 min.",
      "Engrasa ligeramente una sartén antiadherente a fuego medio-bajo y vierte porciones pequeñas.",
      "Voltea cuando salgan burbujas en la superficie y dora 1 min más por el otro lado."
    ],
    "notes": "Cuanto más maduro esté el plátano, más dulces salen sin añadir nada.",
    "coverPhoto": null,
    "links": []
  },
  {
    "id": "tarta_queso_airfryer",
    "name": "Tarta de queso cremosa",
    "category": "Postres",
    "methods": [
      "Air fryer",
      "Horno"
    ],
    "color": "#9D174D",
    "color2": "#500724",
    "icon": "cake",
    "prepMin": 10,
    "cookMin": 22,
    "defaultDuration": 32,
    "servings": 4,
    "difficulty": "Fácil",
    "tagline": "Centro fundente estilo La Viña en molde pequeño",
    "ingredients": [
      {
        "item": "Queso crema (tipo Philadelphia)",
        "qty": 300,
        "unit": "g"
      },
      {
        "item": "Nata para montar (35 % MG)",
        "qty": 150,
        "unit": "ml"
      },
      {
        "item": "Huevos M",
        "qty": 2,
        "unit": "ud"
      },
      {
        "item": "Azúcar",
        "qty": 75,
        "unit": "g"
      },
      {
        "item": "Harina de trigo o maicena",
        "qty": 1,
        "unit": "cda"
      }
    ],
    "steps": [
      "Bate el queso crema con el azúcar sin incorporar demasiado aire, añade los huevos uno a uno.",
      "Incorpora la nata y la harina tamizada hasta tener una mezcla lisa.",
      "Forra un molde de 15 cm con papel de horno arrugado y hornea a 180 °C unos 20–22 min.",
      "Deja templar y enfría en nevera al menos 4 horas antes de cortar."
    ],
    "notes": "Al sacarla el centro debe temblar como un flan; termina de cuajar en la nevera.",
    "coverPhoto": null,
    "links": []
  }
];

// =========================================================================
// 3. ESTADO GLOBAL DE LA APP
// =========================================================================
let recipes = [];
let deletedRecipeIds = [];
let cookHistory = [];
let frequentDiners = [];
let userProfiles = {}; // { [nameLower]: { name, color, initials, updatedAtMs } }
let pendingDeletes = [];
let pendingPhotoUploads = []; // [{ photoKey, targetType: 'recipe'|'cook', targetId }]

const PROFILE_AVATAR_COLORS = [
  '#C2412D', '#D98A1C', '#3F6B43', '#2563EB', '#9D174D',
  '#7C3AED', '#0F766E', '#B45309', '#0284C7', '#65A30D',
  '#EA580C', '#475569'
];

let cookTimer = {
  running: false,
  startedAtMs: null,
  elapsedMs: 0,
  recipeId: '',
};
let timerIntervalId = null;

let uiState = {
  activeTab: 'recipes', // 'recipes' | 'cook' | 'diary' | 'stats'
  // Recetario
  recipesSearch: '',
  recipesCategory: 'all',
  recipesMethod: 'all',
  recipesSort: 'default', // 'default' | 'favorites' | 'rating' | 'most_cooked' | 'quickest' | 'az' | 'disagreement'
  shelfProfileKey: 'all',
  lastPersonProfileKey: 'sebas',
  // Cocinar
  cookRecipeSearch: '',
  cookSearchOpen: false,
  cookRecipeMode: 'recent', // 'recent' | 'favorites' | 'all'
  timerOpen: false,
  // Diario
  diaryProfileKey: 'all',
  diaryFilterRecipe: 'all',
  diarySearch: '',
  diaryLimit: 30,
  diaryGroupMode: 'sessions', // 'sessions' | 'flat'
  collapsedSessionDates: {},
  expandedDiaryId: null,
  // Stats
  statsFilterRecipe: 'all',
  statsFilterProfile: 'all',
  statsDonutMode: 'cooks', // 'cooks' | 'hours'
  statsHeroDir: '',
  heatmapMonthKey: '',
  heatmapSelectedDate: '',
  dustyTab: 'dusty', // 'dusty' | 'unplayed'
  dustyExpanded: false,
};

let kitchenToolsState = {
  activeTab: 'picker', // 'picker' | 'timer' | 'converter' | 'scaler'
  // ¿Qué cocino hoy?
  pickMaxTime: 0,
  pickCategory: 'all',
  pickMethod: 'all',
  pickOnlyFavs: false,
  pickDustyFirst: false,
  pickedRecipeId: null,
  isRollingRecipe: false,
  // Temporizador de cocina
  timerPresetSec: 600,
  timerRemainingSec: 600,
  timerRunning: false,
  timerSound: true,
  // Conversor rápido
  convKind: 'cup_flour',
  convAmount: 1,
  convTempC: 180,
  // Escalador libre
  scalerFrom: 2,
  scalerTo: 4,
  scalerText: '200 g harina\n120 ml leche\n2 huevos\n1.5 cda aceite',
};
let kitchenTimerIntervalId = null;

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
  catalogSupported: null,
  catalogDirty: false,
  catalogUpdatedAtMs: 0,
  catalogSyncedAtMs: 0,
  swStatus: 'checking',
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

function createEmptyCookDraft(recipeId = '') {
  const r = recipes.find((x) => x.id === recipeId) || recipes[0] || DEFAULT_RECIPES[0];
  const today = todayISO();
  return {
    editingLogId: null,
    editingCreatedAtMs: null,
    editingOriginalSource: null,
    recipeId: r ? r.id : '',
    date: today,
    dateSetOn: today,
    manualDateOverride: false,
    duration: r ? (Number(r.defaultDuration) || ((Number(r.prepMin) || 0) + (Number(r.cookMin) || 0)) || 25) : 25,
    servingsMade: r ? (Number(r.servings) || 2) : 2,
    methodUsed: r && Array.isArray(r.methods) && r.methods.length > 0 ? r.methods[0] : 'Air fryer',
    diners: [DEFAULT_OWNER_NAME],
    batchRating: 0,
    tweaks: '',
    batchPhoto: null,
  };
}

let draft = createEmptyCookDraft();

function syncDraftDateToToday({ force = false } = {}) {
  if (draft.editingLogId && !force) return false;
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

// =========================================================================
// 4. MEMOIZACIÓN POR VERSIÓN DE DATOS
// =========================================================================
let dataVersion = 1;
const _memoStore = new Map();

function invalidateDataCaches() {
  dataVersion += 1;
  _memoStore.clear();
}

function getLogsMemoKey(list) {
  if (!Array.isArray(list) || list.length === 0) return 'EMPTY';
  if (list === cookHistory) return 'ALL';
  return `${list.length}:${list[0]?.id || ''}:${list[list.length - 1]?.id || ''}`;
}

function memoizedCompute(key, fn) {
  if (_memoStore.has(key)) return _memoStore.get(key);
  const val = fn();
  if (_memoStore.size > 64) _memoStore.clear();
  _memoStore.set(key, val);
  return val;
}

// =========================================================================
// 5. PWA ASSETS DE RESPALDO + TEMA + VIEWPORT iOS
// =========================================================================
function setupPwaAssets() {
  if (location.protocol !== 'file:') return;
  try {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, size, size);
    bg.addColorStop(0, '#160D0A');
    bg.addColorStop(0.55, '#301C15');
    bg.addColorStop(1, '#1A0F0B');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    const glow = ctx.createRadialGradient(size * 0.5, size * 0.45, 24, size * 0.5, size * 0.5, 230);
    glow.addColorStop(0, 'rgba(194, 65, 45, 0.36)');
    glow.addColorStop(1, 'rgba(194, 65, 45, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);

    // Cloche de cocina
    ctx.beginPath();
    ctx.arc(256, 304, 140, Math.PI, 0, false);
    ctx.closePath();
    ctx.fillStyle = 'rgba(250, 246, 240, 0.14)';
    ctx.fill();
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#FAF6F0';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(256, 138, 24, 0, Math.PI * 2);
    ctx.fillStyle = '#FBBF24';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(86, 344);
    ctx.lineTo(426, 344);
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#FBBF24';
    ctx.stroke();

    const pngUrl = canvas.toDataURL('image/png');
    const apple = document.getElementById('dynamic-apple-icon');
    const fav = document.getElementById('dynamic-favicon');
    if (apple) apple.href = pngUrl;
    if (fav) fav.href = pngUrl;
  } catch (e) {}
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
  if (meta) meta.content = isDark ? '#0E0907' : '#160D0A';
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
  applyTheme(saved === 'dark' ? 'dark' : 'light');
}

// =========================================================================
// 6. UTILIDADES, FECHAS, INGREDIENTES E ICONOS SVG DE COCINA
// =========================================================================
function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normName(n) {
  return String(n || '').trim().toLowerCase();
}

function getRecipeById(id) {
  return recipes.find((r) => r.id === id) || {
    id: id || 'custom',
    name: id || 'Receta',
    category: 'Comidas',
    methods: ['Sartén'],
    color: '#C2412D',
    color2: '#7F2316',
    icon: 'pan',
    prepMin: 10,
    cookMin: 15,
    defaultDuration: 25,
    servings: 2,
    difficulty: 'Fácil',
    tagline: '',
    ingredients: [],
    steps: [],
    notes: '',
    coverPhoto: null,
    links: [],
  };
}

function getRecipeTotalMin(r) {
  if (!r) return 20;
  const sum = (Number(r.prepMin) || 0) + (Number(r.cookMin) || 0);
  return sum > 0 ? sum : (Number(r.defaultDuration) || 25);
}

function getCompactRecipeName(r) {
  if (!r) return '';
  const nm = String(r.name || '').trim();
  return nm.length > 22 ? nm.slice(0, 21) + '…' : nm;
}

function formatScaledQty(qty, factor = 1) {
  if (qty === null || qty === undefined || qty === '' || isNaN(qty)) return '';
  const val = Number(qty) * (Number(factor) || 1);
  if (val <= 0) return '';
  if (Math.abs(val - Math.round(val)) < 0.04) return String(Math.round(val));
  const rounded = Math.round(val * 10) / 10;
  return String(rounded).replace('.', ',');
}

function parseIngredientsText(rawText) {
  const lines = String(rawText || '').split('\n').map((l) => l.trim()).filter(Boolean);
  const unitsPattern = '(kg|g|gr|mg|ml|cl|dl|l|lt|cda|cdas|cdta|cdtas|taza|tazas|vaso|vasos|ud|uds|pizca|diente|dientes|hoja|hojas|rebanada|rebanadas|lata|latas|sobre|sobres)';
  const reLead = new RegExp(`^(\\d+(?:[.,]\\d+)?(?:\\s*\\/\\s*\\d+)?)\\s*${unitsPattern}?\\b\\s*(?:de\\s+)?(.+)$`, 'i');

  return lines.map((line) => {
    const clean = line.replace(/^[•\-*]\s*/, '');
    const m = clean.match(reLead);
    if (m) {
      let qty = null;
      const rawQ = m[1].replace(',', '.');
      if (rawQ.includes('/')) {
        const [a, b] = rawQ.split('/').map(Number);
        if (a && b) qty = Number((a / b).toFixed(2));
      } else {
        qty = Number(rawQ);
      }
      return {
        item: m[3].trim(),
        qty: isNaN(qty) ? null : qty,
        unit: (m[2] || '').trim().toLowerCase(),
      };
    }
    return { item: clean, qty: null, unit: '' };
  });
}

function serializeIngredientsText(list) {
  if (!Array.isArray(list)) return '';
  return list.map((ing) => {
    if (typeof ing === 'string') return ing;
    const q = ing.qty !== null && ing.qty !== undefined && ing.qty !== '' ? formatScaledQty(ing.qty, 1) : '';
    const u = (ing.unit || '').trim();
    const parts = [q, u, ing.item].filter(Boolean);
    return parts.join(' ');
  }).join('\n');
}

function recipeIconSvg(iconName, cls = 'w-5 h-5') {
  const icons = {
    // Air fryer: cesta con calor superior
    airfryer: `<rect x="5" y="3.2" width="14" height="17.6" rx="3.4" fill="currentColor" fill-opacity="0.15" stroke="currentColor" stroke-width="1.85"/><path d="M5 12h14M9.5 15.5h5M9.5 7.6h5" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"/><circle cx="12" cy="7.6" r="0.8" fill="currentColor"/>`,
    // Sartén
    pan: `<circle cx="9.8" cy="12" r="6.4" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85"/><path d="M16.1 12h5.2" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><circle cx="9.8" cy="12" r="2.2" fill="currentColor" fill-opacity="0.35"/>`,
    // Olla con vapor
    pot: `<path d="M4.5 11.2h15v6.4a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3v-6.4Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><path d="M3 11.2h18M9 6.8c0-1 .7-1.6.7-2.6M12 6.8c0-1 .7-1.6.7-2.6M15 6.8c0-1 .7-1.6.7-2.6" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>`,
    // Horno
    oven: `<rect x="3.5" y="4" width="17" height="16" rx="2.8" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="1.85"/><path d="M3.5 9h17" stroke="currentColor" stroke-width="1.7"/><rect x="6.5" y="11.8" width="11" height="5.5" rx="1.2" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.5"/><circle cx="7.5" cy="6.5" r="0.9" fill="currentColor"/><circle cx="12" cy="6.5" r="0.9" fill="currentColor"/><circle cx="16.5" cy="6.5" r="0.9" fill="currentColor"/>`,
    // Bol
    bowl: `<path d="M3.5 11.5h17a8.5 8.5 0 0 1-17 0Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><path d="M8.5 20h7M14.5 4.5 11.5 11.5M18 6l-3.5 5.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>`,
    // Pasta
    pasta: `<path d="M4 13.5h16a8 8 0 0 1-16 0Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85"/><path d="M6.5 10.5c1.5-2.5 3.5-2.5 5 0s3.5 2.5 5 0M8 6.5c1.2-1.6 2.8-1.6 4 0s2.8 1.6 4 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`,
    // Pizza
    pizza: `<path d="M12 3.2 20.5 18.8a15.5 15.5 0 0 1-17 0L12 3.2Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><circle cx="12" cy="11.5" r="1.25" fill="currentColor"/><circle cx="9.6" cy="15.5" r="1.15" fill="currentColor"/><circle cx="14.5" cy="15.5" r="1.15" fill="currentColor"/>`,
    // Burger
    burger: `<path d="M4.5 11a7.5 6.2 0 0 1 15 0H4.5Z" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><path d="M3.8 14.5h16.4M5 17.8h14a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 17.8Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
    // Arroz / Cuenco humeante
    rice: `<path d="M4 12.5h16a8 7.5 0 0 1-16 0Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85"/><path d="M6.2 12.5a5.8 4.4 0 0 1 11.6 0" fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-width="1.7"/><circle cx="10.5" cy="10.2" r="0.8" fill="currentColor"/><circle cx="13.5" cy="10.2" r="0.8" fill="currentColor"/><circle cx="12" cy="8.4" r="0.8" fill="currentColor"/>`,
    // Pescado
    fish: `<path d="M3.2 12c2.6-4.2 6.8-5.6 11.6-3.2l4.4-2.8-1.4 6 1.4 6-4.4-2.8C10 17.6 5.8 16.2 3.2 12Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><circle cx="8.2" cy="11.4" r="1.05" fill="currentColor"/>`,
    // Carne / Filete
    meat: `<path d="M5.5 13.5c0-4.4 3.4-8 8.2-8 3.2 0 5.3 2 5.3 4.8 0 2.4-1.6 3.9-2.8 5.2-1.2 1.4-2.2 3-5.2 3-3.2 0-5.5-2-5.5-5Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85"/><circle cx="13.5" cy="10.2" r="1.9" fill="none" stroke="currentColor" stroke-width="1.6"/>`,
    // Ensalada / Hoja
    salad: `<path d="M19.5 4.5C12.5 4.5 6 8.5 5 17.5c8.5-.5 14-5 14.5-13Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><path d="M4.5 19.5 14 10" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"/>`,
    // Sopa / Cuchara y vapor
    soup: `<path d="M3.8 13h16.4a8.2 7.2 0 0 1-16.4 0Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85"/><path d="M8.5 9c0-1.2.8-1.8.8-3M12 9c0-1.2.8-1.8.8-3M15.5 9c0-1.2.8-1.8.8-3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`,
    // Tarta / Postre
    cake: `<path d="M4.5 11.5 19.5 8v11.5h-15V11.5Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><path d="M4.5 15.2h15" stroke="currentColor" stroke-width="1.7"/><circle cx="13.2" cy="6.2" r="1.8" fill="currentColor"/>`,
    // Galleta
    cookie: `<path d="M12 3.2a8.8 8.8 0 1 0 8.6 10.6 3.6 3.6 0 0 1-3.4-3.4 3.6 3.6 0 0 1-3.4-3.4A3.6 3.6 0 0 1 12 3.2Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><circle cx="9.2" cy="11.2" r="1.05" fill="currentColor"/><circle cx="13.4" cy="14.6" r="1.05" fill="currentColor"/><circle cx="9.5" cy="15.8" r="0.95" fill="currentColor"/>`,
    // Café / Bebida
    coffee: `<path d="M4.5 9h11.5v6.5a4.5 4.5 0 0 1-4.5 4.5H9a4.5 4.5 0 0 1-4.5-4.5V9Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85"/><path d="M16 10.5h2a2.5 2.5 0 0 1 0 5h-2M8 5.8v-1.6M12 5.8v-1.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
    // Pan / Tostada
    bread: `<path d="M5 10.5a4.5 4.5 0 0 1 2.2-7h9.6a4.5 4.5 0 0 1 2.2 7V19a1.8 1.8 0 0 1-1.8 1.8H6.8A1.8 1.8 0 0 1 5 19v-8.5Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><path d="M9.5 9.5 14.5 14.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
    // Taco / Wrap
    taco: `<path d="M3.5 17.5a8.5 8.5 0 0 1 17 0H3.5Z" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><path d="M7.5 13.5c1.2-.8 2.4-.8 3.6 0s2.4.8 3.6 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>`,
    // Huevo / Desayuno
    egg: `<path d="M12 3.5c-3.8 0-7 5.2-7 9.8A7 7 0 0 0 19 13.3c0-4.6-3.2-9.8-7-9.8Z" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="1.85"/><circle cx="12" cy="14" r="3" fill="currentColor" fill-opacity="0.40" stroke="currentColor" stroke-width="1.6"/>`,
    // Picante / Guindilla
    chili: `<path d="M16.2 6.8c2.2 2.4 1.8 7.4-1.6 10.6-3.1 3-7.6 3.5-10.4 1.6 2.8-.6 5-2.1 6.4-4.2 1.6-2.4 1.8-5.2 3.2-7.4.6-.9 1.7-1.3 2.4-.6Z" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><path d="M15.8 6.4c.5-1.4 1.6-2.4 3-2.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
    // Corona (para podios y destacados)
    crown: `<path d="M3.2 17.2 5.2 7.8l4.8 3.8 2-5.8 2 5.8 4.8-3.8 2 9.4H3.2Z" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><path d="M4.2 20.2h15.6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>`,
  };
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${icons[iconName] || icons.pan}</svg>`;
}

const MONTHS_SHORT_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function normalizeDateToISO(raw, fallbackMs = null) {
  const s = String(raw || '').trim();
  if (s) {
    if (/^\d{4}-\d{2}-\d{2}T/.test(s)) {
      const dt = new Date(s);
      if (!isNaN(dt.getTime())) {
        return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      }
    }
    const isoM = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (isoM) {
      return `${isoM[1]}-${String(Number(isoM[2])).padStart(2, '0')}-${String(Number(isoM[3])).padStart(2, '0')}`;
    }
    const esM = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (esM) {
      return `${esM[3]}-${String(Number(esM[2])).padStart(2, '0')}-${String(Number(esM[1])).padStart(2, '0')}`;
    }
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
    if (mo >= 0 && mo < 12) return `${d} ${MONTHS_SHORT_ES[mo]} ${y}`;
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
  return `${wd.charAt(0).toUpperCase() + wd.slice(1)} ${dayMonth}`;
}

function formatSessionDuration(totalMins) {
  const mins = Math.max(0, Math.round(Number(totalMins) || 0));
  if (mins <= 0) return '';
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${h}h ${rem}m` : `${h}h`;
}

function cookChronoKey(log) {
  const iso = normalizeDateToISO(log?.date, log?.createdAtMs);
  return `${iso}|${String(Number(log?.createdAtMs) || 0).padStart(15, '0')}`;
}

// =========================================================================
// 7. PERFILES, VALORACIONES (1.0–5.0) Y FUSIÓN MULTI-MÓVIL
// =========================================================================
function normalizeStarRating(raw) {
  const cleaned = typeof raw === 'string' ? raw.trim().replace(',', '.') : raw;
  const n = Number(cleaned);
  if (!n || isNaN(n) || n <= 0) return 0;
  let val = n > 5 ? (Math.round(n) / 2) : n;
  val = Math.round(val * 2) / 2;
  return Math.min(5, Math.max(1, val));
}

function formatStarRating(raw) {
  const val = normalizeStarRating(raw);
  return val ? val.toFixed(1) : '';
}

function formatAverageRating(avg) {
  return avg && avg > 0 ? Number(avg).toFixed(1) : '';
}

function getRecipeAverageRating(r) {
  if (!r) return { avg: 0, count: 0 };
  const map = (r.ratingsByProfile && typeof r.ratingsByProfile === 'object') ? r.ratingsByProfile : {};
  const vals = Object.values(map).map((v) => normalizeStarRating(v)).filter((v) => v > 0);
  if (vals.length === 0) {
    const leg = normalizeStarRating(r.rating);
    return leg > 0 ? { avg: leg, count: 1 } : { avg: 0, count: 0 };
  }
  const sum = vals.reduce((a, b) => a + b, 0);
  return { avg: sum / vals.length, count: vals.length };
}

function isRecipeFavoriteByAny(r) {
  if (!r) return false;
  if (r.favoritesByProfile && typeof r.favoritesByProfile === 'object') {
    if (Object.values(r.favoritesByProfile).some(Boolean)) return true;
  }
  return Boolean(r.favorite);
}

function isShelfHomeMode() {
  return normName(uiState.shelfProfileKey) === SHELF_HOME_KEY;
}

function migrateRecipeRatingsToProfiles(recipeList) {
  if (!Array.isArray(recipeList)) return false;
  let changed = false;
  recipeList.forEach((r) => {
    if (!r || typeof r !== 'object') return;
    if (!r.ratingsByProfile || typeof r.ratingsByProfile !== 'object' || Array.isArray(r.ratingsByProfile)) {
      r.ratingsByProfile = {};
      changed = true;
    }
    if (!r.favoritesByProfile || typeof r.favoritesByProfile !== 'object' || Array.isArray(r.favoritesByProfile)) {
      r.favoritesByProfile = {};
      changed = true;
    }
    Object.keys(r.ratingsByProfile).forEach((k) => {
      const ck = normName(k);
      const val = normalizeStarRating(r.ratingsByProfile[k]);
      if (!ck || val <= 0) { delete r.ratingsByProfile[k]; changed = true; }
      else {
        if (ck !== k) { delete r.ratingsByProfile[k]; changed = true; }
        if (r.ratingsByProfile[ck] !== val) { r.ratingsByProfile[ck] = val; changed = true; }
      }
    });
    Object.keys(r.favoritesByProfile).forEach((k) => {
      const ck = normName(k);
      const val = Boolean(r.favoritesByProfile[k]);
      if (!ck || !val) { delete r.favoritesByProfile[k]; changed = true; }
      else if (ck !== k) { delete r.favoritesByProfile[k]; r.favoritesByProfile[ck] = true; changed = true; }
    });
    const leg = normalizeStarRating(r.rating);
    if (leg > 0 && !r.ratingsByProfile[DEFAULT_OWNER_KEY]) {
      r.ratingsByProfile[DEFAULT_OWNER_KEY] = leg;
      changed = true;
    }
    if (r.favorite === true && !r.favoritesByProfile[DEFAULT_OWNER_KEY]) {
      r.favoritesByProfile[DEFAULT_OWNER_KEY] = true;
      changed = true;
    }
    const ownerRating = normalizeStarRating(r.ratingsByProfile[DEFAULT_OWNER_KEY]);
    if (ownerRating > 0) {
      if (r.rating !== ownerRating) { r.rating = ownerRating; changed = true; }
    } else if (r.rating !== undefined) {
      delete r.rating;
      changed = true;
    }
    const ownerFav = Boolean(r.favoritesByProfile[DEFAULT_OWNER_KEY]);
    if (Boolean(r.favorite) !== ownerFav) {
      r.favorite = ownerFav;
      changed = true;
    }
  });
  return changed;
}

function getRecipeRatingFor(r, profileKey = null) {
  if (!r) return 0;
  const key = normName(profileKey || getActiveShelfProfile().key) || DEFAULT_OWNER_KEY;
  if (r.ratingsByProfile && typeof r.ratingsByProfile === 'object' && r.ratingsByProfile[key] !== undefined) {
    return normalizeStarRating(r.ratingsByProfile[key]);
  }
  if (key === DEFAULT_OWNER_KEY) return normalizeStarRating(r.rating);
  return 0;
}

function setRecipeRatingFor(r, rating, profileKey = null) {
  if (!r) return false;
  const key = normName(profileKey || getActiveShelfProfile().key) || DEFAULT_OWNER_KEY;
  if (!r.ratingsByProfile || typeof r.ratingsByProfile !== 'object') r.ratingsByProfile = {};
  if (!r.ratingUpdatedAtByProfile || typeof r.ratingUpdatedAtByProfile !== 'object') r.ratingUpdatedAtByProfile = {};
  const prev = getRecipeRatingFor(r, key);
  const norm = normalizeStarRating(rating);
  if (prev === norm) return false;
  if (norm > 0) r.ratingsByProfile[key] = norm;
  else delete r.ratingsByProfile[key];
  r.ratingUpdatedAtByProfile[key] = Date.now();
  if (key === DEFAULT_OWNER_KEY) {
    if (norm > 0) r.rating = norm;
    else delete r.rating;
  }
  return true;
}

function isRecipeFavoriteFor(r, profileKey = null) {
  if (!r) return false;
  const key = normName(profileKey || getActiveShelfProfile().key) || DEFAULT_OWNER_KEY;
  if (r.favoritesByProfile && typeof r.favoritesByProfile === 'object' && key in r.favoritesByProfile) {
    return Boolean(r.favoritesByProfile[key]);
  }
  if (key === DEFAULT_OWNER_KEY) return Boolean(r.favorite);
  return false;
}

function setRecipeFavoriteFor(r, isFav, profileKey = null) {
  if (!r) return false;
  const key = normName(profileKey || getActiveShelfProfile().key) || DEFAULT_OWNER_KEY;
  if (!r.favoritesByProfile || typeof r.favoritesByProfile !== 'object') r.favoritesByProfile = {};
  if (!r.favoriteUpdatedAtByProfile || typeof r.favoriteUpdatedAtByProfile !== 'object') r.favoriteUpdatedAtByProfile = {};
  const prev = isRecipeFavoriteFor(r, key);
  const next = Boolean(isFav);
  if (prev === next) return false;
  if (next) r.favoritesByProfile[key] = true;
  else delete r.favoritesByProfile[key];
  r.favoriteUpdatedAtByProfile[key] = Date.now();
  if (key === DEFAULT_OWNER_KEY) r.favorite = next;
  return true;
}

function mergeSingleRecipeRecords(localR, remoteR, preferLocalOnTie = false) {
  if (!localR) return { recipe: JSON.parse(JSON.stringify(remoteR)), localWonAny: false };
  if (!remoteR) return { recipe: JSON.parse(JSON.stringify(localR)), localWonAny: true };

  const loc = JSON.parse(JSON.stringify(localR));
  const rem = JSON.parse(JSON.stringify(remoteR));
  migrateRecipeRatingsToProfiles([loc, rem]);

  const locMetaTs = Number(loc.metaUpdatedAt) || 0;
  const remMetaTs = Number(rem.metaUpdatedAt) || 0;
  const base = (locMetaTs > remMetaTs || (locMetaTs === remMetaTs && preferLocalOnTie)) ? loc : rem;
  const merged = JSON.parse(JSON.stringify(base));

  // Conserva localKey de foto local si el remoto trae la misma foto ya subida a Drive
  if (loc.coverPhoto?.localKey && merged.coverPhoto && !merged.coverPhoto.localKey) {
    merged.coverPhoto.localKey = loc.coverPhoto.localKey;
  }

  const mergedRatings = {};
  const mergedRatingTs = {};
  const allRatingKeys = new Set([
    ...Object.keys(loc.ratingsByProfile || {}),
    ...Object.keys(rem.ratingsByProfile || {}),
    ...Object.keys(loc.ratingUpdatedAtByProfile || {}),
    ...Object.keys(rem.ratingUpdatedAtByProfile || {}),
  ]);
  let localWonAny = locMetaTs > remMetaTs;

  allRatingKeys.forEach((rawK) => {
    const k = normName(rawK);
    if (!k) return;
    const lTs = Number(loc.ratingUpdatedAtByProfile?.[k]) || 0;
    const rTs = Number(rem.ratingUpdatedAtByProfile?.[k]) || 0;
    const lVal = normalizeStarRating(loc.ratingsByProfile?.[k]);
    const rVal = normalizeStarRating(rem.ratingsByProfile?.[k]);
    let winVal = 0, winTs = 0;

    if (lTs > rTs) { winVal = lVal; winTs = lTs; if (lVal !== rVal) localWonAny = true; }
    else if (rTs > lTs) { winVal = rVal; winTs = rTs; }
    else {
      if (lVal > 0 && rVal === 0) { winVal = lVal; localWonAny = true; }
      else if (rVal > 0 && lVal === 0) { winVal = rVal; }
      else { winVal = preferLocalOnTie ? lVal : rVal; }
    }
    if (winVal > 0) mergedRatings[k] = winVal;
    if (winTs > 0) mergedRatingTs[k] = winTs;
  });

  const mergedFavs = {};
  const mergedFavTs = {};
  const allFavKeys = new Set([
    ...Object.keys(loc.favoritesByProfile || {}),
    ...Object.keys(rem.favoritesByProfile || {}),
    ...Object.keys(loc.favoriteUpdatedAtByProfile || {}),
    ...Object.keys(rem.favoriteUpdatedAtByProfile || {}),
  ]);
  allFavKeys.forEach((rawK) => {
    const k = normName(rawK);
    if (!k) return;
    const lTs = Number(loc.favoriteUpdatedAtByProfile?.[k]) || 0;
    const rTs = Number(rem.favoriteUpdatedAtByProfile?.[k]) || 0;
    const lFav = Boolean(loc.favoritesByProfile?.[k]);
    const rFav = Boolean(rem.favoritesByProfile?.[k]);
    let winFav = false, winTs = 0;

    if (lTs > rTs) { winFav = lFav; winTs = lTs; if (lFav !== rFav) localWonAny = true; }
    else if (rTs > lTs) { winFav = rFav; winTs = rTs; }
    else { winFav = lFav || rFav; if (lFav && !rFav) localWonAny = true; }
    if (winFav) mergedFavs[k] = true;
    if (winTs > 0) mergedFavTs[k] = winTs;
  });

  merged.ratingsByProfile = mergedRatings;
  merged.ratingUpdatedAtByProfile = mergedRatingTs;
  merged.favoritesByProfile = mergedFavs;
  merged.favoriteUpdatedAtByProfile = mergedFavTs;
  merged.metaUpdatedAt = Math.max(locMetaTs, remMetaTs);
  migrateRecipeRatingsToProfiles([merged]);
  return { recipe: merged, localWonAny };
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
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

function getUserProfile(name) {
  const clean = String(name || '').trim();
  const key = clean.toLowerCase();
  const saved = key ? userProfiles[key] : null;
  const defaultColor = key
    ? PROFILE_AVATAR_COLORS[hashStringIndex(key, PROFILE_AVATAR_COLORS.length)]
    : '#64748B';
  return {
    key,
    name: saved?.name || clean || 'Chef',
    color: saved?.color || defaultColor,
    initials: (saved?.initials && saved.initials.trim()) ? saved.initials.trim().slice(0, 2).toUpperCase() : computeDefaultInitials(clean),
    isCustom: Boolean(saved),
  };
}

function getProfileColor(name) {
  return getUserProfile(name).color;
}

const PROFILE_DARK_COLORS = {
  '#c2412d': '#F59E88',
  '#d98a1c': '#FBBF24',
  '#3f6b43': '#86EFAC',
  '#2563eb': '#60A5FA',
  '#9d174d': '#F472B6',
  '#7c3aed': '#A78BFA',
  '#0f766e': '#5EEAD4',
  '#b45309': '#FCD34D',
  '#0284c7': '#38BDF8',
  '#65a30d': '#BEF264',
  '#ea580c': '#FB923C',
  '#475569': '#CBD5E1',
};

function getProfileColorOnDark(name) {
  const hex = String(getProfileColor(name) || '#F59E88').trim().toLowerCase();
  if (PROFILE_DARK_COLORS[hex]) return PROFILE_DARK_COLORS[hex];
  const m = hex.match(/^#([0-9a-f]{6})$/);
  if (!m) return hex;
  const lift = (c) => Math.min(255, Math.round(c + (255 - c) * 0.44));
  return `rgb(${lift(parseInt(m[1].slice(0, 2), 16))}, ${lift(parseInt(m[1].slice(2, 4), 16))}, ${lift(parseInt(m[1].slice(4, 6), 16))})`;
}

function renderProfileAvatarHtml(name, sizeClass = 'w-6 h-6 text-[10px]') {
  const prof = getUserProfile(name);
  return `<span class="${sizeClass} rounded-full inline-flex items-center justify-center font-display font-extrabold text-white shrink-0 shadow-2xs select-none" style="background:${prof.color};" title="${esc(prof.name)}">${esc(prof.initials)}</span>`;
}

function getAllDinersWithCounts() {
  return memoizedCompute(`dinersCount:${dataVersion}`, () => {
    const map = new Map();
    cookHistory.forEach((log) => {
      (log.diners || []).forEach((raw) => {
        const clean = String(raw || '').trim();
        const key = clean.toLowerCase();
        if (!key) return;
        if (!map.has(key)) map.set(key, { key, name: clean, cooks: 0 });
        map.get(key).cooks += 1;
      });
    });
    return Array.from(map.values()).sort((a, b) => (b.cooks - a.cooks) || a.name.localeCompare(b.name, 'es'));
  });
}

function getShelfProfileCandidates() {
  const map = new Map();
  const add = (rawName) => {
    const clean = String(rawName || '').trim();
    const key = clean.toLowerCase();
    if (!key) return;
    if (!map.has(key)) {
      const prof = getUserProfile(clean);
      map.set(key, { key, name: prof.name || clean, color: prof.color, initials: prof.initials, ratedCount: 0, favCount: 0 });
    }
  };

  add(userProfiles[DEFAULT_OWNER_KEY]?.name || DEFAULT_OWNER_NAME);
  getAllDinersWithCounts().forEach((d) => add(d.name));
  Object.values(userProfiles || {}).forEach((p) => add(p?.name));
  (frequentDiners || []).forEach((n) => add(n));
  recipes.forEach((r) => {
    Object.keys(r.ratingsByProfile || {}).forEach((k) => add(userProfiles[k]?.name || (k.charAt(0).toUpperCase() + k.slice(1))));
    Object.keys(r.favoritesByProfile || {}).forEach((k) => add(userProfiles[k]?.name || (k.charAt(0).toUpperCase() + k.slice(1))));
  });

  recipes.forEach((r) => {
    map.forEach((cand) => {
      if (getRecipeRatingFor(r, cand.key) > 0) cand.ratedCount += 1;
      if (isRecipeFavoriteFor(r, cand.key)) cand.favCount += 1;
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
    color: getProfileColor(DEFAULT_OWNER_NAME),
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

function toggleFavoriteRecipe(recipeId, profileKey = null) {
  const r = recipes.find((x) => x.id === recipeId);
  if (!r) return;
  const prof = profileKey
    ? (getShelfProfileCandidates().find((c) => c.key === normName(profileKey)) || getActiveShelfProfile())
    : getActiveShelfProfile();
  const next = !isRecipeFavoriteFor(r, prof.key);
  setRecipeFavoriteFor(r, next, prof.key);
  saveRecipesLocal();
  renderActiveTab();
  showToast(
    next ? `★ ${r.name} añadida a favoritas (${prof.name})` : `${r.name} quitada de favoritas (${prof.name})`,
    'neutral'
  );
}

// =========================================================================
// 8. STAR SCRUBBER TÁCTIL (1.0 – 5.0), TOASTS, MODALES CON ← Y SEGMENTADOS
// =========================================================================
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

function renderStarSvg(state, uid, sizeCls = 'w-9 h-9') {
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
    1.0: 'No repetir',
    1.5: 'Floja',
    2.0: 'Pasable',
    2.5: 'Correcta',
    3.0: 'Rica',
    3.5: 'Muy buena',
    4.0: 'Repetir fijo',
    4.5: 'Brutal',
    5.0: 'Obra maestra',
  };
  return map[n] || 'Valorada';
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
    if (railEl) railEl.style.width = `${norm > 0 ? Math.round((norm / 5) * 100) : 0}%`;
    if (clearBtn) clearBtn.classList.toggle('hidden', norm <= 0);
  };

  const calcFromClientX = (clientX) => {
    const rect = track.getBoundingClientRect();
    if (!rect.width) return 1.0;
    const rel = Math.max(0.001, Math.min(1, (clientX - rect.left) / rect.width));
    return Math.max(1.0, Math.min(5.0, Math.ceil(rel * 10) / 2));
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
  if (!container) return;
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
  const palette = ['#FBBF24', '#F59E88', '#FDE68A', '#C2412D', '#86EFAC'];
  for (let i = 0; i < 16; i++) {
    const dot = document.createElement('span');
    dot.className = 'ludo-sparkle';
    const angle = (-Math.PI * 0.85) + (i / 15) * (Math.PI * 0.7) + (Math.random() - 0.5) * 0.18;
    const dist = 54 + Math.random() * 68;
    dot.style.background = palette[i % palette.length];
    dot.style.setProperty('--sx', `${Math.round(Math.cos(angle) * dist)}px`);
    dot.style.setProperty('--sy', `${Math.round(Math.sin(angle) * dist * 0.65 + 32 + Math.random() * 34)}px`);
    dot.style.setProperty('--sr', `${Math.round((Math.random() - 0.5) * 260)}deg`);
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
  if (typeof restoreFn === 'function') modalNavStack.push(restoreFn);
}

function popModalHistory() {
  if (modalNavStack.length === 0) { closeModal(); return; }
  const restore = modalNavStack.pop();
  _restoringFromModalStack = true;
  try {
    if (typeof restore === 'function') restore();
  } finally {
    _restoringFromModalStack = false;
  }
}

function openModal({ title, subtitle = '', bodyHtml, actions = [], resetStack = false }) {
  const backdrop = document.getElementById('modal-backdrop');
  const wasClosed = backdrop.classList.contains('hidden');
  if ((wasClosed || resetStack) && !_restoringFromModalStack) {
    modalNavStack = [];
  }

  const backBtn = ensureModalBackButton();
  if (backBtn) backBtn.classList.toggle('hidden', modalNavStack.length === 0);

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
  requestAnimationFrame(() => {
    syncSegmentedControls();
    if (typeof hydratePhotoElements === 'function') hydratePhotoElements(modalBodyEl);
  });
}

function closeModal() {
  modalNavStack = [];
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
  if (kitchenTimerIntervalId && !kitchenToolsState.timerRunning) {
    clearInterval(kitchenTimerIntervalId);
    kitchenTimerIntervalId = null;
  }
}

// =========================================================================
// 9. PERSISTENCIA LOCAL Y GESTIÓN DE PERFILES
// =========================================================================
function loadLocalData() {
  try {
    const rawRec = localStorage.getItem(KEYS.RECIPES);
    if (rawRec) {
      const parsed = JSON.parse(rawRec);
      recipes = Array.isArray(parsed) && parsed.length > 0 ? parsed : JSON.parse(JSON.stringify(DEFAULT_RECIPES));
    } else {
      recipes = JSON.parse(JSON.stringify(DEFAULT_RECIPES));
    }
  } catch (e) {
    recipes = JSON.parse(JSON.stringify(DEFAULT_RECIPES));
  }

  try {
    const rawHist = localStorage.getItem(KEYS.HISTORY);
    cookHistory = rawHist ? JSON.parse(rawHist) : [];
    if (!Array.isArray(cookHistory)) cookHistory = [];
    cookHistory.forEach((m) => {
      if (m && m.date) m.date = normalizeDateToISO(m.date, m.createdAtMs);
    });
  } catch (e) {
    cookHistory = [];
  }

  try {
    const rawDin = localStorage.getItem(KEYS.DINERS);
    frequentDiners = rawDin ? JSON.parse(rawDin) : [DEFAULT_OWNER_NAME];
    if (!Array.isArray(frequentDiners)) frequentDiners = [DEFAULT_OWNER_NAME];
  } catch (e) {
    frequentDiners = [DEFAULT_OWNER_NAME];
  }

  try {
    const rawProf = localStorage.getItem(KEYS.PROFILES);
    const parsedProf = rawProf ? JSON.parse(rawProf) : {};
    userProfiles = (parsedProf && typeof parsedProf === 'object' && !Array.isArray(parsedProf)) ? parsedProf : {};
  } catch (e) {
    userProfiles = {};
  }

  try {
    const rawDel = localStorage.getItem(KEYS.DELETED_RECIPES);
    deletedRecipeIds = rawDel ? JSON.parse(rawDel) : [];
    if (!Array.isArray(deletedRecipeIds)) deletedRecipeIds = [];
  } catch (e) {
    deletedRecipeIds = [];
  }

  try {
    const rawPendDel = localStorage.getItem(KEYS.PENDING_DELETES);
    pendingDeletes = rawPendDel ? JSON.parse(rawPendDel) : [];
    if (!Array.isArray(pendingDeletes)) pendingDeletes = [];
  } catch (e) {
    pendingDeletes = [];
  }

  try {
    const rawPendPh = localStorage.getItem(KEYS.PENDING_PHOTOS);
    pendingPhotoUploads = rawPendPh ? JSON.parse(rawPendPh) : [];
    if (!Array.isArray(pendingPhotoUploads)) pendingPhotoUploads = [];
  } catch (e) {
    pendingPhotoUploads = [];
  }

  try {
    const rawCatMeta = localStorage.getItem(KEYS.CATALOG_META);
    if (rawCatMeta) {
      const pm = JSON.parse(rawCatMeta);
      if (pm && typeof pm === 'object') {
        syncState.catalogDirty = Boolean(pm.dirty);
        syncState.catalogUpdatedAtMs = Number(pm.updatedAtMs) || 0;
        syncState.catalogSyncedAtMs = Number(pm.syncedAtMs) || 0;
      }
    }
  } catch (e) {}

  try {
    const rawTimer = localStorage.getItem(KEYS.TIMER);
    if (rawTimer) {
      const pt = JSON.parse(rawTimer);
      if (pt && typeof pt === 'object') {
        cookTimer = {
          running: Boolean(pt.running),
          startedAtMs: pt.startedAtMs ? Number(pt.startedAtMs) : null,
          elapsedMs: Math.max(0, Number(pt.elapsedMs) || 0),
          recipeId: String(pt.recipeId || ''),
        };
      }
    }
  } catch (e) {}

  try {
    const rawKt = localStorage.getItem(KEYS.KITCHEN_TOOLS);
    if (rawKt) {
      const pkt = JSON.parse(rawKt);
      if (pkt && typeof pkt === 'object') {
        kitchenToolsState.timerPresetSec = Math.max(10, Number(pkt.timerPresetSec) || 600);
        kitchenToolsState.timerRemainingSec = kitchenToolsState.timerPresetSec;
        if (typeof pkt.timerSound === 'boolean') kitchenToolsState.timerSound = pkt.timerSound;
      }
    }
  } catch (e) {}

  try {
    const savedShelfProf = localStorage.getItem(KEYS.SHELF_PROFILE);
    if (savedShelfProf && savedShelfProf.trim() && savedShelfProf.trim().toLowerCase() !== SHELF_HOME_KEY) {
      uiState.lastPersonProfileKey = savedShelfProf.trim().toLowerCase();
    }
  } catch (e) {}
  uiState.shelfProfileKey = SHELF_HOME_KEY;

  // Añade automáticamente recetas nuevas del catálogo base que no existan ni hayan sido borradas
  let seededNewDefaults = false;
  DEFAULT_RECIPES.forEach((def) => {
    const exists = recipes.some((r) => r.id === def.id || normName(r.name) === normName(def.name));
    if (!exists && !deletedRecipeIds.includes(def.id)) {
      recipes.push(JSON.parse(JSON.stringify(def)));
      seededNewDefaults = true;
    }
  });

  if (migrateRecipeRatingsToProfiles(recipes) || seededNewDefaults) {
    saveRecipesLocal(seededNewDefaults);
  }

  try {
    const rawDraft = localStorage.getItem(KEYS.DRAFT);
    if (rawDraft) {
      const d = JSON.parse(rawDraft);
      if (d && d.recipeId) {
        draft = { ...createEmptyCookDraft(d.recipeId), ...d };
      }
    } else {
      draft = createEmptyCookDraft(recipes[0]?.id || '');
    }
  } catch (e) {
    draft = createEmptyCookDraft(recipes[0]?.id || '');
  }

  if (recipes.length > 0 && !recipes.some((r) => r.id === draft.recipeId)) {
    draft = createEmptyCookDraft(recipes[0].id);
  }
  if (!draft.editingLogId) {
    syncDraftDateToToday({ force: true });
  }

  rebuildFrequentDinersFromHistory();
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
      if (typeof pushCatalogToSheets === 'function') pushCatalogToSheets({ silent: true });
    }, 900);
  }
}

function saveRecipesLocal(markDirty = true) {
  try { localStorage.setItem(KEYS.RECIPES, JSON.stringify(recipes)); } catch (e) {}
  invalidateDataCaches();
  if (markDirty) markCatalogDirty();
}

function saveDeletedRecipesLocal(markDirty = true) {
  try { localStorage.setItem(KEYS.DELETED_RECIPES, JSON.stringify(deletedRecipeIds)); } catch (e) {}
  invalidateDataCaches();
  if (markDirty) markCatalogDirty();
}

function saveHistoryLocal() {
  try { localStorage.setItem(KEYS.HISTORY, JSON.stringify(cookHistory)); } catch (e) {}
  invalidateDataCaches();
}

function saveDraftLocal() {
  try { localStorage.setItem(KEYS.DRAFT, JSON.stringify(draft)); } catch (e) {}
}

function saveProfilesLocal(markDirty = true) {
  try { localStorage.setItem(KEYS.PROFILES, JSON.stringify(userProfiles)); } catch (e) {}
  invalidateDataCaches();
  if (markDirty) markCatalogDirty();
}

function savePendingDeletesLocal() {
  try { localStorage.setItem(KEYS.PENDING_DELETES, JSON.stringify(pendingDeletes)); } catch (e) {}
}

function savePendingPhotosLocal() {
  try { localStorage.setItem(KEYS.PENDING_PHOTOS, JSON.stringify(pendingPhotoUploads)); } catch (e) {}
}

function queuePhotoUpload(photoKey, targetType, targetId) {
  if (!photoKey || !targetId) return;
  pendingPhotoUploads = pendingPhotoUploads.filter((x) => !(x.targetType === targetType && x.targetId === targetId));
  pendingPhotoUploads.push({ photoKey, targetType, targetId, queuedAtMs: Date.now() });
  savePendingPhotosLocal();
}

function saveTimerLocal() {
  try { localStorage.setItem(KEYS.TIMER, JSON.stringify(cookTimer)); } catch (e) {}
}

function saveKitchenToolsLocal() {
  try {
    localStorage.setItem(KEYS.KITCHEN_TOOLS, JSON.stringify({
      timerPresetSec: kitchenToolsState.timerPresetSec,
      timerSound: kitchenToolsState.timerSound,
    }));
  } catch (e) {}
}

function rebuildFrequentDinersFromHistory() {
  const counts = {};
  counts[DEFAULT_OWNER_NAME] = 1;
  frequentDiners.forEach((n) => {
    const clean = String(n || '').trim();
    if (clean) counts[clean] = counts[clean] || 0;
  });
  Object.values(userProfiles || {}).forEach((p) => {
    const clean = String(p?.name || '').trim();
    if (clean) counts[clean] = counts[clean] || 0;
  });
  cookHistory.forEach((log) => {
    (log.diners || []).forEach((n) => {
      const clean = String(n || '').trim();
      if (clean) counts[clean] = (counts[clean] || 0) + 1;
    });
  });
  frequentDiners = Object.keys(counts)
    .sort((a, b) => counts[b] - counts[a] || a.localeCompare(b, 'es'))
    .slice(0, 14);
  try { localStorage.setItem(KEYS.DINERS, JSON.stringify(frequentDiners)); } catch (e) {}
}

function getPendingSyncCount() {
  const unsyncedLogs = cookHistory.filter((m) => m.pendingSync).length;
  return unsyncedLogs + pendingDeletes.length + pendingPhotoUploads.length;
}

function renameOrMergeProfile(oldName, newName) {
  const oldClean = String(oldName || '').trim();
  const newClean = String(newName || '').trim();
  const oldKey = oldClean.toLowerCase();
  const newKey = newClean.toLowerCase();
  if (!oldKey || !newKey || oldClean === newClean) return { updatedLogs: 0 };

  const hasSheetsUrl = Boolean(syncState.apiUrl || (typeof getSavedSheetsUrl === 'function' && getSavedSheetsUrl()));
  let updatedLogs = 0;

  cookHistory.forEach((log) => {
    if (!Array.isArray(log.diners)) return;
    let changed = false;
    log.diners = log.diners.map((d) => {
      if (normName(d) === oldKey) { changed = true; return newClean; }
      return d;
    });
    if (changed) {
      const seen = new Set();
      log.diners = log.diners.filter((d) => {
        const k = normName(d);
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
      if (hasSheetsUrl) {
        if (log.source === 'sheets' && !log.pendingReplaceId) log.pendingReplaceId = log.id;
        log.pendingSync = true;
      }
      updatedLogs += 1;
    }
  });

  if (Array.isArray(draft.diners)) {
    draft.diners = draft.diners.map((d) => (normName(d) === oldKey ? newClean : d));
    saveDraftLocal();
  }

  let recMoved = false;
  const moveNow = Date.now();
  recipes.forEach((r) => {
    if (r.ratingsByProfile && r.ratingsByProfile[oldKey] !== undefined) {
      if (!r.ratingUpdatedAtByProfile) r.ratingUpdatedAtByProfile = {};
      if (r.ratingsByProfile[newKey] === undefined) {
        r.ratingsByProfile[newKey] = r.ratingsByProfile[oldKey];
        r.ratingUpdatedAtByProfile[newKey] = moveNow;
      }
      if (oldKey !== newKey) {
        delete r.ratingsByProfile[oldKey];
        r.ratingUpdatedAtByProfile[oldKey] = moveNow;
      }
      recMoved = true;
    }
    if (r.favoritesByProfile && r.favoritesByProfile[oldKey]) {
      if (!r.favoriteUpdatedAtByProfile) r.favoriteUpdatedAtByProfile = {};
      r.favoritesByProfile[newKey] = true;
      r.favoriteUpdatedAtByProfile[newKey] = moveNow;
      if (oldKey !== newKey) {
        delete r.favoritesByProfile[oldKey];
        r.favoriteUpdatedAtByProfile[oldKey] = moveNow;
      }
      recMoved = true;
    }
  });
  if (recMoved) {
    migrateRecipeRatingsToProfiles(recipes);
    saveRecipesLocal();
  }
  if (normName(uiState.shelfProfileKey) === oldKey) setActiveShelfProfile(newKey);

  const oldProf = userProfiles[oldKey];
  const existingNew = userProfiles[newKey];
  if (oldKey !== newKey) {
    if (oldProf && !existingNew) {
      userProfiles[newKey] = {
        name: newClean,
        color: oldProf.color,
        initials: computeDefaultInitials(newClean),
        updatedAtMs: Date.now(),
      };
    } else if (existingNew) {
      existingNew.name = newClean;
      existingNew.updatedAtMs = Date.now();
    }
    delete userProfiles[oldKey];
  } else if (oldProf) {
    oldProf.name = newClean;
    oldProf.updatedAtMs = Date.now();
  }

  frequentDiners = frequentDiners.map((n) => (normName(n) === oldKey ? newClean : n));
  saveProfilesLocal();
  saveHistoryLocal();
  rebuildFrequentDinersFromHistory();
  if (typeof renderSyncBadge === 'function') renderSyncBadge();
  return { updatedLogs };
}

function openProfilesModal() {
  const collectAll = () => {
    const map = new Map();
    const ensure = (raw) => {
      const clean = String(raw || '').trim();
      const key = clean.toLowerCase();
      if (!key) return null;
      if (!map.has(key)) map.set(key, { key, name: clean, cooks: 0, rated: 0 });
      return map.get(key);
    };
    ensure(userProfiles[DEFAULT_OWNER_KEY]?.name || DEFAULT_OWNER_NAME);
    cookHistory.forEach((l) => (l.diners || []).forEach((d) => { const x = ensure(d); if (x) x.cooks += 1; }));
    Object.values(userProfiles).forEach((p) => ensure(p?.name));
    frequentDiners.forEach((n) => ensure(n));
    recipes.forEach((r) => {
      Object.keys(r.ratingsByProfile || {}).forEach((k) => {
        const x = ensure(userProfiles[k]?.name || (k.charAt(0).toUpperCase() + k.slice(1)));
        if (x && getRecipeRatingFor(r, k) > 0) x.rated += 1;
      });
    });
    return Array.from(map.values()).sort((a, b) => (b.rated - a.rated) || (b.cooks - a.cooks) || a.name.localeCompare(b.name, 'es'));
  };

  let editingKey = null;
  let tempColor = '';
  let tempInitials = '';
  let tempRename = '';
  let tempMergeTarget = '';

  const renderProfiles = () => {
    const list = collectAll();
    if (editingKey) {
      const item = list.find((x) => x.key === editingKey);
      if (!item) { editingKey = null; renderProfiles(); return; }
      const prof = getUserProfile(item.name);
      if (!tempColor) tempColor = prof.color;
      if (!tempInitials) tempInitials = prof.initials;
      if (!tempRename) tempRename = item.name;
      const others = list.filter((x) => x.key !== editingKey);

      const bodyHtml = `
        <div class="space-y-4">
          <div class="p-4 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-[#E7E0D4] dark:border-white/10 flex items-center gap-3.5">
            <span id="pp-preview-avatar" class="w-12 h-12 rounded-2xl inline-flex items-center justify-center font-display text-lg font-extrabold text-white shrink-0 shadow-sm" style="background:${tempColor};">
              ${esc(tempInitials || computeDefaultInitials(tempRename))}
            </span>
            <div class="min-w-0 flex-1">
              <div class="font-display text-base font-extrabold text-ink dark:text-white truncate">${esc(item.name)}</div>
              <div class="text-xs text-inkMuted dark:text-white/55 tabular-nums">${item.rated} notas · ${item.cooks} cocinados</div>
            </div>
            <button type="button" data-pp="back" class="btn-tap px-2.5 py-1.5 rounded-xl bg-canvas dark:bg-surfaceDark border border-black/[0.08] dark:border-white/12 text-xs font-bold text-inkMuted dark:text-white/75">
              ← Lista
            </button>
          </div>

          <div class="space-y-2">
            <div class="text-[11px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55">Color de avatar</div>
            <div class="grid grid-cols-6 gap-2">
              ${PROFILE_AVATAR_COLORS.map((col) => `
                <button type="button" data-pp="pick-color" data-val="${col}"
                  class="btn-tap h-9 rounded-xl border-2 flex items-center justify-center ${tempColor === col ? 'border-ink dark:border-white scale-105 shadow-xs' : 'border-transparent'}"
                  style="background:${col};" aria-label="Color ${col}">
                  ${tempColor === col ? `<svg class="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>` : ''}
                </button>
              `).join('')}
            </div>
          </div>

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

          ${others.length > 0 ? `
            <div class="p-3.5 rounded-2xl bg-amber-50/75 dark:bg-amber-500/10 border border-amber-400/35 space-y-2.5">
              <div class="text-xs font-extrabold text-amber-950 dark:text-amber-200">Fusionar duplicado</div>
              <div class="flex flex-wrap gap-1.5">
                ${others.map((op) => {
                  const sel = tempMergeTarget === op.name;
                  return `
                    <button type="button" data-pp="pick-merge" data-val="${esc(op.name)}"
                      class="btn-tap inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border ${
                        sel ? 'bg-amber-600 text-white border-transparent' : 'bg-white dark:bg-surfaceDark text-ink dark:text-white border-amber-400/35'
                      }">
                      ${renderProfileAvatarHtml(op.name, 'w-5 h-5 text-[9px] ring-1 ring-white/25')}
                      <span>${esc(op.name)}</span>
                    </button>
                  `;
                }).join('')}
              </div>
              ${tempMergeTarget ? `
                <button type="button" data-pp="do-merge" class="btn-tap w-full h-9 px-3 rounded-xl bg-amber-600 text-white text-xs font-extrabold">
                  Confirmar fusión en ${esc(tempMergeTarget)}
                </button>
              ` : ''}
            </div>
          ` : ''}
        </div>
      `;

      openModal({
        title: 'Editar Perfil',
        subtitle: 'Color fijo, iniciales y valoración independiente',
        bodyHtml,
        actions: [
          {
            label: 'Volver',
            keepOpen: true,
            onClick: () => { editingKey = null; tempColor = ''; tempInitials = ''; tempRename = ''; tempMergeTarget = ''; renderProfiles(); },
          },
          {
            label: 'Guardar perfil',
            className: 'btn-tap px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-terracotta text-white',
            keepOpen: true,
            onClick: () => {
              const finalName = (document.getElementById('pp-rename-input')?.value || tempRename || item.name).trim();
              if (!finalName) { showToast('Escribe un nombre válido', 'danger'); return; }
              const finalIni = (document.getElementById('pp-initials-input')?.value || '').trim().slice(0, 2).toUpperCase() || computeDefaultInitials(finalName);
              if (finalName !== item.name) renameOrMergeProfile(item.name, finalName);
              const finalKey = finalName.toLowerCase();
              userProfiles[finalKey] = {
                name: finalName,
                color: tempColor || getProfileColor(finalName),
                initials: finalIni,
                updatedAtMs: Date.now(),
              };
              saveProfilesLocal();
              rebuildFrequentDinersFromHistory();
              editingKey = null; tempColor = ''; tempInitials = ''; tempRename = ''; tempMergeTarget = '';
              renderActiveTab();
              renderProfiles();
              showToast(`Perfil de ${finalName} guardado`, 'success');
            },
          },
        ],
      });

      const bodyEl = document.getElementById('modal-body');
      document.getElementById('pp-rename-input')?.addEventListener('input', (e) => { tempRename = e.target.value; });
      document.getElementById('pp-initials-input')?.addEventListener('input', (e) => {
        tempInitials = e.target.value.toUpperCase();
        const prev = document.getElementById('pp-preview-avatar');
        if (prev) prev.textContent = tempInitials || computeDefaultInitials(tempRename);
      });
      bodyEl.onclick = (e) => {
        const el = e.target.closest('[data-pp]');
        if (!el) return;
        const act = el.dataset.pp;
        if (act === 'back') { editingKey = null; tempColor = ''; tempInitials = ''; tempRename = ''; tempMergeTarget = ''; renderProfiles(); }
        else if (act === 'pick-color') { tempColor = el.dataset.val; renderProfiles(); }
        else if (act === 'pick-merge') { tempMergeTarget = tempMergeTarget === el.dataset.val ? '' : el.dataset.val; renderProfiles(); }
        else if (act === 'do-merge') {
          const target = (tempMergeTarget || '').trim();
          if (!target) return;
          renameOrMergeProfile(item.name, target);
          editingKey = null; tempColor = ''; tempInitials = ''; tempRename = ''; tempMergeTarget = '';
          renderActiveTab();
          renderProfiles();
          showToast(`Fusionado en ${target}`, 'success');
        }
      };
      return;
    }

    const bodyHtml = `
      <div class="space-y-4">
        <div class="flex items-center gap-2">
          <input id="pp-new-profile-input" type="text" maxlength="24" placeholder="Añadir persona (ej. pareja, familia)..."
            class="flex-1 h-10 input-pro rounded-xl px-3 text-xs font-semibold text-ink dark:text-white outline-none" />
          <button type="button" data-pp="create-profile"
            class="btn-tap h-10 px-3.5 rounded-xl bg-pine dark:bg-terracotta text-white text-xs font-extrabold shrink-0">
            + Añadir
          </button>
        </div>

        <div class="space-y-2">
          ${list.map((p) => {
            const prof = getUserProfile(p.name);
            return `
              <button type="button" data-pp="edit-profile" data-key="${esc(p.key)}"
                class="btn-tap w-full p-3 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-[#E7E0D4] dark:border-white/10 hover:border-terracotta flex items-center justify-between gap-3 text-left">
                <div class="flex items-center gap-3 min-w-0">
                  <span class="w-10 h-10 rounded-xl inline-flex items-center justify-center font-display text-sm font-extrabold text-white shrink-0 shadow-xs" style="background:${prof.color};">
                    ${esc(prof.initials)}
                  </span>
                  <div class="min-w-0">
                    <div class="text-sm font-extrabold text-ink dark:text-white truncate">${esc(p.name)}</div>
                    <div class="text-[11px] text-inkMuted dark:text-white/55 tabular-nums">${p.rated} valoraciones · ${p.cooks} cocinados</div>
                  </div>
                </div>
                <svg class="w-4 h-4 text-inkMuted shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m9 18 6-6-6-6"/></svg>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    openModal({
      title: 'Perfiles de Cocina',
      subtitle: 'Cada persona puede valorar y marcar sus recetas favoritas',
      bodyHtml,
      actions: [{ label: 'Cerrar' }],
    });

    const bodyEl = document.getElementById('modal-body');
    const newInp = document.getElementById('pp-new-profile-input');
    const createProfile = () => {
      const val = (newInp?.value || '').trim();
      if (!val) return;
      const key = val.toLowerCase();
      if (!userProfiles[key]) {
        userProfiles[key] = {
          name: val,
          color: getProfileColor(val),
          initials: computeDefaultInitials(val),
          updatedAtMs: Date.now(),
        };
        saveProfilesLocal();
      }
      if (!frequentDiners.some((x) => normName(x) === key)) {
        frequentDiners.push(val);
        try { localStorage.setItem(KEYS.DINERS, JSON.stringify(frequentDiners)); } catch (e) {}
      }
      renderActiveTab();
      renderProfiles();
      showToast(`Perfil ${val} añadido`, 'success');
    };
    newInp?.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') { ev.preventDefault(); createProfile(); }
    });
    bodyEl.onclick = (e) => {
      const el = e.target.closest('[data-pp]');
      if (!el) return;
      if (el.dataset.pp === 'create-profile') createProfile();
      else if (el.dataset.pp === 'edit-profile') {
        editingKey = el.dataset.key;
        tempColor = ''; tempInitials = ''; tempRename = ''; tempMergeTarget = '';
        renderProfiles();
      }
    };
  };

  renderProfiles();
}

// =========================================================================
// 10. CRONÓMETRO EN VIVO Y SONIDO DE TEMPORIZADOR
// =========================================================================
function getTimerElapsedMs() {
  const base = Number(cookTimer.elapsedMs) || 0;
  if (cookTimer.running && cookTimer.startedAtMs) {
    return base + Math.max(0, Date.now() - cookTimer.startedAtMs);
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
    hdrBtn.classList.toggle('hidden', !cookTimer.running);
  }
}

function ensureTimerTick() {
  updateTimerDisplays();
  if (cookTimer.running && !timerIntervalId) {
    timerIntervalId = setInterval(updateTimerDisplays, 1000);
  } else if (!cookTimer.running && timerIntervalId) {
    clearInterval(timerIntervalId);
    timerIntervalId = null;
  }
}

function toggleCookTimer() {
  if (cookTimer.running) {
    cookTimer.elapsedMs = getTimerElapsedMs();
    cookTimer.running = false;
    cookTimer.startedAtMs = null;
  } else {
    cookTimer.running = true;
    cookTimer.startedAtMs = Date.now();
    cookTimer.recipeId = draft.recipeId;
    uiState.timerOpen = true;
  }
  saveTimerLocal();
  ensureTimerTick();
  if (uiState.activeTab === 'cook' && typeof renderCookTab === 'function') renderCookTab();
}

function resetCookTimer() {
  cookTimer = { running: false, startedAtMs: null, elapsedMs: 0, recipeId: '' };
  saveTimerLocal();
  ensureTimerTick();
  if (uiState.activeTab === 'cook' && typeof renderCookTab === 'function') renderCookTab();
}

function applyCookTimerToDuration() {
  const ms = getTimerElapsedMs();
  if (ms < 5000) { showToast('Inicia el cronómetro primero', 'neutral'); return; }
  const mins = Math.max(1, Math.min(600, Math.round(ms / 60000)));
  draft.duration = mins;
  cookTimer = { running: false, startedAtMs: null, elapsedMs: 0, recipeId: '' };
  uiState.timerOpen = false;
  saveDraftLocal();
  saveTimerLocal();
  ensureTimerTick();
  if (typeof renderCookTab === 'function') renderCookTab();
  showToast(`Tiempo fijado en ${mins} min`, 'success');
}

function playKitchenDoneAlert() {
  try { if (navigator.vibrate) navigator.vibrate([180, 90, 220, 90, 220]); } catch (e) {}
  if (!kitchenToolsState.timerSound) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [587.33, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      gain.gain.setValueAtTime(0.001, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.18, now + i * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.30);
    });
  } catch (e) {}
}

// =========================================================================
// 11. ANALÍTICA BASE (RANGO DE COCINA, ANTIGÜEDAD Y CALENDARIO)
// =========================================================================
const CHEF_RANK_TIERS = [
  { level: 1, minCooks: 0,   title: 'Pinche de Cocina',  tagline: 'Encendiendo los primeros fogones',       accent: '#73675F', accent2: '#524842', icon: 'egg' },
  { level: 2, minCooks: 5,   title: 'Aprendiz de Sabor', tagline: 'Tus primeros platos fijos en marcha',    accent: '#0F766E', accent2: '#115E59', icon: 'bowl' },
  { level: 3, minCooks: 12,  title: 'Cocinero Casero',   tagline: 'Ya improvisas con soltura entre semana', accent: '#3F6B43', accent2: '#234226', icon: 'pan' },
  { level: 4, minCooks: 25,  title: 'Salsero Oficial',   tagline: 'Control total de tiempos y puntos',      accent: '#2563EB', accent2: '#1E3A8A', icon: 'pasta' },
  { level: 5, minCooks: 45,  title: 'Sous-Chef',         tagline: 'Recetario consolidado y técnica fina',   accent: '#7C3AED', accent2: '#4C1D95', icon: 'pot' },
  { level: 6, minCooks: 75,  title: 'Jefe de Partida',   tagline: 'Clavas cada receta casi sin mirar',      accent: '#D98A1C', accent2: '#92400E', icon: 'oven' },
  { level: 7, minCooks: 120, title: 'Chef de Casa',      tagline: 'Tu cocina compite con cualquier bistró', accent: '#C2412D', accent2: '#7F2316', icon: 'chili' },
  { level: 8, minCooks: 180, title: 'Estrella Michelin', tagline: 'Leyenda absoluta de los fogones',        accent: '#F59E0B', accent2: '#B45309', icon: 'crown' },
];

function computeChefRank(logs = cookHistory) {
  return memoizedCompute(`chefRank:${dataVersion}:${recipes.length}:${getLogsMemoKey(logs)}`, () => {
    const list = Array.isArray(logs) ? logs : [];
    const totalCooks = list.length;
    const totalMins = list.reduce((s, m) => s + (Number(m.duration) || 0), 0);
    const totalHours = Number((totalMins / 60).toFixed(1));
    const countsByRec = {};
    list.forEach((m) => { countsByRec[m.recipeId] = (countsByRec[m.recipeId] || 0) + 1; });
    const uniqueCooked = Object.keys(countsByRec).length;
    const totalCollection = Math.max(uniqueCooked, recipes.length || 0);
    const collectionPct = totalCollection > 0 ? Math.min(100, Math.round((uniqueCooked / totalCollection) * 100)) : 0;
    const masteredRecipes = Object.values(countsByRec).filter((c) => c >= 3).length;

    let idx = 0;
    for (let i = 0; i < CHEF_RANK_TIERS.length; i++) {
      if (totalCooks >= CHEF_RANK_TIERS[i].minCooks) idx = i;
      else break;
    }
    const current = CHEF_RANK_TIERS[idx];
    const next = CHEF_RANK_TIERS[idx + 1] || null;
    const isMaxRank = !next;
    const remainingCooks = next ? Math.max(0, next.minCooks - totalCooks) : 0;
    const span = next ? Math.max(1, next.minCooks - current.minCooks) : 1;
    const progressPct = isMaxRank ? 100 : Math.min(100, Math.max(4, Math.round(((totalCooks - current.minCooks) / span) * 100)));

    return {
      level: current.level,
      title: current.title,
      tagline: current.tagline,
      tier: current,
      nextTier: next,
      isMaxRank,
      totalCooks,
      totalHours,
      uniqueCooked,
      totalCollection,
      collectionPct,
      masteredRecipes,
      remainingCooks,
      progressPct,
      tiers: CHEF_RANK_TIERS,
    };
  });
}

function openChefRanksModal(logs = cookHistory, scopeLabel = 'Todo el recetario') {
  const rank = computeChefRank(logs);
  const t = rank.tier;
  const bodyHtml = `
    <div class="space-y-4">
      <div class="trophy-hall-hero cover-sheen rounded-[22px] p-4 text-white">
        <div class="flex items-center justify-between gap-3 relative z-10">
          <div class="flex items-center gap-3 min-w-0">
            <span class="chef-rank-emblem is-lg" style="background: linear-gradient(135deg, ${t.accent}, ${t.accent2});">
              ${recipeIconSvg(t.icon, 'w-6 h-6 text-white')}
            </span>
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="px-2 py-0.5 rounded-md bg-white/15 border border-white/20 text-[10px] font-extrabold uppercase tracking-wider text-amber-200">Nv. ${rank.level}</span>
                <span class="text-[10.5px] font-semibold text-white/65 truncate">${esc(scopeLabel)}</span>
              </div>
              <div class="font-display text-lg font-extrabold leading-tight truncate mt-0.5">${esc(rank.title)}</div>
              <div class="text-[11px] text-white/70 truncate mt-0.5">${esc(rank.tagline)}</div>
            </div>
          </div>
          <div class="hero-stat-plaque is-gold shrink-0">
            <div class="font-display text-xl font-extrabold text-amber-300 tabular-nums leading-none">${rank.totalCooks}</div>
            <div class="text-[9px] font-bold uppercase tracking-wider text-amber-100/80 mt-1">Platos</div>
          </div>
        </div>

        <div class="mt-3.5 relative z-10 space-y-1.5">
          <div class="flex items-center justify-between text-[11px] font-bold">
            <span class="text-white/80">${rank.isMaxRank ? '¡Rango máximo alcanzado!' : `Próximo: ${esc(rank.nextTier.title)}`}</span>
            <span class="text-amber-300 tabular-nums">${rank.isMaxRank ? '100%' : `${rank.totalCooks} / ${rank.nextTier.minCooks}`}</span>
          </div>
          <div class="chef-rank-track is-on-dark">
            <div class="chef-rank-fill" style="width:${rank.progressPct}%; background: linear-gradient(90deg, ${t.accent}, #FBBF24);"></div>
          </div>
        </div>
      </div>

      <div class="space-y-2">
        <div class="px-0.5 text-[11px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55">
          Escalera de Cocina (${rank.tiers.length} niveles)
        </div>
        <div class="space-y-2">
          ${rank.tiers.map((tier) => {
            const unlocked = rank.totalCooks >= tier.minCooks;
            const isCurrent = tier.level === rank.level;
            const missing = Math.max(0, tier.minCooks - rank.totalCooks);
            return `
              <div class="chef-tier-row ${isCurrent ? 'is-current' : (unlocked ? '' : 'is-locked')}">
                <div class="flex items-center gap-2.5 min-w-0">
                  <span class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                    style="background:${unlocked ? `linear-gradient(135deg, ${tier.accent}, ${tier.accent2})` : 'rgba(148,163,184,0.22)'}; color:${unlocked ? '#FFFFFF' : 'rgba(100,116,139,0.75)'};">
                    ${recipeIconSvg(tier.icon, 'w-4 h-4')}
                  </span>
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5">
                      <span class="text-xs sm:text-sm font-extrabold text-ink dark:text-white truncate">${esc(tier.title)}</span>
                      <span class="text-[10px] font-extrabold text-inkMuted dark:text-white/50 tabular-nums shrink-0">Nv. ${tier.level}</span>
                    </div>
                    <div class="text-[10.5px] text-inkMuted dark:text-white/55 truncate mt-0.5">${esc(tier.tagline)}</div>
                  </div>
                </div>
                <div class="shrink-0 text-right tabular-nums">
                  ${isCurrent
                    ? `<span class="px-2 py-0.5 rounded-lg bg-terracotta text-white text-[10px] font-extrabold">Actual</span>`
                    : unlocked
                      ? `<span class="px-2 py-0.5 rounded-lg bg-emeraldBrand/12 text-emeraldBrand dark:text-emerald-300 text-[10px] font-extrabold">✓ ${tier.minCooks}+</span>`
                      : `<span class="px-2 py-0.5 rounded-lg bg-black/[0.05] dark:bg-white/10 text-inkMuted dark:text-white/55 text-[10px] font-bold">Faltan ${missing}</span>`}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `;

  openModal({
    title: 'Rangos de Cocina',
    subtitle: 'Progresión por platos cocinados en tu recetario',
    bodyHtml,
    actions: [{ label: 'Cerrar', className: 'btn-tap px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-pine dark:bg-terracotta text-white' }],
  });
}

function getLatestCookDateISO(recipeId) {
  let latest = '';
  cookHistory.forEach((m) => {
    if (m.recipeId !== recipeId) return;
    const iso = normalizeDateToISO(m.date, m.createdAtMs);
    if (iso && (!latest || iso > latest)) latest = iso;
  });
  return latest || null;
}

function getDaysSinceLastCook(recipeId) {
  const latestIso = getLatestCookDateISO(recipeId);
  if (!latestIso) return null;
  const parts = latestIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!parts) return 0;
  const matchMid = new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3])).getTime();
  const now = new Date();
  const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.max(0, Math.round((todayMid - matchMid) / 86400000));
}

function formatDustyLabel(days) {
  if (days === null) return 'Sin estrenar';
  if (days === 0) return 'Cocinado hoy';
  if (days === 1) return 'Hace 1 día';
  if (days < 30) return `Hace ${days} días`;
  const months = Math.floor(days / 30);
  return months === 1 ? 'Hace 1 mes' : `Hace ${months} meses`;
}

function computeDustyRecipesRanking() {
  return memoizedCompute(`dustyRec:${dataVersion}:${todayISO()}`, () => {
    const cooked = [];
    const unplayed = [];
    recipes.forEach((r) => {
      const logs = cookHistory.filter((m) => m.recipeId === r.id);
      const avgInfo = getRecipeAverageRating(r);
      if (logs.length === 0) {
        unplayed.push({ recipe: r, cooks: 0, days: null, lastDate: null, avgRating: avgInfo.avg, avgCount: avgInfo.count });
      } else {
        const days = getDaysSinceLastCook(r.id);
        const lastDate = getLatestCookDateISO(r.id) || logs[0].date;
        cooked.push({ recipe: r, cooks: logs.length, days: days ?? 0, lastDate, avgRating: avgInfo.avg, avgCount: avgInfo.count });
      }
    });
    cooked.sort((a, b) => (b.days - a.days) || (a.cooks - b.cooks));
    unplayed.sort((a, b) => (b.avgRating - a.avgRating) || (b.avgCount - a.avgCount) || a.recipe.name.localeCompare(b.recipe.name, 'es'));
    return { cooked, unplayed };
  });
}

function computeActivityHeatmap(logs) {
  return memoizedCompute(`heatmapRec:${dataVersion}:${todayISO()}:${getLogsMemoKey(logs)}`, () => {
    const byDay = {};
    (logs || []).forEach((m) => {
      const iso = String(m.date || '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return;
      if (!byDay[iso]) byDay[iso] = [];
      byDay[iso].push(m);
    });
    const pad2 = (n) => String(n).padStart(2, '0');
    const toIso = (dt) => `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
    const now = new Date();
    const endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startDate = new Date(endDate.getTime());
    startDate.setDate(startDate.getDate() - 364);

    let cur = new Date(startDate.getTime());
    let activeDays = 0;
    let totalInRange = 0;
    let curWeekStreak = 0;
    let maxWeekStreak = 0;
    let weekHas = false;

    while (cur <= endDate) {
      const iso = toIso(cur);
      const cnt = (byDay[iso] || []).length;
      if (cnt > 0) {
        activeDays += 1;
        totalInRange += cnt;
        weekHas = true;
      }
      if (cur.getDay() === 0 || cur.getTime() === endDate.getTime()) {
        if (weekHas) {
          curWeekStreak += 1;
          if (curWeekStreak > maxWeekStreak) maxWeekStreak = curWeekStreak;
        } else {
          curWeekStreak = 0;
        }
        weekHas = false;
      }
      cur.setDate(cur.getDate() + 1);
    }

    return { byDay, activeDays, totalInRange, maxWeekStreak };
  });
}
