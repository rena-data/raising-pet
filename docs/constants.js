/* constants.js - 상수, 통신, 유틸리티 */

/* ══════════════════════════════════════════════════════
   GLOBAL STATE INITIALIZATION
   ══════════════════════════════════════════════════════ */
window._currentDifficulty = "normal";
window._currentAnimal = "hamster";
window._actionPlaying = false;
window._lastGrowthStage = null;
window._lastRenderedMood = null;
window._lastRenderedAge = null;
window._bubbleTimer = null;
window._bubbleHideTimer = null;
window._bubbleFirstTimer = null;
window._lastBubbleMsg = "";
window._decayTimer = null;
window._decayStats = { hunger: 50, happiness: 50, cleanliness: 50 };
window._bubbleAnimal = null;
window._bubbleMood = null;
window._bubbleHunger = null;
window._bubbleHappiness = null;
window._bubbleCleanliness = null;
window._selectedAnimal = "hamster";
window._selectedDifficulty = "normal";
window._currentSaveKey = null;
window._dailyChallengeMode = false;
window._dailyChallengeDate = "";
window._leaderboardTab = "all";
window._lastRenderedStats = null;

/* ══════════════════════════════════════════════════════
   STREAMLIT COMMUNICATION
   ══════════════════════════════════════════════════════ */
function stMsg(type, data) { window.parent.postMessage(Object.assign({ isStreamlitMessage: true, type }, data), "*"); }
function stInit()       { stMsg("streamlit:componentReady", { apiVersion: 1 }); }
function stSetHeight(h) { stMsg("streamlit:setFrameHeight", { height: h }); }
function stSetValue(v)  { stMsg("streamlit:setComponentValue", { value: v }); }
function sendAction(action, extra) { stSetValue(Object.assign({ action, ts: Date.now() }, extra || {})); }

/* ══════════════════════════════════════════════════════
   ANIMAL CONSTANTS
   ══════════════════════════════════════════════════════ */
const ANIMAL_EMOJIS = { hamster:"🐹", rabbit:"🐰", cat:"🐱", dog:"🐶", human:"👦" };
const ANIMAL_NAMES = { hamster:"햄스터", rabbit:"토끼", cat:"고양이", dog:"강아지", human:"아이" };
const ANIMAL_DESCS = {
  hamster: "통통하고 볼주머니가 귀여운 햄스터!",
  rabbit:  "긴 귀와 솜뭉치 꼬리의 토끼!",
  cat:     "도도하고 사랑스러운 고양이!",
  dog:     "충성스럽고 활발한 강아지!",
  human:   "호기심 많고 장난꾸러기인 5~7세 남자아이!",
};

/* ══════════════════════════════════════════════════════
   PALETTES PER ANIMAL & MOOD
   ══════════════════════════════════════════════════════ */
const AP = {
  hamster: {
    happy:  {furL:"#FFE4B5",furM:"#F5C67A",furD:"#D4A04E",belly:"#FFFAF0",cheek:"#FFB6C1",earIn:"#FFAABB"},
    normal: {furL:"#FFE0A0",furM:"#EDBA6A",furD:"#C99A45",belly:"#FFF8EC",cheek:"#FFD0D8",earIn:"#FFBBCC"},
    sad:    {furL:"#E8D5A8",furM:"#D0B070",furD:"#A88840",belly:"#F5EDE0",cheek:"#D4A0A0",earIn:"#CCAAAA"},
    dead:   {furL:"#D8CDB8",furM:"#B8A888",furD:"#908060",belly:"#E8E0D5",cheek:"#C0B0B0",earIn:"#BBAAAA"},
  },
  rabbit: {
    happy:  {furL:"#FFFFFF",furM:"#F5EDE5",furD:"#D8C8B8",belly:"#FFFFFF",cheek:"#FFD0D8",earIn:"#FFB0C0"},
    normal: {furL:"#FFF8F0",furM:"#EDE2D8",furD:"#C8B8A8",belly:"#FFFEF8",cheek:"#FFC8D0",earIn:"#FFAABC"},
    sad:    {furL:"#F0E8E0",furM:"#D8CCC0",furD:"#B0A090",belly:"#F5F0E8",cheek:"#D8B0B0",earIn:"#CCAAAA"},
    dead:   {furL:"#E0D8D0",furM:"#C0B8A8",furD:"#989080",belly:"#E8E0D8",cheek:"#C0B0B0",earIn:"#BBAAAA"},
  },
  cat: {
    happy:  {furL:"#FFD8A8",furM:"#F0A858",furD:"#C08030",belly:"#FFF8F0",cheek:"#FFB8A8",earIn:"#FFAAAA"},
    normal: {furL:"#FFCC98",furM:"#E09848",furD:"#B07028",belly:"#FFF0E8",cheek:"#FFAA98",earIn:"#FF9999"},
    sad:    {furL:"#E8C898",furM:"#C89040",furD:"#986830",belly:"#F0E8D8",cheek:"#D0A0A0",earIn:"#CC9999"},
    dead:   {furL:"#D8CDB8",furM:"#B8A888",furD:"#908060",belly:"#E8E0D5",cheek:"#C0B0B0",earIn:"#BBAAAA"},
  },
  dog: {
    happy:  {furL:"#F5D8A0",furM:"#E0B060",furD:"#B08830",belly:"#FFF8E8",cheek:"#FFB8A0",earIn:"#E0A888"},
    normal: {furL:"#EED098",furM:"#D0A050",furD:"#A87828",belly:"#FFF0E0",cheek:"#FFAA90",earIn:"#D8A080"},
    sad:    {furL:"#DCC890",furM:"#C09848",furD:"#907028",belly:"#F0E8D8",cheek:"#D0A0A0",earIn:"#C89888"},
    dead:   {furL:"#D0C8B0",furM:"#B0A080",furD:"#887858",belly:"#E0D8D0",cheek:"#B8A8A8",earIn:"#AA9898"},
  },
  human: {
    happy:  {furL:"#FFE0C0",furM:"#F5CDA8",furD:"#D4A878",belly:"#5B9BD5",cheek:"#FFB0B8",earIn:"#F5CDA8",hair:"#5A3825",shirt:"#5B9BD5",shorts:"#4A6FA5"},
    normal: {furL:"#FFDCB8",furM:"#F0C8A0",furD:"#CCA070",belly:"#6AAE6A",cheek:"#FFB8C0",earIn:"#F0C8A0",hair:"#5A3825",shirt:"#6AAE6A",shorts:"#4A8A4A"},
    sad:    {furL:"#F0D0A8",furM:"#E0B890",furD:"#B89068",belly:"#8898A8",cheek:"#D8A0A0",earIn:"#E0B890",hair:"#5A3825",shirt:"#8898A8",shorts:"#687888"},
    dead:   {furL:"#E0D0C0",furM:"#D0C0A8",furD:"#A89880",belly:"#A0A0A0",cheek:"#C0B0B0",earIn:"#D0C0A8",hair:"#7A6855",shirt:"#A0A0A0",shorts:"#888888"},
  },
};
function getPal(animal, mood) { return (AP[animal]||AP.hamster)[mood] || AP.hamster.normal; }

