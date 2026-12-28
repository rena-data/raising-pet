/* screens.js - 화면 렌더러 */

/*
 * Dependencies (available globally from constants.js and animals.js):
 *   escHtml, showToast, dangerClass,
 *   ANIMAL_EMOJIS, ANIMAL_NAMES, ANIMAL_DESCS,
 *   buildAnimalSVG, getGrowthStage, getGrowthThresholds
 */

function renderSfxToggleButton() {
  var enabled = typeof isSfxEnabled === "function" ? isSfxEnabled() : true;
  var icon = enabled ? "🔊" : "🔇";
  var label = enabled ? "효과음 끄기" : "효과음 켜기";
  var mutedCls = enabled ? "" : " muted";
  return '<button type="button" class="home-btn sfx-toggle-btn' + mutedCls + '" id="sfxToggleBtn" onclick="toggleSfx()" aria-pressed="' + (enabled ? "true" : "false") + '" aria-label="' + label + '" title="' + label + '">' + icon + '</button>';
}

/* ══════════════════════════════════════════════════════
   시작 화면
   ══════════════════════════════════════════════════════ */
function renderStartScreen() {
  window._selectedAnimal = "hamster";
  window._selectedDifficulty = "normal";
  window._dailyChallengeMode = Boolean(window._dailyChallengeMode);
  var saveCount = listLocalSaves().length;
  var continueLabel = saveCount > 0 ? "📂 이어하기 (" + saveCount + ")" : "📂 이어하기";
  var todaySeed = typeof getDailyChallengeDate === "function" ? getDailyChallengeDate() : "";
  var dailyBest = typeof loadDailyBest === "function" ? loadDailyBest(todaySeed) : null;
  var dailyBestText = dailyBest
    ? "🏆 오늘 최고 기록: " + dailyBest.best_age + "턴 (" + dailyBest.attempts + "회 도전)"
    : "✨ 오늘 첫 도전을 시작해보세요!";
  var isDailyOn = Boolean(window._dailyChallengeMode);
  var startBtnLabel = isDailyOn ? "🗓️ 오늘의 챌린지 시작!" : "🎮 게임 시작!";

  /* floating paw particles */
  var paws = "";
  for (var i = 0; i < 14; i++) {
    var lx = (Math.random() * 100).toFixed(0);
    var dl = (Math.random() * 10).toFixed(1);
    var dr = (7 + Math.random() * 8).toFixed(1);
    var sz = (0.65 + Math.random() * 0.55).toFixed(2);
    paws += '<div class="fp-item" style="left:' + lx + "%;animation-delay:" + dl + "s;animation-duration:" + dr + "s;font-size:" + sz + 'rem">🐾</div>';
  }

  /* animal cards */
  var animals = [
    {k:"hamster", e:"🐹", n:"햄스터"},
    {k:"rabbit",  e:"🐰", n:"토끼"},
    {k:"cat",     e:"🐱", n:"고양이"},
    {k:"dog",     e:"🐶", n:"강아지"},
    {k:"human",   e:"👦", n:"아이"}
  ];
  var acHtml = animals.map(function(a) {
    var cls = a.k === "hamster" ? " selected" : "";
    return '<div class="animal-card' + cls + '" data-animal="' + a.k + '" onclick="selectAnimal(\'' + a.k + '\')">'
      + '<div class="animal-card-emoji">' + a.e + '</div>'
      + '<div class="animal-card-name">' + a.n + '</div></div>';
  }).join("");

  return '<div class="game-container start-screen fancy-start">'
    + '<div class="fp-wrap">' + paws + '</div>'
    + '<div class="start-top-bar">' + renderSfxToggleButton() + '</div>'
    /* hero */
    + '<div class="hero-section">'
    +   '<div class="start-icon" id="startIcon">🐾</div>'
    +   '<div class="hero-title"><span class="hero-emoji">🎮</span> 동물 키우기</div>'
    +   '<div class="hero-sub">나만의 작은 친구를 선택하고, 이름을 지어주세요!</div>'
    + '</div>'
    /* animal card */
    + '<div class="fc">'
    +   '<div class="fc-label">🐾 동물 선택</div>'
    +   '<div class="animal-card-row">' + acHtml + '</div>'
    +   '<div class="animal-desc" id="animalDesc">' + ANIMAL_DESCS.hamster + '</div>'
    +   '<div class="animal-preview" id="animalPreview">' + buildAnimalSVG("hamster","happy") + '</div>'
    + '</div>'
    /* name */
    + '<div class="fc">'
    +   '<div class="fc-label">✏️ 이름</div>'
    +   '<input class="fancy-input" id="nameInput" type="text" placeholder="이름을 입력하세요..." maxlength="20" autofocus />'
    + '</div>'
    /* difficulty */
    + '<div class="fc">'
    +   '<div class="fc-label">⚔️ 난이도</div>'
    +   '<div class="diff-card-row">'
    +     '<div class="diff-card" data-diff="easy" onclick="selectDifficulty(\'easy\')">'
    +       '<div class="diff-card-emoji">🌻</div><div class="diff-card-name">쉬움</div><div class="diff-card-sub">빠른 성장</div></div>'
    +     '<div class="diff-card selected" data-diff="normal" onclick="selectDifficulty(\'normal\')">'
    +       '<div class="diff-card-emoji">🔥</div><div class="diff-card-name">보통</div><div class="diff-card-sub">균형 잡힌 성장</div></div>'
    +     '<div class="diff-card" data-diff="hard" onclick="selectDifficulty(\'hard\')">'
    +       '<div class="diff-card-emoji">💀</div><div class="diff-card-name">어려움</div><div class="diff-card-sub">킹받는 성장</div></div>'
    +   '</div>'
    + '</div>'
    /* daily seeded challenge */
    + '<div class="fc daily-challenge-card" id="dailyChallengeCard">'
    +   '<button type="button" class="daily-toggle-btn' + (isDailyOn ? ' active' : '') + '" id="dailyToggleBtn" aria-pressed="' + (isDailyOn ? 'true' : 'false') + '" onclick="toggleDailyChallenge()">'
    +     '<div class="daily-toggle-top">'
    +       '<span class="daily-toggle-title">🗓️ 오늘의 챌린지</span>'
    +       '<span class="daily-toggle-seed">' + escHtml(todaySeed) + '</span>'
    +     '</div>'
    +     '<div class="daily-toggle-sub">보통 난이도 고정 · 모든 플레이어가 같은 이벤트·스탯 순서로 생존 경쟁!</div>'
    +     '<div class="daily-toggle-footer">'
    +       '<span class="daily-toggle-best" id="dailyBestBadge">' + escHtml(dailyBestText) + '</span>'
    +       '<span class="daily-toggle-state" id="dailyToggleState">' + (isDailyOn ? 'ON' : 'OFF') + '</span>'
    +     '</div>'
    +   '</button>'
    + '</div>'
    /* demographics */
    + '<div class="fc fc-subtle">'
    +   '<div class="fc-label">📊 프로필 (선택)</div>'
    +   '<div class="demo-row">'
    +     '<select class="fancy-select" id="ageSelect">'
    +       '<option value="">연령대</option>'
    +       '<option value="~10">10대 이하</option><option value="10s">10대</option>'
    +       '<option value="20s">20대</option><option value="30s">30대</option>'
    +       '<option value="40s">40대</option><option value="50+">50대 이상</option>'
    +     '</select>'
    +     '<select class="fancy-select" id="genderSelect">'
    +       '<option value="">성별</option>'
    +       '<option value="male">남성</option><option value="female">여성</option><option value="other">기타</option>'
    +     '</select>'
    +   '</div>'
    + '</div>'
    /* buttons */
    + '<div class="start-actions">'
    +   '<button class="sa-primary" id="startPrimaryBtn" onclick="onStartGame()">' + startBtnLabel + '</button>'
    +   '<button class="sa-secondary" onclick="showSaveListModal(\'load_start\')">' + continueLabel + '</button>'
    + '</div>'
    + '<div class="start-sub-actions">'
    +   '<button class="sa-collection" onclick="showCollectionModal()">📖 도감 · 🏆 명예의 전당</button>'
    +   '<button class="sa-replay" onclick="showReplayVerifyModal()">🔍 리플레이 검증</button>'
    + '</div>'
    + renderLeaderboardSection({ compact: true })
    + '<div id="startWarning"></div>'
    + '<div class="footer-links">'
    +   '<a href="javascript:void(0)" onclick="showPrivacyModal()">🔒 개인정보처리방침</a>'
    +   '<span class="footer-dot">·</span>'
    +   '<a href="javascript:void(0)" onclick="showContactModal()">📨 문의하기</a>'
    + '</div>'
    + '</div>';
}

