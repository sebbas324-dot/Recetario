// =========================================================================
// RECETARIO v1.0 — Módulo Lazy: Utilidades de Cocina (Decisor, Temporizador, Conversor y Escalador)
// =========================================================================

// =========================================================================
// 1. TEMPORIZADOR DE COCINA (BUCLE + DOM EN VIVO)
// =========================================================================
function ensureKitchenTimerLoop() {
  if (kitchenToolsState.timerRunning && !kitchenTimerIntervalId) {
    kitchenTimerIntervalId = setInterval(() => {
      if (!kitchenToolsState.timerRunning) return;
      if (kitchenToolsState.timerRemainingSec > 0) {
        kitchenToolsState.timerRemainingSec -= 1;
        updateKitchenTimerDom();
        if (kitchenToolsState.timerRemainingSec === 0) {
          kitchenToolsState.timerRunning = false;
          clearInterval(kitchenTimerIntervalId);
          kitchenTimerIntervalId = null;
          playKitchenDoneAlert();
          if (document.getElementById('kt-timer-display')) {
            renderKitchenToolsModal();
          } else {
            showToast('¡Tiempo de cocina terminado!', 'milestone');
          }
        }
      }
    }, 1000);
  } else if (!kitchenToolsState.timerRunning && kitchenTimerIntervalId) {
    clearInterval(kitchenTimerIntervalId);
    kitchenTimerIntervalId = null;
  }
}

