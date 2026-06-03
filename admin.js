const el = (id) => document.querySelector(`#${id}`);

const state = {
  key: localStorage.getItem("pocket-admin-key") || "admin123",
  data: null,
  autoTimer: null,
};

el("adminKey").value = state.key;

async function api(path, options = {}) {
  const headers = { ...(options.headers || {}), "x-admin-key": state.key };
  if (options.body && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
  const response = await fetch(path, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Ошибка сервера");
  return data;
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[char]);
}

function formatDate(value) {
  if (!value) return "";
  return new Date(value).toLocaleString("ru-RU");
}

function item(title, text, small = "", actions = "") {
  return `<div class="item"><div><strong>${escapeHtml(title)}</strong><p>${escapeHtml(text || "")}</p><small>${escapeHtml(small)}</small></div>${actions ? `<div class="item-actions">${actions}</div>` : ""}</div>`;
}

function toggleButton(type, entry) {
  const label = entry.active === false ? "Включить" : "Скрыть";
  const next = entry.active === false ? "true" : "false";
  return `<button class="mini ${entry.active === false ? "ok" : "danger"}" data-toggle-type="${type}" data-toggle-id="${entry.id}" data-toggle-active="${next}">${label}</button>`;
}

function render() {
  const data = state.data;
  if (!data) return;
  const activeRooms = data.rooms.filter((room) => room.status !== "finished").length;
  const activeAnnouncements = data.announcements.filter((item) => item.active !== false).length;
  const activePromos = data.promos.filter((item) => item.active !== false).length;

  el("statusGrid").innerHTML = [
    ["Игроки", data.users],
    ["Сессии", data.sessions],
    ["Комнаты", `${activeRooms}/${data.rooms.length}`],
    ["Сообщения", activeAnnouncements],
    ["Акции", activePromos],
    ["Версии", data.releases.length],
  ].map(([label, value]) => `<div class="stat"><b>${value}</b><span>${label}</span></div>`).join("");
  el("serverClock").textContent = `Серверное время: ${formatDate(data.serverTime)}. Последнее обновление панели: ${new Date().toLocaleTimeString("ru-RU")}`;

  el("messagesList").innerHTML = data.announcements.length
    ? data.announcements.slice(0, 8).map((msg) => item(msg.level, msg.text, `${msg.active !== false ? "активно" : "скрыто"} • ${formatDate(msg.createdAt)}`, toggleButton("announcement", msg))).join("")
    : item("Нет сообщений", "Опубликуй первое сообщение для игроков.");

  el("promosList").innerHTML = data.promos.length
    ? data.promos.slice(0, 8).map((promo) => {
      const expires = promo.expiresAt ? ` • до ${formatDate(promo.expiresAt)}` : "";
      return item(promo.code, `${promo.title} • ${promo.reward}`, `${promo.active !== false ? "активно" : "скрыто"}${expires} • ${formatDate(promo.createdAt)}`, toggleButton("promo", promo));
    }).join("")
    : item("Нет акций", "Создай промокод или акцию.");

  el("releasesList").innerHTML = data.releases.length
    ? data.releases.slice(0, 12).map((release) => item(release.version, release.notes, `${release.source || "manual"} • ${formatDate(release.createdAt)}`)).join("")
    : item("Нет версий", "Запиши первую версию игры.");

  el("playersList").innerHTML = data.players?.length
    ? data.players.map((player) => item(player.username, `Аккаунт ур. ${player.accountLevel} • боев ${player.battles} • побед ${player.wins} • монет ${player.coins}`, `Создан: ${formatDate(player.createdAt)} • Обновлен: ${formatDate(player.updatedAt || player.createdAt)}`)).join("")
    : item("Игроков нет", "После регистрации игроки появятся здесь.");

  el("roomsList").innerHTML = data.rooms.length
    ? data.rooms.map((room) => item(room.name, `Статус: ${room.status}. Игроков: ${room.players.length}. Ход: ${room.turn || room.match?.turn || 0}`, room.players.map((p) => `${p.username}${p.ready ? " готов" : ""}`).join(", "))).join("")
    : item("Комнат нет", "Когда игроки создадут онлайн бой, он появится здесь.");
}

async function refresh() {
  state.data = await api("/api/admin/status");
  render();
}

function setTemplate(name) {
  const today = new Date().toISOString().slice(5, 10).replace("-", "");
  const templates = {
    event: () => {
      el("messageLevel").value = "event";
      el("messageText").value = "Сегодня боевой ивент: заходи в матч, собирай усиления и забирай награды за победы.";
    },
    maintenance: () => {
      el("messageLevel").value = "warning";
      el("messageText").value = "Планируются короткие техработы. Если бой прервется, прогресс можно восстановить через версии профиля.";
    },
    rewards: () => {
      el("messageLevel").value = "event";
      el("messageText").value = "Включены усиленные награды за активные бои. Самое время прокачать отряд.";
      el("promoTitle").value = "Усиленные награды";
      el("promoReward").value = "coins:500,gems:5";
    },
    promo: () => {
      el("promoCode").value = `FRONT${today}`;
      el("promoTitle").value = "Промокод дня";
      el("promoReward").value = "coins:350,gems:3";
    },
  };
  templates[name]?.();
}

function downloadBackup() {
  if (!state.data) return;
  const blob = new Blob([JSON.stringify(state.data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `pocket-artillery-admin-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

el("saveKeyBtn").addEventListener("click", async () => {
  state.key = el("adminKey").value.trim();
  localStorage.setItem("pocket-admin-key", state.key);
  await refresh();
});

el("refreshBtn").addEventListener("click", refresh);
el("exportBtn").addEventListener("click", downloadBackup);

el("autoRefresh").addEventListener("change", () => {
  clearInterval(state.autoTimer);
  state.autoTimer = null;
  if (el("autoRefresh").checked) state.autoTimer = setInterval(() => refresh().catch(() => {}), 10000);
});

document.querySelectorAll("[data-template]").forEach((button) => {
  button.addEventListener("click", () => setTemplate(button.dataset.template));
});

document.body.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-toggle-id]");
  if (!button) return;
  await api("/api/admin/toggle", {
    method: "POST",
    body: JSON.stringify({
      type: button.dataset.toggleType,
      id: button.dataset.toggleId,
      active: button.dataset.toggleActive === "true",
    }),
  });
  await refresh();
});

el("sendMessageBtn").addEventListener("click", async () => {
  await api("/api/admin/announcement", {
    method: "POST",
    body: JSON.stringify({ text: el("messageText").value, level: el("messageLevel").value }),
  });
  el("messageText").value = "";
  await refresh();
});

el("createPromoBtn").addEventListener("click", async () => {
  await api("/api/admin/promo", {
    method: "POST",
    body: JSON.stringify({
      code: el("promoCode").value,
      title: el("promoTitle").value,
      reward: el("promoReward").value,
      expiresAt: el("promoExpires").value,
    }),
  });
  el("promoCode").value = "";
  el("promoTitle").value = "";
  el("promoReward").value = "";
  el("promoExpires").value = "";
  await refresh();
});

el("publishReleaseBtn").addEventListener("click", async () => {
  await api("/api/admin/release", {
    method: "POST",
    body: JSON.stringify({ version: el("releaseVersion").value, notes: el("releaseNotes").value }),
  });
  el("releaseVersion").value = "";
  el("releaseNotes").value = "";
  await refresh();
});

el("restartBtn").addEventListener("click", async () => {
  if (!confirm("Перезапустить локальный сервер игры? Страница на пару секунд потеряет связь.")) return;
  await api("/api/admin/restart", { method: "POST", body: "{}" });
  setTimeout(refresh, 2600);
});

refresh().catch((error) => {
  el("statusGrid").innerHTML = `<div class="item"><strong>Нет связи</strong><p>${escapeHtml(error.message)}</p></div>`;
});
