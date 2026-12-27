export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function isSafeUrl(raw, allowRelative = false) {
  const trimmed = (raw || "").trim();
  if (!trimmed) return false;
  if (
    allowRelative &&
    (trimmed.startsWith("/") ||
      trimmed.startsWith("?") ||
      trimmed.startsWith("#") ||
      /^[a-zA-Z0-9._-]+(\/[a-zA-Z0-9._-]+)*(\.html)?(\?[^\s]*)?(#[^\s]*)?$/.test(trimmed))
  ) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function extractYoutubeId(url) {
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      return parsed.pathname.slice(1).split("/")[0];
    }
    if (host === "youtube.com" || host === "m.youtube.com") {
      if (parsed.searchParams.get("v")) return parsed.searchParams.get("v");
      const parts = parsed.pathname.split("/").filter(Boolean);
      if (parts[0] === "embed" || parts[0] === "shorts") return parts[1];
    }
  } catch {
    return null;
  }
  return null;
}

export function setupEditor({ getCachedPosts }) {
  const bodyEditor = document.getElementById("bodyEditor");
  const postBgPicker = document.getElementById("postBgPicker");
  const postBorderSelect = document.getElementById("postBorderSelect");
  const drawCanvas = document.getElementById("drawCanvas");
  const drawCtx = drawCanvas.getContext("2d");
  const drawBar = document.getElementById("drawBar");
  const drawToggleBtn = document.getElementById("drawToggleBtn");

  let savedRange = null;
  let drawingMode = false;
  let isPointerDown = false;
  let hasDrawing = false;

  function captureSelection() {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && bodyEditor.contains(sel.anchorNode)) {
      savedRange = sel.getRangeAt(0).cloneRange();
    }
  }

  function restoreSelection() {
    bodyEditor.focus();
    if (!savedRange) return;
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(savedRange);
  }

  bodyEditor.addEventListener("mouseup", captureSelection);
  bodyEditor.addEventListener("keyup", captureSelection);
  bodyEditor.addEventListener("touchend", captureSelection);

  function wrapSelectionWithNode(node) {
    restoreSelection();
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) {
      bodyEditor.appendChild(node);
      return;
    }
    const range = sel.getRangeAt(0);
    if (!range.collapsed) {
      node.appendChild(range.extractContents());
    }
    range.insertNode(node);
    range.setStartAfter(node);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
    savedRange = range.cloneRange();
  }

  function insertHtmlBlock(html) {
    restoreSelection();
    const sel = window.getSelection();
    const tpl = document.createElement("template");
    tpl.innerHTML = html;
    const frag = tpl.content;
    if (sel && sel.rangeCount > 0 && bodyEditor.contains(sel.anchorNode)) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      range.insertNode(frag);
      range.collapse(false);
    } else {
      bodyEditor.appendChild(frag);
    }
    syncCanvasSize();
  }

  function syncCanvasSize() {
    const rect = bodyEditor.getBoundingClientRect();
    const targetW = Math.max(1, Math.round(rect.width || bodyEditor.clientWidth || 300));
    const targetH = Math.max(240, Math.round(bodyEditor.scrollHeight || rect.height || 240));
    if (drawCanvas.width === targetW && drawCanvas.height === targetH) return;
    let prev = null;
    if (hasDrawing && drawCanvas.width > 0 && drawCanvas.height > 0) {
      prev = drawCanvas.toDataURL("image/png");
    }
    drawCanvas.width = targetW;
    drawCanvas.height = targetH;
    if (prev) {
      const img = new Image();
      img.onload = () => drawCtx.drawImage(img, 0, 0);
      img.src = prev;
    }
  }

  function loadDrawingDataUrl(dataUrl) {
    syncCanvasSize();
    drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
    if (!dataUrl) {
      hasDrawing = false;
      return;
    }
    hasDrawing = true;
    const img = new Image();
    img.onload = () => {
      syncCanvasSize();
      drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
      drawCtx.drawImage(img, 0, 0, drawCanvas.width, drawCanvas.height);
    };
    img.src = dataUrl;
  }

  function getCanvasPoint(e) {
    const rect = drawCanvas.getBoundingClientRect();
    const scaleX = drawCanvas.width / rect.width;
    const scaleY = drawCanvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  }

  drawCanvas.addEventListener("pointerdown", (e) => {
    if (!drawingMode) return;
    isPointerDown = true;
    hasDrawing = true;
    drawCanvas.setPointerCapture(e.pointerId);
    const pt = getCanvasPoint(e);
    drawCtx.strokeStyle = document.getElementById("drawColorPicker").value;
    drawCtx.lineWidth = Number(document.getElementById("drawWidthSelect").value);
    drawCtx.lineCap = "round";
    drawCtx.lineJoin = "round";
    drawCtx.beginPath();
    drawCtx.moveTo(pt.x, pt.y);
  });

  drawCanvas.addEventListener("pointermove", (e) => {
    if (!drawingMode || !isPointerDown) return;
    const pt = getCanvasPoint(e);
    drawCtx.lineTo(pt.x, pt.y);
    drawCtx.stroke();
  });

  drawCanvas.addEventListener("pointerup", () => {
    isPointerDown = false;
  });

  drawCanvas.addEventListener("pointercancel", () => {
    isPointerDown = false;
  });

  function setDrawingMode(enabled) {
    drawingMode = enabled;
    syncCanvasSize();
    drawCanvas.classList.toggle("active", enabled);
    drawBar.classList.toggle("hidden", !enabled);
    drawToggleBtn.classList.toggle("active-toggle", enabled);
  }

  drawToggleBtn.addEventListener("click", () => setDrawingMode(!drawingMode));
  document.getElementById("drawDoneBtn").addEventListener("click", () => setDrawingMode(false));
  document.getElementById("drawClearBtn").addEventListener("click", () => {
    drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
    hasDrawing = false;
  });
  bodyEditor.addEventListener("input", syncCanvasSize);

  document.getElementById("textColorPicker").addEventListener("input", (e) => {
    const span = document.createElement("span");
    span.style.color = e.target.value;
    if (!savedRange || savedRange.collapsed) {
      span.textContent = "текст";
    }
    wrapSelectionWithNode(span);
  });

  document.getElementById("fontSizeSelect").addEventListener("change", (e) => {
    const size = e.target.value;
    if (!size) return;
    const span = document.createElement("span");
    span.style.fontSize = size;
    if (!savedRange || savedRange.collapsed) {
      span.textContent = "текст";
    }
    wrapSelectionWithNode(span);
    e.target.value = "";
  });

  document.getElementById("spoilerBtn")?.addEventListener("click", () => {
  const title = (prompt("Заголовок кнопки спойлера:", "Показать подробности") || "").trim();
  if (!title) return;
  const text = (prompt("Скрытый текст внутри спойлера:", "Дополнительный текст") || "").trim();
  insertHtmlBlock(
    `<details class="wiki-spoiler"><summary>${escapeHtml(title)}</summary><div class="wiki-spoiler-body">${escapeHtml(text)}</div></details><p><br></p>`
  );
});

