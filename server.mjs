import crypto from "node:crypto";
import { spawn } from "node:child_process";
import http from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
const dataDir = path.resolve(process.env.DATA_DIR || path.join(root, "data"));
const dbPath = path.join(dataDir, "db.json");
const port = Number(process.env.PORT || 4189);
const host = process.env.HOST || (process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1");
const adminKey = process.env.ADMIN_KEY || "admin123";
const currentRelease = {
  version: "v0.35.0",
  notes: "В отряде отображаются все 6 персонажей в компактной сетке. Выполненные миссии поднимаются вверх списка, а карточки склада очищены от лишнего описания: подробные характеристики показываются только во всплывающем окне.",
  source: "codex-auto",
  files: ["server.mjs", "index.html", "package.json", "render.yaml", "Dockerfile", ".dockerignore", "DEPLOY.md"],
};
currentRelease.notes = "Добавлены новые боевые фишки: редкий мистический ящик среди бонусов, случайные тактические события в матче (метеорит, припасы, штормовой ветер) и эффектные баннеры за критические удары, мульти-попадания и уничтожение врагов.";
currentRelease.notes = "\u0414\u043e\u0440\u0430\u0431\u043e\u0442\u0430\u043d\u0430 \u0433\u0440\u0430\u0444\u0438\u043a\u0430 \u0431\u043e\u044f: \u0434\u043e\u0431\u0430\u0432\u043b\u0435\u043d\u044b \u0430\u0442\u043c\u043e\u0441\u0444\u0435\u0440\u043d\u044b\u0435 \u0447\u0430\u0441\u0442\u0438\u0446\u044b, \u0441\u0432\u0435\u0442\u043e\u0432\u044b\u0435 \u043b\u0443\u0447\u0438, \u0434\u0435\u0442\u0430\u043b\u0438 \u043b\u0430\u043d\u0434\u0448\u0430\u0444\u0442\u0430, \u0431\u043e\u043b\u0435\u0435 \u044f\u0440\u043a\u0438\u0435 glow-\u044d\u0444\u0444\u0435\u043a\u0442\u044b \u043f\u0440\u0438\u0446\u0435\u043b\u0430, \u0431\u043e\u043d\u0443\u0441\u043e\u0432, \u0430\u043a\u0442\u0438\u0432\u043d\u043e\u0433\u043e \u0431\u043e\u0439\u0446\u0430 \u0438 \u0441\u043d\u0430\u0440\u044f\u0434\u043e\u0432.";
currentRelease.notes = "\u041e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u044b \u0441\u043a\u043b\u0430\u0434, \u043c\u0438\u0441\u0441\u0438\u0438 \u0438 \u043a\u0430\u0440\u0442\u044b: \u0432 \u0441\u043a\u043b\u0430\u0434\u0435 \u0432\u0441\u0435 \u0432\u0435\u0449\u0438 \u0434\u043e\u0441\u0442\u0443\u043f\u043d\u044b \u0447\u0435\u0440\u0435\u0437 \u0441\u0442\u0440\u0430\u043d\u0438\u0446\u044b, \u043a\u0430\u0440\u0442\u043e\u0447\u043a\u0438 \u0448\u0438\u0440\u0435, \u043a\u043d\u043e\u043f\u043a\u0430 \u0417\u0410\u0422\u041e\u0427\u041a\u0410 \u0432\u043b\u0435\u0437\u0430\u0435\u0442 \u043f\u043e\u043b\u043d\u043e\u0441\u0442\u044c\u044e. \u041c\u0438\u0441\u0441\u0438\u0438 \u0441\u0442\u0430\u043b\u0438 \u0441\u043b\u043e\u0436\u043d\u0435\u0435, \u043d\u0430 \u043a\u0430\u0440\u0442\u0430\u0445 \u0434\u043e\u0431\u0430\u0432\u043b\u0435\u043d\u044b \u0440\u0430\u0437\u0440\u0443\u0448\u0430\u0435\u043c\u044b\u0435 \u043f\u0440\u0435\u043f\u044f\u0442\u0441\u0442\u0432\u0438\u044f-\u0443\u043a\u0440\u044b\u0442\u0438\u044f.";
currentRelease.notes = "\u0418\u0441\u043f\u0440\u0430\u0432\u043b\u0435\u043d\u043e \u0437\u0430\u043b\u0438\u043f\u0430\u043d\u0438\u0435 tooltip-\u043e\u043a\u043e\u043d \u043f\u0440\u0435\u0434\u043c\u0435\u0442\u043e\u0432: \u043f\u0440\u0438 \u0441\u043c\u0435\u043d\u0435 \u0432\u043a\u043b\u0430\u0434\u043a\u0438 \u0438 \u043f\u0435\u0440\u0435\u0440\u0438\u0441\u043e\u0432\u043a\u0435 \u043c\u0435\u043d\u044e \u0432\u0441\u043f\u043b\u044b\u0432\u0430\u044e\u0449\u0435\u0435 \u043e\u043a\u043d\u043e \u0433\u0430\u0440\u0430\u043d\u0442\u0438\u0440\u043e\u0432\u0430\u043d\u043d\u043e \u0437\u0430\u043a\u0440\u044b\u0432\u0430\u0435\u0442\u0441\u044f \u0438 \u043d\u0435 \u043e\u0441\u0442\u0430\u0435\u0442\u0441\u044f \u043f\u043e\u0432\u0435\u0440\u0445 \u0434\u0440\u0443\u0433\u0438\u0445 \u0440\u0430\u0437\u0434\u0435\u043b\u043e\u0432.";
currentRelease.notes = "\u0414\u043e\u0431\u0430\u0432\u043b\u0435\u043d \u043b\u0438\u0441\u0442 \u0440\u0435\u0430\u043b\u044c\u043d\u044b\u0445 \u043f\u0440\u0435\u043f\u044f\u0442\u0441\u0442\u0432\u0438\u0439 assets/obstacles.png. \u0418\u0433\u0440\u0430 \u043d\u0430\u0440\u0435\u0437\u0430\u0435\u0442 \u0438\u0437 \u043d\u0435\u0433\u043e \u043c\u0435\u0448\u043a\u0438, \u044f\u0449\u0438\u043a\u0438, \u043f\u0430\u043b\u0430\u0442\u043a\u0443, \u0431\u043e\u0447\u043a\u0438, \u043a\u043e\u043b\u044e\u0447\u0443\u044e \u043f\u0440\u043e\u0432\u043e\u043b\u043e\u043a\u0443 \u0438 \u0431\u0430\u0440\u0440\u0438\u043a\u0430\u0434\u044b, \u0438\u0441\u043f\u043e\u043b\u044c\u0437\u0443\u044f \u0438\u0445 \u043a\u0430\u043a \u0440\u0430\u0437\u0440\u0443\u0448\u0430\u0435\u043c\u044b\u0435 \u0443\u043a\u0440\u044b\u0442\u0438\u044f \u043d\u0430 \u043a\u0430\u0440\u0442\u0430\u0445.";
currentRelease.notes = "\u041f\u0440\u0435\u043f\u044f\u0442\u0441\u0442\u0432\u0438\u044f \u043d\u0430 \u043a\u0430\u0440\u0442\u0430\u0445 \u0432\u0440\u0435\u043c\u0435\u043d\u043d\u043e \u043e\u0442\u043a\u043b\u044e\u0447\u0435\u043d\u044b: \u0443\u043a\u0440\u044b\u0442\u0438\u044f \u043d\u0435 \u0441\u043f\u0430\u0432\u043d\u044f\u0442\u0441\u044f \u0438 \u043d\u0435 \u0431\u043b\u043e\u043a\u0438\u0440\u0443\u044e\u0442 \u0441\u043d\u0430\u0440\u044f\u0434\u044b. \u041a\u043e\u0434 \u0438 assets/obstacles.png \u043e\u0441\u0442\u0430\u0432\u043b\u0435\u043d\u044b \u0434\u043b\u044f \u0431\u044b\u0441\u0442\u0440\u043e\u0433\u043e \u0432\u043e\u0437\u0432\u0440\u0430\u0442\u0430 \u043f\u043e\u0437\u0436\u0435.";
currentRelease.notes = "\u0414\u043e\u0440\u0430\u0431\u043e\u0442\u0430\u043d\u0430 \u0430\u0434\u043c\u0438\u043d-\u043f\u0430\u043d\u0435\u043b\u044c: \u0434\u043e\u0431\u0430\u0432\u043b\u0435\u043d\u044b \u0430\u0432\u0442\u043e\u043e\u0431\u043d\u043e\u0432\u043b\u0435\u043d\u0438\u0435, backup-\u044d\u043a\u0441\u043f\u043e\u0440\u0442, \u0431\u044b\u0441\u0442\u0440\u044b\u0435 \u0448\u0430\u0431\u043b\u043e\u043d\u044b \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u0439 \u0438 \u0430\u043a\u0446\u0438\u0439, \u043f\u0435\u0440\u0435\u043a\u043b\u044e\u0447\u0430\u0442\u0435\u043b\u0438 \u0430\u043a\u0442\u0438\u0432\u043d\u043e\u0441\u0442\u0438 \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u0439/\u043f\u0440\u043e\u043c\u043e\u043a\u043e\u0434\u043e\u0432, \u0441\u043f\u0438\u0441\u043e\u043a \u0438\u0433\u0440\u043e\u043a\u043e\u0432 \u0441 \u043f\u0440\u043e\u0433\u0440\u0435\u0441\u0441\u043e\u043c \u0438 \u0443\u043b\u0443\u0447\u0448\u0435\u043d\u043d\u044b\u0439 live-\u0441\u0442\u0430\u0442\u0443\u0441.";
currentRelease.notes = "\u041f\u0440\u043e\u0435\u043a\u0442 \u043f\u043e\u0434\u0433\u043e\u0442\u043e\u0432\u043b\u0435\u043d \u043a \u0437\u0430\u043f\u0443\u0441\u043a\u0443 \u0432 \u0438\u043d\u0442\u0435\u0440\u043d\u0435\u0442\u0435: \u0441\u0435\u0440\u0432\u0435\u0440 \u0443\u043c\u0435\u0435\u0442 \u0440\u0430\u0431\u043e\u0442\u0430\u0442\u044c \u043d\u0430 production-host, \u0434\u043e\u0431\u0430\u0432\u043b\u0435\u043d /api/health, Dockerfile, render.yaml, .dockerignore \u0438 \u0438\u043d\u0441\u0442\u0440\u0443\u043a\u0446\u0438\u044f DEPLOY.md.";
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

const rooms = new Map();
const roomClients = new Map();

function defaultDb() {
  return {
    meta: { version: 1, createdAt: new Date().toISOString() },
    users: {},
    sessions: {},
    announcements: [],
    promos: [],
    releases: [],
  };
}

async function loadDb() {
  try {
    const db = JSON.parse(await readFile(dbPath, "utf8"));
    db.meta ||= { version: 1, createdAt: new Date().toISOString() };
    db.users ||= {};
    db.sessions ||= {};
    db.announcements ||= [];
    db.promos ||= [];
    db.releases ||= [];
    if (ensureCurrentRelease(db)) await saveDb(db);
    return db;
  } catch {
    const db = defaultDb();
    ensureCurrentRelease(db);
    await saveDb(db);
    return db;
  }
}

function ensureCurrentRelease(db) {
  db.releases ||= [];
  if (db.releases.some((release) => release.version === currentRelease.version)) return false;
  db.releases.unshift({
    id: crypto.randomUUID(),
    version: currentRelease.version,
    notes: currentRelease.notes,
    source: currentRelease.source,
    files: currentRelease.files,
    createdAt: new Date().toISOString(),
  });
  db.releases = db.releases.slice(0, 80);
  return true;
}

function publicConfig(db) {
  const now = Date.now();
  return {
    serverTime: new Date().toISOString(),
    announcements: db.announcements.filter((item) => item.active !== false).slice(-5),
    promos: db.promos.filter((item) => item.active !== false && (!item.expiresAt || Date.parse(item.expiresAt) > now)).slice(-5),
    latestRelease: db.releases[0] || null,
  };
}

function requireAdmin(req, url) {
  const provided = req.headers["x-admin-key"] || url.searchParams.get("key") || "";
  return provided === adminKey;
}

function sanitizeText(value, max = 240) {
  return String(value || "").trim().replace(/[<>]/g, "").slice(0, max);
}

function restartServer() {
  const script = `setTimeout(() => import(${JSON.stringify(import.meta.url)}), 1200)`;
  const child = spawn(process.execPath, ["-e", script], {
    cwd: root,
    detached: true,
    stdio: "ignore",
    env: { ...process.env, RESTARTED_BY_ADMIN: "1" },
  });
  child.unref();
  setTimeout(() => process.exit(0), 350);
}

async function saveDb(db) {
  await mkdir(dataDir, { recursive: true });
  await writeFile(dbPath, JSON.stringify(db, null, 2), "utf8");
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store, max-age=0",
  });
  res.end(JSON.stringify(payload));
}

