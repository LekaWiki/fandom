import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore, collection, getDocs } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

(function () {
  if (document.getElementById("savedPostsSearchInput")) return;

  const listEl = document.getElementById("postsList");
  if (!listEl || !listEl.parentElement) return;

  const style = document.createElement("style");
  style.textContent = `
    .admin-posts-search {
      width: 100%;
      box-sizing: border-box;
      padding: 10px 12px;
      margin: 6px 0 12px;
      border: 1px solid var(--border, #d8dee6);
      border-radius: 10px;
      background: #ffffff;
      color: var(--text, #1c2430);
      font-size: 0.95rem;
      font-family: inherit;
      outline: none;
    }
    .admin-posts-search:focus {
      border-color: #14632c;
    }
    #postsList .post-item {
      gap: 10px;
      flex-wrap: wrap;
    }
    #postsList .post-item-info {
      flex: 1 1 180px;
      min-width: 0;
    }
    #postsList .post-item-info strong {
      display: block;
      color: #1c2430;
      font-size: 1rem;
      word-break: break-word;
    }
  `;
  document.head.appendChild(style);

  const searchInput = document.createElement("input");
  searchInput.id = "savedPostsSearchInput";
  searchInput.type = "search";
  searchInput.className = "admin-posts-search";
  searchInput.placeholder = "Поиск по сохранённым постам...";
  listEl.parentElement.insertBefore(searchInput, listEl);

  const app = getApps().length
    ? getApp()
    : initializeApp({
        apiKey: "AIzaSyC6jPpX97XzZanf1WtWgk2GDPaVjBy0nVk",
        authDomain: "leka-wiki.firebaseapp.com",
        projectId: "leka-wiki",
        storageBucket: "leka-wiki.firebasestorage.app",
        messagingSenderId: "434624647753",
        appId: "1:434624647753:web:3846d510332471580a2598"
      });
  const db = getFirestore(app);

  let cachedPosts = [];
  let isSyncing = false;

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

  function stripHtml(html) {
    const box = document.createElement("div");
    box.innerHTML = html || "";
    return (box.textContent || box.innerText || "").trim();
  }

  function applyFilter() {
    const q = searchInput.value.trim().toLowerCase();
    const rows = Array.from(listEl.querySelectorAll(".post-item"));
    rows.forEach((row) => {
      const haystack = (row.dataset.searchText || row.textContent || "").toLowerCase();
      row.style.display = !q || haystack.includes(q) ? "" : "none";
    });
  }

  function patchRowsWithTitles() {
    const rows = Array.from(listEl.querySelectorAll(".post-item"));
    if (!rows.length || !cachedPosts.length) return;

    rows.forEach((row, index) => {
      const metaEl = row.querySelector(".post-meta");
      const metaText = metaEl ? metaEl.textContent || "" : "";
      const idMatch = metaText.match(/ID:\s*([^\s•]+)/);
      const matched =
        (idMatch && cachedPosts.find((p) => p.id === idMatch[1])) ||
        cachedPosts[index] ||
        null;

      if (!matched) return;

      const titleText = String(matched.title || "").trim() || "(без названия)";
      const channelText = matched.channel || "mickeymouseavi";
      const categoryText = matched.category || "Без раздела";
      const bodyPlain = stripHtml(matched.content || matched.html || "");

      let infoWrap = row.querySelector(".post-item-info");
      if (!infoWrap) {
        infoWrap = document.createElement("div");
        infoWrap.className = "post-item-info";
        row.insertBefore(infoWrap, row.firstChild);
      }

      infoWrap.innerHTML = "";
      const titleNode = document.createElement("strong");
      titleNode.textContent = titleText;

      const newMeta = document.createElement("div");
      newMeta.className = "post-meta";
      newMeta.textContent =
        `${channelText} • ${categoryText} • Создано: ${formatAdminDateTime(matched.createdAt)} • Изменено: ${formatAdminDateTime(matched.updatedAt)} • ID: ${matched.id}`;

      infoWrap.append(titleNode, newMeta);
      row.dataset.searchText = `${titleText} ${channelText} ${categoryText} ${matched.id} ${bodyPlain}`;
    });

    applyFilter();
  }

  async function refreshCacheAndPatch() {
    if (isSyncing) return;
    isSyncing = true;
    try {
      const snap = await getDocs(collection(db, "posts"));
      cachedPosts = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      patchRowsWithTitles();
    } catch (err) {
      console.warn("Не удалось загрузить заголовки сохранённых постов:", err);
    } finally {
      isSyncing = false;
    }
  }

  const observer = new MutationObserver(() => {
    const rows = listEl.querySelectorAll(".post-item");
    if (!rows.length) return;
    const missingInfo = Array.from(rows).some((r) => !r.querySelector(".post-item-info strong"));
    if (missingInfo) {
      if (cachedPosts.length >= rows.length) {
        patchRowsWithTitles();
      } else {
        refreshCacheAndPatch();
      }
    }
  });

  observer.observe(listEl, { childList: true });
  searchInput.addEventListener("input", applyFilter);
  refreshCacheAndPatch();
})();
