/* animals.js - 동물 SVG 렌더링 (다마고치 스타일) */

/* ══════════════════════════════════════════════════════
   SHARED SVG PARTS
   ══════════════════════════════════════════════════════ */
function svgDefs(p) {
  return `<defs>
    <radialGradient id="fur" cx="40%" cy="30%" r="65%"><stop offset="0%" stop-color="${p.furL}"/><stop offset="60%" stop-color="${p.furM}"/><stop offset="100%" stop-color="${p.furD}"/></radialGradient>
    <radialGradient id="belly" cx="50%" cy="35%" r="55%"><stop offset="0%" stop-color="${p.belly}"/><stop offset="100%" stop-color="${p.furM}" stop-opacity="0.3"/></radialGradient>
    <radialGradient id="nose" cx="35%" cy="30%" r="60%"><stop offset="0%" stop-color="#FFB8B8"/><stop offset="100%" stop-color="#EE8888"/></radialGradient>
    <radialGradient id="eyeShine" cx="35%" cy="25%" r="50%"><stop offset="0%" stop-color="#665544"/><stop offset="100%" stop-color="#1A0E08"/></radialGradient>
    <filter id="shadow"><feDropShadow dx="0" dy="3" stdDeviation="5" flood-color="#00000025"/></filter>
    <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#C49A6C"/><stop offset="100%" stop-color="#8B6340"/></linearGradient>
    <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#A8DBFF"/><stop offset="100%" stop-color="#5599DD"/></linearGradient>
    <pattern id="sawdust" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="#E8C97A"/><circle cx="4" cy="4" r="1.8" fill="#D4B05A" opacity="0.5"/><circle cx="13" cy="10" r="1.2" fill="#C9A24E" opacity="0.4"/><circle cx="8" cy="15" r="1" fill="#D4B05A" opacity="0.35"/></pattern>
  </defs>`;
}
function cageBG() {
  return `<rect x="0" y="0" width="360" height="400" rx="16" fill="url(#wood)" opacity="0.3"/>
    <line x1="0" y1="100" x2="360" y2="100" stroke="#8B6340" stroke-width="0.5" opacity="0.2"/>
    <line x1="0" y1="200" x2="360" y2="200" stroke="#8B6340" stroke-width="0.5" opacity="0.2"/>
    <rect x="0" y="300" width="360" height="100" fill="url(#sawdust)"/><rect x="0" y="300" width="360" height="100" fill="#D4AA50" opacity="0.12"/>
    <ellipse cx="50" cy="330" rx="7" ry="2.5" fill="#C9A24E" opacity="0.35" transform="rotate(15,50,330)"/>
    <ellipse cx="280" cy="340" rx="6" ry="2" fill="#BF9840" opacity="0.3" transform="rotate(-25,280,340)"/>
    <rect x="308" y="55" width="20" height="7" rx="2" fill="#999" opacity="0.6"/>
    <rect x="312" y="62" width="13" height="48" rx="6" fill="url(#water)" stroke="#80AACC" stroke-width="0.8"/>
    <ellipse cx="318" cy="76" rx="2.5" ry="4" fill="white" opacity="0.35"/>
    <line x1="318" y1="110" x2="318" y2="125" stroke="#80AACC" stroke-width="1.8"/><circle cx="318" cy="127" r="2.5" fill="#BBB" stroke="#80AACC" stroke-width="0.8"/>
    <line x1="30" y1="200" x2="30" y2="300" stroke="#A08050" stroke-width="2.5"/>
    <circle cx="46" cy="208" r="38" fill="none" stroke="#C0A060" stroke-width="3.5" opacity="0.75"/>
    <circle cx="46" cy="208" r="34" fill="none" stroke="#D4B878" stroke-width="0.8" opacity="0.4"/><circle cx="46" cy="208" r="4" fill="#A08050"/>
    <g class="wheel-spokes"><line x1="46" y1="170" x2="46" y2="246" stroke="#C0A060" stroke-width="1.2" opacity="0.4"/><line x1="8" y1="208" x2="84" y2="208" stroke="#C0A060" stroke-width="1.2" opacity="0.4"/><line x1="19" y1="181" x2="73" y2="235" stroke="#C0A060" stroke-width="1.2" opacity="0.4"/><line x1="73" y1="181" x2="19" y2="235" stroke="#C0A060" stroke-width="1.2" opacity="0.4"/></g>
    <ellipse cx="300" cy="308" rx="26" ry="9" fill="#D4956A" stroke="#B07850" stroke-width="1.2"/>
    <ellipse cx="300" cy="306" rx="20" ry="6" fill="#E8C8A8"/>
    <ellipse cx="294" cy="304" rx="3.5" ry="2" fill="#555" transform="rotate(-15,294,304)"/>
    <ellipse cx="303" cy="303" rx="3.5" ry="2" fill="#444" transform="rotate(10,303,303)"/>
    <ellipse cx="308" cy="305" rx="3" ry="1.8" fill="#555" transform="rotate(-5,308,305)"/>`;
}

/* ══════════════════════════════════════════════════════
   ROOM BACKGROUND (for human)
   ══════════════════════════════════════════════════════ */
