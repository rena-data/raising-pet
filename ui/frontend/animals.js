/* animals.js - 동물 SVG 렌더링 */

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

function svgEyes(mood) {
  if (mood==="happy") return `<path d="M 148 155 Q 157 142 166 155" fill="none" stroke="#2A1A0E" stroke-width="3.5" stroke-linecap="round"/><path d="M 194 155 Q 203 142 212 155" fill="none" stroke="#2A1A0E" stroke-width="3.5" stroke-linecap="round"/>`;
  if (mood==="normal") return `<g class="eye-blink"><ellipse cx="157" cy="155" rx="12" ry="13" fill="url(#eyeShine)"/><ellipse cx="157" cy="155" rx="10.5" ry="11.5" fill="#2A1A0E"/><ellipse cx="153" cy="149" rx="4.5" ry="5" fill="white" opacity="0.9"/><circle cx="161" cy="160" r="2.5" fill="white" opacity="0.6"/><ellipse cx="203" cy="155" rx="12" ry="13" fill="url(#eyeShine)"/><ellipse cx="203" cy="155" rx="10.5" ry="11.5" fill="#2A1A0E"/><ellipse cx="199" cy="149" rx="4.5" ry="5" fill="white" opacity="0.9"/><circle cx="207" cy="160" r="2.5" fill="white" opacity="0.6"/></g>`;
  if (mood==="sad") return `<ellipse cx="157" cy="158" rx="11" ry="10" fill="#2A1A0E"/><ellipse cx="154" cy="154" rx="3.5" ry="4" fill="white" opacity="0.8"/><circle cx="160" cy="161" r="2" fill="white" opacity="0.4"/><path d="M 143 142 Q 152 148 168 144" fill="none" stroke="#2A1A0E" stroke-width="2.5" stroke-linecap="round"/><ellipse cx="203" cy="158" rx="11" ry="10" fill="#2A1A0E"/><ellipse cx="200" cy="154" rx="3.5" ry="4" fill="white" opacity="0.8"/><circle cx="206" cy="161" r="2" fill="white" opacity="0.4"/><path d="M 217 142 Q 208 148 192 144" fill="none" stroke="#2A1A0E" stroke-width="2.5" stroke-linecap="round"/>`;
  return `<line x1="148" y1="147" x2="166" y2="165" stroke="#2A1A0E" stroke-width="4" stroke-linecap="round"/><line x1="166" y1="147" x2="148" y2="165" stroke="#2A1A0E" stroke-width="4" stroke-linecap="round"/><line x1="194" y1="147" x2="212" y2="165" stroke="#2A1A0E" stroke-width="4" stroke-linecap="round"/><line x1="212" y1="147" x2="194" y2="165" stroke="#2A1A0E" stroke-width="4" stroke-linecap="round"/>`;
}
function svgMouth(mood) {
  if (mood==="happy")  return `<path d="M 168 188 Q 180 202 192 188" fill="#FF9999" fill-opacity="0.3" stroke="#2A1A0E" stroke-width="2" stroke-linecap="round"/>`;
  if (mood==="normal") return `<path d="M 173 186 Q 180 193 187 186" fill="none" stroke="#2A1A0E" stroke-width="1.8" stroke-linecap="round"/>`;
  if (mood==="sad")    return `<path d="M 168 195 Q 180 184 192 195" fill="none" stroke="#2A1A0E" stroke-width="2.2" stroke-linecap="round"/>`;
  return `<path d="M 168 193 Q 180 183 192 193" fill="none" stroke="#2A1A0E" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="184" cy="197" rx="4.5" ry="6" fill="#FF9999" stroke="#CC7777" stroke-width="0.6"/>`;
}
function svgExtras(mood) {
  if (mood==="happy") return `<g class="sparkle-item"><polygon points="105,95 107,102 114,102 109,107 111,114 105,110 99,114 101,107 96,102 103,102" fill="#FFD700"/></g><g class="sparkle-item"><polygon points="258,88 259.5,92 263,92 260,95 261.5,99 258,96.5 254.5,99 256,95 253,92 256.5,92" fill="#FFD700"/></g><g class="sparkle-item"><polygon points="270,120 271,123 274,123 272,125 273,128 270,126 267,128 268,125 266,123 269,123" fill="#FFD700"/></g>`;
  if (mood==="sad") return `<g class="tear-item"><ellipse cx="147" cy="172" rx="3" ry="6" fill="#87CEEB" opacity="0.55"/></g><g class="tear-item"><ellipse cx="213" cy="170" rx="3" ry="6" fill="#87CEEB" opacity="0.55"/></g><g class="tear-item"><ellipse cx="149" cy="182" rx="2" ry="3.5" fill="#87CEEB" opacity="0.3"/></g>`;
  if (mood==="dead") return `<g class="soul-item" opacity="0.4"><path d="M 180 82 Q 177 60 172 48 Q 170 42 175 44 Q 180 40 185 44 Q 190 42 188 48 Q 183 60 180 82" fill="#CCC" stroke="#AAA" stroke-width="0.5"/><circle cx="178" cy="54" r="1.2" fill="#888"/><circle cx="183" cy="52" r="1.2" fill="#888"/><path d="M 176 58 Q 180 61 184 58" fill="none" stroke="#888" stroke-width="0.7"/></g>`;
  return "";
}
function cheeks(mood, p) {
  const o = mood==="happy" ? 0.55 : mood==="normal" ? 0.35 : 0;
  return o ? `<ellipse cx="137" cy="175" rx="12" ry="8" fill="${p.cheek}" opacity="${o}"/><ellipse cx="223" cy="175" rx="12" ry="8" fill="${p.cheek}" opacity="${o}"/>` : "";
}

