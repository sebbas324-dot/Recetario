// =========================================================================
// RECETARIO v1.0 — Módulo Lazy: Tarjetas PNG Compartibles (Canvas 2D HD 1080px)
// =========================================================================

function canvasRoundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function canvasTruncateText(ctx, text, maxW) {
  const s = String(text || '');
  if (ctx.measureText(s).width <= maxW) return s;
  let out = s;
  while (out.length > 1 && ctx.measureText(out + '…').width > maxW) {
    out = out.slice(0, -1);
  }
  return out + '…';
}

function canvasDrawCoverImage(ctx, img, x, y, w, h) {
  const iw = img.naturalWidth || img.width || 1;
  const ih = img.naturalHeight || img.height || 1;
  const scale = Math.max(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = x + (w - dw) / 2;
  const dy = y + (h - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);
}

function canvasDrawBrandCloche(ctx, cx, cy, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.25, r * 0.78, Math.PI, 0, false);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#FAF6F0';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.65, r * 0.16, 0, Math.PI * 2);
  ctx.fillStyle = '#FBBF24';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx - r * 0.92, cy + r * 0.48);
  ctx.lineTo(cx + r * 0.92, cy + r * 0.48);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#FBBF24';
  ctx.stroke();
  ctx.restore();
}

function loadRecipeIconImage(iconName, colorHex = '#FFFFFF', size = 280) {
  return new Promise((resolve) => {
    try {
      const rawSvg = recipeIconSvg(iconName || 'pan', '');
      const innerMatch = rawSvg.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
      if (!innerMatch) { resolve(null); return; }
      const inner = innerMatch[1].replace(/currentColor/g, colorHex);
      const fullSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none">${inner}</svg>`;
      const img = new Image();
      let doneFlag = false;
      const done = (v) => { if (!doneFlag) { doneFlag = true; resolve(v); } };
      img.onload = () => done(img);
      img.onerror = () => done(null);
      setTimeout(() => done(null), 650);
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(fullSvg);
    } catch (e) {
      resolve(null);
    }
  });
}

async function loadPhotoForCanvas(photoObj) {
  if (!hasPhotoRef(photoObj)) return null;
  let src = '';
  if (typeof photoObj === 'object' && photoObj.localKey && typeof getLocalPhoto === 'function') {
    src = (await getLocalPhoto(photoObj.localKey)) || '';
  }
  if (!src) src = getImmediatePhotoSrc(photoObj);
  if (!src) return null;

  return new Promise((resolve) => {
    const img = new Image();
    if (!src.startsWith('data:')) img.crossOrigin = 'anonymous';
    let settled = false;
    const done = (v) => { if (!settled) { settled = true; resolve(v); } };
    img.onload = () => done(img);
    img.onerror = () => done(null);
    setTimeout(() => done(null), 1500);
    img.src = src;
  });
}

async function shareOrDownloadCanvasPng(canvas, filename, shareTitle, forceDownload = false) {
  return new Promise((resolve) => {
    try {
      canvas.toBlob(async (blob) => {
        if (!blob) {
          showToast('No se pudo generar la imagen PNG', 'danger');
          resolve(false);
          return;
        }
        const file = new File([blob], filename, { type: 'image/png' });
        if (!forceDownload && navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({ title: shareTitle, files: [file] });
            resolve(true);
            return;
          } catch (err) {
            if (err && err.name === 'AbortError') { resolve(false); return; }
          }
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        showToast('Tarjeta PNG descargada', 'success');
        resolve(true);
      }, 'image/png');
    } catch (secErr) {
      showToast('Foto externa bloqueada por CORS; quita URL externa para exportar', 'danger');
      resolve(false);
    }
  });
}