function roomExtraDefs() {
  return `
    <linearGradient id="roomWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#E8F4FF"/><stop offset="100%" stop-color="#D8ECFA"/></linearGradient>
    <pattern id="wallDots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="12" cy="12" r="1.5" fill="#C8DCF0" opacity="0.45"/></pattern>
    <linearGradient id="roomFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#D4AA6A"/><stop offset="100%" stop-color="#C09050"/></linearGradient>
    <radialGradient id="rug" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#FF7043"/><stop offset="45%" stop-color="#FF8A65"/><stop offset="75%" stop-color="#FFAB91"/><stop offset="100%" stop-color="#FFCCBC"/></radialGradient>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#87CEEB"/><stop offset="100%" stop-color="#B0E0FF"/></linearGradient>`;
}
function roomBG() {
  return `
    <!-- wall -->
    <rect x="0" y="0" width="360" height="295" rx="16" fill="url(#roomWall)"/>
    <rect x="0" y="0" width="360" height="295" rx="16" fill="url(#wallDots)"/>
    <!-- window -->
    <rect x="255" y="28" width="86" height="78" rx="4" fill="url(#sky)" stroke="#B08858" stroke-width="5"/>
    <line x1="298" y1="28" x2="298" y2="106" stroke="#B08858" stroke-width="3.5"/>
    <line x1="255" y1="67" x2="341" y2="67" stroke="#B08858" stroke-width="3.5"/>
    <ellipse cx="276" cy="46" rx="14" ry="6" fill="white" opacity="0.75"/><ellipse cx="283" cy="44" rx="8" ry="5" fill="white" opacity="0.55"/>
    <ellipse cx="320" cy="50" rx="11" ry="5" fill="white" opacity="0.65"/>
    <circle cx="270" cy="84" r="8" fill="#FFD700" opacity="0.35"/>
    <!-- curtains -->
    <path d="M 250 22 Q 256 55 252 80 Q 250 95 256 110" fill="none" stroke="#FFB0C0" stroke-width="9" opacity="0.45" stroke-linecap="round"/>
    <path d="M 346 22 Q 340 55 344 80 Q 346 95 340 110" fill="none" stroke="#FFB0C0" stroke-width="9" opacity="0.45" stroke-linecap="round"/>
    <line x1="245" y1="22" x2="352" y2="22" stroke="#B08858" stroke-width="3.5"/><circle cx="245" cy="22" r="4.5" fill="#C49A6C"/><circle cx="352" cy="22" r="4.5" fill="#C49A6C"/>
    <!-- bookshelf -->
    <rect x="16" y="48" width="78" height="68" rx="3" fill="#C49A6C" stroke="#8B6340" stroke-width="2.5"/>
    <line x1="16" y1="80" x2="94" y2="80" stroke="#8B6340" stroke-width="2"/>
    <rect x="22" y="51" width="9" height="27" rx="1.5" fill="#FF6B6B"/><rect x="32" y="53" width="7" height="25" rx="1.5" fill="#4ECDC4"/>
    <rect x="40" y="50" width="10" height="28" rx="1.5" fill="#FFD93D"/><rect x="51" y="52" width="8" height="26" rx="1.5" fill="#6BCB77"/>
    <rect x="60" y="51" width="9" height="27" rx="1.5" fill="#9B59B6"/><rect x="70" y="53" width="8" height="25" rx="1.5" fill="#3498DB"/>
    <rect x="22" y="83" width="11" height="25" rx="1.5" fill="#E74C3C"/><rect x="34" y="85" width="8" height="23" rx="1.5" fill="#2ECC71"/>
    <rect x="43" y="84" width="9" height="24" rx="1.5" fill="#F39C12"/><rect x="53" y="83" width="7" height="25" rx="1.5" fill="#1ABC9C"/>
    <!-- globe on shelf -->
    <circle cx="80" cy="96" r="8" fill="#6BC5E8" stroke="#5AA8C8" stroke-width="0.8"/>
    <path d="M 72 96 Q 80 90 88 96" fill="none" stroke="#4A9848" stroke-width="1.5" opacity="0.5"/>
    <line x1="80" y1="88" x2="80" y2="104" stroke="#5AA8C8" stroke-width="0.5" opacity="0.3"/>
    <!-- picture frame -->
    <rect x="143" y="26" width="58" height="48" rx="3" fill="white" stroke="#C49A6C" stroke-width="4"/>
    <rect x="150" y="33" width="44" height="34" rx="2" fill="#D4EFDF"/>
    <circle cx="178" cy="42" r="7" fill="#FFD700" opacity="0.75"/>
    <line x1="178" y1="34" x2="178" y2="31" stroke="#FFD700" stroke-width="1.5" opacity="0.5"/><line x1="185" y1="36" x2="187" y2="34" stroke="#FFD700" stroke-width="1.5" opacity="0.5"/><line x1="171" y1="36" x2="169" y2="34" stroke="#FFD700" stroke-width="1.5" opacity="0.5"/>
    <polygon points="156,64 167,48 178,64" fill="#4CAF50"/><polygon points="170,64 180,50 190,64" fill="#66BB6A"/>
    <path d="M 150,64 L 194,64" stroke="#8B6340" stroke-width="0.8" opacity="0.3"/>
    <!-- wall clock -->
    <circle cx="120" cy="40" r="14" fill="white" stroke="#C49A6C" stroke-width="2.5"/>
    <circle cx="120" cy="40" r="1.5" fill="#8B6340"/>
    <line x1="120" y1="40" x2="120" y2="30" stroke="#8B6340" stroke-width="1.8" stroke-linecap="round"/>
    <line x1="120" y1="40" x2="128" y2="43" stroke="#8B6340" stroke-width="1.2" stroke-linecap="round"/>
    <!-- baseboard -->
    <rect x="0" y="290" width="360" height="14" fill="#A07840"/><rect x="0" y="290" width="360" height="4" fill="#C49A6C" opacity="0.55"/>
    <!-- floor -->
    <rect x="0" y="304" width="360" height="96" fill="url(#roomFloor)"/>
    <line x1="0" y1="334" x2="360" y2="334" stroke="#C09050" stroke-width="0.6" opacity="0.3"/>
    <line x1="0" y1="368" x2="360" y2="368" stroke="#C09050" stroke-width="0.6" opacity="0.3"/>
    <line x1="72" y1="304" x2="72" y2="400" stroke="#C09050" stroke-width="0.5" opacity="0.22"/>
    <line x1="144" y1="304" x2="144" y2="400" stroke="#C09050" stroke-width="0.5" opacity="0.22"/>
    <line x1="216" y1="304" x2="216" y2="400" stroke="#C09050" stroke-width="0.5" opacity="0.22"/>
    <line x1="288" y1="304" x2="288" y2="400" stroke="#C09050" stroke-width="0.5" opacity="0.22"/>
    <!-- rug -->
    <ellipse cx="180" cy="354" rx="88" ry="34" fill="url(#rug)" opacity="0.55"/>
    <ellipse cx="180" cy="354" rx="65" ry="22" fill="#FFCCBC" opacity="0.3"/>
    <ellipse cx="180" cy="354" rx="38" ry="12" fill="#FFE0D0" opacity="0.25"/>
    <!-- toy blocks -->
    <rect x="38" y="340" width="14" height="14" rx="2" fill="#FF6B6B" stroke="#E05050" stroke-width="0.8" transform="rotate(-12,45,347)"/>
    <rect x="48" y="335" width="12" height="12" rx="2" fill="#4ECDC4" stroke="#3ABDB4" stroke-width="0.8"/>
    <text x="51.5" y="344" font-size="7.5" fill="white" font-weight="bold" font-family="sans-serif">B</text>
    <rect x="55" y="345" width="10" height="10" rx="2" fill="#FFD93D" stroke="#E8C030" stroke-width="0.8" transform="rotate(8,60,350)"/>
    <!-- teddy bear -->
    <ellipse cx="310" cy="348" rx="13" ry="15" fill="#D4956A" stroke="#B07850" stroke-width="1"/>
    <circle cx="310" cy="335" r="10" fill="#D4956A" stroke="#B07850" stroke-width="1"/>
    <circle cx="302" cy="329" r="4.5" fill="#D4956A" stroke="#B07850" stroke-width="0.8"/><circle cx="318" cy="329" r="4.5" fill="#D4956A" stroke="#B07850" stroke-width="0.8"/>
    <circle cx="302" cy="329" r="2.5" fill="#C08060"/><circle cx="318" cy="329" r="2.5" fill="#C08060"/>
    <circle cx="307" cy="334" r="1.8" fill="#333"/><circle cx="314" cy="334" r="1.8" fill="#333"/>
    <ellipse cx="310" cy="338" rx="2.5" ry="1.8" fill="#444"/>
    <path d="M 306 340 Q 310 343 314 340" fill="none" stroke="#555" stroke-width="0.8"/>
    <!-- toy car -->
    <rect x="278" y="365" width="22" height="10" rx="4" fill="#5B9BD5" stroke="#4080B8" stroke-width="0.8"/>
    <rect x="282" y="360" width="14" height="8" rx="3" fill="#6AAAE0" stroke="#4080B8" stroke-width="0.6"/>
    <circle cx="282" cy="377" r="3.5" fill="#333" stroke="#555" stroke-width="0.5"/><circle cx="296" cy="377" r="3.5" fill="#333" stroke="#555" stroke-width="0.5"/>
    <ellipse cx="282" cy="376" rx="1.5" ry="1.5" fill="#888"/><ellipse cx="296" cy="376" rx="1.5" ry="1.5" fill="#888"/>`;
}

