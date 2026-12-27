const TG_SVG = `
<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
  <path d="M21.4 4.6L2.9 11.7c-.8.3-.8 1.4 0 1.7l4.7 1.5 1.8 5.4c.2.7 1.1.9 1.6.4l2.7-2.6 4.8 3.5c.6.4 1.5.1 1.7-.7L23 5.8c.2-.9-.7-1.6-1.6-1.2z" fill="#ffffff"/>
  <path d="M8.6 14.3l9.9-6.2-7.8 7.6-.3 3.4-1.8-4.8z" fill="#c8e7f8"/>
</svg>
`;

const TREE_ICON_SVG = `
<svg viewBox="0 0 96 96" aria-hidden="true">
  <defs>
    <linearGradient id="rainbowTree" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ff2e2e"/>
      <stop offset="25%" stop-color="#ffae00"/>
      <stop offset="50%" stop-color="#35d42c"/>
      <stop offset="78%" stop-color="#228be6"/>
      <stop offset="100%" stop-color="#7950f2"/>
    </linearGradient>
  </defs>
  <rect x="6" y="6" width="84" height="84" fill="#18329c" stroke="#000000" stroke-width="5"/>
  <rect x="42" y="66" width="12" height="16" fill="#4f2612" stroke="#000000" stroke-width="2.5"/>
  <polygon points="48,14 26,38 35,38 20,54 31,54 16,69 80,69 65,54 76,54 61,38 70,38" fill="url(#rainbowTree)" stroke="#000000" stroke-width="3" stroke-linejoin="round"/>
</svg>
`;

const ZIP_ICON_SVG = `
<svg viewBox="0 0 96 96" aria-hidden="true">
  <rect x="8" y="10" width="80" height="76" rx="4" fill="#9a9a9a"/>
  <text x="48" y="57" text-anchor="middle" fill="#e5e5e5" font-size="28" font-weight="800" font-family="system-ui, sans-serif">ZIP</text>
</svg>
`;

const FORM_CHANNELS = [
  "mickeymouseavi",
  "KITTY-роблокс",
  "ПВА",
  "ЛЕИН",
  "Марсик",
  "Apolinariya Vdovina"
];

export const TOP_MENUS = {
  socials: {
    kind: "promo",
    heading: "Другие соц. сети",
    items: [
      {
        title: "Телеграмм канал",
        desc: "Он был создан для того, чтобы опубликовывать удалённые видоссы",
        cta: "Нажмите сюда, чтобы открыть его",
        url: "",
        iconBg: "#26A5E4",
        iconHtml: TG_SVG
      }
    ]
  },
  ads: {
    kind: "form",
    heading: "Реклама",
    subtitle: "Хочешь что-то прорекламировать на этих каналах? Напиши об этом и мы подумаем над этим!",
    titlePlaceholder: "Название проекта/продукта/канала",
    descPlaceholder: "Описание рекламы",
    emailPlaceholder: "Почта",
    submitText: "Отправить"
  },
  tips: {
    kind: "form",
    heading: "Рекомендации и советы",
    subtitle: "Что-то не нравиться или хочешь помочь в развитии каналов? Напиши об этом!",
    titlePlaceholder: "Название идеи",
    descPlaceholder: "Описание",
    emailPlaceholder: "Почта",
    submitText: "Отправить"
  },
  files: {
    kind: "files",
    heading: "Файлы",
    items: [
      {
        id: "gacha-jammerix",
        title: "Gacha Jammerix",
        desc: "Мод Gacha live 2*, который добавляет много новых функций",
        iconSvg: TREE_ICON_SVG,
        details: "<p>Мод Gacha live 2*, который добавляет много новых функций.</p><p style='margin-top:10px;'>Ссылка для скачивания появится после добавления через админ-панель.</p>",
        downloadUrl: ""
      },
      {
        id: "texture-packs",
        title: "Архив с текстур паками",
        desc: "Здесь находятся текстур паки, которые используются в видео на канале mickeymouseavi",
        iconSvg: ZIP_ICON_SVG,
        details: "<p>Архив с текстур-паками, которые используются в видео на канале mickeymouseavi.</p><p style='margin-top:10px;'>Ссылка для скачивания появится после добавления через админ-панель.</p>",
        downloadUrl: ""
      }
    ]
  },
  projects: {
    kind: "projects",
    heading: "Другие проекты",
    items: [
      {
        id: "kittys-endless-world",
        logoText: "Логотип игры KITTY'S ENDLESS WORLD*",
        logoUrl: "",
        desc: "Это игра в роблокс разработанная с помощью Китти. Она встречалась на канале KITTY-роблокс.",
        details: "<p>Игра в Роблокс, разработанная с помощью Китти. Встречалась на канале KITTY-роблокс.</p>",
        url: ""
      }
    ]
  }
};