// =========================================================================
// 1. TARJETA PNG DE UN COCINADO (CON FOTO DEL PLATO)
// =========================================================================
function buildCookCardCanvas(log, photoImg = null, iconImg = null) {
  const r = getRecipeById(log.recipeId);
  const hasNote = Boolean((log.tweaks || '').trim());
  const hasPhoto = Boolean(photoImg);
  const W = 1080;
  const headerH = hasPhoto ? 560 : 300;
  const H = headerH + 340 + (hasNote ? 136 : 0) + 110;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Fondo espresso profundo
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#160D0A');
  bg.addColorStop(0.55, '#241510');
  bg.addColorStop(1, '#100907');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W * 0.16, 120, 20, W * 0.16, 120, 620);
  glow.addColorStop(0, (r.color || '#C2412D') + '77');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  canvasRoundRect(ctx, 36, 36, W - 72, H - 72, 44);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Portada (foto real o degradado editorial)
  ctx.save();
  canvasRoundRect(ctx, 64, 68, W - 128, headerH, 36);
  ctx.clip();

  if (hasPhoto) {
    canvasDrawCoverImage(ctx, photoImg, 64, 68, W - 128, headerH);
    const veil = ctx.createLinearGradient(0, 68, 0, 68 + headerH);
    veil.addColorStop(0, 'rgba(16,9,7,0.48)');
    veil.addColorStop(0.45, 'rgba(16,9,7,0.12)');
    veil.addColorStop(1, 'rgba(16,9,7,0.88)');
    ctx.fillStyle = veil;
    ctx.fillRect(64, 68, W - 128, headerH);
  } else {
    const hdrGrad = ctx.createLinearGradient(64, 68, W - 64, 68 + headerH);
    hdrGrad.addColorStop(0, r.color || '#C2412D');
    hdrGrad.addColorStop(1, r.color2 || '#7F2316');
    ctx.fillStyle = hdrGrad;
    ctx.fillRect(64, 68, W - 128, headerH);
    if (iconImg) {
      ctx.save();
      ctx.globalAlpha = 0.15;
      ctx.translate(W - 170, 68 + headerH - 72);
      ctx.rotate(-10 * Math.PI / 180);
      ctx.drawImage(iconImg, -124, -124, 248, 248);
      ctx.restore();
    }
  }
  ctx.restore();

  canvasRoundRect(ctx, 64, 68, W - 128, headerH, 36);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Etiqueta superior + fecha
  ctx.font = '800 22px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillStyle = '#FDE68A';
  ctx.fillText((log.category || r.category || 'RECETARIO').toUpperCase(), 106, 124);

  ctx.textAlign = 'right';
  ctx.font = '700 24px Inter, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  ctx.fillText(formatDisplayDate(log.date, log.createdAtMs), W - 106, 124);
  ctx.textAlign = 'left';

  // Título sobre la base de la portada
  const titleBaseY = 68 + headerH - 42;
  ctx.font = '800 54px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(canvasTruncateText(ctx, log.recipeName, W - 212), 106, titleBaseY - 38);

  ctx.font = '600 25px Inter, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  const subParts = [];
  if (log.duration) subParts.push(`${log.duration} min`);
  if (log.servingsMade) subParts.push(`${log.servingsMade} raciones`);
  if (log.methodUsed) subParts.push(log.methodUsed);
  ctx.fillText(subParts.join('  ·  '), 106, titleBaseY + 6);

  // Bloque central: Comensales + Nota
  let curY = 68 + headerH + 34;
  canvasRoundRect(ctx, 64, curY, W - 128, 168, 30);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(252,211,77,0.34)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = '800 20px Inter, sans-serif';
  ctx.fillStyle = '#FCD34D';
  ctx.fillText('EN LA MESA', 104, curY + 52);

  ctx.font = '800 38px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  const dinersTxt = (log.diners || []).join(', ') || DEFAULT_OWNER_NAME;
  ctx.fillText(canvasTruncateText(ctx, dinersTxt, W - 400), 104, curY + 114);

  const starScore = log.batchRating > 0 ? formatStarRating(log.batchRating) : formatAverageRating(getRecipeAverageRating(r).avg);
  if (starScore) {
    ctx.textAlign = 'right';
    ctx.font = '800 52px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillStyle = '#FBBF24';
    ctx.fillText(`★ ${starScore}`, W - 104, curY + 108);
    ctx.textAlign = 'left';
  }

  curY += 200;

  if (hasNote) {
    canvasRoundRect(ctx, 64, curY, W - 128, 108, 24);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fill();
    ctx.fillStyle = '#E8755E';
    ctx.fillRect(64, curY + 20, 6, 68);
    ctx.font = 'italic 500 25px Inter, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(canvasTruncateText(ctx, `"${log.tweaks.trim()}"`, W - 180), 98, curY + 64);
  }

  // Pie de marca
  const footY = H - 72;
  canvasDrawBrandCloche(ctx, 94, footY - 8, 22);
  ctx.font = '800 24px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fillText('Recetario', 132, footY);
  ctx.textAlign = 'right';
  ctx.font = '600 22px Inter, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.48)';
  ctx.fillText('Cuaderno de Cocina', W - 76, footY);
  ctx.textAlign = 'left';

  return canvas;
}

