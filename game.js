const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const mask = document.createElement("canvas");
const maskCtx = mask.getContext("2d", { willReadFrequently: true });

const ui = {
  mainMenu: document.querySelector("#mainMenu"),
  battleScreen: document.querySelector("#battleScreen"),
  startBattle: document.querySelector("#startBattleBtn"),
  menu: document.querySelector("#menuBtn"),
  coinText: document.querySelector("#coinText"),
  gemText: document.querySelector("#gemText"),
  accountLevelText: document.querySelector("#accountLevelText"),
  rosterList: document.querySelector("#rosterList"),
  shopList: document.querySelector("#shopList"),
  missionList: document.querySelector("#missionList"),
  dailyTitle: document.querySelector("#dailyTitle"),
  dailyInfo: document.querySelector("#dailyInfo"),
  dailyBtn: document.querySelector("#dailyBtn"),
  gameLevelText: document.querySelector("#gameLevelText"),
  roundText: document.querySelector("#roundText"),
  pickupFeed: document.querySelector("#pickupFeed"),
  resultModal: document.querySelector("#resultModal"),
  resultIcon: document.querySelector("#resultIcon"),
  resultKicker: document.querySelector("#resultKicker"),
  resultTitle: document.querySelector("#resultTitle"),
  resultText: document.querySelector("#resultText"),
  resultContinue: document.querySelector("#resultContinueBtn"),
  angle: document.querySelector("#angle"),
  power: document.querySelector("#power"),
  angleValue: document.querySelector("#angleValue"),
  powerValue: document.querySelector("#powerValue"),
  weapon: document.querySelector("#weaponSelect"),
  ability: document.querySelector("#abilitySelect"),
  abilityBtn: document.querySelector("#abilityBtn"),
  xpText: document.querySelector("#xpText"),
  damageUp: document.querySelector("#damageUpBtn"),
  healthUp: document.querySelector("#healthUpBtn"),
  fire: document.querySelector("#fireBtn"),
  left: document.querySelector("#leftBtn"),
  right: document.querySelector("#rightBtn"),
  reset: document.querySelector("#resetBtn"),
  turnText: document.querySelector("#turnText"),
  redScore: document.querySelector("#redScore"),
  blueScore: document.querySelector("#blueScore"),
  notice: document.querySelector("#notice"),
};

const W = 960;
const H = 540;
const GROUND_BASE = 418;
const teams = [
  { name: "Алые", color: "#ff5d5d", accent: "#ffc2c2", dark: "#8f2e36" },
  { name: "Синие", color: "#5db5ff", accent: "#c4e6ff", dark: "#275a91" },
];
const classes = [
  { role: "Штурм", hat: "helmet", bonus: "Урон" },
  { role: "Медик", hat: "cap", bonus: "Здоровье" },
  { role: "Сапер", hat: "visor", bonus: "Радиус" },
];
const weapons = {
  bazooka: { name: "Базука", speed: 19, gravity: 0.19, wind: 1, radius: 52, damage: 70, color: "#141414", trail: "#ffd166", count: 1 },
  grenade: { name: "Граната", speed: 15, gravity: 0.26, wind: 0.62, radius: 64, damage: 76, color: "#44524a", trail: "#a7f3d0", count: 1, fuse: 105 },
  cluster: { name: "Кассета", speed: 17, gravity: 0.2, wind: 0.9, radius: 38, damage: 46, color: "#684c9b", trail: "#d9c6ff", count: 5, fuse: 64 },
  drill: { name: "Бур", speed: 20, gravity: 0.12, wind: 0.35, radius: 34, damage: 52, color: "#c8d0d8", trail: "#90cdf4", count: 1, drill: true },
};
const SAVE_KEY = "pocket-artillery-save-v2";
const abilityBook = [
  { id: "focus", name: "Фокус", level: 2, desc: "следующий выстрел сильнее" },
  { id: "heal", name: "Аптечка", level: 3, desc: "+45 здоровья" },
  { id: "shield", name: "Щит", level: 4, desc: "снижает следующий урон" },
  { id: "airstrike", name: "Авиаудар", level: 5, desc: "удар с неба" },
];
const shopItems = [
  { id: "grenade", type: "weapon", title: "Граната", desc: "Таймер, большой радиус", cost: 120, currency: "coins" },
  { id: "cluster", type: "weapon", title: "Кассета", desc: "Пять малых взрывов", cost: 220, currency: "coins" },
  { id: "drill", type: "weapon", title: "Бур", desc: "Прогрызает землю", cost: 260, currency: "coins" },
  { id: "damageBoost", type: "boost", title: "Боевой модуль", desc: "+3 урона всей команде", cost: 3, currency: "gems" },
  { id: "armorBoost", type: "boost", title: "Бронепластины", desc: "+8 здоровья всей команде", cost: 3, currency: "gems" },
];
const iconMap = {
  bazooka: "B",
  grenade: "G",
  cluster: "K",
  drill: "D",
  focus: "F",
  heal: "+",
  shield: "S",
  airstrike: "A",
  damageBoost: "P",
  armorBoost: "M",
};
const pickupTypes = [
  { id: "damage", name: "Урон", icon: "P", color: "#ff8f3d", duration: 3 },
  { id: "heal", name: "Лечение", icon: "+", color: "#68d391", duration: 0 },
  { id: "shield", name: "Щит", icon: "S", color: "#90cdf4", duration: 2 },
  { id: "speed", name: "Скорость", icon: "V", color: "#d9c6ff", duration: 3 },
  { id: "coins", name: "Монеты", icon: "C", color: "#ffd166", duration: 0 },
];
const missionBook = [
  { id: "dailyDamage", title: "Нанеси 180 урона", desc: "Любым оружием в боях", target: 180, rewardCoins: 140, rewardGems: 1, rewardAccountXp: 80 },
  { id: "winBattle", title: "Выиграй бой", desc: "Победи ботов", target: 1, rewardCoins: 220, rewardGems: 2, rewardAccountXp: 120 },
  { id: "collectPickups", title: "Подбери 3 усиления", desc: "Баффы на поле боя", target: 3, rewardCoins: 120, rewardGems: 1, rewardAccountXp: 70 },
];

let terrainHeights = [];
let craters = [];
let scenery = [];
let worms = [];
let particles = [];
let projectiles = [];
let pickups = [];
let currentTeam = 0;
let currentIndex = [0, 0];
let wind = 0;
let charging = false;
let winner = null;
let cameraShake = 0;
let lastTime = 0;
let dirtPattern = null;
let grassPattern = null;
let frameTime = 0;
let meta = loadMeta();
let battleActive = false;
let battleRewarded = false;
let battleLevel = 1;
let roundLimit = 6;
let turnNumber = 1;
let resultTimer = null;

function defaultMeta() {
  return {
    coins: 260,
    gems: 6,
    cash: 0,
    accountLevel: 1,
    accountXp: 0,
    lastDaily: "",
    unlockedWeapons: { bazooka: true },
    boosts: { damage: 0, armor: 0 },
    roster: [
      { id: "r1", name: "Артем", role: "Штурм", hat: "helmet", level: 1, xp: 0, skill: 0, damageBonus: 6, radiusBonus: 0, maxHp: 100 },
      { id: "r2", name: "Мила", role: "Медик", hat: "cap", level: 1, xp: 0, skill: 0, damageBonus: 0, radiusBonus: 0, maxHp: 118 },
      { id: "r3", name: "Борис", role: "Сапер", hat: "visor", level: 1, xp: 0, skill: 0, damageBonus: 0, radiusBonus: 8, maxHp: 100 },
    ],
    missions: missionBook.reduce((all, mission) => {
      all[mission.id] = { progress: 0, claimed: false };
      return all;
    }, {}),
  };
}

