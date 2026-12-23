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
    };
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
    if (action === "feed") {
      pet.hunger = Math.min(STAT_MAX, pet.hunger + boost);
      return mult < 1.0
        ? pet.name + "에게 밥을 줬어요! 배고픔 +" + boost + " (또 밥이야... 🙄)"
        : pet.name + "에게 밥을 줬어요! 배고픔 +" + boost;
    }
    if (action === "play") {
      pet.happiness = Math.min(STAT_MAX, pet.happiness + boost);
      return mult < 1.0
        ? pet.name + "와(과) 놀아줬어요! 행복 +" + boost + " (같은 놀이는 지루해... 😒)"
        : pet.name + "와(과) 놀아줬어요! 행복 +" + boost;
    }
    pet.cleanliness = Math.min(STAT_MAX, pet.cleanliness + boost);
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
    var state = {
      hamster: Object.assign({}, pet),
      mood: getMoodKey(pet),
      logs: session.logs.slice(),
      inventory: Object.assign({}, session.inventory),
      save_meta: { user_demo: Object.assign({}, session.userDemo) },
      daily_mode: Boolean(session.dailyMode || pet.daily_mode),
      daily_date: session.dailyDate || pet.daily_date || "",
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
