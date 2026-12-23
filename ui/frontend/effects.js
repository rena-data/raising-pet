/* effects.js - 애니메이션 & 시각 효과 */

/* ══════════════════════════════════════════════════════
   SPEECH BUBBLE SYSTEM
   ══════════════════════════════════════════════════════ */
const BUBBLE_MSGS = {
  /* ── 스탯이 낮을 때 (urgency) ── */
  hunger_critical: {
    hamster: ["배... 배고파요... 🥺", "해바라기씨 주세요...", "볼주머니가 텅 비었어요..."],
    rabbit:  ["당근... 당근 주세요... 🥕", "너무 배고파요...", "풀이라도 주세요..."],
    cat:     ["밥... 밥이요... 🐟", "배에서 꼬르륵 소리나요...", "생선 냄새가 그리워요..."],
    dog:     ["멍... 밥 주세요... 🦴", "꼬르륵... 배고파요...", "간식이라도 주세요..."],
    human:   ["배고파... 밥 줘... 🍔", "라면이라도 먹고 싶어...", "배에서 소리나..."],
  },
  hunger_low: {
    hamster: ["슬슬 배가 고파져요~", "간식 시간 아닌가요?"],
    rabbit:  ["배가 좀 고픈 것 같아요~", "당근 먹고 싶다~"],
    cat:     ["밥 때 된 것 같은데요?", "츄르 먹고 싶다냥~"],
    dog:     ["밥그릇이 비었어요!", "맛있는 거 주세요~"],
    human:   ["배고파~ 밥 언제 줘?", "간식 먹고 싶다!"],
  },
  happy_critical: {
    hamster: ["외로워요... 놀아주세요... 😢", "쳇바퀴도 혼자 돌기 싫어요...", "심심해서 죽을 것 같아요..."],
    rabbit:  ["외로워... 같이 놀아줘... 😢", "혼자는 무서워요...", "쓸쓸해요..."],
    cat:     ["...관심 좀 줘요... 😿", "장난감이라도 던져줘요...", "혼자 두지 마세요..."],
    dog:     ["주인... 놀아주세요... 🥺", "산책이라도 가고 싶어요...", "심심해서 꼬리가 안 흔들려요..."],
    human:   ["심심해... 놀아줘... 😢", "게임하고 싶다...", "친구가 보고 싶어..."],
  },
  happy_low: {
    hamster: ["심심한데 놀아줄래요?", "같이 놀고 싶어요~"],
    rabbit:  ["깡충깡충 뛰고 싶어요~", "놀아주면 안 돼요?"],
    cat:     ["지루하다냥...", "실 뭉치 어디 갔지?"],
    dog:     ["공놀이 하고 싶어요!", "산책 가요 산책!"],
    human:   ["심심해~ 뭐 하고 놀까?", "밖에 나가고 싶다!"],
  },
  clean_critical: {
    hamster: ["몸이 간지러워요... 🧼", "톱밥 좀 갈아주세요...", "냄새나는 것 같아요..."],
    rabbit:  ["털이 엉켜요... 🧼", "빗질해 주세요...", "더러운 거 싫어요..."],
    cat:     ["그루밍할 힘도 없어요... 🧼", "몸이 찝찝해요...", "씻겨 주세요..."],
    dog:     ["가려워요... 🧼", "목욕 시켜주세요...", "털에서 냄새나요..."],
    human:   ["찝찝해... 씻고 싶어... 🧼", "머리 감고 싶다...", "양치도 안 했어..."],
  },
  clean_low: {
    hamster: ["목욕하고 싶어요~", "톱밥이 눅눅한 것 같아요"],
    rabbit:  ["털 좀 빗어주세요~", "깨끗해지고 싶어요~"],
    cat:     ["혀로 핥아봤는데 부족해요~", "씻겨 주실래요?"],
    dog:     ["목욕 좋아해요! 씻겨주세요~", "물놀이 하고 싶어요!"],
    human:   ["씻어야 하는데~", "샤워하고 싶다!"],
  },
  /* ── 기분별 일상 대사 ── */
  happy: {
    hamster: ["오늘 기분 최고! 🌻", "볼주머니가 빵빵해요!", "세상에서 제일 행복해요~", "쳇바퀴 돌리기 대회 나가고 싶어요!"],
    rabbit:  ["깡충! 깡충! 신나요! 🐰", "당근이 너무 맛있어요!", "폴짝폴짝~ 기분 좋다!", "귀를 쫑긋! 행복해요~"],
    cat:     ["골골골~ 기분 좋다냥 😺", "최고의 집사예요!", "그르르... 더 쓰다듬어줘요~", "오늘 집사 합격!"],
    dog:     ["멍멍! 신나요! 🐕", "꼬리가 저절로 흔들려요!", "세상에서 주인이 최고예요!", "산책 가면 더 좋을 텐데!"],
    human:   ["오늘 완전 좋아! ✨", "기분 짱이다!", "최고의 하루야~", "노래 부르고 싶다~ 🎵"],
  },
  normal: {
    hamster: ["좋은 하루예요~", "해바라기씨가 먹고 싶어요", "쳇바퀴 돌릴까요?", "...볼주머니에 뭐 넣을까"],
    rabbit:  ["오늘도 평화로워요~", "풀밭에서 뛰고 싶다~", "귀를 흔들흔들~", "낮잠 자고 싶다..."],
    cat:     ["...냥", "그냥 그래요", "창밖에 새가 보여요", "낮잠이나 잘까냥..."],
    dog:     ["오늘도 좋은 하루!", "뭐 재밌는 거 없나~", "주인 언제 와요?", "간식 시간인 것 같은데..."],
    human:   ["오늘 뭐 하지~", "심심하다~", "만화책 읽고 싶다", "밖에 날씨 어때?"],
  },
  sad: {
    hamster: ["힘들어요...", "기운이 없어요...", "쳇바퀴 돌릴 힘도 없어요...", "..."],
    rabbit:  ["귀가 축 처져요...", "기운이 없어...", "당근도 맛이 없어요...", "..."],
    cat:     ["...냥...", "귀찮다냥...", "아무것도 하기 싫어요...", "..."],
    dog:     ["낑낑... 기운이 없어요...", "꼬리가 안 올라가요...", "주인... 돌봐주세요...", "..."],
    human:   ["기분이 안 좋아...", "아무것도 하기 싫어...", "힘들다...", "..."],
  },
};

