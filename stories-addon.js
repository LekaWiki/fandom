import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const STORIES_COLLECTION = "stories";

export const STORY_PLACEMENTS = {
  home: "Главная страница",
  mickeymouseavi: "Канал mickeymouseavi",
  kitty: "Канал KITTY-роблокс",
  pva: "Канал ПВА",
  lein: "Канал ЛЕИН",
  marsik: "Канал Марсик",
  apolinariya: "Канал Apolinariya Vdovina",
  projects: "Раздел: Другие проекты",
  tips: "Раздел: Рекомендации и советы",
  socials: "Раздел: Другие соц. сети",
  ads: "Раздел: Реклама",
  files: "Раздел: Файлы"
};

function formatYekaterinburgDateTime(value) {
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

function formatPublicDate(value) {
  if (!value) return "";
  const date = typeof value.toDate === "function" ? value.toDate() : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("ru-RU", {
    timeZone: "Asia/Yekaterinburg",
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
}

function toDatetimeLocalValue(isoOrTimestamp) {
  if (!isoOrTimestamp) return "";
  const date =
    typeof isoOrTimestamp.toDate === "function"
      ? isoOrTimestamp.toDate()
      : new Date(isoOrTimestamp);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Yekaterinburg",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).formatToParts(date);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}T${map.hour}:${map.minute}`;
}

function fromYekaterinburgLocalInput(localStr) {
  const clean = String(localStr || "").trim();
  if (!clean) return "";
  const withSeconds = clean.length === 16 ? clean + ":00" : clean;
  const parsed = new Date(withSeconds + "+05:00");
  return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString();
}

function compressStoryPhoto(file, maxSide = 900) {
  return new Promise((resolve, reject) => {
    const lower = file.name.toLowerCase();
    const isGif = file.type === "image/gif" || lower.endsWith(".gif");
    if (isGif) {
      if (file.size > 450 * 1024) {
        reject(new Error(`GIF "${file.name}" больше 450 КБ — вставь его по ссылке https://...`));
        return;
      }
      const r = new FileReader();
      r.onerror = () => reject(new Error("Не удалось прочитать GIF."));
      r.onload = () => resolve(String(r.result || ""));
      r.readAsDataURL(file);
      return;
    }
    if (!file.type.startsWith("image/")) {
      reject(new Error(`Файл "${file.name}" не является изображением.`));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Не удалось прочитать фото."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Повреждённое изображение."));
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        const outType = file.type === "image/png" ? "image/png" : "image/jpeg";
        resolve(canvas.toDataURL(outType, 0.82));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function isStoryPublishedNow(story) {
  if (!story || story.status !== "scheduled" || !story.publishAt) return false;
  const pubDate = new Date(story.publishAt);
  if (Number.isNaN(pubDate.getTime())) return false;
  return Date.now() >= pubDate.getTime();
}

export async function renderSiteStories(db, placementKey, openPost) {
  if (!db || !placementKey) return;
  const targetHost =
    placementKey === "home"
      ? document.getElementById("homeView")
      : document.getElementById("channelView");
  if (!targetHost) return;

  let stories = [];
  try {
    const snap = await getDocs(collection(db, STORIES_COLLECTION));
    stories = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((s) => (s.placement || "home") === placementKey && isStoryPublishedNow(s));
  } catch (err) {
    console.warn("Не удалось загрузить истории:", err);
    return;
  }

  const existing = document.getElementById("siteStoriesBlock");
  if (existing) existing.remove();
  if (!stories.length) return;

  stories.sort((a, b) => new Date(b.publishAt).getTime() - new Date(a.publishAt).getTime());

  const section = document.createElement("section");
  section.id = "siteStoriesBlock";
  section.style.marginBottom = "36px";

  const heading = document.createElement("h2");
  heading.className = "sections-header";
  heading.textContent = "Истории и заметки:";
  section.appendChild(heading);

  const grid = document.createElement("div");
  grid.className = "cards-grid";

  stories.forEach((story) => {
    const photos = Array.isArray(story.photos) ? story.photos : [];
    const card = document.createElement("article");
    card.className = "channel-card";

    if (photos.length > 0) {
      const coverWrap = document.createElement("div");
      coverWrap.className = "avatar-circle";
      const img = document.createElement("img");
      img.src = photos[0];
      img.alt = story.title || "";
      coverWrap.appendChild(img);
      card.appendChild(coverWrap);
    }

    const title = document.createElement("h3");
    title.className = "card-title";
    title.textContent = story.title || "Заметка";
    card.appendChild(title);

    if (story.text) {
      const desc = document.createElement("p");
      desc.className = "card-desc";
      desc.textContent =
        story.text.length > 130 ? story.text.slice(0, 127) + "..." : story.text;
      card.appendChild(desc);
    }

    const badge = document.createElement("span");
    badge.className = "card-owner";
    badge.textContent =
      photos.length > 1 ? `Заметка • ${photos.length} фото` : "История / заметка";
    card.appendChild(badge);

    const dateText = formatPublicDate(story.createdAt || story.publishAt);
    if (dateText) {
      const dateEl = document.createElement("div");
      dateEl.className = "card-date";
      dateEl.textContent = "Создано: " + dateText;
      card.appendChild(dateEl);
    }

    card.addEventListener("click", () => {
      const photosHtml = photos
        .map(
          (src) =>
            `<img src="${escapeHtml(src)}" alt="" style="max-width:100%;border-radius:12px;margin:10px 0;display:block;">`
        )
        .join("");
      const textHtml = story.text
        ? `<p style="white-space:pre-wrap;margin-bottom:12px;">${escapeHtml(story.text)}</p>`
        : "";
      const spTitle = String(story.spoilerTitle || "").trim();
      const spBody = String(story.spoilerBody || "").trim();
      const spoilerHtml =
        spTitle && spBody
          ? `<details class="wiki-spoiler"><summary>${escapeHtml(spTitle)}</summary><div class="wiki-spoiler-body">${escapeHtml(spBody)}</div></details>`
          : "";

      if (typeof openPost === "function") {
        openPost({
          title: story.title || "Заметка",
          createdAt: story.createdAt || story.publishAt,
          content: textHtml + photosHtml + spoilerHtml
        });
      }
    });

    grid.appendChild(card);
  });

  section.appendChild(grid);

  if (placementKey === "home") {
    const wikiHeading = targetHost.querySelector(".wiki-heading");
    if (wikiHeading) {
      targetHost.insertBefore(section, wikiHeading);
    } else {
      targetHost.appendChild(section);
    }
  } else {
    const subheading = targetHost.querySelector(".channel-subheading");
    if (subheading) {
      targetHost.insertBefore(section, subheading);
    } else {
      targetHost.appendChild(section);
    }
  }
}

export function mountAdminStoriesManager(container, { db, getKeySecret } = {}) {
  if (!container || !db) return;

  const placementOptions = Object.entries(STORY_PLACEMENTS)
    .map(([val, label]) => `<option value="${val}">${label}</option>`)
    .join("");

  container.innerHTML = `
    <div style="margin-top:16px;padding-top:16px;border-top:1px solid var(--border);">
      <div class="actions" style="margin-top:0;margin-bottom:12px;">
        <button type="button" id="storyToggleFormBtn" class="primary">Создать историю / заметку</button>
      </div>

      <form id="storyEditorForm" class="hidden" style="padding:14px;border:1px solid var(--border);border-radius:12px;background:#f8fafc;">
        <h2 id="storyFormHeading" style="margin-top:0;">Новая история (черновик)</h2>

        <label for="storyTitleInput">Заголовок истории</label>
        <input id="storyTitleInput" type="text" required placeholder="Например: Закулисье новой серии">

        <label for="storyTextInput">Текст заметки</label>
        <textarea id="storyTextInput" rows="4" placeholder="Описание, заметки, подписи к фото..."></textarea>

        <label for="storyPhotosInput">Фотографии или GIF (можно выбрать сразу несколько)</label>
        <input id="storyPhotosInput" type="file" accept="image/*,.gif" multiple>

        <label for="storyPhotoUrlInput">Или добавить ссылку на фото / GIF (https://... или images/...)</label>
        <div style="display:flex;gap:8px;margin-top:6px;">
          <input id="storyPhotoUrlInput" type="text" placeholder="https://..." style="margin-top:0;">
          <button type="button" id="storyAddPhotoUrlBtn" class="secondary">Добавить</button>
        </div>

        <div id="storyPhotosPreview" style="display:flex;flex-wrap:wrap;gap:10px;margin-top:10px;"></div>

        <label for="storySpoilerTitleInput">Заголовок спойлера (необязательно)</label>
        <input id="storySpoilerTitleInput" type="text" placeholder="Например: Секретная деталь">

        <label for="storySpoilerBodyInput">Скрытый текст спойлера</label>
        <textarea id="storySpoilerBodyInput" rows="2" placeholder="Появится при нажатии"></textarea>

        <label for="storyPlacementSelect">Где опубликовать, когда придёт время</label>
        <select id="storyPlacementSelect">${placementOptions}</select>

        <label for="storyPublishAtInput">Дата и время публикации (по Екатеринбургу, необязательно для черновика)</label>
        <input id="storyPublishAtInput" type="datetime-local">

        <div class="actions">
          <button type="button" id="storySaveDraftBtn" class="secondary">Сохранить как черновик (видно только в админке)</button>
          <button type="button" id="storyScheduleBtn" class="primary">Запланировать публикацию</button>
          <button type="button" id="storyCancelBtn" class="danger hidden">Отменить</button>
        </div>
        <div id="storyStatus" class="status"></div>
      </form>

      <div id="storiesAdminList" style="margin-top:14px;"></div>
    </div>
  `;

  const form = container.querySelector("#storyEditorForm");
  const headingEl = container.querySelector("#storyFormHeading");
  const titleInput = container.querySelector("#storyTitleInput");
  const textInput = container.querySelector("#storyTextInput");
  const photosInput = container.querySelector("#storyPhotosInput");
  const photoUrlInput = container.querySelector("#storyPhotoUrlInput");
  const addPhotoUrlBtn = container.querySelector("#storyAddPhotoUrlBtn");
  const photosPreview = container.querySelector("#storyPhotosPreview");
  const spoilerTitleInput = container.querySelector("#storySpoilerTitleInput");
  const spoilerBodyInput = container.querySelector("#storySpoilerBodyInput");
  const placementSelect = container.querySelector("#storyPlacementSelect");
  const publishAtInput = container.querySelector("#storyPublishAtInput");
  const saveDraftBtn = container.querySelector("#storySaveDraftBtn");
  const scheduleBtn = container.querySelector("#storyScheduleBtn");
  const cancelBtn = container.querySelector("#storyCancelBtn");
  const statusEl = container.querySelector("#storyStatus");
  const listEl = container.querySelector("#storiesAdminList");

  let editingStoryId = null;
  let currentPhotos = [];

  function setStatus(text, isErr = false) {
    statusEl.textContent = text;
    statusEl.className = "status " + (text ? (isErr ? "err" : "ok") : "");
  }

  function renderPhotosPreview() {
    photosPreview.innerHTML = "";
    currentPhotos.forEach((src, index) => {
      const box = document.createElement("div");
      box.style.position = "relative";
      box.style.width = "84px";
      box.style.height = "84px";
      box.style.border = "1px solid var(--border)";
      box.style.borderRadius = "10px";
      box.style.overflow = "hidden";
      box.style.background = "#fff";

      const img = document.createElement("img");
      img.src = src;
      img.alt = "";
      img.style.width = "100%";
      img.style.height = "100%";
      img.style.objectFit = "cover";

      const rm = document.createElement("button");
      rm.type = "button";
      rm.textContent = "×";
      rm.title = "Удалить фото";
      rm.style.position = "absolute";
      rm.style.top = "2px";
      rm.style.right = "2px";
      rm.style.padding = "2px 6px";
      rm.style.borderRadius = "6px";
      rm.style.background = "rgba(180,35,24,0.9)";
      rm.style.color = "#fff";
      rm.addEventListener("click", () => {
        currentPhotos.splice(index, 1);
        renderPhotosPreview();
      });

      box.append(img, rm);
      photosPreview.appendChild(box);
    });
  }

  function resetForm() {
    editingStoryId = null;
    headingEl.textContent = "Новая история (черновик)";
    cancelBtn.classList.add("hidden");
    titleInput.value = "";
    textInput.value = "";
    photosInput.value = "";
    photoUrlInput.value = "";
    spoilerTitleInput.value = "";
    spoilerBodyInput.value = "";
    placementSelect.value = "home";
    publishAtInput.value = "";
    currentPhotos = [];
    renderPhotosPreview();
  }

  function startEditing(id, data) {
    editingStoryId = id;
    headingEl.textContent = "Редактирование истории";
    cancelBtn.classList.remove("hidden");
    form.classList.remove("hidden");

    titleInput.value = data.title || "";
    textInput.value = data.text || "";
    spoilerTitleInput.value = data.spoilerTitle || "";
    spoilerBodyInput.value = data.spoilerBody || "";
    placementSelect.value = STORY_PLACEMENTS[data.placement] ? data.placement : "home";
    publishAtInput.value = toDatetimeLocalValue(data.publishAt);
    currentPhotos = Array.isArray(data.photos) ? [...data.photos] : [];
    renderPhotosPreview();
    setStatus("");
    form.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  container.querySelector("#storyToggleFormBtn").addEventListener("click", () => {
    if (editingStoryId) {
      resetForm();
      form.classList.remove("hidden");
      setStatus("");
      return;
    }
    form.classList.toggle("hidden");
  });

  cancelBtn.addEventListener("click", () => {
    resetForm();
    setStatus("");
  });

  photosInput.addEventListener("change", async () => {
    const files = Array.from(photosInput.files || []);
    if (!files.length) return;
    setStatus("Обрабатываю фотографии...");
    try {
      for (const file of files) {
        if (currentPhotos.length >= 6) {
          setStatus("Максимум 6 фото в одной истории.", true);
          break;
        }
        const dataUrl = await compressStoryPhoto(file);
        currentPhotos.push(dataUrl);
      }
      photosInput.value = "";
      renderPhotosPreview();
      setStatus("Фотографии добавлены.");
    } catch (err) {
      photosInput.value = "";
      setStatus(err.message, true);
    }
  });

  addPhotoUrlBtn.addEventListener("click", () => {
    const val = photoUrlInput.value.trim();
    if (!val) return;
    if (
      !val.startsWith("https://") &&
      !val.startsWith("http://") &&
      !val.startsWith("images/") &&
      !val.startsWith("./") &&
      !val.startsWith("/")
    ) {
      setStatus("Ссылка должна начинаться с https:// или images/...", true);
      return;
    }
    if (currentPhotos.length >= 6) {
      setStatus("Максимум 6 фото в одной истории.", true);
      return;
    }
    currentPhotos.push(val);
    photoUrlInput.value = "";
    renderPhotosPreview();
    setStatus("");
  });

  async function saveStory(mode) {
    const keySecret = typeof getKeySecret === "function" ? getKeySecret() : null;
    if (!keySecret) {
      setStatus("Сначала подтверди вход картинкой-ключом.", true);
      return;
    }

    const title = titleInput.value.trim();
    const text = textInput.value.trim();
    if (!title && !text && !currentPhotos.length) {
      setStatus("Добавь заголовок, текст или хотя бы одно фото.", true);
      return;
    }

    let publishAtIso = "";
    if (mode === "scheduled") {
      publishAtIso = fromYekaterinburgLocalInput(publishAtInput.value);
      if (!publishAtIso) {
        setStatus("Укажи дату и время публикации, чтобы запланировать выход.", true);
        return;
      }
    } else if (publishAtInput.value) {
      publishAtIso = fromYekaterinburgLocalInput(publishAtInput.value);
    }

    const payload = {
      title: title || "Без названия",
      text,
      photos: currentPhotos,
      spoilerTitle: spoilerTitleInput.value.trim(),
      spoilerBody: spoilerBodyInput.value.trim(),
      placement: placementSelect.value,
      status: mode,
      publishAt: publishAtIso,
      keyProof: keySecret,
      updatedAt: serverTimestamp()
    };

    const wasEditing = Boolean(editingStoryId);
    setStatus("Сохраняю историю...");
    try {
      if (wasEditing) {
        await updateDoc(doc(db, STORIES_COLLECTION, editingStoryId), payload);
      } else {
        payload.createdAt = serverTimestamp();
        await addDoc(collection(db, STORIES_COLLECTION), payload);
      }
      resetForm();
      setStatus(
        mode === "scheduled"
          ? "История запланирована и выйдет в указанное время."
          : "Черновик сохранён (виден только в админке)."
      );
      await loadStories();
    } catch (err) {
      setStatus("Ошибка Firestore: " + err.message, true);
    }
  }

  saveDraftBtn.addEventListener("click", () => saveStory("draft"));
  scheduleBtn.addEventListener("click", () => saveStory("scheduled"));

  async function loadStories() {
    listEl.textContent = "Загрузка историй...";
    try {
      const snap = await getDocs(collection(db, STORIES_COLLECTION));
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

        const photos = Array.isArray(data.photos) ? data.photos : [];
        if (photos[0]) {
          const thumb = document.createElement("img");
          thumb.src = photos[0];
          thumb.alt = "";
          thumb.style.width = "42px";
          thumb.style.height = "42px";
          thumb.style.objectFit = "cover";
          thumb.style.borderRadius = "8px";
          left.appendChild(thumb);
        }

        let stateLabel = "Черновик (только в админке)";
        if (data.status === "scheduled" && data.publishAt) {
          stateLabel = isStoryPublishedNow(data)
            ? `Опубликовано (${formatYekaterinburgDateTime(data.publishAt)})`
            : `Запланировано на ${formatYekaterinburgDateTime(data.publishAt)}`;
        }

        const textWrap = document.createElement("div");
        const title = document.createElement("strong");
        title.textContent = data.title || "(без названия)";
        const meta = document.createElement("div");
        meta.className = "post-meta";
        meta.textContent =
          stateLabel +
          " • Место: " +
          (STORY_PLACEMENTS[data.placement] || "Главная страница") +
          " • Создано: " +
          formatYekaterinburgDateTime(data.createdAt) +
          " • Изменено: " +
          formatYekaterinburgDateTime(data.updatedAt);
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
          if (!confirm("Удалить эту историю?")) return;
          try {
            await deleteDoc(doc(db, STORIES_COLLECTION, docSnap.id));
            if (editingStoryId === docSnap.id) resetForm();
            await loadStories();
          } catch (err) {
            setStatus("Ошибка удаления: " + err.message, true);
          }
        });

        btns.append(editBtn, delBtn);
        row.append(left, btns);
        listEl.appendChild(row);
      });
    } catch (err) {
      listEl.textContent = "Не удалось загрузить истории: " + err.message;
    }
  }

  loadStories();
}