function loadMeta() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    const base = defaultMeta();
    if (!saved) return base;
    return {
      ...base,
      ...saved,
      unlockedWeapons: { ...base.unlockedWeapons, ...(saved.unlockedWeapons || {}) },
      boosts: { ...base.boosts, ...(saved.boosts || {}) },
      roster: base.roster.map((fighter, index) => ({ ...fighter, ...(saved.roster?.[index] || {}) })),
      missions: { ...base.missions, ...(saved.missions || {}) },
    };
  } catch {
    return defaultMeta();
  }
}

function saveMeta() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(meta));
}

function xpNeed(level) {
  return 70 + level * 45;
}

function accountXpNeed(level) {
  return 180 + level * 90;
}

function addAccountXp(amount) {
  meta.accountXp += amount;
  while (meta.accountXp >= accountXpNeed(meta.accountLevel)) {
    meta.accountXp -= accountXpNeed(meta.accountLevel);
    meta.accountLevel++;
    meta.gems += 1;
  }
}

function addMissionProgress(id, amount) {
  const mission = missionBook.find((entry) => entry.id === id);
  const state = meta.missions[id];
  if (!mission || !state || state.claimed) return;
  state.progress = Math.min(mission.target, state.progress + amount);
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function teamPowerLevel() {
  const total = meta.roster.reduce((sum, fighter) => sum + fighter.level, 0);
  return Math.max(1, Math.round(total / meta.roster.length));
}

function currentRound() {
  return Math.ceil(turnNumber / 2);
}

function roundLimitForLevel(level) {
  return clamp(5 + Math.floor(level / 2), 5, 10);
}

function makePattern(colors, size = 96, density = 420) {
  const patternCanvas = document.createElement("canvas");
  const patternCtx = patternCanvas.getContext("2d");
  patternCanvas.width = size;
  patternCanvas.height = size;
  patternCtx.fillStyle = colors[0];
  patternCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < density; i++) {
    const shade = colors[1 + Math.floor(Math.random() * (colors.length - 1))];
    patternCtx.fillStyle = shade;
    patternCtx.globalAlpha = rand(0.12, 0.42);
    patternCtx.beginPath();
    patternCtx.ellipse(rand(0, size), rand(0, size), rand(0.5, 2.8), rand(0.5, 2.2), rand(0, Math.PI), 0, Math.PI * 2);
    patternCtx.fill();
  }
  patternCtx.globalAlpha = 1;
  return ctx.createPattern(patternCanvas, "repeat");
}

function ensurePatterns() {
  if (dirtPattern && grassPattern) return;
  dirtPattern = makePattern(["#6e4329", "#3f281e", "#94643d", "#5b3825", "#b07b46"], 128, 620);
  grassPattern = makePattern(["#4c9a45", "#7ac36a", "#2f6f37", "#9fdd79", "#3e8b42"], 96, 380);
}

function fighterAbilities(fighter) {
  return abilityBook.filter((ability) => fighter.level >= ability.level);
}

function iconBox(id, className = "weapon-icon") {
  return `<span class="${className}">${iconMap[id] || "I"}</span>`;
}

function renderMenu() {
  ui.coinText.textContent = meta.coins;
  ui.gemText.textContent = meta.gems;
  ui.accountLevelText.textContent = `${meta.accountLevel} (${meta.accountXp}/${accountXpNeed(meta.accountLevel)})`;
  ui.rosterList.innerHTML = meta.roster.map((fighter, index) => {
    const abilities = fighterAbilities(fighter);
    const need = xpNeed(fighter.level);
    return `
      <article class="fighter-card">
        <div class="fighter-avatar" data-role="${fighter.role}">${fighter.name[0]}</div>
        <div>
          <h3>${fighter.name} • ${fighter.role}</h3>
          <p>Ур. ${fighter.level} • XP ${fighter.xp}/${need} • очки ${fighter.skill}</p>
          <div class="stat-line">
            <span>Здоровье ${fighter.maxHp + meta.boosts.armor * 8}</span>
            <span>Урон +${fighter.damageBonus + meta.boosts.damage * 3}</span>
            <span>Радиус +${fighter.radiusBonus}</span>
          </div>
          <div class="ability-row">
            ${abilities.length ? abilities.map((ability) => `<span class="ability-chip">${iconBox(ability.id, "skill-icon")} ${ability.name}</span>`).join("") : `<span class="ability-chip">${iconBox("focus", "skill-icon")} навыки с 2 уровня</span>`}
          </div>
        </div>
        <div class="fighter-actions">
          <button class="tiny-action" data-upgrade="${index}" data-kind="damage" ${fighter.skill <= 0 ? "disabled" : ""}>Урон</button>
          <button class="tiny-action" data-upgrade="${index}" data-kind="health" ${fighter.skill <= 0 ? "disabled" : ""}>Здоровье</button>
          <button class="tiny-action" data-train="${index}" ${meta.coins < 80 ? "disabled" : ""}>Тренировка 80</button>
        </div>
      </article>`;
  }).join("");

  ui.shopList.innerHTML = shopItems.map((item) => {
    const owned = item.type === "weapon" ? meta.unlockedWeapons[item.id] : false;
    const canBuy = !owned && meta[item.currency] >= item.cost;
    return `
      <article class="shop-item">
        ${iconBox(item.id)}
        <div>
          <h3>${item.title}</h3>
          <p>${item.desc}</p>
          <p>${owned ? "Куплено" : `${item.cost} ${item.currency === "coins" ? "монет" : "кристаллов"}`}</p>
        </div>
        <div class="shop-actions">
          <button class="tiny-action" data-buy="${item.id}" ${owned || !canBuy ? "disabled" : ""}>${owned ? "Есть" : "Купить"}</button>
        </div>
      </article>`;
  }).join("");

  ui.missionList.innerHTML = missionBook.map((mission) => {
    const state = meta.missions[mission.id] || { progress: 0, claimed: false };
    const ready = state.progress >= mission.target && !state.claimed;
    const width = clamp((state.progress / mission.target) * 100, 0, 100);
    return `
      <article class="mission-item">
        ${iconBox("focus", "skill-icon")}
        <div>
          <h3>${mission.title}</h3>
          <p>${mission.desc}</p>
          <div class="mission-progress"><span style="width:${width}%"></span></div>
          <p>${state.progress}/${mission.target} • +${mission.rewardCoins} монет • +${mission.rewardGems} крист.</p>
        </div>
        <button class="tiny-action" data-claim="${mission.id}" ${ready ? "" : "disabled"}>${state.claimed ? "Готово" : "Забрать"}</button>
      </article>`;
  }).join("");

  const canDaily = meta.lastDaily !== todayKey();
  ui.dailyTitle.textContent = canDaily ? "Награда готова" : "Сегодня уже забрано";
  ui.dailyInfo.textContent = canDaily ? "+120 монет и +2 кристалла" : "Возвращайся завтра за новым бонусом";
  ui.dailyBtn.disabled = !canDaily;
}

function showMenu() {
  battleActive = false;
  if (resultTimer) clearTimeout(resultTimer);
  ui.resultModal.classList.add("hidden");
  ui.battleScreen.classList.add("hidden");
  ui.mainMenu.classList.remove("hidden");
  renderMenu();
}

function showBattle() {
  if (resultTimer) clearTimeout(resultTimer);
  ui.resultModal.classList.add("hidden");
  ui.mainMenu.classList.add("hidden");
  ui.battleScreen.classList.remove("hidden");
  resetGame();
}

function trainFighter(index) {
  if (meta.coins < 80) return;
  meta.coins -= 80;
  addRosterXp(meta.roster[index], 55);
  saveMeta();
  renderMenu();
}

function upgradeRoster(index, kind) {
  const fighter = meta.roster[index];
  if (!fighter || fighter.skill <= 0) return;
  fighter.skill--;
  if (kind === "damage") fighter.damageBonus += 7;
  if (kind === "health") fighter.maxHp += 18;
  saveMeta();
  renderMenu();
}

