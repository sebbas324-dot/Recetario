// =========================================================================
// RECETARIO v1.2 — Centro de Cocina Premium (Bento Grid + 6 Herramientas)
// =========================================================================

// =========================================================================
// 1. MULTI-TEMPORIZADOR (HASTA 3 SIMULTÁNEOS + ANILLO SVG + HEADER LIVE)
// =========================================================================
function getActiveKitchenTimers() {
  if (!Array.isArray(kitchenToolsState.timers) || kitchenToolsState.timers.length === 0) {
    kitchenToolsState.timers = [
      { id: 't1', label: 'Temporizador 1', presetSec: 600, remainingSec: 600, running: false },
    ];
  }
  return kitchenToolsState.timers;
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
  const timers = getActiveKitchenTimers();
  timers.forEach((t) => {
    const disp = document.getElementById(`kt-td-${t.id}`);
    const ring = document.getElementById(`kt-tr-${t.id}`);
    const sec = Math.max(0, t.remainingSec);
    if (disp) {
      disp.textContent = formatKitchenCountdown(sec);
      disp.className = `font-display text-sm font-extrabold tabular-nums leading-none ${
        sec === 0 ? 'text-coralBrand animate-pulse' : sec <= 30 ? 'text-coralBrand' : 'text-ink dark:text-white'
      }`;
    }
    if (ring) {
      const circ = 2 * Math.PI * 36;
      const frac = Math.max(0, Math.min(1, sec / Math.max(1, t.presetSec)));
      ring.style.strokeDashoffset = String((circ * (1 - frac)).toFixed(2));
      ring.style.stroke = sec <= 30 ? '#C93B2B' : sec <= 120 ? '#D98A1C' : '#C2412D';
    }
  });

  const running = timers.filter((t) => t.running).sort((a, b) => a.remainingSec - b.remainingSec);

  // Actualiza pill en vivo del Bento Grid si está abierto
  const bentoTimerEl = document.getElementById('kt-bento-timer-live');
  if (bentoTimerEl && running.length > 0) {
    bentoTimerEl.textContent = `⏱ ${formatKitchenCountdown(running[0].remainingSec)}${running.length > 1 ? ` (+${running.length - 1})` : ''}`;
  }

  // Actualiza pill en vivo en la barra superior de la app
  updateHeaderMultiTimerPill(running);
}

function updateHeaderMultiTimerPill(runningList = null) {
  const running = Array.isArray(runningList)
    ? runningList
    : getActiveKitchenTimers().filter((t) => t.running).sort((a, b) => a.remainingSec - b.remainingSec);

  let btn = document.getElementById('btn-header-multitimer');
  if (!btn) {
    const anchor = document.getElementById('btn-kitchen-tools') || document.getElementById('btn-theme-toggle');
    if (!anchor || !anchor.parentElement) return;
    btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btn-header-multitimer';
    btn.className = 'btn-tap header-sync-pill hidden inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold tabular-nums border transition-all bg-emerald-500/25 border-emerald-300/45 text-emerald-100';
    btn.title = 'Abrir Multi-Temporizador';
    btn.setAttribute('aria-label', 'Multi-Temporizador activo');
    btn.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse shrink-0"></span><span id="header-multitimer-text">00:00</span>`;
    btn.addEventListener('click', () => openKitchenToolsModal('timer'));
    anchor.parentElement.insertBefore(btn, anchor);
  }

  const txtEl = document.getElementById('header-multitimer-text');
  if (running.length > 0) {
    const first = running[0];
    if (txtEl) {
      txtEl.textContent = `${formatKitchenCountdown(first.remainingSec)}${running.length > 1 ? ` +${running.length - 1}` : ''}`;
    }
    btn.classList.remove('hidden');
  } else {
    btn.classList.add('hidden');
  }
}

function ensureKitchenTimerLoop() {
  const timers = getActiveKitchenTimers();
  const anyRunning = timers.some((t) => t.running);
  updateKitchenTimerDom();

  if (anyRunning && !kitchenTimerIntervalId) {
    kitchenTimerIntervalId = setInterval(() => {
      const list = getActiveKitchenTimers();
      let finishedLabel = '';
      let stillRunning = false;

      list.forEach((t) => {
        if (!t.running) return;
        if (t.remainingSec > 0) {
          t.remainingSec -= 1;
          if (t.remainingSec === 0) {
            t.running = false;
            finishedLabel = t.label || 'Temporizador';
          } else {
            stillRunning = true;
          }
        } else {
          t.running = false;
        }
      });

      updateKitchenTimerDom();

      if (finishedLabel) {
        playKitchenDoneAlert();
        showToast(`⏱ ¡Terminó: ${finishedLabel}!`, 'milestone');
        if (document.getElementById('kt-multitimer-root')) {
          renderKitchenToolsModal();
        }
      }

      if (!stillRunning) {
        clearInterval(kitchenTimerIntervalId);
        kitchenTimerIntervalId = null;
      }
    }, 1000);
  } else if (!anyRunning && kitchenTimerIntervalId) {
    clearInterval(kitchenTimerIntervalId);
    kitchenTimerIntervalId = null;
  }
}

// Función global para lanzar un temporizador con nombre desde Chuleta o desde pasos de receta
window.startNamedKitchenTimer = function startNamedKitchenTimer(minutes, label = 'Cocina', { openModalAfter = false } = {}) {
  const sec = Math.max(10, Math.round((Number(minutes) || 5) * 60));
  const timers = getActiveKitchenTimers();
  let target = timers.find((t) => !t.running);

  if (!target) {
    if (timers.length < 3) {
      target = { id: 't_' + Date.now().toString(36), label, presetSec: sec, remainingSec: sec, running: true };
      timers.push(target);
    } else {
      target = timers[timers.length - 1];
      target.label = label;
      target.presetSec = sec;
      target.remainingSec = sec;
      target.running = true;
    }
  } else {
    target.label = label;
    target.presetSec = sec;
    target.remainingSec = sec;
    target.running = true;
  }

  saveKitchenToolsLocal();
  ensureKitchenTimerLoop();
  showToast(`⏱ ${label}: ${minutes} min en marcha`, 'success');
  if (openModalAfter) {
    openKitchenToolsModal('timer');
  }
};

// =========================================================================
// 2. DECISOR "¿QUÉ COCINO HOY?" + ANTOJOS RÁPIDOS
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
// 3. EN MI NEVERA (BUSCADOR MULTI-INGREDIENTE)
// =========================================================================
const FRIDGE_QUICK_CHIPS = [
  'pollo', 'huevo', 'queso', 'patata', 'tomate', 'atún',
  'aguacate', 'pasta', 'arroz', 'jamón', 'leche', 'plátano',
  'avena', 'chocolate', 'pimiento', 'cebolla', 'salmón', 'calabacín'
];

function computeFridgeMatches(selectedTerms) {
  const terms = (selectedTerms || []).map((t) => normName(t)).filter(Boolean);
  if (terms.length === 0) return [];

  return recipes.map((r) => {
    const ings = Array.isArray(r.ingredients) ? r.ingredients : [];
    const ingStrings = ings.map((i) => normName(typeof i === 'string' ? i : i.item));
    const fullBlob = `${normName(r.name)} ${ingStrings.join(' ')}`;

    const matched = terms.filter((term) => fullBlob.includes(term));
    if (matched.length === 0) return null;

    const ingHitCount = ingStrings.filter((s) => terms.some((t) => s.includes(t))).length;
    const missingCount = Math.max(0, ings.length - ingHitCount);
    const pct = Math.round((matched.length / terms.length) * 100);
    return { recipe: r, matched, matchedCount: matched.length, missingCount, pct, totalMin: getRecipeTotalMin(r) };
  })
    .filter(Boolean)
    .sort((a, b) =>
      (b.matchedCount - a.matchedCount)
      || (a.missingCount - b.missingCount)
      || (a.totalMin - b.totalMin)
    );
}

// =========================================================================
// 4. LISTA DEL SÚPER UNIFICADA (SUMA CANTIDADES DE VARIAS RECETAS)
// =========================================================================
function buildUnifiedShoppingItems() {
  const plan = Array.isArray(kitchenToolsState.shoppingPlan) ? kitchenToolsState.shoppingPlan : [];
  const map = new Map();

  plan.forEach((entry) => {
    const r = recipes.find((x) => x.id === entry.recipeId);
    if (!r) return;
    const baseServ = Math.max(1, Number(r.servings) || 2);
    const targetServ = Math.max(1, Number(entry.servings) || baseServ);
    const factor = targetServ / baseServ;

    (r.ingredients || []).forEach((ing) => {
      const isObj = ing && typeof ing === 'object';
      const rawName = isObj ? String(ing.item || '').trim() : String(ing || '').trim();
      if (!rawName) return;
      const unit = isObj ? String(ing.unit || '').trim().toLowerCase() : '';
      const qty = isObj && ing.qty !== null && ing.qty !== undefined && !isNaN(ing.qty)
        ? Number(ing.qty) * factor
        : null;

      const normItem = rawName.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
      const key = `${normItem}|${unit}`;

      if (!map.has(key)) {
        map.set(key, {
          key,
          item: rawName,
          unit,
          qty: qty !== null ? qty : null,
          recipes: [r.name],
        });
      } else {
        const cur = map.get(key);
        if (qty !== null) cur.qty = (cur.qty || 0) + qty;
        if (!cur.recipes.includes(r.name)) cur.recipes.push(r.name);
      }
    });
  });

  return Array.from(map.values()).sort((a, b) => a.item.localeCompare(b.item, 'es'));
}

function getShoppingPendingTotal() {
  const checkedSet = new Set(kitchenToolsState.shoppingCheckedKeys || []);
  const fromRec = buildUnifiedShoppingItems().filter((it) => !checkedSet.has(it.key)).length;
  const fromExtras = (kitchenToolsState.shoppingExtras || []).filter((ex) => !ex.checked).length;
  return fromRec + fromExtras;
}

