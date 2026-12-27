const TOP_MENU_TITLES = {
  projects: "Другие проекты",
  tips: "Рекомендации и советы",
  socials: "Другие соц. сети",
  ads: "Реклама",
  files: "Файлы"
};

const CHANNEL_OPTIONS = [
  "mickeymouseavi",
  "KITTY-роблокс",
  "ПВА",
  "ЛЕИН",
  "Марсик",
  "Apolinariya Vdovina"
];

const STATIC_ITEMS = {
  projects: [],
  tips: [],
  socials: [
    {
      title: "Телеграмм канал",
      description: "Он был создан для того, чтобы опубликовывать удалённые видоссы",
      hint: "Нажмите сюда, чтобы открыть его",
      downloadUrl: "https://t.me/",
      isTelegram: true
    }
  ],
  ads: [],
  files: []
};

const FILES_PER_PAGE = 6;

export function isTopMenuSection(key) {
  return Object.prototype.hasOwnProperty.call(TOP_MENU_TITLES, key);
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

function hasMeaningfulContent(item) {
  if (!item || typeof item !== "object") return false;
  if (item.hidden === true || item.empty === true) return false;
  const title = String(item.title || "").trim();
  const desc = String(item.description || item.desc || "").trim();
  const url = String(item.downloadUrl || item.url || item.fileUrl || "").trim();
  const content = String(item.content || item.html || item.detailsHtml || "").trim();
  if (!title) return false;
  return Boolean(desc || url || content);
}

function resolvePngIcon(item) {
  const raw = String(item.icon || item.iconUrl || item.imageUrl || item.pngIcon || "").trim();
  if (!raw) return "";
  if (
    raw.startsWith("data:image/png") ||
    raw.startsWith("data:image/gif") ||
    raw.startsWith("https://") ||
    raw.startsWith("http://") ||
    raw.startsWith("images/") ||
    raw.startsWith("./") ||
    raw.startsWith("/")
  ) {
    return raw;
  }
  return "";
}

function createTelegramBadge() {
  const wrap = document.createElement("div");
  wrap.className = "tm-social-icon-wrap";
  wrap.innerHTML = `
    <svg viewBox="0 0 120 120" class="tm-social-telegram-svg" aria-hidden="true">
      <circle cx="60" cy="60" r="58" fill="#27A7E7"></circle>
      <path d="M26 59.5L88.5 35.4C91.4 34.3 93.9 36.1 93 40.5L82.4 90.4C81.6 93.9 79.5 94.8 76.5 93.1L60.2 81.1L52.3 88.7C51.4 89.6 50.7 90.3 49 90.3L50.2 73.7L80.4 46.4C81.7 45.2 80.1 44.6 78.4 45.7L41.1 69.2L25 64.2C21.5 63.1 21.4 60.7 26 59.5Z" fill="#FFFFFF"></path>
    </svg>
  `;
  return wrap;
}

function createIconNode(item) {
  const iconSrc = resolvePngIcon(item);
  if (iconSrc) {
    const wrap = document.createElement("div");
    wrap.className = "tm-card-icon-wrap";

    const img = document.createElement("img");
    img.className = "tm-card-icon";
    img.src = iconSrc;
    img.alt = item.title || "";
    img.loading = "lazy";
    img.addEventListener("error", () => {
      wrap.remove();
    });

    wrap.appendChild(img);
    return wrap;
  }

  if (item.isTelegram) {
    return createTelegramBadge();
  }

  return null;
}

function buildSocialBannerCard(item, openPost) {
  const card = document.createElement("article");
  card.className = "channel-card tm-social-card";

  const iconNode = createIconNode(item);
  if (iconNode) {
    card.appendChild(iconNode);
  }

  const body = document.createElement("div");
  body.className = "tm-social-body";

  const title = document.createElement("h3");
  title.className = "tm-social-title";
  title.textContent = item.title;
  body.appendChild(title);

  const descText = String(item.description || item.desc || "").trim();
  if (descText) {
    const desc = document.createElement("p");
    desc.className = "tm-social-desc";
    desc.textContent = descText;
    body.appendChild(desc);
  }

  const hint = document.createElement("p");
  hint.className = "tm-social-hint";
  hint.textContent = item.hint || "Нажмите сюда, чтобы открыть его";
  body.appendChild(hint);

  card.appendChild(body);

  card.addEventListener("click", () => {
    const targetUrl = String(item.downloadUrl || item.url || item.fileUrl || "").trim();
    if (targetUrl && targetUrl !== "https://t.me/") {
      window.open(targetUrl, "_blank", "noopener,noreferrer");
      return;
    }
    if (typeof openPost === "function") {
      const linkHtml = targetUrl
        ? `<p style="margin-top:12px;"><a class="ext-link" href="${targetUrl.replace(/"/g, "&quot;")}" target="_blank" rel="noopener noreferrer">Открыть Телеграмм канал</a></p>`
        : "";
      openPost({
        title: item.title,
        createdAt: item.createdAt,
        content: (descText ? `<p>${descText}</p>` : "") + linkHtml
      });
    }
  });

  return card;
}

function buildMenuCard(item, openPost) {
  const card = document.createElement("article");
  card.className = "channel-card tm-card";

  const iconNode = createIconNode(item);
  if (iconNode) {
    card.appendChild(iconNode);
  }

  const title = document.createElement("h3");
  title.className = "card-title tm-card-title";
  title.textContent = item.title;
  card.appendChild(title);

  const descText = String(item.description || item.desc || "").trim();
  if (descText) {
    const desc = document.createElement("p");
    desc.className = "card-desc tm-card-desc";
    desc.textContent = descText;
    card.appendChild(desc);
  }

  const createdText = formatPublicDate(item.createdAt);
  if (createdText) {
    const dateEl = document.createElement("div");
    dateEl.className = "card-date";
    dateEl.textContent = "Создано: " + createdText;
    card.appendChild(dateEl);
  }

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "tm-details-btn";
  btn.textContent = "Узнать подробности";
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const extraLink = String(item.downloadUrl || item.url || item.fileUrl || "").trim();
    const linkHtml = extraLink
      ? `<p style="margin-top:12px;"><a class="ext-link" href="${extraLink.replace(/"/g, "&quot;")}" target="_blank" rel="noopener noreferrer">Открыть / скачать</a></p>`
      : "";
    const spTitle = String(item.spoilerTitle || "").trim();
    const spBody = String(item.spoilerBody || "").trim();
    const safeSpTitle = spTitle.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const safeSpBody = spBody.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const spoilerHtml =
      spTitle && spBody
        ? `<details class="wiki-spoiler"><summary>${safeSpTitle}</summary><div class="wiki-spoiler-body">${safeSpBody}</div></details>`
        : "";
    const bodyHtml =
      item.content ||
      item.html ||
      item.detailsHtml ||
      (descText ? `<p>${descText}</p>` : "");

    if (typeof openPost === "function") {
      openPost({
        title: item.title,
        createdAt: item.createdAt,
        content: bodyHtml + spoilerHtml + linkHtml
      });
    }
  });

  card.appendChild(btn);
  card.addEventListener("click", () => btn.click());
  return card;
}