/* ══════════════════════════════════════════════════════
   HAMSTER BODY
   ══════════════════════════════════════════════════════ */
function hamsterBody(mood, p) {
  return `
    <circle cx="248" cy="290" r="10" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8"/>
    <ellipse cx="148" cy="318" rx="18" ry="10" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8"/><ellipse cx="212" cy="318" rx="18" ry="10" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8"/>
    <circle cx="138" cy="320" r="2" fill="${p.furD}" opacity="0.3"/><circle cx="145" cy="322" r="2" fill="${p.furD}" opacity="0.3"/><circle cx="219" cy="322" r="2" fill="${p.furD}" opacity="0.3"/><circle cx="226" cy="320" r="2" fill="${p.furD}" opacity="0.3"/>
    <ellipse cx="180" cy="275" rx="70" ry="58" fill="url(#fur)" stroke="${p.furD}" stroke-width="1.2"/><ellipse cx="163" cy="255" rx="25" ry="18" fill="white" opacity="0.1"/>
    <ellipse cx="180" cy="285" rx="48" ry="40" fill="url(#belly)"/><path d="M 180 255 Q 180 290 180 315" fill="none" stroke="${p.furD}" stroke-width="0.8" opacity="0.15"/>
    <ellipse cx="125" cy="270" rx="12" ry="16" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8" transform="rotate(20,125,270)"/>
    <ellipse cx="235" cy="270" rx="12" ry="16" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8" transform="rotate(-20,235,270)"/>
    <ellipse cx="138" cy="115" rx="20" ry="24" fill="url(#fur)" stroke="${p.furD}" stroke-width="1" transform="rotate(-10,138,115)"/><ellipse cx="138" cy="115" rx="12" ry="16" fill="${p.earIn}" opacity="0.6" transform="rotate(-10,138,115)"/>
    <ellipse cx="222" cy="115" rx="20" ry="24" fill="url(#fur)" stroke="${p.furD}" stroke-width="1" transform="rotate(10,222,115)"/><ellipse cx="222" cy="115" rx="12" ry="16" fill="${p.earIn}" opacity="0.6" transform="rotate(10,222,115)"/>
    <ellipse cx="180" cy="155" rx="65" ry="60" fill="url(#fur)" stroke="${p.furD}" stroke-width="1.2"/><ellipse cx="162" cy="128" rx="30" ry="22" fill="white" opacity="0.18"/>
    <ellipse cx="180" cy="172" rx="50" ry="38" fill="${p.belly}" opacity="0.6"/>
    <path d="M 135 155 Q 130 175 140 190" fill="none" stroke="${p.furD}" stroke-width="0.8" opacity="0.2"/><path d="M 225 155 Q 230 175 220 190" fill="none" stroke="${p.furD}" stroke-width="0.8" opacity="0.2"/>
    <path d="M 165 118 Q 180 132 195 118" fill="none" stroke="${p.furD}" stroke-width="2" stroke-linecap="round" opacity="0.3"/>
    ${svgEyes(mood)}${cheeks(mood,p)}
    <ellipse cx="180" cy="175" rx="5" ry="4" fill="url(#nose)"/><ellipse cx="178" cy="173" rx="1.8" ry="1.2" fill="white" opacity="0.5"/>
    <line x1="138" y1="170" x2="160" y2="175" stroke="${p.furD}" stroke-width="0.8" opacity="0.4" stroke-linecap="round"/><line x1="135" y1="178" x2="160" y2="178" stroke="${p.furD}" stroke-width="0.8" opacity="0.4" stroke-linecap="round"/><line x1="138" y1="186" x2="160" y2="181" stroke="${p.furD}" stroke-width="0.8" opacity="0.4" stroke-linecap="round"/>
    <line x1="200" y1="175" x2="222" y2="170" stroke="${p.furD}" stroke-width="0.8" opacity="0.4" stroke-linecap="round"/><line x1="200" y1="178" x2="225" y2="178" stroke="${p.furD}" stroke-width="0.8" opacity="0.4" stroke-linecap="round"/><line x1="200" y1="181" x2="222" y2="186" stroke="${p.furD}" stroke-width="0.8" opacity="0.4" stroke-linecap="round"/>
    ${svgMouth(mood)}`;
}

