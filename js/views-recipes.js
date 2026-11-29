// =========================================================================
// RECETARIO v1.2 — Módulo Recetario (Catálogo, Podio, Ficha, Valoraciones y CRUD)
// =========================================================================

let recipeMethodFilterOpen = false;

function buildRecipesGridHtml() {
  const profiles = getShelfProfileCandidates();
  const isHome = isShelfHomeMode();
  const activeProfile = getActiveShelfProfile();

  const logsByRec = new Map();
  cookHistory.forEach((l) => {
    if (!l || !l.recipeId) return;
    if (!isHome && !(l.diners || []).some((d) => normName(d) === activeProfile.key)) return;
    let bucket = logsByRec.get(l.recipeId);
    if (!bucket) { bucket = { count: 0, lastLog: l }; logsByRec.set(l.recipeId, bucket); }
    bucket.count += 1;
  });

  const enriched = recipes.map((r, origIdx) => {
    const bucket = logsByRec.get(r.id);
    const cookCount = bucket ? bucket.count : 0;
    const lastLog = bucket ? bucket.lastLog : null;

    const raters = profiles
      .map((sp) => ({ key: sp.key, name: sp.name, color: sp.color, rating: getRecipeRatingFor(r, sp.key) }))
      .filter((x) => x.rating > 0);
    const ratingSpread = raters.length >= 2
      ? Number((Math.max(...raters.map((x) => x.rating)) - Math.min(...raters.map((x) => x.rating))).toFixed(1))
      : null;

    const avgInfo = isHome ? getRecipeAverageRating(r) : null;
    const rating = isHome ? avgInfo.avg : getRecipeRatingFor(r, activeProfile.key);
    const ratingLabel = isHome
      ? (avgInfo.count > 0 ? formatAverageRating(avgInfo.avg) : '')
      : (rating ? formatStarRating(rating) : '');
    const ratingTitle = isHome && raters.length > 0
      ? raters.map((x) => `${x.name} ★${formatStarRating(x.rating)}`).join(' · ')
      : '';
    const ratingCount = isHome ? avgInfo.count : (rating > 0 ? 1 : 0);
    const favorite = isHome ? isRecipeFavoriteByAny(r) : isRecipeFavoriteFor(r, activeProfile.key);
    const totalMin = getRecipeTotalMin(r);

    return { r, origIdx, cookCount, lastLog, rating, ratingCount, ratingLabel, ratingTitle, favorite, raters, ratingSpread, totalMin };
  });

  const sharedRatedCount = enriched.filter((x) => x.ratingSpread !== null).length;
  if (uiState.recipesSort === 'disagreement' && (!isHome || sharedRatedCount === 0)) {
    uiState.recipesSort = 'default';
  }

  const q = (uiState.recipesSearch || '').trim().toLowerCase();
  let list = enriched.filter(({ r, favorite, ratingSpread, totalMin }) => {
    if (uiState.recipesCategory !== 'all' && r.category !== uiState.recipesCategory) return false;
    if (uiState.recipesMethod !== 'all' && !(Array.isArray(r.methods) && r.methods.includes(uiState.recipesMethod))) return false;
    if (uiState.recipesDifficulty && uiState.recipesDifficulty !== 'all' && (r.difficulty || 'Fácil') !== uiState.recipesDifficulty) return false;
    if (uiState.recipesQuickOnly && totalMin > 15) return false;
    if (uiState.recipesSort === 'favorites' && !favorite) return false;
    if (uiState.recipesSort === 'disagreement' && ratingSpread === null) return false;
    if (!q) return true;
    const ingBlob = (r.ingredients || []).map((i) => (typeof i === 'string' ? i : i.item)).join(' ');
    const stepsBlob = (r.steps || []).join(' ');
    const methodsBlob = (r.methods || []).join(' ');
    const blob = `${r.name} ${r.tagline || ''} ${r.category || ''} ${methodsBlob} ${ingBlob} ${stepsBlob} ${r.notes || ''}`.toLowerCase();
    const terms = q.split(',').map((t) => t.trim()).filter(Boolean);
    return terms.length > 1 ? terms.every((t) => blob.includes(t)) : blob.includes(q);
  });

  if (uiState.recipesSort === 'most_cooked') {
    list.sort((a, b) => (b.cookCount - a.cookCount) || a.r.name.localeCompare(b.r.name, 'es'));
  } else if (uiState.recipesSort === 'quickest') {
    list.sort((a, b) => (a.totalMin - b.totalMin) || (b.rating - a.rating));
  } else if (uiState.recipesSort === 'az') {
    list.sort((a, b) => a.r.name.localeCompare(b.r.name, 'es'));
  } else if (uiState.recipesSort === 'rating' || uiState.recipesSort === 'favorites') {
    list.sort((a, b) => (b.rating - a.rating) || (b.cookCount - a.cookCount) || a.r.name.localeCompare(b.r.name, 'es'));
  } else if (uiState.recipesSort === 'disagreement') {
    list.sort((a, b) => ((b.ratingSpread ?? -1) - (a.ratingSpread ?? -1)) || (b.rating - a.rating) || a.r.name.localeCompare(b.r.name, 'es'));
  }

  if (list.length === 0) {
    return `
      <div class="col-span-full card-pro rounded-[24px] border-dashed p-8 text-center">
        <p class="text-xs font-semibold text-inkMuted dark:text-white/60">
          ${uiState.recipesSort === 'favorites' && !q
            ? (isHome ? 'Todavía no hay recetas marcadas como favoritas ★' : `${esc(activeProfile.name)} aún no ha marcado favoritas ★`)
            : 'No hay recetas que coincidan con estos filtros.'}
        </p>
        ${(q || uiState.recipesCategory !== 'all' || uiState.recipesMethod !== 'all' || uiState.recipesDifficulty !== 'all' || uiState.recipesQuickOnly || uiState.recipesSort !== 'default') ? `
          <button type="button" data-action="reset-recipes-filters"
            class="btn-tap mt-3 px-4 py-2 rounded-xl bg-pine dark:bg-terracotta text-white text-xs font-bold">
            Ver todas las recetas
          </button>
        ` : ''}
      </div>
    `;
  }

  const limit = Math.max(24, Number(uiState.recipesLimit) || 24);
  const visibleList = list.slice(0, limit);
  const remainingCount = Math.max(0, list.length - visibleList.length);

  const cardsHtml = visibleList.map(({ r, cookCount, lastLog, ratingLabel, ratingTitle, favorite, raters, ratingSpread, totalMin }) => {
    const hasPhoto = hasPhotoRef(r.coverPhoto);
    const linksCount = Array.isArray(r.links) ? r.links.length : 0;
    const ingCount = Array.isArray(r.ingredients) ? r.ingredients.length : 0;
    const methodsText = Array.isArray(r.methods) && r.methods.length > 0 ? r.methods.join(' · ') : '';

    return `
      <article class="card-pro rounded-[24px] overflow-hidden flex flex-col anim-in">
        <!-- Portada (Foto real o Degradado Editorial) -->
        <div class="cover-sheen ${hasPhoto ? 'recipe-cover-has-photo' : ''} p-4 text-white"
          style="background: linear-gradient(135deg, ${r.color || '#C2412D'}, ${r.color2 || r.color || '#7F2316'}); min-height: ${hasPhoto ? '164px' : '136px'}; display: flex; flex-direction: column; justify-content: space-between;">
          ${hasPhoto
            ? `<img ${renderPhotoImgAttrs(r.coverPhoto, 'recipe-cover-img')} alt="${esc(r.name)}" />`
            : `<div class="cover-watermark">${recipeIconSvg(r.icon, 'w-24 h-24')}</div>`}

          <div class="flex items-start justify-between gap-2 relative z-10">
            <div class="flex items-center gap-1.5 min-w-0">
              ${!hasPhoto ? `
                <div class="w-10 h-10 rounded-2xl bg-white/18 border border-white/25 flex items-center justify-center shrink-0 shadow-sm backdrop-blur-xs">
                  ${recipeIconSvg(r.icon, 'w-5 h-5')}
                </div>
              ` : `
                <span class="px-2.5 py-1 rounded-full bg-black/30 border border-white/20 backdrop-blur-xs text-[10.5px] font-extrabold tracking-wide truncate">
                  ${esc(r.category || 'Receta')}
                </span>
              `}
            </div>

            <div class="flex items-center gap-1 shrink-0">
              <button type="button" data-action="open-quick-rate" data-recipe-id="${esc(r.id)}"
                class="btn-tap px-2 py-1 rounded-full text-[10.5px] font-extrabold tabular-nums transition-all backdrop-blur-xs ${
                  ratingLabel
                    ? 'bg-amber-400/24 hover:bg-amber-400/35 border border-amber-300/40 text-amber-100'
                    : 'bg-black/25 hover:bg-black/40 border border-white/20 text-white/90'
                }"
                title="${ratingLabel ? (ratingTitle || 'Toca para cambiar valoración') : 'Toca para puntuar esta receta'}">
                ${ratingLabel ? `★ ${ratingLabel}` : '☆ Puntuar'}
              </button>
              <span class="px-2 py-1 rounded-full bg-black/30 border border-white/15 backdrop-blur-xs text-[10.5px] font-extrabold tabular-nums" title="Veces cocinada">
                ${cookCount}×
              </span>
              <button type="button" data-action="${isHome ? 'open-quick-rate' : 'toggle-favorite-recipe'}" data-recipe-id="${esc(r.id)}"
                class="btn-tap w-7 h-7 rounded-full bg-black/30 hover:bg-black/40 border border-white/15 backdrop-blur-xs flex items-center justify-center ${favorite ? 'text-amber-300' : 'text-white/80'}"
                title="${isHome ? 'Ver o editar favoritos por perfil' : (favorite ? `Quitar de favoritas (${esc(activeProfile.name)})` : `Marcar favorita (${esc(activeProfile.name)})`)}" aria-label="Favorita">
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="${favorite ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
              </button>
              <button type="button" data-action="open-edit-recipe" data-recipe-id="${esc(r.id)}"
                class="btn-tap w-7 h-7 rounded-full bg-black/30 hover:bg-black/40 border border-white/15 backdrop-blur-xs text-white flex items-center justify-center"
                title="Editar receta" aria-label="Editar ${esc(r.name)}">
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
              </button>
              <button type="button" data-action="confirm-delete-recipe" data-recipe-id="${esc(r.id)}"
                class="btn-tap w-7 h-7 rounded-full bg-black/30 hover:bg-coralBrand border border-white/15 backdrop-blur-xs text-white flex items-center justify-center transition-colors"
                title="Eliminar receta" aria-label="Eliminar ${esc(r.name)}">
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
              </button>
            </div>
          </div>

          <button type="button" data-action="open-recipe-sheet" data-recipe-id="${esc(r.id)}" class="text-left mt-3.5 relative z-10 block w-full">
            <div class="flex items-center gap-1.5 flex-wrap">
              ${!hasPhoto ? `<span class="px-1.5 py-0.5 rounded-md bg-black/22 text-[9.5px] font-extrabold uppercase tracking-wider text-amber-100">${esc(r.category || 'Receta')}</span>` : ''}
              ${totalMin <= 15 ? `<span class="quick-bolt-badge" title="Receta rápida (≤15 min)">⚡ ${totalMin}m</span>` : ''}
              ${r.difficulty ? `<span class="px-1.5 py-0.5 rounded-md bg-white/18 text-[9.5px] font-bold text-white/90">${esc(r.difficulty)}</span>` : ''}
              ${linksCount > 0 ? `<span class="px-1.5 py-0.5 rounded-md bg-black/25 text-[9.5px] font-bold text-amber-200">🔗 ${linksCount}</span>` : ''}
            </div>
            <h3 class="font-display text-base font-extrabold mt-1 leading-tight line-clamp-2">${esc(r.name)}</h3>
            <p class="text-[11px] text-white/85 mt-0.5 truncate">
              ${totalMin} min · ${r.servings || 2} rac.${methodsText ? ` · ${esc(methodsText)}` : ''}
            </p>
          </button>
        </div>

        <!-- Cuerpo de la tarjeta -->
        <div class="p-3.5 flex-1 flex flex-col justify-between gap-3">
          ${r.tagline ? `<p class="text-xs text-inkMuted dark:text-white/65 line-clamp-2 leading-snug">${esc(r.tagline)}</p>` : ''}

          <div class="shelf-stat-strip">
            <div class="min-w-0">
              <div class="text-[10px] font-bold uppercase tracking-wider text-inkMuted dark:text-white/45">Última vez</div>
              <div class="text-xs font-extrabold text-ink dark:text-white truncate mt-0.5">
                ${lastLog ? esc(formatDisplayDate(lastLog.date, lastLog.createdAtMs)) : 'Sin estrenar'}
              </div>
            </div>
            <div class="min-w-0">
              <div class="text-[10px] font-bold uppercase tracking-wider text-inkMuted dark:text-white/45">Ficha</div>
              <div class="text-xs font-extrabold text-ink dark:text-white truncate mt-0.5 tabular-nums">
                ${ingCount > 0 ? `${ingCount} ing.` : 'Rápida'}${Array.isArray(r.steps) && r.steps.length > 0 ? ` · ${r.steps.length} pasos` : ''}
              </div>
            </div>
          </div>

          ${isHome && uiState.recipesSort === 'disagreement' && raters.length >= 2 ? `
            <div class="disagree-strip">
              <div class="flex flex-wrap items-center gap-2 min-w-0 text-[11px] font-semibold text-ink dark:text-white/85 tabular-nums">
                ${raters.map((rt) => `
                  <span class="inline-flex items-center gap-1">
                    <span class="w-2 h-2 rounded-full shrink-0" style="background:${rt.color};"></span>
                    <span>${esc(rt.name)}</span>
                    <strong class="text-goldBrand dark:text-amber-300">★${formatStarRating(rt.rating)}</strong>
                  </span>
                `).join('')}
              </div>
              <span class="px-2 py-0.5 rounded-lg text-[10px] font-extrabold tabular-nums shrink-0 ${
                ratingSpread === 0 ? 'bg-emeraldBrand/14 text-emeraldBrand dark:text-emerald-300' : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
              }">
                ${ratingSpread === 0 ? 'Acuerdo' : `Δ ${ratingSpread.toFixed(1)}`}
              </span>
            </div>
          ` : ''}

          <div class="flex items-center gap-1.5">
            <button type="button" data-action="open-recipe-sheet" data-recipe-id="${esc(r.id)}"
              class="btn-tap flex-1 py-2 px-3 rounded-xl bg-canvas dark:bg-surfaceDarkAlt hover:border-terracotta text-ink dark:text-white text-xs font-bold border border-black/[0.07] dark:border-white/10 inline-flex items-center justify-center gap-1.5">
              <svg class="w-3.5 h-3.5 text-terracotta dark:text-terracotta shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>
              <span>Ver receta</span>
            </button>
            <button type="button" data-action="quick-cook-recipe" data-recipe-id="${esc(r.id)}"
              class="btn-tap py-2 px-3 rounded-xl text-xs font-extrabold text-white shadow-xs shrink-0"
              style="background: linear-gradient(135deg, ${r.color || '#C2412D'}, ${r.color2 || r.color || '#7F2316'});">
              + Cocinar
            </button>
          </div>
        </div>
      </article>
    `;
  }).join('');

  const loadMoreHtml = remainingCount > 0 ? `
    <div class="col-span-full pt-1 text-center">
      <button type="button" data-action="load-more-recipes"
        class="btn-tap card-pro inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-extrabold text-ink dark:text-white hover:border-terracotta">
        <span>Mostrar más recetas</span>
        <span class="px-2 py-0.5 rounded-full bg-terracotta/12 text-terracotta text-[10.5px] tabular-nums">+${remainingCount}</span>
      </button>
    </div>
  ` : '';

  return cardsHtml + loadMoreHtml;
}

