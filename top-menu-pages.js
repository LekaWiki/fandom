const TOP_MENU_TITLES = {
  projects: "Другие проекты",
  tips: "Рекомендации и советы",
  socials: "Другие соц. сети",
  ads: "Реклама",
  files: "Файлы"
};

const STATIC_ITEMS = {
  projects: [],
  tips: [],
  socials: [],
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

function createIconNode(item) {
  const iconSrc = resolvePngIcon(item);
  if (!iconSrc) return null;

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
    heading.textContent = TOP_MENU_TITLES[sectionKey] || sectionKey;
  }
  if (subheading) subheading.classList.add("hidden");
  if (catTabs) catTabs.classList.add("hidden");
  if (!grid) return;

  const baseList = Array.isArray(STATIC_ITEMS[sectionKey]) ? STATIC_ITEMS[sectionKey] : [];
  const dynamicList = Array.isArray(options.dynamicItems) ? options.dynamicItems : [];
  const merged = [...baseList, ...dynamicList].filter(hasMeaningfulContent);

  grid.classList.add("tm-cards-grid");

  const usePagination = sectionKey === "files";
  let currentPage = 1;
  const totalPages = Math.max(1, Math.ceil(merged.length / FILES_PER_PAGE));

  function draw() {
    grid.innerHTML = "";

    if (!merged.length) {
      const empty = document.createElement("p");
      empty.className = "empty-note";
      empty.textContent = "В этом разделе пока нет материалов.";
      grid.appendChild(empty);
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