document.getElementById("gifBtn")?.addEventListener("click", () => {
  const rawUrl = (prompt("Ссылка на GIF или короткое видео (.gif, .mp4, .webm):") || "").trim();
  if (!rawUrl) return;
  const isLocal = rawUrl.startsWith("images/") || rawUrl.startsWith("./") || rawUrl.startsWith("/");
  if (!isLocal && !isSafeUrl(rawUrl, false)) {
    alert("Укажи корректную ссылку https://... или путь images/...");
    return;
  }
  const safe = escapeHtml(rawUrl);
  const cleanPath = rawUrl.split("?")[0].toLowerCase();
  if (cleanPath.endsWith(".mp4") || cleanPath.endsWith(".webm")) {
    insertHtmlBlock(
      `<video class="wiki-loop-media" src="${safe}" autoplay loop muted playsinline></video><p><br></p>`
    );
  } else {
    insertHtmlBlock(
      `<img class="wiki-loop-media" src="${safe}" alt="GIF" loading="lazy"><p><br></p>`
    );
  }
});

  document.getElementById("postLinkBtn").addEventListener("click", () => {
    captureSelection();
    const cachedPosts = getCachedPosts();
    const hint = cachedPosts.length
      ? "\nДоступные ID: " + cachedPosts.slice(0, 6).map((p) => p.id + " (" + p.title + ")").join(", ")
      : "";
    const target = prompt("Введи ID поста или ссылку на страницу сайта:" + hint);
    if (!target) return;
    const clean = target.trim();
    const href =
      clean.includes("/") || clean.includes(".html") || clean.startsWith("?")
        ? clean
        : "index.html?post=" + encodeURIComponent(clean);
    if (!isSafeUrl(href, true)) {
      alert("Некорректный адрес поста.");
      return;
    }
    const a = document.createElement("a");
    a.className = "post-link";
    a.href = href;
    a.dataset.linkKind = "internal-post";
    a.style.fontWeight = "700";
    if (!savedRange || savedRange.collapsed) {
      a.textContent = prompt("Текст жирной ссылки на пост:", "Читать пост") || "Читать пост";
    }
    wrapSelectionWithNode(a);
  });

  document.getElementById("extLinkBtn").addEventListener("click", () => {
    captureSelection();
    const url = prompt("Введи ссылку на другой сайт (https://...):");
    if (!url) return;
    if (!isSafeUrl(url, false)) {
      alert("Ссылка должна начинаться с https:// или http://");
      return;
    }
    const a = document.createElement("a");
    a.className = "ext-link";
    a.href = url.trim();
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.dataset.linkKind = "external-site";
    a.style.fontStyle = "italic";
    if (!savedRange || savedRange.collapsed) {
      a.textContent = prompt("Текст косой ссылки:", url.trim()) || url.trim();
    }
    wrapSelectionWithNode(a);
  });

  document.getElementById("mainTextBtn").addEventListener("click", () => {
    captureSelection();
    const u = document.createElement("u");
    u.className = "post-main";
    u.dataset.role = "main-point";
    if (!savedRange || savedRange.collapsed) {
      u.textContent = prompt("Главный текст в посте:", "Главное") || "Главное";
    }
    wrapSelectionWithNode(u);
  });

  document.getElementById("multiListBtn").addEventListener("click", () => {
    insertHtmlBlock(
      "<ul><li>Пункт 1<ul><li>Подпункт 1.1</li><li>Подпункт 1.2</li></ul></li><li>Пункт 2</li></ul><p><br></p>"
    );
  });

  postBgPicker.addEventListener("input", () => {
    bodyEditor.style.backgroundColor = postBgPicker.value;
  });

  postBorderSelect.addEventListener("change", () => {
    bodyEditor.style.border = postBorderSelect.value;
  });

  document.getElementById("tableBtn").addEventListener("click", () => {
    const rows = Math.min(12, Math.max(1, parseInt(prompt("Сколько строк?", "3"), 10) || 3));
    const cols = Math.min(8, Math.max(1, parseInt(prompt("Сколько столбцов?", "3"), 10) || 3));
    let html = "<table><tbody>";
    for (let r = 0; r < rows; r++) {
      html += "<tr>";
      for (let c = 0; c < cols; c++) {
        html += r === 0 ? "<th>Заголовок</th>" : "<td>Ячейка</td>";
      }
      html += "</tr>";
    }
    html += "</tbody></table><p><br></p>";
    insertHtmlBlock(html);
  });

  document.getElementById("shapeBtn").addEventListener("click", () => {
    const kind = (prompt("Выбери фигуру: круг, квадрат, треугольник или звезда", "круг") || "").trim().toLowerCase();
    const color = prompt("Цвет фигуры (например #1d7a4c или red):", "#1d7a4c") || "#1d7a4c";
    const safeColor = /^#[0-9a-fA-F]{3,8}$|^[a-zA-Z]{3,20}$/.test(color.trim()) ? color.trim() : "#1d7a4c";
    let shapeSvg = `<circle cx="50" cy="50" r="40" fill="${safeColor}" />`;
    if (kind.includes("квадрат") || kind.includes("прям")) {
      shapeSvg = `<rect x="12" y="12" width="76" height="76" rx="10" fill="${safeColor}" />`;
    } else if (kind.includes("треуг")) {
      shapeSvg = `<polygon points="50,10 90,88 10,88" fill="${safeColor}" />`;
    } else if (kind.includes("звезд")) {
      shapeSvg = `<polygon points="50,8 62,36 92,38 69,58 76,88 50,72 24,88 31,58 8,38 38,36" fill="${safeColor}" />`;
    }
    insertHtmlBlock(`<span style="display:inline-block;margin:6px;"><svg width="96" height="96" viewBox="0 0 100 100">${shapeSvg}</svg></span>`);
  });

  document.getElementById("smartArtBtn").addEventListener("click", () => {
    const raw = prompt("Введи шаги схемы через запятую:", "Идея, Создание, Итог");
    if (!raw) return;
    const items = raw.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 8);
    if (!items.length) return;
    const blocks = items
      .map((item) => `<div class="smartart-step">${escapeHtml(item)}</div>`)
      .join('<div class="smartart-arrow">→</div>');
    insertHtmlBlock(`<div class="smartart-box">${blocks}</div><p><br></p>`);
  });

  document.getElementById("youtubeBtn").addEventListener("click", () => {
    const url = prompt("Вставь ссылку на видео YouTube:");
    if (!url) return;
    const videoId = extractYoutubeId(url);
    if (!videoId || !/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      alert("Не удалось распознать ссылку YouTube.");
      return;
    }
    insertHtmlBlock(
      `<div style="margin:12px 0;aspect-ratio:16/9;max-width:100%;"><iframe src="https://www.youtube.com/embed/${videoId}" title="YouTube video" style="width:100%;height:100%;border:0;border-radius:10px;" allowfullscreen></iframe></div><p><br></p>`
    );
  });

  document.getElementById("model3dBtn").addEventListener("click", () => {
    const modelUrl = prompt("Вставь прямую HTTPS-ссылку на 3D-модель (.glb или .gltf):");
    if (!modelUrl) return;
    if (!isSafeUrl(modelUrl, false)) {
      alert("Нужна корректная ссылка https:// на файл .glb или .gltf");
      return;
    }
    const safe = escapeHtml(modelUrl.trim());
    insertHtmlBlock(
      `<div style="margin:12px 0;"><model-viewer src="${safe}" camera-controls auto-rotate style="width:100%;height:320px;background:#eef2f6;border-radius:10px;"></model-viewer></div><p><br></p>`
    );
  });

  document.querySelectorAll(".toolbar button[data-cmd]").forEach((btn) => {
    btn.addEventListener("click", () => {
      restoreSelection();
      document.execCommand(btn.dataset.cmd, false, btn.dataset.val || null);
      bodyEditor.focus();
    });
  });

  return {
    syncCanvasSize,
    getPostData() {
      return {
        content: bodyEditor.innerHTML.trim(),
        postStyle: {
          backgroundColor: postBgPicker.value,
          border: postBorderSelect.value
        },
        drawingOverlay: hasDrawing ? drawCanvas.toDataURL("image/png") : ""
      };
    },
    setPostData(data) {
      bodyEditor.innerHTML = data.content || "";
      const bg = (data.postStyle && data.postStyle.backgroundColor) || "#ffffff";
      const br = (data.postStyle && data.postStyle.border) || "1px solid #d8dee6";
      postBgPicker.value = bg;
      bodyEditor.style.backgroundColor = bg;
      postBorderSelect.value = br;
      bodyEditor.style.border = br;
      loadDrawingDataUrl(data.drawingOverlay || "");
    },
    resetEditor() {
      bodyEditor.innerHTML = "";
      postBgPicker.value = "#ffffff";
      bodyEditor.style.backgroundColor = "#ffffff";
      postBorderSelect.value = "1px solid #d8dee6";
      bodyEditor.style.border = "1px solid #d8dee6";
      setDrawingMode(false);
      loadDrawingDataUrl("");
    }
  };
}
