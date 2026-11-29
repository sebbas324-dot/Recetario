// =========================================================================
// RECETARIO v1.0 — Módulo Multimedia (IndexedDB Fotos, Compresor y Enlaces)
// =========================================================================
const MEDIA_DB_NAME = 'recetario_media_db_v1';
const MEDIA_STORE_NAME = 'photos';
const photoMemoryCache = new Map();
let _mediaDbPromise = null;

function openMediaDb() {
  if (_mediaDbPromise) return _mediaDbPromise;
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  _mediaDbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(MEDIA_DB_NAME, 1);
      req.onupgradeneeded = (ev) => {
        const db = ev.target.result;
        if (!db.objectStoreNames.contains(MEDIA_STORE_NAME)) {
          db.createObjectStore(MEDIA_STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch (e) {
      resolve(null);
    }
  });
  return _mediaDbPromise;
}

async function saveLocalPhoto(id, dataUrl, meta = {}) {
  const cleanId = String(id || '').trim();
  if (!cleanId || !dataUrl) return false;
  photoMemoryCache.set(cleanId, dataUrl);
  const db = await openMediaDb();
  if (!db) return true;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(MEDIA_STORE_NAME, 'readwrite');
      const store = tx.objectStore(MEDIA_STORE_NAME);
      store.put({
        id: cleanId,
        dataUrl,
        mimeType: meta.mimeType || 'image/jpeg',
        width: Number(meta.width) || 0,
        height: Number(meta.height) || 0,
        bytes: Number(meta.bytes) || dataUrl.length,
        updatedAtMs: Date.now(),
      });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (e) {
      resolve(false);
    }
  });
}

async function getLocalPhoto(id) {
  const cleanId = String(id || '').trim();
  if (!cleanId) return null;
  if (photoMemoryCache.has(cleanId)) return photoMemoryCache.get(cleanId);
  const db = await openMediaDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(MEDIA_STORE_NAME, 'readonly');
      const req = tx.objectStore(MEDIA_STORE_NAME).get(cleanId);
      req.onsuccess = () => {
        const dataUrl = req.result?.dataUrl || null;
        if (dataUrl) photoMemoryCache.set(cleanId, dataUrl);
        resolve(dataUrl);
      };
      req.onerror = () => resolve(null);
    } catch (e) {
      resolve(null);
    }
  });
}

async function deleteLocalPhoto(id) {
  const cleanId = String(id || '').trim();
  if (!cleanId) return false;
  photoMemoryCache.delete(cleanId);
  const db = await openMediaDb();
  if (!db) return true;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(MEDIA_STORE_NAME, 'readwrite');
      tx.objectStore(MEDIA_STORE_NAME).delete(cleanId);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (e) {
      resolve(false);
    }
  });
}

async function getAllLocalPhotos() {
  const db = await openMediaDb();
  if (!db) {
    return Array.from(photoMemoryCache.entries()).map(([id, dataUrl]) => ({ id, dataUrl }));
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(MEDIA_STORE_NAME, 'readonly');
      const req = tx.objectStore(MEDIA_STORE_NAME).getAll();
      req.onsuccess = () => {
        const list = Array.isArray(req.result) ? req.result : [];
        list.forEach((item) => {
          if (item && item.id && item.dataUrl) photoMemoryCache.set(item.id, item.dataUrl);
        });
        resolve(list);
      };
      req.onerror = () => resolve([]);
    } catch (e) {
      resolve([]);
    }
  });
}

async function preloadAllLocalPhotos() {
  try {
    await getAllLocalPhotos();
  } catch (e) {}
}

function isValidPhotoUrl(url) {
  const s = String(url || '').trim();
  return /^https?:\/\/.+/i.test(s) || /^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(s);
}

function getImmediatePhotoSrc(photoObj) {
  if (!photoObj) return '';
  if (typeof photoObj === 'string') return isValidPhotoUrl(photoObj) ? photoObj.trim() : '';
  if (photoObj.localKey && photoMemoryCache.has(photoObj.localKey)) {
    return photoMemoryCache.get(photoObj.localKey);
  }
  if (photoObj.url && isValidPhotoUrl(photoObj.url)) {
    return photoObj.url.trim();
  }
  return '';
}

function hasPhotoRef(photoObj) {
  if (!photoObj) return false;
  if (typeof photoObj === 'string') return isValidPhotoUrl(photoObj);
  return Boolean((photoObj.localKey && String(photoObj.localKey).trim()) || isValidPhotoUrl(photoObj.url));
}

function renderPhotoImgAttrs(photoObj, fallbackClass = '') {
  if (!hasPhotoRef(photoObj)) return '';
  const src = getImmediatePhotoSrc(photoObj);
  const localKey = typeof photoObj === 'object' ? (photoObj.localKey || '') : '';
  const remoteUrl = typeof photoObj === 'object' ? (photoObj.url || '') : (typeof photoObj === 'string' ? photoObj : '');
  return `src="${esc(src || remoteUrl)}" data-photo-key="${esc(localKey)}" data-photo-fallback="${esc(remoteUrl)}" class="${fallbackClass}" loading="lazy"`;
}