// =========================================================================
// 2. TARJETA PNG DE UNA RECETA (PORTADA + INGREDIENTES)
// =========================================================================
function buildRecipeCardCanvas(recipe, photoImg = null, iconImg = null) {
  const ings = (Array.isArray(recipe.ingredients) ? recipe.ingredients : []).slice(0, 10);
  const hasPhoto = Boolean(photoImg);
  const W = 1080;
  const headerH = hasPhoto ? 500 : 280;
  const ingBlockH = 92 + Math.max(1, ings.length) * 52 + 34;
  const H = headerH + 210 + ingBlockH + 110;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#160D0A');
  bg.addColorStop(0.55, '#241510');
  bg.addColorStop(1, '#100907');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  canvasRoundRect(ctx, 36, 36, W - 72, H - 72, 44);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Cabecera
  ctx.save();
  canvasRoundRect(ctx, 64, 68, W - 128, headerH, 36);
  ctx.clip();
  if (hasPhoto) {
    canvasDrawCoverImage(ctx, photoImg, 64, 68, W - 128, headerH);
    const veil = ctx.createLinearGradient(0, 68, 0, 68 + headerH);
    veil.addColorStop(0, 'rgba(16,9,7,0.45)');
    veil.addColorStop(0.45, 'rgba(16,9,7,0.12)');
    veil.addColorStop(1, 'rgba(16,9,7,0.88)');
    ctx.fillStyle = veil;
    ctx.fillRect(64, 68, W - 128, headerH);
  } else {
    const hdrGrad = ctx.createLinearGradient(64, 68, W - 64, 68 + headerH);
    hdrGrad.addColorStop(0, recipe.color || '#C2412D');
    hdrGrad.addColorStop(1, recipe.color2 || '#7F2316');
    ctx.fillStyle = hdrGrad;
    ctx.fillRect(64, 68, W - 128, headerH);
    if (iconImg) {
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.translate(W - 170, 68 + headerH - 68);
      ctx.rotate(-10 * Math.PI / 180);
      ctx.drawImage(iconImg, -120, -120, 240, 240);
      ctx.restore();
    }
  }
  ctx.restore();

  canvasRoundRect(ctx, 64, 68, W - 128, headerH, 36);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = '800 22px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillStyle = '#FDE68A';
  ctx.fillText(`RECETA  ·  ${(recipe.category || 'COCINA').toUpperCase()}`, 106, 124);

  const avgInfo = getRecipeAverageRating(recipe);
  if (avgInfo.count > 0) {
    ctx.textAlign = 'right';
    ctx.font = '800 32px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillStyle = '#FBBF24';
    ctx.fillText(`★ ${formatAverageRating(avgInfo.avg)}`, W - 106, 128);
    ctx.textAlign = 'left';
  }

  const baseY = 68 + headerH - 40;
  ctx.font = '800 52px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(canvasTruncateText(ctx, recipe.name, W - 212), 106, baseY - 36);

  ctx.font = '600 24px Inter, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  const metaLine = `${getRecipeTotalMin(recipe)} min  ·  ${recipe.servings || 2} raciones  ·  ${recipe.difficulty || 'Fácil'}${Array.isArray(recipe.methods) && recipe.methods.length ? `  ·  ${recipe.methods.join(', ')}` : ''}`;
  ctx.fillText(canvasTruncateText(ctx, metaLine, W - 212), 106, baseY + 6);

  // Bloque de ingredientes
  let curY = 68 + headerH + 34;
  canvasRoundRect(ctx, 64, curY, W - 128, ingBlockH, 30);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.11)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.font = '800 22px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillStyle = '#FCD34D';
  ctx.fillText(`INGREDIENTES (${recipe.servings || 2} RACIONES)`, 104, curY + 56);

  if (ings.length > 0) {
    ings.forEach((ing, i) => {
      const y = curY + 108 + i * 52;
      const isObj = ing && typeof ing === 'object';
      const itemTxt = isObj ? ing.item : String(ing);
      const qTxt = isObj ? [formatScaledQty(ing.qty, 1), ing.unit || ''].filter(Boolean).join(' ') : '';

      ctx.beginPath();
      ctx.arc(112, y - 9, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#E8755E';
      ctx.fill();

      ctx.font = '600 26px Inter, sans-serif';
      ctx.fillStyle = '#FAF6F0';
      ctx.fillText(canvasTruncateText(ctx, itemTxt, W - 380), 134, y);

      if (qTxt) {
        ctx.textAlign = 'right';
        ctx.font = '800 26px "Plus Jakarta Sans", Inter, sans-serif';
        ctx.fillStyle = '#FBBF24';
        ctx.fillText(qTxt, W - 104, y);
        ctx.textAlign = 'left';
      }
    });
  } else {
    ctx.font = '500 24px Inter, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText(recipe.tagline || 'Receta rápida guardada en tu Recetario.', 104, curY + 110);
  }

  const footY = H - 72;
  canvasDrawBrandCloche(ctx, 94, footY - 8, 22);
  ctx.font = '800 24px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fillText('Recetario', 132, footY);
  ctx.textAlign = 'right';
  ctx.font = '600 22px Inter, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.48)';
  ctx.fillText('Cuaderno de Cocina', W - 76, footY);
  ctx.textAlign = 'left';

  return canvas;
}

