// =========================================================================
// RECETARIO v1.1 — Módulo Principal (Navegación, Eventos, Gestos, Lazy y Arranque)
// =========================================================================

// =========================================================================
// 1. NAVEGACIÓN ENTRE PESTAÑAS (ARRANQUE EN RECETARIO)
// =========================================================================
const tabScrollTops = { recipes: 0, cook: 0, diary: 0, stats: 0 };
let hasInitializedTabs = false;

function updateHeaderSubtitleForTab(tabName) {
  const subEl = document.getElementById('header-subtitle');
  if (!subEl) return;
  const subMap = {
    recipes: `${recipes.length} ${recipes.length === 1 ? 'receta guardada' : 'recetas guardadas'}`,
    cook: draft.editingLogId ? 'Editando cocinado' : 'Nuevo cocinado',
    diary: `${cookHistory.length} ${cookHistory.length === 1 ? 'plato registrado' : 'platos registrados'}`,
    stats: 'Estadísticas de cocina',
  };
  subEl.textContent = subMap[tabName] || 'Cuaderno de Cocina';
}

function switchTab(tabName, { resetScroll = false } = {}) {
  const scroller = document.getElementById('main-scroll');
  const sections = ['recipes', 'cook', 'diary', 'stats'];
  if (!sections.includes(tabName)) tabName = 'recipes';

  // Tocar la pestaña ya activa sube suavemente al principio (comportamiento iOS nativo)
  if (hasInitializedTabs && tabName === uiState.activeTab && !resetScroll) {
    if (scroller) scroller.scrollTo({ top: 0, behavior: 'smooth' });
    tabScrollTops[tabName] = 0;
    return;
  }

  if (hasInitializedTabs && scroller) {
    tabScrollTops[uiState.activeTab] = scroller.scrollTop;
  }

  const prevIdx = sections.indexOf(uiState.activeTab);
  const nextIdx = sections.indexOf(tabName);
  const animClass = !hasInitializedTabs || prevIdx === nextIdx
    ? 'view-fade'
    : (nextIdx > prevIdx ? 'tab-slide-right' : 'tab-slide-left');

  uiState.activeTab = tabName;
  hasInitializedTabs = true;

  sections.forEach((s) => {
    const secEl = document.getElementById(`view-${s}`);
    if (!secEl) return;
    const isTarget = s === tabName;
    secEl.classList.toggle('hidden', !isTarget);
    if (isTarget) {
      secEl.classList.remove('view-fade', 'tab-slide-right', 'tab-slide-left');
      void secEl.offsetWidth;
      secEl.classList.add(animClass);
    }
  });

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    const active = btn.dataset.nav === tabName;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-current', active ? 'page' : 'false');
  });

  updateHeaderSubtitleForTab(tabName);

  if (tabName === 'cook') syncDraftDateToToday();
  if (tabName === 'recipes') {
    uiState.shelfProfileKey = SHELF_HOME_KEY;
    uiState.recipesLimit = 24;
  }
  if (tabName === 'stats') {
    const today = todayISO();
    uiState.heatmapSelectedDate = today;
    uiState.heatmapMonthKey = today.slice(0, 7);
  }
  if (tabName !== 'stats') destroyActiveCharts();
  renderActiveTab();

  if (scroller) {
    const targetY = resetScroll ? 0 : (tabScrollTops[tabName] || 0);
    if (resetScroll) tabScrollTops[tabName] = 0;
    requestAnimationFrame(() => { scroller.scrollTop = targetY; });
  }

  if (tabName === 'recipes' || tabName === 'diary' || tabName === 'stats') {
    if (typeof triggerBackgroundSync === 'function') triggerBackgroundSync(20000);
  }
}

function renderActiveTab() {
  updateHeaderSubtitleForTab(uiState.activeTab);
  if (uiState.activeTab === 'recipes') {
    if (typeof renderRecipesTab === 'function') renderRecipesTab();
  } else if (uiState.activeTab === 'cook') {
    if (typeof renderCookTab === 'function') renderCookTab();
  } else if (uiState.activeTab === 'diary') {
    if (typeof renderDiaryTab === 'function') renderDiaryTab();
  } else if (uiState.activeTab === 'stats') {
    ensureStatsAndRun('renderStatsTab');
  }
}

