# 🐾 동물 키우기 게임 (Raising Pet)

브라우저에서 즐기는 레트로 픽셀아트 다마고치 스타일 펫 육성 게임입니다.  
"아무리 잘해도 결국 죽는" 킹받는 게임 메카닉과 일일 시드 챌린지·추모 카드 공유로 바이럴 챌린지를 유도합니다.

### 🌐 바로 플레이하기 (Live Play)

👉 **[https://rena-data.github.io/raising-pet/](https://rena-data.github.io/raising-pet/)**

- **GitHub Pages (`/docs`)** 기반 **제로 빌드(Zero-Build) 정적 웹 앱**으로 별도 서버 없이 브라우저에서 즉시 실행됩니다.
- **PWA(Progressive Web App)**를 지원해 모바일·데스크톱 홈 화면에 설치하고 오프라인에서도 플레이할 수 있습니다.

---

## ✨ 주요 기능 및 업그레이드

### 🗓️ 오늘의 챌린지 (Daily Seeded Run)
- KST(UTC+9) 기준 매일 동일한 날짜 시드(`raising-pet-daily:YYYY-MM-DD`)로 전 세계 플레이어가 같은 이벤트 흐름에 도전합니다.
- **Python(`game/models.py`) ↔ JS(`docs/constants.js`, `docs/engine.js`) 비트 단위 동일(Bit-Exact) PRNG**: **FNV-1a 32-bit 해시 + Mulberry32 PRNG**를 양쪽 엔진에 동일 구현하여 플랫폼 간 결정적 재현성을 보장합니다.
- **세이브 RNG 위치 복원**: `daily_rng_state`를 세이브 데이터에 함께 저장·복원하여 새로고침이나 재접속 시에도 난수 시퀀스가 이어집니다.
- **공정 경쟁 규칙**: 오늘의 챌린지는 표준 **보통(`normal`) 난이도**로 고정되며, 날짜별 최고 기록(최근 30일)과 챌린지 전용 추모 카드 공유를 지원합니다.

### 🏆 추모 카드 · 도감 · 명예의 전당
- **원클릭 추모 카드 PNG 저장**: 게임오버 시 생성되는 픽셀아트 추모 카드를 **SVG → Canvas PNG**로 변환해 즉시 이미지로 다운로드할 수 있습니다.
- **칭호 · 엔딩 도감 모달**: `localStorage` 기반으로 해금된 칭호(7종)와 동물별 사인 엔딩(5종 × 4사인)을 수집하고 달성률을 확인할 수 있습니다.
- **명예의 전당 TOP 5**: 로컬 최고 기록을 **전체 / 일반 / 오늘의 챌린지** 모드별 탭으로 분리해 확인할 수 있습니다.

### 🎵 레트로 8비트 사운드 & 모바일 UX
- **제로 에셋 Web Audio API 8-bit SFX**: 외부 음원 파일 없이 Web Audio API로 액션·이벤트·게임오버 레트로 효과음을 실시간 합성합니다. 헤더의 **`🔊 / 🔇` 토글**을 지원하며, `localStorage`가 차단된 환경에서도 인메모리 폴백으로 설정 상태를 유지합니다.
- **스탯 변화 플로팅 텍스트**: 행동 및 랜덤 이벤트 발생 시 배고픔·행복·청결 변화량(`+15`, `-10` 등)을 플로팅 배지로 즉시 피드백합니다.
- **모바일 하단 고정 액션바**: 모바일 화면에서도 스크롤 없이 한 손으로 먹이주기·놀아주기·씻기기를 조작할 수 있는 Sticky Bottom Action Bar를 제공합니다.

### 📱 오프라인 PWA 지원
- `docs/manifest.json`, `docs/icon.svg`, `docs/sw.js`(캐시 버전 `raising-pet-v3`)를 통해 정적 에셋을 프리캐시하고 오프라인 내비게이션 폴백을 지원합니다.

### 🛡️ 상태 머신 · XSS 방어 · 세이브 마이그레이션 하드닝
- **상태 머신 방어**: 사망(`DEAD`) 상태에서의 액션/이벤트 차단, 유효하지 않은 입력·스탯 범위 클램핑(`0~100`), 음수/미래 타임스탬프 자동 감소 방어, 문의 파일 원자적 저장(atomic write)을 적용했습니다.
- **XSS 방어**: 사용자 입력(펫 이름, 세이브 슬롯, 리더보드, 추모 카드 등) 전체에 `escHtml` 이스케이프 및 안전한 DOM 렌더링을 적용했습니다.
- **하위 호환 세이브 마이그레이션**: 스키마 버전(`version: 1`) 도입과 함께 구버전 세이브 및 누락·손상 필드를 기본값으로 안전하게 복구합니다.

---

## 🎮 플레이 방법

### 1. 웹에서 바로 플레이 (권장)
- **[https://rena-data.github.io/raising-pet/](https://rena-data.github.io/raising-pet/)** 접속 (GitHub Pages 정적 웹 + PWA)

### 2. 정적 웹 로컬 실행
```bash
python3 -m http.server 8000 -d docs
# 브라우저에서 http://localhost:8000 접속
```

### 3. Streamlit 앱 로컬 실행
```bash
pip install -r requirements.txt
streamlit run app.py
```

---

## 🐹 동물 종류

| 동물 | 설명 |
|------|------|
| 🐹 햄스터 | 통통하고 볼주머니가 귀여운 기본 캐릭터 |
| 🐰 토끼 | 긴 귀와 솜뭉치 꼬리 |
| 🐱 고양이 | 도도하고 사랑스러운 |
| 🐶 강아지 | 충성스럽고 활발한 |
| 👦 아이 | 호기심 많은 장난꾸러기 |

---

## 📜 게임 규칙

- **배고픔 / 행복 / 청결** 3가지 스탯을 관리합니다.
- 시간이 지나면 스탯이 자동 감소합니다 (성장 단계별 속도 변동).
- 스탯 중 하나라도 `0`이 되거나 최대 수명(`100`턴)에 도달하면 게임 오버됩니다.
- 난이도(**쉬움 / 보통 / 어려움**)에 따라 성장 속도가 달라집니다 (오늘의 챌린지는 **보통** 고정).
- 성장 단계: **아기(🐣) → 유아(🌱) → 청년(🌿) → 성체(⭐)**

### 킹받는 메카닉

| 시스템 | 설명 |
|--------|------|
| **랜덤 이벤트** | 매 턴 확률적으로 긍정/부정 이벤트 발생. 성장할수록 부정 이벤트 확률 증가 (아기 15% → 성체 45%) |
| **스탯 상호작용** | 하나의 스탯이 30 이하로 떨어지면 관련 스탯 감소 속도 1.5배 (연쇄 붕괴) |
| **성장 단계 배율** | 아기(×0.8) → 유아(×1.0) → 청년(×1.3) → 성체(×1.6) 감소 속도 증가 |
| **액션 피로도** | 같은 행동 연속 시 효과 감소: 100% → 70% → 40% |
| **칭호 시스템** | 생존 턴 기반 7단계: 학대범(0) ~ 전설의 집사(100) |

### X(Twitter) 바이럴 & 공유

- 게임오버 시 **추모 카드** 자동 생성 (칭호, 생존 턴, 사인, 오늘의 챌린지 날짜 포함)
- **PNG 이미지 다운로드**(SVG → Canvas) 및 **X 공유 버튼**으로 챌린지 텍스트 자동 생성
- 해시태그: `#킹받는펫키우기` `#동물키우기챌린지`

---

## 💾 저장 시스템

- 브라우저 `localStorage` 기반 (유저별 자동 격리, 서버 미전송)
- 다중 세이브 슬롯, 칭호/엔딩 도감, 명예의 전당 TOP 5, 오늘의 챌린지 최고 기록, SFX 토글 상태 저장
- 스키마 버전(`version: 1`) 기반 구버전 세이브 자동 마이그레이션 및 손상 데이터 기본값 복구 지원

---

## 🛠️ 기술 스택

- **정적 웹 / PWA**: 순수 HTML / CSS / Vanilla JS (`docs/`, Zero-Build), Service Worker (`raising-pet-v3`), Web Audio API
- **백엔드 (프로토타입/로컬)**: Python 3.11+ + Streamlit (커스텀 컴포넌트)
- **저장**: 브라우저 `localStorage` (차단 환경 인메모리 폴백 포함)
- **품질 및 CI**: `pytest`, `ruff`, Node.js 문법 검사 (`node --check`), GitHub Actions CI

---

## 📁 프로젝트 구조

```text
app.py                      # Streamlit 메인 앱
pyproject.toml              # 프로젝트·pytest·ruff 설정
requirements.txt            # Python 런타임 의존성
game/
  models.py                 # 상태 머신 모델 (스탯, 이벤트, 칭호, 피로도, FNV-1a/Mulberry32 PRNG)
  logic.py                  # 게임 루프 (행동, 자동 감소, 원자적 문의 저장)
ui/
  component.py              # Streamlit 커스텀 컴포넌트 래퍼
  frontend/                 # Streamlit 컴포넌트 프론트엔드 원본
    index.html              # 컴포넌트 진입점
    constants.js            # 상수, 칭호, 세이브 마이그레이션, 도감, 명예의 전당, 일일 PRNG
    animals.js              # 레트로 픽셀아트 SVG 동물 렌더링
    effects.js              # 애니메이션, 말풍선, 픽셀 이펙트
    screens.js              # 화면 렌더러 (시작/게임/게임오버/추모카드 PNG/도감 모달/명예의 전당 탭)
    app.js                  # 이벤트 핸들러, 8-bit Web Audio SFX, 스탯 변화 플로팅 텍스트
    styles.css              # 전체 스타일 (모바일 하단 고정 액션바 포함)
docs/                       # GitHub Pages 정적 웹 & PWA 배포 번들
  index.html                # 정적 웹 진입점 + Service Worker 등록
  manifest.json             # PWA 웹 앱 매니페스트
  icon.svg                  # PWA SVG 아이콘
  sw.js                     # 오프라인 캐시 Service Worker (raising-pet-v3)
  engine.js                 # 브라우저 독립 실행용 JS 게임 엔진 (game/models.py·logic.py 미러링)
  constants.js / animals.js / effects.js / screens.js / app.js / styles.css
tests/
  test_game.py              # 기본 게임 로직 유닛 테스트
  test_hardening.py         # 상태 머신·XSS·마이그레이션·PRNG 패리티·PWA·UX·에셋 동기화 테스트
.github/workflows/
  ci.yml                    # GitHub Actions CI (ruff + node --check + pytest)
.streamlit/
  config.toml               # Streamlit 설정
```

---

## 🧪 테스트 및 코드 품질

- **테스트 스위트**: `pytest` **82 passed** (`tests/test_game.py` + `tests/test_hardening.py`)
  - Python ↔ JS 일일 PRNG 비트 일치 및 RNG 상태 복원 검증
  - `ui/frontend/*` ↔ `docs/*` 공유 에셋 동기화(parity) 자동 검증
  - 상태 머신, XSS 방어, 구버전 세이브 마이그레이션, PWA 매니페스트/SW, 8-bit SFX, 플로팅 텍스트, 명예의 전당 탭 검증
- **정적 분석**: `ruff check .` **0 errors**, Node.js `node --check` 전체 JS 파일 문법 검사
- **CI**: `.github/workflows/ci.yml`에서 `main` 푸시 및 PR마다 `ruff` → `node --check` → `pytest -q` 자동 실행

```bash
# 개발 의존성 설치
pip install -e ".[dev]"

# Python 린트 검사
ruff check .

# JavaScript 문법 검사
node --check ui/frontend/constants.js ui/frontend/animals.js ui/frontend/effects.js ui/frontend/screens.js ui/frontend/app.js
node --check docs/constants.js docs/animals.js docs/effects.js docs/screens.js docs/app.js docs/engine.js

# 전체 테스트 실행
pytest -q
```

---

## ⚖️ 밸런스 파라미터

`game/models.py` (및 정적 웹 엔진 `docs/engine.js`)에서 조정할 수 있습니다.

| 상수 | 값 | 설명 |
|------|-----|------|
| `STAT_MIN` | `0` | 사망 기준 |
| `STAT_MAX` | `100` | 스탯 상한 |
| `ACTION_BOOST` | `20` | 액션 1회 기본 증가량 |
| `TICK_DECAY` | `7` | 1틱당 기본 감소량 |
| `MAX_AGE` | `100` | 최대 수명 (턴) |
| `INITIAL_STAT` | `50` | 시작 스탯 |

성장 단계·이벤트 확률·피로도 배율도 `game/models.py`와 `docs/engine.js` 상단에서 동일하게 조정할 수 있습니다.