function formatKitchenCountdown(totalSec) {
  const sec = Math.max(0, Math.floor(Number(totalSec) || 0));
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = sec % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(rem)}` : `${pad(mins)}:${pad(rem)}`;
}

function updateKitchenTimerDom() {
  const disp = document.getElementById('kt-timer-display');
  const bar = document.getElementById('kt-timer-bar');
  const sec = Math.max(0, kitchenToolsState.timerRemainingSec);
  if (disp) {
    disp.textContent = formatKitchenCountdown(sec);
    disp.className = `font-display text-5xl font-extrabold tabular-nums tracking-tight ${
      sec === 0 ? 'text-coralBrand animate-pulse' : sec <= 30 ? 'text-coralBrand' : sec <= 120 ? 'text-goldBrand' : 'text-ink dark:text-white'
    }`;
  }
  if (bar) {
    const pct = Math.max(0, Math.min(100, Math.round((sec / Math.max(1, kitchenToolsState.timerPresetSec)) * 100)));
    bar.style.width = `${pct}%`;
    bar.className = `h-full rounded-full transition-all duration-500 ${
      sec <= 30 ? 'bg-coralBrand' : sec <= 120 ? 'bg-goldBrand' : 'bg-terracotta'
    }`;
  }
}

// =========================================================================
// 2. DECISOR "¿QUÉ COCINO HOY?"
// =========================================================================
function getRecipePickerCandidates() {
  const maxTime = kitchenToolsState.pickQuickOnly ? 15 : (Number(kitchenToolsState.pickMaxTime) || 0);
  const cat = kitchenToolsState.pickCategory || 'all';
  const method = kitchenToolsState.pickMethod || 'all';
  const diff = kitchenToolsState.pickDifficulty || 'all';

  let list = recipes.filter((r) => {
    if (kitchenToolsState.pickOnlyFavs && !isRecipeFavoriteByAny(r)) return false;
    if (kitchenToolsState.pickMainOnly && (r.category === 'Bebidas' || r.category === 'Salsas')) return false;
    if (cat !== 'all' && r.category !== cat) return false;
    if (method !== 'all' && !(Array.isArray(r.methods) && r.methods.includes(method))) return false;
    if (diff !== 'all' && (r.difficulty || 'Fácil') !== diff) return false;
    if (maxTime > 0) {
      const dur = getRecipeTotalMin(r);
      if (maxTime === 61) {
        if (dur <= 45) return false;
      } else if (dur > maxTime) {
        return false;
      }
    }
    return true;
  });

  if (kitchenToolsState.pickDustyFirst) {
    list = [...list].sort((a, b) => {
      const dA = getDaysSinceLastCook(a.id);
      const dB = getDaysSinceLastCook(b.id);
      const sA = dA === null ? 99999 : dA;
      const sB = dB === null ? 99999 : dB;
      return sB - sA;
    });
  }
  return list;
}

// =========================================================================
// 3. CONVERSOR DE MEDIDAS Y TEMPERATURAS
// =========================================================================
const KITCHEN_CONVERSIONS = [
  { id: 'cup_flour',  label: 'Tazas de harina',        unitIn: 'taza(s)',  factor: 120,   unitOut: 'g',  hint: '1 taza = 120 g' },
  { id: 'cup_sugar',  label: 'Tazas de azúcar',        unitIn: 'taza(s)',  factor: 200,   unitOut: 'g',  hint: '1 taza = 200 g' },
  { id: 'cup_butter', label: 'Tazas de mantequilla',   unitIn: 'taza(s)',  factor: 227,   unitOut: 'g',  hint: '1 taza = 227 g' },
  { id: 'cup_liquid', label: 'Tazas de líquido/leche', unitIn: 'taza(s)',  factor: 240,   unitOut: 'ml', hint: '1 taza = 240 ml' },
  { id: 'cup_oats',   label: 'Tazas de avena',         unitIn: 'taza(s)',  factor: 90,    unitOut: 'g',  hint: '1 taza = 90 g' },
  { id: 'cup_rice',   label: 'Tazas de arroz crudo',   unitIn: 'taza(s)',  factor: 185,   unitOut: 'g',  hint: '1 taza = 185 g' },
  { id: 'tbsp_ml',    label: 'Cucharadas (tbsp)',      unitIn: 'cda(s)',   factor: 15,    unitOut: 'ml', hint: '1 cda = 15 ml' },
  { id: 'tsp_ml',     label: 'Cucharaditas (tsp)',     unitIn: 'cdta(s)',  factor: 5,     unitOut: 'ml', hint: '1 cdta = 5 ml' },
  { id: 'oz_g',       label: 'Onzas (oz → g)',         unitIn: 'oz',       factor: 28.35, unitOut: 'g',  hint: '1 oz = 28,35 g' },
  { id: 'lb_g',       label: 'Libras (lb → g)',        unitIn: 'lb',       factor: 453.6, unitOut: 'g',  hint: '1 lb = 453,6 g' },
];

function formatConvResult(val) {
  const n = Number(val) || 0;
  if (Math.abs(n - Math.round(n)) < 0.05) return String(Math.round(n));
  return (Math.round(n * 10) / 10).toString().replace('.', ',');
}

// =========================================================================
// 4. MODAL PRINCIPAL DE UTILIDADES DE COCINA
// =========================================================================
function openKitchenToolsModal(initialTab = null) {
  if (initialTab) kitchenToolsState.activeTab = initialTab;
  renderKitchenToolsModal();
}

function renderKitchenToolsModal() {
  const tab = kitchenToolsState.activeTab || 'picker';
  const tabsDef = [
    { id: 'picker',    label: '¿Qué cocino?' },
    { id: 'timer',     label: 'Timer' },
    { id: 'converter', label: 'Medidas' },
    { id: 'scaler',    label: 'Escalar' },
  ];

  let contentHtml = '';

  if (tab === 'picker') {
    const candidates = getRecipePickerCandidates();
    const picked = kitchenToolsState.pickedRecipeId
      ? candidates.find((c) => c.id === kitchenToolsState.pickedRecipeId)
      : null;

    const timeOpts = [
      { v: 0, l: 'Cualq.' },
      { v: 15, l: '≤15m' },
      { v: 30, l: '≤30m' },
      { v: 45, l: '≤45m' },
      { v: 61, l: '45m+' },
    ];

    contentHtml = `
      <div class="space-y-3.5">
        <div class="p-3.5 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-[#E7E0D4] dark:border-white/10 space-y-3">
          <div>
            <div class="text-[10.5px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55 mb-1.5">Tiempo disponible</div>
            <div class="grid grid-cols-5 gap-1">
              ${timeOpts.map((o) => `
                <button type="button" data-kt="pick-time" data-val="${o.v}"
                  class="btn-tap h-8 rounded-lg text-[11px] font-extrabold border ${
                    kitchenToolsState.pickMaxTime === o.v
                      ? 'bg-pine dark:bg-terracotta text-white border-transparent'
                      : 'bg-canvas dark:bg-surfaceDark text-ink dark:text-white/80 border-black/[0.06] dark:border-white/10'
                  }">${o.l}</button>
              `).join('')}
            </div>
          </div>

          <div>
            <div class="text-[10.5px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55 mb-1.5">Categoría</div>
            <div class="flex flex-wrap gap-1">
              <button type="button" data-kt="pick-cat" data-val="all"
                class="btn-tap px-2.5 h-7 rounded-lg text-[11px] font-bold border ${
                  kitchenToolsState.pickCategory === 'all'
                    ? 'bg-pine dark:bg-terracotta text-white border-transparent'
                    : 'bg-canvas dark:bg-surfaceDark text-ink dark:text-white/80 border-black/[0.06] dark:border-white/10'
                }">Todas</button>
              ${RECIPE_CATEGORIES.map((c) => `
                <button type="button" data-kt="pick-cat" data-val="${esc(c)}"
                  class="btn-tap px-2.5 h-7 rounded-lg text-[11px] font-bold border ${
                    kitchenToolsState.pickCategory === c
                      ? 'bg-pine dark:bg-terracotta text-white border-transparent'
                      : 'bg-canvas dark:bg-surfaceDark text-ink dark:text-white/80 border-black/[0.06] dark:border-white/10'
                  }">${esc(c)}</button>
              `).join('')}
            </div>
          </div>

          <div>
            <div class="text-[10.5px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55 mb-1.5">Método</div>
            <div class="flex flex-wrap gap-1">
              <button type="button" data-kt="pick-method" data-val="all"
                class="btn-tap px-2.5 h-7 rounded-lg text-[11px] font-bold border ${
                  kitchenToolsState.pickMethod === 'all'
                    ? 'bg-terracotta text-white border-transparent'
                    : 'bg-canvas dark:bg-surfaceDark text-ink dark:text-white/80 border-black/[0.06] dark:border-white/10'
                }">Todos</button>
              ${COOK_METHODS.map((m) => `
                <button type="button" data-kt="pick-method" data-val="${esc(m)}"
                  class="btn-tap px-2.5 h-7 rounded-lg text-[11px] font-bold border ${
                    kitchenToolsState.pickMethod === m
                      ? 'bg-terracotta text-white border-transparent'
                      : 'bg-canvas dark:bg-surfaceDark text-ink dark:text-white/80 border-black/[0.06] dark:border-white/10'
                  }">${esc(m)}</button>
              `).join('')}
            </div>
          </div>

          <div>
            <div class="text-[10.5px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55 mb-1.5">Dificultad</div>
            <div class="grid grid-cols-4 gap-1">
              <button type="button" data-kt="pick-diff" data-val="all"
                class="btn-tap h-7 rounded-lg text-[11px] font-bold border ${
                  (!kitchenToolsState.pickDifficulty || kitchenToolsState.pickDifficulty === 'all')
                    ? 'bg-pine dark:bg-terracotta text-white border-transparent'
                    : 'bg-canvas dark:bg-surfaceDark text-ink dark:text-white/80 border-black/[0.06] dark:border-white/10'
                }">Todas</button>
              ${DIFFICULTY_LEVELS.map((d) => `
                <button type="button" data-kt="pick-diff" data-val="${esc(d)}"
                  class="btn-tap h-7 rounded-lg text-[11px] font-bold border ${
                    kitchenToolsState.pickDifficulty === d
                      ? 'bg-pine dark:bg-terracotta text-white border-transparent'
                      : 'bg-canvas dark:bg-surfaceDark text-ink dark:text-white/80 border-black/[0.06] dark:border-white/10'
                  }">${esc(d)}</button>
              `).join('')}
            </div>
          </div>

          <div class="flex flex-wrap gap-1.5 pt-0.5">
            <button type="button" data-kt="pick-toggle-quick"
              class="btn-tap px-2.5 py-1 rounded-xl text-[11px] font-extrabold border ${
                kitchenToolsState.pickQuickOnly || kitchenToolsState.pickMaxTime === 15
                  ? 'bg-terracotta text-white border-transparent shadow-xs'
                  : 'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/30'
              }">
              ⚡ Solo rápidas (≤15m)
            </button>
            <button type="button" data-kt="pick-toggle-main"
              class="btn-tap px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
                kitchenToolsState.pickMainOnly
                  ? 'bg-pine dark:bg-terracotta text-white border-transparent'
                  : 'bg-canvas dark:bg-surfaceDark text-inkMuted dark:text-white/70 border-black/[0.07] dark:border-white/10'
              }">
              Sin bebidas ni salsas
            </button>
            <button type="button" data-kt="pick-toggle-fav"
              class="btn-tap px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
                kitchenToolsState.pickOnlyFavs
                  ? 'bg-goldBrand text-white border-transparent'
                  : 'bg-canvas dark:bg-surfaceDark text-inkMuted dark:text-white/70 border-black/[0.07] dark:border-white/10'
              }">
              ★ Solo favoritas
            </button>
            <button type="button" data-kt="pick-toggle-dusty"
              class="btn-tap px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
                kitchenToolsState.pickDustyFirst
                  ? 'bg-emeraldBrand text-white border-transparent'
                  : 'bg-canvas dark:bg-surfaceDark text-inkMuted dark:text-white/70 border-black/[0.07] dark:border-white/10'
              }">
              Priorizar olvidadas
            </button>
          </div>
        </div>

        <button type="button" data-kt="roll-recipe" ${candidates.length === 0 || kitchenToolsState.isRollingRecipe ? 'disabled' : ''}
          class="btn-tap btn-primary-pro w-full py-3 px-4 rounded-2xl text-white font-display font-extrabold text-sm flex items-center justify-center gap-2 disabled:opacity-50">
          <span>${kitchenToolsState.isRollingRecipe ? 'Eligiendo receta...' : `Elegir al azar entre ${candidates.length} ${candidates.length === 1 ? 'receta' : 'recetas'}`}</span>
        </button>

        ${picked ? (() => {
          const hasPhoto = hasPhotoRef(picked.coverPhoto);
          return `
            <div class="cover-sheen ${hasPhoto ? 'recipe-cover-has-photo' : ''} p-4 rounded-2xl text-white shadow-elevated anim-in relative"
              style="background: linear-gradient(135deg, ${picked.color}, ${picked.color2 || picked.color});">
              ${hasPhoto
                ? `<img ${renderPhotoImgAttrs(picked.coverPhoto, 'recipe-cover-img')} alt="${esc(picked.name)}" />`
                : `<div class="cover-watermark">${recipeIconSvg(picked.icon, 'w-20 h-20')}</div>`}
              <div class="text-[10px] font-extrabold uppercase tracking-[0.14em] text-amber-200 relative z-10">${kitchenToolsState.isRollingRecipe ? 'Sorteando...' : 'Menú elegido'}</div>
              <div class="mt-2 flex items-center gap-3 relative z-10">
                ${!hasPhoto ? `
                  <div class="w-11 h-11 rounded-2xl bg-white/20 border border-white/25 flex items-center justify-center shrink-0">
                    ${recipeIconSvg(picked.icon, 'w-6 h-6')}
                  </div>
                ` : ''}
                <div class="min-w-0">
                  <div class="font-display text-lg font-extrabold leading-tight truncate">${esc(picked.name)}</div>
                  <div class="text-[11px] text-white/85 mt-0.5">${esc(picked.category || 'Receta')} · ${getRecipeTotalMin(picked)} min · ${formatDustyLabel(getDaysSinceLastCook(picked.id))}</div>
                </div>
              </div>
              ${!kitchenToolsState.isRollingRecipe ? `
                <div class="mt-3 flex items-center gap-2 relative z-10">
                  <button type="button" data-kt="launch-picked" data-recipe-id="${esc(picked.id)}"
                    class="btn-tap flex-1 py-2 px-3 rounded-xl bg-white text-pine text-xs font-extrabold shadow-xs">
                    Cocinar ahora
                  </button>
                  <button type="button" data-kt="sheet-picked" data-recipe-id="${esc(picked.id)}"
                    class="btn-tap py-2 px-3 rounded-xl bg-black/30 border border-white/20 text-white text-xs font-bold">
                    Ver receta
                  </button>
                </div>
              ` : ''}
            </div>
          `;
        })() : ''}

        <div class="space-y-1.5">
          <div class="text-[11px] font-bold text-inkMuted dark:text-white/55 px-0.5">
            ${candidates.length > 0 ? `Opciones compatibles (${candidates.length})` : 'Ninguna receta cumple esos filtros'}
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pr-0.5">
            ${candidates.map((c) => `
              <button type="button" data-kt="sheet-picked" data-recipe-id="${esc(c.id)}"
                class="btn-tap p-2 rounded-xl bg-white dark:bg-surfaceDarkAlt border border-black/[0.06] dark:border-white/10 flex items-center gap-2.5 text-left hover:border-terracotta">
                <span class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style="background:${c.color}18; color:${c.color};">
                  ${recipeIconSvg(c.icon, 'w-4 h-4')}
                </span>
                <div class="min-w-0 flex-1">
                  <div class="text-xs font-extrabold text-ink dark:text-white truncate">${isRecipeFavoriteByAny(c) ? '★ ' : ''}${esc(c.name)}</div>
                  <div class="text-[10px] text-inkMuted dark:text-white/55 truncate">${getRecipeTotalMin(c)} min · ${formatDustyLabel(getDaysSinceLastCook(c.id))}</div>
                </div>
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  } else if (tab === 'timer') {
    const presets = [
      { s: 180, l: '3m' }, { s: 300, l: '5m' }, { s: 600, l: '10m' },
      { s: 900, l: '15m' }, { s: 1200, l: '20m' }, { s: 1800, l: '30m' },
    ];
    const sec = Math.max(0, kitchenToolsState.timerRemainingSec);
    const pct = Math.max(0, Math.min(100, Math.round((sec / Math.max(1, kitchenToolsState.timerPresetSec)) * 100)));

    contentHtml = `
      <div class="space-y-4">
        <div class="p-6 rounded-[24px] bg-white dark:bg-surfaceDarkAlt border border-[#E7E0D4] dark:border-white/10 text-center space-y-4">
          <div class="flex items-center justify-between text-[11px]">
            <span class="font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55">Temporizador de cocina</span>
            <button type="button" data-kt="timer-sound"
              class="btn-tap px-2.5 py-1 rounded-lg font-bold border ${
                kitchenToolsState.timerSound
                  ? 'bg-emeraldBrand/12 text-emeraldBrand dark:text-emerald-300 border-emeraldBrand/25'
                  : 'bg-canvas dark:bg-surfaceDark text-inkMuted border-black/[0.08] dark:border-white/10'
              }">
              ${kitchenToolsState.timerSound ? 'Sonido: Sí' : 'Silencio'}
            </button>
          </div>

          <div id="kt-timer-display" class="font-display text-5xl font-extrabold tabular-nums tracking-tight ${sec <= 30 ? 'text-coralBrand' : sec <= 120 ? 'text-goldBrand' : 'text-ink dark:text-white'}">
            ${formatKitchenCountdown(sec)}
          </div>

          <div class="h-2.5 w-full rounded-full bg-black/[0.07] dark:bg-white/10 overflow-hidden">
            <div id="kt-timer-bar" class="h-full rounded-full transition-all duration-500 ${sec <= 30 ? 'bg-coralBrand' : sec <= 120 ? 'bg-goldBrand' : 'bg-terracotta'}" style="width:${pct}%"></div>
          </div>

          <div class="grid grid-cols-6 gap-1 pt-1">
            ${presets.map((p) => `
              <button type="button" data-kt="timer-preset" data-val="${p.s}"
                class="btn-tap h-8 rounded-lg text-[11px] font-extrabold tabular-nums border ${
                  kitchenToolsState.timerPresetSec === p.s
                    ? 'bg-pine dark:bg-terracotta text-white border-transparent'
                    : 'bg-canvas dark:bg-surfaceDark text-ink dark:text-white/80 border-black/[0.06] dark:border-white/10'
                }">${p.l}</button>
            `).join('')}
          </div>

          <div class="flex items-center justify-center gap-2">
            <button type="button" data-kt="timer-adjust" data-delta="-60" class="btn-tap px-3 h-8 rounded-lg bg-canvas dark:bg-surfaceDark border border-black/[0.08] dark:border-white/12 text-xs font-extrabold">−1 min</button>
            <button type="button" data-kt="timer-adjust" data-delta="60" class="btn-tap px-3 h-8 rounded-lg bg-canvas dark:bg-surfaceDark border border-black/[0.08] dark:border-white/12 text-xs font-extrabold">+1 min</button>
            <button type="button" data-kt="timer-adjust" data-delta="300" class="btn-tap px-3 h-8 rounded-lg bg-canvas dark:bg-surfaceDark border border-black/[0.08] dark:border-white/12 text-xs font-extrabold">+5 min</button>
          </div>

          <div class="grid grid-cols-2 gap-2 pt-1">
            <button type="button" data-kt="timer-toggle"
              class="btn-tap py-3 rounded-xl font-extrabold text-xs text-white ${kitchenToolsState.timerRunning ? 'bg-amber-500' : 'bg-terracotta'}">
              ${kitchenToolsState.timerRunning ? 'Pausar' : (sec === 0 ? 'Reiniciar e iniciar' : 'Iniciar')}
            </button>
            <button type="button" data-kt="timer-reset"
              class="btn-tap py-3 rounded-xl bg-pine dark:bg-white text-white dark:text-pine font-extrabold text-xs">
              Reiniciar ↻
            </button>
          </div>
        </div>
      </div>
    `;
  } else if (tab === 'converter') {
    const activeConv = KITCHEN_CONVERSIONS.find((c) => c.id === kitchenToolsState.convKind) || KITCHEN_CONVERSIONS[0];
    const amt = Math.max(0, Number(kitchenToolsState.convAmount) || 0);
    const outVal = formatConvResult(amt * activeConv.factor);
    const tempC = Number(kitchenToolsState.convTempC) || 180;
    const tempF = Math.round((tempC * 9) / 5 + 32);

    contentHtml = `
      <div class="space-y-4">
        <!-- Conversor de volumen/peso -->
        <div class="p-4 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-[#E7E0D4] dark:border-white/10 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55">Tazas, cucharas y onzas</span>
            <span class="text-[10.5px] font-bold text-terracotta">${esc(activeConv.hint)}</span>
          </div>

          <div class="flex flex-wrap gap-1.5">
            ${KITCHEN_CONVERSIONS.map((c) => `
              <button type="button" data-kt="conv-kind" data-val="${c.id}"
                class="btn-tap px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
                  activeConv.id === c.id
                    ? 'bg-pine dark:bg-terracotta text-white border-transparent'
                    : 'bg-canvas dark:bg-surfaceDark text-ink dark:text-white/80 border-black/[0.07] dark:border-white/10'
                }">${esc(c.label)}</button>
            `).join('')}
          </div>

          <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2 pt-1">
            <div class="p-2.5 rounded-xl bg-canvas dark:bg-surfaceDark border border-black/[0.08] dark:border-white/12 text-center">
              <input id="kt-conv-amount" type="number" inputmode="decimal" step="0.25" min="0" value="${esc(kitchenToolsState.convAmount)}"
                class="w-full bg-transparent text-center font-display text-xl font-extrabold text-ink dark:text-white outline-none tabular-nums" />
              <div class="text-[10px] font-bold text-inkMuted dark:text-white/55">${esc(activeConv.unitIn)}</div>
            </div>
            <span class="font-display text-lg font-extrabold text-terracotta">=</span>
            <div class="p-2.5 rounded-xl bg-terracotta/10 border border-terracotta/25 text-center">
              <div id="kt-conv-result" class="font-display text-xl font-extrabold text-terracotta tabular-nums">${outVal}</div>
              <div class="text-[10px] font-bold text-terracotta/80">${esc(activeConv.unitOut)}</div>
            </div>
          </div>

          <div class="grid grid-cols-5 gap-1">
            ${[0.25, 0.5, 1, 1.5, 2].map((v) => `
              <button type="button" data-kt="conv-preset" data-val="${v}"
                class="btn-tap h-8 rounded-lg text-[11px] font-extrabold tabular-nums border ${
                  Number(kitchenToolsState.convAmount) === v
                    ? 'bg-terracotta text-white border-transparent'
                    : 'bg-canvas dark:bg-surfaceDark text-inkMuted dark:text-white/70 border-black/[0.06] dark:border-white/10'
                }">${v}</button>
            `).join('')}
          </div>
        </div>

        <!-- Conversor de horno °C ↔ °F -->
        <div class="p-4 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-[#E7E0D4] dark:border-white/10 space-y-3">
          <div class="text-[11px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55">Horno / Air fryer (°C ↔ °F)</div>
          <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <div class="p-2.5 rounded-xl bg-canvas dark:bg-surfaceDark border border-black/[0.08] dark:border-white/12 text-center">
              <input id="kt-temp-c" type="number" inputmode="numeric" value="${tempC}"
                class="w-full bg-transparent text-center font-display text-xl font-extrabold text-ink dark:text-white outline-none tabular-nums" />
              <div class="text-[10px] font-bold text-inkMuted dark:text-white/55">°C (Celsius)</div>
            </div>
            <span class="font-display text-lg font-extrabold text-goldBrand">⇄</span>
            <div class="p-2.5 rounded-xl bg-amber-500/12 border border-amber-500/30 text-center">
              <div id="kt-temp-f" class="font-display text-xl font-extrabold text-amber-800 dark:text-amber-300 tabular-nums">${tempF} °F</div>
              <div class="text-[10px] font-bold text-amber-700/80 dark:text-amber-200/70">Fahrenheit</div>
            </div>
          </div>
          <div class="grid grid-cols-5 gap-1">
            ${[160, 180, 190, 200, 220].map((c) => `
              <button type="button" data-kt="temp-preset" data-val="${c}"
                class="btn-tap h-8 rounded-lg text-[11px] font-extrabold tabular-nums border ${
                  tempC === c
                    ? 'bg-goldBrand text-white border-transparent'
                    : 'bg-canvas dark:bg-surfaceDark text-inkMuted dark:text-white/70 border-black/[0.06] dark:border-white/10'
                }">${c}°C</button>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  } else {
    // Escalador libre rápido
    const fromR = Math.max(1, Number(kitchenToolsState.scalerFrom) || 2);
    const toR = Math.max(1, Number(kitchenToolsState.scalerTo) || 4);
    const factor = toR / fromR;
    const parsed = parseIngredientsText(kitchenToolsState.scalerText);

    contentHtml = `
      <div class="space-y-3.5">
        <div class="p-3.5 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-[#E7E0D4] dark:border-white/10 space-y-3">
          <div class="grid grid-cols-2 gap-2.5">
            <div class="p-2.5 rounded-xl bg-canvas dark:bg-surfaceDark border border-black/[0.07] dark:border-white/10 flex items-center justify-between">
              <span class="text-[11px] font-bold text-inkMuted dark:text-white/60">Original</span>
              <div class="inline-flex items-center gap-1">
                <button type="button" data-kt="sc-from" data-delta="-1" class="btn-tap w-7 h-7 rounded-lg bg-white dark:bg-surfaceDarkAlt border border-black/[0.08] dark:border-white/12 font-extrabold">−</button>
                <span class="w-6 text-center text-xs font-extrabold tabular-nums">${fromR}</span>
                <button type="button" data-kt="sc-from" data-delta="1" class="btn-tap w-7 h-7 rounded-lg bg-white dark:bg-surfaceDarkAlt border border-black/[0.08] dark:border-white/12 font-extrabold">+</button>
              </div>
            </div>
            <div class="p-2.5 rounded-xl bg-terracotta/10 border border-terracotta/25 flex items-center justify-between">
              <span class="text-[11px] font-bold text-terracotta">Objetivo</span>
              <div class="inline-flex items-center gap-1">
                <button type="button" data-kt="sc-to" data-delta="-1" class="btn-tap w-7 h-7 rounded-lg bg-white dark:bg-surfaceDark border border-terracotta/25 font-extrabold">−</button>
                <span class="w-6 text-center text-xs font-extrabold text-terracotta tabular-nums">${toR}</span>
                <button type="button" data-kt="sc-to" data-delta="1" class="btn-tap w-7 h-7 rounded-lg bg-white dark:bg-surfaceDark border border-terracotta/25 font-extrabold">+</button>
              </div>
            </div>
          </div>

          <div>
            <label for="kt-scaler-input" class="block text-[11px] font-bold text-inkMuted dark:text-white/55 mb-1">Pega los ingredientes (uno por línea)</label>
            <textarea id="kt-scaler-input" rows="4" class="w-full input-pro rounded-xl p-2.5 text-xs leading-relaxed text-ink dark:text-white outline-none resize-none">${esc(kitchenToolsState.scalerText)}</textarea>
          </div>
        </div>

        <div class="p-3.5 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-[#E7E0D4] dark:border-white/10 space-y-2">
          <div class="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55">
            <span>Resultado escalado (×${formatConvResult(factor)})</span>
            <span>${toR} rac.</span>
          </div>
          <div id="kt-scaler-output" class="space-y-1.5">
            ${parsed.map((ing) => {
              const sq = formatScaledQty(ing.qty, factor);
              const badge = [sq, ing.unit].filter(Boolean).join(' ');
              return `
                <div class="flex items-center justify-between gap-2 py-1.5 px-2.5 rounded-xl bg-canvas/80 dark:bg-surfaceDark text-xs">
                  <span class="font-semibold text-ink dark:text-white truncate">${esc(ing.item)}</span>
                  ${badge ? `<span class="font-extrabold text-terracotta dark:text-amber-300 tabular-nums shrink-0">${esc(badge)}</span>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }

  const bodyHtml = `
    <div class="space-y-4">
      <div class="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-[#E2DACE] dark:border-white/12">
        ${tabsDef.map((t) => `
          <button type="button" data-kt="tab" data-val="${t.id}"
            class="btn-tap py-2 px-1 rounded-xl text-[11px] font-extrabold truncate ${
              tab === t.id ? 'bg-pine dark:bg-terracotta text-white shadow-xs' : 'text-inkMuted dark:text-white/65'
            }">${t.label}</button>
        `).join('')}
      </div>
      ${contentHtml}
    </div>
  `;

  openModal({
    title: 'Utilidades de Cocina',
    subtitle: 'Decisor de menú, temporizador, conversor y escalador rápido',
    bodyHtml,
    actions: [{ label: 'Cerrar' }],
  });

  const bodyEl = document.getElementById('modal-body');

  // Listeners live para conversor y escalador sin perder el foco
  document.getElementById('kt-conv-amount')?.addEventListener('input', (e) => {
    kitchenToolsState.convAmount = e.target.value;
    const activeConv = KITCHEN_CONVERSIONS.find((c) => c.id === kitchenToolsState.convKind) || KITCHEN_CONVERSIONS[0];
    const outEl = document.getElementById('kt-conv-result');
    if (outEl) outEl.textContent = formatConvResult((Number(e.target.value) || 0) * activeConv.factor);
  });

  document.getElementById('kt-temp-c')?.addEventListener('input', (e) => {
    const c = Number(e.target.value) || 0;
    kitchenToolsState.convTempC = c;
    const outEl = document.getElementById('kt-temp-f');
    if (outEl) outEl.textContent = `${Math.round((c * 9) / 5 + 32)} °F`;
  });

  document.getElementById('kt-scaler-input')?.addEventListener('input', (e) => {
    kitchenToolsState.scalerText = e.target.value;
    const fromR = Math.max(1, Number(kitchenToolsState.scalerFrom) || 2);
    const toR = Math.max(1, Number(kitchenToolsState.scalerTo) || 4);
    const factor = toR / fromR;
    const outEl = document.getElementById('kt-scaler-output');
    if (outEl) {
      outEl.innerHTML = parseIngredientsText(kitchenToolsState.scalerText).map((ing) => {
        const sq = formatScaledQty(ing.qty, factor);
        const badge = [sq, ing.unit].filter(Boolean).join(' ');
        return `
          <div class="flex items-center justify-between gap-2 py-1.5 px-2.5 rounded-xl bg-canvas/80 dark:bg-surfaceDark text-xs">
            <span class="font-semibold text-ink dark:text-white truncate">${esc(ing.item)}</span>
            ${badge ? `<span class="font-extrabold text-terracotta dark:text-amber-300 tabular-nums shrink-0">${esc(badge)}</span>` : ''}
          </div>
        `;
      }).join('');
    }
  });

  bodyEl.onclick = (e) => {
    const el = e.target.closest('[data-kt]');
    if (!el) return;
    const act = el.dataset.kt;

    if (act === 'tab') {
      kitchenToolsState.activeTab = el.dataset.val;
      renderKitchenToolsModal();
    } else if (act === 'pick-time') {
      const v = Number(el.dataset.val) || 0;
      kitchenToolsState.pickMaxTime = v;
      kitchenToolsState.pickQuickOnly = v === 15;
      kitchenToolsState.pickedRecipeId = null;
      renderKitchenToolsModal();
    } else if (act === 'pick-diff') {
      kitchenToolsState.pickDifficulty = el.dataset.val || 'all';
      kitchenToolsState.pickedRecipeId = null;
      renderKitchenToolsModal();
    } else if (act === 'pick-toggle-quick') {
      const next = !(kitchenToolsState.pickQuickOnly || kitchenToolsState.pickMaxTime === 15);
      kitchenToolsState.pickQuickOnly = next;
      kitchenToolsState.pickMaxTime = next ? 15 : 0;
      kitchenToolsState.pickedRecipeId = null;
      renderKitchenToolsModal();
    } else if (act === 'pick-toggle-main') {
      kitchenToolsState.pickMainOnly = !kitchenToolsState.pickMainOnly;
      kitchenToolsState.pickedRecipeId = null;
      renderKitchenToolsModal();
    } else if (act === 'pick-cat') {
      kitchenToolsState.pickCategory = el.dataset.val || 'all';
      kitchenToolsState.pickedRecipeId = null;
      renderKitchenToolsModal();
    } else if (act === 'pick-method') {
      kitchenToolsState.pickMethod = el.dataset.val || 'all';
      kitchenToolsState.pickedRecipeId = null;
      renderKitchenToolsModal();
    } else if (act === 'pick-toggle-fav') {
      kitchenToolsState.pickOnlyFavs = !kitchenToolsState.pickOnlyFavs;
      kitchenToolsState.pickedRecipeId = null;
      renderKitchenToolsModal();
    } else if (act === 'pick-toggle-dusty') {
      kitchenToolsState.pickDustyFirst = !kitchenToolsState.pickDustyFirst;
      renderKitchenToolsModal();
    } else if (act === 'roll-recipe') {
      const candidates = getRecipePickerCandidates();
      if (candidates.length === 0) return;
      if (candidates.length === 1) {
        kitchenToolsState.pickedRecipeId = candidates[0].id;
        renderKitchenToolsModal();
        return;
      }
      kitchenToolsState.isRollingRecipe = true;
      let steps = 0;
      const totalSteps = 8;
      const iv = setInterval(() => {
        steps += 1;
        const pool = kitchenToolsState.pickDustyFirst && steps >= totalSteps
          ? candidates.slice(0, Math.max(1, Math.ceil(candidates.length * 0.55)))
          : candidates;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        kitchenToolsState.pickedRecipeId = pick.id;
        if (steps >= totalSteps) {
          clearInterval(iv);
          kitchenToolsState.isRollingRecipe = false;
        }
        if (kitchenToolsState.activeTab === 'picker') renderKitchenToolsModal();
      }, 75);
    } else if (act === 'launch-picked') {
      const r = getRecipeById(el.dataset.recipeId);
      draft = createEmptyCookDraft(r.id);
      saveDraftLocal();
      closeModal();
      switchTab('cook', { resetScroll: true });
      showToast(`Listo para cocinar: ${r.name}`, 'success');
    } else if (act === 'sheet-picked') {
      pushCurrentModalToStack(() => openKitchenToolsModal('picker'));
      openRecipeSheetModal(el.dataset.recipeId);
    } else if (act === 'timer-preset') {
      const secVal = Number(el.dataset.val) || 600;
      kitchenToolsState.timerPresetSec = secVal;
      kitchenToolsState.timerRemainingSec = secVal;
      kitchenToolsState.timerRunning = false;
      ensureKitchenTimerLoop();
      saveKitchenToolsLocal();
      renderKitchenToolsModal();
    } else if (act === 'timer-adjust') {
      const delta = Number(el.dataset.delta) || 0;
      const next = Math.max(60, Math.min(7200, kitchenToolsState.timerRemainingSec + delta));
      kitchenToolsState.timerRemainingSec = next;
      if (!kitchenToolsState.timerRunning || next > kitchenToolsState.timerPresetSec) {
        kitchenToolsState.timerPresetSec = next;
      }
      saveKitchenToolsLocal();
      renderKitchenToolsModal();
    } else if (act === 'timer-toggle') {
      if (kitchenToolsState.timerRemainingSec <= 0) {
        kitchenToolsState.timerRemainingSec = kitchenToolsState.timerPresetSec;
      }
      kitchenToolsState.timerRunning = !kitchenToolsState.timerRunning;
      ensureKitchenTimerLoop();
      renderKitchenToolsModal();
    } else if (act === 'timer-reset') {
      kitchenToolsState.timerRunning = false;
      kitchenToolsState.timerRemainingSec = kitchenToolsState.timerPresetSec;
      ensureKitchenTimerLoop();
      renderKitchenToolsModal();
    } else if (act === 'timer-sound') {
      kitchenToolsState.timerSound = !kitchenToolsState.timerSound;
      saveKitchenToolsLocal();
      renderKitchenToolsModal();
    } else if (act === 'conv-kind') {
      kitchenToolsState.convKind = el.dataset.val || 'cup_flour';
      renderKitchenToolsModal();
    } else if (act === 'conv-preset') {
      kitchenToolsState.convAmount = Number(el.dataset.val) || 1;
      renderKitchenToolsModal();
    } else if (act === 'temp-preset') {
      kitchenToolsState.convTempC = Number(el.dataset.val) || 180;
      renderKitchenToolsModal();
    } else if (act === 'sc-from') {
      kitchenToolsState.scalerFrom = Math.max(1, Math.min(24, (Number(kitchenToolsState.scalerFrom) || 2) + Number(el.dataset.delta)));
      renderKitchenToolsModal();
    } else if (act === 'sc-to') {
      kitchenToolsState.scalerTo = Math.max(1, Math.min(24, (Number(kitchenToolsState.scalerTo) || 4) + Number(el.dataset.delta)));
      renderKitchenToolsModal();
    }
  };
}
