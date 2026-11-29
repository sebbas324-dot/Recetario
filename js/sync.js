// =========================================================================
// RECETARIO v1.2 — Módulo Sync (Google Sheets, Google Drive Fotos, Cola Offline y PWA)
// =========================================================================

// =========================================================================
// 1. UTILIDADES DE CONEXIÓN A GOOGLE APPS SCRIPT
// =========================================================================
function normalizeExecUrl(url) {
  if (typeof url !== 'string') return '';
  let t = url.trim();
  if (!t) return '';
  t = t.replace(/\/macros\/u\/\d+\/s\//, '/macros/s/');
  const execIdx = t.indexOf('/exec');
  if (execIdx !== -1) {
    t = t.slice(0, execIdx + 5);
  }
  return t;
}

function isValidExecUrl(url) {
  const t = normalizeExecUrl(url);
  return t.startsWith('https://script.google.com/') && !t.includes('PEGA_AQUI') && t.endsWith('/exec');
}

function getSavedSheetsUrl() {
  try {
    const s = localStorage.getItem(KEYS.SHEETS_URL);
    if (isValidExecUrl(s)) return normalizeExecUrl(s);
  } catch (e) {}
  if (isValidExecUrl(GOOGLE_SHEETS_API_URL)) return normalizeExecUrl(GOOGLE_SHEETS_API_URL);
  return '';
}

function getSavedPin() {
  try { return (localStorage.getItem(KEYS.SHEETS_PIN) || '').trim(); } catch (e) { return ''; }
}

async function fetchSheetsJson(url, options = {}) {
  let res;
  try {
    res = await fetch(url, { redirect: 'follow', ...options });
  } catch (netErr) {
    const raw = String(netErr?.message || '');
    if (/load failed|failed to fetch|networkerror/i.test(raw)) {
      throw new Error('Google bloqueó la conexión (Load failed). En Apps Script ve a Gestionar implementaciones → Editar y verifica "Ejecutar como: Yo" y "Quién tiene acceso: Cualquier usuario".');
    }
    throw netErr;
  }
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    throw new Error('Google no devolvió JSON. Verifica que el Web App esté publicado para "Cualquier usuario".');
  }
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Error HTTP ${res.status}`);
  }
  return data;
}

function parseSheetCookLogs(rows) {
  const map = new Map();
  (rows || []).forEach((row) => {
    const id = String(row.logId || '').trim();
    if (!id) return;

    let batchPhoto = null;
    if (row.fotoJson) {
      try {
        const parsedPh = JSON.parse(row.fotoJson);
        if (parsedPh && typeof parsedPh === 'object' && hasPhotoRef(parsedPh)) {
          batchPhoto = parsedPh;
        }
      } catch (e) {
        if (isValidPhotoUrl(row.fotoJson)) {
          batchPhoto = { type: 'url', url: String(row.fotoJson).trim(), localKey: '' };
        }
      }
    }

    const diners = String(row.comensales || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const log = {
      id,
      source: 'sheets',
      date: normalizeDateToISO(row.fecha, Number(row.createdAtMs) || null),
      createdAtMs: Number(row.createdAtMs) || Date.now(),
      recipeId: String(row.recetaId || 'custom'),
      recipeName: String(row.receta || 'Receta'),
      category: String(row.categoria || 'Comidas'),
      duration: Number(row.duracionMin) || 0,
      servingsMade: Math.max(1, Number(row.raciones) || 2),
      methodUsed: String(row.metodo || 'Sartén'),
      diners: diners.length > 0 ? diners : [DEFAULT_OWNER_NAME],
      batchRating: normalizeStarRating(row.notaTanda),
      tweaks: String(row.ajustes || ''),
      batchPhoto,
    };

    // Conserva la clave local de caché si ya teníamos esta foto descargada en este dispositivo
    const existingLocal = cookHistory.find((l) => l.id === id);
    if (existingLocal?.batchPhoto?.localKey && log.batchPhoto && !log.batchPhoto.localKey) {
      log.batchPhoto.localKey = existingLocal.batchPhoto.localKey;
    }

    map.set(id, log);
  });

  const list = Array.from(map.values());
  let addedFromLogs = false;
  list.forEach((log) => {
    if (log.recipeId && !recipes.some((r) => r.id === log.recipeId) && !deletedRecipeIds.includes(log.recipeId)) {
      recipes.push({
        id: log.recipeId,
        name: log.recipeName,
        category: log.category || 'Comidas',
        methods: [log.methodUsed || 'Sartén'],
        color: '#C2412D',
        color2: '#7F2316',
        icon: 'pan',
        prepMin: 10,
        cookMin: Math.max(5, (log.duration || 25) - 10),
        defaultDuration: log.duration || 25,
        servings: log.servingsMade || 2,
        difficulty: 'Fácil',
        tagline: 'Añadida desde Sheets',
        ingredients: [],
        steps: [],
        notes: '',
        coverPhoto: null,
        links: [],
        ratingsByProfile: {},
        favoritesByProfile: {},
      });
      addedFromLogs = true;
    }
  });
  if (addedFromLogs) saveRecipesLocal(false);

  list.sort((a, b) => cookChronoKey(b).localeCompare(cookChronoKey(a)));
  return list;
}

function activateLocalMode(reason = '') {
  syncState.mode = 'local';
  syncState.connected = false;
  syncState.isLoading = false;
  syncState.errorMessage = reason;
  renderSyncBadge();
  updateNavBadge();
  if (typeof renderActiveTab === 'function') renderActiveTab();
}

// =========================================================================
// 2. COLA OFFLINE (FOTOS A DRIVE, BORRADOS Y COCINADOS)
// =========================================================================
async function flushPendingPhotoUploads(url, pin) {
  if (!Array.isArray(pendingPhotoUploads) || pendingPhotoUploads.length === 0) {
    return { uploadedPhotos: 0 };
  }

  let uploadedPhotos = 0;
  const remaining = [];

  for (let i = 0; i < pendingPhotoUploads.length; i++) {
    const item = pendingPhotoUploads[i];
    if (!item || !item.photoKey || !item.targetId) continue;

    const dataUrl = await getLocalPhoto(item.photoKey);
    if (!dataUrl) {
      // Ya no existe localmente (borrada), la descartamos de la cola
      continue;
    }

    const commaIdx = dataUrl.indexOf(',');
    const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
    const mimeMatch = dataUrl.match(/^data:(image\/[a-z0-9.+-]+);base64,/i);
    const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const ext = mimeType.includes('png') ? 'png' : 'jpg';
    const fileName = `${item.photoKey}.${ext}`;

    try {
      const res = await fetchSheetsJson(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'uploadPhoto',
          pin: pin || '',
          photoKey: item.photoKey,
          fileName,
          mimeType,
          base64,
        }),
      });

      if (res && res.url) {
        if (item.targetType === 'recipe') {
          const targetRec = recipes.find((r) => r.id === item.targetId);
          if (targetRec) {
            targetRec.coverPhoto = {
              type: 'drive',
              url: String(res.url),
              fileId: String(res.fileId || ''),
              localKey: item.photoKey,
            };
            targetRec.metaUpdatedAt = Date.now();
            saveRecipesLocal(false);
            syncState.catalogDirty = true;
            syncState.catalogUpdatedAtMs = Date.now();
            saveCatalogMetaLocal();
          }
        } else if (item.targetType === 'cook') {
          const targetLog = cookHistory.find((l) => l.id === item.targetId);
          if (targetLog) {
            targetLog.batchPhoto = {
              type: 'drive',
              url: String(res.url),
              fileId: String(res.fileId || ''),
              localKey: item.photoKey,
            };
            if (targetLog.source === 'sheets' && !targetLog.pendingReplaceId) {
              targetLog.pendingReplaceId = targetLog.id;
            }
            targetLog.pendingSync = true;
            saveHistoryLocal();
          }
        }
        uploadedPhotos += 1;
      } else {
        remaining.push(item);
      }
    } catch (err) {
      const msg = String(err?.message || '').toLowerCase();
      // Si el script remoto no soporta Drive todavía, no bloquea el resto del sync
      if (msg.includes('drive') || msg.includes('permiso') || msg.includes('acción')) {
        remaining.push(...pendingPhotoUploads.slice(i));
        break;
      }
      remaining.push(...pendingPhotoUploads.slice(i));
      pendingPhotoUploads = remaining;
      savePendingPhotosLocal();
      throw err;
    }
  }

  pendingPhotoUploads = remaining;
  savePendingPhotosLocal();
  return { uploadedPhotos };
}

async function flushOfflineQueue() {
  const url = syncState.apiUrl || getSavedSheetsUrl();
  const pin = syncState.pin || getSavedPin();
  if (!url) return { uploaded: 0, deleted: 0, photos: 0, remaining: getPendingSyncCount() };

  // 1) Sube primero las fotos pendientes a Drive para que las filas lleven su URL definitiva
  const { uploadedPhotos } = await flushPendingPhotoUploads(url, pin);

  let deleted = 0;
  let uploaded = 0;

  // 2) Procesa borrados en cola
  if (pendingDeletes.length > 0) {
    const stillPending = [];
    for (let i = 0; i < pendingDeletes.length; i++) {
      const delId = pendingDeletes[i];
      try {
        await fetchSheetsJson(url, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'delete', pin: pin || '', logId: delId }),
        });
        deleted += 1;
      } catch (err) {
        stillPending.push(...pendingDeletes.slice(i));
        pendingDeletes = stillPending;
        savePendingDeletesLocal();
        throw err;
      }
    }
    pendingDeletes = [];
    savePendingDeletesLocal();
  }

  // 3) Sube cocinados pendientes en orden cronológico
  const pendingLogs = cookHistory
    .filter((l) => l.pendingSync)
    .sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));

  const supportsBatch = (Number(syncState.serverVersion) || 0) >= 1.1;

  if (supportsBatch && pendingLogs.length >= 2) {
    try {
      const batchItems = pendingLogs.map((l) => {
        const clean = { ...l };
        const replaceId = l.pendingReplaceId || '';
        delete clean.pendingSync;
        delete clean.pendingReplaceId;
        clean.source = 'sheets';
        return { replaceId, log: clean };
      });
      const res = await fetchSheetsJson(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'batchUpdateLogs', pin: pin || '', items: batchItems }),
      });
      if (res && res.batchSaved) {
        const idMap = res.idMap || {};
        pendingLogs.forEach((l) => {
          l.id = String(idMap[l.id] || l.id);
          l.source = 'sheets';
          delete l.pendingSync;
          delete l.pendingReplaceId;
        });
        saveHistoryLocal();
        return { uploaded: pendingLogs.length, deleted, photos: uploadedPhotos, remaining: getPendingSyncCount() };
      }
    } catch (batchErr) {
      console.warn('Fallback subida individual:', batchErr);
    }
  }

  for (const l of pendingLogs) {
    const clean = { ...l };
    const replaceId = l.pendingReplaceId || '';
    delete clean.pendingSync;
    delete clean.pendingReplaceId;
    clean.source = 'sheets';

    if (supportsBatch && replaceId) {
      const res = await fetchSheetsJson(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'upsert', pin: pin || '', replaceId, log: clean }),
      });
      l.id = String(res.logId || l.id);
    } else {
      if (replaceId) {
        await fetchSheetsJson(url, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'delete', pin: pin || '', logId: replaceId }),
        });
      }
      const res = await fetchSheetsJson(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'save', pin: pin || '', log: clean }),
      });
      l.id = String(res.logId || l.id);
    }

    l.source = 'sheets';
    delete l.pendingSync;
    delete l.pendingReplaceId;
    saveHistoryLocal();
    uploaded += 1;
  }

  return { uploaded, deleted, photos: uploadedPhotos, remaining: getPendingSyncCount() };
}

// =========================================================================
// 3. FUSIÓN SEGURA DEL CATÁLOGO DE RECETAS Y PERFILES
// =========================================================================
function mergeRemoteCatalog(remoteCat, { markDirtyIfLocalAhead = true } = {}) {
  if (!remoteCat || typeof remoteCat !== 'object') return false;
  syncState.catalogSupported = true;
  const remoteUpdatedAt = Number(remoteCat.updatedAtMs) || 0;
  const localById = new Map(recipes.map((r) => [r.id, r]));
  const remoteRecipes = Array.isArray(remoteCat.recipes) ? remoteCat.recipes : [];
  migrateRecipeRatingsToProfiles(remoteRecipes);

  const localIsDirty = Boolean(syncState.catalogDirty);
  let changed = false;
  let needsRePush = localIsDirty;

  const remoteDeleted = Array.isArray(remoteCat.deletedRecipeIds) ? remoteCat.deletedRecipeIds.map(String) : [];
  if (remoteDeleted.length > 0 || !localIsDirty) {
    const mergedDeleted = localIsDirty
      ? [...new Set([...deletedRecipeIds, ...remoteDeleted])]
      : [...new Set(remoteDeleted)];
    if (JSON.stringify(mergedDeleted) !== JSON.stringify(deletedRecipeIds)) {
      deletedRecipeIds = mergedDeleted;
      saveDeletedRecipesLocal(false);
      changed = true;
    }
  }

  if (remoteRecipes.length > 0) {
    const mergedMap = new Map();
    const deletedSet = new Set(deletedRecipeIds);

    remoteRecipes.forEach((rr) => {
      if (!rr || !rr.id || deletedSet.has(rr.id)) return;
      const loc = localById.get(rr.id);
      if (loc) {
        const res = mergeSingleRecipeRecords(loc, rr, localIsDirty);
        mergedMap.set(rr.id, res.recipe);
        if (res.localWonAny && markDirtyIfLocalAhead) needsRePush = true;
      } else {
        mergedMap.set(rr.id, rr);
      }
    });

    if (localIsDirty) {
      recipes.forEach((loc) => {
        if (loc && loc.id && !mergedMap.has(loc.id) && !deletedSet.has(loc.id)) {
          mergedMap.set(loc.id, loc);
          needsRePush = true;
        }
      });
    }

    recipes = Array.from(mergedMap.values());
    migrateRecipeRatingsToProfiles(recipes);
    saveRecipesLocal(false);
    changed = true;
  }

  if (remoteCat.userProfiles && typeof remoteCat.userProfiles === 'object' && !Array.isArray(remoteCat.userProfiles)) {
    const nextProfiles = { ...userProfiles };
    Object.entries(remoteCat.userProfiles).forEach(([rawK, rp]) => {
      const k = normName(rawK);
      if (!k || !rp) return;
      const lp = nextProfiles[k];
      const lTs = Number(lp?.updatedAtMs) || 0;
      const rTs = Number(rp?.updatedAtMs) || 0;
      if (!lp || rTs >= lTs) nextProfiles[k] = { ...lp, ...rp };
      else if (markDirtyIfLocalAhead) needsRePush = true;
    });
    userProfiles = nextProfiles;
    saveProfilesLocal(false);
    changed = true;
  }

  if (remoteCat.shoppingList && typeof remoteCat.shoppingList === 'object') {
    const rShop = remoteCat.shoppingList;
    const rShopTs = Number(rShop.updatedAtMs) || 0;
    const lShopTs = Number(kitchenToolsState.shoppingUpdatedAtMs) || 0;
    if (rShopTs > lShopTs) {
      if (Array.isArray(rShop.plan)) kitchenToolsState.shoppingPlan = rShop.plan;
      if (Array.isArray(rShop.extras)) kitchenToolsState.shoppingExtras = rShop.extras;
      if (Array.isArray(rShop.checkedKeys)) kitchenToolsState.shoppingCheckedKeys = rShop.checkedKeys;
      kitchenToolsState.shoppingUpdatedAtMs = rShopTs;
      saveShoppingListLocal(false);
      changed = true;
    } else if (lShopTs > rShopTs && markDirtyIfLocalAhead) {
      needsRePush = true;
    }
  }

  if (needsRePush && markDirtyIfLocalAhead) {
    syncState.catalogDirty = true;
    syncState.catalogUpdatedAtMs = Math.max(syncState.catalogUpdatedAtMs || 0, remoteUpdatedAt, Date.now());
    saveCatalogMetaLocal();
  } else if (remoteUpdatedAt > 0 && !syncState.catalogDirty) {
    syncState.catalogUpdatedAtMs = remoteUpdatedAt;
    syncState.catalogSyncedAtMs = Date.now();
    syncState.catalogDirty = false;
    saveCatalogMetaLocal();
  }
  return changed;
}

let catalogPushInFlight = false;
let catalogPushQueued = false;

async function pushCatalogToSheets({ silent = false } = {}) {
  const url = syncState.apiUrl || getSavedSheetsUrl();
  const pin = syncState.pin || getSavedPin();
  if (!url) return false;
  if (catalogPushInFlight) {
    catalogPushQueued = true;
    return false;
  }

  catalogPushInFlight = true;
  catalogPushQueued = false;
  const sentUpdatedAtMs = syncState.catalogUpdatedAtMs || Date.now();
  try {
    const payload = {
      action: 'saveCatalog',
      pin: pin || '',
      catalog: {
        recipes,
        deletedRecipeIds,
        userProfiles,
        shoppingList: {
          plan: kitchenToolsState.shoppingPlan || [],
          extras: kitchenToolsState.shoppingExtras || [],
          checkedKeys: kitchenToolsState.shoppingCheckedKeys || [],
          updatedAtMs: kitchenToolsState.shoppingUpdatedAtMs || 0,
        },
        updatedAtMs: sentUpdatedAtMs,
      },
    };
    const res = await fetchSheetsJson(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    });

    if (res && res.catalogSaved) {
      syncState.catalogSupported = true;
      if (res.version) syncState.serverVersion = Number(res.version) || syncState.serverVersion;
      const editedWhileInFlight = (syncState.catalogUpdatedAtMs || 0) > sentUpdatedAtMs;
      if (!editedWhileInFlight) {
        syncState.catalogDirty = false;
        if (res.updatedAtMs) syncState.catalogUpdatedAtMs = Number(res.updatedAtMs);
      } else {
        syncState.catalogDirty = true;
        catalogPushQueued = true;
      }
      syncState.catalogSyncedAtMs = Date.now();
      if (res.catalog) {
        mergeRemoteCatalog(res.catalog, { markDirtyIfLocalAhead: editedWhileInFlight });
        const modalOpen = !document.getElementById('modal-backdrop')?.classList.contains('hidden');
        if (uiState.activeTab === 'recipes' && !modalOpen && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
          if (typeof renderRecipesTab === 'function') renderRecipesTab();
        }
      }
      saveCatalogMetaLocal();
      if (!silent) showToast('Recetario y perfiles sincronizados', 'success');
      return true;
    } else {
      syncState.catalogSupported = false;
      if (!silent) showToast('Actualiza el Apps Script para sincronizar el recetario', 'neutral');
      return false;
    }
  } catch (err) {
    if (!silent) showToast('No se pudo subir el recetario a Sheets', 'danger');
    return false;
  } finally {
    catalogPushInFlight = false;
    if (catalogPushQueued || syncState.catalogDirty) {
      catalogPushQueued = false;
      clearTimeout(catalogPushTimerId);
      catalogPushTimerId = setTimeout(() => {
        pushCatalogToSheets({ silent: true });
      }, 400);
    }
  }
}

async function syncFromSheets({ silent = false } = {}) {
  const url = syncState.apiUrl || getSavedSheetsUrl();
  const pin = syncState.pin || getSavedPin();
  if (!url) {
    activateLocalMode('Pega la URL /exec de tu Google Apps Script para sincronizar.');
    return false;
  }

  syncState.apiUrl = url;
  syncState.pin = pin;
  syncState.isLoading = true;
  if (!syncState.connected) {
    syncState.mode = 'connecting';
    renderSyncBadge();
  }
  if (uiState.activeTab === 'diary' && typeof renderDiaryTab === 'function') renderDiaryTab();

  const fingerprint = () => {
    try {
      const lSig = cookHistory.map((l) => `${l.id}|${l.date}|${l.duration}|${l.batchRating}|${l.batchPhoto?.url || ''}|${l.pendingSync ? 1 : 0}`).join(';');
      const rSig = recipes.map((r) => `${r.id}|${r.name}|${r.coverPhoto?.url || ''}|${JSON.stringify(r.ratingsByProfile || {})}|${JSON.stringify(r.favoritesByProfile || {})}|${r.metaUpdatedAt || 0}`).join(';');
      const pSig = JSON.stringify(userProfiles || {});
      return `${lSig}##${rSig}##${pSig}`;
    } catch (e) {
      return String(Date.now());
    }
  };
  const beforeFp = fingerprint();

  try {
    const flushStats = await flushOfflineQueue();

    const sep = url.includes('?') ? '&' : '?';
    const pinParam = pin ? `&pin=${encodeURIComponent(pin)}` : '';
    const data = await fetchSheetsJson(`${url}${sep}t=${Date.now()}${pinParam}`);
    const rows = Array.isArray(data.rows) ? data.rows : (Array.isArray(data) ? data : []);

    if (data && data.version) {
      syncState.serverVersion = Number(data.version) || syncState.serverVersion;
    }

    if (data && data.catalog) {
      const remoteHadRecipes = Array.isArray(data.catalog.recipes) && data.catalog.recipes.length > 0;
      mergeRemoteCatalog(data.catalog);
      if (!remoteHadRecipes || syncState.catalogDirty) {
        await pushCatalogToSheets({ silent: true });
      }
    } else if (data && !Array.isArray(data) && data.version === undefined) {
      syncState.catalogSupported = false;
    }

    const remoteLogs = parseSheetCookLogs(rows).filter((rl) => !pendingDeletes.includes(rl.id));
    const remoteIds = new Set(remoteLogs.map((rl) => rl.id));
    const stillLocalPending = cookHistory.filter((ll) => ll.pendingSync && !remoteIds.has(ll.id));
    cookHistory = [...stillLocalPending, ...remoteLogs].sort((a, b) => cookChronoKey(b).localeCompare(cookChronoKey(a)));

    saveHistoryLocal();
    rebuildFrequentDinersFromHistory();

    syncState.mode = 'sheets';
    syncState.connected = true;
    syncState.errorMessage = '';
    syncState.isLoading = false;
    syncState.lastSyncedAt = Date.now();

    renderSyncBadge();
    updateNavBadge();

    const changed = fingerprint() !== beforeFp;
    const isTyping = ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName);
    const modalOpen = !document.getElementById('modal-backdrop')?.classList.contains('hidden');
    if ((changed || !silent) && !(silent && (isTyping || modalOpen))) {
      if (typeof renderActiveTab === 'function') renderActiveTab();
    }

    if (flushStats.uploaded > 0 || flushStats.deleted > 0 || flushStats.photos > 0) {
      const parts = [];
      if (flushStats.photos > 0) parts.push(`${flushStats.photos} ${flushStats.photos === 1 ? 'foto' : 'fotos'} a Drive`);
      if (flushStats.uploaded > 0) parts.push(`${flushStats.uploaded} ${flushStats.uploaded === 1 ? 'cocinado' : 'cocinados'}`);
      if (flushStats.deleted > 0) parts.push(`${flushStats.deleted} ${flushStats.deleted === 1 ? 'borrado' : 'borrados'}`);
      showToast(`Sincronizado (${parts.join(' · ')})`, 'success');
    } else if (!silent) {
      showToast('Sincronizado con Google Sheets', 'success');
    }
    return true;
  } catch (err) {
    console.warn('Error al sincronizar Sheets:', err);
    activateLocalMode(err.message || 'No se pudo conectar con Sheets.');
    if (!silent) showToast('Sin conexión · cambios protegidos en cola local', 'danger');
    return false;
  }
}

