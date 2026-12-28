/* app.js - 메인 앱 로직 & 이벤트 핸들러 */

/* ══════════════════════════════════════════════════════
   ZERO-ASSET 8-BIT WEB AUDIO SFX SYNTHESIZER
   ══════════════════════════════════════════════════════ */
var SFX_STORAGE_KEY = "raising_pet_sfx_enabled_v1";
var _sfxEnabled = null;

function isSfxEnabled() {
  if (_sfxEnabled === null) {
    try {
      _sfxEnabled = localStorage.getItem(SFX_STORAGE_KEY) !== "false";
    } catch (e) {
      _sfxEnabled = true;
    }
  }
  return _sfxEnabled;
}

function setSfxEnabled(enabled) {
  _sfxEnabled = Boolean(enabled);
  try {
    localStorage.setItem(SFX_STORAGE_KEY, _sfxEnabled ? "true" : "false");
  } catch (e) {}
}

function syncSfxToggleButtons() {
  if (typeof document === "undefined" || !document.querySelectorAll) return;
  var enabled = isSfxEnabled();
  var icon = enabled ? "🔊" : "🔇";
  var label = enabled ? "효과음 끄기" : "효과음 켜기";
  var buttons = document.querySelectorAll(".sfx-toggle-btn");
  buttons.forEach(function(btn) {
    btn.textContent = icon;
    btn.classList.toggle("muted", !enabled);
    btn.setAttribute("aria-pressed", enabled ? "true" : "false");
    btn.setAttribute("aria-label", label);
    btn.title = label;
  });
}

function getSfxContext() {
  if (typeof window === "undefined") return null;
  var AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (typeof AudioCtx !== "function") return null;
  try {
    if (!window._sfxAudioCtx) {
      window._sfxAudioCtx = new AudioCtx();
    }
    if (window._sfxAudioCtx.state === "suspended" && typeof window._sfxAudioCtx.resume === "function") {
      var res = window._sfxAudioCtx.resume();
      if (res && typeof res.catch === "function") res.catch(function() {});
    }
    return window._sfxAudioCtx;
  } catch (e) {
    return null;
  }
}

function playSfx(type) {
  if (!isSfxEnabled()) return false;
  var ctx = getSfxContext();
  if (!ctx || typeof ctx.createOscillator !== "function" || typeof ctx.createGain !== "function") {
    return false;
  }
  var patterns = {
    action: [
      { freq: 523.25, dur: 0.055, wave: "square", gain: 0.08 },
      { freq: 659.25, dur: 0.065, wave: "square", gain: 0.08 },
    ],
    positive: [
      { freq: 523.25, dur: 0.055, wave: "square", gain: 0.075 },
      { freq: 659.25, dur: 0.055, wave: "square", gain: 0.075 },
      { freq: 783.99, dur: 0.06, wave: "square", gain: 0.08 },
      { freq: 1046.5, dur: 0.11, wave: "square", gain: 0.085 },
    ],
    danger: [
      { freq: 246.94, dur: 0.085, wave: "sawtooth", gain: 0.085 },
      { freq: 185.0, dur: 0.12, wave: "sawtooth", gain: 0.09 },
    ],
    gameover: [
      { freq: 392.0, dur: 0.12, wave: "square", gain: 0.085 },
      { freq: 349.23, dur: 0.12, wave: "square", gain: 0.085 },
      { freq: 311.13, dur: 0.13, wave: "square", gain: 0.085 },
      { freq: 261.63, dur: 0.24, wave: "triangle", gain: 0.1 },
    ],
  };
  var notes = patterns[type] || patterns.action;
  try {
    var cursor = Number(ctx.currentTime) || 0;
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      var osc = ctx.createOscillator();
      var gainNode = ctx.createGain();
      osc.type = n.wave || "square";
      if (osc.frequency && typeof osc.frequency.setValueAtTime === "function") {
        osc.frequency.setValueAtTime(n.freq, cursor);
      }
      if (gainNode.gain && typeof gainNode.gain.setValueAtTime === "function") {
        gainNode.gain.setValueAtTime(0.0001, cursor);
        if (typeof gainNode.gain.linearRampToValueAtTime === "function") {
          gainNode.gain.linearRampToValueAtTime(n.gain, cursor + 0.008);
        }
        if (typeof gainNode.gain.exponentialRampToValueAtTime === "function") {
          gainNode.gain.exponentialRampToValueAtTime(0.0001, cursor + n.dur);
        }
      }
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(cursor);
      osc.stop(cursor + n.dur + 0.01);
      cursor += n.dur + 0.015;
    }
    return true;
  } catch (e) {
    return false;
  }
}