// =========================================================================
// 5. CONVERSOR PRO (ML ⇄ G POR DENSIDAD, TAZAS, HORNO→AIR FRYER, MOLDES)
// =========================================================================
const ML_G_DENSITIES = [
  { id: 'leche',      label: 'Leche',          density: 1.03, note: '100 ml ≈ 103 g' },
  { id: 'agua',       label: 'Agua / Caldo',   density: 1.00, note: '100 ml = 100 g' },
  { id: 'aceite',     label: 'Aceite oliva',   density: 0.92, note: '100 ml ≈ 92 g' },
  { id: 'nata',       label: 'Nata líquida',   density: 0.99, note: '100 ml ≈ 99 g' },
  { id: 'yogur',      label: 'Yogur natural',  density: 1.04, note: '100 ml ≈ 104 g' },
  { id: 'miel',       label: 'Miel / Sirope',  density: 1.42, note: '100 ml ≈ 142 g' },
  { id: 'condensada', label: 'Leche condens.', density: 1.30, note: '100 ml ≈ 130 g' },
  { id: 'soja',       label: 'Salsa de soja',  density: 1.15, note: '100 ml ≈ 115 g' },
  { id: 'mantequilla',label: 'Manteq. fundida',density: 0.91, note: '100 ml ≈ 91 g' },
  { id: 'harina',     label: 'Harina trigo',   density: 0.53, note: '100 ml ≈ 53 g' },
  { id: 'azucar',     label: 'Azúcar blanco',  density: 0.85, note: '100 ml ≈ 85 g' },
];

const KITCHEN_CONVERSIONS = [
  { id: 'cup_flour',  label: 'Tazas harina',        unitIn: 'taza(s)',  factor: 120,   unitOut: 'g',  hint: '1 taza = 120 g' },
  { id: 'cup_sugar',  label: 'Tazas azúcar',        unitIn: 'taza(s)',  factor: 200,   unitOut: 'g',  hint: '1 taza = 200 g' },
  { id: 'cup_butter', label: 'Tazas mantequilla',   unitIn: 'taza(s)',  factor: 227,   unitOut: 'g',  hint: '1 taza = 227 g' },
  { id: 'cup_liquid', label: 'Tazas líquido/leche', unitIn: 'taza(s)',  factor: 240,   unitOut: 'ml', hint: '1 taza = 240 ml' },
  { id: 'cup_oats',   label: 'Tazas avena',         unitIn: 'taza(s)',  factor: 90,    unitOut: 'g',  hint: '1 taza = 90 g' },
  { id: 'cup_rice',   label: 'Tazas arroz',         unitIn: 'taza(s)',  factor: 185,   unitOut: 'g',  hint: '1 taza = 185 g' },
  { id: 'tbsp_ml',    label: 'Cucharadas (tbsp)',   unitIn: 'cda(s)',   factor: 15,    unitOut: 'ml', hint: '1 cda = 15 ml' },
  { id: 'tsp_ml',     label: 'Cucharaditas (tsp)',  unitIn: 'cdta(s)',  factor: 5,     unitOut: 'ml', hint: '1 cdta = 5 ml' },
  { id: 'oz_g',       label: 'Onzas (oz → g)',      unitIn: 'oz',       factor: 28.35, unitOut: 'g',  hint: '1 oz = 28,35 g' },
  { id: 'lb_g',       label: 'Libras (lb → g)',     unitIn: 'lb',       factor: 453.6, unitOut: 'g',  hint: '1 lb = 453,6 g' },
];

function formatConvResult(val) {
  const n = Number(val) || 0;
  if (Math.abs(n - Math.round(n)) < 0.05) return String(Math.round(n));
  return (Math.round(n * 10) / 10).toString().replace('.', ',');
}

// =========================================================================
// 6. CHULETA DE COCINA (HUEVOS, AIR FRYER Y SUSTITUCIONES)
// =========================================================================
const CHEAT_EGGS = [
  { label: 'Pasado por agua', desc: 'Clara tierna y yema totalmente líquida', min: 4 },
  { label: 'Mollet (ramen)',  desc: 'Clara firme y yema cremosa que corre',    min: 6 },
  { label: 'Cremoso / Firme', desc: 'Yema melosa tipo ensalada o tosta',       min: 8 },
  { label: 'Huevo duro',      desc: 'Completamente cuajado sin halo verde',    min: 10 },
];

const CHEAT_AIRFRYER = [
  { item: 'Patatas gajo / bastón', temp: '200 °C', min: 18, tip: 'Agitar a mitad con 1 cda AOVE' },
  { item: 'Pechuga de pollo',      temp: '190 °C', min: 11, tip: 'Voltear al min 6, reposar 2 min' },
  { item: 'Alitas de pollo',       temp: '195 °C', min: 20, tip: 'Secar piel + pizca maicena' },
  { item: 'Salmón en lomos',       temp: '190 °C', min: 10, tip: 'Sin precalentar en exceso' },
  { item: 'Brócoli / calabacín',   temp: '195 °C', min: 9,  tip: 'Espaciar para que doren' },
  { item: 'Re-calentar pizza',     temp: '180 °C', min: 4,  tip: 'Base crujiente como recién hecha' },
];

const CHEAT_SUBS = [
  { title: 'Sin nata para cocinar', sub: 'Mezcla 150 ml leche + 50 g queso crema o mantequilla fundida.' },
  { title: 'Sin huevo (repostería)', sub: 'Por cada huevo: medio plátano maduro machacado o 60 g de yogur natural.' },
  { title: 'Sin levadura química', sub: '1 cdta levadura = 1/4 cdta bicarbonato + 1/2 cdta zumo de limón o vinagre.' },
  { title: 'Sin mantequilla', sub: '100 g mantequilla = 80 ml aceite de oliva suave o girasol.' },
  { title: 'Sin buttermilk (suero)', sub: '240 ml leche + 1 cda zumo de limón o vinagre; reposar 10 min.' },
  { title: 'Sin maicena (espesar)', sub: '1 cda maicena = 2 cdas harina de trigo normal (cocinar 2 min extra).' },
];

// =========================================================================
// 7. MODAL PRINCIPAL: CENTRO DE COCINA (BENTO GRID + 6 SUB-VISTAS)
// =========================================================================
function openKitchenToolsModal(initialTab = null) {
  kitchenToolsState.activeTab = initialTab || 'home';
  renderKitchenToolsModal();
}

