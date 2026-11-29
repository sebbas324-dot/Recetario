// =========================================================================
// RECETARIO v1.0 — Módulo Diario (Historial de Cocinados por Días y Lista)
// =========================================================================

function buildDiaryDayGroups(list) {
  const groups = [];
  (list || []).forEach((log) => {
    const iso = normalizeDateToISO(log.date, log.createdAtMs);
    const prev = groups[groups.length - 1];
    if (prev && prev.dateIso === iso) {
      prev.logs.push(log);
    } else {
      groups.push({ dateIso: iso, logs: [log] });
    }
  });
  return groups;
}

function renderDiaryLogCardHtml(log, { nestedInGroup = false, hideDate = false } = {}) {
  const r = getRecipeById(log.recipeId);
  const outerCls = nestedInGroup
    ? 'session-match-item overflow-hidden'
    : 'card-pro rounded-[22px] overflow-hidden anim-in';
  const hasBatchPhoto = hasPhotoRef(log.batchPhoto);
  const hasRecipePhoto = hasPhotoRef(r.coverPhoto);
  const thumbRef = hasBatchPhoto ? log.batchPhoto : (hasRecipePhoto ? r.coverPhoto : null);

  return `
    <article class="${outerCls}">
      <div class="flex">
        <div class="w-1.5 shrink-0" style="background: linear-gradient(180deg, ${r.color || '#C2412D'}, ${r.color2 || r.color || '#7F2316'});"></div>
        <div class="flex-1 p-3.5 sm:p-4 min-w-0">
          <!-- Cabecera -->
          <div class="flex items-start gap-3 min-w-0">
            ${thumbRef
              ? `<img ${renderPhotoImgAttrs(thumbRef, 'recipe-thumb-sm')} alt="${esc(log.recipeName)}" />`
              : `<div class="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 border" style="background:${r.color}14; border-color:${r.color}28; color:${r.color};">${recipeIconSvg(r.icon, 'w-5 h-5')}</div>`}
            <div class="flex-1 min-w-0">
              <div class="flex items-start justify-between gap-2">
                <button type="button" data-action="open-recipe-sheet" data-recipe-id="${esc(log.recipeId)}" class="text-left min-w-0">
                  <h3 class="font-display text-[15px] font-extrabold text-ink dark:text-white leading-tight hover:text-terracotta transition-colors">${esc(log.recipeName)}</h3>
                </button>
                <div class="flex items-center gap-1 shrink-0">
                  ${log.batchRating > 0 ? `<span class="px-2 py-0.5 rounded-lg bg-amber-500/14 border border-amber-500/20 text-amber-800 dark:text-amber-300 text-[11px] font-extrabold tabular-nums">★ ${formatStarRating(log.batchRating)}</span>` : ''}
                  ${log.pendingSync ? `<span class="px-1.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-[9.5px] font-extrabold uppercase tracking-wider">Pendiente</span>` : ''}
                </div>
              </div>

              <div class="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-inkMuted dark:text-white/60">
                ${!hideDate
                  ? `<span class="font-semibold tabular-nums whitespace-nowrap">${esc(formatDisplayDate(log.date, log.createdAtMs))}${log.duration ? ` · ${log.duration} min` : ''}</span>`
                  : (log.duration ? `<span class="font-semibold tabular-nums whitespace-nowrap">${log.duration} min</span>` : '')}
                ${log.servingsMade ? `<span class="method-tag tabular-nums">${log.servingsMade} rac.</span>` : ''}
                ${log.methodUsed ? `<span class="method-tag">${esc(log.methodUsed)}</span>` : ''}
              </div>
            </div>
          </div>

          ${hasBatchPhoto ? `
            <div class="mt-3 photo-preview-frame" style="height: 10rem;">
              <img ${renderPhotoImgAttrs(log.batchPhoto, '')} alt="Plato: ${esc(log.recipeName)}" />
            </div>
          ` : ''}

          <!-- Comensales -->
          ${Array.isArray(log.diners) && log.diners.length > 0 ? `
            <div class="mt-3 pt-2.5 border-t border-black/[0.05] dark:border-white/[0.06] flex flex-wrap gap-1.5">
              ${log.diners.map((d) => `
                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs bg-canvas/75 dark:bg-surfaceDarkAlt border border-black/[0.06] dark:border-white/[0.08] text-ink dark:text-white/85 font-semibold">
                  <span class="w-2 h-2 rounded-full shrink-0" style="background:${getProfileColor(d)};"></span>
                  <span>${esc(d)}</span>
                </span>
              `).join('')}
            </div>
          ` : ''}

          ${log.tweaks ? `
            <p class="mt-2.5 text-xs text-inkMuted dark:text-white/65 italic bg-canvas/60 dark:bg-surfaceDarkAlt/60 rounded-xl px-3 py-2 border-l-2 border-terracotta/45">
              ${esc(log.tweaks)}
            </p>
          ` : ''}

          <!-- Barra de 4 acciones -->
          <div class="mt-2.5 pt-2 border-t border-black/[0.05] dark:border-white/[0.06] grid grid-cols-4 gap-1">
            <button type="button" data-action="share-cook-png" data-id="${esc(log.id)}"
              class="btn-tap history-action-btn is-blue" title="Exportar tarjeta PNG">
              <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>
              <span>PNG</span>
            </button>
            <button type="button" data-action="edit-cook-log" data-id="${esc(log.id)}"
              class="btn-tap history-action-btn is-amber" title="Editar cocinado">
              <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
              <span>Editar</span>
            </button>
            <button type="button" data-action="repeat-cook-log" data-id="${esc(log.id)}"
              class="btn-tap history-action-btn is-emerald" title="Volver a cocinar">
              <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
              <span>Repetir</span>
            </button>
            <button type="button" data-action="delete-cook-log" data-id="${esc(log.id)}"
              class="btn-tap history-action-btn is-danger" title="Eliminar cocinado">
              <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
              <span>Borrar</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  `;
}

