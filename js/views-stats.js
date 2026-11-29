// =========================================================================
// RECETARIO v1.0 — Módulo Lazy: Estadísticas de Cocina, Gráficas y Calendario
// =========================================================================

const CATEGORY_COLORS = {
  Desayunos: '#D98A1C',
  Comidas:   '#C2412D',
  Cenas:     '#7C2D12',
  Postres:   '#9D174D',
  Snacks:    '#0F766E',
  Salsas:    '#3F6B43',
  Bebidas:   '#1D4ED8',
};

const METHOD_COLORS = {
  'Air fryer':  '#C2412D',
  'Sartén':     '#D98A1C',
  'Horno':      '#7C2D12',
  'Olla':       '#3F6B43',
  'Sin fuego':  '#0F766E',
  'Microondas': '#2563EB',
  'Plancha':    '#9D174D',
};

function getCategoryColor(cat) {
  return CATEGORY_COLORS[cat] || '#C2412D';
}

function getMethodColor(method) {
  return METHOD_COLORS[method] || '#73675F';
}

function getStatsScopedLogs() {
  const profKey = normName(uiState.statsFilterProfile);
  const byProfile = (!profKey || profKey === 'all')
    ? cookHistory
    : cookHistory.filter((l) => (l.diners || []).some((d) => normName(d) === profKey));

  if (uiState.statsFilterRecipe && uiState.statsFilterRecipe !== 'all') {
    return {
      profileLogs: byProfile,
      subset: byProfile.filter((l) => l.recipeId === uiState.statsFilterRecipe),
    };
  }
  return { profileLogs: byProfile, subset: byProfile };
}