function renderKitchenToolsModal() {
  const tab = kitchenToolsState.activeTab || 'home';
  const timers = getActiveKitchenTimers();
  const runningTimers = timers.filter((t) => t.running).sort((a, b) => a.remainingSec - b.remainingSec);
  const shopPending = getShoppingPendingTotal();

  const metaByTab = {
    home:       { title: 'Centro de Cocina',      sub: 'Herramientas rápidas para decidir, calcular y cocinar' },
    picker:     { title: '¿Qué cocino hoy?',      sub: 'Antojos rápidos o sorteo inteligente entre tus recetas' },
    fridge:     { title: 'En mi nevera',          sub: 'Marca lo que tienes y descubre qué puedes preparar' },
    shopping:   { title: 'Lista del súper',       sub: 'Unifica y suma ingredientes de varias recetas' },
    timer:      { title: 'Multi-Temporizador',    sub: 'Hasta 3 cuentas atrás simultáneas con aviso sonoro' },
    converter:  { title: 'Conversor Pro',         sub: 'ml ⇄ g, tazas, Horno → Air Fryer, moldes y escalador' },
    cheatsheet: { title: 'Chuleta de Cocina',     sub: 'Huevos, Air Fryer con timer directo y sustituciones' },
  };
  const curMeta = metaByTab[tab] || metaByTab.home;

  let bodyHtml = '';

  // -----------------------------------------------------------------------
  // VISTA 0: BENTO GRID HOME
  // -----------------------------------------------------------------------
  if (tab === 'home') {
    const quickCount = recipes.filter((r) => getRecipeTotalMin(r) <= 15).length;
    bodyHtml = `
      <div class="space-y-3">
        <div class="bento-grid">
          <!-- Tarjeta Hero: ¿Qué cocino hoy? -->
          <button type="button" data-kt="open-tool" data-val="picker" class="bento-tile is-hero btn-tap">
            <div class="flex items-start justify-between gap-2 relative z-10 w-full">
              <div class="flex items-center gap-2.5">
                <span class="bento-icon-box bg-amber-400/20 border border-amber-300/35 text-amber-200">
                  ${recipeIconSvg('crown', 'w-5 h-5')}
                </span>
                <div>
                  <div class="font-display text-base font-extrabold leading-tight">¿Qué cocino hoy?</div>
                  <div class="text-[11px] text-white/75 mt-0.5">Antojos rápidos o sorteo entre ${recipes.length} recetas</div>
                </div>
              </div>
              <span class="bento-live-pill bg-amber-400/22 border border-amber-300/35 text-amber-100 shrink-0">⚡ ${quickCount} rápidas</span>
            </div>
          </button>

          <!-- En mi nevera -->
          <button type="button" data-kt="open-tool" data-val="fridge" class="bento-tile btn-tap">
            <div class="flex items-center justify-between gap-2 w-full">
              <span class="bento-icon-box bg-emeraldBrand/12 text-emeraldBrand dark:text-emerald-300">
                ${recipeIconSvg('salad', 'w-5 h-5')}
              </span>
              ${kitchenToolsState.fridgeIngredients.length > 0 ? `<span class="bento-live-pill bg-emeraldBrand/14 text-emeraldBrand dark:text-emerald-300">${kitchenToolsState.fridgeIngredients.length} ing.</span>` : ''}
            </div>
            <div>
              <div class="font-display text-sm font-extrabold text-ink dark:text-white leading-tight">En mi nevera</div>
              <div class="text-[10.5px] text-inkMuted dark:text-white/55 mt-0.5 leading-snug">Busca recetas con lo que tienes</div>
            </div>
          </button>

          <!-- Lista del súper -->
          <button type="button" data-kt="open-tool" data-val="shopping" class="bento-tile btn-tap ${shopPending > 0 ? 'is-live' : ''}">
            <div class="flex items-center justify-between gap-2 w-full">
              <span class="bento-icon-box bg-terracotta/12 text-terracotta">
                <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/><path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.8a1.5 1.5 0 0 0 1.4-1.1L21 8H6"/></svg>
              </span>
              ${shopPending > 0 ? `<span class="bento-live-pill bg-terracotta text-white">${shopPending} ítems</span>` : ''}
            </div>
            <div>
              <div class="font-display text-sm font-extrabold text-ink dark:text-white leading-tight">Lista del súper</div>
              <div class="text-[10.5px] text-inkMuted dark:text-white/55 mt-0.5 leading-snug">Suma varias recetas en 1 lista</div>
            </div>
          </button>

          <!-- Multi-Timer -->
          <button type="button" data-kt="open-tool" data-val="timer" class="bento-tile btn-tap ${runningTimers.length > 0 ? 'is-live' : ''}">
            <div class="flex items-center justify-between gap-2 w-full">
              <span class="bento-icon-box bg-amber-500/14 text-amber-700 dark:text-amber-300">
                <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 2h6"/></svg>
              </span>
              ${runningTimers.length > 0
                ? `<span id="kt-bento-timer-live" class="bento-live-pill bg-emeraldBrand text-white">⏱ ${formatKitchenCountdown(runningTimers[0].remainingSec)}</span>`
                : `<span class="text-[10px] font-bold text-inkMuted dark:text-white/45">Hasta 3</span>`}
            </div>
            <div>
              <div class="font-display text-sm font-extrabold text-ink dark:text-white leading-tight">Multi-Timer</div>
              <div class="text-[10.5px] text-inkMuted dark:text-white/55 mt-0.5 leading-snug">Cuentas atrás con anillo y aviso</div>
            </div>
          </button>

          <!-- Conversor Pro -->
          <button type="button" data-kt="open-tool" data-val="converter" class="bento-tile btn-tap">
            <div class="flex items-center justify-between gap-2 w-full">
              <span class="bento-icon-box bg-blue-500/12 text-blue-600 dark:text-blue-400">
                <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M7 16V4m0 0-3 3m3-3 3 3M17 8v12m0 0 3-3m-3 3-3-3"/></svg>
              </span>
              <span class="bento-live-pill bg-blue-500/12 text-blue-600 dark:text-blue-400">ml ⇄ g</span>
            </div>
            <div>
              <div class="font-display text-sm font-extrabold text-ink dark:text-white leading-tight">Conversor Pro</div>
              <div class="text-[10.5px] text-inkMuted dark:text-white/55 mt-0.5 leading-snug">ml⇄g, tazas, Air Fryer y moldes</div>
            </div>
          </button>

          <!-- Chuleta de Cocina -->
          <button type="button" data-kt="open-tool" data-val="cheatsheet" class="bento-tile col-span-full btn-tap" style="min-height: 4.8rem;">
            <div class="flex items-center justify-between gap-3 w-full">
              <div class="flex items-center gap-3 min-w-0">
                <span class="bento-icon-box bg-violet-500/12 text-violet-600 dark:text-violet-400">
                  ${recipeIconSvg('egg', 'w-5 h-5')}
                </span>
                <div class="min-w-0">
                  <div class="font-display text-sm font-extrabold text-ink dark:text-white leading-tight">Chuleta de Cocina</div>
                  <div class="text-[10.5px] text-inkMuted dark:text-white/55 mt-0.5 truncate">Puntos del huevo, tabla Air Fryer y sustituciones</div>
                </div>
              </div>
              <svg class="w-4 h-4 text-inkMuted shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="m9 18 6-6-6-6"/></svg>
            </div>
          </button>
        </div>
      </div>
    `;

  // -----------------------------------------------------------------------
  // VISTA 1: ¿QUÉ COCINO HOY? (CON ACCESOS DE ANTOJO)
  // -----------------------------------------------------------------------
  } else if (tab === 'picker') {
    const candidates = getRecipePickerCandidates();
    const picked = kitchenToolsState.pickedRecipeId
      ? candidates.find((c) => c.id === kitchenToolsState.pickedRecipeId)
      : null;

    const timeOpts = [
      { v: 0, l: 'Cualq.' }, { v: 15, l: '≤15m' }, { v: 30, l: '≤30m' }, { v: 45, l: '≤45m' }, { v: 61, l: '45m+' },
    ];

    bodyHtml = `
      <div class="space-y-3.5">
        <!-- Accesos rápidos de antojo -->
        <div class="grid grid-cols-2 gap-1.5">
          <button type="button" data-kt="craving" data-val="quick_dinner"
            class="btn-tap p-2.5 rounded-2xl bg-amber-500/12 border border-amber-500/30 text-left">
            <div class="text-xs font-extrabold text-amber-900 dark:text-amber-200">⚡ Cena en ≤15 min</div>
            <div class="text-[10px] text-amber-800/75 dark:text-amber-200/70">Salvavidas exprés</div>
          </button>
          <button type="button" data-kt="craving" data-val="movie"
            class="btn-tap p-2.5 rounded-2xl bg-terracotta/10 border border-terracotta/25 text-left">
            <div class="text-xs font-extrabold text-terracotta">🍿 Picoteo / Peli</div>
            <div class="text-[10px] text-inkMuted dark:text-white/60">Snacks y cenas top</div>
          </button>
          <button type="button" data-kt="craving" data-val="sweet"
            class="btn-tap p-2.5 rounded-2xl bg-violet-500/12 border border-black/[0.06] dark:border-white/10 text-left">
            <div class="text-xs font-extrabold text-violet-600 dark:text-violet-400">🍰 Antojo dulce</div>
            <div class="text-[10px] text-inkMuted dark:text-white/60">Postres del recetario</div>
          </button>
          <button type="button" data-kt="craving" data-val="main"
            class="btn-tap p-2.5 rounded-2xl bg-emeraldBrand/12 border border-emeraldBrand/25 text-left">
            <div class="text-xs font-extrabold text-emeraldBrand dark:text-emerald-300">🥘 Plato fuerte</div>
            <div class="text-[10px] text-inkMuted dark:text-white/60">Comidas de fundamento</div>
          </button>
        </div>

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

          <div class="flex flex-wrap gap-1.5 pt-0.5">
            <button type="button" data-kt="pick-toggle-quick"
              class="btn-tap px-2.5 py-1 rounded-xl text-[11px] font-extrabold border ${
                kitchenToolsState.pickQuickOnly || kitchenToolsState.pickMaxTime === 15
                  ? 'bg-terracotta text-white border-transparent shadow-xs'
                  : 'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/30'
              }">⚡ ≤15m</button>
            <button type="button" data-kt="pick-toggle-main"
              class="btn-tap px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
                kitchenToolsState.pickMainOnly
                  ? 'bg-pine dark:bg-terracotta text-white border-transparent'
                  : 'bg-canvas dark:bg-surfaceDark text-inkMuted dark:text-white/70 border-black/[0.07] dark:border-white/10'
              }">Sin bebidas/salsas</button>
            <button type="button" data-kt="pick-toggle-fav"
              class="btn-tap px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
                kitchenToolsState.pickOnlyFavs
                  ? 'bg-goldBrand text-white border-transparent'
                  : 'bg-canvas dark:bg-surfaceDark text-inkMuted dark:text-white/70 border-black/[0.07] dark:border-white/10'
              }">★ Favoritas</button>
            <button type="button" data-kt="pick-toggle-dusty"
              class="btn-tap px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
                kitchenToolsState.pickDustyFirst
                  ? 'bg-emeraldBrand text-white border-transparent'
                  : 'bg-canvas dark:bg-surfaceDark text-inkMuted dark:text-white/70 border-black/[0.07] dark:border-white/10'
              }">Olvidadas</button>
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
              <div class="flex items-center justify-between gap-2 relative z-10">
                <span class="text-[10px] font-extrabold uppercase tracking-[0.14em] text-amber-200">${kitchenToolsState.isRollingRecipe ? 'Sorteando...' : 'Menú elegido'}</span>
                ${!kitchenToolsState.isRollingRecipe && candidates.length > 1 ? `
                  <button type="button" data-kt="roll-recipe" class="btn-tap px-2 py-0.5 rounded-lg bg-black/30 border border-white/20 text-[10.5px] font-bold text-white">Otra ↻</button>
                ` : ''}
              </div>
              <div class="mt-2 flex items-center gap-3 relative z-10">
                ${!hasPhoto ? `<div class="w-11 h-11 rounded-2xl bg-white/20 border border-white/25 flex items-center justify-center shrink-0">${recipeIconSvg(picked.icon, 'w-6 h-6')}</div>` : ''}
                <div class="min-w-0">
                  <div class="font-display text-lg font-extrabold leading-tight truncate">${esc(picked.name)}</div>
                  <div class="text-[11px] text-white/85 mt-0.5">${esc(picked.category || 'Receta')} · ${getRecipeTotalMin(picked)} min · ${formatDustyLabel(getDaysSinceLastCook(picked.id))}</div>
                </div>
              </div>
              ${!kitchenToolsState.isRollingRecipe ? `
                <div class="mt-3 flex items-center gap-2 relative z-10">
                  <button type="button" data-kt="launch-picked" data-recipe-id="${esc(picked.id)}"
                    class="btn-tap flex-1 py-2 px-3 rounded-xl bg-white text-pine text-xs font-extrabold shadow-xs">Cocinar ahora</button>
                  <button type="button" data-kt="sheet-picked" data-recipe-id="${esc(picked.id)}"
                    class="btn-tap py-2 px-3 rounded-xl bg-black/30 border border-white/20 text-white text-xs font-bold">Ver receta</button>
                </div>
              ` : ''}
            </div>
          `;
        })() : ''}
      </div>
    `;

  // -----------------------------------------------------------------------
  // VISTA 2: EN MI NEVERA (MULTI-INGREDIENTE)
  // -----------------------------------------------------------------------
  } else if (tab === 'fridge') {
    const selTerms = kitchenToolsState.fridgeIngredients || [];
    const selSet = new Set(selTerms.map((x) => normName(x)));
    const matches = computeFridgeMatches(selTerms);

    bodyHtml = `
      <div class="space-y-3.5">
        <div class="p-3.5 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-[#E7E0D4] dark:border-white/10 space-y-3">
          <div class="flex items-center gap-1.5">
            <input id="kt-fridge-input" type="text" maxlength="28" value="${esc(kitchenToolsState.fridgeInput || '')}"
              placeholder="Escribe un ingrediente (ej. pollo, calabacín...)"
              class="flex-1 h-9 input-pro rounded-xl px-3 text-xs font-semibold text-ink dark:text-white outline-none" />
            <button type="button" data-kt="fridge-add"
              class="btn-tap h-9 px-3 rounded-xl bg-pine dark:bg-terracotta text-white text-xs font-extrabold shrink-0">+ Añadir</button>
          </div>

          ${selTerms.length > 0 ? `
            <div class="flex flex-wrap items-center gap-1.5">
              ${selTerms.map((term) => `
                <button type="button" data-kt="fridge-toggle" data-val="${esc(term)}"
                  class="btn-tap inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emeraldBrand text-white text-xs font-extrabold shadow-2xs">
                  <span>${esc(term)}</span>
                  <span class="text-[10px] opacity-80">✕</span>
                </button>
              `).join('')}
              <button type="button" data-kt="fridge-clear" class="btn-tap text-[11px] font-bold text-coralBrand ml-1">Limpiar</button>
            </div>
          ` : ''}

          <div>
            <div class="text-[10px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/50 mb-1.5">Básicos rápidos</div>
            <div class="flex flex-wrap gap-1.5">
              ${FRIDGE_QUICK_CHIPS.map((ch) => {
                const on = selSet.has(normName(ch));
                return `
                  <button type="button" data-kt="fridge-toggle" data-val="${esc(ch)}"
                    class="btn-tap px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
                      on
                        ? 'bg-emeraldBrand/15 border-emeraldBrand text-emeraldBrand dark:text-emerald-300'
                        : 'bg-canvas dark:bg-surfaceDark text-ink dark:text-white/80 border-black/[0.07] dark:border-white/10'
                    }">${on ? '✓ ' : ''}${esc(ch)}</button>
                `;
              }).join('')}
            </div>
          </div>
        </div>

        ${selTerms.length === 0 ? `
          <div class="p-6 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-dashed border-[#DFD8CB] dark:border-white/15 text-center text-xs text-inkMuted dark:text-white/60">
            Marca 2 o 3 ingredientes que tengas en casa para ver qué recetas los aprovechan mejor.
          </div>
        ` : matches.length === 0 ? `
          <div class="p-6 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-dashed border-[#DFD8CB] dark:border-white/15 text-center text-xs text-inkMuted dark:text-white/60">
            No encontré recetas con esos ingredientes exactos. Prueba con términos más generales.
          </div>
        ` : `
          <div class="space-y-2">
            <div class="text-[11px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55 px-0.5">
              Mejores coincidencias (${matches.length})
            </div>
            ${matches.slice(0, 15).map((m) => {
              const r = m.recipe;
              const hasPhoto = hasPhotoRef(r.coverPhoto);
              return `
                <button type="button" data-kt="sheet-from-fridge" data-recipe-id="${esc(r.id)}"
                  class="btn-tap w-full p-2.5 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-black/[0.06] dark:border-white/10 hover:border-emeraldBrand flex items-center gap-3 text-left">
                  ${hasPhoto
                    ? `<img ${renderPhotoImgAttrs(r.coverPhoto, 'recipe-thumb-sm')} alt="${esc(r.name)}" />`
                    : `<span class="w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0" style="background: linear-gradient(135deg, ${r.color}, ${r.color2 || r.color});">${recipeIconSvg(r.icon, 'w-5 h-5')}</span>`}
                  <div class="flex-1 min-w-0">
                    <div class="flex items-center justify-between gap-2">
                      <span class="font-display text-xs sm:text-sm font-extrabold text-ink dark:text-white truncate">${esc(r.name)}</span>
                      <span class="px-1.5 py-0.5 rounded-md text-[10px] font-extrabold tabular-nums shrink-0 ${
                        m.pct === 100 ? 'bg-emeraldBrand/15 text-emeraldBrand dark:text-emerald-300' : 'bg-amber-500/14 text-amber-800 dark:text-amber-300'
                      }">${m.matchedCount}/${selTerms.length}</span>
                    </div>
                    <div class="text-[10.5px] text-inkMuted dark:text-white/55 truncate mt-0.5">
                      Coincide: <strong class="text-ink dark:text-white/85">${esc(m.matched.join(', '))}</strong> · ${m.totalMin} min
                    </div>
                    <div class="fridge-match-bar mt-1.5">
                      <div class="h-full rounded-full bg-emeraldBrand" style="width:${m.pct}%;"></div>
                    </div>
                  </div>
                </button>
              `;
            }).join('')}
          </div>
        `}
      </div>
    `;

  // -----------------------------------------------------------------------
  // VISTA 3: LISTA DEL SÚPER UNIFICADA
  // -----------------------------------------------------------------------
  } else if (tab === 'shopping') {
    const plan = kitchenToolsState.shoppingPlan || [];
    const extras = kitchenToolsState.shoppingExtras || [];
    const checkedSet = new Set(kitchenToolsState.shoppingCheckedKeys || []);
    const unified = buildUnifiedShoppingItems();
    const totalPending = getShoppingPendingTotal();

    bodyHtml = `
      <div class="space-y-3.5">
        <!-- Recetas en el menú -->
        <div class="p-3.5 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-[#E7E0D4] dark:border-white/10 space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55">
              Recetas en la lista (${plan.length})
            </span>
            <button type="button" data-kt="shop-toggle-picker"
              class="btn-tap px-2.5 py-1 rounded-xl bg-terracotta text-white text-[11px] font-extrabold">
              ${kitchenToolsState.shoppingPickerOpen ? 'Listo' : '+ Añadir recetas'}
            </button>
          </div>

          ${plan.length > 0 ? `
            <div class="space-y-1.5">
              ${plan.map((p) => {
                const r = getRecipeById(p.recipeId);
                return `
                  <div class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-canvas/80 dark:bg-surfaceDark">
                    <span class="text-xs font-bold text-ink dark:text-white truncate">${esc(r.name)}</span>
                    <div class="flex items-center gap-1 shrink-0">
                      <button type="button" data-kt="shop-step-serv" data-recipe-id="${esc(p.recipeId)}" data-delta="-1" class="btn-tap w-6 h-6 rounded-md bg-white dark:bg-surfaceDarkAlt border border-black/[0.08] dark:border-white/12 text-xs font-extrabold">−</button>
                      <span class="w-10 text-center text-[11px] font-extrabold tabular-nums">${p.servings} rac</span>
                      <button type="button" data-kt="shop-step-serv" data-recipe-id="${esc(p.recipeId)}" data-delta="1" class="btn-tap w-6 h-6 rounded-md bg-white dark:bg-surfaceDarkAlt border border-black/[0.08] dark:border-white/12 text-xs font-extrabold">+</button>
                      <button type="button" data-kt="shop-remove-rec" data-recipe-id="${esc(p.recipeId)}" class="btn-tap ml-1 text-xs font-bold text-coralBrand">✕</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : `
            <p class="text-[11px] text-inkMuted dark:text-white/55">Añade las recetas que vas a cocinar estos días y sumaré los ingredientes repetidos.</p>
          `}

          ${kitchenToolsState.shoppingPickerOpen ? `
            <div class="pt-2 border-t border-black/[0.06] dark:border-white/[0.08] space-y-2 anim-in">
              <input id="kt-shop-rec-search" type="search" placeholder="Filtrar receta para añadir..."
                class="w-full h-9 input-pro rounded-xl px-3 text-xs font-semibold text-ink dark:text-white outline-none" />
              <div id="kt-shop-rec-pool" class="max-h-44 overflow-y-auto space-y-1">
                ${recipes.map((r) => {
                  const inPlan = plan.some((p) => p.recipeId === r.id);
                  return `
                    <button type="button" data-kt="shop-toggle-rec" data-recipe-id="${esc(r.id)}" data-search="${esc(normName(r.name))}"
                      class="btn-tap w-full px-2.5 py-2 rounded-xl border flex items-center justify-between gap-2 text-left text-xs ${
                        inPlan ? 'bg-terracotta/12 border-terracotta/40 font-extrabold text-terracotta' : 'bg-canvas/60 dark:bg-surfaceDark border-transparent font-semibold text-ink dark:text-white'
                      }">
                      <span class="truncate">${esc(r.name)}</span>
                      <span class="shrink-0">${inPlan ? '✓ Añadida' : '+ Añadir'}</span>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          ` : ''}
        </div>

        <!-- Añadir extra manual -->
        <div class="flex items-center gap-1.5">
          <input id="kt-shop-extra-input" type="text" maxlength="48" placeholder="Añadir artículo suelto (ej. Papel de horno, pan...)"
            class="flex-1 h-9 input-pro rounded-xl px-3 text-xs font-semibold text-ink dark:text-white outline-none" />
          <button type="button" data-kt="shop-add-extra"
            class="btn-tap h-9 px-3 rounded-xl bg-pine dark:bg-terracotta text-white text-xs font-extrabold shrink-0">+ Añadir</button>
        </div>

        <!-- Lista unificada -->
        ${(unified.length > 0 || extras.length > 0) ? `
          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2 px-0.5">
              <span class="text-[11px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55">
                Pendientes (${totalPending})
              </span>
              <div class="flex items-center gap-2">
                <button type="button" data-kt="shop-copy"
                  class="btn-tap px-2.5 py-1 rounded-lg bg-emeraldBrand/12 text-emeraldBrand dark:text-emerald-300 text-[11px] font-extrabold">
                  Copiar lista
                </button>
                <button type="button" data-kt="shop-clear-all"
                  class="btn-tap text-[11px] font-bold text-coralBrand">Vaciar</button>
              </div>
            </div>

            <div class="space-y-1.5">
              ${unified.map((it) => {
                const checked = checkedSet.has(it.key);
                const qtyTxt = [formatScaledQty(it.qty, 1), it.unit].filter(Boolean).join(' ');
                return `
                  <button type="button" data-kt="shop-toggle-item" data-key="${esc(it.key)}"
                    class="ingredient-row btn-tap ${checked ? 'is-checked' : ''}">
                    <span class="flex items-center gap-2.5 min-w-0">
                      <span class="ing-check-box">${checked ? '✓' : ''}</span>
                      <span class="ing-name text-xs font-semibold text-ink dark:text-white leading-snug truncate">${esc(it.item)}</span>
                    </span>
                    ${qtyTxt ? `<span class="px-2 py-0.5 rounded-lg bg-white dark:bg-surfaceDark border border-black/[0.06] dark:border-white/10 text-[11px] font-extrabold text-terracotta dark:text-amber-300 tabular-nums shrink-0">${esc(qtyTxt)}</span>` : ''}
                  </button>
                `;
              }).join('')}

              ${extras.map((ex) => `
                <div class="ingredient-row ${ex.checked ? 'is-checked' : ''}">
                  <button type="button" data-kt="shop-toggle-extra" data-id="${esc(ex.id)}" class="flex items-center gap-2.5 min-w-0 flex-1 text-left">
                    <span class="ing-check-box">${ex.checked ? '✓' : ''}</span>
                    <span class="ing-name text-xs font-semibold text-ink dark:text-white truncate">${esc(ex.text)}</span>
                  </button>
                  <button type="button" data-kt="shop-del-extra" data-id="${esc(ex.id)}" class="btn-tap text-xs font-bold text-inkMuted hover:text-coralBrand px-1">✕</button>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    `;

  // -----------------------------------------------------------------------
  // VISTA 4: MULTI-TEMPORIZADOR CON ANILLO CIRCULAR SVG
  // -----------------------------------------------------------------------
  } else if (tab === 'timer') {
    const circ = 2 * Math.PI * 36;
    bodyHtml = `
      <div id="kt-multitimer-root" class="space-y-3.5">
        <div class="flex items-center justify-between gap-2">
          <button type="button" data-kt="timer-sound"
            class="btn-tap px-3 py-1.5 rounded-xl text-xs font-bold border ${
              kitchenToolsState.timerSound
                ? 'bg-emeraldBrand/12 text-emeraldBrand dark:text-emerald-300 border-emeraldBrand/25'
                : 'bg-canvas dark:bg-surfaceDark text-inkMuted border-black/[0.08] dark:border-white/10'
            }">
            ${kitchenToolsState.timerSound ? '🔔 Sonido: Activado' : '🔕 En silencio'}
          </button>
          ${timers.length < 3 ? `
            <button type="button" data-kt="timer-add"
              class="btn-tap px-3 py-1.5 rounded-xl bg-pine dark:bg-terracotta text-white text-xs font-extrabold">
              + Nuevo timer (${timers.length}/3)
            </button>
          ` : ''}
        </div>

        <div class="space-y-3">
          ${timers.map((t) => {
            const sec = Math.max(0, t.remainingSec);
            const frac = Math.max(0, Math.min(1, sec / Math.max(1, t.presetSec)));
            const dashOffset = (circ * (1 - frac)).toFixed(2);
            const strokeCol = sec <= 30 ? '#C93B2B' : sec <= 120 ? '#D98A1C' : '#C2412D';
            return `
              <div class="p-3.5 rounded-[22px] bg-white dark:bg-surfaceDarkAlt border border-[#E7E0D4] dark:border-white/10 space-y-3">
                <div class="flex items-center gap-3.5">
                  <div class="timer-ring-wrap">
                    <svg class="timer-ring-svg" viewBox="0 0 84 84">
                      <circle class="timer-ring-bg" cx="42" cy="42" r="36"/>
                      <circle id="kt-tr-${esc(t.id)}" class="timer-ring-fg" cx="42" cy="42" r="36"
                        stroke="${strokeCol}"
                        stroke-dasharray="${circ.toFixed(2)}"
                        stroke-dashoffset="${dashOffset}"/>
                    </svg>
                    <div class="absolute inset-0 flex items-center justify-center">
                      <span id="kt-td-${esc(t.id)}" class="font-display text-sm font-extrabold tabular-nums leading-none ${sec === 0 ? 'text-coralBrand animate-pulse' : 'text-ink dark:text-white'}">
                        ${formatKitchenCountdown(sec)}
                      </span>
                    </div>
                  </div>

                  <div class="flex-1 min-w-0 space-y-2">
                    <div class="flex items-center justify-between gap-2">
                      <input type="text" data-kt-timer-label="${esc(t.id)}" maxlength="24" value="${esc(t.label)}"
                        class="flex-1 min-w-0 bg-transparent font-display text-sm font-extrabold text-ink dark:text-white outline-none border-b border-transparent focus:border-terracotta" />
                      ${timers.length > 1 ? `
                        <button type="button" data-kt="timer-del" data-id="${esc(t.id)}" class="btn-tap text-xs font-bold text-inkMuted hover:text-coralBrand">✕</button>
                      ` : ''}
                    </div>
                    <div class="flex items-center gap-1.5">
                      <button type="button" data-kt="timer-toggle" data-id="${esc(t.id)}"
                        class="btn-tap flex-1 py-2 rounded-xl text-xs font-extrabold text-white ${t.running ? 'bg-amber-500' : 'bg-terracotta'}">
                        ${t.running ? 'Pausar' : (sec === 0 ? 'Reiniciar' : 'Iniciar')}
                      </button>
                      <button type="button" data-kt="timer-reset" data-id="${esc(t.id)}"
                        class="btn-tap px-3 py-2 rounded-xl bg-canvas dark:bg-surfaceDark border border-black/[0.08] dark:border-white/12 text-xs font-extrabold">↻</button>
                    </div>
                  </div>
                </div>

                <div class="flex items-center justify-between gap-1 flex-wrap">
                  ${[180, 300, 600, 900, 1200].map((s) => `
                    <button type="button" data-kt="timer-preset" data-id="${esc(t.id)}" data-val="${s}"
                      class="btn-tap px-2.5 h-7 rounded-lg text-[11px] font-extrabold tabular-nums border ${
                        t.presetSec === s ? 'bg-pine dark:bg-terracotta text-white border-transparent' : 'bg-canvas dark:bg-surfaceDark text-inkMuted dark:text-white/75 border-black/[0.06] dark:border-white/10'
                      }">${s / 60}m</button>
                  `).join('')}
                  <button type="button" data-kt="timer-adjust" data-id="${esc(t.id)}" data-delta="60"
                    class="btn-tap px-2 h-7 rounded-lg bg-canvas dark:bg-surfaceDark border border-black/[0.06] dark:border-white/10 text-[11px] font-extrabold">+1m</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

  // -----------------------------------------------------------------------
  // VISTA 5: CONVERSOR PRO (ML⇄G, TAZAS, HORNO→AIR FRYER, MOLDES, ESCALADOR)
  // -----------------------------------------------------------------------
  } else if (tab === 'converter') {
    const sub = kitchenToolsState.convSubTab || 'mlg';
    const subTabs = [
      { id: 'mlg',      label: 'ml ⇄ g' },
      { id: 'cups',     label: 'Tazas' },
      { id: 'airfryer', label: 'Air Fryer' },
      { id: 'molds',    label: 'Moldes' },
      { id: 'scaler',   label: 'Escalar' },
    ];

    let subHtml = '';
    if (sub === 'mlg') {
      const item = ML_G_DENSITIES.find((x) => x.id === kitchenToolsState.mlgItem) || ML_G_DENSITIES[0];
      const isMlToG = kitchenToolsState.mlgDir !== 'g_to_ml';
      const amt = Math.max(0, Number(kitchenToolsState.mlgAmount) || 0);
      const resVal = isMlToG ? (amt * item.density) : (amt / item.density);

      subHtml = `
        <div class="p-4 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-[#E7E0D4] dark:border-white/10 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55">Peso exacto por densidad</span>
            <span class="text-[10.5px] font-bold text-terracotta">${esc(item.note)}</span>
          </div>

          <div class="flex flex-wrap gap-1.5">
            ${ML_G_DENSITIES.map((d) => `
              <button type="button" data-kt="mlg-item" data-val="${d.id}"
                class="btn-tap px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
                  item.id === d.id
                    ? 'bg-pine dark:bg-terracotta text-white border-transparent shadow-2xs'
                    : 'bg-canvas dark:bg-surfaceDark text-ink dark:text-white/80 border-black/[0.07] dark:border-white/10'
                }">${esc(d.label)}</button>
            `).join('')}
          </div>

          <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2 pt-1">
            <div class="p-2.5 rounded-xl bg-canvas dark:bg-surfaceDark border border-black/[0.08] dark:border-white/12 text-center">
              <input id="kt-mlg-amount" type="number" inputmode="decimal" min="0" value="${esc(kitchenToolsState.mlgAmount)}"
                class="w-full bg-transparent text-center font-display text-xl font-extrabold text-ink dark:text-white outline-none tabular-nums" />
              <div class="text-[10px] font-extrabold text-inkMuted dark:text-white/55">${isMlToG ? 'ml (mililitros)' : 'g (gramos)'}</div>
            </div>
            <button type="button" data-kt="mlg-flip" title="Invertir dirección"
              class="btn-tap w-9 h-9 rounded-full bg-terracotta/12 text-terracotta font-extrabold text-sm flex items-center justify-center">⇄</button>
            <div class="p-2.5 rounded-xl bg-terracotta/10 border border-terracotta/25 text-center">
              <div id="kt-mlg-result" class="font-display text-xl font-extrabold text-terracotta tabular-nums">${formatConvResult(resVal)}</div>
              <div class="text-[10px] font-extrabold text-terracotta/80">${isMlToG ? 'g (gramos)' : 'ml (mililitros)'}</div>
            </div>
          </div>

          <div class="grid grid-cols-5 gap-1">
            ${[50, 100, 150, 200, 250].map((v) => `
              <button type="button" data-kt="mlg-preset" data-val="${v}"
                class="btn-tap h-8 rounded-lg text-[11px] font-extrabold tabular-nums border ${
                  Number(kitchenToolsState.mlgAmount) === v
                    ? 'bg-terracotta text-white border-transparent'
                    : 'bg-canvas dark:bg-surfaceDark text-inkMuted dark:text-white/70 border-black/[0.06] dark:border-white/10'
                }">${v}</button>
            `).join('')}
          </div>
        </div>
      `;
    } else if (sub === 'cups') {
      const activeConv = KITCHEN_CONVERSIONS.find((c) => c.id === kitchenToolsState.convKind) || KITCHEN_CONVERSIONS[0];
      const amt = Math.max(0, Number(kitchenToolsState.convAmount) || 0);
      const outVal = formatConvResult(amt * activeConv.factor);
      const tempC = Number(kitchenToolsState.convTempC) || 180;
      const tempF = Math.round((tempC * 9) / 5 + 32);

      subHtml = `
        <div class="space-y-3">
          <div class="p-4 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-[#E7E0D4] dark:border-white/10 space-y-3">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55">Tazas, cucharas y onzas</span>
              <span class="text-[10.5px] font-bold text-terracotta">${esc(activeConv.hint)}</span>
            </div>
            <div class="flex flex-wrap gap-1.5">
              ${KITCHEN_CONVERSIONS.map((c) => `
                <button type="button" data-kt="conv-kind" data-val="${c.id}"
                  class="btn-tap px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
                    activeConv.id === c.id ? 'bg-pine dark:bg-terracotta text-white border-transparent' : 'bg-canvas dark:bg-surfaceDark text-ink dark:text-white/80 border-black/[0.07] dark:border-white/10'
                  }">${esc(c.label)}</button>
              `).join('')}
            </div>
            <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <div class="p-2.5 rounded-xl bg-canvas dark:bg-surfaceDark border border-black/[0.08] dark:border-white/12 text-center">
                <input id="kt-conv-amount" type="number" inputmode="decimal" step="0.25" min="0" value="${esc(kitchenToolsState.convAmount)}"
                  class="w-full bg-transparent text-center font-display text-xl font-extrabold text-ink dark:text-white outline-none tabular-nums" />
                <div class="text-[10px] font-bold text-inkMuted">${esc(activeConv.unitIn)}</div>
              </div>
              <span class="font-display text-lg font-extrabold text-terracotta">=</span>
              <div class="p-2.5 rounded-xl bg-terracotta/10 border border-terracotta/25 text-center">
                <div id="kt-conv-result" class="font-display text-xl font-extrabold text-terracotta tabular-nums">${outVal}</div>
                <div class="text-[10px] font-bold text-terracotta/80">${esc(activeConv.unitOut)}</div>
              </div>
            </div>
          </div>

          <div class="p-4 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-[#E7E0D4] dark:border-white/10 space-y-2.5">
            <div class="text-[11px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55">Temperatura (°C ⇄ °F)</div>
            <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <div class="p-2 rounded-xl bg-canvas dark:bg-surfaceDark border border-black/[0.08] dark:border-white/12 text-center">
                <input id="kt-temp-c" type="number" inputmode="numeric" value="${tempC}"
                  class="w-full bg-transparent text-center font-display text-lg font-extrabold text-ink dark:text-white outline-none tabular-nums" />
                <div class="text-[10px] font-bold text-inkMuted">°C</div>
              </div>
              <span class="font-display text-base font-extrabold text-goldBrand">⇄</span>
              <div class="p-2 rounded-xl bg-amber-500/12 border border-amber-500/30 text-center">
                <div id="kt-temp-f" class="font-display text-lg font-extrabold text-amber-800 dark:text-amber-300 tabular-nums">${tempF} °F</div>
                <div class="text-[10px] font-bold text-amber-700/80 dark:text-amber-200/70">Fahrenheit</div>
              </div>
            </div>
          </div>
        </div>
      `;
    } else if (sub === 'airfryer') {
      const ovT = Math.max(100, Math.min(260, Number(kitchenToolsState.afOvenTemp) || 200));
      const ovM = Math.max(2, Math.min(240, Number(kitchenToolsState.afOvenMin) || 30));
      const afTemp = Math.max(100, ovT - 20);
      const afMin = Math.max(1, Math.round(ovM * 0.8));

      subHtml = `
        <div class="p-4 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-[#E7E0D4] dark:border-white/10 space-y-4">
          <div class="text-[11px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55">Adaptar receta de Horno → Air Fryer</div>
          <div class="grid grid-cols-2 gap-2.5">
            <div class="p-2.5 rounded-xl bg-canvas dark:bg-surfaceDark border border-black/[0.08] dark:border-white/12 text-center">
              <label for="kt-af-temp" class="block text-[10px] font-bold text-inkMuted mb-1">Horno (°C)</label>
              <input id="kt-af-temp" type="number" inputmode="numeric" value="${ovT}"
                class="w-full bg-transparent text-center font-display text-xl font-extrabold text-ink dark:text-white outline-none tabular-nums" />
            </div>
            <div class="p-2.5 rounded-xl bg-canvas dark:bg-surfaceDark border border-black/[0.08] dark:border-white/12 text-center">
              <label for="kt-af-min" class="block text-[10px] font-bold text-inkMuted mb-1">Horno (min)</label>
              <input id="kt-af-min" type="number" inputmode="numeric" value="${ovM}"
                class="w-full bg-transparent text-center font-display text-xl font-extrabold text-ink dark:text-white outline-none tabular-nums" />
            </div>
          </div>

          <div class="p-4 rounded-2xl bg-terracotta/10 border border-terracotta/25 flex items-center justify-between gap-3">
            <div>
              <div class="text-[10.5px] font-extrabold uppercase tracking-wider text-terracotta">En tu Air Fryer</div>
              <div id="kt-af-out" class="font-display text-2xl font-extrabold text-ink dark:text-white tabular-nums mt-0.5">${afTemp} °C · ${afMin} min</div>
              <div class="text-[10.5px] text-inkMuted dark:text-white/60 mt-0.5">Regla: −20 °C y −20 % de tiempo</div>
            </div>
            <button type="button" data-kt="cheat-timer" data-min="${afMin}" data-label="Air Fryer ${afTemp}°C"
              class="btn-tap px-3 py-2 rounded-xl bg-terracotta text-white text-xs font-extrabold shrink-0">⏱ Timer</button>
          </div>
        </div>
      `;
    } else if (sub === 'molds') {
      const fromCm = Math.max(8, Math.min(40, Number(kitchenToolsState.moldFromCm) || 22));
      const toCm = Math.max(8, Math.min(40, Number(kitchenToolsState.moldToCm) || 15));
      const factor = (toCm * toCm) / (fromCm * fromCm);
      const pct = Math.round(factor * 100);

      subHtml = `
        <div class="p-4 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-[#E7E0D4] dark:border-white/10 space-y-4">
          <div class="text-[11px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55">Conversor de moldes redondos</div>
          <div class="grid grid-cols-2 gap-2.5">
            <div class="p-2.5 rounded-xl bg-canvas dark:bg-surfaceDark border border-black/[0.08] dark:border-white/12 text-center">
              <label for="kt-mold-from" class="block text-[10px] font-bold text-inkMuted mb-1">Molde receta (cm)</label>
              <input id="kt-mold-from" type="number" inputmode="numeric" value="${fromCm}"
                class="w-full bg-transparent text-center font-display text-xl font-extrabold text-ink dark:text-white outline-none tabular-nums" />
            </div>
            <div class="p-2.5 rounded-xl bg-canvas dark:bg-surfaceDark border border-black/[0.08] dark:border-white/12 text-center">
              <label for="kt-mold-to" class="block text-[10px] font-bold text-inkMuted mb-1">Tu molde (cm)</label>
              <input id="kt-mold-to" type="number" inputmode="numeric" value="${toCm}"
                class="w-full bg-transparent text-center font-display text-xl font-extrabold text-ink dark:text-white outline-none tabular-nums" />
            </div>
          </div>

          <div class="p-4 rounded-2xl bg-amber-500/12 border border-amber-500/30 text-center space-y-1">
            <div class="text-[10.5px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">Factor de ingredientes</div>
            <div id="kt-mold-out" class="font-display text-3xl font-extrabold text-goldBrand dark:text-amber-300 tabular-nums">×${factor.toFixed(2).replace('.', ',')}</div>
            <div id="kt-mold-sub" class="text-[11px] font-semibold text-inkMuted dark:text-white/65">Usa el ${pct} % de cada ingrediente para mantener la misma altura.</div>
          </div>
        </div>
      `;
    } else {
      const fromR = Math.max(1, Number(kitchenToolsState.scalerFrom) || 2);
      const toR = Math.max(1, Number(kitchenToolsState.scalerTo) || 4);
      const factor = toR / fromR;
      const parsed = parseIngredientsText(kitchenToolsState.scalerText);

      subHtml = `
        <div class="space-y-3">
          <div class="p-3.5 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-[#E7E0D4] dark:border-white/10 space-y-3">
            <div class="grid grid-cols-2 gap-2.5">
              <div class="p-2 rounded-xl bg-canvas dark:bg-surfaceDark border border-black/[0.07] dark:border-white/10 flex items-center justify-between">
                <span class="text-[11px] font-bold text-inkMuted">Orig.</span>
                <div class="inline-flex items-center gap-1">
                  <button type="button" data-kt="sc-from" data-delta="-1" class="btn-tap w-7 h-7 rounded-lg bg-white dark:bg-surfaceDarkAlt font-extrabold">−</button>
                  <span class="w-6 text-center text-xs font-extrabold tabular-nums">${fromR}</span>
                  <button type="button" data-kt="sc-from" data-delta="1" class="btn-tap w-7 h-7 rounded-lg bg-white dark:bg-surfaceDarkAlt font-extrabold">+</button>
                </div>
              </div>
              <div class="p-2 rounded-xl bg-terracotta/10 border border-terracotta/25 flex items-center justify-between">
                <span class="text-[11px] font-bold text-terracotta">Obj.</span>
                <div class="inline-flex items-center gap-1">
                  <button type="button" data-kt="sc-to" data-delta="-1" class="btn-tap w-7 h-7 rounded-lg bg-white dark:bg-surfaceDark font-extrabold">−</button>
                  <span class="w-6 text-center text-xs font-extrabold text-terracotta tabular-nums">${toR}</span>
                  <button type="button" data-kt="sc-to" data-delta="1" class="btn-tap w-7 h-7 rounded-lg bg-white dark:bg-surfaceDark font-extrabold">+</button>
                </div>
              </div>
            </div>
            <textarea id="kt-scaler-input" rows="4" class="w-full input-pro rounded-xl p-2.5 text-xs leading-relaxed text-ink dark:text-white outline-none resize-none">${esc(kitchenToolsState.scalerText)}</textarea>
          </div>
          <div id="kt-scaler-output" class="p-3.5 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-[#E7E0D4] dark:border-white/10 space-y-1.5">
            ${parsed.map((ing) => {
              const badge = [formatScaledQty(ing.qty, factor), ing.unit].filter(Boolean).join(' ');
              return `<div class="flex items-center justify-between gap-2 py-1 px-2 rounded-lg bg-canvas/80 dark:bg-surfaceDark text-xs"><span class="font-semibold text-ink dark:text-white truncate">${esc(ing.item)}</span>${badge ? `<span class="font-extrabold text-terracotta dark:text-amber-300 tabular-nums shrink-0">${esc(badge)}</span>` : ''}</div>`;
            }).join('')}
          </div>
        </div>
      `;
    }

    bodyHtml = `
      <div class="space-y-3.5">
        <div class="scroll-strip no-scrollbar">
          ${subTabs.map((s) => `
            <button type="button" data-kt="conv-sub" data-val="${s.id}"
              class="btn-tap shrink-0 h-8 px-3 rounded-full text-xs font-extrabold ${
                sub === s.id ? 'bg-pine dark:bg-terracotta text-white shadow-xs' : 'pill-chip text-inkMuted dark:text-white/75'
              }">${s.label}</button>
          `).join('')}
        </div>
        ${subHtml}
      </div>
    `;

  // -----------------------------------------------------------------------
  // VISTA 6: CHULETA DE COCINA
  // -----------------------------------------------------------------------
  } else {
    const cTab = kitchenToolsState.cheatTab || 'eggs';
    bodyHtml = `
      <div class="space-y-3.5">
        <div class="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-[#E2DACE] dark:border-white/12">
          <button type="button" data-kt="cheat-tab" data-val="eggs" class="btn-tap py-2 rounded-xl text-xs font-extrabold ${cTab === 'eggs' ? 'bg-pine dark:bg-terracotta text-white' : 'text-inkMuted dark:text-white/65'}">Huevos</button>
          <button type="button" data-kt="cheat-tab" data-val="airfryer" class="btn-tap py-2 rounded-xl text-xs font-extrabold ${cTab === 'airfryer' ? 'bg-pine dark:bg-terracotta text-white' : 'text-inkMuted dark:text-white/65'}">Air Fryer</button>
          <button type="button" data-kt="cheat-tab" data-val="subs" class="btn-tap py-2 rounded-xl text-xs font-extrabold ${cTab === 'subs' ? 'bg-pine dark:bg-terracotta text-white' : 'text-inkMuted dark:text-white/65'}">Sustitutos</button>
        </div>

        ${cTab === 'eggs' ? `
          <div class="space-y-2">
            <p class="text-[11px] text-inkMuted dark:text-white/60 px-0.5">Tiempos desde agua hirviendo (huevos M/L de nevera). Toca para lanzar el timer:</p>
            ${CHEAT_EGGS.map((eg) => `
              <div class="p-3 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-black/[0.06] dark:border-white/10 flex items-center justify-between gap-2.5">
                <div class="min-w-0">
                  <div class="text-xs sm:text-sm font-extrabold text-ink dark:text-white">${esc(eg.label)}</div>
                  <div class="text-[11px] text-inkMuted dark:text-white/55 mt-0.5">${esc(eg.desc)}</div>
                </div>
                <button type="button" data-kt="cheat-timer" data-min="${eg.min}" data-label="${esc(eg.label)}"
                  class="btn-tap shrink-0 px-3 py-1.5 rounded-xl bg-terracotta text-white text-xs font-extrabold tabular-nums">⏱ ${eg.min} min</button>
              </div>
            `).join('')}
          </div>
        ` : cTab === 'airfryer' ? `
          <div class="space-y-2">
            ${CHEAT_AIRFRYER.map((af) => `
              <div class="p-3 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-black/[0.06] dark:border-white/10 flex items-center justify-between gap-2.5">
                <div class="min-w-0">
                  <div class="text-xs sm:text-sm font-extrabold text-ink dark:text-white">${esc(af.item)}</div>
                  <div class="text-[11px] text-inkMuted dark:text-white/55 mt-0.5">${af.temp} · ${esc(af.tip)}</div>
                </div>
                <button type="button" data-kt="cheat-timer" data-min="${af.min}" data-label="${esc(af.item)}"
                  class="btn-tap shrink-0 px-3 py-1.5 rounded-xl bg-terracotta text-white text-xs font-extrabold tabular-nums">⏱ ${af.min}m</button>
              </div>
            `).join('')}
          </div>
        ` : `
          <div class="space-y-2">
            ${CHEAT_SUBS.map((sb) => `
              <div class="p-3 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-black/[0.06] dark:border-white/10">
                <div class="text-xs font-extrabold text-terracotta">${esc(sb.title)}</div>
                <p class="text-xs text-ink dark:text-white/85 mt-1 leading-relaxed">${esc(sb.sub)}</p>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;
  }

  openModal({
    title: curMeta.title,
    subtitle: curMeta.sub,
    bodyHtml,
    actions: [{ label: 'Cerrar' }],
  });

  bindKitchenToolsInteractions(tab);
}

function bindKitchenToolsInteractions(tab) {
  const bodyEl = document.getElementById('modal-body');
  if (!bodyEl) return;

  // Live inputs
  document.getElementById('kt-fridge-input')?.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      const val = ev.target.value.trim();
      if (val && !kitchenToolsState.fridgeIngredients.some((x) => normName(x) === normName(val))) {
        kitchenToolsState.fridgeIngredients.push(val);
      }
      kitchenToolsState.fridgeInput = '';
      renderKitchenToolsModal();
    }
  });

  document.getElementById('kt-shop-rec-search')?.addEventListener('input', (e) => {
    const q = normName(e.target.value);
    document.querySelectorAll('#kt-shop-rec-pool [data-search]').forEach((btn) => {
      btn.classList.toggle('hidden', Boolean(q && !btn.dataset.search.includes(q)));
    });
  });

  document.getElementById('kt-shop-extra-input')?.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      const val = ev.target.value.trim();
      if (!val) return;
      kitchenToolsState.shoppingExtras.push({ id: 'ex_' + Date.now().toString(36), text: val, checked: false });
      saveShoppingListLocal();
      renderKitchenToolsModal();
    }
  });

  bodyEl.querySelectorAll('[data-kt-timer-label]').forEach((inp) => {
    inp.addEventListener('change', (e) => {
      const t = getActiveKitchenTimers().find((x) => x.id === inp.dataset.ktTimerLabel);
      if (t) { t.label = e.target.value.trim() || 'Temporizador'; saveKitchenToolsLocal(); }
    });
  });

  document.getElementById('kt-mlg-amount')?.addEventListener('input', (e) => {
    kitchenToolsState.mlgAmount = e.target.value;
    const item = ML_G_DENSITIES.find((x) => x.id === kitchenToolsState.mlgItem) || ML_G_DENSITIES[0];
    const isMlToG = kitchenToolsState.mlgDir !== 'g_to_ml';
    const amt = Math.max(0, Number(e.target.value) || 0);
    const outEl = document.getElementById('kt-mlg-result');
    if (outEl) outEl.textContent = formatConvResult(isMlToG ? amt * item.density : amt / item.density);
  });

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

  const updateAfLive = () => {
    const t = Math.max(100, Math.min(260, Number(document.getElementById('kt-af-temp')?.value) || 200));
    const m = Math.max(2, Math.min(240, Number(document.getElementById('kt-af-min')?.value) || 30));
    kitchenToolsState.afOvenTemp = t;
    kitchenToolsState.afOvenMin = m;
    const outEl = document.getElementById('kt-af-out');
    if (outEl) outEl.textContent = `${Math.max(100, t - 20)} °C · ${Math.max(1, Math.round(m * 0.8))} min`;
  };
  document.getElementById('kt-af-temp')?.addEventListener('input', updateAfLive);
  document.getElementById('kt-af-min')?.addEventListener('input', updateAfLive);

  const updateMoldLive = () => {
    const f = Math.max(8, Math.min(40, Number(document.getElementById('kt-mold-from')?.value) || 22));
    const t = Math.max(8, Math.min(40, Number(document.getElementById('kt-mold-to')?.value) || 15));
    kitchenToolsState.moldFromCm = f;
    kitchenToolsState.moldToCm = t;
    const factor = (t * t) / (f * f);
    const outEl = document.getElementById('kt-mold-out');
    const subEl = document.getElementById('kt-mold-sub');
    if (outEl) outEl.textContent = `×${factor.toFixed(2).replace('.', ',')}`;
    if (subEl) subEl.textContent = `Usa el ${Math.round(factor * 100)} % de cada ingrediente para mantener la misma altura.`;
  };
  document.getElementById('kt-mold-from')?.addEventListener('input', updateMoldLive);
  document.getElementById('kt-mold-to')?.addEventListener('input', updateMoldLive);

  document.getElementById('kt-scaler-input')?.addEventListener('input', (e) => {
    kitchenToolsState.scalerText = e.target.value;
    const factor = (Math.max(1, Number(kitchenToolsState.scalerTo) || 4)) / (Math.max(1, Number(kitchenToolsState.scalerFrom) || 2));
    const outEl = document.getElementById('kt-scaler-output');
    if (outEl) {
      outEl.innerHTML = parseIngredientsText(kitchenToolsState.scalerText).map((ing) => {
        const badge = [formatScaledQty(ing.qty, factor), ing.unit].filter(Boolean).join(' ');
        return `<div class="flex items-center justify-between gap-2 py-1 px-2 rounded-lg bg-canvas/80 dark:bg-surfaceDark text-xs"><span class="font-semibold text-ink dark:text-white truncate">${esc(ing.item)}</span>${badge ? `<span class="font-extrabold text-terracotta dark:text-amber-300 tabular-nums shrink-0">${esc(badge)}</span>` : ''}</div>`;
      }).join('');
    }
  });

  bodyEl.onclick = (e) => {
    const el = e.target.closest('[data-kt]');
    if (!el) return;
    const act = el.dataset.kt;

    if (act === 'open-tool') {
      pushCurrentModalToStack(() => openKitchenToolsModal('home'));
      kitchenToolsState.activeTab = el.dataset.val || 'picker';
      renderKitchenToolsModal();
    } else if (act === 'craving') {
      const c = el.dataset.val;
      kitchenToolsState.pickOnlyFavs = false;
      kitchenToolsState.pickDustyFirst = false;
      kitchenToolsState.pickMethod = 'all';
      kitchenToolsState.pickDifficulty = 'all';
      if (c === 'quick_dinner') {
        kitchenToolsState.pickCategory = 'Cenas';
        kitchenToolsState.pickQuickOnly = true;
        kitchenToolsState.pickMaxTime = 15;
        kitchenToolsState.pickMainOnly = true;
      } else if (c === 'movie') {
        kitchenToolsState.pickCategory = 'Snacks';
        kitchenToolsState.pickQuickOnly = false;
        kitchenToolsState.pickMaxTime = 0;
        kitchenToolsState.pickMainOnly = true;
      } else if (c === 'sweet') {
        kitchenToolsState.pickCategory = 'Postres';
        kitchenToolsState.pickQuickOnly = false;
        kitchenToolsState.pickMaxTime = 0;
        kitchenToolsState.pickMainOnly = false;
      } else if (c === 'main') {
        kitchenToolsState.pickCategory = 'Comidas';
        kitchenToolsState.pickQuickOnly = false;
        kitchenToolsState.pickMaxTime = 0;
        kitchenToolsState.pickMainOnly = true;
      }
      const list = getRecipePickerCandidates();
      kitchenToolsState.pickedRecipeId = list.length > 0 ? list[Math.floor(Math.random() * list.length)].id : null;
      renderKitchenToolsModal();
    } else if (act === 'pick-time') {
      const v = Number(el.dataset.val) || 0;
      kitchenToolsState.pickMaxTime = v;
      kitchenToolsState.pickQuickOnly = v === 15;
      kitchenToolsState.pickedRecipeId = null;
      renderKitchenToolsModal();
    } else if (act === 'pick-cat') {
      kitchenToolsState.pickCategory = el.dataset.val || 'all';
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
      if (candidates.length === 1) { kitchenToolsState.pickedRecipeId = candidates[0].id; renderKitchenToolsModal(); return; }
      kitchenToolsState.isRollingRecipe = true;
      let steps = 0;
      const iv = setInterval(() => {
        steps += 1;
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        kitchenToolsState.pickedRecipeId = pick.id;
        if (steps >= 7) { clearInterval(iv); kitchenToolsState.isRollingRecipe = false; }
        if (kitchenToolsState.activeTab === 'picker') renderKitchenToolsModal();
      }, 75);
    } else if (act === 'launch-picked') {
      const r = getRecipeById(el.dataset.recipeId);
      draft = createEmptyCookDraft(r.id);
      saveDraftLocal();
      closeModal();
      switchTab('cook', { resetScroll: true });
      showToast(`Listo para cocinar: ${r.name}`, 'success');
    } else if (act === 'sheet-picked' || act === 'sheet-from-fridge') {
      const backTab = act === 'sheet-from-fridge' ? 'fridge' : 'picker';
      pushCurrentModalToStack(() => openKitchenToolsModal(backTab));
      openRecipeSheetModal(el.dataset.recipeId);
    } else if (act === 'fridge-add') {
      const inp = document.getElementById('kt-fridge-input');
      const val = (inp?.value || '').trim();
      if (val && !kitchenToolsState.fridgeIngredients.some((x) => normName(x) === normName(val))) {
        kitchenToolsState.fridgeIngredients.push(val);
      }
      kitchenToolsState.fridgeInput = '';
      renderKitchenToolsModal();
    } else if (act === 'fridge-toggle') {
      const val = el.dataset.val;
      const idx = kitchenToolsState.fridgeIngredients.findIndex((x) => normName(x) === normName(val));
      if (idx >= 0) kitchenToolsState.fridgeIngredients.splice(idx, 1);
      else kitchenToolsState.fridgeIngredients.push(val);
      renderKitchenToolsModal();
    } else if (act === 'fridge-clear') {
      kitchenToolsState.fridgeIngredients = [];
      renderKitchenToolsModal();
    } else if (act === 'shop-toggle-picker') {
      kitchenToolsState.shoppingPickerOpen = !kitchenToolsState.shoppingPickerOpen;
      renderKitchenToolsModal();
    } else if (act === 'shop-toggle-rec') {
      const rid = el.dataset.recipeId;
      const idx = kitchenToolsState.shoppingPlan.findIndex((p) => p.recipeId === rid);
      if (idx >= 0) kitchenToolsState.shoppingPlan.splice(idx, 1);
      else {
        const r = getRecipeById(rid);
        kitchenToolsState.shoppingPlan.push({ recipeId: rid, servings: Math.max(1, Number(r.servings) || 2) });
      }
      saveShoppingListLocal();
      renderKitchenToolsModal();
    } else if (act === 'shop-remove-rec') {
      kitchenToolsState.shoppingPlan = kitchenToolsState.shoppingPlan.filter((p) => p.recipeId !== el.dataset.recipeId);
      saveShoppingListLocal();
      renderKitchenToolsModal();
    } else if (act === 'shop-step-serv') {
      const target = kitchenToolsState.shoppingPlan.find((p) => p.recipeId === el.dataset.recipeId);
      if (target) {
        target.servings = Math.max(1, Math.min(24, (Number(target.servings) || 2) + Number(el.dataset.delta)));
        saveShoppingListLocal();
        renderKitchenToolsModal();
      }
    } else if (act === 'shop-add-extra') {
      const inp = document.getElementById('kt-shop-extra-input');
      const val = (inp?.value || '').trim();
      if (!val) return;
      kitchenToolsState.shoppingExtras.push({ id: 'ex_' + Date.now().toString(36), text: val, checked: false });
      saveShoppingListLocal();
      renderKitchenToolsModal();
    } else if (act === 'shop-toggle-item') {
      const k = el.dataset.key;
      const arr = kitchenToolsState.shoppingCheckedKeys || [];
      const idx = arr.indexOf(k);
      if (idx >= 0) arr.splice(idx, 1);
      else arr.push(k);
      kitchenToolsState.shoppingCheckedKeys = arr;
      saveShoppingListLocal();
      renderKitchenToolsModal();
    } else if (act === 'shop-toggle-extra') {
      const ex = (kitchenToolsState.shoppingExtras || []).find((x) => x.id === el.dataset.id);
      if (ex) { ex.checked = !ex.checked; saveShoppingListLocal(); renderKitchenToolsModal(); }
    } else if (act === 'shop-del-extra') {
      kitchenToolsState.shoppingExtras = (kitchenToolsState.shoppingExtras || []).filter((x) => x.id !== el.dataset.id);
      saveShoppingListLocal();
      renderKitchenToolsModal();
    } else if (act === 'shop-clear-all') {
      kitchenToolsState.shoppingPlan = [];
      kitchenToolsState.shoppingExtras = [];
      kitchenToolsState.shoppingCheckedKeys = [];
      saveShoppingListLocal();
      renderKitchenToolsModal();
      showToast('Lista del súper vaciada', 'neutral');
    } else if (act === 'shop-copy') {
      const checkedSet = new Set(kitchenToolsState.shoppingCheckedKeys || []);
      const lines = ['🛒 Lista del súper (Recetario)'];
      buildUnifiedShoppingItems().filter((it) => !checkedSet.has(it.key)).forEach((it) => {
        const q = [formatScaledQty(it.qty, 1), it.unit].filter(Boolean).join(' ');
        lines.push(`• ${q ? `${q} ` : ''}${it.item}`);
      });
      (kitchenToolsState.shoppingExtras || []).filter((ex) => !ex.checked).forEach((ex) => {
        lines.push(`• ${ex.text}`);
      });
      const out = lines.join('\n');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(out).catch(() => {});
      showToast('Lista copiada al portapapeles', 'success');
    } else if (act === 'timer-sound') {
      kitchenToolsState.timerSound = !kitchenToolsState.timerSound;
      saveKitchenToolsLocal();
      renderKitchenToolsModal();
    } else if (act === 'timer-add') {
      const list = getActiveKitchenTimers();
      if (list.length < 3) {
        list.push({ id: 't_' + Date.now().toString(36), label: `Temporizador ${list.length + 1}`, presetSec: 600, remainingSec: 600, running: false });
        saveKitchenToolsLocal();
        renderKitchenToolsModal();
      }
    } else if (act === 'timer-del') {
      const list = getActiveKitchenTimers();
      if (list.length > 1) {
        kitchenToolsState.timers = list.filter((t) => t.id !== el.dataset.id);
        ensureKitchenTimerLoop();
        saveKitchenToolsLocal();
        renderKitchenToolsModal();
      }
    } else if (act === 'timer-toggle') {
      const t = getActiveKitchenTimers().find((x) => x.id === el.dataset.id);
      if (t) {
        if (t.remainingSec <= 0) t.remainingSec = t.presetSec;
        t.running = !t.running;
        ensureKitchenTimerLoop();
        saveKitchenToolsLocal();
        renderKitchenToolsModal();
      }
    } else if (act === 'timer-reset') {
      const t = getActiveKitchenTimers().find((x) => x.id === el.dataset.id);
      if (t) {
        t.running = false;
        t.remainingSec = t.presetSec;
        ensureKitchenTimerLoop();
        saveKitchenToolsLocal();
        renderKitchenToolsModal();
      }
    } else if (act === 'timer-preset') {
      const t = getActiveKitchenTimers().find((x) => x.id === el.dataset.id);
      if (t) {
        const s = Number(el.dataset.val) || 600;
        t.presetSec = s;
        t.remainingSec = s;
        t.running = false;
        ensureKitchenTimerLoop();
        saveKitchenToolsLocal();
        renderKitchenToolsModal();
      }
    } else if (act === 'timer-adjust') {
      const t = getActiveKitchenTimers().find((x) => x.id === el.dataset.id);
      if (t) {
        const next = Math.max(60, Math.min(7200, t.remainingSec + (Number(el.dataset.delta) || 60)));
        t.remainingSec = next;
        if (!t.running || next > t.presetSec) t.presetSec = next;
        saveKitchenToolsLocal();
        renderKitchenToolsModal();
      }
    } else if (act === 'conv-sub') {
      kitchenToolsState.convSubTab = el.dataset.val || 'mlg';
      renderKitchenToolsModal();
    } else if (act === 'mlg-item') {
      kitchenToolsState.mlgItem = el.dataset.val || 'leche';
      renderKitchenToolsModal();
    } else if (act === 'mlg-flip') {
      kitchenToolsState.mlgDir = kitchenToolsState.mlgDir === 'g_to_ml' ? 'ml_to_g' : 'g_to_ml';
      renderKitchenToolsModal();
    } else if (act === 'mlg-preset') {
      kitchenToolsState.mlgAmount = Number(el.dataset.val) || 100;
      renderKitchenToolsModal();
    } else if (act === 'conv-kind') {
      kitchenToolsState.convKind = el.dataset.val || 'cup_flour';
      renderKitchenToolsModal();
    } else if (act === 'sc-from') {
      kitchenToolsState.scalerFrom = Math.max(1, Math.min(24, (Number(kitchenToolsState.scalerFrom) || 2) + Number(el.dataset.delta)));
      renderKitchenToolsModal();
    } else if (act === 'sc-to') {
      kitchenToolsState.scalerTo = Math.max(1, Math.min(24, (Number(kitchenToolsState.scalerTo) || 4) + Number(el.dataset.delta)));
      renderKitchenToolsModal();
    } else if (act === 'cheat-tab') {
      kitchenToolsState.cheatTab = el.dataset.val || 'eggs';
      renderKitchenToolsModal();
    } else if (act === 'cheat-timer') {
      const mins = Number(el.dataset.min) || 5;
      const lbl = el.dataset.label || 'Cocina';
      pushCurrentModalToStack(() => openKitchenToolsModal(tab));
      window.startNamedKitchenTimer(mins, lbl, { openModalAfter: true });
    }
  };
}
