/* animals.js - 동물 SVG 렌더링 (레트로 픽셀아트 스타일)
   - 논리 해상도 22×22 그리드(u=8px) 문자열 맵 + 팔레트 문자 매핑 → rect 타일
   - svg 루트에 shape-rendering="crispEdges"
   - 인터페이스: buildAnimalSVG(animal, mood, age) → <svg viewBox="0 0 360 400"> 문자열
   ponytail: 픽셀 데이터는 행 단위 문자열, 가로 연속 픽셀은 run-length로 rect 병합 */

const PXU = 8;                        /* 캐릭터 논리 픽셀 크기 */
const CHAR_X = 92, CHAR_Y = 176;      /* 22열 그리드 원점 (중심 x=180, 발끝 y=352) */
const PX_OUT = "#4A3428";             /* 공통 아웃라인 */

/* 문자열 맵 → rect 타일 (가로 run-length 병합) */
function px(rows, pal, x0, y0, u) {
  let out = "";
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; ) {
      const fill = pal[row[c]];
      if (!fill) { c++; continue; }
      let e = c + 1;
      while (e < row.length && row[e] === row[c]) e++;
      out += `<rect x="${x0 + c * u}" y="${y0 + r * u}" width="${(e - c) * u}" height="${u}" fill="${fill}"/>`;
      c = e;
    }
  }
  return out;
}
/* 캐릭터 그리드 좌표계 헬퍼 (startRow는 몸통 r0 기준, 음수 = 머리 위) */
function pxm(rows, startRow, pal) { return px(rows, pal, CHAR_X, CHAR_Y + startRow * PXU, PXU); }

/* ══════════════════════════════════════════════════════
   공유 몸통 블롭 (22×22) — o외곽 f털 w배
   눈 r6-7 / 볼 r8-9 / 코 r9 / 입 r10-11 / 발 r20-21
   ══════════════════════════════════════════════════════ */
const BODY = [
  ".......oooooooo.......",
  ".....ooffffffffoo.....",
  "....offffffffffffo....",
  "...offffffffffffffo...",
  "..offffffffffffffffo..",
  "..offffffffffffffffo..",
  ".offffffffffffffffffo.",
  ".offffffffffffffffffo.",
  ".offffffffffffffffffo.",
  ".offffffffffffffffffo.",
  ".offffffffffffffffffo.",
  ".offffffffffffffffffo.",
  ".offffffwwwwwwffffffo.",
  ".offfffwwwwwwwwfffffo.",
  ".offfffwwwwwwwwfffffo.",
  "..offffwwwwwwwwffffo..",
  "..offffwwwwwwwwffffo..",
  "...offffwwwwwwffffo...",
  "....offffffffffffo....",
  ".....oooooooooooo.....",
  "....offo......offo....",
  "....oooo......oooo....",
];
const CHEEKS = [
  "....cc..........cc....",
  "....cc..........cc....",
];
const NOSE = ["..........nn.........."];

/* 무드별 눈 (startRow 포함) */
const EYES = {
  happy: { r: 6, m: [
    "......o........o......",
    ".....o.o......o.o.....",
  ]},
  normal: { r: 6, m: [
    ".....he........he.....",
    ".....ee........ee.....",
  ]},
  sad: { r: 5, m: [
    ".......o......o.......",
    ".....oo........oo.....",
    ".....ee........ee.....",
  ]},
  dead: { r: 5, m: [
    "....e.e.......e.e.....",
    ".....e.........e......",
    "....e.e.......e.e.....",
  ]},
};
const MOUTH = {
  happy: { r: 10, m: [
    ".........o..o.........",
    "..........oo..........",
  ]},
  normal: { r: 10, m: ["..........oo.........."] },
  sad: { r: 10, m: [
    "..........oo..........",
    ".........o..o.........",
  ]},
  dead: { r: 10, m: [".........oooo........."] },
};

/* ══════════════════════════════════════════════════════
   동물별 시그니처 파츠
   ══════════════════════════════════════════════════════ */