function toggleSfx() {
  var next = !isSfxEnabled();
  setSfxEnabled(next);
  syncSfxToggleButtons();
  if (next) playSfx("positive");
  if (typeof showToast === "function") {
    showToast(next ? "🔊 효과음이 켜졌어요" : "🔇 효과음이 꺼졌어요");
  }
  return next;
}

/* ══════════════════════════════════════════════════════
   STAT DELTA FLOATING TEXT ANIMATION
   ══════════════════════════════════════════════════════ */
function formatStatDelta(delta) {
  var n = Math.round(Number(delta));
  if (!Number.isFinite(n) || n === 0) return "";
  return n > 0 ? ("+" + n) : String(n);
}

function showStatDeltas(deltas) {
  if (!deltas || typeof document === "undefined") return [];
  var targets = [
    { key: "hunger", barId: "bar-hunger" },
    { key: "happiness", barId: "bar-happy" },
    { key: "cleanliness", barId: "bar-clean" },
  ];
  var spawned = [];
  for (var i = 0; i < targets.length; i++) {
    var t = targets[i];
    var rawDelta = deltas[t.key];
    var text = formatStatDelta(rawDelta);
    if (!text) continue;
    var barEl = document.getElementById(t.barId);
    if (!barEl) continue;
    var host = (typeof barEl.closest === "function" ? barEl.closest(".status-item") : null) || barEl.parentNode;
    if (!host) continue;
    var oldBadges = host.querySelectorAll ? host.querySelectorAll('.stat-delta-float[data-stat="' + t.key + '"]') : [];
    for (var j = 0; j < oldBadges.length; j++) {
      if (oldBadges[j] && oldBadges[j].remove) oldBadges[j].remove();
    }
    var badge = document.createElement("span");
    var isPos = Number(rawDelta) > 0;
    badge.className = "stat-delta-float " + (isPos ? "positive" : "negative");
    badge.setAttribute("data-stat", t.key);
    badge.setAttribute("aria-hidden", "true");
    badge.textContent = text;
    host.appendChild(badge);
    spawned.push({ stat: t.key, text: text, positive: isPos });
    (function(el) {
      setTimeout(function() {
        if (el && el.parentNode) el.remove();
      }, 1150);
    })(badge);
  }
  return spawned;
}

/* ══════════════════════════════════════════════════════
   HALL OF FAME TAB SWITCHER
   ══════════════════════════════════════════════════════ */
function selectLeaderboardTab(mode) {
  var valid = (mode === "normal" || mode === "daily") ? mode : "all";
  window._leaderboardTab = valid;
  if (typeof document === "undefined" || !document.querySelectorAll || typeof renderLeaderboardSection !== "function") {
    return valid;
  }
  var containers = document.querySelectorAll('[data-lb-container="true"]');
  containers.forEach(function(el) {
    var embedded = el.dataset && el.dataset.lbEmbedded === "true";
    var compact = el.dataset && el.dataset.lbCompact === "true";
    var wrap = document.createElement("div");
    wrap.innerHTML = renderLeaderboardSection({ embedded: embedded, compact: compact, mode: valid });
    if (wrap.firstElementChild && typeof el.replaceWith === "function") {
      el.replaceWith(wrap.firstElementChild);
    }
  });
  return valid;
}

/* ══════════════════════════════════════════════════════
   COOKIE CONSENT BANNER
   ══════════════════════════════════════════════════════ */
function showConsentBanner() {
  if (hasConsentDecision()) return;
  if (document.getElementById("consentBanner")) return;
  var banner = document.createElement("div");
  banner.className = "consent-banner";
  banner.id = "consentBanner";
  banner.innerHTML = '<div class="consent-inner">'
    + '<div class="consent-title">🔒 개인정보 수집 안내</div>'
    + '<div class="consent-text">게임 개선을 위해 서비스 이용 기록(방문, 클릭 등)을 Google Analytics로 수집합니다.'
    + ' 자세한 내용은 <a href="javascript:void(0)" onclick="showPrivacyModal()">개인정보처리방침</a>을 확인해주세요.</div>'
    + '<div class="consent-buttons">'
    + '<button class="consent-btn accept" onclick="acceptConsent()">✅ 동의</button>'
    + '<button class="consent-btn decline" onclick="declineConsent()">❌ 거부</button>'
    + '</div></div>';
  document.body.appendChild(banner);
}