// =========================================================================
// 3. TARJETA PNG DE RESUMEN DE COCINA (MES / AÑO / HISTÓRICO)
// =========================================================================
function buildKitchenRecapCanvas({ title, subtitle, logs }) {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#160D0A');
  bg.addColorStop(0.5, '#261611');
  bg.addColorStop(1, '#2D1D0D');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const glowA = ctx.createRadialGradient(140, 140, 20, 140, 140, 620);
  glowA.addColorStop(0, 'rgba(194, 65, 45, 0.40)');
  glowA.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glowA;
  ctx.fillRect(0, 0, W, H);

  const glowB = ctx.createRadialGradient(W - 120, H - 220, 20, W - 120, H - 220, 580);
  glowB.addColorStop(0, 'rgba(217, 138, 28, 0.28)');
  glowB.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glowB;
  ctx.fillRect(0, 0, W, H);

  canvasRoundRect(ctx, 36, 36, W - 72, H - 72, 44);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.stroke();

  canvasDrawBrandCloche(ctx, 102, 112, 26);
  ctx.font = '800 24px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillStyle = '#FCD34D';
  ctx.fillText('RECETARIO · RESUMEN', 148, 120);

  ctx.font = '800 62px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(canvasTruncateText(ctx, title, W - 140), 74, 214);

  ctx.font = '600 26px Inter, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.70)';
  ctx.fillText(canvasTruncateText(ctx, subtitle, W - 140), 74, 258);

  const totalCooks = logs.length;
  const totalMins = logs.reduce((s, l) => s + (Number(l.duration) || 0), 0);
  const totalHours = (totalMins / 60).toFixed(1);
  const uniqueRec = new Set(logs.map((l) => l.recipeId)).size;
  const rank = computeChefRank(logs);

  const kpis = [
    { label: 'PLATOS', val: String(totalCooks), accent: '#F59E88' },
    { label: 'HORAS', val: `${totalHours}h`, accent: '#60A5FA' },
    { label: 'RECETAS', val: String(uniqueRec), accent: '#86EFAC' },
    { label: 'RANGO', val: `Nv. ${rank.level}`, accent: '#FBBF24' },
  ];

  const cardW = (W - 148 - 36) / 4;
  kpis.forEach((k, i) => {
    const x = 74 + i * (cardW + 12);
    const y = 304;
    canvasRoundRect(ctx, x, y, cardW, 146, 26);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.11)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = '800 18px Inter, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    ctx.fillText(k.label, x + 22, y + 44);

    ctx.font = '800 46px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillStyle = k.accent;
    ctx.fillText(k.val, x + 22, y + 112);
  });

  // Top 5 recetas más cocinadas
  const rCounts = {};
  logs.forEach((l) => { rCounts[l.recipeId] = (rCounts[l.recipeId] || 0) + 1; });
  const topRecs = Object.entries(rCounts)
    .map(([rid, c]) => ({ recipe: getRecipeById(rid), count: c }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  const maxCooks = Math.max(1, ...topRecs.map((x) => x.count));

  let curY = 498;
  ctx.font = '800 24px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.90)';
  ctx.fillText('TOP RECETAS COCINADAS', 74, curY);
  curY += 24;

  canvasRoundRect(ctx, 74, curY, W - 148, 392, 30);
  ctx.fillStyle = 'rgba(255,255,255,0.055)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  topRecs.forEach((item, idx) => {
    const ry = curY + 46 + idx * 70;
    ctx.font = '800 22px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillText(`#${idx + 1}`, 106, ry);

    ctx.font = '700 26px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(canvasTruncateText(ctx, item.recipe.name, 510), 158, ry);

    ctx.textAlign = 'right';
    ctx.font = '800 24px Inter, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(`${item.count}×`, W - 108, ry);
    ctx.textAlign = 'left';

    const barX = 158, barY = ry + 14, barW = W - 266;
    canvasRoundRect(ctx, barX, barY, barW, 12, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fill();
    canvasRoundRect(ctx, barX, barY, Math.max(24, Math.round((item.count / maxCooks) * barW)), 12, 6);
    ctx.fillStyle = item.recipe.color || '#C2412D';
    ctx.fill();
  });

  // Top 3 categorías
  const catMap = {};
  logs.forEach((l) => {
    const cat = l.category || getRecipeById(l.recipeId).category || 'Comidas';
    catMap[cat] = (catMap[cat] || 0) + 1;
  });
  const topCats = Object.entries(catMap).sort((a, b) => b[1] - a[1]).slice(0, 3);

  curY += 446;
  ctx.font = '800 24px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.90)';
  ctx.fillText('TUS CATEGORÍAS FAVORITAS', 74, curY);
  curY += 24;

  const cCardW = (W - 148 - 28) / 3;
  topCats.forEach(([catName, cnt], idx) => {
    const cx = 74 + idx * (cCardW + 14);
    const pct = Math.round((cnt / Math.max(1, totalCooks)) * 100);

    canvasRoundRect(ctx, cx, curY, cCardW, 194, 28);
    ctx.fillStyle = idx === 0 ? 'rgba(245, 158, 11, 0.16)' : 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = idx === 0 ? 'rgba(251, 191, 36, 0.45)' : 'rgba(255,255,255,0.10)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.font = '800 22px Inter, sans-serif';
    ctx.fillStyle = idx === 0 ? '#FBBF24' : 'rgba(255,255,255,0.55)';
    ctx.fillText(`#${idx + 1}`, cx + 26, curY + 50);

    ctx.font = '800 30px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(canvasTruncateText(ctx, catName, cCardW - 44), cx + 26, curY + 108);

    ctx.font = '700 24px Inter, sans-serif';
    ctx.fillStyle = '#86EFAC';
    ctx.fillText(`${cnt}× · ${pct}%`, cx + 26, curY + 154);
  });

  const footY = H - 72;
  ctx.font = '600 22px Inter, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillText(`Generado el ${formatDisplayDate(todayISO())}`, 74, footY);
  ctx.textAlign = 'right';
  ctx.font = '800 22px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.fillText('Recetario · Cuaderno de Cocina', W - 74, footY);
  ctx.textAlign = 'left';

  return canvas;
}

