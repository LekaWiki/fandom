const TG_SVG = `
<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
  <path d="M21.4 4.6L2.9 11.7c-.8.3-.8 1.4 0 1.7l4.7 1.5 1.8 5.4c.2.7 1.1.9 1.6.4l2.7-2.6 4.8 3.5c.6.4 1.5.1 1.7-.7L23 5.8c.2-.9-.7-1.6-1.6-1.2z" fill="#ffffff"/>
  <path d="M8.6 14.3l9.9-6.2-7.8 7.6-.3 3.4-1.8-4.8z" fill="#c8e7f8"/>
</svg>
`;

export const TOP_MENUS = {
  socials: {
    heading: "Другие соц. сети",
    items: [
      {
        title: "Телеграмм канал",
        desc: "Он был создан для того, чтобы опубликовывать удалённые видоссы",
        cta: "Скоро откроется — нажмите для подробностей",
        url: "",
        iconBg: "#26A5E4",
        iconHtml: TG_SVG
      }
    ]
  },
  projects: {
    heading: "Другие проекты",
    items: [
      {
        title: "Новые проекты",
        desc: "Здесь появятся карточки дополнительных проектов и мини-сериалов",
        cta: "Раздел готовится",
        url: "",
        iconBg: "#1b8038",
        iconText: "П"
      }
    ]
  },
  tips: {
    heading: "Рекомендации и советы",
    items: [
      {
        title: "Советы по просмотру",
        desc: "Здесь можно добавить порядок серий и подсказки для новичков",
        cta: "Раздел готовится",
        url: "",
        iconBg: "#2ca04c",
        iconText: "!"
      }
    ]
  },
  ads: {
    heading: "Реклама",
    items: [
      {
        title: "Реклама и коллаборации",
        desc: "Информация о размещении объявлений и совместных проектах",
        cta: "Раздел готовится",
        url: "",
        iconBg: "#d97706",
        iconText: "Р"
      }
    ]
  },
  files: {
    heading: "Файлы",
    items: [
      {
        title: "Архив файлов",
        desc: "Картинки, шаблоны и материалы сообщества для скачивания",
        cta: "Раздел готовится",
        url: "",
        iconBg: "#465A65",
        iconText: "Ф"
      }
    ]
  }
};

export function isTopMenuSection(key) {
  return Boolean(key && TOP_MENUS[key]);
}

export function renderTopMenuSection(key, openInfoModal) {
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

  grid.className = "menu-page-wrap";
  grid.innerHTML = "";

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
          content: "<p>" + item.desc + "</p><p style='margin-top:10px;'><strong>Статус:</strong> ссылка пока не добавлена — канал планируется.</p>"
        });
      };
    }

    const icon = document.createElement("div");
    icon.className = "promo-icon";
    icon.style.backgroundColor = item.iconBg || "#1b8038";
    if (item.iconHtml) {
      icon.innerHTML = item.iconHtml;
    } else {
      icon.textContent = item.iconText || "★";
    }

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