/* ══════════════════════════════════════════════════════
   TAMAGOTCHI-STYLE FACE PARTS
   눈 중심: (155, 192) / (205, 192)
   입 중심: (180, 222)
   볼 중심: (130, 210) / (230, 210)
   ══════════════════════════════════════════════════════ */
function svgEyes(mood) {
  /* happy: ^_^ 아치형 */
  if (mood==="happy") return `<path d="M 140 190 Q 155 174 170 190" fill="none" stroke="#2A1A0E" stroke-width="3.8" stroke-linecap="round"/><path d="M 190 190 Q 205 174 220 190" fill="none" stroke="#2A1A0E" stroke-width="3.8" stroke-linecap="round"/>`;
  /* normal: 큰 동그란 눈 + 하이라이트 */
  if (mood==="normal") return `<g class="eye-blink"><ellipse cx="155" cy="192" rx="15" ry="16" fill="#2A1A0E"/><ellipse cx="150" cy="185" rx="6" ry="6.5" fill="white" opacity="0.92"/><circle cx="161" cy="198" r="3" fill="white" opacity="0.5"/><ellipse cx="205" cy="192" rx="15" ry="16" fill="#2A1A0E"/><ellipse cx="200" cy="185" rx="6" ry="6.5" fill="white" opacity="0.92"/><circle cx="211" cy="198" r="3" fill="white" opacity="0.5"/></g>`;
  /* sad: 반쯤 감긴 눈 + 슬픈 눈썹 */
  if (mood==="sad") return `<ellipse cx="155" cy="195" rx="13" ry="11" fill="#2A1A0E"/><ellipse cx="151" cy="190" rx="4.5" ry="5" fill="white" opacity="0.8"/><circle cx="160" cy="200" r="2.5" fill="white" opacity="0.4"/><path d="M 139 182 Q 150 190 170 185" fill="none" stroke="#2A1A0E" stroke-width="2.5" stroke-linecap="round"/><ellipse cx="205" cy="195" rx="13" ry="11" fill="#2A1A0E"/><ellipse cx="201" cy="190" rx="4.5" ry="5" fill="white" opacity="0.8"/><circle cx="210" cy="200" r="2.5" fill="white" opacity="0.4"/><path d="M 221 182 Q 210 190 190 185" fill="none" stroke="#2A1A0E" stroke-width="2.5" stroke-linecap="round"/>`;
  /* dead: X_X */
  return `<line x1="143" y1="182" x2="167" y2="202" stroke="#2A1A0E" stroke-width="4.5" stroke-linecap="round"/><line x1="167" y1="182" x2="143" y2="202" stroke="#2A1A0E" stroke-width="4.5" stroke-linecap="round"/><line x1="193" y1="182" x2="217" y2="202" stroke="#2A1A0E" stroke-width="4.5" stroke-linecap="round"/><line x1="217" y1="182" x2="193" y2="202" stroke="#2A1A0E" stroke-width="4.5" stroke-linecap="round"/>`;
}
function svgMouth(mood) {
  if (mood==="happy")  return `<path d="M 165 222 Q 180 240 195 222" fill="#FF9999" fill-opacity="0.35" stroke="#2A1A0E" stroke-width="2.2" stroke-linecap="round"/>`;
  if (mood==="normal") return `<path d="M 172 220 Q 180 228 188 220" fill="none" stroke="#2A1A0E" stroke-width="2" stroke-linecap="round"/>`;
  if (mood==="sad")    return `<path d="M 168 230 Q 180 220 192 230" fill="none" stroke="#2A1A0E" stroke-width="2.2" stroke-linecap="round"/>`;
  return `<path d="M 167 228 Q 180 218 193 228" fill="none" stroke="#2A1A0E" stroke-width="2.2" stroke-linecap="round"/>`;
}
function svgExtras(mood) {
  if (mood==="happy") return `<g class="sparkle-item"><polygon points="100,138 102,145 109,145 104,150 106,157 100,153 94,157 96,150 91,145 98,145" fill="#FFD700"/></g><g class="sparkle-item"><polygon points="260,130 261.5,134 265,134 262,137 263.5,141 260,138.5 256.5,141 258,137 255,134 258.5,134" fill="#FFD700"/></g><g class="sparkle-item"><polygon points="268,160 269,163 272,163 270,165 271,168 268,166 265,168 266,165 264,163 267,163" fill="#FFD700"/></g>`;
  if (mood==="sad") return `<g class="tear-item"><ellipse cx="143" cy="212" rx="3.5" ry="7" fill="#87CEEB" opacity="0.55"/></g><g class="tear-item"><ellipse cx="217" cy="210" rx="3.5" ry="7" fill="#87CEEB" opacity="0.55"/></g><g class="tear-item"><ellipse cx="145" cy="225" rx="2.5" ry="4" fill="#87CEEB" opacity="0.3"/></g>`;
  if (mood==="dead") return `<g class="soul-item" opacity="0.4"><path d="M 180 115 Q 177 93 172 81 Q 170 75 175 77 Q 180 73 185 77 Q 190 75 188 81 Q 183 93 180 115" fill="#CCC" stroke="#AAA" stroke-width="0.5"/><circle cx="178" cy="87" r="1.2" fill="#888"/><circle cx="183" cy="85" r="1.2" fill="#888"/><path d="M 176 91 Q 180 94 184 91" fill="none" stroke="#888" stroke-width="0.7"/></g>`;
  return "";
}
function cheeks(mood, p) {
  const o = mood==="happy" ? 0.6 : mood==="normal" ? 0.4 : 0;
  return o ? `<ellipse cx="130" cy="210" rx="14" ry="10" fill="${p.cheek}" opacity="${o}"/><ellipse cx="230" cy="210" rx="14" ry="10" fill="${p.cheek}" opacity="${o}"/>` : "";
}

