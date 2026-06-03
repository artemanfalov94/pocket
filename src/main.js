const bootStatus = document.querySelector("#boot-status");
if (bootStatus) bootStatus.textContent = "JS подключен...";
window.addEventListener("error", (event) => {
  if (bootStatus) bootStatus.textContent = `Ошибка запуска: ${event.message}`;
});
window.addEventListener("unhandledrejection", (event) => {
  if (bootStatus) bootStatus.textContent = `Ошибка запуска: ${event.reason?.message || event.reason}`;
});

const { CANVAS, Scale, Math: PMath } = Phaser;

const SAVE_KEY = "pocket-artillery-phaser-v1";
const AUTH_KEY = "pocket-artillery-auth-v1";
const W = 1600;
const H = 900;
const MAX_LEVEL = 100;
const MAX_ENHANCE = 15;
const MAX_ROSTER = 6;
const TEAMS = [
  { name: "Алые", main: 0xff5d5d, light: 0xffc2c2, dark: 0x8f2e36 },
  { name: "Синие", main: 0x5db5ff, light: 0xc4e6ff, dark: 0x275a91 },
];
const CLASSES = [
  { role: "Штурм", hat: "helmet", hp: 110, damage: 9, radius: 0 },
  { role: "Медик", hat: "cap", hp: 128, damage: 0, radius: 0 },
  { role: "Сапер", hat: "visor", hp: 108, damage: 0, radius: 10 },
];
const WEAPONS = {
  bazooka: { icon: "B", name: "Базука", speed: 19, gravity: 0.19, wind: 1, radius: 52, damage: 72, color: 0x17191f, trail: 0xffd166, count: 1 },
  grenade: { icon: "G", name: "Граната", speed: 15, gravity: 0.26, wind: 0.62, radius: 64, damage: 78, color: 0x44524a, trail: 0xa7f3d0, count: 1, fuse: 104 },
  cluster: { icon: "K", name: "Кассета", speed: 17, gravity: 0.2, wind: 0.9, radius: 38, damage: 48, color: 0x684c9b, trail: 0xd9c6ff, count: 5, fuse: 64 },
  drill: { icon: "D", name: "Бур", speed: 20, gravity: 0.12, wind: 0.35, radius: 34, damage: 54, color: 0xc8d0d8, trail: 0x90cdf4, count: 1, drill: true },
};
const ABILITIES = [
  { id: "focus", icon: "F", name: "Фокус", level: 2, desc: "Следующий выстрел сильнее" },
  { id: "heal", icon: "+", name: "Аптечка", level: 3, desc: "+45 здоровья" },
  { id: "shield", icon: "S", name: "Щит", level: 4, desc: "Снижает следующий урон" },
  { id: "airstrike", icon: "A", name: "Авиаудар", level: 5, desc: "Удар с неба" },
];
const MISSION_TYPES = [
  { key: "damage", verb: "Нанеси", unit: "урона в боях", base: 720, step: 90 },
  { key: "win", verb: "Выиграй", unit: "матча", base: 3, step: 1 },
  { key: "pickup", verb: "Собери", unit: "тактических усилений", base: 8, step: 2 },
  { key: "crit", verb: "Проведи", unit: "критических попаданий", base: 5, step: 1 },
  { key: "kill", verb: "Уничтожь", unit: "боевых единиц", base: 6, step: 2 },
];
const MISSIONS = Array.from({ length: 1000 }, (_, index) => {
  const type = MISSION_TYPES[index % MISSION_TYPES.length];
  const tier = Math.floor(index / MISSION_TYPES.length) + 1;
  const scale = type.key === "damage" ? 1.85 : type.key === "win" ? 0.72 : 0.95;
  const target = type.base + type.step * Math.floor(tier * scale);
  return {
    id: `${type.key}-${tier}`,
    metric: type.key,
    title: `${type.verb} ${target} ${type.unit}`,
    target,
    coins: 80 + tier * 8 + (type.key === "win" ? 80 : 0),
    gems: tier % 10 === 0 ? 2 : tier % 4 === 0 ? 1 : 0,
    axp: 45 + tier * 5,
  };
});
const SHOP = [
  { id: "grenade", type: "weapon", title: "Граната", cost: 120, currency: "coins" },
  { id: "cluster", type: "weapon", title: "Кассета", cost: 220, currency: "coins" },
  { id: "drill", type: "weapon", title: "Бур", cost: 260, currency: "coins" },
  { id: "damage", type: "boost", title: "Боевой модуль", cost: 3, currency: "gems" },
  { id: "armor", type: "boost", title: "Бронепластины", cost: 3, currency: "gems" },
];
const PICKUPS = [
  { id: "damage", icon: "P", name: "Урон", color: 0xff8f3d, duration: 3 },
  { id: "heal", icon: "+", name: "Лечение", color: 0x68d391, duration: 0 },
  { id: "shield", icon: "S", name: "Щит", color: 0x90cdf4, duration: 2 },
  { id: "speed", icon: "V", name: "Скорость", color: 0xd9c6ff, duration: 3 },
  { id: "coins", icon: "C", name: "Монеты", color: 0xffd166, duration: 0 },
  { id: "mystery", icon: "?", name: "Мистический ящик", color: 0xb68cff, duration: 0, rare: true },
];
const BATTLE_EVENTS = [
  { id: "meteor", name: "Метеоритный удар", color: 0xff8f3d },
  { id: "supply", name: "Сброс припасов", color: 0x68d391 },
  { id: "storm", name: "Штормовой ветер", color: 0x90cdf4 },
];
const CHARACTER_CROPS = {
  rocket: { x: 28, y: 82, w: 230, h: 255 },
  grenadier: { x: 300, y: 95, w: 220, h: 240 },
  shotgun: { x: 560, y: 78, w: 250, h: 250 },
  dynamite: { x: 826, y: 76, w: 235, h: 250 },
  commando: { x: 1080, y: 88, w: 230, h: 238 },
  medic: { x: 1320, y: 92, w: 190, h: 240 },
  purple: { x: 18, y: 446, w: 225, h: 230 },
  hammer: { x: 260, y: 426, w: 245, h: 250 },
  knife: { x: 515, y: 455, w: 220, h: 225 },
  redbomb: { x: 760, y: 430, w: 220, h: 245 },
  pirate: { x: 985, y: 430, w: 265, h: 260 },
  minigun: { x: 1280, y: 448, w: 235, h: 235 },
  tank: { x: 285, y: 725, w: 225, h: 205 },
  spider: { x: 555, y: 730, w: 215, h: 190 },
  helicopter: { x: 790, y: 730, w: 235, h: 190 },
  mole: { x: 1080, y: 760, w: 195, h: 170 },
  turret: { x: 1290, y: 750, w: 225, h: 180 },
};
const OBSTACLE_CROPS = {
  sandbags_low: { x: 0, y: 45, w: 305, h: 150 },
  crates_sand: { x: 350, y: 60, w: 300, h: 150 },
  tent: { x: 650, y: 35, w: 345, h: 180 },
  sandbags_high: { x: 1180, y: 55, w: 300, h: 155 },
  x_barricade: { x: 0, y: 350, w: 220, h: 130 },
  crate_wall: { x: 250, y: 320, w: 300, h: 160 },
  barrel_stack: { x: 780, y: 330, w: 285, h: 165 },
  wire_fence: { x: 1080, y: 350, w: 330, h: 120 },
  cave_cache: { x: 0, y: 570, w: 285, h: 160 },
  barrel_line: { x: 560, y: 560, w: 315, h: 160 },
  barbed_wire: { x: 930, y: 565, w: 340, h: 135 },
  ladder_cache: { x: 1185, y: 585, w: 285, h: 230 },
  rock_wire: { x: 220, y: 805, w: 330, h: 145 },
  long_wire: { x: 610, y: 790, w: 360, h: 120 },
};
const OBSTACLE_KEYS = Object.keys(OBSTACLE_CROPS);
const ROSTER_ART = ["rocket", "grenadier", "shotgun", "dynamite", "commando", "medic"];
const BOT_ART = ["purple", "redbomb", "pirate", "minigun", "hammer", "knife"];
const RECRUIT_POOL = [
  { name: "Ника", role: "Подрывник", art: "dynamite", maxHp: 118, damageBonus: 7, radiusBonus: 6, critChance: 0.09 },
  { name: "Глеб", role: "Коммандо", art: "commando", maxHp: 122, damageBonus: 10, radiusBonus: 0, critChance: 0.11 },
  { name: "Соня", role: "Доктор", art: "medic", maxHp: 136, damageBonus: 2, radiusBonus: 0, critChance: 0.07 },
];
const SUPPORT_UNITS = [
  { team: 0, x: 72, id: "rtank", name: "Бастион", role: "Танк", art: "tank", kind: "tank", level: 1, maxHp: 210, damageBonus: 12, radiusBonus: 7 },
  { team: 0, x: 430, id: "rheli", name: "Стриж", role: "Вертолет", art: "helicopter", kind: "helicopter", level: 1, maxHp: 165, damageBonus: 16, radiusBonus: 2 },
  { team: 1, x: 590, id: "bspider", name: "Скараб", role: "Паук", art: "spider", kind: "spider", level: 1, maxHp: 155, damageBonus: 9, radiusBonus: 4 },
  { team: 1, x: 930, id: "bturret", name: "Редут", role: "Турель", art: "turret", kind: "turret", level: 1, maxHp: 190, damageBonus: 14, radiusBonus: 8 },
];
const UNIT_TYPES = {
  worm: { height: 18, scale: 0.28, move: 9, muzzle: 24 },
  tank: { height: 25, scale: 0.28, move: 6, muzzle: 34 },
  spider: { height: 22, scale: 0.3, move: 11, muzzle: 26 },
  helicopter: { height: 110, scale: 0.3, move: 13, muzzle: 34, flying: true },
  turret: { height: 38, scale: 0.27, move: 0, muzzle: 36, stationary: true },
};
const GAME_MODES = [
  { id: "classic", name: "Классика", desc: "Обычный бой", reward: 1, rounds: 0, pickups: 1 },
  { id: "blitz", name: "Блиц", desc: "Меньше раундов, больше урон", reward: 0.8, rounds: -2, damage: 1.15, pickups: 1 },
  { id: "survival", name: "Выживание", desc: "Больше врагов и наград", reward: 1.35, rounds: 2, enemyBonus: 1, pickups: 1 },
  { id: "chaos", name: "Хаос", desc: "Чаще усиления", reward: 1.15, rounds: 1, pickups: 2 },
];
const MAPS = [
  { id: "meadow", name: "Зеленые холмы", skyTop: 0x11223b, skyBottom: 0x31566b, ground: 0x4e9c45, dirt: 0x6a432c, accent: 0xffd166, amp: 1, clouds: 8 },
  { id: "desert", name: "Песчаная база", skyTop: 0x23304a, skyBottom: 0xb7834a, ground: 0xc99a45, dirt: 0x8a5a2b, accent: 0xffb454, amp: 0.75, clouds: 4 },
  { id: "snow", name: "Северный фронт", skyTop: 0x17243a, skyBottom: 0x6f91a8, ground: 0xd8eef5, dirt: 0x667784, accent: 0xaeeaff, amp: 0.85, clouds: 10, background: "map-northern-front" },
  { id: "volcano", name: "Вулкан", skyTop: 0x1a1015, skyBottom: 0x5b241b, ground: 0x4d3b30, dirt: 0x271816, accent: 0xff5d3d, amp: 1.15, clouds: 5 },
  { id: "city", name: "Разрушенный город", skyTop: 0x111827, skyBottom: 0x374151, ground: 0x59616d, dirt: 0x30343b, accent: 0xffd166, amp: 0.65, clouds: 3 },
  { id: "jungle", name: "Джунгли", skyTop: 0x0e251b, skyBottom: 0x2f6b4f, ground: 0x2f8c45, dirt: 0x513a22, accent: 0xa7f3d0, amp: 1.2, clouds: 9 },
  { id: "moon", name: "Лунная станция", skyTop: 0x05070d, skyBottom: 0x172033, ground: 0x8a8f98, dirt: 0x4b5563, accent: 0x90cdf4, amp: 0.55, clouds: 0, gravity: 0.78 },
  { id: "islands", name: "Летающие острова", skyTop: 0x102038, skyBottom: 0x2c7a7b, ground: 0x3ca35c, dirt: 0x6b4f2a, accent: 0x70d6ff, amp: 1.35, clouds: 12 },
  { id: "factory", name: "Завод", skyTop: 0x16161c, skyBottom: 0x3c4048, ground: 0x7a5734, dirt: 0x2d2620, accent: 0xff8f3d, amp: 0.9, clouds: 6 },
  { id: "crystal", name: "Кристальные пещеры", skyTop: 0x111827, skyBottom: 0x312e81, ground: 0x5b8f96, dirt: 0x243447, accent: 0xd9c6ff, amp: 1.05, clouds: 2 },
];
const ITEM_CATALOG = [
  { id: "upgrade_kit", type: "material", name: "Upgrade Kit", icon: "assets/items/upgrade_kit.png", cost: 140, stack: true, bonus: "Нужен для заточки" },
  { id: "weapon_railgun", type: "weapon", name: "Рельсотрон", icon: "assets/items/weapon_railgun.png", cost: 420, power: 18, powerPer: 5, critPer: 0.006, radiusPer: 0.8, bonus: "Урон, крит, радиус" },
  { id: "weapon_mortar", type: "weapon", name: "Мортира", icon: "assets/items/weapon_mortar.png", cost: 350, power: 14, powerPer: 4, critPer: 0.004, radiusPer: 1.5, bonus: "Урон и радиус" },
  { id: "weapon_laser", type: "weapon", name: "Лазер", icon: "assets/items/weapon_laser.png", cost: 520, power: 22, powerPer: 6, critPer: 0.01, radiusPer: 0.4, bonus: "Урон и крит" },
  { id: "weapon_fire", type: "weapon", name: "Огнемет", icon: "assets/items/weapon_fire.png", cost: 300, power: 12, powerPer: 4, critPer: 0.005, radiusPer: 1.1, bonus: "Урон и зона" },
  { id: "armor_kevlar", type: "armor", name: "Кевлар", icon: "assets/items/armor_kevlar.png", cost: 260, hp: 18, hpPer: 9, shieldPer: 0.003, bonus: "HP и защита" },
  { id: "armor_titan", type: "armor", name: "Титан", icon: "assets/items/armor_titan.png", cost: 460, hp: 30, hpPer: 12, shieldPer: 0.004, bonus: "Много HP" },
  { id: "armor_energy", type: "armor", name: "Энергощит", icon: "assets/items/armor_energy.png", cost: 540, hp: 24, hpPer: 10, shieldPer: 0.007, bonus: "HP и щит" },
  { id: "armor_stealth", type: "armor", name: "Стелс-броня", icon: "assets/items/armor_stealth.png", cost: 300, hp: 16, hpPer: 8, shieldPer: 0.006, critResistPer: 0.004, bonus: "HP и анти-крит" },
  { id: "artifact_lucky", type: "artifact", name: "Талисман удачи", icon: "assets/items/artifact_lucky.png", cost: 4, currency: "gems", luck: 0.08, bonus: "Шанс добычи" },
  { id: "artifact_core", type: "artifact", name: "Ядро силы", icon: "assets/items/artifact_core.png", cost: 5, currency: "gems", power: 14, crit: 0.02, bonus: "Урон" },
  { id: "artifact_orb", type: "artifact", name: "Сфера ветра", icon: "assets/items/artifact_orb.png", cost: 5, currency: "gems", radius: 8, crit: 0.01, bonus: "Контроль" },
  { id: "artifact_crown", type: "artifact", name: "Корона чемпиона", icon: "assets/items/artifact_crown.png", cost: 5, currency: "gems", hp: 24, luck: 0.04, bonus: "Награды" },
];

function xpNeed(level) {
  if (level >= MAX_LEVEL) return Infinity;
  return 70 + level * 45;
}

function textureOrFallback(scene, key, fallback) {
  return scene.textures.exists(key) ? key : fallback;
}