const HAMSTER_EARS = [
  "....ooo.......ooo.....",
  "...offfo.....offfo....",
  "...ofpfo.....ofpfo....",
  "...offfo.....offfo....",
  "....ooo.......ooo.....",
];
const HAMSTER_PATCH = [
  "......dd......dd......",
  ".....ddd......ddd.....",
  ".....dd........dd.....",
];
const RABBIT_EARS = [
  "......oo......oo......",
  ".....offo....offo.....",
  ".....ofpo....opfo.....",
  ".....ofpo....opfo.....",
  ".....ofpo....opfo.....",
  ".....ofpo....opfo.....",
  ".....offo....offo.....",
  "......oo......oo......",
];
const CAT_EARS = [
  "...oo............oo...",
  "...ofo..........ofo...",
  "....ofpo......opfo....",
  "....offpo....opffo....",
  ".....offo....offo.....",
];
const CAT_STRIPES = [
  "........d.dd.d........",
  "........d.dd.d........",
];
const DOG_EARS = [
  "..oo..............oo..",
  ".oddo............oddo.",
  ".oddo............oddo.",
  ".oddo............oddo.",
  ".oddo............oddo.",
  ".oddo............oddo.",
  "..oo..............oo..",
];
const TAIL = [".oo", "ofo", "ofo", "ofo", "oo."];
/* human(아이): 갈색 바가지머리 + 셔츠/반바지 (AP.human의 hair/shirt/shorts 사용) */
const HUMAN_HAIR = [
  "......oooooooooo......",
  ".....oHHHHHHHHHHo.....",
  "....oHHHHHHHHHHHHo....",
  "...oHHHHHHHHHHHHHHo...",
  "..oHHHHHHHHHHHHHHHHo..",
  "..oHHHHHHHHHHHHHHHHo..",
  "..oHH............HHo..",
  "..oH..............Ho..",
];
const HUMAN_SHIRT = [
  "..SSSSSSSSSSSSSSSSSS..",
  "..SSSSSSSSSSSSSSSSSS..",
  "..SSSSSSSSSSSSSSSSSS..",
  "...SSSSSSSSSSSSSSSS...",
  "...SSSSSSSSSSSSSSSS...",
  "....PPPPPPPPPPPPPP....",
  ".....PPPPPPPPPPPP.....",
];
const RABBIT_TEETH = [".........owwo........."];
const DOG_TONGUE = ["..........mm..........", "..........mm.........."];

/* getPal 색상 → 팔레트 문자 매핑 */
function palFor(animal, p) {
  return {
    o: PX_OUT, f: p.furL, d: p.furM, w: p.belly, p: p.earIn, c: p.cheek,
    e: "#33241C", h: "#FFFFFF", m: "#F08098",
    n: animal === "dog" ? "#33241C" : animal === "human" ? p.furD : "#E8798F",
    H: p.hair, S: p.shirt, P: p.shorts,
  };
}

function spriteFor(animal, mood, p) {
  const pal = palFor(animal, p);
  let s = "";
  /* 뒤: 귀(햄스터/토끼/고양이), 꼬리(고양이/강아지) */
  if (animal === "rabbit") s += pxm(RABBIT_EARS, -8, pal);
  else if (animal === "cat") {
    s += pxm(CAT_EARS, -4, pal);
    s += px(TAIL, pal, 254, CHAR_Y + 9 * PXU, PXU);
  } else if (animal === "dog") {
    s += `<g class="dog-tail ${mood === "happy" ? "wag" : ""}">${px(TAIL, pal, 254, CHAR_Y + 10 * PXU, PXU)}</g>`;
  } else if (animal !== "human") s += pxm(HAMSTER_EARS, -4, pal);
  /* 몸통 + 무늬 */
  s += pxm(BODY, 0, pal);
  if (animal === "hamster") s += pxm(HAMSTER_PATCH, 1, pal);
  if (animal === "human") { s += pxm(HUMAN_SHIRT, 12, pal); s += pxm(HUMAN_HAIR, -1, pal); }
  if (animal === "cat") s += pxm(CAT_STRIPES, 1, pal);
  if (animal === "dog") s += pxm(DOG_EARS, 2, pal);
  /* 얼굴 */
  const ey = EYES[mood] || EYES.normal, mo = MOUTH[mood] || MOUTH.normal;
  s += pxm(ey.m, ey.r, pal);
  if (mood !== "dead") s += pxm(CHEEKS, 8, pal);
  s += pxm(NOSE, 8, pal);
  s += pxm(mo.m, mo.r, pal);
  /* 시그니처 소품 */
  if (animal === "rabbit" && mood !== "dead" && mood !== "sad") s += pxm(RABBIT_TEETH, 12, pal);
  if (animal === "dog" && mood === "happy") s += pxm(DOG_TONGUE, 12, pal);
  if (animal === "cat") {
    s += px(["ooo", "...", "ooo"], pal, 66, CHAR_Y + 7 * PXU, PXU);
    s += px(["ooo", "...", "ooo"], pal, 270, CHAR_Y + 7 * PXU, PXU);
  }
  return s;
}

/* ══════════════════════════════════════════════════════
   배경: 픽셀 룸 (저채도 — 파란 줄무늬 벽 + 모래 바닥 + 쳇바퀴 + 물병 + 밥그릇)
   ══════════════════════════════════════════════════════ */