/* ══════════════════════════════════════════════════════
   HAMSTER BODY (다마고치 블롭)
   특징: 둥근 귀, 통통한 볼, 작은 꼬리
   ══════════════════════════════════════════════════════ */
function hamsterBody(mood, p) {
  return `
    <!-- 꼬리 -->
    <circle cx="252" cy="250" r="9" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8"/>
    <!-- 발 -->
    <ellipse cx="150" cy="298" rx="20" ry="10" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8"/>
    <ellipse cx="210" cy="298" rx="20" ry="10" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8"/>
    <circle cx="142" cy="300" r="2.5" fill="${p.furD}" opacity="0.2"/><circle cx="150" cy="302" r="2.5" fill="${p.furD}" opacity="0.2"/>
    <circle cx="218" cy="302" r="2.5" fill="${p.furD}" opacity="0.2"/><circle cx="226" cy="300" r="2.5" fill="${p.furD}" opacity="0.2"/>
    <!-- 블롭 몸통 -->
    <ellipse cx="180" cy="228" rx="82" ry="78" fill="url(#fur)" stroke="${p.furD}" stroke-width="1.5"/>
    <ellipse cx="168" cy="195" rx="28" ry="18" fill="white" opacity="0.08"/>
    <!-- 배 -->
    <ellipse cx="180" cy="240" rx="56" ry="50" fill="url(#belly)"/>
    <!-- 팔 (미니 스텁) -->
    <ellipse cx="106" cy="236" rx="16" ry="11" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8" transform="rotate(-12,106,236)"/>
    <ellipse cx="254" cy="236" rx="16" ry="11" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8" transform="rotate(12,254,236)"/>
    <!-- 귀 (둥근) -->
    <ellipse cx="133" cy="155" rx="20" ry="22" fill="url(#fur)" stroke="${p.furD}" stroke-width="1" transform="rotate(-8,133,155)"/>
    <ellipse cx="133" cy="155" rx="12" ry="14" fill="${p.earIn}" opacity="0.6" transform="rotate(-8,133,155)"/>
    <ellipse cx="227" cy="155" rx="20" ry="22" fill="url(#fur)" stroke="${p.furD}" stroke-width="1" transform="rotate(8,227,155)"/>
    <ellipse cx="227" cy="155" rx="12" ry="14" fill="${p.earIn}" opacity="0.6" transform="rotate(8,227,155)"/>
    <!-- 얼굴 -->
    ${svgEyes(mood)}${cheeks(mood,p)}
    <!-- 코 -->
    <ellipse cx="180" cy="210" rx="5.5" ry="4.5" fill="url(#nose)"/>
    <ellipse cx="178" cy="208" rx="2" ry="1.3" fill="white" opacity="0.5"/>
    ${svgMouth(mood)}`;
}

/* ══════════════════════════════════════════════════════
   RABBIT BODY (다마고치 블롭)
   특징: 길쭉한 귀, 솜뭉치 꼬리, 앞니
   ══════════════════════════════════════════════════════ */
