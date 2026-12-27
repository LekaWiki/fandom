import {
  collection,
  addDoc,
  getDocs,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

export async function submitVisitorRequest(db, payload) {
  await addDoc(collection(db, "requests"), {
    section: payload.section,
    channel: payload.channel,
    title: payload.title,
    description: payload.description,
    email: payload.email,
    createdAt: serverTimestamp()
  });
}

export async function loadDynamicMenuItems(db, sectionKey) {
  if (sectionKey !== "files" && sectionKey !== "projects") return [];
  const snap = await getDocs(collection(db, sectionKey));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
