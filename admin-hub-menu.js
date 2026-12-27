import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

export const ADMIN_ACTIONS = [
  { id: "post", label: "Создать пост" },
  { id: "file", label: "Выложить файл" },
  { id: "project", label: "Объявить о проекте" },
  { id: "story", label: "Создать историю" },
  { id: "mail", label: "Написать письмо" }
];

function makeField(labelText, inputEl) {
  const wrap = document.createElement("div");
  wrap.style.marginBottom = "10px";
  const label = document.createElement("label");
  label.textContent = labelText;
  label.style.display = "block";
  label.style.fontWeight = "600";
  label.style.fontSize = "14px";
  label.style.marginBottom = "4px";
  wrap.append(label, inputEl);
  return wrap;
}

function makeInput(type = "text", placeholder = "") {
  const el = document.createElement(type === "textarea" ? "textarea" : "input");
  if (type !== "textarea") el.type = type;
  else el.rows = 4;
  el.placeholder = placeholder;
  el.style.width = "100%";
  el.style.padding = "10px 12px";
  el.style.border = "1px solid #d8dee6";
  el.style.borderRadius = "10px";
  el.style.fontSize = "14px";
  el.style.fontFamily = "inherit";
  return el;
}

function makeSubmit(text) {
  const btn = document.createElement("button");
  btn.type = "submit";
  btn.textContent = text;
  btn.style.background = "#1d7a4c";
  btn.style.color = "#fff";
  btn.style.border = "none";
  btn.style.borderRadius = "10px";
  btn.style.padding = "10px 16px";
  btn.style.fontSize = "15px";
  btn.style.fontWeight = "600";
  btn.style.cursor = "pointer";
  return btn;
}