function triggerBackgroundSync(minIntervalMs = 20000) {
  if (!getSavedSheetsUrl()) return;
  if (navigator.onLine === false) return;
  if (syncState.isLoading || syncState.isSaving) return;
  const hasPending = getPendingSyncCount() > 0 || syncState.catalogDirty;
  const elapsed = Date.now() - (syncState.lastSyncedAt || 0);
  if (!hasPending && syncState.lastSyncedAt && elapsed < minIntervalMs) return;
  syncFromSheets({ silent: true });
}

// =========================================================================
// 4. PLANTILLA GOOGLE APPS SCRIPT v1.1 (SHEETS + FOTOS EN DRIVE)
// =========================================================================
function getAppsScriptTemplate() {
  const currentPin = syncState.pin || getSavedPin() || '';
  return `// =========================================================================
// RECETARIO — GOOGLE APPS SCRIPT v1.1 (SHEETS + FOTOS EN GOOGLE DRIVE)
// =========================================================================
const SECRET_PIN      = "${currentPin.replace(/"/g, '\\"')}";
const SHEET_LOGS      = "Cocinados";
const SHEET_STATS     = "Estadísticas";
const SHEET_RECIPES   = "Recetario_Recetas";
const SHEET_PROFILES  = "Recetario_Perfiles";
const DRIVE_FOLDER    = "Recetario_Fotos";

const LOG_HEADERS = [
  "logId","fecha","createdAtMs","recetaId","receta","categoria","duracionMin",
  "raciones","metodo","comensales","notaTanda","ajustes","fotoJson"
];

const RECIPE_HEADERS = [
  "id","nombre","categoria","metodos","dificultad","prepMin","cookMin",
  "raciones","favorita","valoracion","tagline","enlaces","fotoUrl","configJson"
];

const PROFILE_HEADERS = ["clave","nombre","color","iniciales","updatedAtMs"];

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function checkPin(pin) {
  if (!SECRET_PIN) return true;
  return String(pin || "").trim() === String(SECRET_PIN).trim();
}

function normalizeDisplayDate(raw) {
  var s = String(raw || "").trim();
  var iso = s.match(/^(\\d{4})-(\\d{1,2})-(\\d{1,2})/);
  if (iso) return iso[1] + "-" + ("0" + iso[2]).slice(-2) + "-" + ("0" + iso[3]).slice(-2);
  var es = s.match(/^(\\d{1,2})\\/(\\d{1,2})\\/(\\d{4})/);
  if (es) return es[3] + "-" + ("0" + es[2]).slice(-2) + "-" + ("0" + es[1]).slice(-2);
  return s.slice(0, 10);
}

function ensureSheet(ss, name, headers) {
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold");
    sh.setFrozenRows(1);
  } else if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold");
    sh.setFrozenRows(1);
  }
  return sh;
}

function getOrCreatePhotoFolder() {
  var it = DriveApp.getFoldersByName(DRIVE_FOLDER);
  if (it.hasNext()) return it.next();
  return DriveApp.createFolder(DRIVE_FOLDER);
}

function readCatalog(ss) {
  var props = PropertiesService.getScriptProperties();
  var recSh = ss.getSheetByName(SHEET_RECIPES);
  var profSh = ss.getSheetByName(SHEET_PROFILES);
  var recipesList = [];
  var profiles = {};

  if (recSh && recSh.getLastRow() > 1) {
    var rCols = Math.max(1, Math.min(recSh.getLastColumn() || RECIPE_HEADERS.length, RECIPE_HEADERS.length));
    var vals = recSh.getRange(2, 1, recSh.getLastRow() - 1, rCols).getValues();
    vals.forEach(function(r) {
      if (!r[0]) return;
      var obj = null;
      if (r[13]) { try { obj = JSON.parse(r[13]); } catch (e) {} }
      if (!obj || typeof obj !== "object") {
        obj = {
          id: String(r[0]), name: String(r[1]), category: String(r[2] || "Comidas"),
          methods: String(r[3] || "Sartén").split(",").map(function(x){ return x.trim(); }).filter(Boolean),
          difficulty: String(r[4] || "Fácil"), prepMin: Number(r[5]) || 10, cookMin: Number(r[6]) || 15,
          servings: Number(r[7]) || 2, favorite: r[8] === true || String(r[8]) === "Sí",
          rating: r[9] ? Number(String(r[9]).replace(",", ".")) : undefined,
          tagline: String(r[10] || ""), ingredients: [], steps: [], notes: "", links: [],
          coverPhoto: r[12] ? { type: "drive", url: String(r[12]) } : null
        };
      }
      recipesList.push(obj);
    });
  }

  if (profSh && profSh.getLastRow() > 1) {
    var pCols = Math.max(1, Math.min(profSh.getLastColumn() || PROFILE_HEADERS.length, PROFILE_HEADERS.length));
    var pVals = profSh.getRange(2, 1, profSh.getLastRow() - 1, pCols).getValues();
    pVals.forEach(function(r) {
      if (!r[0]) return;
      profiles[String(r[0]).toLowerCase()] = {
        name: String(r[1] || r[0]),
        color: String(r[2] || "#C2412D"),
        initials: String(r[3] || ""),
        updatedAtMs: Number(r[4]) || 0
      };
    });
  }

  var deletedIds = [];
  try { deletedIds = JSON.parse(props.getProperty("RECETARIO_DELETED_RECIPES") || "[]"); } catch (e) {}
  var shoppingList = null;
  try { shoppingList = JSON.parse(props.getProperty("RECETARIO_SHOPPING_LIST") || "null"); } catch (e) {}
  var updatedAtMs = Number(props.getProperty("RECETARIO_CATALOG_UPDATED_MS") || "0");
  return { recipes: recipesList, deletedRecipeIds: deletedIds, userProfiles: profiles, shoppingList: shoppingList, updatedAtMs: updatedAtMs };
}

function doGet(e) {
  try {
    var pin = (e && e.parameter && e.parameter.pin) || "";
    if (!checkPin(pin)) return jsonOut({ ok: false, error: "PIN incorrecto" });

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = ensureSheet(ss, SHEET_LOGS, LOG_HEADERS);
    var lastRow = sh.getLastRow();
    var rows = [];

    if (lastRow > 1) {
      var colCount = Math.max(1, Math.min(sh.getLastColumn() || LOG_HEADERS.length, LOG_HEADERS.length));
      var vals = sh.getRange(2, 1, lastRow - 1, colCount).getValues();
      var dateTexts = sh.getRange(2, 2, lastRow - 1, 1).getDisplayValues();
      vals.forEach(function(r, rowIdx) {
        if (!r[0]) return;
        var obj = {};
        LOG_HEADERS.forEach(function(h, idx) {
          obj[h] = (h === "fecha") ? normalizeDisplayDate(dateTexts[rowIdx][0]) : (idx < r.length ? r[idx] : "");
        });
        rows.push(obj);
      });
    }

    return jsonOut({ ok: true, version: 1.1, rows: rows, catalog: readCatalog(ss) });
  } catch (err) {
    return jsonOut({ ok: false, error: "Error leyendo Sheets: " + (err && err.message ? err.message : String(err)) });
  }
}

function doPost(e) {
  var body = {};
  try { body = JSON.parse(e.postData.contents); } catch (err) {
    return jsonOut({ ok: false, error: "JSON inválido" });
  }
  if (!checkPin(body.pin)) return jsonOut({ ok: false, error: "PIN incorrecto" });

  var action = body.action || "save";

  // Subida de foto comprimida a Google Drive (no requiere bloquear hojas)
  if (action === "uploadPhoto") {
    try {
      var b64 = String(body.base64 || "");
      if (!b64) return jsonOut({ ok: false, error: "Imagen vacía" });
      var mime = String(body.mimeType || "image/jpeg");
      var fileName = String(body.fileName || ("foto_" + Date.now() + ".jpg"));
      var bytes = Utilities.base64Decode(b64);
      var blob = Utilities.newBlob(bytes, mime, fileName);
      var folder = getOrCreatePhotoFolder();
      var file = folder.createFile(blob);
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      var fileId = file.getId();
      var thumbUrl = "https://drive.google.com/thumbnail?id=" + fileId + "&sz=w1000";
      return jsonOut({ ok: true, version: 1.1, fileId: fileId, url: thumbUrl });
    } catch (driveErr) {
      return jsonOut({ ok: false, error: "Error Drive: " + (driveErr && driveErr.message ? driveErr.message : String(driveErr)) });
    }
  }

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    return jsonOut({ ok: false, error: "Servidor ocupado. Reintenta en unos segundos." });
  }

  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === "saveCatalog") {
      var cat = body.catalog || {};
      var recSh = ensureSheet(ss, SHEET_RECIPES, RECIPE_HEADERS);
      var profSh = ensureSheet(ss, SHEET_PROFILES, PROFILE_HEADERS);
      var existing = readCatalog(ss);
      var existingById = {};
      (existing.recipes || []).forEach(function(er) { if (er && er.id) existingById[er.id] = er; });

      var mergeRecipe = function(srvR, incR) {
        if (!srvR) return incR;
        var out = JSON.parse(JSON.stringify((Number(incR.metaUpdatedAt) || 0) >= (Number(srvR.metaUpdatedAt) || 0) ? incR : srvR));
        var mRat = {}, mRatTs = {}, rKeys = {};
        [srvR.ratingsByProfile, incR.ratingsByProfile, srvR.ratingUpdatedAtByProfile, incR.ratingUpdatedAtByProfile].forEach(function(o) {
          if (o && typeof o === "object") Object.keys(o).forEach(function(k) { rKeys[String(k).toLowerCase()] = true; });
        });
        Object.keys(rKeys).forEach(function(k) {
          var sTs = Number(srvR.ratingUpdatedAtByProfile && srvR.ratingUpdatedAtByProfile[k]) || 0;
          var iTs = Number(incR.ratingUpdatedAtByProfile && incR.ratingUpdatedAtByProfile[k]) || 0;
          var sV = Number(srvR.ratingsByProfile && srvR.ratingsByProfile[k]) || 0;
          var iV = Number(incR.ratingsByProfile && incR.ratingsByProfile[k]) || 0;
          var wV = (iTs > sTs) ? iV : (sTs > iTs ? sV : (iV || sV));
          var wTs = Math.max(sTs, iTs);
          if (wV > 0) mRat[k] = wV;
          if (wTs > 0) mRatTs[k] = wTs;
        });

        var mFav = {}, mFavTs = {}, fKeys = {};
        [srvR.favoritesByProfile, incR.favoritesByProfile, srvR.favoriteUpdatedAtByProfile, incR.favoriteUpdatedAtByProfile].forEach(function(o) {
          if (o && typeof o === "object") Object.keys(o).forEach(function(k) { fKeys[String(k).toLowerCase()] = true; });
        });
        Object.keys(fKeys).forEach(function(k) {
          var sTs = Number(srvR.favoriteUpdatedAtByProfile && srvR.favoriteUpdatedAtByProfile[k]) || 0;
          var iTs = Number(incR.favoriteUpdatedAtByProfile && incR.favoriteUpdatedAtByProfile[k]) || 0;
          var sF = Boolean(srvR.favoritesByProfile && srvR.favoritesByProfile[k]);
          var iF = Boolean(incR.favoritesByProfile && incR.favoritesByProfile[k]);
          var wF = (iTs > sTs) ? iF : (sTs > iTs ? sF : (iF || sF));
          var wTs = Math.max(sTs, iTs);
          if (wF) mFav[k] = true;
          if (wTs > 0) mFavTs[k] = wTs;
        });

        out.ratingsByProfile = mRat;
        out.ratingUpdatedAtByProfile = mRatTs;
        out.favoritesByProfile = mFav;
        out.favoriteUpdatedAtByProfile = mFavTs;
        if (mRat.sebas > 0) out.rating = mRat.sebas; else delete out.rating;
        out.favorite = Boolean(mFav.sebas);
        return out;
      };

      var deletedList = Array.isArray(cat.deletedRecipeIds) ? cat.deletedRecipeIds.map(String) : [];
      var deletedMap = {};
      deletedList.forEach(function(id) { deletedMap[id] = true; });

      var mergedRecipes = [];
      var seenIds = {};
      (Array.isArray(cat.recipes) ? cat.recipes : []).forEach(function(ir) {
        if (!ir || !ir.id || deletedMap[ir.id]) return;
        seenIds[ir.id] = true;
        mergedRecipes.push(mergeRecipe(existingById[ir.id], ir));
      });
      (existing.recipes || []).forEach(function(er) {
        if (er && er.id && !seenIds[er.id] && !deletedMap[er.id]) mergedRecipes.push(er);
      });

      if (recSh.getLastRow() > 1) {
        recSh.getRange(2, 1, recSh.getLastRow() - 1, RECIPE_HEADERS.length).clearContent();
      }
      if (mergedRecipes.length > 0) {
        var rRows = mergedRecipes.map(function(r) {
          var linksText = Array.isArray(r.links) ? r.links.map(function(x){ return x.url; }).join(" | ") : "";
          var photoUrl = (r.coverPhoto && r.coverPhoto.url) ? String(r.coverPhoto.url) : "";
          return [
            r.id || "", r.name || "", r.category || "Comidas",
            Array.isArray(r.methods) ? r.methods.join(", ") : "",
            r.difficulty || "Fácil", Number(r.prepMin) || 0, Number(r.cookMin) || 0,
            Number(r.servings) || 2, r.favorite ? "Sí" : "", r.rating || "",
            r.tagline || "", linksText, photoUrl, JSON.stringify(r)
          ];
        });
        recSh.getRange(2, 1, rRows.length, RECIPE_HEADERS.length).setValues(rRows);
      }

      var mergedProfiles = {};
      var srvP = existing.userProfiles || {};
      var incP = cat.userProfiles || {};
      Object.keys(srvP).forEach(function(k) { mergedProfiles[k.toLowerCase()] = srvP[k]; });
      Object.keys(incP).forEach(function(k) {
        var lk = k.toLowerCase();
        var prev = mergedProfiles[lk];
        var next = incP[k];
        if (!prev || (Number(next && next.updatedAtMs) || 0) >= (Number(prev && prev.updatedAtMs) || 0)) {
          mergedProfiles[lk] = next;
        }
      });

      if (profSh.getLastRow() > 1) {
        profSh.getRange(2, 1, profSh.getLastRow() - 1, PROFILE_HEADERS.length).clearContent();
      }
      var pRows = Object.keys(mergedProfiles).map(function(k) {
        var p = mergedProfiles[k] || {};
        return [k, p.name || k, p.color || "#C2412D", p.initials || "", Number(p.updatedAtMs) || 0];
      });
      if (pRows.length > 0) {
        profSh.getRange(2, 1, pRows.length, PROFILE_HEADERS.length).setValues(pRows);
      }

      var props = PropertiesService.getScriptProperties();
      var ts = Math.max(Number(existing.updatedAtMs) || 0, Number(cat.updatedAtMs) || 0, Date.now());
      var mergedShop = existing.shoppingList || null;
      if (cat.shoppingList && typeof cat.shoppingList === "object") {
        var incShopTs = Number(cat.shoppingList.updatedAtMs) || 0;
        var srvShopTs = Number(mergedShop && mergedShop.updatedAtMs) || 0;
        if (!mergedShop || incShopTs >= srvShopTs) mergedShop = cat.shoppingList;
      }
      props.setProperty("RECETARIO_DELETED_RECIPES", JSON.stringify(deletedList));
      if (mergedShop) props.setProperty("RECETARIO_SHOPPING_LIST", JSON.stringify(mergedShop));
      props.setProperty("RECETARIO_CATALOG_UPDATED_MS", String(ts));

      return jsonOut({
        ok: true, version: 1.2, catalogSaved: true, updatedAtMs: ts,
        catalog: { recipes: mergedRecipes, deletedRecipeIds: deletedList, userProfiles: mergedProfiles, shoppingList: mergedShop, updatedAtMs: ts }
      });
    }

    var sh = ensureSheet(ss, SHEET_LOGS, LOG_HEADERS);

    var deleteLogRowsByIds = function(idSet) {
      if (!idSet || Object.keys(idSet).length === 0 || sh.getLastRow() <= 1) return;
      var ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
      for (var i = ids.length - 1; i >= 0; i--) {
        if (idSet[String(ids[i][0]).trim()]) sh.deleteRow(i + 2);
      }
    };

    var buildRowForLog = function(l) {
      var logId = String((l && l.id) || ("cook_" + Date.now()));
      var dinersStr = Array.isArray(l && l.diners) ? l.diners.join(", ") : "";
      var fotoStr = (l && l.batchPhoto) ? JSON.stringify(l.batchPhoto) : "";
      return {
        logId: logId,
        row: [
          logId, (l && l.date) || "", Number(l && l.createdAtMs) || Date.now(),
          (l && l.recipeId) || "custom", (l && l.recipeName) || "Receta", (l && l.category) || "Comidas",
          Number(l && l.duration) || 0, Number(l && l.servingsMade) || 2, (l && l.methodUsed) || "",
          dinersStr, (l && l.batchRating) ? Number(l.batchRating) : "", (l && l.tweaks) || "", fotoStr
        ]
      };
    };

    if (action === "delete") {
      var targetId = String(body.logId || "").trim();
      if (targetId) {
        var delMap = {}; delMap[targetId] = true;
        deleteLogRowsByIds(delMap);
        rebuildStatsSheet(ss, sh);
      }
      return jsonOut({ ok: true, version: 1.1, deletedId: targetId });
    }

    if (action === "batchUpdateLogs") {
      var items = Array.isArray(body.items) ? body.items : [];
      var delMap = {};
      var allNewRows = [];
      var idMap = {};
      items.forEach(function(it) {
        if (!it || !it.log) return;
        var built = buildRowForLog(it.log);
        var repId = String(it.replaceId || built.logId || "").trim();
        if (repId) delMap[repId] = true;
        if (built.logId) delMap[built.logId] = true;
        idMap[String(it.log.id || built.logId)] = built.logId;
        allNewRows.push(built.row);
      });
      deleteLogRowsByIds(delMap);
      if (allNewRows.length > 0) {
        var startRow = sh.getLastRow() + 1;
        sh.getRange(startRow, 2, allNewRows.length, 1).setNumberFormat("@");
        sh.getRange(startRow, 1, allNewRows.length, LOG_HEADERS.length).setValues(allNewRows);
      }
      rebuildStatsSheet(ss, sh);
      return jsonOut({ ok: true, version: 1.1, batchSaved: true, count: items.length, idMap: idMap });
    }

    // action === "upsert" o "save"
    var l = body.log || {};
    var built = buildRowForLog(l);
    var replaceId = String(body.replaceId || (action === "upsert" ? built.logId : "")).trim();
    if (replaceId) {
      var upDel = {}; upDel[replaceId] = true; upDel[built.logId] = true;
      deleteLogRowsByIds(upDel);
    }
    var startRow = sh.getLastRow() + 1;
    sh.getRange(startRow, 2, 1, 1).setNumberFormat("@");
    sh.getRange(startRow, 1, 1, LOG_HEADERS.length).setValues([built.row]);
    rebuildStatsSheet(ss, sh);
    return jsonOut({ ok: true, version: 1.1, logId: built.logId });
  } catch (err) {
    return jsonOut({ ok: false, error: "Error guardando en Sheets: " + (err && err.message ? err.message : String(err)) });
  } finally {
    lock.releaseLock();
  }
}

function rebuildStatsSheet(ss, logSh) {
  var headers = ["Receta", "Categoría", "Cocinados", "% Total", "Horas en Cocina", "Última Vez"];
  var stSh = ensureSheet(ss, SHEET_STATS, headers);
  if (stSh.getLastRow() > 1) stSh.getRange(2, 1, stSh.getLastRow() - 1, headers.length).clearContent();
  if (logSh.getLastRow() <= 1) return;

  var colCount = Math.max(1, Math.min(logSh.getLastColumn() || LOG_HEADERS.length, LOG_HEADERS.length));
  var vals = logSh.getRange(2, 1, logSh.getLastRow() - 1, colCount).getValues();
  var dateTexts = logSh.getRange(2, 2, logSh.getLastRow() - 1, 1).getDisplayValues();
  var byRec = {};
  var total = 0;

  vals.forEach(function(r, idx) {
    if (!r[0]) return;
    total++;
    var name = String(r[4] || "Receta");
    var cat = String(r[5] || "Comidas");
    var dur = Number(r[6]) || 0;
    var dt = normalizeDisplayDate(dateTexts[idx][0]);
    if (!byRec[name]) byRec[name] = { cat: cat, cooks: 0, mins: 0, last: "" };
    byRec[name].cooks++;
    byRec[name].mins += dur;
    if (dt > byRec[name].last) byRec[name].last = dt;
  });

  var rows = Object.keys(byRec).sort().map(function(name) {
    var d = byRec[name];
    return [name, d.cat, d.cooks, ((d.cooks / (total || 1)) * 100).toFixed(1) + "%", Number((d.mins / 60).toFixed(1)), d.last];
  });
  if (rows.length > 0) {
    stSh.getRange(2, 6, rows.length, 1).setNumberFormat("@");
    stSh.getRange(2, 1, rows.length, headers.length).setValues(rows);
  }
}
`;
}