/* ══════════════════════════════════════════════════════
   게임 화면
   ══════════════════════════════════════════════════════ */
function renderGameScreen(s) {
  const h = s.hamster;
  const animal = h.animal_type || "hamster";
  window._currentAnimal = animal;
  const mood = s.mood;
  const emoji = ANIMAL_EMOJIS[animal] || "🐹";
  const moodEmoji = {happy:"😊",normal:"😐",sad:"😢",dead:"💀"}[mood] || "😐";
  const dH = dangerClass(h.hunger), dP = dangerClass(h.happiness), dC = dangerClass(h.cleanliness);
  const hasDanger = (h.hunger <= 15 || h.happiness <= 15 || h.cleanliness <= 15);
  const containerCls = "game-container" + (hasDanger ? " danger-screen" : "");
  const isDaily = Boolean(s.daily_mode || h.daily_mode);
  const dailyDate = s.daily_date || h.daily_date || "";
  const dailyBadgeHtml = isDaily
    ? ` <span class="daily-badge" title="오늘의 챌린지 ${escHtml(dailyDate)}">🗓️ DAILY</span>`
    : "";
  const evo = s.evolution || (typeof determineEvolutionFromPet === "function" ? determineEvolutionFromPet(h, s.logs) : null);
  const evoBadgeHtml = (evo && evo.unlocked)
    ? ` <span class="evo-badge${evo.rarity === "hidden" ? " golden" : ""}" title="${escHtml(evo.form_name || evo.name)}">${escHtml(evo.badge)} ${escHtml(evo.name)}</span>`
    : "";

  return `
  <div class="${containerCls}" id="game-screen">
    <div class="top-nav">
      <div class="top-nav-left">
        <button class="home-btn collection-nav-btn" onclick="showCollectionModal()">📖 도감</button>
        ${renderSfxToggleButton()}
      </div>
      <button class="home-btn" onclick="onGoHome()">🏠 홈으로</button>
    </div>
    <div class="section-header">📊 상태</div>
    <div class="section-body">
      <div class="status-row">
        <div class="status-item"><div class="status-label ${dH ? 'critical' : ''}">🍖 배고픔</div><div class="status-bar-bg ${dH}" id="bar-hunger"><div class="status-bar-fill hunger" style="width:${h.hunger}%"></div></div><div class="status-value ${dH}" id="val-hunger">${h.hunger}/100</div></div>
        <div class="status-item"><div class="status-label ${dP ? 'critical' : ''}">🎾 행복</div><div class="status-bar-bg ${dP}" id="bar-happy"><div class="status-bar-fill happy" style="width:${h.happiness}%"></div></div><div class="status-value ${dP}" id="val-happy">${h.happiness}/100</div></div>
        <div class="status-item"><div class="status-label ${dC ? 'critical' : ''}">🛁 청결</div><div class="status-bar-bg ${dC}" id="bar-clean"><div class="status-bar-fill clean" style="width:${h.cleanliness}%"></div></div><div class="status-value ${dC}" id="val-clean">${h.cleanliness}/100</div></div>
      </div>
    </div>
    <div class="cage-wrapper-outer">
      <div class="cage-wrapper">
        <div class="cage-header"><span class="cage-name">${emoji} ${escHtml(h.name)}${dailyBadgeHtml}${evoBadgeHtml}</span><span class="cage-meta">${getGrowthThresholds()[getGrowthStage(h.age)].emoji} ${getGrowthThresholds()[getGrowthStage(h.age)].label} &nbsp;|&nbsp; ${h.age}턴 &nbsp;|&nbsp; ${moodEmoji}</span></div>
        <div class="cage-svg-area">${buildAnimalSVG(animal, mood, h.age)}</div>
      </div>
    </div>
    <div class="section-header">🎮 행동</div>
    <div class="section-body action-section-body">
      <div class="btn-row action-bar-sticky" role="toolbar" aria-label="동물 돌보기 행동">
        <button class="action-btn feed" onclick="onActionClick('feed')">🍖 밥 주기</button>
        <button class="action-btn play" onclick="onActionClick('play')">🎾 놀아주기</button>
        <button class="action-btn clean" onclick="onActionClick('clean')">🛁 목욕하기</button>
      </div>
      <div class="util-row">
        <button class="util-btn" onclick="onSaveGame()">💾 저장하기</button>
        <button class="util-btn" onclick="showSaveListModal('load')">📂 불러오기</button>
      </div>
    </div>
    <div class="section-header">📋 최근 활동 로그</div>
    <div class="section-body">${renderLogList(s.logs)}</div>
  </div>`;
}

/* ══════════════════════════════════════════════════════
   킹받는 명언 & 추모 카드
   ══════════════════════════════════════════════════════ */
const RAGE_QUOTES = [
  { text: "하나를 살리면 둘이 죽는 게임", sub: "— 이 게임을 만든 사람도 클리어 못 합니다" },
  { text: "100%는 도시전설입니다", sub: "— 누군가 봤다는 소문만 있을 뿐" },
  { text: "밥을 주면 더러워지고, 씻기면 배고파지는 세상", sub: "— 인생도 비슷하지 않나요?" },
  { text: "당신의 잘못이 아닙니다. 원래 죽게 되어 있어요.", sub: "— 그래도 한 판 더?" },
  { text: "다마고치도 이렇게까지 빡세진 않았는데...", sub: "— 90년대생 증언" },
  { text: "스탯 3개가 동시에 웃는 날은 없다", sub: "— 동물 키우기 제1법칙" },
  { text: "씻기는 동안 굶어 죽고, 밥 주는 동안 더러워 죽고", sub: "— 이게 게임이냐 인생이냐" },
  { text: "분명 방금 밥 줬는데 왜 또 배고프다는 거야", sub: "— 모든 집사의 외침" },
  { text: "행복은 올라가지 않고 배고픔은 기다려주지 않는다", sub: "— 스탯 관리론 개론" },
  { text: "다시 시작 버튼을 누른 당신, 이미 중독입니다", sub: "— 진심으로 환영합니다" },
  { text: "당신이 자는 동안에도 스탯은 내려가고 있었습니다", sub: "— 사실 이건 공포 게임" },
  { text: "열심히 키워도 결국 이 화면을 보게 됩니다", sub: "— 스포일러: 모두가 여기 옵니다" },
  { text: "눈 깜짝할 사이에 3개 다 빨간색", sub: "— 이 게임의 일상" },
  { text: "'한 턴만 더'가 지금 몇 번째인지 세어보세요", sub: "— 시간은 금입니다 (진짜로)" },
  { text: "결국 가장 오래 버티는 사람이 이기는 겁니다", sub: "— 근데 이기는 사람은 없음" },
];