/* ══════════════════════════════════════════════════════
   DIFFICULTY / GROWTH CONFIG
   ══════════════════════════════════════════════════════ */
const DIFFICULTY_GROWTH = {
  easy:   { baby: 10,  child: 25,  teen: 50  },
  normal: { baby: 15,  child: 40,  teen: 80  },
  hard:   { baby: 30,  child: 80,  teen: 150 },
};
const GROWTH_BASE = {
  baby:  { scale: 0.60, label: "아기", emoji: "🐣" },
  child: { scale: 0.75, label: "유아", emoji: "🌱" },
  teen:  { scale: 0.88, label: "청년", emoji: "🌿" },
  adult: { scale: 1.0,  label: "성체", emoji: "⭐" },
};
const GROWTH_ORDER = ["baby", "child", "teen", "adult"];

function getGrowthThresholds() {
  var d = DIFFICULTY_GROWTH[window._currentDifficulty] || DIFFICULTY_GROWTH.normal;
  return {
    baby:  { ...GROWTH_BASE.baby,  maxAge: d.baby },
    child: { ...GROWTH_BASE.child, maxAge: d.child },
    teen:  { ...GROWTH_BASE.teen,  maxAge: d.teen },
    adult: { ...GROWTH_BASE.adult, maxAge: Infinity },
  };
}
/* GROWTH_STAGES 호환: 기존 코드에서 참조하는 곳 대응 */
function get_GROWTH_STAGES() { return getGrowthThresholds(); }

function getGrowthStage(age) {
  var gs = getGrowthThresholds();
  if (age <= gs.baby.maxAge) return "baby";
  if (age <= gs.child.maxAge) return "child";
  if (age <= gs.teen.maxAge) return "teen";
  return "adult";
}

/* ══════════════════════════════════════════════════════
   DIFFICULTY DESCRIPTIONS
   ══════════════════════════════════════════════════════ */
const DIFFICULTY_DESCS = {
  easy:   "🌻 성장이 빨라 진화를 쉽게 볼 수 있어요",
  normal: "🔥 적당한 난이도로 성장합니다",
  hard:   "💀 성체까지 오래 걸려요... 킹받음 주의",
};

/* ══════════════════════════════════════════════════════
   TITLE SYSTEM
   ══════════════════════════════════════════════════════ */
const TITLES = [
  [100, "🏆 전설의 집사"],
  [80, "👑 동물 마스터"],
  [60, "⭐ 프로 집사"],
  [40, "🎖️ 베테랑 집사"],
  [25, "📋 3일차 집사"],
  [15, "🔰 초보 집사"],
  [0, "💀 학대범"],
];

function getTitle(age) {
  for (var i = 0; i < TITLES.length; i++) {
    if (age >= TITLES[i][0]) return TITLES[i][1];
  }
  return TITLES[TITLES.length - 1][1];
}

/* ══════════════════════════════════════════════════════
   DECAY CONSTANT (growth-stage aware)
   ══════════════════════════════════════════════════════ */
const GROWTH_DECAY_MULT = { baby: 0.75, child: 0.95, teen: 1.2, adult: 1.4 };
const DIFFICULTY_DECAY_MULT = { easy: 0.72, normal: 0.90, hard: 1.0 };
const DECAY_PER_SEC = 7 / 60;  /* base: 7 per minute */

function getDecayPerSec(age) {
  var diff = window._currentDifficulty || "normal";
  var stage = getGrowthStage(age);
  var stageMult = (diff === "hard" && stage === "adult") ? 1.6 : (GROWTH_DECAY_MULT[stage] || 1.0);
  var diffMult = DIFFICULTY_DECAY_MULT[diff] || 0.90;
  return (7 * stageMult * diffMult) / 60;
}

/* ══════════════════════════════════════════════════════
   UTILITY FUNCTIONS
   ══════════════════════════════════════════════════════ */
function escHtml(s) {
  if (s === null || s === undefined) return "";
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
function showToast(msg) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => t.classList.remove("show"), 2500);
}

function dangerClass(val) {
  if (val <= 15) return "critical";
  if (val <= 30) return "warn";
  return "";
}