/* ══════════════════════════════════════════════════════
   RABBIT BODY
   ══════════════════════════════════════════════════════ */
function rabbitBody(mood, p) {
  const teeth = (mood==="happy"||mood==="normal") ? `<rect x="176" y="193" width="4" height="6" rx="1.5" fill="white" stroke="${p.furD}" stroke-width="0.5"/><rect x="181" y="193" width="4" height="6" rx="1.5" fill="white" stroke="${p.furD}" stroke-width="0.5"/>` : "";
  return `
    <circle cx="242" cy="282" r="15" fill="white" stroke="${p.furD}" stroke-width="0.8"/><circle cx="240" cy="279" r="5" fill="white" opacity="0.5"/><circle cx="245" cy="278" r="3" fill="white" opacity="0.3"/>
    <ellipse cx="145" cy="318" rx="22" ry="10" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8"/><ellipse cx="215" cy="318" rx="22" ry="10" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8"/>
    <circle cx="133" cy="320" r="2.5" fill="${p.earIn}" opacity="0.35"/><circle cx="140" cy="322" r="2.5" fill="${p.earIn}" opacity="0.35"/><circle cx="222" cy="322" r="2.5" fill="${p.earIn}" opacity="0.35"/><circle cx="229" cy="320" r="2.5" fill="${p.earIn}" opacity="0.35"/>
    <ellipse cx="180" cy="275" rx="65" ry="55" fill="url(#fur)" stroke="${p.furD}" stroke-width="1.2"/><ellipse cx="180" cy="283" rx="45" ry="38" fill="url(#belly)"/>
    <ellipse cx="128" cy="268" rx="12" ry="15" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8" transform="rotate(15,128,268)"/><ellipse cx="232" cy="268" rx="12" ry="15" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8" transform="rotate(-15,232,268)"/>
    <ellipse cx="152" cy="78" rx="16" ry="50" fill="url(#fur)" stroke="${p.furD}" stroke-width="1" transform="rotate(-8,152,78)"/><ellipse cx="152" cy="78" rx="9" ry="40" fill="${p.earIn}" opacity="0.5" transform="rotate(-8,152,78)"/>
    <ellipse cx="208" cy="78" rx="16" ry="50" fill="url(#fur)" stroke="${p.furD}" stroke-width="1" transform="rotate(8,208,78)"/><ellipse cx="208" cy="78" rx="9" ry="40" fill="${p.earIn}" opacity="0.5" transform="rotate(8,208,78)"/>
    <ellipse cx="180" cy="158" rx="60" ry="56" fill="url(#fur)" stroke="${p.furD}" stroke-width="1.2"/><ellipse cx="165" cy="132" rx="26" ry="20" fill="white" opacity="0.15"/>
    <ellipse cx="180" cy="172" rx="48" ry="36" fill="${p.belly}" opacity="0.55"/>
    ${svgEyes(mood)}${cheeks(mood,p)}
    <path d="M 175 174 Q 180 180 185 174 Q 180 172 175 174Z" fill="url(#nose)"/><circle cx="178" cy="174" r="1.5" fill="white" opacity="0.5"/>
    <line x1="142" y1="176" x2="163" y2="178" stroke="${p.furD}" stroke-width="0.7" opacity="0.35" stroke-linecap="round"/><line x1="140" y1="183" x2="163" y2="181" stroke="${p.furD}" stroke-width="0.7" opacity="0.35" stroke-linecap="round"/>
    <line x1="197" y1="178" x2="218" y2="176" stroke="${p.furD}" stroke-width="0.7" opacity="0.35" stroke-linecap="round"/><line x1="197" y1="181" x2="220" y2="183" stroke="${p.furD}" stroke-width="0.7" opacity="0.35" stroke-linecap="round"/>
    ${svgMouth(mood)}${teeth}`;
}

/* ══════════════════════════════════════════════════════
   CAT BODY
   ══════════════════════════════════════════════════════ */