function buyItem(id) {
  const item = shopItems.find((entry) => entry.id === id);
  if (!item || meta[item.currency] < item.cost) return;
  meta[item.currency] -= item.cost;
  if (item.type === "weapon") meta.unlockedWeapons[item.id] = true;
  if (id === "damageBoost") meta.boosts.damage++;
  if (id === "armorBoost") meta.boosts.armor++;
  saveMeta();
  renderMenu();
}

function claimDaily() {
  if (meta.lastDaily === todayKey()) return;
  meta.coins += 120;
  meta.gems += 2;
  meta.lastDaily = todayKey();
  saveMeta();
  renderMenu();
}

function claimMission(id) {
  const mission = missionBook.find((entry) => entry.id === id);
  const state = meta.missions[id];
  if (!mission || !state || state.claimed || state.progress < mission.target) return;
  state.claimed = true;
  meta.coins += mission.rewardCoins;
  meta.gems += mission.rewardGems;
  addAccountXp(mission.rewardAccountXp);
  saveMeta();
  renderMenu();
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function terrainY(x) {
  const ix = clamp(Math.round(x), 0, W - 1);
  for (const crater of craters) {
    const dx = ix - crater.x;
    if (Math.abs(dx) < crater.r) {
      const cut = Math.sqrt(crater.r * crater.r - dx * dx);
      const y = crater.y + cut;
      if (y > terrainHeights[ix]) return y;
    }
  }
  return terrainHeights[ix];
}

function isSolid(x, y) {
  if (x < 0 || x >= W || y < 0 || y >= H) return false;
  const pixel = maskCtx.getImageData(x | 0, y | 0, 1, 1).data;
  return pixel[3] > 5;
}

function makeTerrain() {
  ensurePatterns();
  terrainHeights = Array.from({ length: W }, (_, x) => {
    const hill = Math.sin(x * 0.012) * 32 + Math.sin(x * 0.031 + 1.7) * 16 + Math.sin(x * 0.006 + 3) * 22;
    return clamp(GROUND_BASE + hill + rand(-2, 2), 335, 476);
  });
  craters = [];
  scenery = [
    ...Array.from({ length: 9 }, (_, i) => {
      const x = 62 + i * 104 + rand(-26, 26);
      return { type: i % 3 === 0 ? "pine" : "tree", x, y: terrainY(x), scale: rand(0.72, 1.18), sway: rand(0, Math.PI * 2) };
    }),
    ...Array.from({ length: 11 }, (_, i) => {
      const x = 34 + i * 86 + rand(-18, 18);
      return { type: "rock", x, y: terrainY(x), scale: rand(0.7, 1.35) };
    }),
  ].sort((a, b) => a.y - b.y);
  rebuildMask();
}

function rebuildMask() {
  mask.width = W;
  mask.height = H;
  maskCtx.clearRect(0, 0, W, H);
  maskCtx.fillStyle = "#fff";
  maskCtx.beginPath();
  maskCtx.moveTo(0, H);
  for (let x = 0; x < W; x++) maskCtx.lineTo(x, terrainHeights[x]);
  maskCtx.lineTo(W, H);
  maskCtx.closePath();
  maskCtx.fill();
  maskCtx.globalCompositeOperation = "destination-out";
  for (const crater of craters) {
    maskCtx.beginPath();
    maskCtx.arc(crater.x, crater.y, crater.r, 0, Math.PI * 2);
    maskCtx.fill();
  }
  maskCtx.globalCompositeOperation = "source-over";
}

function placeWorm(team, x, rosterData = null) {
  const classInfo = rosterData || classes[worms.filter((w) => w.team === team).length % classes.length];
  const level = rosterData?.level || Math.max(1, Math.floor(rand(1, 3)));
  const baseHp = classInfo.role === "Медик" ? 118 : 100;
  const maxHp = (rosterData?.maxHp || baseHp + (level - 1) * 8) + (team === 0 ? meta.boosts.armor * 8 : level * 5);
  const y = terrainY(x) - 15;
  return {
    team,
    metaId: rosterData?.id || null,
    x,
    y,
    vx: 0,
    vy: 0,
    hp: maxHp,
    maxHp,
    level,
    xp: rosterData?.xp || 0,
    skill: rosterData?.skill || 0,
    damageBonus: (rosterData?.damageBonus ?? (classInfo.role === "Штурм" ? 6 : 0)) + (team === 0 ? meta.boosts.damage * 3 : level * 3),
    radiusBonus: rosterData?.radiusBonus ?? (classInfo.role === "Сапер" ? 8 : 0),
    shield: 0,
    charged: false,
    usedAbilities: {},
    alive: true,
    grounded: true,
    role: classInfo.role,
    hat: classInfo.hat,
    name: rosterData?.name || `${teams[team].name[0]}${worms.filter((w) => w.team === team).length + 1}`,
  };
}

function resetGame() {
  makeTerrain();
  worms = [];
  pickups = [];
  const redSpots = [125, 225, 325];
  const blueSpots = [635, 745, 850];
  meta.roster.forEach((fighter, index) => worms.push(placeWorm(0, redSpots[index] + rand(-18, 18), fighter)));
  for (const x of blueSpots) worms.push(placeWorm(1, x + rand(-18, 18)));
  particles = [];
  projectiles = [];
  currentTeam = 0;
  currentIndex = [0, 0];
  wind = rand(-0.025, 0.025);
  winner = null;
  battleActive = true;
  battleRewarded = false;
  battleLevel = teamPowerLevel();
  roundLimit = roundLimitForLevel(battleLevel);
  turnNumber = 1;
  cameraShake = 0;
  ui.angle.value = 45;
  ui.power.value = 58;
  ui.weapon.value = "bazooka";
  refreshWeaponOptions();
  spawnPickup(true);
  updateUI("Выбери оружие, прицелься и жми «Огонь»");
  maybeScheduleBot();
}

function currentWorm() {
  const teamWorms = worms.filter((w) => w.team === currentTeam && w.alive);
  if (!teamWorms.length) return null;
  currentIndex[currentTeam] %= teamWorms.length;
  return teamWorms[currentIndex[currentTeam]];
}

function selectedWeapon() {
  return weapons[ui.weapon.value] || weapons.bazooka;
}

function refreshWeaponOptions() {
  for (const option of ui.weapon.options) {
    option.disabled = !meta.unlockedWeapons[option.value];
  }
  if (!meta.unlockedWeapons[ui.weapon.value]) ui.weapon.value = "bazooka";
}

function refreshAbilityOptions(worm = currentWorm()) {
  ui.ability.innerHTML = "";
  if (!worm) return;
  const abilities = abilityBook.filter((ability) => worm.level >= ability.level);
  if (!abilities.length) {
    ui.ability.innerHTML = `<option value="">Нет навыков</option>`;
    ui.abilityBtn.disabled = true;
    return;
  }
  for (const ability of abilities) {
    const option = document.createElement("option");
    option.value = ability.id;
    option.textContent = worm.usedAbilities?.[ability.id] ? `${iconMap[ability.id]} ${ability.name} использован` : `${iconMap[ability.id]} ${ability.name}`;
    option.disabled = Boolean(worm.usedAbilities?.[ability.id]);
    ui.ability.appendChild(option);
  }
  ui.abilityBtn.disabled = abilities.every((ability) => worm.usedAbilities?.[ability.id]);
}

function addRosterXp(fighter, amount) {
  if (!fighter || amount <= 0) return;
  fighter.xp += amount;
  while (fighter.xp >= xpNeed(fighter.level)) {
    fighter.xp -= xpNeed(fighter.level);
    fighter.level++;
    fighter.skill++;
    fighter.maxHp += 8;
  }
}

function grantXp(worm, amount) {
  if (!worm || !worm.alive || amount <= 0) return;
  const rosterFighter = meta.roster.find((fighter) => fighter.id === worm.metaId);
  if (rosterFighter) {
    const before = rosterFighter.level;
    addRosterXp(rosterFighter, amount);
    Object.assign(worm, {
      level: rosterFighter.level,
      xp: rosterFighter.xp,
      skill: rosterFighter.skill,
      maxHp: rosterFighter.maxHp + meta.boosts.armor * 8,
      damageBonus: rosterFighter.damageBonus + meta.boosts.damage * 3,
      radiusBonus: rosterFighter.radiusBonus,
    });
    if (rosterFighter.level > before) {
      worm.hp = Math.min(worm.maxHp, worm.hp + 28);
      burstText(worm.x, worm.y - 46, `Ур. ${worm.level}!`, "#ffd166");
    }
    meta.coins += Math.max(4, Math.round(amount / 8));
    saveMeta();
    return;
  }
  worm.xp += amount;
  while (worm.xp >= xpNeed(worm.level)) {
    worm.xp -= xpNeed(worm.level);
    worm.level++;
    worm.skill++;
    worm.maxHp += 8;
    worm.hp = Math.min(worm.maxHp, worm.hp + 22);
    burstText(worm.x, worm.y - 46, `Ур. ${worm.level}!`, "#ffd166");
  }
}

function spawnPickup(force = false) {
  if (!battleActive || winner !== null) return;
  if (!force && pickups.length >= 3) return;
  const type = pick(pickupTypes);
  const x = rand(120, W - 120);
  pickups.push({
    ...type,
    x,
    y: terrainY(x) - 24,
    life: 7,
    bob: rand(0, Math.PI * 2),
  });
  ui.pickupFeed.textContent = `На карте появилось усиление: ${type.name}`;
}

function applyPickup(worm, pickup) {
  if (!worm || !pickup) return;
  if (pickup.id === "damage") {
    worm.tempDamage = Math.max(worm.tempDamage || 0, 18);
    worm.buffTurns = Math.max(worm.buffTurns || 0, pickup.duration);
  }
  if (pickup.id === "heal") {
    worm.hp = Math.min(worm.maxHp, worm.hp + 38);
    burstText(worm.x, worm.y - 32, "+38", "#68d391");
  }
  if (pickup.id === "shield") {
    worm.shield = Math.max(worm.shield || 0, 0.5);
    worm.buffTurns = Math.max(worm.buffTurns || 0, pickup.duration);
  }
  if (pickup.id === "speed") {
    worm.speedBoost = Math.max(worm.speedBoost || 0, 3);
    worm.buffTurns = Math.max(worm.buffTurns || 0, pickup.duration);
  }
  if (pickup.id === "coins") {
    meta.coins += 35;
    saveMeta();
    burstText(worm.x, worm.y - 32, "+35C", "#ffd166");
  }
  if (worm.team === 0) {
    addMissionProgress("collectPickups", 1);
    saveMeta();
  }
  ui.pickupFeed.textContent = `${worm.name} подобрал: ${pickup.name}`;
}

function updatePickups() {
  for (const pickup of pickups) {
    pickup.y = terrainY(pickup.x) - 24 + Math.sin(frameTime * 0.004 + pickup.bob) * 5;
    pickup.life -= 1 / 3600;
  }
  const before = pickups.length;
  pickups = pickups.filter((pickup) => pickup.life > 0);
  for (const worm of worms) {
    if (!worm.alive) continue;
    const hit = pickups.find((pickup) => Math.hypot(worm.x - pickup.x, worm.y - pickup.y) < 30);
    if (hit) {
      applyPickup(worm, hit);
      pickups = pickups.filter((pickup) => pickup !== hit);
    }
  }
  if (before > 0 && pickups.length === 0) ui.pickupFeed.textContent = "Усиления появятся на карте";
}

function spendSkill(kind) {
  const worm = currentWorm();
  if (!worm || worm.skill <= 0 || projectiles.length || winner !== null) return;
  worm.skill--;
  if (kind === "damage") {
    worm.damageBonus += 8;
    updateUI(`${worm.name}: урон прокачан`);
  } else {
    worm.maxHp += 18;
    worm.hp = Math.min(worm.maxHp, worm.hp + 30);
    updateUI(`${worm.name}: здоровье прокачано`);
  }
  const fighter = meta.roster.find((entry) => entry.id === worm.metaId);
  if (fighter) {
    fighter.skill = worm.skill;
    if (kind === "damage") fighter.damageBonus += 8;
    if (kind === "health") fighter.maxHp += 18;
    saveMeta();
  }
}

function teamHp(team) {
  return worms.filter((w) => w.team === team && w.alive).reduce((sum, w) => sum + Math.max(0, w.hp), 0);
}

function finishBattle(result, reason) {
  if (winner !== null) return;
  winner = result;
  if (!battleRewarded) {
    battleRewarded = true;
    const reward = winner === 0 ? 160 + battleLevel * 25 : 60 + battleLevel * 10;
    meta.coins += reward;
    addAccountXp(winner === 0 ? 90 + battleLevel * 20 : 35 + battleLevel * 8);
    if (winner === 0) addMissionProgress("winBattle", 1);
    if (winner === 0) meta.gems += 1;
    saveMeta();
  }
  const victory = winner === 0;
  ui.resultIcon.textContent = victory ? "V" : "X";
  ui.resultKicker.textContent = reason;
  ui.resultTitle.textContent = victory ? "Победа" : "Поражение";
  ui.resultText.textContent = victory
    ? `Награда: +${160 + battleLevel * 25} монет и +1 кристалл. Возвращаемся на базу.`
    : `Бой завершён. Утешительная награда: +${60 + battleLevel * 10} монет. Возвращаемся на базу.`;
  ui.resultModal.classList.remove("hidden");
  updateUI(victory ? "Победа! Награда начислена" : "Поражение. Отряд возвращается на базу");
  resultTimer = setTimeout(showMenu, 3600);
}

function decayBuffs() {
  for (const worm of worms) {
    if (!worm.alive || worm.team !== currentTeam) continue;
    if (worm.buffTurns > 0) worm.buffTurns--;
    if (worm.buffTurns <= 0) {
      worm.tempDamage = 0;
      worm.speedBoost = 0;
    }
  }
}

function nextTurn() {
  projectiles = [];
  charging = false;
  const livingTeams = teams.map((_, team) => worms.some((w) => w.team === team && w.alive));
  if (livingTeams.filter(Boolean).length === 1) {
    finishBattle(livingTeams[0] ? 0 : 1, "Все противники повержены");
    return;
  }
  currentIndex[currentTeam]++;
  currentTeam = currentTeam === 0 ? 1 : 0;
  turnNumber++;
  if (currentTeam === 0) decayBuffs();
  if (currentRound() > roundLimit) {
    finishBattle(teamHp(0) >= teamHp(1) ? 0 : 1, "Лимит раундов исчерпан");
    return;
  }
  if (turnNumber % 3 === 0) spawnPickup();
  wind = rand(-0.035, 0.035);
  updateUI(`Ветер ${wind > 0 ? "→" : "←"} ${Math.round(Math.abs(wind) * 1000)}`);
  maybeScheduleBot();
}

function updateUI(message) {
  const redHp = worms.filter((w) => w.team === 0 && w.alive).reduce((sum, w) => sum + Math.max(0, w.hp), 0);
  const blueHp = worms.filter((w) => w.team === 1 && w.alive).reduce((sum, w) => sum + Math.max(0, w.hp), 0);
  const worm = currentWorm();
  ui.redScore.textContent = redHp;
  ui.blueScore.textContent = blueHp;
  ui.turnText.textContent = winner === null ? `Ход ${teams[currentTeam].name}` : `Победа ${teams[winner].name}`;
  ui.notice.textContent = message;
  ui.gameLevelText.textContent = `Уровень боя ${battleLevel}`;
  ui.roundText.textContent = `Раунд ${Math.min(currentRound(), roundLimit)}/${roundLimit}`;
  ui.angleValue.textContent = `${ui.angle.value}°`;
  ui.powerValue.textContent = `${ui.power.value}%`;
  if (worm) {
    const need = xpNeed(worm.level);
    ui.xpText.textContent = `${worm.role} ${worm.name} • Ур. ${worm.level} • XP ${worm.xp}/${need} • очки ${worm.skill}`;
    ui.damageUp.disabled = worm.skill <= 0 || projectiles.length > 0 || winner !== null;
    ui.healthUp.disabled = worm.skill <= 0 || projectiles.length > 0 || winner !== null;
  } else {
    ui.xpText.textContent = "Нет бойцов";
    ui.damageUp.disabled = true;
    ui.healthUp.disabled = true;
  }
  refreshAbilityOptions(worm);
}

function makeProjectile(worm, weapon, angle, power, spread = 0, boost = 1) {
  const chargeBoost = worm.charged ? 1.16 : 1;
  const speed = (6 + power * weapon.speed) * boost * chargeBoost;
  return {
    owner: worm,
    weaponKey: ui.weapon.value,
    weapon,
    x: worm.x + Math.cos(angle + spread) * 20,
    y: worm.y - 13 - Math.sin(angle + spread) * 20,
    vx: Math.cos(angle + spread) * speed,
    vy: -Math.sin(angle + spread) * speed,
    life: 0,
    fuse: weapon.fuse || 0,
    stuck: false,
    charged: worm.charged,
  };
}

function fire(botShot = null) {
  const worm = currentWorm();
  if (!worm || projectiles.length || winner !== null) return;
  const weapon = botShot?.weapon || selectedWeapon();
  const angle = botShot?.angle ?? (Number(ui.angle.value) * Math.PI) / 180;
  const power = botShot?.power ?? Number(ui.power.value) / 100;
  worm.shootPose = 24;
  if (weapon.count > 1) {
    for (let i = 0; i < weapon.count; i++) {
      projectiles.push(makeProjectile(worm, weapon, angle, power, rand(-0.14, 0.14), rand(0.86, 1.08)));
    }
  } else {
    projectiles.push(makeProjectile(worm, weapon, angle, power));
  }
  worm.charged = false;
  updateUI(`${weapon.name}: снаряд в воздухе`);
}

function maybeScheduleBot() {
  if (!battleActive || currentTeam !== 1 || winner !== null || projectiles.length) return;
  setTimeout(botTakeTurn, 800);
}

function botTakeTurn() {
  const bot = currentWorm();
  if (!bot || bot.team !== 1 || projectiles.length || winner !== null) return;
  const targets = worms.filter((w) => w.alive && w.team === 0);
  if (!targets.length) return;
  const target = targets.sort((a, b) => Math.hypot(bot.x - a.x, bot.y - a.y) - Math.hypot(bot.x - b.x, bot.y - b.y))[0];
  const dx = target.x - bot.x;
  const dy = bot.y - target.y;
  const distance = Math.hypot(dx, dy);
  const moveDirection = dx > 0 ? 1 : -1;
  if (distance > 250 && Math.random() > 0.35) {
    bot.walkDir = moveDirection;
    for (let i = 0; i < 4; i++) moveActive(moveDirection);
    bot.walkDir = 0;
  }
  const weapon = weapons[pick(["bazooka", "grenade", "cluster"])];
  const angle = clamp(Math.atan2(dy + distance * 0.22, dx), 0.2, Math.PI - 0.12);
  const power = clamp(distance / 650 + rand(0.18, 0.32), 0.35, 0.94);
  ui.angle.value = Math.round((angle * 180) / Math.PI);
  ui.power.value = Math.round(power * 100);
  bot.aimPose = 35;
  updateUI(`${bot.name} целится...`);
  setTimeout(() => fire({ weapon, angle, power }), 650);
}

function useAbility() {
  const worm = currentWorm();
  if (!worm || projectiles.length || winner !== null) return;
  const abilityId = ui.ability.value;
  const ability = abilityBook.find((entry) => entry.id === abilityId);
  if (!ability || worm.level < ability.level || worm.usedAbilities[abilityId]) return;
  worm.usedAbilities[abilityId] = true;

  if (abilityId === "focus") {
    worm.charged = true;
    updateUI(`${worm.name}: следующий выстрел усилен`);
  }
  if (abilityId === "heal") {
    worm.hp = Math.min(worm.maxHp, worm.hp + 45);
    burstText(worm.x, worm.y - 34, "+45", "#68d391");
    updateUI(`${worm.name}: аптечка использована`);
  }
  if (abilityId === "shield") {
    worm.shield = 0.45;
    burstText(worm.x, worm.y - 34, "Щит", "#90cdf4");
    updateUI(`${worm.name}: щит активирован`);
  }
  if (abilityId === "airstrike") {
    const enemies = worms.filter((target) => target.alive && target.team !== worm.team);
    const target = enemies.sort((a, b) => a.hp - b.hp)[0];
    if (target) {
      projectiles.push({
        owner: worm,
        weaponKey: "airstrike",
        weapon: { ...weapons.bazooka, name: "Авиаудар", radius: 46, damage: 82, wind: 0, gravity: 0.34, trail: "#fff0a8", color: "#20242b" },
        x: target.x - 60,
        y: -20,
        vx: 1.8,
        vy: 5.5,
        life: 0,
        fuse: 0,
        stuck: false,
        charged: true,
      });
      updateUI(`${worm.name}: авиаудар вызван`);
    }
  }
  refreshAbilityOptions(worm);
}

function crater(x, y, r) {
  craters.push({ x, y, r });
  rebuildMask();
}

function burstText(x, y, text, color) {
  particles.push({ x, y, vx: 0, vy: -0.35, life: 58, color, text });
}

function explode(projectile) {
  const { x, y, weapon, owner } = projectile;
  const radius = weapon.radius + (owner?.radiusBonus || 0);
  const damageCap = (weapon.damage + (owner?.damageBonus || 0) + (owner?.tempDamage || 0)) * (projectile.charged ? 1.35 : 1);
  crater(x, y, radius);
  cameraShake = Math.max(cameraShake, radius / 5);
  particles.push({ x, y, vx: 0, vy: 0, life: 26, color: "rgba(255,245,214,0.9)", ring: radius * 0.45, maxRing: radius * 2.35 });
  particles.push({ x, y, vx: 0, vy: -0.15, life: 34, color: "rgba(35,31,27,0.34)", smoke: radius * 0.8 });
  for (let i = 0; i < 44 + radius * 0.35; i++) {
    particles.push({
      x,
      y,
      vx: rand(-4.4, 4.4),
      vy: rand(-6.5, 1.5),
      life: rand(24, 52),
      color: i % 3 === 0 ? "#ffd166" : i % 3 === 1 ? "#ff8f3d" : "#d45d3e",
    });
  }
  let totalXp = 0;
  for (const worm of worms) {
    if (!worm.alive) continue;
    const dx = worm.x - x;
    const dy = worm.y - y;
    const dist = Math.hypot(dx, dy);
    if (dist < radius + 42) {
      let damage = Math.max(1, Math.round((1 - dist / (radius + 42)) * damageCap));
      if (worm.shield) {
        damage = Math.max(1, Math.round(damage * (1 - worm.shield)));
        worm.shield = 0;
      }
      worm.hp -= damage;
      worm.vx += (dx / Math.max(dist, 1)) * (weapon.drill ? 3 : 5);
      worm.vy += (dy / Math.max(dist, 1)) * 4 - 3;
      burstText(worm.x, worm.y - 28, `-${damage}`, "#fff");
      if (owner && owner.team !== worm.team) totalXp += damage + 12;
      if (owner?.team === 0 && worm.team === 1) addMissionProgress("dailyDamage", damage);
      if (worm.hp <= 0) {
        worm.alive = false;
        if (owner && owner.team !== worm.team) totalXp += 40;
        for (let i = 0; i < 20; i++) {
          particles.push({ x: worm.x, y: worm.y, vx: rand(-2, 2), vy: rand(-3, 0), life: rand(18, 34), color: teams[worm.team].color });
        }
      }
    }
  }
  grantXp(owner, Math.round(totalXp / Math.max(1, weapon.count)));
  saveMeta();
}

function scheduleTurnEnd() {
  if (projectiles.length) return;
  setTimeout(nextTurn, 900);
}

function updateWorms() {
  for (const worm of worms) {
    if (!worm.alive) continue;
    worm.vy += 0.28;
    worm.x += worm.vx;
    worm.y += worm.vy;
    worm.vx *= 0.87;
    if (Math.abs(worm.vx) > 0.2) worm.walkCycle = (worm.walkCycle || 0) + Math.abs(worm.vx) * 0.28;
    if (worm.walkDir) worm.walkCycle = (worm.walkCycle || 0) + 0.35;
    if (worm.shootPose > 0) worm.shootPose--;
    if (worm.aimPose > 0) worm.aimPose--;
    if (isSolid(worm.x, worm.y + 15)) {
      let tries = 0;
      while (isSolid(worm.x, worm.y + 15) && tries < 28) {
        worm.y -= 1;
        tries++;
      }
      worm.vy = 0;
      worm.grounded = true;
    } else {
      worm.grounded = false;
    }
    if (worm.y > H + 40 || worm.x < -50 || worm.x > W + 50) worm.alive = false;
  }
}

function updateProjectiles() {
  if (!projectiles.length) return;
  const next = [];
  for (const p of projectiles) {
    p.life++;
    if (!p.stuck) {
      p.vx += wind * p.weapon.wind;
      p.vy += p.weapon.gravity;
      p.x += p.vx;
      p.y += p.vy;
    }
    particles.push({ x: p.x, y: p.y, vx: rand(-0.5, 0.5), vy: rand(-0.5, 0.5), life: 18, color: p.weapon.trail });
    const hitWorm = worms.find((w) => w.alive && w !== p.owner && Math.hypot(w.x - p.x, w.y - p.y) < 18);
    const hitGround = isSolid(p.x, p.y);
    const out = p.y > H || p.x < -40 || p.x > W + 40;
    if (p.weapon.drill && hitGround && p.life < 85) {
      crater(p.x, p.y, 14);
      p.vx *= 0.92;
      p.vy *= 0.74;
      next.push(p);
    } else if (hitWorm || hitGround || out || (p.fuse && p.life > p.fuse)) {
      explode(p);
    } else {
      next.push(p);
    }
  }
  projectiles = next;
  if (!projectiles.length) scheduleTurnEnd();
}

function updateParticles() {
  particles = particles.filter((p) => p.life > 0);
  for (const p of particles) {
    p.life--;
    if (p.ring) p.ring += (p.maxRing - p.ring) * 0.13;
    if (p.smoke) p.smoke += 0.9;
    p.vy += p.text || p.ring || p.smoke ? 0 : 0.12;
    p.x += p.vx;
    p.y += p.vy;
  }
}

function drawSky() {
  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  gradient.addColorStop(0, "#10192a");
  gradient.addColorStop(0.36, "#274862");
  gradient.addColorStop(0.72, "#7d8f8a");
  gradient.addColorStop(1, "#c09b70");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(820, 82, 4, 820, 82, 210);
  glow.addColorStop(0, "rgba(255, 233, 165, 0.78)");
  glow.addColorStop(0.35, "rgba(255, 193, 109, 0.18)");
  glow.addColorStop(1, "rgba(255, 193, 109, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(610, 0, 350, 280);

  ctx.fillStyle = "rgba(255,255,255,0.34)";
  for (let i = 0; i < 8; i++) {
    const x = ((i * 151 + 70 + frameTime * (0.006 + i * 0.001)) % (W + 110)) - 55;
    const y = 44 + (i % 3) * 34;
    ctx.beginPath();
    ctx.ellipse(x, y, 42, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 34, y + 6, 32, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 30, y + 8, 26, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "rgba(255, 209, 102, 0.95)";
  ctx.beginPath();
  ctx.arc(820, 82, 34, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 4; i++) {
    const mountain = ctx.createLinearGradient(0, 215 + i * 20, 0, H);
    mountain.addColorStop(0, `rgba(${50 + i * 18}, ${84 + i * 14}, ${104 + i * 10}, ${0.42 - i * 0.06})`);
    mountain.addColorStop(1, "rgba(17, 24, 39, 0)");
    ctx.fillStyle = mountain;
    ctx.beginPath();
    ctx.moveTo(0, 265 + i * 26);
    for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 250 + i * 30 + Math.sin(x * 0.01 + i + frameTime * 0.00004) * 16);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.fill();
  }

  const vignette = ctx.createRadialGradient(W * 0.5, H * 0.45, 160, W * 0.5, H * 0.5, 620);
  vignette.addColorStop(0, "rgba(255,255,255,0)");
  vignette.addColorStop(1, "rgba(5,8,13,0.42)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);
}

function drawScenery(backLayer) {
  for (const item of scenery) {
    if (backLayer !== (item.type !== "rock")) continue;
    if (item.type === "rock") {
      const rock = ctx.createLinearGradient(item.x - 18, item.y - 18, item.x + 18, item.y + 4);
      rock.addColorStop(0, "#a1acb5");
      rock.addColorStop(0.42, "#6d7782");
      rock.addColorStop(1, "#363f48");
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.beginPath();
      ctx.ellipse(item.x + 3, item.y - 2, 18 * item.scale, 6 * item.scale, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rock;
      ctx.beginPath();
      ctx.ellipse(item.x, item.y - 6 * item.scale, 15 * item.scale, 8 * item.scale, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      ctx.beginPath();
      ctx.ellipse(item.x - 4 * item.scale, item.y - 9 * item.scale, 5 * item.scale, 2 * item.scale, -0.2, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(Math.sin(frameTime * 0.0012 + item.sway) * 0.012);
    ctx.scale(item.scale, item.scale);
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.beginPath();
    ctx.ellipse(6, -2, 25, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    const trunk = ctx.createLinearGradient(-7, -46, 8, -2);
    trunk.addColorStop(0, "#7b4a2a");
    trunk.addColorStop(0.5, "#4a2f22");
    trunk.addColorStop(1, "#2b1b14");
    ctx.fillStyle = trunk;
    ctx.fillRect(-6, -46, 12, 46);
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(-4, -44, 2, 39);
    const foliage = ctx.createRadialGradient(-8, -78, 8, 0, -66, 56);
    foliage.addColorStop(0, item.type === "pine" ? "#5abf7a" : "#70ca68");
    foliage.addColorStop(0.58, item.type === "pine" ? "#276749" : "#2f855a");
    foliage.addColorStop(1, "#153b2c");
    ctx.fillStyle = foliage;
    if (item.type === "pine") {
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(0, -92 + i * 22);
        ctx.lineTo(-28 + i * 5, -44 + i * 13);
        ctx.lineTo(28 - i * 5, -44 + i * 13);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.beginPath();
      ctx.arc(-14, -70, 22, 0, Math.PI * 2);
      ctx.arc(10, -80, 27, 0, Math.PI * 2);
      ctx.arc(24, -58, 21, 0, Math.PI * 2);
      ctx.arc(-2, -54, 25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.beginPath();
      ctx.arc(-12, -79, 12, 0, Math.PI * 2);
      ctx.arc(6, -90, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawTerrain() {
  ctx.save();
  ctx.drawImage(mask, 0, 0);
  ctx.globalCompositeOperation = "source-in";
  const dirt = ctx.createLinearGradient(0, 320, 0, H);
  dirt.addColorStop(0, "#8bd071");
  dirt.addColorStop(0.055, "#4d9e43");
  dirt.addColorStop(0.095, "#8c633d");
  dirt.addColorStop(0.48, "#6a432c");
  dirt.addColorStop(1, "#2c1b16");
  ctx.fillStyle = dirt;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.38;
  ctx.fillStyle = dirtPattern;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  ctx.save();
  ctx.drawImage(mask, 0, 0);
  ctx.globalCompositeOperation = "source-in";
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = grassPattern;
  ctx.fillRect(0, 300, W, 80);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = "rgba(201, 246, 157, 0.72)";
  ctx.lineWidth = 2;
  for (let x = 0; x < W; x += 7) {
    const y = terrainY(x);
    if (y > 320 && (x * 29) % 17 !== 0) {
      const h = 5 + ((x * 17) % 9);
      ctx.beginPath();
      ctx.moveTo(x, y + 1);
      ctx.quadraticCurveTo(x + Math.sin(x) * 2, y - h * 0.55, x + 2, y - h);
      ctx.stroke();
    }
  }
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = "source-over";
  ctx.drawImage(mask, 0, 4);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = "rgba(0,0,0,0.34)";
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x < W; x += 2) {
    const y = terrainY(x);
    if (x === 0) ctx.moveTo(x, y - 1);
    else ctx.lineTo(x, y - 1);
  }
  ctx.stroke();
  ctx.restore();
}

function drawHat(worm) {
  const team = teams[worm.team];
  if (worm.hat === "helmet") {
    ctx.fillStyle = team.dark;
    ctx.beginPath();
    ctx.arc(0, -11, 14, Math.PI, Math.PI * 2);
    ctx.lineTo(15, -8);
    ctx.lineTo(-15, -8);
    ctx.fill();
  } else if (worm.hat === "cap") {
    ctx.fillStyle = "#f5f7fb";
    ctx.fillRect(-11, -18, 22, 7);
    ctx.fillStyle = team.dark;
    ctx.fillRect(2, -15, 18, 4);
  } else {
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(-15, -17, 30, 6);
    ctx.fillStyle = "rgba(16,19,24,0.72)";
    ctx.fillRect(-10, -15, 20, 4);
  }
}

function drawWorm(worm) {
  if (!worm.alive) return;
  const active = worm === currentWorm() && !projectiles.length && winner === null;
  const team = teams[worm.team];
  const facing = currentTeam === worm.team ? (worm.team === 0 ? 1 : -1) : (worm.team === 0 ? 1 : -1);
  const walk = Math.sin(worm.walkCycle || 0);
  const recoil = (worm.shootPose || 0) / 24;
  const aimLift = (worm.aimPose || 0) / 35;
  ctx.save();
  ctx.translate(worm.x, worm.y);
  ctx.scale(facing, 1);
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(4, 15, 23, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-8, 9);
  ctx.lineTo(-15, 18 + walk * 4);
  ctx.moveTo(9, 9);
  ctx.lineTo(16, 18 - walk * 4);
  ctx.stroke();
  const body = ctx.createRadialGradient(-7, -8, 4, 2, 2, 27);
  body.addColorStop(0, team.accent);
  body.addColorStop(0.42, team.color);
  body.addColorStop(1, team.dark);
  ctx.fillStyle = body;
  ctx.strokeStyle = active ? "#fff" : "rgba(0,0,0,0.35)";
  ctx.lineWidth = active ? 3 : 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 13, 0, 0, Math.PI * 2);
  ctx.ellipse(-11, 8, 7, 6, -0.4, 0, Math.PI * 2);
  ctx.ellipse(12, 8, 7, 6, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(10, -1);
  ctx.lineTo(27 - recoil * 7, -7 - aimLift * 6);
  ctx.stroke();
  ctx.fillStyle = "#20242b";
  ctx.save();
  ctx.translate(28 - recoil * 7, -8 - aimLift * 6);
  ctx.rotate(-0.18 - aimLift * 0.15);
  ctx.fillRect(-4, -4, 31, 8);
  ctx.fillStyle = "#9aa4af";
  ctx.fillRect(18, -2, 15, 4);
  ctx.restore();
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.beginPath();
  ctx.ellipse(-7, -7, 6, 3, -0.35, 0, Math.PI * 2);
  ctx.fill();
  drawHat(worm);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(-5, -5, 4, 0, Math.PI * 2);
  ctx.arc(6, -5, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#101318";
  ctx.beginPath();
  ctx.arc(-5, -4, 2, 0, Math.PI * 2);
  ctx.arc(6, -4, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(16,19,24,0.65)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 2, 7, 0.2, Math.PI - 0.2);
  ctx.stroke();
  if (active) {
    ctx.strokeStyle = "rgba(255, 209, 102, 0.62)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 27 + Math.sin(frameTime * 0.006) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (worm.shield) {
    ctx.strokeStyle = "rgba(144, 205, 244, 0.72)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -1, 31, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (worm.charged) {
    ctx.fillStyle = "rgba(255, 209, 102, 0.35)";
    ctx.beginPath();
    ctx.arc(0, 0, 34 + Math.sin(frameTime * 0.01) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  if (worm.tempDamage || worm.speedBoost) {
    ctx.fillStyle = worm.tempDamage ? "#ff8f3d" : "#d9c6ff";
    ctx.beginPath();
    ctx.roundRect(-26, -24, 14, 14, 4);
    ctx.fill();
    ctx.fillStyle = "#101318";
    ctx.font = "950 10px system-ui";
    ctx.textAlign = "center";
    ctx.fillText(worm.tempDamage ? "P" : "V", -19, -13);
  }
  ctx.fillStyle = "#fff";
  ctx.fillRect(-22, -33, 44, 5);
  ctx.fillStyle = team.accent;
  ctx.fillRect(-22, -33, clamp(worm.hp, 0, worm.maxHp) / worm.maxHp * 44, 5);
  ctx.fillStyle = "#fff";
  ctx.font = "800 11px system-ui";
  ctx.textAlign = "center";
  ctx.scale(facing, 1);
  ctx.fillText(`${worm.name} L${worm.level}`, 0, -39);
  if (worm.skill > 0) {
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.arc(18, -20, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawAim() {
  const worm = currentWorm();
  if (!worm || projectiles.length || winner !== null) return;
  const weapon = selectedWeapon();
  const angle = (Number(ui.angle.value) * Math.PI) / 180;
  const power = Number(ui.power.value) / 100;
  const sightX = worm.x + Math.cos(angle) * (110 + power * 120);
  const sightY = worm.y - 13 - Math.sin(angle) * (110 + power * 120);
  ctx.strokeStyle = "rgba(255,255,255,0.82)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sightX, sightY, 14, 0, Math.PI * 2);
  ctx.moveTo(sightX - 22, sightY);
  ctx.lineTo(sightX - 7, sightY);
  ctx.moveTo(sightX + 7, sightY);
  ctx.lineTo(sightX + 22, sightY);
  ctx.moveTo(sightX, sightY - 22);
  ctx.lineTo(sightX, sightY - 7);
  ctx.moveTo(sightX, sightY + 7);
  ctx.lineTo(sightX, sightY + 22);
  ctx.stroke();
  ctx.strokeStyle = weapon.trail;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(worm.x, worm.y - 12);
  ctx.lineTo(worm.x + Math.cos(angle) * (34 + power * 26), worm.y - 12 - Math.sin(angle) * (34 + power * 26));
  ctx.stroke();

  ctx.setLineDash([6, 10]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255,255,255,0.34)";
  ctx.beginPath();
  let px = worm.x;
  let py = worm.y - 13;
  let vx = Math.cos(angle) * (6 + power * weapon.speed);
  let vy = -Math.sin(angle) * (6 + power * weapon.speed);
  ctx.moveTo(px, py);
  for (let i = 0; i < 50; i++) {
    vx += wind * weapon.wind;
    vy += weapon.gravity;
    px += vx;
    py += vy;
    ctx.lineTo(px, py);
    if (py > H || px < 0 || px > W || isSolid(px, py)) break;
  }
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawProjectiles() {
  for (const p of projectiles) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(p.vy, p.vx));
    const aura = ctx.createRadialGradient(0, 0, 1, 0, 0, 22);
    aura.addColorStop(0, p.weapon.trail);
    aura.addColorStop(1, "rgba(255,255,255,0)");
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = p.weapon.color;
    if (p.weapon.drill) {
      const metal = ctx.createLinearGradient(-10, -8, 12, 8);
      metal.addColorStop(0, "#ffffff");
      metal.addColorStop(0.45, p.weapon.color);
      metal.addColorStop(1, "#59636d");
      ctx.fillStyle = metal;
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-8, -7);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, 7);
      ctx.closePath();
      ctx.fill();
    } else if (p.weaponKey === "grenade") {
      const shell = ctx.createLinearGradient(-7, -8, 7, 8);
      shell.addColorStop(0, "#9ab1a2");
      shell.addColorStop(1, "#26352c");
      ctx.fillStyle = shell;
      ctx.fillRect(-6, -6, 12, 12);
      ctx.fillStyle = "#a7f3d0";
      ctx.fillRect(-2, -10, 5, 5);
    } else {
      const shell = ctx.createRadialGradient(-3, -4, 1, 0, 0, 9);
      shell.addColorStop(0, "#fff8d2");
      shell.addColorStop(0.35, p.weapon.color);
      shell.addColorStop(1, "#060606");
      ctx.fillStyle = shell;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.weapon.trail;
      ctx.beginPath();
      ctx.arc(-2, -2, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawPickups() {
  for (const pickup of pickups) {
    ctx.save();
    ctx.translate(pickup.x, pickup.y);
    const pulse = 1 + Math.sin(frameTime * 0.008 + pickup.bob) * 0.06;
    ctx.scale(pulse, pulse);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
    glow.addColorStop(0, pickup.color);
    glow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
    const box = ctx.createLinearGradient(-16, -16, 16, 16);
    box.addColorStop(0, "#ffffff");
    box.addColorStop(0.24, pickup.color);
    box.addColorStop(1, "#151922");
    ctx.fillStyle = box;
    ctx.strokeStyle = "rgba(255,255,255,0.72)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-15, -15, 30, 30, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#0e1218";
    ctx.font = "950 16px system-ui";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(pickup.icon, 0, 1);
    ctx.restore();
  }
}

function drawParticles() {
  for (const p of particles) {
    ctx.globalAlpha = clamp(p.life / 30, 0, 1);
    if (p.text) {
      ctx.fillStyle = p.color;
      ctx.font = "900 16px system-ui";
      ctx.textAlign = "center";
      ctx.fillText(p.text, p.x, p.y);
    } else if (p.ring) {
      ctx.globalAlpha = clamp(p.life / 24, 0, 0.85);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.ring, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.smoke) {
      const smoke = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.smoke);
      smoke.addColorStop(0, p.color);
      smoke.addColorStop(1, "rgba(35,31,27,0)");
      ctx.fillStyle = smoke;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.smoke, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const spark = ctx.createRadialGradient(p.x - 1, p.y - 1, 0.5, p.x, p.y, 5);
      spark.addColorStop(0, "#fff7c2");
      spark.addColorStop(0.45, p.color);
      spark.addColorStop(1, "rgba(255,143,61,0)");
      ctx.fillStyle = spark;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawWind() {
  ctx.fillStyle = "rgba(16,19,24,0.45)";
  ctx.fillRect(W / 2 - 74, 48, 148, 28);
  ctx.fillStyle = "#e7edf7";
  ctx.font = "800 14px system-ui";
  ctx.textAlign = "center";
  ctx.fillText(`ветер ${wind > 0 ? "→" : "←"} ${Math.round(Math.abs(wind) * 1000)} • ${selectedWeapon().name}`, W / 2, 67);
}

function drawColorGrade() {
  const sunlight = ctx.createLinearGradient(680, 0, 120, H);
  sunlight.addColorStop(0, "rgba(255, 226, 160, 0.18)");
  sunlight.addColorStop(0.42, "rgba(255, 226, 160, 0.04)");
  sunlight.addColorStop(1, "rgba(24, 34, 48, 0.18)");
  ctx.fillStyle = sunlight;
  ctx.fillRect(0, 0, W, H);

  const vignette = ctx.createRadialGradient(W / 2, H / 2, 190, W / 2, H / 2, 610);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,0.28)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);
}

function render() {
  ctx.save();
  if (cameraShake > 0) {
    ctx.translate(rand(-cameraShake, cameraShake), rand(-cameraShake, cameraShake));
    cameraShake *= 0.82;
  }
  drawSky();
  drawScenery(true);
  drawTerrain();
  drawScenery(false);
  drawAim();
  drawPickups();
  for (const worm of worms) drawWorm(worm);
  drawProjectiles();
  drawParticles();
  drawColorGrade();
  drawWind();
  ctx.restore();
}

function tick(time) {
  const delta = Math.min(32, time - lastTime);
  lastTime = time;
  frameTime = time;
  if (delta >= 0) {
    updateWorms();
    updateProjectiles();
    updatePickups();
    updateParticles();
  }
  render();
  requestAnimationFrame(tick);
}

function moveActive(direction) {
  const worm = currentWorm();
  if (!worm || projectiles.length || winner !== null) return;
  worm.x = clamp(worm.x + direction * (8 + worm.level * 0.5 + (worm.speedBoost || 0)), 12, W - 12);
  worm.y = terrainY(worm.x) - 15;
}

function pointToGame(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * W,
    y: ((clientY - rect.top) / rect.height) * H,
  };
}

function aimAt(clientX, clientY) {
  const worm = currentWorm();
  if (!worm || projectiles.length || winner !== null) return;
  const p = pointToGame(clientX, clientY);
  const dx = p.x - worm.x;
  const dy = worm.y - 13 - p.y;
  const angle = clamp(Math.round((Math.atan2(dy, dx) * 180) / Math.PI), 0, 180);
  const power = clamp(Math.round((Math.hypot(dx, dy) / 230) * 100), 20, 100);
  ui.angle.value = angle;
  ui.power.value = power;
  updateUI("Прицел настроен");
}

canvas.addEventListener("pointerdown", (event) => {
  charging = true;
  aimAt(event.clientX, event.clientY);
});

canvas.addEventListener("pointermove", (event) => {
  if (charging) aimAt(event.clientX, event.clientY);
});

canvas.addEventListener("pointerup", () => {
  charging = false;
});

ui.angle.addEventListener("input", () => updateUI("Угол изменен"));
ui.power.addEventListener("input", () => updateUI("Сила изменена"));
ui.weapon.addEventListener("change", () => updateUI(`Выбрано: ${selectedWeapon().name}`));
ui.abilityBtn.addEventListener("click", useAbility);
ui.damageUp.addEventListener("click", () => spendSkill("damage"));
ui.healthUp.addEventListener("click", () => spendSkill("health"));
ui.fire.addEventListener("click", fire);
ui.reset.addEventListener("click", resetGame);
ui.menu.addEventListener("click", showMenu);
ui.resultContinue.addEventListener("click", showMenu);
ui.startBattle.addEventListener("click", showBattle);
ui.dailyBtn.addEventListener("click", claimDaily);
ui.rosterList.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.upgrade) upgradeRoster(Number(button.dataset.upgrade), button.dataset.kind);
  if (button.dataset.train) trainFighter(Number(button.dataset.train));
});
ui.shopList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-buy]");
  if (button) buyItem(button.dataset.buy);
});
ui.missionList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-claim]");
  if (button) claimMission(button.dataset.claim);
});
ui.left.addEventListener("click", () => moveActive(-1));
ui.right.addEventListener("click", () => moveActive(1));

window.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") moveActive(-1);
  if (event.key === "ArrowRight") moveActive(1);
  if (event.key === " " || event.key === "Enter") fire();
  if (event.key === "1") ui.weapon.value = "bazooka";
  if (event.key === "2") ui.weapon.value = "grenade";
  if (event.key === "3") ui.weapon.value = "cluster";
  if (event.key === "4") ui.weapon.value = "drill";
  if (battleActive) updateUI(`Выбрано: ${selectedWeapon().name}`);
});

makeTerrain();
renderMenu();
requestAnimationFrame(tick);