export function isTopMenuSection(key) {
  return Boolean(key && TOP_MENUS[key]);
}

function appendExtraItems(baseItems, dynamicItems, kind) {
  const list = [...baseItems];
  (dynamicItems || []).forEach((item) => {
    if (kind === "files") {
      list.push({
        id: item.id,
        title: item.title || "Файл",
        desc: item.desc || "",
        iconSvg: item.fileKind === "zip" ? ZIP_ICON_SVG : TREE_ICON_SVG,
        details: item.details || ("<p>" + (item.desc || "") + "</p>"),
        downloadUrl: item.url || ""
      });
    } else if (kind === "projects") {
      list.push({
        id: item.id,
        logoText: item.title || "Проект",
        logoUrl: item.logoUrl || "",
        desc: item.desc || "",
        details: item.details || ("<p>" + (item.desc || "") + "</p>"),
        url: item.url || ""
      });
    }
  });
  return list;
}

export function renderTopMenuSection(key, openInfoModal, options = {}) {
  const menu = TOP_MENUS[key];
  if (!menu) return false;

  const heading = document.getElementById("channelHeading");
  const grid = document.getElementById("channelPostsGrid");
  const subHeading = document.querySelector("#channelView h2.sections-header");
  const catTabs = document.querySelector("#channelView .cat-tabs");
  const pagination = document.querySelector("#channelView .pagination-bar");

  if (heading) heading.textContent = menu.heading;
  if (subHeading) subHeading.classList.add("hidden");
  if (catTabs) catTabs.classList.add("hidden");
  if (pagination) pagination.classList.add("hidden");
  if (!grid) return true;

  grid.innerHTML = "";

  if (menu.kind === "promo") {
    grid.className = "menu-page-wrap";
    menu.items.forEach((item) => {
      const hasLink = Boolean(item.url && /^https?:\/\//i.test(item.url));
      const card = document.createElement(hasLink ? "a" : "div");
      card.className = "promo-card" + (hasLink ? "" : " is-planned");
      if (hasLink) {
        card.href = item.url;
        card.target = "_blank";
        card.rel = "noopener noreferrer";
      } else if (typeof openInfoModal === "function") {
        card.onclick = () => {
          openInfoModal({
            title: item.title,
            content:
              "<p>" + item.desc + "</p>" +
              "<p style='margin-top:10px;'><strong>Статус:</strong> ссылка пока не добавлена — канал планируется.</p>"
          });
        };
      }

      const icon = document.createElement("div");
      icon.className = "promo-icon";
      icon.style.backgroundColor = item.iconBg || "#1b8038";
      icon.innerHTML = item.iconHtml || item.iconText || "★";

      const body = document.createElement("div");
      body.className = "promo-body";

      const title = document.createElement("h3");
      title.className = "promo-title";
      title.textContent = item.title;

      const desc = document.createElement("p");
      desc.className = "promo-desc";
      desc.textContent = item.desc;

      const cta = document.createElement("div");
      cta.className = "promo-cta";
      cta.textContent = item.cta;

      body.append(title, desc, cta);
      card.append(icon, body);
      grid.appendChild(card);
    });
    return true;
  }

  if (menu.kind === "form") {
    grid.className = "menu-page-wrap";
    const sub = document.createElement("p");
    sub.className = "menu-subtitle";
    sub.textContent = menu.subtitle;

    const form = document.createElement("form");
    form.className = "request-form";

    const select = document.createElement("select");
    select.className = "request-select";
    select.required = true;
    const placeholderOpt = document.createElement("option");
    placeholderOpt.value = "";
    placeholderOpt.textContent = "Выберите канал";
    select.appendChild(placeholderOpt);
    FORM_CHANNELS.forEach((ch) => {
      const opt = document.createElement("option");
      opt.value = ch;
      opt.textContent = ch;
      select.appendChild(opt);
    });

    const titleInput = document.createElement("input");
    titleInput.type = "text";
    titleInput.className = "request-input";
    titleInput.placeholder = menu.titlePlaceholder;
    titleInput.required = true;

    const descInput = document.createElement("textarea");
    descInput.className = "request-textarea";
    descInput.placeholder = menu.descPlaceholder;
    descInput.required = true;

    const emailInput = document.createElement("input");
    emailInput.type = "email";
    emailInput.className = "request-input";
    emailInput.placeholder = menu.emailPlaceholder;
    emailInput.required = true;

    const submitRow = document.createElement("div");
    submitRow.className = "request-submit-row";
    const submitBtn = document.createElement("button");
    submitBtn.type = "submit";
    submitBtn.className = "menu-green-btn";
    submitBtn.textContent = menu.submitText;
    submitRow.appendChild(submitBtn);

    const status = document.createElement("div");
    status.className = "request-status";

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const payload = {
        section: key,
        channel: select.value,
        title: titleInput.value.trim(),
        description: descInput.value.trim(),
        email: emailInput.value.trim()
      };
      status.className = "request-status";
      status.textContent = "Отправляю...";
      try {
        if (typeof options.onSubmitRequest === "function") {
          await options.onSubmitRequest(payload);
        }
        status.textContent = "Заявка отправлена!";
        form.reset();
      } catch (err) {
        status.className = "request-status err";
        status.textContent = "Не удалось отправить: " + err.message;
      }
    });

    form.append(select, titleInput, descInput, emailInput, submitRow, status);
    grid.append(sub, form);
    return true;
  }

  if (menu.kind === "files") {
    grid.className = "files-two-grid";
    const items = appendExtraItems(menu.items, options.dynamicItems, "files");
    items.forEach((item) => {
      const card = document.createElement("article");
      card.className = "file-tile-card";

      const icon = document.createElement("div");
      icon.className = "file-tile-icon";
      icon.innerHTML = item.iconSvg || ZIP_ICON_SVG;

      const title = document.createElement("h3");
      title.className = "file-tile-title";
      title.textContent = item.title;

      const desc = document.createElement("p");
      desc.className = "file-tile-desc";
      desc.textContent = item.desc;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "menu-green-btn";
      btn.textContent = "Узнать подробности";
      btn.onclick = () => {
        if (typeof openInfoModal !== "function") return;
        const linkBlock = item.downloadUrl && /^https?:\/\//i.test(item.downloadUrl)
          ? "<p style='margin-top:12px;'><a class='ext-link' href='" + item.downloadUrl + "' target='_blank' rel='noopener noreferrer'>Открыть файл</a></p>"
          : "";
        openInfoModal({
          title: item.title,
          content: item.details + linkBlock
        });
      };

      card.append(icon, title, desc, btn);
      grid.appendChild(card);
    });
    return true;
  }

  if (menu.kind === "projects") {
    grid.className = "menu-page-wrap";
    const items = appendExtraItems(menu.items, options.dynamicItems, "projects");
    items.forEach((item) => {
      const card = document.createElement("article");
      card.className = "project-banner-card";

      const logoSlot = document.createElement("div");
      logoSlot.className = "project-logo-slot";
      if (item.logoUrl && /^https?:\/\//i.test(item.logoUrl)) {
        const img = document.createElement("img");
        img.src = item.logoUrl;
        img.alt = item.logoText;
        logoSlot.appendChild(img);
      } else {
        logoSlot.textContent = item.logoText;
      }

      const desc = document.createElement("p");
      desc.className = "project-banner-desc";
      desc.textContent = item.desc;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "menu-green-btn";
      btn.textContent = "Узнать подробности";
      btn.onclick = () => {
        if (typeof openInfoModal !== "function") return;
        const linkBlock = item.url && /^https?:\/\//i.test(item.url)
          ? "<p style='margin-top:12px;'><a class='ext-link' href='" + item.url + "' target='_blank' rel='noopener noreferrer'>Открыть проект</a></p>"
          : "";
        openInfoModal({
          title: item.logoText,
          content: item.details + linkBlock
        });
      };

      card.append(logoSlot, desc, btn);
      grid.appendChild(card);
    });
    return true;
  }

  return true;
}