function normalizeName(value) {
  return String(value || "").trim().toLowerCase().replace(/[^a-zа-яё0-9_-]/gi, "").slice(0, 24);
}

function publicName(value) {
  return String(value || "").trim().replace(/[<>]/g, "").slice(0, 24);
}

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.pbkdf2Sync(String(password), salt, 120000, 32, "sha256").toString("hex");
  return `${salt}:${hash}`;
}

function checkPassword(password, passwordHash) {
  const [salt, stored] = String(passwordHash || "").split(":");
  if (!salt || !stored) return false;
  const hash = hashPassword(password, salt).split(":")[1];
  return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(stored));
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 2_000_000) throw new Error("Body too large");
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

function tokenFrom(req, url) {
  const auth = req.headers.authorization || "";
  if (auth.startsWith("Bearer ")) return auth.slice(7);
  return url.searchParams.get("token") || "";
}

function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    createdAt: user.createdAt,
    profile: user.profile || null,
  };
}

async function requireUser(req, url) {
  const db = await loadDb();
  const token = tokenFrom(req, url);
  const session = db.sessions[token];
  if (!session || !db.users[session.userId]) return { db, token: "", user: null };
  return { db, token, user: db.users[session.userId] };
}

function snapshotProfile(user, reason) {
  user.versions = user.versions || [];
  user.versions.unshift({
    id: crypto.randomUUID(),
    reason,
    createdAt: new Date().toISOString(),
    profile: user.profile || null,
  });
  user.versions = user.versions.slice(0, 20);
}

