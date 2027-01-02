import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore, collection, getDocs, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

async function safeImport(path, fallback = {}) {
    try {
        return await import(path);
    } catch (err) {
        console.warn("Не удалось загрузить модуль:", path, err);
        return fallback;
    }
}

const TOP_MENU_FALLBACK_KEYS = new Set(["projects", "tips", "socials", "ads", "files"]);

const [topMenuMod, sectionsMod, addonMod, bridgeMod] = await Promise.all([
    safeImport("./top-menu-pages.js"),
    safeImport("./sections-data.js", { CHANNELS: {} }),
    safeImport("./channel-info-addon.js"),
    safeImport("./requests-bridge.js")
]);

const CHANNELS = sectionsMod.CHANNELS || {};
const isTopMenuSection =
    typeof topMenuMod.isTopMenuSection === "function"
        ? topMenuMod.isTopMenuSection
        : (key) => TOP_MENU_FALLBACK_KEYS.has(key);
const renderTopMenuSection =
    typeof topMenuMod.renderTopMenuSection === "function"
        ? topMenuMod.renderTopMenuSection
        : () => {};
const attachChannelInfoButton =
    typeof addonMod.attachChannelInfoButton === "function"
        ? addonMod.attachChannelInfoButton
        : () => {};
const loadDynamicMenuItems =
    typeof bridgeMod.loadDynamicMenuItems === "function"
        ? bridgeMod.loadDynamicMenuItems
        : async () => [];
const submitVisitorRequest =
    typeof bridgeMod.submitVisitorRequest === "function"
        ? bridgeMod.submitVisitorRequest
        : async () => {};

const app = initializeApp({
    apiKey: "AIzaSyC6jPpX97XzZanf1WtWgk2GDPaVjBy0nVk",
    authDomain: "leka-wiki.firebaseapp.com",
    projectId: "leka-wiki",
    storageBucket: "leka-wiki.firebasestorage.app",
    messagingSenderId: "434624647753",
    appId: "1:434624647753:web:3846d510332471580a2598"
});
const db = getFirestore(app);

const POSTS_PER_PAGE = 6;
const params = new URLSearchParams(window.location.search);
const requestedChannel = params.get("channel");
const isTopSection = Boolean(requestedChannel && isTopMenuSection(requestedChannel));
const activeChannel =
    requestedChannel && (CHANNELS[requestedChannel] || isTopSection)
        ? requestedChannel
        : null;
const initialPostId = params.get("post");

let allPosts = [];
let homeCat = "Персонажи";
let channelCat = "Персонажи";
let currentPage = 1;

const homeView = document.getElementById("homeView");
const channelView = document.getElementById("channelView");
const homeGrid = document.getElementById("wikiPostsGrid");
const channelGrid = document.getElementById("channelPostsGrid");
const modal = document.getElementById("postModal");
const modalTitle = document.getElementById("modalTitle");
const modalStage = document.getElementById("modalStage");
const modalBody = document.getElementById("modalBody");
const modalDrawing = document.getElementById("modalDrawing");

function normalizeCategory(cat) {
    if (cat === "characters" || cat === "Персонажи") return "Персонажи";
    if (cat === "facts" || cat === "Факты") return "Факты";
    return cat || "Персонажи";
}

function normalizeChannel(ch) {
    return CHANNELS[ch] ? ch : "mickeymouseavi";
}

function getChannelMeta(chKey) {
    return (
        CHANNELS[chKey] || {
            title: chKey,
            tag: chKey,
            bg: "var(--green-soft)",
            color: "var(--green-dark)"
        }
    );
}

function openPost(post) {
    modalTitle.textContent = post.title || "Без названия";
    const createdText = formatPublicDate(post.createdAt);
    const createdHtml = createdText
        ? `<p class="post-created-date">Создано: ${createdText}</p>`
        : "";
    modalBody.innerHTML = createdHtml + (post.content || post.html || "");

    modalBody.innerHTML = post.content || post.html || "";
    const bg = (post.postStyle && post.postStyle.backgroundColor) || "";
    const br = (post.postStyle && post.postStyle.border) || "";
    modalStage.style.backgroundColor = bg || "var(--bg-card)";
    modalStage.style.border = br || "1px solid var(--border-color)";

    if (post.drawingOverlay) {
        modalDrawing.src = post.drawingOverlay;
        modalDrawing.classList.remove("hidden");
    } else {
        modalDrawing.src = "";
        modalDrawing.classList.add("hidden");
    }
    modal.style.display = "block";
}