// =========================================================================
// 2. GESTOS NATIVOS (SWIPE-TO-DISMISS EN MODALES + PULL-TO-REFRESH)
// =========================================================================
function bindModalSwipeToDismiss() {
  const backdrop = document.getElementById('modal-backdrop');
  const card = document.getElementById('modal-card');
  const modalBody = document.getElementById('modal-body');
  if (!backdrop || !card || !modalBody) return;

  let startY = 0;
  let startX = 0;
  let startTime = 0;
  let currentDy = 0;
  let dragging = false;
  let eligible = false;

  card.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    if (backdrop.classList.contains('hidden')) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (e.target.closest && e.target.closest('[data-star-scrubber]')) return;
    const inBody = modalBody.contains(e.target);
    if (inBody && modalBody.scrollTop > 2) return;
    startY = e.touches[0].clientY;
    startX = e.touches[0].clientX;
    startTime = Date.now();
    currentDy = 0;
    dragging = false;
    eligible = true;
  }, { passive: true });

  card.addEventListener('touchmove', (e) => {
    if (!eligible || e.touches.length !== 1) return;
    const dy = e.touches[0].clientY - startY;
    const dx = Math.abs(e.touches[0].clientX - startX);
    if (!dragging) {
      if (dy < 8 || dx > dy) {
        if (dy < -8 || dx > 14) eligible = false;
        return;
      }
      if (modalBody.contains(e.target) && modalBody.scrollTop > 2) {
        eligible = false;
        return;
      }
      dragging = true;
      card.classList.remove('is-snapping');
      card.classList.add('is-dragging');
    }
    if (dy > 0) {
      currentDy = dy;
      card.style.transform = `translate3d(0, ${dy}px, 0)`;
      const fade = Math.max(0.12, 0.55 * (1 - Math.min(1, dy / 340)));
      backdrop.style.backgroundColor = `rgba(0, 0, 0, ${fade.toFixed(3)})`;
    }
  }, { passive: true });

  const finishDrag = () => {
    if (!dragging) { eligible = false; return; }
    const dt = Math.max(1, Date.now() - startTime);
    const velocity = currentDy / dt;
    dragging = false;
    eligible = false;
    card.classList.remove('is-dragging');
    card.classList.add('is-snapping');

    if (currentDy > 95 || (currentDy > 42 && velocity > 0.45)) {
      card.style.transform = 'translate3d(0, 100%, 0)';
      backdrop.style.backgroundColor = 'rgba(0, 0, 0, 0)';
      setTimeout(() => closeModal(), 200);
    } else {
      card.style.transform = 'translate3d(0, 0, 0)';
      backdrop.style.backgroundColor = '';
      setTimeout(() => {
        card.classList.remove('is-snapping');
        card.style.transform = '';
      }, 280);
    }
  };
  card.addEventListener('touchend', finishDrag, { passive: true });
  card.addEventListener('touchcancel', finishDrag, { passive: true });
}

