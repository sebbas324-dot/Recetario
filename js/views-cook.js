// =========================================================================
// RECETARIO v1.1 — Módulo Cocinar (Registro Rápido, Cronómetro, Foto y Cierre)
// =========================================================================

let pendingDraftPhotoData = null; // { dataUrl, bytes, width, height, mimeType }
let cookAddDinerOpen = false;
let cookBatchRateOpen = false;

function getCookCarouselVisibleRecipes() {
  const countByRec = {};
  const lastStamp = {};
  cookHistory.forEach((l) => {
    countByRec[l.recipeId] = (countByRec[l.recipeId] || 0) + 1;
    const stamp = cookChronoKey(l);
    if (!lastStamp[l.recipeId] || stamp > lastStamp[l.recipeId]) {
      lastStamp[l.recipeId] = stamp;
    }
  });

  const activeProf = getActiveShelfProfile();
  const favCount = recipes.filter((r) => isRecipeFavoriteFor(r, activeProf.key)).length;
  if (uiState.cookRecipeMode === 'favorites' && favCount === 0) {
    uiState.cookRecipeMode = 'recent';
  }

  const q = (uiState.cookRecipeSearch || '').trim().toLowerCase();
  let visible = recipes.filter((r) => {
    if (q) {
      return (r.name || '').toLowerCase().includes(q)
        || (r.category || '').toLowerCase().includes(q)
        || (r.tagline || '').toLowerCase().includes(q);
    }
    if (uiState.cookRecipeMode === 'favorites') return isRecipeFavoriteFor(r, activeProf.key);
    return true;
  });

  if (!q && uiState.cookRecipeMode === 'recent') {
    visible = [...visible].sort((a, b) => {
      const sA = lastStamp[a.id] || '';
      const sB = lastStamp[b.id] || '';
      if (sA && sB) return sB.localeCompare(sA);
      if (sA) return -1;
      if (sB) return 1;
      return 0;
    });
  }

  return { visible, countByRec, favCount, activeProf };
}

function buildCookCarouselPillsHtml() {
  const { visible, countByRec, activeProf } = getCookCarouselVisibleRecipes();
  const currentRecipe = getRecipeById(draft.recipeId);

  if (visible.length === 0) {
    return `
      <div class="w-full py-4 text-center text-xs text-inkMuted dark:text-white/55">
        ${uiState.cookRecipeMode === 'favorites' && !uiState.cookRecipeSearch
          ? 'Marca alguna receta con ★ para verla aquí'
          : `No hay recetas que coincidan con "${esc(uiState.cookRecipeSearch)}"`}
      </div>
    `;
  }

  return visible.map((r) => {
    const active = r.id === currentRecipe.id;
    const cCount = countByRec[r.id] || 0;
    const hasPhoto = hasPhotoRef(r.coverPhoto);
    const isFav = isRecipeFavoriteFor(r, activeProf.key);

    return `
      <button type="button" data-action="select-cook-recipe" data-recipe-id="${esc(r.id)}" ${active ? 'data-active-recipe-pill="true"' : ''}
        class="btn-tap shrink-0 w-[110px] p-2.5 rounded-[20px] text-left transition-all flex flex-col justify-between gap-2.5 relative overflow-hidden ${
          active
            ? `text-white cover-sheen ${hasPhoto ? 'recipe-cover-has-photo' : ''} carousel-pill-active`
            : 'carousel-pill text-ink dark:text-white hover:border-black/15 dark:hover:border-white/20'
        }"
        style="${active
          ? `background: linear-gradient(145deg, ${r.color}, ${r.color2 || r.color}); --pill-accent: ${r.color};`
          : `background-image: radial-gradient(circle at 12% 10%, ${r.color}12 0%, transparent 62%);`}"
      >
        ${active && hasPhoto ? `<img ${renderPhotoImgAttrs(r.coverPhoto, 'recipe-cover-img')} alt="${esc(r.name)}" />` : ''}
        ${active && !hasPhoto ? `<div class="cover-watermark">${recipeIconSvg(r.icon, 'w-14 h-14')}</div>` : ''}
        ${!active ? `<span class="carousel-pill-accent" style="background:${r.color};"></span>` : ''}

        <div class="flex items-center justify-between gap-1 relative z-10">
          ${!active && hasPhoto
            ? `<img ${renderPhotoImgAttrs(r.coverPhoto, 'w-8 h-8 rounded-xl object-cover shrink-0 border border-black/10')} alt="${esc(r.name)}" />`
            : `<div class="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${active ? 'bg-black/25 border border-white/22 text-white backdrop-blur-xs' : ''}"
                style="${!active ? `background:${r.color}16; color:${r.color}; box-shadow: inset 0 0 0 1px ${r.color}24;` : ''}">
                ${recipeIconSvg(r.icon, 'w-4 h-4')}
              </div>`}
          <div class="flex items-center gap-1 shrink-0">
            ${isFav ? `<span class="text-[11px] leading-none ${active ? 'text-amber-300' : 'text-goldBrand'}">★</span>` : ''}
            ${cCount > 0 ? `<span class="text-[10px] font-extrabold tabular-nums px-1.5 py-0.5 rounded-md ${active ? 'bg-black/30 text-white' : 'bg-black/[0.045] dark:bg-white/[0.08] text-inkMuted dark:text-white/55'}">${cCount}×</span>` : ''}
          </div>
        </div>
        <div class="relative z-10 min-h-[2.4em] flex items-end">
          <div class="font-display text-[11.5px] font-extrabold leading-tight line-clamp-2">${esc(r.name)}</div>
        </div>
      </button>
    `;
  }).join('');
}

function updateCookCarouselOnly() {
  const carouselEl = document.getElementById('cook-recipe-carousel');
  if (!carouselEl) { renderCookTab(); return; }
  carouselEl.innerHTML = buildCookCarouselPillsHtml();
  if (typeof hydratePhotoElements === 'function') hydratePhotoElements(carouselEl);
}