function makeRoom(owner, name, summary) {
  return {
    id: crypto.randomUUID().slice(0, 8),
    name: publicName(name) || `Комната ${rooms.size + 1}`,
    ownerId: owner.id,
    createdAt: new Date().toISOString(),
    status: "waiting",
    players: [{
      id: owner.id,
      username: owner.username,
      summary: summary || {},
      team: 0,
      ready: false,
    }],
    turn: 0,
    log: [],
    state: { seed: crypto.randomInt(1, 999999), actions: [] },
    match: null,
  };
}

const weaponStats = {
  bazooka: { damage: 72, radius: 52 },
  grenade: { damage: 78, radius: 64 },
  cluster: { damage: 48, radius: 38 },
  drill: { damage: 54, radius: 34 },
};

function makeMatchFighter(player, index, team) {
  const roster = player.summary?.roster || [];
  const saved = roster[index] || {};
  const level = Math.max(1, Number(saved.level || player.summary?.accountLevel || 1));
  return {
    id: `${player.id}-${index}`,
    playerId: player.id,
    username: player.username,
    name: sanitizeText(saved.name || `${player.username}-${index + 1}`, 32),
    team,
    slot: index,
    x: team === 0 ? 180 + index * 120 : 1420 - index * 120,
    y: 0,
    hp: 105 + level * 10,
    maxHp: 105 + level * 10,
    level,
    alive: true,
  };
}