function bindPullToRefresh() {
  const scroller = document.getElementById('main-scroll');
  const appBg = document.getElementById('app-bg');
  if (!scroller || !appBg) return;

  const pill = document.createElement('div');
  pill.id = 'ptr-pill';
  pill.className = 'ptr-pill';
  pill.setAttribute('aria-hidden', 'true');
  pill.innerHTML = `
    <svg id="ptr-icon" class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>
    </svg>
    <span id="ptr-text">Desliza para sincronizar</span>
  `;
  appBg.appendChild(pill);

  const iconEl = pill.querySelector('#ptr-icon');
  const textEl = pill.querySelector('#ptr-text');
  const THRESHOLD = 56;
  let startY = 0;
  let startX = 0;
  let pulling = false;
  let eligible = false;
  let pullDist = 0;
  let readyTriggered = false;
  let refreshing = false;

  const resetPill = () => {
    pill.classList.remove('is-dragging', 'is-ready', 'is-refreshing');
    pill.style.opacity = '';
    pill.style.transform = '';
    if (iconEl) {
      iconEl.classList.remove('spin-fast');
      iconEl.style.transform = '';
    }
    pulling = false;
    eligible = false;
    pullDist = 0;
    readyTriggered = false;
  };

  scroller.addEventListener('touchstart', (e) => {
    if (refreshing || e.touches.length !== 1) return;
    const backdrop = document.getElementById('modal-backdrop');
    if (backdrop && !backdrop.classList.contains('hidden')) return;
    if (scroller.scrollTop > 1) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (e.target.closest('.scroll-strip, .scroll-strip-cards, .overflow-x-auto')) return;
    startY = e.touches[0].clientY;
    startX = e.touches[0].clientX;
    eligible = true;
    pulling = false;
    pullDist = 0;
    readyTriggered = false;
  }, { passive: true });

  scroller.addEventListener('touchmove', (e) => {
    if (!eligible || refreshing || e.touches.length !== 1) return;
    if (scroller.scrollTop > 1) { eligible = false; return; }
    const dy = e.touches[0].clientY - startY;
    const dx = Math.abs(e.touches[0].clientX - startX);
    if (!pulling) {
      if (dy < 10) {
        if (dy < -8 || dx > 16) eligible = false;
        return;
      }
      if (dx > dy * 0.72) { eligible = false; return; }
      pulling = true;
      pill.classList.add('is-dragging');
    }
    pullDist = Math.min(84, Math.max(0, dy * 0.46));
    const ratio = Math.min(1, pullDist / THRESHOLD);
    pill.style.opacity = String(Math.min(1, ratio * 1.15).toFixed(3));
    pill.style.transform = `translate3d(-50%, ${Math.round(-18 + pullDist * 0.44)}px, 0) scale(${(0.92 + ratio * 0.08).toFixed(3)})`;
    if (iconEl) iconEl.style.transform = `rotate(${Math.round(ratio * 220)}deg)`;

    const isReady = pullDist >= THRESHOLD;
    pill.classList.toggle('is-ready', isReady);
    const hasSheets = typeof getSavedSheetsUrl === 'function' && Boolean(getSavedSheetsUrl());
    if (textEl) {
      textEl.textContent = isReady
        ? (hasSheets ? 'Suelta para sincronizar' : 'Suelta para refrescar')
        : (hasSheets ? 'Desliza para sincronizar' : 'Desliza para refrescar');
    }
    if (isReady && !readyTriggered) {
      readyTriggered = true;
      try { if (navigator.vibrate) navigator.vibrate(12); } catch (err) {}
    } else if (!isReady) {
      readyTriggered = false;
    }
  }, { passive: true });

  const finishPull = async () => {
    if (!pulling) { eligible = false; return; }
    if (pullDist < THRESHOLD) { resetPill(); return; }

    refreshing = true;
    pulling = false;
    eligible = false;
    pill.classList.remove('is-dragging', 'is-ready');
    pill.classList.add('is-refreshing');
    pill.style.opacity = '';
    pill.style.transform = '';
    if (iconEl) {
      iconEl.style.transform = '';
      iconEl.classList.add('spin-fast');
    }
    const hasSheets = typeof getSavedSheetsUrl === 'function' && Boolean(getSavedSheetsUrl());
    if (textEl) textEl.textContent = hasSheets ? 'Sincronizando…' : 'Actualizando…';

    try {
      if (hasSheets && typeof syncFromSheets === 'function') {
        await Promise.allSettled([
          syncFromSheets({ silent: false }),
          typeof checkSwUpdateThrottled === 'function' ? checkSwUpdateThrottled(true) : Promise.resolve(),
        ]);
      } else {
        renderActiveTab();
        showToast('Vista actualizada (modo local)', 'neutral');
        await new Promise((r) => setTimeout(r, 360));
      }
    } finally {
      refreshing = false;
      resetPill();
    }
  };

  scroller.addEventListener('touchend', finishPull, { passive: true });
  scroller.addEventListener('touchcancel', () => { if (!refreshing) resetPill(); }, { passive: true });
}