function updateDangerClasses(barId, valId, val) {
  const bar = document.getElementById(barId);
  const v = document.getElementById(valId);
  if (!bar) return;
  bar.classList.remove("warn", "critical");
  if (v) v.classList.remove("warn", "critical");
  if (val <= 15) { bar.classList.add("critical"); if (v) v.classList.add("critical"); }
  else if (val <= 30) { bar.classList.add("warn"); if (v) v.classList.add("warn"); }
}

/* ══════════════════════════════════════════════════════
   ANALYTICS CONSENT
   ══════════════════════════════════════════════════════ */
function getConsent() { return localStorage.getItem('analytics_consent'); }
function setConsent(val) { localStorage.setItem('analytics_consent', val); }
function hasConsentDecision() { return getConsent() !== null; }

/* ══════════════════════════════════════════════════════
   LOCAL STORAGE SAVE HELPERS
   ══════════════════════════════════════════════════════ */
var LS_PREFIX = "petgame_save_";
var SAVE_VERSION = 1;

function _generateSaveKey(name, animalType) {
  var safe = (name || "").replace(/[^\w가-힣-]/g, '_').substring(0, 50) || "unnamed";
  var uid = Date.now().toString(36);
  return LS_PREFIX + safe + "_" + (animalType || "hamster") + "_" + uid;
}

function saveToLocal(gameState) {
  try {
    var h = gameState.hamster;
    if (!h) return "⚠️ 저장할 데이터가 없어요.";
    var key = window._currentSaveKey || _generateSaveKey(h.name, h.animal_type);
    var data = {
      version: SAVE_VERSION,
      hamster: h,
      logs: gameState.logs || [],
      inventory: gameState.inventory || {},
      save_meta: gameState.save_meta || {},
      saved_at: Date.now() / 1000
    };
    localStorage.setItem(key, JSON.stringify(data));
    window._currentSaveKey = key;
    return "💾 저장되었어요! (" + h.name + ")";
  } catch (e) {
    return "⚠️ 저장 실패: " + e.message;
  }
}

function listLocalSaves() {
  var saves = [];
  try {
    for (var i = 0; i < localStorage.length; i++) {
      var key = localStorage.key(i);
      if (key.indexOf(LS_PREFIX) !== 0) continue;
      try {
        var data = JSON.parse(localStorage.getItem(key));
        var h = data.hamster;
        if (!h) continue;
        saves.push({
          filename: key,
          name: h.name || "?",
          animal_type: h.animal_type || "hamster",
          age: h.age || 0,
          is_alive: h.is_alive !== false,
          saved_at: data.saved_at || 0
        });
      } catch (e) { continue; }
    }
    saves.sort(function(a, b) { return b.saved_at - a.saved_at; });
  } catch (e) {}
  return saves;
}

function _clampStat(val, fallback) {
  var n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function migrateSaveData(data) {
  if (!data || typeof data !== "object" || !data.hamster || typeof data.hamster !== "object") {
    return null;
  }
  var raw = data.hamster;
  var name = typeof raw.name === "string" ? raw.name.trim() : "";
  if (!name) return null;
  var animalType = Object.prototype.hasOwnProperty.call(ANIMAL_NAMES, raw.animal_type)
    ? raw.animal_type : "hamster";
  var difficulty = Object.prototype.hasOwnProperty.call(DIFFICULTY_GROWTH, raw.difficulty)
    ? raw.difficulty : "normal";
  var ageNum = Number(raw.age);
  var age = Number.isFinite(ageNum) ? Math.max(0, Math.floor(ageNum)) : 0;
  var consecNum = Number(raw.consecutive_count);
  var consec = Number.isFinite(consecNum) ? Math.max(0, Math.floor(consecNum)) : 0;
  var lastAction = (raw.last_action === "feed" || raw.last_action === "play" || raw.last_action === "clean")
    ? raw.last_action : "";
  var dailyDate = (typeof raw.daily_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.daily_date.trim()))
    ? raw.daily_date.trim() : "";
  var dailyMode = Boolean(raw.daily_mode && dailyDate);
  var rawRngState = raw.daily_rng_state;
  var dailyRngState = (
    dailyMode &&
    rawRngState !== null &&
    rawRngState !== undefined &&
    rawRngState !== "" &&
    typeof rawRngState !== "boolean" &&
    Number.isFinite(Number(rawRngState))
  ) ? (Number(rawRngState) >>> 0) : null;
  if (dailyMode) difficulty = "normal";
  var actionHistory = typeof raw.action_history === "string"
    ? raw.action_history.toUpperCase().replace(/[^FPC]/g, "")
    : "";
  var actionCounts = (raw.action_counts && typeof raw.action_counts === "object")
    ? {
        feed: Math.max(0, Math.floor(Number(raw.action_counts.feed) || 0)),
        play: Math.max(0, Math.floor(Number(raw.action_counts.play) || 0)),
        clean: Math.max(0, Math.floor(Number(raw.action_counts.clean) || 0)),
      }
    : {
        feed: (actionHistory.match(/F/g) || []).length,
        play: (actionHistory.match(/P/g) || []).length,
        clean: (actionHistory.match(/C/g) || []).length,
      };
  var hunger = _clampStat(raw.hunger, 50);
  var happiness = _clampStat(raw.happiness, 50);
  var cleanliness = _clampStat(raw.cleanliness, 50);
  var currentSum = hunger + happiness + cleanliness;
  var peakNum = Number(raw.peak_stat_sum);
  var peakStatSum = Number.isFinite(peakNum)
    ? Math.max(currentSum, Math.min(300, Math.floor(peakNum)))
    : Math.max(150, currentSum);

  return {
    hamster: {
      name: name,
      animal_type: animalType,
      difficulty: difficulty,
      hunger: hunger,
      happiness: happiness,
      cleanliness: cleanliness,
      age: age,
      is_alive: raw.is_alive !== false,
      last_action: lastAction,
      consecutive_count: consec,
      daily_mode: dailyMode,
      daily_date: dailyDate,
      daily_rng_state: dailyRngState,
      action_history: actionHistory,
      action_counts: actionCounts,
      peak_stat_sum: peakStatSum,
    },
    logs: Array.isArray(data.logs) ? data.logs.map(String) : [],
    inventory: (data.inventory && typeof data.inventory === "object" && !Array.isArray(data.inventory))
      ? data.inventory : {},
    user_demo: (data.save_meta && data.save_meta.user_demo) || data.user_demo || {},
  };
}

