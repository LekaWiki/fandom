import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore,
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDocs,
  query,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { setupEditor } from "./admin-editor.js";

async function loadHubMount() {
  try {
    const mod = await import("./admin-hub-menu.js");
    if (typeof mod.mountAdminActionHub === "function") {
      return mod.mountAdminActionHub;
    }
  } catch (err) {
    console.warn("Не удалось загрузить admin-hub-menu.js:", err);
  }
  return () => {};
}

const mountAdminActionHub = await loadHubMount();

const firebaseConfig = {
  apiKey: "AIzaSyC6jPpX97XzZanf1WtWgk2GDPaVjBy0nVk",
  authDomain: "leka-wiki.firebaseapp.com",
  projectId: "leka-wiki",
  storageBucket: "leka-wiki.firebasestorage.app",
  messagingSenderId: "434624647753",
  appId: "1:434624647753:web:3846d510332471580a2598"
};

const POSTS_COLLECTION = "posts";
const EXPECTED_DOUBLE_HASH = "4eeadfe2fe8eaf2d6edbf3ff42d419c8e5f1e368664802319d6e355548ce4f8f";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let currentKeySecret = null;
let cachedPosts = [];
let hubMounted = false;

const loginStep = document.getElementById("loginStep");
const keyStep = document.getElementById("keyStep");
const editorStep = document.getElementById("editorStep");
const postsStep = document.getElementById("postsStep");
const logoutBtn = document.getElementById("logoutBtn");
const globalStatus = document.getElementById("globalStatus");
const loginStatus = document.getElementById("loginStatus");
const keyStatus = document.getElementById("keyStatus");
const saveStatus = document.getElementById("saveStatus");
const postsList = document.getElementById("postsList");

const editor = setupEditor({
  getCachedPosts: () => cachedPosts
});

function setStatus(el, text, isErr = false) {
  el.textContent = text;
  el.className = "status " + (text ? (isErr ? "err" : "ok") : "");
}

async function sha256Hex(buffer) {
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function syncPanels(user) {
  if (!user) {
    currentKeySecret = null;
    hubMounted = false;
    loginStep.classList.remove("hidden");
    keyStep.classList.add("hidden");
    editorStep.classList.add("hidden");
    postsStep.classList.add("hidden");
    logoutBtn.classList.add("hidden");
    setStatus(globalStatus, "");
    return;
  }

  loginStep.classList.add("hidden");
  logoutBtn.classList.remove("hidden");
  setStatus(globalStatus, "Аккаунт: " + user.email + " | UID: " + user.uid);

  if (currentKeySecret) {
    keyStep.classList.add("hidden");
    editorStep.classList.remove("hidden");
    postsStep.classList.remove("hidden");
    editor.syncCanvasSize();
    loadPosts();

    if (!hubMounted) {
      hubMounted = true;
      mountAdminActionHub(document.getElementById("adminHubBox"), {
        db,
        getKeySecret: () => currentKeySecret,
        onOpenPostEditor: () => {
          document.getElementById("titleInput").focus();
        }
      });
    }
  } else {
    keyStep.classList.remove("hidden");
    editorStep.classList.add("hidden");
    postsStep.classList.add("hidden");
  }
}

onAuthStateChanged(auth, (user) => syncPanels(user));

document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  setStatus(loginStatus, "Вход...");
  try {
    await signInWithEmailAndPassword(
      auth,
      document.getElementById("emailInput").value.trim(),
      document.getElementById("passwordInput").value
    );
    setStatus(loginStatus, "");
  } catch (err) {
    setStatus(loginStatus, "Ошибка входа: " + err.message, true);
  }
});

logoutBtn.addEventListener("click", async () => {
  currentKeySecret = null;
  await signOut(auth);
});

document.getElementById("verifyKeyBtn").addEventListener("click", async () => {
  const file = document.getElementById("keyFileInput").files[0];
  if (!file) {
    setStatus(keyStatus, "Сначала выбери файл сертификата.", true);
    return;
  }
  setStatus(keyStatus, "Проверяю хеш...");
  try {
    const fileHashHex = await sha256Hex(await file.arrayBuffer());
    const doubleHash = await sha256Hex(new TextEncoder().encode(fileHashHex));
    if (doubleHash === EXPECTED_DOUBLE_HASH) {
      currentKeySecret = fileHashHex;
      setStatus(keyStatus, "Сертификат принят.");
      syncPanels(auth.currentUser);
    } else {
      currentKeySecret = null;
      setStatus(keyStatus, "Хеш не совпал. Проверь, что скачан оригинал с Google Диска.", true);
    }
  } catch (err) {
    currentKeySecret = null;
    setStatus(keyStatus, "Не удалось прочитать файл: " + err.message, true);
  }
});