function acceptConsent() {
  setConsent("granted");
  var banner = document.getElementById("consentBanner");
  if (banner) banner.remove();
  showToast("✅ 분석 데이터 수집에 동의하셨습니다");
  /* GA4 로드 시점 (추후 gtag 스크립트 삽입) */
}

function declineConsent() {
  setConsent("denied");
  var banner = document.getElementById("consentBanner");
  if (banner) banner.remove();
  showToast("🚫 분석 데이터를 수집하지 않습니다");
}

/* ══════════════════════════════════════════════════════
   PRIVACY POLICY MODAL
   ══════════════════════════════════════════════════════ */
function showPrivacyModal() {
  if (document.getElementById("privacyModal")) return;
  var container = document.createElement("div");
  container.id = "privacyModalWrap";
  container.innerHTML = renderPrivacyModal();
  document.body.appendChild(container.firstElementChild);
}

function closePrivacyModal() {
  var modal = document.getElementById("privacyModal");
  if (modal) modal.remove();
}

/* ══════════════════════════════════════════════════════
   COLLECTION / ENCYCLOPEDIA MODAL (도감)
   ══════════════════════════════════════════════════════ */
function showCollectionModal() {
  var existing = document.getElementById("collectionModal");
  if (existing) existing.remove();
  var container = document.createElement("div");
  container.id = "collectionModalWrap";
  container.innerHTML = renderCollectionModal();
  document.body.appendChild(container.firstElementChild);
}

function closeCollectionModal() {
  var modal = document.getElementById("collectionModal");
  if (modal) modal.remove();
}

/* ══════════════════════════════════════════════════════
   REPLAY VERIFICATION MODAL (리플레이 코드 복사 & 검증)
   ══════════════════════════════════════════════════════ */
function copyReplayCode(code) {
  var text = typeof code === "string" ? code.trim() : "";
  if (!text) {
    showToast("⚠️ 복사할 리플레이 코드가 없어요");
    return false;
  }
  if (typeof _copyTextSafe === "function") {
    _copyTextSafe(text, "🔐 리플레이 코드를 복사했어요! 친구에게 공유해보세요");
    return true;
  }
  showToast("🔐 코드: " + text);
  return true;
}

function showReplayVerifyModal(prefillCode) {
  var existing = document.getElementById("replayVerifyModal");
  if (existing) existing.remove();
  if (typeof renderReplayVerifyModal !== "function") return;
  var container = document.createElement("div");
  container.id = "replayVerifyModalWrap";
  container.innerHTML = renderReplayVerifyModal(prefillCode || "");
  document.body.appendChild(container.firstElementChild);
  var inp = document.getElementById("replayCodeInput");
  if (inp) inp.focus();
  if (prefillCode) {
    runReplayVerification();
  }
}

function closeReplayVerifyModal() {
  var modal = document.getElementById("replayVerifyModal");
  if (modal) modal.remove();
}

function runReplayVerification() {
  var inp = document.getElementById("replayCodeInput");
  var out = document.getElementById("replayVerifyResult");
  var code = inp ? inp.value.trim() : "";
  var res;
  if (typeof window !== "undefined" && window.RaisingPetEngine && typeof window.RaisingPetEngine.verifyDailyReplay === "function") {
    res = window.RaisingPetEngine.verifyDailyReplay(code);
  } else {
    res = { valid: false, error: "정적 웹 엔진이 로드되지 않았습니다." };
  }
  if (out && typeof renderReplayVerificationResult === "function") {
    out.innerHTML = renderReplayVerificationResult(res);
  }
  if (res && res.valid) {
    playSfx("positive");
  } else {
    playSfx("danger");
  }
  return res;
}

/* ══════════════════════════════════════════════════════
   CONTACT MODAL
   ══════════════════════════════════════════════════════ */