function getServiceWorkerSource() {
  return `// Recetario — Service Worker Offline v1 (Auto-actualización + Network-First en app)
const CACHE_NAME = 'recetario-offline-v1';
const PRECACHE_URLS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './js/core.js',
  './js/media.js',
  './js/sync.js',
  './js/views-recipes.js',
  './js/views-cook.js',
  './js/views-diary.js',
  './js/views-main.js',
  './js/views-stats.js',
  './js/kitchen-tools.js',
  './js/share.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.allSettled(
      PRECACHE_URLS.map((url) =>
        fetch(url, { mode: url.startsWith('http') ? 'no-cors' : 'same-origin', cache: 'no-cache' })
          .then((res) => cache.put(url, res))
          .catch(() => {})
      )
    );
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (!url.protocol.startsWith('http')) return;
  if (url.hostname.includes('script.google.com') || url.hostname.includes('script.googleusercontent.com')) return;

  const isSameOrigin = url.origin === self.location.origin;
  const isAppShellFile = isSameOrigin && (
    req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html')
    || url.pathname.endsWith('.js') || url.pathname.endsWith('.css') || url.pathname.endsWith('manifest.json')
  );

  if (isAppShellFile) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const fresh = await fetch(req, { cache: 'no-cache' });
        if (fresh && fresh.status === 200) cache.put(req, fresh.clone());
        return fresh;
      } catch (err) {
        const cached = await cache.match(req)
          || (req.mode === 'navigate' ? (await cache.match('./index.html') || await cache.match('./')) : null);
        return cached || new Response('Sin conexión y sin caché local todavía.', { status: 503 });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(req, { ignoreSearch: false });
    const fetchPromise = fetch(req).then((res) => {
      if (res && (res.status === 200 || res.type === 'opaque')) cache.put(req, res.clone());
      return res;
    }).catch(() => null);
    return cached || (await fetchPromise) || new Response('', { status: 504 });
  })());
});
`;
}