function pickBubbleMsg(animal, mood, hunger, happiness, cleanliness) {
  let pool = [];
  /* 위급 상태 우선 (15 이하) */
  if (hunger <= 15) pool = pool.concat(BUBBLE_MSGS.hunger_critical[animal] || BUBBLE_MSGS.hunger_critical.hamster);
  if (happiness <= 15) pool = pool.concat(BUBBLE_MSGS.happy_critical[animal] || BUBBLE_MSGS.happy_critical.hamster);
  if (cleanliness <= 15) pool = pool.concat(BUBBLE_MSGS.clean_critical[animal] || BUBBLE_MSGS.clean_critical.hamster);
  if (pool.length) return pool[Math.floor(Math.random() * pool.length)];

  /* 주의 상태 (30 이하) */
  if (hunger <= 30) pool = pool.concat(BUBBLE_MSGS.hunger_low[animal] || BUBBLE_MSGS.hunger_low.hamster);
  if (happiness <= 30) pool = pool.concat(BUBBLE_MSGS.happy_low[animal] || BUBBLE_MSGS.happy_low.hamster);
  if (cleanliness <= 30) pool = pool.concat(BUBBLE_MSGS.clean_low[animal] || BUBBLE_MSGS.clean_low.hamster);
  if (pool.length) return pool[Math.floor(Math.random() * pool.length)];

  /* 일반 기분 대사 */
  const moodMsgs = (BUBBLE_MSGS[mood] && BUBBLE_MSGS[mood][animal]) || BUBBLE_MSGS.normal.hamster;
  return moodMsgs[Math.floor(Math.random() * moodMsgs.length)];
}