function formatFullWeekdayDate(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '';
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const raw = dt.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

// =========================================================================
// 1. HERO DESLIZABLE (RESUMEN GENERAL + CADA PERFIL)
// =========================================================================
function getStatsHeroDeck(recipeFilterId = 'all') {
  const poolLogs = recipeFilterId && recipeFilterId !== 'all'
    ? cookHistory.filter((l) => l.recipeId === recipeFilterId)
    : cookHistory;

  const counts = new Map();
  poolLogs.forEach((l) => {
    (l.diners || []).forEach((raw) => {
      const nm = String(raw || '').trim();
      const k = normName(nm);
      if (!k) return;
      if (!counts.has(k)) counts.set(k, { key: k, name: nm, cooks: 0 });
      counts.get(k).cooks += 1;
    });
  });

  const sortedProfiles = Array.from(counts.values())
    .sort((a, b) => (b.cooks - a.cooks) || a.name.localeCompare(b.name, 'es'))
    .slice(0, 8);

  const slides = [{ key: 'all', name: '', label: 'Todos', color: '#F59E88' }];
  sortedProfiles.forEach((p) => {
    slides.push({
      key: p.key,
      name: p.name,
      label: p.name,
      color: getProfileColorOnDark(p.name),
    });
  });
  return slides;
}

function getStatsHeroActiveIndex(deck) {
  if (!Array.isArray(deck) || deck.length === 0) return 0;
  const curKey = normName(uiState.statsFilterProfile) || 'all';
  if (curKey === 'all') return 0;
  const idx = deck.findIndex((s) => s.key === curKey);
  return idx >= 0 ? idx : 0;
}

function stepStatsHeroDeck(delta) {
  const deck = getStatsHeroDeck(uiState.statsFilterRecipe);
  if (deck.length <= 1) return;
  const curIdx = getStatsHeroActiveIndex(deck);
  const nextIdx = (curIdx + delta + deck.length) % deck.length;
  const target = deck[nextIdx];
  if (!target) return;

  uiState.statsHeroDir = delta > 0 ? 'right' : 'left';
  uiState.statsFilterProfile = target.key;
  try { if (navigator.vibrate) navigator.vibrate(7); } catch (e) {}
  renderStatsTab();
}

function jumpStatsHeroDeck(targetIdx) {
  const deck = getStatsHeroDeck(uiState.statsFilterRecipe);
  if (deck.length <= 1) return;
  const idx = Math.max(0, Math.min(deck.length - 1, Number(targetIdx) || 0));
  const curIdx = getStatsHeroActiveIndex(deck);
  if (idx === curIdx) return;
  const target = deck[idx];
  if (!target) return;

  uiState.statsHeroDir = idx > curIdx ? 'right' : 'left';
  uiState.statsFilterProfile = target.key;
  try { if (navigator.vibrate) navigator.vibrate(7); } catch (e) {}
  renderStatsTab();
}

function attachStatsHeroSwipe(rootEl) {
  if (!rootEl) return;
  const card = rootEl.querySelector('[data-stats-hero-swipe]');
  if (!card) return;
  const deckLen = Number(card.dataset.deckLen) || 0;
  if (deckLen <= 1) return;

  let startX = 0;
  let startY = 0;
  let dx = 0;
  let axis = '';
  let active = false;

  card.addEventListener('touchstart', (e) => {
    if (!e.touches || e.touches.length !== 1) return;
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    dx = 0;
    axis = '';
    active = true;
  }, { passive: true });

  card.addEventListener('touchmove', (e) => {
    if (!active || !e.touches || e.touches.length !== 1) return;
    const mx = e.touches[0].clientX - startX;
    const my = e.touches[0].clientY - startY;

    if (!axis) {
      if (Math.abs(mx) < 10 && Math.abs(my) < 10) return;
      if (Math.abs(mx) > Math.abs(my) * 1.15) {
        axis = 'x';
        card.classList.add('is-dragging');
      } else {
        axis = 'y';
        active = false;
        return;
      }
    }

    if (axis === 'x') {
      if (e.cancelable) e.preventDefault();
      dx = mx;
      const damp = Math.max(-90, Math.min(90, dx * 0.42));
      const fade = Math.max(0.72, 1 - Math.abs(dx) / 360);
      card.style.transform = `translate3d(${damp}px, 0, 0)`;
      card.style.opacity = String(fade);
    }
  }, { passive: false });

  const endSwipe = () => {
    if (!active) return;
    active = false;
    card.classList.remove('is-dragging');
    if (axis === 'x' && Math.abs(dx) >= 44) {
      const dir = dx < 0 ? 1 : -1;
      card.style.transform = '';
      card.style.opacity = '';
      stepStatsHeroDeck(dir);
      return;
    }
    card.style.transform = '';
    card.style.opacity = '';
  };

  card.addEventListener('touchend', endSwipe, { passive: true });
  card.addEventListener('touchcancel', endSwipe, { passive: true });
}

// =========================================================================
// 2. CALENDARIO MENSUAL DE ACTIVIDAD (ACTUALIZACIÓN PARCIAL)
// =========================================================================
function buildSelectedDayDetailHtml(iso, subset) {
  if (!iso) {
    return `
      <div class="p-3.5 rounded-2xl bg-canvas/80 dark:bg-surfaceDarkAlt border border-black/[0.05] dark:border-white/[0.07] text-xs text-inkMuted dark:text-white/60 text-center">
        Toca cualquier día con actividad para ver los platos preparados.
      </div>
    `;
  }
  const dayLogs = (subset || []).filter((l) => String(l.date || '').slice(0, 10) === iso);
  const dateLabel = formatFullWeekdayDate(iso);
  const isTodayIso = iso === todayISO();
  const todayBadge = isTodayIso
    ? `<span class="px-1.5 py-0.5 rounded-md bg-terracotta/15 text-terracotta text-[9.5px] font-extrabold uppercase tracking-wider">Hoy</span>`
    : '';

  if (dayLogs.length === 0) {
    return `
      <div class="p-3.5 rounded-2xl bg-canvas/80 dark:bg-surfaceDarkAlt border border-black/[0.05] dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-2">
        <span class="inline-flex items-center gap-1.5 text-xs font-extrabold text-ink dark:text-white">${esc(dateLabel)} ${todayBadge}</span>
        <span class="text-[11px] font-medium text-inkMuted dark:text-white/55">Sin platos registrados</span>
      </div>
    `;
  }

  const totalMins = dayLogs.reduce((s, l) => s + (Number(l.duration) || 0), 0);
  const durLabel = formatSessionDuration(totalMins);

  return `
    <div class="p-3.5 rounded-2xl bg-canvas/85 dark:bg-surfaceDarkAlt border border-black/[0.06] dark:border-white/[0.08] space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="inline-flex items-center gap-1.5 text-xs font-extrabold text-ink dark:text-white">${esc(dateLabel)} ${todayBadge}</span>
        <span class="px-2 py-0.5 rounded-lg bg-terracotta/12 text-terracotta text-[11px] font-extrabold tabular-nums">
          ${dayLogs.length} ${dayLogs.length === 1 ? 'plato' : 'platos'}${durLabel ? ` · ${durLabel}` : ''}
        </span>
      </div>

      <div class="hairline-list">
        ${dayLogs.map((l) => {
          const r = getRecipeById(l.recipeId);
          return `
            <div class="hairline-row flex flex-wrap items-center justify-between gap-2">
              <button type="button" data-action="open-recipe-sheet" data-recipe-id="${esc(l.recipeId)}" class="flex items-center gap-2 min-w-0 text-left">
                <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${r.color};"></span>
                <span class="text-xs font-extrabold text-ink dark:text-white leading-tight hover:text-terracotta">${esc(l.recipeName)}</span>
              </button>
              <div class="flex items-center gap-1.5 text-[11px] text-inkMuted dark:text-white/65 tabular-nums">
                ${l.methodUsed ? `<span class="method-tag">${esc(l.methodUsed)}</span>` : ''}
                ${l.batchRating > 0 ? `<span class="px-1.5 py-0.5 rounded-md bg-amber-500/14 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold">★ ${formatStarRating(l.batchRating)}</span>` : ''}
                ${l.duration ? `<span class="text-[10.5px] opacity-75">${l.duration}m</span>` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function buildMonthlyCalendarGrid(subset, monthKey) {
  const byDay = {};
  (subset || []).forEach((l) => {
    const iso = String(l.date || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return;
    if (!byDay[iso]) byDay[iso] = [];
    byDay[iso].push(l);
  });

  const now = new Date();
  const curMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  let activeMonth = /^\d{4}-\d{2}$/.test(monthKey) ? monthKey : curMonthKey;

  const [yearNum, monthNum] = activeMonth.split('-').map(Number);
  const firstDay = new Date(yearNum, monthNum - 1, 1);
  const daysInMonth = new Date(yearNum, monthNum, 0).getDate();
  const startOffset = (firstDay.getDay() + 6) % 7;

  const prevDt = new Date(yearNum, monthNum - 2, 1);
  const nextDt = new Date(yearNum, monthNum, 1);
  const pad2 = (n) => String(n).padStart(2, '0');
  const prevKey = `${prevDt.getFullYear()}-${pad2(prevDt.getMonth() + 1)}`;
  const nextKey = `${nextDt.getFullYear()}-${pad2(nextDt.getMonth() + 1)}`;

  const monthTitleRaw = firstDay.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
  const monthTitle = monthTitleRaw.charAt(0).toUpperCase() + monthTitleRaw.slice(1);

  const cells = [];
  for (let i = 0; i < startOffset; i++) cells.push({ empty: true });

  let monthCooks = 0;
  let monthActiveDays = 0;
  let latestActiveIso = '';
  const todayStr = todayISO();

  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${yearNum}-${pad2(monthNum)}-${pad2(d)}`;
    const count = (byDay[iso] || []).length;
    if (count > 0) {
      monthCooks += count;
      monthActiveDays += 1;
      latestActiveIso = iso;
    }
    cells.push({ empty: false, day: d, iso, count, isToday: iso === todayStr });
  }

  return {
    activeMonth, monthTitle, prevKey, nextKey, canGoNext: activeMonth < curMonthKey,
    cells, monthCooks, monthActiveDays, latestActiveIso,
  };
}

function buildHeatmapCardInnerHtml(subset) {
  const hm = computeActivityHeatmap(subset);
  const todayStr = todayISO();
  const todayMonthKey = todayStr.slice(0, 7);
  const mc = buildMonthlyCalendarGrid(subset, uiState.heatmapMonthKey);
  uiState.heatmapMonthKey = mc.activeMonth;

  const selBelongsToMonth = uiState.heatmapSelectedDate && uiState.heatmapSelectedDate.startsWith(mc.activeMonth);
  const selDate = selBelongsToMonth
    ? uiState.heatmapSelectedDate
    : (mc.activeMonth === todayMonthKey ? todayStr : mc.latestActiveIso);
  const showBackToToday = mc.activeMonth !== todayMonthKey || selDate !== todayStr;

  const dayBtnClass = (count, isSelected, isToday) => {
    const ring = isSelected ? ' ring-2 ring-goldBrand ring-offset-1 ring-offset-white dark:ring-offset-surfaceDark' : '';
    const todayBorder = isToday && !isSelected ? ' border-2 border-terracotta font-extrabold text-terracotta' : '';
    if (count === 0) {
      if (isToday && !isSelected) return 'bg-terracotta/12 dark:bg-terracotta/25 border-2 border-terracotta text-terracotta dark:text-amber-200 font-extrabold';
      return 'bg-canvas/70 dark:bg-surfaceDarkAlt/70 text-inkMuted dark:text-white/55 border border-black/[0.05] dark:border-white/[0.06]' + ring;
    }
    if (count === 1) return 'bg-terracotta/15 dark:bg-terracotta/25 text-terracotta dark:text-amber-200 border border-terracotta/30 font-extrabold' + todayBorder + ring;
    if (count === 2) return 'bg-terracotta text-white border border-transparent font-extrabold' + todayBorder + ring;
    return 'bg-goldBrand dark:bg-amber-400 text-white dark:text-pine border border-transparent font-extrabold' + todayBorder + ring;
  };

  return `
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 class="font-display text-sm font-extrabold text-ink dark:text-white">Calendario de Cocina</h3>
        <p class="text-[11px] text-inkMuted dark:text-white/55 tabular-nums">
          ${hm.totalInRange} ${hm.totalInRange === 1 ? 'plato' : 'platos'} en ${hm.activeDays} ${hm.activeDays === 1 ? 'día activo' : 'días activos'}${hm.maxWeekStreak >= 2 ? ` · Racha: ${hm.maxWeekStreak} sem.` : ''}
        </p>
      </div>
      ${showBackToToday ? `
        <button type="button" data-action="reset-heatmap-today"
          class="btn-tap px-2.5 py-1 rounded-xl bg-terracotta/12 text-terracotta text-[11px] font-extrabold">
          Volver a hoy
        </button>
      ` : ''}
    </div>

    <div class="flex items-center justify-between gap-2 px-1">
      <button type="button" data-action="step-heatmap-month" data-val="${mc.prevKey}"
        class="btn-tap w-8 h-8 rounded-xl bg-canvas dark:bg-surfaceDarkAlt border border-black/[0.07] dark:border-white/12 flex items-center justify-center text-ink dark:text-white" aria-label="Mes anterior">
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>
      </button>
      <div class="text-center min-w-0">
        <div class="font-display text-sm font-extrabold text-ink dark:text-white">${esc(mc.monthTitle)}</div>
        <div class="text-[10.5px] font-semibold text-inkMuted dark:text-white/55 tabular-nums">
          ${mc.monthCooks > 0 ? `${mc.monthCooks} ${mc.monthCooks === 1 ? 'plato' : 'platos'} · ${mc.monthActiveDays} ${mc.monthActiveDays === 1 ? 'día' : 'días'}` : 'Sin cocinados este mes'}
        </div>
      </div>
      <button type="button" data-action="step-heatmap-month" data-val="${mc.nextKey}" ${!mc.canGoNext ? 'disabled' : ''}
        class="btn-tap w-8 h-8 rounded-xl bg-canvas dark:bg-surfaceDarkAlt border border-black/[0.07] dark:border-white/12 flex items-center justify-center text-ink dark:text-white disabled:opacity-35" aria-label="Mes siguiente">
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>
      </button>
    </div>

    <div class="grid grid-cols-7 gap-1.5 text-center text-[10px] font-extrabold uppercase tracking-wider text-inkMuted/80 dark:text-white/45 select-none">
      <span>L</span><span>M</span><span>X</span><span>J</span><span>V</span><span>S</span><span>D</span>
    </div>

    <div class="grid grid-cols-7 gap-1.5">
      ${mc.cells.map((c) => {
        if (c.empty) return '<div class="h-10"></div>';
        return `
          <button type="button" data-action="select-heatmap-day" data-iso="${c.iso}"
            class="btn-tap h-10 rounded-xl flex flex-col items-center justify-center tabular-nums leading-none ${dayBtnClass(c.count, c.iso === selDate, c.isToday)}">
            <span class="text-xs font-bold">${c.day}</span>
            ${c.count > 0 ? `<span class="text-[9px] font-extrabold opacity-85 mt-0.5">${c.count === 1 ? '•' : `×${c.count}`}</span>` : ''}
          </button>
        `;
      }).join('')}
    </div>

    <div id="stats-heatmap-detail">
      ${buildSelectedDayDetailHtml(selDate, subset)}
    </div>
  `;
}

function updateStatsHeatmapPartial() {
  const card = document.getElementById('stats-heatmap-card');
  if (!card) { renderStatsTab(); return; }
  card.innerHTML = buildHeatmapCardInnerHtml(getStatsScopedLogs().subset);
}

function selectHeatmapDayPartial(iso) {
  uiState.heatmapSelectedDate = iso || '';
  updateStatsHeatmapPartial();
}

// =========================================================================
// 3. HACE TIEMPO QUE NO COCINAS / POR ESTRENAR (ACTUALIZACIÓN PARCIAL)
// =========================================================================
function buildDustyRecipesInnerHtml() {
  const dusty = computeDustyRecipesRanking();
  if (dusty.cooked.length === 0 && dusty.unplayed.length === 0) return '';
  const activeTab = uiState.dustyTab === 'unplayed' && dusty.unplayed.length > 0 ? 'unplayed' : 'dusty';
  const fullRows = activeTab === 'unplayed' ? dusty.unplayed : dusty.cooked;
  const isExpanded = Boolean(uiState.dustyExpanded);
  const rows = isExpanded ? fullRows : fullRows.slice(0, 6);

  return `
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 class="font-display text-sm font-extrabold text-ink dark:text-white">Hace tiempo que no cocinas</h3>
        <p class="text-[11px] text-inkMuted dark:text-white/55">
          ${activeTab === 'unplayed' ? 'Recetas pendientes de estrenar ordenadas por nota' : 'Recetas que llevan más días sin salir a los fogones'}
        </p>
      </div>
      <div class="seg-control bg-canvas dark:bg-surfaceDarkAlt border border-[#E2DACE] dark:border-white/12" data-seg-id="dusty-tab">
        <span class="seg-thumb ${activeTab === 'unplayed' ? 'seg-thumb-amber' : 'seg-thumb-pine'}"></span>
        <button type="button" data-action="set-dusty-tab" data-val="dusty" data-seg-active="${activeTab === 'dusty' ? 'true' : 'false'}"
          class="seg-btn btn-tap px-2.5 py-1 rounded-lg text-[11px] font-bold ${activeTab === 'dusty' ? 'text-white' : 'text-inkMuted dark:text-white/65'}">
          Más días
        </button>
        <button type="button" data-action="set-dusty-tab" data-val="unplayed" ${dusty.unplayed.length === 0 ? 'disabled' : ''} data-seg-active="${activeTab === 'unplayed' ? 'true' : 'false'}"
          class="seg-btn btn-tap px-2.5 py-1 rounded-lg text-[11px] font-bold disabled:opacity-40 ${activeTab === 'unplayed' ? 'text-white' : 'text-inkMuted dark:text-white/65'}">
          Por estrenar (${dusty.unplayed.length})
        </button>
      </div>
    </div>

    <div class="hairline-list stagger-list">
      ${rows.map((item) => {
        const r = item.recipe;
        const avgInfo = getRecipeAverageRating(r);
        const avgLabel = avgInfo.count > 0 ? formatAverageRating(avgInfo.avg) : '';
        const hasPhoto = hasPhotoRef(r.coverPhoto);
        const pillTone = item.days === null
          ? (avgInfo.avg >= 4.0 || isRecipeFavoriteByAny(r) ? 'is-warm' : 'is-mild')
          : item.days === 0
            ? 'is-fresh'
            : item.days < 7
              ? 'is-mild'
              : item.days < 30
                ? 'is-warm'
                : 'is-hot';
        const pillText = item.days === null
          ? (avgLabel ? `★ ${avgLabel} · Estrenar` : 'Sin notas · Estrenar')
          : formatDustyLabel(item.days);

        return `
          <div class="hairline-row flex items-center justify-between gap-2.5">
            <button type="button" data-action="open-recipe-sheet" data-recipe-id="${esc(r.id)}" class="flex items-center gap-2.5 min-w-0 text-left">
              ${hasPhoto
                ? `<img ${renderPhotoImgAttrs(r.coverPhoto, 'recipe-thumb-sm')} alt="${esc(r.name)}" />`
                : `<span class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style="background:${r.color}18; color:${r.color}; box-shadow: inset 0 0 0 1px ${r.color}24;">${recipeIconSvg(r.icon, 'w-4 h-4')}</span>`}
              <div class="min-w-0">
                <div class="text-xs font-extrabold text-ink dark:text-white truncate">${esc(r.name)}</div>
                <div class="mt-0.5 flex items-center gap-1.5 flex-wrap tabular-nums">
                  <span class="dust-pill ${pillTone}">${esc(pillText)}</span>
                  ${item.days !== null ? `<span class="text-[10.5px] font-semibold text-inkMuted dark:text-white/50">${item.cooks}×</span>` : ''}
                </div>
              </div>
            </button>
            <button type="button" data-action="quick-cook-recipe" data-recipe-id="${esc(r.id)}"
              class="btn-tap shrink-0 px-2.5 py-1.5 rounded-xl bg-canvas dark:bg-surfaceDarkAlt text-[11px] font-extrabold text-terracotta">
              Cocinar →
            </button>
          </div>
        `;
      }).join('')}
    </div>

    ${fullRows.length > 6 ? `
      <div class="pt-1 text-center">
        <button type="button" data-action="toggle-dusty-expand"
          class="btn-tap px-3.5 py-1.5 rounded-xl bg-canvas dark:bg-surfaceDarkAlt border border-black/[0.06] dark:border-white/10 text-[11px] font-extrabold text-inkMuted dark:text-white/75 tabular-nums">
          ${isExpanded ? 'Ver menos' : `Ver todas (${fullRows.length})`}
        </button>
      </div>
    ` : ''}
  `;
}

function updateStatsDustyPartial() {
  const card = document.getElementById('stats-dusty-card');
  if (!card) { renderStatsTab(); return; }
  card.innerHTML = buildDustyRecipesInnerHtml();
  requestAnimationFrame(() => {
    syncSegmentedControls();
    if (typeof hydratePhotoElements === 'function') hydratePhotoElements(card);
  });
}

// =========================================================================
// 4. RENDER PRINCIPAL DE LA PESTAÑA STATS
// =========================================================================
function renderStatsTab() {
  const container = document.getElementById('view-stats');
  if (!container) return;
  destroyActiveCharts();

  if (cookHistory.length === 0) {
    container.innerHTML = `
      <div class="card-pro rounded-[26px] border-dashed p-10 text-center anim-in">
        <div class="w-14 h-14 mx-auto rounded-2xl bg-terracotta/12 text-terracotta flex items-center justify-center mb-3">
          ${recipeIconSvg('pot', 'w-7 h-7')}
        </div>
        <h3 class="font-display text-lg font-extrabold text-ink dark:text-white">Tus estadísticas de cocina aparecerán aquí</h3>
        <p class="text-xs text-inkMuted dark:text-white/60 mt-1.5 max-w-xs mx-auto leading-relaxed">
          En cuanto registres tus primeros cocinados verás tu Rango de Cocina, gráficas por categoría y método, calendario mensual y recetas por rescatar.
        </p>
        <div class="mt-5 flex flex-wrap items-center justify-center gap-2">
          <button type="button" data-nav="cook" class="btn-tap btn-primary-pro px-5 py-2.5 rounded-xl text-white text-xs font-bold">Registrar primer cocinado</button>
          <button type="button" data-action="open-ratings-overview" data-scope="all" class="btn-tap card-pro px-4 py-2.5 rounded-xl text-xs font-bold text-ink dark:text-white">Recuento ★</button>
        </div>
      </div>
    `;
    return;
  }

  const diners = getAllDinersWithCounts();
  const activeProfKey = normName(uiState.statsFilterProfile) || 'all';
  if (activeProfKey !== 'all' && !diners.some((d) => d.key === activeProfKey)) {
    uiState.statsFilterProfile = 'all';
  }
  const { profileLogs, subset } = getStatsScopedLogs();

  const cookedRecipeIds = [...new Set(profileLogs.map((l) => l.recipeId))];
  if (uiState.statsFilterRecipe !== 'all' && !cookedRecipeIds.includes(uiState.statsFilterRecipe)) {
    uiState.statsFilterRecipe = 'all';
  }
  const finalSubset = uiState.statsFilterRecipe === 'all'
    ? profileLogs
    : profileLogs.filter((l) => l.recipeId === uiState.statsFilterRecipe);

  const selectedRecipeObj = uiState.statsFilterRecipe !== 'all' ? getRecipeById(uiState.statsFilterRecipe) : null;
  const isAllProf = !normName(uiState.statsFilterProfile) || normName(uiState.statsFilterProfile) === 'all';
  const activeProfObj = !isAllProf ? getUserProfile(uiState.statsFilterProfile) : null;

  const totalCooks = finalSubset.length;
  const totalMins = finalSubset.reduce((s, l) => s + (Number(l.duration) || 0), 0);
  const totalHours = (totalMins / 60).toFixed(1);
  const uniqueCooked = new Set(finalSubset.map((l) => l.recipeId)).size;
  const avgMins = Math.round(totalMins / Math.max(1, totalCooks));
  const totalServings = finalSubset.reduce((s, l) => s + (Number(l.servingsMade) || 0), 0);

  // Receta estrella / nota media
  const ratedBatches = finalSubset.filter((l) => Number(l.batchRating) > 0);
  const avgBatchRating = ratedBatches.length > 0
    ? (ratedBatches.reduce((s, l) => s + Number(l.batchRating), 0) / ratedBatches.length).toFixed(1)
    : null;

  const topRatedRecipe = recipes
    .map((r) => ({ r, score: isAllProf ? getRecipeAverageRating(r).avg : getRecipeRatingFor(r, activeProfObj.key) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)[0] || null;

  // Agregado para Donut (Categorías en vista global; Métodos al filtrar una receta)
  const donutAgg = {};
  finalSubset.forEach((l) => {
    const k = selectedRecipeObj
      ? (l.methodUsed || 'Otro')
      : (l.category || getRecipeById(l.recipeId).category || 'Comidas');
    if (!donutAgg[k]) donutAgg[k] = { label: k, count: 0, mins: 0 };
    donutAgg[k].count += 1;
    donutAgg[k].mins += Number(l.duration) || 0;
  });
  const sortedDonutData = Object.values(donutAgg)
    .map((item) => ({
      ...item,
      color: selectedRecipeObj ? getMethodColor(item.label) : getCategoryColor(item.label),
      hours: Number((item.mins / 60).toFixed(1)),
      pct: Math.round((item.count / Math.max(1, totalCooks)) * 100),
    }))
    .sort((a, b) => (uiState.statsDonutMode === 'hours' ? b.hours - a.hours : b.count - a.count));

  // Agregado por método en vista global
  const methodAgg = {};
  if (!selectedRecipeObj) {
    finalSubset.forEach((l) => {
      const m = (l.methodUsed || '').trim();
      if (!m) return;
      methodAgg[m] = (methodAgg[m] || 0) + 1;
    });
  }
  const sortedMethods = Object.entries(methodAgg)
    .map(([name, count]) => ({ name, count, pct: Math.round((count / Math.max(1, totalCooks)) * 100), color: getMethodColor(name) }))
    .sort((a, b) => b.count - a.count);

  // Top receta más cocinada
  const byRecipeCounts = {};
  finalSubset.forEach((l) => { byRecipeCounts[l.recipeId] = (byRecipeCounts[l.recipeId] || 0) + 1; });
  const topCookedEntry = Object.entries(byRecipeCounts).sort((a, b) => b[1] - a[1])[0] || null;
  const topCookedRecipe = topCookedEntry ? { recipe: getRecipeById(topCookedEntry[0]), count: topCookedEntry[1] } : null;

  // Ritmo últimos 6 meses
  const now = new Date();
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    const label = dt.toLocaleDateString('es-ES', { month: 'short' }).replace('.', '');
    months.push({ key, label, count: 0 });
  }
  finalSubset.forEach((l) => {
    const k = String(l.date || '').slice(0, 7);
    const found = months.find((x) => x.key === k);
    if (found) found.count += 1;
  });
  const maxMonth = Math.max(1, ...months.map((x) => x.count));

  // Rango de Cocina
  const chefRank = !selectedRecipeObj ? computeChefRank(finalSubset) : null;

  // Hero deslizable
  const heroDeck = getStatsHeroDeck(uiState.statsFilterRecipe);
  const heroIdx = getStatsHeroActiveIndex(heroDeck);
  const heroAnimCls = uiState.statsHeroDir === 'right'
    ? 'hero-slide-right'
    : uiState.statsHeroDir === 'left'
      ? 'hero-slide-left'
      : 'anim-in';
  uiState.statsHeroDir = '';

  const recentFive = [...finalSubset].sort((a, b) => cookChronoKey(a).localeCompare(cookChronoKey(b))).slice(-5);
  const latestCook = recentFive[recentFive.length - 1] || null;

  const heroPagerHtml = heroDeck.length > 1 ? (() => {
    const prev = heroDeck[(heroIdx - 1 + heroDeck.length) % heroDeck.length];
    const next = heroDeck[(heroIdx + 1) % heroDeck.length];
    return `
      <div class="hero-pager-bar relative z-10">
        <button type="button" data-action="step-stats-hero" data-delta="-1" class="hero-pager-btn btn-tap">
          <span>‹</span>
          <span class="max-w-[78px] truncate">${esc(prev.label)}</span>
        </button>
        <div class="hero-pager-dots">
          ${heroDeck.map((s, idx) => `
            <button type="button" data-action="jump-stats-hero" data-idx="${idx}" aria-label="${esc(s.label)}"
              class="hero-pager-dot ${idx === heroIdx ? 'is-active' : ''}"
              style="${idx === heroIdx ? `--dot-col:${s.color};` : ''}"></button>
          `).join('')}
        </div>
        <button type="button" data-action="step-stats-hero" data-delta="1" class="hero-pager-btn btn-tap">
          <span class="max-w-[78px] truncate">${esc(next.label)}</span>
          <span>›</span>
        </button>
      </div>
    `;
  })() : '';

  const heroTint = selectedRecipeObj
    ? selectedRecipeObj.color
    : (activeProfObj ? activeProfObj.color : '#C2412D');
  const heroBg = `radial-gradient(ellipse 64% 60% at 12% 18%, ${heroTint}40 0%, transparent 66%), radial-gradient(ellipse 56% 54% at 90% 84%, rgba(251, 191, 36, 0.18) 0%, transparent 64%), linear-gradient(152deg, #160D0A 0%, #261611 54%, #2B1E0E 100%)`;

  const heroBarHtml = sortedDonutData.length > 0
    ? sortedDonutData.slice(0, 5).map((d) => `<div class="vs-dom-seg" style="width:${Math.max(5, d.pct)}%; background:${d.color};" title="${esc(d.label)}: ${d.count}"></div>`).join('')
    : `<div class="vs-dom-seg" style="width:100%; background:#C2412D; opacity:0.6;"></div>`;

  const heroCardHtml = `
    <div data-stats-hero-swipe data-deck-len="${heroDeck.length}"
      class="vs-duel-hero stats-hero-swipe cover-sheen rounded-[26px] p-4 sm:p-5 text-white ${heroAnimCls}"
      style="background:${heroBg};">
      <div class="flex items-center justify-between gap-2 mb-3.5 relative z-10">
        <div class="flex items-center gap-2 min-w-0">
          <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-400/18 border border-amber-300/35 text-[10px] font-extrabold uppercase tracking-widest text-amber-200 shrink-0">
            ${selectedRecipeObj ? recipeIconSvg(selectedRecipeObj.icon, 'w-3 h-3 text-amber-300 shrink-0') : recipeIconSvg('crown', 'w-3 h-3 text-amber-300 shrink-0')}
            <span>${selectedRecipeObj ? 'Ficha de Receta' : (activeProfObj ? 'Perfil en Cocina' : 'Resumen Cocina')}</span>
          </span>
          ${selectedRecipeObj ? `<span class="text-[11px] font-bold text-white/85 truncate">${esc(selectedRecipeObj.name)}</span>` : ''}
        </div>
        ${chefRank ? `
          <button type="button" data-action="open-chef-ranks"
            class="btn-tap px-2.5 py-0.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-[10.5px] font-extrabold text-amber-200 tabular-nums shrink-0">
            Nv. ${chefRank.level} · ${esc(chefRank.title)}
          </button>
        ` : `
          <span class="px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[10.5px] font-bold text-white/85 tabular-nums shrink-0">
            ${totalCooks}×
          </span>
        `}
      </div>

      <div class="flex items-center justify-between gap-3 relative z-10">
        <div class="flex items-center gap-3 min-w-0">
          ${activeProfObj
            ? renderProfileAvatarHtml(activeProfObj.name, 'w-11 h-11 text-sm ring-2 ring-white/25')
            : (topCookedRecipe
                ? `<span class="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border border-white/25" style="background: linear-gradient(135deg, ${topCookedRecipe.recipe.color}, ${topCookedRecipe.recipe.color2 || topCookedRecipe.recipe.color});">${recipeIconSvg(topCookedRecipe.recipe.icon, 'w-6 h-6 text-white')}</span>`
                : `<span class="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">${recipeIconSvg('pot', 'w-6 h-6')}</span>`)}
          <div class="min-w-0">
            <div class="text-[9.5px] font-extrabold uppercase tracking-wider text-amber-200/90">
              ${activeProfObj ? 'Platos disfrutados' : (selectedRecipeObj ? 'Tiempo medio' : 'Plato más repetido')}
            </div>
            <div class="font-display text-lg font-extrabold leading-tight truncate mt-0.5">
              ${activeProfObj
                ? esc(activeProfObj.name)
                : (selectedRecipeObj
                    ? `${avgMins} min / tanda`
                    : (topCookedRecipe ? esc(topCookedRecipe.recipe.name) : '—'))}
            </div>
            <div class="text-[11px] text-white/75 mt-0.5 truncate tabular-nums">
              ${activeProfObj
                ? `${totalCooks} ${totalCooks === 1 ? 'plato' : 'platos'} · ${uniqueCooked} ${uniqueCooked === 1 ? 'receta' : 'recetas'}`
                : (selectedRecipeObj
                    ? `${totalServings} raciones totales${avgBatchRating ? ` · ★ ${avgBatchRating} media` : ''}`
                    : (topCookedRecipe ? `${topCookedRecipe.count} veces · ${esc(topCookedRecipe.recipe.category || '')}` : '—'))}
            </div>
          </div>
        </div>

        <div class="hero-stat-plaque is-gold">
          <div class="font-display text-xl font-extrabold text-amber-300 tabular-nums leading-none">${totalHours}<span class="text-xs font-bold text-white/65 ml-0.5">h</span></div>
          <div class="text-[9px] font-bold uppercase tracking-wider text-white/60 mt-1">Cocina</div>
        </div>
      </div>

      <div class="mt-3.5 relative z-10">
        <div class="vs-dom-track">${heroBarHtml}</div>
        <div class="mt-1.5 flex items-center justify-between gap-2 text-[10.5px] leading-tight">
          <span class="text-white/75 font-medium truncate">
            ${sortedDonutData[0] ? `Top: <strong class="text-white">${esc(sortedDonutData[0].label)}</strong> (${sortedDonutData[0].pct}%)` : `${totalCooks} registros`}
          </span>
          <span class="shrink-0 tabular-nums font-bold text-amber-200">
            ${avgBatchRating ? `Media tanda ★ ${avgBatchRating}` : `${totalServings} raciones`}
          </span>
        </div>
      </div>

      ${recentFive.length > 0 ? `
        <div class="mt-3 vs-momentum-dock relative z-10">
          <div class="flex items-center gap-2 min-w-0">
            <span class="text-[9.5px] font-extrabold uppercase tracking-wider text-white/45 shrink-0">Últ. ${recentFive.length}</span>
            <div class="flex items-center gap-1.5">
              ${recentFive.map((l, idx) => {
                const isLast = idx === recentFive.length - 1;
                const rr = getRecipeById(l.recipeId);
                const msg = `${formatDisplayDate(l.date, l.createdAtMs)} · ${l.recipeName}${l.batchRating ? ` (★ ${formatStarRating(l.batchRating)})` : ''}`;
                return `
                  <button type="button" data-action="toast-info" data-msg="${esc(msg)}"
                    class="vs-duel-chip ${isLast ? 'is-latest' : ''}"
                    style="background:${isLast ? rr.color : rr.color + '44'}; border:1.5px solid ${rr.color}; color:#fff; --chip-glow:${rr.color};"
                    title="${esc(msg)}">
                    ${recipeIconSvg(rr.icon, 'w-3 h-3')}
                  </button>
                `;
              }).join('')}
            </div>
          </div>
          ${latestCook ? `
            <span class="vs-last-badge">
              <span class="truncate max-w-[130px]">Últ: <strong class="text-amber-200">${esc(getCompactRecipeName(getRecipeById(latestCook.recipeId)))}</strong></span>
            </span>
          ` : ''}
        </div>
      ` : ''}

      ${heroPagerHtml}
    </div>
  `;

  // Controles superiores (Perfiles + PNG + Filtro Receta)
  const topControlsHtml = `
    <div class="flex items-center gap-1.5">
      <div class="scroll-strip no-scrollbar flex-1 min-w-0">
        <button type="button" data-action="filter-stats-profile" data-val="all"
          class="profile-chip is-icon-only btn-tap shrink-0 ${isAllProf ? 'is-active' : ''}"
          title="Todos los perfiles" aria-label="Todos">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.5"/></svg>
        </button>
        ${diners.map((d) => {
          const isAct = !isAllProf && d.key === activeProfKey;
          return `
            <button type="button" data-action="filter-stats-profile" data-val="${esc(d.key)}"
              class="profile-chip btn-tap shrink-0 ${isAct ? 'is-active' : ''}">
              ${renderProfileAvatarHtml(d.name, 'w-5 h-5 text-[9px] ring-1 ring-white/25')}
              <span>${esc(d.name)}</span>
              <span class="text-[10px] font-extrabold tabular-nums ${isAct ? 'text-amber-300' : 'text-inkMuted dark:text-white/55'}">${d.cooks}</span>
            </button>
          `;
        }).join('')}
      </div>
      <button type="button" data-action="open-recap-png"
        class="btn-tap shrink-0 h-9 px-3 rounded-2xl bg-pine dark:bg-terracotta text-white text-xs font-extrabold inline-flex items-center gap-1 shadow-xs"
        title="Exportar Resumen en PNG">
        <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>
        <span>PNG</span>
      </button>
    </div>

    ${cookedRecipeIds.length > 0 ? `
      <div class="scroll-strip no-scrollbar">
        <button type="button" data-action="filter-stats-recipe" data-val="all"
          class="btn-tap shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border ${uiState.statsFilterRecipe === 'all' ? 'bg-pine dark:bg-terracotta text-white border-transparent shadow-xs' : 'pill-chip text-ink dark:text-white/80'}">
          Todo el recetario
        </button>
        ${cookedRecipeIds.map((rid) => {
          const r = getRecipeById(rid);
          const active = uiState.statsFilterRecipe === rid;
          return `
            <button type="button" data-action="filter-stats-recipe" data-val="${esc(rid)}"
              class="btn-tap shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border flex items-center gap-1.5 ${active ? 'text-white border-transparent shadow-xs' : 'pill-chip text-ink dark:text-white/80'}"
              style="${active ? `background:${r.color};` : ''}">
              <span class="w-2 h-2 rounded-full" style="background:${active ? '#fff' : r.color}"></span>
              <span>${esc(getCompactRecipeName(r))}</span>
            </button>
          `;
        }).join('')}
      </div>
    ` : ''}
  `;

  // Tarjeta Rango de Cocina
  const chefRankCardHtml = chefRank ? (() => {
    const t = chefRank.tier;
    const msg = chefRank.isMaxRank
      ? 'Has alcanzado el rango máximo de tu cocina'
      : (chefRank.remainingCooks === 1
          ? `Falta 1 plato para ${chefRank.nextTier.title}`
          : `Faltan ${chefRank.remainingCooks} platos para ${chefRank.nextTier.title}`);
    return `
      <div class="card-pro chef-rank-card rounded-[24px] p-4 sm:p-5 anim-in space-y-3.5" style="--gr-accent:${t.accent};">
        <div class="flex items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <span class="chef-rank-emblem" style="background: linear-gradient(135deg, ${t.accent}, ${t.accent2});">
              ${recipeIconSvg(t.icon, 'w-5 h-5 text-white')}
            </span>
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="text-[10px] font-extrabold uppercase tracking-[0.12em] text-inkMuted dark:text-white/50">Rango de Cocina</span>
                <span class="px-1.5 py-0.5 rounded-md text-[10px] font-extrabold tabular-nums text-white" style="background:${t.accent};">Nv. ${chefRank.level}</span>
              </div>
              <h3 class="font-display text-base sm:text-lg font-extrabold text-ink dark:text-white leading-tight truncate mt-0.5">${esc(chefRank.title)}</h3>
              <p class="text-[11px] text-inkMuted dark:text-white/55 truncate mt-0.5">${esc(chefRank.tagline)}</p>
            </div>
          </div>
          <button type="button" data-action="open-chef-ranks"
            class="btn-tap shrink-0 px-2.5 py-1.5 rounded-xl bg-canvas dark:bg-surfaceDarkAlt border border-black/[0.07] dark:border-white/10 text-[11px] font-extrabold text-ink dark:text-white hover:border-terracotta">
            Rangos ›
          </button>
        </div>

        <div class="space-y-1.5">
          <div class="flex items-center justify-between gap-2 text-[11px]">
            <span class="font-bold text-ink dark:text-white/85 truncate">${esc(msg)}</span>
            <span class="shrink-0 font-extrabold tabular-nums" style="color:${t.accent};">
              ${chefRank.isMaxRank ? `${chefRank.totalCooks} platos` : `${chefRank.totalCooks} / ${chefRank.nextTier.minCooks}`}
            </span>
          </div>
          <div class="chef-rank-track">
            <div class="chef-rank-fill" style="width:${chefRank.progressPct}%; background: linear-gradient(90deg, ${t.accent}, ${t.accent2});"></div>
          </div>
        </div>

        <div class="grid grid-cols-3 gap-2 pt-0.5">
          <div class="chef-rank-stat">
            <div class="text-[9.5px] font-bold uppercase tracking-wider text-inkMuted dark:text-white/50 truncate">Estrenadas</div>
            <div class="font-display text-xs sm:text-sm font-extrabold text-ink dark:text-white tabular-nums mt-0.5">
              ${chefRank.uniqueCooked}/${chefRank.totalCollection} <span class="text-[10px] font-bold text-emeraldBrand dark:text-emerald-400">(${chefRank.collectionPct}%)</span>
            </div>
          </div>
          <div class="chef-rank-stat">
            <div class="text-[9.5px] font-bold uppercase tracking-wider text-inkMuted dark:text-white/50 truncate">Tiempo</div>
            <div class="font-display text-xs sm:text-sm font-extrabold text-ink dark:text-white tabular-nums mt-0.5">${chefRank.totalHours}h</div>
          </div>
          <div class="chef-rank-stat">
            <div class="text-[9.5px] font-bold uppercase tracking-wider text-inkMuted dark:text-white/50 truncate">Clásicas</div>
            <div class="font-display text-xs sm:text-sm font-extrabold text-ink dark:text-white tabular-nums mt-0.5">${chefRank.masteredRecipes} <span class="text-[10px] font-semibold text-inkMuted dark:text-white/50">(3+×)</span></div>
          </div>
        </div>
      </div>
    `;
  })() : '';

  // Donut interactivo
  const totalDonutHours = sortedDonutData.reduce((acc, x) => acc + (x.hours || 0), 0) || 1;
  const donutCardHtml = sortedDonutData.length > 0 ? `
    <div class="card-pro rounded-[24px] p-5 anim-in">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 class="font-display text-sm font-extrabold text-ink dark:text-white">
            ${selectedRecipeObj ? `Métodos en ${esc(selectedRecipeObj.name)}` : 'Distribución por categoría'}
          </h3>
          <p class="text-[11px] text-inkMuted dark:text-white/55">Toca cualquier segmento para ver el detalle</p>
        </div>
        <div class="seg-control bg-canvas dark:bg-surfaceDarkAlt border border-[#E2DACE] dark:border-white/12" data-seg-id="donut-mode">
          <span class="seg-thumb seg-thumb-pine"></span>
          <button type="button" data-action="set-stats-donut-mode" data-val="cooks" data-seg-active="${uiState.statsDonutMode === 'cooks' ? 'true' : 'false'}"
            class="seg-btn btn-tap px-2.5 py-1 rounded-lg text-[11px] font-bold ${uiState.statsDonutMode === 'cooks' ? 'text-white' : 'text-inkMuted dark:text-white/65'}">
            Platos
          </button>
          <button type="button" data-action="set-stats-donut-mode" data-val="hours" data-seg-active="${uiState.statsDonutMode === 'hours' ? 'true' : 'false'}"
            class="seg-btn btn-tap px-2.5 py-1 rounded-lg text-[11px] font-bold ${uiState.statsDonutMode === 'hours' ? 'text-white' : 'text-inkMuted dark:text-white/65'}">
            Horas
          </button>
        </div>
      </div>

      <div class="flex flex-col sm:flex-row items-center gap-5">
        <div class="relative w-[196px] h-[196px] shrink-0">
          <canvas id="chart-kitchen-donut"></canvas>
          <div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
            <span id="donut-center-val" class="font-display text-2xl font-extrabold text-ink dark:text-white tabular-nums leading-none">
              ${uiState.statsDonutMode === 'hours' ? `${totalHours}h` : totalCooks}
            </span>
            <span id="donut-center-lbl" class="text-[10px] font-extrabold text-ink dark:text-white/90 mt-1 leading-tight line-clamp-2 w-full">
              ${uiState.statsDonutMode === 'hours' ? 'en cocina' : 'platos'}
            </span>
            <span id="donut-center-sub" class="text-[9.5px] font-semibold text-inkMuted dark:text-white/55 mt-0.5 tabular-nums truncate w-full">
              ${sortedDonutData.length} ${selectedRecipeObj ? (sortedDonutData.length === 1 ? 'método' : 'métodos') : (sortedDonutData.length === 1 ? 'categoría' : 'categorías')}
            </span>
          </div>
        </div>

        <div id="donut-legend-list" class="flex-1 w-full space-y-1">
          ${sortedDonutData.slice(0, 7).map((item, idx) => {
            const sharePct = uiState.statsDonutMode === 'hours'
              ? Math.max(4, Math.round(((item.hours || 0) / totalDonutHours) * 100))
              : Math.max(4, item.pct);
            return `
              <button type="button" data-donut-idx="${idx}" class="donut-legend-row btn-tap">
                <div class="flex items-center justify-between gap-2 text-xs">
                  <div class="flex items-center gap-2 min-w-0">
                    <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${item.color}"></span>
                    <span class="font-bold text-ink dark:text-white truncate">${esc(item.label)}</span>
                  </div>
                  <span class="text-inkMuted dark:text-white/60 font-semibold tabular-nums shrink-0">
                    ${uiState.statsDonutMode === 'hours' ? `${item.hours} h` : `${item.count} (${item.pct}%)`}
                  </span>
                </div>
                <div class="donut-bar-track">
                  <div class="donut-bar-fill" style="width:${sharePct}%; background:${item.color};"></div>
                </div>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  ` : '';

  // Métodos más usados (vista global)
  const methodsCardHtml = !selectedRecipeObj && sortedMethods.length >= 2 ? `
    <div class="card-pro rounded-[24px] p-5 anim-in space-y-3">
      <div>
        <h3 class="font-display text-sm font-extrabold text-ink dark:text-white">Métodos de cocción más usados</h3>
        <p class="text-[11px] text-inkMuted dark:text-white/55">Cómo cocinas tus recetas en el día a día</p>
      </div>
      <div class="space-y-2.5">
        ${sortedMethods.slice(0, 6).map((m) => `
          <div class="space-y-1">
            <div class="flex items-center justify-between gap-2 text-xs">
              <span class="font-bold text-ink dark:text-white">${esc(m.name)}</span>
              <span class="text-inkMuted dark:text-white/60 font-semibold tabular-nums">${m.count}× · ${m.pct}%</span>
            </div>
            <div class="donut-bar-track" style="height: 5px;">
              <div class="donut-bar-fill" style="width:${Math.max(6, m.pct)}%; background:${m.color};"></div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  ` : '';

  // Calendario mensual
  const heatmapCardHtml = `
    <div id="stats-heatmap-card" class="card-pro rounded-[24px] p-5 anim-in space-y-3.5">
      ${buildHeatmapCardInnerHtml(finalSubset)}
    </div>
  `;

  // Ritmo últimos 6 meses
  const monthlyCardHtml = `
    <div class="card-pro rounded-[24px] p-5 anim-in">
      <h3 class="font-display text-sm font-extrabold text-ink dark:text-white mb-4">Ritmo mensual (últimos 6 meses)</h3>
      <div class="grid grid-cols-6 gap-2 items-end h-28 pt-2">
        ${months.map((mo) => {
          const hPct = mo.count > 0 ? Math.max(14, Math.round((mo.count / maxMonth) * 100)) : 6;
          return `
            <div class="flex flex-col items-center gap-1.5 h-full justify-end">
              <span class="text-[10px] font-extrabold tabular-nums ${mo.count > 0 ? 'text-ink dark:text-white' : 'text-inkMuted/50'}">${mo.count}</span>
              <div class="w-full max-w-[34px] rounded-t-xl transition-all ${mo.count > 0 ? 'bg-gradient-to-t from-pine to-terracotta dark:from-terracotta dark:to-amber-400' : 'bg-black/6 dark:bg-white/10'}" style="height:${hPct}%"></div>
              <span class="text-[10px] font-bold uppercase text-inkMuted dark:text-white/55">${mo.label}</span>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;

  // Hace tiempo que no cocinas
  const dustyInner = !selectedRecipeObj ? buildDustyRecipesInnerHtml() : '';
  const dustyCardHtml = dustyInner ? `
    <div id="stats-dusty-card" class="card-pro rounded-[24px] p-5 anim-in space-y-3.5">
      ${dustyInner}
    </div>
  ` : '';

  container.innerHTML = `
    ${topControlsHtml}
    ${heroCardHtml}

    <!-- 4 KPI Cards -->
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 stagger-list">
      <div class="card-pro kpi-card-terracotta p-3.5 sm:p-4 rounded-[22px] relative overflow-hidden">
        <div class="flex items-center justify-between gap-1">
          <span class="text-[10.5px] font-bold uppercase tracking-wider text-inkMuted dark:text-white/55">Cocinados</span>
          <span class="w-7 h-7 rounded-xl bg-terracotta/12 text-terracotta flex items-center justify-center shrink-0">
            ${recipeIconSvg('pan', 'w-3.5 h-3.5')}
          </span>
        </div>
        <div class="font-display text-2xl font-extrabold text-terracotta tabular-nums mt-1.5 leading-none">${totalCooks}</div>
        <div class="text-[11px] text-inkMuted dark:text-white/55 font-medium mt-1 truncate">Media ${avgMins} min</div>
      </div>

      <div class="card-pro kpi-card-blue p-3.5 sm:p-4 rounded-[22px] relative overflow-hidden">
        <div class="flex items-center justify-between gap-1">
          <span class="text-[10.5px] font-bold uppercase tracking-wider text-inkMuted dark:text-white/55">En cocina</span>
          <span class="w-7 h-7 rounded-xl bg-blue-500/12 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>
          </span>
        </div>
        <div class="font-display text-2xl font-extrabold text-blue-600 dark:text-blue-400 tabular-nums mt-1.5 leading-none">${totalHours}<span class="text-sm font-bold ml-0.5 opacity-75">h</span></div>
        <div class="text-[11px] text-inkMuted dark:text-white/55 font-medium mt-1 tabular-nums">${totalMins} min totales</div>
      </div>

      <div class="card-pro kpi-card-emerald p-3.5 sm:p-4 rounded-[22px] relative overflow-hidden">
        <div class="flex items-center justify-between gap-1">
          <span class="text-[10.5px] font-bold uppercase tracking-wider text-inkMuted dark:text-white/55">${selectedRecipeObj ? 'Raciones' : 'Recetas'}</span>
          <span class="w-7 h-7 rounded-xl bg-emeraldBrand/12 text-emeraldBrand dark:text-emerald-400 flex items-center justify-center shrink-0">
            ${recipeIconSvg('bowl', 'w-3.5 h-3.5')}
          </span>
        </div>
        <div class="font-display text-2xl font-extrabold text-emeraldBrand dark:text-emerald-400 tabular-nums mt-1.5 leading-none">${selectedRecipeObj ? totalServings : uniqueCooked}</div>
        <div class="text-[11px] text-inkMuted dark:text-white/55 font-medium mt-1 truncate tabular-nums">
          ${selectedRecipeObj ? `Media ${(totalServings / Math.max(1, totalCooks)).toFixed(1)}/vez` : `de ${recipes.length} guardadas`}
        </div>
      </div>

      <div class="card-pro kpi-card-gold p-3.5 sm:p-4 rounded-[22px] relative overflow-hidden">
        <div class="flex items-center justify-between gap-1">
          <span class="text-[10.5px] font-bold uppercase tracking-wider text-inkMuted dark:text-white/55">${selectedRecipeObj ? 'Media ★' : 'Top Nota'}</span>
          <span class="w-7 h-7 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            ${recipeIconSvg('crown', 'w-3.5 h-3.5')}
          </span>
        </div>
        <div class="font-display text-2xl font-extrabold text-goldBrand dark:text-amber-400 tabular-nums mt-1.5 leading-none">
          ${selectedRecipeObj
            ? (avgBatchRating ? `★${avgBatchRating}` : '—')
            : (topRatedRecipe ? `★${formatAverageRating(topRatedRecipe.score)}` : '—')}
        </div>
        <div class="text-[11px] text-inkMuted dark:text-white/55 font-medium mt-1 truncate">
          ${selectedRecipeObj
            ? (ratedBatches.length > 0 ? `${ratedBatches.length} ${ratedBatches.length === 1 ? 'tanda' : 'tandas'}` : 'Sin notas aún')
            : (topRatedRecipe ? esc(topRatedRecipe.r.name) : 'Puntúa en Recetario')}
        </div>
      </div>
    </div>

    <div class="space-y-4 stagger-list">
      ${chefRankCardHtml}
      ${donutCardHtml}
      ${heatmapCardHtml}
      ${methodsCardHtml}
      ${monthlyCardHtml}
      ${dustyCardHtml}
    </div>
  `;

  requestAnimationFrame(() => {
    syncSegmentedControls();
    attachStatsHeroSwipe(container);
    if (typeof hydratePhotoElements === 'function') hydratePhotoElements(container);
  });

  mountKitchenDonutChart(sortedDonutData);
}

function mountKitchenDonutChart(sortedDonutData) {
  if (typeof Chart === 'undefined') return;
  const donutCanvas = document.getElementById('chart-kitchen-donut');
  if (!donutCanvas || !sortedDonutData || sortedDonutData.length === 0) return;

  const isHours = uiState.statsDonutMode === 'hours';
  const values = sortedDonutData.map((d) => (isHours ? d.hours : d.count));
  const activeSlices = values.filter((v) => v > 0).length;
  const baseColors = sortedDonutData.map((d) => d.color);

  const centerValEl = document.getElementById('donut-center-val');
  const centerLblEl = document.getElementById('donut-center-lbl');
  const centerSubEl = document.getElementById('donut-center-sub');
  const defaultVal = centerValEl ? centerValEl.textContent.trim() : '';
  const defaultLbl = centerLblEl ? centerLblEl.textContent.trim() : '';
  const defaultSub = centerSubEl ? centerSubEl.textContent.trim() : '';
  let selectedIdx = -1;

  const applySelection = (idx, chartRef) => {
    selectedIdx = (idx === selectedIdx || idx < 0 || idx >= sortedDonutData.length) ? -1 : idx;
    document.querySelectorAll('#donut-legend-list [data-donut-idx]').forEach((row) => {
      row.classList.toggle('is-highlighted', Number(row.dataset.donutIdx) === selectedIdx);
    });
    if (centerValEl && centerLblEl) {
      if (selectedIdx >= 0) {
        const it = sortedDonutData[selectedIdx];
        centerValEl.textContent = isHours ? `${it.hours}h` : `${it.pct}%`;
        centerLblEl.textContent = it.label;
        if (centerSubEl) {
          centerSubEl.textContent = `${it.count} ${it.count === 1 ? 'plato' : 'platos'}${isHours ? ` · ${it.pct}%` : ''}`;
        }
      } else {
        centerValEl.textContent = defaultVal;
        centerLblEl.textContent = defaultLbl;
        if (centerSubEl) centerSubEl.textContent = defaultSub;
      }
    }
    if (chartRef) {
      const ds = chartRef.data.datasets[0];
      ds.backgroundColor = selectedIdx >= 0
        ? baseColors.map((col, i) => (i === selectedIdx ? col : `${col}42`))
        : [...baseColors];
      ds.offset = selectedIdx >= 0 && activeSlices > 1
        ? baseColors.map((_, i) => (i === selectedIdx ? 5 : 0))
        : 0;
      chartRef.setActiveElements(selectedIdx >= 0 ? [{ datasetIndex: 0, index: selectedIdx }] : []);
      chartRef.update('none');
    }
  };

  const ch = new Chart(donutCanvas, {
    type: 'doughnut',
    data: {
      labels: sortedDonutData.map((d) => d.label),
      datasets: [{
        data: values,
        backgroundColor: [...baseColors],
        borderColor: 'transparent',
        borderWidth: 0,
        hoverBorderWidth: 0,
        spacing: 0,
        offset: 0,
        hoverOffset: 0,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      aspectRatio: 1,
      layout: { padding: 8 },
      cutout: '70%',
      onClick: (evt, elems) => {
        if (elems && elems.length > 0) applySelection(elems[0].index, ch);
        else applySelection(-1, ch);
      },
      plugins: {
        legend: { display: false },
        tooltip: { enabled: false },
      },
    },
  });
  activeChartInstances.push(ch);

  const legendList = document.getElementById('donut-legend-list');
  if (legendList) {
    legendList.onclick = (ev) => {
      const btn = ev.target.closest('[data-donut-idx]');
      if (!btn) return;
      applySelection(Number(btn.dataset.donutIdx), ch);
    };
  }
}