// =========================================================================
// 5. SERVICE WORKER, ACTUALIZACIONES PWA Y NOTAS DE VERSIÓN
// =========================================================================
function showUpdateAvailableBanner() {
  syncState.updateAvailable = true;
  if (swUpdateBannerDismissed || document.getElementById('pwa-update-banner')) return;

  const banner = document.createElement('div');
  banner.id = 'pwa-update-banner';
  banner.className = 'fixed top-20 left-1/2 -translate-x-1/2 z-[60] w-full max-w-md px-3 anim-in';
  banner.innerHTML = `
    <div class="p-3 rounded-2xl toast-milestone flex items-center justify-between gap-2.5 shadow-elevated">
      <div class="flex items-center gap-2 min-w-0">
        <span class="w-2 h-2 rounded-full bg-amber-300 animate-pulse shrink-0"></span>
        <div class="min-w-0">
          <div class="text-xs font-extrabold text-white leading-tight">Nueva versión disponible</div>
          <div class="text-[10.5px] text-amber-100 truncate">Actualiza para aplicar los últimos cambios</div>
        </div>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        <button type="button" id="btn-apply-pwa-update" class="btn-tap px-3 py-1.5 rounded-xl bg-amber-400 text-pine text-xs font-extrabold shadow-xs">
          Actualizar
        </button>
        <button type="button" id="btn-dismiss-pwa-update" class="btn-tap w-7 h-7 rounded-xl bg-white/15 text-white text-xs font-bold flex items-center justify-center" aria-label="Cerrar aviso">✕</button>
      </div>
    </div>
  `;
  document.body.appendChild(banner);

  document.getElementById('btn-apply-pwa-update')?.addEventListener('click', () => {
    if (swRegistrationRef?.waiting) swRegistrationRef.waiting.postMessage({ type: 'SKIP_WAITING' });
    window.location.reload();
  });
  document.getElementById('btn-dismiss-pwa-update')?.addEventListener('click', () => {
    swUpdateBannerDismissed = true;
    banner.remove();
  });
}