function catBody(mood, p) {
  return `
    <path d="M 242 270 Q 268 248 278 218 Q 286 192 274 178" fill="none" stroke="url(#fur)" stroke-width="15" stroke-linecap="round"/><path d="M 242 270 Q 268 248 278 218 Q 286 192 274 178" fill="none" stroke="${p.furD}" stroke-width="15.8" stroke-linecap="round" opacity="0.12"/><circle cx="274" cy="180" r="7" fill="${p.furM}"/>
    <ellipse cx="148" cy="316" rx="16" ry="10" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8"/><ellipse cx="212" cy="316" rx="16" ry="10" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8"/>
    <circle cx="145" cy="318" r="3" fill="${p.earIn}" opacity="0.3"/><circle cx="209" cy="318" r="3" fill="${p.earIn}" opacity="0.3"/>
    <ellipse cx="180" cy="272" rx="60" ry="52" fill="url(#fur)" stroke="${p.furD}" stroke-width="1.2"/><ellipse cx="180" cy="280" rx="40" ry="35" fill="url(#belly)"/>
    <ellipse cx="130" cy="268" rx="11" ry="15" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8" transform="rotate(18,130,268)"/><ellipse cx="230" cy="268" rx="11" ry="15" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8" transform="rotate(-18,230,268)"/>
    <circle cx="126" cy="280" r="2.5" fill="${p.earIn}" opacity="0.3"/><circle cx="231" cy="280" r="2.5" fill="${p.earIn}" opacity="0.3"/>
    <polygon points="132,94 117,140 153,140" fill="url(#fur)" stroke="${p.furD}" stroke-width="1"/><polygon points="132,103 123,136 147,136" fill="${p.earIn}" opacity="0.5"/>
    <polygon points="228,94 207,140 243,140" fill="url(#fur)" stroke="${p.furD}" stroke-width="1"/><polygon points="228,103 213,136 237,136" fill="${p.earIn}" opacity="0.5"/>
    <ellipse cx="180" cy="158" rx="58" ry="54" fill="url(#fur)" stroke="${p.furD}" stroke-width="1.2"/><ellipse cx="164" cy="132" rx="25" ry="18" fill="white" opacity="0.15"/>
    <ellipse cx="180" cy="172" rx="45" ry="34" fill="${p.belly}" opacity="0.5"/>
    <path d="M 168 128 Q 172 134 168 140" fill="none" stroke="${p.furD}" stroke-width="1.5" opacity="0.2"/><path d="M 192 128 Q 188 134 192 140" fill="none" stroke="${p.furD}" stroke-width="1.5" opacity="0.2"/><path d="M 180 122 L 180 134" fill="none" stroke="${p.furD}" stroke-width="1.2" opacity="0.15"/>
    ${svgEyes(mood)}${cheeks(mood,p)}
    <path d="M 176 174 L 180 179 L 184 174 Z" fill="url(#nose)"/><circle cx="178" cy="175" r="1.2" fill="white" opacity="0.4"/>
    <line x1="128" y1="170" x2="160" y2="176" stroke="${p.furD}" stroke-width="0.8" opacity="0.45" stroke-linecap="round"/><line x1="126" y1="178" x2="160" y2="179" stroke="${p.furD}" stroke-width="0.8" opacity="0.45" stroke-linecap="round"/><line x1="128" y1="186" x2="160" y2="182" stroke="${p.furD}" stroke-width="0.8" opacity="0.45" stroke-linecap="round"/>
    <line x1="200" y1="176" x2="232" y2="170" stroke="${p.furD}" stroke-width="0.8" opacity="0.45" stroke-linecap="round"/><line x1="200" y1="179" x2="234" y2="178" stroke="${p.furD}" stroke-width="0.8" opacity="0.45" stroke-linecap="round"/><line x1="200" y1="182" x2="232" y2="186" stroke="${p.furD}" stroke-width="0.8" opacity="0.45" stroke-linecap="round"/>
    ${svgMouth(mood)}`;
}

/* ══════════════════════════════════════════════════════
   DOG BODY
   ══════════════════════════════════════════════════════ */