function loadFromLocal(key) {
  try {
    var raw = localStorage.getItem(key);
    if (!raw) return null;
    var data = JSON.parse(raw);
    return migrateSaveData(data);
  } catch (e) {
    return null;
  }
}

function deleteLocalSave(key) {
  try {
    if (!key || key.indexOf(LS_PREFIX) !== 0) return "⚠️ 올바른 저장 데이터가 아니에요.";
    if (!localStorage.getItem(key)) return "⚠️ 해당 저장 데이터가 없어요.";
    localStorage.removeItem(key);
    return "🗑️ 저장 데이터를 삭제했어요.";
  } catch (e) {
    return "⚠️ 삭제 실패: " + e.message;
  }
}

/* ══════════════════════════════════════════════════════
   SINGLE SOURCE OF TRUTH SPEC (mirrors shared/game_spec.json)
   ══════════════════════════════════════════════════════ */
var GAME_SPEC = {
  version: 1,
  replay: {
    prefix: "RP",
    max_actions: 200,
    golden_score_bonus: 500,
    action_codes: { feed: "F", play: "P", clean: "C" },
    animal_codes: { hamster: "H", rabbit: "R", cat: "C", dog: "D", human: "U" },
    difficulty_codes: { easy: "E", normal: "N", hard: "H" },
  },
  evolution: {
    min_actions: 6,
    dominant_threshold: 0.45,
    golden_rule: {
      min_age: 30,
      min_each_action: 5,
      max_ratio_spread: 0.15,
      min_peak_stat_sum: 225,
    },
    branches: [
      {
        id: "vitality",
        name: "체력형",
        badge: "🍖",
        form_suffix: "먹보 대장",
        title: "🍖 미식 수호자",
        description: "밥 주기 비율 45% 이상으로 튼튼하게 성장한 형태",
        accent: "#B83E1F",
        rarity: "common",
      },
      {
        id: "joy",
        name: "행복형",
        badge: "🎾",
        form_suffix: "흥부자",
        title: "🎾 유쾌한 단짝",
        description: "놀아주기 비율 45% 이상으로 활기차게 성장한 형태",
        accent: "#D98218",
        rarity: "common",
      },
      {
        id: "hygiene",
        name: "청결형",
        badge: "🛁",
        form_suffix: "뽀송 귀족",
        title: "🛁 결벽 귀족 집사",
        description: "목욕하기 비율 45% 이상으로 반짝이게 성장한 형태",
        accent: "#2C7A4B",
        rarity: "common",
      },
      {
        id: "balanced",
        name: "밸런스형",
        badge: "⚖️",
        form_suffix: "조화 달인",
        title: "⚖️ 조화의 현자",
        description: "밥·놀이·목욕을 고르게 돌본 정석 성장 형태",
        accent: "#2F5D8A",
        rarity: "common",
      },
    ],
    rare_variants: [
      {
        id: "golden",
        name: "황금 변종",
        badge: "✨",
        form_suffix: "황금 전설",
        title: "✨ 황금빛 기적의 집사",
        description: "30턴 이상·각 행동 5회 이상·비율 편차 15% 이하·최고 평균 스탯 75 이상 달성 시 해금되는 히든 변종",
        accent: "#D4A017",
        rarity: "hidden",
      },
    ],
  },
  codex: {
    animals: [
      { id: "hamster", name: "햄스터", emoji: "🐹" },
      { id: "rabbit", name: "토끼", emoji: "🐰" },
      { id: "cat", name: "고양이", emoji: "🐱" },
      { id: "dog", name: "강아지", emoji: "🐶" },
      { id: "human", name: "아이", emoji: "👦" },
    ],
    title_rewards: [
      { id: "vitality", title: "🍖 미식 수호자", condition: "체력형 진화 달성", rarity: "common" },
      { id: "joy", title: "🎾 유쾌한 단짝", condition: "행복형 진화 달성", rarity: "common" },
      { id: "hygiene", title: "🛁 결벽 귀족 집사", condition: "청결형 진화 달성", rarity: "common" },
      { id: "balanced", title: "⚖️ 조화의 현자", condition: "밸런스형 진화 달성", rarity: "common" },
      { id: "golden", title: "✨ 황금빛 기적의 집사", condition: "히든 황금 변종 달성", rarity: "hidden" },
    ],
  },
};
if (typeof window !== "undefined") {
  window.GAME_SPEC = GAME_SPEC;
}

function getAllEvolutionDefs() {
  return GAME_SPEC.evolution.branches.concat(GAME_SPEC.evolution.rare_variants);
}