// =========================================================================
// 3. ENLACE DE EVENTOS GLOBALES
// =========================================================================
function bindGlobalEvents() {
  document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
    const isDark = document.documentElement.classList.contains('dark');
    applyTheme(isDark ? 'light' : 'dark');
  });

  document.getElementById('btn-sync-settings')?.addEventListener('click', () => {
    if (typeof openSyncSettingsModal === 'function') openSyncSettingsModal();
  });

  document.getElementById('modal-close-x')?.addEventListener('click', closeModal);
  document.getElementById('modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'modal-backdrop') closeModal();
  });

  bindModalSwipeToDismiss();
  bindPullToRefresh();

  let segResizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(segResizeTimer);
    segResizeTimer = setTimeout(() => requestAnimationFrame(syncSegmentedControls), 140);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const backdrop = document.getElementById('modal-backdrop');
      if (backdrop && !backdrop.classList.contains('hidden')) closeModal();
    }
  });

  const handleAppResume = () => {
    if (syncDraftDateToToday() && uiState.activeTab === 'cook' && typeof renderCookTab === 'function') {
      renderCookTab();
    }
    ensureTimerTick();
    if (typeof triggerBackgroundSync === 'function') triggerBackgroundSync(15000);
    if (typeof checkSwUpdateThrottled === 'function') checkSwUpdateThrottled(false);
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') handleAppResume();
  });
  window.addEventListener('pageshow', handleAppResume);
  window.addEventListener('focus', () => {
    if (syncDraftDateToToday() && uiState.activeTab === 'cook' && typeof renderCookTab === 'function') {
      renderCookTab();
    }
    ensureTimerTick();
    if (typeof triggerBackgroundSync === 'function') triggerBackgroundSync(20000);
  });
  window.addEventListener('online', () => {
    if (typeof getSavedSheetsUrl === 'function' && getSavedSheetsUrl() && typeof syncFromSheets === 'function') {
      syncFromSheets({ silent: getPendingSyncCount() === 0 && !syncState.catalogDirty });
    }
    if (typeof checkSwUpdateThrottled === 'function') checkSwUpdateThrottled(false);
  });

  document.body.addEventListener('click', (e) => {
    const navBtn = e.target.closest('[data-nav]');
    if (navBtn) {
      switchTab(navBtn.dataset.nav);
      return;
    }

    const el = e.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action;

    switch (action) {
      // -------- RECETARIO --------
      case 'set-shelf-profile': {
        setActiveShelfProfile(el.dataset.key || SHELF_HOME_KEY);
        renderRecipesTab();
        break;
      }
      case 'open-profiles': {
        openProfilesModal();
        break;
      }
      case 'toggle-method-filter': {
        recipeMethodFilterOpen = !recipeMethodFilterOpen;
        renderRecipesTab();
        break;
      }
      case 'set-recipes-method': {
        uiState.recipesMethod = el.dataset.val || 'all';
        uiState.recipesLimit = 24;
        renderRecipesTab();
        break;
      }
      case 'set-recipes-difficulty': {
        uiState.recipesDifficulty = el.dataset.val || 'all';
        uiState.recipesLimit = 24;
        renderRecipesTab();
        break;
      }
      case 'toggle-recipes-quick': {
        uiState.recipesQuickOnly = !uiState.recipesQuickOnly;
        uiState.recipesLimit = 24;
        renderRecipesTab();
        break;
      }
      case 'set-recipes-category': {
        uiState.recipesCategory = el.dataset.val || 'all';
        uiState.recipesLimit = 24;
        renderRecipesTab();
        break;
      }
      case 'set-recipes-sort': {
        uiState.recipesSort = el.dataset.val || 'default';
        uiState.recipesLimit = 24;
        renderRecipesTab();
        break;
      }
      case 'load-more-recipes': {
        uiState.recipesLimit = (Number(uiState.recipesLimit) || 24) + 24;
        updateRecipesGridOnly();
        break;
      }
      case 'reset-recipes-filters': {
        uiState.recipesSearch = '';
        uiState.recipesCategory = 'all';
        uiState.recipesMethod = 'all';
        uiState.recipesDifficulty = 'all';
        uiState.recipesQuickOnly = false;
        uiState.recipesSort = 'default';
        uiState.recipesLimit = 24;
        recipeMethodFilterOpen = false;
        renderRecipesTab();
        break;
      }
      case 'open-add-recipe': {
        openRecipeFormModal(null);
        break;
      }
      case 'open-edit-recipe': {
        const r = recipes.find((x) => x.id === el.dataset.recipeId);
        if (r) openRecipeFormModal(r);
        break;
      }
      case 'confirm-delete-recipe': {
        confirmDeleteRecipe(el.dataset.recipeId);
        break;
      }
      case 'restore-default-recipes': {
        restoreDefaultRecipes();
        break;
      }
      case 'open-recipe-sheet': {
        openRecipeSheetModal(el.dataset.recipeId);
        break;
      }
      case 'open-quick-rate': {
        openQuickRateModal(el.dataset.recipeId);
        break;
      }
      case 'open-ratings-overview': {
        openRatingsOverviewModal(el.dataset.scope || 'all');
        break;
      }
      case 'toggle-favorite-recipe': {
        toggleFavoriteRecipe(el.dataset.recipeId);
        break;
      }
      case 'quick-cook-recipe': {
        const r = getRecipeById(el.dataset.recipeId);
        if (typeof pendingDraftPhotoData !== 'undefined') pendingDraftPhotoData = null;
        draft = createEmptyCookDraft(r.id);
        uiState.cookRecipeSearch = '';
        uiState.cookSearchOpen = false;
        saveDraftLocal();
        switchTab('cook', { resetScroll: true });
        setTimeout(() => {
          const activePill = document.querySelector('[data-active-recipe-pill="true"]');
          if (activePill) activePill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }, 60);
        break;
      }

      // -------- COCINAR --------
      case 'open-cook-recipe-picker': {
        if (typeof openCookRecipePickerModal === 'function') openCookRecipePickerModal();
        break;
      }
      case 'select-cook-recipe': {
        const r = getRecipeById(el.dataset.recipeId);
        if (draft.recipeId !== r.id) {
          draft.recipeId = r.id;
          draft.duration = getRecipeTotalMin(r);
          draft.servingsMade = Number(r.servings) || 2;
          draft.methodUsed = Array.isArray(r.methods) && r.methods.length > 0 ? r.methods[0] : 'Air fryer';
          draft.batchRating = 0;
          draft.syncRecipeRating = getRecipeRatingFor(r, getActiveShelfProfile().key) === 0;
        }
        uiState.cookRecipeSearch = '';
        uiState.cookSearchOpen = false;
        saveDraftLocal();
        renderCookTab();
        setTimeout(() => {
          const activePill = document.querySelector('[data-active-recipe-pill="true"]');
          if (activePill) activePill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }, 30);
        break;
      }
      case 'toggle-cook-search': {
        uiState.cookSearchOpen = !uiState.cookSearchOpen;
        if (!uiState.cookSearchOpen) uiState.cookRecipeSearch = '';
        renderCookTab();
        if (uiState.cookSearchOpen) {
          document.getElementById('cook-recipe-search-input')?.focus();
        }
        break;
      }
      case 'set-cook-recipe-mode': {
        uiState.cookRecipeMode = el.dataset.val || 'recent';
        renderCookTab();
        break;
      }
      case 'set-cook-method': {
        draft.methodUsed = el.dataset.val || 'Sartén';
        saveDraftLocal();
        renderCookTab();
        break;
      }
      case 'set-cook-servings': {
        draft.servingsMade = Math.max(1, Math.min(24, Number(el.dataset.val) || 2));
        saveDraftLocal();
        renderCookTab();
        break;
      }
      case 'step-cook-servings': {
        draft.servingsMade = Math.max(1, Math.min(24, (Number(draft.servingsMade) || 2) + (Number(el.dataset.delta) || 1)));
        saveDraftLocal();
        renderCookTab();
        break;
      }
      case 'toggle-cook-diner': {
        const nm = (el.dataset.name || '').trim();
        if (!nm) break;
        if (!Array.isArray(draft.diners)) draft.diners = [];
        const existsIdx = draft.diners.findIndex((d) => normName(d) === normName(nm));
        if (existsIdx >= 0) {
          if (draft.diners.length > 1) draft.diners.splice(existsIdx, 1);
        } else {
          draft.diners.push(nm);
        }
        saveDraftLocal();
        renderCookTab();
        break;
      }
      case 'toggle-cook-add-diner': {
        if (typeof cookAddDinerOpen !== 'undefined') cookAddDinerOpen = !cookAddDinerOpen;
        renderCookTab();
        if (cookAddDinerOpen) document.getElementById('cook-add-diner-input')?.focus();
        break;
      }
      case 'toggle-cook-batch-rate': {
        if (typeof cookBatchRateOpen !== 'undefined') cookBatchRateOpen = !cookBatchRateOpen;
        renderCookTab();
        break;
      }
      case 'add-cook-diner': {
        addDinerFromInput();
        if (typeof cookAddDinerOpen !== 'undefined') cookAddDinerOpen = false;
        break;
      }
      case 'reset-cook-date': {
        syncDraftDateToToday({ force: true });
        renderCookTab();
        break;
      }
      case 'set-cook-duration': {
        draft.duration = Number(el.dataset.val) || 20;
        saveDraftLocal();
        renderCookTab();
        break;
      }
      case 'toggle-timer-panel': {
        uiState.timerOpen = !uiState.timerOpen;
        renderCookTab();
        break;
      }
      case 'focus-timer': {
        uiState.timerOpen = true;
        switchTab('cook', { resetScroll: true });
        break;
      }
      case 'timer-toggle': {
        toggleCookTimer();
        break;
      }
      case 'timer-reset': {
        resetCookTimer();
        break;
      }
      case 'timer-apply': {
        applyCookTimerToDuration();
        break;
      }
      case 'clear-cook-batch-rating': {
        draft.batchRating = 0;
        if (typeof cookBatchRateOpen !== 'undefined') cookBatchRateOpen = false;
        saveDraftLocal();
        renderCookTab();
        break;
      }
      case 'remove-cook-photo': {
        if (typeof pendingDraftPhotoData !== 'undefined') pendingDraftPhotoData = null;
        draft.batchPhoto = null;
        saveDraftLocal();
        renderCookTab();
        break;
      }
      case 'clear-cook-draft': {
        const keepRec = draft.recipeId;
        if (typeof pendingDraftPhotoData !== 'undefined') pendingDraftPhotoData = null;
        draft = createEmptyCookDraft(keepRec);
        saveDraftLocal();
        renderCookTab();
        showToast('Formulario limpiado', 'neutral');
        break;
      }
      case 'cancel-edit-cook': {
        cancelEditingCookLog();
        break;
      }
      case 'save-cook-log': {
        saveDraftCookLog();
        break;
      }

      // -------- DIARIO --------
      case 'set-diary-profile': {
        uiState.diaryProfileKey = normName(el.dataset.key) || SHELF_HOME_KEY;
        uiState.diaryFilterRecipe = 'all';
        uiState.diaryLimit = 30;
        renderDiaryTab();
        break;
      }
      case 'filter-diary-recipe': {
        uiState.diaryFilterRecipe = el.dataset.val || 'all';
        uiState.diaryLimit = 30;
        updateDiaryDynamicRegion();
        break;
      }
      case 'set-diary-group-mode': {
        uiState.diaryGroupMode = el.dataset.val === 'flat' ? 'flat' : 'sessions';
        updateDiaryDynamicRegion();
        break;
      }
      case 'toggle-diary-day-collapse': {
        const dtIso = el.dataset.date || '';
        if (dtIso) {
          if (!uiState.collapsedSessionDates) uiState.collapsedSessionDates = {};
          uiState.collapsedSessionDates[dtIso] = !uiState.collapsedSessionDates[dtIso];
          updateDiaryDynamicRegion();
        }
        break;
      }
      case 'load-more-diary': {
        uiState.diaryLimit = (Number(uiState.diaryLimit) || 30) + 30;
        updateDiaryDynamicRegion();
        break;
      }
      case 'edit-cook-log': {
        startEditingCookLog(el.dataset.id);
        break;
      }
      case 'repeat-cook-log': {
        repeatCookLog(el.dataset.id);
        break;
      }
      case 'delete-cook-log': {
        confirmDeleteCookLog(el.dataset.id);
        break;
      }

      // -------- STATS (LAZY) --------
      case 'filter-stats-recipe': {
        uiState.statsFilterRecipe = el.dataset.val || 'all';
        ensureStatsAndRun('renderStatsTab');
        break;
      }
      case 'filter-stats-profile': {
        uiState.statsFilterProfile = el.dataset.val || 'all';
        ensureStatsAndRun('renderStatsTab');
        break;
      }
      case 'set-stats-donut-mode': {
        uiState.statsDonutMode = el.dataset.val === 'hours' ? 'hours' : 'cooks';
        ensureStatsAndRun('renderStatsTab');
        break;
      }
      case 'step-stats-hero': {
        ensureStatsAndRun('stepStatsHeroDeck', Number(el.dataset.delta) || 1);
        break;
      }
      case 'jump-stats-hero': {
        ensureStatsAndRun('jumpStatsHeroDeck', Number(el.dataset.idx) || 0);
        break;
      }
      case 'step-heatmap-month': {
        const targetMonth = el.dataset.val || '';
        uiState.heatmapMonthKey = targetMonth;
        uiState.heatmapSelectedDate = targetMonth === todayISO().slice(0, 7) ? todayISO() : '';
        ensureStatsAndRun('updateStatsHeatmapPartial');
        break;
      }
      case 'reset-heatmap-today': {
        const today = todayISO();
        uiState.heatmapMonthKey = today.slice(0, 7);
        uiState.heatmapSelectedDate = today;
        ensureStatsAndRun('updateStatsHeatmapPartial');
        break;
      }
      case 'select-heatmap-day': {
        ensureStatsAndRun('selectHeatmapDayPartial', el.dataset.iso || '');
        break;
      }
      case 'set-dusty-tab': {
        uiState.dustyTab = el.dataset.val === 'unplayed' ? 'unplayed' : 'dusty';
        uiState.dustyExpanded = false;
        ensureStatsAndRun('updateStatsDustyPartial');
        break;
      }
      case 'toggle-dusty-expand': {
        uiState.dustyExpanded = !uiState.dustyExpanded;
        ensureStatsAndRun('updateStatsDustyPartial');
        break;
      }
      case 'open-chef-ranks': {
        const profKey = normName(uiState.statsFilterProfile);
        const scoped = (!profKey || profKey === 'all')
          ? cookHistory
          : cookHistory.filter((l) => (l.diners || []).some((d) => normName(d) === profKey));
        const lbl = (!profKey || profKey === 'all') ? 'Todo el recetario' : getUserProfile(profKey).name;
        openChefRanksModal(scoped, lbl);
        break;
      }

      // -------- UTILIDADES, PNG, SYNC Y VARIOS --------
      case 'open-kitchen-tools': {
        ensureKitchenToolsAndRun('openKitchenToolsModal', null);
        break;
      }
      case 'open-kitchen-tools-tab': {
        ensureKitchenToolsAndRun('openKitchenToolsModal', el.dataset.tab || 'picker');
        break;
      }
      case 'share-cook-png': {
        ensureShareAndRun('openShareCookPngModal', el.dataset.id);
        break;
      }
      case 'share-recipe-png': {
        ensureShareAndRun('openShareRecipePngModal', el.dataset.recipeId);
        break;
      }
      case 'open-recap-png': {
        ensureShareAndRun('openRecapPngModal');
        break;
      }
      case 'refresh-sheets': {
        if (typeof syncFromSheets === 'function') syncFromSheets({ silent: false });
        break;
      }
      case 'open-patch-notes': {
        if (typeof openPatchNotesModal === 'function') openPatchNotesModal();
        break;
      }
      case 'toast-info': {
        if (el.dataset.msg) showToast(el.dataset.msg, 'neutral');
        break;
      }
    }
  });
}