function clearForm() {
  document.getElementById("editingId").value = "";
  document.getElementById("formHeading").textContent = "Новый пост";
  document.getElementById("titleInput").value = "";
  document.getElementById("imageUrlInput").value = "";
  editor.resetEditor();
}

document.getElementById("resetFormBtn").addEventListener("click", clearForm);

document.getElementById("postForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentKeySecret) {
    setStatus(saveStatus, "Сначала подтверди вход картинкой-ключом.", true);
    return;
  }
  const editingId = document.getElementById("editingId").value;
  const editorData = editor.getPostData();
  const payload = {
    channel: document.getElementById("channelSelect").value,
    category: document.getElementById("categorySelect").value,
    title: document.getElementById("titleInput").value.trim(),
    imageUrl: document.getElementById("imageUrlInput").value.trim(),
    content: editorData.content,
    postStyle: editorData.postStyle,
    drawingOverlay: editorData.drawingOverlay,
    keyProof: currentKeySecret,
    updatedAt: serverTimestamp()
  };
  setStatus(saveStatus, "Сохраняю...");
  try {
    if (editingId) {
      await updateDoc(doc(db, POSTS_COLLECTION, editingId), payload);
      setStatus(saveStatus, "Пост обновлён.");
    } else {
      payload.createdAt = serverTimestamp();
      await addDoc(collection(db, POSTS_COLLECTION), payload);
      setStatus(saveStatus, "Пост опубликован.");
    }
    clearForm();
    await loadPosts();
  } catch (err) {
    setStatus(saveStatus, "Ошибка Firestore: " + err.message, true);
  }
});

async function loadPosts() {
  postsList.textContent = "Загрузка...";
  try {
    const snap = await getDocs(
      query(collection(db, POSTS_COLLECTION), orderBy("updatedAt", "desc"))
    );
    cachedPosts = [];
    if (snap.empty) {
      postsList.textContent = "Постов пока нет.";
      return;
    }
    postsList.innerHTML = "";
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      cachedPosts.push({ id: docSnap.id, title: data.title || "(без названия)" });
      const row = document.createElement("div");
      row.className = "post-item";

      const info = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = data.title || "(без названия)";
      const meta = document.createElement("div");
      meta.className = "post-meta";
      meta.textContent =
        (data.channel || "mickeymouseavi") +
        " • " +
        (data.category || "Без раздела") +
        " • Создано: " +
        formatAdminDateTime(data.createdAt) +
        " • Изменено: " +
        formatAdminDateTime(data.updatedAt) +
        " • ID: " +
        docSnap.id;


      const btns = document.createElement("div");
      btns.className = "actions actions-compact";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "secondary";
      editBtn.textContent = "Изменить";
      editBtn.addEventListener("click", () => {
        document.getElementById("editingId").value = docSnap.id;
        document.getElementById("formHeading").textContent = "Редактирование поста";
        document.getElementById("channelSelect").value = data.channel || "mickeymouseavi";
        document.getElementById("categorySelect").value = data.category || "Персонажи";
        document.getElementById("titleInput").value = data.title || "";
        document.getElementById("imageUrlInput").value = data.imageUrl || "";
        editor.setPostData(data);
        window.scrollTo({ top: 0, behavior: "smooth" });
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "danger";
      delBtn.textContent = "Удалить";
      delBtn.addEventListener("click", async () => {
        if (!confirm("Удалить этот пост?")) return;
        try {
          await deleteDoc(doc(db, POSTS_COLLECTION, docSnap.id));
          await loadPosts();
        } catch (err) {
          setStatus(saveStatus, "Ошибка удаления: " + err.message, true);
        }
      });

      btns.append(editBtn, delBtn);
      row.append(info, btns);
      postsList.append(row);
    });
  } catch (err) {
    postsList.textContent = "Не удалось загрузить список: " + err.message;
  }
}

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
