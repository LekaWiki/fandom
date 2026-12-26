import { CHANNELS } from "./sections-data.js";

export function renderExtraSectionCards(cardsGrid) {
  if (!cardsGrid) return;
  const extraKeys = ["projects", "tips", "socials", "ads", "files"];
  extraKeys.forEach((key) => {
    if (document.getElementById("sec-" + key)) return;
    const item = CHANNELS[key];
    if (!item) return;

    const card = document.createElement("a");
    card.id = "sec-" + key;
    card.href = "?channel=" + encodeURIComponent(key);
    card.className = "channel-card";

    const circle = document.createElement("div");
    circle.className = "avatar-circle";
    const img = document.createElement("img");
    img.src = item.avatar;
    img.alt = item.title;
    circle.appendChild(img);

    const title = document.createElement("h3");
    title.className = "card-title";
    title.textContent = item.cardTitle;

    const desc = document.createElement("p");
    desc.className = "card-desc";
    desc.textContent = item.desc;

    const owner = document.createElement("span");
    owner.className = "card-owner";
    owner.textContent = item.owner;
    owner.style.backgroundColor = item.bg;
    owner.style.color = item.color;

    card.append(circle, title, desc, owner);
    cardsGrid.appendChild(card);
  });
}

export function attachChannelInfoButton(channelKey, openInfoModal) {
  const heading = document.getElementById("channelHeading");
  const meta = CHANNELS[channelKey];
  if (!heading || !meta) return;

  if (!heading.parentElement.classList.contains("channel-title-row")) {
    const row = document.createElement("div");
    row.className = "channel-title-row";
    heading.parentNode.insertBefore(row, heading);
    row.appendChild(heading);
  }

  let btn = document.getElementById("channelInfoBtn");
  if (!btn) {
    btn = document.createElement("button");
    btn.id = "channelInfoBtn";
    btn.type = "button";
    btn.className = "info-circle-btn";
    btn.textContent = "i";
    btn.setAttribute("aria-label", "Полная информация про канал");
    btn.title = "Информация про канал";
    heading.parentElement.appendChild(btn);
  }

  btn.onclick = () => {
    openInfoModal({
      title: "О разделе: " + meta.title,
      content:
        "<p><strong>" + meta.owner + "</strong></p>" +
        "<p style='margin-top:8px;'>" + meta.desc + "</p>" +
        "<p style='margin-top:10px;'>" + meta.fullInfo + "</p>"
    });
  };
}

export function syncAdminChannelSelect(selectEl) {
  if (!selectEl) return;
  Object.entries(CHANNELS).forEach(([key, item]) => {
    if (selectEl.querySelector(`option[value="${key}"]`)) return;
    const opt = document.createElement("option");
    opt.value = key;
    opt.textContent = item.cardTitle;
    selectEl.appendChild(opt);
  });
}