function determineEvolutionFromPet(hamster, logs) {
  if (!hamster || typeof hamster !== "object") return null;
  var counts = hamster.action_counts;
  if (!counts || typeof counts !== "object") {
    var feed = 0, play = 0, clean = 0;
    (logs || []).forEach(function(l) {
      var s = String(l || "");
      if (s.indexOf("밥을 줬") >= 0) feed++;
      else if (s.indexOf("놀아줬") >= 0) play++;
      else if (s.indexOf("씻겨줬") >= 0) clean++;
    });
    counts = { feed: feed, play: play, clean: clean };
  }
  var peak = Number(hamster.peak_stat_sum);
  if (!Number.isFinite(peak)) {
    peak = Math.max(150, (Number(hamster.hunger) || 0) + (Number(hamster.happiness) || 0) + (Number(hamster.cleanliness) || 0));
  }
  if (typeof window !== "undefined" && window.RaisingPetEngine && typeof window.RaisingPetEngine.determineEvolution === "function") {
    return window.RaisingPetEngine.determineEvolution(
      hamster.animal_type || "hamster",
      counts,
      hamster.age || 0,
      hamster.difficulty || "normal",
      peak
    );
  }
  var evoCfg = GAME_SPEC.evolution;
  var animalsMap = {};
  GAME_SPEC.codex.animals.forEach(function(a) { animalsMap[a.id] = a; });
  var safeAnimal = Object.prototype.hasOwnProperty.call(animalsMap, hamster.animal_type) ? hamster.animal_type : "hamster";
  var animalMeta = animalsMap[safeAnimal];
  var f = Math.max(0, Math.floor(Number(counts.feed) || 0));
  var p = Math.max(0, Math.floor(Number(counts.play) || 0));
  var c = Math.max(0, Math.floor(Number(counts.clean) || 0));
  var total = f + p + c;
  var age = Math.max(0, Math.floor(Number(hamster.age) || 0));
  var rF = total > 0 ? f / total : 0;
  var rP = total > 0 ? p / total : 0;
  var rC = total > 0 ? c / total : 0;
  var branchMap = {};
  evoCfg.branches.forEach(function(b) { branchMap[b.id] = b; });
  var rareMap = {};
  evoCfg.rare_variants.forEach(function(r) { rareMap[r.id] = r; });
  var gr = evoCfg.golden_rule;
  var spread = Math.max(rF, rP, rC) - Math.min(rF, rP, rC);
  var isGolden = age >= gr.min_age && Math.min(f, p, c) >= gr.min_each_action && total > 0 && spread <= gr.max_ratio_spread + 1e-9 && peak >= gr.min_peak_stat_sum;
  var chosen;
  var unlocked;
  if (isGolden) {
    chosen = rareMap.golden;
    unlocked = true;
  } else if (total < evoCfg.min_actions) {
    chosen = branchMap.balanced;
    unlocked = false;
  } else if (rF >= evoCfg.dominant_threshold && f >= p && f >= c) {
    chosen = branchMap.vitality;
    unlocked = true;
  } else if (rP >= evoCfg.dominant_threshold && p > f && p >= c) {
    chosen = branchMap.joy;
    unlocked = true;
  } else if (rC >= evoCfg.dominant_threshold && c > f && c > p) {
    chosen = branchMap.hygiene;
    unlocked = true;
  } else {
    chosen = branchMap.balanced;
    unlocked = true;
  }
  return {
    id: safeAnimal + ":" + chosen.id,
    animal: safeAnimal,
    branch: chosen.id,
    name: chosen.name,
    badge: chosen.badge,
    form_name: chosen.name + " " + animalMeta.name + " · " + chosen.form_suffix,
    title: chosen.title,
    description: chosen.description,
    accent: chosen.accent,
    rarity: chosen.rarity,
    unlocked: unlocked,
    difficulty: hamster.difficulty || "normal",
    ratios: { feed: Math.round(rF * 100), play: Math.round(rP * 100), clean: Math.round(rC * 100) },
  };
}

/* ══════════════════════════════════════════════════════
   COLLECTION / ENCYCLOPEDIA (도감) STORAGE
   ══════════════════════════════════════════════════════ */
var COLLECTION_KEY = "raising_pet_collection_v1";
var ANIMAL_ORDER = ["hamster", "rabbit", "cat", "dog", "human"];
var ENDING_REASONS = [
  { key: "배고픔", emoji: "🍖", label: "배고픔" },
  { key: "외로움", emoji: "💔", label: "외로움" },
  { key: "불결함", emoji: "🫧", label: "불결함" },
  { key: "수명",   emoji: "🌟", label: "천수(수명)" },
];

function _defaultCollection() {
  return { version: 2, titles: [], endings: [], evolutions: [], evolution_titles: [], best_age: 0, total_runs: 0 };
}

function _uniqueStrings(arr) {
  if (!Array.isArray(arr)) return [];
  var seen = {};
  var out = [];
  for (var i = 0; i < arr.length; i++) {
    var val = typeof arr[i] === "string" ? arr[i].trim() : "";
    if (val && !seen[val]) {
      seen[val] = true;
      out.push(val);
    }
  }
  return out;
}

function loadCollection() {
  try {
    var raw = localStorage.getItem(COLLECTION_KEY);
    if (!raw) return _defaultCollection();
    var parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return _defaultCollection();
    var bestAge = Number(parsed.best_age);
    var totalRuns = Number(parsed.total_runs);
    return {
      version: 2,
      titles: _uniqueStrings(parsed.titles),
      endings: _uniqueStrings(parsed.endings),
      evolutions: _uniqueStrings(parsed.evolutions),
      evolution_titles: _uniqueStrings(parsed.evolution_titles),
      best_age: Number.isFinite(bestAge) ? Math.max(0, Math.floor(bestAge)) : 0,
      total_runs: Number.isFinite(totalRuns) ? Math.max(0, Math.floor(totalRuns)) : 0,
    };
  } catch (e) {
    return _defaultCollection();
  }
}