function updateRecipesGridOnly() {
  const grid = document.getElementById('recipes-cards-grid');
  if (!grid) { renderRecipesTab(); return; }
  grid.innerHTML = buildRecipesGridHtml();
  if (typeof hydratePhotoElements === 'function') hydratePhotoElements(grid);
}

function renderRecipesTab() {
  const container = document.getElementById('view-recipes');
  if (!container) return;
  const profiles = getShelfProfileCandidates();
  const isHome = isShelfHomeMode();
  const activeProfile = getActiveShelfProfile();

  const summaryLogsByRec = new Map();
  cookHistory.forEach((l) => {
    if (!l || !l.recipeId) return;
    if (!isHome && !(l.diners || []).some((d) => normName(d) === activeProfile.key)) return;
    summaryLogsByRec.set(l.recipeId, (summaryLogsByRec.get(l.recipeId) || 0) + 1);
  });

  const summaryItems = recipes.map((r) => {
    const rCookCount = summaryLogsByRec.get(r.id) || 0;
    const avgInfo = isHome ? getRecipeAverageRating(r) : null;
    const rating = isHome ? avgInfo.avg : getRecipeRatingFor(r, activeProfile.key);
    const ratingLabel = isHome
      ? (avgInfo.count > 0 ? formatAverageRating(avgInfo.avg) : '')
      : (rating ? formatStarRating(rating) : '');
    const ratingCount = isHome ? avgInfo.count : (rating > 0 ? 1 : 0);
    const favorite = isHome ? isRecipeFavoriteByAny(r) : isRecipeFavoriteFor(r, activeProfile.key);
    const ratersCount = profiles.filter((sp) => getRecipeRatingFor(r, sp.key) > 0).length;
    return { r, cookCount: rCookCount, rating, ratingLabel, ratingCount, favorite, hasSpread: ratersCount >= 2 };
  });

  const sharedRatedCount = summaryItems.filter((x) => x.hasSpread).length;
  const favTotal = summaryItems.filter((x) => x.favorite).length;
  const ratedTotal = summaryItems.filter((x) => x.rating > 0).length;
  const cookedTotal = summaryItems.filter((x) => x.cookCount > 0).length;
  const quickTotal = recipes.filter((r) => getRecipeTotalMin(r) <= 15).length;
  const extraFiltersCount = (uiState.recipesMethod !== 'all' ? 1 : 0) + (uiState.recipesDifficulty && uiState.recipesDifficulty !== 'all' ? 1 : 0);

  const top3Rated = summaryItems
    .filter((x) => x.rating > 0)
    .sort((a, b) =>
      (b.rating - a.rating)
      || (isHome ? (b.ratingCount - a.ratingCount) : 0)
      || ((b.favorite ? 1 : 0) - (a.favorite ? 1 : 0))
      || (b.cookCount - a.cookCount)
      || a.r.name.localeCompare(b.r.name, 'es')
    )
    .slice(0, 3);

  const miniTop3Html = top3Rated.length > 0 ? `
    <div class="shelf-top3-card flex-1 min-w-0" style="max-width: 236px;">
      <button type="button" data-action="open-ratings-overview" data-scope="${isHome ? 'all' : esc(activeProfile.key)}"
        class="relative z-10 w-full flex items-center justify-between gap-2 px-1 pb-1 mb-1 border-b border-white/10 text-left hover:opacity-90"
        title="Ver recuento completo de valoraciones">
        <span class="inline-flex items-center gap-1 text-[8.5px] font-extrabold uppercase tracking-[0.14em] text-amber-200 leading-none">
          ${recipeIconSvg('crown', 'w-2.5 h-2.5 text-amber-300 shrink-0')}
          <span>Top 3</span>
        </span>
        <span class="inline-flex items-center gap-0.5 text-[8.5px] font-bold uppercase tracking-wider text-amber-200/80 truncate leading-none">
          <span>${isHome ? 'Ver todo' : esc(activeProfile.name)}</span>
          <span>›</span>
        </span>
      </button>
      <div class="flex flex-col" style="gap: 2.5px;">
        ${top3Rated.map((item, idx) => `
          <button type="button" data-action="open-recipe-sheet" data-recipe-id="${esc(item.r.id)}"
            class="shelf-top3-row btn-tap ${idx === 0 ? 'is-first' : ''}"
            title="${esc(item.r.name)} · ★ ${item.ratingLabel}">
            <span class="flex items-center gap-1 min-w-0">
              <span class="shelf-top3-rank is-${idx + 1}">${idx + 1}</span>
              <span class="shelf-top3-icon" style="background: linear-gradient(145deg, ${item.r.color}, ${item.r.color2 || item.r.color});">
                ${recipeIconSvg(item.r.icon, 'w-2.5 h-2.5')}
              </span>
              <span class="text-[10.5px] ${idx === 0 ? 'font-extrabold text-white' : 'font-semibold text-white/85'} truncate leading-tight">${esc(getCompactRecipeName(item.r))}</span>
            </span>
            <span class="shelf-top3-score ${idx === 0 ? 'is-first' : ''}">★${item.ratingLabel}</span>
          </button>
        `).join('')}
      </div>
    </div>
  ` : `
    <button type="button" data-action="open-ratings-overview" data-scope="${isHome ? 'all' : esc(activeProfile.key)}"
      class="shelf-top3-card px-3 py-2 text-right shrink-0 btn-tap">
      <div class="relative z-10 inline-flex items-center gap-1 text-[9px] font-extrabold uppercase tracking-[0.14em] text-amber-200 leading-none">
        ${recipeIconSvg('crown', 'w-2.5 h-2.5 text-amber-300 shrink-0')}
        <span>Top 3</span>
      </div>
      <div class="relative z-10 text-[10.5px] font-medium text-white/65 mt-1 leading-tight">Puntúa recetas ›</div>
    </button>
  `;

  const sortOpts = [
    { val: 'default', label: 'Recetario' },
    { val: 'favorites', label: `★ Favoritas${favTotal ? ` (${favTotal})` : ''}` },
    { val: 'rating', label: 'Mejor nota' },
    ...(isHome && sharedRatedCount > 0 ? [{ val: 'disagreement', label: 'Discrepancia' }] : []),
    { val: 'most_cooked', label: 'Más hechas' },
    { val: 'quickest', label: 'Más rápidas' },
    { val: 'az', label: 'A–Z' },
  ];

  const deletedDefaultsCount = DEFAULT_RECIPES.filter((d) => deletedRecipeIds.includes(d.id) && !recipes.some((r) => r.id === d.id)).length;

  container.innerHTML = `
    <!-- Selector de perfil (Inicio promedio general + perfiles individuales) -->
    <div class="scroll-strip no-scrollbar">
      <button type="button" data-action="set-shelf-profile" data-key="${SHELF_HOME_KEY}"
        class="profile-chip is-icon-only btn-tap shrink-0 ${isHome ? 'is-active' : ''}"
        title="Vista general (media de todos)" aria-label="Vista general">
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.5"/>
        </svg>
      </button>
      ${profiles.map((prof) => {
        const isAct = !isHome && prof.key === activeProfile.key;
        const favBadge = prof.favCount > 0
          ? `<span class="inline-flex items-center gap-0.5 text-[10px] font-extrabold tabular-nums ${isAct ? 'text-amber-300' : 'text-inkMuted dark:text-white/60'}"><span class="${isAct ? 'text-amber-300' : 'text-goldBrand'}">★</span>${prof.favCount}</span>`
          : '';
        return `
          <button type="button" data-action="set-shelf-profile" data-key="${esc(prof.key)}"
            class="profile-chip btn-tap shrink-0 ${isAct ? 'is-active' : ''}">
            ${renderProfileAvatarHtml(prof.name, 'w-5 h-5 text-[9px] ring-1 ring-white/25')}
            <span>${esc(prof.name)}</span>
            ${favBadge}
          </button>
        `;
      }).join('')}
      <button type="button" data-action="open-profiles"
        class="pill-chip btn-tap shrink-0 w-8 h-8 rounded-full inline-flex items-center justify-center text-inkMuted dark:text-white/70 hover:text-terracotta"
        title="Añadir o editar perfiles" aria-label="Gestionar perfiles">
        <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
      </button>
    </div>

    <!-- Resumen + Mini Podio Top 3 -->
    <div class="flex items-center justify-between gap-3 px-0.5">
      <div class="min-w-0">
        <h2 class="font-display text-base font-extrabold text-ink dark:text-white leading-tight truncate">Tu Recetario (${recipes.length})</h2>
        <p class="text-xs text-inkMuted dark:text-white/55 mt-0.5 truncate">${isHome ? 'Promedio general' : `Perfil de <strong class="text-ink dark:text-white">${esc(activeProfile.name)}</strong>`}</p>
        <p class="text-[10.5px] font-semibold text-terracotta dark:text-terracotta mt-1 tabular-nums leading-tight truncate">${ratedTotal} ${ratedTotal === 1 ? 'valorada' : 'valoradas'} · ${cookedTotal} ${cookedTotal === 1 ? 'cocinada' : 'cocinadas'}</p>
      </div>
      ${miniTop3Html}
    </div>

    <!-- Buscador y filtros -->
    <div class="space-y-2.5">
      <div class="flex items-center gap-2">
        <div class="relative flex-1 min-w-0">
          <svg class="w-4 h-4 text-inkMuted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <input id="recipes-search-input" type="search" value="${esc(uiState.recipesSearch)}" placeholder="Buscar receta o ingredientes (ej. pollo, queso)..."
            class="w-full h-10 pl-10 pr-4 card-pro focus:border-terracotta rounded-2xl text-xs sm:text-sm text-ink dark:text-white outline-none" />
        </div>
        <button type="button" data-action="toggle-method-filter"
          class="btn-tap h-10 px-3 rounded-2xl text-xs font-extrabold border shrink-0 inline-flex items-center gap-1.5 ${
            recipeMethodFilterOpen || extraFiltersCount > 0
              ? 'bg-terracotta text-white border-transparent shadow-xs'
              : 'card-pro text-ink dark:text-white'
          }" title="Filtrar por método y dificultad">
          <span>Filtros${extraFiltersCount > 0 ? ` (${extraFiltersCount})` : ''}</span>
          <svg class="w-3.5 h-3.5 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="${recipeMethodFilterOpen ? 'm18 15-6-6-6 6' : 'm6 9 6 6 6-6'}"/></svg>
        </button>
      </div>

      ${recipeMethodFilterOpen ? `
        <div class="card-pro rounded-2xl p-3 space-y-2.5 anim-in">
          <div class="space-y-1.5">
            <div class="text-[10px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/50">Método de cocción</div>
            <div class="scroll-strip no-scrollbar">
              <button type="button" data-action="set-recipes-method" data-val="all"
                class="btn-tap shrink-0 h-7 px-2.5 rounded-full text-[11px] font-bold inline-flex items-center justify-center ${uiState.recipesMethod === 'all' ? 'bg-terracotta text-white border border-transparent' : 'pill-chip text-inkMuted dark:text-white/75'}">
                Todos
              </button>
              ${COOK_METHODS.map((m) => `
                <button type="button" data-action="set-recipes-method" data-val="${esc(m)}"
                  class="btn-tap shrink-0 h-7 px-2.5 rounded-full text-[11px] font-bold inline-flex items-center justify-center ${uiState.recipesMethod === m ? 'bg-terracotta text-white border border-transparent shadow-xs' : 'pill-chip text-inkMuted dark:text-white/75'}">
                  ${esc(m)}
                </button>
              `).join('')}
            </div>
          </div>

          <div class="space-y-1.5 pt-1 border-t border-black/[0.06] dark:border-white/[0.07]">
            <div class="text-[10px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/50">Dificultad</div>
            <div class="flex flex-wrap gap-1.5">
              <button type="button" data-action="set-recipes-difficulty" data-val="all"
                class="btn-tap h-7 px-2.5 rounded-full text-[11px] font-bold inline-flex items-center justify-center ${(!uiState.recipesDifficulty || uiState.recipesDifficulty === 'all') ? 'bg-pine dark:bg-terracotta text-white border border-transparent' : 'pill-chip text-inkMuted dark:text-white/75'}">
                Todas
              </button>
              ${DIFFICULTY_LEVELS.map((d) => `
                <button type="button" data-action="set-recipes-difficulty" data-val="${esc(d)}"
                  class="btn-tap h-7 px-2.5 rounded-full text-[11px] font-bold inline-flex items-center justify-center ${uiState.recipesDifficulty === d ? 'bg-pine dark:bg-terracotta text-white border border-transparent shadow-xs' : 'pill-chip text-inkMuted dark:text-white/75'}">
                  ${esc(d)}
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      ` : ''}

      <!-- Categorías + Filtro Rápidas -->
      <div class="scroll-strip no-scrollbar">
        <button type="button" data-action="toggle-recipes-quick"
          class="btn-tap shrink-0 h-8 px-3 rounded-full text-xs font-extrabold inline-flex items-center justify-center gap-1 border ${uiState.recipesQuickOnly ? 'bg-goldBrand text-white border-transparent shadow-xs' : 'bg-amber-500/12 border-amber-500/30 text-amber-800 dark:text-amber-300'}"
          title="Ver solo recetas rápidas de 15 min o menos">
          <span>⚡ Rápidas (${quickTotal})</span>
        </button>
        <button type="button" data-action="set-recipes-category" data-val="all"
          class="btn-tap shrink-0 h-8 px-3 rounded-full text-xs font-bold inline-flex items-center justify-center ${uiState.recipesCategory === 'all' ? 'bg-pine dark:bg-terracotta text-white border border-transparent shadow-xs' : 'pill-chip text-inkMuted dark:text-white/75'}">
          Todas
        </button>
        ${RECIPE_CATEGORIES.map((cat) => `
          <button type="button" data-action="set-recipes-category" data-val="${esc(cat)}"
            class="btn-tap shrink-0 h-8 px-3 rounded-full text-xs font-bold inline-flex items-center justify-center ${uiState.recipesCategory === cat ? 'bg-pine dark:bg-terracotta text-white border border-transparent shadow-xs' : 'pill-chip text-inkMuted dark:text-white/75'}">
            ${esc(cat)}
          </button>
        `).join('')}
      </div>

      <!-- Orden + Botón Añadir Receta -->
      <div class="scroll-strip no-scrollbar">
        ${sortOpts.map((o) => `
          <button type="button" data-action="set-recipes-sort" data-val="${o.val}"
            class="btn-tap shrink-0 h-8 px-3 rounded-full text-xs font-bold inline-flex items-center justify-center ${uiState.recipesSort === o.val ? 'bg-pine dark:bg-terracotta text-white border border-transparent shadow-xs' : 'pill-chip text-inkMuted dark:text-white/75'}">
            ${o.label}
          </button>
        `).join('')}
        <button type="button" data-action="open-add-recipe"
          class="btn-tap btn-add-circle shrink-0 w-8 h-8 rounded-full text-white inline-flex items-center justify-center"
          title="Añadir nueva receta" aria-label="Añadir nueva receta">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
        </button>
      </div>
    </div>

    <!-- Rejilla de recetas -->
    <div id="recipes-cards-grid" class="grid grid-cols-1 sm:grid-cols-2 gap-3 stagger-list">
      ${buildRecipesGridHtml()}
    </div>

    ${deletedDefaultsCount > 0 ? `
      <div class="pt-2 text-center">
        <button type="button" data-action="restore-default-recipes"
          class="btn-tap card-pro inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-inkMuted dark:text-white/65 hover:text-ink dark:hover:text-white">
          Restaurar ${deletedDefaultsCount} ${deletedDefaultsCount === 1 ? 'receta base oculta' : 'recetas base ocultas'}
        </button>
      </div>
    ` : ''}
  `;

  const searchEl = document.getElementById('recipes-search-input');
  if (searchEl) {
    searchEl.addEventListener('input', (e) => {
      uiState.recipesSearch = e.target.value;
      uiState.recipesLimit = 24;
      updateRecipesGridOnly();
    });
  }

  if (typeof hydratePhotoElements === 'function') hydratePhotoElements(container);
}

// =========================================================================
// FICHA COMPLETA DE RECETA (ESCALADOR, CHECKLIST, PASOS, ENLACES Y NOTA)
// =========================================================================
function openRecipeSheetModal(recipeId) {
  const initial = recipes.find((x) => x.id === recipeId);
  if (!initial) return;

  const candidates = getShelfProfileCandidates();
  let activeKey = getActiveShelfProfile().key;
  let targetServings = Math.max(1, Number(initial.servings) || 2);
  let sheetView = 'all'; // 'all' | 'ingredients' | 'steps'
  const checkedIngredients = new Set();
  const doneSteps = new Set();

  const renderSheet = () => {
    const r = recipes.find((x) => x.id === recipeId) || initial;
    const baseServings = Math.max(1, Number(r.servings) || 2);
    const scaleFactor = targetServings / baseServings;
    const curProf = candidates.find((c) => c.key === activeKey) || candidates[0];
    const curRating = getRecipeRatingFor(r, curProf.key);
    const curFav = isRecipeFavoriteFor(r, curProf.key);
    const allRated = candidates
      .map((c) => ({ ...c, rating: getRecipeRatingFor(r, c.key), fav: isRecipeFavoriteFor(r, c.key) }))
      .filter((c) => c.rating > 0);
    const avgStr = allRated.length > 1
      ? formatAverageRating(allRated.reduce((s, x) => s + x.rating, 0) / allRated.length)
      : '';

    const hasPhoto = hasPhotoRef(r.coverPhoto);
    const rLogs = cookHistory.filter((l) => l.recipeId === r.id);
    const daysSince = getDaysSinceLastCook(r.id);
    const totalMin = getRecipeTotalMin(r);
    const ingredients = Array.isArray(r.ingredients) ? r.ingredients : [];
    const steps = Array.isArray(r.steps) ? r.steps : [];
    const links = Array.isArray(r.links) ? r.links : [];
    const methods = Array.isArray(r.methods) ? r.methods : [];
    const inShopping = (kitchenToolsState.shoppingPlan || []).some((p) => p.recipeId === r.id);

    const totalChecklist = ingredients.length + steps.length;
    const doneChecklist = checkedIngredients.size + doneSteps.size;
    const progressPct = totalChecklist > 0 ? Math.round((doneChecklist / totalChecklist) * 100) : 0;

    const showIngredients = sheetView === 'all' || sheetView === 'ingredients';
    const showSteps = sheetView === 'all' || sheetView === 'steps';

    const bodyHtml = `
      <div class="space-y-4">
        <!-- Portada -->
        <div class="cover-sheen ${hasPhoto ? 'recipe-cover-has-photo' : ''} p-4 rounded-2xl text-white relative"
          style="background: linear-gradient(135deg, ${r.color || '#C2412D'}, ${r.color2 || r.color || '#7F2316'}); min-height: ${hasPhoto ? '170px' : '114px'}; display: flex; flex-direction: column; justify-content: space-between;">
          ${hasPhoto
            ? `<img ${renderPhotoImgAttrs(r.coverPhoto, 'recipe-cover-img')} alt="${esc(r.name)}" />`
            : `<div class="cover-watermark">${recipeIconSvg(r.icon, 'w-20 h-20')}</div>`}

          <div class="flex items-start justify-between gap-2 relative z-10">
            <div class="flex items-center gap-2 min-w-0">
              ${!hasPhoto ? `
                <div class="w-10 h-10 rounded-xl bg-white/18 border border-white/25 flex items-center justify-center shrink-0">
                  ${recipeIconSvg(r.icon, 'w-5 h-5')}
                </div>
              ` : ''}
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="px-2 py-0.5 rounded-lg bg-black/28 border border-white/18 text-[10px] font-extrabold uppercase tracking-wider text-amber-100">${esc(r.category || 'Receta')}</span>
                ${totalMin <= 15 ? `<span class="quick-bolt-badge">⚡ ${totalMin}m</span>` : ''}
                ${r.difficulty ? `<span class="px-2 py-0.5 rounded-lg bg-white/18 text-[10px] font-bold">${esc(r.difficulty)}</span>` : ''}
              </div>
            </div>
            <button type="button" data-rs="toggle-fav"
              class="btn-tap px-2.5 py-1.5 rounded-xl bg-black/30 border border-white/20 backdrop-blur-xs text-xs font-extrabold inline-flex items-center gap-1 shrink-0 ${curFav ? 'text-amber-300' : 'text-white/85'}">
              <span>${curFav ? '★' : '☆'}</span>
              <span>${curFav ? 'Favorita' : 'Fav'}</span>
            </button>
          </div>

          <div class="mt-3 relative z-10">
            <div class="font-display text-lg font-extrabold leading-tight">${esc(r.name)}</div>
            ${r.tagline ? `<div class="text-xs text-white/85 mt-0.5">${esc(r.tagline)}</div>` : ''}
            <div class="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-white/85 tabular-nums">
              <span>⏱ ${totalMin} min${r.prepMin && r.cookMin ? ` (${r.prepMin}+${r.cookMin})` : ''}</span>
              <span>· ${rLogs.length} ${rLogs.length === 1 ? 'vez' : 'veces'}</span>
              <span>· ${formatDustyLabel(daysSince)}</span>
            </div>
          </div>
        </div>

        <!-- Barra compacta de 3 utilidades (Modo Cocina, Copiar lista, + Súper) -->
        <div class="recipe-sheet-dock">
          <button type="button" data-rs="toggle-wakelock"
            class="recipe-dock-btn btn-tap ${isCookWakeLockActive() ? 'is-active' : ''}"
            title="Mantener pantalla encendida mientras cocinas">
            <svg class="w-4 h-4 ${isCookWakeLockActive() ? 'text-white' : 'text-terracotta'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
            <span>${isCookWakeLockActive() ? 'Pantalla ON ✓' : 'Modo cocina'}</span>
          </button>

          <button type="button" data-rs="copy-ingredients"
            class="recipe-dock-btn btn-tap"
            title="Copiar ingredientes escalados al portapapeles">
            <svg class="w-4 h-4 text-emeraldBrand dark:text-emerald-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            <span>Copiar lista</span>
          </button>

          <button type="button" data-rs="toggle-shopping"
            class="recipe-dock-btn btn-tap ${inShopping ? 'is-active' : ''}"
            title="Añadir o quitar de tu Lista del súper unificada">
            <svg class="w-4 h-4 ${inShopping ? 'text-white' : 'text-goldBrand'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/><path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.8a1.5 1.5 0 0 0 1.4-1.1L21 8H6"/></svg>
            <span>${inShopping ? 'En el súper ✓' : '+ Al súper'}</span>
          </button>
        </div>

        <!-- Barra de progreso si estás tachando ingredientes o pasos -->
        ${doneChecklist > 0 ? `
          <div class="space-y-1">
            <div class="flex items-center justify-between text-[10.5px] font-bold text-inkMuted dark:text-white/60 tabular-nums px-0.5">
              <span>Progreso de cocina</span>
              <span class="text-emeraldBrand dark:text-emerald-300 font-extrabold">${progressPct}% (${doneChecklist}/${totalChecklist})</span>
            </div>
            <div class="step-progress-track">
              <div class="step-progress-fill" style="width:${progressPct}%;"></div>
            </div>
          </div>
        ` : ''}

        <!-- Pestañas de lectura rápida: Todo | Ingredientes | Pasos -->
        ${(ingredients.length > 0 && steps.length > 0) ? `
          <div class="seg-control seg-grid grid-cols-3 bg-white dark:bg-surfaceDarkAlt border border-[#DFD8CB] dark:border-white/12" data-seg-id="rs-view">
            <span class="seg-thumb seg-thumb-pine"></span>
            <button type="button" data-rs="set-view" data-val="all" data-seg-active="${sheetView === 'all' ? 'true' : 'false'}"
              class="seg-btn btn-tap py-2 rounded-lg text-xs font-extrabold ${sheetView === 'all' ? 'text-white' : 'text-inkMuted dark:text-white/65'}">
              Todo
            </button>
            <button type="button" data-rs="set-view" data-val="ingredients" data-seg-active="${sheetView === 'ingredients' ? 'true' : 'false'}"
              class="seg-btn btn-tap py-2 rounded-lg text-xs font-extrabold ${sheetView === 'ingredients' ? 'text-white' : 'text-inkMuted dark:text-white/65'}">
              Ingred. (${ingredients.length})
            </button>
            <button type="button" data-rs="set-view" data-val="steps" data-seg-active="${sheetView === 'steps' ? 'true' : 'false'}"
              class="seg-btn btn-tap py-2 rounded-lg text-xs font-extrabold ${sheetView === 'steps' ? 'text-white' : 'text-inkMuted dark:text-white/65'}">
              Pasos (${steps.length})
            </button>
          </div>
        ` : ''}

        <!-- Métodos + Enlaces -->
        ${sheetView === 'all' && (methods.length > 0 || links.length > 0) ? `
          <div class="space-y-2">
            ${methods.length > 0 ? `
              <div class="flex flex-wrap items-center gap-1.5">
                ${methods.map((m) => `<span class="method-tag">${esc(m)}</span>`).join('')}
              </div>
            ` : ''}
            ${links.length > 0 ? `
              <div class="flex flex-wrap items-center gap-1.5">
                ${links.map((lk) => renderRecipeLinkChipHtml(lk)).join('')}
              </div>
            ` : ''}
          </div>
        ` : ''}

        <!-- Ingredientes + Escalador de raciones -->
        ${showIngredients && ingredients.length > 0 ? `
          <div class="space-y-2.5">
            <div class="flex items-center justify-between gap-2 px-0.5">
              <span class="text-[11px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55">
                Ingredientes (${checkedIngredients.size}/${ingredients.length})
              </span>
              ${checkedIngredients.size > 0 ? `
                <button type="button" data-rs="clear-ing-checks" class="btn-tap text-[11px] font-bold text-terracotta">Desmarcar</button>
              ` : ''}
            </div>

            <div class="scaler-bar">
              <div class="flex items-center gap-1.5">
                <button type="button" data-rs="step-servings" data-delta="-1"
                  class="btn-tap w-7 h-7 rounded-lg bg-white dark:bg-surfaceDark border border-black/[0.08] dark:border-white/12 font-extrabold text-sm">−</button>
                <span class="px-1.5 text-xs font-extrabold text-ink dark:text-white tabular-nums">
                  ${targetServings} ${targetServings === 1 ? 'ración' : 'raciones'}
                </span>
                <button type="button" data-rs="step-servings" data-delta="1"
                  class="btn-tap w-7 h-7 rounded-lg bg-white dark:bg-surfaceDark border border-black/[0.08] dark:border-white/12 font-extrabold text-sm">+</button>
              </div>
              <div class="flex items-center gap-1">
                ${[0.5, 1, 2].map((mult) => {
                  const target = Math.max(1, Math.round(baseServings * mult));
                  const active = targetServings === target && (mult === 1 ? targetServings === baseServings : true);
                  return `
                    <button type="button" data-rs="set-servings" data-val="${target}"
                      class="btn-tap px-2 py-1 rounded-lg text-[10.5px] font-extrabold tabular-nums ${
                        active ? 'bg-terracotta text-white' : 'bg-white dark:bg-surfaceDark text-inkMuted dark:text-white/70 border border-black/[0.06] dark:border-white/10'
                      }">×${mult}</button>
                  `;
                }).join('')}
              </div>
            </div>

            <div class="space-y-1.5">
              ${ingredients.map((ing, idx) => {
                const isObj = ing && typeof ing === 'object';
                const itemText = isObj ? ing.item : String(ing);
                const scaledQ = isObj ? formatScaledQty(ing.qty, scaleFactor) : '';
                const unitTxt = isObj ? (ing.unit || '') : '';
                const qtyBadge = [scaledQ, unitTxt].filter(Boolean).join(' ');
                const checked = checkedIngredients.has(idx);
                return `
                  <button type="button" data-rs="toggle-ing" data-idx="${idx}"
                    class="ingredient-row btn-tap ${checked ? 'is-checked' : ''}">
                    <span class="flex items-center gap-2.5 min-w-0">
                      <span class="ing-check-box">
                        ${checked ? `<svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>` : ''}
                      </span>
                      <span class="ing-name text-xs font-semibold text-ink dark:text-white leading-snug">${esc(itemText)}</span>
                    </span>
                    ${qtyBadge ? `<span class="px-2 py-0.5 rounded-lg bg-white dark:bg-surfaceDark border border-black/[0.06] dark:border-white/10 text-[11px] font-extrabold text-terracotta dark:text-amber-300 tabular-nums shrink-0">${esc(qtyBadge)}</span>` : ''}
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}

        <!-- Pasos de preparación (con chips ⏱ clicables para Multi-Timer) -->
        ${showSteps && steps.length > 0 ? `
          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2 px-0.5">
              <span class="text-[11px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55">
                Preparación (${doneSteps.size}/${steps.length})
              </span>
              ${doneSteps.size > 0 ? `
                <button type="button" data-rs="clear-step-checks" class="btn-tap text-[11px] font-bold text-terracotta">Reiniciar</button>
              ` : ''}
            </div>
            <div class="space-y-2">
              ${steps.map((st, idx) => {
                const done = doneSteps.has(idx);
                const detectedTimers = typeof extractStepTimesMinutes === 'function' ? extractStepTimesMinutes(st) : [];
                return `
                  <div data-rs="toggle-step" data-idx="${idx}" role="button" tabindex="0"
                    class="step-row btn-tap cursor-pointer ${done ? 'is-done' : ''}">
                    <span class="step-num-badge">${done ? '✓' : (idx + 1)}</span>
                    <div class="flex-1 min-w-0 space-y-1.5">
                      <div class="text-xs leading-relaxed text-ink dark:text-white/90">${esc(st)}</div>
                      ${detectedTimers.length > 0 ? `
                        <div class="flex flex-wrap items-center gap-1.5">
                          ${detectedTimers.map((tm) => `
                            <button type="button" data-rs="start-step-timer" data-min="${tm.mins}" data-step="${idx + 1}"
                              class="step-timer-chip btn-tap"
                              title="Iniciar temporizador de ${tm.label}">
                              <span>⏱ ${esc(tm.label)}</span>
                            </button>
                          `).join('')}
                        </div>
                      ` : ''}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}

        <!-- Notas y trucos -->
        ${sheetView === 'all' && r.notes ? `
          <div class="p-3.5 rounded-2xl bg-amber-50/80 dark:bg-amber-500/10 border border-amber-400/35 space-y-1">
            <div class="text-[10.5px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">Trucos y notas</div>
            <p class="text-xs leading-relaxed text-amber-950 dark:text-amber-100">${esc(r.notes)}</p>
          </div>
        ` : ''}

        <!-- Valoración interactiva con auto-guardado -->
        ${sheetView === 'all' ? `
          <div class="space-y-2.5 pt-1">
            ${candidates.length > 1 ? `
              <div class="scroll-strip no-scrollbar">
                ${candidates.map((c) => {
                  const isSel = c.key === curProf.key;
                  const cRat = getRecipeRatingFor(r, c.key);
                  return `
                    <button type="button" data-rs="switch-profile" data-key="${esc(c.key)}"
                      class="profile-chip btn-tap shrink-0 ${isSel ? 'is-active' : ''}">
                      ${renderProfileAvatarHtml(c.name, 'w-5 h-5 text-[9px] ring-1 ring-white/25')}
                      <span>${esc(c.name)}</span>
                      ${cRat > 0 ? `<span class="text-[10px] font-extrabold tabular-nums ${isSel ? 'text-amber-300' : 'text-goldBrand'}">★${formatStarRating(cRat)}</span>` : ''}
                    </button>
                  `;
                }).join('')}
              </div>
            ` : ''}

            ${renderStarScrubberHtml({
              uid: `rs_${r.id}_${curProf.key}`,
              rating: curRating,
              profileName: curProf.name,
              avgText: avgStr,
              clearAttr: 'data-rs="clear-rating"',
            })}
          </div>
        ` : ''}
      </div>
    `;

    openModal({
      title: 'Ficha de Receta',
      subtitle: 'Toca ingredientes/pasos para tachar · toca ⏱ para lanzar el timer',
      bodyHtml,
      actions: [
        {
          label: 'PNG',
          keepOpen: true,
          onClick: () => {
            pushCurrentModalToStack(() => openRecipeSheetModal(recipeId));
            if (typeof ensureShareAndRun === 'function') ensureShareAndRun('openShareRecipePngModal', recipeId);
          },
        },
        {
          label: 'Editar',
          keepOpen: true,
          onClick: () => {
            pushCurrentModalToStack(() => openRecipeSheetModal(recipeId));
            openRecipeFormModal(recipes.find((x) => x.id === recipeId));
          },
        },
        {
          label: 'Cocinar ahora',
          className: 'btn-tap px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-terracotta text-white',
          onClick: () => {
            const live = getRecipeById(recipeId);
            draft = createEmptyCookDraft(live.id);
            draft.servingsMade = targetServings;
            saveDraftLocal();
            if (typeof switchTab === 'function') switchTab('cook', { resetScroll: true });
          },
        },
      ],
    });

    const bodyEl = document.getElementById('modal-body');
    const persistRating = (val) => {
      const live = recipes.find((x) => x.id === recipeId);
      if (!live) return;
      if (setRecipeRatingFor(live, val, activeKey)) {
        saveRecipesLocal();
        renderActiveTab();
      }
      renderSheet();
    };

    bindStarScrubber(bodyEl, { onCommit: (val) => persistRating(val) });

    bodyEl.onclick = (e) => {
      const timerBtn = e.target.closest('[data-rs="start-step-timer"]');
      if (timerBtn) {
        e.stopPropagation();
        const mins = Number(timerBtn.dataset.min) || 5;
        const stNum = timerBtn.dataset.step || '1';
        const live = recipes.find((x) => x.id === recipeId) || initial;
        const lbl = `${getCompactRecipeName(live)} (P${stNum})`;
        if (typeof ensureKitchenToolsAndRun === 'function') {
          ensureKitchenToolsAndRun('startNamedKitchenTimer', mins, lbl, { openModalAfter: false });
        }
        return;
      }

      const el = e.target.closest('[data-rs]');
      if (!el) return;
      const act = el.dataset.rs;
      if (act === 'set-view') {
        sheetView = el.dataset.val || 'all';
        renderSheet();
      } else if (act === 'toggle-fav') {
        const live = recipes.find((x) => x.id === recipeId);
        if (!live) return;
        setRecipeFavoriteFor(live, !isRecipeFavoriteFor(live, activeKey), activeKey);
        saveRecipesLocal();
        renderActiveTab();
        renderSheet();
      } else if (act === 'step-servings') {
        targetServings = Math.max(1, Math.min(24, targetServings + Number(el.dataset.delta)));
        renderSheet();
      } else if (act === 'set-servings') {
        targetServings = Math.max(1, Math.min(24, Number(el.dataset.val) || 2));
        renderSheet();
      } else if (act === 'toggle-ing') {
        const i = Number(el.dataset.idx);
        if (checkedIngredients.has(i)) checkedIngredients.delete(i);
        else checkedIngredients.add(i);
        renderSheet();
      } else if (act === 'clear-ing-checks') {
        checkedIngredients.clear();
        renderSheet();
      } else if (act === 'toggle-step') {
        const i = Number(el.dataset.idx);
        if (doneSteps.has(i)) doneSteps.delete(i);
        else doneSteps.add(i);
        renderSheet();
      } else if (act === 'clear-step-checks') {
        doneSteps.clear();
        renderSheet();
      } else if (act === 'switch-profile') {
        activeKey = el.dataset.key || activeKey;
        renderSheet();
      } else if (act === 'toggle-wakelock') {
        toggleCookWakeLock().then(() => renderSheet());
      } else if (act === 'toggle-shopping') {
        if (!Array.isArray(kitchenToolsState.shoppingPlan)) kitchenToolsState.shoppingPlan = [];
        const idx = kitchenToolsState.shoppingPlan.findIndex((p) => p.recipeId === recipeId);
        if (idx >= 0) {
          kitchenToolsState.shoppingPlan.splice(idx, 1);
          showToast('Quitada de tu Lista del súper', 'neutral');
        } else {
          kitchenToolsState.shoppingPlan.push({ recipeId, servings: targetServings });
          showToast(`Añadida al súper (${targetServings} rac.)`, 'success');
        }
        saveShoppingListLocal();
        renderSheet();
      } else if (act === 'copy-ingredients') {
        const live = recipes.find((x) => x.id === recipeId) || initial;
        const baseS = Math.max(1, Number(live.servings) || 2);
        const factor = targetServings / baseS;
        const ings = Array.isArray(live.ingredients) ? live.ingredients : [];
        const unchecked = ings.filter((_, idx) => !checkedIngredients.has(idx));
        const toCopy = unchecked.length > 0 ? unchecked : ings;
        const lines = [
          `🛒 ${live.name} (${targetServings} ${targetServings === 1 ? 'ración' : 'raciones'})`,
          ...toCopy.map((ing) => {
            if (typeof ing === 'string') return `• ${ing}`;
            const q = formatScaledQty(ing.qty, factor);
            const u = (ing.unit || '').trim();
            const prefix = [q, u].filter(Boolean).join(' ');
            return `• ${prefix ? `${prefix} ` : ''}${ing.item}`;
          }),
        ];
        const textOut = lines.join('\n');
        const copyFallback = () => {
          const ta = document.createElement('textarea');
          ta.value = textOut;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand('copy'); } catch (err) {}
          ta.remove();
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(textOut).catch(copyFallback);
        } else {
          copyFallback();
        }
        showToast(
          unchecked.length > 0 && checkedIngredients.size > 0
            ? `Copiados ${toCopy.length} ingredientes pendientes`
            : `Lista copiada (${toCopy.length} ingredientes)`,
          'success'
        );
      } else if (act === 'clear-rating') {
        persistRating(0);
      }
    };
  };

  renderSheet();
}

// =========================================================================
// RECUENTO DE VALORACIONES (ESCALA DORADA) & VALORACIÓN RÁPIDA EN 1 TOQUE
// =========================================================================
function getRatingTierVisualKey(val) {
  const n = Number(val) || 0;
  if (n >= 4.95) return 'rt-50';
  if (n >= 4.45) return 'rt-45';
  if (n >= 3.95) return 'rt-40';
  if (n >= 3.45) return 'rt-35';
  if (n >= 2.95) return 'rt-30';
  if (n >= 2.45) return 'rt-25';
  return 'rt-low';
}

function getRatingBucketStep(val) {
  const n = Number(val) || 0;
  if (n <= 0) return 0;
  return Math.min(5, Math.max(1, Math.round(n * 2) / 2));
}

function openRatingsOverviewModal(initialScope = 'all') {
  const candidates = getShelfProfileCandidates();
  let scopeKey = initialScope && initialScope !== 'all'
    ? (candidates.some((c) => c.key === normName(initialScope)) ? normName(initialScope) : 'all')
    : 'all';

  const renderOverview = () => {
    const isMedia = scopeKey === 'all';
    const activeProf = !isMedia ? (candidates.find((c) => c.key === scopeKey) || null) : null;

    const items = recipes.map((r) => {
      const raters = candidates
        .map((c) => ({ ...c, rating: getRecipeRatingFor(r, c.key), fav: isRecipeFavoriteFor(r, c.key) }))
        .filter((x) => x.rating > 0)
        .sort((a, b) => b.rating - a.rating);
      const avgInfo = getRecipeAverageRating(r);
      const score = isMedia ? avgInfo.avg : getRecipeRatingFor(r, scopeKey);
      const fav = isMedia ? isRecipeFavoriteByAny(r) : isRecipeFavoriteFor(r, scopeKey);
      const cooks = cookHistory.filter((l) => l.recipeId === r.id).length;
      return { r, raters, score, avgCount: avgInfo.count, fav, cooks };
    });

    const rated = items
      .filter((x) => x.score > 0)
      .sort((a, b) =>
        (b.score - a.score)
        || (b.avgCount - a.avgCount)
        || ((b.fav ? 1 : 0) - (a.fav ? 1 : 0))
        || (b.cooks - a.cooks)
        || a.r.name.localeCompare(b.r.name, 'es')
      );
    const unrated = items
      .filter((x) => x.score <= 0)
      .sort((a, b) => (b.cooks - a.cooks) || a.r.name.localeCompare(b.r.name, 'es'));

    const tierSteps = [5.0, 4.5, 4.0, 3.5, 3.0, 2.5, 2.0, 1.5, 1.0];
    const groups = tierSteps.map((step) => ({
      step,
      label: getStarVerdictLabel(step),
      tierKey: getRatingTierVisualKey(step),
      items: rated.filter((x) => getRatingBucketStep(x.score) === step),
    })).filter((grp) => grp.items.length > 0);

    const masterpiecesCount = rated.filter((x) => x.score >= 4.95).length;
    const highTierCount = rated.filter((x) => x.score >= 3.95).length;
    const midTierCount = rated.filter((x) => x.score >= 2.95 && x.score < 3.95).length;
    const lowTierCount = rated.filter((x) => x.score < 2.95).length;
    const fourTo45Count = Math.max(0, highTierCount - masterpiecesCount);
    const ratedPct = recipes.length > 0 ? Math.round((rated.length / recipes.length) * 100) : 0;
    const topItem = rated[0] || null;

    const groupsHtml = groups.length > 0 ? groups.map((grp) => `
      <div class="space-y-2">
        <div class="flex items-center gap-2 px-0.5">
          <span class="rating-group-pill ${grp.tierKey}">
            <span>${grp.step === 5 ? '★' : '•'}</span>
            <span>${esc(grp.label)}</span>
          </span>
          <span class="trophy-section-line"></span>
          <span class="text-[10.5px] font-bold text-inkMuted dark:text-white/50 tabular-nums shrink-0">${grp.items.length}</span>
        </div>

        <div class="space-y-2">
          ${grp.items.map((it) => {
            const visualKey = getRatingTierVisualKey(it.score);
            const isFive = visualKey === 'rt-50';
            const scoreStr = isMedia ? formatAverageRating(it.score) : formatStarRating(it.score);
            const barsToShow = isMedia
              ? it.raters
              : (activeProf ? [{ ...activeProf, rating: it.score, fav: it.fav }] : []);
            const hasPhoto = hasPhotoRef(it.r.coverPhoto);

            return `
              <button type="button" data-ro="rate-recipe" data-recipe-id="${esc(it.r.id)}"
                class="rating-tier-card ${visualKey}">
                <div class="flex items-center justify-between gap-2.5 relative z-10">
                  <div class="flex items-center gap-2.5 min-w-0">
                    ${hasPhoto
                      ? `<img ${renderPhotoImgAttrs(it.r.coverPhoto, 'recipe-thumb-sm')} alt="${esc(it.r.name)}" />`
                      : `<span class="w-9 h-9 rounded-xl text-white flex items-center justify-center shrink-0 shadow-xs" style="background: linear-gradient(135deg, ${it.r.color}, ${it.r.color2 || it.r.color});">${recipeIconSvg(it.r.icon, 'w-4 h-4')}</span>`}
                    <div class="min-w-0">
                      <div class="flex items-center gap-1.5 min-w-0">
                        <span class="font-display text-sm font-extrabold text-ink dark:text-white truncate">${esc(it.r.name)}</span>
                        ${it.fav ? `<span class="text-xs text-amber-600 dark:text-amber-300 shrink-0">★</span>` : ''}
                      </div>
                      <div class="text-[10.5px] font-semibold ${isFive ? 'text-amber-900/75 dark:text-amber-200/80' : 'text-inkMuted dark:text-white/55'} truncate mt-0.5 tabular-nums">
                        ${esc(it.r.category || 'Receta')}${it.cooks > 0 ? ` · ${it.cooks}×` : ''}
                      </div>
                    </div>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <span class="rating-score-badge ${visualKey}">
                      <span>★</span>
                      <span>${scoreStr}</span>
                    </span>
                    <svg class="w-3.5 h-3.5 ${isFive ? 'text-amber-800/60 dark:text-amber-200/60' : 'text-inkMuted/50 dark:text-white/35'} shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>
                  </div>
                </div>

                ${barsToShow.length > 0 ? `
                  <div class="mt-2.5 pt-2 border-t ${isFive ? 'border-amber-700/15 dark:border-amber-200/15' : 'border-black/[0.06] dark:border-white/[0.08]'} space-y-1.5 relative z-10">
                    ${barsToShow.map((rt) => `
                      <div class="flex items-center gap-2">
                        ${renderProfileAvatarHtml(rt.name, 'w-5 h-5 text-[8.5px]')}
                        <div class="flex-1 min-w-0">
                          <div class="flex items-center justify-between gap-2 text-[11px] leading-tight">
                            <span class="font-bold text-ink dark:text-white truncate">${esc(rt.name)}${rt.fav ? ' <span class="text-goldBrand">★</span>' : ''}</span>
                            <span class="font-extrabold ${isFive ? 'text-amber-900 dark:text-amber-200' : 'text-goldBrand dark:text-amber-300'} tabular-nums shrink-0">${formatStarRating(rt.rating)}</span>
                          </div>
                          <div class="elo-mini-track mt-1">
                            <div class="h-full rounded-full" style="width:${Math.round((rt.rating / 5) * 100)}%; background:${rt.color};"></div>
                          </div>
                        </div>
                      </div>
                    `).join('')}
                  </div>
                ` : ''}
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `).join('') : `
      <div class="p-6 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-dashed border-[#DFD8CB] dark:border-white/15 text-center space-y-1">
        <div class="text-xs font-extrabold text-ink dark:text-white">Sin recetas valoradas aún</div>
        <p class="text-[11px] text-inkMuted dark:text-white/55">Toca cualquier receta de abajo para estrenar el recuento.</p>
      </div>
    `;

    const unratedHtml = unrated.length > 0 ? `
      <div class="space-y-2 pt-1">
        <div class="flex items-center gap-2 px-0.5">
          <span class="text-[10.5px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/50">Sin valorar (${unrated.length})</span>
          <span class="trophy-section-line"></span>
        </div>
        <div class="flex flex-wrap gap-1.5">
          ${unrated.map((u) => `
            <button type="button" data-ro="rate-recipe" data-recipe-id="${esc(u.r.id)}"
              class="btn-tap inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white dark:bg-surfaceDarkAlt border border-black/[0.07] dark:border-white/10 text-xs font-bold text-ink dark:text-white/85 hover:border-amber-500/45">
              <span class="w-2 h-2 rounded-full shrink-0" style="background:${u.r.color};"></span>
              <span>${esc(u.r.name)}</span>
              <span class="text-[10px] text-inkMuted dark:text-white/45">☆</span>
            </button>
          `).join('')}
        </div>
      </div>
    ` : '';

    const bodyHtml = `
      <div class="space-y-4">
        <div class="trophy-hall-hero cover-sheen rounded-[22px] p-4 text-white">
          <div class="flex items-center justify-between gap-3 relative z-10">
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="text-[9.5px] font-extrabold uppercase tracking-[0.14em] text-amber-300/90 truncate">
                  ${isMedia ? 'Recetario valorado' : `Notas de ${esc(activeProf?.name || '')}`}
                </span>
                <span class="px-1.5 py-0.5 rounded-md bg-white/12 text-[9px] font-extrabold text-emerald-200 tabular-nums shrink-0">${ratedPct}%</span>
              </div>
              <div class="font-display text-base font-extrabold leading-tight mt-1 tabular-nums">
                ${rated.length} de ${recipes.length} recetas valoradas
              </div>
              ${topItem ? `
                <div class="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-200 mt-1.5 max-w-full">
                  ${recipeIconSvg('crown', 'w-3 h-3 text-amber-300 shrink-0')}
                  <span class="truncate">#1 ${esc(topItem.r.name)}</span>
                  <span class="tabular-nums text-amber-300 font-extrabold shrink-0">(${isMedia ? formatAverageRating(topItem.score) : formatStarRating(topItem.score)})</span>
                </div>
              ` : ''}
            </div>
            <div class="hero-stat-plaque is-gold">
              <div class="font-display text-xl font-extrabold text-amber-300 tabular-nums leading-none">${highTierCount}</div>
              <div class="text-[9px] font-bold uppercase tracking-wider text-amber-100/80 mt-1 whitespace-nowrap">Top 4+ ★</div>
            </div>
          </div>

          ${rated.length > 0 ? `
            <div class="mt-3 pt-2.5 border-t border-white/10 space-y-1.5 relative z-10">
              <div class="rating-dist-track">
                ${masterpiecesCount > 0 ? `<div class="rating-dist-seg" style="width:${(masterpiecesCount / rated.length) * 100}%; background: linear-gradient(90deg, #F59E0B, #FDE047);"></div>` : ''}
                ${fourTo45Count > 0 ? `<div class="rating-dist-seg" style="width:${(fourTo45Count / rated.length) * 100}%; background: #FBBF24;"></div>` : ''}
                ${midTierCount > 0 ? `<div class="rating-dist-seg" style="width:${(midTierCount / rated.length) * 100}%; background: rgba(254, 240, 138, 0.52);"></div>` : ''}
                ${lowTierCount > 0 ? `<div class="rating-dist-seg" style="width:${(lowTierCount / rated.length) * 100}%; background: rgba(255, 255, 255, 0.22);"></div>` : ''}
              </div>
              <div class="flex items-center justify-between gap-2 text-[9.5px] font-bold text-white/65 tabular-nums flex-wrap">
                <span class="inline-flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-amber-300"></span>5.0: <strong class="text-amber-200">${masterpiecesCount}</strong></span>
                <span class="inline-flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-amber-400"></span>4+: <strong class="text-white">${fourTo45Count}</strong></span>
                <span class="inline-flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-amber-200/70"></span>3+: <strong class="text-white/90">${midTierCount}</strong></span>
                <span class="inline-flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-white/30"></span>&lt;3: <strong class="text-white/80">${lowTierCount}</strong></span>
              </div>
            </div>
          ` : ''}
        </div>

        ${candidates.length > 1 ? `
          <div class="scroll-strip no-scrollbar">
            <button type="button" data-ro="scope" data-key="all"
              class="profile-chip btn-tap shrink-0 ${isMedia ? 'is-active' : ''}">
              <span class="w-5 h-5 rounded-full bg-amber-400/20 text-amber-500 inline-flex items-center justify-center text-[10px] font-extrabold">★</span>
              <span>Media</span>
            </button>
            ${candidates.map((c) => {
              const isSel = !isMedia && c.key === scopeKey;
              return `
                <button type="button" data-ro="scope" data-key="${esc(c.key)}"
                  class="profile-chip btn-tap shrink-0 ${isSel ? 'is-active' : ''}">
                  ${renderProfileAvatarHtml(c.name, 'w-5 h-5 text-[9px] ring-1 ring-white/25')}
                  <span>${esc(c.name)}</span>
                  ${c.ratedCount > 0 ? `<span class="text-[10px] font-extrabold tabular-nums ${isSel ? 'text-amber-300' : 'text-inkMuted dark:text-white/55'}">${c.ratedCount}</span>` : ''}
                </button>
              `;
            }).join('')}
          </div>
        ` : ''}

        <div class="space-y-4">${groupsHtml}</div>
        ${unratedHtml}
      </div>
    `;

    openModal({
      title: 'Recuento de Valoraciones',
      subtitle: 'Ordenado por nota y veredicto · toca una receta para puntuar',
      bodyHtml,
      actions: [{ label: 'Cerrar', className: 'btn-tap px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-pine dark:bg-terracotta text-white' }],
    });

    const bodyEl = document.getElementById('modal-body');
    bodyEl.onclick = (e) => {
      const el = e.target.closest('[data-ro]');
      if (!el) return;
      if (el.dataset.ro === 'scope') {
        scopeKey = el.dataset.key || 'all';
        renderOverview();
      } else if (el.dataset.ro === 'rate-recipe') {
        pushCurrentModalToStack(() => openRatingsOverviewModal(scopeKey));
        openQuickRateModal(el.dataset.recipeId, { overviewScope: scopeKey });
      }
    };
  };

  renderOverview();
}

function openQuickRateModal(recipeId, opts = {}) {
  const initial = recipes.find((x) => x.id === recipeId);
  if (!initial) return;

  const candidates = getShelfProfileCandidates();
  let activeKey = opts.overviewScope && opts.overviewScope !== 'all'
    ? opts.overviewScope
    : getActiveShelfProfile().key;

  const renderQuickRate = () => {
    const r = recipes.find((x) => x.id === recipeId) || initial;
    const curProf = candidates.find((c) => c.key === activeKey) || candidates[0];
    const curRating = getRecipeRatingFor(r, curProf.key);
    const curFav = isRecipeFavoriteFor(r, curProf.key);
    const hasPhoto = hasPhotoRef(r.coverPhoto);

    const allRated = candidates
      .map((c) => ({ ...c, rating: getRecipeRatingFor(r, c.key), fav: isRecipeFavoriteFor(r, c.key) }))
      .filter((c) => c.rating > 0);
    const avgStr = allRated.length > 1
      ? formatAverageRating(allRated.reduce((s, x) => s + x.rating, 0) / allRated.length)
      : '';

    const bodyHtml = `
      <div class="space-y-4">
        <div class="cover-sheen ${hasPhoto ? 'recipe-cover-has-photo' : ''} p-3.5 rounded-2xl text-white relative"
          style="background: linear-gradient(135deg, ${r.color}, ${r.color2 || r.color});">
          ${hasPhoto
            ? `<img ${renderPhotoImgAttrs(r.coverPhoto, 'recipe-cover-img')} alt="${esc(r.name)}" />`
            : `<div class="cover-watermark">${recipeIconSvg(r.icon, 'w-16 h-16')}</div>`}
          <div class="flex items-center justify-between gap-2 relative z-10">
            <div class="flex items-center gap-2.5 min-w-0">
              ${!hasPhoto ? `
                <div class="w-10 h-10 rounded-xl bg-white/18 border border-white/25 flex items-center justify-center shrink-0">
                  ${recipeIconSvg(r.icon, 'w-5 h-5')}
                </div>
              ` : ''}
              <div class="min-w-0">
                <div class="font-display text-base font-extrabold leading-tight truncate">${esc(r.name)}</div>
                <div class="text-[11px] text-white/85 truncate mt-0.5">${esc(r.category || 'Receta')} · ${getRecipeTotalMin(r)} min</div>
              </div>
            </div>
            <button type="button" data-qr="toggle-fav"
              class="btn-tap px-2.5 py-1.5 rounded-xl bg-black/30 border border-white/18 text-xs font-extrabold inline-flex items-center gap-1 shrink-0 ${curFav ? 'text-amber-300' : 'text-white/85'}">
              <span>${curFav ? '★' : '☆'}</span>
              <span>${curFav ? 'Favorita' : 'Fav'}</span>
            </button>
          </div>
        </div>

        ${candidates.length > 1 ? `
          <div class="scroll-strip no-scrollbar">
            ${candidates.map((c) => {
              const isSel = c.key === curProf.key;
              const cRat = getRecipeRatingFor(r, c.key);
              return `
                <button type="button" data-qr="switch-profile" data-key="${esc(c.key)}"
                  class="profile-chip btn-tap shrink-0 ${isSel ? 'is-active' : ''}">
                  ${renderProfileAvatarHtml(c.name, 'w-5 h-5 text-[9px] ring-1 ring-white/25')}
                  <span>${esc(c.name)}</span>
                  ${cRat > 0 ? `<span class="text-[10px] font-extrabold tabular-nums ${isSel ? 'text-amber-300' : 'text-goldBrand'}">★${formatStarRating(cRat)}</span>` : ''}
                </button>
              `;
            }).join('')}
          </div>
        ` : ''}

        ${renderStarScrubberHtml({
          uid: `qr_${r.id}_${curProf.key}`,
          rating: curRating,
          profileName: curProf.name,
          avgText: avgStr,
          clearAttr: 'data-qr="clear-rating"',
        })}

        ${allRated.length > 0 ? `
          <div class="rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-[#E7E0D4] dark:border-white/10 p-3 space-y-2">
            <div class="flex items-center justify-between text-[10.5px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/55">
              <span>Notas registradas</span>
              ${avgStr ? `<span class="text-goldBrand dark:text-amber-300 tabular-nums">Media ★ ${avgStr}</span>` : ''}
            </div>
            <div class="space-y-1.5">
              ${allRated.map((item) => `
                <button type="button" data-qr="switch-profile" data-key="${esc(item.key)}"
                  class="btn-tap w-full flex items-center gap-2.5 text-left">
                  ${renderProfileAvatarHtml(item.name, 'w-6 h-6 text-[9px]')}
                  <div class="flex-1 min-w-0">
                    <div class="flex items-center justify-between gap-2 text-xs">
                      <span class="font-bold text-ink dark:text-white truncate">${esc(item.name)}${item.fav ? ' <span class="text-goldBrand">★</span>' : ''}</span>
                      <span class="font-extrabold text-goldBrand dark:text-amber-300 tabular-nums shrink-0">${formatStarRating(item.rating)}</span>
                    </div>
                    <div class="elo-mini-track mt-1">
                      <div class="h-full rounded-full" style="width:${Math.round((item.rating / 5) * 100)}%; background:${item.color};"></div>
                    </div>
                  </div>
                </button>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    `;

    openModal({
      title: 'Valorar receta',
      subtitle: 'Se guarda automáticamente al tocar o deslizar',
      bodyHtml,
      actions: [
        {
          label: 'Recuento ★',
          className: 'btn-tap px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-amber-500/14 border border-amber-500/30 text-amber-800 dark:text-amber-200',
          keepOpen: true,
          onClick: () => openRatingsOverviewModal(opts.overviewScope || 'all'),
        },
        {
          label: 'Ver receta',
          keepOpen: true,
          onClick: () => {
            pushCurrentModalToStack(() => openQuickRateModal(recipeId, opts));
            openRecipeSheetModal(recipeId);
          },
        },
        {
          label: 'Listo',
          className: 'btn-tap px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-terracotta text-white',
        },
      ],
    });

    const bodyEl = document.getElementById('modal-body');
    const persistRating = (val) => {
      const live = recipes.find((x) => x.id === recipeId);
      if (!live) return;
      if (setRecipeRatingFor(live, val, activeKey)) {
        saveRecipesLocal();
        renderActiveTab();
      }
      renderQuickRate();
    };

    bindStarScrubber(bodyEl, { onCommit: (val) => persistRating(val) });

    bodyEl.onclick = (e) => {
      const el = e.target.closest('[data-qr]');
      if (!el) return;
      const act = el.dataset.qr;
      if (act === 'switch-profile') {
        activeKey = el.dataset.key || activeKey;
        renderQuickRate();
      } else if (act === 'toggle-fav') {
        const live = recipes.find((x) => x.id === recipeId);
        if (!live) return;
        setRecipeFavoriteFor(live, !isRecipeFavoriteFor(live, activeKey), activeKey);
        saveRecipesLocal();
        renderActiveTab();
        renderQuickRate();
      } else if (act === 'clear-rating') {
        persistRating(0);
      }
    };
  };

  renderQuickRate();
}

// =========================================================================
// FORMULARIO CREAR / EDITAR RECETA (CON FOTO COMPRIMIDA + ENLACES)
// =========================================================================
function parseQuickPasteRecipeText(rawText) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let mode = 'auto'; // 'auto' | 'ing' | 'steps'
  let detectedName = '';
  const ingLines = [];
  const stepLines = [];

  const isIngHeader = /^(?:[\p{Emoji}\s•\-*]*)?(?:ingredientes|necesitas|para la masa|para el relleno|para la salsa)\s*:?$/iu;
  const isStepHeader = /^(?:[\p{Emoji}\s•\-*]*)?(?:preparaci[oó]n|pasos|elaboraci[oó]n|instrucciones|c[oó]mo hacerlo|modo de preparaci[oó]n|receta)\s*:?$/iu;
  const looksLikeQty = /^(?:[•\-*✓✅▫▪–—]\s*)?(?:\d+(?:[.,\/]\d+)?|un[ao]?|medi[oa]|pizca|chorrito)\b/i;
  const looksLikeNumberedStep = /^(?:paso\s*)?\d+\s*[.)\-:]\s+/i;

  lines.forEach((raw, idx) => {
    if (isIngHeader.test(raw)) { mode = 'ing'; return; }
    if (isStepHeader.test(raw)) { mode = 'steps'; return; }

    // Primera línea corta sin cantidad ni número de paso suele ser el título
    if (idx === 0 && mode === 'auto' && raw.length <= 58 && !looksLikeQty.test(raw) && !looksLikeNumberedStep.test(raw) && !raw.endsWith('.')) {
      detectedName = raw.replace(/^[•\-*#\s]+/, '').trim();
      return;
    }

    if (mode === 'ing') {
      const clean = raw.replace(/^[•\-*✓✅▫▪–—]\s*/, '').trim();
      if (clean) ingLines.push(clean);
    } else if (mode === 'steps') {
      const clean = raw.replace(/^(?:paso\s*)?\d+\s*[.)\-:]\s*/i, '').replace(/^[•\-*–—]\s*/, '').trim();
      if (clean) stepLines.push(clean);
    } else {
      if (looksLikeNumberedStep.test(raw) || raw.length >= 68) {
        stepLines.push(raw.replace(/^(?:paso\s*)?\d+\s*[.)\-:]\s*/i, '').replace(/^[•\-*–—]\s*/, '').trim());
      } else if (looksLikeQty.test(raw) || raw.startsWith('-') || raw.startsWith('•') || raw.startsWith('*')) {
        ingLines.push(raw.replace(/^[•\-*✓✅▫▪–—]\s*/, '').trim());
      } else {
        stepLines.push(raw);
      }
    }
  });

  return {
    name: detectedName,
    ingredientsText: ingLines.join('\n'),
    stepsText: stepLines.join('\n'),
    ingCount: ingLines.length,
    stepCount: stepLines.length,
  };
}

function openRecipeFormModal(existingRecipe = null) {
  const isEdit = Boolean(existingRecipe);
  let chosenColor = isEdit
    ? (PALETTE_CHOICES.find((p) => p.color === existingRecipe.color) || { color: existingRecipe.color || '#C2412D', color2: existingRecipe.color2 || '#7F2316', label: 'Actual' })
    : PALETTE_CHOICES[0];
  let chosenIcon = isEdit ? (existingRecipe.icon || 'pan') : 'pan';

  let currentName = isEdit ? (existingRecipe.name || '') : '';
  let currentTagline = isEdit ? (existingRecipe.tagline || '') : '';
  let currentCategory = isEdit ? (existingRecipe.category || 'Comidas') : 'Cenas';
  let currentDifficulty = isEdit ? (existingRecipe.difficulty || 'Fácil') : 'Fácil';
  let currentMethods = isEdit && Array.isArray(existingRecipe.methods) && existingRecipe.methods.length > 0
    ? [...existingRecipe.methods]
    : ['Air fryer'];
  let currentPrep = isEdit ? String(existingRecipe.prepMin ?? 10) : '10';
  let currentCook = isEdit ? String(existingRecipe.cookMin ?? 15) : '15';
  let currentServings = isEdit ? String(existingRecipe.servings ?? 2) : '2';
  let currentIngText = isEdit ? serializeIngredientsText(existingRecipe.ingredients) : '';
  let currentStepsText = isEdit && Array.isArray(existingRecipe.steps) ? existingRecipe.steps.join('\n') : '';
  let currentNotes = isEdit ? (existingRecipe.notes || '') : '';
  let currentLinks = isEdit && Array.isArray(existingRecipe.links)
    ? JSON.parse(JSON.stringify(existingRecipe.links))
    : [];
  let currentPhoto = isEdit && existingRecipe.coverPhoto
    ? JSON.parse(JSON.stringify(existingRecipe.coverPhoto))
    : null;
  let pendingNewPhotoData = null; // { dataUrl, bytes, width, height, mimeType }
  let photoUrlInputVal = currentPhoto && currentPhoto.type === 'url' ? (currentPhoto.url || '') : '';
  let linkUrlDraft = '';
  let linkLabelDraft = '';
  let quickPasteOpen = false;
  let quickPasteDraft = '';

  const syncDom = () => {
    const valOf = (id) => document.getElementById(id)?.value;
    if (valOf('rf-name') !== undefined) currentName = valOf('rf-name');
    if (valOf('rf-tagline') !== undefined) currentTagline = valOf('rf-tagline');
    if (valOf('rf-prep') !== undefined) currentPrep = valOf('rf-prep');
    if (valOf('rf-cook') !== undefined) currentCook = valOf('rf-cook');
    if (valOf('rf-servings') !== undefined) currentServings = valOf('rf-servings');
    if (valOf('rf-ingredients') !== undefined) currentIngText = valOf('rf-ingredients');
    if (valOf('rf-steps') !== undefined) currentStepsText = valOf('rf-steps');
    if (valOf('rf-notes') !== undefined) currentNotes = valOf('rf-notes');
    if (valOf('rf-photo-url') !== undefined) photoUrlInputVal = valOf('rf-photo-url');
    if (valOf('rf-link-url') !== undefined) linkUrlDraft = valOf('rf-link-url');
    if (valOf('rf-link-label') !== undefined) linkLabelDraft = valOf('rf-link-label');
    if (valOf('rf-quick-paste') !== undefined) quickPasteDraft = valOf('rf-quick-paste');
  };

  const renderForm = () => {
    const previewSrc = pendingNewPhotoData?.dataUrl || getImmediatePhotoSrc(currentPhoto);
    const hasAnyPreview = Boolean(previewSrc || hasPhotoRef(currentPhoto));

    const bodyHtml = `
      <div class="space-y-4">
        <!-- Pegado rápido (TikTok / Web / WhatsApp) -->
        <div class="p-3 rounded-2xl bg-amber-50/75 dark:bg-amber-500/10 border border-amber-400/35 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <div class="text-xs font-extrabold text-amber-950 dark:text-amber-200">📋 Pegado rápido (TikTok, Web, WhatsApp)</div>
            <button type="button" data-rf="toggle-quick-paste"
              class="btn-tap px-2.5 py-1 rounded-xl bg-white dark:bg-surfaceDark border border-amber-400/35 text-[11px] font-extrabold text-amber-900 dark:text-amber-200">
              ${quickPasteOpen ? 'Ocultar' : 'Pegar texto'}
            </button>
          </div>
          ${quickPasteOpen ? `
            <div class="space-y-2 anim-in">
              <textarea id="rf-quick-paste" rows="5" maxlength="5000" placeholder="Pega aquí la receta copiada (ej. Ingredientes: ... Preparación: ...) y la separaré sola."
                class="w-full input-pro rounded-xl p-2.5 text-xs leading-relaxed text-ink dark:text-white outline-none resize-none">${esc(quickPasteDraft)}</textarea>
              <button type="button" data-rf="apply-quick-paste"
                class="btn-tap w-full py-2 px-3 rounded-xl bg-pine dark:bg-terracotta text-white text-xs font-extrabold">
                Separar ingredientes y pasos
              </button>
            </div>
          ` : ''}
        </div>

        <!-- Foto de portada -->
        <div class="space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-bold text-ink dark:text-white">Foto de portada (opcional)</span>
            ${hasAnyPreview ? `<button type="button" data-rf="remove-photo" class="btn-tap text-[11px] font-bold text-coralBrand">Quitar foto</button>` : ''}
          </div>

          ${hasAnyPreview ? `
            <div class="photo-preview-frame">
              ${pendingNewPhotoData?.dataUrl
                ? `<img src="${esc(pendingNewPhotoData.dataUrl)}" alt="Vista previa" />`
                : `<img ${renderPhotoImgAttrs(currentPhoto, '')} alt="Vista previa" />`}
              <label class="btn-tap absolute right-2 top-2 px-2.5 py-1 rounded-xl bg-black/55 border border-white/20 text-white text-[11px] font-bold cursor-pointer backdrop-blur-xs">
                Cambiar foto
                <input id="rf-photo-file" type="file" accept="image/*" class="hidden" />
              </label>
            </div>
          ` : `
            <label class="photo-dropzone p-4 flex flex-col items-center justify-center gap-1.5 cursor-pointer text-center">
              <svg class="w-6 h-6 text-terracotta" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="12" cy="12" r="3.2"/><path d="M8.5 5 10 3h4l1.5 2"/></svg>
              <span class="text-xs font-extrabold text-ink dark:text-white">Subir foto desde galería o cámara</span>
              <span class="text-[10.5px] text-inkMuted dark:text-white/55">Se comprime automáticamente (~45 KB) para ahorrar espacio</span>
              <input id="rf-photo-file" type="file" accept="image/*" class="hidden" />
            </label>
          `}

          <div class="flex items-center gap-1.5">
            <input id="rf-photo-url" type="url" value="${esc(photoUrlInputVal)}" placeholder="O pega la URL directa de una foto (https://...)"
              class="flex-1 h-9 input-pro rounded-xl px-3 text-xs text-ink dark:text-white outline-none" />
            <button type="button" data-rf="apply-photo-url"
              class="btn-tap h-9 px-3 rounded-xl bg-white dark:bg-surfaceDarkAlt border border-[#DFD8CB] dark:border-white/15 text-xs font-bold text-ink dark:text-white shrink-0">
              Usar URL
            </button>
          </div>
        </div>

        <!-- Nombre y subtítulo -->
        <div class="space-y-2.5">
          <div>
            <label for="rf-name" class="block text-xs font-bold mb-1.5">Nombre de la receta</label>
            <input id="rf-name" type="text" maxlength="60" value="${esc(currentName)}" placeholder="Ej. Salmón glaseado con miel y soja..."
              class="w-full h-10 input-pro rounded-xl px-3 text-sm font-semibold text-ink dark:text-white outline-none" />
          </div>
          <div>
            <label for="rf-tagline" class="block text-xs font-bold mb-1.5">Descripción corta (opcional)</label>
            <input id="rf-tagline" type="text" maxlength="70" value="${esc(currentTagline)}" placeholder="Ej. Crujiente por fuera, lista en 20 min"
              class="w-full h-9 input-pro rounded-xl px-3 text-xs text-ink dark:text-white outline-none" />
          </div>
        </div>

        <!-- Categoría -->
        <div>
          <div class="text-xs font-bold mb-1.5">Categoría</div>
          <div class="flex flex-wrap gap-1.5">
            ${RECIPE_CATEGORIES.map((cat) => `
              <button type="button" data-rf="pick-cat" data-val="${esc(cat)}"
                class="btn-tap px-3 py-1.5 rounded-xl text-xs font-bold border ${
                  currentCategory === cat
                    ? 'bg-pine dark:bg-terracotta text-white border-transparent shadow-xs'
                    : 'bg-white dark:bg-surfaceDarkAlt text-ink dark:text-white/80 border-[#DFD8CB] dark:border-white/15'
                }">${esc(cat)}</button>
            `).join('')}
          </div>
        </div>

        <!-- Métodos de cocción (multi-selección) -->
        <div>
          <div class="text-xs font-bold mb-1.5">Método de cocción</div>
          <div class="flex flex-wrap gap-1.5">
            ${COOK_METHODS.map((m) => {
              const on = currentMethods.includes(m);
              return `
                <button type="button" data-rf="toggle-method" data-val="${esc(m)}"
                  class="btn-tap px-2.5 py-1.5 rounded-xl text-xs font-bold border ${
                    on
                      ? 'bg-terracotta text-white border-transparent shadow-xs'
                      : 'bg-white dark:bg-surfaceDarkAlt text-inkMuted dark:text-white/70 border-[#DFD8CB] dark:border-white/15'
                  }">${on ? '✓ ' : ''}${esc(m)}</button>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Dificultad + Tiempos + Raciones -->
        <div class="space-y-2.5">
          <div>
            <div class="text-xs font-bold mb-1.5">Dificultad</div>
            <div class="seg-control seg-grid grid-cols-3 bg-white dark:bg-surfaceDarkAlt border border-[#DFD8CB] dark:border-white/15" data-seg-id="rf-diff">
              <span class="seg-thumb seg-thumb-pine"></span>
              ${DIFFICULTY_LEVELS.map((d) => `
                <button type="button" data-rf="pick-diff" data-val="${esc(d)}" data-seg-active="${currentDifficulty === d ? 'true' : 'false'}"
                  class="seg-btn btn-tap py-2 rounded-lg text-xs font-extrabold ${currentDifficulty === d ? 'text-white' : 'text-inkMuted dark:text-white/65'}">${esc(d)}</button>
              `).join('')}
            </div>
          </div>

          <div class="grid grid-cols-3 gap-2">
            <div>
              <label for="rf-prep" class="block text-[11px] font-bold mb-1">Prep. (min)</label>
              <input id="rf-prep" type="number" inputmode="numeric" min="0" max="480" value="${esc(currentPrep)}"
                class="w-full h-10 input-pro rounded-xl px-3 text-xs font-bold tabular-nums text-ink dark:text-white outline-none" />
            </div>
            <div>
              <label for="rf-cook" class="block text-[11px] font-bold mb-1">Cocción (min)</label>
              <input id="rf-cook" type="number" inputmode="numeric" min="0" max="600" value="${esc(currentCook)}"
                class="w-full h-10 input-pro rounded-xl px-3 text-xs font-bold tabular-nums text-ink dark:text-white outline-none" />
            </div>
            <div>
              <label for="rf-servings" class="block text-[11px] font-bold mb-1">Raciones</label>
              <input id="rf-servings" type="number" inputmode="numeric" min="1" max="24" value="${esc(currentServings)}"
                class="w-full h-10 input-pro rounded-xl px-3 text-xs font-bold tabular-nums text-ink dark:text-white outline-none" />
            </div>
          </div>
        </div>

        <!-- Ingredientes -->
        <div>
          <label for="rf-ingredients" class="block text-xs font-bold mb-1">Ingredientes (uno por línea)</label>
          <p class="text-[10.5px] text-inkMuted dark:text-white/50 mb-1.5">Pon la cantidad al inicio (ej. <code class="font-mono">250 g pasta</code>) para que el escalador la recalcule sola.</p>
          <textarea id="rf-ingredients" rows="5" maxlength="3000" placeholder="350 g pechuga de pollo&#10;1 cda aceite de oliva&#10;1 cdta pimentón&#10;Sal y pimienta al gusto"
            class="w-full input-pro rounded-2xl p-3 text-xs leading-relaxed text-ink dark:text-white outline-none resize-none">${esc(currentIngText)}</textarea>
        </div>

        <!-- Pasos -->
        <div>
          <label for="rf-steps" class="block text-xs font-bold mb-1.5">Pasos de preparación (uno por línea)</label>
          <textarea id="rf-steps" rows="5" maxlength="4000" placeholder="Corta el pollo en dados y mezcla con las especias.&#10;Cocina en air fryer 15 min a 195 °C."
            class="w-full input-pro rounded-2xl p-3 text-xs leading-relaxed text-ink dark:text-white outline-none resize-none">${esc(currentStepsText)}</textarea>
        </div>

        <!-- Trucos / Notas -->
        <div>
          <label for="rf-notes" class="block text-xs font-bold mb-1.5">Trucos o notas (opcional)</label>
          <textarea id="rf-notes" rows="2" maxlength="1000" placeholder="Temperatura ideal, sustituciones, cómo conservarla..."
            class="w-full input-pro rounded-2xl p-3 text-xs leading-relaxed text-ink dark:text-white outline-none resize-none">${esc(currentNotes)}</textarea>
        </div>

        <!-- Enlaces (TikTok, YouTube, Instagram, Web) -->
        <div class="p-3.5 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-[#E7E0D4] dark:border-white/10 space-y-2.5">
          <div class="text-xs font-extrabold text-ink dark:text-white">Enlaces de referencia (TikTok, YouTube, Web)</div>
          ${currentLinks.length > 0 ? `
            <div class="flex flex-wrap gap-1.5">
              ${currentLinks.map((lk, idx) => renderRecipeLinkChipHtml(lk, { removable: true, removeAttr: `data-rf="remove-link" data-idx="${idx}"` })).join('')}
            </div>
          ` : ''}
          <div class="space-y-1.5">
            <input id="rf-link-url" type="url" value="${esc(linkUrlDraft)}" placeholder="Pega enlace de TikTok, YouTube, Instagram o blog..."
              class="w-full h-9 input-pro rounded-xl px-3 text-xs text-ink dark:text-white outline-none" />
            <div class="flex items-center gap-1.5">
              <input id="rf-link-label" type="text" maxlength="36" value="${esc(linkLabelDraft)}" placeholder="Etiqueta opcional (ej. Vídeo original)"
                class="flex-1 h-9 input-pro rounded-xl px-3 text-xs text-ink dark:text-white outline-none" />
              <button type="button" data-rf="add-link"
                class="btn-tap h-9 px-3 rounded-xl bg-pine dark:bg-terracotta text-white text-xs font-extrabold shrink-0">
                + Enlace
              </button>
            </div>
          </div>
        </div>

        <!-- Color e Icono (respaldo y color en gráficas) -->
        <div class="space-y-3 pt-1">
          <div>
            <div class="text-xs font-bold mb-1.5">Color de tarjeta y gráficas</div>
            <div class="flex flex-wrap gap-2">
              ${PALETTE_CHOICES.map((p, idx) => `
                <button type="button" data-rf="pick-color" data-idx="${idx}"
                  class="btn-tap w-8 h-8 rounded-full border-2 ${chosenColor.color === p.color ? 'border-ink dark:border-white scale-110' : 'border-transparent'}"
                  style="background:${p.color};" aria-label="${p.label}"></button>
              `).join('')}
            </div>
          </div>
          <div>
            <div class="text-xs font-bold mb-1.5">Icono de cocina</div>
            <div class="grid grid-cols-5 gap-1.5">
              ${ICON_CHOICES.map((ic) => `
                <button type="button" data-rf="pick-icon" data-val="${ic}"
                  class="btn-tap h-10 rounded-xl border flex items-center justify-center ${
                    chosenIcon === ic ? 'bg-pine dark:bg-terracotta text-white border-transparent' : 'bg-white dark:bg-surfaceDarkAlt text-ink dark:text-white border-[#DFD8CB] dark:border-white/12'
                  }">
                  ${recipeIconSvg(ic, 'w-5 h-5')}
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    openModal({
      title: isEdit ? 'Editar receta' : 'Nueva receta',
      subtitle: 'Guarda ingredientes, pasos, foto y enlaces en tu recetario',
      bodyHtml,
      actions: [
        { label: 'Cancelar' },
        {
          label: isEdit ? 'Guardar cambios' : 'Guardar receta',
          className: 'btn-tap px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-terracotta text-white',
          keepOpen: true,
          onClick: async () => {
            syncDom();
            const name = currentName.trim();
            if (!name) { showToast('Escribe el nombre de la receta', 'danger'); return; }

            // Si escribió un enlace y olvidó pulsar "+ Enlace", lo incorporamos automáticamente
            if (linkUrlDraft.trim()) {
              const autoLk = parseRecipeLink(linkUrlDraft, linkLabelDraft);
              if (autoLk) {
                currentLinks.push(autoLk);
                linkUrlDraft = '';
                linkLabelDraft = '';
              }
            }

            const prepMin = Math.max(0, Math.min(480, Number(currentPrep) || 0));
            const cookMin = Math.max(0, Math.min(600, Number(currentCook) || 0));
            const defaultDuration = (prepMin + cookMin) > 0 ? (prepMin + cookMin) : 25;
            const servings = Math.max(1, Math.min(24, Number(currentServings) || 2));
            const ingredients = parseIngredientsText(currentIngText);
            const steps = String(currentStepsText || '').split('\n').map((s) => s.trim().replace(/^\d+[.)]\s*/, '')).filter(Boolean);
            const methods = currentMethods.length > 0 ? [...currentMethods] : ['Sartén'];

            const recipeId = isEdit
              ? existingRecipe.id
              : (name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'receta') + '_' + Date.now().toString(36).slice(-4);

            let finalPhoto = currentPhoto ? JSON.parse(JSON.stringify(currentPhoto)) : null;
            if (pendingNewPhotoData && pendingNewPhotoData.dataUrl) {
              const photoKey = `rec_${recipeId}_${Date.now().toString(36)}`;
              await saveLocalPhoto(photoKey, pendingNewPhotoData.dataUrl, pendingNewPhotoData);
              finalPhoto = { type: 'local_idb', localKey: photoKey, url: '' };
              queuePhotoUpload(photoKey, 'recipe', recipeId);
            }

            if (isEdit) {
              const target = recipes.find((x) => x.id === existingRecipe.id);
              if (target) {
                target.name = name;
                target.tagline = currentTagline.trim();
                target.category = currentCategory;
                target.methods = methods;
                target.difficulty = currentDifficulty;
                target.prepMin = prepMin;
                target.cookMin = cookMin;
                target.defaultDuration = defaultDuration;
                target.servings = servings;
                target.ingredients = ingredients;
                target.steps = steps;
                target.notes = currentNotes.trim();
                target.links = currentLinks;
                target.coverPhoto = finalPhoto;
                target.color = chosenColor.color;
                target.color2 = chosenColor.color2;
                target.icon = chosenIcon;
                target.metaUpdatedAt = Date.now();
              }
              if (draft.recipeId === existingRecipe.id) {
                draft.duration = defaultDuration;
                saveDraftLocal();
              }
              saveRecipesLocal();
              closeModal();
              renderActiveTab();
              showToast(`${name} actualizada`, 'success');
            } else {
              const newRec = {
                id: recipeId,
                name,
                tagline: currentTagline.trim(),
                category: currentCategory,
                methods,
                difficulty: currentDifficulty,
                prepMin,
                cookMin,
                defaultDuration,
                servings,
                ingredients,
                steps,
                notes: currentNotes.trim(),
                links: currentLinks,
                coverPhoto: finalPhoto,
                color: chosenColor.color,
                color2: chosenColor.color2,
                icon: chosenIcon,
                ratingsByProfile: {},
                favoritesByProfile: {},
                metaUpdatedAt: Date.now(),
              };
              recipes.unshift(newRec);
              deletedRecipeIds = deletedRecipeIds.filter((id) => id !== newRec.id);
              saveRecipesLocal();
              saveDeletedRecipesLocal();
              draft.recipeId = newRec.id;
              draft.duration = defaultDuration;
              saveDraftLocal();
              closeModal();
              renderActiveTab();
              showToast(`${name} añadida al recetario`, 'success');
            }

            if (pendingNewPhotoData && syncState.connected && typeof syncFromSheets === 'function') {
              syncFromSheets({ silent: true });
            }
          },
        },
      ],
    });

    const bodyEl = document.getElementById('modal-body');
    const fileInp = document.getElementById('rf-photo-file');
    if (fileInp) {
      fileInp.addEventListener('change', async (ev) => {
        const file = ev.target.files?.[0];
        if (!file) return;
        syncDom();
        try {
          const compressed = await compressImageFile(file);
          pendingNewPhotoData = compressed;
          currentPhoto = { type: 'local_idb', localKey: '', url: '' };
          photoUrlInputVal = '';
          renderForm();
          showToast(`Foto lista (${Math.round(compressed.bytes / 1024)} KB)`, 'success');
        } catch (err) {
          showToast(err.message || 'No se pudo procesar la foto', 'danger');
        }
      });
    }

    bodyEl.onclick = (e) => {
      const btn = e.target.closest('[data-rf]');
      if (!btn) return;
      syncDom();
      const act = btn.dataset.rf;
      if (act === 'toggle-quick-paste') {
        quickPasteOpen = !quickPasteOpen;
        renderForm();
      } else if (act === 'apply-quick-paste') {
        const raw = (quickPasteDraft || '').trim();
        if (!raw) { showToast('Pega primero el texto de la receta', 'danger'); return; }
        const parsed = parseQuickPasteRecipeText(raw);
        if (parsed.name && !currentName.trim()) currentName = parsed.name;
        if (parsed.ingredientsText) currentIngText = parsed.ingredientsText;
        if (parsed.stepsText) currentStepsText = parsed.stepsText;
        quickPasteOpen = false;
        quickPasteDraft = '';
        renderForm();
        showToast(`Separados ${parsed.ingCount} ing. y ${parsed.stepCount} pasos`, 'success');
      } else if (act === 'remove-photo') {
        pendingNewPhotoData = null;
        currentPhoto = null;
        photoUrlInputVal = '';
        renderForm();
      } else if (act === 'apply-photo-url') {
        const u = photoUrlInputVal.trim();
        if (!isValidPhotoUrl(u)) {
          showToast('Introduce una URL válida (https://...)', 'danger');
          return;
        }
        pendingNewPhotoData = null;
        currentPhoto = { type: 'url', url: u, localKey: '' };
        renderForm();
        showToast('URL de foto aplicada', 'success');
      } else if (act === 'pick-cat') {
        currentCategory = btn.dataset.val || 'Comidas';
        renderForm();
      } else if (act === 'toggle-method') {
        const m = btn.dataset.val;
        if (currentMethods.includes(m)) {
          if (currentMethods.length > 1) currentMethods = currentMethods.filter((x) => x !== m);
        } else {
          currentMethods.push(m);
        }
        renderForm();
      } else if (act === 'pick-diff') {
        currentDifficulty = btn.dataset.val || 'Fácil';
        renderForm();
      } else if (act === 'add-link') {
        const parsed = parseRecipeLink(linkUrlDraft, linkLabelDraft);
        if (!parsed) {
          showToast('Pega un enlace válido primero', 'danger');
          return;
        }
        currentLinks.push(parsed);
        linkUrlDraft = '';
        linkLabelDraft = '';
        renderForm();
      } else if (act === 'remove-link') {
        currentLinks.splice(Number(btn.dataset.idx), 1);
        renderForm();
      } else if (act === 'pick-color') {
        chosenColor = PALETTE_CHOICES[Number(btn.dataset.idx)] || PALETTE_CHOICES[0];
        renderForm();
      } else if (act === 'pick-icon') {
        chosenIcon = btn.dataset.val || 'pan';
        renderForm();
      }
    };
  };

  renderForm();
}

function confirmDeleteRecipe(recipeId) {
  if (recipes.length <= 1) {
    showToast('Debes mantener al menos una receta en el recetario', 'neutral');
    return;
  }
  const r = getRecipeById(recipeId);
  const count = cookHistory.filter((l) => l.recipeId === recipeId).length;
  const note = count > 0
    ? `Tus <strong>${count} ${count === 1 ? 'cocinado registrado' : 'cocinados registrados'}</strong> en el Diario se conservarán.`
    : 'Aún no tienes cocinados registrados con esta receta.';

  openModal({
    title: `¿Eliminar "${r.name}"?`,
    bodyHtml: `<p class="text-xs sm:text-sm text-inkMuted dark:text-white/75 leading-relaxed">Se quitará del Recetario. ${note}</p>`,
    actions: [
      { label: 'Cancelar' },
      {
        label: 'Sí, eliminar',
        className: 'btn-tap px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-coralBrand text-white',
        onClick: () => {
          recipes = recipes.filter((x) => x.id !== recipeId);
          if (!deletedRecipeIds.includes(recipeId)) deletedRecipeIds.push(recipeId);
          saveRecipesLocal();
          saveDeletedRecipesLocal();
          if (draft.recipeId === recipeId && recipes.length > 0) {
            draft = createEmptyCookDraft(recipes[0].id);
            saveDraftLocal();
          }
          renderActiveTab();
          showToast(`${r.name} eliminada`, 'neutral');
        },
      },
    ],
  });
}

function restoreDefaultRecipes() {
  let restored = 0;
  DEFAULT_RECIPES.forEach((def) => {
    if (!recipes.some((r) => r.id === def.id)) {
      recipes.push(JSON.parse(JSON.stringify(def)));
      restored += 1;
    }
  });
  deletedRecipeIds = [];
  saveRecipesLocal();
  saveDeletedRecipesLocal();
  renderActiveTab();
  showToast(restored > 0 ? `${restored} ${restored === 1 ? 'receta restaurada' : 'recetas restauradas'}` : 'Recetario al día', 'success');
}