function checkSwUpdateThrottled(force = false) {
  if (!swRegistrationRef || typeof swRegistrationRef.update !== 'function') return Promise.resolve(false);
  if (navigator.onLine === false) return Promise.resolve(false);
  const now = Date.now();
  if (!force && now - (syncState.lastSwCheckAt || 0) < 60000) return Promise.resolve(false);
  syncState.lastSwCheckAt = now;
  return swRegistrationRef.update()
    .then(() => {
      if (swRegistrationRef.waiting) {
        swUpdateBannerDismissed = false;
        showUpdateAvailableBanner();
        return true;
      }
      return Boolean(syncState.updateAvailable);
    })
    .catch(() => false);
}

function registerOfflineServiceWorker() {
  if (!('serviceWorker' in navigator)) { syncState.swStatus = 'unsupported'; return; }
  if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
    syncState.swStatus = 'local_file';
    return;
  }

  const hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) {
      swUpdateBannerDismissed = false;
      showUpdateAvailableBanner();
    }
  });

  navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' })
    .then((reg) => {
      swRegistrationRef = reg;
      syncState.swStatus = 'active';
      syncState.lastSwCheckAt = Date.now();
      if (reg.waiting && hadController) showUpdateAvailableBanner();
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) {
            swUpdateBannerDismissed = false;
            showUpdateAvailableBanner();
          }
        });
      });
      if (reg.update) { try { reg.update(); } catch (e) {} }
    })
    .catch(() => { syncState.swStatus = 'error'; });
}