// =========================================================================
// 4. MODALES DE PREVISUALIZACIÓN Y COMPARTIR
// =========================================================================
async function openShareCookPngModal(logId) {
  const log = cookHistory.find((x) => x.id === logId);
  if (!log) return;
  const r = getRecipeById(log.recipeId);
  const photoRef = hasPhotoRef(log.batchPhoto) ? log.batchPhoto : r.coverPhoto;
  const [photoImg, iconImg] = await Promise.all([
    loadPhotoForCanvas(photoRef),
    loadRecipeIconImage(r.icon, '#FFFFFF', 280),
  ]);

  const canvas = buildCookCardCanvas(log, photoImg, iconImg);
  let previewUrl = '';
  try { previewUrl = canvas.toDataURL('image/png'); } catch (e) {
    const cleanCanvas = buildCookCardCanvas(log, null, iconImg);
    previewUrl = cleanCanvas.toDataURL('image/png');
  }
  const safeName = (log.recipeName || 'plato').toLowerCase().replace(/[^a-z0-9]+/g, '_');
  const filename = `recetario_${safeName}_${log.date || todayISO()}.png`;

  openModal({
    title: 'Tarjeta de Plato (PNG)',
    subtitle: `${log.recipeName} · ${formatDisplayDate(log.date, log.createdAtMs)}`,
    bodyHtml: `
      <div class="space-y-3">
        <div class="rounded-2xl overflow-hidden border border-black/10 dark:border-white/15 shadow-elevated bg-[#120B08]">
          <img src="${previewUrl}" alt="Tarjeta de plato" class="w-full h-auto block" />
        </div>
        <p class="text-[11px] text-center text-inkMuted dark:text-white/55">Lista en alta resolución (1080px) para compartir por WhatsApp o redes.</p>
      </div>
    `,
    actions: [
      { label: 'Descargar PNG', keepOpen: true, onClick: () => shareOrDownloadCanvasPng(canvas, filename, log.recipeName, true) },
      { label: 'Compartir', className: 'btn-tap px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-terracotta text-white', keepOpen: true, onClick: () => shareOrDownloadCanvasPng(canvas, filename, `Recetario · ${log.recipeName}`, false) },
    ],
  });
}