function buildDiaryDynamicHtml() {
  const rawProfKey = normName(uiState.diaryProfileKey);
  const isAllProf = !rawProfKey || rawProfKey === SHELF_HOME_KEY;
  const activeProfKey = isAllProf ? null : rawProfKey;
  const isGroupedMode = uiState.diaryGroupMode !== 'flat';

  const baseLogs = activeProfKey
    ? cookHistory.filter((l) => (l.diners || []).some((d) => normName(d) === activeProfKey))
    : cookHistory;

  const usedRecipeIds = [...new Set(baseLogs.map((l) => l.recipeId))];
  if (uiState.diaryFilterRecipe !== 'all' && !usedRecipeIds.includes(uiState.diaryFilterRecipe)) {
    uiState.diaryFilterRecipe = 'all';
  }

  const q = (uiState.diarySearch || '').trim().toLowerCase();
  const filtered = baseLogs.filter((l) => {
    if (uiState.diaryFilterRecipe !== 'all' && l.recipeId !== uiState.diaryFilterRecipe) return false;
    if (q) {
      const blob = `${l.recipeName} ${l.category || ''} ${l.methodUsed || ''} ${l.tweaks || ''} ${(l.diners || []).join(' ')}`.toLowerCase();
      if (!blob.includes(q)) return false;
    }
    return true;
  });

  const limit = Math.max(30, Number(uiState.diaryLimit) || 30);
  const visibleSlice = filtered.slice(0, limit);
  const remaining = Math.max(0, filtered.length - visibleSlice.length);

  const allGroups = buildDiaryDayGroups(filtered);
  const hasMultiDay = allGroups.some((g) => g.logs.length >= 2);
  const visibleGroups = buildDiaryDayGroups(visibleSlice);

  const filterChips = usedRecipeIds.length > 0 ? `
    <div class="scroll-strip no-scrollbar">
      <button type="button" data-action="filter-diary-recipe" data-val="all"
        class="btn-tap shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border ${uiState.diaryFilterRecipe === 'all' ? 'bg-pine dark:bg-terracotta text-white border-transparent shadow-xs' : 'pill-chip text-ink dark:text-white/80'}">
        Todos (${baseLogs.length})
      </button>
      ${usedRecipeIds.map((rid) => {
        const r = getRecipeById(rid);
        const active = uiState.diaryFilterRecipe === rid;
        return `
          <button type="button" data-action="filter-diary-recipe" data-val="${esc(rid)}"
            class="btn-tap shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border flex items-center gap-1.5 ${active ? 'text-white border-transparent shadow-xs' : 'pill-chip text-ink dark:text-white/80'}"
            style="${active ? `background:${r.color};` : ''}">
            <span class="w-2 h-2 rounded-full" style="background:${active ? '#fff' : r.color}"></span>
            <span>${esc(getCompactRecipeName(r))}</span>
          </button>
        `;
      }).join('')}
    </div>
  ` : '';

  const toolbarHtml = hasMultiDay ? `
    <div class="flex items-center justify-between gap-2 px-0.5">
      <span class="text-[11px] font-bold text-inkMuted dark:text-white/55 tabular-nums">
        ${filtered.length} ${filtered.length === 1 ? 'cocinado' : 'cocinados'}
      </span>
      <div class="seg-control bg-white dark:bg-surfaceDarkAlt border border-[#E2DACE] dark:border-white/12 shrink-0" data-seg-id="diary-group-mode">
        <span class="seg-thumb seg-thumb-pine"></span>
        <button type="button" data-action="set-diary-group-mode" data-val="sessions" data-seg-active="${isGroupedMode ? 'true' : 'false'}"
          class="seg-btn btn-tap px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold ${isGroupedMode ? 'text-white' : 'text-inkMuted dark:text-white/65'}">
          Días
        </button>
        <button type="button" data-action="set-diary-group-mode" data-val="flat" data-seg-active="${!isGroupedMode ? 'true' : 'false'}"
          class="seg-btn btn-tap px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold ${!isGroupedMode ? 'text-white' : 'text-inkMuted dark:text-white/65'}">
          Lista
        </button>
      </div>
    </div>
  ` : '';

  const renderDayGroupHtml = (grp) => {
    const isCollapsed = Boolean(uiState.collapsedSessionDates?.[grp.dateIso]);
    const totalMins = grp.logs.reduce((s, l) => s + (Number(l.duration) || 0), 0);
    const durText = formatSessionDuration(totalMins);
    return `
      <section class="day-session-card anim-in">
        <button type="button" data-action="toggle-diary-day-collapse" data-date="${esc(grp.dateIso)}"
          class="day-session-hdr btn-tap ${isCollapsed ? 'is-collapsed' : ''}">
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-2 h-2 rounded-full bg-terracotta shrink-0"></span>
            <span class="font-display text-xs font-extrabold text-ink dark:text-white truncate">
              ${esc(formatSessionDateLabel(grp.dateIso))}
            </span>
            <span class="text-[11px] font-semibold text-inkMuted dark:text-white/55 tabular-nums shrink-0">
              · ${grp.logs.length} platos${durText ? ` · ${durText}` : ''}
            </span>
          </div>
          <svg class="w-3.5 h-3.5 text-inkMuted dark:text-white/50 shrink-0 transition-transform" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" style="transform: rotate(${isCollapsed ? '0deg' : '180deg'});">
            <path d="m6 9 6 6 6-6"/>
          </svg>
        </button>
        ${!isCollapsed ? `
          <div class="day-session-body space-y-2">
            ${grp.logs.map((l) => renderDiaryLogCardHtml(l, { nestedInGroup: true, hideDate: true })).join('')}
          </div>
        ` : ''}
      </section>
    `;
  };

  const cardsHtml = visibleSlice.length > 0
    ? (isGroupedMode
        ? visibleGroups.map((grp) => (grp.logs.length >= 2 ? renderDayGroupHtml(grp) : renderDiaryLogCardHtml(grp.logs[0]))).join('')
        : visibleSlice.map((l) => renderDiaryLogCardHtml(l)).join(''))
    : `
      <div class="card-pro rounded-[26px] border-dashed p-9 text-center anim-in">
        <div class="w-12 h-12 mx-auto rounded-2xl bg-canvas dark:bg-surfaceDarkAlt flex items-center justify-center text-inkMuted dark:text-white/50 mb-3">
          ${recipeIconSvg('pot', 'w-6 h-6')}
        </div>
        <h3 class="font-display text-base font-extrabold text-ink dark:text-white">
          ${cookHistory.length === 0 ? 'Tu Diario de cocina está vacío' : 'Ningún cocinado coincide con el filtro'}
        </h3>
        <p class="text-xs text-inkMuted dark:text-white/60 mt-1 max-w-xs mx-auto leading-relaxed">
          ${cookHistory.length === 0
            ? 'Cada vez que prepares una receta, regístrala en 10 segundos con su foto, ajustes y valoración.'
            : 'Prueba a cambiar el filtro o limpia el buscador.'}
        </p>
        ${cookHistory.length === 0 ? `<button type="button" data-nav="cook" class="btn-tap btn-primary-pro mt-4 px-4 py-2.5 rounded-xl text-white text-xs font-bold">Registrar primer cocinado</button>` : ''}
      </div>
    `;

  const loadMoreHtml = remaining > 0 ? `
    <div class="pt-1 text-center">
      <button type="button" data-action="load-more-diary"
        class="btn-tap w-full sm:w-auto px-5 py-2.5 rounded-2xl card-pro hover:border-terracotta/45 text-xs font-extrabold text-ink dark:text-white tabular-nums">
        Cargar más cocinados (${remaining} ${remaining === 1 ? 'restante' : 'restantes'})
      </button>
    </div>
  ` : '';

  return `
    ${filterChips}
    ${toolbarHtml}
    <div class="space-y-3 stagger-list">${cardsHtml}</div>
    ${loadMoreHtml}
  `;
}