function rabbitBody(mood, p) {
  const teeth = (mood==="happy"||mood==="normal") ? `<rect x="175" y="228" width="4.5" height="7" rx="1.5" fill="white" stroke="${p.furD}" stroke-width="0.5"/><rect x="180.5" y="228" width="4.5" height="7" rx="1.5" fill="white" stroke="${p.furD}" stroke-width="0.5"/>` : "";
  return `
    <!-- 솜뭉치 꼬리 -->
    <circle cx="252" cy="248" r="14" fill="white" stroke="${p.furD}" stroke-width="0.8"/>
    <circle cx="249" cy="244" r="5" fill="white" opacity="0.5"/><circle cx="256" cy="243" r="3.5" fill="white" opacity="0.3"/>
    <!-- 발 -->
    <ellipse cx="148" cy="300" rx="22" ry="11" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8"/>
    <ellipse cx="212" cy="300" rx="22" ry="11" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8"/>
    <circle cx="138" cy="302" r="2.8" fill="${p.earIn}" opacity="0.3"/><circle cx="146" cy="304" r="2.8" fill="${p.earIn}" opacity="0.3"/>
    <circle cx="222" cy="304" r="2.8" fill="${p.earIn}" opacity="0.3"/><circle cx="230" cy="302" r="2.8" fill="${p.earIn}" opacity="0.3"/>
    <!-- 블롭 몸통 -->
    <ellipse cx="180" cy="232" rx="78" ry="74" fill="url(#fur)" stroke="${p.furD}" stroke-width="1.5"/>
    <ellipse cx="168" cy="198" rx="26" ry="16" fill="white" opacity="0.08"/>
    <!-- 배 -->
    <ellipse cx="180" cy="244" rx="52" ry="46" fill="url(#belly)"/>
    <!-- 팔 (미니 스텁) -->
    <ellipse cx="110" cy="240" rx="15" ry="10" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8" transform="rotate(-10,110,240)"/>
    <ellipse cx="250" cy="240" rx="15" ry="10" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8" transform="rotate(10,250,240)"/>
    <!-- 귀 (길쭉!) -->
    <ellipse cx="150" cy="98" rx="16" ry="55" fill="url(#fur)" stroke="${p.furD}" stroke-width="1" transform="rotate(-6,150,98)"/>
    <ellipse cx="150" cy="98" rx="9" ry="44" fill="${p.earIn}" opacity="0.5" transform="rotate(-6,150,98)"/>
    <ellipse cx="210" cy="98" rx="16" ry="55" fill="url(#fur)" stroke="${p.furD}" stroke-width="1" transform="rotate(6,210,98)"/>
    <ellipse cx="210" cy="98" rx="9" ry="44" fill="${p.earIn}" opacity="0.5" transform="rotate(6,210,98)"/>
    <!-- 얼굴 -->
    ${svgEyes(mood)}${cheeks(mood,p)}
    <!-- Y자 코 -->
    <path d="M 174 209 Q 180 217 186 209 Q 180 206 174 209Z" fill="url(#nose)"/>
    <circle cx="178" cy="210" r="1.5" fill="white" opacity="0.5"/>
    ${svgMouth(mood)}${teeth}`;
}

/* ══════════════════════════════════════════════════════
   CAT BODY (다마고치 블롭)
   특징: 삼각 귀, S자 꼬리, 수염 점
   ══════════════════════════════════════════════════════ */
function catBody(mood, p) {
  return `
    <!-- S자 꼬리 -->
    <path d="M 248 258 Q 275 235 280 205 Q 284 182 272 170" fill="none" stroke="url(#fur)" stroke-width="14" stroke-linecap="round"/>
    <path d="M 248 258 Q 275 235 280 205 Q 284 182 272 170" fill="none" stroke="${p.furD}" stroke-width="14.6" stroke-linecap="round" opacity="0.1"/>
    <circle cx="272" cy="172" r="7" fill="${p.furM}"/>
    <!-- 발 -->
    <ellipse cx="150" cy="298" rx="18" ry="10" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8"/>
    <ellipse cx="210" cy="298" rx="18" ry="10" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8"/>
    <circle cx="147" cy="300" r="2.5" fill="${p.earIn}" opacity="0.3"/>
    <circle cx="207" cy="300" r="2.5" fill="${p.earIn}" opacity="0.3"/>
    <!-- 블롭 몸통 -->
    <ellipse cx="180" cy="230" rx="78" ry="75" fill="url(#fur)" stroke="${p.furD}" stroke-width="1.5"/>
    <ellipse cx="168" cy="196" rx="26" ry="16" fill="white" opacity="0.08"/>
    <!-- 배 -->
    <ellipse cx="180" cy="242" rx="52" ry="46" fill="url(#belly)"/>
    <!-- 팔 (미니 발) -->
    <ellipse cx="110" cy="240" rx="15" ry="10" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8" transform="rotate(-15,110,240)"/>
    <circle cx="100" cy="242" r="3" fill="${p.earIn}" opacity="0.3"/>
    <ellipse cx="250" cy="240" rx="15" ry="10" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8" transform="rotate(15,250,240)"/>
    <circle cx="260" cy="242" r="3" fill="${p.earIn}" opacity="0.3"/>
    <!-- 삼각 귀 -->
    <polygon points="130,158 113,116 152,132" fill="url(#fur)" stroke="${p.furD}" stroke-width="1"/>
    <polygon points="132,155 120,124 148,136" fill="${p.earIn}" opacity="0.5"/>
    <polygon points="230,158 247,116 208,132" fill="url(#fur)" stroke="${p.furD}" stroke-width="1"/>
    <polygon points="228,155 240,124 212,136" fill="${p.earIn}" opacity="0.5"/>
    <!-- 얼굴 -->
    ${svgEyes(mood)}${cheeks(mood,p)}
    <!-- 삼각 코 -->
    <path d="M 176 209 L 180 215 L 184 209 Z" fill="url(#nose)"/>
    <circle cx="178" cy="210" r="1.2" fill="white" opacity="0.4"/>
    <!-- 수염 점 -->
    <circle cx="144" cy="212" r="1.5" fill="${p.furD}" opacity="0.3"/>
    <circle cx="140" cy="218" r="1.5" fill="${p.furD}" opacity="0.25"/>
    <circle cx="148" cy="222" r="1.5" fill="${p.furD}" opacity="0.2"/>
    <circle cx="216" cy="212" r="1.5" fill="${p.furD}" opacity="0.3"/>
    <circle cx="220" cy="218" r="1.5" fill="${p.furD}" opacity="0.25"/>
    <circle cx="212" cy="222" r="1.5" fill="${p.furD}" opacity="0.2"/>
    ${svgMouth(mood)}`;
}

/* ══════════════════════════════════════════════════════
   DOG BODY (다마고치 블롭)
   특징: 늘어진 귀, 목걸이+태그, 꼬리 흔들기
   ══════════════════════════════════════════════════════ */