function dogBody(mood, p) {
  const wagClass = (mood==="happy") ? "wag" : "";
  const tongue = (mood==="happy") ? `<ellipse cx="186" cy="200" rx="5" ry="8" fill="#FF8888" stroke="#EE6666" stroke-width="0.5"/>` : "";
  return `
    <g class="dog-tail ${wagClass}"><path d="M 244 265 Q 260 240 265 215 Q 270 198 262 188" fill="none" stroke="url(#fur)" stroke-width="14" stroke-linecap="round"/><path d="M 244 265 Q 260 240 265 215 Q 270 198 262 188" fill="none" stroke="${p.furD}" stroke-width="14.6" stroke-linecap="round" opacity="0.12"/></g>
    <ellipse cx="148" cy="318" rx="19" ry="11" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8"/><ellipse cx="212" cy="318" rx="19" ry="11" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8"/>
    <circle cx="140" cy="320" r="2.5" fill="${p.furD}" opacity="0.25"/><circle cx="148" cy="322" r="2.5" fill="${p.furD}" opacity="0.25"/><circle cx="212" cy="322" r="2.5" fill="${p.furD}" opacity="0.25"/><circle cx="220" cy="320" r="2.5" fill="${p.furD}" opacity="0.25"/>
    <ellipse cx="180" cy="275" rx="68" ry="58" fill="url(#fur)" stroke="${p.furD}" stroke-width="1.2"/><ellipse cx="163" cy="255" rx="24" ry="18" fill="white" opacity="0.1"/>
    <ellipse cx="180" cy="283" rx="48" ry="40" fill="url(#belly)"/>
    <ellipse cx="180" cy="218" rx="48" ry="8" fill="#DD4444" stroke="#BB2222" stroke-width="1"/><circle cx="180" cy="225" r="5" fill="#FFD700" stroke="#DAA520" stroke-width="0.8"/>
    <ellipse cx="125" cy="272" rx="14" ry="17" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8" transform="rotate(18,125,272)"/><ellipse cx="235" cy="272" rx="14" ry="17" fill="url(#fur)" stroke="${p.furD}" stroke-width="0.8" transform="rotate(-18,235,272)"/>
    <ellipse cx="128" cy="158" rx="24" ry="34" fill="url(#fur)" stroke="${p.furD}" stroke-width="1" transform="rotate(15,128,158)"/><ellipse cx="128" cy="160" rx="16" ry="26" fill="${p.earIn}" opacity="0.4" transform="rotate(15,128,160)"/>
    <ellipse cx="232" cy="158" rx="24" ry="34" fill="url(#fur)" stroke="${p.furD}" stroke-width="1" transform="rotate(-15,232,158)"/><ellipse cx="232" cy="160" rx="16" ry="26" fill="${p.earIn}" opacity="0.4" transform="rotate(-15,232,160)"/>
    <ellipse cx="180" cy="155" rx="62" ry="58" fill="url(#fur)" stroke="${p.furD}" stroke-width="1.2"/><ellipse cx="164" cy="130" rx="28" ry="20" fill="white" opacity="0.15"/>
    <ellipse cx="180" cy="172" rx="35" ry="30" fill="${p.belly}" opacity="0.6"/>
    <ellipse cx="195" cy="260" rx="20" ry="16" fill="${p.belly}" opacity="0.3" transform="rotate(-15,195,260)"/>
    ${svgEyes(mood)}${cheeks(mood,p)}
    <ellipse cx="180" cy="173" rx="7" ry="5.5" fill="#333"/><ellipse cx="178" cy="171" rx="2.5" ry="1.8" fill="white" opacity="0.4"/>
    ${tongue}
    <circle cx="172" cy="178" r="1.2" fill="${p.furD}" opacity="0.3"/><circle cx="188" cy="178" r="1.2" fill="${p.furD}" opacity="0.3"/><circle cx="170" cy="182" r="1.2" fill="${p.furD}" opacity="0.3"/><circle cx="190" cy="182" r="1.2" fill="${p.furD}" opacity="0.3"/>
    ${svgMouth(mood)}`;
}

/* ══════════════════════════════════════════════════════
   HUMAN EYES (larger, with sclera + iris + eyebrows)
   ══════════════════════════════════════════════════════ */