function updateDiaryDynamicRegion() {
  const region = document.getElementById('diary-dynamic-region');
  if (!region) { renderDiaryTab(); return; }
  region.innerHTML = buildDiaryDynamicHtml();
  requestAnimationFrame(() => {
    syncSegmentedControls();
    if (typeof hydratePhotoElements === 'function') hydratePhotoElements(region);
  });
}

function renderDiaryTab() {
  const container = document.getElementById('view-diary');
  if (!container) return;

  const pendingCount = getPendingSyncCount();
  const hasSheetsUrl = Boolean(syncState.apiUrl || (typeof getSavedSheetsUrl === 'function' && getSavedSheetsUrl()));
  const syncBar = pendingCount > 0 && hasSheetsUrl
    ? `
      <div class="px-3.5 py-2.5 rounded-2xl bg-amber-500/14 border border-amber-500/35 flex items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200 font-semibold">
        <span class="flex items-center gap-2 min-w-0">
          <span class="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0"></span>
          <span class="truncate">${pendingCount} ${pendingCount === 1 ? 'cambio pendiente' : 'cambios pendientes'} de subir</span>
        </span>
        <button type="button" data-action="refresh-sheets" ${syncState.isLoading ? 'disabled' : ''}
          class="btn-tap shrink-0 px-2.5 py-1 rounded-xl bg-amber-600 text-white font-bold text-[11px] flex items-center gap-1 shadow-2xs">
          <svg class="w-3.5 h-3.5 ${syncState.isLoading ? 'spin-fast' : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>
          <span>${syncState.isLoading ? 'Subiendo' : 'Subir ahora'}</span>
        </button>
      </div>
    `
    : syncState.connected
      ? `
        <div class="px-3.5 py-2.5 rounded-2xl bg-emeraldBrand/10 border border-emeraldBrand/20 flex items-center justify-between gap-2 text-xs text-emeraldBrand dark:text-emerald-300 font-semibold">
          <span class="flex items-center gap-2">
            <span class="w-2 h-2 rounded-full bg-emeraldBrand shadow-[0_0_6px_rgba(63,107,67,0.7)]"></span>
            <span>Sincronizado con Sheets · ${cookHistory.length} ${cookHistory.length === 1 ? 'cocinado' : 'cocinados'}</span>
          </span>
          <button type="button" data-action="refresh-sheets" ${syncState.isLoading ? 'disabled' : ''}
            class="btn-tap px-2.5 py-1 rounded-xl bg-white dark:bg-surfaceDark border border-emeraldBrand/25 font-bold text-[11px] flex items-center gap-1 shadow-2xs">
            <svg class="w-3.5 h-3.5 ${syncState.isLoading ? 'spin-fast' : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>
            <span>${syncState.isLoading ? 'Cargando' : 'Recargar'}</span>
          </button>
        </div>
      `
      : '';

  const dinersList = cookHistory.length > 0 ? getAllDinersWithCounts() : [];
  const activeKey = normName(uiState.diaryProfileKey);
  if (activeKey && activeKey !== SHELF_HOME_KEY && !dinersList.some((d) => d.key === activeKey)) {
    uiState.diaryProfileKey = SHELF_HOME_KEY;
  }
  const isHome = !normName(uiState.diaryProfileKey) || normName(uiState.diaryProfileKey) === SHELF_HOME_KEY;

  const profileStripHtml = dinersList.length > 1 ? `
    <div class="scroll-strip no-scrollbar">
      <button type="button" data-action="set-diary-profile" data-key="${SHELF_HOME_KEY}"
        class="profile-chip is-icon-only btn-tap shrink-0 ${isHome ? 'is-active' : ''}"
        title="Todos los cocinados" aria-label="Todos los cocinados">
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.5"/></svg>
      </button>
      ${dinersList.map((d) => {
        const isAct = !isHome && d.key === normName(uiState.diaryProfileKey);
        return `
          <button type="button" data-action="set-diary-profile" data-key="${esc(d.key)}"
            class="profile-chip btn-tap shrink-0 ${isAct ? 'is-active' : ''}">
            ${renderProfileAvatarHtml(d.name, 'w-5 h-5 text-[9px] ring-1 ring-white/25')}
            <span>${esc(d.name)}</span>
            <span class="text-[10px] font-extrabold tabular-nums ${isAct ? 'text-amber-300' : 'text-inkMuted dark:text-white/55'}">${d.cooks}</span>
          </button>
        `;
      }).join('')}
    </div>
  ` : '';

  container.innerHTML = `
    ${syncBar}
    ${profileStripHtml}
    ${cookHistory.length > 0 ? `
      <div class="relative">
        <svg class="w-4 h-4 text-inkMuted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        <input id="diary-search-input" type="search" value="${esc(uiState.diarySearch)}" placeholder="Buscar por receta, método, comensal o ajuste..."
          class="w-full h-11 pl-10 pr-4 card-pro focus:border-terracotta rounded-2xl text-xs sm:text-sm text-ink dark:text-white outline-none" />
      </div>
    ` : ''}
    <div id="diary-dynamic-region" class="space-y-4">
      ${buildDiaryDynamicHtml()}
    </div>
  `;

  requestAnimationFrame(() => {
    syncSegmentedControls();
    if (typeof hydratePhotoElements === 'function') hydratePhotoElements(container);
  });

  const searchEl = document.getElementById('diary-search-input');
  if (searchEl) {
    searchEl.addEventListener('input', (e) => {
      uiState.diarySearch = e.target.value;
      uiState.diaryLimit = 30;
      updateDiaryDynamicRegion();
    });
  }
}

