(function () {
  Если (document.getElementById("insertImageBtn")) возвращается;

  const anchorBtn =
    document.getElementById("gifBtn") ||
    document.getElementById("spoilerBtn") ||
    document.querySelector(".toolbar button");

  if (!anchorBtn || !anchorBtn.parentElement) return;

  const imgBtn = document.createElement("button");
  imgBtn.id = "insertImageBtn";
  imgBtn.type = "button";
  imgBtn.textContent = "Тайнка";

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

  function insertImgElement(src, altText) {
    const editor = getEditor();
    if (!editor || !src) return;
    editor.focus();

    const img = document.createElement("img");
    img.src = src;
    img.alt = altText || «Изображение»;
    img.loading = "lazy";
    img.style.maxWidth = "100%";
    img.style.width = "320px";
    img.style.height = "auto";
    img.style.display = "block";
    img.style.margin = "10px 0";
    img.style.borderRadius = "10px";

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

      если (isGif) {
        if (file.size > 650 * 1024) {
          ignore(new Error("GIF больше 650 КБ — вставьте его по ссылке или из папки images/."));
          return;
        }
        const reader = new FileReader();
        reader.onerror = () => ignore(new Error("Не удалось прочитать GIF."));
        reader.onload = () => resolve(String(reader.result || ""));
        reader.readAsDataURL(file);
        return;
      }

      const reader = new FileReader();
      reader.onerror = () => ignore(new Error("Не удалось записать картинку."));
      reader.onload = () => {
        const probe = new Image();
        Probe.onerror = () => ignore(new Error("Файл не является корректной картинкой."));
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
      ширина: 14px;
      высота: 14 пикселей;
      фон: #1565c0;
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
      слева: 50%;
      top: -28px;
      transform: translateX(-50%);
      фон: #212121;
      цвет: #ffffff;
      font-size: 11px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 6px;
      white-space: nowrap;
      pointer-events: none;
    }
    .img-resize-rotate-stem {
      position: absolute;
      слева: 50%;
      top: -24px;
      ширина: 2px;
      высота: 24 пикселя;
      фон: #1e88e5;
      transform: translateX(-50%);
      pointer-events: none;
    }
    .img-resize-rotate-dot {
      position: absolute;
      слева: 50%;
      top: -26px;
      ширина: 22px;
      высота: 22px;
      border-radius: 50%;
      фон: #111111;
      border: 2px solid #ffffff;
      цвет: #ffffff;
      font-size: 13px;
      line-height: 18px;
      text-align: center;
      transform: translate(-50%, -50%);
      pointer-events: auto;
      touch-action: none;
      курсор: grab;
      user-select: none;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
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
  RotateDot.title = "Повернуть картинку";
  rotateDot.textContent = "↻";
  overlay.appendChild(rotateDot);

  const sizeBadge = document.createElement("div");
  sizeBadge.className = "img-resize-badge";
  sizeBadge.style.display = "none";
  overlay.appendChild(sizeBadge);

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
      activeImg = null;
      return;
    }
    const rect = activeImg.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4) {
      overlay.style.display = "none";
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
  }

  HANDLES.forEach((h) => {
    const dot = document.createElement("div");
    dot.className = "img-resize-dot";
    dot.style.left = h.left;
    dot.style.top = h.top;
    dot.style.cursor = h.cursor;

    dot.addEventListener("pointerdown", (e) => {
      если (!activeImg) return;
      e.preventDefault();
      e.stopPropagation();
      dot.setPointerCapture(e.pointerId);

      const rect = activeImg.getBoundingClientRect();
      const startW = activeImg.offsetWidth || rect.width;
      const startH = activeImg.offsetHeight || rect.height;
      const editor = getEditor();
      const maxW = editor ? Math.max(120, editor.clientWidth - 16) : 900;

      dragState = {
        режим: "изменение размера",
        handle: h.id,
        pointerId: e.pointerId,
        target: dot,
        startX: e.clientX,
        startY: e.clientY,
        startW,
        startH,
        maxW,
        аспект: startW / Math.max(1, startH)
      };

      sizeBadge.textContent = `${Math.round(startW)} × ${Math.round(startH)} px`;
      sizeBadge.style.display = "block";
    });

    overlay.appendChild(dot);
  });

  rotateDot.addEventListener("pointerdown", (e) => {
    если (!activeImg) return;
    e.preventDefault();
    e.stopPropagation();
    rotateDot.setPointerCapture(e.pointerId);

    const rect = activeImg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const startAngle = Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI);

    dragState = {
      режим: "поворот",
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

    если (isCorner) {
      const signX = id.includes("w") ? -1 : 1;
      const signY = id.includes("n") ? -1 : 1;
      const deltaW = dx * signX;
      const deltaH = dy *signY * dragState.aspect;
      выбрана константа = Math.abs(deltaW) >= Math.abs(deltaH) ? дельтаW : дельтаH;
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
      constsignY = id === "n"? -1 : 1;
      nextH = Math.max(40, dragState.startH + dy *signY);
      activeImg.style.width = Math.round(dragState.startW) + "px";
      activeImg.style.height = Math.round(nextH) + "px";
    }

    activeImg.style.maxWidth = "100%";
    sizeBadge.textContent = `${Math.round(nextW)} × ${Math.round(nextH)} px`;
    updateOverlay();
  });

  window.addEventListener("pointerup", () => {
    Если (!dragState) вернуть;
    dragState = null;
    sizeBadge.style.display = "none";
    updateOverlay();
  });

  document.body.appendChild(overlay);

  document.addEventListener("click", (e) => {
    const editor = getEditor();
    если (!editor) вернуть;
    const target = e.target;
    if (target && target.tagName === "IMG" && editor.contains(target)) {
      selectImage(target);
      return;
    }
    if (target && overlay.contains(target)) return;
    clearSelection();
  });

  window.addEventListener("scroll", updateOverlay, true);
  window.addEventListener("resize", updateOverlay);

  imgBtn.addEventListener("click", () => {
    const fromDevice = Confirm("Выбрать картинку с устройства?\n\nОК — загрузить файл\nОтмена — вставить ссылку или путь images/...");
    если (fromDevice) {
      fileInput.click();
      return;
    }
    const url = (prompt("Ссылка на картинку (https://... или images/...):") || "").trim();
    Если (!url) вернуть;
    if (!isValidImageUrl(url)) {
      alert("Укажите корректную ссылку https://... или путь images/...");
      return;
    }
    insertImgElement(url, "И питание");
  });

  fileInput.addEventListener("change", async () => {
    const file = fileInput.files && fileInput.files[0];
    fileInput.value = "";
    если (!файл) вернуть;
    try {
      const dataUrl = await readImageFile(file);
      insertImgElement(dataUrl, file.name);
    } catch (err) {
      alert(err.message);
    }
  });
})();