function accountXpNeed(level) {
  if (level >= MAX_LEVEL) return Infinity;
  return 180 + level * 90;
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

const GameState = {
  data: loadState(),
  save() {
    localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
    window.PocketOnline?.queueProfileSave?.();
  },
  addAccountXp(amount) {
    if (this.data.accountLevel >= MAX_LEVEL) {
      this.data.accountLevel = MAX_LEVEL;
      this.data.accountXp = 0;
      this.save();
      return;
    }
    this.data.accountXp += amount;
    while (this.data.accountLevel < MAX_LEVEL && this.data.accountXp >= accountXpNeed(this.data.accountLevel)) {
      this.data.accountXp -= accountXpNeed(this.data.accountLevel);
      this.data.accountLevel++;
      this.data.gems++;
    }
    if (this.data.accountLevel >= MAX_LEVEL) this.data.accountXp = 0;
    this.save();
  },
  addMission(metric, amount) {
    for (const mission of MISSIONS) {
      if (mission.metric !== metric) continue;
      const state = this.data.missions[mission.id] || { progress: 0, claimed: false };
      if (state.claimed) continue;
      state.progress = Math.min(mission.target, state.progress + amount);
      this.data.missions[mission.id] = state;
    }
    this.save();
  },
  addFighterXp(fighterId, amount) {
    const fighter = this.data.roster.find((item) => item.id === fighterId);
    if (!fighter) return;
    normalizeFighterBuild(fighter);
    if (fighter.level >= MAX_LEVEL) {
      fighter.level = MAX_LEVEL;
      fighter.xp = 0;
      this.save();
      return;
    }
    fighter.xp += amount;
    while (fighter.level < MAX_LEVEL && fighter.xp >= xpNeed(fighter.level)) {
      fighter.xp -= xpNeed(fighter.level);
      fighter.level++;
      fighter.skillPoints++;
      fighter.statPoints++;
    }
    if (fighter.level >= MAX_LEVEL) fighter.xp = 0;
    this.save();
  },
  addItem(itemId, amount = 1) {
    const item = itemById(itemId);
    const current = normalizeInventoryEntry(itemId, this.data.inventory[itemId]);
    if (item?.stack) {
      current.count += amount;
    } else {
      for (let i = 0; i < amount; i++) current.copies.push(createItemCopy(itemId));
      current.count = current.copies.length;
    }
    this.data.inventory[itemId] = current;
    this.save();
    return current;
  },
  itemLevel(itemId) {
    return this.data.inventory[itemId]?.level || 0;
  },
  equipItem(fighterId, slot, uid) {
    const fighter = this.data.roster.find((item) => item.id === fighterId);
    if (!fighter || !["weapon", "armor", "artifact"].includes(slot)) return false;
    fighter.equipment = normalizeEquipment(fighter.equipment);
    if (!uid) {
      fighter.equipment[slot] = null;
      this.save();
      return true;
    }
    const copy = inventoryCopyByUid(uid);
    if (!copy?.item || copy.item.type !== slot) return false;
    if (isCopyEquipped(uid, fighterId, slot)) return false;
    fighter.equipment[slot] = uid;
    this.save();
    return true;
  },
  unequipItem(fighterId, slot) {
    return this.equipItem(fighterId, slot, null);
  },
  buyRecruit() {
    if (this.data.roster.length >= MAX_ROSTER) return false;
    const cost = recruitCost();
    if (this.data.coins < cost) return false;
    this.data.coins -= cost;
    this.data.rosterLimit = Math.max(this.data.rosterLimit || 3, this.data.roster.length + 1);
    const template = RECRUIT_POOL[this.data.roster.length - 3] || RECRUIT_POOL[RECRUIT_POOL.length - 1];
    this.data.roster.push({
      id: `r${Date.now().toString(36)}${this.data.roster.length}`,
      name: template.name,
      role: template.role,
      art: template.art,
      hat: "helmet",
      level: 1,
      xp: 0,
      skill: 0,
      maxHp: template.maxHp,
      damageBonus: template.damageBonus,
      radiusBonus: template.radiusBonus,
      critChance: template.critChance,
      armor: 0,
      statPoints: 0,
      skillPoints: 0,
      skills: {},
      equipment: normalizeEquipment(),
    });
    this.data.settings.fighters = Math.min(this.data.roster.length, Math.max(this.data.settings.fighters || 3, this.data.roster.length));
    this.save();
    return true;
  },
  spendStat(fighterId, stat) {
    const fighter = this.data.roster.find((item) => item.id === fighterId);
    if (!fighter) return false;
    normalizeFighterBuild(fighter);
    if (fighter.statPoints <= 0) return false;
    fighter.statPoints--;
    if (stat === "health") fighter.maxHp += 15;
    if (stat === "strength") fighter.damageBonus += 5;
    if (stat === "armor") fighter.armor += 3;
    this.save();
    return true;
  },
  spendSkill(fighterId, abilityId) {
    const fighter = this.data.roster.find((item) => item.id === fighterId);
    const ability = ABILITIES.find((item) => item.id === abilityId);
    if (!fighter || !ability) return false;
    normalizeFighterBuild(fighter);
    if (fighter.level < ability.level || fighter.skillPoints <= 0 || (fighter.skills[abilityId] || 0) >= 5) return false;
    fighter.skillPoints--;
    fighter.skills[abilityId] = (fighter.skills[abilityId] || 0) + 1;
    this.save();
    return true;
  },
};

const Online = {
  token: localStorage.getItem(AUTH_KEY) || "",
  user: null,
  rooms: [],
  versions: [],
  currentRoom: null,
  publicConfig: null,
  events: null,
  status: "Оффлайн",
  saving: false,
  saveTimer: null,
  async api(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (this.token) headers.Authorization = `Bearer ${this.token}`;
    if (options.body && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
    const response = await fetch(path, { ...options, headers });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Ошибка сервера");
    return data;
  },
  profileSummary() {
    return {
      accountLevel: GameState.data.accountLevel,
      wins: GameState.data.stats.wins,
      roster: GameState.data.roster.map((fighter) => ({ name: fighter.name, level: fighter.level })),
    };
  },
  applyProfile(profile) {
    if (!profile) return;
    GameState.data = { ...loadState(), ...profile };
    localStorage.setItem(SAVE_KEY, JSON.stringify(GameState.data));
  },
  async register(username, password) {
    const data = await this.api("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ username, password, profile: GameState.data }),
    });
    this.setSession(data);
    this.status = "Аккаунт создан";
    return data;
  },
  async login(username, password) {
    const data = await this.api("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
    this.setSession(data);
    if (data.user?.profile) this.applyProfile(data.user.profile);
    this.status = "В сети";
    return data;
  },
  setSession(data) {
    this.token = data.token;
    this.user = data.user;
    localStorage.setItem(AUTH_KEY, this.token);
  },
  logout() {
    this.token = "";
    this.user = null;
    this.currentRoom = null;
    this.closeEvents();
    localStorage.removeItem(AUTH_KEY);
    this.status = "Оффлайн";
  },
  async restore() {
    if (!this.token) return;
    try {
      const data = await this.api("/api/me");
      this.user = data.user;
      if (data.user?.profile) this.applyProfile(data.user.profile);
      this.status = "В сети";
    } catch {
      this.logout();
    }
  },
  async loadPublicConfig() {
    const response = await fetch("/api/public/config");
    this.publicConfig = await response.json();
    return this.publicConfig;
  },
  queueProfileSave() {
    if (!this.token || this.saving) return;
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.saveProfile("auto-save").catch(() => {}), 900);
  },
  async saveProfile(reason = "manual-save") {
    if (!this.token) throw new Error("Сначала войди в аккаунт");
    this.saving = true;
    try {
      const data = await this.api("/api/profile/save", {
        method: "POST",
        body: JSON.stringify({ profile: GameState.data, reason }),
      });
      this.user = data.user;
      this.versions = data.versions || [];
      this.status = "Сохранено на сервере";
      return data;
    } finally {
      this.saving = false;
    }
  },
  async loadVersions() {
    if (!this.token) return [];
    const data = await this.api("/api/profile/versions");
    this.versions = data.versions || [];
    return this.versions;
  },
  async rollback(versionId) {
    const data = await this.api("/api/profile/rollback", {
      method: "POST",
      body: JSON.stringify({ versionId }),
    });
    this.user = data.user;
    this.applyProfile(data.user.profile);
    this.status = "Откат выполнен";
    return data;
  },
  async loadRooms() {
    const data = await this.api("/api/rooms");
    this.rooms = data.rooms || [];
    return this.rooms;
  },
  async createRoom(name = "Бой по сети") {
    const data = await this.api("/api/rooms", {
      method: "POST",
      body: JSON.stringify({ name, summary: this.profileSummary() }),
    });
    this.currentRoom = data.room;
    this.connectRoom(data.room.id);
    return data.room;
  },
  async joinRoom(roomId) {
    const data = await this.api(`/api/rooms/${roomId}/join`, {
      method: "POST",
      body: JSON.stringify({ summary: this.profileSummary() }),
    });
    this.currentRoom = data.room;
    this.connectRoom(roomId);
    return data.room;
  },
  connectRoom(roomId) {
    if (!this.token || !window.EventSource) return;
    this.closeEvents();
    this.events = new EventSource(`/api/rooms/${roomId}/events?token=${encodeURIComponent(this.token)}`);
    this.events.addEventListener("room", (event) => {
      this.currentRoom = JSON.parse(event.data);
    });
    this.events.addEventListener("action", (event) => {
      const entry = JSON.parse(event.data);
      if (this.currentRoom) {
        this.currentRoom.log = [...(this.currentRoom.log || []), entry].slice(-20);
      }
    });
    this.events.addEventListener("match", (event) => {
      const data = JSON.parse(event.data);
      if (this.currentRoom) this.currentRoom.match = data.match;
      window.dispatchEvent(new CustomEvent("pocket-match", { detail: data }));
    });
    this.status = `Комната ${roomId}`;
  },
  closeEvents() {
    this.events?.close?.();
    this.events = null;
  },
  async sendAction(type, payload = {}) {
    if (!this.currentRoom?.id || !this.token) return;
    const data = await this.api(`/api/rooms/${this.currentRoom.id}/action`, {
      method: "POST",
      body: JSON.stringify({ type, payload }),
    }).catch((error) => {
      this.status = error.message;
      return null;
    });
    if (data?.room) this.currentRoom = data.room;
    if (data?.room?.match) window.dispatchEvent(new CustomEvent("pocket-match", { detail: { match: data.room.match, event: data.action?.matchEvent } }));
    return data;
  },
};
window.PocketOnline = Online;
Online.restore().catch(() => {});
Online.loadPublicConfig().catch(() => {});

function normalizeEquipment(equipment = {}) {
  return {
    weapon: equipment.weapon || null,
    armor: equipment.armor || null,
    artifact: equipment.artifact || null,
  };
}

function normalizeFighterBuild(fighter) {
  fighter.armor = fighter.armor || 0;
  fighter.skills = { ...(fighter.skills || {}) };
  fighter.statPoints = fighter.statPoints ?? 0;
  fighter.skillPoints = fighter.skillPoints ?? Math.max(0, fighter.skill || 0);
  return fighter;
}

function itemById(itemId) {
  return ITEM_CATALOG.find((item) => item.id === itemId) || null;
}

function createItemCopy(itemId, enhance = 0) {
  return {
    uid: `${itemId}-${Date.now().toString(36)}-${PMath.Between(1000, 9999).toString(36)}`,
    itemId,
    level: 1,
    enhance: Math.min(MAX_ENHANCE, enhance || 0),
    milestone: { 5: false, 10: false, 15: false },
  };
}

function normalizeInventoryEntry(itemId, entry = {}) {
  const item = itemById(itemId);
  if (item?.stack) {
    return { count: Math.max(0, entry.count || 0), level: entry.level || 1, enhance: entry.enhance || 0 };
  }
  const count = Math.max(0, entry.count || entry.copies?.length || 0);
  let copies = Array.isArray(entry.copies) ? entry.copies : [];
  if (!copies.length && count) {
    copies = Array.from({ length: count }, (_, index) => createItemCopy(itemId, index === 0 ? entry.enhance || 0 : 0));
  }
  copies = copies.map((copy, index) => ({
    ...copy,
    uid: copy.uid || `${itemId}-legacy-${index}-${PMath.Between(1000, 9999).toString(36)}`,
    itemId,
    level: copy.level || 1,
    enhance: Math.min(MAX_ENHANCE, copy.enhance || 0),
    milestone: { 5: false, 10: false, 15: false, ...(copy.milestone || {}) },
  }));
  return { count: copies.length, copies };
}

function normalizeInventory(inventory = {}) {
  return Object.entries(inventory).reduce((all, [itemId, entry]) => {
    all[itemId] = normalizeInventoryEntry(itemId, entry);
    return all;
  }, {});
}

function ensureInventoryEntry(itemId) {
  const entry = normalizeInventoryEntry(itemId, GameState.data.inventory[itemId]);
  GameState.data.inventory[itemId] = entry;
  return entry;
}

function inventoryCopies(itemId) {
  return ensureInventoryEntry(itemId).copies || [];
}

function inventoryCopiesByType(type) {
  return ITEM_CATALOG.filter((item) => item.type === type).flatMap((item) => inventoryCopies(item.id).map((copy) => ({ ...copy, item })));
}

function inventoryCopyByUid(uid) {
  if (!uid) return null;
  for (const item of ITEM_CATALOG) {
    const copy = inventoryCopies(item.id).find((entry) => entry.uid === uid);
    if (copy) return { ...copy, item };
  }
  const legacyItem = itemById(uid);
  if (legacyItem) {
    const copy = inventoryCopies(legacyItem.id)[0];
    if (copy) return { ...copy, item: legacyItem };
  }
  return null;
}

function itemValue(item, state, field) {
  if (!item) return 0;
  const enhance = Math.min(MAX_ENHANCE, state?.enhance || 0);
  const milestone = milestoneBonus(item, state, field);
  return (item[field] || 0) + (item[`${field}Per`] || 0) * enhance + milestone;
}

function isCopyEquipped(uid, exceptFighterId = "", exceptSlot = "") {
  return GameState.data.roster.some((fighter) => {
    const equipment = normalizeEquipment(fighter.equipment);
    return Object.entries(equipment).some(([slot, equipped]) => equipped === uid && !(fighter.id === exceptFighterId && slot === exceptSlot));
  });
}

function fighterEquipmentBonus(fighter, type, field) {
  const copy = inventoryCopyByUid(normalizeEquipment(fighter.equipment)[type]);
  if (!copy?.item || copy.item.type !== type) return 0;
  return itemValue(copy.item, copy, field);
}

function rosterEquipmentBonus(type, field) {
  return GameState.data.roster.reduce((sum, fighter) => sum + fighterEquipmentBonus(fighter, type, field), 0);
}

function upgradeChance(enhance) {
  if (enhance < 5) return 1;
  return PMath.Clamp(0.9 - (enhance - 5) * 0.075, 0.18, 0.9);
}

function enhanceLabel(state) {
  return `+${Math.min(MAX_ENHANCE, state?.enhance || 0)}`;
}

function milestoneBonus(item, state, field) {
  const enhance = Math.min(MAX_ENHANCE, state?.enhance || 0);
  const table = {
    weapon: {
      5: { power: 8, crit: 0.02 },
      10: { power: 14, radius: 6 },
      15: { power: 22, crit: 0.04, radius: 10 },
    },
    armor: {
      5: { hp: 20, shield: 0.02 },
      10: { hp: 36, critResist: 0.03 },
      15: { hp: 60, shield: 0.04, critResist: 0.04 },
    },
  };
  return [5, 10, 15].reduce((sum, level) => sum + (enhance >= level ? table[item.type]?.[level]?.[field] || 0 : 0), 0);
}

function milestoneText(item, state) {
  if (item.type === "weapon") return "+5 перфоратор: +8 урон/+2% крит • +10 осколки: +6 радиус • +15 легенда: +22 урон/+4% крит/+10 радиус";
  if (item.type === "armor") return "+5 закалка: +20 HP/+2% щит • +10 стабилизатор: +36 HP/+3% анти-крит • +15 бастион: +60 HP/+4% щит/+4% анти-крит";
  return "";
}

function recruitCost() {
  return 500 + Math.max(0, GameState.data.roster.length - 3) * 350;
}

function defaultState() {
  return {
    coins: 320,
    gems: 8,
    accountLevel: 1,
    accountXp: 0,
    lastDaily: "",
    activeTab: "battle",
    rosterLimit: 3,
    settings: { mode: "classic", map: "meadow", fighters: 3 },
    stats: { battles: 0, wins: 0, losses: 0, damage: 0, pickups: 0, coinsEarned: 0, crits: 0, kills: 0 },
    inventory: {},
    unlockedWeapons: { bazooka: true },
    boosts: { damage: 0, armor: 0 },
    roster: [
      { id: "r1", name: "Артем", role: "Штурм", art: "rocket", hat: "helmet", level: 1, xp: 0, skill: 0, maxHp: 110, damageBonus: 9, armor: 0, radiusBonus: 0, critChance: 0.08, statPoints: 0, skillPoints: 0, skills: {}, equipment: normalizeEquipment() },
      { id: "r2", name: "Мила", role: "Медик", art: "grenadier", hat: "cap", level: 1, xp: 0, skill: 0, maxHp: 128, damageBonus: 0, armor: 0, radiusBonus: 0, critChance: 0.06, statPoints: 0, skillPoints: 0, skills: {}, equipment: normalizeEquipment() },
      { id: "r3", name: "Борис", role: "Сапер", art: "shotgun", hat: "visor", level: 1, xp: 0, skill: 0, maxHp: 108, damageBonus: 0, armor: 0, radiusBonus: 10, critChance: 0.1, statPoints: 0, skillPoints: 0, skills: {}, equipment: normalizeEquipment() },
    ],
    missions: MISSIONS.reduce((all, mission) => {
      all[mission.id] = { progress: 0, claimed: false };
      return all;
    }, {}),
  };
}

function loadState() {
  try {
    const base = defaultState();
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    if (!saved) return base;
    return {
      ...base,
      ...saved,
      unlockedWeapons: { ...base.unlockedWeapons, ...(saved.unlockedWeapons || {}) },
      boosts: { ...base.boosts, ...(saved.boosts || {}) },
      settings: { ...base.settings, ...(saved.settings || {}) },
      stats: { ...base.stats, ...(saved.stats || {}) },
      inventory: normalizeInventory({ ...base.inventory, ...(saved.inventory || {}) }),
      roster: (saved.roster?.length ? saved.roster : base.roster).slice(0, MAX_ROSTER).map((fighter, index) => normalizeFighterBuild({ ...(base.roster[index] || {}), ...fighter, art: fighter.art || ROSTER_ART[index % ROSTER_ART.length], equipment: normalizeEquipment(fighter.equipment) })),
      missions: MISSIONS.reduce((all, mission) => {
        all[mission.id] = { ...(base.missions[mission.id] || { progress: 0, claimed: false }), ...(saved.missions?.[mission.id] || {}) };
        return all;
      }, {}),
    };
  } catch {
    return defaultState();
  }
}

function makeButton(scene, x, y, w, h, label, onClick, style = {}) {
  const bg = scene.add.graphics();
  const color = style.color ?? 0x242a36;
  const stroke = style.stroke ?? 0x485166;
  bg.fillStyle(color, style.alpha ?? 0.92).fillRoundedRect(-w / 2, -h / 2, w, h, 8);
  bg.lineStyle(1, stroke, 0.95).strokeRoundedRect(-w / 2, -h / 2, w, h, 8);
  const text = scene.add.text(0, 0, label, {
    fontFamily: "Inter, Arial",
    fontSize: style.fontSize ?? 16,
    fontStyle: "800",
    color: style.textColor ?? "#f5f7fb",
  }).setOrigin(0.5);
  const c = scene.add.container(x, y, [bg, text]).setSize(w, h).setInteractive({ useHandCursor: true });
  c.on("pointerdown", () => c.setScale(0.98));
  c.on("pointerup", () => {
    c.setScale(1);
    onClick?.();
  });
  c.on("pointerout", () => c.setScale(1));
  c.label = text;
  return c;
}

function actionButtonStyle(active, extra = {}) {
  return {
    color: active ? 0x244b36 : 0x3a2026,
    stroke: active ? 0x68d391 : 0xff6b6b,
    textColor: active ? "#eafff1" : "#ffd6d6",
    ...extra,
  };
}

function panel(scene, x, y, w, h, alpha = 0.76) {
  const g = scene.add.graphics();
  g.fillStyle(0x101a27, alpha).fillRoundedRect(x, y, w, h, 8);
  g.lineStyle(2, 0x35526c, 0.55).strokeRoundedRect(x, y, w, h, 8);
  g.lineStyle(1, 0xffffff, 0.08).strokeRoundedRect(x + 3, y + 3, w - 6, h - 6, 6);
  return g;
}

class BootScene extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  preload() {
    if (bootStatus) bootStatus.textContent = "Загрузка персонажей...";
    this.load.on("complete", () => {
      if (bootStatus) bootStatus.textContent = "Файлы загружены...";
    });
    this.load.on("loaderror", (file) => {
      if (bootStatus) bootStatus.textContent = `Не загрузился файл: ${file?.src || file?.key || "asset"}`;
    });
    this.load.image("characters", "assets/characters.png");
    this.load.image("obstacles", "assets/obstacles.png");
    this.load.image("map-northern-front", "assets/maps/northern-front.png");
    for (const item of ITEM_CATALOG) this.load.image(`item-${item.id}`, item.icon);
  }

  create() {
    if (bootStatus) bootStatus.textContent = "Создание игровых ассетов...";
    this.makeSoldierTexture("soldier-red", TEAMS[0]);
    this.makeSoldierTexture("soldier-blue", TEAMS[1]);
    this.makeSoldierAnimationFrames("red", TEAMS[0]);
    this.makeSoldierAnimationFrames("blue", TEAMS[1]);
    try {
      this.makeCharacterTextures();
    } catch (error) {
      console.warn("Character sheet processing failed, using generated soldiers", error);
    }
    try {
      this.makeObstacleTextures();
    } catch (error) {
      console.warn("Obstacle sheet processing failed, using generated obstacles", error);
    }
    this.createSoldierAnimations("red");
    this.createSoldierAnimations("blue");
    this.makeIconTexture("coin", 0xffd166, "C", 0x5f360c);
    this.makeIconTexture("gem", 0x70d6ff, "G", 0x06203e);
    for (const key of Object.keys(WEAPONS)) this.makeIconTexture(`weapon-${key}`, WEAPONS[key].trail, WEAPONS[key].icon, 0x101318);
    for (const ability of ABILITIES) this.makeIconTexture(`ability-${ability.id}`, 0x90cdf4, ability.icon, 0x101318);
    for (const pickup of PICKUPS) this.makeIconTexture(`pickup-${pickup.id}`, pickup.color, pickup.icon, 0x101318);
    if (bootStatus) bootStatus.textContent = "Запуск главного меню...";
    for (const name of Object.getOwnPropertyNames(MenuScene.prototype)) {
      if (name !== "constructor") this[name] = MenuScene.prototype[name];
    }
    try {
      this.drawBackground();
      this.render();
      document.body.classList.add("game-ready");
      if (bootStatus) bootStatus.textContent = "";
    } catch (error) {
      console.error("Boot menu failed", error);
      if (bootStatus) bootStatus.textContent = `Ошибка меню: ${error.message}`;
    }
  }

  makeIconTexture(key, color, label, textColor) {
    if (this.textures.exists(key)) return;
    const baseKey = `${key}-base`;
    const g = this.add.graphics();
    g.fillStyle(color, 1).fillRoundedRect(0, 0, 44, 44, 10);
    g.lineStyle(2, 0xffffff, 0.45).strokeRoundedRect(1, 1, 42, 42, 10);
    g.generateTexture(baseKey, 44, 44);
    g.destroy();
    const rt = this.add.renderTexture(0, 0, 44, 44);
    rt.draw(baseKey, 0, 0);
    const t = this.add.text(22, 22, label, { fontFamily: "Arial", fontSize: 21, fontStyle: "900", color: `#${textColor.toString(16).padStart(6, "0")}` }).setOrigin(0.5);
    rt.draw(t);
    rt.saveTexture(key);
    t.destroy();
    rt.destroy();
    this.textures.remove(baseKey);
  }

  makeSoldierTexture(key, team) {
    if (this.textures.exists(key)) return;
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.22).fillEllipse(50, 102, 70, 20);
    g.fillStyle(team.dark, 1).fillRoundedRect(26, 72, 12, 34, 6).fillRoundedRect(62, 72, 12, 34, 6);
    g.fillStyle(team.main, 1).fillEllipse(50, 58, 48, 58);
    g.fillStyle(team.light, 0.95).fillEllipse(39, 42, 18, 12);
    g.fillStyle(0x263142, 1).fillRoundedRect(27, 20, 46, 20, 8);
    g.fillStyle(0xffffff, 1).fillCircle(40, 51, 6).fillCircle(60, 51, 6);
    g.fillStyle(0x101318, 1).fillCircle(40, 51, 2).fillCircle(60, 51, 2);
    g.lineStyle(4, team.dark, 1).beginPath().moveTo(68, 58).lineTo(95, 48).strokePath();
    g.fillStyle(0x20242b, 1).fillRoundedRect(82, 42, 42, 10, 5);
    g.generateTexture(key, 132, 118);
    g.destroy();
  }

  makeCharacterTextures() {
    const source = this.textures.get("characters").getSourceImage();
    for (const [name, crop] of Object.entries(CHARACTER_CROPS)) {
      const key = `char-${name}`;
      if (this.textures.exists(key)) continue;
      const canvas = this.textures.createCanvas(key, crop.w, crop.h);
      const context = canvas.getContext();
      context.drawImage(source, crop.x, crop.y, crop.w, crop.h, 0, 0, crop.w, crop.h);
      const image = context.getImageData(0, 0, crop.w, crop.h);
      const data = image.data;
      const visited = new Uint8Array(crop.w * crop.h);
      const stack = [];
      const isBackground = (pixel) => {
        const i = pixel * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const sat = max - min;
        return a < 24 || (sat < 24 && max > 218);
      };
      const pushBg = (x, y) => {
        if (x < 0 || y < 0 || x >= crop.w || y >= crop.h) return;
        const pixel = y * crop.w + x;
        if (visited[pixel] || !isBackground(pixel)) return;
        visited[pixel] = 1;
        stack.push(pixel);
      };
      for (let x = 0; x < crop.w; x++) {
        pushBg(x, 0);
        pushBg(x, crop.h - 1);
      }
      for (let y = 0; y < crop.h; y++) {
        pushBg(0, y);
        pushBg(crop.w - 1, y);
      }
      while (stack.length) {
        const pixel = stack.pop();
        const x = pixel % crop.w;
        const y = Math.floor(pixel / crop.w);
        data[pixel * 4 + 3] = 0;
        pushBg(x + 1, y);
        pushBg(x - 1, y);
        pushBg(x, y + 1);
        pushBg(x, y - 1);
      }
      context.putImageData(image, 0, 0);
      canvas.refresh();
    }
  }

  makeObstacleTextures() {
    const source = this.textures.get("obstacles").getSourceImage();
    for (const [name, crop] of Object.entries(OBSTACLE_CROPS)) {
      const key = `obstacle-${name}`;
      if (this.textures.exists(key)) continue;
      const canvas = this.textures.createCanvas(key, crop.w, crop.h);
      const context = canvas.getContext();
      context.drawImage(source, crop.x, crop.y, crop.w, crop.h, 0, 0, crop.w, crop.h);
      const image = context.getImageData(0, 0, crop.w, crop.h);
      const data = image.data;
      const visited = new Uint8Array(crop.w * crop.h);
      const stack = [];
      const isBackground = (pixel) => {
        const i = pixel * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];
        return a < 24 || (r > 122 && g > 48 && b < 96 && r > g * 1.18 && g > b * 1.35);
      };
      const pushBg = (x, y) => {
        if (x < 0 || y < 0 || x >= crop.w || y >= crop.h) return;
        const pixel = y * crop.w + x;
        if (visited[pixel] || !isBackground(pixel)) return;
        visited[pixel] = 1;
        stack.push(pixel);
      };
      for (let x = 0; x < crop.w; x++) {
        pushBg(x, 0);
        pushBg(x, crop.h - 1);
      }
      for (let y = 0; y < crop.h; y++) {
        pushBg(0, y);
        pushBg(crop.w - 1, y);
      }
      while (stack.length) {
        const pixel = stack.pop();
        const x = pixel % crop.w;
        const y = Math.floor(pixel / crop.w);
        data[pixel * 4 + 3] = 0;
        pushBg(x + 1, y);
        pushBg(x - 1, y);
        pushBg(x, y + 1);
        pushBg(x, y - 1);
      }
      context.putImageData(image, 0, 0);
      canvas.refresh();
    }
  }

  makeSoldierAnimationFrames(prefix, team) {
    const states = {
      idle: 4,
      walk: 6,
      aim: 4,
      shoot: 5,
      hit: 3,
      death: 5,
      victory: 5,
    };
    for (const [state, total] of Object.entries(states)) {
      for (let frame = 0; frame < total; frame++) {
        const key = `${prefix}-${state}-${frame}`;
        if (this.textures.exists(key)) continue;
        const g = this.add.graphics();
        this.drawSoldierFrame(g, team, state, frame, total);
        g.generateTexture(key, 132, 118);
        g.destroy();
      }
    }
  }

  drawSoldierFrame(g, team, state, frame, total) {
    const t = total <= 1 ? 0 : frame / (total - 1);
    const breathe = Math.sin(t * Math.PI * 2) * 2;
    const walk = state === "walk" ? Math.sin(t * Math.PI * 2) : 0;
    const shoot = state === "shoot" ? Math.sin(t * Math.PI) : 0;
    const hit = state === "hit" ? Math.sin(t * Math.PI) : 0;
    const death = state === "death" ? t : 0;
    const victory = state === "victory" ? Math.sin(t * Math.PI * 2) : 0;
    const aim = state === "aim" || state === "shoot" ? 1 : 0;
    const bodyY = 58 + breathe + hit * 3 + death * 20 - Math.abs(victory) * 2;
    const armLift = aim * 10 + victory * 14;
    const recoil = shoot * 11;

    g.fillStyle(0x000000, 0.22).fillEllipse(52 + death * 18, 104, 72, 18);

    g.lineStyle(7, team.dark, 1);
    g.beginPath();
    g.moveTo(42, bodyY + 22);
    g.lineTo(34 + walk * 9 + death * 20, 102 - walk * 5);
    g.moveTo(62, bodyY + 22);
    g.lineTo(76 - walk * 9 + death * 22, 102 + walk * 5);
    g.strokePath();

    g.fillStyle(team.main, 1).fillEllipse(52, bodyY, 49, 58);
    g.fillStyle(team.dark, 0.28).fillEllipse(60, bodyY + 10, 32, 40);
    g.fillStyle(team.light, 0.95).fillEllipse(40, bodyY - 17, 18, 12);

    g.fillStyle(0x263142, 1).fillRoundedRect(29, bodyY - 38, 46, 20, 8);
    g.fillStyle(0x111827, 1).fillRoundedRect(26, bodyY - 24, 52, 6, 4);

    g.fillStyle(0xffffff, 1).fillCircle(42, bodyY - 7, 6).fillCircle(62, bodyY - 7, 6);
    g.fillStyle(0x101318, 1).fillCircle(42 + hit * 2, bodyY - 7, 2).fillCircle(62 + hit * 2, bodyY - 7, 2);
    g.lineStyle(2, 0x111827, 0.72).beginPath().arc(52, bodyY + 3, 8, 0.1, Math.PI - 0.1).strokePath();

    g.lineStyle(6, team.dark, 1);
    g.beginPath();
    g.moveTo(69, bodyY - 1);
    g.lineTo(96 - recoil, bodyY - 11 - armLift);
    g.strokePath();
    g.fillStyle(0x20242b, 1).fillRoundedRect(88 - recoil, bodyY - 18 - armLift, 42, 10, 5);
    g.fillStyle(0x9aa4af, 1).fillRoundedRect(116 - recoil, bodyY - 15 - armLift, 16, 4, 2);
    if (state === "shoot" && frame === 2) {
      g.fillStyle(0xffd166, 0.92).beginPath();
      g.moveTo(132 - recoil, bodyY - 13 - armLift);
      g.lineTo(116 - recoil, bodyY - 24 - armLift);
      g.lineTo(118 - recoil, bodyY - 4 - armLift);
      g.closePath().fillPath();
    }

    if (state === "victory") {
      g.lineStyle(6, team.dark, 1).beginPath().moveTo(34, bodyY - 1).lineTo(22, bodyY - 22 - Math.abs(victory) * 8).strokePath();
      g.fillStyle(0xffd166, 1).fillCircle(22, bodyY - 25 - Math.abs(victory) * 8, 6);
    }

  }

  createSoldierAnimations(prefix) {
    const specs = [
      ["idle", 4, 5, -1],
      ["walk", 6, 10, -1],
      ["aim", 4, 7, -1],
      ["shoot", 5, 14, 0],
      ["hit", 3, 12, 0],
      ["death", 5, 8, 0],
      ["victory", 5, 8, -1],
    ];
    for (const [state, total, frameRate, repeat] of specs) {
      const key = `${prefix}-${state}`;
      if (this.anims.exists(key)) continue;
      this.anims.create({
        key,
        frames: Array.from({ length: total }, (_, i) => ({ key: `${prefix}-${state}-${i}` })),
        frameRate,
        repeat,
      });
    }
  }
}