function confirmDeleteCookLog(logId) {
  const target = cookHistory.find((l) => l.id === logId);
  if (!target) return;

  openModal({
    title: '¿Eliminar este cocinado?',
    bodyHtml: '<p class="text-xs sm:text-sm text-inkMuted dark:text-white/70">Se borrará del Diario permanentemente (y de Google Sheets ahora o en cuanto vuelvas a tener conexión).</p>',
    actions: [
      { label: 'Cancelar' },
      {
        label: 'Sí, eliminar',
        className: 'btn-tap px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-coralBrand text-white',
        onClick: async () => {
          const needsRemote = target.source === 'sheets' || Boolean(target.pendingReplaceId);
          const remoteId = target.pendingReplaceId || logId;
          const hasSheetsUrl = Boolean(syncState.apiUrl || (typeof getSavedSheetsUrl === 'function' && getSavedSheetsUrl()));

          if (target.batchPhoto?.localKey) {
            deleteLocalPhoto(target.batchPhoto.localKey);
          }

          if (draft.editingLogId === logId) {
            pendingDraftPhotoData = null;
            draft = createEmptyCookDraft(draft.recipeId);
            saveDraftLocal();
          }

          try {
            if (needsRemote && syncState.connected && syncState.apiUrl && typeof fetchSheetsJson === 'function') {
              showToast('Eliminando de Sheets...', 'neutral');
              await fetchSheetsJson(syncState.apiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify({ action: 'delete', pin: syncState.pin || '', logId: remoteId }),
              });
            } else if (needsRemote && hasSheetsUrl) {
              if (!pendingDeletes.includes(remoteId)) {
                pendingDeletes.push(remoteId);
                savePendingDeletesLocal();
              }
            }
            cookHistory = cookHistory.filter((l) => l.id !== logId);
            saveHistoryLocal();
            rebuildFrequentDinersFromHistory();
            if (typeof renderSyncBadge === 'function') renderSyncBadge();
            if (typeof updateNavBadge === 'function') updateNavBadge();
            renderActiveTab();
            showToast(
              needsRemote && !syncState.connected && hasSheetsUrl
                ? 'Eliminado en local · pendiente en Sheets'
                : 'Cocinado eliminado',
              'neutral'
            );
          } catch (err) {
            console.error(err);
            if (needsRemote && !pendingDeletes.includes(remoteId)) {
              pendingDeletes.push(remoteId);
              savePendingDeletesLocal();
            }
            cookHistory = cookHistory.filter((l) => l.id !== logId);
            saveHistoryLocal();
            rebuildFrequentDinersFromHistory();
            if (typeof activateLocalMode === 'function') activateLocalMode('Sin conexión. Borrado en cola offline.');
            showToast('Eliminado localmente · pendiente en Sheets', 'neutral');
          }
        },
      },
    ],
  });
}