document.getElementById("closeModalBtn")?.addEventListener("click", () => {
    modal.style.display = "none";
});

modal?.addEventListener("click", (e) => {
    if (e.target === modal) modal.style.display = "none";
});

function applyHeaderSnow(enabled) {
    const hero = document.getElementById("heroSky");
    if (!hero) return;
    let layer = document.getElementById("heroSnowLayer");
    if (!enabled) {
        layer?.remove();
        return;
    }
    if (layer) return;
    layer = document.createElement("div");
    layer.id = "heroSnowLayer";
    layer.className = "hero-snow";
    layer.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 28; i++) {
        const flake = document.createElement("span");
        flake.className = "snowflake";
        flake.style.left = ((i * 37) % 100) + "%";
        flake.style.animationDuration = (4 + (i % 5)) + "s";
        flake.style.animationDelay = ((i % 7) * -0.7) + "s";
        flake.style.opacity = String(0.45 + (i % 5) * 0.11);
        const size = 4 + (i % 5);
        flake.style.width = size + "px";
        flake.style.height = size + "px";
        layer.appendChild(flake);
    }
    hero.appendChild(layer);
}

getDoc(doc(db, "settings", "site"))
    .then((snap) => {
        if (snap.exists() && snap.data().snowEnabled === true) {
            applyHeaderSnow(true);
        }
    })
    .catch(() => {});

function buildPostCard(post, compactMode) {
    const chKey = normalizeChannel(post.channel);
    const chMeta = getChannelMeta(chKey);
    const card = document.createElement("article");
    card.className = "channel-card" + (compactMode ? " post-card-upper" : "");

    const cover = post.imageUrl || post.coverUrl;
    if (!compactMode && cover) {
        const circle = document.createElement("div");
        circle.className = "avatar-circle";
        const img = document.createElement("img");
        img.src = cover;
        img.alt = post.title || "";
        circle.appendChild(img);
        card.appendChild(circle);
    }

    const title = document.createElement("h3");
    title.className = "card-title";
    title.textContent = post.title || "Без названия";
    card.appendChild(title);

    const badge = document.createElement("span");
    badge.className = "card-owner";
    badge.textContent = chMeta.tag;
    badge.style.backgroundColor = "var(--green-soft)";
    badge.style.color = "var(--green-dark)";
    card.appendChild(badge);

    const createdText = formatPublicDate(post.createdAt);
    if (createdText) {
        const dateEl = document.createElement("div");
        dateEl.className = "card-date";
        dateEl.textContent = "Создано: " + createdText;
        card.appendChild(dateEl);
    }

    card.onclick = () => openPost(post);
    return card;
}

let homeSearch = "";
let channelSearch = "";

const homeSearchInput = document.getElementById("homeSearchInput");
const channelSearchInput = document.getElementById("channelSearchInput");

function stripHtml(html) {
    const tmp = document.createElement("div");
    tmp.innerHTML = html || "";
    return (tmp.textContent || tmp.innerText || "").toLowerCase();
}