class MenuScene extends Phaser.Scene {
  constructor() {
    super("Menu");
  }

  create() {
    try {
      this.drawBackground();
      this.render();
      document.body.classList.add("game-ready");
      if (bootStatus) bootStatus.textContent = "";
    } catch (error) {
      console.error("Menu scene failed", error);
      if (bootStatus) bootStatus.textContent = `Ошибка меню: ${error.message}`;
    }
  }

  drawBackground() {
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x07111c, 0x0a1422, 0x101b26, 0x071018, 1);
    bg.fillRect(0, 0, W, H);
    bg.fillStyle(0x1f3a4f, 0.12).fillCircle(250, 220, 420);
    bg.fillStyle(0x1b613f, 0.12).fillCircle(1320, 260, 360);
    bg.fillStyle(0xffa41f, 0.06).fillCircle(1220, 120, 180);
    for (let i = 0; i < 4; i++) {
      bg.fillStyle(0x17314a + i * 0x050607, 0.18 - i * 0.025);
      bg.beginPath();
      bg.moveTo(0, 570 + i * 36);
      for (let x = 0; x <= W; x += 120) bg.lineTo(x, 520 + i * 44 + Math.sin(x * 0.009 + i) * 28);
      bg.lineTo(W, H);
      bg.lineTo(0, H);
      bg.closePath();
      bg.fillPath();
    }
    bg.lineStyle(1, 0x70d6ff, 0.06);
    for (let x = 0; x < W; x += 80) bg.lineBetween(x, 0, x, H);
    for (let y = 0; y < H; y += 80) bg.lineBetween(0, y, W, y);
  }

  render() {
    this.hideItemTooltip();
    this.children.removeAll(true);
    this.drawBackground();
    const data = GameState.data;
    panel(this, 14, 20, 1572, 318, 0.72);
    const glow = this.add.graphics();
    glow.fillStyle(0xffd166, 0.08).fillCircle(1190, 160, 210);
    glow.fillStyle(0x68d391, 0.08).fillCircle(1340, 170, 250);

    this.add.text(58, 66, "КАРМАННАЯ", { fontFamily: "Impact, Inter, Arial", fontSize: 68, fontStyle: "900", color: "#eef3f7", stroke: "#080d13", strokeThickness: 8 });
    this.add.text(410, 66, "АРТИЛЛЕРИЯ", { fontFamily: "Impact, Inter, Arial", fontSize: 68, fontStyle: "900", color: "#ffbf2e", stroke: "#080d13", strokeThickness: 8 });
    this.add.text(60, 142, "БОТЫ, МИССИИ, ПРОКАЧКА АККАУНТА И ОТРЯДА", { fontFamily: "Inter, Arial", fontSize: 23, fontStyle: "800", color: "#aab8c7" });

    this.add.image(1040, 150, textureOrFallback(this, "char-rocket", "soldier-red")).setScale(this.textures.exists("char-rocket") ? 0.5 : 1.15);
    this.add.text(1195, 146, "VS", { fontFamily: "Impact, Inter, Arial", fontSize: 80, fontStyle: "900", color: "#ffd166", stroke: "#5f3206", strokeThickness: 8 }).setOrigin(0.5);
    this.add.image(1355, 150, textureOrFallback(this, "char-purple", "soldier-blue")).setScale(this.textures.exists("char-purple") ? -0.5 : -1.15, this.textures.exists("char-purple") ? 0.5 : 1.15);

    this.resourceChip(58, 196, "coin", "МОНЕТЫ", `${data.coins}`, 200);
    this.resourceChip(272, 196, "gem", "КРИСТАЛЛЫ", `${data.gems}`, 216);
    this.resourceChip(506, 196, "ability-focus", "АККАУНТ", `${data.accountLevel}/${MAX_LEVEL}   ${data.accountLevel >= MAX_LEVEL ? "MAX" : `${data.accountXp}/${accountXpNeed(data.accountLevel)}`}`, 330);

    const canDaily = data.lastDaily !== todayKey();
    makeButton(this, 925, 228, 245, 62, canDaily ? "ЕЖЕДНЕВНЫЙ БОНУС" : "БОНУС ЗАВТРА", () => {
      if (!canDaily) return;
      data.coins += 120;
      data.gems += 2;
      data.lastDaily = todayKey();
      GameState.save();
      this.render();
    }, { color: 0x142235, stroke: canDaily ? 0x68d391 : 0x35526c, fontSize: 17 });
    this.add.image(1018, 229, "item-upgrade_kit").setDisplaySize(52, 52);

    makeButton(this, 1410, 230, 280, 78, "В БОЙ", () => this.scene.start("Battle"), { color: 0xffbd2e, stroke: 0xffe38a, textColor: "#211304", fontSize: 36 });
    this.renderLiveInfo();
    this.renderTabs();

    const tab = data.activeTab || "battle";
    if (tab === "battle") this.renderBattleTab();
    if (tab === "squad") this.renderSquadTab();
    if (tab === "skills") this.renderSkillsTab();
    if (tab === "shop") this.renderShopTab();
    if (tab === "inventory") this.renderInventoryTab();
    if (tab === "missions") this.renderMissionsTab();
    if (tab === "online") this.renderOnlineTab();
  }

  resourceChip(x, y, icon, label, value, width = 230) {
    panel(this, x, y, width, 64, 0.62);
    this.add.image(x + 32, y + 32, icon).setScale(0.9);
    this.add.text(x + 68, y + 12, label, { fontFamily: "Inter, Arial", fontSize: 15, fontStyle: "800", color: "#93a4b7" });
    this.add.text(x + 68, y + 34, value, { fontFamily: "Inter, Arial", fontSize: 22, fontStyle: "900", color: "#f5f7fb" });
  }

  renderLiveInfo() {
    const config = Online.publicConfig;
    if (!config) return;
    const message = config.announcements?.[0];
    const promo = config.promos?.[0];
    if (message) {
      panel(this, 1180, 286, 350, 38, 0.54);
      this.add.text(1198, 296, message.text, { fontFamily: "Inter, Arial", fontSize: 16, fontStyle: "800", color: "#ffd166" });
    }
    if (promo) {
      panel(this, 58, 278, 430, 40, 0.54);
      this.add.text(78, 289, `АКЦИЯ ${promo.code}: ${promo.title}`, { fontFamily: "Inter, Arial", fontSize: 16, fontStyle: "900", color: "#68d391" });
    }
  }

  renderTabs() {
    const tabs = [
      ["battle", "БОЙ"],
      ["squad", "ОТРЯД"],
      ["skills", "НАВЫКИ"],
      ["shop", "МАГАЗИН"],
      ["inventory", "СКЛАД"],
      ["missions", "МИССИИ"],
      ["online", "ОНЛАЙН"],
    ];
    tabs.forEach(([id, label], index) => {
      const active = (GameState.data.activeTab || "battle") === id;
      makeButton(this, 118 + index * 156, 315, 142, 50, label, () => {
        this.hideItemTooltip();
        GameState.data.activeTab = id;
        GameState.save();
        this.render();
      }, { color: active ? 0xffbd2e : 0x152235, stroke: active ? 0xffe38a : 0x35526c, textColor: active ? "#211304" : "#d5deea", fontSize: 18 });
    });
  }
  renderBattleTab() {
    const data = GameState.data;
    panel(this, 56, 376, 696, 476, 0.78);
    this.add.text(96, 416, "⚙", { fontFamily: "Inter, Arial", fontSize: 42, color: "#9ec8e9" });
    this.add.text(160, 418, "НАСТРОЙКИ БОЯ", { fontFamily: "Impact, Inter, Arial", fontSize: 42, fontStyle: "900", color: "#f5f7fb", stroke: "#071018", strokeThickness: 5 });
    this.settingRow(92, 520, "РЕЖИМ", GAME_MODES, "mode");
    this.settingRow(92, 624, "КАРТА", MAPS, "map");
    this.countRow(92, 728);
    const mode = GAME_MODES.find((item) => item.id === data.settings.mode) || GAME_MODES[0];
    const map = MAPS.find((item) => item.id === data.settings.map) || MAPS[0];
    this.add.text(92, 802, mode.desc.toUpperCase(), { fontFamily: "Inter, Arial", fontSize: 20, fontStyle: "900", color: "#ffd166" });
    this.add.text(92, 834, `Карта: ${map.name}`, { fontFamily: "Inter, Arial", fontSize: 20, color: "#aab4c3" });

    panel(this, 780, 376, 764, 476, 0.78);
    this.add.text(820, 416, "▣", { fontFamily: "Inter, Arial", fontSize: 42, color: "#68d391" });
    this.add.text(885, 418, "СТАТИСТИКА АККАУНТА", { fontFamily: "Impact, Inter, Arial", fontSize: 42, fontStyle: "900", color: "#f5f7fb", stroke: "#071018", strokeThickness: 5 });
    this.statRow(830, 510, "⚔  БОИ", data.stats.battles, 0x85d21f);
    this.statRow(830, 565, "★  ПОБЕДЫ", data.stats.wins, 0x85d21f);
    this.statRow(830, 620, "◎  ПОРАЖЕНИЯ", data.stats.losses, 0xff3b3b);
    this.statRow(830, 675, "✹  УРОН", data.stats.damage, 0xffbd2e);
    this.statRow(830, 730, "✣  ПОДБОРЫ", data.stats.pickups, 0x21c7ff);
    this.statRow(830, 785, "☣  КРИТЫ", data.stats.crits || 0, 0xb68cff);
    this.statRow(1190, 510, "☠  УБИЙСТВА", data.stats.kills || 0, 0xffbd2e);
    this.statRow(1190, 565, "C  МОНЕТ ДОБЫТО", data.stats.coinsEarned, 0xffbd2e);
    this.add.image(1260, 730, textureOrFallback(this, "char-turret", "soldier-blue")).setScale(0.58);
    this.add.image(1410, 740, "item-upgrade_kit").setDisplaySize(96, 96);
  }

  renderSquadTab() {
    panel(this, 70, 350, 1460, 520);
    this.add.text(105, 386, "Отряд и экипировка", { fontFamily: "Inter, Arial", fontSize: 38, fontStyle: "900", color: "#ffffff" });
    const count = GameState.data.roster.length;
    this.add.text(545, 400, `Бойцов: ${count}/${MAX_ROSTER} • в бою: ${GameState.data.settings.fighters} • экипировка выбирается кликом по слоту`, { fontFamily: "Inter, Arial", fontSize: 18, fontStyle: "900", color: "#ffd166" });
    makeButton(this, 1320, 410, 260, 44, count >= MAX_ROSTER ? "ОТРЯД ПОЛНЫЙ" : `НАНЯТЬ ${recruitCost()} МОН.`, () => {
      if (GameState.buyRecruit()) this.render();
    }, actionButtonStyle(count < MAX_ROSTER && GameState.data.coins >= recruitCost(), { fontSize: 18 }));
    GameState.data.roster.slice(0, MAX_ROSTER).forEach((fighter, index) => this.squadCard(105 + (index % 3) * 470, 455 + Math.floor(index / 3) * 188, 445, fighter, index));
  }

  renderSkillsTab() {
    panel(this, 70, 350, 1460, 520);
    this.add.text(105, 386, "Навыки и статы", { fontFamily: "Inter, Arial", fontSize: 38, fontStyle: "900", color: "#ffffff" });
    this.add.text(485, 400, "За каждый уровень: +1 очко навыка и +1 очко статов", { fontFamily: "Inter, Arial", fontSize: 19, fontStyle: "900", color: "#ffd166" });
    GameState.data.roster.slice(0, 6).forEach((fighter, index) => this.skillCard(105 + (index % 2) * 720, 455 + Math.floor(index / 2) * 132, 690, fighter, index));
  }

  renderMissionsTab() {
    panel(this, 70, 350, 1460, 480);
    this.add.text(105, 386, "Миссии и награды", { fontFamily: "Inter, Arial", fontSize: 38, fontStyle: "900", color: "#ffffff" });
    const visible = MISSIONS
      .filter((mission) => !GameState.data.missions[mission.id]?.claimed)
      .sort((a, b) => {
        const aState = GameState.data.missions[a.id] || { progress: 0 };
        const bState = GameState.data.missions[b.id] || { progress: 0 };
        const aReady = aState.progress >= a.target ? 1 : 0;
        const bReady = bState.progress >= b.target ? 1 : 0;
        if (aReady !== bReady) return bReady - aReady;
        return (bState.progress / b.target) - (aState.progress / a.target);
      })
      .slice(0, 6);
    visible.forEach((mission, index) => this.missionRow(110, 470 + index * 58, mission, 1120));
    const done = MISSIONS.filter((mission) => GameState.data.missions[mission.id]?.claimed).length;
    this.add.text(105, 790, `Всего миссий: ${MISSIONS.length} • выполнено: ${done} • показаны ближайшие`, { fontFamily: "Inter, Arial", fontSize: 20, color: "#aab4c3" });
  }

  renderShopTab() {
    panel(this, 70, 350, 1460, 480);
    this.add.text(105, 386, "Магазин снаряжения", { fontFamily: "Inter, Arial", fontSize: 38, fontStyle: "900", color: "#ffffff" });
    ITEM_CATALOG.forEach((item, index) => this.itemCard(110 + (index % 5) * 285, 455 + Math.floor(index / 5) * 128, item, false));
  }

  renderInventoryTab() {
    panel(this, 70, 350, 1460, 520);
    this.add.text(105, 386, "Склад и улучшения", { fontFamily: "Inter, Arial", fontSize: 38, fontStyle: "900", color: "#ffffff" });
    const cards = ITEM_CATALOG.flatMap((item) => {
      const entry = ensureInventoryEntry(item.id);
      if (item.stack) return [{ item, copy: null, stack: true }];
      return entry.copies.map((copy) => ({ item, copy, stack: false }));
    }).filter((card) => card.stack || card.copy);
    if (!cards.length) {
      this.add.text(110, 470, "Склад пуст. Купи оружие, броню или выбей предмет за победу.", { fontFamily: "Inter, Arial", fontSize: 22, color: "#aab4c3" });
      return;
    }
    const perPage = 12;
    const maxPage = Math.max(0, Math.ceil(cards.length / perPage) - 1);
    GameState.data.inventoryPage = PMath.Clamp(GameState.data.inventoryPage || 0, 0, maxPage);
    const start = GameState.data.inventoryPage * perPage;
    const visible = cards.slice(start, start + perPage);
    this.add.text(1010, 400, `Показано ${start + 1}-${start + visible.length} из ${cards.length}`, { fontFamily: "Inter, Arial", fontSize: 18, fontStyle: "900", color: "#ffd166" });
    if (maxPage > 0) {
      makeButton(this, 1250, 410, 116, 40, "НАЗАД", () => {
        GameState.data.inventoryPage = Math.max(0, (GameState.data.inventoryPage || 0) - 1);
        GameState.save();
        this.render();
      }, actionButtonStyle(GameState.data.inventoryPage > 0, { fontSize: 15 }));
      makeButton(this, 1392, 410, 126, 40, "ДАЛЬШЕ", () => {
        GameState.data.inventoryPage = Math.min(maxPage, (GameState.data.inventoryPage || 0) + 1);
        GameState.save();
        this.render();
      }, actionButtonStyle(GameState.data.inventoryPage < maxPage, { fontSize: 15 }));
    }
    visible.forEach((card, index) => this.itemCard(110 + (index % 4) * 355, 455 + Math.floor(index / 4) * 128, card.item, true, card.copy, 330));
  }

  renderOnlineTab() {
    panel(this, 70, 350, 1460, 480);
    const logged = Boolean(Online.user);
    this.add.text(105, 386, "ONLINE HQ", { fontFamily: "Impact, Inter, Arial", fontSize: 42, fontStyle: "900", color: "#ffffff", stroke: "#071018", strokeThickness: 5 });
    this.add.text(108, 438, logged ? `Игрок: ${Online.user.username} • ${Online.status}` : "Создай аккаунт или войди, чтобы играть по сети и хранить прогресс на сервере.", { fontFamily: "Inter, Arial", fontSize: 21, color: "#aab4c3" });

    if (!logged) {
      makeButton(this, 215, 520, 220, 58, "РЕГИСТРАЦИЯ", async () => {
        const username = prompt("Имя игрока");
        const password = prompt("Пароль");
        if (!username || !password) return;
        try {
          await Online.register(username, password);
          this.render();
        } catch (error) {
          Online.status = error.message;
          this.render();
        }
      }, { color: 0xffbd2e, stroke: 0xffe38a, textColor: "#211304", fontSize: 20 });
      makeButton(this, 465, 520, 180, 58, "ВХОД", async () => {
        const username = prompt("Имя игрока");
        const password = prompt("Пароль");
        if (!username || !password) return;
        try {
          await Online.login(username, password);
          this.render();
        } catch (error) {
          Online.status = error.message;
          this.render();
        }
      }, { fontSize: 20 });
      return;
    }

    makeButton(this, 190, 510, 180, 48, "СОХРАНИТЬ", async () => {
      try {
        await Online.saveProfile("manual-save");
        await Online.loadVersions();
      } catch (error) {
        Online.status = error.message;
      }
      this.render();
    }, { color: 0x244b36, stroke: 0x68d391, fontSize: 18 });
    makeButton(this, 400, 510, 190, 48, "ВЕРСИИ", async () => {
      try {
        await Online.loadVersions();
      } catch (error) {
        Online.status = error.message;
      }
      this.render();
    }, { fontSize: 18 });
    makeButton(this, 605, 510, 170, 48, "ВЫЙТИ", () => {
      Online.logout();
      this.render();
    }, { color: 0x3a2026, stroke: 0xff6b6b, fontSize: 18 });

    makeButton(this, 210, 610, 220, 52, "СОЗДАТЬ КОМНАТУ", async () => {
      try {
        await Online.createRoom(`Бой ${Online.user.username}`);
        await Online.loadRooms();
      } catch (error) {
        Online.status = error.message;
      }
      this.render();
    }, { color: 0xffbd2e, stroke: 0xffe38a, textColor: "#211304", fontSize: 18 });
    makeButton(this, 460, 610, 200, 52, "ОБНОВИТЬ", async () => {
      try {
        await Online.loadRooms();
      } catch (error) {
        Online.status = error.message;
      }
      this.render();
    }, { fontSize: 18 });

    const rooms = Online.rooms.slice(0, 5);
    this.add.text(105, 676, "Комнаты:", { fontFamily: "Inter, Arial", fontSize: 22, fontStyle: "900", color: "#ffd166" });
    if (!rooms.length) this.add.text(105, 715, "Пока комнат нет. Создай первую и второй игрок сможет подключиться.", { fontFamily: "Inter, Arial", fontSize: 19, color: "#aab4c3" });
    rooms.forEach((room, index) => {
      const y = 720 + index * 44;
      panel(this, 105, y - 8, 700, 38, 0.38);
      this.add.text(122, y, `${room.name} • игроков ${room.players.length} • ${room.status}`, { fontFamily: "Inter, Arial", fontSize: 17, color: "#f5f7fb" });
      makeButton(this, 745, y + 11, 110, 32, "ВОЙТИ", async () => {
        try {
          await Online.joinRoom(room.id);
        } catch (error) {
          Online.status = error.message;
        }
        this.render();
      }, { fontSize: 14 });
    });

    panel(this, 870, 430, 590, 330, 0.48);
    this.add.text(900, 462, "Текущая комната", { fontFamily: "Inter, Arial", fontSize: 27, fontStyle: "900", color: "#ffffff" });
    const room = Online.currentRoom;
    if (room) {
      this.add.text(900, 505, `${room.name} • ход ${room.turn}`, { fontFamily: "Inter, Arial", fontSize: 19, color: "#ffd166" });
      room.players.forEach((player, index) => {
        this.add.text(900, 545 + index * 32, `${index + 1}. ${player.username} • ур. ${player.summary?.accountLevel || 1}`, { fontFamily: "Inter, Arial", fontSize: 18, color: "#d5deea" });
      });
      makeButton(this, 980, 705, 160, 46, "ГОТОВ", async () => {
        await Online.sendAction("ready", { accountLevel: GameState.data.accountLevel });
        this.render();
      }, { color: 0x244b36, stroke: 0x68d391, fontSize: 17 });
      makeButton(this, 1170, 705, 210, 46, "ОНЛАЙН БОЙ", async () => {
        await Online.sendAction("start", { accountLevel: GameState.data.accountLevel });
        if (!Online.currentRoom?.match) {
          Online.status = "Ждем второго готового игрока";
          this.render();
          return;
        }
        this.scene.start("Battle", { onlineRoomId: room.id });
      }, { color: 0xffbd2e, stroke: 0xffe38a, textColor: "#211304", fontSize: 17 });
    } else {
      this.add.text(900, 515, "Создай комнату или подключись к существующей.", { fontFamily: "Inter, Arial", fontSize: 18, color: "#aab4c3" });
    }

    const firstVersion = Online.versions[0];
    this.add.text(900, 792, firstVersion ? `Последняя версия: ${firstVersion.createdAt.slice(0, 19).replace("T", " ")}` : "Версий отката пока нет.", { fontFamily: "Inter, Arial", fontSize: 17, color: "#aab4c3" });
    if (firstVersion) {
      makeButton(this, 1380, 802, 130, 36, "ОТКАТ", async () => {
        if (!confirm("Откатить профиль к предыдущей версии?")) return;
        try {
          await Online.rollback(firstVersion.id);
        } catch (error) {
          Online.status = error.message;
        }
        this.render();
      }, { color: 0x3a2026, stroke: 0xff6b6b, fontSize: 14 });
    }
  }
  settingRow(x, y, label, options, key) {
    const index = Math.max(0, options.findIndex((item) => item.id === GameState.data.settings[key]));
    const option = options[index] || options[0];
    this.add.text(x, y - 24, label, { fontFamily: "Inter, Arial", fontSize: 18, fontStyle: "800", color: "#93a4b7" });
    panel(this, x, y, 340, 48, 0.72);
    this.add.text(x + 22, y + 13, option.name.toUpperCase(), { fontFamily: "Inter, Arial", fontSize: 20, fontStyle: "900", color: "#f5f7fb" });
    makeButton(this, x + 385, y + 24, 48, 48, "‹", () => this.cycleSetting(key, options, -1), { fontSize: 28 });
    makeButton(this, x + 442, y + 24, 48, 48, "›", () => this.cycleSetting(key, options, 1), { fontSize: 28 });
  }

  countRow(x, y) {
    this.add.text(x, y - 24, "БОЙЦЫ", { fontFamily: "Inter, Arial", fontSize: 18, fontStyle: "800", color: "#93a4b7" });
    panel(this, x, y, 340, 48, 0.72);
    this.add.text(x + 22, y + 13, `${GameState.data.settings.fighters}/${GameState.data.roster.length} НА КОМАНДУ`, { fontFamily: "Inter, Arial", fontSize: 20, fontStyle: "900", color: "#f5f7fb" });
    makeButton(this, x + 385, y + 24, 48, 48, "−", () => this.setFighterCount(-1), { fontSize: 28 });
    makeButton(this, x + 442, y + 24, 48, 48, "+", () => this.setFighterCount(1), { fontSize: 28 });
  }

  statRow(x, y, label, value, color = 0xffd166) {
    panel(this, x, y - 16, 335, 46, 0.38);
    this.add.text(x + 22, y - 2, label, { fontFamily: "Inter, Arial", fontSize: 18, fontStyle: "900", color: "#d5deea" });
    this.add.text(x + 285, y - 2, String(value), { fontFamily: "Inter, Arial", fontSize: 22, fontStyle: "900", color: `#${color.toString(16).padStart(6, "0")}` }).setOrigin(1, 0);
  }

  cycleSetting(key, options, dir) {
    const index = Math.max(0, options.findIndex((item) => item.id === GameState.data.settings[key]));
    GameState.data.settings[key] = options[(index + dir + options.length) % options.length].id;
    GameState.save();
    this.render();
  }

  setFighterCount(dir) {
    GameState.data.settings.fighters = PMath.Clamp((GameState.data.settings.fighters || 3) + dir, 2, Math.min(MAX_ROSTER, GameState.data.roster.length));
    GameState.save();
    this.render();
  }

  fighterCard(x, y, width, fighter, index) {
    normalizeFighterBuild(fighter);
    fighter.equipment = normalizeEquipment(fighter.equipment);
    panel(this, x, y, width, 166, 0.52);
    const artKey = textureOrFallback(this, `char-${fighter.art || ROSTER_ART[index % ROSTER_ART.length]}`, "soldier-red");
    const portrait = this.add.image(x + 70, y + 82, artKey).setScale(0.42);
    this.tweens.add({ targets: portrait, y: y + 78, duration: 900 + index * 120, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    this.add.text(x + 145, y + 18, `${fighter.name} • ${fighter.role}`, { fontFamily: "Inter, Arial", fontSize: 24, fontStyle: "900", color: "#ffffff" });
    this.add.text(x + 145, y + 52, `Ур. ${fighter.level}/${MAX_LEVEL}  XP ${fighter.level >= MAX_LEVEL ? "MAX" : `${fighter.xp}/${xpNeed(fighter.level)}`}`, { fontFamily: "Inter, Arial", fontSize: 16, color: "#aab4c3" });
    this.add.text(x + 145, y + 78, `HP ${fighter.maxHp}  Сила ${fighter.damageBonus || 0}  Броня ${fighter.armor || 0}`, { fontFamily: "Inter, Arial", fontSize: 16, color: "#d5deea" });
    const gearHp = fighterEquipmentBonus(fighter, "armor", "hp") + fighterEquipmentBonus(fighter, "artifact", "hp");
    const gearDamage = fighterEquipmentBonus(fighter, "weapon", "power") + fighterEquipmentBonus(fighter, "artifact", "power");
    const gearCrit = fighterEquipmentBonus(fighter, "weapon", "crit") + fighterEquipmentBonus(fighter, "artifact", "crit");
    this.add.text(x + 145, y + 106, `Экипировка: +${Math.round(gearDamage)} урон  +${Math.round(gearHp)} HP  +${Math.round(gearCrit * 100)}% крит`, { fontFamily: "Inter, Arial", fontSize: 14, color: "#68d391" });
    this.add.text(x + 145, y + 132, `Очки: статы ${fighter.statPoints} • навыки ${fighter.skillPoints}`, { fontFamily: "Inter, Arial", fontSize: 14, color: "#ffd166" });
    this.equipmentSlot(x + 430, y + 26, fighter, "weapon", "Оружие");
    this.equipmentSlot(x + 430, y + 78, fighter, "armor", "Броня");
    this.equipmentSlot(x + 430, y + 130, fighter, "artifact", "Артефакт");
  }

  squadCard(x, y, width, fighter, index) {
    normalizeFighterBuild(fighter);
    fighter.equipment = normalizeEquipment(fighter.equipment);
    panel(this, x, y, width, 166, 0.52);
    const artKey = textureOrFallback(this, `char-${fighter.art || ROSTER_ART[index % ROSTER_ART.length]}`, "soldier-red");
    const portrait = this.add.image(x + 54, y + 84, artKey).setScale(0.32);
    this.tweens.add({ targets: portrait, y: y + 78, duration: 900 + index * 100, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    this.add.text(x + 100, y + 18, `${fighter.name} • ${fighter.role}`, { fontFamily: "Inter, Arial", fontSize: 19, fontStyle: "900", color: "#ffffff", wordWrap: { width: 165 } });
    this.add.text(x + 100, y + 50, `Ур. ${fighter.level}/${MAX_LEVEL}  XP ${fighter.level >= MAX_LEVEL ? "MAX" : `${fighter.xp}/${xpNeed(fighter.level)}`}`, { fontFamily: "Inter, Arial", fontSize: 13, color: "#aab4c3" });
    this.add.text(x + 100, y + 72, `HP ${fighter.maxHp}  Сила ${fighter.damageBonus || 0}`, { fontFamily: "Inter, Arial", fontSize: 13, color: "#d5deea" });
    this.add.text(x + 100, y + 94, `Броня ${fighter.armor || 0}`, { fontFamily: "Inter, Arial", fontSize: 13, color: "#d5deea" });
    this.add.text(x + 100, y + 122, `Статы ${fighter.statPoints} • навыки ${fighter.skillPoints}`, { fontFamily: "Inter, Arial", fontSize: 13, color: "#ffd166" });
    this.equipmentSlot(x + 184, y + 26, fighter, "weapon", "Оружие");
    this.equipmentSlot(x + 184, y + 78, fighter, "armor", "Броня");
    this.equipmentSlot(x + 184, y + 130, fighter, "artifact", "Артефакт");
  }

  equipmentSlot(x, y, fighter, slot, title) {
    const copy = inventoryCopyByUid(normalizeEquipment(fighter.equipment)[slot]);
    const item = copy?.item || null;
    const label = item ? `${item.name} ${enhanceLabel(copy)}` : "пусто";
    const current = normalizeEquipment(fighter.equipment)[slot];
    const hasOptions = inventoryCopiesByType(slot).some((candidate) => candidate.uid === current || !isCopyEquipped(candidate.uid, fighter.id, slot));
    panel(this, x, y - 20, 260, 44, 0.44);
    this.add.text(x + 12, y - 15, title, { fontFamily: "Inter, Arial", fontSize: 10, fontStyle: "900", color: "#93a4b7" });
    if (item) {
      const icon = this.add.image(x + 28, y + 5, `item-${item.id}`).setDisplaySize(40, 40).setInteractive({ useHandCursor: true });
      this.attachItemTooltip(icon, item, copy);
    } else {
      this.add.text(x + 28, y + 5, "+", { fontFamily: "Inter, Arial", fontSize: 24, fontStyle: "900", color: "#4b5b70" }).setOrigin(0.5);
    }
    const selectButton = makeButton(this, x + 140, y + 5, 150, 34, label.length > 15 ? `${label.slice(0, 14)}.` : label, () => {
      this.cycleEquipment(fighter, slot, 1);
    }, actionButtonStyle(hasOptions || Boolean(item), { fontSize: 12 }));
    if (item) this.attachItemTooltip(selectButton, item, copy);
    makeButton(this, x + 236, y + 5, 34, 34, "×", () => {
      if (GameState.unequipItem(fighter.id, slot)) this.render();
    }, actionButtonStyle(Boolean(item), { fontSize: 18, textColor: item ? "#ffd6d6" : "#ff9b9b" }));
  }

  cycleEquipment(fighter, slot, dir) {
    const current = normalizeEquipment(fighter.equipment)[slot];
    const options = [
      null,
      ...inventoryCopiesByType(slot)
        .filter((copy) => copy.uid === current || !isCopyEquipped(copy.uid, fighter.id, slot))
        .map((copy) => copy.uid),
    ];
    const index = Math.max(0, options.indexOf(current));
    GameState.equipItem(fighter.id, slot, options[(index + dir + options.length) % options.length]);
    this.render();
  }

  skillCard(x, y, width, fighter, index) {
    normalizeFighterBuild(fighter);
    panel(this, x, y, width, 118, 0.5);
    const artKey = textureOrFallback(this, `char-${fighter.art || ROSTER_ART[index % ROSTER_ART.length]}`, "soldier-red");
    this.add.image(x + 50, y + 62, artKey).setScale(0.27);
    this.add.text(x + 105, y + 14, `${fighter.name} • ур. ${fighter.level}`, { fontFamily: "Inter, Arial", fontSize: 22, fontStyle: "900", color: "#ffffff" });
    this.add.text(x + 105, y + 42, `Очки статов: ${fighter.statPoints}  •  очки навыков: ${fighter.skillPoints}`, { fontFamily: "Inter, Arial", fontSize: 15, fontStyle: "900", color: "#ffd166" });
    this.statUpgradeButton(x + 108, y + 84, fighter, "health", `HP ${fighter.maxHp}`);
    this.statUpgradeButton(x + 232, y + 84, fighter, "strength", `Сила ${fighter.damageBonus || 0}`);
    this.statUpgradeButton(x + 370, y + 84, fighter, "armor", `Броня ${fighter.armor || 0}`);
    ABILITIES.slice(0, 4).forEach((ability, abilityIndex) => {
      const level = fighter.skills[ability.id] || 0;
      const locked = fighter.level < ability.level;
      const canUpgrade = !locked && fighter.skillPoints > 0 && level < 5;
      makeButton(this, x + 510 + (abilityIndex % 2) * 82, y + 38 + Math.floor(abilityIndex / 2) * 40, 74, 32, locked ? `${ability.level} ур.` : `${ability.icon} ${level}/5`, () => {
        if (GameState.spendSkill(fighter.id, ability.id)) this.render();
      }, actionButtonStyle(canUpgrade, { fontSize: 12 }));
    });
  }

  statUpgradeButton(x, y, fighter, stat, label) {
    const canUpgrade = fighter.statPoints > 0;
    makeButton(this, x, y, 108, 34, `+ ${label}`, () => {
      if (GameState.spendStat(fighter.id, stat)) this.render();
    }, actionButtonStyle(canUpgrade, { fontSize: 13 }));
  }

  missionRow(x, y, mission, width = 330) {
    const state = GameState.data.missions[mission.id];
    const ready = state.progress >= mission.target && !state.claimed;
    panel(this, x, y - 18, width, 58, 0.42);
    this.add.text(x + 20, y, `${mission.title}: ${state.progress}/${mission.target}`, { fontFamily: "Inter, Arial", fontSize: 22, color: ready ? "#68d391" : "#f5f7fb" });
    makeButton(this, x + width - 75, y + 12, 130, 40, state.claimed ? "Готово" : "Забрать", () => {
      if (!ready) return;
      state.claimed = true;
      GameState.data.coins += mission.coins;
      GameState.data.gems += mission.gems;
      GameState.data.stats.coinsEarned += mission.coins;
      GameState.addAccountXp(mission.axp);
      GameState.save();
      this.render();
    }, actionButtonStyle(ready, { fontSize: 17 }));
  }

  itemCard(x, y, item, inventoryMode, copy = null, cardWidth = 270) {
    const entry = ensureInventoryEntry(item.id);
    const state = copy || entry;
    const owned = item.stack ? entry.count > 0 : Boolean(copy || entry.copies.length);
    const canEnhance = item.type === "weapon" || item.type === "armor";
    const chance = upgradeChance(state.enhance || 0);
    const kitCount = GameState.data.inventory.upgrade_kit?.count || 0;
    panel(this, x, y, cardWidth, 112, 0.52);
    const icon = this.add.image(x + 45, y + 56, `item-${item.id}`).setDisplaySize(78, 78).setInteractive({ useHandCursor: true });
    this.attachItemTooltip(icon, item, state);
    this.add.text(x + 92, y + 14, item.name, { fontFamily: "Inter, Arial", fontSize: inventoryMode ? 18 : 17, fontStyle: "900", color: "#ffffff", wordWrap: { width: cardWidth - 190 } });
    const countLabel = item.stack ? `x${entry.count || 0}` : copy ? `экз. ${copy.uid.slice(-4)}` : `в складе ${entry.copies.length}`;
    this.add.text(x + 92, y + 42, `${item.type} • ${canEnhance ? enhanceLabel(state) : countLabel} • ${countLabel}`, { fontFamily: "Inter, Arial", fontSize: 12, color: "#aab4c3", wordWrap: { width: cardWidth - 190 } });
    const priceCurrency = item.currency || "coins";
    const label = inventoryMode ? (canEnhance ? "ЗАТОЧКА" : "НЕТ") : owned && !item.stack ? "Еще" : "Купить";
    const canUseItemButton = inventoryMode
      ? Boolean(owned && canEnhance && state.enhance < MAX_ENHANCE && kitCount > 0)
      : GameState.data[priceCurrency] >= item.cost;
    const buttonWidth = inventoryMode ? 112 : 82;
    makeButton(this, x + cardWidth - buttonWidth / 2 - 12, y + 82, buttonWidth, 34, label, () => {
      if (inventoryMode) return this.upgradeItem(item, copy);
      this.buyItem(item);
    }, actionButtonStyle(canUseItemButton, { fontSize: inventoryMode ? 14 : 15 }));
    if (inventoryMode) {
      const shortInfo = canEnhance ? `шанс ${Math.round(chance * 100)}% • kits ${kitCount}` : "подробности при наведении";
      this.add.text(x + 92, y + 66, shortInfo, { fontFamily: "Inter, Arial", fontSize: 12, color: "#ffd166", wordWrap: { width: cardWidth - 210 } });
    } else {
      this.add.text(x + 92, y + 62, `${item.cost} ${priceCurrency === "coins" ? "мон." : "кр."}`, { fontFamily: "Inter, Arial", fontSize: 13, color: "#ffd166", wordWrap: { width: 122 } });
    }
  }

  attachItemTooltip(target, item, state = {}) {
    target.on("pointerover", (pointer) => this.showItemTooltip(item, state, pointer.x, pointer.y));
    target.on("pointermove", (pointer) => this.moveItemTooltip(pointer.x, pointer.y));
    target.on("pointerout", () => this.hideItemTooltip());
  }

  showItemTooltip(item, state = {}, pointerX = 0, pointerY = 0) {
    this.hideItemTooltip();
    this.itemTooltipTab = GameState.data.activeTab || "battle";
    const lines = this.itemTooltipLines(item, state);
    const width = 470;
    const bg = this.add.graphics();
    const icon = this.add.image(46, 46, `item-${item.id}`).setDisplaySize(62, 62);
    const title = this.add.text(88, 22, `${item.name} ${item.type === "material" ? "" : enhanceLabel(state)}`, {
      fontFamily: "Inter, Arial",
      fontSize: 21,
      fontStyle: "900",
      color: "#ffffff",
      wordWrap: { width: width - 110 },
    });
    const subtitle = this.add.text(88, 50, this.itemTypeLabel(item.type), {
      fontFamily: "Inter, Arial",
      fontSize: 13,
      fontStyle: "800",
      color: "#93a4b7",
    });
    const detailTexts = [];
    let cursorY = 94;
    lines.forEach((line, index) => {
      const text = this.add.text(18, cursorY, line, {
        fontFamily: "Inter, Arial",
        fontSize: index === 0 ? 15 : 13,
        fontStyle: index === 0 ? "900" : "700",
        color: index === 0 ? "#ffd166" : line.startsWith("+") ? "#90cdf4" : "#d5deea",
        wordWrap: { width: width - 36 },
        lineSpacing: 6,
      });
      detailTexts.push(text);
      cursorY += text.height + 12;
    });
    const height = Math.max(170, cursorY + 18);
    bg.fillStyle(0x07111c, 0.97).fillRoundedRect(0, 0, width, height, 8);
    bg.lineStyle(2, item.type === "weapon" ? 0xffbd2e : item.type === "armor" ? 0x70d6ff : item.type === "artifact" ? 0xb68cff : 0x68d391, 0.9).strokeRoundedRect(0, 0, width, height, 8);
    bg.lineStyle(1, 0xffffff, 0.12).strokeRoundedRect(4, 4, width - 8, height - 8, 6);
    const x = PMath.Clamp(pointerX + 22, 16, W - width - 16);
    const y = PMath.Clamp(pointerY + 22, 16, H - height - 16);
    this.itemTooltip = this.add.container(x, y, [bg, icon, title, subtitle, ...detailTexts]).setDepth(10000);
  }

  moveItemTooltip(pointerX = 0, pointerY = 0) {
    if (!this.itemTooltip) return;
    if (this.itemTooltipTab !== (GameState.data.activeTab || "battle")) {
      this.hideItemTooltip();
      return;
    }
    const bounds = this.itemTooltip.getBounds();
    this.itemTooltip.setPosition(PMath.Clamp(pointerX + 22, 16, W - bounds.width - 16), PMath.Clamp(pointerY + 22, 16, H - bounds.height - 16));
  }

  hideItemTooltip() {
    if (this.itemTooltip && !this.itemTooltip.destroyed) this.itemTooltip.destroy();
    this.itemTooltip = null;
    this.itemTooltipTab = null;
  }

  itemTypeLabel(type) {
    return { weapon: "Оружие", armor: "Броня", artifact: "Артефакт", material: "Материал" }[type] || type;
  }

  itemTooltipLines(item, state = {}) {
    const count = state.count ? `Количество: ${state.count}` : state.uid ? `Экземпляр: ${state.uid.slice(-4)}` : "";
    const lines = [];
    if (item.type === "weapon") {
      lines.push(this.itemEffectText(item, state));
      lines.push(`База: +${item.power || 0} урон, +${Math.round((item.critPer || 0) * 100)}% крит за уровень, +${item.radiusPer || 0} радиус за уровень`);
      lines.push("+5: перфоратор, +8 урон и +2% крит");
      lines.push("+10: осколки, +6 радиус");
      lines.push("+15: легенда, +22 урон, +4% крит, +10 радиус");
    } else if (item.type === "armor") {
      lines.push(this.itemEffectText(item, state));
      lines.push(`База: +${item.hp || 0} HP, +${Math.round((item.shieldPer || 0) * 100)}% щит за уровень`);
      lines.push("+5: закалка, +20 HP и +2% щит");
      lines.push("+10: стабилизатор, +36 HP и +3% анти-крит");
      lines.push("+15: бастион, +60 HP, +4% щит, +4% анти-крит");
    } else if (item.type === "artifact") {
      const stats = [
        item.power ? `+${item.power} урон` : "",
        item.hp ? `+${item.hp} HP` : "",
        item.radius ? `+${item.radius} радиус` : "",
        item.crit ? `+${Math.round(item.crit * 100)}% крит` : "",
        item.luck ? `+${Math.round(item.luck * 100)}% шанс добычи` : "",
      ].filter(Boolean).join("  ");
      lines.push(stats || item.bonus || "Особый бонус");
      if (count) lines.push(count);
    } else {
      lines.push(item.bonus || "Материал для улучшения");
      if (count) lines.push(count);
    }
    if (item.cost) lines.push(`Цена: ${item.cost} ${(item.currency || "coins") === "coins" ? "монет" : "кристаллов"}`);
    return lines;
  }

  itemEffectText(item, state) {
    const enhance = Math.min(MAX_ENHANCE, state?.enhance || 0);
    if (item.type === "weapon") {
      const power = itemValue(item, state, "power");
      const crit = Math.round(itemValue(item, state, "crit") * 100);
      const radius = Math.round(itemValue(item, state, "radius"));
      return `+${power} урон  +${crit}% крит  +${radius} радиус`;
    }
    if (item.type === "armor") {
      const hp = itemValue(item, state, "hp");
      const shield = Math.round(itemValue(item, state, "shield") * 100);
      const critResist = Math.round(itemValue(item, state, "critResist") * 100);
      return `+${hp} HP  +${shield}% щит  +${critResist}% анти-крит`;
    }
    return item.bonus || "";
  }

  buyItem(item) {
    const currency = item.currency || "coins";
    if (GameState.data[currency] < item.cost) return;
    GameState.data[currency] -= item.cost;
    GameState.addItem(item.id, 1);
    GameState.save();
    this.render();
  }

  upgradeItem(item, copy = null) {
    if (item.type !== "weapon" && item.type !== "armor") return;
    const entry = ensureInventoryEntry(item.id);
    const state = copy ? entry.copies.find((owned) => owned.uid === copy.uid) : entry.copies[0];
    if (!state) return;
    state.enhance = state.enhance || 0;
    if (state.enhance >= MAX_ENHANCE) return;
    const kit = GameState.data.inventory.upgrade_kit;
    if (!kit?.count) return;
    kit.count--;
    const chance = upgradeChance(state.enhance);
    const success = Math.random() <= chance;
    if (success) state.enhance++;
    if (success && [5, 10, 15].includes(state.enhance)) state.milestone[state.enhance] = true;
    entry.count = entry.copies.length;
    GameState.data.inventory[item.id] = entry;
    state.lastUpgrade = success ? "success" : "fail";
    GameState.save();
    this.render();
  }
}

class BattleScene extends Phaser.Scene {
  constructor() {
    super("Battle");
  }

  init(data = {}) {
    this.onlineRoomId = data.onlineRoomId || null;
  }

  create() {
    this.g = this.add.graphics();
    this.fx = this.add.graphics();
    this.uiLayer = this.add.container(0, 0);
    this.g.setDepth(-80);
    this.fx.setDepth(80);
    this.uiLayer.setDepth(100);
    this.terrain = [];
    this.craters = [];
    this.obstacles = [];
    this.worms = [];
    this.projectiles = [];
    this.pickups = [];
    this.particles = [];
    this.damageTexts = [];
    this.battleBanners = [];
    this.eventCooldown = 0;
    this.decorSeeds = Array.from({ length: 72 }, (_, index) => ({
      x: (index * 137 + 83) % W,
      offset: (index * 47) % 90,
      size: 0.55 + (index % 7) * 0.12,
      sway: 0.4 + (index % 5) * 0.17,
    }));
    this.weatherSeeds = Array.from({ length: 96 }, (_, index) => ({
      x: (index * 71 + 23) % W,
      y: (index * 113 + 41) % H,
      speed: 0.35 + (index % 6) * 0.15,
      size: 1 + (index % 4) * 0.55,
    }));
    this.currentTeam = 0;
    this.currentIndex = [0, 0];
    this.turn = 1;
    this.wind = PMath.FloatBetween(-0.03, 0.03);
    this.winner = null;
    this.onlineMode = Boolean(this.onlineRoomId);
    this.playerTeam = Online.currentRoom?.players?.find((player) => player.id === Online.user?.id)?.team ?? 0;
    this.lastMatchEventId = "";
    this.selectedWeapon = "bazooka";
    this.pointerAiming = false;
    this.mode = GAME_MODES.find((item) => item.id === GameState.data.settings.mode) || GAME_MODES[0];
    this.map = MAPS.find((item) => item.id === GameState.data.settings.map) || MAPS[0];
    this.teamSize = PMath.Clamp(GameState.data.settings.fighters || 3, 2, Math.min(MAX_ROSTER, GameState.data.roster.length));
    this.battleLevel = Math.max(1, Math.round(GameState.data.roster.reduce((s, f) => s + f.level, 0) / GameState.data.roster.length));
    this.roundLimit = PMath.Clamp(5 + Math.floor(this.battleLevel / 2) + (this.mode.rounds || 0), 3, 12);
    this.makeTerrain();
    this.makeObstacles(false);
    this.spawnWorms();
    this.buildUi();
    this.syncOnlineMatch(Online.currentRoom?.match);
    this.matchListener = (event) => this.syncOnlineMatch(event.detail?.match, event.detail?.event);
    if (this.onlineMode) window.addEventListener("pocket-match", this.matchListener);
    this.events.once("shutdown", this.shutdown, this);
    this.spawnPickup(true);
    this.input.on("pointerdown", (p) => this.aimFromPointer(p));
    this.input.on("pointermove", (p) => { if (p.isDown) this.aimFromPointer(p); });
    this.keys = this.input.keyboard?.addKeys("LEFT,RIGHT,A,D,SPACE,ENTER");
    this.input.keyboard?.on("keydown-SPACE", () => this.fire());
    this.input.keyboard?.on("keydown-ENTER", () => this.fire());
    this.lastKeyMove = 0;
  }

  makeTerrain() {
    for (let x = 0; x < W; x++) {
      const amp = this.map?.amp || 1;
      const h = (Math.sin(x * 0.008) * 54 + Math.sin(x * 0.021 + 1.7) * 28 + Math.sin(x * 0.004 + 3) * 36) * amp;
      this.terrain[x] = PMath.Clamp(H * 0.75 + h + PMath.FloatBetween(-3, 3), H * 0.56, H * 0.86);
    }
  }

  makeObstacles(enabled = true) {
    if (!enabled) {
      this.obstacles = [];
      return;
    }
    const map = this.map || MAPS[0];
    const sets = {
      snow: ["sandbags_high", "crates_sand", "tent", "wire_fence", "sandbags_low", "barbed_wire"],
      city: ["crate_wall", "barrel_stack", "x_barricade", "cave_cache", "long_wire", "ladder_cache"],
      factory: ["barrel_stack", "crate_wall", "barrel_line", "x_barricade", "wire_fence", "ladder_cache"],
      desert: ["sandbags_low", "tent", "crates_sand", "wire_fence", "sandbags_high", "barbed_wire"],
      volcano: ["barrel_stack", "x_barricade", "cave_cache", "rock_wire", "barrel_line", "sandbags_high"],
      crystal: ["cave_cache", "rock_wire", "barbed_wire", "long_wire", "crates_sand", "sandbags_low"],
    };
    const obstacleSet = sets[map.id] || ["sandbags_low", "crates_sand", "x_barricade", "wire_fence", "barrel_stack", "rock_wire"];
    const spots = [260, 430, 720, 920, 1160, 1340].map((x, index) => ({
      x,
      key: obstacleSet[index % obstacleSet.length],
    }));
    this.obstacles = spots.map((spot, index) => ({
      ...this.makeObstacleData(spot.x, spot.key, index, map),
    }));
  }

  makeObstacleData(x, key, index, map) {
    const crop = OBSTACLE_CROPS[key] || OBSTACLE_CROPS.sandbags_low;
    const displayW = PMath.Clamp(crop.w * 0.42, 96, 172);
    const displayH = displayW * (crop.h / crop.w);
    const h = PMath.Clamp(displayH * 0.62, 42, 96);
    const w = PMath.Clamp(displayW * 0.72, 72, 142);
    return {
      x,
      w,
      h,
      displayW,
      displayH,
      y: this.terrainY(x) - h,
      spriteY: this.terrainY(x) - displayH * 0.52,
      hp: 110 + index * 14,
      maxHp: 110 + index * 14,
      type: key,
      spriteKey: `obstacle-${key}`,
      color: 0x6b4f2a,
      top: 0xd8c08a,
      accent: map.accent,
    };
  }

  terrainY(x) {
    const ix = PMath.Clamp(Math.round(x), 0, W - 1);
    let y = this.terrain[ix];
    for (const c of this.craters) {
      const dx = ix - c.x;
      if (Math.abs(dx) < c.r) y = Math.max(y, c.y + Math.sqrt(c.r * c.r - dx * dx));
    }
    return y;
  }

  isSolid(x, y) {
    if (x < 0 || x >= W || y < 0 || y >= H) return false;
    if (this.obstacles?.some((o) => o.hp > 0 && x >= o.x - o.w / 2 && x <= o.x + o.w / 2 && y >= o.y && y <= o.y + o.h)) return true;
    return y >= this.terrainY(x);
  }

  spawnWorms() {
    if (this.onlineMode && Online.currentRoom?.match?.fighters?.length) return this.spawnOnlineWorms(Online.currentRoom.match);
    const red = this.slots(150, 610, this.teamSize);
    const enemyCount = this.teamSize;
    const blue = this.slots(980, 1450, enemyCount);
    const friendPool = [
      ...GameState.data.roster.map((f, i) => ({ ...f, art: f.art || ROSTER_ART[i % ROSTER_ART.length] })),
      ...SUPPORT_UNITS.filter((unit) => unit.team === 0),
    ];
    friendPool.slice(0, this.teamSize).forEach((f, i) => this.worms.push(this.makeWorm(0, red[i], f)));
    blue.forEach((x, i) => {
      const c = CLASSES[i % CLASSES.length];
      const support = SUPPORT_UNITS.filter((unit) => unit.team === 1)[i - 3];
      const botData = support || { id: `b${i}`, name: ["Никс", "Кобра", "Вектор", "Шрам", "Гром", "Блиц"][i] || `Бот ${i + 1}`, role: c.role, hat: c.hat, art: BOT_ART[i % BOT_ART.length], kind: "worm", maxHp: c.hp, damageBonus: c.damage, radiusBonus: c.radius, enemy: true };
      this.worms.push(this.makeWorm(1, x, { ...botData, level: this.battleLevel, xp: 0, skill: 0, maxHp: botData.maxHp + this.battleLevel * 8, damageBonus: botData.damageBonus + this.battleLevel * 3 }));
    });
  }

  spawnOnlineWorms(match) {
    const artByTeam = [
      ["rocket", "grenadier", "shotgun"],
      ["purple", "redbomb", "pirate"],
    ];
    match.fighters.forEach((fighter, index) => {
      const art = artByTeam[fighter.team]?.[fighter.slot % 3] || "rocket";
      this.worms.push(this.makeWorm(fighter.team, fighter.x, {
        id: fighter.id,
        name: fighter.name,
        role: fighter.username,
        art,
        kind: "worm",
        level: fighter.level,
        maxHp: fighter.maxHp,
        damageBonus: fighter.level * 3,
        radiusBonus: 0,
        critChance: 0.06 + fighter.level * 0.006,
      }));
    });
  }

  slots(start, end, count) {
    if (count <= 1) return [(start + end) / 2];
    return Array.from({ length: count }, (_, index) => PMath.Linear(start, end, index / (count - 1)));
  }

  makeWorm(team, x, data) {
    normalizeFighterBuild(data);
    const unit = UNIT_TYPES[data.kind || "worm"] || UNIT_TYPES.worm;
    const y = this.terrainY(x) - unit.height;
    const animPrefix = team === 0 ? "red" : "blue";
    const artTexture = textureOrFallback(this, `char-${data.art || "rocket"}`, team === 0 ? "soldier-red" : "soldier-blue");
    const artScale = artTexture.startsWith("char-") ? unit.scale : 0.52;
    const facing = team === 0 ? 1 : -1;
    const sprite = this.add.image(x, y, artTexture).setScale(facing * artScale, artScale);
    sprite.setTint(team === 0 ? 0xd9ecff : 0xffd6d6);
    const animSprite = this.add.sprite(x, y, `${animPrefix}-idle-0`).setScale(facing * 0.58, 0.58).setAlpha(0);
    animSprite.play(`${animPrefix}-idle`);
    const gearHp = team === 0 ? fighterEquipmentBonus(data, "armor", "hp") + fighterEquipmentBonus(data, "artifact", "hp") + GameState.data.boosts.armor * 8 : 0;
    const gearDamage = team === 0 ? fighterEquipmentBonus(data, "weapon", "power") + fighterEquipmentBonus(data, "artifact", "power") : 0;
    const gearRadius = team === 0 ? fighterEquipmentBonus(data, "weapon", "radius") + fighterEquipmentBonus(data, "artifact", "radius") : 0;
    const gearCrit = team === 0 ? fighterEquipmentBonus(data, "weapon", "crit") + fighterEquipmentBonus(data, "artifact", "crit") : 0;
    const gearShield = team === 0 ? fighterEquipmentBonus(data, "armor", "shield") : 0;
    const gearCritResist = team === 0 ? fighterEquipmentBonus(data, "armor", "critResist") : 0;
    const levelCrit = Math.min(0.22, (data.level || 1) * 0.002);
    const skillFocus = data.skills?.focus || 0;
    const skillHeal = data.skills?.heal || 0;
    const skillShield = data.skills?.shield || 0;
    const skillAirstrike = data.skills?.airstrike || 0;
    const armorShield = (data.armor || 0) * 0.005;
    const armorCritResist = (data.armor || 0) * 0.002;
    return { ...data, team, unit, animPrefix, artScale, x, y, vx: 0, vy: 0, hp: data.maxHp + gearHp + skillHeal * 10, maxHp: data.maxHp + gearHp + skillHeal * 10, damageBonus: (data.damageBonus || 0) + gearDamage, radiusBonus: (data.radiusBonus || 0) + gearRadius + skillAirstrike * 3, shieldBonus: gearShield + armorShield + skillShield * 0.01, critResist: gearCritResist + armorCritResist, critChance: PMath.Clamp((data.critChance || 0.06) + levelCrit + gearCrit + skillFocus * 0.015, 0.03, 0.55), alive: true, dying: false, sprite, animSprite, facing, walk: 0, aim: team === 0 ? 45 : 135, power: 58, shield: 0, tempDamage: 0, speedBoost: 0, used: {}, shooting: 0, hitFlash: 0 };
  }

  playWorm(worm, state, force = false) {
    const key = `${worm.animPrefix}-${state}`;
    if (!worm.animSprite?.anims || (!force && worm.animSprite.anims.currentAnim?.key === key)) return;
    worm.animSprite.play(key, true);
  }

  buildUi() {
    this.status = this.add.text(14, 12, "", { fontFamily: "Inter, Arial", fontSize: 16, fontStyle: "900", color: "#ffffff" });
    this.notice = this.add.text(W / 2, H - 24, "Прицелься и стреляй", { fontFamily: "Inter, Arial", fontSize: 15, color: "#f5f7fb", backgroundColor: "rgba(10,12,18,0.55)", padding: { x: 12, y: 7 } }).setOrigin(0.5);
    makeButton(this, W - 74, 28, 118, 36, "База", () => this.scene.start("Boot"), { fontSize: 13 });
    makeButton(this, 64, H - 68, 48, 42, "‹", () => this.moveActive(-1), { fontSize: 28 });
    makeButton(this, 122, H - 68, 48, 42, "›", () => this.moveActive(1), { fontSize: 28 });
    this.weaponButtons = Object.keys(WEAPONS).map((key, i) => makeButton(this, 220 + i * 82, H - 68, 74, 42, WEAPONS[key].icon, () => {
      if (!GameState.data.unlockedWeapons[key]) return;
      this.selectedWeapon = key;
    }, { fontSize: 18, color: GameState.data.unlockedWeapons[key] ? 0x242a36 : 0x151922 }));
    makeButton(this, W - 96, H - 68, 144, 46, "ОГОНЬ", () => this.fire(), { color: 0xffd166, stroke: 0xffef9d, textColor: "#1d1305", fontSize: 18 });
  }

  currentWorm() {
    if (this.onlineMode) {
      const match = Online.currentRoom?.match;
      const active = match?.fighters?.find((fighter) => fighter.alive && fighter.playerId === match.currentPlayerId);
      const synced = active && this.worms.find((w) => w.id === active.id);
      if (synced) return synced;
    }
    const living = this.worms.filter((w) => w.team === this.currentTeam && w.alive);
    if (!living.length) return null;
    this.currentIndex[this.currentTeam] %= living.length;
    return living[this.currentIndex[this.currentTeam]];
  }

  aimFromPointer(p) {
    const w = this.currentWorm();
    if (!w || (this.onlineMode ? !this.isMyOnlineTurn() : w.team !== 0) || this.projectiles.length || this.winner !== null || p.y > H - 104) return;
    const dx = p.x - w.x;
    const dy = w.y - p.y;
    if (Math.abs(dx) > 8) w.facing = dx >= 0 ? 1 : -1;
    w.aim = PMath.Clamp(Math.round((Math.atan2(dy, dx) * 180) / Math.PI), 0, 180);
    w.power = PMath.Clamp(Math.round((Math.hypot(dx, dy) / 230) * 100), 20, 100);
  }

  moveActive(dir) {
    const w = this.currentWorm();
    if (!w || (this.onlineMode ? !this.isMyOnlineTurn() : w.team !== 0) || this.projectiles.length || this.winner !== null) return;
    if (w.unit?.stationary) {
      this.notice.setText(`${w.name}: стационарная техника`);
      return;
    }
    w.facing = dir >= 0 ? 1 : -1;
    w.x = PMath.Clamp(w.x + dir * ((w.unit?.move || 9) + (w.speedBoost || 0)), 16, W - 16);
    w.y = this.terrainY(w.x) - (w.unit?.height || 18);
    w.walk += 0.8;
    if (this.onlineRoomId) Online.sendAction("move", { fighter: w.id, x: Math.round(w.x), y: Math.round(w.y), dir });
  }

  fire(botPlan = null) {
    const w = this.currentWorm();
    if (!w || this.projectiles.length || this.winner !== null) return;
    if (this.onlineMode && !botPlan && !this.isMyOnlineTurn()) {
      this.notice.setText("Сейчас ход другого игрока");
      return;
    }
    const weapon = botPlan?.weapon || WEAPONS[this.selectedWeapon];
    const angle = botPlan?.angle ?? Phaser.Math.DegToRad(w.aim);
    const power = (botPlan?.power ?? w.power / 100);
    w.facing = Math.cos(angle) >= 0 ? 1 : -1;
    w.shooting = 24;
    this.playWorm(w, "shoot", true);
    this.spawnMuzzleFlash(w, angle, weapon.trail);
    const count = weapon.count || 1;
    for (let i = 0; i < count; i++) {
      const spread = count > 1 ? PMath.FloatBetween(-0.14, 0.14) : 0;
      const speed = (6 + power * weapon.speed) * PMath.FloatBetween(0.92, 1.08);
      const muzzle = w.unit?.muzzle || 24;
      this.projectiles.push({ owner: w, weapon, x: w.x + Math.cos(angle + spread) * muzzle, y: w.y - 16 - Math.sin(angle + spread) * muzzle, px: w.x, py: w.y - 16, vx: Math.cos(angle + spread) * speed, vy: -Math.sin(angle + spread) * speed, life: 0 });
    }
    this.notice.setText(`${weapon.name}: снаряд в воздухе`);
    if (!botPlan && this.onlineRoomId) Online.sendAction("fire", { fighter: w.id, weapon: this.selectedWeapon, angle: Math.round(Phaser.Math.RadToDeg(angle)), power: Math.round(power * 100) });
  }

  botTurn() {
    if (this.onlineMode) return;
    const bot = this.currentWorm();
    if (!bot || bot.team !== 1 || this.projectiles.length || this.winner !== null) return;
    const targets = this.worms.filter((w) => w.team === 0 && w.alive);
    const target = targets.sort((a, b) => Phaser.Math.Distance.Between(bot.x, bot.y, a.x, a.y) - Phaser.Math.Distance.Between(bot.x, bot.y, b.x, b.y))[0];
    if (!target) return;
    const dx = target.x - bot.x;
    const dy = bot.y - target.y;
    if (Math.abs(dx) > 270 && !bot.unit?.stationary) {
      bot.facing = Math.sign(dx) || bot.facing;
      bot.x = PMath.Clamp(bot.x + Math.sign(dx) * (26 + (bot.unit?.move || 9)), 16, W - 16);
      bot.y = this.terrainY(bot.x) - (bot.unit?.height || 18);
      bot.walk += 2.2;
    }
    const dist = Phaser.Math.Distance.Between(bot.x, bot.y, target.x, target.y);
    const angle = PMath.Clamp(Math.atan2(dy + dist * 0.22, dx), 0.18, Math.PI - 0.12);
    const power = PMath.Clamp(dist / 650 + PMath.FloatBetween(0.18, 0.32), 0.35, 0.94);
    bot.aim = Phaser.Math.RadToDeg(angle);
    bot.facing = Math.cos(angle) >= 0 ? 1 : -1;
    bot.power = Math.round(power * 100);
    this.notice.setText(`${bot.name} целится...`);
    this.time.delayedCall(680, () => this.fire({ weapon: WEAPONS[Phaser.Math.RND.pick(["bazooka", "grenade", "cluster"])], angle, power }));
  }

  spawnMuzzleFlash(w, angle, color) {
    const muzzle = w.unit?.muzzle || 24;
    const x = w.x + Math.cos(angle) * muzzle;
    const y = w.y - 16 - Math.sin(angle) * muzzle;
    this.particles.push({ type: "flash", x, y, angle, life: 12, maxLife: 12, color, r: 10 });
    for (let i = 0; i < 6; i++) {
      this.particles.push({
        type: "spark",
        x,
        y,
        vx: Math.cos(angle + PMath.FloatBetween(-0.55, 0.55)) * PMath.FloatBetween(2.2, 5.5),
        vy: -Math.sin(angle + PMath.FloatBetween(-0.4, 0.4)) * PMath.FloatBetween(1.2, 3.8),
        life: PMath.Between(14, 24),
        maxLife: 24,
        color,
        r: PMath.FloatBetween(2, 4),
      });
    }
  }

  nextTurn() {
    if (this.onlineMode) {
      this.projectiles = [];
      return;
    }
    this.projectiles = [];
    const living = TEAMS.map((_, team) => this.worms.some((w) => w.team === team && w.alive));
    if (living.filter(Boolean).length === 1) return this.finish(living[0] ? 0 : 1, "Все противники повержены");
    this.currentIndex[this.currentTeam]++;
    this.currentTeam = this.currentTeam === 0 ? 1 : 0;
    this.turn++;
    if (Math.ceil(this.turn / 2) > this.roundLimit) {
      const redHp = this.teamHp(0);
      const blueHp = this.teamHp(1);
      return this.finish(redHp >= blueHp ? 0 : 1, "Лимит раундов исчерпан");
    }
    this.wind = PMath.FloatBetween(-0.035, 0.035);
    if (this.turn % Math.max(1, 4 - (this.mode.pickups || 1)) === 0) this.spawnPickup();
    if (!this.onlineMode && this.turn > 2 && this.turn % 5 === 0) this.triggerBattleEvent();
    if (this.currentTeam === 1) this.time.delayedCall(780, () => this.botTurn());
  }

  teamHp(team) {
    return this.worms.filter((w) => w.team === team && w.alive).reduce((sum, w) => sum + Math.max(0, w.hp), 0);
  }

  triggerBattleEvent() {
    const event = Phaser.Math.RND.pick(BATTLE_EVENTS);
    this.showBattleBanner(event.name, event.id === "meteor" ? "Зона боя стала опаснее" : event.id === "supply" ? "На карту падают бонусы" : "Траектории снарядов изменятся", event.color);
    if (event.id === "supply") {
      this.time.delayedCall(450, () => this.spawnPickup(true));
      this.time.delayedCall(900, () => this.spawnPickup(true));
      return;
    }
    if (event.id === "storm") {
      this.wind = PMath.FloatBetween(-0.09, 0.09);
      for (let i = 0; i < 26; i++) {
        this.particles.push({ type: "spark", x: PMath.Between(80, W - 80), y: PMath.Between(70, 360), vx: this.wind * 80 + PMath.FloatBetween(-1, 1), vy: PMath.FloatBetween(0.2, 1.2), life: PMath.Between(26, 52), maxLife: 52, color: 0x90cdf4, r: PMath.FloatBetween(1, 3) });
      }
      return;
    }
    const x = PMath.Between(180, W - 180);
    const y = this.terrainY(x) - 24;
    for (let i = 0; i < 10; i++) {
      this.particles.push({ type: "spark", x: x + PMath.FloatBetween(-20, 20), y: 70 + i * 32, vx: PMath.FloatBetween(-0.8, 0.8), vy: PMath.FloatBetween(4, 7), life: 40, maxLife: 40, color: 0xff8f3d, r: PMath.FloatBetween(3, 6) });
    }
    this.time.delayedCall(720, () => {
      this.explode({ x, y, owner: { team: -1, name: event.name, damageBonus: 0, radiusBonus: 0, critChance: 0 }, weapon: { name: event.name, radius: 58, damage: 54, trail: 0xff8f3d } });
      this.time.delayedCall(640, () => this.checkBattleOutcome("Тактическое событие решило бой"));
    });
  }

  checkBattleOutcome(reason = "Все противники повержены") {
    if (this.winner !== null || this.onlineMode) return false;
    const living = TEAMS.map((_, team) => this.worms.some((w) => w.team === team && w.alive));
    if (living.filter(Boolean).length === 1) {
      this.finish(living[0] ? 0 : 1, reason);
      return true;
    }
    return false;
  }

  showBattleBanner(title, subtitle = "", color = 0xffd166) {
    const container = this.add.container(W / 2, 118).setDepth(12000);
    const bg = this.add.graphics();
    bg.fillStyle(0x07111c, 0.86).fillRoundedRect(-250, -38, 500, 76, 10);
    bg.lineStyle(2, color, 0.9).strokeRoundedRect(-250, -38, 500, 76, 10);
    const titleText = this.add.text(0, -13, title.toUpperCase(), { fontFamily: "Impact, Inter, Arial", fontSize: 30, fontStyle: "900", color: `#${color.toString(16).padStart(6, "0")}`, stroke: "#02050a", strokeThickness: 5 }).setOrigin(0.5);
    const subtitleText = this.add.text(0, 18, subtitle, { fontFamily: "Inter, Arial", fontSize: 15, fontStyle: "900", color: "#f5f7fb" }).setOrigin(0.5);
    container.add([bg, titleText, subtitleText]);
    this.battleBanners.push({ container, life: 120, maxLife: 120 });
  }

  isMyOnlineTurn() {
    const match = Online.currentRoom?.match;
    return Boolean(this.onlineMode && match && match.currentPlayerId === Online.user?.id && match.winnerTeam === null);
  }

  syncOnlineMatch(match, event = null) {
    if (!this.onlineMode || !match) return;
    this.currentTeam = match.currentTeam;
    this.turn = match.turn;
    this.roundLimit = match.roundLimit || this.roundLimit;
    for (const fighter of match.fighters || []) {
      const worm = this.worms.find((w) => w.id === fighter.id);
      if (!worm) continue;
      worm.hp = fighter.hp;
      worm.maxHp = fighter.maxHp;
      worm.alive = fighter.alive;
      worm.x = fighter.x;
      worm.y = this.terrainY(worm.x) - (worm.unit?.height || 18);
      worm.sprite?.setVisible(fighter.alive);
      worm.animSprite?.setVisible(fighter.alive);
    }
    if (event && event.id !== this.lastMatchEventId) {
      this.lastMatchEventId = event.id;
      if (event.type === "fire") {
        const target = this.worms.find((w) => w.id === event.targetId);
        if (target) {
          this.damageTexts.push({ x: target.x, y: target.y - 62, value: event.damage, critical: event.critical, life: 54, vy: -1.2, color: event.critical ? 0xffd166 : 0xff8f8f });
          this.playWorm(target, target.alive ? "hit" : "death", true);
        }
      }
    }
    if (match.winnerTeam !== null && this.winner === null) {
      this.finishOnline(match.winnerTeam, match.winnerPlayerId === Online.user?.id ? "Ты выиграл сетевой бой" : "Сетевой бой проигран");
    } else {
      this.notice?.setText(this.isMyOnlineTurn() ? "Твой сетевой ход" : "Ждем ход соперника");
    }
  }

  finishOnline(winnerTeam, reason) {
    if (this.winner !== null) return;
    this.winner = winnerTeam;
    const isWin = Online.currentRoom?.match?.winnerPlayerId === Online.user?.id;
    const reward = isWin ? 260 : 90;
    GameState.data.stats.battles++;
    if (isWin) {
      GameState.data.stats.wins++;
      GameState.data.gems += 2;
      GameState.addMission("win", 1);
    } else {
      GameState.data.stats.losses++;
    }
    GameState.data.coins += reward;
    GameState.data.stats.coinsEarned += reward;
    GameState.addAccountXp(isWin ? 160 : 70);
    GameState.save();
    const shade = this.add.rectangle(W / 2, H / 2, W, H, 0x03060a, 0.68);
    panel(this, W / 2 - 210, H / 2 - 108, 420, 216, 0.96);
    this.add.text(W / 2, H / 2 - 70, isWin ? "ОНЛАЙН ПОБЕДА" : "ОНЛАЙН ПОРАЖЕНИЕ", { fontFamily: "Inter, Arial", fontSize: 34, fontStyle: "900", color: isWin ? "#ffd166" : "#ff8f8f" }).setOrigin(0.5);
    this.add.text(W / 2, H / 2 - 22, reason, { fontFamily: "Inter, Arial", fontSize: 16, color: "#aab4c3" }).setOrigin(0.5);
    this.add.text(W / 2, H / 2 + 14, `Награда: +${reward} монет`, { fontFamily: "Inter, Arial", fontSize: 18, color: "#f5f7fb" }).setOrigin(0.5);
    makeButton(this, W / 2, H / 2 + 68, 170, 42, "На главную", () => this.scene.start("Boot"), { color: 0xffd166, textColor: "#1d1305" });
    this.time.delayedCall(4200, () => this.scene.start("Boot"));
  }

  finish(winner, reason) {
    if (this.winner !== null) return;
    this.winner = winner;
    const reward = Math.round((winner === 0 ? 180 + this.battleLevel * 30 : 70 + this.battleLevel * 10) * (this.mode.reward || 1));
    const loot = winner === 0 ? this.rollLoot() : null;
    GameState.data.stats.battles++;
    if (winner === 0) GameState.data.stats.wins++;
    else GameState.data.stats.losses++;
    GameState.data.stats.coinsEarned += reward;
    GameState.data.coins += reward;
    if (loot) GameState.addItem(loot.id, 1);
    GameState.addAccountXp(winner === 0 ? 110 : 45);
    if (winner === 0) {
      GameState.data.gems += 1;
      GameState.addMission("win", 1);
    }
    GameState.save();
    const shade = this.add.rectangle(W / 2, H / 2, W, H, 0x03060a, 0.68);
    this.worms.filter((w) => w.team === winner && w.alive).forEach((w) => this.playWorm(w, "victory", true));
    this.worms.filter((w) => w.team !== winner && w.alive).forEach((w) => this.playWorm(w, "hit", true));
    panel(this, W / 2 - 190, H / 2 - 102, 380, 204, 0.96);
    this.add.text(W / 2, H / 2 - 70, winner === 0 ? "ПОБЕДА" : "ПОРАЖЕНИЕ", { fontFamily: "Inter, Arial", fontSize: 38, fontStyle: "900", color: winner === 0 ? "#ffd166" : "#ff8f8f" }).setOrigin(0.5);
    this.add.text(W / 2, H / 2 - 24, reason, { fontFamily: "Inter, Arial", fontSize: 15, color: "#aab4c3" }).setOrigin(0.5);
    this.add.text(W / 2, H / 2 + 8, `Награда: +${reward} монет`, { fontFamily: "Inter, Arial", fontSize: 17, color: "#f5f7fb" }).setOrigin(0.5);
    if (loot) {
      this.add.image(W / 2 - 86, H / 2 + 42, `item-${loot.id}`).setScale(0.42);
      this.add.text(W / 2 - 50, H / 2 + 31, `Выпало: ${loot.name}`, { fontFamily: "Inter, Arial", fontSize: 16, color: "#ffd166" });
    }
    makeButton(this, W / 2, H / 2 + 62, 160, 40, "На главную", () => this.scene.start("Boot"), { color: 0xffd166, textColor: "#1d1305" });
    this.time.delayedCall(3600, () => this.scene.start("Boot"));
  }

  rollLoot() {
    const artifactLuck = rosterEquipmentBonus("artifact", "luck");
    const chance = PMath.Clamp(0.45 + artifactLuck, 0.45, 0.82);
    if (Math.random() > chance) return null;
    return Phaser.Math.RND.pick(ITEM_CATALOG);
  }

  spawnPickup(force = false) {
    if (!force && this.pickups.length >= 3) return;
    const pool = PICKUPS.filter((pickup) => !pickup.rare || Math.random() < 0.22);
    const p = Phaser.Math.RND.pick(pool.length ? pool : PICKUPS.filter((pickup) => !pickup.rare));
    const x = PMath.Between(120, W - 120);
    this.pickups.push({ ...p, x, y: this.terrainY(x) - 28, born: this.time.now });
  }

  applyPickup(w, p) {
    if (p.id === "mystery") {
      const reward = Phaser.Math.RND.pick(["damage", "heal", "shield", "speed", "coins", "supply"]);
      if (reward === "supply") {
        this.spawnPickup(true);
        this.spawnPickup(true);
        this.showBattleBanner("Двойной сброс", `${w.name} нашел редкий ящик`, 0xb68cff);
      } else {
        this.applyPickup(w, { ...PICKUPS.find((item) => item.id === reward), x: p.x, y: p.y });
        this.showBattleBanner("Редкий бонус", `${w.name}: ${PICKUPS.find((item) => item.id === reward)?.name || "припасы"}`, 0xb68cff);
      }
      return;
    }
    if (p.id === "damage") w.tempDamage = 18;
    if (p.id === "speed") w.speedBoost = 4;
    if (p.id === "shield") w.shield = 0.5;
    if (p.id === "heal") w.hp = Math.min(w.maxHp, w.hp + 40);
    if (p.id === "coins") GameState.data.coins += 35;
    if (w.team === 0) {
      GameState.data.stats.pickups++;
      GameState.addMission("pickup", 1);
    }
    GameState.save();
    this.notice.setText(`${w.name} подобрал: ${p.name}`);
  }

  explode(p) {
    const radius = p.weapon.radius + (p.owner.radiusBonus || 0);
    const damageCap = (p.weapon.damage + (p.owner.damageBonus || 0) + (p.owner.tempDamage || 0)) * (this.mode.damage || 1);
    this.craters.push({ x: p.x, y: p.y, r: radius });
    this.cameras.main.shake(220, 0.008);
    this.cameras.main.flash(90, 255, 226, 143, false);
    this.particles.push({ type: "shockwave", x: p.x, y: p.y, r: 8, life: 34, maxLife: 34, color: p.weapon.trail });
    this.particles.push({ type: "smoke", x: p.x, y: p.y, r: radius * 0.2, life: 72, maxLife: 72, color: 0x111827, vx: 0, vy: -0.18 });
    for (let i = 0; i < 22; i++) {
      const a = PMath.FloatBetween(0, Math.PI * 2);
      const speed = PMath.FloatBetween(1.4, 8.5);
      this.particles.push({
        type: i % 3 === 0 ? "debris" : "spark",
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - PMath.FloatBetween(1.5, 4.2),
        life: PMath.Between(20, 46),
        maxLife: 46,
        color: i % 3 === 0 ? this.map.dirt : p.weapon.trail,
        r: PMath.FloatBetween(2, 5),
      });
    }
    for (const obstacle of this.obstacles || []) {
      if (obstacle.hp <= 0) continue;
      const dist = Phaser.Math.Distance.Between(obstacle.x, obstacle.y + obstacle.h / 2, p.x, p.y);
      if (dist < radius + obstacle.w * 0.5) {
        const hit = Math.max(8, Math.round((1 - dist / (radius + obstacle.w * 0.5)) * damageCap * 0.7));
        obstacle.hp -= hit;
        this.particles.push({ type: "shockwave", x: obstacle.x, y: obstacle.y + obstacle.h / 2, r: 4, life: 20, maxLife: 20, color: obstacle.accent });
        for (let i = 0; i < 8; i++) {
          this.particles.push({ type: "debris", x: obstacle.x + PMath.FloatBetween(-obstacle.w / 2, obstacle.w / 2), y: obstacle.y + PMath.FloatBetween(0, obstacle.h), vx: PMath.FloatBetween(-3, 3), vy: PMath.FloatBetween(-4, -1), life: PMath.Between(18, 34), maxLife: 34, color: obstacle.color, r: PMath.FloatBetween(2, 5) });
        }
      }
    }
    this.obstacles = (this.obstacles || []).filter((obstacle) => {
      if (obstacle.hp > -30) return true;
      obstacle.sprite?.destroy();
      return false;
    });
    let hitCount = 0;
    let criticalCount = 0;
    let killCount = 0;
    for (const w of this.worms) {
      if (!w.alive) continue;
      const dist = Phaser.Math.Distance.Between(w.x, w.y, p.x, p.y);
      if (dist < radius + 42) {
        hitCount++;
        let dmg = Math.max(1, Math.round((1 - dist / (radius + 42)) * damageCap));
        const critical = Math.random() < Math.max(0.01, (p.owner.critChance || 0.06) - (w.critResist || 0));
        if (critical) dmg = Math.round(dmg * 1.75);
        if (critical) criticalCount++;
        if (w.shield) {
          dmg = Math.round(dmg * 0.5);
          w.shield = 0;
        }
        if (w.shieldBonus) dmg = Math.max(1, Math.round(dmg * (1 - PMath.Clamp(w.shieldBonus, 0, 0.45))));
        w.hp -= dmg;
        w.hitFlash = 20;
        this.damageTexts.push({ x: w.x, y: w.y - 62, value: dmg, critical, life: 54, vy: -1.2, color: critical ? 0xffd166 : 0xff8f8f });
        this.playWorm(w, "hit", true);
        w.vx += ((w.x - p.x) / Math.max(dist, 1)) * 5;
        w.vy -= 4;
        if (p.owner.team === 0 && w.team === 1) {
          GameState.data.stats.damage += dmg;
          GameState.addMission("damage", dmg);
          if (critical) {
            GameState.data.stats.crits = (GameState.data.stats.crits || 0) + 1;
            GameState.addMission("crit", 1);
          }
          GameState.addFighterXp(p.owner.id, dmg + 8);
        }
        if (w.hp <= 0 && !w.dying) {
          w.dying = true;
          if (p.owner.team === 0 && w.team === 1) {
            GameState.data.stats.kills = (GameState.data.stats.kills || 0) + 1;
            GameState.addMission("kill", 1);
            killCount++;
          }
          this.playWorm(w, "death", true);
          this.time.delayedCall(520, () => {
            w.alive = false;
            w.sprite.setVisible(false);
            w.animSprite?.setVisible(false);
            w.hpText?.setVisible(false);
            w.nameText?.setVisible(false);
          });
        }
      }
    }
    if (p.owner.team === 0) {
      if (killCount > 0) this.showBattleBanner("Ликвидация", `${p.owner.name}: врагов уничтожено ${killCount}`, 0xff5d5d);
      else if (hitCount >= 3) this.showBattleBanner("Тройное попадание", `Целей задето: ${hitCount}`, 0xffd166);
      else if (hitCount >= 2) this.showBattleBanner("Двойное попадание", `Целей задето: ${hitCount}`, 0xffd166);
      else if (criticalCount > 0) this.showBattleBanner("Критический удар", `${p.owner.name} пробил защиту`, 0xffbd2e);
    }
  }

  update(time) {
    this.updateKeyboard(time);
    this.updatePhysics();
    this.draw(time);
  }

  shutdown() {
    if (this.matchListener) window.removeEventListener("pocket-match", this.matchListener);
  }

  updateKeyboard(time) {
    if (!this.keys || time - this.lastKeyMove < 85) return;
    if (this.keys.LEFT.isDown || this.keys.A.isDown) {
      this.moveActive(-1);
      this.lastKeyMove = time;
    } else if (this.keys.RIGHT.isDown || this.keys.D.isDown) {
      this.moveActive(1);
      this.lastKeyMove = time;
    }
  }

  updatePhysics() {
    for (const w of this.worms) {
      if (!w.alive && !w.dying) {
        w.sprite.setVisible(false);
        w.animSprite?.setVisible(false);
        w.hpText?.setVisible(false);
        w.nameText?.setVisible(false);
        continue;
      }
      if (w.dying) continue;
      if (w.unit?.flying) w.vy += 0.035 * (this.map.gravity || 1);
      else w.vy += 0.28 * (this.map.gravity || 1);
      w.x += w.vx;
      w.y += w.vy;
      w.vx *= 0.87;
      if (w.unit?.flying) {
        const hoverY = this.terrainY(w.x) - (w.unit.height || 110);
        if (w.y > hoverY) {
          w.y = hoverY;
          w.vy *= -0.22;
        }
        if (Math.abs(w.vy) < 0.08) w.y += Math.sin(this.time.now * 0.004 + w.x) * 0.22;
      } else if (this.isSolid(w.x, w.y + (w.unit?.height || 18))) {
        let tries = 0;
        while (this.isSolid(w.x, w.y + (w.unit?.height || 18)) && tries++ < 34) w.y -= 1;
        w.vy = 0;
      }
      w.walk += Math.abs(w.vx) * 0.15;
      if (w.shooting > 0) w.shooting--;
      if (w.hitFlash > 0) w.hitFlash--;
      w.sprite.setPosition(w.x, w.y + Math.sin(w.walk) * 1.4);
      w.animSprite.setPosition(w.x, w.y + Math.sin(w.walk) * 1.4);
      w.sprite.setTint(w.hitFlash > 0 ? 0xfff0c2 : (w.team === 0 ? 0xd9ecff : 0xffd6d6));
      const artScale = (w.artScale || 0.2) + Math.sin(w.walk) * 0.004;
      w.sprite.setScale((w.facing || 1) * artScale * (1 + w.shooting * 0.003), artScale);
      w.animSprite.setScale((w.facing || 1) * 0.58 * (1 + w.shooting * 0.002), 0.58);
      if (w.shooting > 0) this.playWorm(w, "shoot");
      else if (this.currentWorm() === w && this.projectiles.length === 0) this.playWorm(w, "aim");
      else if (Math.abs(w.vx) > 0.2) this.playWorm(w, "walk");
      else this.playWorm(w, "idle");
      if (w.y > H + 80) {
        w.dying = true;
        this.playWorm(w, "death", true);
        this.time.delayedCall(520, () => {
          w.alive = false;
          w.sprite.setVisible(false);
          w.animSprite?.setVisible(false);
          w.hpText?.setVisible(false);
          w.nameText?.setVisible(false);
        });
      }
    }

    if (this.projectiles.length) {
      const next = [];
      for (const p of this.projectiles) {
        p.life++;
        p.vx += this.wind * p.weapon.wind;
        p.vy += p.weapon.gravity * (this.map.gravity || 1);
        p.px = p.x;
        p.py = p.y;
        p.x += p.vx;
        p.y += p.vy;
        if (p.life % 2 === 0) {
          this.particles.push({
            type: "trail",
            x: p.x,
            y: p.y,
            px: p.px,
            py: p.py,
            life: 18,
            maxLife: 18,
            color: p.weapon.trail,
            r: 5,
          });
          this.particles.push({
            type: "smoke",
            x: p.x - p.vx * 0.4,
            y: p.y - p.vy * 0.4,
            vx: PMath.FloatBetween(-0.2, 0.2),
            vy: PMath.FloatBetween(-0.35, -0.05),
            life: 34,
            maxLife: 34,
            color: 0x1f2937,
            r: PMath.FloatBetween(5, 10),
          });
        }
        const hitWorm = this.worms.find((w) => w.alive && w !== p.owner && Phaser.Math.Distance.Between(w.x, w.y, p.x, p.y) < 22);
        const hit = hitWorm || this.isSolid(p.x, p.y) || p.y > H || p.x < -40 || p.x > W + 40 || (p.weapon.fuse && p.life > p.weapon.fuse);
        if (hit) this.explode(p);
        else next.push(p);
      }
      this.projectiles = next;
      if (!this.projectiles.length) this.time.delayedCall(900, () => this.nextTurn());
    }

    for (const w of this.worms) {
      if (!w.alive) continue;
      const pickup = this.pickups.find((p) => Phaser.Math.Distance.Between(w.x, w.y, p.x, p.y) < 34);
      if (pickup) {
        this.applyPickup(w, pickup);
        pickup.sprite?.destroy();
        this.pickups = this.pickups.filter((p) => p !== pickup);
      }
    }
  }

  draw(time) {
    this.g.clear();
    this.fx.clear();
    this.drawWorld(time);
    this.drawAtmosphere(time);
    this.drawAim();
    this.drawPickups(time);
    this.drawActiveHalo(time);
    this.drawProjectiles();
    this.drawParticles();
    this.drawHealthBars();
    this.drawDamageTexts();
    this.drawBattleBanners();
    const active = this.currentWorm();
    const turnLabel = this.onlineMode ? (this.isMyOnlineTurn() ? "Твой онлайн ход" : "Ход соперника") : (this.currentTeam === 0 ? "Твой ход" : "Ход бота");
    this.status.setText(`${this.onlineMode ? "Онлайн" : this.mode.name} • ${this.map.name}   Алые ${Math.round(this.teamHp(0))}   ${turnLabel}   Синие ${Math.round(this.teamHp(1))}   Раунд ${this.onlineMode ? (Online.currentRoom?.match?.round || 1) : Math.ceil(this.turn / 2)}/${this.roundLimit}`);
    if (active) this.notice.setText(this.projectiles.length ? this.notice.text : `${active.name}: угол ${Math.round(active.aim)}° сила ${active.power}%`);
  }

  drawWorld(time) {
    const map = this.map || MAPS[0];
    const hasMapArt = map.background && this.textures.exists(map.background);
    if (hasMapArt) {
      if (!this.mapBackground || this.mapBackground.texture.key !== map.background) {
        this.mapBackground?.destroy();
        this.mapBackground = this.add.image(W / 2, H / 2, map.background).setDisplaySize(W, H).setDepth(-120);
      }
      this.mapBackground.setVisible(true);
      this.g.fillStyle(0x03111f, 0.18).fillRect(0, 0, W, H);
      this.g.fillStyle(0xcfefff, 0.42);
      for (let i = 0; i < 86; i++) {
        const speed = 0.012 + (i % 5) * 0.006;
        const x = (i * 73 + time * speed * 80) % (W + 30) - 15;
        const y = (i * 137 + time * speed * 120) % (H + 30) - 15;
        this.g.fillCircle(x, y, 1 + (i % 3) * 0.55);
      }
      this.g.fillStyle(0x02050a, 0.18).fillRect(0, H - 170, W, 170);
    } else {
      if (this.mapBackground) this.mapBackground.setVisible(false);
      this.g.fillGradientStyle(map.skyTop, map.skyTop, map.skyBottom, map.skyBottom, 1).fillRect(0, 0, W, H);
      this.g.fillStyle(0xffffff, 0.04).fillRect(0, 0, W, H);
      this.g.fillStyle(map.accent, 0.14).fillCircle(W - 250, 118, 165);
      this.g.fillStyle(map.accent, 0.95).fillCircle(W - 250, 118, 52);
      this.g.fillStyle(0xffffff, 0.28);
      for (let i = 0; i < map.clouds; i++) {
        const x = ((i * 225 + 90 + time * 0.006) % (W + 150)) - 75;
        this.g.fillEllipse(x, 75 + (i % 3) * 48, 130, 34).fillEllipse(x + 56, 84 + (i % 3) * 48, 98, 26);
      }
      this.g.lineStyle(1, 0xffffff, 0.05);
      for (let x = -40; x < W + 80; x += 95) this.g.lineBetween(x, 0, x + 120, H);
      this.g.fillStyle(0x396178, 0.22);
      for (let i = 0; i < 4; i++) {
        this.g.beginPath().moveTo(0, 470 + i * 44);
        for (let x = 0; x <= W; x += 120) this.g.lineTo(x, 420 + i * 54 + Math.sin(x * 0.008 + i) * 26);
        this.g.lineTo(W, H).lineTo(0, H).closePath().fillPath();
      }
    }
    if (map.id === "city" || map.id === "factory") {
      this.g.fillStyle(0x111827, 0.28);
      for (let x = 70; x < W; x += 150) this.g.fillRect(x, this.terrainY(x) - 180 - (x % 3) * 22, 82, 190);
    }
    if (map.id === "crystal") {
      this.g.fillStyle(map.accent, 0.22);
      for (let x = 110; x < W; x += 190) this.g.fillTriangle(x, this.terrainY(x) - 5, x + 32, this.terrainY(x) - 120, x + 70, this.terrainY(x) - 5);
    }
    this.g.fillStyle(map.ground, 1).beginPath().moveTo(0, H);
    for (let x = 0; x < W; x += 2) this.g.lineTo(x, this.terrainY(x));
    this.g.lineTo(W, H).closePath().fillPath();
    this.g.fillStyle(0xffffff, 0.11).beginPath().moveTo(0, H);
    for (let x = 0; x < W; x += 3) this.g.lineTo(x, this.terrainY(x) - 5);
    for (let x = W; x >= 0; x -= 3) this.g.lineTo(x, this.terrainY(x) + 8);
    this.g.closePath().fillPath();
    this.g.fillStyle(map.dirt, 1).beginPath().moveTo(0, H);
    for (let x = 0; x < W; x += 2) this.g.lineTo(x, this.terrainY(x) + 12);
    this.g.lineTo(W, H).closePath().fillPath();
    this.g.lineStyle(2, map.accent, 0.45);
    for (let x = 0; x < W; x += 10) {
      const y = this.terrainY(x);
      this.g.beginPath().moveTo(x, y + 1).lineTo(x + 2, y - 7 - ((x * 17) % 8)).strokePath();
    }
    this.g.fillStyle(0x02050a, 0.22).fillRect(0, 0, W, 30);
    this.g.fillStyle(0x02050a, 0.28).fillRect(0, H - 22, W, 22);
    this.g.fillStyle(0x02050a, 0.16).fillRect(0, 0, 34, H);
    this.g.fillStyle(0x02050a, 0.16).fillRect(W - 34, 0, 34, H);
    this.drawTerrainDetails(time, map);
    this.drawObstacles(time);
  }

  drawAtmosphere(time) {
    const map = this.map || MAPS[0];
    const haze = map.id === "snow" ? 0xaeeaff : map.id === "volcano" ? 0xff8f3d : map.id === "crystal" ? 0xd9c6ff : map.accent;
    this.fx.fillStyle(haze, 0.035).fillRect(0, 0, W, H);
    this.fx.fillStyle(0x02050a, 0.18).fillRect(0, 0, W, 72);
    this.fx.fillStyle(0x02050a, 0.22).fillRect(0, H - 86, W, 86);
    this.fx.lineStyle(26, haze, 0.035);
    for (let i = 0; i < 5; i++) {
      const x = ((i * 380 + time * 0.018) % (W + 360)) - 180;
      this.fx.beginPath().moveTo(x, 0).lineTo(x + 180, H * 0.62).strokePath();
    }
    const snowLike = map.id === "snow" || map.id === "crystal" || map.id === "moon";
    for (const seed of this.weatherSeeds) {
      const drift = Math.sin(time * 0.0013 + seed.x) * 18;
      const x = (seed.x + drift + (map.id === "factory" ? time * 0.018 : 0)) % W;
      const y = (seed.y + time * seed.speed * (snowLike ? 0.05 : 0.02)) % H;
      const color = snowLike ? 0xcfefff : map.id === "volcano" ? 0xff8f3d : map.accent;
      const alpha = snowLike ? 0.28 : 0.12;
      this.fx.fillStyle(color, alpha).fillCircle(x, y, seed.size);
    }
  }

  drawTerrainDetails(time, map) {
    for (const seed of this.decorSeeds) {
      const y = this.terrainY(seed.x);
      if (seed.x < 45 || seed.x > W - 45 || y > H - 35) continue;
      const wave = Math.sin(time * 0.002 + seed.offset) * seed.sway;
      if (map.id === "snow") {
        this.g.fillStyle(0xffffff, 0.62).fillEllipse(seed.x, y - 5, 18 * seed.size, 6 * seed.size);
        if (seed.offset % 3 === 0) this.g.fillStyle(0x90cdf4, 0.28).fillTriangle(seed.x - 8, y - 8, seed.x, y - 28 * seed.size, seed.x + 8, y - 8);
      } else if (map.id === "crystal") {
        this.g.fillStyle(map.accent, 0.36).fillTriangle(seed.x - 8, y - 2, seed.x + wave, y - 34 * seed.size, seed.x + 10, y - 2);
        this.g.lineStyle(1, 0xffffff, 0.42).lineBetween(seed.x + wave, y - 30 * seed.size, seed.x + 4, y - 4);
      } else if (map.id === "city" || map.id === "factory") {
        this.g.fillStyle(0x111827, 0.58).fillRect(seed.x - 10, y - 18 * seed.size, 20 * seed.size, 17 * seed.size);
        this.g.fillStyle(map.accent, 0.28).fillRect(seed.x - 7, y - 15 * seed.size, 5, 5);
      } else if (map.id === "volcano") {
        this.g.fillStyle(0xff5d3d, 0.28).fillCircle(seed.x, y - 5, 8 * seed.size);
        this.g.fillStyle(0x1c1917, 0.78).fillCircle(seed.x + 3, y - 3, 6 * seed.size);
      } else {
        this.g.fillStyle(0x0f3b24, 0.45).fillTriangle(seed.x - 7, y, seed.x + wave, y - 24 * seed.size, seed.x + 7, y);
        this.g.fillStyle(map.accent, 0.35).fillCircle(seed.x + 5, y - 13 * seed.size, 2.8 * seed.size);
      }
    }
  }

  drawObstacles(time) {
    for (const o of this.obstacles || []) {
      if (o.hp <= 0) {
        o.sprite?.setVisible(false);
        continue;
      }
      const ratio = PMath.Clamp(o.hp / Math.max(1, o.maxHp), 0, 1);
      const crack = 1 - ratio;
      this.g.fillStyle(0x02050a, 0.28).fillEllipse(o.x, o.y + o.h + 4, o.w * 1.1, 14);
      if (this.textures.exists(o.spriteKey)) {
        if (!o.sprite) {
          o.sprite = this.add.image(o.x, o.spriteY, o.spriteKey).setDepth(-6);
        }
        o.sprite.setPosition(o.x, o.spriteY + Math.sin(time * 0.002 + o.x) * 0.8);
        o.sprite.setDisplaySize(o.displayW, o.displayH);
        o.sprite.setAlpha(0.72 + ratio * 0.28);
        o.sprite.setTint(crack > 0.55 ? 0xffb7a0 : 0xffffff);
        o.sprite.setVisible(true);
        if (crack > 0.18) {
          this.g.lineStyle(2, 0x02050a, 0.38 + crack * 0.32);
          for (let i = 0; i < 3; i++) {
            const sx = o.x - o.w * 0.36 + i * o.w * 0.28;
            this.g.beginPath().moveTo(sx, o.y + 10).lineTo(sx + Math.sin(time * 0.001 + i) * 9, o.y + o.h * (0.45 + i * 0.14)).strokePath();
          }
        }
        continue;
      }
      if (o.type === "crystal") {
        this.g.fillStyle(o.accent, 0.42).fillTriangle(o.x - o.w / 2, o.y + o.h, o.x, o.y - 18, o.x + o.w / 2, o.y + o.h);
        this.g.fillStyle(o.top, 0.72).fillTriangle(o.x - o.w * 0.32, o.y + o.h, o.x + 8, o.y + 8, o.x + o.w * 0.32, o.y + o.h);
      } else if (o.type === "rock") {
        this.g.fillStyle(o.color, 0.95).fillRoundedRect(o.x - o.w / 2, o.y + 8, o.w, o.h - 4, 14);
        this.g.fillStyle(o.top, 0.25).fillCircle(o.x - o.w * 0.16, o.y + 18, o.w * 0.28);
      } else {
        this.g.fillStyle(o.color, 0.95).fillRoundedRect(o.x - o.w / 2, o.y, o.w, o.h, 8);
        this.g.fillStyle(o.top, 0.55).fillRoundedRect(o.x - o.w / 2 + 5, o.y + 5, o.w - 10, 12, 6);
        this.g.lineStyle(2, o.accent, 0.32).strokeRoundedRect(o.x - o.w / 2 + 4, o.y + 4, o.w - 8, o.h - 8, 6);
      }
      if (crack > 0.18) {
        this.g.lineStyle(2, 0x02050a, 0.38 + crack * 0.32);
        for (let i = 0; i < 3; i++) {
          const sx = o.x - o.w * 0.3 + i * o.w * 0.22;
          this.g.beginPath().moveTo(sx, o.y + 12).lineTo(sx + Math.sin(time * 0.001 + i) * 10, o.y + o.h * (0.45 + i * 0.14)).strokePath();
        }
      }
    }
  }

  drawAim() {
    const w = this.currentWorm();
    if (!w || this.projectiles.length || this.winner !== null) return;
    const weapon = WEAPONS[this.selectedWeapon] || WEAPONS.bazooka;
    const angle = Phaser.Math.DegToRad(w.aim);
    const power = w.power / 100;
    const sx = w.x + Math.cos(angle) * (110 + power * 120);
    const sy = w.y - 16 - Math.sin(angle) * (110 + power * 120);
    this.fx.fillStyle(weapon.trail, 0.16).fillCircle(sx, sy, 32);
    this.fx.lineStyle(8, weapon.trail, 0.16).strokeCircle(sx, sy, 20 + Math.sin(this.time.now * 0.008) * 3);
    this.fx.lineStyle(2, 0xffffff, 0.85).strokeCircle(sx, sy, 14);
    this.fx.beginPath().moveTo(sx - 22, sy).lineTo(sx - 7, sy).moveTo(sx + 7, sy).lineTo(sx + 22, sy).moveTo(sx, sy - 22).lineTo(sx, sy - 7).moveTo(sx, sy + 7).lineTo(sx, sy + 22).strokePath();
    this.fx.lineStyle(4, weapon.trail, 0.92).beginPath().moveTo(w.x, w.y - 14).lineTo(w.x + Math.cos(angle) * 60, w.y - 14 - Math.sin(angle) * 60).strokePath();
    this.fx.lineStyle(2, 0xffffff, 0.28).beginPath();
    let px = w.x;
    let py = w.y - 14;
    let vx = Math.cos(angle) * (6 + power * weapon.speed);
    let vy = -Math.sin(angle) * (6 + power * weapon.speed);
    this.fx.moveTo(px, py);
    for (let i = 0; i < 48; i++) {
      vx += this.wind * weapon.wind;
      vy += weapon.gravity;
      px += vx;
      py += vy;
      this.fx.lineTo(px, py);
      if (this.isSolid(px, py) || px < 0 || px > W || py > H) break;
    }
    this.fx.strokePath();
    this.fx.fillStyle(weapon.trail, 0.42);
    for (let i = 1; i < 7; i++) {
      const dotPower = i / 7;
      const dx = w.x + Math.cos(angle) * (36 + dotPower * 96 * power);
      const dy = w.y - 14 - Math.sin(angle) * (36 + dotPower * 96 * power);
      this.fx.fillCircle(dx, dy, 2 + i * 0.25);
    }
  }

  drawPickups(time) {
    for (const p of this.pickups) {
      const y = this.terrainY(p.x) - 28 + Math.sin(time * 0.004) * 5;
      const pulse = 1 + Math.sin(time * 0.008 + p.x) * 0.12;
      this.fx.fillStyle(p.color, 0.12).fillCircle(p.x, y, 48 * pulse);
      this.fx.fillStyle(p.color, 0.26).fillCircle(p.x, y, 34 * pulse);
      this.fx.lineStyle(3, p.color, 0.62 + Math.sin(time * 0.008) * 0.2).strokeCircle(p.x, y, 28 * pulse);
      this.fx.lineStyle(1, 0xffffff, 0.55).strokeCircle(p.x, y, 18 * pulse);
      this.addOrMovePickup(p, y);
    }
  }

  drawActiveHalo(time) {
    const w = this.currentWorm();
    if (!w || !w.alive || this.winner !== null) return;
    const pulse = 1 + Math.sin(time * 0.008) * 0.12;
    const color = w.team === 0 ? 0x68d391 : 0xff8f8f;
    this.fx.fillStyle(color, 0.08).fillCircle(w.x, w.y - 18, 86 * pulse);
    this.fx.fillStyle(color, 0.13).fillEllipse(w.x, w.y + 18, 92 * pulse, 28 * pulse);
    this.fx.lineStyle(3, color, 0.7).strokeEllipse(w.x, w.y + 18, 96 * pulse, 30 * pulse);
    this.fx.lineStyle(2, 0xffffff, 0.28).strokeCircle(w.x, w.y - 12, 54 * pulse);
    this.fx.fillStyle(color, 0.08).fillCircle(w.x, w.y - 12, 62 * pulse);
  }

  drawHealthBars() {
    for (const w of this.worms) {
      if (!w.alive || w.dying) continue;
      const width = PMath.Clamp(74 + (w.maxHp || 100) * 0.12, 74, 120);
      const x = w.x - width / 2;
      const y = w.y - (w.unit?.flying ? 82 : 70);
      const ratio = PMath.Clamp(w.hp / Math.max(1, w.maxHp), 0, 1);
      const fill = ratio > 0.55 ? 0x68d391 : ratio > 0.25 ? 0xffd166 : 0xff5d5d;
      const teamColor = w.team === 0 ? 0x5db5ff : 0xff5d5d;
      this.addOrMoveNameText(w, x + width / 2, y - 17, w.name, teamColor);
      this.fx.fillStyle(0x02050a, 0.38).fillEllipse(x + width / 2, y + 37, width * 0.92, 12);
      this.fx.fillStyle(0x070b12, 0.82).fillRoundedRect(x - 6, y - 5, width + 12, 30, 8);
      this.fx.lineStyle(1, 0xffffff, 0.16).strokeRoundedRect(x - 6, y - 5, width + 12, 30, 8);
      this.fx.fillStyle(0x1b2431, 1).fillRoundedRect(x, y, width, 11, 6);
      this.fx.fillStyle(fill, 0.28).fillRoundedRect(x - 1, y - 1, width * ratio + 2, 13, 6);
      this.fx.fillStyle(fill, 1).fillRoundedRect(x, y, width * ratio, 11, 6);
      this.fx.fillStyle(0xffffff, 0.32).fillRoundedRect(x + 2, y + 2, Math.max(0, width * ratio - 4), 3, 3);
      this.fx.lineStyle(1, 0xffffff, 0.42).strokeRoundedRect(x, y, width, 11, 6);
      this.fx.fillStyle(teamColor, 1).fillCircle(x - 9, y + 5, 5);
      this.addOrMoveHpText(w, x + width / 2, y + 18, `${Math.max(0, Math.round(w.hp))}/${Math.round(w.maxHp)}`);
    }
  }

  addOrMoveNameText(w, x, y, label, color) {
    const textColor = `#${color.toString(16).padStart(6, "0")}`;
    if (!w.nameText) {
      w.nameText = this.add.text(x, y, label, {
        fontFamily: "Inter, Arial",
        fontSize: 15,
        fontStyle: "900",
        color: textColor,
        stroke: "#030711",
        strokeThickness: 5,
      }).setOrigin(0.5);
    }
    w.nameText.setText(label).setPosition(x, y).setColor(textColor).setVisible(true);
  }

  addOrMoveHpText(w, x, y, label) {
    if (!w.hpText) {
      w.hpText = this.add.text(x, y, label, { fontFamily: "Inter, Arial", fontSize: 13, fontStyle: "900", color: "#f5f7fb", stroke: "#070b12", strokeThickness: 3 }).setOrigin(0.5);
    }
    w.hpText.setText(label).setPosition(x, y).setVisible(true);
  }

  drawDamageTexts() {
    this.damageTexts = this.damageTexts.filter((d) => d.life-- > 0);
    for (const d of this.damageTexts) {
      d.y += d.vy;
      const alpha = PMath.Clamp(d.life / 54, 0, 1);
      if (!d.text) {
        if (d.critical) {
          this.particles.push({ type: "flash", x: d.x, y: d.y + 18, angle: -Math.PI / 2, life: 16, maxLife: 16, color: d.color, r: 12 });
        }
        d.text = this.add.text(d.x, d.y, `${d.critical ? "КРИТ " : "-"}${d.value}`, {
          fontFamily: "Inter, Arial",
          fontSize: d.critical ? 30 : 22,
          fontStyle: "900",
          color: `#${d.color.toString(16).padStart(6, "0")}`,
          stroke: "#070b12",
          strokeThickness: d.critical ? 7 : 5,
        }).setOrigin(0.5);
      }
      const scale = d.critical ? 1 + Math.sin(d.life * 0.45) * 0.05 : 1;
      d.text.setPosition(d.x, d.y).setAlpha(alpha).setScale(scale);
      if (d.life <= 1) d.text.destroy();
    }
  }

  drawBattleBanners() {
    this.battleBanners = this.battleBanners.filter((banner) => {
      banner.life--;
      const alpha = PMath.Clamp(banner.life / banner.maxLife, 0, 1);
      banner.container.setAlpha(alpha < 0.28 ? alpha / 0.28 : 1);
      banner.container.setY(118 - Math.sin(alpha * Math.PI) * 8);
      banner.container.setScale(1 + Math.sin(alpha * Math.PI) * 0.025);
      if (banner.life <= 0) {
        banner.container.destroy();
        return false;
      }
      return true;
    });
  }

  addOrMovePickup(p, y) {
    if (!p.sprite) p.sprite = this.add.image(p.x, y, `pickup-${p.id}`).setScale(0.72);
    p.sprite.setPosition(p.x, y);
  }

  drawProjectiles() {
    if (!this.projectileSprites) this.projectileSprites = [];
    this.projectileSprites.forEach((s) => s.destroy());
    this.projectileSprites = [];
    for (const p of this.projectiles) {
      this.fx.lineStyle(18, p.weapon.trail, 0.13).beginPath().moveTo(p.px || p.x, p.py || p.y).lineTo(p.x, p.y).strokePath();
      this.fx.lineStyle(9, p.weapon.trail, 0.34).beginPath().moveTo(p.px || p.x, p.py || p.y).lineTo(p.x, p.y).strokePath();
      this.fx.lineStyle(3, 0xffffff, 0.58).beginPath().moveTo(p.px || p.x, p.py || p.y).lineTo(p.x, p.y).strokePath();
      this.fx.fillStyle(p.weapon.trail, 0.22).fillCircle(p.x, p.y, 30);
      this.fx.fillStyle(p.weapon.trail, 0.42).fillCircle(p.x, p.y, 17);
      this.fx.fillStyle(0xffffff, 0.72).fillCircle(p.x + Math.cos(Math.atan2(p.vy, p.vx)) * 4, p.y + Math.sin(Math.atan2(p.vy, p.vx)) * 4, 5);
      this.projectileSprites.push(this.add.image(p.x, p.y, `weapon-${Object.keys(WEAPONS).find((k) => WEAPONS[k] === p.weapon) || "bazooka"}`).setScale(0.48).setRotation(Math.atan2(p.vy, p.vx)));
    }
  }

  drawParticles() {
    this.particles = this.particles.filter((p) => p.life-- > 0);
    for (const p of this.particles) {
      const maxLife = p.maxLife || 34;
      const alpha = PMath.Clamp(p.life / maxLife, 0, 1);
      if (p.type === "trail") {
        this.fx.lineStyle(p.r, p.color, 0.35 * alpha).beginPath().moveTo(p.px, p.py).lineTo(p.x, p.y).strokePath();
        this.fx.fillStyle(p.color, 0.18 * alpha).fillCircle(p.x, p.y, p.r * 1.4);
      } else if (p.type === "smoke") {
        p.x += p.vx || 0;
        p.y += p.vy || 0;
        p.r += 0.38;
        this.fx.fillStyle(p.color || 0x111827, 0.22 * alpha).fillCircle(p.x, p.y, p.r);
        this.fx.fillStyle(0xffffff, 0.04 * alpha).fillCircle(p.x - p.r * 0.2, p.y - p.r * 0.25, p.r * 0.48);
      } else if (p.type === "spark" || p.type === "debris") {
        p.x += p.vx || 0;
        p.y += p.vy || 0;
        p.vy = (p.vy || 0) + 0.18;
        this.fx.fillStyle(p.color, alpha).fillCircle(p.x, p.y, p.r);
        this.fx.lineStyle(Math.max(1, p.r * 0.7), p.color, alpha).beginPath().moveTo(p.x, p.y).lineTo(p.x - (p.vx || 0) * 2.2, p.y - (p.vy || 0) * 2.2).strokePath();
      } else if (p.type === "flash") {
        const len = 34 * alpha;
        this.fx.fillStyle(p.color, 0.24 * alpha).fillCircle(p.x, p.y, 28 * alpha);
        this.fx.lineStyle(4, 0xffffff, 0.75 * alpha).beginPath().moveTo(p.x, p.y).lineTo(p.x + Math.cos(p.angle) * len, p.y - Math.sin(p.angle) * len).strokePath();
      } else {
        p.r += 3.4;
        this.fx.lineStyle(5, p.color, alpha).strokeCircle(p.x, p.y, p.r);
        this.fx.fillStyle(0x1c1917, 0.24 * alpha).fillCircle(p.x, p.y, p.r * 0.65);
      }
    }
  }
}

window.__game = new Phaser.Game({
  type: CANVAS,
  parent: "game-root",
  width: W,
  height: H,
  backgroundColor: "#070b12",
  scale: {
    mode: Scale.FIT,
    autoCenter: Scale.CENTER_BOTH,
  },
  scene: [BootScene, MenuScene, BattleScene],
});



