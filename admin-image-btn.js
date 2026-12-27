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

  function insertImgElement(src, altText) {
    const editor = getEditor();
    if (!editor || !src) return;
    editor.focus();

    const img = document.createElement("img");
    img.src = src;
    img.alt = altText || "Изображение";
    img.loading = "lazy";
    img.style.maxWidth = "100%";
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
