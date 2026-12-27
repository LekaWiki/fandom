(function () {
  if (document.getElementById("insertImageBtn")) return;

  const anchorBtn =
    document.getElementById("gifBtn") ||
    document.getElementById("spoilerBtn") ||
    document.querySelector(".toolbar button");

  if (!anchorBtn || !anchorBtn.parentElement) return;

  const imgBtn = document.createElement("button");
  imgBtn.id = "insertImageBtn";
  imgBtn.type = "button";
  imgBtn.textContent = "Картинка";

  const fileInput = document.createElement("input");
  fileInput.id = "insertImageFileInput";
  fileInput.type = "file";
  fileInput.accept = "image/png,image/jpeg,image/webp,image/gif,.png,.jpg,.jpeg,.webp,.gif";
  fileInput.style.display = "none";

  anchorBtn.insertAdjacentElement("beforebegin", imgBtn);
  anchorBtn.parentElement.appendChild(fileInput);

  function getEditor() {
    return (
      document.getElementById("postEditor") ||
      document.getElementById("editor") ||
      document.querySelector('[contenteditable="true"]')
    );
  }

  function applyImageAlign(img, align) {
    if (!img) return;
    img.style.display = "block";
    img.dataset.align = align;
    if (align === "left") {
      img.style.marginLeft = "0";
      img.style.marginRight = "auto";
    } else if (align === "center") {
      img.style.marginLeft = "auto";
      img.style.marginRight = "auto";
    } else if (align === "right") {
      img.style.marginLeft = "auto";
      img.style.marginRight = "0";
    }
  }

  function insertImgElement(src, altText) {
    const editor = getEditor();
    if (!editor || !src) return;
    editor.focus();

    const img = document.createElement("img");
    img.src = src;
    img.alt = altText || "Изображение";
    img.loading = "lazy";
    img.style.maxWidth = "100%";
    img.style.width = "320px";
    img.style.height = "auto";
    img.style.marginTop = "10px";
    img.style.marginBottom = "10px";
    img.style.borderRadius = "10px";
    applyImageAlign(img, "left");

    const spacer = document.createElement("p");
    spacer.appendChild(document.createElement("br"));

    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editor.contains(sel.anchorNode)) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      range.insertNode(spacer);
      range.insertNode(img);
      range.setStartAfter(spacer);
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
    } else {
      editor.appendChild(img);
      editor.appendChild(spacer);
    }

    selectImage(img);
  }

  function readImageFile(file) {
    return new Promise((resolve, reject) => {
      const lower = file.name.toLowerCase();
      const isGif = file.type === "image/gif" || lower.endsWith(".gif");

      if (isGif) {
        if (file.size > 650 * 1024) {
          reject(new Error("GIF больше 650 КБ — вставь его по ссылке или из папки images/."));
          return;
        }
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("Не удалось прочитать GIF."));
        reader.onload = () => resolve(String(reader.result || ""));
        reader.readAsDataURL(file);
        return;
      }

      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Не удалось прочитать картинку."));
      reader.onload = () => {
        const probe = new Image();
        probe.onerror = () => reject(new Error("Файл не является корректной картинкой."));
        probe.onload = () => {
          const maxSide = 960;
          const scale = Math.min(1, maxSide / Math.max(probe.width || 1, probe.height || 1));
          const w = Math.max(1, Math.round(probe.width * scale));
          const h = Math.max(1, Math.round(probe.height * scale));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.clearRect(0, 0, w, h);
          ctx.drawImage(probe, 0, 0, w, h);
          const outType = file.type === "image/png" || lower.endsWith(".png") ? "image/png" : "image/jpeg";
          resolve(outType === "image/png" ? canvas.toDataURL("image/png") : canvas.toDataURL("image/jpeg", 0.85));
        };
        probe.src = String(reader.result || "");
      };
      reader.readAsDataURL(file);
    });
  }

  function isValidImageUrl(raw) {
    const clean = String(raw || "").trim();
    return (
      clean.startsWith("https://") ||
      clean.startsWith("http://") ||
      clean.startsWith("images/") ||
      clean.startsWith("./") ||
      clean.startsWith("/") ||
      clean.startsWith("data:image/")
    );
  }

  const style = document.createElement("style");
  style.textContent = `
    .img-resize-overlay {
      position: fixed;
      border: 2px solid #1e88e5;
      box-sizing: border-box;
      pointer-events: none;
      z-index: 9999;
      display: none;
    }
    .img-resize-dot {
      position: absolute;
      width: 14px;
      height: 14px;
      background: #1565c0;
      border: 2px solid #ffffff;
      border-radius: 50%;
      box-sizing: border-box;
      transform: translate(-50%, -50%);
      pointer-events: auto;
      touch-action: none;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
    }
    .img-resize-badge {
      position: absolute;
      left: 50%;
      top: -54px;
      transform: translateX(-50%);
      background: #212121;
      color: #ffffff;
      font-size: 11px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 6px;
      white-space: nowrap;
      pointer-events: none;
    }
    .img-resize-rotate-stem {
      position: absolute;
      left: 50%;
      top: -24px;
      width: 2px;
      height: 24px;
      background: #1e88e5;
      transform: translateX(-50%);
      pointer-events: none;
    }
    .img-resize-rotate-dot {
      position: absolute;
      left: 50%;
      top: -26px;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: #111111;
      border: 2px solid #ffffff;
      color: #ffffff;
      font-size: 13px;
      line-height: 18px;
      text-align: center;
      transform: translate(-50%, -50%);
      pointer-events: auto;
      touch-action: none;
      cursor: grab;
      user-select: none;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
    }
    .img-resize-actions {
      position: fixed;
      display: none;
      align-items: center;
      gap: 4px;
      background: #1c241f;
      padding: 4px;
      border-radius: 9px;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.32);
      z-index: 10000;
    }
    .img-resize-action-btn {
      border: none;
      background: rgba(255, 255, 255, 0.14);
      color: #ffffff;
      font-size: 12px;
      font-weight: 700;
      padding: 5px 8px;
      border-radius: 6px;
      cursor: pointer;
      white-space: nowrap;
    }
    .img-resize-action-btn.is-active {
      background: #1e88e5;
    }
    .img-resize-action-btn.is-delete {
      background: #d92d20;
    }
  `;
  document.head.appendChild(style);

  const overlay = document.createElement("div");
  overlay.className = "img-resize-overlay";

  const rotateStem = document.createElement("div");
  rotateStem.className = "img-resize-rotate-stem";
  overlay.appendChild(rotateStem);

  const rotateDot = document.createElement("div");
  rotateDot.className = "img-resize-rotate-dot";
  rotateDot.title = "Повернуть картинку";
  rotateDot.textContent = "↻";
  overlay.appendChild(rotateDot);

  const sizeBadge = document.createElement("div");
  sizeBadge.className = "img-resize-badge";
  sizeBadge.style.display = "none";
  overlay.appendChild(sizeBadge);

  const actionBar = document.createElement("div");
  actionBar.className = "img-resize-actions";

  const alignButtons = [
    { key: "left", label: "Слева" },
    { key: "center", label: "Центр" },
    { key: "right", label: "Справа" }
  ].map((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "img-resize-action-btn";
    btn.textContent = item.label;
    btn.dataset.align = item.key;
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!activeImg) return;
      applyImageAlign(activeImg, item.key);
      updateOverlay();
    });
    actionBar.appendChild(btn);
    return btn;
  });

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "img-resize-action-btn is-delete";
  deleteBtn.textContent = "Удалить";
  deleteBtn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!activeImg) return;
    const toRemove = activeImg;
    clearSelection();
    toRemove.remove();
  });
  actionBar.appendChild(deleteBtn);

  const HANDLES = [
    { id: "nw", left: "0%", top: "0%", cursor: "nwse-resize" },
    { id: "n", left: "50%", top: "0%", cursor: "ns-resize" },
    { id: "ne", left: "100%", top: "0%", cursor: "nesw-resize" },
    { id: "e", left: "100%", top: "50%", cursor: "ew-resize" },
    { id: "se", left: "100%", top: "100%", cursor: "nwse-resize" },
    { id: "s", left: "50%", top: "100%", cursor: "ns-resize" },
    { id: "sw", left: "0%", top: "100%", cursor: "nesw-resize" },
    { id: "w", left: "0%", top: "50%", cursor: "ew-resize" }
  ];

  let activeImg = null;
  let dragState = null;

  function getRotation(img) {
    const val = parseFloat(img.dataset.rotateDeg || "0");
    return Number.isFinite(val) ? val : 0;
  }

  function updateOverlay() {
    if (!activeImg || !document.body.contains(activeImg)) {
      overlay.style.display = "none";
      actionBar.style.display = "none";
      activeImg = null;
      return;
    }
    const rect = activeImg.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4) {
      overlay.style.display = "none";
      actionBar.style.display = "none";
      return;
    }
    const deg = getRotation(activeImg);
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const w = activeImg.offsetWidth || rect.width;
    const h = activeImg.offsetHeight || rect.height;

    overlay.style.display = "block";
    overlay.style.left = cx - w / 2 + "px";
    overlay.style.top = cy - h / 2 + "px";
    overlay.style.width = w + "px";
    overlay.style.height = h + "px";
    overlay.style.transform = deg ? `rotate(${deg}deg)` : "none";

    const curAlign = activeImg.dataset.align || "left";
    alignButtons.forEach((b) => {
      b.classList.toggle("is-active", b.dataset.align === curAlign);
    });

    actionBar.style.display = "flex";
    const barW = actionBar.offsetWidth || 230;
    const barLeft = Math.min(window.innerWidth - barW - 8, Math.max(8, cx - barW / 2));
    const preferBelow = rect.bottom + 12;
    const barTop =
      preferBelow + 42 <= window.innerHeight ? preferBelow : Math.max(8, rect.top - 78);
    actionBar.style.left = barLeft + "px";
    actionBar.style.top = barTop + "px";
  }

  function selectImage(img) {
    activeImg = img;
    updateOverlay();
  }

  function clearSelection() {
    activeImg = null;
    dragState = null;
    sizeBadge.style.display = "none";
    overlay.style.display = "none";
    actionBar.style.display = "none";
  }

  HANDLES.forEach((h) => {
    const dot = document.createElement("div");
    dot.className = "img-resize-dot";
    dot.style.left = h.left;
    dot.style.top = h.top;
    dot.style.cursor = h.cursor;

    dot.addEventListener("pointerdown", (e) => {
      if (!activeImg) return;
      e.preventDefault();
      e.stopPropagation();
      dot.setPointerCapture(e.pointerId);

      const rect = activeImg.getBoundingClientRect();
      const startW = activeImg.offsetWidth || rect.width;
      const startH = activeImg.offsetHeight || rect.height;
      const editor = getEditor();
      const maxW = editor ? Math.max(120, editor.clientWidth - 16) : 900;

      dragState = {
        mode: "resize",
        handle: h.id,
        pointerId: e.pointerId,
        target: dot,
        startX: e.clientX,
        startY: e.clientY,
        startW,
        startH,
        maxW,
        aspect: startW / Math.max(1, startH)
      };

      sizeBadge.textContent = `${Math.round(startW)} × ${Math.round(startH)} px`;
      sizeBadge.style.display = "block";
    });

    overlay.appendChild(dot);
  });

  rotateDot.addEventListener("pointerdown", (e) => {
    if (!activeImg) return;
    e.preventDefault();
    e.stopPropagation();
    rotateDot.setPointerCapture(e.pointerId);

    const rect = activeImg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const startAngle = Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI);

    dragState = {
      mode: "rotate",
      pointerId: e.pointerId,
      target: rotateDot,
      cx,
      cy,
      startAngle,
      baseDeg: getRotation(activeImg)
    };

    sizeBadge.textContent = `${Math.round(getRotation(activeImg))}°`;
    sizeBadge.style.display = "block";
  });

  window.addEventListener("pointermove", (e) => {
    if (!dragState || !activeImg) return;
    e.preventDefault();

    if (dragState.mode === "rotate") {
      const curAngle = Math.atan2(e.clientY - dragState.cy, e.clientX - dragState.cx) * (180 / Math.PI);
      const nextDeg = Math.round(dragState.baseDeg + (curAngle - dragState.startAngle));
      activeImg.dataset.rotateDeg = String(nextDeg);
      activeImg.style.transform = `rotate(${nextDeg}deg)`;
      sizeBadge.textContent = `${nextDeg}°`;
      updateOverlay();
      return;
    }

    const dx = e.clientX - dragState.startX;
    const dy = e.clientY - dragState.startY;
    const id = dragState.handle;
    const isCorner = id.length === 2;

    let nextW = dragState.startW;
    let nextH = dragState.startH;

    if (isCorner) {
      const signX = id.includes("w") ? -1 : 1;
      const signY = id.includes("n") ? -1 : 1;
      const deltaW = dx * signX;
      const deltaH = dy * signY * dragState.aspect;
      const chosen = Math.abs(deltaW) >= Math.abs(deltaH) ? deltaW : deltaH;
      nextW = Math.min(dragState.maxW, Math.max(40, dragState.startW + chosen));
      nextH = Math.max(40, nextW / dragState.aspect);
      activeImg.style.width = Math.round(nextW) + "px";
      activeImg.style.height = "auto";
    } else if (id === "e" || id === "w") {
      const signX = id === "w" ? -1 : 1;
      nextW = Math.min(dragState.maxW, Math.max(40, dragState.startW + dx * signX));
      activeImg.style.width = Math.round(nextW) + "px";
      activeImg.style.height = Math.round(dragState.startH) + "px";
    } else if (id === "n" || id === "s") {
      const signY = id === "n" ? -1 : 1;
      nextH = Math.max(40, dragState.startH + dy * signY);
      activeImg.style.width = Math.round(dragState.startW) + "px";
      activeImg.style.height = Math.round(nextH) + "px";
    }

    activeImg.style.maxWidth = "100%";
    sizeBadge.textContent = `${Math.round(nextW)} × ${Math.round(nextH)} px`;
    updateOverlay();
  });

  window.addEventListener("pointerup", () => {
    if (!dragState) return;
    dragState = null;
    sizeBadge.style.display = "none";
    updateOverlay();
  });

  document.body.appendChild(overlay);
  document.body.appendChild(actionBar);

  document.addEventListener("click", (e) => {
    const editor = getEditor();
    if (!editor) return;
    const target = e.target;
    if (target && target.tagName === "IMG" && editor.contains(target)) {
      selectImage(target);
      return;
    }
    if (target && (overlay.contains(target) || actionBar.contains(target))) return;
    clearSelection();
  });

  window.addEventListener("scroll", updateOverlay, true);
  window.addEventListener("resize", updateOverlay);

  imgBtn.addEventListener("click", () => {
    const fromDevice = confirm("Выбрать картинку с устройства?\n\nОК — загрузить файл\nОтмена — вставить ссылку или путь images/...");
    if (fromDevice) {
      fileInput.click();
      return;
    }
    const url = (prompt("Ссылка на картинку (https://... или images/...):") || "").trim();
    if (!url) return;
    if (!isValidImageUrl(url)) {
      alert("Укажи корректную ссылку https://... или путь images/...");
      return;
    }
    insertImgElement(url, "Изображение");
  });

  fileInput.addEventListener("change", async () => {
    const file = fileInput.files && fileInput.files[0];
    fileInput.value = "";
    if (!file) return;
    try {
      const dataUrl = await readImageFile(file);
      insertImgElement(dataUrl, file.name);
    } catch (err) {
      alert(err.message);
    }
  });
})();