function saveCollection(col) {
  try {
    var normalized = {
      version: 2,
      titles: _uniqueStrings(col && col.titles),
      endings: _uniqueStrings(col && col.endings),
      evolutions: _uniqueStrings(col && col.evolutions),
      evolution_titles: _uniqueStrings(col && col.evolution_titles),
      best_age: Math.max(0, Math.floor(Number(col && col.best_age) || 0)),
      total_runs: Math.max(0, Math.floor(Number(col && col.total_runs) || 0)),
    };
    localStorage.setItem(COLLECTION_KEY, JSON.stringify(normalized));
    return normalized;
  } catch (e) {
    return col || _defaultCollection();
  }
}

function extractEndingReasons(deathReason) {
  var validKeys = ENDING_REASONS.map(function(r) { return r.key; });
  var found = [];
  var text = typeof deathReason === "string" ? deathReason : "";
  text.split(",").forEach(function(part) {
    var trimmed = part.trim();
    if (validKeys.indexOf(trimmed) >= 0 && found.indexOf(trimmed) < 0) {
      found.push(trimmed);
    }
  });
  return found.length ? found : ["수명"];
}

function recordCollectionGameOver(hamster, deathReason, evolutionInput) {
  var col = loadCollection();
  if (!hamster || typeof hamster !== "object") {
    return { collection: col, newlyUnlockedTitles: [], newlyUnlockedEndings: [], newlyUnlockedEvolutions: [], newlyUnlockedEvoTitles: [] };
  }
  var animalType = Object.prototype.hasOwnProperty.call(ANIMAL_NAMES, hamster.animal_type)
    ? hamster.animal_type : "hamster";
  var age = Math.max(0, Math.floor(Number(hamster.age) || 0));
  var title = getTitle(age);
  var reasons = extractEndingReasons(deathReason);
  var evo = evolutionInput || determineEvolutionFromPet(hamster);

  var newlyUnlockedTitles = [];
  var newlyUnlockedEndings = [];
  var newlyUnlockedEvolutions = [];
  var newlyUnlockedEvoTitles = [];

  if (col.titles.indexOf(title) < 0) {
    col.titles.push(title);
    newlyUnlockedTitles.push(title);
  }
  reasons.forEach(function(reason) {
    var endingKey = animalType + ":" + reason;
    if (col.endings.indexOf(endingKey) < 0) {
      col.endings.push(endingKey);
      newlyUnlockedEndings.push(endingKey);
    }
  });
  if (evo && evo.unlocked && evo.id) {
    if (col.evolutions.indexOf(evo.id) < 0) {
      col.evolutions.push(evo.id);
      newlyUnlockedEvolutions.push(evo.id);
    }
    if (evo.title && col.evolution_titles.indexOf(evo.title) < 0) {
      col.evolution_titles.push(evo.title);
      newlyUnlockedEvoTitles.push(evo.title);
    }
  }

  if (age > col.best_age) col.best_age = age;
  col.total_runs += 1;
  col = saveCollection(col);

  return {
    collection: col,
    newlyUnlockedTitles: newlyUnlockedTitles,
    newlyUnlockedEndings: newlyUnlockedEndings,
    newlyUnlockedEvolutions: newlyUnlockedEvolutions,
    newlyUnlockedEvoTitles: newlyUnlockedEvoTitles,
    evolution: evo,
  };
}

function getCollectionSummary() {
  var col = loadCollection();
  var titleItems = TITLES.map(function(entry) {
    var minAge = entry[0];
    var label = entry[1];
    return {
      minAge: minAge,
      label: label,
      unlocked: col.titles.indexOf(label) >= 0,
    };
  });
  var unlockedTitleCount = titleItems.filter(function(t) { return t.unlocked; }).length;

  var evoDefs = getAllEvolutionDefs();
  var evolutionsByAnimal = GAME_SPEC.codex.animals.map(function(animalMeta) {
    var forms = evoDefs.map(function(def) {
      var id = animalMeta.id + ":" + def.id;
      return {
        id: id,
        branch: def.id,
        name: def.name,
        badge: def.badge,
        formName: def.name + " " + animalMeta.name + " · " + def.form_suffix,
        rarity: def.rarity,
        accent: def.accent,
        unlocked: col.evolutions.indexOf(id) >= 0,
      };
    });
    var unlockedCount = forms.filter(function(f) { return f.unlocked; }).length;
    return {
      animal: animalMeta.id,
      emoji: animalMeta.emoji,
      name: animalMeta.name,
      forms: forms,
      unlockedCount: unlockedCount,
      totalCount: forms.length,
    };
  });
  var totalEvolutionCount = GAME_SPEC.codex.animals.length * evoDefs.length;
  var unlockedEvolutionCount = evolutionsByAnimal.reduce(function(acc, g) { return acc + g.unlockedCount; }, 0);

  var evolutionTitles = GAME_SPEC.codex.title_rewards.map(function(tr) {
    return {
      id: tr.id,
      title: tr.title,
      condition: tr.condition,
      rarity: tr.rarity,
      unlocked: col.evolution_titles.indexOf(tr.title) >= 0,
    };
  });
  var unlockedEvoTitleCount = evolutionTitles.filter(function(t) { return t.unlocked; }).length;

  var endingsByAnimal = ANIMAL_ORDER.map(function(animalKey) {
    var reasons = ENDING_REASONS.map(function(r) {
      var key = animalKey + ":" + r.key;
      return {
        key: key,
        reason: r.key,
        emoji: r.emoji,
        label: r.label,
        unlocked: col.endings.indexOf(key) >= 0,
      };
    });
    var unlockedCount = reasons.filter(function(r) { return r.unlocked; }).length;
    return {
      animal: animalKey,
      emoji: ANIMAL_EMOJIS[animalKey] || "🐾",
      name: ANIMAL_NAMES[animalKey] || animalKey,
      reasons: reasons,
      unlockedCount: unlockedCount,
      totalCount: reasons.length,
    };
  });

  var totalEndingCount = ANIMAL_ORDER.length * ENDING_REASONS.length;
  var unlockedEndingCount = endingsByAnimal.reduce(function(acc, item) {
    return acc + item.unlockedCount;
  }, 0);

  var grandTotal = totalTitleCountSafe(titleItems.length) + totalEvolutionCount + evolutionTitles.length + totalEndingCount;
  var grandUnlocked = unlockedTitleCount + unlockedEvolutionCount + unlockedEvoTitleCount + unlockedEndingCount;
  var completionPercent = grandTotal > 0 ? Math.round((grandUnlocked / grandTotal) * 100) : 0;

  return {
    titles: titleItems,
    endingsByAnimal: endingsByAnimal,
    evolutionsByAnimal: evolutionsByAnimal,
    evolutionTitles: evolutionTitles,
    unlockedTitleCount: unlockedTitleCount,
    totalTitleCount: titleItems.length,
    unlockedEndingCount: unlockedEndingCount,
    totalEndingCount: totalEndingCount,
    unlockedEvolutionCount: unlockedEvolutionCount,
    totalEvolutionCount: totalEvolutionCount,
    unlockedEvoTitleCount: unlockedEvoTitleCount,
    totalEvoTitleCount: evolutionTitles.length,
    completionPercent: completionPercent,
    bestAge: col.best_age,
    totalRuns: col.total_runs,
  };
}