const WHEEL = [
  "....RRRRR....",
  "..RRiiSiiRR..",
  ".RiiiiSiiiiR.",
  ".RiiiiSiiiiR.",
  "RiiiiiSiiiiiR",
  "RiiiiiSiiiiiR",
  "RSSSSSHSSSSSR",
  "RiiiiiSiiiiiR",
  "RiiiiiSiiiiiR",
  ".RiiiiSiiiiR.",
  ".RiiiiSiiiiR.",
  "..RRiiSiiRR..",
  "....RRRRR....",
  ".....S.S.....",
  "....SS.SS....",
  "...SSSSSSS...",
];
const BOTTLE = [
  ".oooo.",
  "obbbbo",
  "obBBbo",
  "obBBbo",
  "obBBbo",
  "obbbbo",
  ".oooo.",
  "..oo..",
  "..oo..",
];
const BOWL = [
  "..oooooo..",
  ".oggddggo.",
  "oBBBBBBBBo",
  ".oooooooo.",
];
const BG_PAL = {
  R: "#C0766B", i: "#E7B3A9", S: "#96564C", H: "#7C443C",
  o: "#9FB6C2", b: "#DCE9EF", B: "#A8CBDE",
  g: "#8F9A6E", d: "#6E5A44",
};
const BOWL_PAL = { o: "#8A6A4C", g: "#8F9A6E", d: "#6E5A44", B: "#C89A6E" };

function bgScene() {
  let stripes = "";
  for (let x = 8; x < 360; x += 28) stripes += `<rect x="${x}" y="0" width="12" height="272" fill="#BCD4E2"/>`;
  return `
    <defs><pattern id="sand" width="24" height="24" patternUnits="userSpaceOnUse">
      <rect width="24" height="24" fill="#E9D0A4"/>
      <rect x="4" y="6" width="4" height="4" fill="#DABE8C"/>
      <rect x="16" y="16" width="4" height="4" fill="#D9BC85"/>
    </pattern></defs>
    <rect x="0" y="0" width="360" height="272" fill="#CDE1EC"/>
    ${stripes}
    <rect x="0" y="272" width="360" height="16" fill="#E2B4BA"/>
    <rect x="0" y="272" width="360" height="4" fill="#D19AA2"/>
    <rect x="0" y="288" width="360" height="112" fill="url(#sand)"/>
    ${px(WHEEL, BG_PAL, 12, 196, 7)}
    ${px(BOTTLE, BG_PAL, 310, 150, 6)}
    ${px(BOWL, BOWL_PAL, 288, 318, 6)}`;
}

/* ══════════════════════════════════════════════════════
   무드별 이펙트 (픽셀)
   ══════════════════════════════════════════════════════ */
const SPARK = [".y.", "yyy", ".y."];
function svgExtras(mood) {
  const yp = { y: "#F2C94C" }, bp = { b: "#7FBBE3" };
  if (mood === "happy")
    return `<g class="sparkle-item">${px(SPARK, yp, 66, 130, 6)}</g>
      <g class="sparkle-item">${px(SPARK, yp, 286, 108, 6)}</g>
      <g class="sparkle-item">${px(SPARK, yp, 296, 170, 6)}</g>`;
  if (mood === "sad")
    return `<g class="tear-item">${px([".b.", "bbb", "bbb"], bp, 126, 242, 6)}</g>`;
  if (mood === "dead")
    return px([".yyyy.", "y....y", ".yyyy."], yp, 162, 112, 6) + `
      <g class="soul-item" opacity="0.8">${px([
        ".oooo.", "oGGGGo", "oGeGeo", "oGGGGo", "oGGGGo", "o.oo.o",
      ], { o: "#B5AB9F", G: "#F7F4EC", e: "#8A8078" }, 56, 88, 7)}</g>`;
  return "";
}

/* ══════════════════════════════════════════════════════
   GROWTH BADGE
   ══════════════════════════════════════════════════════ */
function growthBadge(stage) {
  const s = getGrowthThresholds()[stage];
  const colors = { baby: "#FF9AA2", child: "#FFD166", teen: "#73C2FB", adult: "#06D6A0" };
  return `<g transform="translate(310,15)">
    <rect x="-28" y="-10" width="56" height="22" rx="11" fill="${colors[stage]}" opacity="0.9" stroke="white" stroke-width="1"/>
    <text x="0" y="5" text-anchor="middle" font-size="11" font-weight="bold" fill="white" font-family="'Noto Sans KR',sans-serif">${s.emoji} ${s.label}</text>
  </g>`;
}

/* ══════════════════════════════════════════════════════
   BUILD ANIMAL SVG
   ══════════════════════════════════════════════════════ */
function buildAnimalSVG(animal, mood, age) {
  const p = getPal(animal, mood);
  const hasAge = (age != null);
  const stage = hasAge ? getGrowthStage(age) : "adult";
  const sc = getGrowthThresholds()[stage].scale;
  /* 발끝(180, 352) 기준 스케일링 */
  const tx = 180 * (1 - sc);
  const ty = 352 * (1 - sc);
  const scaleTransform = sc < 1 ? `transform="translate(${tx},${ty}) scale(${sc})"` : "";
  return `<svg viewBox="0 0 360 400" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
    ${bgScene()}
    <g ${scaleTransform}>
      <rect x="112" y="352" width="136" height="8" fill="#D8B888" opacity="0.7"/>
      <g class="hamster-main mood-${mood}">${spriteFor(["rabbit", "cat", "dog", "human"].includes(animal) ? animal : "hamster", mood, p)}</g>
      ${svgExtras(mood)}
    </g>
    ${(hasAge && mood !== "dead") ? growthBadge(stage) : ""}
  </svg>`;
}
