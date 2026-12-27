import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const MENU_COLLECTION = "menuItems";
const REQUESTS_COLLECTION = "visitorRequests";

export async function loadDynamicMenuItems(db, sectionKey) {
  if (!db || !sectionKey) return [];
  try {
    const q = query(collection(db, MENU_COLLECTION), where("section", "==", sectionKey));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data()
    }));
  } catch (err) {
    console.warn("Не удалось загрузить карточки меню:", err);
    return [];
  }
}

export async function submitVisitorRequest(db, payload = {}) {
  if (!db) return null;
  const docRef = await addDoc(collection(db, REQUESTS_COLLECTION), {
    ...payload,
    createdAt: serverTimestamp()
  });
  return docRef.id;
}