function showSpeechBubble(msg) {
  const cage = document.querySelector(".cage-wrapper-outer");
  if (!cage) return;
  /* 이미 있으면 제거 후 표시 */
  const old = cage.querySelector(".speech-bubble-wrap");
  if (old) old.remove();

  const wrap = document.createElement("div");
  wrap.className = "speech-bubble-wrap";
  wrap.innerHTML = '<div class="speech-bubble">' + escHtml(msg) + '</div>';
  cage.appendChild(wrap);

  /* appear 끝나면 idle 플로팅 */
  setTimeout(() => { if (wrap.parentNode) wrap.classList.add("idle"); }, 500);

  /* 4초 후 사라짐 */
  clearTimeout(window._bubbleHideTimer);
  window._bubbleHideTimer = setTimeout(() => {
    wrap.classList.remove("idle");
    wrap.classList.add("hiding");
    setTimeout(() => { if (wrap.parentNode) wrap.remove(); }, 350);
  }, 4000);
}

function startBubbleLoop(animal, mood, hunger, happiness, cleanliness) {
  clearInterval(window._bubbleTimer);
  clearTimeout(window._bubbleFirstTimer);
  /* 첫 표시: 1~2초 후 */
  const firstDelay = 1000 + Math.random() * 1000;
  window._bubbleFirstTimer = setTimeout(() => {
    const msg = pickBubbleMsg(animal, mood, hunger, happiness, cleanliness);
    window._lastBubbleMsg = msg;
    showSpeechBubble(msg);
  }, firstDelay);

  /* 이후 8~15초 간격으로 반복 */
  window._bubbleTimer = setInterval(() => {
    const cage = document.querySelector(".cage-wrapper-outer");
    if (!cage) { clearInterval(window._bubbleTimer); return; }
    /* 현재 상태를 저장된 값에서 읽기 */
    const a = window._bubbleAnimal || animal;
    const m = window._bubbleMood || mood;
    const hu = window._bubbleHunger != null ? window._bubbleHunger : hunger;
    const ha = window._bubbleHappiness != null ? window._bubbleHappiness : happiness;
    const cl = window._bubbleCleanliness != null ? window._bubbleCleanliness : cleanliness;
    let msg = pickBubbleMsg(a, m, hu, ha, cl);
    /* 같은 메시지 연속 방지 */
    let tries = 0;
    while (msg === window._lastBubbleMsg && tries < 5) {
      msg = pickBubbleMsg(a, m, hu, ha, cl);
      tries++;
    }
    window._lastBubbleMsg = msg;
    showSpeechBubble(msg);
  }, 8000 + Math.random() * 7000);
}

/* ══════════════════════════════════════════════════════
   REAL-TIME STAT DECAY ANIMATION
   ══════════════════════════════════════════════════════ */

function startDecayAnimation(hunger, happiness, cleanliness) {
  clearInterval(window._decayTimer);
  window._decayStats = { hunger, happiness, cleanliness };

  window._decayTimer = setInterval(() => {
    const ds = window._decayStats;
    const decayRate = getDecayPerSec(window._lastRenderedAge || 0);
    ds.hunger = Math.max(0, ds.hunger - decayRate);
    ds.happiness = Math.max(0, ds.happiness - decayRate);
    ds.cleanliness = Math.max(0, ds.cleanliness - decayRate);

    /* 바 너비 업데이트 */
    const bH = document.querySelector("#bar-hunger .status-bar-fill");
    const bP = document.querySelector("#bar-happy .status-bar-fill");
    const bC = document.querySelector("#bar-clean .status-bar-fill");
    if (bH) bH.style.width = ds.hunger + "%";
    if (bP) bP.style.width = ds.happiness + "%";
    if (bC) bC.style.width = ds.cleanliness + "%";

    /* 수치 텍스트 업데이트 */
    const vH = document.getElementById("val-hunger");
    const vP = document.getElementById("val-happy");
    const vC = document.getElementById("val-clean");
    const rH = Math.round(ds.hunger), rP = Math.round(ds.happiness), rC = Math.round(ds.cleanliness);
    if (vH) vH.textContent = rH + "/100";
    if (vP) vP.textContent = rP + "/100";
    if (vC) vC.textContent = rC + "/100";

    /* 위험 클래스 실시간 업데이트 */
    updateDangerClasses("bar-hunger", "val-hunger", rH);
    updateDangerClasses("bar-happy", "val-happy", rP);
    updateDangerClasses("bar-clean", "val-clean", rC);

    /* 말풍선 상태도 갱신 */
    window._bubbleHunger = rH;
    window._bubbleHappiness = rP;
    window._bubbleCleanliness = rC;

    /* 위험 스크린 업데이트 */
    const gc = document.querySelector(".game-container");
    if (gc) {
      if (rH <= 15 || rP <= 15 || rC <= 15) gc.classList.add("danger-screen");
      else gc.classList.remove("danger-screen");
    }
  }, 1000);
}

