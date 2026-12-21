import { showToast } from "./ui.js";

export function createSignaturePad(options) {
  const canvas = document.getElementById(options.canvasId);
  if (!canvas) return null;

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const placeholder = document.getElementById(options.placeholderId);
  const statusLabel = document.getElementById(options.statusId);
  const clearBtn = document.getElementById(options.clearBtnId);
  const undoBtn = document.getElementById(options.undoBtnId);
  const isOptional = Boolean(options.optional);

  let isDrawing = false;
  let drawingHistory = [];
  let strokeCount = 0;
  let lastKnownWidth = 0;

  function configureCtxStyles(dpr) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#0F172A";
  }

  function togglePlaceholder() {
    const signed = options.getSigned();
    if (signed) {
      if (placeholder) placeholder.classList.add("opacity-0");
      if (statusLabel) {
        statusLabel.className =
          "inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-fresh-50 text-fresh-700 border border-fresh-200 animate-fade-in shadow-sm";
        statusLabel.innerHTML = `<span class="w-1.5 h-1.5 mr-1.5 bg-fresh-500 rounded-full" aria-hidden="true"></span>Signed`;
      }
      return;
    }

    if (placeholder) placeholder.classList.remove("opacity-0");
    if (statusLabel) {
      if (isOptional) {
        statusLabel.className =
          "inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200 shadow-sm";
        statusLabel.innerHTML = "Optional";
      } else {
        statusLabel.className =
          "inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 shadow-sm";
        statusLabel.innerHTML = `<span class="w-1.5 h-1.5 mr-1.5 bg-rose-500 rounded-full animate-pulse" aria-hidden="true"></span>Required`;
      }
    }
  }

  function init(forceClear = true) {
    canvas.style.removeProperty("width");
    canvas.style.removeProperty("height");

    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return false;

    const dpr = window.devicePixelRatio || 1;
    const targetWidth = Math.round(rect.width * dpr);
    const targetHeight = Math.round(rect.height * dpr);

    if (!forceClear && canvas.width === targetWidth && canvas.height === targetHeight && lastKnownWidth > 0) {
      return true;
    }

    let backupCanvas = null;
    const hadSignature = options.getSigned() && !forceClear && canvas.width > 0 && canvas.height > 0;
    if (hadSignature) {
      backupCanvas = document.createElement("canvas");
      backupCanvas.width = canvas.width;
      backupCanvas.height = canvas.height;
      backupCanvas.getContext("2d").drawImage(canvas, 0, 0);
    }

    canvas.width = targetWidth;
    canvas.height = targetHeight;
    lastKnownWidth = Math.round(rect.width);

    configureCtxStyles(dpr);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, rect.width, rect.height);

    if (hadSignature && backupCanvas) {
      ctx.drawImage(backupCanvas, 0, 0, backupCanvas.width, backupCanvas.height, 0, 0, rect.width, rect.height);
    }

    togglePlaceholder();
    return true;
  }

  function getCoordinates(e) {
    const rect = canvas.getBoundingClientRect();
    const point = e.touches && e.touches.length > 0 ? e.touches[0] : e;
    return {
      x: point.clientX - rect.left,
      y: point.clientY - rect.top,
    };
  }

  function saveState() {
    if (canvas.width === 0 || canvas.height === 0) return;
    if (drawingHistory.length >= 15) drawingHistory.shift();
    drawingHistory.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
  }

  function notifyChange() {
    if (typeof options.onChange === "function") options.onChange();
  }

  function undoLast() {
    if (drawingHistory.length === 0) {
      showToast("Nothing to undo", "warning");
      return;
    }
    const prevState = drawingHistory.pop();
    ctx.putImageData(prevState, 0, 0);
    strokeCount = Math.max(0, strokeCount - 1);

    if (strokeCount === 0) {
      options.setSigned(false);
      togglePlaceholder();
    }
    notifyChange();
    showToast("Stroke undone", "info");
  }

  function reset() {
    options.setSigned(false);
    strokeCount = 0;
    drawingHistory = [];
    lastKnownWidth = 0;
    togglePlaceholder();
  }

  function clear(silent = false) {
    reset();
    init(true);
    notifyChange();
    if (!silent) showToast("Canvas cleared", "info");
  }

  function startDrawing(e) {
    if (e.type === "touchstart") e.preventDefault();

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width === 0 || Math.abs(canvas.width - rect.width * dpr) > 5) {
      init(!options.getSigned());
    }

    canvas.style.outline = "none";
    isDrawing = true;
    saveState();
    strokeCount++;

    if (!options.getSigned()) {
      options.setSigned(true);
      togglePlaceholder();
    }

    const pos = getCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    ctx.lineTo(pos.x + 0.1, pos.y + 0.1);
    ctx.stroke();
  }

  function draw(e) {
    if (!isDrawing) return;
    if (e.type === "touchmove") e.preventDefault();
    const pos = getCoordinates(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  }

  function stopDrawing() {
    if (!isDrawing) return;
    isDrawing = false;
    ctx.closePath();
    notifyChange();
  }

  canvas.addEventListener("mousedown", startDrawing);
  canvas.addEventListener("mousemove", draw);
  canvas.addEventListener("mouseup", stopDrawing);
  canvas.addEventListener("mouseleave", stopDrawing);

  canvas.addEventListener("touchstart", startDrawing, { passive: false });
  canvas.addEventListener("touchmove", draw, { passive: false });
  canvas.addEventListener("touchend", stopDrawing);
  canvas.addEventListener("touchcancel", stopDrawing);

  canvas.addEventListener("keydown", (e) => {
    if (e.key === "Backspace" || e.key === "Delete") {
      e.preventDefault();
      clear(false);
    }
  });

  if (clearBtn) clearBtn.addEventListener("click", () => clear(false));
  if (undoBtn) undoBtn.addEventListener("click", undoLast);

  if (window.ResizeObserver) {
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const newWidth = Math.round(entry.contentRect.width);
        if (newWidth > 0 && newWidth !== lastKnownWidth) {
          init(false);
        }
      }
    });
    observer.observe(canvas);
  }

  function toAdnocDataURL() {
    const w = canvas.width;
    const h = canvas.height;
    if (!w || !h) return canvas.toDataURL("image/png");

    // 1. Copy canvas & strip white background to transparent
    const srcCanvas = document.createElement("canvas");
    srcCanvas.width = w;
    srcCanvas.height = h;
    const srcCtx = srcCanvas.getContext("2d");
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    let minX = w, minY = h, maxX = -1, maxY = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
        if (a === 0 || (r > 235 && g > 235 && b > 235)) {
          data[i + 3] = 0;
        } else {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    srcCtx.putImageData(imgData, 0, 0);

    if (maxX < minX || maxY < minY) {
      return srcCanvas.toDataURL("image/png");
    }

    // 2. Crop to signature bounds & fit inside compact landscape frame (120x48)
    //    Width <= 180px avoids ADNOC GAS insertImageSafe() upscaling/overflowing the table cell
    const cropW = maxX - minX + 1;
    const cropH = maxY - minY + 1;
    const outW = 120;
    const outH = 48;
    const outCanvas = document.createElement("canvas");
    outCanvas.width = outW;
    outCanvas.height = outH;
    const outCtx = outCanvas.getContext("2d");

    const maxDrawW = outW * 0.9;
    const maxDrawH = outH * 0.88;
    const scale = Math.min(maxDrawW / cropW, maxDrawH / cropH);
    const drawW = cropW * scale;
    const drawH = cropH * scale;
    const dx = (outW - drawW) / 2;
    const dy = (outH - drawH) / 2;

    outCtx.drawImage(srcCanvas, minX, minY, cropW, cropH, dx, dy, drawW, drawH);
    return outCanvas.toDataURL("image/png");
  }

  return {
    init,
    clear,
    reset,
    toDataURL: () => canvas.toDataURL("image/png"),
    toAdnocDataURL,
  };
}