async function hydratePhotoElements(rootEl = document) {
  if (!rootEl || !rootEl.querySelectorAll) return;
  const imgs = Array.from(rootEl.querySelectorAll('img[data-photo-key]'));
  if (imgs.length === 0) return;

  await Promise.all(imgs.map(async (img) => {
    const key = (img.dataset.photoKey || '').trim();
    const fallbackUrl = (img.dataset.photoFallback || '').trim();
    if (key) {
      const localData = await getLocalPhoto(key);
      if (localData) {
        if (img.getAttribute('src') !== localData) img.src = localData;
        return;
      }
    }
    if (fallbackUrl && !img.getAttribute('src')) {
      img.src = fallbackUrl;
    }
  }));
}

function compressImageFile(file, { maxWidth = 760, maxHeight = 760, quality = 0.74 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type || !file.type.startsWith('image/')) {
      reject(new Error('El archivo seleccionado no es una imagen válida.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagen no compatible en este navegador.'));
      img.onload = () => {
        try {
          let w = img.naturalWidth || img.width || 1;
          let h = img.naturalHeight || img.height || 1;
          const ratio = Math.min(1, maxWidth / w, maxHeight / h);
          const outW = Math.max(1, Math.round(w * ratio));
          const outH = Math.max(1, Math.round(h * ratio));

          const canvas = document.createElement('canvas');
          canvas.width = outW;
          canvas.height = outH;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#160D0A';
          ctx.fillRect(0, 0, outW, outH);
          ctx.drawImage(img, 0, 0, outW, outH);

          let dataUrl = canvas.toDataURL('image/jpeg', quality);
          // Si sigue superando ~115 KB, aplica una segunda pasada ligeramente más compacta
          if (dataUrl.length > 155000) {
            dataUrl = canvas.toDataURL('image/jpeg', 0.60);
          }

          const bytes = Math.round((dataUrl.length * 3) / 4);
          resolve({
            dataUrl,
            width: outW,
            height: outH,
            bytes,
            mimeType: 'image/jpeg',
          });
        } catch (err) {
          reject(err);
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// =========================================================================
// DETECTOR Y RENDERIZADOR DE ENLACES DE RECETAS (TIKTOK / YOUTUBE / IG / WEB)
// =========================================================================
function detectLinkPlatform(urlStr) {
  const low = String(urlStr || '').toLowerCase();
  if (low.includes('tiktok.com') || low.includes('vm.tiktok.')) return 'tiktok';
  if (low.includes('youtube.com') || low.includes('youtu.be')) return 'youtube';
  if (low.includes('instagram.com') || low.includes('instagr.am')) return 'instagram';
  return 'web';
}

function normalizeRecipeUrl(raw) {
  let s = String(raw || '').trim();
  if (!s) return '';
  if (!/^https?:\/\//i.test(s)) {
    s = 'https://' + s;
  }
  try {
    const parsed = new URL(s);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return parsed.href;
  } catch (e) {
    return '';
  }
}

function parseRecipeLink(rawUrl, customLabel = '') {
  const url = normalizeRecipeUrl(rawUrl);
  if (!url) return null;
  const platform = detectLinkPlatform(url);
  let label = String(customLabel || '').trim();
  if (!label) {
    if (platform === 'tiktok') label = 'Vídeo TikTok';
    else if (platform === 'youtube') label = 'Vídeo YouTube';
    else if (platform === 'instagram') label = 'Post Instagram';
    else {
      try {
        label = new URL(url).hostname.replace(/^www\./, '');
      } catch (e) {
        label = 'Enlace web';
      }
    }
  }
  return { label: label.slice(0, 40), url, platform };
}

function linkPlatformIconSvg(platform, cls = 'w-3.5 h-3.5') {
  if (platform === 'tiktok') {
    return `<svg class="${cls} shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5"/></svg>`;
  }
  if (platform === 'youtube') {
    return `<svg class="${cls} shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="4"/><polygon points="10,9 16,12 10,15" fill="currentColor" stroke="none"/></svg>`;
  }
  if (platform === 'instagram') {
    return `<svg class="${cls} shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>`;
  }
  return `<svg class="${cls} shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>`;
}

function renderRecipeLinkChipHtml(link, { removable = false, removeAttr = '' } = {}) {
  if (!link || !link.url) return '';
  const platform = link.platform || detectLinkPlatform(link.url);
  const cls = `is-${platform}`;
  if (removable) {
    return `
      <span class="link-chip ${cls}">
        ${linkPlatformIconSvg(platform, 'w-3.5 h-3.5')}
        <a href="${esc(link.url)}" target="_blank" rel="noopener noreferrer" class="truncate max-w-[160px] hover:underline">${esc(link.label || 'Enlace')}</a>
        <button type="button" ${removeAttr} class="btn-tap ml-0.5 opacity-75 hover:opacity-100 font-extrabold" aria-label="Quitar enlace">✕</button>
      </span>
    `;
  }
  return `
    <a href="${esc(link.url)}" target="_blank" rel="noopener noreferrer" class="link-chip ${cls} btn-tap">
      ${linkPlatformIconSvg(platform, 'w-3.5 h-3.5')}
      <span class="truncate max-w-[160px]">${esc(link.label || 'Ver enlace')}</span>
      <span class="text-[10px] opacity-70">↗</span>
    </a>
  `;
}