/* ══════════════════════════════════════════════════════
   EVOLUTION ANIMATION
   ══════════════════════════════════════════════════════ */

/* ── 진화 애니메이션 ── */
function playEvolutionAnimation(fromStage, toStage, animal) {
  const outer = document.querySelector(".cage-wrapper-outer");
  if (!outer) return;

  const toInfo = getGrowthThresholds()[toStage];
  const animalEmoji = ANIMAL_EMOJIS[animal] || "🐾";

  /* 오버레이 생성 */
  const overlay = document.createElement("div");
  overlay.className = "evo-overlay";
  overlay.innerHTML = `
    <div class="evo-flash"></div>
    <div class="evo-particles">${generateEvoParticles()}</div>
    <div class="evo-text-wrap">
      <div class="evo-label">진화!</div>
      <div class="evo-stage">${animalEmoji} ${toInfo.emoji} ${toInfo.label}</div>
    </div>
  `;
  outer.appendChild(overlay);

  /* 캐릭터에 진화 애니메이션 클래스 */
  const mainEl = document.querySelector(".hamster-main");
  if (mainEl) mainEl.classList.add("evolving");

  /* 3초 후 정리 */
  setTimeout(() => {
    if (mainEl) mainEl.classList.remove("evolving");
    overlay.classList.add("evo-fade-out");
    setTimeout(() => { if (overlay.parentNode) overlay.remove(); }, 500);
  }, 2800);
}

function generateEvoParticles() {
  let html = "";
  const colors = ["#FFD700","#FF6B8A","#73C2FB","#06D6A0","#FFD166","#FF9AA2","#FFFFFF"];
  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * 360;
    const dist = 60 + Math.random() * 80;
    const x = Math.cos(angle * Math.PI / 180) * dist;
    const y = Math.sin(angle * Math.PI / 180) * dist;
    const c = colors[Math.floor(Math.random() * colors.length)];
    const d = (Math.random() * 0.5).toFixed(2);
    const sz = 4 + Math.random() * 6;
    html += `<div class="evo-particle" style="--ex:${x}px;--ey:${y}px;--sz:${sz}px;background:${c};animation-delay:${d}s"></div>`;
  }
  return html;
}

/* ══════════════════════════════════════════════════════
   ACTION ANIMATION SYSTEM
   ══════════════════════════════════════════════════════ */

/* -- 픽셀 도형: animals.js의 px() 헬퍼 재사용 (문자열 맵 → rect 타일) -- */
/* 중앙 정렬 픽셀 그룹: 맵을 (0,0) 중심으로 배치 + crispEdges */
function pxc(rows, pal, u, extra) {
  const w = Math.max(...rows.map(r => r.length)) * u, h = rows.length * u;
  return `<g shape-rendering="crispEdges" ${extra || ""}>${px(rows, pal, -w / 2, -h / 2, u)}</g>`;
}

const PXFX_OUT = "#4A3428";