function dogBody(mood, p) {
  const wagClass = (mood==="happy") ? "wag" : "";
  const tongue = (mood==="happy") ? `<ellipse cx="187" cy="235" rx="5.5" ry="9" fill="#FF8888" stroke="#EE6666" stroke-width="0.5"/>` : "";
  return `
    <!-- 꼬리 -->
    <g class="dog-tail ${wagClass}"><path d="M 250 248 Q 268 225 270 200 Q 272 185 264 178" fill="none" stroke="url(#fur)" stroke-width="13" stroke-linecap="round"/><path d="M 250 248 Q 268 225 270 200 Q 272 185 264 178" fill="none" stroke="${p.furD}" stroke-width="13.6" stroke-linecap="round" opacity="0.1"/></g>
    <!-- 발 -->
    <ellipse cx="150" cy="300" rx="20" ry="11" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8"/>
    <ellipse cx="210" cy="300" rx="20" ry="11" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8"/>
    <circle cx="142" cy="302" r="2.8" fill="${p.furD}" opacity="0.2"/><circle cx="150" cy="304" r="2.8" fill="${p.furD}" opacity="0.2"/>
    <circle cx="218" cy="304" r="2.8" fill="${p.furD}" opacity="0.2"/><circle cx="226" cy="302" r="2.8" fill="${p.furD}" opacity="0.2"/>
    <!-- 블롭 몸통 -->
    <ellipse cx="180" cy="228" rx="80" ry="78" fill="url(#fur)" stroke="${p.furD}" stroke-width="1.5"/>
    <ellipse cx="168" cy="195" rx="28" ry="18" fill="white" opacity="0.08"/>
    <!-- 배 -->
    <ellipse cx="180" cy="240" rx="54" ry="48" fill="url(#belly)"/>
    <!-- 목걸이 + 태그 -->
    <ellipse cx="180" cy="168" rx="52" ry="8" fill="#DD4444" stroke="#BB2222" stroke-width="1"/>
    <circle cx="180" cy="176" r="5.5" fill="#FFD700" stroke="#DAA520" stroke-width="0.8"/>
    <!-- 팔 (미니 스텁) -->
    <ellipse cx="108" cy="238" rx="16" ry="11" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8" transform="rotate(-15,108,238)"/>
    <ellipse cx="252" cy="238" rx="16" ry="11" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8" transform="rotate(15,252,238)"/>
    <!-- 늘어진 귀 -->
    <ellipse cx="118" cy="188" rx="22" ry="34" fill="url(#fur)" stroke="${p.furD}" stroke-width="1" transform="rotate(15,118,188)"/>
    <ellipse cx="118" cy="190" rx="14" ry="26" fill="${p.earIn}" opacity="0.35" transform="rotate(15,118,190)"/>
    <ellipse cx="242" cy="188" rx="22" ry="34" fill="url(#fur)" stroke="${p.furD}" stroke-width="1" transform="rotate(-15,242,188)"/>
    <ellipse cx="242" cy="190" rx="14" ry="26" fill="${p.earIn}" opacity="0.35" transform="rotate(-15,242,190)"/>
    <!-- 얼굴 -->
    ${svgEyes(mood)}${cheeks(mood,p)}
    <!-- 코 -->
    <ellipse cx="180" cy="208" rx="8" ry="6" fill="#333"/>
    <ellipse cx="178" cy="206" rx="2.8" ry="2" fill="white" opacity="0.35"/>
    <!-- 코 주변 점 -->
    <circle cx="171" cy="215" r="1.5" fill="${p.furD}" opacity="0.25"/>
    <circle cx="189" cy="215" r="1.5" fill="${p.furD}" opacity="0.25"/>
    <circle cx="169" cy="220" r="1.5" fill="${p.furD}" opacity="0.2"/>
    <circle cx="191" cy="220" r="1.5" fill="${p.furD}" opacity="0.2"/>
    ${tongue}
    ${svgMouth(mood)}`;
}

/* ══════════════════════════════════════════════════════
   HUMAN EYES (치비 스타일 - 큰 눈 + 눈썹)
   ══════════════════════════════════════════════════════ */
function humanEyes(mood, p) {
  const browC = p.hair || "#5A3825";
  if (mood==="happy") return `
    <path d="M 140 190 Q 155 174 170 190" fill="none" stroke="#2A1A0E" stroke-width="3" stroke-linecap="round"/>
    <path d="M 190 190 Q 205 174 220 190" fill="none" stroke="#2A1A0E" stroke-width="3" stroke-linecap="round"/>
    <path d="M 138 178 Q 155 170 172 178" fill="none" stroke="${browC}" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M 188 178 Q 205 170 222 178" fill="none" stroke="${browC}" stroke-width="2.5" stroke-linecap="round"/>`;
  if (mood==="normal") return `
    <g class="eye-blink">
      <ellipse cx="155" cy="192" rx="16" ry="17" fill="white" stroke="#C8B8A8" stroke-width="1"/>
      <ellipse cx="155" cy="193" rx="10" ry="11" fill="#6B4226"/>
      <ellipse cx="155" cy="193" rx="6" ry="7" fill="#2A1A0E"/>
      <ellipse cx="151" cy="187" rx="4" ry="5" fill="white" opacity="0.9"/>
      <circle cx="160" cy="198" r="2.5" fill="white" opacity="0.5"/>
      <ellipse cx="205" cy="192" rx="16" ry="17" fill="white" stroke="#C8B8A8" stroke-width="1"/>
      <ellipse cx="205" cy="193" rx="10" ry="11" fill="#6B4226"/>
      <ellipse cx="205" cy="193" rx="6" ry="7" fill="#2A1A0E"/>
      <ellipse cx="201" cy="187" rx="4" ry="5" fill="white" opacity="0.9"/>
      <circle cx="210" cy="198" r="2.5" fill="white" opacity="0.5"/>
    </g>
    <path d="M 138 178 Q 155 172 172 178" fill="none" stroke="${browC}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M 188 178 Q 205 172 222 178" fill="none" stroke="${browC}" stroke-width="2.2" stroke-linecap="round"/>`;
  if (mood==="sad") return `
    <ellipse cx="155" cy="195" rx="14" ry="14" fill="white" stroke="#C8B8A8" stroke-width="1"/>
    <ellipse cx="155" cy="197" rx="9" ry="10" fill="#6B4226"/>
    <ellipse cx="155" cy="197" rx="5.5" ry="6.5" fill="#2A1A0E"/>
    <ellipse cx="152" cy="192" rx="3.5" ry="4" fill="white" opacity="0.8"/>
    <ellipse cx="205" cy="195" rx="14" ry="14" fill="white" stroke="#C8B8A8" stroke-width="1"/>
    <ellipse cx="205" cy="197" rx="9" ry="10" fill="#6B4226"/>
    <ellipse cx="205" cy="197" rx="5.5" ry="6.5" fill="#2A1A0E"/>
    <ellipse cx="202" cy="192" rx="3.5" ry="4" fill="white" opacity="0.8"/>
    <path d="M 140 184 Q 152 193 170 188" fill="none" stroke="${browC}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M 220 184 Q 208 193 190 188" fill="none" stroke="${browC}" stroke-width="2.2" stroke-linecap="round"/>`;
  return `
    <line x1="143" y1="182" x2="167" y2="202" stroke="#2A1A0E" stroke-width="4" stroke-linecap="round"/>
    <line x1="167" y1="182" x2="143" y2="202" stroke="#2A1A0E" stroke-width="4" stroke-linecap="round"/>
    <line x1="193" y1="182" x2="217" y2="202" stroke="#2A1A0E" stroke-width="4" stroke-linecap="round"/>
    <line x1="217" y1="182" x2="193" y2="202" stroke="#2A1A0E" stroke-width="4" stroke-linecap="round"/>`;
}