function showContactModal(presetType) {
  if (document.getElementById("contactModal")) return;
  var container = document.createElement("div");
  container.id = "contactModalWrap";
  container.innerHTML = renderContactModal();
  document.body.appendChild(container.firstElementChild);
  if (presetType) {
    var sel = document.getElementById("contactType");
    if (sel) {
      for (var i = 0; i < sel.options.length; i++) {
        if (sel.options[i].value === presetType) { sel.selectedIndex = i; break; }
      }
    }
  }
}

function closeContactModal() {
  var modal = document.getElementById("contactModal");
  if (modal) modal.remove();
}

function submitContact() {
  var resultEl = document.getElementById("contactResult");
  if (typeof window !== "undefined" && window.IS_STATIC_MODE) {
    if (resultEl) {
      resultEl.innerHTML = '<div class="warning-msg">정적 웹 데모에서는 서버 문의 전송이 지원되지 않습니다. 포트폴리오 Contact 또는 GitHub를 이용해 주세요.</div>';
    }
    return;
  }
  var typeEl = document.getElementById("contactType");
  var emailIdEl = document.getElementById("contactEmailId");
  var emailDomainEl = document.getElementById("contactEmailDomain");
  var emailCustomEl = document.getElementById("contactEmailCustom");
  var msgEl = document.getElementById("contactMsg");
  var msg = msgEl ? msgEl.value.trim() : "";
  if (!msg) {
    if (resultEl) resultEl.innerHTML = '<div class="warning-msg">문의 내용을 입력해주세요!</div>';
    if (msgEl) { msgEl.focus(); msgEl.style.borderColor = "#FF4444"; }
    return;
  }
  var contactType = typeEl ? typeEl.value : "";
  var emailId = emailIdEl ? emailIdEl.value.trim() : "";
  var domain = emailDomainEl ? emailDomainEl.value : "";
  if (!domain && emailCustomEl) domain = emailCustomEl.value.trim();
  var email = emailId ? (emailId + "@" + domain) : "";
  sendAction("contact", { contact_type: contactType, email: email, message: msg });
  closeContactModal();
}

function onEmailDomainChange() {
  var domainEl = document.getElementById("contactEmailDomain");
  var customEl = document.getElementById("contactEmailCustom");
  var resetBtn = document.getElementById("emailDomainReset");
  if (!domainEl || !customEl) return;
  if (domainEl.value === "") {
    domainEl.style.display = "none";
    customEl.style.display = "block";
    if (resetBtn) resetBtn.style.display = "flex";
    customEl.focus();
  }
}

function resetEmailDomain() {
  var domainEl = document.getElementById("contactEmailDomain");
  var customEl = document.getElementById("contactEmailCustom");
  var resetBtn = document.getElementById("emailDomainReset");
  if (domainEl) { domainEl.value = "naver.com"; domainEl.style.display = ""; }
  if (customEl) { customEl.style.display = "none"; customEl.value = ""; }
  if (resetBtn) resetBtn.style.display = "none";
}

/* ══════════════════════════════════════════════════════
   HOME / START
   ══════════════════════════════════════════════════════ */
function onGoHome() {
  if (confirm("홈 화면으로 돌아갈까요?\n저장하지 않은 변경사항은 사라집니다.")) {
    sendAction("restart");
  }
}

function selectAnimal(animal) {
  window._selectedAnimal = animal;
  var cards = document.querySelectorAll(".animal-card");
  cards.forEach(function(c) { c.classList.remove("selected"); });
  var sel = document.querySelector('.animal-card[data-animal="' + animal + '"]');
  if (sel) sel.classList.add("selected");
  updatePreview();
}

function selectDifficulty(diff) {
  if (window._dailyChallengeMode && diff !== "normal") {
    showToast("🗓️ 오늘의 챌린지는 공정한 경쟁을 위해 보통 난이도로 고정됩니다!");
    diff = "normal";
  }
  window._selectedDifficulty = diff;
  window._currentDifficulty = diff;
  var cards = document.querySelectorAll(".diff-card");
  cards.forEach(function(c) { c.classList.remove("selected"); });
  var sel = document.querySelector('.diff-card[data-diff="' + diff + '"]');
  if (sel) sel.classList.add("selected");
}