/* -- 동물별 먹이 (픽셀) -- */
const PX_SEED = [
  "..oo..",
  ".obbo.",
  ".obbo.",
  "obllbo",
  "obllbo",
  "obbbbo",
  ".obbo.",
  "..oo..",
];
const PX_CARROT = [
  "..g.g..",
  ".gg.gg.",
  "..ggg..",
  ".ooooo.",
  ".occco.",
  ".occco.",
  "..oco..",
  "..oco..",
  "...o...",
];
const PX_FISH = [
  "..oooo.....",
  ".obbbbo..oo",
  "obebbbboobo",
  "obbbbbbbbbo",
  "obbbbbboobo",
  ".obbbbo..oo",
  "..oooo.....",
];
const PX_BONE = [
  ".oo......oo.",
  "obboooooobbo",
  "obbbbbbbbbbo",
  "obbbbbbbbbbo",
  "obboooooobbo",
  ".oo......oo.",
];
const PX_BURGER = [
  ".ooooooo.",
  "onsnnsnno",
  "onnnnnnno",
  "ogggggggo",
  "opppppppo",
  "oyyyyyyyo",
  "onnnnnnno",
  ".ooooooo.",
];
const PX_FRIES = [
  ".y.y.y.",
  ".yyyyy.",
  "ooooooo",
  "orrrrro",
  "orrrrro",
  "ooooooo",
];
const PX_SOCCER = [
  "..oooo..",
  ".owwwwo.",
  "owwkkwwo",
  "owwkkwwo",
  "owwwwwwo",
  ".owwwwo.",
  "..oooo..",
];
function svgFood(animal) {
  const o = PXFX_OUT;
  const items = {
    hamster: [
      pxc(PX_SEED, { o, b: "#6E4F33", l: "#A98757" }, 4),
      pxc(PX_SEED, { o, b: "#7C5A3B", l: "#B29061" }, 3.5, 'transform="rotate(25)"'),
      pxc(PX_SEED, { o, b: "#6E4F33", l: "#A98757" }, 3.5, 'transform="rotate(-18)"'),
    ],
    rabbit: [
      pxc(PX_CARROT, { o, c: "#E8834A", g: "#6FA85A" }, 4.5),
      pxc(PX_CARROT, { o, c: "#F0925C", g: "#7DB368" }, 3.5, 'transform="rotate(12)"'),
      pxc(PX_CARROT, { o, c: "#E8834A", g: "#6FA85A" }, 4, 'transform="rotate(-15)"'),
    ],
    cat: [
      pxc(PX_FISH, { o, b: "#7EC3DE", e: "#33241C" }, 4),
      pxc(PX_FISH, { o, b: "#95D2E8", e: "#33241C" }, 3.2, 'transform="rotate(-12)"'),
    ],
    dog: [
      pxc(PX_BONE, { o, b: "#EFE3C8" }, 4),
      pxc(PX_BONE, { o, b: "#E6D5B2" }, 3.2, 'transform="rotate(30)"'),
    ],
    human: [
      pxc(PX_BURGER, { o, n: "#D89B55", s: "#F5E6B8", g: "#8BC34A", p: "#8A4B32", y: "#F3C24C" }, 4),
      pxc(PX_FRIES, { o, y: "#F3C24C", r: "#E05A3A" }, 4, 'transform="rotate(-10)"'),
    ],
  };
  return items[animal] || items.hamster;
}

/* -- 동물별 장난감 공 (픽셀) -- */
const PX_BALL = [
  "..oooo..",
  ".ohbbbo.",
  "ohbbbbbo",
  "obssssbo",
  "obssssbo",
  "obbbbbbo",
  ".obbbbo.",
  "..oooo..",
];
function svgToy(animal) {
  const cols = {
    hamster: { b: "#F2A544", s: "#D97E23" },
    rabbit:  { b: "#BBD05A", s: "#93A83A" },
    cat:     { b: "#E76A8E", s: "#C24868" },
    dog:     { b: "#5AA2E0", s: "#3576B5" },
  };
  if (animal === "human") return pxc(PX_SOCCER, { o: PXFX_OUT, w: "#F5F2EC", k: "#3A3A3A" }, 4);
  const c = cols[animal] || cols.hamster;
  return pxc(PX_BALL, { o: PXFX_OUT, b: c.b, s: c.s, h: "#FFFFFF" }, 4);
}