function getRandomQuote() {
  return RAGE_QUOTES[Math.floor(Math.random() * RAGE_QUOTES.length)];
}

function countActions(logs) {
  let feed = 0, play = 0, clean = 0;
  (logs || []).forEach(l => {
    if (l.includes("밥을 줬")) feed++;
    else if (l.includes("놀아줬")) play++;
    else if (l.includes("씻겨줬")) clean++;
  });
  return { feed, play, clean };
}

function generateStars(count) {
  let html = '';
  for (let i = 0; i < count; i++) {
    const x = Math.random() * 100;
    const y = Math.random() * 100;
    const d = (Math.random() * 4).toFixed(1);
    const sz = 1 + Math.random() * 2;
    html += `<div class="memorial-star" style="left:${x}%;top:${y}%;width:${sz}px;height:${sz}px;animation-delay:${d}s"></div>`;
  }
  return html;
}

function renderMemorialCard(h, deathReason, logs, dailyInfo) {
  const animal = h.animal_type || "hamster";
  const emoji = ANIMAL_EMOJIS[animal] || "🐹";
  const animalName = ANIMAL_NAMES[animal] || "햄스터";
  const stage = getGrowthStage(h.age);
  const stageLabel = getGrowthThresholds()[stage].label;
  const title = getTitle(h.age);
  const acts = countActions(logs);
  const now = new Date();
  const dateStr = now.getFullYear() + "." + String(now.getMonth()+1).padStart(2,"0") + "." + String(now.getDate()).padStart(2,"0");
  const isDaily = Boolean((dailyInfo && dailyInfo.dailyMode) || h.daily_mode);
  const dailyDate = String((dailyInfo && dailyInfo.dailyDate) || h.daily_date || "").trim();
  const dailyBannerHtml = (isDaily && dailyDate)
    ? `<div class="memorial-daily-badge">🗓️ [오늘의 챌린지 ${escHtml(dailyDate)}]</div>`
    : "";
  const evo = (dailyInfo && dailyInfo.evolution)
    || (typeof determineEvolutionFromPet === "function" ? determineEvolutionFromPet(h, logs) : null);
  const evoMemorialHtml = (evo && evo.unlocked)
    ? `<div class="memorial-evo-badge${evo.rarity === "hidden" ? " golden" : ""}">${escHtml(evo.badge)} ${escHtml(evo.form_name)}</div>`
    : "";
  const replayCode = String((dailyInfo && dailyInfo.replayCode) || "").trim();
  const replayPanelHtml = (isDaily && replayCode)
    ? `<div class="replay-code-box" id="dailyReplayPanel">
        <div class="replay-code-head">🔐 오늘의 챌린지 리플레이 코드 (치트 검증)</div>
        <div class="replay-code-text" id="dailyReplayCodeText">${escHtml(replayCode)}</div>
        <div class="replay-code-actions">
          <button type="button" class="replay-btn-copy" data-replay-code="${escHtml(replayCode)}" onclick="copyReplayCode(this.dataset.replayCode)">📋 리플레이 코드 복사</button>
          <button type="button" class="replay-btn-verify" data-replay-code="${escHtml(replayCode)}" onclick="showReplayVerifyModal(this.dataset.replayCode)">🔍 친구 기록 검증</button>
        </div>
      </div>`
    : "";

  const safeAge = Number(h.age) || 0;
  const speciesText = `${animalName} · ${stageLabel}`;
  const causeText = `${deathReason}(으)로 떠남`;
  return `
  <div class="memorial-card" id="memorialCard" data-age="${safeAge}" data-title="${escHtml(title)}" data-animal="${escHtml(animal)}" data-name="${escHtml(h.name)}" data-species="${escHtml(speciesText)}" data-cause="${escHtml(causeText)}" data-date="${escHtml(dateStr)}" data-daily-mode="${isDaily ? 'true' : 'false'}" data-daily-date="${escHtml(dailyDate)}" data-replay-code="${escHtml(replayCode)}">
    <div class="memorial-stars">${generateStars(25)}</div>
    <div class="memorial-header">In Loving Memory</div>
    ${dailyBannerHtml}
    <div class="memorial-svg">${buildAnimalSVG(animal, "dead", safeAge)}</div>
    <div class="memorial-name">${emoji} ${escHtml(h.name)}</div>
    <div class="memorial-species">${escHtml(speciesText)}</div>
    ${evoMemorialHtml}
    <div class="memorial-title">${escHtml(title)}</div>
    <div class="memorial-divider"></div>
    <div class="memorial-cause">${escHtml(causeText)}</div>
    <div class="memorial-age">${safeAge}턴의 짧은 생을 마감하다</div>
    <div class="memorial-stats">
      <div class="memorial-stat"><div class="memorial-stat-val">${acts.feed}</div><div class="memorial-stat-label">밥 준 횟수</div></div>
      <div class="memorial-stat"><div class="memorial-stat-val">${acts.play}</div><div class="memorial-stat-label">놀아준 횟수</div></div>
      <div class="memorial-stat"><div class="memorial-stat-val">${acts.clean}</div><div class="memorial-stat-label">씻긴 횟수</div></div>
    </div>
    ${replayPanelHtml}
    <div class="memorial-divider"></div>
    <div class="memorial-date">${dateStr}</div>
    <div class="share-section">
      <div class="share-label">공유하기</div>
      <div class="share-row">
        <button class="share-icon s-x" onclick="shareMemorial('twitter')" title="X (twitter)"><span>𝕏</span></button>
        <button class="share-icon s-fb" onclick="shareMemorial('facebook')" title="Facebook"><span>f</span></button>
        <button class="share-icon s-kakao" onclick="shareMemorial('kakao')" title="카카오톡 (텍스트 복사)"><svg viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M12 3C6.48 3 2 6.54 2 10.86c0 2.8 1.86 5.27 4.66 6.67l-.9 3.33c-.08.28.24.52.48.36l3.9-2.57c.6.09 1.22.14 1.86.14 5.52 0 10-3.54 10-7.93S17.52 3 12 3z"/></svg></button>
        <button class="share-icon s-insta" onclick="shareMemorial('instagram')" title="Instagram (텍스트 복사)"><svg viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9zM12 7.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zm4.75-2.75a.88.88 0 1 1 0 1.75.88.88 0 0 1 0-1.75z"/></svg></button>
        <button class="share-icon s-blog" onclick="shareMemorial('blog')" title="네이버 블로그"><span>N</span></button>
      </div>
      <div class="share-row-png">
        <button class="share-btn-png" onclick="downloadMemorialCardPng()">🖼️ 추모카드 이미지 저장</button>
      </div>
      <div class="share-row-sub">
        <button class="share-btn-text s-copy" onclick="shareMemorial('url')">🔗 링크 복사</button>
        <button class="share-btn-text s-copy" onclick="shareMemorial('text')">📋 텍스트 복사</button>
      </div>
    </div>
  </div>`;
}