function buildRequestForm(sectionKey, onSubmitRequest) {
  const isAds = sectionKey === "ads";
  const wrap = document.createElement("div");
  wrap.className = "tm-request-wrap";

  const lead = document.createElement("div");
  lead.className = "tm-request-lead";
  lead.innerHTML = isAds
    ? `<p>Хочешь что-то прорекламировать<br>на этих каналах?</p><p class="tm-request-lead-bold">Напиши об этом и мы подумаем над этим!</p>`
    : `<p>Что-то не нравиться или хочешь<br>помочь в развитии каналов?</p><p class="tm-request-lead-bold">Напиши об этом!</p>`;
  wrap.appendChild(lead);

  const form = document.createElement("form");
  form.className = "tm-request-form";

  const selectWrap = document.createElement("div");
  selectWrap.className = "tm-select-wrap";
  const select = document.createElement("select");
  select.className = "tm-request-select";
  select.required = true;

  const placeholderOpt = document.createElement("option");
  placeholderOpt.value = "";
  placeholderOpt.textContent = "Выберите канал";
  placeholderOpt.disabled = true;
  placeholderOpt.selected = true;
  select.appendChild(placeholderOpt);

  CHANNEL_OPTIONS.forEach((name) => {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = name;
    select.appendChild(opt);
  });
  selectWrap.appendChild(select);
  form.appendChild(selectWrap);

  const titleInput = document.createElement("input");
  titleInput.type = "text";
  titleInput.className = "tm-request-field";
  titleInput.required = true;
  titleInput.maxLength = 140;
  titleInput.placeholder = isAds ? "Название проекта/продукта/канала" : "Название идеи";
  form.appendChild(titleInput);

  const descInput = document.createElement("textarea");
  descInput.className = "tm-request-field tm-request-textarea";
  descInput.required = true;
  descInput.maxLength = 2000;
  descInput.placeholder = isAds ? "Описание рекламы" : "Описание";
  form.appendChild(descInput);

  const emailInput = document.createElement("input");
  emailInput.type = "email";
  emailInput.className = "tm-request-field";
  emailInput.required = true;
  emailInput.maxLength = 140;
  emailInput.placeholder = "Почта";
  form.appendChild(emailInput);

  const actions = document.createElement("div");
  actions.className = "tm-request-actions";
  const submitBtn = document.createElement("button");
  submitBtn.type = "submit";
  submitBtn.className = "tm-request-submit";
  submitBtn.textContent = "Отправить";
  actions.appendChild(submitBtn);
  form.appendChild(actions);

  const statusEl = document.createElement("p");
  statusEl.className = "tm-request-status";
  form.appendChild(statusEl);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (typeof onSubmitRequest !== "function") {
      statusEl.textContent = "Форма временно недоступна.";
      statusEl.className = "tm-request-status is-error";
      return;
    }

    submitBtn.disabled = true;
    statusEl.textContent = "Отправляю...";
    statusEl.className = "tm-request-status";

    try {
      await onSubmitRequest({
        section: sectionKey,
        channel: select.value,
        title: titleInput.value.trim(),
        description: descInput.value.trim(),
        email: emailInput.value.trim()
      });
      form.reset();
      placeholderOpt.selected = true;
      statusEl.textContent = "Заявка отправлена! Мы ответим на указанную почту.";
      statusEl.className = "tm-request-status is-ok";
    } catch (err) {
      statusEl.textContent = "Ошибка отправки: " + (err?.message || err);
      statusEl.className = "tm-request-status is-error";
    } finally {
      submitBtn.disabled = false;
    }
  });

  wrap.appendChild(form);
  return wrap;
}