function ensureMatch(room) {
  if (room.match) return room.match;
  const players = room.players.slice(0, 2);
  if (players.length < 2) return null;
  const fighters = [
    ...Array.from({ length: 3 }, (_, index) => makeMatchFighter(players[0], index, 0)),
    ...Array.from({ length: 3 }, (_, index) => makeMatchFighter(players[1], index, 1)),
  ];
  room.match = {
    id: crypto.randomUUID(),
    status: "playing",
    startedAt: new Date().toISOString(),
    round: 1,
    turn: 1,
    roundLimit: 10,
    currentPlayerId: players[0].id,
    currentTeam: 0,
    winnerTeam: null,
    winnerPlayerId: null,
    fighters,
    events: [],
  };
  room.status = "playing";
  return room.match;
}

function activeMatchFighter(match) {
  const living = match.fighters.filter((fighter) => fighter.alive && fighter.playerId === match.currentPlayerId);
  return living[(match.turn - 1) % Math.max(1, living.length)] || living[0] || null;
}

function advanceMatch(room) {
  const match = room.match;
  if (!match || match.winnerTeam !== null) return;
  const teamsAlive = [0, 1].map((team) => match.fighters.some((fighter) => fighter.team === team && fighter.alive));
  if (teamsAlive.filter(Boolean).length === 1) {
    match.winnerTeam = teamsAlive[0] ? 0 : 1;
    const winner = room.players.find((player) => player.team === match.winnerTeam);
    match.winnerPlayerId = winner?.id || null;
    match.status = "finished";
    room.status = "finished";
    return;
  }
  if (match.round >= match.roundLimit && match.currentTeam === 1) {
    const hp = [0, 1].map((team) => match.fighters.filter((fighter) => fighter.team === team && fighter.alive).reduce((sum, fighter) => sum + fighter.hp, 0));
    match.winnerTeam = hp[0] >= hp[1] ? 0 : 1;
    const winner = room.players.find((player) => player.team === match.winnerTeam);
    match.winnerPlayerId = winner?.id || null;
    match.status = "finished";
    room.status = "finished";
    return;
  }
  match.currentTeam = match.currentTeam === 0 ? 1 : 0;
  if (match.currentTeam === 0) match.round += 1;
  match.turn += 1;
  const nextPlayer = room.players.find((player) => player.team === match.currentTeam) || room.players[0];
  match.currentPlayerId = nextPlayer.id;
}