const PATCH_NOTES_HISTORY = [
  {
    version: 'v1.2',
    date: 'Nov 2026',
    headline: 'Multi-Timer en cabecera, Súper sincronizado y Pegado rápido de recetas',
    items: [
      { tag: 'Nuevo', cls: 'is-new', title: 'Cuenta atrás del Multi-Timer en la barra superior', desc: 'Al iniciar cualquier temporizador desde un paso o desde el Centro de Cocina, verás la cuenta atrás en vivo arriba para abrirlo en 1 toque.' },
      { tag: 'Nuevo', cls: 'is-new', title: 'Lista del súper sincronizada con Google Sheets', desc: 'Tus recetas en la lista, artículos sueltos y tachados se sincronizan entre móviles automáticamente.' },
      { tag: 'Nuevo', cls: 'is-new', title: 'Pegado rápido en Nueva receta', desc: 'Pega el texto copiado de TikTok, WhatsApp o una web y la app separa sola ingredientes y pasos.' },
      { tag: 'Mejora', cls: 'is-fix', title: 'Apertura instantánea del Recetario', desc: 'Paginación de 24 en 24 recetas e indexado rápido para entrar al Recetario sin esperas.' },
    ],
  },
  {
    version: 'v1.1',
    date: 'Nov 2026',
    headline: 'Centro de Cocina Bento, 99 recetas, Timers en pasos y rediseño visual',
    items: [
      { tag: 'Nuevo', cls: 'is-new', title: 'Centro de Cocina en Bento Grid (6 herramientas)', desc: '¿Qué cocino hoy? con antojos rápidos, En mi nevera (multi-ingrediente), Lista del súper unificada con suma de cantidades, Multi-Timer (hasta 3 con anillo SVG), Conversor Pro (ml ⇄ g por densidad, Horno → Air Fryer, moldes y tazas) y Chuleta de Cocina.' },
      { tag: 'Nuevo', cls: 'is-new', title: 'Ficha de Receta interactiva + Timers en pasos', desc: 'Pestañas Todo / Ingredientes / Pasos, chips ⏱ clicables dentro de cada paso para lanzar el Multi-Timer al vuelo, Modo Cocina (pantalla siempre encendida), copia de lista escalada y botón + Súper.' },
      { tag: 'Visual', cls: 'is-visual', title: 'Catálogo ampliado a 99 recetas + filtro ⚡ Rápidas', desc: 'Recetas regionales españolas, bebidas y 30 recetas salvavidas de ≤15 min con insignia ⚡, filtro de dificultad y búsqueda multi-ingrediente separada por comas.' },
      { tag: 'Visual', cls: 'is-visual', title: 'Pestaña «Cocinar» compacta y selector vertical', desc: 'Nuevo selector modal vertical con buscador y categorías en lugar del carrusel horizontal, más formulario en cuadrícula Bento más limpio y rápido.' },
    ],
  },
  {
    version: 'v1.0',
    date: 'Nov 2026',
    headline: 'Estreno de Recetario — Cuaderno de Cocina PWA',
    items: [
      { tag: 'Nuevo', cls: 'is-new', title: 'Recetario con fotos, enlaces y escalador', desc: 'Guarda tus recetas con foto de portada comprimida, enlaces de TikTok/YouTube/Instagram/Web, ingredientes tachables con escalador de raciones y pasos interactivos.' },
      { tag: 'Nuevo', cls: 'is-new', title: 'Valoraciones por perfil y Recuento ★', desc: 'Valora cada receta de 1.0 a 5.0 con gesto táctil por perfil, mira el Top 3 y compara notas en el Recuento de Valoraciones.' },
      { tag: 'Visual', cls: 'is-visual', title: 'Estética Editorial Bistró & Hierro Fundido', desc: 'Paleta cálida Espresso, Terracota, Oliva y Azafrán optimizada para iPhone y modo oscuro.' },
      { tag: 'Nuevo', cls: 'is-new', title: 'Sync con Google Sheets + Fotos en Google Drive', desc: 'Respaldo 100 % offline en IndexedDB + cola automática y subida de fotos a la carpeta Recetario_Fotos en tu Drive.' },
    ],
  },
];

