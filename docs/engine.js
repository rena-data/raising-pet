/* engine.js - Standalone Static Web Engine (mirrors game/models.py & game/logic.py) */
(function (root) {
  "use strict";

  var STAT_MIN = 0;
  var STAT_MAX = 100;
  var ACTION_BOOST = 20;
  var TICK_DECAY = 7;
  var MAX_AGE = 100;
  var INITIAL_STAT = 50;

  var VALID_ANIMALS = ["hamster", "rabbit", "cat", "dog", "human"];
  var VALID_DIFFICULTIES = ["easy", "normal", "hard"];
  var VALID_ACTIONS = ["feed", "play", "clean"];
  var ACTION_TO_CODE = { feed: "F", play: "P", clean: "C" };

  function _loadGameSpec() {
    if (typeof require === "function" && typeof __dirname === "string") {
      try {
        var fs = require("fs");
        var path = require("path");
        var specPath = path.join(__dirname, "..", "shared", "game_spec.json");
        return JSON.parse(fs.readFileSync(specPath, "utf8"));
      } catch (e) {}
    }
    if (root && root.GAME_SPEC) return root.GAME_SPEC;
    return {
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
        golden_rule: { min_age: 30, min_each_action: 5, max_ratio_spread: 0.15, min_peak_stat_sum: 225 },
        branches: [
          { id: "vitality", name: "체력형", badge: "🍖", form_suffix: "먹보 대장", title: "🍖 미식 수호자", description: "밥 주기 비율 45% 이상으로 튼튼하게 성장한 형태", accent: "#B83E1F", rarity: "common" },
          { id: "joy", name: "행복형", badge: "🎾", form_suffix: "흥부자", title: "🎾 유쾌한 단짝", description: "놀아주기 비율 45% 이상으로 활기차게 성장한 형태", accent: "#D98218", rarity: "common" },
          { id: "hygiene", name: "청결형", badge: "🛁", form_suffix: "뽀송 귀족", title: "🛁 결벽 귀족 집사", description: "목욕하기 비율 45% 이상으로 반짝이게 성장한 형태", accent: "#2C7A4B", rarity: "common" },
          { id: "balanced", name: "밸런스형", badge: "⚖️", form_suffix: "조화 달인", title: "⚖️ 조화의 현자", description: "밥·놀이·목욕을 고르게 돌본 정석 성장 형태", accent: "#2F5D8A", rarity: "common" },
        ],
        rare_variants: [
          { id: "golden", name: "황금 변종", badge: "✨", form_suffix: "황금 전설", title: "✨ 황금빛 기적의 집사", description: "30턴 이상·각 행동 5회 이상·비율 편차 15% 이하·최고 평균 스탯 75 이상 달성 시 해금되는 히든 변종", accent: "#D4A017", rarity: "hidden" },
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
  }

  var GAME_SPEC = _loadGameSpec();

  var ENGINE_GROWTH_DECAY_MULT = {
    baby: 0.75,
    child: 0.95,
    teen: 1.2,
    adult: 1.4,
  };
  var ENGINE_HARD_ADULT_DECAY_MULT = 1.6;

  var ENGINE_DIFFICULTY_DECAY_MULT = {
    easy: 0.72,
    normal: 0.90,
    hard: 1.0,
  };

  var ENGINE_DIFFICULTY_FATIGUE = {
    easy: [1.0, 0.85, 0.65],
    normal: [1.0, 0.7, 0.4],
    hard: [1.0, 0.7, 0.4],
  };

  var ENGINE_DIFFICULTY_CASCADE = {
    easy: { threshold: 20, mult: 1.25 },
    normal: { threshold: 30, mult: 1.5 },
    hard: { threshold: 30, mult: 1.5 },
  };

  var ENGINE_DIFFICULTY_EVENT_CHANCES = {
    easy: {
      baby: [0.18, 0.10],
      child: [0.18, 0.15],
      teen: [0.18, 0.20],
      adult: [0.18, 0.25],
    },
    normal: {
      baby: [0.15, 0.12],
      child: [0.15, 0.20],
      teen: [0.15, 0.28],
      adult: [0.15, 0.35],
    },
    hard: {
      baby: [0.15, 0.15],
      child: [0.15, 0.25],
      teen: [0.15, 0.35],
      adult: [0.15, 0.45],
    },
  };

  var ENGINE_DIFFICULTY_GROWTH = {
    easy: { baby: 10, child: 25, teen: 50 },
    normal: { baby: 15, child: 40, teen: 80 },
    hard: { baby: 30, child: 80, teen: 150 },
  };

  var EVENTS_POSITIVE = [
    { msg: "🍀 간식을 발견했다!", hunger: 15, happiness: 0, cleanliness: 0 },
    { msg: "🐾 친구가 놀러왔다!", hunger: 0, happiness: 15, cleanliness: 0 },
    { msg: "🌧️ 비가 와서 시원하다!", hunger: 0, happiness: 0, cleanliness: 10 },
    { msg: "☀️ 양지에서 낮잠을 잤다!", hunger: -5, happiness: 10, cleanliness: 0 },
  ];

  var EVENTS_NEGATIVE = [
    { msg: "😡 밥을 엎었다!", hunger: -15, happiness: 0, cleanliness: -20 },
    { msg: "🏃 탈출을 시도했다!", hunger: -10, happiness: -10, cleanliness: -10 },
    { msg: "🤒 컨디션이 안 좋다...", hunger: -5, happiness: -15, cleanliness: 0 },
    { msg: "😱 악몽을 꿨다!", hunger: 0, happiness: -20, cleanliness: 0 },
    { msg: "💩 진흙 놀이를 했다...", hunger: 0, happiness: 10, cleanliness: -25 },
    { msg: "🍖 먹이를 물고 도망쳤다!", hunger: 10, happiness: 0, cleanliness: -15 },
  ];

  function clampStat(val) {
    return Math.max(STAT_MIN, Math.min(STAT_MAX, Math.round(val)));
  }

  function _normalizeDailyDate(dateStr) {
    if (typeof dateStr === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) {
      return dateStr.trim();
    }
    return "";
  }

  function _getFallbackDailyDate() {
    if (typeof root.getDailyChallengeDate === "function") {
      return root.getDailyChallengeDate();
    }
    var kst = new Date(Date.now() + 9 * 60 * 60 * 1000);
    return (
      kst.getUTCFullYear() +
      "-" +
      String(kst.getUTCMonth() + 1).padStart(2, "0") +
      "-" +
      String(kst.getUTCDate()).padStart(2, "0")
    );
  }

  function _normalizeRngState(val) {
    if (val === null || val === undefined || val === "" || typeof val === "boolean") {
      return null;
    }
    var n = Number(val);
    if (!Number.isFinite(n)) return null;
    return n >>> 0;
  }

  function _createSeededRng(dateStr, initialState) {
    var cleanState = _normalizeRngState(initialState);
    if (typeof root.createDailyRng === "function") {
      return root.createDailyRng(dateStr, cleanState);
    }
    var seed;
    if (cleanState !== null) {
      seed = cleanState;
    } else {
      var str = "raising-pet-daily:" + String(dateStr || "");
      var h = 2166136261 >>> 0;
      for (var i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619) >>> 0;
      }
      seed = h >>> 0;
    }
    var a = seed >>> 0;
    var rng = function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    rng.getState = function () {
      return a >>> 0;
    };
    return rng;
  }

  function createPet(name, animalType, difficulty, dailyDate, dailyRngState) {
    var cleanDailyDate = _normalizeDailyDate(dailyDate);
    var isDaily = Boolean(cleanDailyDate);
    var normalizedDiff = isDaily
      ? "normal"
      : VALID_DIFFICULTIES.indexOf(difficulty) >= 0
      ? difficulty
      : "normal";
    return {
      name: String(name),
      animal_type: VALID_ANIMALS.indexOf(animalType) >= 0 ? animalType : "hamster",
      difficulty: normalizedDiff,
      hunger: INITIAL_STAT,
      happiness: INITIAL_STAT,
      cleanliness: INITIAL_STAT,
      age: 0,
      is_alive: true,
      last_action: "",
      consecutive_count: 0,
      daily_mode: isDaily,
      daily_date: cleanDailyDate,
      daily_rng_state: isDaily ? _normalizeRngState(dailyRngState) : null,
      action_history: "",
      action_counts: { feed: 0, play: 0, clean: 0 },
      peak_stat_sum: INITIAL_STAT * 3,
    };
  }

  function _normalizeActionHistory(raw) {
    if (typeof raw !== "string") return "";
    return raw.toUpperCase().replace(/[^FPC]/g, "");
  }

  function _updatePeakStatSum(pet) {
    var total = pet.hunger + pet.happiness + pet.cleanliness;
    if (total > (pet.peak_stat_sum || 0)) {
      pet.peak_stat_sum = total;
    }
  }

  function petFromDict(data) {
    if (!data || typeof data !== "object") throw new TypeError("save data must be an object");
    var name = typeof data.name === "string" ? data.name.trim() : "";
    if (!name) throw new Error("hamster name must be a non-empty string");
    var restoredDailyDate = data.daily_mode ? _normalizeDailyDate(data.daily_date) : "";
    var restoredRngState = restoredDailyDate ? _normalizeRngState(data.daily_rng_state) : null;
    var pet = createPet(name, data.animal_type, data.difficulty, restoredDailyDate, restoredRngState);
    pet.hunger = clampStat(Number.isFinite(Number(data.hunger)) ? Number(data.hunger) : INITIAL_STAT);
    pet.happiness = clampStat(Number.isFinite(Number(data.happiness)) ? Number(data.happiness) : INITIAL_STAT);
    pet.cleanliness = clampStat(Number.isFinite(Number(data.cleanliness)) ? Number(data.cleanliness) : INITIAL_STAT);
    pet.age = Number.isFinite(Number(data.age)) ? Math.max(0, Math.floor(Number(data.age))) : 0;
    pet.is_alive = data.is_alive !== false;
    pet.last_action = VALID_ACTIONS.indexOf(data.last_action) >= 0 ? data.last_action : "";
    pet.consecutive_count = Number.isFinite(Number(data.consecutive_count))
      ? Math.max(0, Math.floor(Number(data.consecutive_count)))
      : 0;
    pet.action_history = _normalizeActionHistory(data.action_history);
    if (data.action_counts && typeof data.action_counts === "object") {
      pet.action_counts = {
        feed: Math.max(0, Math.floor(Number(data.action_counts.feed) || 0)),
        play: Math.max(0, Math.floor(Number(data.action_counts.play) || 0)),
        clean: Math.max(0, Math.floor(Number(data.action_counts.clean) || 0)),
      };
    } else if (pet.action_history) {
      pet.action_counts = {
        feed: (pet.action_history.match(/F/g) || []).length,
        play: (pet.action_history.match(/P/g) || []).length,
        clean: (pet.action_history.match(/C/g) || []).length,
      };
    }
    var currentSum = pet.hunger + pet.happiness + pet.cleanliness;
    var rawPeak = Number(data.peak_stat_sum);
    pet.peak_stat_sum = Number.isFinite(rawPeak)
      ? Math.max(currentSum, Math.min(STAT_MAX * 3, Math.floor(rawPeak)))
      : Math.max(INITIAL_STAT * 3, currentSum);
    return pet;
  }

  function getStage(pet) {
    var th = ENGINE_DIFFICULTY_GROWTH[pet.difficulty] || ENGINE_DIFFICULTY_GROWTH.normal;
    if (pet.age <= th.baby) return "baby";
    if (pet.age <= th.child) return "child";
    if (pet.age <= th.teen) return "teen";
    return "adult";
  }

  function getFatigueMultiplier(pet, action) {
    if (action === pet.last_action) {
      pet.consecutive_count += 1;
    } else {
      pet.consecutive_count = 0;
    }
    pet.last_action = action;
    var tiers = ENGINE_DIFFICULTY_FATIGUE[pet.difficulty] || ENGINE_DIFFICULTY_FATIGUE.normal;
    if (pet.consecutive_count <= 0) return tiers[0];
    if (pet.consecutive_count === 1) return tiers[1];
    return tiers[2];
  }

  function applyCareAction(pet, action) {
    if (!pet.is_alive || VALID_ACTIONS.indexOf(action) < 0) return "";
    var mult = getFatigueMultiplier(pet, action);
    var boost = Math.round(ACTION_BOOST * mult);
    if (!pet.action_counts || typeof pet.action_counts !== "object") {
      pet.action_counts = { feed: 0, play: 0, clean: 0 };
    }
    pet.action_counts[action] = (pet.action_counts[action] || 0) + 1;
    pet.action_history = String(pet.action_history || "") + (ACTION_TO_CODE[action] || "");
    if (action === "feed") {
      pet.hunger = Math.min(STAT_MAX, pet.hunger + boost);
      _updatePeakStatSum(pet);
      return mult < 1.0
        ? pet.name + "에게 밥을 줬어요! 배고픔 +" + boost + " (또 밥이야... 🙄)"
        : pet.name + "에게 밥을 줬어요! 배고픔 +" + boost;
    }
    if (action === "play") {
      pet.happiness = Math.min(STAT_MAX, pet.happiness + boost);
      _updatePeakStatSum(pet);
      return mult < 1.0
        ? pet.name + "와(과) 놀아줬어요! 행복 +" + boost + " (같은 놀이는 지루해... 😒)"
        : pet.name + "와(과) 놀아줬어요! 행복 +" + boost;
    }
    pet.cleanliness = Math.min(STAT_MAX, pet.cleanliness + boost);
    _updatePeakStatSum(pet);
    return mult < 1.0
      ? pet.name + "을(를) 깨끗이 씻겨줬어요! 청결 +" + boost + " (또 씻어?! 😤)"
      : pet.name + "을(를) 깨끗이 씻겨줬어요! 청결 +" + boost;
  }

  function tickPet(pet, minutes, rng) {
    var rand = rng || Math.random;
    var mins = minutes == null ? 1 : minutes;
    if (!pet.is_alive || mins <= 0) return "";

    var baseDecay = TICK_DECAY * mins;
    var stage = getStage(pet);
    var stageMult =
      pet.difficulty === "hard" && stage === "adult"
        ? ENGINE_HARD_ADULT_DECAY_MULT
        : ENGINE_GROWTH_DECAY_MULT[stage] || 1.0;
    var diffMult = ENGINE_DIFFICULTY_DECAY_MULT[pet.difficulty] || 0.90;
    var decayBase = baseDecay * stageMult * diffMult;

    var hDecay = Math.round(decayBase * (0.7 + rand() * 0.6));
    var pDecay = Math.round(decayBase * (0.7 + rand() * 0.6));
    var cDecay = Math.round(decayBase * (0.7 + rand() * 0.6));

    var cascade = ENGINE_DIFFICULTY_CASCADE[pet.difficulty] || ENGINE_DIFFICULTY_CASCADE.normal;
    if (pet.cleanliness <= cascade.threshold) pDecay = Math.round(pDecay * cascade.mult);
    if (pet.happiness <= cascade.threshold) hDecay = Math.round(hDecay * cascade.mult);
    if (pet.hunger <= cascade.threshold) cDecay = Math.round(cDecay * cascade.mult);

    pet.hunger = Math.max(STAT_MIN, pet.hunger - hDecay);
    pet.happiness = Math.max(STAT_MIN, pet.happiness - pDecay);
    pet.cleanliness = Math.max(STAT_MIN, pet.cleanliness - cDecay);
    pet.age += mins;

    if (mins === 1) return "시간이 지나 상태가 조금 감소했어요...";
    return "⏰ " + mins + "분이 지나 상태가 감소했어요...";
  }

  function generateEvent(pet, rng) {
    if (!pet.is_alive) return null;
    var rand = rng || Math.random;
    var stage = getStage(pet);
    var diffChances =
      ENGINE_DIFFICULTY_EVENT_CHANCES[pet.difficulty] || ENGINE_DIFFICULTY_EVENT_CHANCES.normal;
    var chances = diffChances[stage] || [0.15, 0.20];

    var roll = rand();
    var ev = null;
    if (roll < chances[0]) {
      ev = EVENTS_POSITIVE[Math.floor(rand() * EVENTS_POSITIVE.length)];
    } else if (roll < chances[0] + chances[1]) {
      ev = EVENTS_NEGATIVE[Math.floor(rand() * EVENTS_NEGATIVE.length)];
    } else {
      return null;
    }

    pet.hunger = clampStat(pet.hunger + ev.hunger);
    pet.happiness = clampStat(pet.happiness + ev.happiness);
    pet.cleanliness = clampStat(pet.cleanliness + ev.cleanliness);
    _updatePeakStatSum(pet);

    var changes = [];
    var fields = [
      ["배고픔", "hunger"],
      ["행복", "happiness"],
      ["청결", "cleanliness"],
    ];
    for (var i = 0; i < fields.length; i++) {
      var val = ev[fields[i][1]];
      if (val !== 0) {
        changes.push(fields[i][0] + " " + (val > 0 ? "+" : "") + val);
      }
    }
    return ev.msg + " (" + changes.join(", ") + ")";
  }

  function checkAlive(pet) {
    if (
      pet.hunger <= STAT_MIN ||
      pet.happiness <= STAT_MIN ||
      pet.cleanliness <= STAT_MIN ||
      pet.age >= MAX_AGE
    ) {
      pet.is_alive = false;
    }
    return pet.is_alive;
  }

  function getDeathReason(pet) {
    var reasons = [];
    if (pet.age >= MAX_AGE) reasons.push("수명");
    if (pet.hunger <= STAT_MIN) reasons.push("배고픔");
    if (pet.happiness <= STAT_MIN) reasons.push("외로움");
    if (pet.cleanliness <= STAT_MIN) reasons.push("불결함");
    return reasons.length ? reasons.join(", ") : "수명";
  }

  function getMoodKey(pet) {
    if (!pet.is_alive) return "dead";
    var avg = (pet.hunger + pet.happiness + pet.cleanliness) / 3;
    if (avg >= 70) return "happy";
    if (avg >= 40) return "normal";
    return "sad";
  }

  function performAction(pet, action, rng) {
    if (!pet.is_alive || VALID_ACTIONS.indexOf(action) < 0) {
      return { logs: [], eventMsg: null };
    }
    var logs = [];
    var actMsg = applyCareAction(pet, action);
    if (actMsg) logs.push(actMsg);

    var tickMsg = tickPet(pet, 1, rng);
    if (tickMsg) logs.push(tickMsg);

    var eventMsg = generateEvent(pet, rng);
    if (eventMsg) logs.push(eventMsg);

    if (!checkAlive(pet)) {
      logs.push("😭 " + pet.name + "이(가) " + getDeathReason(pet) + "(으)로 쓰러졌어요... 게임 오버!");
    }
    return { logs: logs, eventMsg: eventMsg };
  }

  function createSession() {
    return {
      hamster: null,
      logs: [],
      gameStarted: false,
      lastTickTime: Date.now() / 1000,
      inventory: {},
      toast: "",
      userDemo: {},
      dailyMode: false,
      dailyDate: "",
      dailyRng: null,
    };
  }

  function applyAutoDecay(session, nowSec, rng) {
    var pet = session.hamster;
    if (!pet || !pet.is_alive) return false;
    var now = nowSec != null ? nowSec : Date.now() / 1000;
    var elapsedMinutes = Math.floor((now - session.lastTickTime) / 60);
    if (elapsedMinutes <= 0) return false;

    var effectiveRng = rng || (session.dailyMode && session.dailyRng ? session.dailyRng : null);
    var msg = tickPet(pet, elapsedMinutes, effectiveRng);
    if (session.dailyMode && session.dailyRng && typeof session.dailyRng.getState === "function") {
      pet.daily_rng_state = session.dailyRng.getState();
    }
    if (msg) session.logs.push(msg);
    if (!checkAlive(pet)) {
      session.logs.push("😭 " + pet.name + "이(가) " + getDeathReason(pet) + "(으)로 쓰러졌어요... 게임 오버!");
    }
    session.lastTickTime += elapsedMinutes * 60;
    return true;
  }

  function _fnv1aHex(str) {
    var s = String(str || "");
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return (h >>> 0).toString(16).toUpperCase().padStart(8, "0");
  }

  function _isValidIsoDate(dateStr) {
    if (typeof dateStr !== "string") return false;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
    if (!m) return false;
    var y = Number(m[1]);
    var mo = Number(m[2]);
    var d = Number(m[3]);
    var dt = new Date(Date.UTC(y, mo - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
  }

  function _getTitlePlain(age) {
    var n = Math.max(0, Math.floor(Number(age) || 0));
    var table = [
      [100, "전설의 집사"],
      [80, "동물 마스터"],
      [60, "프로 집사"],
      [40, "베테랑 집사"],
      [25, "3일차 집사"],
      [15, "초보 집사"],
      [0, "학대범"],
    ];
    for (var i = 0; i < table.length; i++) {
      if (n >= table[i][0]) return table[i][1];
    }
    return "학대범";
  }

  function determineEvolution(animalType, actionCounts, age, difficulty, peakStatSum) {
    var spec = GAME_SPEC;
    var evoCfg = spec.evolution;
    var animalsMap = {};
    for (var i = 0; i < spec.codex.animals.length; i++) {
      animalsMap[spec.codex.animals[i].id] = spec.codex.animals[i];
    }
    var safeAnimal = Object.prototype.hasOwnProperty.call(animalsMap, animalType) ? animalType : "hamster";
    var animalMeta = animalsMap[safeAnimal];

    var counts = actionCounts || {};
    var feed = Math.max(0, Math.floor(Number(counts.feed) || 0));
    var play = Math.max(0, Math.floor(Number(counts.play) || 0));
    var clean = Math.max(0, Math.floor(Number(counts.clean) || 0));
    var total = feed + play + clean;

    var safeAge = Math.max(0, Math.floor(Number(age) || 0));
    var safePeak = Math.max(0, Math.floor(Number(peakStatSum != null ? peakStatSum : 150) || 0));
    var safeDiff = VALID_DIFFICULTIES.indexOf(difficulty) >= 0 ? difficulty : "normal";

    var rFeed = total > 0 ? feed / total : 0;
    var rPlay = total > 0 ? play / total : 0;
    var rClean = total > 0 ? clean / total : 0;

    var branchMap = {};
    for (var b = 0; b < evoCfg.branches.length; b++) {
      branchMap[evoCfg.branches[b].id] = evoCfg.branches[b];
    }
    var rareMap = {};
    for (var r = 0; r < evoCfg.rare_variants.length; r++) {
      rareMap[evoCfg.rare_variants[r].id] = evoCfg.rare_variants[r];
    }

    var goldenRule = evoCfg.golden_rule;
    var ratioSpread = Math.max(rFeed, rPlay, rClean) - Math.min(rFeed, rPlay, rClean);
    var isGolden =
      safeAge >= goldenRule.min_age &&
      Math.min(feed, play, clean) >= goldenRule.min_each_action &&
      total > 0 &&
      ratioSpread <= goldenRule.max_ratio_spread + 1e-9 &&
      safePeak >= goldenRule.min_peak_stat_sum;

    var chosen;
    var unlocked;
    if (isGolden) {
      chosen = rareMap.golden;
      unlocked = true;
    } else if (total < evoCfg.min_actions) {
      chosen = branchMap.balanced;
      unlocked = false;
    } else {
      var dom = evoCfg.dominant_threshold;
      if (rFeed >= dom && feed >= play && feed >= clean) {
        chosen = branchMap.vitality;
      } else if (rPlay >= dom && play > feed && play >= clean) {
        chosen = branchMap.joy;
      } else if (rClean >= dom && clean > feed && clean > play) {
        chosen = branchMap.hygiene;
      } else {
        chosen = branchMap.balanced;
      }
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
      difficulty: safeDiff,
      ratios: {
        feed: Math.round(rFeed * 100),
        play: Math.round(rPlay * 100),
        clean: Math.round(rClean * 100),
      },
    };
  }

  function computeReplayScore(age, peakStatSum, branchId) {
    var safeAge = Math.max(0, Math.floor(Number(age) || 0));
    var safePeak = Math.max(0, Math.floor(Number(peakStatSum) || 0));
    var bonus = branchId === "golden" ? GAME_SPEC.replay.golden_score_bonus : 0;
    return safeAge * 100 + Math.floor(safePeak / 3) + bonus;
  }

  function encodeReplayCode(dateStr, petType, difficulty, actions) {
    var cfg = GAME_SPEC.replay;
    if (!_isValidIsoDate(dateStr)) {
      throw new Error("dateStr must be a valid YYYY-MM-DD date");
    }
    var cleanDate = dateStr.trim();
    var yyyymmdd = cleanDate.replace(/-/g, "");
    var petCode = cfg.animal_codes[petType];
    if (!petCode) throw new Error("unsupported petType: " + petType);
    var diffCode = cfg.difficulty_codes[difficulty];
    if (!diffCode) throw new Error("unsupported difficulty: " + difficulty);

    var chars = [];
    if (typeof actions === "string") {
      var up = actions.trim().toUpperCase();
      for (var i = 0; i < up.length; i++) {
        if (up[i] !== "F" && up[i] !== "P" && up[i] !== "C") {
          throw new Error("invalid action code: " + up[i]);
        }
        chars.push(up[i]);
      }
    } else if (Array.isArray(actions)) {
      for (var j = 0; j < actions.length; j++) {
        var raw = String(actions[j] || "").trim();
        var low = raw.toLowerCase();
        var upper = raw.toUpperCase();
        if (cfg.action_codes[low]) {
          chars.push(cfg.action_codes[low]);
        } else if (upper === "F" || upper === "P" || upper === "C") {
          chars.push(upper);
        } else {
          throw new Error("invalid action: " + raw);
        }
      }
    } else {
      throw new Error("actions must be a string or array");
    }

    if (!chars.length) throw new Error("actions must not be empty");
    if (chars.length > cfg.max_actions) {
      throw new Error("actions length exceeds max (" + cfg.max_actions + ")");
    }
    var actionSeq = chars.join("");
    var checksum = _fnv1aHex(cfg.prefix + ":" + yyyymmdd + ":" + petCode + diffCode + ":" + actionSeq);
    return cfg.prefix + "-" + yyyymmdd + "-" + petCode + diffCode + "-" + actionSeq + "-" + checksum;
  }

  function verifyDailyReplay(code) {
    if (typeof code !== "string" || !code.trim()) {
      return { valid: false, error: "리플레이 코드가 비어 있습니다." };
    }
    var normalized = code.trim().toUpperCase();
    var m = /^([A-Z]{2})-(\d{8})-([A-Z])([A-Z])-([FPC]+)-([0-9A-F]{8})$/.exec(normalized);
    if (!m) {
      return { valid: false, error: "리플레이 코드 형식이 올바르지 않습니다." };
    }

    var cfg = GAME_SPEC.replay;
    var prefix = m[1];
    var yyyymmdd = m[2];
    var petCode = m[3];
    var diffCode = m[4];
    var actionSeq = m[5];
    var givenChecksum = m[6];

    if (prefix !== cfg.prefix) {
      return { valid: false, error: "지원하지 않는 코드 접두사입니다." };
    }
    if (actionSeq.length > cfg.max_actions) {
      return { valid: false, error: "행동 시퀀스가 최대 길이(" + cfg.max_actions + ")를 초과했습니다." };
    }

    var isoDate = yyyymmdd.slice(0, 4) + "-" + yyyymmdd.slice(4, 6) + "-" + yyyymmdd.slice(6, 8);
    if (!_isValidIsoDate(isoDate)) {
      return { valid: false, error: "유효하지 않은 챌린지 날짜입니다." };
    }

    var codeToAnimal = {};
    Object.keys(cfg.animal_codes).forEach(function (k) { codeToAnimal[cfg.animal_codes[k]] = k; });
    var codeToDiff = {};
    Object.keys(cfg.difficulty_codes).forEach(function (k) { codeToDiff[cfg.difficulty_codes[k]] = k; });
    var codeToAction = {};
    Object.keys(cfg.action_codes).forEach(function (k) { codeToAction[cfg.action_codes[k]] = k; });

    var petType = codeToAnimal[petCode];
    if (!petType) return { valid: false, error: "알 수 없는 동물 코드입니다." };

    var difficulty = codeToDiff[diffCode];
    if (!difficulty) return { valid: false, error: "알 수 없는 난이도 코드입니다." };
    if (difficulty !== "normal") {
      return { valid: false, error: "오늘의 챌린지는 보통(normal) 난이도만 검증할 수 있습니다." };
    }

    var expectedChecksum = _fnv1aHex(prefix + ":" + yyyymmdd + ":" + petCode + diffCode + ":" + actionSeq);
    if (givenChecksum !== expectedChecksum) {
      return { valid: false, error: "체크섬 불일치: 코드가 위조되었거나 손상되었습니다." };
    }

    var rng = _createSeededRng(isoDate, null);
    var pet = createPet("리플레이", petType, difficulty, isoDate, rng.getState());
    var executed = 0;
    for (var i = 0; i < actionSeq.length; i++) {
      if (!pet.is_alive) {
        return {
          valid: false,
          error: "사망 이후 불필요한 행동이 포함되어 있어 위조된 리플레이입니다.",
        };
      }
      performAction(pet, codeToAction[actionSeq[i]], rng);
      pet.daily_rng_state = rng.getState();
      executed += 1;
    }

    var evo = determineEvolution(pet.animal_type, pet.action_counts, pet.age, pet.difficulty, pet.peak_stat_sum);
    var score = computeReplayScore(pet.age, pet.peak_stat_sum, evo.branch);

    return {
      valid: true,
      code: normalized,
      date: isoDate,
      pet_type: petType,
      difficulty: difficulty,
      actions: actionSeq,
      action_count: executed,
      survived_turns: pet.age,
      survival_days: pet.age,
      score: score,
      is_alive: pet.is_alive,
      death_reason: pet.is_alive ? "" : getDeathReason(pet),
      title: _getTitlePlain(pet.age),
      evolution: evo,
      final_stats: {
        hunger: pet.hunger,
        happiness: pet.happiness,
        cleanliness: pet.cleanliness,
      },
      peak_stat_sum: pet.peak_stat_sum,
      action_counts: Object.assign({}, pet.action_counts),
      rng_end_state: pet.daily_rng_state,
      checksum: expectedChecksum,
    };
  }

  function buildGameState(session) {
    if (!session.gameStarted || !session.hamster) {
      var startState = { screen: "start" };
      if (session.toast) {
        startState.toast = session.toast;
        session.toast = "";
      }
      return startState;
    }

    if (session.hamster.is_alive) {
      applyAutoDecay(session);
    }

    var pet = session.hamster;
    if (session.dailyMode && session.dailyRng && typeof session.dailyRng.getState === "function") {
      pet.daily_rng_state = session.dailyRng.getState();
    }
    var isDaily = Boolean(session.dailyMode || pet.daily_mode);
    var dailyDate = session.dailyDate || pet.daily_date || "";
    var evolution = determineEvolution(
      pet.animal_type,
      pet.action_counts,
      pet.age,
      pet.difficulty,
      pet.peak_stat_sum
    );
    var replayCode = "";
    if (isDaily && dailyDate && pet.action_history) {
      try {
        replayCode = encodeReplayCode(dailyDate, pet.animal_type, pet.difficulty, pet.action_history);
      } catch (e) {
        replayCode = "";
      }
    }
    var state = {
      hamster: Object.assign({}, pet, {
        action_counts: Object.assign({}, pet.action_counts || { feed: 0, play: 0, clean: 0 }),
      }),
      mood: getMoodKey(pet),
      logs: session.logs.slice(),
      inventory: Object.assign({}, session.inventory),
      save_meta: { user_demo: Object.assign({}, session.userDemo) },
      daily_mode: isDaily,
      daily_date: dailyDate,
      evolution: evolution,
      replay_code: replayCode,
    };

    if (session.toast) {
      state.toast = session.toast;
      session.toast = "";
    }

    if (!pet.is_alive) {
      state.screen = "gameover";
      state.death_reason = getDeathReason(pet);
    } else {
      state.screen = "play";
    }
    return state;
  }

  function handleSessionAction(session, payload, rng) {
    var action = payload && payload.action;
    if (action === "start") {
      var name = String(payload.name || "").trim();
      if (!name) return false;
      var isDaily = Boolean(payload.daily_mode);
      var dailyDate = isDaily
        ? (_normalizeDailyDate(payload.daily_date) || _getFallbackDailyDate())
        : "";
      session.dailyMode = isDaily;
      session.dailyDate = dailyDate;
      session.dailyRng = isDaily ? _createSeededRng(dailyDate) : null;
      var initialRngState =
        session.dailyRng && typeof session.dailyRng.getState === "function"
          ? session.dailyRng.getState()
          : null;
      session.hamster = createPet(
        name,
        payload.animal_type || "hamster",
        isDaily ? "normal" : payload.difficulty || "normal",
        dailyDate,
        initialRngState
      );
      session.gameStarted = true;
      session.lastTickTime = Date.now() / 1000;
      session.logs = isDaily
        ? ["🗓️ [오늘의 챌린지 " + dailyDate + "] " + name + "의 도전이 시작되었어요!"]
        : ["🎉 " + name + "이(가) 태어났어요! 잘 돌봐주세요!"];
      session.userDemo = { age_range: payload.age_range || "", gender: payload.gender || "" };
      return true;
    }
    if (action === "restore") {
      var data = payload.save_data || {};
      try {
        var restored = petFromDict(data.hamster);
        session.hamster = restored;
        session.dailyMode = Boolean(restored.daily_mode && restored.daily_date);
        session.dailyDate = restored.daily_date || "";
        session.dailyRng = session.dailyMode
          ? _createSeededRng(session.dailyDate, restored.daily_rng_state)
          : null;
        if (session.dailyRng && typeof session.dailyRng.getState === "function") {
          restored.daily_rng_state = session.dailyRng.getState();
        }
        session.logs = Array.isArray(data.logs) ? data.logs.slice() : [];
        session.lastTickTime = Date.now() / 1000;
        session.inventory = data.inventory || {};
        session.userDemo = data.user_demo || {};
        session.gameStarted = true;
        session.logs.push("📂 저장된 게임을 불러왔어요! (" + restored.name + ")");
        return true;
      } catch (e) {
        session.toast = "⚠️ 저장 데이터를 불러올 수 없어요.";
        return true;
      }
    }
    if (VALID_ACTIONS.indexOf(action) >= 0) {
      if (session.hamster && session.hamster.is_alive) {
        var effectiveRng = rng || (session.dailyMode && session.dailyRng ? session.dailyRng : null);
        var res = performAction(session.hamster, action, effectiveRng);
        if (session.dailyMode && session.dailyRng && typeof session.dailyRng.getState === "function") {
          session.hamster.daily_rng_state = session.dailyRng.getState();
        }
        session.logs = session.logs.concat(res.logs);
        if (res.eventMsg) session.toast = res.eventMsg;
        return true;
      }
      return false;
    }
    if (action === "contact") {
      session.toast = "ℹ️ 정적 웹 데모에서는 서버로 문의가 전송되지 않습니다. 포트폴리오 Contact 또는 GitHub를 이용해 주세요.";
      return true;
    }
    if (action === "restart") {
      session.hamster = null;
      session.logs = [];
      session.gameStarted = false;
      session.lastTickTime = Date.now() / 1000;
      session.inventory = {};
      session.toast = "";
      session.userDemo = {};
      session.dailyMode = false;
      session.dailyDate = "";
      session.dailyRng = null;
      return true;
    }
    return false;
  }

  var api = {
    STAT_MIN: STAT_MIN,
    STAT_MAX: STAT_MAX,
    ACTION_BOOST: ACTION_BOOST,
    TICK_DECAY: TICK_DECAY,
    MAX_AGE: MAX_AGE,
    INITIAL_STAT: INITIAL_STAT,
    createPet: createPet,
    petFromDict: petFromDict,
    getStage: getStage,
    applyCareAction: applyCareAction,
    tickPet: tickPet,
    generateEvent: generateEvent,
    checkAlive: checkAlive,
    getDeathReason: getDeathReason,
    getMoodKey: getMoodKey,
    performAction: performAction,
    createSession: createSession,
    applyAutoDecay: applyAutoDecay,
    buildGameState: buildGameState,
    handleSessionAction: handleSessionAction,
    GAME_SPEC: GAME_SPEC,
    determineEvolution: determineEvolution,
    computeReplayScore: computeReplayScore,
    encodeReplayCode: encodeReplayCode,
    verifyDailyReplay: verifyDailyReplay,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }

  /* Browser standalone bootstrap */
  if (typeof window !== "undefined" && typeof document !== "undefined") {
    root.IS_STATIC_MODE = true;
    root.RaisingPetEngine = api;
    var session = createSession();

    function renderCurrent() {
      if (typeof onRender === "function") {
        onRender({ data: { args: { game_state: buildGameState(session) } } });
      }
    }

    root.stSetHeight = function () {};
    root.sendAction = function (action, extra) {
      var payload = Object.assign({ action: action, ts: Date.now() }, extra || {});
      if (handleSessionAction(session, payload)) {
        renderCurrent();
      }
    };

    /* Check real-time 1-minute auto-decay every 10s */
    root._engineAutoDecayTimer = setInterval(function () {
      if (session.gameStarted && session.hamster && session.hamster.is_alive) {
        if (applyAutoDecay(session)) {
          renderCurrent();
        }
      }
    }, 10000);

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", renderCurrent);
    } else {
      renderCurrent();
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