function renderCookTab() {
  const container = document.getElementById('view-cook');
  if (!container) return;

  if (recipes.length === 0) {
    container.innerHTML = `
      <div class="card-pro rounded-[26px] border-dashed p-9 text-center anim-in space-y-3">
        <div class="w-12 h-12 mx-auto rounded-2xl bg-terracotta/12 text-terracotta flex items-center justify-center">
          ${recipeIconSvg('pan', 'w-6 h-6')}
        </div>
        <h3 class="font-display text-base font-extrabold text-ink dark:text-white">Primero añade una receta</h3>
        <p class="text-xs text-inkMuted dark:text-white/60 max-w-xs mx-auto leading-relaxed">
          Crea tu primera receta en el Recetario para poder registrar cuándo y cómo la cocinas.
        </p>
        <button type="button" data-action="open-add-recipe" class="btn-tap btn-primary-pro px-5 py-2.5 rounded-xl text-white text-xs font-extrabold">
          + Nueva receta
        </button>
      </div>
    `;
    return;
  }

  const recipe = getRecipeById(draft.recipeId);
  const { countByRec, activeProf } = getCookCarouselVisibleRecipes();
  // Últimas 4 recetas distintas cocinadas (para acceso relámpago en 1 toque)
  const recentQuickIds = [];
  cookHistory.forEach((l) => {
    if (l.recipeId && !recentQuickIds.includes(l.recipeId) && recipes.some((r) => r.id === l.recipeId)) {
      if (recentQuickIds.length < 4) recentQuickIds.push(l.recipeId);
    }
  });
  const recentQuickRecipes = recentQuickIds.length > 0
    ? recentQuickIds.map((id) => getRecipeById(id))
    : recipes.slice(0, 4);
  const hasCoverPhoto = hasPhotoRef(recipe.coverPhoto);
  const totalMin = getRecipeTotalMin(recipe);
  const durationOpts = [10, 15, 20, 30, 45, 60];
  const servingsPresets = [1, 2, 3, 4, 6];

  // Métodos: prioriza los de la receta y añade el resto
  const recMethods = Array.isArray(recipe.methods) ? recipe.methods : [];
  const orderedMethods = [...new Set([...recMethods, ...COOK_METHODS])];
  if (!draft.methodUsed || !orderedMethods.includes(draft.methodUsed)) {
    draft.methodUsed = orderedMethods[0] || 'Air fryer';
  }

  // Comensales activos y disponibles
  const activeDiners = Array.isArray(draft.diners) ? draft.diners.filter(Boolean) : [];
  const activeDinersLower = new Set(activeDiners.map((d) => normName(d)));
  const poolDiners = [...new Set([...activeDiners, ...frequentDiners, ...Object.values(userProfiles || {}).map((p) => p?.name).filter(Boolean)])];

  // Foto de esta tanda
  const batchPreviewSrc = pendingDraftPhotoData?.dataUrl || getImmediatePhotoSrc(draft.batchPhoto);
  const hasBatchPhoto = Boolean(batchPreviewSrc || hasPhotoRef(draft.batchPhoto));

  const curProfRecipeRating = getRecipeRatingFor(recipe, activeProf.key);
  if (draft.syncRecipeRating === undefined) {
    draft.syncRecipeRating = curProfRecipeRating === 0;
  }

  container.innerHTML = `
    <!-- Selector Compacto de Receta (Opción A) -->
    <div class="space-y-2.5 anim-in">
      <div class="flex items-center justify-between gap-2 px-0.5">
        <div class="flex items-center gap-2">
          <h2 class="font-display text-[11px] font-extrabold uppercase tracking-[0.12em] text-inkMuted dark:text-white/55">Receta seleccionada</h2>
          <span class="px-1.5 py-0.5 rounded-md bg-black/[0.045] dark:bg-white/[0.08] text-[10px] font-extrabold text-inkMuted dark:text-white/60 tabular-nums">${recipes.length}</span>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" data-action="open-kitchen-tools-tab" data-tab="picker"
            class="btn-tap px-2.5 py-1 rounded-full text-[11px] font-bold border border-amber-500/35 bg-amber-500/12 text-amber-800 dark:text-amber-300">
            ¿Qué cocino?
          </button>
          <button type="button" data-action="open-add-recipe" class="btn-tap text-xs font-bold text-terracotta dark:text-terracotta hover:underline">
            + Nueva
          </button>
        </div>
      </div>

      <!-- Botón principal para abrir el selector vertical -->
      <button type="button" data-action="open-cook-recipe-picker"
        class="btn-tap card-pro w-full p-3 rounded-[22px] hover:border-terracotta flex items-center justify-between gap-3 text-left">
        <div class="flex items-center gap-3 min-w-0">
          ${hasCoverPhoto
            ? `<img ${renderPhotoImgAttrs(recipe.coverPhoto, 'recipe-thumb-sm')} alt="${esc(recipe.name)}" />`
            : `<span class="w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0 shadow-xs" style="background: linear-gradient(135deg, ${recipe.color}, ${recipe.color2 || recipe.color});">${recipeIconSvg(recipe.icon, 'w-5 h-5')}</span>`}
          <div class="min-w-0">
            <div class="font-display text-sm font-extrabold text-ink dark:text-white truncate">${esc(recipe.name)}</div>
            <div class="text-[11px] text-inkMuted dark:text-white/55 truncate tabular-nums mt-0.5">
              ${esc(recipe.category || 'Receta')} · ${totalMin} min${recipe.difficulty ? ` · ${esc(recipe.difficulty)}` : ''}${countByRec[recipe.id] ? ` · ${countByRec[recipe.id]}×` : ''}
            </div>
          </div>
        </div>
        <span class="shrink-0 px-3 py-1.5 rounded-xl bg-pine dark:bg-terracotta text-white text-xs font-extrabold inline-flex items-center gap-1 shadow-xs">
          <span>Cambiar</span>
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
        </span>
      </button>

      <!-- Acceso rápido: últimas 4 recetas -->
      <div class="flex items-center gap-1.5 flex-wrap px-0.5">
        <span class="text-[10px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/45 mr-0.5">Recientes:</span>
        ${recentQuickRecipes.map((rr) => {
          const isCur = rr.id === recipe.id;
          return `
            <button type="button" data-action="select-cook-recipe" data-recipe-id="${esc(rr.id)}"
              class="btn-tap inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all ${
                isCur
                  ? 'bg-pine dark:bg-terracotta text-white border-transparent shadow-2xs'
                  : 'pill-chip text-ink dark:text-white/80 hover:border-terracotta/45'
              }">
              <span class="w-2 h-2 rounded-full shrink-0" style="background:${isCur ? '#FDE68A' : rr.color};"></span>
              <span class="truncate max-w-[130px]">${esc(getCompactRecipeName(rr))}</span>
            </button>
          `;
        }).join('')}
      </div>
    </div>

    ${draft.editingLogId ? `
      <div class="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/16 via-amber-400/12 to-amber-500/10 border border-amber-500/40 flex items-center justify-between gap-2.5 anim-in">
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
          </div>
          <div class="min-w-0">
            <div class="text-xs font-extrabold text-amber-950 dark:text-amber-100 truncate">Editando cocinado guardado</div>
            <div class="text-[11px] font-medium text-amber-800/85 dark:text-amber-200/75 truncate">${esc(formatDisplayDate(draft.date))} · modifica cualquier campo y guarda</div>
          </div>
        </div>
        <button type="button" data-action="cancel-edit-cook"
          class="btn-tap shrink-0 px-3 py-1.5 rounded-xl bg-white dark:bg-surfaceDark border border-amber-500/35 text-xs font-bold text-amber-900 dark:text-amber-200">
          Cancelar
        </button>
      </div>
    ` : ''}

    <!-- Tarjeta Principal de Cocinado -->
    <div class="card-pro rounded-[26px] overflow-hidden anim-in ${draft.editingLogId ? 'ring-2 ring-amber-400/60' : ''}">
      <!-- Cabecera de la receta -->
      <div class="cover-sheen ${hasCoverPhoto ? 'recipe-cover-has-photo' : ''} log-card-banner px-4 py-4 text-white flex items-center justify-between gap-2.5"
        style="background: linear-gradient(125deg, ${recipe.color}, ${recipe.color2 || recipe.color});">
        ${hasCoverPhoto
          ? `<img ${renderPhotoImgAttrs(recipe.coverPhoto, 'recipe-cover-img')} alt="${esc(recipe.name)}" />`
          : `<div class="cover-watermark">${recipeIconSvg(recipe.icon, 'w-20 h-20')}</div>`}

        <div class="flex items-center gap-3 min-w-0 relative z-10">
          ${!hasCoverPhoto ? `
            <div class="w-11 h-11 rounded-2xl bg-white/18 border border-white/25 flex items-center justify-center shrink-0 shadow-sm backdrop-blur-xs">
              ${recipeIconSvg(recipe.icon, 'w-6 h-6')}
            </div>
          ` : ''}
          <div class="min-w-0">
            <div class="font-display text-base font-extrabold leading-tight truncate">${esc(recipe.name)}</div>
            <div class="text-[11px] text-white/85 truncate mt-0.5">${esc(recipe.category || 'Receta')} · ${totalMin} min · ${recipe.servings || 2} rac. base</div>
          </div>
        </div>

        <div class="flex items-center gap-1.5 relative z-10 shrink-0">
          <button type="button" data-action="toggle-favorite-recipe" data-recipe-id="${esc(recipe.id)}"
            class="btn-tap log-hdr-btn w-8 h-8 rounded-full flex items-center justify-center ${isRecipeFavoriteFor(recipe, activeProf.key) ? 'text-amber-300' : 'text-white/85'}"
            title="Favorita" aria-label="Favorita">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="${isRecipeFavoriteFor(recipe, activeProf.key) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
          </button>
          <button type="button" data-action="open-recipe-sheet" data-recipe-id="${esc(recipe.id)}"
            class="btn-tap log-hdr-btn w-8 h-8 rounded-full flex items-center justify-center text-white/90"
            title="Ver ingredientes y pasos" aria-label="Ver receta">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>
          </button>
          <button type="button" data-action="clear-cook-draft" class="btn-tap log-hdr-btn h-8 px-2.5 rounded-full text-[11px] font-bold">
            Limpiar
          </button>
        </div>
      </div>

      <div class="p-4 sm:p-5 space-y-3.5">
        <!-- Fila Bento 1: Fecha + Raciones (lado a lado, cero desperdicio) -->
        <div class="cook-bento-grid">
          <div class="cook-bento-cell">
            <div class="flex items-center justify-between gap-1">
              <label for="cook-date" class="text-[10px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55">Fecha</label>
              ${draft.date !== todayISO()
                ? `<button type="button" data-action="reset-cook-date" class="btn-tap text-[10px] font-extrabold text-terracotta hover:underline">Hoy</button>`
                : `<span class="text-[10px] font-extrabold text-emeraldBrand dark:text-emerald-400">Hoy</span>`}
            </div>
            <div class="relative w-full h-9 input-pro rounded-xl px-2.5 flex items-center justify-between gap-1.5 overflow-hidden">
              <span class="text-xs font-extrabold text-ink dark:text-white truncate tabular-nums">${esc(formatDisplayDate(draft.date))}</span>
              <svg class="w-3.5 h-3.5 text-inkMuted dark:text-white/55 shrink-0 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2.5"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
              <input id="cook-date" type="date" value="${esc(draft.date)}" aria-label="Fecha del cocinado"
                class="absolute inset-0 w-full h-full opacity-0 cursor-pointer text-base" />
            </div>
          </div>

          <div class="cook-bento-cell">
            <div class="flex items-center justify-between gap-1">
              <span class="text-[10px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55">Raciones</span>
              <span class="text-[10px] font-bold text-inkMuted dark:text-white/45 tabular-nums">Base ${recipe.servings || 2}</span>
            </div>
            <div class="h-9 flex items-center justify-between gap-1 px-1 rounded-xl bg-white dark:bg-surfaceDark border border-black/[0.07] dark:border-white/12">
              <button type="button" data-action="step-cook-servings" data-delta="-1"
                class="btn-tap w-7 h-7 rounded-lg bg-canvas dark:bg-surfaceDarkAlt font-extrabold text-sm text-ink dark:text-white">−</button>
              <span class="text-xs font-extrabold text-ink dark:text-white tabular-nums">${draft.servingsMade} ${Number(draft.servingsMade) === 1 ? 'rac.' : 'rac.'}</span>
              <button type="button" data-action="step-cook-servings" data-delta="1"
                class="btn-tap w-7 h-7 rounded-lg bg-pine dark:bg-terracotta text-white font-extrabold text-sm">+</button>
            </div>
          </div>
        </div>

        <!-- Método de cocción (tira horizontal limpia) -->
        <div class="space-y-1.5">
          <div class="text-[10px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55 px-0.5">Método usado</div>
          <div class="scroll-strip no-scrollbar">
            ${orderedMethods.map((m) => {
              const active = draft.methodUsed === m;
              return `
                <button type="button" data-action="set-cook-method" data-val="${esc(m)}"
                  class="btn-tap shrink-0 h-8 px-3 rounded-full text-xs font-bold border transition-all ${
                    active
                      ? 'text-white border-transparent shadow-xs'
                      : 'pill-chip text-ink dark:text-white/80'
                  }"
                  style="${active ? `background: linear-gradient(135deg, ${recipe.color}, ${recipe.color2 || recipe.color});` : ''}">
                  ${esc(m)}
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Tiempo Real + Cronómetro -->
        <div class="cook-bento-cell space-y-2">
          <div class="flex items-center justify-between gap-2">
            <label for="cook-duration-input" class="text-[10px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55">Tiempo real</label>
            <div class="flex items-center gap-1.5">
              <div class="inline-flex items-center gap-1 px-2 h-6 rounded-lg bg-white dark:bg-surfaceDark border border-black/[0.08] dark:border-white/12 focus-within:border-terracotta">
                <input id="cook-duration-input" type="number" inputmode="numeric" min="1" max="600" value="${esc(draft.duration)}" aria-label="Duración en minutos"
                  class="w-10 bg-transparent text-right text-[11px] font-extrabold tabular-nums text-terracotta dark:text-amber-300 outline-none" />
                <span class="text-[10px] font-bold text-inkMuted dark:text-white/55">min</span>
              </div>
              <button type="button" data-action="toggle-timer-panel"
                class="btn-tap inline-flex items-center gap-1 px-2 h-6 rounded-lg text-[10.5px] font-bold border ${
                  cookTimer.running
                    ? 'bg-emeraldBrand text-white border-transparent'
                    : uiState.timerOpen || getTimerElapsedMs() > 0
                      ? 'bg-pine dark:bg-terracotta text-white border-transparent'
                      : 'bg-white dark:bg-surfaceDark text-inkMuted dark:text-white/70 border-black/[0.08] dark:border-white/12'
                }" title="Cronómetro en vivo">
                <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 2h6"/></svg>
                <span>${cookTimer.running ? 'En curso' : 'Crono'}</span>
              </button>
            </div>
          </div>
          <div class="grid grid-cols-6 gap-1">
            ${durationOpts.map((min) => `
              <button type="button" data-action="set-cook-duration" data-val="${min}"
                class="btn-tap h-8 rounded-lg text-[11px] font-extrabold tabular-nums ${
                  Number(draft.duration) === min
                    ? 'bg-pine dark:bg-terracotta text-white shadow-xs'
                    : 'bg-white dark:bg-surfaceDark text-inkMuted dark:text-white/65 border border-black/[0.05] dark:border-white/[0.08]'
                }">
                ${min}
              </button>
            `).join('')}
          </div>
        </div>

        ${uiState.timerOpen || cookTimer.running || getTimerElapsedMs() > 0 ? `
          <div class="p-3 rounded-2xl bg-canvas/85 dark:bg-surfaceDarkAlt border border-terracotta/25 flex flex-wrap items-center justify-between gap-2.5 anim-in">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="w-2.5 h-2.5 rounded-full shrink-0 ${cookTimer.running ? 'bg-terracotta animate-pulse shadow-[0_0_8px_rgba(194,65,45,0.8)]' : 'bg-inkMuted/40'}"></span>
              <div>
                <div class="text-[10px] font-bold uppercase tracking-wider text-inkMuted dark:text-white/50">Cronómetro de cocina</div>
                <div id="live-timer-display" class="font-display text-xl font-extrabold tabular-nums text-ink dark:text-white leading-tight">${formatTimerClock(getTimerElapsedMs())}</div>
              </div>
            </div>
            <div class="flex items-center gap-1.5 flex-wrap">
              <button type="button" data-action="timer-toggle"
                class="btn-tap px-3 py-1.5 rounded-xl text-xs font-extrabold ${cookTimer.running ? 'bg-amber-500 text-white' : 'bg-emeraldBrand text-white'}">
                ${cookTimer.running ? 'Pausar' : (getTimerElapsedMs() > 0 ? 'Reanudar' : 'Iniciar')}
              </button>
              ${getTimerElapsedMs() >= 5000 ? `
                <button id="btn-apply-timer" type="button" data-action="timer-apply"
                  class="btn-tap px-3 py-1.5 rounded-xl bg-pine dark:bg-white text-white dark:text-pine text-xs font-extrabold tabular-nums">
                  Aplicar (${Math.max(1, Math.round(getTimerElapsedMs() / 60000))} min)
                </button>
              ` : ''}
              ${getTimerElapsedMs() > 0 || cookTimer.running ? `
                <button type="button" data-action="timer-reset"
                  class="btn-tap px-2.5 py-1.5 rounded-xl bg-white dark:bg-surfaceDark border border-black/[0.08] dark:border-white/12 text-xs font-bold text-inkMuted hover:text-coralBrand">
                  Reiniciar
                </button>
              ` : ''}
            </div>
          </div>
        ` : ''}

        <!-- Comensales (compacto + botón "+ Otro" desplegable) -->
        <div class="space-y-2">
          <div class="flex items-center justify-between gap-2 px-0.5">
            <span class="text-[10px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55">
              Comensales (${activeDiners.length})
            </span>
            <button type="button" data-action="open-profiles"
              class="btn-tap text-[11px] font-bold text-terracotta hover:underline">
              Gestionar
            </button>
          </div>

          <div class="flex flex-wrap gap-1.5">
            ${poolDiners.map((name) => {
              const on = activeDinersLower.has(normName(name));
              return `
                <button type="button" data-action="toggle-cook-diner" data-name="${esc(name)}"
                  class="btn-tap inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border transition-all ${
                    on
                      ? 'bg-pine dark:bg-terracotta text-white border-transparent shadow-xs'
                      : 'bg-white dark:bg-surfaceDarkAlt text-ink dark:text-white/80 border-black/[0.08] dark:border-white/12'
                  }">
                  ${renderProfileAvatarHtml(name, 'w-5 h-5 text-[8.5px] ring-1 ring-white/25')}
                  <span>${esc(name)}</span>
                  ${on ? `<span class="text-[10px] opacity-85">✓</span>` : `<span class="text-[10px] opacity-45">+</span>`}
                </button>
              `;
            }).join('')}
            <button type="button" data-action="toggle-cook-add-diner"
              class="btn-tap inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border border-dashed border-terracotta/45 text-terracotta">
              ${cookAddDinerOpen ? 'Cerrar' : '+ Otro'}
            </button>
          </div>

          ${cookAddDinerOpen ? `
            <div class="flex items-center gap-1.5 anim-in">
              <input id="cook-add-diner-input" type="text" maxlength="24" placeholder="Nombre del comensal..."
                class="flex-1 h-9 input-pro rounded-xl px-3 text-xs font-semibold text-ink dark:text-white outline-none" />
              <button type="button" data-action="add-cook-diner"
                class="btn-tap h-9 px-3 rounded-xl bg-terracotta text-white text-xs font-extrabold shrink-0">
                Añadir
              </button>
            </div>
          ` : ''}
        </div>

        <!-- Valoración de tanda (compacta desplegable) -->
        ${(cookBatchRateOpen || draft.batchRating > 0) ? `
          <div class="space-y-2 anim-in">
            ${renderStarScrubberHtml({
              uid: `cook_batch_${recipe.id}`,
              rating: draft.batchRating || 0,
              profileName: 'esta tanda',
              clearAttr: 'data-action="clear-cook-batch-rating"',
            })}
            ${draft.batchRating > 0 ? `
              <label class="flex items-center gap-2 px-2 py-0.5 text-xs font-semibold text-inkMuted dark:text-white/70 cursor-pointer select-none">
                <input id="cook-sync-recipe-rating" type="checkbox" ${draft.syncRecipeRating ? 'checked' : ''} class="w-4 h-4 accent-[#C2412D] rounded" />
                <span>Actualizar también la nota de <strong class="text-ink dark:text-white">${esc(activeProf.name)}</strong> en el Recetario</span>
              </label>
            ` : ''}
          </div>
        ` : `
          <button type="button" data-action="toggle-cook-batch-rate"
            class="btn-tap w-full px-3.5 py-2.5 rounded-2xl bg-amber-500/10 hover:bg-amber-500/15 border border-amber-500/25 flex items-center justify-between gap-2 text-left">
            <span class="text-xs font-extrabold text-amber-900 dark:text-amber-200">☆ Puntuar cómo salió esta tanda</span>
            <span class="text-[10.5px] font-bold text-amber-800/75 dark:text-amber-200/70">Opcional ▾</span>
          </button>
        `}

        <!-- Foto del resultado + Nota compacta -->
        <div class="space-y-2.5">
          ${hasBatchPhoto ? `
            <div class="photo-preview-frame" style="height: 8.2rem;">
              ${pendingDraftPhotoData?.dataUrl
                ? `<img src="${esc(pendingDraftPhotoData.dataUrl)}" alt="Foto del plato" />`
                : `<img ${renderPhotoImgAttrs(draft.batchPhoto, '')} alt="Foto del plato" />`}
              <div class="absolute right-2 top-2 flex items-center gap-1.5">
                <label class="btn-tap px-2.5 py-1 rounded-xl bg-black/55 border border-white/20 text-white text-[11px] font-bold cursor-pointer backdrop-blur-xs">
                  Cambiar
                  <input id="cook-photo-file" type="file" accept="image/*" class="hidden" />
                </label>
                <button type="button" data-action="remove-cook-photo" class="btn-tap px-2 py-1 rounded-xl bg-coralBrand text-white text-[11px] font-bold">✕</button>
              </div>
            </div>
          ` : `
            <label class="photo-dropzone px-3.5 py-2.5 flex items-center justify-center gap-2 cursor-pointer">
              <svg class="w-4 h-4 text-terracotta shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="12" cy="12" r="3"/><path d="M8.5 5 10 3h4l1.5 2"/></svg>
              <span class="text-xs font-bold text-ink dark:text-white">Añadir foto del plato (opcional)</span>
              <input id="cook-photo-file" type="file" accept="image/*" class="hidden" />
            </label>
          `}

          <input id="cook-tweaks" type="text" maxlength="180" value="${esc(draft.tweaks || '')}"
            placeholder="Nota o ajuste de esta vez (ej. 2 min menos en air fryer)..."
            class="w-full h-10 input-pro rounded-xl px-3 text-xs font-medium text-ink dark:text-white outline-none" />
        </div>

        <!-- Botón Guardar -->
        <button type="button" data-action="save-cook-log" ${syncState.isSaving ? 'disabled' : ''}
          class="btn-tap btn-primary-pro w-full py-3.5 px-5 rounded-2xl text-white font-display font-extrabold text-sm flex items-center justify-center gap-2 disabled:opacity-70"
        >
          ${syncState.isSaving
            ? `<svg class="w-4 h-4 spin-fast" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10" stroke-opacity="0.25"/><path d="M12 2a10 10 0 0 1 10 10"/></svg><span>Guardando cocinado...</span>`
            : `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg><span>${draft.editingLogId ? (syncState.connected ? 'Guardar cambios en Sheets' : 'Guardar cambios (local)') : (syncState.connected ? 'Guardar cocinado en Sheets' : 'Guardar cocinado (local)')}</span>`
          }
        </button>
      </div>
    </div>
  `;

  bindCookInputs(container);
  if (typeof hydratePhotoElements === 'function') hydratePhotoElements(container);
}

function bindCookInputs(container) {
  const searchEl = document.getElementById('cook-recipe-search-input');
  if (searchEl) {
    searchEl.addEventListener('input', (e) => {
      uiState.cookRecipeSearch = e.target.value;
      updateCookCarouselOnly();
    });
  }

  const dinerInp = document.getElementById('cook-add-diner-input');
  if (dinerInp) {
    dinerInp.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        addDinerFromInput();
      }
    });
  }

  const dateEl = document.getElementById('cook-date');
  if (dateEl) {
    dateEl.addEventListener('click', () => {
      try { if (typeof dateEl.showPicker === 'function') dateEl.showPicker(); } catch (e) {}
    });
    dateEl.addEventListener('change', (e) => {
      const today = todayISO();
      const picked = e.target.value || today;
      draft.date = picked;
      draft.dateSetOn = today;
      draft.manualDateOverride = picked !== today;
      saveDraftLocal();
      renderCookTab();
    });
  }

  const durEl = document.getElementById('cook-duration-input');
  if (durEl) {
    durEl.addEventListener('input', (e) => {
      const val = Math.max(1, Math.min(600, Number(e.target.value) || 0));
      if (val > 0) {
        draft.duration = val;
        saveDraftLocal();
        document.querySelectorAll('[data-action="set-cook-duration"]').forEach((b) => {
          const isMatch = Number(b.dataset.val) === val;
          b.className = `btn-tap h-9 rounded-[10px] text-[11px] font-bold tabular-nums ${
            isMatch
              ? 'bg-pine dark:bg-terracotta text-white shadow-xs'
              : 'text-inkMuted dark:text-white/65 hover:text-ink dark:hover:text-white'
          }`;
        });
      }
    });
  }
  ensureTimerTick();

  const tweaksEl = document.getElementById('cook-tweaks');
  if (tweaksEl) {
    tweaksEl.addEventListener('input', (e) => {
      draft.tweaks = e.target.value;
      saveDraftLocal();
    });
  }

  const syncRatEl = document.getElementById('cook-sync-recipe-rating');
  if (syncRatEl) {
    syncRatEl.addEventListener('change', (e) => {
      draft.syncRecipeRating = Boolean(e.target.checked);
      saveDraftLocal();
    });
  }

  const photoInp = document.getElementById('cook-photo-file');
  if (photoInp) {
    photoInp.addEventListener('change', async (ev) => {
      const file = ev.target.files?.[0];
      if (!file) return;
      try {
        const compressed = await compressImageFile(file);
        pendingDraftPhotoData = compressed;
        draft.batchPhoto = { type: 'local_idb', localKey: '', url: '' };
        renderCookTab();
        showToast(`Foto añadida (${Math.round(compressed.bytes / 1024)} KB)`, 'success');
      } catch (err) {
        showToast(err.message || 'No se pudo procesar la foto', 'danger');
      }
    });
  }

  bindStarScrubber(container, {
    onCommit: (val) => {
      draft.batchRating = val;
      saveDraftLocal();
      renderCookTab();
    },
  });
}

function addDinerFromInput() {
  const inp = document.getElementById('cook-add-diner-input');
  const val = (inp?.value || '').trim();
  if (!val) return;
  if (!Array.isArray(draft.diners)) draft.diners = [];
  if (!draft.diners.some((d) => normName(d) === normName(val))) {
    draft.diners.push(val);
  }
  if (!frequentDiners.some((d) => normName(d) === normName(val))) {
    frequentDiners.push(val);
    try { localStorage.setItem(KEYS.DINERS, JSON.stringify(frequentDiners)); } catch (e) {}
  }
  saveDraftLocal();
  renderCookTab();
}

async function saveDraftCookLog() {
  if (syncState.isSaving) return;
  const recipe = getRecipeById(draft.recipeId);
  if (!recipe || !recipe.id) {
    showToast('Elige una receta primero', 'danger');
    return;
  }

  const isEditing = Boolean(draft.editingLogId);
  const originalId = draft.editingLogId || null;
  const originalSource = draft.editingOriginalSource || 'local';
  const createdAtMs = isEditing && draft.editingCreatedAtMs ? Number(draft.editingCreatedAtMs) : Date.now();
  const logId = isEditing ? originalId : ('cook_' + createdAtMs);

  const prevRankLevel = !isEditing ? computeChefRank(cookHistory).level : null;
  const prevRecipeCooks = !isEditing ? cookHistory.filter((l) => l.recipeId === recipe.id).length : 0;

  let finalPhoto = draft.batchPhoto ? JSON.parse(JSON.stringify(draft.batchPhoto)) : null;
  if (pendingDraftPhotoData && pendingDraftPhotoData.dataUrl) {
    const photoKey = `cook_${logId}_${Date.now().toString(36)}`;
    await saveLocalPhoto(photoKey, pendingDraftPhotoData.dataUrl, pendingDraftPhotoData);
    finalPhoto = { type: 'local_idb', localKey: photoKey, url: '' };
    queuePhotoUpload(photoKey, 'cook', logId);
  } else if (finalPhoto && !hasPhotoRef(finalPhoto)) {
    finalPhoto = null;
  }

  const dinersClean = Array.isArray(draft.diners) && draft.diners.length > 0
    ? draft.diners.map((d) => String(d || '').trim()).filter(Boolean)
    : [DEFAULT_OWNER_NAME];

  const batchRating = normalizeStarRating(draft.batchRating);
  const hasSheetsConfigured = Boolean(syncState.apiUrl || (typeof getSavedSheetsUrl === 'function' && getSavedSheetsUrl()));

  const record = {
    id: logId,
    source: syncState.connected ? 'sheets' : 'local',
    date: draft.date || todayISO(),
    createdAtMs,
    recipeId: recipe.id,
    recipeName: recipe.name,
    category: recipe.category || 'Comidas',
    duration: Math.max(0, Number(draft.duration) || 0),
    servingsMade: Math.max(1, Number(draft.servingsMade) || Number(recipe.servings) || 2),
    methodUsed: String(draft.methodUsed || (recipe.methods?.[0] || 'Sartén')).trim(),
    diners: dinersClean,
    batchRating,
    tweaks: String(draft.tweaks || '').trim(),
    batchPhoto: finalPhoto,
  };

  // Si pidió sincronizar la nota de la tanda con la del Recetario
  if (batchRating > 0 && draft.syncRecipeRating) {
    const liveRec = recipes.find((r) => r.id === recipe.id);
    if (liveRec) {
      const activeProf = getActiveShelfProfile();
      if (setRecipeRatingFor(liveRec, batchRating, activeProf.key)) {
        saveRecipesLocal();
      }
    }
  }

  const upsertLocal = (rec, replaceId = null) => {
    if (replaceId) {
      const idx = cookHistory.findIndex((l) => l.id === replaceId);
      if (idx >= 0) cookHistory[idx] = rec;
      else cookHistory.unshift(rec);
    } else {
      cookHistory.unshift(rec);
    }
    cookHistory.sort((a, b) => cookChronoKey(b).localeCompare(cookChronoKey(a)));
    saveHistoryLocal();
    rebuildFrequentDinersFromHistory();
  };

  syncState.isSaving = true;
  renderCookTab();

  let savedOk = false;
  try {
    if (syncState.connected && syncState.apiUrl && typeof fetchSheetsJson === 'function') {
      let data;
      if (isEditing && originalSource === 'sheets' && (Number(syncState.serverVersion) || 0) >= 1.1) {
        data = await fetchSheetsJson(syncState.apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'upsert', pin: syncState.pin || '', replaceId: originalId, log: record }),
        });
      } else {
        if (isEditing && originalSource === 'sheets') {
          await fetchSheetsJson(syncState.apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: 'delete', pin: syncState.pin || '', logId: originalId }),
          });
        }
        data = await fetchSheetsJson(syncState.apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'save', pin: syncState.pin || '', log: record }),
        });
      }
      record.id = String(data.logId || record.id);
      record.source = 'sheets';
      delete record.pendingSync;
      delete record.pendingReplaceId;
      upsertLocal(record, isEditing ? originalId : null);
      showToast(isEditing ? 'Cambios guardados en Sheets' : 'Cocinado guardado en Sheets', 'success');
    } else {
      if (hasSheetsConfigured) {
        record.pendingSync = true;
        if (isEditing && originalSource === 'sheets') record.pendingReplaceId = originalId;
      }
      upsertLocal(record, isEditing ? originalId : null);
      showToast(
        hasSheetsConfigured
          ? (isEditing ? 'Cambios en cola offline' : 'Guardado en cola offline (se subirá al conectar)')
          : (isEditing ? 'Cambios guardados en local' : 'Cocinado guardado en tu Diario'),
        'success'
      );
    }
    savedOk = true;
  } catch (err) {
    console.error('Error guardando cocinado:', err);
    record.source = 'local';
    record.pendingSync = true;
    if (isEditing && originalSource === 'sheets') record.pendingReplaceId = originalId;
    upsertLocal(record, isEditing ? originalId : null);
    if (typeof activateLocalMode === 'function') activateLocalMode('Sin conexión. Guardado en cola offline.');
    showToast('Sin conexión · guardado en cola offline', 'danger');
    savedOk = true;
  } finally {
    syncState.isSaving = false;
    if (savedOk) {
      const keepRecipe = draft.recipeId;
      const keepDiners = [...dinersClean];
      const hadPhotoUpload = Boolean(pendingDraftPhotoData);
      pendingDraftPhotoData = null;
      draft = createEmptyCookDraft(keepRecipe);
      draft.diners = keepDiners;
      saveDraftLocal();

      if (typeof renderSyncBadge === 'function') renderSyncBadge();
      if (typeof updateNavBadge === 'function') updateNavBadge();

      if (hadPhotoUpload && syncState.connected && typeof syncFromSheets === 'function') {
        syncFromSheets({ silent: true });
      }

      if (isEditing) {
        if (typeof switchTab === 'function') switchTab('diary', { resetScroll: true });
      } else {
        renderCookTab();
        const recap = buildPostCookRecapData(record, { recipe, prevRankLevel, prevRecipeCooks });
        setTimeout(() => openPostCookRecapModal(record, recap), 160);
      }
    } else {
      renderCookTab();
    }
  }
}

function buildPostCookRecapData(record, { recipe, prevRankLevel, prevRecipeCooks }) {
  const milestones = [];
  let celebrate = false;
  const newRecipeCooks = prevRecipeCooks + 1;

  if (prevRecipeCooks === 0) {
    milestones.push({
      tone: 'gold',
      title: `¡Receta estrenada!`,
      detail: `Primera vez preparando ${recipe.name}`,
    });
    celebrate = true;
  } else if (newRecipeCooks === 3) {
    milestones.push({
      tone: 'emerald',
      title: `Receta dominada (3×)`,
      detail: `${recipe.name} ya es un clásico fijo de tu cocina`,
    });
    celebrate = true;
  } else if (newRecipeCooks === 5 || newRecipeCooks === 10 || newRecipeCooks === 20) {
    milestones.push({
      tone: 'gold',
      title: `¡${newRecipeCooks} veces cocinada!`,
      detail: `${recipe.name} sigue sumando puntos en tu diario`,
    });
    celebrate = true;
  }

  const postRank = prevRankLevel !== null ? computeChefRank(cookHistory) : null;
  if (postRank && postRank.level > prevRankLevel) {
    milestones.push({
      tone: 'gold',
      title: `¡Nuevo rango de cocina! Nv. ${postRank.level} · ${postRank.title}`,
      detail: `${postRank.totalCooks} platos registrados · ${postRank.tagline}`,
    });
    celebrate = true;
  }

  return { recipe, newRecipeCooks, milestones, celebrate };
}

function openPostCookRecapModal(record, recap) {
  const r = recap.recipe || getRecipeById(record.recipeId);
  const photoRef = hasPhotoRef(record.batchPhoto) ? record.batchPhoto : r.coverPhoto;
  const hasPhoto = hasPhotoRef(photoRef);

  const bodyHtml = `
    <div class="space-y-4">
      <div class="recap-hero cover-sheen ${hasPhoto ? 'recipe-cover-has-photo' : ''}"
        style="background: linear-gradient(132deg, ${r.color}, ${r.color2 || r.color});">
        ${hasPhoto
          ? `<img ${renderPhotoImgAttrs(photoRef, 'recipe-cover-img')} alt="${esc(record.recipeName)}" />`
          : `<div class="cover-watermark">${recipeIconSvg(r.icon, 'w-24 h-24')}</div>`}
        <div class="flex items-center gap-3 relative z-10">
          ${!hasPhoto ? `
            <div class="w-11 h-11 rounded-2xl bg-white/18 border border-white/25 flex items-center justify-center shrink-0">
              ${recipeIconSvg(r.icon, 'w-6 h-6')}
            </div>
          ` : ''}
          <div class="min-w-0">
            <div class="font-display text-base font-extrabold leading-tight truncate">${esc(record.recipeName)}</div>
            <div class="text-[11px] text-white/85 mt-0.5 tabular-nums">
              ${esc(formatDisplayDate(record.date, record.createdAtMs))}${record.duration ? ` · ${record.duration} min` : ''} · ${record.servingsMade} rac. · ${esc(record.methodUsed)}
            </div>
          </div>
        </div>

        <div class="recap-winner-box relative z-10">
          <div class="min-w-0">
            <div class="text-[9.5px] font-extrabold uppercase tracking-[0.14em] text-amber-300">Registrado en Diario</div>
            <div class="font-display text-sm sm:text-base font-extrabold text-white truncate mt-0.5">
              ${esc((record.diners || []).join(', '))}
            </div>
          </div>
          ${record.batchRating > 0 ? `
            <div class="px-2.5 py-1 rounded-xl bg-amber-400/20 border border-amber-300/35 font-display text-lg font-extrabold text-amber-200 tabular-nums shrink-0">
              ★ ${formatStarRating(record.batchRating)}
            </div>
          ` : `
            <div class="px-2.5 py-1 rounded-xl bg-white/15 text-xs font-extrabold text-white tabular-nums shrink-0">
              ${recap.newRecipeCooks}×
            </div>
          `}
        </div>
      </div>

      ${record.tweaks ? `
        <p class="text-xs text-inkMuted dark:text-white/70 italic bg-canvas/75 dark:bg-surfaceDarkAlt rounded-2xl px-3.5 py-2.5 border-l-2 border-terracotta/45">
          "${esc(record.tweaks)}"
        </p>
      ` : ''}

      ${recap.milestones.length > 0 ? `
        <div class="space-y-2">
          ${recap.milestones.map((ms) => `
            <div class="p-3 rounded-2xl border flex items-center gap-2.5 ${
              ms.tone === 'gold'
                ? 'bg-amber-50/80 dark:bg-amber-500/10 border-amber-400/40'
                : 'bg-emeraldBrand/10 border-emeraldBrand/30'
            }">
              <span class="w-8 h-8 rounded-xl bg-amber-400/25 text-amber-800 dark:text-amber-300 flex items-center justify-center font-extrabold text-sm shrink-0">★</span>
              <div class="min-w-0">
                <div class="text-xs font-extrabold text-ink dark:text-white leading-snug">${esc(ms.title)}</div>
                <div class="text-[10.5px] text-inkMuted dark:text-white/60 mt-0.5">${esc(ms.detail)}</div>
              </div>
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `;

  openModal({
    title: '¡Plato registrado!',
    subtitle: syncState.connected ? 'Sincronizado con Google Sheets ✓' : 'Guardado en este dispositivo ✓',
    bodyHtml,
    actions: [
      {
        label: 'Compartir PNG',
        keepOpen: true,
        onClick: () => {
          pushCurrentModalToStack(() => openPostCookRecapModal(record, recap));
          if (typeof ensureShareAndRun === 'function') ensureShareAndRun('openShareCookPngModal', record.id);
        },
      },
      {
        label: 'Listo',
        className: 'btn-tap px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-terracotta text-white',
      },
    ],
  });

  if (recap.celebrate) {
    setTimeout(() => launchCelebrationSparkles(), 120);
  }
}

function startEditingCookLog(logId) {
  const log = cookHistory.find((x) => x.id === logId);
  if (!log) return;
  const r = getRecipeById(log.recipeId);

  pendingDraftPhotoData = null;
  draft = createEmptyCookDraft(r.id);
  draft.editingLogId = log.id;
  draft.editingCreatedAtMs = Number(log.createdAtMs) || Date.now();
  draft.editingOriginalSource = log.source || 'local';
  draft.date = log.date || todayISO();
  draft.dateSetOn = todayISO();
  draft.manualDateOverride = true;
  draft.duration = Number(log.duration) || getRecipeTotalMin(r);
  draft.servingsMade = Number(log.servingsMade) || Number(r.servings) || 2;
  draft.methodUsed = log.methodUsed || (r.methods?.[0] || 'Air fryer');
  draft.diners = Array.isArray(log.diners) && log.diners.length > 0 ? [...log.diners] : [DEFAULT_OWNER_NAME];
  draft.batchRating = normalizeStarRating(log.batchRating);
  draft.syncRecipeRating = false;
  draft.tweaks = log.tweaks || '';
  draft.batchPhoto = log.batchPhoto ? JSON.parse(JSON.stringify(log.batchPhoto)) : null;

  uiState.cookRecipeSearch = '';
  uiState.cookSearchOpen = false;
  saveDraftLocal();
  if (typeof switchTab === 'function') switchTab('cook', { resetScroll: true });
  showToast(`Editando ${r.name}`, 'neutral');
}

function cancelEditingCookLog() {
  const keepRec = draft.recipeId;
  pendingDraftPhotoData = null;
  draft = createEmptyCookDraft(keepRec);
  saveDraftLocal();
  renderCookTab();
  showToast('Edición cancelada', 'neutral');
}

function repeatCookLog(logId) {
  const log = cookHistory.find((x) => x.id === logId);
  if (!log) return;
  const r = getRecipeById(log.recipeId);
  pendingDraftPhotoData = null;
  draft = createEmptyCookDraft(r.id);
  draft.duration = Number(log.duration) || getRecipeTotalMin(r);
  draft.servingsMade = Number(log.servingsMade) || Number(r.servings) || 2;
  draft.methodUsed = log.methodUsed || (r.methods?.[0] || 'Air fryer');
  if (Array.isArray(log.diners) && log.diners.length > 0) {
    draft.diners = [...log.diners];
  }
  saveDraftLocal();
  if (typeof switchTab === 'function') switchTab('cook', { resetScroll: true });
  showToast(`Listo para repetir: ${r.name}`, 'success');
}


// =========================================================================
// SELECTOR VERTICAL DE RECETAS EN MODAL (OPCIÓN A)
// =========================================================================
function openCookRecipePickerModal() {
  const activeProf = getActiveShelfProfile();
  let searchQ = '';
  let catFilter = 'all'; // 'all' | 'recent' | 'favorites' | <RECIPE_CATEGORIES>
  let quickOnly = false;
  let diffFilter = 'all';

  const countByRec = {};
  const lastStamp = {};
  cookHistory.forEach((l) => {
    countByRec[l.recipeId] = (countByRec[l.recipeId] || 0) + 1;
    const st = cookChronoKey(l);
    if (!lastStamp[l.recipeId] || st > lastStamp[l.recipeId]) lastStamp[l.recipeId] = st;
  });

  const favTotal = recipes.filter((r) => isRecipeFavoriteFor(r, activeProf.key) || isRecipeFavoriteByAny(r)).length;
  const quickTotal = recipes.filter((r) => getRecipeTotalMin(r) <= 15).length;

  const getFilteredList = () => {
    const q = searchQ.trim().toLowerCase();
    let list = recipes.filter((r) => {
      if (quickOnly && getRecipeTotalMin(r) > 15) return false;
      if (diffFilter !== 'all' && (r.difficulty || 'Fácil') !== diffFilter) return false;
      if (catFilter === 'favorites') {
        if (!isRecipeFavoriteFor(r, activeProf.key) && !isRecipeFavoriteByAny(r)) return false;
      } else if (catFilter !== 'all' && catFilter !== 'recent') {
        if (r.category !== catFilter) return false;
      }
      if (!q) return true;
      const ingBlob = (r.ingredients || []).map((i) => (typeof i === 'string' ? i : i.item)).join(' ');
      const blob = `${r.name} ${r.category || ''} ${r.tagline || ''} ${(r.methods || []).join(' ')} ${ingBlob}`.toLowerCase();
      return blob.includes(q);
    });

    if (catFilter === 'recent') {
      list = [...list].sort((a, b) => {
        const sA = lastStamp[a.id] || '';
        const sB = lastStamp[b.id] || '';
        if (sA && sB) return sB.localeCompare(sA);
        if (sA) return -1;
        if (sB) return 1;
        return a.name.localeCompare(b.name, 'es');
      });
    } else {
      list = [...list].sort((a, b) => {
        if (a.id === draft.recipeId) return -1;
        if (b.id === draft.recipeId) return 1;
        return ((countByRec[b.id] || 0) - (countByRec[a.id] || 0)) || a.name.localeCompare(b.name, 'es');
      });
    }
    return list;
  };

  const buildListHtml = () => {
    const list = getFilteredList();
    if (list.length === 0) {
      return `
        <div class="p-6 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-dashed border-[#DFD8CB] dark:border-white/15 text-center space-y-2">
          <div class="text-xs font-bold text-inkMuted dark:text-white/60">No hay recetas que coincidan con estos filtros</div>
          <button type="button" data-cp="reset" class="btn-tap px-3 py-1.5 rounded-xl bg-pine dark:bg-terracotta text-white text-xs font-extrabold">Limpiar filtros</button>
        </div>
      `;
    }
    return list.map((r) => {
      const isSel = r.id === draft.recipeId;
      const hasPhoto = hasPhotoRef(r.coverPhoto);
      const tMin = getRecipeTotalMin(r);
      const avgInfo = getRecipeAverageRating(r);
      const cooks = countByRec[r.id] || 0;
      return `
        <button type="button" data-cp="pick" data-recipe-id="${esc(r.id)}"
          class="btn-tap w-full p-2.5 rounded-2xl border flex items-center justify-between gap-2.5 text-left transition-all ${
            isSel
              ? 'bg-terracotta/10 border-terracotta ring-1'
              : 'bg-white dark:bg-surfaceDarkAlt border-black/[0.06] dark:border-white/10 hover:border-terracotta/45'
          }">
          <div class="flex items-center gap-2.5 min-w-0">
            ${hasPhoto
              ? `<img ${renderPhotoImgAttrs(r.coverPhoto, 'recipe-thumb-sm')} alt="${esc(r.name)}" />`
              : `<span class="w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0 shadow-xs" style="background: linear-gradient(135deg, ${r.color}, ${r.color2 || r.color});">${recipeIconSvg(r.icon, 'w-5 h-5')}</span>`}
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="font-display text-xs sm:text-sm font-extrabold text-ink dark:text-white truncate">${esc(r.name)}</span>
                ${tMin <= 15 ? `<span class="text-[10px] text-goldBrand shrink-0" title="Receta rápida">⚡</span>` : ''}
              </div>
              <div class="text-[10.5px] text-inkMuted dark:text-white/55 truncate tabular-nums mt-0.5">
                ${esc(r.category || 'Receta')} · ${tMin} min${r.difficulty ? ` · ${esc(r.difficulty)}` : ''}${cooks > 0 ? ` · ${cooks}×` : ''}
              </div>
            </div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            ${avgInfo.count > 0 ? `<span class="px-1.5 py-0.5 rounded-md bg-amber-500/14 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold tabular-nums">★${formatAverageRating(avgInfo.avg)}</span>` : ''}
            ${isSel ? `<span class="px-2 py-0.5 rounded-lg bg-terracotta text-white text-[10px] font-extrabold">Actual</span>` : ''}
          </div>
        </button>
      `;
    }).join('');
  };

  const renderPickerModal = () => {
    const bodyHtml = `
      <div class="space-y-3">
        <!-- Buscador instantáneo -->
        <div class="relative">
          <svg class="w-4 h-4 text-inkMuted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <input id="cp-search-input" type="search" value="${esc(searchQ)}" placeholder="Buscar receta o ingrediente..."
            class="w-full h-10 pl-10 pr-3 input-pro rounded-2xl text-xs sm:text-sm font-semibold text-ink dark:text-white outline-none" />
        </div>

        <!-- Categorías -->
        <div class="scroll-strip no-scrollbar">
          <button type="button" data-cp="cat" data-val="all"
            class="btn-tap shrink-0 h-8 px-3 rounded-full text-xs font-bold inline-flex items-center ${catFilter === 'all' ? 'bg-pine dark:bg-terracotta text-white' : 'pill-chip text-inkMuted dark:text-white/75'}">
            Todas (${recipes.length})
          </button>
          <button type="button" data-cp="cat" data-val="recent"
            class="btn-tap shrink-0 h-8 px-3 rounded-full text-xs font-bold inline-flex items-center ${catFilter === 'recent' ? 'bg-pine dark:bg-terracotta text-white' : 'pill-chip text-inkMuted dark:text-white/75'}">
            Recientes
          </button>
          ${favTotal > 0 ? `
            <button type="button" data-cp="cat" data-val="favorites"
              class="btn-tap shrink-0 h-8 px-3 rounded-full text-xs font-bold inline-flex items-center ${catFilter === 'favorites' ? 'bg-goldBrand text-white' : 'pill-chip text-inkMuted dark:text-white/75'}">
              ★ Favoritas (${favTotal})
            </button>
          ` : ''}
          ${RECIPE_CATEGORIES.map((c) => `
            <button type="button" data-cp="cat" data-val="${esc(c)}"
              class="btn-tap shrink-0 h-8 px-3 rounded-full text-xs font-bold inline-flex items-center ${catFilter === c ? 'bg-pine dark:bg-terracotta text-white' : 'pill-chip text-inkMuted dark:text-white/75'}">
              ${esc(c)}
            </button>
          `).join('')}
        </div>

        <!-- Filtros rápidos: ⚡ Rápidas + Dificultad -->
        <div class="flex flex-wrap items-center gap-1.5">
          <button type="button" data-cp="toggle-quick"
            class="btn-tap px-2.5 py-1 rounded-xl text-[11px] font-extrabold border ${
              quickOnly ? 'bg-goldBrand text-white border-transparent shadow-xs' : 'bg-amber-500/12 border-amber-500/30 text-amber-800 dark:text-amber-300'
            }">
            ⚡ Rápidas ≤15m (${quickTotal})
          </button>
          ${DIFFICULTY_LEVELS.map((d) => `
            <button type="button" data-cp="diff" data-val="${esc(d)}"
              class="btn-tap px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
                diffFilter === d ? 'bg-pine dark:bg-terracotta text-white border-transparent' : 'bg-white dark:bg-surfaceDarkAlt text-inkMuted dark:text-white/70 border-black/[0.07] dark:border-white/10'
              }">
              ${esc(d)}
            </button>
          `).join('')}
        </div>

        <!-- Lista vertical -->
        <div id="cp-results-list" class="space-y-2">
          ${buildListHtml()}
        </div>
      </div>
    `;

    openModal({
      title: 'Elegir receta',
      subtitle: 'Busca por nombre, ingrediente, categoría o tiempo',
      bodyHtml,
      actions: [
        {
          label: '+ Nueva receta',
          keepOpen: true,
          onClick: () => {
            pushCurrentModalToStack(() => openCookRecipePickerModal());
            openRecipeFormModal(null);
          },
        },
        { label: 'Cerrar' },
      ],
    });

    const bodyEl = document.getElementById('modal-body');
    const searchInp = document.getElementById('cp-search-input');
    if (searchInp) {
      searchInp.addEventListener('input', (ev) => {
        searchQ = ev.target.value;
        const listEl = document.getElementById('cp-results-list');
        if (listEl) {
          listEl.innerHTML = buildListHtml();
          if (typeof hydratePhotoElements === 'function') hydratePhotoElements(listEl);
        }
      });
    }

    bodyEl.onclick = (e) => {
      const btn = e.target.closest('[data-cp]');
      if (!btn) return;
      const act = btn.dataset.cp;
      if (act === 'cat') {
        catFilter = btn.dataset.val || 'all';
        renderPickerModal();
      } else if (act === 'toggle-quick') {
        quickOnly = !quickOnly;
        renderPickerModal();
      } else if (act === 'diff') {
        const v = btn.dataset.val;
        diffFilter = diffFilter === v ? 'all' : v;
        renderPickerModal();
      } else if (act === 'reset') {
        searchQ = '';
        catFilter = 'all';
        quickOnly = false;
        diffFilter = 'all';
        renderPickerModal();
      } else if (act === 'pick') {
        const r = getRecipeById(btn.dataset.recipeId);
        if (draft.recipeId !== r.id) {
          draft.recipeId = r.id;
          draft.duration = getRecipeTotalMin(r);
          draft.servingsMade = Number(r.servings) || 2;
          draft.methodUsed = Array.isArray(r.methods) && r.methods.length > 0 ? r.methods[0] : 'Air fryer';
          draft.batchRating = 0;
          draft.syncRecipeRating = getRecipeRatingFor(r, getActiveShelfProfile().key) === 0;
        }
        saveDraftLocal();
        closeModal();
        renderCookTab();
      }
    };
  };

  renderPickerModal();
}