/* ══════════════════════════════════════════════════════
   HUMAN BOY BODY (치비 스타일 - 큰 머리 + 작은 몸)
   ══════════════════════════════════════════════════════ */
function humanBody(mood, p) {
  const hairC = p.hair || "#5A3825";
  const hairH = mood==="dead" ? "#9A8A70" : "#7A5535";
  const shirtC = p.shirt || "#5B9BD5";
  const shortsC = p.shorts || "#4A6FA5";
  const skinL = p.furL, skinM = p.furM, skinD = p.furD;
  const armLA = mood==="happy" ? -30 : mood==="sad" ? 10 : 0;
  const armRA = mood==="happy" ? 30 : mood==="sad" ? -10 : 0;
  const capTilt = mood==="happy" ? "rotate(-10,180,128)" : mood==="sad" ? "rotate(6,180,128)" : "";
  /* 인간 전용 볼 (머리 타원 cx=180 cy=170 rx=56 ry=58 안쪽) */
  const co = mood==="happy" ? 0.6 : mood==="normal" ? 0.4 : 0;
  const hCheeks = co ? `<ellipse cx="140" cy="200" rx="11" ry="8" fill="${p.cheek}" opacity="${co}"/><ellipse cx="220" cy="200" rx="11" ry="8" fill="${p.cheek}" opacity="${co}"/>` : "";
  /* 인간 전용 입 (Y 최대 222 이내) */
  const hMouth = mood==="happy" ? `<path d="M 168 212 Q 180 224 192 212" fill="#FF9999" fill-opacity="0.35" stroke="#2A1A0E" stroke-width="2.2" stroke-linecap="round"/>`
    : mood==="normal" ? `<path d="M 173 210 Q 180 217 187 210" fill="none" stroke="#2A1A0E" stroke-width="2" stroke-linecap="round"/>`
    : mood==="sad" ? `<path d="M 170 220 Q 180 212 190 220" fill="none" stroke="#2A1A0E" stroke-width="2.2" stroke-linecap="round"/>`
    : `<path d="M 170 218 Q 180 210 190 218" fill="none" stroke="#2A1A0E" stroke-width="2.2" stroke-linecap="round"/>`;

  return `
    <!-- === 다리 === -->
    <ellipse cx="165" cy="302" rx="9" ry="18" fill="${skinL}" stroke="${skinD}" stroke-width="0.8"/>
    <ellipse cx="195" cy="302" rx="9" ry="18" fill="${skinL}" stroke="${skinD}" stroke-width="0.8"/>
    <ellipse cx="165" cy="305" rx="5" ry="3" fill="${p.cheek}" opacity="0.15"/>
    <ellipse cx="195" cy="305" rx="5" ry="3" fill="${p.cheek}" opacity="0.15"/>
    <!-- 반창고 -->
    <rect x="190" y="300" width="10" height="6" rx="2" fill="#FADADD" stroke="#EEB8B8" stroke-width="0.5" transform="rotate(-8,195,303)"/>

    <!-- === 신발 === -->
    <path d="M 153 316 Q 153 310 160 310 L 172 310 Q 178 310 178 316 Q 178 324 165 324 Q 153 324 153 316Z" fill="#E85050" stroke="#C03030" stroke-width="1"/>
    <path d="M 183 316 Q 183 310 190 310 L 202 310 Q 208 310 208 316 Q 208 324 195 324 Q 183 324 183 316Z" fill="#E85050" stroke="#C03030" stroke-width="1"/>
    <ellipse cx="164" cy="314" rx="4" ry="2" fill="white" opacity="0.2"/>
    <ellipse cx="194" cy="314" rx="4" ry="2" fill="white" opacity="0.2"/>
    <path d="M 163 313 L 168 313" stroke="white" stroke-width="0.8" stroke-linecap="round" opacity="0.5"/>
    <path d="M 193 313 L 198 313" stroke="white" stroke-width="0.8" stroke-linecap="round" opacity="0.5"/>

    <!-- === 반바지 === -->
    <ellipse cx="180" cy="280" rx="28" ry="12" fill="${shortsC}"/>
    <ellipse cx="168" cy="288" rx="13" ry="8" fill="${shortsC}"/>
    <ellipse cx="192" cy="288" rx="13" ry="8" fill="${shortsC}"/>
    <ellipse cx="180" cy="272" rx="26" ry="4" fill="${shortsC}" stroke="${skinD}" stroke-width="0.3" opacity="0.7"/>

    <!-- === 티셔츠 === -->
    <ellipse cx="180" cy="254" rx="30" ry="26" fill="${shirtC}"/>
    <ellipse cx="173" cy="244" rx="12" ry="8" fill="white" opacity="0.08"/>
    <path d="M 168 234 Q 174 240 180 240 Q 186 240 192 234" fill="${skinL}" stroke="${skinD}" stroke-width="0.5" opacity="0.4"/>
    <!-- 별 -->
    <polygon points="180,244 182,251 189,251 184,255 186,262 180,258 174,262 176,255 171,251 178,251" fill="#FFD700" opacity="0.6"/>
    <polygon points="180,246 182,250 187,250 183,253 185,259 180,256 175,259 177,253 173,250 178,250" fill="#FFEB80" opacity="0.3"/>

    <!-- === 팔 === -->
    <g transform="rotate(${armLA},155,250)">
      <ellipse cx="145" cy="250" rx="12" ry="7" fill="${shirtC}"/>
      <ellipse cx="130" cy="250" rx="13" ry="6.5" fill="${skinL}" stroke="${skinD}" stroke-width="0.7"/>
      <circle cx="118" cy="250" r="7" fill="${skinL}" stroke="${skinD}" stroke-width="0.5"/>
    </g>
    <g transform="rotate(${armRA},205,250)">
      <ellipse cx="215" cy="250" rx="12" ry="7" fill="${shirtC}"/>
      <ellipse cx="230" cy="250" rx="13" ry="6.5" fill="${skinL}" stroke="${skinD}" stroke-width="0.7"/>
      <circle cx="242" cy="250" r="7" fill="${skinL}" stroke="${skinD}" stroke-width="0.5"/>
    </g>

    <!-- === 목 === -->
    <ellipse cx="180" cy="228" rx="8" ry="6" fill="${skinL}" stroke="${skinD}" stroke-width="0.3"/>

    <!-- === 머리 (BIG 치비) === -->
    <ellipse cx="180" cy="170" rx="56" ry="58" fill="${skinL}" stroke="${skinD}" stroke-width="1"/>
    <ellipse cx="166" cy="150" rx="16" ry="10" fill="white" opacity="0.06"/>

    <!-- === 귀 === -->
    <ellipse cx="125" cy="175" rx="8" ry="10" fill="${skinL}" stroke="${skinD}" stroke-width="0.8"/>
    <ellipse cx="125" cy="175" rx="4.5" ry="6" fill="${skinM}" opacity="0.25"/>
    <ellipse cx="235" cy="175" rx="8" ry="10" fill="${skinL}" stroke="${skinD}" stroke-width="0.8"/>
    <ellipse cx="235" cy="175" rx="4.5" ry="6" fill="${skinM}" opacity="0.25"/>

    <!-- === 머리카락 === -->
    <ellipse cx="180" cy="128" rx="58" ry="44" fill="${hairC}"/>
    <path d="M 122 140 Q 122 162 128 180 Q 130 186 134 180 Q 128 162 130 142Z" fill="${hairC}"/>
    <path d="M 238 140 Q 238 162 232 180 Q 230 186 226 180 Q 232 162 230 142Z" fill="${hairC}"/>
    <ellipse cx="165" cy="108" rx="12" ry="5" fill="${hairH}" opacity="0.2"/>
    <ellipse cx="195" cy="112" rx="9" ry="3.5" fill="${hairH}" opacity="0.15"/>
    <path d="M 132 140 Q 138 154 150 148 Q 158 142 168 152 Q 176 142 184 150 Q 192 140 200 150 Q 208 140 216 148 Q 224 142 230 137" fill="${hairC}"/>
    <path d="M 178 88 Q 172 72 180 68 Q 188 72 184 88" fill="${hairC}"/>

    <!-- === 모자 === -->
    <g transform="${capTilt}">
      <path d="M 128 125 Q 132 86 180 80 Q 228 86 232 125" fill="#E85050" stroke="#C03030" stroke-width="1"/>
      <ellipse cx="180" cy="125" rx="54" ry="9" fill="#E85050" stroke="#C03030" stroke-width="0.8"/>
      <circle cx="180" cy="80" r="3.5" fill="#C03030"/>
      <path d="M 232 125 Q 258 128 260 120 Q 262 110 246 112" fill="#E85050" stroke="#C03030" stroke-width="0.8"/>
      <path d="M 236 125 Q 251 127 255 122" fill="none" stroke="#FF7070" stroke-width="1" opacity="0.3"/>
      <rect x="162" y="98" width="36" height="14" rx="4.5" fill="white" opacity="0.15"/>
      <text x="170" y="109" font-size="8" fill="white" opacity="0.5" font-weight="bold" font-family="Arial,sans-serif">COOL</text>
    </g>

    <!-- === 얼굴 === -->
    ${humanEyes(mood, p)}
    ${hCheeks}
    <!-- 주근깨 -->
    <circle cx="145" cy="203" r="1.2" fill="${skinD}" opacity="0.16"/>
    <circle cx="150" cy="206" r="1" fill="${skinD}" opacity="0.13"/>
    <circle cx="142" cy="208" r="1" fill="${skinD}" opacity="0.13"/>
    <circle cx="215" cy="203" r="1.2" fill="${skinD}" opacity="0.16"/>
    <circle cx="210" cy="206" r="1" fill="${skinD}" opacity="0.13"/>
    <circle cx="218" cy="208" r="1" fill="${skinD}" opacity="0.13"/>
    <!-- 코 -->
    <ellipse cx="180" cy="206" rx="3.5" ry="2.8" fill="${skinD}" opacity="0.2"/>
    <ellipse cx="179" cy="205" rx="1.2" ry="0.8" fill="white" opacity="0.2"/>
    ${hMouth}`;
}