/* -- 픽셀 하트 -- */
const PX_HEART = [
  ".cc.cc.",
  "ccccccc",
  "chccccc",
  ".ccccc.",
  "..ccc..",
  "...c...",
];
function svgHeart(c, s) {
  return `<g transform="scale(${s || 1})">${pxc(PX_HEART, { c, h: "#FFFFFF" }, 4)}</g>`;
}

/* -- 픽셀 별/방울/거품 (play·clean용) -- */
const PX_STAR = [
  "..y..",
  ".yyy.",
  "yyyyy",
  ".yyy.",
  "..y..",
];
const PX_BUBBLE = [
  ".ooo.",
  "oh..o",
  "o...o",
  "o...o",
  ".ooo.",
];
const PX_FOAM = [
  "..ffff..",
  ".ffffff.",
  "ffffffff",
  ".ffffff.",
];

/* -- Action label text per action -- */
function actionLabel(action) {
  const labels = { feed:"냠냠!", play:"신난다!", clean:"뽀득뽀득!" };
  const colors = { feed:"#E65100", play:"#F57F17", clean:"#1565C0" };
  const txt = labels[action] || "";
  const col = colors[action] || "#333";
  return `<g transform="translate(180,58)"><text text-anchor="middle" font-size="22" font-weight="bold" fill="${col}" stroke="white" stroke-width="3" paint-order="stroke" font-family="'Noto Sans KR',sans-serif" style="animation:labelPop 1.4s 0.2s ease-out forwards; opacity:0">${txt}</text></g>`;
}

/* -- Build overlay SVG per action -- */
/* NOTE: 위치용 <g transform> 안에 애니메이션용 <g style> 중첩 필수.
   CSS animation transform이 SVG transform 속성을 덮어쓰는 문제 방지. */