export function mountAdminActionHub(containerEl, ctx) {
  if (!containerEl) return;
  const { db, getKeySecret, onOpenPostEditor } = ctx;

  containerEl.innerHTML = "";
  const buttonsWrap = document.createElement("div");
  buttonsWrap.style.display = "flex";
  buttonsWrap.style.flexDirection = "column";
  buttonsWrap.style.gap = "12px";

  const panelWrap = document.createElement("div");
  panelWrap.style.marginTop = "16px";

  function requireKey(statusEl) {
    const key = typeof getKeySecret === "function" ? getKeySecret() : "";
    if (!key) {
      statusEl.textContent = "Сначала подтверди вход картинкой-ключом.";
      statusEl.style.color = "#b42318";
      return null;
    }
    return key;
  }

  function renderFileForm() {
    panelWrap.innerHTML = "";
    const form = document.createElement("form");
    const title = makeInput("text", "Например: Архив спрайтов");
    const desc = makeInput("textarea", "Короткое описание файла");
    const url = makeInput("url", "https://drive.google.com/...");
    const kind = document.createElement("select");
    kind.innerHTML = '<option value="zip">Иконка ZIP</option><option value="tree">Иконка ёлки (мод)</option>';
    kind.style.width = "100%";
    kind.style.padding = "10px";
    kind.style.borderRadius = "10px";
    kind.style.border = "1px solid #d8dee6";
    const status = document.createElement("p");
    status.style.marginTop = "8px";
    status.style.fontSize = "14px";

    form.append(
      makeField("Название файла", title),
      makeField("Описание", desc),
      makeField("Ссылка (https://...)", url),
      makeField("Значок карточки", kind),
      makeSubmit("Сохранить файл"),
      status
    );

    form.onsubmit = async (e) => {
      e.preventDefault();
      const keyProof = requireKey(status);
      if (!keyProof) return;
      status.textContent = "Сохраняю...";
      status.style.color = "#1d7a4c";
      try {
        await addDoc(collection(db, "files"), {
          title: title.value.trim(),
          desc: desc.value.trim(),
          url: url.value.trim(),
          fileKind: kind.value,
          keyProof,
          createdAt: serverTimestamp()
        });
        status.textContent = "Файл добавлен в раздел «Файлы».";
        form.reset();
      } catch (err) {
        status.textContent = "Ошибка: " + err.message;
        status.style.color = "#b42318";
      }
    };
    panelWrap.appendChild(form);
  }

  function renderProjectForm() {
    panelWrap.innerHTML = "";
    const form = document.createElement("form");
    const title = makeInput("text", "Название проекта");
    const desc = makeInput("textarea", "Описание проекта");
    const logoUrl = makeInput("url", "https://... (необязательно)");
    const url = makeInput("url", "https://... (ссылка на проект)");
    const status = document.createElement("p");
    status.style.marginTop = "8px";
    status.style.fontSize = "14px";

    form.append(
      makeField("Название проекта", title),
      makeField("Описание", desc),
      makeField("Ссылка на логотип", logoUrl),
      makeField("Ссылка на проект", url),
      makeSubmit("Опубликовать проект"),
      status
    );

    form.onsubmit = async (e) => {
      e.preventDefault();
      const keyProof = requireKey(status);
      if (!keyProof) return;
      status.textContent = "Сохраняю...";
      status.style.color = "#1d7a4c";
      try {
        await addDoc(collection(db, "projects"), {
          title: title.value.trim(),
          desc: desc.value.trim(),
          logoUrl: logoUrl.value.trim(),
          url: url.value.trim(),
          keyProof,
          createdAt: serverTimestamp()
        });
        status.textContent = "Проект добавлен в раздел «Другие проекты».";
        form.reset();
      } catch (err) {
        status.textContent = "Ошибка: " + err.message;
        status.style.color = "#b42318";
      }
    };
    panelWrap.appendChild(form);
  }

  function renderStoryForm() {
    panelWrap.innerHTML = "";
    const form = document.createElement("form");
    const title = makeInput("text", "Название истории");
    const channel = makeInput("text", "Канал (например: pva или lein)");
    const body = makeInput("textarea", "Текст истории");
    const status = document.createElement("p");
    status.style.marginTop = "8px";
    status.style.fontSize = "14px";

    form.append(
      makeField("Заголовок истории", title),
      makeField("Канал", channel),
      makeField("Текст", body),
      makeSubmit("Сохранить историю"),
      status
    );

    form.onsubmit = async (e) => {
      e.preventDefault();
      const keyProof = requireKey(status);
      if (!keyProof) return;
      status.textContent = "Сохраняю...";
      status.style.color = "#1d7a4c";
      try {
        await addDoc(collection(db, "stories"), {
          title: title.value.trim(),
          channel: channel.value.trim() || "pva",
          body: body.value.trim(),
          keyProof,
          createdAt: serverTimestamp()
        });
        status.textContent = "История сохранена.";
        form.reset();
      } catch (err) {
        status.textContent = "Ошибка: " + err.message;
        status.style.color = "#b42318";
      }
    };
    panelWrap.appendChild(form);
  }

  async function renderMailPanel() {
    panelWrap.innerHTML = "<p style='font-size:14px;color:#5c6777;'>Загружаю входящие заявки и форму письма...</p>";
    const box = document.createElement("div");

    const form = document.createElement("form");
    const toEmail = makeInput("email", "Кому (email получателя)");
    const subject = makeInput("text", "Тема письма");
    const message = makeInput("textarea", "Текст письма");
    const status = document.createElement("p");
    status.style.margin = "8px 0 16px";
    status.style.fontSize = "14px";

    form.append(
      makeField("Кому", toEmail),
      makeField("Тема", subject),
      makeField("Сообщение", message),
      makeSubmit("Сохранить письмо"),
      status
    );

    form.onsubmit = async (e) => {
      e.preventDefault();
      const keyProof = requireKey(status);
      if (!keyProof) return;
      status.textContent = "Сохраняю...";
      status.style.color = "#1d7a4c";
      try {
        await addDoc(collection(db, "mail"), {
          to: toEmail.value.trim(),
          subject: subject.value.trim(),
          message: message.value.trim(),
          keyProof,
          createdAt: serverTimestamp()
        });
        status.textContent = "Письмо сохранено в коллекции mail.";
        form.reset();
      } catch (err) {
        status.textContent = "Ошибка: " + err.message;
        status.style.color = "#b42318";
      }
    };

    const inboxTitle = document.createElement("h3");
    inboxTitle.textContent = "Заявки (Реклама и Рекомендации)";
    inboxTitle.style.fontSize = "15px";
    inboxTitle.style.marginBottom = "8px";

    const list = document.createElement("div");
    try {
      const snap = await getDocs(collection(db, "requests"));
      if (snap.empty) {
        list.textContent = "Заявок пока нет.";
      } else {
        snap.forEach((d) => {
          const item = d.data();
          const card = document.createElement("div");
          card.style.border = "1px solid #d8dee6";
          card.style.borderRadius = "10px";
          card.style.padding = "10px";
          card.style.marginBottom = "8px";

          const head = document.createElement("strong");
          head.textContent = (item.section === "ads" ? "[Реклама] " : "[Совет] ") + (item.title || "");
          const meta = document.createElement("div");
          meta.style.fontSize = "13px";
          meta.style.color = "#5c6777";
          meta.textContent = "Канал: " + (item.channel || "-") + " • Почта: " + (item.email || "-");
          const desc = document.createElement("p");
          desc.style.margin = "6px 0";
          desc.style.fontSize = "14px";
          desc.textContent = item.description || "";

          const del = document.createElement("button");
          del.type = "button";
          del.textContent = "Удалить заявку";
          del.style.fontSize = "12px";
          del.style.padding = "4px 8px";
          del.style.borderRadius = "6px";
          del.style.border = "1px solid #fecdca";
          del.style.background = "#fef3f2";
          del.style.color = "#b42318";
          del.style.cursor = "pointer";
          del.onclick = async () => {
            await deleteDoc(doc(db, "requests", d.id));
            card.remove();
          };

          card.append(head, meta, desc, del);
          list.appendChild(card);
        });
      }
    } catch (err) {
      list.textContent = "Не удалось загрузить заявки: " + err.message;
    }

    box.append(form, inboxTitle, list);
    panelWrap.innerHTML = "";
    panelWrap.appendChild(box);
  }

  ADMIN_ACTIONS.forEach((action) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = action.label;
    btn.style.width = "100%";
    btn.style.textAlign = "left";
    btn.style.padding = "14px 16px";
    btn.style.border = "none";
    btn.style.borderRadius = "6px";
    btn.style.background = "#eff1f3";
    btn.style.color = "#111827";
    btn.style.fontSize = "16px";
    btn.style.fontWeight = "800";
    btn.style.cursor = "pointer";
    btn.onclick = () => {
      if (action.id === "post") {
        panelWrap.innerHTML = "";
        if (typeof onOpenPostEditor === "function") onOpenPostEditor();
      } else if (action.id === "file") {
        renderFileForm();
      } else if (action.id === "project") {
        renderProjectForm();
      } else if (action.id === "story") {
        renderStoryForm();
      } else if (action.id === "mail") {
        renderMailPanel();
      }
    };
    buttonsWrap.appendChild(btn);
  });

  containerEl.append(buttonsWrap, panelWrap);
}