function humanEyes(mood, p) {
  const browC = p.hair || "#5A3825";
  if (mood==="happy") return `
    <path d="M 146 160 Q 157 146 168 160" fill="none" stroke="#2A1A0E" stroke-width="3" stroke-linecap="round"/>
    <path d="M 192 160 Q 203 146 214 160" fill="none" stroke="#2A1A0E" stroke-width="3" stroke-linecap="round"/>
    <path d="M 144 147 Q 157 139 170 147" fill="none" stroke="${browC}" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M 190 147 Q 203 139 216 147" fill="none" stroke="${browC}" stroke-width="2.5" stroke-linecap="round"/>`;
  if (mood==="normal") return `
    <g class="eye-blink">
      <ellipse cx="157" cy="160" rx="14" ry="15" fill="white" stroke="#C8B8A8" stroke-width="1"/>
      <ellipse cx="157" cy="161" rx="9" ry="10" fill="#6B4226"/>
      <ellipse cx="157" cy="161" rx="5.5" ry="6.5" fill="#2A1A0E"/>
      <ellipse cx="154" cy="156" rx="3.5" ry="4" fill="white" opacity="0.9"/>
      <circle cx="160" cy="165" r="2" fill="white" opacity="0.5"/>
      <ellipse cx="203" cy="160" rx="14" ry="15" fill="white" stroke="#C8B8A8" stroke-width="1"/>
      <ellipse cx="203" cy="161" rx="9" ry="10" fill="#6B4226"/>
      <ellipse cx="203" cy="161" rx="5.5" ry="6.5" fill="#2A1A0E"/>
      <ellipse cx="200" cy="156" rx="3.5" ry="4" fill="white" opacity="0.9"/>
      <circle cx="206" cy="165" r="2" fill="white" opacity="0.5"/>
    </g>
    <path d="M 144 148 Q 157 142 170 148" fill="none" stroke="${browC}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M 190 148 Q 203 142 216 148" fill="none" stroke="${browC}" stroke-width="2.2" stroke-linecap="round"/>`;
  if (mood==="sad") return `
    <ellipse cx="157" cy="162" rx="13" ry="13" fill="white" stroke="#C8B8A8" stroke-width="1"/>
    <ellipse cx="157" cy="164" rx="8" ry="9" fill="#6B4226"/>
    <ellipse cx="157" cy="164" rx="5" ry="6" fill="#2A1A0E"/>
    <ellipse cx="155" cy="160" rx="3" ry="3.5" fill="white" opacity="0.8"/>
    <ellipse cx="203" cy="162" rx="13" ry="13" fill="white" stroke="#C8B8A8" stroke-width="1"/>
    <ellipse cx="203" cy="164" rx="8" ry="9" fill="#6B4226"/>
    <ellipse cx="203" cy="164" rx="5" ry="6" fill="#2A1A0E"/>
    <ellipse cx="201" cy="160" rx="3" ry="3.5" fill="white" opacity="0.8"/>
    <path d="M 144 152 Q 153 159 170 155" fill="none" stroke="${browC}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M 216 152 Q 207 159 190 155" fill="none" stroke="${browC}" stroke-width="2.2" stroke-linecap="round"/>`;
  return `
    <line x1="148" y1="153" x2="166" y2="169" stroke="#2A1A0E" stroke-width="3.5" stroke-linecap="round"/>
    <line x1="166" y1="153" x2="148" y2="169" stroke="#2A1A0E" stroke-width="3.5" stroke-linecap="round"/>
    <line x1="194" y1="153" x2="212" y2="169" stroke="#2A1A0E" stroke-width="3.5" stroke-linecap="round"/>
    <line x1="212" y1="153" x2="194" y2="169" stroke="#2A1A0E" stroke-width="3.5" stroke-linecap="round"/>`;
}

/* ══════════════════════════════════════════════════════
   HUMAN BOY BODY
   ══════════════════════════════════════════════════════ */