function _getShareData() {
  const card = document.getElementById("memorialCard");
  if (!card) return null;
  const name = card.querySelector(".memorial-name")?.textContent || "";
  const rawName = card.dataset.name || name;
  const species = card.dataset.species || card.querySelector(".memorial-species")?.textContent || "";
  const cause = card.dataset.cause || card.querySelector(".memorial-cause")?.textContent || "";
  const ageText = card.querySelector(".memorial-age")?.textContent || "";
  const title = card.dataset.title || "";
  const ageNum = card.dataset.age || "0";
  const animalType = card.dataset.animal || "hamster";
  const dateStr = card.dataset.date || card.querySelector(".memorial-date")?.textContent || "";
  const dailyMode = card.dataset.dailyMode === "true";
  const dailyDate = card.dataset.dailyDate || "";
  const stats = card.querySelectorAll(".memorial-stat-val");
  const feedN = stats[0]?.textContent || "0";
  const playN = stats[1]?.textContent || "0";
  const cleanN = stats[2]?.textContent || "0";
  const shareUrl = window.location.href;
  const dailyPrefix = (dailyMode && dailyDate) ? `[오늘의 챌린지 ${dailyDate}]\n` : "";
  const dailyTag = (dailyMode && dailyDate) ? " #오늘의챌린지" : "";

  const snsText = `${dailyPrefix}🪦 ${name}\n칭호: ${title}\n${cause}\n${ageText}\n\n🍖${feedN} 🎾${playN} 🛁${cleanN}\n\n나는 ${ageNum}턴 버텼다. 너는 몇 턴?\n\n#킹받는펫키우기 #동물키우기챌린지${dailyTag}`;

  const blogText = `${dailyPrefix}🪦 추모합니다 — ${name}\n\n칭호: ${title}\n${cause}\n${ageText}\n\n🍖 밥 ${feedN}회 | 🎾 놀기 ${playN}회 | 🛁 씻기기 ${cleanN}회\n\n이 킹받는 게임에서 나는 ${ageNum}턴을 버텼습니다.\n몇 턴까지 살릴 수 있을까요? 도전해보세요!\n\n#킹받는펫키우기 #동물키우기챌린지 #다마고치${dailyTag}`;

  return { name, rawName, species, title, cause, ageText, ageNum, animalType, dateStr, dailyMode, dailyDate, feedN, playN, cleanN, shareUrl, snsText, blogText };
}