function matchesSearch(post, queryText) {
    const q = (queryText || "").trim().toLowerCase();
    if (!q) return true;
    const title = String(post.title || "").toLowerCase();
    const body = stripHtml(post.content || post.html || "");
    return title.includes(q) || body.includes(q);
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

function renderHomePosts() {
    homeGrid.innerHTML = "";
    const filtered = allPosts.filter(
        (p) => normalizeCategory(p.category) === homeCat && matchesSearch(p, homeSearch)
    );
    if (!filtered.length) {
        const empty = document.createElement("p");
        empty.className = "empty-note";
        empty.textContent = homeSearch.trim()
            ? "По вашему запросу ничего не найдено."
            : "В этом разделе пока нет статей.";
        homeGrid.appendChild(empty);
        return;
    }
    filtered.forEach((post) => homeGrid.appendChild(buildPostCard(post, false)));
}

function renderChannelPosts() {
    const chMeta = getChannelMeta(activeChannel);
    document.getElementById("channelHeading").textContent = "Посты про канал: " + chMeta.title;
    const filtered = allPosts.filter(
        (p) =>
            normalizeChannel(p.channel) === activeChannel &&
            normalizeCategory(p.category) === channelCat &&
            matchesSearch(p, channelSearch)
    );
    const totalPages = Math.max(1, Math.ceil(filtered.length / POSTS_PER_PAGE));
    if (currentPage > totalPages) currentPage = totalPages;

    channelGrid.innerHTML = "";
    const slice = filtered.slice((currentPage - 1) * POSTS_PER_PAGE, currentPage * POSTS_PER_PAGE);
    if (!slice.length) {
        const empty = document.createElement("p");
        empty.className = "empty-note";
        empty.textContent = channelSearch.trim()
            ? "По вашему запросу ничего не найдено."
            : "Постов в этой категории пока нет.";
        channelGrid.appendChild(empty);
    } else {
        slice.forEach((post) => channelGrid.appendChild(buildPostCard(post, true)));
    }

    document.getElementById("pageIndicator").textContent = "Страница " + currentPage + "/" + totalPages;
    document.getElementById("prevPageBtn").disabled = currentPage <= 1;
    document.getElementById("nextPageBtn").disabled = currentPage >= totalPages;
}

homeSearchInput?.addEventListener("input", () => {
    homeSearch = homeSearchInput.value;
    renderHomePosts();
});

channelSearchInput?.addEventListener("input", () => {
    channelSearch = channelSearchInput.value;
    currentPage = 1;
    renderChannelPosts();
});

if (isTopSection && channelSearchInput) {
    channelSearchInput.closest(".search-row")?.classList.add("hidden");
}

document.querySelectorAll("[data-home-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
        homeCat = btn.dataset.homeCat;
        document.querySelectorAll("[data-home-cat]").forEach((b) => b.classList.toggle("active", b === btn));
        renderHomePosts();
    });
});

document.querySelectorAll("[data-ch-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
        channelCat = btn.dataset.chCat;
        currentPage = 1;
        document.querySelectorAll("[data-ch-cat]").forEach((b) => b.classList.toggle("active", b === btn));
        renderChannelPosts();
    });
});

document.getElementById("prevPageBtn")?.addEventListener("click", () => {
    if (currentPage > 1) {
        currentPage--;
        renderChannelPosts();
    }
});

document.getElementById("nextPageBtn")?.addEventListener("click", () => {
    currentPage++;
    renderChannelPosts();
});

if (activeChannel) {
    homeView.classList.add("hidden");
    channelView.classList.remove("hidden");

    if (isTopSection) {
        const dynamicItems = await loadDynamicMenuItems(db, activeChannel);
        renderTopMenuSection(activeChannel, openPost, {
            dynamicItems,
            onSubmitRequest: (payload) => submitVisitorRequest(db, payload)
        });
    } else {
        attachChannelInfoButton(activeChannel, openPost);
    }
}

try {
    const snap = await getDocs(collection(db, "posts"));
    allPosts = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
} catch (err) {
    console.error("Ошибка загрузки постов из Firestore:", err);
}

if (activeChannel && !isTopSection) {
    renderChannelPosts();
} else if (!activeChannel) {
    renderHomePosts();
}

if (initialPostId) {
    const target = allPosts.find((p) => p.id === initialPostId);
    if (target) openPost(target);
}

function getOrCreateStoriesBox() {
  let box = document.getElementById("storiesPublicBox");
  if (box) return box;
  const host = activeChannel ? channelView : homeView;
  if (!host) return null;
  box = document.createElement("section");
  box.id = "storiesPublicBox";
  box.className = "stories-section hidden";
  host.appendChild(box);
  return box;
}

const storiesBox = getOrCreateStoriesBox();
if (storiesBox) {
  safeImport("./stories-addon.js").then((mod) => {
    if (typeof mod.renderPublicStories === "function") {
      mod.renderPublicStories({
        db,
        placement: activeChannel || "home",
        container: storiesBox,
        openPost
      });
    }
  });
}
