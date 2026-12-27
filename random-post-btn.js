(function () {
  const homeView = document.getElementById("homeView");
  if (!homeView || document.getElementById("randomEntryBox")) return;

  const style = document.createElement("style");
  style.textContent = `
    .random-entry-box {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 18px;
      margin: 48px auto 12px;
      max-width: 520px;
      text-align: center;
    }
    .random-open-btn {
      background: #14632c;
      color: #ffffff;
      border: none;
      border-radius: 10px;
      padding: 18px 54px;
      font-size: 1.55rem;
      font-weight: 800;
      font-family: inherit;
      cursor: pointer;
      box-shadow: var(--shadow-sm);
      transition: transform 0.15s ease, filter 0.15s ease;
    }
    .random-open-btn:hover {
      filter: brightness(1.06);
      transform: translateY(-2px);
    }
    .random-open-btn:active {
      transform: translateY(0);
    }
    .random-mode-select-wrap {
      position: relative;
      display: inline-block;
      max-width: 100%;
    }
    .random-mode-select {
      appearance: none;
      -webkit-appearance: none;
      background: #8f8f8f;
      color: #ffffff;
      border: none;
      border-radius: 12px;
      padding: 12px 24px;
      font-size: 1.2rem;
      font-weight: 800;
      font-family: inherit;
      text-align: center;
      text-align-last: center;
      cursor: pointer;
      box-shadow: var(--shadow-sm);
      outline: none;
      max-width: 92vw;
    }
    .random-mode-select option {
      background: #ffffff;
      color: #1c241f;
      font-weight: 700;
    }
    .random-status {
      min-height: 1.2em;
      font-size: 0.9rem;
      font-weight: 600;
      color: var(--text-muted);
    }
  `;
  document.head.appendChild(style);

  const box = document.createElement("section");
  box.id = "randomEntryBox";
  box.className = "random-entry-box";

  const openBtn = document.createElement("button");
  openBtn.type = "button";
  openBtn.id = "randomOpenBtn";
  openBtn.className = "random-open-btn";
  openBtn.textContent = "Открыть";

  const selectWrap = document.createElement("div");
  selectWrap.className = "random-mode-select-wrap";

  const select = document.createElement("select");
  select.id = "randomModeSelect";
  select.className = "random-mode-select";
  select.setAttribute("aria-label", "Выбор случайной статьи");

  const optChar = document.createElement("option");
  optChar.value = "Персонажи";
  optChar.textContent = "рандомного персонажа";

  const optFact = document.createElement("option");
  optFact.value = "Факты";
  optFact.textContent = "рандомный факт";

  select.append(optChar, optFact);
  selectWrap.appendChild(select);

  const statusEl = document.createElement("div");
  statusEl.className = "random-status";

  box.append(openBtn, selectWrap, statusEl);
  homeView.appendChild(box);

  let lastOpenedTitle = "";

  function findCardsByCategory(targetCat) {
    const grid = document.getElementById("wikiPostsGrid");
    if (!grid) return [];
    return Array.from(grid.querySelectorAll("article.channel-card"));
  }

  function clickRandomFromCurrentGrid() {
    const cards = findCardsByCategory();
    if (!cards.length) {
      statusEl.textContent = "В этом разделе пока нет статей.";
      return;
    }
    let pool = cards;
    if (cards.length > 1 && lastOpenedTitle) {
      const filtered = cards.filter((c) => {
        const t = c.querySelector(".card-title")?.textContent?.trim() || "";
        return t !== lastOpenedTitle;
      });
      if (filtered.length) pool = filtered;
    }
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    lastOpenedTitle = chosen.querySelector(".card-title")?.textContent?.trim() || "";
    statusEl.textContent = "";
    chosen.click();
  }

  openBtn.addEventListener("click", () => {
    const targetCat = select.value;
    const activeTab = document.querySelector("[data-home-cat].active");
    const targetTab = document.querySelector(`[data-home-cat="${targetCat}"]`);
    const searchInput = document.getElementById("homeSearchInput");

    let needsWait = false;

    if (searchInput && searchInput.value.trim()) {
      searchInput.value = "";
      searchInput.dispatchEvent(new Event("input", { bubbles: true }));
      needsWait = true;
    }

    if (targetTab && activeTab !== targetTab) {
      targetTab.click();
      needsWait = true;
    }

    if (needsWait) {
      setTimeout(clickRandomFromCurrentGrid, 30);
    } else {
      clickRandomFromCurrentGrid();
    }
  });
})();