async function openShareRecipePngModal(recipeId) {
  const r = recipes.find((x) => x.id === recipeId);
  if (!r) return;
  const [photoImg, iconImg] = await Promise.all([
    loadPhotoForCanvas(r.coverPhoto),
    loadRecipeIconImage(r.icon, '#FFFFFF', 280),
  ]);

  let canvas = buildRecipeCardCanvas(r, photoImg, iconImg);
  let previewUrl = '';
  try { previewUrl = canvas.toDataURL('image/png'); } catch (e) {
    canvas = buildRecipeCardCanvas(r, null, iconImg);
    previewUrl = canvas.toDataURL('image/png');
  }
  const safeName = (r.name || 'receta').toLowerCase().replace(/[^a-z0-9]+/g, '_');
  const filename = `receta_${safeName}.png`;

  openModal({
    title: 'Ficha de Receta (PNG)',
    subtitle: `${r.name} · ${r.category || 'Recetario'}`,
    bodyHtml: `
      <div class="space-y-3">
        <div class="rounded-2xl overflow-hidden border border-black/10 dark:border-white/15 shadow-elevated bg-[#120B08]">
          <img src="${previewUrl}" alt="Ficha de receta" class="w-full h-auto block" />
        </div>
        <p class="text-[11px] text-center text-inkMuted dark:text-white/55">Incluye foto, tiempos e ingredientes en alta resolución.</p>
      </div>
    `,
    actions: [
      { label: 'Descargar PNG', keepOpen: true, onClick: () => shareOrDownloadCanvasPng(canvas, filename, r.name, true) },
      { label: 'Compartir', className: 'btn-tap px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-terracotta text-white', keepOpen: true, onClick: () => shareOrDownloadCanvasPng(canvas, filename, `Receta · ${r.name}`, false) },
    ],
  });
}