export function renderTopMenuSection(sectionKey, openPost, options = {}) {
  const heading = document.getElementById("channelHeading");
  const subheading = document.querySelector(".channel-subheading");
  const catTabs = document.querySelector("#channelView .cat-tabs");
  const paginationBar = document.querySelector("#channelView .pagination-bar");
  const prevBtn = document.getElementById("prevPageBtn");
  const nextBtn = document.getElementById("nextPageBtn");
  const pageIndicator = document.getElementById("pageIndicator");
  const grid = document.getElementById("channelPostsGrid");

  if (heading) {
    heading.textContent =
      sectionKey === "socials"
        ? "Посты про канал: Другие соц. сети"
        : TOP_MENU_TITLES[sectionKey] || sectionKey;
  }
  if (subheading) subheading.classList.add("hidden");
  if (catTabs) catTabs.classList.add("hidden");
  if (!grid) return;

  const baseList = Array.isArray(STATIC_ITEMS[sectionKey]) ? STATIC_ITEMS[sectionKey] : [];
  const dynamicList = Array.isArray(options.dynamicItems) ? options.dynamicItems : [];
  const merged = [...baseList, ...dynamicList].filter(hasMeaningfulContent);

  const isRequestSection = sectionKey === "ads" || sectionKey === "tips";
  const isSocialsSection = sectionKey === "socials";
  const usePagination = sectionKey === "files";

  grid.classList.toggle("tm-single-column", isRequestSection || isSocialsSection);
  grid.classList.toggle("tm-cards-grid", !isRequestSection && !isSocialsSection);

  let currentPage = 1;
  const totalPages = Math.max(1, Math.ceil(merged.length / FILES_PER_PAGE));

  function draw() {
    grid.innerHTML = "";

    if (isRequestSection) {
      grid.appendChild(buildRequestForm(sectionKey, options.onSubmitRequest));
    }

    if (!merged.length) {
      if (!isRequestSection) {
        const empty = document.createElement("p");
        empty.className = "empty-note";
        empty.textContent = "В этом разделе пока нет материалов.";
        grid.appendChild(empty);
      }
    } else if (isSocialsSection) {
      merged.forEach((item) => grid.appendChild(buildSocialBannerCard(item, openPost)));
    } else {
      const visibleItems = usePagination
        ? merged.slice((currentPage - 1) * FILES_PER_PAGE, currentPage * FILES_PER_PAGE)
        : merged;
      visibleItems.forEach((item) => grid.appendChild(buildMenuCard(item, openPost)));
    }

    if (paginationBar) {
      paginationBar.classList.toggle("hidden", !usePagination);
    }
    if (usePagination && pageIndicator && prevBtn && nextBtn) {
      pageIndicator.textContent = "Страница " + currentPage + "/" + totalPages;
      prevBtn.disabled = currentPage <= 1;
      nextBtn.disabled = currentPage >= totalPages;
    }
  }

  if (usePagination && prevBtn && nextBtn) {
    prevBtn.onclick = () => {
      if (currentPage > 1) {
        currentPage--;
        draw();
      }
    };
    nextBtn.onclick = () => {
      if (currentPage < totalPages) {
        currentPage++;
        draw();
      }
    };
  }

  draw();
}