/* ══════════════════════════════════════════════════════
   MAIN SVG DISPATCHER
   ══════════════════════════════════════════════════════ */
const BODY_FN = { hamster: hamsterBody, rabbit: rabbitBody, cat: catBody, dog: dogBody, human: humanBody };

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
  const bodyFn = BODY_FN[animal] || hamsterBody;
  const isHuman = (animal === "human");
  const hasAge = (age != null);
  const stage = hasAge ? getGrowthStage(age) : "adult";
  const gs = getGrowthThresholds()[stage];
  const sc = gs.scale;
  /* 중심점 기준 스케일링 (180, 220 = 대략 캐릭터 중심) */
  const tx = 180 * (1 - sc);
  const ty = 220 * (1 - sc);
  const scaleTransform = sc < 1 ? `transform="translate(${tx},${ty}) scale(${sc})"` : "";
  return `<svg viewBox="0 0 360 400" xmlns="http://www.w3.org/2000/svg">
    ${svgDefs(p)}${isHuman ? roomExtraDefs() : ""}${isHuman ? roomBG() : cageBG()}
    <g ${scaleTransform}><g class="hamster-main mood-${mood}" filter="url(#shadow)">${bodyFn(mood, p)}</g></g>
    ${svgExtras(mood)}
    ${(age != null && mood !== "dead") ? growthBadge(stage) : ""}
  </svg>`;
}
