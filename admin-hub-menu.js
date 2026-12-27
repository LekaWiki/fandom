import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  setDoc,
  getDoc,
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

function formatAdminDateTime(value) {
  if (!value) return "—";
  const date = typeof value.toDate === "function" ? value.toDate() : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("ru-RU", {
    timeZone: "Asia/Yekaterinburg",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function readPngAsDataUrl(file, maxSide = 192) {
  return new Promise((resolve, reject) => {
    if (!file) {
      resolve("");
      return;
    }
    const lowerName = file.name.toLowerCase();
    const isGif = file.type === "image/gif" || lowerName.endsWith(".gif");
    if (isGif) {
      if (file.size > 650 * 1024) {
        reject(new Error("GIF больше 650 КБ — вставь его по ссылке https://... или из папки images/."));
        return;
      }
      const gifReader = new FileReader();
      gifReader.onerror = () => reject(new Error("Не удалось прочитать GIF-файл."));
      gifReader.onload = () => resolve(String(gifReader.result || ""));
      gifReader.readAsDataURL(file);
      return;
    }
    if (file.type !== "image/png" && !lowerName.endsWith(".png")) {
      reject(new Error("Выбери картинку в формате PNG (.png) или GIF (.gif)."));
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
    clean.startsWith("data:image/gif") ||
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
        <label class="tool-chip" style="cursor:pointer;margin:0;padding:8px 12px;border:1px solid var(--border);border-radius:10px;background:#fff;">
          <input type="checkbox" id="hubSnowToggle">
          Снег на шапке сайта
        </label>
      </div>

      <form id="hubMenuItemForm" class="hidden" style="padding:14px;border:1px solid var(--border);border-radius:12px;background:#f8fafc;">
        <h2 id="hubFormHeading" style="margin-top:0;">Карточка раздела верхнего меню</h2>

        <label for="hubSectionSelect">Раздел</label>
        <select id="hubSectionSelect">
          <option value="files">Файлы</option>
          <option value="projects">Другие проекты</option>
          <option value="tips">Рекомендации и советы</option>
          <option value="socials">Другие соц. сети</option>
          <option value="ads">Реклама</option>
        </select>

        <label for="hubTitleInput">Название файла или карточки</label>
        <input id="hubTitleInput" type="text" required placeholder="Например: Мой архив">

        <label for="hubDescInput">Короткое описание</label>
        <textarea id="hubDescInput" rows="2" placeholder="Что это за файл или проект"></textarea>

        <label for="hubUrlInput">Ссылка на скачивание или страницу (необязательно)</label>
        <input id="hubUrlInput" type="text" placeholder="https://...">

        <label for="hubSpoilerTitleInput">Заголовок спойлера (необязательно)</label>
        <input id="hubSpoilerTitleInput" type="text" placeholder="Например: Инструкция по установке">

        <label for="hubSpoilerBodyInput">Скрытый текст спойлера</label>
        <textarea id="hubSpoilerBodyInput" rows="2" placeholder="Появится после нажатия на кнопку"></textarea>

        <label for="hubIconFileInput">PNG или GIF-иконка с устройства (PNG сжимается до 192×192)</label>
        <input id="hubIconFileInput" type="file" accept="image/png,image/gif,.png,.gif">

        <label for="hubIconUrlInput">Или путь / HTTPS-ссылка на PNG/GIF-иконку</label>
        <input id="hubIconUrlInput" type="text" placeholder="images/files/my-icon.png или https://...">

        <div id="hubIconPreviewWrap" class="hidden" style="margin-top:10px;display:flex;align-items:center;gap:12px;">
          <img id="hubIconPreview" alt="Предпросмотр иконки" style="width:64px;height:64px;object-fit:contain;border:1px solid var(--border);border-radius:12px;background:#fff;padding:4px;">
          <button type="button" id="hubClearIconBtn" class="danger">Убрать иконку</button>
        </div>

        <div class="actions">
          <button type="submit" id="hubSubmitBtn" class="primary">Сохранить карточку</button>
          <button type="button" id="hubCancelEditBtn" class="secondary hidden">Отменить</button>
        </div>
        <div id="hubMenuStatus" class="status"></div>
      </form>

      <div id="hubMenuItemsList" style="margin-top:14px;"></div>
    </div>
  `;

  const form = container.querySelector("#hubMenuItemForm");
  const formHeading = container.querySelector("#hubFormHeading");
  const submitBtn = container.querySelector("#hubSubmitBtn");
  const cancelEditBtn = container.querySelector("#hubCancelEditBtn");
  const sectionSelect = container.querySelector("#hubSectionSelect");
  const titleInput = container.querySelector("#hubTitleInput");
  const descInput = container.querySelector("#hubDescInput");
  const urlInput = container.querySelector("#hubUrlInput");
  const spoilerTitleInput = container.querySelector("#hubSpoilerTitleInput");
  const spoilerBodyInput = container.querySelector("#hubSpoilerBodyInput");
  const iconFileInput = container.querySelector("#hubIconFileInput");
  const iconUrlInput = container.querySelector("#hubIconUrlInput");
  const previewWrap = container.querySelector("#hubIconPreviewWrap");
  const previewImg = container.querySelector("#hubIconPreview");
  const clearIconBtn = container.querySelector("#hubClearIconBtn");
  const statusEl = container.querySelector("#hubMenuStatus");
  const listEl = container.querySelector("#hubMenuItemsList");

  let editingItemId = null;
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

  function resetForm() {
    editingItemId = null;
    formHeading.textContent = "Карточка раздела верхнего меню";
    submitBtn.textContent = "Сохранить карточку";
    cancelEditBtn.classList.add("hidden");
    sectionSelect.value = "files";
    titleInput.value = "";
    descInput.value = "";
    urlInput.value = "";
    spoilerTitleInput.value = "";
    spoilerBodyInput.value = "";
    uploadedPngDataUrl = "";
    iconFileInput.value = "";
    iconUrlInput.value = "";
    updatePreview();
  }

  function startEditing(id, data) {
    editingItemId = id;
    formHeading.textContent = "Редактирование карточки";
    submitBtn.textContent = "Сохранить изменения";
    cancelEditBtn.classList.remove("hidden");
    form.classList.remove("hidden");

    sectionSelect.value = SECTION_LABELS[data.section] ? data.section : "files";
    titleInput.value = data.title || "";
    descInput.value = data.description || data.desc || "";
    urlInput.value = data.downloadUrl || data.url || data.fileUrl || "";
    spoilerTitleInput.value = data.spoilerTitle || "";
    spoilerBodyInput.value = data.spoilerBody || "";

    const existingIcon = String(data.icon || data.pngIcon || data.iconUrl || "").trim();
    iconFileInput.value = "";
    if (existingIcon.startsWith("data:image/png") || existingIcon.startsWith("data:image/gif")) {
      uploadedPngDataUrl = existingIcon;
      iconUrlInput.value = "";
    } else {
      uploadedPngDataUrl = "";
      iconUrlInput.value = existingIcon;
    }

    updatePreview();
    setStatus("");
    form.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  container.querySelector("#hubFocusPostBtn").addEventListener("click", () => {
    if (typeof onOpenPostEditor === "function") onOpenPostEditor();
  });

  container.querySelector("#hubToggleFileFormBtn").addEventListener("click", () => {
    if (editingItemId) {
      resetForm();
      form.classList.remove("hidden");
      setStatus("");
      return;
    }
    form.classList.toggle("hidden");
    if (!form.classList.contains("hidden")) {
      loadItems();
    }
  });

  cancelEditBtn.addEventListener("click", () => {
    resetForm();
    setStatus("");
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
      setStatus("Иконка готова к сохранению.");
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
        meta.textContent =
          (SECTION_LABELS[data.section] || data.section || "Файлы") +
          " • Создано: " +
          formatAdminDateTime(data.createdAt) +
          " • Изменено: " +
          formatAdminDateTime(data.updatedAt);
        textWrap.append(title, meta);
        left.appendChild(textWrap);

        const btns = document.createElement("div");
        btns.className = "actions";
        btns.style.marginTop = "0";

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "secondary";
        editBtn.textContent = "Изменить";
        editBtn.addEventListener("click", () => startEditing(docSnap.id, data));

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "danger";
        delBtn.textContent = "Удалить";
        delBtn.addEventListener("click", async () => {
          if (!confirm("Удалить эту карточку?")) return;
          try {
            await deleteDoc(doc(db, MENU_COLLECTION, docSnap.id));
            if (editingItemId === docSnap.id) {
              resetForm();
            }
            await loadItems();
          } catch (err) {
            setStatus("Ошибка удаления: " + err.message, true);
          }
        });

        btns.append(editBtn, delBtn);
        row.append(left, btns);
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
      setStatus("Укажи корректный PNG/GIF-файл, путь images/... или ссылку https://...", true);
      return;
    }

    const title = titleInput.value.trim();
    const description = descInput.value.trim();
    const downloadUrl = urlInput.value.trim();

    if (!title || (!description && !downloadUrl)) {
      setStatus("Заполни название и описание (или ссылку на скачивание).", true);
      return;
    }

    const payload = {
      section: sectionSelect.value,
      title,
      description,
      downloadUrl,
      spoilerTitle: spoilerTitleInput.value.trim(),
      spoilerBody: spoilerBodyInput.value.trim(),
      icon: iconValue,
      pngIcon: iconValue,
      keyProof: keySecret,
      updatedAt: serverTimestamp()
    };

    const wasEditing = Boolean(editingItemId);
    setStatus(wasEditing ? "Обновляю карточку..." : "Сохраняю карточку...");
    try {
      if (wasEditing) {
        await updateDoc(doc(db, MENU_COLLECTION, editingItemId), payload);
      } else {
        payload.createdAt = serverTimestamp();
        await addDoc(collection(db, MENU_COLLECTION), payload);
      }
      resetForm();
      setStatus(wasEditing ? "Карточка обновлена." : "Карточка сохранена.");
      await loadItems();
    } catch (err) {
      setStatus("Ошибка Firestore: " + err.message, true);
    }
  });

  const snowToggle = container.querySelector("#hubSnowToggle");
  const siteSettingsRef = doc(db, "settings", "site");

  getDoc(siteSettingsRef)
    .then((snap) => {
      if (snap.exists() && snowToggle) {
        snowToggle.checked = Boolean(snap.data().snowEnabled);
      }
    })
    .catch(() => {});

  snowToggle?.addEventListener("change", async () => {
    const keySecret = typeof getKeySecret === "function" ? getKeySecret() : null;
    if (!keySecret) {
      snowToggle.checked = !snowToggle.checked;
      setStatus("Сначала подтверди вход картинкой-ключом.", true);
      return;
    }
    try {
      await setDoc(
        siteSettingsRef,
        {
          snowEnabled: snowToggle.checked,
          keyProof: keySecret,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
      setStatus(snowToggle.checked ? "Снег на шапке включён." : "Снег на шапке выключен.");
    } catch (err) {
      snowToggle.checked = !snowToggle.checked;
      setStatus("Ошибка сохранения настройки снега: " + err.message, true);
    }
  });

  const storiesMount = document.createElement("div");
  storiesMount.id = "hubStoriesMount";
  container.appendChild(storiesMount);

  import("./stories-addon.js")
    .then((mod) => {
      const fn = mod.mountAdminStoriesManager || mod.mountStoriesAdmin;
      if (typeof fn === "function") {
        fn(storiesMount, { db, getKeySecret });
      }
    })
    .catch((err) => {
      console.warn("Не удалось загрузить stories-addon.js:", err);
    });

  const mailMount = document.createElement("div");
  mailMount.id = "hubMailMount";
  container.appendChild(mailMount);

  import("./mail-addon.js")
    .then((mod) => {
      if (typeof mod.mountAdminMailManager === "function") {
        mod.mountAdminMailManager(mailMount, { db, getKeySecret });
      }
    })
    .catch((err) => {
      console.warn("Не удалось загрузить mail-addon.js:", err);
    });

  loadItems();
}
