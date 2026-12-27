import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const MENU_COLLECTION = "menuItems";

const SECTION_LABELS = {
  files: "Файлы",
  projects: "Другие проекты",
  tips: "Рекомендации и советы",
  socials: "Другие соц. сети",
  ads: "Реклама"
};

function readPngAsDataUrl(file, maxSide = 192) {
  return new Promise((resolve, reject) => {
    if (!file) {
      resolve("");
      return;
    }
    if (file.type !== "image/png" && !file.name.toLowerCase().endsWith(".png")) {
      reject(new Error("Выбери картинку в формате PNG (.png)."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Не удалось прочитать PNG-файл."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Файл повреждён или не является картинкой PNG."));
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/png"));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

function isValidPngSource(value) {
  const clean = String(value || "").trim();
  if (!clean) return true;
  return (
    clean.startsWith("data:image/png") ||
    clean.startsWith("https://") ||
    clean.startsWith("http://") ||
    clean.startsWith("images/") ||
    clean.startsWith("./") ||
    clean.startsWith("/")
  );
}

export function mountAdminActionHub(container, { db, getKeySecret, onOpenPostEditor } = {}) {
  if (!container || !db) return;

  container.innerHTML = `
    <div style="margin-top:16px;padding-top:16px;border-top:1px solid var(--border);">
      <div class="actions" style="margin-top:0;margin-bottom:12px;">
        <button type="button" id="hubFocusPostBtn" class="secondary">Новый пост вики</button>
        <button type="button" id="hubToggleFileFormBtn" class="primary">Добавить файл / карточку меню</button>
      </div>

      <form id="hubMenuItemForm" class="hidden" style="padding:14px;border:1px solid var(--border);border-radius:12px;background:#f8fafc;">
        <h2 style="margin-top:0;">Карточка раздела верхнего меню</h2>

        <label for="hubSectionSelect">Раздел</label>
        <select id="hubSectionSelect">
          <option value="files">Файлы</option>
          <option value="projects">Другие проекты</option>
          <option value="tips">Рекомендации и советы</option>
          <option value="socials">Другие соц. сети</option>
          <option value="ads">Реклама</option>
        </select>

        <label for="hubTitleInput">Название файла или карточки</label>
        <input id="hubTitleInput" type="text" required placeholder="Например: Gacha Jammerix">

        <label for="hubDescInput">Короткое описание</label>
        <textarea id="hubDescInput" rows="2" placeholder="Что это за файл или проект"></textarea>

        <label for="hubUrlInput">Ссылка на скачивание или страницу (необязательно)</label>
        <input id="hubUrlInput" type="text" placeholder="https://...">

        <label for="hubIconFileInput">PNG-иконка с устройства (автоматически сжимается до 192×192)</label>
        <input id="hubIconFileInput" type="file" accept="image/png,.png">

        <label for="hubIconUrlInput">Или путь / HTTPS-ссылка на PNG-иконку</label>
        <input id="hubIconUrlInput" type="text" placeholder="images/files/my-icon.png или https://...">

        <div id="hubIconPreviewWrap" class="hidden" style="margin-top:10px;display:flex;align-items:center;gap:12px;">
          <img id="hubIconPreview" alt="Предпросмотр PNG" style="width:64px;height:64px;object-fit:contain;border:1px solid var(--border);border-radius:12px;background:#fff;padding:4px;">
          <button type="button" id="hubClearIconBtn" class="danger">Убрать иконку</button>
        </div>

        <div class="actions">
          <button type="submit" class="primary">Сохранить карточку</button>
        </div>
        <div id="hubMenuStatus" class="status"></div>
      </form>

      <div id="hubMenuItemsList" style="margin-top:14px;"></div>
    </div>
  `;

  const form = container.querySelector("#hubMenuItemForm");
  const sectionSelect = container.querySelector("#hubSectionSelect");
  const titleInput = container.querySelector("#hubTitleInput");
  const descInput = container.querySelector("#hubDescInput");
  const urlInput = container.querySelector("#hubUrlInput");
  const iconFileInput = container.querySelector("#hubIconFileInput");
  const iconUrlInput = container.querySelector("#hubIconUrlInput");
  const previewWrap = container.querySelector("#hubIconPreviewWrap");
  const previewImg = container.querySelector("#hubIconPreview");
  const clearIconBtn = container.querySelector("#hubClearIconBtn");
  const statusEl = container.querySelector("#hubMenuStatus");
  const listEl = container.querySelector("#hubMenuItemsList");

  let uploadedPngDataUrl = "";

  function setStatus(text, isErr = false) {
    statusEl.textContent = text;
    statusEl.className = "status " + (text ? (isErr ? "err" : "ok") : "");
  }

  function updatePreview() {
    const src = uploadedPngDataUrl || iconUrlInput.value.trim();
    if (src && isValidPngSource(src)) {
      previewImg.src = src;
      previewWrap.classList.remove("hidden");
    } else {
      previewImg.removeAttribute("src");
      previewWrap.classList.add("hidden");
    }
  }

  container.querySelector("#hubFocusPostBtn").addEventListener("click", () => {
    if (typeof onOpenPostEditor === "function") onOpenPostEditor();
  });

  container.querySelector("#hubToggleFileFormBtn").addEventListener("click", () => {
    form.classList.toggle("hidden");
    if (!form.classList.contains("hidden")) {
      loadItems();
    }
  });

  iconFileInput.addEventListener("change", async () => {
    const file = iconFileInput.files && iconFileInput.files[0];
    if (!file) {
      uploadedPngDataUrl = "";
      updatePreview();
      return;
    }
    try {
      uploadedPngDataUrl = await readPngAsDataUrl(file);
      iconUrlInput.value = "";
      setStatus("PNG-иконка готова к сохранению.");
      updatePreview();
    } catch (err) {
      uploadedPngDataUrl = "";
      iconFileInput.value = "";
      setStatus(err.message, true);
      updatePreview();
    }
  });

  iconUrlInput.addEventListener("input", () => {
    if (iconUrlInput.value.trim()) {
      uploadedPngDataUrl = "";
      iconFileInput.value = "";
    }
    updatePreview();
  });

  clearIconBtn.addEventListener("click", () => {
    uploadedPngDataUrl = "";
    iconFileInput.value = "";
    iconUrlInput.value = "";
    updatePreview();
  });

  async function loadItems() {
    listEl.textContent = "Загрузка карточек меню...";
    try {
      const snap = await getDocs(collection(db, MENU_COLLECTION));
      if (snap.empty) {
        listEl.textContent = "";
        return;
      }
      listEl.innerHTML = "";
      snap.forEach((docSnap) => {
        const data = docSnap.data() || {};
        const row = document.createElement("div");
        row.className = "post-item";

        const left = document.createElement("div");
        left.style.display = "flex";
        left.style.alignItems = "center";
        left.style.gap = "10px";

        const iconSrc = data.icon || data.pngIcon || data.iconUrl || "";
        if (iconSrc && isValidPngSource(iconSrc)) {
          const thumb = document.createElement("img");
          thumb.src = iconSrc;
          thumb.alt = data.title || "";
          thumb.style.width = "38px";
          thumb.style.height = "38px";
          thumb.style.objectFit = "contain";
          thumb.style.borderRadius = "8px";
          left.appendChild(thumb);
        }

        const textWrap = document.createElement("div");
        const title = document.createElement("strong");
        title.textContent = data.title || "(без названия)";
        const meta = document.createElement("div");
        meta.className = "post-meta";
        meta.textContent = SECTION_LABELS[data.section] || data.section || "Файлы";
        textWrap.append(title, meta);
        left.appendChild(textWrap);

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "danger";
        delBtn.textContent = "Удалить";
        delBtn.addEventListener("click", async () => {
          if (!confirm("Удалить эту карточку?")) return;
          try {
            await deleteDoc(doc(db, MENU_COLLECTION, docSnap.id));
            await loadItems();
          } catch (err) {
            setStatus("Ошибка удаления: " + err.message, true);
          }
        });

        row.append(left, delBtn);
        listEl.appendChild(row);
      });
    } catch (err) {
      listEl.textContent = "Не удалось загрузить карточки: " + err.message;
    }
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const keySecret = typeof getKeySecret === "function" ? getKeySecret() : null;
    if (!keySecret) {
      setStatus("Сначала подтверди вход картинкой-ключом.", true);
      return;
    }

    const iconValue = uploadedPngDataUrl || iconUrlInput.value.trim();
    if (!isValidPngSource(iconValue)) {
      setStatus("Укажи корректный PNG-файл, путь images/... или ссылку https://...", true);
      return;
    }

    const title = titleInput.value.trim();
    const description = descInput.value.trim();
    const downloadUrl = urlInput.value.trim();

    if (!title || (!description && !downloadUrl)) {
      setStatus("Заполни название и описание (или ссылку на скачивание).", true);
      return;
    }

    setStatus("Сохраняю карточку...");
    try {
      await addDoc(collection(db, MENU_COLLECTION), {
        section: sectionSelect.value,
        title,
        description,
        downloadUrl,
        icon: iconValue,
        pngIcon: iconValue,
        keyProof: keySecret,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      titleInput.value = "";
      descInput.value = "";
      urlInput.value = "";
      uploadedPngDataUrl = "";
      iconFileInput.value = "";
      iconUrlInput.value = "";
      updatePreview();
      setStatus("Карточка сохранена.");
      await loadItems();
    } catch (err) {
      setStatus("Ошибка Firestore: " + err.message, true);
    }
  });

  loadItems();
}