function toggleDailyChallenge() {
  window._dailyChallengeMode = !window._dailyChallengeMode;
  var isDaily = Boolean(window._dailyChallengeMode);
  if (isDaily) {
    selectDifficulty("normal");
  }
  var btn = document.getElementById("dailyToggleBtn");
  if (btn) {
    btn.classList.toggle("active", isDaily);
    btn.setAttribute("aria-pressed", isDaily ? "true" : "false");
  }
  var stateBadge = document.getElementById("dailyToggleState");
  if (stateBadge) stateBadge.textContent = isDaily ? "ON" : "OFF";
  var startBtn = document.getElementById("startPrimaryBtn");
  if (startBtn) startBtn.textContent = isDaily ? "🗓️ 오늘의 챌린지 시작!" : "🎮 게임 시작!";
}

function onStartGame() {
  var input = document.getElementById("nameInput");
  var name = input ? input.value.trim() : "";
  if (!name) {
    var w = document.getElementById("startWarning");
    if (w) w.innerHTML = '<div class="warning-msg">이름을 입력해주세요!</div>';
    if (input) { input.focus(); input.style.borderColor = "#FF4444"; }
    return;
  }
  var animal_type = window._selectedAnimal || "hamster";
  var dailyMode = Boolean(window._dailyChallengeMode);
  var difficulty = dailyMode ? "normal" : (window._selectedDifficulty || "normal");
  window._currentDifficulty = difficulty;
  var dailyDate = dailyMode && typeof getDailyChallengeDate === "function" ? getDailyChallengeDate() : "";
  window._dailyChallengeDate = dailyDate;
  var ageSel = document.getElementById("ageSelect");
  var genderSel = document.getElementById("genderSelect");
  var ageRange = ageSel ? ageSel.value : "";
  var gender = genderSel ? genderSel.value : "";
  sendAction("start", {
    name: name,
    animal_type: animal_type,
    difficulty: difficulty,
    daily_mode: dailyMode,
    daily_date: dailyDate,
    age_range: ageRange,
    gender: gender
  });
}

/* ══════════════════════════════════════════════════════
   KEYDOWN EVENT LISTENER
   ══════════════════════════════════════════════════════ */
document.addEventListener("keydown", function(e) {
  if (e.key === "Escape") {
    closeCollectionModal();
    closeReplayVerifyModal();
    closeSaveModal();
    closeContactModal();
    closePrivacyModal();
    return;
  }
  if (e.key === "Enter" && document.getElementById("replayCodeInput") && document.activeElement === document.getElementById("replayCodeInput")) {
    runReplayVerification();
    return;
  }
  if (e.key === "Enter" && document.getElementById("nameInput")) onStartGame();
});

/* ══════════════════════════════════════════════════════
   SAVE LIST MODAL
   ══════════════════════════════════════════════════════ */
function showSaveListModal(mode) {
  var saves = listLocalSaves();
  var backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.id = "saveModal";
  backdrop.onclick = function(e) { if (e.target === backdrop) closeSaveModal(); };

  var title = mode === "load_start" ? "📂 이어하기" : "📂 불러오기";
  var itemsHtml = "";

  if (saves.length === 0) {
    itemsHtml = '<div class="save-empty">📭 저장된 게임이 없어요.<br>새 게임을 시작해주세요!</div>';
  } else {
    saves.forEach(function(sv) {
      var emoji = ANIMAL_EMOJIS[sv.animal_type] || "🐹";
      var animalName = ANIMAL_NAMES[sv.animal_type] || "햄스터";
      var deadClass = sv.is_alive ? "" : " save-dead";
      var statusText = sv.is_alive ? "" : " 💀";
      var date = new Date(sv.saved_at * 1000);
      var dateStr = date.getFullYear() + "/" + String(date.getMonth()+1).padStart(2,"0") + "/" + String(date.getDate()).padStart(2,"0") + " " + String(date.getHours()).padStart(2,"0") + ":" + String(date.getMinutes()).padStart(2,"0");
      var safeKey = escHtml(sv.filename);
      var safeMode = escHtml(mode);

      itemsHtml += '<div class="save-item' + deadClass + '" data-save-key="' + safeKey + '" data-mode="' + safeMode + '" onclick="onSaveSelect(this.dataset.saveKey, this.dataset.mode)">'
        + '<div class="save-emoji">' + emoji + '</div>'
        + '<div class="save-info">'
        +   '<div class="save-name">' + escHtml(sv.name) + statusText + '</div>'
        +   '<div class="save-meta">' + animalName + ' · 나이: ' + (Number(sv.age) || 0) + '턴 · ' + dateStr + '</div>'
        + '</div>'
        + '<button class="save-delete" data-save-key="' + safeKey + '" onclick="event.stopPropagation(); onSaveDelete(this.dataset.saveKey)" title="삭제">🗑️</button>'
        + '</div>';
    });
  }

  backdrop.innerHTML = '<div class="modal-box">'
    + '<div class="modal-header"><span>' + title + '</span><button class="modal-close" onclick="closeSaveModal()">&times;</button></div>'
    + '<div class="modal-body">' + itemsHtml + '</div>'
    + '</div>';

  document.body.appendChild(backdrop);
}

