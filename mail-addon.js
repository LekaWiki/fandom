import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const REQUESTS_COLLECTION = "requests";
const MAIL_COLLECTION = "mail";
const OWNER_EMAIL = "apolinariya8722@gmail.com";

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

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function isValidEmail(email) {
  const clean = String(email || "").trim();
  return clean.length >= 5 && clean.length <= 140 && clean.includes("@") && clean.includes(".");
}

function buildGmailComposeUrl(to, subject, body) {
  const params = new URLSearchParams({
    view: "cm",
    fs: "1",
    to: String(to || "").trim(),
    su: String(subject || "").trim(),
    body: String(body || "")
  });
  return "https://mail.google.com/mail/?" + params.toString();
}

function buildMailtoUrl(to, subject, body) {
  const params = new URLSearchParams({
    subject: String(subject || "").trim(),
    body: String(body || "")
  });
  return "mailto:" + encodeURIComponent(String(to || "").trim()) + "?" + params.toString();
}

export async function submitVisitorRequest(db, payload = {}) {
  if (!db) {
    throw new Error("База данных не подключена.");
  }

  const section = payload.section === "ads" ? "ads" : "tips";
  const channel = String(payload.channel || "Общий").trim().slice(0, 80);
  const title = String(payload.title || "").trim().slice(0, 140);
  const description = String(payload.description || "").trim().slice(0, 2000);
  const email = String(payload.email || "").trim().slice(0, 140);

  if (!channel || !title || !description || !isValidEmail(email)) {
    throw new Error("Заполни канал, тему, текст и корректную почту для ответа.");
  }

  const docData = {
    section,
    channel,
    title,
    description,
    email,
    createdAt: serverTimestamp()
  };

  const ref = await addDoc(collection(db, REQUESTS_COLLECTION), docData);
  return { id: ref.id, notifyTo: OWNER_EMAIL };
}