function applyMatchAction(room, user, body) {
  const match = ensureMatch(room);
  if (!match) return { error: "Нужно минимум 2 игрока для старта." };
  if (match.winnerTeam !== null) return { error: "Матч уже завершен." };
  if (match.currentPlayerId !== user.id) return { error: "Сейчас ход другого игрока." };

  const fighter = activeMatchFighter(match);
  if (!fighter) return { error: "Нет активного бойца." };

  if (body.type === "move") {
    const dir = Number(body.payload?.dir || 0);
    fighter.x = Math.max(40, Math.min(1560, fighter.x + Math.sign(dir) * 22));
    const event = { id: crypto.randomUUID(), type: "move", fighterId: fighter.id, x: fighter.x, at: Date.now() };
    match.events.push(event);
    return { event };
  }

  if (body.type === "fire") {
    const weaponKey = String(body.payload?.weapon || "bazooka");
    const weapon = weaponStats[weaponKey] || weaponStats.bazooka;
    const enemies = match.fighters.filter((item) => item.alive && item.team !== fighter.team);
    const target = enemies.sort((a, b) => Math.abs(a.x - fighter.x) - Math.abs(b.x - fighter.x))[0];
    if (!target) return { error: "Нет цели." };
    const distanceFactor = Math.max(0.35, 1 - Math.abs(target.x - fighter.x) / 1500);
    const power = Math.max(20, Math.min(100, Number(body.payload?.power || 60))) / 100;
    const critical = Math.random() < Math.min(0.35, 0.06 + fighter.level * 0.006);
    let damage = Math.round((weapon.damage + fighter.level * 3) * distanceFactor * (0.72 + power * 0.55));
    if (critical) damage = Math.round(damage * 1.75);
    target.hp = Math.max(0, target.hp - damage);
    if (target.hp <= 0) target.alive = false;
    const event = {
      id: crypto.randomUUID(),
      type: "fire",
      fighterId: fighter.id,
      targetId: target.id,
      weapon: weaponKey,
      damage,
      critical,
      targetHp: target.hp,
      at: Date.now(),
    };
    match.events.push(event);
    match.events = match.events.slice(-80);
    advanceMatch(room);
    return { event };
  }

  if (body.type === "ready" || body.type === "start") {
    const event = { id: crypto.randomUUID(), type: "ready", playerId: user.id, at: Date.now() };
    match.events.push(event);
    return { event };
  }

  return { error: "Неизвестное действие матча." };
}