function closeSaveModal() {
  var modal = document.getElementById("saveModal");
  if (modal) modal.remove();
}

function onSaveSelect(filename, mode) {
  closeSaveModal();
  var data = loadFromLocal(filename);
  if (!data) { showToast("⚠️ 저장 데이터를 불러올 수 없어요."); return; }
  window._currentSaveKey = filename;
  sendAction("restore", { save_data: data });
}

function onSaveDelete(filename) {
  var msg = deleteLocalSave(filename);
  showToast(msg);
  closeSaveModal();
  setTimeout(function() { showSaveListModal('load'); }, 300);
}

function onSaveGame() {
  var gs = window._latestGameState;
  if (!gs) { showToast("⚠️ 저장할 데이터가 없어요."); return; }
  var msg = saveToLocal(gs);
  showToast(msg);
}

/* ══════════════════════════════════════════════════════
   RENDER DISPATCHER
   ══════════════════════════════════════════════════════ */
function onRender(event) {
  let args;
  if (event.detail && event.detail.args) args = event.detail.args;
  else if (event.data && event.data.args) args = event.data.args;
  else return;
  const gs = args.game_state;
  if (!gs) return;
  window._latestGameState = gs;
  const app = document.getElementById("app");
  if (gs.screen === "start") {
    window._currentSaveKey = null;
    window._lastRecordedGameOverKey = null;
    window._lastRenderedStats = null;
    clearInterval(window._bubbleTimer); clearTimeout(window._bubbleFirstTimer); clearInterval(window._decayTimer);
    /* 부드러운 화면 전환: 기존 화면을 페이드아웃 후 시작 화면 표시 */
    if (app.querySelector("#game-screen") || app.querySelector(".gameover-screen")) {
      app.style.opacity = "0";
      app.style.transition = "opacity 0.2s ease";
      setTimeout(function() {
        app.innerHTML = renderStartScreen();
        app.style.opacity = "1";
        setTimeout(function() { var inp = document.getElementById("nameInput"); if (inp) inp.focus(); }, 100);
      }, 200);
    } else {
      app.innerHTML = renderStartScreen();
      setTimeout(function() { var inp = document.getElementById("nameInput"); if (inp) inp.focus(); }, 100);
    }
  } else if (gs.screen === "gameover") {
    window._lastRenderedStats = null;
    clearInterval(window._bubbleTimer); clearTimeout(window._bubbleFirstTimer); clearInterval(window._decayTimer);
    if (gs.hamster) {
      window._currentDifficulty = gs.hamster.difficulty || "normal";
      var goKey = [
        gs.hamster.name || "",
        gs.hamster.animal_type || "hamster",
        gs.hamster.age || 0,
        gs.death_reason || "",
        (gs.logs || []).length
      ].join("|");
      if (window._lastRecordedGameOverKey !== goKey) {
        window._lastRecordedGameOverKey = goKey;
        playSfx("gameover");
        var isDailyGo = Boolean(gs.daily_mode || gs.hamster.daily_mode);
        var dailyGoDate = gs.daily_date || gs.hamster.daily_date || "";
        var colRes = typeof recordCollectionGameOver === "function"
          ? recordCollectionGameOver(gs.hamster, gs.death_reason, gs.evolution)
          : { newlyUnlockedTitles: [], newlyUnlockedEndings: [], newlyUnlockedEvolutions: [] };
        var lbPayload = Object.assign({}, gs.hamster, {
          daily_mode: isDailyGo,
          daily_date: dailyGoDate,
          mode: isDailyGo ? "daily" : "normal",
        });
        var lbRes = typeof recordLeaderboardEntry === "function"
          ? recordLeaderboardEntry(lbPayload)
          : { rank: -1 };
        var dailyRes = (isDailyGo && typeof recordDailyChallengeResult === "function")
          ? recordDailyChallengeResult(gs.hamster, dailyGoDate)
          : { record: null, isNewBest: false };
        if (!gs.toast) {
          if (colRes.newlyUnlockedEvolutions && colRes.newlyUnlockedEvolutions.length > 0 && colRes.evolution) {
            showToast("🧬 새 진화 도감 해금! " + colRes.evolution.badge + " " + colRes.evolution.form_name);
          } else if (dailyRes.isNewBest && dailyRes.record) {
            showToast("🗓️ 오늘의 챌린지 신기록! " + dailyRes.record.best_age + "턴");
          } else if (lbRes.rank > 0 && lbRes.rank <= 5) {
            showToast("🏆 명예의 전당 " + lbRes.rank + "위에 등록되었어요!");
          } else if (colRes.newlyUnlockedTitles.length > 0 || colRes.newlyUnlockedEndings.length > 0) {
            showToast("📖 도감에 새로운 기록이 해금되었어요!");
          }
        }
      }
    }
    app.innerHTML = renderGameOverScreen(gs);
  } else {
    window._lastRecordedGameOverKey = null;
    const h = gs.hamster;
    const animal = h.animal_type || "hamster";
    window._currentDifficulty = h.difficulty || "normal";
    const existing = document.getElementById("game-screen");

    if (existing) {
      /* ── 부분 업데이트: DOM 전체 교체 없이 변경점만 반영 ── */
      const mood = gs.mood;
      const moodEmoji = {happy:"😊",normal:"😐",sad:"😢",dead:"💀"}[mood] || "😐";
      const emoji = ANIMAL_EMOJIS[animal] || "🐹";
      const prevStats = window._lastRenderedStats;
      const wasDanger = existing.classList.contains("danger-screen");

      /* 스탯바 */
      const bH = document.querySelector("#bar-hunger .status-bar-fill");
      const bP = document.querySelector("#bar-happy .status-bar-fill");
      const bC = document.querySelector("#bar-clean .status-bar-fill");
      if (bH) bH.style.width = h.hunger + "%";
      if (bP) bP.style.width = h.happiness + "%";
      if (bC) bC.style.width = h.cleanliness + "%";
      const vH = document.getElementById("val-hunger");
      const vP = document.getElementById("val-happy");
      const vC = document.getElementById("val-clean");
      if (vH) vH.textContent = h.hunger + "/100";
      if (vP) vP.textContent = h.happiness + "/100";
      if (vC) vC.textContent = h.cleanliness + "/100";

      /* 스탯 변화 플로팅 텍스트 (+15 / -10) */
      var statDeltas = null;
      if (prevStats) {
        statDeltas = {
          hunger: h.hunger - prevStats.hunger,
          happiness: h.happiness - prevStats.happiness,
          cleanliness: h.cleanliness - prevStats.cleanliness,
        };
        if (statDeltas.hunger || statDeltas.happiness || statDeltas.cleanliness) {
          showStatDeltas(statDeltas);
        }
      }
      window._lastRenderedStats = { hunger: h.hunger, happiness: h.happiness, cleanliness: h.cleanliness };

      /* 위험 클래스 */
      updateDangerClasses("bar-hunger", "val-hunger", h.hunger);
      updateDangerClasses("bar-happy", "val-happy", h.happiness);
      updateDangerClasses("bar-clean", "val-clean", h.cleanliness);
      const isDanger = (h.hunger <= 15 || h.happiness <= 15 || h.cleanliness <= 15);
      if (isDanger) existing.classList.add("danger-screen");
      else existing.classList.remove("danger-screen");

      /* 케이지 헤더 */
      const cName = existing.querySelector(".cage-name");
      const cMeta = existing.querySelector(".cage-meta");
      const isDailyPlay = Boolean(gs.daily_mode || h.daily_mode);
      const dailyPlayDate = gs.daily_date || h.daily_date || "";
      const dailyBadge = isDailyPlay
        ? ' <span class="daily-badge" title="오늘의 챌린지 ' + escHtml(dailyPlayDate) + '">🗓️ DAILY</span>'
        : "";
      const evoPlay = gs.evolution || (typeof determineEvolutionFromPet === "function" ? determineEvolutionFromPet(h, gs.logs) : null);
      const evoBadge = (evoPlay && evoPlay.unlocked)
        ? ' <span class="evo-badge' + (evoPlay.rarity === "hidden" ? " golden" : "") + '" title="' + escHtml(evoPlay.form_name || evoPlay.name) + '">' + escHtml(evoPlay.badge) + " " + escHtml(evoPlay.name) + "</span>"
        : "";
      if (cName) cName.innerHTML = emoji + " " + escHtml(h.name) + dailyBadge + evoBadge;
      if (cMeta) cMeta.innerHTML = getGrowthThresholds()[getGrowthStage(h.age)].emoji + " " + getGrowthThresholds()[getGrowthStage(h.age)].label + " &nbsp;|&nbsp; " + h.age + "턴 &nbsp;|&nbsp; " + moodEmoji;

      /* SVG (기분/성장 변화 시만 교체) + 진화 감지 */
      const svgArea = existing.querySelector(".cage-svg-area");
      const newStage = getGrowthStage(h.age);
      const oldStage = window._lastGrowthStage;
      let evolved = false;
      if (svgArea && (window._lastRenderedMood !== mood || window._lastRenderedAge !== h.age)) {
        svgArea.innerHTML = buildAnimalSVG(animal, mood, h.age);
        window._lastRenderedMood = mood;
        window._lastRenderedAge = h.age;
        /* 진화 애니메이션 트리거 */
        if (oldStage && oldStage !== newStage && GROWTH_ORDER.indexOf(newStage) > GROWTH_ORDER.indexOf(oldStage)) {
          evolved = true;
          playEvolutionAnimation(oldStage, newStage, animal);
        }
      }
      window._lastGrowthStage = newStage;

      /* 상태 변화 효과음 */
      if (evolved) {
        playSfx("positive");
      } else if (!wasDanger && isDanger) {
        playSfx("danger");
      } else if (statDeltas && (statDeltas.hunger >= 10 || statDeltas.happiness >= 10 || statDeltas.cleanliness >= 10)) {
        playSfx("positive");
      }

      /* 로그 */
      const logSection = existing.querySelectorAll(".section-body");
      if (logSection.length >= 3) logSection[2].innerHTML = renderLogList(gs.logs);

    } else {
      /* ── 최초 진입: 전체 렌더링 ── */
      app.innerHTML = renderGameScreen(gs);
      window._lastRenderedMood = gs.mood;
      window._lastRenderedAge = h.age;
      window._lastGrowthStage = getGrowthStage(h.age);
      window._lastRenderedStats = { hunger: h.hunger, happiness: h.happiness, cleanliness: h.cleanliness };
      /* 부드러운 등장 */
      const newScreen = document.getElementById("game-screen");
      if (newScreen) { newScreen.style.animation = "fadeInUp 0.4s ease"; }
    }

    /* 말풍선 & 감소 애니메이션 (최초 진입 시에만 시작) */
    window._bubbleAnimal = animal;
    window._bubbleMood = gs.mood;
    window._bubbleHunger = h.hunger;
    window._bubbleHappiness = h.happiness;
    window._bubbleCleanliness = h.cleanliness;
    window._currentAnimal = animal;
    if (h.is_alive && !existing) {
      startBubbleLoop(animal, gs.mood, h.hunger, h.happiness, h.cleanliness);
      startDecayAnimation(h.hunger, h.happiness, h.cleanliness);
    } else if (h.is_alive && existing) {
      /* 감소 타이머 스탯만 서버 값으로 동기화 */
      window._decayStats = { hunger: h.hunger, happiness: h.happiness, cleanliness: h.cleanliness };
    }
  }
  if (!hasConsentDecision()) showConsentBanner();
  if (gs.toast) showToast(gs.toast);
  setTimeout(() => stSetHeight(document.body.scrollHeight + 20), 80);
}

/* ══════════════════════════════════════════════════════
   INIT
   ══════════════════════════════════════════════════════ */
window.addEventListener("message", function(event) { if (event.data && event.data.type === "streamlit:render") onRender(event); });
stInit();