function buildMemorialCardSvg(d) {
  const data = d || {};
  const safeName = escHtml(data.name || "작은 친구");
  const safeSpecies = escHtml(data.species || "");
  const safeTitle = escHtml(data.title || "");
  const safeCause = escHtml(data.cause || "");
  const safeAgeText = escHtml(data.ageText || ((Number(data.ageNum) || 0) + "턴의 짧은 생을 마감하다"));
  const safeDate = escHtml(data.dateStr || "");
  const isDaily = Boolean(data.dailyMode && data.dailyDate);
  const safeDailyLabel = isDaily ? escHtml(`[오늘의 챌린지 ${data.dailyDate}]`) : "";
  const dailySvgTag = isDaily
    ? `<text x="300" y="76" text-anchor="middle" fill="#FFD54F" font-size="14" font-weight="700" font-family="-apple-system, BlinkMacSystemFont, 'Noto Sans KR', sans-serif">🗓️ ${safeDailyLabel}</text>`
    : "";
  const feedN = escHtml(String(data.feedN != null ? data.feedN : 0));
  const playN = escHtml(String(data.playN != null ? data.playN : 0));
  const cleanN = escHtml(String(data.cleanN != null ? data.cleanN : 0));
  const ageNum = Number(data.ageNum) || 0;
  const animalType = data.animalType || "hamster";

  let petArtSvg = "";
  if (typeof buildAnimalSVG === "function") {
    const rawSvg = buildAnimalSVG(animalType, "dead", ageNum);
    const inner = rawSvg.replace(/^<svg[^>]*>/i, "").replace(/<\/svg>\s*$/i, "");
    petArtSvg = `<svg x="200" y="92" width="200" height="222" viewBox="0 0 360 400" shape-rendering="crispEdges">${inner}</svg>`;
  }

  const starCoords = [
    [52, 48, 2], [118, 84, 1.5], [488, 62, 2.2], [542, 118, 1.6], [82, 210, 1.4],
    [526, 240, 2], [66, 390, 1.8], [534, 420, 1.5], [104, 580, 2], [496, 610, 1.7],
    [164, 44, 1.3], [430, 96, 1.4], [552, 530, 2], [44, 670, 1.6], [514, 704, 1.4]
  ];
  const starsSvg = starCoords.map(function(st) {
    return `<circle cx="${st[0]}" cy="${st[1]}" r="${st[2]}" fill="#FFFFFF" opacity="0.65"/>`;
  }).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="760" viewBox="0 0 600 760">
  <defs>
    <linearGradient id="memBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1A1A2E"/>
      <stop offset="45%" stop-color="#16213E"/>
      <stop offset="100%" stop-color="#0F3460"/>
    </linearGradient>
    <linearGradient id="memDiv" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#E94560" stop-opacity="0"/>
      <stop offset="50%" stop-color="#E94560" stop-opacity="1"/>
      <stop offset="100%" stop-color="#E94560" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect x="6" y="6" width="588" height="748" rx="24" fill="url(#memBg)" stroke="#E94560" stroke-width="4"/>
  <rect x="18" y="18" width="564" height="724" rx="18" fill="none" stroke="#E94560" stroke-opacity="0.25" stroke-width="1.5"/>
  ${starsSvg}
  <text x="300" y="54" text-anchor="middle" fill="#E94560" font-size="18" font-weight="700" letter-spacing="4" font-family="-apple-system, BlinkMacSystemFont, 'Noto Sans KR', sans-serif">IN LOVING MEMORY</text>
  ${dailySvgTag}
  <rect x="188" y="84" width="224" height="238" rx="18" fill="#0B132B" fill-opacity="0.45" stroke="#E94560" stroke-opacity="0.3" stroke-width="1.5"/>
  ${petArtSvg}
  <text x="300" y="368" text-anchor="middle" fill="#F0E6D3" font-size="32" font-weight="800" font-family="-apple-system, BlinkMacSystemFont, 'Noto Sans KR', sans-serif">${safeName}</text>
  <text x="300" y="400" text-anchor="middle" fill="#A0B0C0" font-size="18" font-family="-apple-system, BlinkMacSystemFont, 'Noto Sans KR', sans-serif">${safeSpecies}</text>
  <text x="300" y="438" text-anchor="middle" fill="#FFD700" font-size="22" font-weight="700" font-family="-apple-system, BlinkMacSystemFont, 'Noto Sans KR', sans-serif">${safeTitle}</text>
  <rect x="180" y="460" width="240" height="2" fill="url(#memDiv)"/>
  <text x="300" y="498" text-anchor="middle" fill="#E94560" font-size="20" font-weight="700" font-family="-apple-system, BlinkMacSystemFont, 'Noto Sans KR', sans-serif">${safeCause}</text>
  <text x="300" y="530" text-anchor="middle" fill="#C8D6E5" font-size="18" font-family="-apple-system, BlinkMacSystemFont, 'Noto Sans KR', sans-serif">${safeAgeText}</text>
  <g transform="translate(0, 560)">
    <rect x="70" y="0" width="136" height="74" rx="12" fill="#FFFFFF" fill-opacity="0.06" stroke="#F0E6D3" stroke-opacity="0.16"/>
    <text x="138" y="34" text-anchor="middle" fill="#F0E6D3" font-size="24" font-weight="800" font-family="-apple-system, BlinkMacSystemFont, 'Noto Sans KR', sans-serif">${feedN}</text>
    <text x="138" y="58" text-anchor="middle" fill="#8FA3B8" font-size="14" font-family="-apple-system, BlinkMacSystemFont, 'Noto Sans KR', sans-serif">🍖 밥 준 횟수</text>
    <rect x="232" y="0" width="136" height="74" rx="12" fill="#FFFFFF" fill-opacity="0.06" stroke="#F0E6D3" stroke-opacity="0.16"/>
    <text x="300" y="34" text-anchor="middle" fill="#F0E6D3" font-size="24" font-weight="800" font-family="-apple-system, BlinkMacSystemFont, 'Noto Sans KR', sans-serif">${playN}</text>
    <text x="300" y="58" text-anchor="middle" fill="#8FA3B8" font-size="14" font-family="-apple-system, BlinkMacSystemFont, 'Noto Sans KR', sans-serif">🎾 놀아준 횟수</text>
    <rect x="394" y="0" width="136" height="74" rx="12" fill="#FFFFFF" fill-opacity="0.06" stroke="#F0E6D3" stroke-opacity="0.16"/>
    <text x="462" y="34" text-anchor="middle" fill="#F0E6D3" font-size="24" font-weight="800" font-family="-apple-system, BlinkMacSystemFont, 'Noto Sans KR', sans-serif">${cleanN}</text>
    <text x="462" y="58" text-anchor="middle" fill="#8FA3B8" font-size="14" font-family="-apple-system, BlinkMacSystemFont, 'Noto Sans KR', sans-serif">🛁 씻긴 횟수</text>
  </g>
  <rect x="180" y="662" width="240" height="2" fill="url(#memDiv)"/>
  <text x="300" y="694" text-anchor="middle" fill="#7F95AA" font-size="15" font-family="-apple-system, BlinkMacSystemFont, 'Noto Sans KR', sans-serif">${safeDate}</text>
  <text x="300" y="722" text-anchor="middle" fill="#5C748C" font-size="13" font-family="-apple-system, BlinkMacSystemFont, 'Noto Sans KR', sans-serif">🐾 동물 키우기 · #킹받는펫키우기</text>
</svg>`;
}

function downloadMemorialCardPng() {
  const d = _getShareData();
  if (!d) {
    showToast("⚠️ 추모카드 정보를 찾을 수 없어요");
    return;
  }
  try {
    const svgStr = buildMemorialCardSvg(d);
    const svgBlob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
    const urlApi = window.URL || window.webkitURL;
    const svgUrl = urlApi.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = function() {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 1200;
        canvas.height = 1520;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#1A1A2E";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const pngUrl = canvas.toDataURL("image/png");
        const safeFile = String(d.rawName || "pet").replace(/[^\w가-힣-]/g, "_").substring(0, 32) || "pet";
        const link = document.createElement("a");
        link.href = pngUrl;
        link.download = `memorial_${safeFile}.png`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        showToast("🖼️ 추모카드 이미지를 저장했어요!");
      } catch (err) {
        showToast("⚠️ 이미지 생성에 실패했어요");
      } finally {
        urlApi.revokeObjectURL(svgUrl);
      }
    };
    img.onerror = function() {
      urlApi.revokeObjectURL(svgUrl);
      showToast("⚠️ 추모카드 렌더링에 실패했어요");
    };
    img.src = svgUrl;
  } catch (e) {
    showToast("⚠️ 이 브라우저에서는 이미지 저장을 지원하지 않아요");
  }
}

function _copyTextSafe(text, okMsg) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text)
      .then(() => showToast(okMsg))
      .catch(() => showToast("⚠️ 복사에 실패했어요"));
    return;
  }
  showToast("⚠️ 이 브라우저에서는 클립보드 복사를 지원하지 않아요");
}

function shareMemorial(type) {
  const d = _getShareData();
  if (!d) return;

  if (type === "twitter") {
    window.open("https://twitter.com/intent/tweet?text=" + encodeURIComponent(d.snsText), "_blank", "noopener,noreferrer");
  } else if (type === "facebook") {
    window.open("https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(d.shareUrl) + "&quote=" + encodeURIComponent(d.snsText), "_blank", "noopener,noreferrer");
  } else if (type === "kakao") {
    _copyTextSafe(d.snsText + "\n\n" + d.shareUrl, "💬 텍스트를 복사했어요! 카카오톡에 붙여넣기 해주세요");
  } else if (type === "instagram") {
    _copyTextSafe(d.snsText, "📷 텍스트를 복사했어요! 인스타그램 스토리에 붙여넣기 해주세요");
  } else if (type === "blog") {
    window.open("https://share.naver.com/web/shareView?url=" + encodeURIComponent(d.shareUrl) + "&title=" + encodeURIComponent(d.blogText), "_blank", "noopener,noreferrer");
  } else if (type === "text") {
    _copyTextSafe(d.snsText, "📋 클립보드에 복사했어요!");
  } else if (type === "url") {
    _copyTextSafe(d.shareUrl + "\n\n" + d.snsText, "🔗 링크와 텍스트를 복사했어요!");
  }
}

/* ══════════════════════════════════════════════════════
   게임 오버 화면
   ══════════════════════════════════════════════════════ */
function renderGameOverScreen(s) {
  const h = s.hamster;
  const animal = h.animal_type || "hamster";
  const quote = getRandomQuote();
  const dailyInfo = {
    dailyMode: Boolean(s.daily_mode || (h && h.daily_mode)),
    dailyDate: s.daily_date || (h && h.daily_date) || "",
    evolution: s.evolution || null,
    replayCode: s.replay_code || "",
  };
  return `
  <div class="game-container gameover-screen">
    ${renderMemorialCard(h, s.death_reason, s.logs, dailyInfo)}
    <div class="rage-quote-box">
      <div class="rage-quote-text">${escHtml(quote.text)}</div>
      <div class="rage-quote-sub">${escHtml(quote.sub)}</div>
    </div>
    <div class="gameover-actions">
      <button class="restart-btn" onclick="sendAction('restart')">🔄 그래도 다시 하기</button>
      <button class="gameover-collection-btn" onclick="showCollectionModal()">📖 도감 보기</button>
      <button class="gameover-replay-btn" onclick="showReplayVerifyModal()">🔍 리플레이 검증</button>
    </div>
    ${renderLeaderboardSection({ compact: true })}
    <div style="margin-top:16px"><div class="section-header">📋 최근 활동 로그</div><div class="section-body">${renderLogList(s.logs)}</div></div>
  </div>`;
}

/* ══════════════════════════════════════════════════════
   로그 목록
   ══════════════════════════════════════════════════════ */
function renderLogList(logs) {
  if (!logs || !logs.length) return '<div class="log-empty">아직 활동 기록이 없어요. 버튼을 눌러 돌봐주세요!</div>';
  return '<div class="log-list">' + logs.slice(-20).reverse().map(l => `<div class="log-entry">- ${escHtml(l)}</div>`).join("") + '</div>';
}

/* ══════════════════════════════════════════════════════
   프리뷰 & 난이도 변경
   ══════════════════════════════════════════════════════ */
function updatePreview() {
  var a = window._selectedAnimal || "hamster";
  var prev = document.getElementById("animalPreview");
  var desc = document.getElementById("animalDesc");
  var icon = document.getElementById("startIcon");
  if (!prev) return;
  prev.style.opacity = "0";
  prev.style.transform = "scale(0.95)";
  setTimeout(function() {
    if (icon) icon.textContent = ANIMAL_EMOJIS[a] || "🐾";
    if (desc) desc.textContent = ANIMAL_DESCS[a] || "";
    prev.innerHTML = buildAnimalSVG(a, "happy");
    prev.style.opacity = "1";
    prev.style.transform = "scale(1)";
  }, 200);
}

/* ══════════════════════════════════════════════════════
   문의하기 모달
   ══════════════════════════════════════════════════════ */
function renderContactModal() {
  var isStatic = Boolean(typeof window !== "undefined" && window.IS_STATIC_MODE);
  var staticNotice = isStatic
    ? '<div class="contact-static-notice">⚠️ 정적 웹 데모에서는 서버 문의 전송이 지원되지 않습니다. 포트폴리오 Contact 또는 GitHub를 이용해 주세요.</div>'
    : "";
  var submitBtn = isStatic
    ? '<button class="contact-submit" disabled aria-disabled="true">📤 문의 보내기 (정적 데모 미지원)</button>'
    : '<button class="contact-submit" onclick="submitContact()">📤 문의 보내기</button>';
  var contactNote = isStatic
    ? ""
    : '<div class="contact-note">ℹ️ 문의 내용은 운영팀에 전달되며, 이메일을 남기시면 회신드려요.</div>';
  return `
  <div class="privacy-backdrop" id="contactModal" onclick="if(event.target===this)closeContactModal()">
    <div class="privacy-box contact-box">
      <div class="privacy-header contact-header">
        <span>📨 문의하기</span>
        <button class="privacy-close" onclick="closeContactModal()">&times;</button>
      </div>
      <div class="privacy-body contact-body">
        ${staticNotice}
        <p>개인정보 열람·정정·삭제 요청 또는 서비스 관련 문의를 남겨주세요.</p>
        <div class="contact-field">
          <label class="contact-label">문의 유형</label>
          <select class="fancy-select contact-select" id="contactType">
            <option value="일반 문의">💬 일반 문의</option>
            <option value="개인정보 요청">🔒 개인정보 열람/삭제 요청</option>
            <option value="버그 신고">🐛 버그 신고</option>
            <option value="개선 제안">💡 개선 제안</option>
          </select>
        </div>
        <div class="contact-field">
          <label class="contact-label">이메일 (선택)</label>
          <div class="email-combo">
            <input class="fancy-input email-id" id="contactEmailId" type="text" placeholder="아이디" />
            <span class="email-at">@</span>
            <select class="fancy-select email-domain" id="contactEmailDomain" onchange="onEmailDomainChange()">
              <option value="naver.com">naver.com</option>
              <option value="gmail.com">gmail.com</option>
              <option value="daum.net">daum.net</option>
              <option value="kakao.com">kakao.com</option>
              <option value="hanmail.net">hanmail.net</option>
              <option value="nate.com">nate.com</option>
              <option value="">직접 입력</option>
            </select>
            <input class="fancy-input email-domain-custom" id="contactEmailCustom" type="text" placeholder="도메인 입력" style="display:none" />
            <button type="button" class="email-domain-reset" id="emailDomainReset" onclick="resetEmailDomain()" style="display:none">\u2715</button>
          </div>
        </div>
        <div class="contact-field">
          <label class="contact-label">문의 내용 <span style="color:#E94560">*</span></label>
          <textarea class="contact-textarea" id="contactMsg" rows="5" placeholder="문의 내용을 입력해주세요..."></textarea>
        </div>
        ${submitBtn}
        <div id="contactResult"></div>
        ${contactNote}
      </div>
    </div>
  </div>`;
}

/* ══════════════════════════════════════════════════════
   개인정보처리방침 모달
   ══════════════════════════════════════════════════════ */
function renderPrivacyModal() {
  return `
  <div class="privacy-backdrop" id="privacyModal" onclick="if(event.target===this)closePrivacyModal()">
    <div class="privacy-box">
      <div class="privacy-header">
        <span>🔒 개인정보처리방침</span>
        <button class="privacy-close" onclick="closePrivacyModal()">&times;</button>
      </div>
      <div class="privacy-body">
        <p><b>동물 키우기 게임</b>(이하 "본 서비스")은 이용자의 개인정보를 소중히 여기며, 아래와 같이 개인정보를 처리합니다.</p>

        <h3>1. 수집하는 개인정보 항목</h3>
        <ul>
          <li><b>자동 수집:</b> 쿠키 식별자, 기기 정보(OS, 브라우저, 화면 해상도), IP 주소(익명화 처리), 서비스 이용 기록(페이지뷰, 클릭, 체류시간)</li>
          <li><b>선택 수집:</b> 연령대, 성별 (이용자가 직접 입력한 경우에만)</li>
        </ul>

        <h3>2. 수집 목적</h3>
        <ul>
          <li>서비스 이용 통계 분석 및 품질 개선</li>
          <li>사용자 경험 최적화</li>
          <li>게임 밸런스 조정을 위한 데이터 분석</li>
        </ul>

        <h3>3. 보유 및 이용 기간</h3>
        <ul>
          <li><b>자동 수집 정보:</b> Google Analytics 4 설정에 따라 최대 14개월 보유 후 자동 삭제</li>
          <li><b>선택 수집 정보:</b> 브라우저 세션 내에서만 사용되며 서버에 저장하지 않습니다</li>
          <li>이용자의 삭제 요청 시 즉시 파기</li>
        </ul>

        <h3>4. 제3자 제공</h3>
        <div class="privacy-highlight">
          <b>Google LLC</b> (Google Analytics 4)<br>
          • 제공 항목: 서비스 이용 기록, 기기 정보, 쿠키 식별자<br>
          • 제공 목적: 웹 분석 서비스 제공<br>
          • Google 개인정보처리방침: policies.google.com/privacy
        </div>

        <h3>5. 파기 절차 및 방법</h3>
        <ul>
          <li>수집된 데이터는 보유 기간 경과 후 자동 삭제됩니다</li>
          <li>쿠키는 브라우저 설정에서 직접 삭제할 수 있습니다</li>
          <li>동의 철회 시 추가 데이터 수집이 즉시 중단됩니다</li>
        </ul>

        <h3>6. 이용자의 권리</h3>
        <ul>
          <li>분석 데이터 수집에 대한 동의를 언제든 철회할 수 있습니다</li>
          <li>브라우저 설정에서 쿠키를 비활성화할 수 있습니다</li>
          <li>개인정보 열람, 정정, 삭제를 요청할 수 있습니다</li>
        </ul>

        <h3>7. 개인정보 보호 책임자</h3>
        <ul>
          <li>담당: 운영팀</li>
          <li>문의: <a href="javascript:void(0)" onclick="closePrivacyModal();setTimeout(showContactModal,300)" style="color:var(--wood-mid);text-decoration:underline;cursor:pointer">서비스 내 문의 기능 이용</a></li>
        </ul>

        <h3>8. 방침 변경</h3>
        <p>이 방침은 시행일로부터 적용되며, 변경 시 서비스 내 공지를 통해 안내합니다.</p>
        <div class="privacy-date">시행일: 2026년 2월 16일</div>
      </div>
    </div>
  </div>`;
}

/* ══════════════════════════════════════════════════════
   도감 모달 (칭호 & 동물 엔딩 컬렉션)
   ══════════════════════════════════════════════════════ */
function renderCollectionModal() {
  const summary = typeof getCollectionSummary === "function"
    ? getCollectionSummary()
    : {
        titles: [], endingsByAnimal: [], evolutionsByAnimal: [], evolutionTitles: [],
        unlockedTitleCount: 0, totalTitleCount: 0, unlockedEndingCount: 0, totalEndingCount: 0,
        unlockedEvolutionCount: 0, totalEvolutionCount: 0, unlockedEvoTitleCount: 0, totalEvoTitleCount: 0,
        completionPercent: 0, bestAge: 0, totalRuns: 0,
      };

  const titlesHtml = summary.titles.map(function(item) {
    const cls = item.unlocked ? "unlocked" : "locked";
    const condText = item.minAge > 0 ? (item.minAge + "턴 이상") : "0~14턴";
    const displayLabel = item.unlocked ? escHtml(item.label) : "🔒 미해금 칭호";
    return `<div class="col-title-card ${cls}">
      <div class="col-title-name">${displayLabel}</div>
      <div class="col-title-cond">${escHtml(condText)}</div>
    </div>`;
  }).join("");

  const evoTitlesHtml = (summary.evolutionTitles || []).map(function(item) {
    const cls = item.unlocked ? ("unlocked" + (item.rarity === "hidden" ? " golden" : "")) : "locked";
    const displayLabel = item.unlocked ? escHtml(item.title) : (item.rarity === "hidden" ? "✨ ??? (히든 칭호)" : "🔒 미해금 진화 칭호");
    return `<div class="col-title-card ${cls}">
      <div class="col-title-name">${displayLabel}</div>
      <div class="col-title-cond">${escHtml(item.condition)}</div>
    </div>`;
  }).join("");

  const evolutionsHtml = (summary.evolutionsByAnimal || []).map(function(group) {
    const chips = group.forms.map(function(f) {
      let cls = "col-evo-chip";
      let text;
      if (f.unlocked) {
        cls += f.rarity === "hidden" ? " golden-unlocked" : " unlocked";
        text = `${f.badge} ${escHtml(f.name)}`;
      } else if (f.rarity === "hidden") {
        cls += " hidden-locked";
        text = "✨ ???";
      } else {
        cls += " locked";
        text = `🔒 ${escHtml(f.name)}`;
      }
      return `<span class="${cls}" title="${f.unlocked ? escHtml(f.formName) : "미해금 진화"}">${text}</span>`;
    }).join("");
    return `<div class="col-animal-card">
      <div class="col-animal-head">
        <span class="col-animal-name">${group.emoji} ${escHtml(group.name)}</span>
        <span class="col-animal-count">${group.unlockedCount}/${group.totalCount}</span>
      </div>
      <div class="col-ending-chips">${chips}</div>
    </div>`;
  }).join("");

  const endingsHtml = summary.endingsByAnimal.map(function(group) {
    const chips = group.reasons.map(function(r) {
      const cls = r.unlocked ? "unlocked" : "locked";
      const text = r.unlocked ? `${r.emoji} ${escHtml(r.label)}` : `🔒 ${escHtml(r.label)}`;
      return `<span class="col-ending-chip ${cls}">${text}</span>`;
    }).join("");
    return `<div class="col-animal-card">
      <div class="col-animal-head">
        <span class="col-animal-name">${group.emoji} ${escHtml(group.name)}</span>
        <span class="col-animal-count">${group.unlockedCount}/${group.totalCount}</span>
      </div>
      <div class="col-ending-chips">${chips}</div>
    </div>`;
  }).join("");

  const pct = Math.max(0, Math.min(100, Number(summary.completionPercent) || 0));

  return `
  <div class="privacy-backdrop" id="collectionModal" onclick="if(event.target===this)closeCollectionModal()">
    <div class="privacy-box collection-box">
      <div class="privacy-header collection-header">
        <span>📖 동물 · 진화 · 칭호 도감 (Codex)</span>
        <button class="privacy-close" onclick="closeCollectionModal()" aria-label="닫기">&times;</button>
      </div>
      <div class="privacy-body collection-body">
        <div class="codex-progress-wrap">
          <div class="codex-progress-head">
            <span>📊 전체 도감 완성도</span>
            <span class="codex-progress-pct">${pct}%</span>
          </div>
          <div class="codex-progress-bar"><div class="codex-progress-fill" style="width:${pct}%"></div></div>
        </div>
        <div class="col-summary-row">
          <div class="col-summary-card">
            <div class="col-summary-val">${summary.unlockedEvolutionCount || 0}/${summary.totalEvolutionCount || 0}</div>
            <div class="col-summary-label">진화 형태</div>
          </div>
          <div class="col-summary-card">
            <div class="col-summary-val">${summary.unlockedTitleCount}/${summary.totalTitleCount}</div>
            <div class="col-summary-label">생존 칭호</div>
          </div>
          <div class="col-summary-card">
            <div class="col-summary-val">${summary.unlockedEndingCount}/${summary.totalEndingCount}</div>
            <div class="col-summary-label">발견 엔딩</div>
          </div>
          <div class="col-summary-card">
            <div class="col-summary-val">${summary.bestAge}턴</div>
            <div class="col-summary-label">최고 기록</div>
          </div>
        </div>
        <div class="col-section-title">🧬 분기 진화 도감 (Codex)</div>
        <div class="col-animal-list">${evolutionsHtml}</div>
        <div class="col-section-title">🏅 진화 칭호</div>
        <div class="col-title-grid">${evoTitlesHtml}</div>
        <div class="col-section-title">🏆 명예의 전당 (TOP 5)</div>
        ${renderLeaderboardSection({ embedded: true })}
        <div class="col-section-title">🎖️ 생존 칭호 도감</div>
        <div class="col-title-grid">${titlesHtml}</div>
        <div class="col-section-title">🐾 동물별 엔딩 도감</div>
        <div class="col-animal-list">${endingsHtml}</div>
        <div class="col-footer-note">총 완료 플레이: ${summary.totalRuns}회 · 기록은 이 브라우저에 저장됩니다</div>
      </div>
    </div>
  </div>`;
}

/* ══════════════════════════════════════════════════════
   리플레이 코드 검증 모달 (오늘의 챌린지 치트 방지 검증)
   ══════════════════════════════════════════════════════ */
function renderReplayVerifyModal(prefillCode) {
  const safeVal = escHtml(prefillCode || "");
  return `
  <div class="privacy-backdrop" id="replayVerifyModal" onclick="if(event.target===this)closeReplayVerifyModal()">
    <div class="privacy-box replay-verify-box">
      <div class="privacy-header replay-verify-header">
        <span>🔍 친구 리플레이 기록 검증</span>
        <button class="privacy-close" onclick="closeReplayVerifyModal()" aria-label="닫기">&times;</button>
      </div>
      <div class="privacy-body replay-verify-body">
        <p class="replay-verify-desc">친구가 공유한 <b>오늘의 챌린지 리플레이 코드</b>(<code>RP-YYYYMMDD-...</code>)를 입력하면 동일한 <code>FNV-1a + Mulberry32</code> 시드로 결정론적 재실행하여 위조 여부와 공식 점수를 검증합니다.</p>
        <div class="replay-input-group">
          <input type="text" class="fancy-input replay-code-input" id="replayCodeInput" placeholder="RP-20261228-HN-FPCFPC...-A1B2C3D4" value="${safeVal}" autocomplete="off" spellcheck="false" />
          <button type="button" class="replay-verify-submit" onclick="runReplayVerification()">⚡ 검증 실행</button>
        </div>
        <div id="replayVerifyResult" class="replay-verify-result"></div>
      </div>
    </div>
  </div>`;
}

function renderReplayVerificationResult(res) {
  if (!res || !res.valid) {
    const errMsg = escHtml((res && res.error) || "유효하지 않은 리플레이 코드입니다.");
    return `<div class="replay-result-card invalid">
      <div class="replay-result-badge invalid">❌ 검증 실패 (위조/손상 의심)</div>
      <div class="replay-result-error">${errMsg}</div>
    </div>`;
  }
  const animalEmoji = (typeof ANIMAL_EMOJIS !== "undefined" && ANIMAL_EMOJIS[res.pet_type]) || "🐾";
  const animalName = (typeof ANIMAL_NAMES !== "undefined" && ANIMAL_NAMES[res.pet_type]) || res.pet_type;
  const evo = res.evolution || {};
  const counts = res.action_counts || { feed: 0, play: 0, clean: 0 };
  const stats = res.final_stats || { hunger: 0, happiness: 0, cleanliness: 0 };
  const statusText = res.is_alive ? "생존 진행 중" : (`${res.death_reason || "수명"}(으)로 종료`);

  return `<div class="replay-result-card valid">
    <div class="replay-result-badge valid">✅ 공식 검증 완료 · CHEAT-FREE</div>
    <div class="replay-result-grid">
      <div class="replay-metric"><span class="replay-metric-label">챌린지 날짜</span><span class="replay-metric-val">${escHtml(res.date)}</span></div>
      <div class="replay-metric"><span class="replay-metric-label">동물</span><span class="replay-metric-val">${animalEmoji} ${escHtml(animalName)}</span></div>
      <div class="replay-metric highlight"><span class="replay-metric-label">공식 점수</span><span class="replay-metric-val">${Number(res.score) || 0}점</span></div>
      <div class="replay-metric highlight"><span class="replay-metric-label">생존 기록</span><span class="replay-metric-val">${Number(res.survived_turns) || 0}턴</span></div>
      <div class="replay-metric"><span class="replay-metric-label">진화 형태</span><span class="replay-metric-val">${escHtml((evo.badge || "") + " " + (evo.name || "밸런스형"))}</span></div>
      <div class="replay-metric"><span class="replay-metric-label">칭호</span><span class="replay-metric-val">${escHtml(res.title || "")}</span></div>
    </div>
    <div class="replay-result-meta">
      <div>행동 기록: 🍖 ${counts.feed} · 🎾 ${counts.play} · 🛁 ${counts.clean} (총 ${res.action_count}회)</div>
      <div>종료 상태: ${escHtml(statusText)} · 최종 스탯 (${stats.hunger}/${stats.happiness}/${stats.cleanliness})</div>
      <div class="replay-checksum-line">CHECKSUM: <code>${escHtml(res.checksum || "")}</code></div>
    </div>
  </div>`;
}

/* ══════════════════════════════════════════════════════
   명예의 전당 (TOP 5) 섹션 렌더러
   ══════════════════════════════════════════════════════ */
var LEADERBOARD_TABS = [
  { key: "all", label: "🏆 전체" },
  { key: "normal", label: "🎮 일반" },
  { key: "daily", label: "🗓️ 오늘의 챌린지" },
];

function renderLeaderboardSection(options) {
  const opts = options || {};
  const rawMode = opts.mode || (typeof window !== "undefined" && window._leaderboardTab) || "all";
  const activeMode = (rawMode === "normal" || rawMode === "daily") ? rawMode : "all";
  const entries = typeof loadLeaderboard === "function" ? loadLeaderboard(activeMode) : [];
  const medals = ["🥇", "🥈", "🥉", "4", "5"];

  const tabsHtml = '<div class="lb-tabs" role="tablist" aria-label="명예의 전당 모드 필터">'
    + LEADERBOARD_TABS.map(function(tab) {
      const isActive = tab.key === activeMode;
      return `<button type="button" class="lb-tab-btn${isActive ? " active" : ""}" role="tab" aria-selected="${isActive ? "true" : "false"}" data-lb-tab="${tab.key}" onclick="selectLeaderboardTab('${tab.key}')">${tab.label}</button>`;
    }).join("")
    + '</div>';

  const emptyMsg = activeMode === "daily"
    ? "아직 오늘의 챌린지 기록이 없어요. 챌린지에 도전해보세요!"
    : (activeMode === "normal"
      ? "아직 일반 모드 기록이 없어요. 첫 전설의 집사가 되어보세요!"
      : "아직 등록된 기록이 없어요. 첫 전설의 집사가 되어보세요!");

  let bodyHtml = "";
  if (!entries.length) {
    bodyHtml = `<div class="lb-empty">${emptyMsg}</div>`;
  } else {
    bodyHtml = '<div class="lb-list">' + entries.map(function(entry, idx) {
      const rankBadge = medals[idx] || String(idx + 1);
      const rankCls = idx < 3 ? (" rank-" + (idx + 1)) : "";
      const speciesKey = entry.species || "hamster";
      const emoji = (typeof ANIMAL_EMOJIS !== "undefined" && ANIMAL_EMOJIS[speciesKey]) || "🐾";
      const speciesLabel = (typeof ANIMAL_NAMES !== "undefined" && ANIMAL_NAMES[speciesKey]) || speciesKey;
      const safeName = escHtml(entry.name);
      const safeSpecies = escHtml(speciesLabel);
      const safeTitle = escHtml(entry.title || "");
      const safeDate = escHtml(entry.date || "");
      const safeAge = Math.max(0, Math.floor(Number(entry.age) || 0));
      const modePill = entry.mode === "daily"
        ? '<span class="lb-mode-pill daily" title="오늘의 챌린지 기록">🗓️</span>'
        : "";

      return `<div class="lb-row${rankCls}" data-lb-mode="${entry.mode === "daily" ? "daily" : "normal"}">
        <span class="lb-rank">${rankBadge}</span>
        <span class="lb-pet-emoji">${emoji}</span>
        <div class="lb-info">
          <div class="lb-name-line"><span class="lb-name">${safeName}</span> <span class="lb-species">${safeSpecies}</span>${modePill}</div>
          <div class="lb-sub-line"><span class="lb-title">${safeTitle}</span><span class="lb-date">${safeDate}</span></div>
        </div>
        <div class="lb-score">${safeAge}턴</div>
      </div>`;
    }).join("") + '</div>';
  }

  const embeddedAttr = opts.embedded ? "true" : "false";
  const compactAttr = opts.compact ? "true" : "false";

  if (opts.embedded) {
    return `<div class="lb-embedded" data-lb-container="true" data-lb-embedded="${embeddedAttr}" data-lb-compact="${compactAttr}" data-lb-active="${activeMode}">${tabsHtml}${bodyHtml}</div>`;
  }
  return `<div class="fc lb-card${opts.compact ? " lb-compact" : ""}" data-lb-container="true" data-lb-embedded="${embeddedAttr}" data-lb-compact="${compactAttr}" data-lb-active="${activeMode}">
    <div class="fc-label lb-header">🏆 명예의 전당 (TOP 5)</div>
    ${tabsHtml}
    ${bodyHtml}
  </div>`;
}