function totalTitleCountSafe(n) {
  return Number.isFinite(Number(n)) ? Number(n) : 0;
}

/* ══════════════════════════════════════════════════════
   LOCAL HALL OF FAME LEADERBOARD (명예의 전당 TOP 5)
   ══════════════════════════════════════════════════════ */
var LEADERBOARD_KEY = "raising_pet_leaderboard_v1";
var LEADERBOARD_MAX = 5;

function _formatLeaderboardDate(dateInput) {
  if (typeof dateInput === "string" && dateInput.trim()) {
    return dateInput.trim().substring(0, 20);
  }
  var d = dateInput instanceof Date && !isNaN(dateInput.getTime()) ? dateInput : new Date();
  return d.getFullYear() + "." + String(d.getMonth() + 1).padStart(2, "0") + "." + String(d.getDate()).padStart(2, "0");
}

function _normalizeLeaderboardEntry(raw) {
  if (!raw || typeof raw !== "object") return null;
  var name = typeof raw.name === "string" ? raw.name.trim().substring(0, 20) : "";
  if (!name) return null;
  var rawSpecies = raw.species || raw.animal_type;
  var species = Object.prototype.hasOwnProperty.call(ANIMAL_NAMES, rawSpecies)
    ? rawSpecies : "hamster";
  var ageNum = Number(raw.age);
  var age = Number.isFinite(ageNum) ? Math.max(0, Math.floor(ageNum)) : 0;
  var title = (typeof raw.title === "string" && raw.title.trim())
    ? raw.title.trim().substring(0, 40)
    : getTitle(age);
  var date = _formatLeaderboardDate(raw.date);
  var recordedAtNum = Number(raw.recorded_at);
  var recordedAt = Number.isFinite(recordedAtNum) && recordedAtNum > 0 ? recordedAtNum : 0;
  var isDaily = raw.mode === "daily" || Boolean(raw.daily_mode);
  var mode = isDaily ? "daily" : "normal";
  var dailyDate = (typeof raw.daily_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.daily_date.trim()))
    ? raw.daily_date.trim() : "";
  return {
    name: name,
    species: species,
    age: age,
    title: title,
    date: date,
    recorded_at: recordedAt,
    mode: mode,
    daily_date: dailyDate,
  };
}

function _sortLeaderboardEntries(entries) {
  var list = Array.isArray(entries) ? entries.slice() : [];
  list.sort(function(a, b) {
    if (b.age !== a.age) return b.age - a.age;
    return (b.recorded_at || 0) - (a.recorded_at || 0);
  });
  return list;
}

function _sortAndCapLeaderboard(entries) {
  return _sortLeaderboardEntries(entries).slice(0, LEADERBOARD_MAX);
}

function _loadAllLeaderboardEntries() {
  try {
    var raw = localStorage.getItem(LEADERBOARD_KEY);
    if (!raw) return [];
    var parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    var normalized = [];
    for (var i = 0; i < parsed.length; i++) {
      var item = _normalizeLeaderboardEntry(parsed[i]);
      if (item) normalized.push(item);
    }
    return _sortLeaderboardEntries(normalized);
  } catch (e) {
    return [];
  }
}

function loadLeaderboard(mode) {
  var all = _loadAllLeaderboardEntries();
  if (mode === "normal" || mode === "daily") {
    var filtered = all.filter(function(item) { return item.mode === mode; });
    return _sortAndCapLeaderboard(filtered);
  }
  return _sortAndCapLeaderboard(all);
}