export function mountAdminMailManager(container, { db, getKeySecret } = {}) {
  if (!container || !db) return;

  container.innerHTML = `
    <div style="margin-top:16px;padding-top:16px;border-top:1px solid var(--border);">
      <div class="actions" style="margin-top:0;margin-bottom:12px;">
        <button type="button" id="mailToggleFormBtn" class="primary">Написать письмо</button>
        <button type="button" id="mailRefreshBtn" class="secondary">Обновить заявки и письма</button>
      </div>

      <form id="adminMailForm" class="hidden" style="padding:14px;border:1px solid var(--border);border-radius:12px;background:#f8fafc;">
        <h2 style="margin-top:0;">Отправка письма из админки</h2>

        <label for="mailToInput">Кому (email получателя)</label>
        <input id="mailToInput" type="email" required value="apolinariya8722@gmail.com" placeholder="user@example.com">

        <label for="mailSubjectInput">Тема письма</label>
        <input id="mailSubjectInput" type="text" required maxlength="160" placeholder="Ответ по заявке на сайте ЛЁКА">

        <label for="mailBodyInput">Текст письма</label>
        <textarea id="mailBodyInput" rows="4" required maxlength="4000" placeholder="Напиши текст сообщения..."></textarea>

        <div class="actions">
          <button type="button" id="mailOpenGmailBtn" class="primary">Открыть в Gmail и отправить</button>
          <button type="button" id="mailOpenAppBtn" class="secondary">Открыть в почтовом приложении</button>
          <button type="submit" class="secondary">Сохранить в архив (mail)</button>
          <button type="button" id="mailCancelBtn" class="danger">Закрыть</button>
        </div>
        <div id="adminMailStatus" class="status"></div>
      </form>

      <div style="margin-top:14px;">
        <h3 style="margin:0 0 8px;">Входящие советы и реклама (на apolinariya8722@gmail.com)</h3>
        <div id="adminRequestsList"></div>
      </div>

      <div style="margin-top:16px;">
        <h3 style="margin:0 0 8px;">Сохранённые письма (коллекция mail)</h3>
        <div id="adminSentMailList"></div>
      </div>
    </div>
  `;

  const form = container.querySelector("#adminMailForm");
  const toggleBtn = container.querySelector("#mailToggleFormBtn");
  const refreshBtn = container.querySelector("#mailRefreshBtn");
  const openGmailBtn = container.querySelector("#mailOpenGmailBtn");
  const openAppBtn = container.querySelector("#mailOpenAppBtn");
  const cancelBtn = container.querySelector("#mailCancelBtn");
  const toInput = container.querySelector("#mailToInput");
  const subjectInput = container.querySelector("#mailSubjectInput");
  const bodyInput = container.querySelector("#mailBodyInput");
  const statusEl = container.querySelector("#adminMailStatus");
  const requestsListEl = container.querySelector("#adminRequestsList");
  const mailListEl = container.querySelector("#adminSentMailList");

  function setStatus(text, isErr = false) {
    statusEl.textContent = text;
    statusEl.className = "status " + (text ? (isErr ? "err" : "ok") : "");
  }

  toggleBtn.addEventListener("click", () => {
    form.classList.toggle("hidden");
  });

  cancelBtn.addEventListener("click", () => {
    form.classList.add("hidden");
    setStatus("");
  });

  refreshBtn.addEventListener("click", () => {
    loadRequests();
    loadMailQueue();
  });

  openGmailBtn.addEventListener("click", () => {
    const to = toInput.value.trim();
    const subject = subjectInput.value.trim();
    const text = bodyInput.value.trim();
    if (!isValidEmail(to)) {
      setStatus("Укажи корректный email получателя.", true);
      return;
    }
    window.open(buildGmailComposeUrl(to, subject, text), "_blank", "noopener,noreferrer");
    setStatus("Открыто окно Gmail с заполненным письмом — нажми «Отправить» там.");
  });

  openAppBtn.addEventListener("click", () => {
    const to = toInput.value.trim();
    const subject = subjectInput.value.trim();
    const text = bodyInput.value.trim();
    if (!isValidEmail(to)) {
      setStatus("Укажи корректный email получателя.", true);
      return;
    }
    window.location.href = buildMailtoUrl(to, subject, text);
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const keySecret = typeof getKeySecret === "function" ? getKeySecret() : null;
    if (!keySecret) {
      setStatus("Сначала подтверди вход картинкой-ключом.", true);
      return;
    }

    const to = toInput.value.trim();
    const subject = subjectInput.value.trim();
    const text = bodyInput.value.trim();

    if (!isValidEmail(to) || !subject || !text) {
      setStatus("Заполни корректный email, тему и текст письма.", true);
      return;
    }

    const safeHtml = escapeHtml(text).replace(/\n/g, "<br>");
    setStatus("Сохраняю письмо в коллекцию mail...");
    try {
      await addDoc(collection(db, MAIL_COLLECTION), {
        to: [to],
        replyTo: OWNER_EMAIL,
        message: {
          subject,
          text,
          html: `<p>${safeHtml}</p>`
        },
        keyProof: keySecret,
        createdAt: serverTimestamp()
      });
      subjectInput.value = "";
      bodyInput.value = "";
      setStatus("Письмо сохранено в архив mail.");
      await loadMailQueue();
    } catch (err) {
      setStatus("Ошибка Firestore: " + err.message, true);
    }
  });

  async function loadRequests() {
    requestsListEl.textContent = "Загрузка заявок...";
    try {
      const snap = await getDocs(collection(db, REQUESTS_COLLECTION));
      if (snap.empty) {
        requestsListEl.textContent = "Новых заявок пока нет.";
        return;
      }
      requestsListEl.innerHTML = "";
      snap.forEach((docSnap) => {
        const data = docSnap.data() || {};
        const row = document.createElement("div");
        row.className = "post-item";

        const textWrap = document.createElement("div");
        const title = document.createElement("strong");
        const secLabel = data.section === "ads" ? "Реклама" : "Совет";
        title.textContent = `[${secLabel}] ${data.title || "(без темы)"}`;

        const meta = document.createElement("div");
        meta.className = "post-meta";
        meta.textContent =
          `Канал: ${data.channel || "—"} • От: ${data.email || "—"} • Создано: ${formatAdminDateTime(data.createdAt)}`;

        const desc = document.createElement("div");
        desc.style.marginTop = "4px";
        desc.style.whiteSpace = "pre-wrap";
        desc.textContent = data.description || "";

        textWrap.append(title, meta, desc);

        const btns = document.createElement("div");
        btns.className = "actions";
        btns.style.marginTop = "0";

        const replyBtn = document.createElement("button");
        replyBtn.type = "button";
        replyBtn.className = "secondary";
        replyBtn.textContent = "Ответить";
        replyBtn.addEventListener("click", () => {
          form.classList.remove("hidden");
          toInput.value = data.email || OWNER_EMAIL;
          subjectInput.value = `Re: ${data.title || "Заявка с сайта ЛЁКА"}`;
          bodyInput.value = "";
          form.scrollIntoView({ behavior: "smooth", block: "nearest" });
        });

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "danger";
        delBtn.textContent = "Удалить";
        delBtn.addEventListener("click", async () => {
          if (!confirm("Удалить эту заявку?")) return;
          try {
            await deleteDoc(doc(db, REQUESTS_COLLECTION, docSnap.id));
            await loadRequests();
          } catch (err) {
            setStatus("Ошибка удаления заявки: " + err.message, true);
          }
        });

        btns.append(replyBtn, delBtn);
        row.append(textWrap, btns);
        requestsListEl.appendChild(row);
      });
    } catch (err) {
      requestsListEl.textContent = "Не удалось загрузить заявки: " + err.message;
    }
  }

  async function loadMailQueue() {
    mailListEl.textContent = "Загрузка писем...";
    try {
      const snap = await getDocs(collection(db, MAIL_COLLECTION));
      if (snap.empty) {
        mailListEl.textContent = "Сохранённых писем пока нет.";
        return;
      }
      mailListEl.innerHTML = "";
      snap.forEach((docSnap) => {
        const data = docSnap.data() || {};
        const msg = data.message || {};
        const toText = Array.isArray(data.to) ? data.to.join(", ") : String(data.to || "—");

        const row = document.createElement("div");
        row.className = "post-item";

        const textWrap = document.createElement("div");
        const title = document.createElement("strong");
        title.textContent = msg.subject || "(без темы)";
        const meta = document.createElement("div");
        meta.className = "post-meta";
        meta.textContent =
          `Кому: ${toText} • Сохранено: ${formatAdminDateTime(data.createdAt)}`;
        textWrap.append(title, meta);

        const btns = document.createElement("div");
        btns.className = "actions";
        btns.style.marginTop = "0";

        const sendGmailBtn = document.createElement("button");
        sendGmailBtn.type = "button";
        sendGmailBtn.className = "primary";
        sendGmailBtn.textContent = "Отправить в Gmail";
        sendGmailBtn.addEventListener("click", () => {
          const firstTo = Array.isArray(data.to) ? data.to[0] : data.to;
          window.open(
            buildGmailComposeUrl(firstTo, msg.subject || "", msg.text || ""),
            "_blank",
            "noopener,noreferrer"
          );
        });

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "danger";
        delBtn.textContent = "Удалить";
        delBtn.addEventListener("click", async () => {
          if (!confirm("Удалить запись письма?")) return;
          try {
            await deleteDoc(doc(db, MAIL_COLLECTION, docSnap.id));
            await loadMailQueue();
          } catch (err) {
            setStatus("Ошибка удаления письма: " + err.message, true);
          }
        });

        btns.append(sendGmailBtn, delBtn);
        row.append(textWrap, btns);
        mailListEl.appendChild(row);
      });
    } catch (err) {
      mailListEl.textContent = "Не удалось загрузить письма: " + err.message;
    }
  }

  loadRequests();
  loadMailQueue();
}