// =========================================================================
// 4. PUENTES DE CARGA DIFERIDA (STATS, UTILIDADES DE COCINA Y PNG)
// =========================================================================
function ensureStatsAndRun(fnName, ...args) {
  if (typeof window[fnName] === 'function') {
    window[fnName](...args);
    return;
  }
  const container = document.getElementById('view-stats');
  if (fnName === 'renderStatsTab' && container && !container.innerHTML.trim()) {
    container.innerHTML = `
      <div class="card-pro rounded-[26px] p-10 text-center space-y-2.5 anim-in">
        <div class="w-10 h-10 mx-auto rounded-2xl bg-terracotta/12 text-terracotta flex items-center justify-center">
          <svg class="w-5 h-5 spin-fast" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10" stroke-opacity="0.22"/><path d="M12 2a10 10 0 0 1 10 10"/></svg>
        </div>
        <div class="text-xs font-bold text-inkMuted dark:text-white/60">Cargando estadísticas de cocina...</div>
      </div>
    `;
  }
  window.ensureLazyModule('views-stats')
    .then(() => {
      if (typeof window[fnName] === 'function') {
        if (fnName === 'renderStatsTab' && uiState.activeTab !== 'stats') return;
        window[fnName](...args);
      }
    })
    .catch(() => showToast('Módulo Stats pendiente de subir (Fase 8)', 'neutral'));
}