function openRecapPngModal() {
  const profKey = normName(uiState.statsFilterProfile) || 'all';
  const baseLogs = profKey === 'all'
    ? cookHistory
    : cookHistory.filter((l) => (l.diners || []).some((d) => normName(d) === profKey));

  if (baseLogs.length === 0) {
    showToast('Registra algún cocinado primero para generar tu resumen', 'neutral');
    return;
  }

  const now = new Date();
  const curYear = String(now.getFullYear());
  const curMonthKey = `${curYear}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const curMonthLabel = now.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
  const curMonthCap = curMonthLabel.charAt(0).toUpperCase() + curMonthLabel.slice(1);

  const hasMonth = baseLogs.some((l) => String(l.date || '').startsWith(curMonthKey));
  const hasYear = baseLogs.some((l) => String(l.date || '').startsWith(curYear));
  let period = hasYear ? 'year' : 'all';

  const renderRecapModal = () => {
    let filtered = baseLogs;
    let title = 'Resumen Histórico';
    const subtitle = profKey === 'all' ? 'Toda tu trayectoria en cocina' : `Resumen de ${getUserProfile(profKey).name}`;

    if (period === 'month') {
      filtered = baseLogs.filter((l) => String(l.date || '').startsWith(curMonthKey));
      title = curMonthCap;
    } else if (period === 'year') {
      filtered = baseLogs.filter((l) => String(l.date || '').startsWith(curYear));
      title = `Cocina ${curYear}`;
    }

    const canvas = filtered.length > 0 ? buildKitchenRecapCanvas({ title, subtitle, logs: filtered }) : null;
    const previewUrl = canvas ? canvas.toDataURL('image/png') : '';
    const filename = `recetario_resumen_${period === 'month' ? curMonthKey : period === 'year' ? curYear : 'historico'}.png`;

    openModal({
      title: 'Resumen Compartible (PNG)',
      subtitle: 'Exporta tu mes, año o histórico en alta resolución',
      bodyHtml: `
        <div class="space-y-3.5">
          <div class="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-[#E2DACE] dark:border-white/12">
            <button type="button" data-rc="period" data-val="month" ${!hasMonth ? 'disabled' : ''}
              class="btn-tap py-2 rounded-xl text-xs font-extrabold disabled:opacity-40 ${period === 'month' ? 'bg-pine dark:bg-terracotta text-white shadow-xs' : 'text-inkMuted dark:text-white/65'}">
              Este mes
            </button>
            <button type="button" data-rc="period" data-val="year" ${!hasYear ? 'disabled' : ''}
              class="btn-tap py-2 rounded-xl text-xs font-extrabold disabled:opacity-40 ${period === 'year' ? 'bg-pine dark:bg-terracotta text-white shadow-xs' : 'text-inkMuted dark:text-white/65'}">
              Año ${curYear}
            </button>
            <button type="button" data-rc="period" data-val="all"
              class="btn-tap py-2 rounded-xl text-xs font-extrabold ${period === 'all' ? 'bg-pine dark:bg-terracotta text-white shadow-xs' : 'text-inkMuted dark:text-white/65'}">
              Histórico
            </button>
          </div>

          ${previewUrl ? `
            <div class="rounded-2xl overflow-hidden border border-black/10 dark:border-white/15 shadow-elevated bg-[#120B08]">
              <img src="${previewUrl}" alt="Resumen PNG" class="w-full h-auto block" />
            </div>
          ` : `
            <div class="p-8 rounded-2xl bg-white dark:bg-surfaceDarkAlt border border-dashed border-[#DFD8CB] dark:border-white/15 text-center text-xs text-inkMuted">
              No hay cocinados en este periodo todavía.
            </div>
          `}
        </div>
      `,
      actions: canvas ? [
        { label: 'Descargar PNG', keepOpen: true, onClick: () => shareOrDownloadCanvasPng(canvas, filename, title, true) },
        { label: 'Compartir', className: 'btn-tap px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-terracotta text-white', keepOpen: true, onClick: () => shareOrDownloadCanvasPng(canvas, filename, `Recetario · ${title}`, false) },
      ] : [{ label: 'Cerrar' }],
    });

    document.getElementById('modal-body').onclick = (e) => {
      const el = e.target.closest('[data-rc="period"]');
      if (!el) return;
      period = el.dataset.val;
      renderRecapModal();
    };
  };

  renderRecapModal();
}
