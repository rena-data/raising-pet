/* app.js - 메인 앱 로직 & 이벤트 핸들러 */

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
    closeSaveModal();
    closeContactModal();
    closePrivacyModal();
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
        var colRes = typeof recordCollectionGameOver === "function"
          ? recordCollectionGameOver(gs.hamster, gs.death_reason)
          : { newlyUnlockedTitles: [], newlyUnlockedEndings: [] };
        var lbRes = typeof recordLeaderboardEntry === "function"
          ? recordLeaderboardEntry(gs.hamster)
          : { rank: -1 };
        var isDailyGo = Boolean(gs.daily_mode || gs.hamster.daily_mode);
        var dailyGoDate = gs.daily_date || gs.hamster.daily_date || "";
        var dailyRes = (isDailyGo && typeof recordDailyChallengeResult === "function")
          ? recordDailyChallengeResult(gs.hamster, dailyGoDate)
          : { record: null, isNewBest: false };
        if (!gs.toast) {
          if (dailyRes.isNewBest && dailyRes.record) {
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

      /* 위험 클래스 */
      updateDangerClasses("bar-hunger", "val-hunger", h.hunger);
      updateDangerClasses("bar-happy", "val-happy", h.happiness);
      updateDangerClasses("bar-clean", "val-clean", h.cleanliness);
      if (h.hunger <= 15 || h.happiness <= 15 || h.cleanliness <= 15) existing.classList.add("danger-screen");
      else existing.classList.remove("danger-screen");

      /* 케이지 헤더 */
      const cName = existing.querySelector(".cage-name");
      const cMeta = existing.querySelector(".cage-meta");
      const isDailyPlay = Boolean(gs.daily_mode || h.daily_mode);
      const dailyPlayDate = gs.daily_date || h.daily_date || "";
      const dailyBadge = isDailyPlay
        ? ' <span class="daily-badge" title="오늘의 챌린지 ' + escHtml(dailyPlayDate) + '">🗓️ DAILY</span>'
        : "";
      if (cName) cName.innerHTML = emoji + " " + escHtml(h.name) + dailyBadge;
      if (cMeta) cMeta.innerHTML = getGrowthThresholds()[getGrowthStage(h.age)].emoji + " " + getGrowthThresholds()[getGrowthStage(h.age)].label + " &nbsp;|&nbsp; " + h.age + "턴 &nbsp;|&nbsp; " + moodEmoji;

      /* SVG (기분/성장 변화 시만 교체) + 진화 감지 */
      const svgArea = existing.querySelector(".cage-svg-area");
      const newStage = getGrowthStage(h.age);
      const oldStage = window._lastGrowthStage;
      if (svgArea && (window._lastRenderedMood !== mood || window._lastRenderedAge !== h.age)) {
        svgArea.innerHTML = buildAnimalSVG(animal, mood, h.age);
        window._lastRenderedMood = mood;
        window._lastRenderedAge = h.age;
        /* 진화 애니메이션 트리거 */
        if (oldStage && oldStage !== newStage && GROWTH_ORDER.indexOf(newStage) > GROWTH_ORDER.indexOf(oldStage)) {
          playEvolutionAnimation(oldStage, newStage, animal);
        }
      }
      window._lastGrowthStage = newStage;

      /* 로그 */
      const logSection = existing.querySelectorAll(".section-body");
      if (logSection.length >= 3) logSection[2].innerHTML = renderLogList(gs.logs);

    } else {
      /* ── 최초 진입: 전체 렌더링 ── */
      app.innerHTML = renderGameScreen(gs);
      window._lastRenderedMood = gs.mood;
      window._lastRenderedAge = h.age;
      window._lastGrowthStage = getGrowthStage(h.age);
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