function ensureKitchenToolsAndRun(fnName, ...args) {
  if (typeof window[fnName] === 'function') {
    window[fnName](...args);
    return;
  }
  showToast('Cargando utilidades de cocina...', 'neutral');
  window.ensureLazyModule('kitchen-tools')
    .then(() => {
      if (typeof window[fnName] === 'function') window[fnName](...args);
    })
    .catch(() => showToast('Módulo Utilidades pendiente de subir (Fase 9)', 'neutral'));
}

function ensureShareAndRun(fnName, ...args) {
  if (typeof window[fnName] === 'function') {
    window[fnName](...args);
    return;
  }
  showToast('Preparando tarjeta PNG...', 'neutral');
  window.ensureLazyModule('share')
    .then(() => {
      if (typeof window[fnName] === 'function') window[fnName](...args);
    })
    .catch(() => showToast('Módulo Tarjetas PNG pendiente de subir (Fase 9)', 'neutral'));
}

// =========================================================================
// 5. ARRANQUE DE RECETARIO
// =========================================================================
window.bootRecetarioApp = function bootRecetarioApp() {
  const start = () => {
    syncIosStandaloneViewport();
    window.addEventListener('resize', syncIosStandaloneViewport, { passive: true });
    window.addEventListener('orientationchange', () => setTimeout(syncIosStandaloneViewport, 120), { passive: true });
    window.addEventListener('pageshow', syncIosStandaloneViewport, { passive: true });

    initTheme();
    if (typeof renderAppVersionBadge === 'function') renderAppVersionBadge();
    setupPwaAssets();
    if (typeof registerOfflineServiceWorker === 'function') registerOfflineServiceWorker();

    loadLocalData();
    bindGlobalEvents();
    if (typeof renderSyncBadge === 'function') renderSyncBadge();
    if (typeof updateNavBadge === 'function') updateNavBadge();
    ensureTimerTick();

    // Arranca directamente en Recetario
    switchTab('recipes');

    // Precarga fotos de IndexedDB en memoria para hidratación instantánea
    if (typeof preloadAllLocalPhotos === 'function') {
      preloadAllLocalPhotos().then(() => {
        if (typeof hydratePhotoElements === 'function') hydratePhotoElements(document);
      });
    }

    // Sincronización silenciosa inicial si hay URL de Sheets guardada
    const initialUrl = typeof getSavedSheetsUrl === 'function' ? getSavedSheetsUrl() : '';
    if (initialUrl && typeof syncFromSheets === 'function') {
      syncState.apiUrl = initialUrl;
      syncState.pin = typeof getSavedPin === 'function' ? getSavedPin() : '';
      syncFromSheets({ silent: true });
    }

    // Precarga en segundo plano del módulo Stats
    const preloadStats = () => {
      if (typeof window.ensureLazyModule === 'function') {
        window.ensureLazyModule('views-stats').catch(() => {});
      }
    };
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(preloadStats, { timeout: 1800 });
    } else {
      setTimeout(preloadStats, 900);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
};
