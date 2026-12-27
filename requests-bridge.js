import {
  collection,
  addDoc,
  getDocs,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const MENU_COLLECTION = "menuItems";
const REQUESTS_COLLECTION = "requests";

export async function loadDynamicMenuItems(db, sectionKey) {
  if (!db || !sectionKey) return [];
  try {
    const snap = await getDocs(collection(db, MENU_COLLECTION));
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((item) => item.section === sectionKey);
  } catch (err) {
    console.warn("Не удалось загрузить карточки меню:", err);
    return [];
  }
}

export async function submitVisitorRequest(db, payload = {}) {
  if (!db) {
    throw new Error("База данных не подключена.");
  }

  const section = payload.section === "ads" ? "ads" : "tips";
  const channel = String(payload.channel || "").trim().slice(0, 80);
  const title = String(payload.title || "").trim().slice(0, 140);
  const description = String(payload.description || "").trim().slice(0, 2000);
  const email = String(payload.email || "").trim().slice(0, 140);

  if (
    channel.length < 1 ||
    title.length < 1 ||
    description.length < 1 ||
    email.length < 5 ||
    !email.includes("@")
  ) {
    throw new Error("Заполни канал, название, описание и корректную почту.");
  }

  await addDoc(collection(db, REQUESTS_COLLECTION), {
    section,
    channel,
    title,
    description,
    email,
    createdAt: serverTimestamp()
  });
}