function openPatchNotesModal() {
  const latest = PATCH_NOTES_HISTORY[0];
  const bodyHtml = `
    <div class="space-y-4">
      <div class="trophy-hall-hero cover-sheen rounded-[22px] p-4 text-white">
        <div class="flex items-center justify-between gap-2 relative z-10">
          <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
            Versión actual · ${esc(APP_VERSION)}
          </span>
          <span class="text-[10.5px] font-semibold text-white/60">${esc(latest.date)}</span>
        </div>
        <h3 class="font-display text-base font-extrabold leading-snug mt-2.5 relative z-10">${esc(latest.headline)}</h3>
      </div>

      <div class="rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-[#E7E0D4] dark:border-white/10 p-3.5 space-y-3">
        ${latest.items.map((it) => `
          <div class="flex items-start gap-2.5">
            <span class="changelog-tag ${it.cls} mt-0.5">${esc(it.tag)}</span>
            <div class="min-w-0 flex-1">
              <div class="text-xs font-extrabold text-ink dark:text-white leading-snug">${esc(it.title)}</div>
              <p class="text-[11px] text-inkMuted dark:text-white/60 leading-relaxed mt-0.5">${esc(it.desc)}</p>
            </div>
          </div>
        `).join('')}
      </div>

      ${PATCH_NOTES_HISTORY.length > 1 ? `
        <div class="space-y-2 pt-1">
          <div class="text-[10.5px] font-extrabold uppercase tracking-wider text-inkMuted dark:text-white/50 px-0.5">Versiones anteriores</div>
          ${PATCH_NOTES_HISTORY.slice(1).map((prev) => `
            <div class="rounded-2xl bg-canvas/75 dark:bg-surfaceDarkAlt/70 border border-black/[0.06] dark:border-white/[0.08] p-3 space-y-1.5">
              <div class="flex items-center justify-between text-xs font-extrabold text-ink dark:text-white">
                <span>Recetario ${esc(prev.version)}</span>
                <span class="text-[10.5px] font-semibold text-inkMuted dark:text-white/50">${esc(prev.date)}</span>
              </div>
              <p class="text-[11px] text-inkMuted dark:text-white/60 leading-snug">${esc(prev.headline)}</p>
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `;

  openModal({
    title: 'Notas de la versión',
    subtitle: `Recetario ${APP_VERSION} · Cuaderno de Cocina`,
    bodyHtml,
    actions: [{ label: 'Entendido', className: 'btn-tap px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-pine dark:bg-terracotta text-white' }],
  });
}

function openAppsScriptModal() {
  const code = getAppsScriptTemplate();
  const bodyHtml = `
    <div class="space-y-3">
      <div class="p-3 rounded-2xl bg-emeraldBrand/10 border border-emeraldBrand/25 text-xs text-ink dark:text-white/85 leading-relaxed">
        Crea una hoja de cálculo en Google Sheets, abre <strong>Extensiones → Apps Script</strong>, pega este código y pulsa <strong>Implementar → Nueva implementación → Aplicación web</strong> (<em>Ejecutar como: Yo · Quién tiene acceso: Cualquier usuario</em>). Al autorizarlo creará automáticamente las pestañas y la carpeta <code class="font-mono">Recetario_Fotos</code> en tu Drive.
      </div>
      <textarea id="as-rec-textarea" readonly rows="12"
        class="w-full bg-white dark:bg-surfaceDarkAlt border border-[#DFD8CB] dark:border-white/15 rounded-2xl p-3 text-[11px] font-mono text-ink dark:text-emerald-200 outline-none">${esc(code)}</textarea>
    </div>
  `;

  openModal({
    title: 'Google Apps Script v1.1',
    subtitle: 'Sincroniza recetas, cocinados, perfiles y fotos en Drive',
    bodyHtml,
    actions: [
      { label: 'Cerrar' },
      {
        label: 'Copiar código',
        className: 'btn-tap px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-terracotta text-white',
        keepOpen: true,
        onClick: async () => {
          try {
            await navigator.clipboard.writeText(code);
            showToast('Apps Script copiado al portapapeles', 'success');
          } catch (e) {
            const ta = document.getElementById('as-rec-textarea');
            if (ta) { ta.select(); document.execCommand('copy'); }
            showToast('Código copiado', 'success');
          }
        },
      },
    ],
  });
}

// =========================================================================
// 6. BADGES DE CABECERA / NAV Y MODAL DE CONFIGURACIÓN SYNC
// =========================================================================
function renderAppVersionBadge() {
  const hdr = document.querySelector('header.header-pro') || document.querySelector('header');
  const h1 = hdr?.querySelector('h1') || document.getElementById('header-subtitle')?.previousElementSibling;
  if (!h1) return;

  h1.classList.add('flex', 'items-center', 'gap-1.5', 'header-title-text');
  let tag = document.getElementById('app-version-tag');
  if (!tag || tag.tagName !== 'BUTTON') {
    if (tag) tag.remove();
    tag = document.createElement('button');
    tag.type = 'button';
    tag.id = 'app-version-tag';
    h1.appendChild(tag);
  }
  tag.dataset.action = 'open-patch-notes';
  tag.title = 'Ver notas de la versión';
  tag.setAttribute('aria-label', `Ver notas de la versión ${APP_VERSION}`);
  tag.className = 'header-version-pill';
  tag.textContent = APP_VERSION;

  if (hdr) {
    const brandIcon = h1.parentElement?.previousElementSibling;
    if (brandIcon && brandIcon.tagName === 'DIV') brandIcon.classList.add('header-brand-icon');
    document.getElementById('btn-theme-toggle')?.classList.add('header-glass-btn');
    document.getElementById('btn-kitchen-tools')?.classList.add('header-glass-btn');
  }
}

function renderSyncBadge() {
  const btn = document.getElementById('btn-sync-settings');
  const dot = document.getElementById('sync-dot');
  const label = document.getElementById('sync-label');
  if (!btn || !dot || !label) return;

  const pending = getPendingSyncCount();
  if (syncState.connected && pending === 0) {
    btn.className = 'btn-tap header-sync-pill inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all bg-emerald-500/20 border-emerald-300/35 text-emerald-100';
    dot.className = 'w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 shadow-[0_0_8px_rgba(52,211,153,0.9)]';
    label.textContent = 'Sheets activo';
  } else if (syncState.mode === 'connecting') {
    btn.className = 'btn-tap header-sync-pill inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all bg-white/10 border-white/18 text-white/85';
    dot.className = 'w-1.5 h-1.5 rounded-full bg-amber-300 shrink-0 animate-pulse';
    label.textContent = 'Sincronizando...';
  } else if (pending > 0) {
    btn.className = 'btn-tap header-sync-pill inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all bg-amber-400/24 border-amber-300/45 text-amber-100';
    dot.className = 'w-1.5 h-1.5 rounded-full bg-amber-300 shrink-0 animate-pulse';
    label.textContent = `${pending} pend.`;
  } else {
    btn.className = 'btn-tap header-sync-pill inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all bg-amber-400/18 border-amber-300/35 text-amber-100';
    dot.className = 'w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0';
    label.textContent = 'Modo local';
  }
}

function updateNavBadge() {
  const badge = document.getElementById('nav-diary-badge');
  if (!badge) return;
  if (cookHistory.length > 0) {
    badge.textContent = cookHistory.length > 99 ? '99+' : cookHistory.length;
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
}

function openSyncSettingsModal() {
  const currentUrl = syncState.apiUrl || getSavedSheetsUrl();
  const currentPin = syncState.pin || getSavedPin();
  const pendingCount = getPendingSyncCount();

  const pendingBlock = pendingCount > 0 ? `
    <div class="p-3 rounded-2xl bg-amber-500/14 border border-amber-500/35 text-amber-900 dark:text-amber-200 text-xs font-semibold mb-3 flex items-center justify-between gap-2">
      <span>Tienes <strong>${pendingCount}</strong> ${pendingCount === 1 ? 'cambio pendiente' : 'cambios pendientes'} en cola offline.</span>
      ${currentUrl ? `<button type="button" id="btn-flush-pending-modal" class="btn-tap shrink-0 px-2.5 py-1.5 rounded-xl bg-amber-600 text-white text-[11px] font-bold">Subir ahora</button>` : ''}
    </div>
  ` : '';

  const banner = (syncState.connected
    ? `<div class="p-3 rounded-2xl bg-emeraldBrand/12 border border-emeraldBrand/25 text-emeraldBrand dark:text-emerald-300 text-xs font-semibold mb-3">Conectado a Google Sheets + Drive${currentPin ? ' con PIN' : ''}. Tus recetas, fotos y cocinados se sincronizan solos.</div>`
    : `<div class="p-3 rounded-2xl bg-amber-500/12 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs font-semibold mb-3">Modo local activo. Todo se guarda en tu dispositivo (recetas + fotos en IndexedDB).${syncState.errorMessage ? `<div class="mt-1 font-normal opacity-85">${esc(syncState.errorMessage)}</div>` : ''}</div>`) + pendingBlock;

  const bodyHtml = `
    ${banner}
    <div class="space-y-3.5">
      <div>
        <div class="flex items-center justify-between gap-2 mb-1.5">
          <label for="cfg-sheets-url" class="text-xs font-bold text-ink dark:text-white">URL de Google Apps Script (/exec)</label>
          <button type="button" id="btn-test-sheets-url" class="btn-tap text-[11px] font-bold text-terracotta hover:underline">
            Probar enlace ↗
          </button>
        </div>
        <input id="cfg-sheets-url" type="url" value="${esc(currentUrl)}" placeholder="https://script.google.com/macros/s/.../exec"
          class="w-full bg-white dark:bg-surfaceDarkAlt border border-[#DFD8CB] dark:border-white/15 focus:border-terracotta rounded-xl px-3 py-2.5 text-xs font-mono text-ink dark:text-white outline-none" />
      </div>

      <div>
        <label for="cfg-sheets-pin" class="block text-xs font-bold text-ink dark:text-white mb-1.5">PIN secreto (opcional, recomendado)</label>
        <input id="cfg-sheets-pin" type="password" value="${esc(currentPin)}" placeholder="Ej. 4829 o palabra clave"
          class="w-full bg-white dark:bg-surfaceDarkAlt border border-[#DFD8CB] dark:border-white/15 focus:border-terracotta rounded-xl px-3 py-2.5 text-xs text-ink dark:text-white outline-none" />
        <p class="mt-1.5 text-[11px] text-inkMuted dark:text-white/55 leading-relaxed">
          Se guarda solo en tu móvil. Si pones un PIN, escribe el mismo en <code class="font-mono px-1 py-0.5 rounded bg-black/5 dark:bg-white/10">SECRET_PIN</code> dentro de tu Apps Script.
        </p>
      </div>

      <div class="pt-3 border-t border-[#EAE3D7] dark:border-white/10 space-y-2.5">
        <div class="flex items-center justify-between gap-2">
          <div>
            <div class="text-xs font-bold text-ink dark:text-white">Google Sheets + Fotos en Drive</div>
            <div class="text-[10.5px] text-inkMuted dark:text-white/55">
              ${syncState.catalogSupported === true
                ? (syncState.catalogDirty ? 'Cambios locales pendientes de subir' : 'Recetario, perfiles y fotos sincronizados ✓')
                : 'Copia el Apps Script v1.1 para conectar tu hoja y Drive'}
            </div>
          </div>
          <button type="button" id="btn-open-as-rec" class="btn-tap shrink-0 px-2.5 py-1.5 rounded-xl bg-terracotta/12 text-terracotta text-[11px] font-extrabold">
            Apps Script v1.1
          </button>
        </div>
        ${syncState.connected ? `
          <button type="button" id="btn-push-catalog-now" class="btn-tap w-full py-2 px-3 rounded-xl bg-white dark:bg-surfaceDarkAlt border border-[#DFD8CB] dark:border-white/15 text-xs font-bold text-ink dark:text-white">
            Sincronizar recetario y fotos ahora
          </button>
        ` : ''}
      </div>

      <div class="pt-3 border-t border-[#EAE3D7] dark:border-white/10 space-y-2">
        <div class="flex items-center justify-between gap-2">
          <div>
            <div class="text-xs font-bold text-ink dark:text-white">Modo 100 % Offline (PWA)</div>
            <div class="text-[10.5px] text-inkMuted dark:text-white/55">
              ${syncState.swStatus === 'active'
                ? 'Service Worker activo · funciona sin cobertura ✓'
                : syncState.swStatus === 'local_file'
                  ? 'Disponible al abrir desde tu web HTTPS (GitHub Pages)'
                  : 'Sube sw.js junto a index.html para caché offline total'}
            </div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" id="btn-check-pwa-update" class="btn-tap px-2.5 py-1.5 rounded-xl bg-emeraldBrand/12 text-emeraldBrand dark:text-emerald-300 text-[11px] font-extrabold">
              Buscar versión
            </button>
            <button type="button" id="btn-download-sw" class="btn-tap px-2.5 py-1.5 rounded-xl bg-canvas dark:bg-surfaceDarkAlt border border-black/[0.08] dark:border-white/15 text-[11px] font-bold text-ink dark:text-white">
              sw.js
            </button>
          </div>
        </div>
      </div>

      <div class="pt-3 border-t border-[#EAE3D7] dark:border-white/10">
        <div class="text-xs font-bold text-ink dark:text-white mb-2">Copia de seguridad local (incluye fotos)</div>
        <div class="grid grid-cols-2 gap-2">
          <button type="button" id="btn-export-json" class="btn-tap py-2 px-3 rounded-xl bg-white dark:bg-surfaceDarkAlt border border-[#DFD8CB] dark:border-white/15 text-xs font-bold text-ink dark:text-white">Exportar JSON</button>
          <label class="btn-tap py-2 px-3 rounded-xl bg-white dark:bg-surfaceDarkAlt border border-[#DFD8CB] dark:border-white/15 text-xs font-bold text-ink dark:text-white text-center cursor-pointer">
            Importar JSON
            <input id="input-import-json" type="file" accept=".json,application/json" class="hidden" />
          </label>
        </div>
      </div>
    </div>
  `;

  openModal({
    title: 'Sincronización y Datos',
    subtitle: `Recetario ${APP_VERSION} · Google Sheets + Drive + respaldo local`,
    bodyHtml,
    actions: [
      { label: 'Cerrar' },
      {
        label: 'Guardar y conectar',
        className: 'btn-tap px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-pine dark:bg-terracotta text-white',
        keepOpen: true,
        onClick: async () => {
          const urlVal = normalizeExecUrl(document.getElementById('cfg-sheets-url')?.value || '');
          const pinVal = (document.getElementById('cfg-sheets-pin')?.value || '').trim();
          try { localStorage.setItem(KEYS.SHEETS_PIN, pinVal); } catch (e) {}
          syncState.pin = pinVal;

          if (!urlVal) {
            try { localStorage.removeItem(KEYS.SHEETS_URL); } catch (e) {}
            syncState.apiUrl = '';
            closeModal();
            activateLocalMode('URL borrada. Trabajando en modo local.');
            showToast('Cambiado a modo local', 'neutral');
            return;
          }
          if (!isValidExecUrl(urlVal)) {
            showToast('La URL debe empezar por script.google.com y terminar en /exec', 'danger');
            return;
          }
          try { localStorage.setItem(KEYS.SHEETS_URL, urlVal); } catch (e) {}
          syncState.apiUrl = urlVal;
          closeModal();
          showToast('Conectando con Google Sheets...', 'neutral');
          await syncFromSheets({ silent: false });
        },
      },
    ],
  });

  setTimeout(() => {
    document.getElementById('btn-test-sheets-url')?.addEventListener('click', () => {
      const raw = normalizeExecUrl(document.getElementById('cfg-sheets-url')?.value || '');
      const p = (document.getElementById('cfg-sheets-pin')?.value || '').trim();
      if (!isValidExecUrl(raw)) { showToast('Pega primero una URL válida terminada en /exec', 'danger'); return; }
      window.open(`${raw}?t=${Date.now()}${p ? `&pin=${encodeURIComponent(p)}` : ''}`, '_blank', 'noopener,noreferrer');
    });

    document.getElementById('btn-flush-pending-modal')?.addEventListener('click', async () => {
      closeModal();
      showToast('Subiendo cola pendiente...', 'neutral');
      await syncFromSheets({ silent: false });
    });

    document.getElementById('btn-open-as-rec')?.addEventListener('click', () => {
      pushCurrentModalToStack(() => openSyncSettingsModal());
      openAppsScriptModal();
    });

    document.getElementById('btn-push-catalog-now')?.addEventListener('click', async () => {
      showToast('Sincronizando recetario y fotos...', 'neutral');
      await syncFromSheets({ silent: false });
    });

    document.getElementById('btn-check-pwa-update')?.addEventListener('click', async () => {
      showToast('Comprobando actualizaciones...', 'neutral');
      const found = await checkSwUpdateThrottled(true);
      if (!found) showToast(`Ya tienes la última versión (${APP_VERSION})`, 'success');
    });

    document.getElementById('btn-download-sw')?.addEventListener('click', () => {
      const blob = new Blob([getServiceWorkerSource()], { type: 'application/javascript' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'sw.js';
      a.click();
      showToast('sw.js descargado', 'success');
    });

    document.getElementById('btn-export-json')?.addEventListener('click', async () => {
      const localPhotos = typeof getAllLocalPhotos === 'function' ? await getAllLocalPhotos() : [];
      const payload = {
        app: 'Recetario',
        version: APP_VERSION,
        exportedAt: new Date().toISOString(),
        recipes,
        deletedRecipeIds,
        userProfiles,
        cookHistory,
        localPhotos,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `recetario_backup_${todayISO()}.json`;
      a.click();
      showToast('Copia JSON descargada', 'success');
    });

    document.getElementById('input-import-json')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (Array.isArray(parsed.localPhotos) && typeof saveLocalPhoto === 'function') {
            for (const ph of parsed.localPhotos) {
              if (ph && ph.id && ph.dataUrl) await saveLocalPhoto(ph.id, ph.dataUrl, ph);
            }
          }
          if (Array.isArray(parsed.recipes) && parsed.recipes.length) {
            recipes = parsed.recipes;
            migrateRecipeRatingsToProfiles(recipes);
            saveRecipesLocal();
          }
          if (Array.isArray(parsed.deletedRecipeIds)) {
            deletedRecipeIds = parsed.deletedRecipeIds;
            saveDeletedRecipesLocal();
          }
          if (parsed.userProfiles && typeof parsed.userProfiles === 'object' && !Array.isArray(parsed.userProfiles)) {
            userProfiles = parsed.userProfiles;
            saveProfilesLocal();
          }
          if (Array.isArray(parsed.cookHistory)) {
            cookHistory = parsed.cookHistory;
            saveHistoryLocal();
            rebuildFrequentDinersFromHistory();
          }
          closeModal();
          updateNavBadge();
          if (typeof renderActiveTab === 'function') renderActiveTab();
          showToast('Copia importada correctamente', 'success');
        } catch (err) {
          showToast('Archivo JSON no válido', 'danger');
        }
      };
      reader.readAsText(file);
    });
  }, 20);
}
