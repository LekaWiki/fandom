export const ADMIN_ACTIONS = [
  { id: "post", label: "Создать пост" },
  { id: "file", label: "Выложить файл" },
  { id: "project", label: "Объявить о проекте" },
  { id: "story", label: "Создать историю" },
  { id: "mail", label: "Написать письмо" }
];

export function mountAdminActionHub(containerEl, handlers = {}) {
  if (!containerEl) return;
  containerEl.innerHTML = "";
  containerEl.style.display = "flex";
  containerEl.style.flexDirection = "column";
  containerEl.style.gap = "12px";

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
      if (typeof handlers[action.id] === "function") {
        handlers[action.id](action);
      } else {
        alert("Раздел «" + action.label + "» готов к подключению обработчика.");
      }
    };
    containerEl.appendChild(btn);
  });
}