function roomView(room) {
  return {
    id: room.id,
    name: room.name,
    status: room.status,
    players: room.players,
    turn: room.turn,
    createdAt: room.createdAt,
    state: room.state,
    match: room.match,
    log: room.log.slice(-20),
  };
}

function adminPlayerView(user) {
  const profile = user.profile || {};
  const stats = profile.stats || {};
  return {
    id: user.id,
    username: user.username,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt || user.createdAt,
    accountLevel: profile.accountLevel || 1,
    coins: profile.coins || 0,
    gems: profile.gems || 0,
    battles: stats.battles || 0,
    wins: stats.wins || 0,
    losses: stats.losses || 0,
    roster: Array.isArray(profile.roster) ? profile.roster.length : 0,
  };
}

function broadcast(roomId, event, payload) {
  const clients = roomClients.get(roomId) || new Set();
  const body = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of clients) res.write(body);
}

async function handleApi(req, res, url) {
  if (req.method === "GET" && url.pathname === "/api/health") {
    return sendJson(res, 200, {
      ok: true,
      status: "healthy",
      version: currentRelease.version,
      serverTime: new Date().toISOString(),
    });
  }

  if (req.method === "GET" && url.pathname === "/api/public/config") {
    const db = await loadDb();
    return sendJson(res, 200, publicConfig(db));
  }

  if (url.pathname.startsWith("/api/admin/")) {
    if (!requireAdmin(req, url)) return sendJson(res, 401, { error: "Admin key required" });
    const db = await loadDb();

    if (req.method === "GET" && url.pathname === "/api/admin/status") {
      return sendJson(res, 200, {
        ok: true,
        serverTime: new Date().toISOString(),
        users: Object.keys(db.users).length,
        sessions: Object.keys(db.sessions).length,
        players: Object.values(db.users).map(adminPlayerView).sort((a, b) => (b.accountLevel - a.accountLevel) || (b.wins - a.wins)).slice(0, 30),
        rooms: [...rooms.values()].map(roomView),
        announcements: db.announcements,
        promos: db.promos,
        releases: db.releases,
        adminUrl: "/admin.html",
      });
    }

    if (req.method === "POST" && url.pathname === "/api/admin/announcement") {
      const body = await readBody(req);
      const item = {
        id: crypto.randomUUID(),
        text: sanitizeText(body.text),
        level: sanitizeText(body.level || "info", 24),
        active: body.active !== false,
        createdAt: new Date().toISOString(),
      };
      if (!item.text) return sendJson(res, 400, { error: "Message text required" });
      db.announcements.unshift(item);
      db.announcements = db.announcements.slice(0, 30);
      await saveDb(db);
      return sendJson(res, 201, { announcement: item, config: publicConfig(db) });
    }

    if (req.method === "POST" && url.pathname === "/api/admin/promo") {
      const body = await readBody(req);
      const item = {
        id: crypto.randomUUID(),
        code: sanitizeText(body.code || crypto.randomBytes(3).toString("hex").toUpperCase(), 24).toUpperCase(),
        title: sanitizeText(body.title || "Акция", 80),
        reward: sanitizeText(body.reward || "coins:100", 80),
        active: body.active !== false,
        expiresAt: sanitizeText(body.expiresAt || "", 40),
        createdAt: new Date().toISOString(),
      };
      db.promos.unshift(item);
      db.promos = db.promos.slice(0, 50);
      await saveDb(db);
      return sendJson(res, 201, { promo: item, config: publicConfig(db) });
    }

    if (req.method === "POST" && url.pathname === "/api/admin/release") {
      const body = await readBody(req);
      const item = {
        id: crypto.randomUUID(),
        version: sanitizeText(body.version || `build-${Date.now()}`, 40),
        notes: sanitizeText(body.notes || "Game update", 280),
        source: "admin",
        createdAt: new Date().toISOString(),
      };
      db.releases.unshift(item);
      db.releases = db.releases.slice(0, 40);
      await saveDb(db);
      return sendJson(res, 201, { release: item });
    }

    if (req.method === "POST" && url.pathname === "/api/admin/toggle") {
      const body = await readBody(req);
      const list = body.type === "promo" ? db.promos : db.announcements;
      const item = list.find((entry) => entry.id === body.id);
      if (!item) return sendJson(res, 404, { error: "Item not found" });
      item.active = body.active !== false;
      await saveDb(db);
      return sendJson(res, 200, { item, config: publicConfig(db) });
    }

    if (req.method === "POST" && url.pathname === "/api/admin/restart") {
      sendJson(res, 202, { ok: true, message: "Server restart scheduled" });
      restartServer();
      return;
    }

    return sendJson(res, 404, { error: "Admin API route not found" });
  }

  if (req.method === "POST" && url.pathname === "/api/auth/register") {
    const body = await readBody(req);
    const username = publicName(body.username);
    const key = normalizeName(username);
    const password = String(body.password || "");
    if (key.length < 3 || password.length < 4) return sendJson(res, 400, { error: "Имя от 3 символов, пароль от 4 символов." });
    const db = await loadDb();
    if (db.users[key]) return sendJson(res, 409, { error: "Такой игрок уже существует." });
    const user = {
      id: key,
      username,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
      profile: body.profile || null,
      versions: [],
    };
    db.users[key] = user;
    const token = crypto.randomBytes(32).toString("hex");
    db.sessions[token] = { userId: key, createdAt: new Date().toISOString() };
    await saveDb(db);
    return sendJson(res, 201, { token, user: publicUser(user) });
  }

  if (req.method === "POST" && url.pathname === "/api/auth/login") {
    const body = await readBody(req);
    const db = await loadDb();
    const user = db.users[normalizeName(body.username)];
    if (!user || !checkPassword(body.password, user.passwordHash)) return sendJson(res, 401, { error: "Неверный логин или пароль." });
    const token = crypto.randomBytes(32).toString("hex");
    db.sessions[token] = { userId: user.id, createdAt: new Date().toISOString() };
    await saveDb(db);
    return sendJson(res, 200, { token, user: publicUser(user) });
  }

  if (req.method === "GET" && url.pathname === "/api/me") {
    const { user } = await requireUser(req, url);
    if (!user) return sendJson(res, 401, { error: "Нужно войти в аккаунт." });
    return sendJson(res, 200, { user: publicUser(user) });
  }

  if (req.method === "POST" && url.pathname === "/api/profile/save") {
    const { db, user } = await requireUser(req, url);
    if (!user) return sendJson(res, 401, { error: "Нужно войти в аккаунт." });
    const body = await readBody(req);
    snapshotProfile(user, body.reason || "auto-save");
    user.profile = body.profile || null;
    user.updatedAt = new Date().toISOString();
    await saveDb(db);
    return sendJson(res, 200, { user: publicUser(user), versions: user.versions.map(({ profile, ...item }) => item) });
  }

  if (req.method === "GET" && url.pathname === "/api/profile/versions") {
    const { user } = await requireUser(req, url);
    if (!user) return sendJson(res, 401, { error: "Нужно войти в аккаунт." });
    return sendJson(res, 200, { versions: (user.versions || []).map(({ profile, ...item }) => item) });
  }

  if (req.method === "POST" && url.pathname === "/api/profile/rollback") {
    const { db, user } = await requireUser(req, url);
    if (!user) return sendJson(res, 401, { error: "Нужно войти в аккаунт." });
    const body = await readBody(req);
    const version = (user.versions || []).find((item) => item.id === body.versionId);
    if (!version) return sendJson(res, 404, { error: "Версия не найдена." });
    snapshotProfile(user, "before-rollback");
    user.profile = version.profile;
    user.updatedAt = new Date().toISOString();
    await saveDb(db);
    return sendJson(res, 200, { user: publicUser(user) });
  }

  if (req.method === "GET" && url.pathname === "/api/rooms") {
    return sendJson(res, 200, { rooms: [...rooms.values()].map(roomView) });
  }

  if (req.method === "POST" && url.pathname === "/api/rooms") {
    const { user } = await requireUser(req, url);
    if (!user) return sendJson(res, 401, { error: "Нужно войти в аккаунт." });
    const body = await readBody(req);
    const room = makeRoom(user, body.name, body.summary);
    rooms.set(room.id, room);
    broadcast(room.id, "room", roomView(room));
    return sendJson(res, 201, { room: roomView(room) });
  }

  const roomMatch = url.pathname.match(/^\/api\/rooms\/([^/]+)\/(join|action|events)$/);
  if (roomMatch) {
    const room = rooms.get(roomMatch[1]);
    if (!room) return sendJson(res, 404, { error: "Комната не найдена." });
    const action = roomMatch[2];

    if (action === "events" && req.method === "GET") {
      const { user } = await requireUser(req, url);
      if (!user) return sendJson(res, 401, { error: "Нужно войти в аккаунт." });
      res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-store, max-age=0",
        Connection: "keep-alive",
      });
      res.write(`event: room\ndata: ${JSON.stringify(roomView(room))}\n\n`);
      const clients = roomClients.get(room.id) || new Set();
      clients.add(res);
      roomClients.set(room.id, clients);
      req.on("close", () => clients.delete(res));
      return;
    }

    const { user } = await requireUser(req, url);
    if (!user) return sendJson(res, 401, { error: "Нужно войти в аккаунт." });

    if (action === "join" && req.method === "POST") {
      const body = await readBody(req);
      if (!room.players.some((player) => player.id === user.id)) {
        room.players.push({
          id: user.id,
          username: user.username,
          summary: body.summary || {},
          team: room.players.length % 2,
          ready: false,
        });
      }
      if (room.players.length >= 2) room.status = "ready";
      if (room.players.length >= 2 && room.players.every((player) => player.ready)) ensureMatch(room);
      broadcast(room.id, "room", roomView(room));
      return sendJson(res, 200, { room: roomView(room) });
    }

    if (action === "action" && req.method === "POST") {
      const body = await readBody(req);
      const player = room.players.find((item) => item.id === user.id);
      if (!player) return sendJson(res, 403, { error: "Игрок не в комнате." });
      if (body.type === "ready" || body.type === "start") {
        player.ready = true;
        if (room.players.length >= 2 && room.players.every((item) => item.ready)) ensureMatch(room);
      }
      const matchResult = (body.type === "ready" || body.type === "start")
        ? { event: { id: crypto.randomUUID(), type: "ready", playerId: user.id, at: Date.now() } }
        : applyMatchAction(room, user, body);
      if (matchResult.error) return sendJson(res, 409, { error: matchResult.error, room: roomView(room) });
      const entry = {
        id: crypto.randomUUID(),
        at: Date.now(),
        playerId: user.id,
        username: user.username,
        type: String(body.type || "move").slice(0, 32),
        payload: body.payload || {},
        matchEvent: matchResult.event || null,
      };
      room.turn += 1;
      room.state.actions.push(entry);
      room.log.push(entry);
      room.log = room.log.slice(-80);
      room.status = "playing";
      broadcast(room.id, "action", entry);
      if (matchResult.event) broadcast(room.id, "match", { match: room.match, event: matchResult.event });
      broadcast(room.id, "room", roomView(room));
      return sendJson(res, 200, { room: roomView(room), action: entry });
    }
  }

  return sendJson(res, 404, { error: "API route not found" });
}

async function handleStatic(req, res, url) {
  const route = url.pathname === "/" ? "/index.html" : url.pathname;
  const file = path.resolve(path.join(root, decodeURIComponent(route)));

  if (file !== root && !file.startsWith(`${root}${path.sep}`)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  try {
    const content = await readFile(file);
    res.writeHead(200, {
      "Content-Type": types[path.extname(file)] || "application/octet-stream",
      "Cache-Control": "no-store, max-age=0",
    });
    res.end(content);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "127.0.0.1"}`);
  try {
    if (url.pathname.startsWith("/api/")) return await handleApi(req, res, url);
    return await handleStatic(req, res, url);
  } catch (error) {
    return sendJson(res, 500, { error: error.message || "Server error" });
  }
});

server.listen(port, host, () => {
  if (!process.env.QUIET) console.log(`Game running at http://${host}:${port}`);
});