function humanBody(mood, p) {
  const hairC = p.hair || "#5A3825";
  const hairH = mood==="dead" ? "#9A8A70" : "#7A5535"; // hair highlight
  const shirtC = p.shirt || "#5B9BD5";
  const shortsC = p.shorts || "#4A6FA5";
  const skinL = p.furL, skinM = p.furM, skinD = p.furD;
  const armLA = mood==="happy" ? -40 : mood==="sad" ? 12 : 0;
  const armRA = mood==="happy" ? 40 : mood==="sad" ? -12 : 0;
  const capTilt = mood==="happy" ? "rotate(-12,180,118)" : mood==="sad" ? "rotate(7,180,118)" : "";

  return `
    <!-- === LEGS === -->
    <ellipse cx="165" cy="320" rx="10" ry="22" fill="${skinL}" stroke="${skinD}" stroke-width="0.8"/>
    <ellipse cx="195" cy="320" rx="10" ry="22" fill="${skinL}" stroke="${skinD}" stroke-width="0.8"/>
    <!-- knee blush -->
    <ellipse cx="165" cy="322" rx="6" ry="4" fill="${p.cheek}" opacity="0.15"/>
    <ellipse cx="195" cy="322" rx="6" ry="4" fill="${p.cheek}" opacity="0.15"/>
    <!-- bandaid on knee -->
    <rect x="189" y="318" width="12" height="7" rx="2" fill="#FADADD" stroke="#EEB8B8" stroke-width="0.5" transform="rotate(-8,195,322)"/>
    <line x1="192" y1="320" x2="192" y2="324" stroke="#EEB8B8" stroke-width="0.4" transform="rotate(-8,195,322)"/>
    <line x1="196" y1="320" x2="196" y2="324" stroke="#EEB8B8" stroke-width="0.4" transform="rotate(-8,195,322)"/>

    <!-- === SHOES === -->
    <path d="M 152 336 Q 152 330 160 330 L 172 330 Q 180 330 180 336 Q 180 346 166 346 Q 152 346 152 336Z" fill="#E85050" stroke="#C03030" stroke-width="1"/>
    <path d="M 182 336 Q 182 330 190 330 L 202 330 Q 210 330 210 336 Q 210 346 196 346 Q 182 346 182 336Z" fill="#E85050" stroke="#C03030" stroke-width="1"/>
    <!-- shoe sole -->
    <path d="M 154 342 Q 166 348 178 342" fill="none" stroke="#A02020" stroke-width="1.5" opacity="0.35"/>
    <path d="M 184 342 Q 196 348 208 342" fill="none" stroke="#A02020" stroke-width="1.5" opacity="0.35"/>
    <!-- shoe shine -->
    <ellipse cx="162" cy="334" rx="5" ry="2.5" fill="white" opacity="0.2"/>
    <ellipse cx="192" cy="334" rx="5" ry="2.5" fill="white" opacity="0.2"/>
    <!-- laces -->
    <path d="M 163 333 L 169 333" stroke="white" stroke-width="1" stroke-linecap="round" opacity="0.6"/>
    <path d="M 163 336 L 169 336" stroke="white" stroke-width="1" stroke-linecap="round" opacity="0.5"/>
    <path d="M 193 333 L 199 333" stroke="white" stroke-width="1" stroke-linecap="round" opacity="0.6"/>
    <path d="M 193 336 L 199 336" stroke="white" stroke-width="1" stroke-linecap="round" opacity="0.5"/>

    <!-- === SHORTS === -->
    <ellipse cx="180" cy="293" rx="34" ry="16" fill="${shortsC}"/>
    <ellipse cx="168" cy="303" rx="16" ry="10" fill="${shortsC}"/>
    <ellipse cx="192" cy="303" rx="16" ry="10" fill="${shortsC}"/>
    <!-- waistband -->
    <ellipse cx="180" cy="282" rx="32" ry="5" fill="${shortsC}" stroke="${skinD}" stroke-width="0.4" opacity="0.7"/>
    <!-- center line -->
    <line x1="180" y1="284" x2="180" y2="310" stroke="${skinD}" stroke-width="0.5" opacity="0.1"/>
    <!-- pocket -->
    <path d="M 156 288 Q 158 298 166 298 L 166 288" fill="none" stroke="white" stroke-width="0.8" opacity="0.2" stroke-linecap="round"/>

    <!-- === T-SHIRT === -->
    <ellipse cx="180" cy="256" rx="35" ry="32" fill="${shirtC}"/>
    <!-- shirt highlight -->
    <ellipse cx="172" cy="244" rx="14" ry="10" fill="white" opacity="0.08"/>
    <!-- collar -->
    <path d="M 167 230 Q 174 238 180 238 Q 186 238 193 230" fill="${skinL}" stroke="${skinD}" stroke-width="0.6" opacity="0.4"/>
    <!-- star design -->
    <polygon points="180,245 183,254 191,254 184,259 187,268 180,263 173,268 176,259 169,254 177,254" fill="#FFD700" opacity="0.6"/>
    <polygon points="180,247 182,253 188,253 183,257 185,264 180,261 175,264 177,257 172,253 178,253" fill="#FFEB80" opacity="0.3"/>
    <!-- shirt bottom edge -->
    <path d="M 150 280 Q 180 290 210 280" fill="none" stroke="${skinD}" stroke-width="0.6" opacity="0.12"/>

    <!-- === ARMS (hands inside rotation group) === -->
    <g transform="rotate(${armLA},152,244)">
      <ellipse cx="142" cy="244" rx="14" ry="8" fill="${shirtC}" stroke="${shirtC}" stroke-width="0.5"/>
      <ellipse cx="124" cy="244" rx="16" ry="7.5" fill="${skinL}" stroke="${skinD}" stroke-width="0.8"/>
      <circle cx="108" cy="244" r="8.5" fill="${skinL}" stroke="${skinD}" stroke-width="0.6"/>
      <path d="M 105 248 Q 108 253 111 248" fill="none" stroke="${skinD}" stroke-width="0.5" opacity="0.2"/>
    </g>
    <g transform="rotate(${armRA},208,244)">
      <ellipse cx="218" cy="244" rx="14" ry="8" fill="${shirtC}" stroke="${shirtC}" stroke-width="0.5"/>
      <ellipse cx="236" cy="244" rx="16" ry="7.5" fill="${skinL}" stroke="${skinD}" stroke-width="0.8"/>
      <circle cx="252" cy="244" r="8.5" fill="${skinL}" stroke="${skinD}" stroke-width="0.6"/>
      <path d="M 249 248 Q 252 253 255 248" fill="none" stroke="${skinD}" stroke-width="0.5" opacity="0.2"/>
    </g>

    <!-- === NECK === -->
    <ellipse cx="180" cy="226" rx="10" ry="8" fill="${skinL}" stroke="${skinD}" stroke-width="0.4"/>

    <!-- === HEAD === -->
    <ellipse cx="180" cy="168" rx="52" ry="55" fill="${skinL}" stroke="${skinD}" stroke-width="1"/>
    <!-- head highlight -->
    <ellipse cx="166" cy="148" rx="18" ry="12" fill="white" opacity="0.08"/>

    <!-- === EARS === -->
    <ellipse cx="129" cy="172" rx="9" ry="11" fill="${skinL}" stroke="${skinD}" stroke-width="0.8"/>
    <ellipse cx="129" cy="172" rx="5" ry="7" fill="${skinM}" opacity="0.25"/>
    <ellipse cx="231" cy="172" rx="9" ry="11" fill="${skinL}" stroke="${skinD}" stroke-width="0.8"/>
    <ellipse cx="231" cy="172" rx="5" ry="7" fill="${skinM}" opacity="0.25"/>

    <!-- === HAIR === -->
    <!-- base volume -->
    <ellipse cx="180" cy="128" rx="54" ry="42" fill="${hairC}"/>
    <!-- side hair (smooth curves) -->
    <path d="M 126 138 Q 126 160 132 178 Q 134 184 138 178 Q 132 160 134 140Z" fill="${hairC}"/>
    <path d="M 234 138 Q 234 160 228 178 Q 226 184 222 178 Q 228 160 226 140Z" fill="${hairC}"/>
    <!-- hair highlights -->
    <ellipse cx="165" cy="108" rx="14" ry="6" fill="${hairH}" opacity="0.2"/>
    <ellipse cx="195" cy="112" rx="10" ry="4" fill="${hairH}" opacity="0.15"/>
    <!-- bangs (soft wave) -->
    <path d="M 136 138 Q 142 152 154 146 Q 162 140 170 150 Q 178 140 186 148 Q 194 138 202 148 Q 210 138 218 146 Q 226 140 230 135" fill="${hairC}"/>
    <!-- cowlick/ahoge -->
    <path d="M 178 88 Q 172 72 180 68 Q 188 72 184 88" fill="${hairC}" stroke="${hairC}" stroke-width="0.5"/>

    <!-- === CAP === -->
    <g transform="${capTilt}">
      <!-- cap dome -->
      <path d="M 132 120 Q 136 84 180 78 Q 224 84 228 120" fill="#E85050" stroke="#C03030" stroke-width="1"/>
      <!-- cap band -->
      <ellipse cx="180" cy="120" rx="50" ry="9" fill="#E85050" stroke="#C03030" stroke-width="0.8"/>
      <!-- button -->
      <circle cx="180" cy="78" r="3.5" fill="#C03030"/>
      <!-- brim -->
      <path d="M 228 120 Q 255 124 258 116 Q 260 106 242 108" fill="#E85050" stroke="#C03030" stroke-width="0.8"/>
      <path d="M 232 120 Q 248 122 252 117" fill="none" stroke="#FF7070" stroke-width="1" opacity="0.3"/>
      <!-- logo -->
      <rect x="160" y="96" width="40" height="16" rx="5" fill="white" opacity="0.15"/>
      <text x="168" y="108" font-size="9" fill="white" opacity="0.5" font-weight="bold" font-family="Arial,sans-serif">COOL</text>
    </g>

    <!-- === FACE === -->
    ${humanEyes(mood, p)}
    ${cheeks(mood, p)}
    <!-- freckles -->
    <circle cx="149" cy="176" r="1.2" fill="${skinD}" opacity="0.16"/>
    <circle cx="154" cy="179" r="1" fill="${skinD}" opacity="0.13"/>
    <circle cx="146" cy="181" r="1" fill="${skinD}" opacity="0.13"/>
    <circle cx="211" cy="176" r="1.2" fill="${skinD}" opacity="0.16"/>
    <circle cx="206" cy="179" r="1" fill="${skinD}" opacity="0.13"/>
    <circle cx="214" cy="181" r="1" fill="${skinD}" opacity="0.13"/>
    <!-- nose -->
    <ellipse cx="180" cy="182" rx="3.5" ry="2.8" fill="${skinD}" opacity="0.2"/>
    <ellipse cx="179" cy="181" rx="1.2" ry="0.8" fill="white" opacity="0.2"/>
    ${svgMouth(mood)}`;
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