function recordLeaderboardEntry(hamster, dateStr) {
  var currentAll = _loadAllLeaderboardEntries();
  if (!hamster || typeof hamster !== "object") {
    return { entries: _sortAndCapLeaderboard(currentAll), rank: -1, modeRank: -1, entry: null };
  }
  var nowTs = Date.now();
  var isDaily = hamster.mode === "daily" || Boolean(hamster.daily_mode);
  var entry = _normalizeLeaderboardEntry({
    name: hamster.name,
    species: hamster.species || hamster.animal_type,
    age: hamster.age,
    title: hamster.title,
    date: dateStr || _formatLeaderboardDate(new Date(nowTs)),
    recorded_at: nowTs,
    mode: isDaily ? "daily" : "normal",
    daily_mode: isDaily,
    daily_date: hamster.daily_date || "",
  });
  if (!entry) {
    return { entries: _sortAndCapLeaderboard(currentAll), rank: -1, modeRank: -1, entry: null };
  }
  var combined = currentAll.concat([entry]);
  var normalTop = _sortAndCapLeaderboard(combined.filter(function(item) { return item.mode !== "daily"; }));
  var dailyTop = _sortAndCapLeaderboard(combined.filter(function(item) { return item.mode === "daily"; }));
  var persisted = _sortLeaderboardEntries(normalTop.concat(dailyTop));
  try {
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(persisted));
  } catch (e) {}
  var mergedOverall = _sortAndCapLeaderboard(persisted);
  var rank = -1;
  for (var i = 0; i < mergedOverall.length; i++) {
    if (mergedOverall[i] === entry) {
      rank = i + 1;
      break;
    }
  }
  var modeList = entry.mode === "daily" ? dailyTop : normalTop;
  var modeRank = -1;
  for (var j = 0; j < modeList.length; j++) {
    if (modeList[j] === entry) {
      modeRank = j + 1;
      break;
    }
  }
  return { entries: mergedOverall, rank: rank, modeRank: modeRank, entry: entry };
}

/* ══════════════════════════════════════════════════════
   DAILY SEEDED CHALLENGE (오늘의 챌린지 PRNG & 기록)
   ══════════════════════════════════════════════════════ */
var DAILY_BEST_KEY = "raising_pet_daily_best_v1";

function getDailyChallengeDate(nowInput) {
  var d = (nowInput && typeof nowInput.getTime === "function" && !isNaN(nowInput.getTime()))
    ? nowInput
    : new Date();
  /* KST (UTC+9) 기준으로 전 세계 플레이어가 동일한 날짜 시드를 공유 */
  var kst = new Date(d.getTime() + 9 * 60 * 60 * 1000);
  var y = kst.getUTCFullYear();
  var m = String(kst.getUTCMonth() + 1).padStart(2, "0");
  var day = String(kst.getUTCDate()).padStart(2, "0");
  return y + "-" + m + "-" + day;
}

function hashDateSeed(seedStr) {
  var str = String(seedStr || "");
  var h = 2166136261 >>> 0;
  for (var i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function mulberry32(seed) {
  var a = seed >>> 0;
  var rng = function() {
    a = (a + 0x6D2B79F5) >>> 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  rng.getState = function() {
    return a >>> 0;
  };
  return rng;
}

function createDailyRng(dateStr, initialState) {
  if (
    initialState !== null &&
    initialState !== undefined &&
    initialState !== "" &&
    typeof initialState !== "boolean" &&
    Number.isFinite(Number(initialState))
  ) {
    return mulberry32(Number(initialState) >>> 0);
  }
  var key = (typeof dateStr === "string" && dateStr.trim()) ? dateStr.trim() : getDailyChallengeDate();
  return mulberry32(hashDateSeed("raising-pet-daily:" + key));
}

function _loadDailyBestMap() {
  try {
    var raw = localStorage.getItem(DAILY_BEST_KEY);
    if (!raw) return {};
    var parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed;
  } catch (e) {
    return {};
  }
}

function loadDailyBest(dateStr) {
  var key = (typeof dateStr === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim()))
    ? dateStr.trim()
    : getDailyChallengeDate();
  var map = _loadDailyBestMap();
  var item = map[key];
  if (!item || typeof item !== "object") return null;
  var bestAgeNum = Number(item.best_age);
  var attemptsNum = Number(item.attempts);
  return {
    date: key,
    best_age: Number.isFinite(bestAgeNum) ? Math.max(0, Math.floor(bestAgeNum)) : 0,
    attempts: Number.isFinite(attemptsNum) ? Math.max(0, Math.floor(attemptsNum)) : 0,
    name: typeof item.name === "string" ? item.name.trim().substring(0, 20) : "",
    species: Object.prototype.hasOwnProperty.call(ANIMAL_NAMES, item.species) ? item.species : "hamster",
    title: typeof item.title === "string" ? item.title.trim().substring(0, 40) : "",
  };
}

function recordDailyChallengeResult(hamster, dateStr) {
  if (!hamster || typeof hamster !== "object") {
    return { record: null, isNewBest: false };
  }
  var key = (typeof dateStr === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim()))
    ? dateStr.trim()
    : getDailyChallengeDate();
  var ageNum = Number(hamster.age);
  var age = Number.isFinite(ageNum) ? Math.max(0, Math.floor(ageNum)) : 0;
  var name = typeof hamster.name === "string" ? hamster.name.trim().substring(0, 20) : "";
  var species = Object.prototype.hasOwnProperty.call(ANIMAL_NAMES, hamster.animal_type)
    ? hamster.animal_type : "hamster";
  var title = getTitle(age);

  var map = _loadDailyBestMap();
  var prev = loadDailyBest(key);
  var isNewBest = !prev || age > prev.best_age;
  var next = {
    date: key,
    best_age: isNewBest ? age : prev.best_age,
    attempts: (prev ? prev.attempts : 0) + 1,
    name: isNewBest ? name : prev.name,
    species: isNewBest ? species : prev.species,
    title: isNewBest ? title : prev.title,
  };
  map[key] = next;
  try {
    /* 최근 30일 기록만 유지 */
    var keys = Object.keys(map).sort();
    while (keys.length > 30) {
      delete map[keys.shift()];
    }
    localStorage.setItem(DAILY_BEST_KEY, JSON.stringify(map));
  } catch (e) {}
  return { record: next, isNewBest: isNewBest };
}