function buildActionOverlay(animal, action) {
  let svg = "";
  /* flash */
  const fc = {feed:"#FFF8E1",play:"#FFFDE7",clean:"#E0F7FA"};
  svg += `<rect x="0" y="0" width="360" height="400" rx="16" fill="${fc[action]||'#FFF'}" style="animation:actionFlash 0.5s ease-out forwards"/>`;
  /* label */
  svg += actionLabel(action);

  if (action === "feed") {
    const foods = svgFood(animal);
    /* Phase 1: food appears around character (staggered) */
    const pos1 = [[95,140],[265,130],[180,85]];
    foods.forEach((f, i) => {
      if (i >= 3) return;
      const [x,y] = pos1[i];
      const d = (i * 0.25).toFixed(2);
      svg += `<g transform="translate(${x},${y})"><g style="animation:foodPopIn 0.7s ${d}s ease-out both">${f}</g></g>`;
    });
    /* Phase 2: food flies toward mouth and gets eaten */
    const pos2 = [[155,180],[210,178],[180,185]];
    foods.forEach((f, i) => {
      if (i >= 3) return;
      const [x,y] = pos2[i];
      const d = (0.7 + i * 0.25).toFixed(2);
      svg += `<g transform="translate(${x},${y})"><g style="animation:foodEat 0.6s ${d}s ease-in both">${f}</g></g>`;
    });
    /* Phase 3: hearts pop up */
    const hpos = [[115,110],[245,105],[180,75],[140,85],[220,90]];
    hpos.forEach(([x,y], i) => {
      const d = (1.0 + i * 0.15).toFixed(2);
      const sz = 0.55 + Math.random() * 0.4;
      svg += `<g transform="translate(${x},${y})"><g style="animation:heartFloat 1.0s ${d}s ease-out both">${svgHeart("#FF6B8A",sz)}</g></g>`;
    });
  }

  else if (action === "play") {
    const toy = svgToy(animal);
    /* two toys bouncing in arcs from center */
    svg += `<g transform="translate(155,200)"><g style="animation:toyBounce1 1.7s ease-in-out both">${toy}</g></g>`;
    svg += `<g transform="translate(205,195)"><g style="animation:toyBounce2 1.5s 0.2s ease-in-out both">${toy}</g></g>`;
    /* stars burst around (drawn at 0,0 then positioned) */
    const sp = [[90,90,7],[270,85,6],[130,68,5],[230,65,6.5],[180,55,7.5],[105,120,5],[255,115,5.5]];
    const sc = ["#FFD700","#FF9800","#FFC107","#FFEB3B","#FF5722","#FFD700","#FFC107"];
    sp.forEach(([x,y,sz], i) => {
      const d = (0.3 + i * 0.18).toFixed(2);
      svg += `<g transform="translate(${x},${y})"><g style="animation:starPop 0.65s ${d}s ease-out both">${pxc(PX_STAR, { y: sc[i] }, sz * 0.4)}</g></g>`;
    });
  }

  else if (action === "clean") {
    /* bubbles: structured columns rising from body area */
    const cols = [110,135,158,180,202,225,250];
    cols.forEach((cx, ci) => {
      const count = 2 + Math.floor(Math.random() * 2);
      for (let j = 0; j < count; j++) {
        const cy = 210 + Math.random() * 40;
        const r = 5 + Math.random() * 7;
        const d = (ci * 0.1 + j * 0.2).toFixed(2);
        const h = 195 + Math.floor(Math.random() * 20);
        svg += `<g transform="translate(${cx},${cy})"><g style="animation:bubbleUp 2s ${d}s ease-out both" opacity="0.7">`;
        svg += pxc(PX_BUBBLE, { o: `hsl(${h},60%,72%)`, h: "#FFFFFF" }, Math.max(2, r / 2.2));
        svg += `</g></g>`;
      }
    });
    /* foam clouds around character */
    const foam = [[140,150,30,10],[220,145,28,9],[180,135,35,11],[155,160,22,8],[205,158,24,8]];
    foam.forEach(([cx,cy,rx,ry], i) => {
      const d = (0.15 + i * 0.12).toFixed(2);
      svg += `<g transform="translate(${cx},${cy})"><g style="animation:foamSpread 1.8s ${d}s ease-out both" opacity="0.4">${pxc(PX_FOAM, { f: "#FFFFFF" }, rx / 4)}</g></g>`;
    });
    /* water drips falling */
    const drips = [[125,240],[155,245],[180,242],[205,248],[235,240],[148,235],[195,238]];
    drips.forEach(([x,y], i) => {
      const d = (0.4 + i * 0.15).toFixed(2);
      svg += `<g transform="translate(${x},${y})"><g style="animation:waterDrip 0.9s ${d}s ease-in both" opacity="0.55">${pxc(["b", "b", "b"], { b: "#64B5F6" }, 4)}</g></g>`;
    });
  }

  return svg;
}

function onActionClick(action) {
  if (window._actionPlaying) return;
  window._actionPlaying = true;
  if (typeof playSfx === "function") playSfx("action");

  const animal = window._currentAnimal || "hamster";

  // disable action buttons
  document.querySelectorAll(".action-btn").forEach(btn => btn.disabled = true);

  // add action animation class to character
  const mainEl = document.querySelector(".hamster-main");
  if (mainEl) {
    mainEl.classList.remove("mood-happy","mood-normal","mood-sad");
    mainEl.classList.add("action-" + action);
  }

  // inject overlay SVG
  const svgArea = document.querySelector(".cage-svg-area svg");
  if (svgArea) {
    const overlay = document.createElementNS("http://www.w3.org/2000/svg","g");
    overlay.id = "actionOverlay";
    overlay.innerHTML = buildActionOverlay(animal, action);
    svgArea.appendChild(overlay);
  }

  // after animation completes, send action to python
  setTimeout(() => {
    const ov = document.getElementById("actionOverlay");
    if (ov) ov.remove();
    if (mainEl) {
      mainEl.classList.remove("action-feed","action-play","action-clean");
    }
    document.querySelectorAll(".action-btn").forEach(btn => btn.disabled = false);
    window._actionPlaying = false;
    sendAction(action);
  }, 1100);
}
