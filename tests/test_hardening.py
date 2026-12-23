"""Phase 2 회귀 테스트: 상태 머신 경계값, 세이브 마이그레이션, 정적 웹 번들 검증"""

import json
import re
import shutil
import subprocess
from pathlib import Path

import pytest

import game.logic
from game.logic import apply_auto_decay, perform_action, save_inquiry
from game.models import (
    MAX_AGE,
    STAT_MAX,
    STAT_MIN,
    Hamster,
    HamsterState,
    create_daily_rng,
    hash_date_seed,
)

REPO_ROOT = Path(__file__).resolve().parent.parent
UI_FRONTEND_DIR = REPO_ROOT / "ui" / "frontend"
DOCS_DIR = REPO_ROOT / "docs"
SHARED_WEB_ASSETS = (
    "styles.css",
    "constants.js",
    "animals.js",
    "effects.js",
    "screens.js",
    "app.js",
)


@pytest.fixture(autouse=True)
def isolated_save_dir(tmp_path, monkeypatch):
    monkeypatch.setattr(game.logic, "SAVE_DIR", tmp_path)


# ═══════════════════════════════════════════════════════
# 1. 피로도(Fatigue) 및 액션 경계값
# ═══════════════════════════════════════════════════════


def test_fatigue_decay_and_reset():
    h = Hamster("피로테스트")
    h.hunger = 10

    # 1회차: 1.0x -> +20 (30)
    msg1 = h.feed()
    assert h.hunger == 30
    assert "또 밥이야" not in msg1

    # 2회차 연속: 0.7x -> +14 (44)
    msg2 = h.feed()
    assert h.hunger == 44
    assert "또 밥이야" in msg2

    # 3회차 연속: 0.4x -> +8 (52)
    h.feed()
    assert h.hunger == 52

    # 4회차 연속: 계속 0.4x -> +8 (60)
    h.feed()
    assert h.hunger == 60

    # 다른 액션 수행 시 피로도 리셋 -> 1.0x (+20)
    h.happiness = 20
    msg_play = h.play()
    assert h.happiness == 40
    assert "지루해" not in msg_play
    assert h.consecutive_count == 0
    assert h.last_action == "play"


def test_dead_hamster_cannot_trigger_events_or_perform_action(monkeypatch):
    monkeypatch.setattr("game.models.random.random", lambda: 0.01)
    h = Hamster("유령")
    h.state = HamsterState.DEAD
    h.hunger, h.happiness, h.cleanliness = 50, 50, 50

    assert h.generate_event() is None
    logs, event_msg = perform_action(h, "feed")
    assert logs == []
    assert event_msg is None
    assert (h.hunger, h.happiness, h.cleanliness) == (50, 50, 50)
    assert h.age == 0


def test_perform_action_ignores_unknown_action():
    h = Hamster("미지원")
    logs, event_msg = perform_action(h, "sleep")
    assert logs == []
    assert event_msg is None
    assert h.age == 0


# ═══════════════════════════════════════════════════════
# 2. 연쇄 붕괴(Chain Collapse) & 수명/칭호/성장 경계값
# ═══════════════════════════════════════════════════════


def test_chain_collapse_multipliers(monkeypatch):
    """스탯 <= 30일 때 연쇄 1.5x 감소가 정확히 적용되고 0 미만으로 내려가지 않는다."""
    monkeypatch.setattr("game.models.random.uniform", lambda a, b: 1.0)

    # normal child 단계 (stage_mult=0.95, diff_mult=0.90), base_decay=7 -> round(5.985)=6
    # cleanliness <= 30 -> happiness 1.5x (round(6*1.5)=9)
    # happiness <= 30 -> hunger 1.5x (9)
    # hunger <= 30 -> cleanliness 1.5x (9)
    h = Hamster("연쇄")
    h.age = 20  # normal child
    h.hunger = 30
    h.happiness = 30
    h.cleanliness = 30
    h.tick(1)
    assert h.hunger == 21
    assert h.happiness == 21
    assert h.cleanliness == 21

    # 0 미만 클램핑 확인
    h.hunger, h.happiness, h.cleanliness = 2, 2, 2
    h.tick(10)
    assert h.hunger == STAT_MIN
    assert h.happiness == STAT_MIN
    assert h.cleanliness == STAT_MIN


def test_max_age_death_and_reason():
    h = Hamster("장수")
    h.age = MAX_AGE
    assert h.check_alive() is False
    assert h.state == HamsterState.DEAD
    assert h.get_death_reason() == "수명"


@pytest.mark.parametrize(
    ("age", "expected_title"),
    [
        (0, "학대범"),
        (14, "학대범"),
        (15, "초보 집사"),
        (24, "초보 집사"),
        (25, "3일차 집사"),
        (39, "3일차 집사"),
        (40, "베테랑 집사"),
        (59, "베테랑 집사"),
        (60, "프로 집사"),
        (79, "프로 집사"),
        (80, "동물 마스터"),
        (99, "동물 마스터"),
        (100, "전설의 집사"),
        (150, "전설의 집사"),
    ],
)
def test_title_boundaries(age, expected_title):
    h = Hamster("칭호")
    h.age = age
    assert h.get_title() == expected_title


@pytest.mark.parametrize(
    ("difficulty", "age", "expected_stage"),
    [
        ("easy", 10, "baby"),
        ("easy", 11, "child"),
        ("easy", 25, "child"),
        ("easy", 26, "teen"),
        ("easy", 50, "teen"),
        ("easy", 51, "adult"),
        ("normal", 15, "baby"),
        ("normal", 16, "child"),
        ("normal", 40, "child"),
        ("normal", 41, "teen"),
        ("normal", 80, "teen"),
        ("normal", 81, "adult"),
        ("hard", 30, "baby"),
        ("hard", 31, "child"),
        ("hard", 80, "child"),
        ("hard", 81, "teen"),
        ("hard", 150, "teen"),
        ("hard", 151, "adult"),
    ],
)
def test_growth_stage_boundaries(difficulty, age, expected_stage):
    h = Hamster("성장", difficulty=difficulty)
    h.age = age
    assert h._get_growth_stage() == expected_stage


def test_auto_decay_future_timestamp_noop():
    h = Hamster("미래")
    future = 9_999_999_999.0
    new_time, logs = apply_auto_decay(h, future)
    assert new_time == future
    assert logs == []
    assert h.age == 0


# ═══════════════════════════════════════════════════════
# 3. 세이브 마이그레이션 & 역직렬화 하드닝
# ═══════════════════════════════════════════════════════


def test_from_dict_clamps_extreme_values_and_migrates_legacy_save():
    legacy = {
        "name": "레거시",
        "hunger": -999,
        "happiness": 999.7,
        "cleanliness": 42.4,
        "age": -10,
        "last_action": "hack_action",
        "consecutive_count": -3,
    }
    h = Hamster.from_dict(legacy)
    assert h.name == "레거시"
    assert h.animal_type == "hamster"
    assert h.difficulty == "normal"
    assert h.hunger == STAT_MIN
    assert h.happiness == STAT_MAX
    assert h.cleanliness == 42
    assert h.age == 0
    assert h.is_alive is True
    assert h.last_action == ""
    assert h.consecutive_count == 0


@pytest.mark.parametrize(
    "bad_payload",
    [
        None,
        "corrupt",
        {},
        {"name": "   ", "hunger": 50, "happiness": 50, "cleanliness": 50, "age": 0},
        {"name": "ok", "hunger": "NaN", "happiness": 50, "cleanliness": 50, "age": 0},
    ],
)
def test_from_dict_rejects_invalid_payloads(bad_payload):
    with pytest.raises((KeyError, TypeError, ValueError)):
        Hamster.from_dict(bad_payload)


def test_save_inquiry_atomic_and_corrupt_file_recovery(tmp_path):
    inquiry_file = tmp_path / "inquiries.json"
    inquiry_file.write_text("{broken json", encoding="utf-8")

    msg = save_inquiry("버그 신고", "test@example.com", "테스트 문의")
    assert "접수되었어요" in msg

    saved = json.loads(inquiry_file.read_text(encoding="utf-8"))
    assert len(saved) == 1
    assert saved[0]["type"] == "버그 신고"
    assert saved[0]["message"] == "테스트 문의"


# ═══════════════════════════════════════════════════════
# 4. 정적 웹 번들(docs/) 무결성 & JS 엔진/보안 검증
# ═══════════════════════════════════════════════════════


def test_docs_static_bundle_exists_and_assets_in_sync():
    index_html = DOCS_DIR / "index.html"
    engine_js = DOCS_DIR / "engine.js"
    assert index_html.is_file()
    assert engine_js.is_file()

    html = index_html.read_text(encoding="utf-8")
    # 외부 CDN/빌드 의존성 없이 로컬 상대 경로만 참조하는지 확인
    refs = re.findall(r'(?:src|href)="([^"]+)"', html)
    assert "styles.css" in refs
    assert "engine.js" in refs
    for ref in refs:
        assert not ref.startswith(("http://", "https://", "//", "../"))
        assert (DOCS_DIR / ref).is_file(), f"Missing static asset in docs/: {ref}"

    # docs/ 공유 파일이 ui/frontend/ 원본과 동기화되어 있는지 확인
    for filename in SHARED_WEB_ASSETS:
        assert (DOCS_DIR / filename).read_text(encoding="utf-8") == (
            UI_FRONTEND_DIR / filename
        ).read_text(encoding="utf-8")


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_js_syntax_and_static_engine_behavior():
    # 1) 모든 JS 파일 문법 검사
    js_files = [
        *(UI_FRONTEND_DIR / f for f in SHARED_WEB_ASSETS if f.endswith(".js")),
        *(DOCS_DIR / f for f in SHARED_WEB_ASSETS if f.endswith(".js")),
        DOCS_DIR / "engine.js",
    ]
    res = subprocess.run(
        ["node", "--check", *(str(p) for p in js_files)],
        capture_output=True,
        text=True,
        check=False,
    )
    assert res.returncode == 0, res.stderr

    # 2) Node VM으로 escHtml XSS 이스케이프, migrateSaveData, engine.js 전체 사이클 검증
    script = f"""
    const fs = require("fs");
    const vm = require("vm");
    const assert = require("assert");

    // constants.js 로드 및 XSS / 세이브 마이그레이션 검증
    const ctx = {{ window: {{}}, localStorage: {{ getItem: () => null, setItem: () => {{}}, removeItem: () => {{}}, length: 0 }} }};
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync({json.dumps(str(DOCS_DIR / "constants.js"))}, "utf8"), ctx);

    const escaped = ctx.escHtml(`<img src=x onerror="alert('xss')">`);
    assert(!escaped.includes("<") && !escaped.includes(">") && !escaped.includes('"') && !escaped.includes("'"));
    assert.strictEqual(ctx.escHtml(0), "0");

    // 레거시/극단 세이브 마이그레이션
    const migrated = ctx.migrateSaveData({{
      hamster: {{ name: "<b>햄찌</b>", hunger: -50, happiness: 999, cleanliness: 50, age: -2, animal_type: "dragon" }},
      logs: ["hi"]
    }});
    assert.strictEqual(migrated.hamster.hunger, 0);
    assert.strictEqual(migrated.hamster.happiness, 100);
    assert.strictEqual(migrated.hamster.age, 0);
    assert.strictEqual(migrated.hamster.animal_type, "hamster");
    assert.strictEqual(migrated.hamster.difficulty, "normal");
    assert.strictEqual(ctx.migrateSaveData(null), null);
    assert.strictEqual(ctx.migrateSaveData({{ hamster: {{ name: "   " }} }}), null);

    // engine.js 전체 게임 라이프사이클 검증
    const engine = require({json.dumps(str(DOCS_DIR / "engine.js"))});
    const sess = engine.createSession();
    assert.strictEqual(engine.buildGameState(sess).screen, "start");

    assert.strictEqual(engine.handleSessionAction(sess, {{ action: "start", name: "테스트펫", animal_type: "cat", difficulty: "easy" }}), true);
    let gs = engine.buildGameState(sess);
    assert.strictEqual(gs.screen, "play");
    assert.strictEqual(gs.hamster.animal_type, "cat");
    assert.strictEqual(gs.hamster.difficulty, "easy");

    // 결정적 RNG로 feed 실행
    engine.handleSessionAction(sess, {{ action: "feed" }}, () => 0.99);
    gs = engine.buildGameState(sess);
    assert(gs.hamster.hunger > 50);
    assert.strictEqual(gs.hamster.age, 1);

    // 사망 처리 -> gameover 화면
    sess.hamster.hunger = 0;
    engine.checkAlive(sess.hamster);
    gs = engine.buildGameState(sess);
    assert.strictEqual(gs.screen, "gameover");
    assert(gs.death_reason.includes("배고픔"));

    // 사망 후 액션 무시
    const ageBefore = sess.hamster.age;
    assert.strictEqual(engine.handleSessionAction(sess, {{ action: "feed" }}, () => 0.01), false);
    assert.strictEqual(sess.hamster.age, ageBefore);

    // 재시작 -> start 화면
    assert.strictEqual(engine.handleSessionAction(sess, {{ action: "restart" }}), true);
    assert.strictEqual(engine.buildGameState(sess).screen, "start");
    console.log("JS_ENGINE_OK");
    """
    run = subprocess.run(["node", "-e", script], capture_output=True, text=True, check=False)
    assert run.returncode == 0, run.stderr
    assert "JS_ENGINE_OK" in run.stdout


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_static_mode_contact_does_not_claim_operator_delivery():
    index_html = (DOCS_DIR / "index.html").read_text(encoding="utf-8")
    assert "window.IS_STATIC_MODE = true" in index_html

    script = f"""
    const fs = require("fs");
    const vm = require("vm");
    const assert = require("assert");

    // 1) engine.js: contact 액션은 운영팀 접수/전달 성공을 가장하지 않고 정적 데모 미전송 안내를 반환해야 한다
    const engine = require({json.dumps(str(DOCS_DIR / "engine.js"))});
    const sess = engine.createSession();
    const handled = engine.handleSessionAction(sess, {{
      action: "contact",
      contact_type: "버그 신고",
      email: "user@example.com",
      message: "테스트 문의",
    }});
    assert.strictEqual(handled, true);
    const gs = engine.buildGameState(sess);
    assert(typeof gs.toast === "string" && gs.toast.length > 0);
    assert(gs.toast.includes("정적 웹 데모"), "Expected static demo notice in toast: " + gs.toast);
    assert(gs.toast.includes("전송되지 않습니다"), "Expected non-delivery notice in toast: " + gs.toast);
    assert(!gs.toast.includes("접수"), "Must not claim receipt: " + gs.toast);
    assert(!gs.toast.includes("운영팀"), "Must not claim operator delivery: " + gs.toast);
    assert(!gs.toast.includes("회신"), "Must not promise email reply: " + gs.toast);

    // 2) screens.js: window.IS_STATIC_MODE === true 일 때 안내 문구 표시, 버튼 비활성화, 운영팀 전달 문구 미노출
    const staticCtx = {{ window: {{ IS_STATIC_MODE: true }} }};
    vm.createContext(staticCtx);
    vm.runInContext(fs.readFileSync({json.dumps(str(DOCS_DIR / "screens.js"))}, "utf8"), staticCtx);
    const staticModalHtml = staticCtx.renderContactModal();
    assert(staticModalHtml.includes("정적 웹 데모에서는 서버 문의 전송이 지원되지 않습니다"));
    assert(staticModalHtml.includes("disabled"));
    assert(!staticModalHtml.includes("운영팀에 전달"));
    assert(!staticModalHtml.includes("회신드려요"));

    // 3) screens.js: 비정적 모드(Streamlit 서버 모드)에서는 기존 문의 버튼/안내 유지
    const serverCtx = {{ window: {{ IS_STATIC_MODE: false }} }};
    vm.createContext(serverCtx);
    vm.runInContext(fs.readFileSync({json.dumps(str(DOCS_DIR / "screens.js"))}, "utf8"), serverCtx);
    const serverModalHtml = serverCtx.renderContactModal();
    assert(serverModalHtml.includes('onclick="submitContact()"'));
    assert(!serverModalHtml.includes("정적 웹 데모에서는 서버 문의 전송이 지원되지 않습니다"));
    assert(serverModalHtml.includes("운영팀에 전달"));
    console.log("STATIC_CONTACT_OK");
    """
    run = subprocess.run(["node", "-e", script], capture_output=True, text=True, check=False)
    assert run.returncode == 0, run.stderr
    assert "STATIC_CONTACT_OK" in run.stdout


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_collection_storage_modal_and_memorial_svg_generation():
    styles_css = (DOCS_DIR / "styles.css").read_text(encoding="utf-8")
    assert "@media (max-width: 600px)" in styles_css
    assert ".action-bar-sticky" in styles_css
    assert "position: fixed" in styles_css

    script = f"""
    const fs = require("fs");
    const vm = require("vm");
    const assert = require("assert");

    const store = new Map();
    const mockStorage = {{
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
      key: (i) => Array.from(store.keys())[i] ?? null,
      get length() {{ return store.size; }},
    }};

    const ctx = {{ window: {{ IS_STATIC_MODE: true }}, localStorage: mockStorage }};
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync({json.dumps(str(DOCS_DIR / "constants.js"))}, "utf8"), ctx);
    vm.runInContext(fs.readFileSync({json.dumps(str(DOCS_DIR / "animals.js"))}, "utf8"), ctx);
    vm.runInContext(fs.readFileSync({json.dumps(str(DOCS_DIR / "screens.js"))}, "utf8"), ctx);

    // 1) 손상된 localStorage 복구 및 기본 도감 상태
    mockStorage.setItem("raising_pet_collection_v1", "{{broken json");
    let col = ctx.loadCollection();
    assert.deepStrictEqual(Array.from(col.titles), []);
    assert.deepStrictEqual(Array.from(col.endings), []);
    assert.strictEqual(col.best_age, 0);

    // 2) 게임오버 기록 -> 칭호 & 복합 사인 엔딩 해금 및 중복 방지
    const res1 = ctx.recordCollectionGameOver(
      {{ name: "모찌", animal_type: "cat", age: 42 }},
      "배고픔, 외로움"
    );
    assert.deepStrictEqual(Array.from(res1.newlyUnlockedTitles), ["🎖️ 베테랑 집사"]);
    assert.deepStrictEqual(Array.from(res1.newlyUnlockedEndings), ["cat:배고픔", "cat:외로움"]);
    assert.strictEqual(res1.collection.best_age, 42);
    assert.strictEqual(res1.collection.total_runs, 1);

    // 동일 기록 재입력 시 새로 해금되지 않음
    const res2 = ctx.recordCollectionGameOver(
      {{ name: "모찌2", animal_type: "cat", age: 40 }},
      "배고픔"
    );
    assert.deepStrictEqual(Array.from(res2.newlyUnlockedTitles), []);
    assert.deepStrictEqual(Array.from(res2.newlyUnlockedEndings), []);
    assert.strictEqual(res2.collection.best_age, 42);
    assert.strictEqual(res2.collection.total_runs, 2);

    // localStorage 키 확인
    const persisted = JSON.parse(mockStorage.getItem("raising_pet_collection_v1"));
    assert(persisted.titles.includes("🎖️ 베테랑 집사"));
    assert(persisted.endings.includes("cat:배고픔"));
    assert(persisted.endings.includes("cat:외로움"));

    // 3) 도감 모달 HTML 검증 (해금 vs 미해금)
    const modalHtml = ctx.renderCollectionModal();
    assert(modalHtml.includes('id="collectionModal"'));
    assert(modalHtml.includes("🎖️ 베테랑 집사"));
    assert(modalHtml.includes("🔒 미해금 칭호"));
    assert(modalHtml.includes("col-ending-chip unlocked"));
    assert(modalHtml.includes("col-ending-chip locked"));

    // 4) 게임오버 화면 PNG 저장 버튼 & 도감 버튼 확인
    const goHtml = ctx.renderGameOverScreen({{
      hamster: {{ name: "<b>테스트</b>", animal_type: "hamster", age: 20, difficulty: "normal" }},
      death_reason: "배고픔",
      logs: ["밥을 줬어요!", "놀아줬어요!"],
    }});
    assert(goHtml.includes('onclick="downloadMemorialCardPng()"'));
    assert(goHtml.includes("🖼️ 추모카드 이미지 저장"));
    assert(goHtml.includes('onclick="showCollectionModal()"'));

    // 5) 추모카드 SVG 생성 및 XML/XSS 이스케이프 검증 (외부 CDN 없음)
    const svg = ctx.buildMemorialCardSvg({{
      name: `🐹 <script>alert("x&y")</script>`,
      species: "햄스터 · 유아",
      title: `🔰 초보 "집사" & <테스트>`,
      cause: `배고픔'으로 떠남`,
      ageText: "20턴의 짧은 생을 마감하다",
      ageNum: 20,
      animalType: "hamster",
      feedN: 3,
      playN: 2,
      cleanN: 1,
      dateStr: "2026.12.22",
    }});
    assert(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
    assert(svg.endsWith("</svg>"));
    assert(!svg.includes("<script>"));
    assert(svg.includes("&lt;script&gt;alert(&quot;x&amp;y&quot;)&lt;/script&gt;"));
    assert(svg.includes("&quot;집사&quot; &amp; &lt;테스트&gt;"));
    assert(!svg.includes("https://") && !svg.includes("http://www.w3.org/2000/svg") === false);
    assert(!svg.includes("cdn"));

    // 6) 게임 화면 모바일 고정 액션바 클래스 및 도감 버튼 확인
    const gameHtml = ctx.renderGameScreen({{
      hamster: {{ name: "콩이", animal_type: "dog", age: 5, hunger: 50, happiness: 50, cleanliness: 50 }},
      mood: "happy",
      logs: [],
    }});
    assert(gameHtml.includes("action-bar-sticky"));
    assert(gameHtml.includes("📖 도감"));
    console.log("UI_TRACK_8_OK");
    """
    run = subprocess.run(["node", "-e", script], capture_output=True, text=True, check=False)
    assert run.returncode == 0, run.stderr
    assert "UI_TRACK_8_OK" in run.stdout


# ═══════════════════════════════════════════════════════
# 5. PWA 오프라인 지원 & 로컬 명예의 전당(TOP 5) 검증
# ═══════════════════════════════════════════════════════


def test_pwa_manifest_service_worker_and_index_registration():
    manifest_path = DOCS_DIR / "manifest.json"
    sw_path = DOCS_DIR / "sw.js"
    index_path = DOCS_DIR / "index.html"

    assert manifest_path.is_file()
    assert sw_path.is_file()

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    assert manifest["name"] == "Raising Pet"
    assert manifest["display"] == "standalone"
    assert manifest["theme_color"]
    assert manifest["background_color"]
    assert isinstance(manifest["icons"], list) and len(manifest["icons"]) >= 1
    for icon in manifest["icons"]:
        src = icon["src"]
        if not src.startswith("data:"):
            rel = src[2:] if src.startswith("./") else src
            assert (DOCS_DIR / rel).is_file(), f"Missing manifest icon in docs/: {src}"

    html = index_path.read_text(encoding="utf-8")
    assert 'rel="manifest"' in html
    assert 'href="manifest.json"' in html
    assert "serviceWorker" in html
    assert "sw.js" in html

    sw_code = sw_path.read_text(encoding="utf-8")
    assert "caches.open" in sw_code
    assert "caches.match" in sw_code
    assert "STATIC_ASSETS" in sw_code

    if shutil.which("node") is not None:
        res = subprocess.run(
            ["node", "--check", str(sw_path)],
            capture_output=True,
            text=True,
            check=False,
        )
        assert res.returncode == 0, res.stderr


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_leaderboard_storage_sorting_capping_recovery_and_xss():
    script = f"""
    const fs = require("fs");
    const vm = require("vm");
    const assert = require("assert");

    const store = new Map();
    const mockStorage = {{
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
      key: (i) => Array.from(store.keys())[i] ?? null,
      get length() {{ return store.size; }},
    }};

    const ctx = {{ window: {{ IS_STATIC_MODE: true }}, localStorage: mockStorage }};
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync({json.dumps(str(DOCS_DIR / "constants.js"))}, "utf8"), ctx);
    vm.runInContext(fs.readFileSync({json.dumps(str(DOCS_DIR / "animals.js"))}, "utf8"), ctx);
    vm.runInContext(fs.readFileSync({json.dumps(str(DOCS_DIR / "screens.js"))}, "utf8"), ctx);

    // 1) 손상된 JSON / 비배열 복구
    mockStorage.setItem("raising_pet_leaderboard_v1", "{{broken json");
    assert.deepStrictEqual(Array.from(ctx.loadLeaderboard()), []);
    mockStorage.setItem("raising_pet_leaderboard_v1", JSON.stringify({{ not: "an array" }}));
    assert.deepStrictEqual(Array.from(ctx.loadLeaderboard()), []);

    // 2) 6개 기록 삽입 -> 나이 내림차순 정렬 + TOP 5 캡핑 검증
    const runs = [
      {{ name: "초코", animal_type: "dog", age: 25, date: "2026.12.01" }},
      {{ name: "모찌", animal_type: "cat", age: 88, date: "2026.12.02" }},
      {{ name: "단추", animal_type: "hamster", age: 12, date: "2026.12.03" }},
      {{ name: "구름", animal_type: "rabbit", age: 105, date: "2026.12.04" }},
      {{ name: "민수", animal_type: "human", age: 45, date: "2026.12.05" }},
      {{ name: "보리", animal_type: "dog", age: 62, date: "2026.12.06" }},
    ];
    for (const r of runs) {{
      ctx.recordLeaderboardEntry(r, r.date);
    }}

    const board = Array.from(ctx.loadLeaderboard());
    assert.strictEqual(board.length, 5);
    assert.deepStrictEqual(board.map((e) => e.age), [105, 88, 62, 45, 25]);
    assert.strictEqual(board[0].name, "구름");
    assert.strictEqual(board[0].species, "rabbit");
    assert.strictEqual(board[0].title, "🏆 전설의 집사");
    assert.strictEqual(board[0].date, "2026.12.04");
    assert(!board.some((e) => e.name === "단추"));

    // 잘못된 입력(빈 이름 등)은 무시되어야 함
    const invalidRes = ctx.recordLeaderboardEntry({{ name: "   ", age: 999 }});
    assert.strictEqual(invalidRes.rank, -1);
    assert.strictEqual(ctx.loadLeaderboard().length, 5);

    // 3) XSS 이스케이프 검증 (펫 이름/칭호/날짜에 스크립트 주입 시도)
    ctx.recordLeaderboardEntry(
      {{ name: `<img src=x onerror="alert(1)">`, animal_type: "unknown_dragon", age: 120 }},
      `2026.<script>x</script>`
    );
    const xssBoard = ctx.loadLeaderboard();
    assert.strictEqual(xssBoard[0].age, 120);
    assert.strictEqual(xssBoard[0].species, "hamster");

    const sectionHtml = ctx.renderLeaderboardSection({{ compact: true }});
    assert(sectionHtml.includes("🏆 명예의 전당 (TOP 5)"));
    assert(!sectionHtml.includes("<img src=x"));
    assert(!sectionHtml.includes("<script>"));
    assert(sectionHtml.includes("&lt;img src=x onerror=&quot;"));

    const modalHtml = ctx.renderCollectionModal();
    assert(modalHtml.includes("🏆 명예의 전당 (TOP 5)"));
    assert(!modalHtml.includes("<script>"));

    const startHtml = ctx.renderStartScreen();
    assert(startHtml.includes("🏆 명예의 전당 (TOP 5)"));
    assert(!startHtml.includes("<script>"));

    const goHtml = ctx.renderGameOverScreen({{
      hamster: {{ name: "콩이", animal_type: "hamster", age: 30, difficulty: "normal" }},
      death_reason: "배고픔",
      logs: [],
    }});
    assert(goHtml.includes("🏆 명예의 전당 (TOP 5)"));
    console.log("PWA_LEADERBOARD_OK");
    """
    run = subprocess.run(["node", "-e", script], capture_output=True, text=True, check=False)
    assert run.returncode == 0, run.stderr
    assert "PWA_LEADERBOARD_OK" in run.stdout


# ═══════════════════════════════════════════════════════
# 6. 오늘의 챌린지 (Daily Seeded Run) 결정성 & UI/XSS 검증
# ═══════════════════════════════════════════════════════


def test_python_hamster_daily_seeded_determinism():
    """동일한 daily_date 시드를 가진 두 펫은 동일한 액션 시퀀스에서 정확히 같은 결과를 낸다."""
    h1 = Hamster("도전자A", animal_type="cat", difficulty="normal", daily_date="2026-12-22")
    h2 = Hamster("도전자B", animal_type="cat", difficulty="normal", daily_date="2026-12-22")
    h_other = Hamster("다른날", animal_type="cat", difficulty="normal", daily_date="2026-12-23")

    actions = ["feed", "play", "clean", "feed", "play", "clean", "feed", "play"]
    events1, events2, events_other = [], [], []
    for act in actions:
        _, ev1 = perform_action(h1, act)
        _, ev2 = perform_action(h2, act)
        _, ev3 = perform_action(h_other, act)
        events1.append(ev1)
        events2.append(ev2)
        events_other.append(ev3)

    assert h1.daily_mode is True
    assert h1.daily_date == "2026-12-22"
    assert (h1.hunger, h1.happiness, h1.cleanliness, h1.age) == (
        h2.hunger,
        h2.happiness,
        h2.cleanliness,
        h2.age,
    )
    assert events1 == events2
    assert (
        (h1.hunger, h1.happiness, h1.cleanliness, events1)
        != (h_other.hunger, h_other.happiness, h_other.cleanliness, events_other)
    )

    # 직렬화/역직렬화 보존 및 RNG 위치 연속성 확인
    snap = h1.to_dict()
    assert snap["daily_mode"] is True
    assert snap["daily_date"] == "2026-12-22"
    assert isinstance(snap["daily_rng_state"], int)

    restored = Hamster.from_dict(snap)
    assert restored.daily_mode is True
    assert restored.daily_date == "2026-12-22"
    assert restored.daily_rng_state == h1.daily_rng_state

    # 이어하기(restored) vs 중단 없는 진행(h1) 비교 -> 이후 턴도 완전히 동일해야 함
    for act in ["clean", "feed", "play", "clean", "feed"]:
        _, ev_cont = perform_action(h1, act)
        _, ev_rest = perform_action(restored, act)
        assert ev_cont == ev_rest
    assert (h1.hunger, h1.happiness, h1.cleanliness, h1.age) == (
        restored.hunger,
        restored.happiness,
        restored.cleanliness,
        restored.age,
    )

    # 일일 챌린지 난이도 정규화(normal 고정) 확인
    h_hard = Hamster("도전자C", animal_type="dog", difficulty="hard", daily_date="2026-12-22")
    h_easy = Hamster("도전자D", animal_type="dog", difficulty="easy", daily_date="2026-12-22")
    assert h_hard.difficulty == "normal"
    assert h_easy.difficulty == "normal"


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_daily_prng_bit_exact_python_js_parity_restore_and_cache_bump():
    """Python과 JS의 일일 PRNG 비트 단위 일치, JS 세이브 복원 RNG 연속성, 난이도 고정, SW 캐시 버전을 검증."""
    # 1) PWA SW 캐시 버전 갱신 확인 (이전 버전 무효화)
    sw_code = (DOCS_DIR / "sw.js").read_text(encoding="utf-8")
    assert 'CACHE_NAME = "raising-pet-v4"' in sw_code

    # 2) Python vs JS Mulberry32 / FNV-1a 비트 단위 일치 검증
    dates = ["2026-12-22", "2026-01-01", "2030-07-04"]
    py_expected = {}
    for d in dates:
        rng = create_daily_rng(d)
        py_expected[d] = {
            "hash": hash_date_seed(f"raising-pet-daily:{d}"),
            "seq": [rng.random() for _ in range(15)],
            "end_state": rng.state,
        }

    script = f"""
    const fs = require("fs");
    const vm = require("vm");
    const assert = require("assert");

    const ctx = {{ window: {{}}, localStorage: {{ getItem: () => null, setItem: () => {{}}, removeItem: () => {{}}, length: 0 }} }};
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync({json.dumps(str(DOCS_DIR / "constants.js"))}, "utf8"), ctx);

    const pyExpected = {json.dumps(py_expected)};
    for (const [d, exp] of Object.entries(pyExpected)) {{
      assert.strictEqual(ctx.hashDateSeed("raising-pet-daily:" + d), exp.hash);
      const rng = ctx.createDailyRng(d);
      const seq = Array.from({{ length: 15 }}, () => rng());
      assert.deepStrictEqual(seq, exp.seq);
      assert.strictEqual(rng.getState(), exp.end_state);
    }}

    // 3) engine.js: 난이도 normal 강제 & 세이브/복원 시 RNG 위치 연속성 검증
    const engine = require({json.dumps(str(DOCS_DIR / "engine.js"))});
    const uninterrupted = engine.createSession();
    const split = engine.createSession();

    engine.handleSessionAction(uninterrupted, {{ action: "start", name: "콩이", animal_type: "hamster", difficulty: "hard", daily_mode: true, daily_date: "2026-12-22" }});
    engine.handleSessionAction(split, {{ action: "start", name: "콩이", animal_type: "hamster", difficulty: "easy", daily_mode: true, daily_date: "2026-12-22" }});
    assert.strictEqual(uninterrupted.hamster.difficulty, "normal");
    assert.strictEqual(split.hamster.difficulty, "normal");

    const firstHalf = ["feed", "play", "clean", "feed"];
    const secondHalf = ["play", "clean", "feed", "play", "clean"];
    for (const a of firstHalf) {{
      engine.handleSessionAction(uninterrupted, {{ action: a }});
      engine.handleSessionAction(split, {{ action: a }});
    }}

    // split 세션 저장 -> migrateSaveData 통과 -> 새 세션에 복원
    const savedState = engine.buildGameState(split);
    const migrated = ctx.migrateSaveData({{
      hamster: savedState.hamster,
      logs: savedState.logs,
      inventory: savedState.inventory,
      save_meta: savedState.save_meta,
    }});
    assert.strictEqual(migrated.hamster.difficulty, "normal");
    assert.strictEqual(migrated.hamster.daily_mode, true);
    assert.strictEqual(migrated.hamster.daily_rng_state, savedState.hamster.daily_rng_state);

    const restored = engine.createSession();
    engine.handleSessionAction(restored, {{ action: "restore", save_data: migrated }});

    for (const a of secondHalf) {{
      engine.handleSessionAction(uninterrupted, {{ action: a }});
      engine.handleSessionAction(restored, {{ action: a }});
    }}

    const gsUnint = engine.buildGameState(uninterrupted);
    const gsRest = engine.buildGameState(restored);
    assert.strictEqual(gsUnint.hamster.hunger, gsRest.hamster.hunger);
    assert.strictEqual(gsUnint.hamster.happiness, gsRest.hamster.happiness);
    assert.strictEqual(gsUnint.hamster.cleanliness, gsRest.hamster.cleanliness);
    assert.strictEqual(gsUnint.hamster.age, gsRest.hamster.age);
    assert.strictEqual(gsUnint.hamster.daily_rng_state, gsRest.hamster.daily_rng_state);
    console.log("DAILY_PARITY_RESTORE_OK");
    """
    run = subprocess.run(["node", "-e", script], capture_output=True, text=True, check=False)
    assert run.returncode == 0, run.stderr
    assert "DAILY_PARITY_RESTORE_OK" in run.stdout


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_daily_seeded_challenge_prng_engine_ui_and_xss():
    script = f"""
    const fs = require("fs");
    const vm = require("vm");
    const assert = require("assert");

    const store = new Map();
    const mockStorage = {{
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
      key: (i) => Array.from(store.keys())[i] ?? null,
      get length() {{ return store.size; }},
    }};

    const ctx = {{ window: {{ IS_STATIC_MODE: true, location: {{ href: "https://example.com/pet" }} }}, localStorage: mockStorage }};
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync({json.dumps(str(DOCS_DIR / "constants.js"))}, "utf8"), ctx);
    vm.runInContext(fs.readFileSync({json.dumps(str(DOCS_DIR / "animals.js"))}, "utf8"), ctx);
    vm.runInContext(fs.readFileSync({json.dumps(str(DOCS_DIR / "screens.js"))}, "utf8"), ctx);

    // 1) KST 날짜 포맷 및 mulberry32 / hashDateSeed 결정성 검증
    assert.strictEqual(ctx.getDailyChallengeDate(new Date("2026-12-22T00:00:00Z")), "2026-12-22");
    assert.strictEqual(ctx.getDailyChallengeDate(new Date("2026-12-22T15:30:00Z")), "2026-12-23");

    const rngA = ctx.createDailyRng("2026-12-22");
    const rngB = ctx.createDailyRng("2026-12-22");
    const rngC = ctx.createDailyRng("2026-12-23");
    const seqA = Array.from({{ length: 20 }}, () => rngA());
    const seqB = Array.from({{ length: 20 }}, () => rngB());
    const seqC = Array.from({{ length: 20 }}, () => rngC());
    assert.deepStrictEqual(seqA, seqB);
    assert.notDeepStrictEqual(seqA, seqC);
    for (const v of seqA) {{
      assert(typeof v === "number" && v >= 0 && v < 1, "PRNG out of [0, 1): " + v);
    }}

    // 2) engine.js: 동일 날짜 시드 두 세션은 완전히 동일한 스탯/이벤트/로그 시퀀스를 생성
    const engine = require({json.dumps(str(DOCS_DIR / "engine.js"))});
    const s1 = engine.createSession();
    const s2 = engine.createSession();
    const sOther = engine.createSession();
    engine.handleSessionAction(s1, {{ action: "start", name: "콩이", animal_type: "hamster", difficulty: "normal", daily_mode: true, daily_date: "2026-12-22" }});
    engine.handleSessionAction(s2, {{ action: "start", name: "콩이", animal_type: "hamster", difficulty: "normal", daily_mode: true, daily_date: "2026-12-22" }});
    engine.handleSessionAction(sOther, {{ action: "start", name: "콩이", animal_type: "hamster", difficulty: "normal", daily_mode: true, daily_date: "2026-12-23" }});

    const acts = ["feed", "play", "clean", "feed", "play", "clean", "feed", "play", "clean", "feed"];
    for (const a of acts) {{
      engine.handleSessionAction(s1, {{ action: a }});
      engine.handleSessionAction(s2, {{ action: a }});
      engine.handleSessionAction(sOther, {{ action: a }});
    }}
    const gs1 = engine.buildGameState(s1);
    const gs2 = engine.buildGameState(s2);
    const gsOther = engine.buildGameState(sOther);
    assert.strictEqual(gs1.daily_mode, true);
    assert.strictEqual(gs1.daily_date, "2026-12-22");
    assert.deepStrictEqual(gs1.hamster, gs2.hamster);
    assert.deepStrictEqual(gs1.logs, gs2.logs);
    assert.notDeepStrictEqual(
      [gs1.hamster.hunger, gs1.hamster.happiness, gs1.hamster.cleanliness, gs1.logs],
      [gsOther.hamster.hunger, gsOther.hamster.happiness, gsOther.hamster.cleanliness, gsOther.logs]
    );

    // 3) localStorage 일일 최고 기록 저장/갱신 및 손상 JSON 복구
    mockStorage.setItem("raising_pet_daily_best_v1", "{{broken");
    assert.strictEqual(ctx.loadDailyBest("2026-01-15"), null);

    const r1 = ctx.recordDailyChallengeResult({{ name: "모찌", animal_type: "cat", age: 28 }}, "2026-01-15");
    assert.strictEqual(r1.isNewBest, true);
    assert.strictEqual(r1.record.best_age, 28);
    assert.strictEqual(r1.record.attempts, 1);

    const r2 = ctx.recordDailyChallengeResult({{ name: "모찌", animal_type: "cat", age: 15 }}, "2026-01-15");
    assert.strictEqual(r2.isNewBest, false);
    assert.strictEqual(r2.record.best_age, 28);
    assert.strictEqual(r2.record.attempts, 2);

    const r3 = ctx.recordDailyChallengeResult({{ name: "모찌", animal_type: "cat", age: 45 }}, "2026-01-15");
    assert.strictEqual(r3.isNewBest, true);
    assert.strictEqual(r3.record.best_age, 45);
    assert.strictEqual(r3.record.attempts, 3);

    // 4) 시작 화면 UI 마커 검증 (오늘의 챌린지 토글, 날짜 시드, 개인 최고 기록)
    const today = ctx.getDailyChallengeDate();
    ctx.recordDailyChallengeResult({{ name: "오늘펫", animal_type: "dog", age: 33 }}, today);
    const startHtml = ctx.renderStartScreen();
    assert(startHtml.includes("🗓️ 오늘의 챌린지"));
    assert(startHtml.includes('id="dailyToggleBtn"'));
    assert(startHtml.includes('onclick="toggleDailyChallenge()"'));
    assert(startHtml.includes(today));
    assert(startHtml.includes("오늘 최고 기록: 33턴"));

    // 5) 플레이 화면 '🗓️ DAILY' 배지 (활성 vs 일반 모드)
    const playDailyHtml = ctx.renderGameScreen({{
      hamster: {{ name: "콩이", animal_type: "hamster", age: 5, hunger: 60, happiness: 60, cleanliness: 60, daily_mode: true, daily_date: "2026-12-22" }},
      mood: "normal",
      logs: [],
      daily_mode: true,
      daily_date: "2026-12-22",
    }});
    assert(playDailyHtml.includes("🗓️ DAILY"));
    assert(playDailyHtml.includes('class="daily-badge"'));

    const playNormalHtml = ctx.renderGameScreen({{
      hamster: {{ name: "콩이", animal_type: "hamster", age: 5, hunger: 60, happiness: 60, cleanliness: 60 }},
      mood: "normal",
      logs: [],
      daily_mode: false,
      daily_date: "",
    }});
    assert(!playNormalHtml.includes("🗓️ DAILY"));

    // 6) 게임오버 추모카드, SVG, 공유 텍스트에 [오늘의 챌린지 YYYY-MM-DD] 포함 & XSS 이스케이프 검증
    const goDailyHtml = ctx.renderGameOverScreen({{
      hamster: {{ name: `<img src=x onerror="alert(1)">`, animal_type: "cat", age: 45, difficulty: "normal", daily_mode: true, daily_date: `2026-12-22<script>x</script>` }},
      death_reason: "배고픔",
      logs: ["밥을 줬어요!"],
      daily_mode: true,
      daily_date: `2026-12-22<script>x</script>`,
    }});
    assert(goDailyHtml.includes("[오늘의 챌린지 2026-12-22&lt;script&gt;x&lt;/script&gt;]"));
    assert(!goDailyHtml.includes("<script>"));
    assert(!goDailyHtml.includes("<img src=x"));

    const dailySvg = ctx.buildMemorialCardSvg({{
      name: "🐹 콩이",
      species: "햄스터 · 유아",
      title: "🎖️ 베테랑 집사",
      cause: "배고픔(으)로 떠남",
      ageText: "45턴의 짧은 생을 마감하다",
      ageNum: 45,
      animalType: "hamster",
      feedN: 10,
      playN: 10,
      cleanN: 10,
      dateStr: "2026.12.22",
      dailyMode: true,
      dailyDate: "2026-12-22",
    }});
    assert(dailySvg.includes("[오늘의 챌린지 2026-12-22]"));

    // _getShareData() 공유 텍스트 검증 (경량 mock document)
    ctx.document = {{
      getElementById: (id) => id === "memorialCard" ? {{
        dataset: {{
          name: "콩이",
          species: "햄스터 · 유아",
          cause: "배고픔(으)로 떠남",
          title: "🎖️ 베테랑 집사",
          age: "45",
          animal: "hamster",
          date: "2026.12.22",
          dailyMode: "true",
          dailyDate: "2026-12-22",
        }},
        querySelector: (sel) => ({{
          ".memorial-name": {{ textContent: "🐹 콩이" }},
          ".memorial-age": {{ textContent: "45턴의 짧은 생을 마감하다" }},
        }}[sel] || null),
        querySelectorAll: () => [{{ textContent: "10" }}, {{ textContent: "12" }}, {{ textContent: "8" }}],
      }} : null,
    }};
    const shareData = ctx._getShareData();
    assert(shareData.snsText.includes("[오늘의 챌린지 2026-12-22]"));
    assert(shareData.snsText.includes("#오늘의챌린지"));
    assert(shareData.blogText.includes("[오늘의 챌린지 2026-12-22]"));

    console.log("DAILY_CHALLENGE_OK");
    """
    run = subprocess.run(["node", "-e", script], capture_output=True, text=True, check=False)
    assert run.returncode == 0, run.stderr
    assert "DAILY_CHALLENGE_OK" in run.stdout


# ═══════════════════════════════════════════════════════
# 7. 8-bit Web Audio SFX, 스탯 델타 플로팅, 명예의 전당 모드 탭 & v3 캐시
# ═══════════════════════════════════════════════════════


def test_pwa_cache_v3_and_floating_delta_hall_tabs_css_and_sync():
    sw_code = (DOCS_DIR / "sw.js").read_text(encoding="utf-8")
    assert 'CACHE_NAME = "raising-pet-v4"' in sw_code

    styles_css = (UI_FRONTEND_DIR / "styles.css").read_text(encoding="utf-8")
    assert "@keyframes statDeltaFloat" in styles_css
    assert ".stat-delta-float" in styles_css
    assert ".stat-delta-float.positive" in styles_css
    assert ".stat-delta-float.negative" in styles_css
    assert ".sfx-toggle-btn" in styles_css
    assert ".lb-tabs" in styles_css
    assert ".lb-tab-btn.active" in styles_css

    for filename in SHARED_WEB_ASSETS:
        assert (DOCS_DIR / filename).read_text(encoding="utf-8") == (
            UI_FRONTEND_DIR / filename
        ).read_text(encoding="utf-8"), f"Out of sync: {filename}"


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_retro_sfx_stat_deltas_and_hall_of_fame_tabs():
    script = f"""
    const fs = require("fs");
    const vm = require("vm");
    const assert = require("assert");

    const store = new Map();
    const mockStorage = {{
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
      key: (i) => Array.from(store.keys())[i] ?? null,
      get length() {{ return store.size; }},
    }};

    function makeMockElement(tag) {{
      const attrs = {{}};
      const classes = new Set();
      const children = [];
      const el = {{
        tagName: tag.toUpperCase(),
        textContent: "",
        title: "",
        parentNode: null,
        children,
        classList: {{
          add: (c) => classes.add(c),
          remove: (c) => classes.delete(c),
          toggle: (c, force) => (force === undefined ? (classes.has(c) ? classes.delete(c) : classes.add(c)) : (force ? classes.add(c) : classes.delete(c))),
          contains: (c) => classes.has(c),
        }},
        setAttribute: (k, v) => {{ attrs[k] = String(v); }},
        getAttribute: (k) => attrs[k] ?? null,
        appendChild: (child) => {{ child.parentNode = el; children.push(child); return child; }},
        remove: () => {{
          if (el.parentNode) {{
            const idx = el.parentNode.children.indexOf(el);
            if (idx >= 0) el.parentNode.children.splice(idx, 1);
            el.parentNode = null;
          }}
        }},
        querySelectorAll: () => [],
      }};
      return el;
    }}

    const sfxBtn = makeMockElement("button");
    sfxBtn.textContent = "🔊";
    const statusHosts = {{
      "bar-hunger": {{ host: makeMockElement("div") }},
      "bar-happy": {{ host: makeMockElement("div") }},
      "bar-clean": {{ host: makeMockElement("div") }},
    }};
    const bars = {{}};
    for (const [barId, info] of Object.entries(statusHosts)) {{
      bars[barId] = {{
        parentNode: info.host,
        closest: (sel) => (sel === ".status-item" ? info.host : null),
      }};
    }}

    const mockDoc = {{
      addEventListener: () => {{}},
      getElementById: (id) => bars[id] || null,
      querySelectorAll: (sel) => (sel === ".sfx-toggle-btn" ? [sfxBtn] : []),
      createElement: (tag) => makeMockElement(tag),
      body: makeMockElement("body"),
    }};

    const mockWindow = {{
      IS_STATIC_MODE: true,
      parent: {{ postMessage: () => {{}} }},
      addEventListener: () => {{}},
      location: {{ href: "https://example.com/pet" }},
    }};

    const ctx = {{
      window: mockWindow,
      document: mockDoc,
      localStorage: mockStorage,
      setTimeout: (fn) => {{ return 1; }},
      clearTimeout: () => {{}},
      clearInterval: () => {{}},
    }};
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync({json.dumps(str(DOCS_DIR / "constants.js"))}, "utf8"), ctx);
    vm.runInContext(fs.readFileSync({json.dumps(str(DOCS_DIR / "animals.js"))}, "utf8"), ctx);
    vm.runInContext(fs.readFileSync({json.dumps(str(DOCS_DIR / "screens.js"))}, "utf8"), ctx);
    vm.runInContext(fs.readFileSync({json.dumps(str(DOCS_DIR / "app.js"))}, "utf8"), ctx);

    // 1) SFX 기본 ON & AudioContext 미지원 환경에서 graceful no-op
    assert.strictEqual(ctx.isSfxEnabled(), true);
    assert.strictEqual(ctx.playSfx("action"), false);
    assert.strictEqual(ctx.playSfx("positive"), false);
    assert.strictEqual(ctx.playSfx("danger"), false);
    assert.strictEqual(ctx.playSfx("gameover"), false);

    // 2) Mock AudioContext로 4종 8-bit 효과음 합성 검증
    let oscCount = 0;
    let startedCount = 0;
    let stoppedCount = 0;
    mockWindow.AudioContext = function MockAudioContext() {{
      this.currentTime = 1.0;
      this.state = "running";
      this.destination = {{}};
      this.createOscillator = () => {{
        oscCount++;
        return {{
          type: "sine",
          frequency: {{ setValueAtTime: () => {{}} }},
          connect: () => {{}},
          start: () => {{ startedCount++; }},
          stop: () => {{ stoppedCount++; }},
        }};
      }};
      this.createGain = () => ({{
        gain: {{
          setValueAtTime: () => {{}},
          linearRampToValueAtTime: () => {{}},
          exponentialRampToValueAtTime: () => {{}},
        }},
        connect: () => {{}},
      }});
    }};

    assert.strictEqual(ctx.playSfx("action"), true);
    assert.strictEqual(ctx.playSfx("positive"), true);
    assert.strictEqual(ctx.playSfx("danger"), true);
    assert.strictEqual(ctx.playSfx("gameover"), true);
    assert(oscCount >= 12, "Expected 8-bit multi-note oscillators, got " + oscCount);
    assert.strictEqual(startedCount, oscCount);
    assert.strictEqual(stoppedCount, oscCount);

    // 3) SFX 토글 & localStorage 영속화 검증
    assert.strictEqual(ctx.toggleSfx(), false);
    assert.strictEqual(ctx.isSfxEnabled(), false);
    assert.strictEqual(mockStorage.getItem("raising_pet_sfx_enabled_v1"), "false");
    assert.strictEqual(sfxBtn.textContent, "🔇");
    assert.strictEqual(sfxBtn.getAttribute("aria-pressed"), "false");
    const oscBeforeMuted = oscCount;
    assert.strictEqual(ctx.playSfx("action"), false);
    assert.strictEqual(oscCount, oscBeforeMuted);

    assert.strictEqual(ctx.toggleSfx(), true);
    assert.strictEqual(ctx.isSfxEnabled(), true);
    assert.strictEqual(mockStorage.getItem("raising_pet_sfx_enabled_v1"), "true");
    assert.strictEqual(sfxBtn.textContent, "🔊");
    assert.strictEqual(sfxBtn.getAttribute("aria-pressed"), "true");
    assert(oscCount > oscBeforeMuted);

    // 시작/게임 화면에 효과음 토글 버튼 렌더링 확인
    const startHtml = ctx.renderStartScreen();
    assert(startHtml.includes('id="sfxToggleBtn"'));
    assert(startHtml.includes('onclick="toggleSfx()"'));
    assert(startHtml.includes("🔊"));

    const playHtml = ctx.renderGameScreen({{
      hamster: {{ name: "콩이", animal_type: "hamster", age: 3, hunger: 50, happiness: 50, cleanliness: 50 }},
      mood: "normal",
      logs: [],
    }});
    assert(playHtml.includes('id="sfxToggleBtn"'));
    assert(playHtml.includes("🔊"));

    // 3b) localStorage 차단/예외 환경에서도 인메모리 음소거 토글 동작 검증
    const blockedCtx = {{
      window: Object.assign({{}}, mockWindow, {{ _sfxAudioCtx: null }}),
      document: mockDoc,
      localStorage: {{
        getItem: () => {{ throw new Error("SecurityError: blocked"); }},
        setItem: () => {{ throw new Error("QuotaExceededError: blocked"); }},
      }},
      setTimeout: () => 1,
      clearTimeout: () => {{}},
      clearInterval: () => {{}},
    }};
    vm.createContext(blockedCtx);
    vm.runInContext(fs.readFileSync({json.dumps(str(DOCS_DIR / "constants.js"))}, "utf8"), blockedCtx);
    vm.runInContext(fs.readFileSync({json.dumps(str(DOCS_DIR / "app.js"))}, "utf8"), blockedCtx);
    assert.strictEqual(blockedCtx.isSfxEnabled(), true);
    assert.strictEqual(blockedCtx.toggleSfx(), false);
    assert.strictEqual(blockedCtx.isSfxEnabled(), false);
    assert.strictEqual(blockedCtx.playSfx("action"), false);
    assert.strictEqual(blockedCtx.toggleSfx(), true);
    assert.strictEqual(blockedCtx.isSfxEnabled(), true);
    assert.strictEqual(blockedCtx.playSfx("action"), true);

    // 4) 스탯 변화 플로팅 텍스트 (+15 / -10) 검증
    assert.strictEqual(ctx.formatStatDelta(15), "+15");
    assert.strictEqual(ctx.formatStatDelta(-10), "-10");
    assert.strictEqual(ctx.formatStatDelta(0), "");

    const spawned = ctx.showStatDeltas({{ hunger: 15, happiness: -10, cleanliness: 0 }});
    assert.strictEqual(spawned.length, 2);
    assert.strictEqual(statusHosts["bar-hunger"].host.children.length, 1);
    assert.strictEqual(statusHosts["bar-hunger"].host.children[0].textContent, "+15");
    assert(statusHosts["bar-hunger"].host.children[0].className.includes("stat-delta-float positive"));
    assert.strictEqual(statusHosts["bar-happy"].host.children.length, 1);
    assert.strictEqual(statusHosts["bar-happy"].host.children[0].textContent, "-10");
    assert(statusHosts["bar-happy"].host.children[0].className.includes("stat-delta-float negative"));
    assert.strictEqual(statusHosts["bar-clean"].host.children.length, 0);

    // 5) 명예의 전당 모드 탭 ('🏆 전체' / '🎮 일반' / '🗓️ 오늘의 챌린지') 검증
    for (let i = 1; i <= 5; i++) {{
      ctx.recordLeaderboardEntry({{ name: "일반펫" + i, animal_type: "dog", age: 50 + i * 10 }}, "2026.12.0" + i);
    }}
    ctx.recordLeaderboardEntry(
      {{ name: "챌린지펫A", animal_type: "cat", age: 35, daily_mode: true, daily_date: "2026-12-22" }},
      "2026.12.22"
    );
    ctx.recordLeaderboardEntry(
      {{ name: "챌린지펫B", animal_type: "rabbit", age: 75, daily_mode: true, daily_date: "2026-12-23" }},
      "2026.12.23"
    );

    const allTop = Array.from(ctx.loadLeaderboard("all"));
    const normalTop = Array.from(ctx.loadLeaderboard("normal"));
    const dailyTop = Array.from(ctx.loadLeaderboard("daily"));
    assert.strictEqual(allTop.length, 5);
    assert.strictEqual(normalTop.length, 5);
    assert.strictEqual(dailyTop.length, 2);
    assert(normalTop.every((e) => e.mode === "normal"));
    assert(dailyTop.every((e) => e.mode === "daily"));
    assert.deepStrictEqual(dailyTop.map((e) => e.name), ["챌린지펫B", "챌린지펫A"]);
    assert(allTop.some((e) => e.name === "챌린지펫B"));

    const modalHtml = ctx.renderCollectionModal();
    assert(modalHtml.includes("🏆 전체"));
    assert(modalHtml.includes("🎮 일반"));
    assert(modalHtml.includes("🗓️ 오늘의 챌린지"));
    assert(modalHtml.includes("selectLeaderboardTab('all')"));
    assert(modalHtml.includes("selectLeaderboardTab('normal')"));
    assert(modalHtml.includes("selectLeaderboardTab('daily')"));

    ctx.selectLeaderboardTab("daily");
    const dailySectionHtml = ctx.renderLeaderboardSection({{ embedded: true }});
    assert(dailySectionHtml.includes('data-lb-active="daily"'));
    assert(dailySectionHtml.includes("챌린지펫B"));
    assert(dailySectionHtml.includes("챌린지펫A"));
    assert(!dailySectionHtml.includes("일반펫5"));

    ctx.selectLeaderboardTab("normal");
    const normalSectionHtml = ctx.renderLeaderboardSection({{ embedded: true }});
    assert(normalSectionHtml.includes('data-lb-active="normal"'));
    assert(normalSectionHtml.includes("일반펫5"));
    assert(!normalSectionHtml.includes("챌린지펫B"));

    console.log("SFX_FLOATS_HALL_TABS_OK");
    """
    run = subprocess.run(["node", "-e", script], capture_output=True, text=True, check=False)
    assert run.returncode == 0, run.stderr
    assert "SFX_FLOATS_HALL_TABS_OK" in run.stdout


# ═══════════════════════════════════════════════════════
# 8. 난이도별 밸런스 커브 및 Python/JS 엔진 일관성 검증
# ═══════════════════════════════════════════════════════


def test_difficulty_balance_decay_fatigue_cascade_and_events(monkeypatch):
    """Easy < Normal < Hard 감소량 순서, Easy 완화 피로도/연쇄 붕괴, 난이도별 이벤트 확률을 검증한다."""
    monkeypatch.setattr("game.models.random.uniform", lambda a, b: 1.0)

    # 1) 동일 성장 단계(baby 5틱, child 1틱, adult 1틱)에서 Easy < Normal < Hard 감소량 확인
    for minutes, stage_ages in (
        (5, {"easy": 0, "normal": 0, "hard": 0}),
        (1, {"easy": 15, "normal": 20, "hard": 40}),
        (1, {"easy": 60, "normal": 90, "hard": 160}),
    ):
        decays = {}
        for diff in ("easy", "normal", "hard"):
            h = Hamster(f"펫_{diff}", difficulty=diff)
            h.age = stage_ages[diff]
            h.hunger, h.happiness, h.cleanliness = 80, 80, 80
            h.tick(minutes)
            decays[diff] = 80 - h.hunger
        assert decays["easy"] < decays["normal"] < decays["hard"], (
            f"Expected easy < normal < hard decay for {stage_ages} ({minutes}m), got {decays}"
        )

    # 2) Easy 피로도 완화 (1.0 / 0.85 / 0.65 -> +20 / +17 / +13) vs Hard (1.0 / 0.7 / 0.4 -> +20 / +14 / +8)
    h_easy = Hamster("이지피로", difficulty="easy")
    h_easy.hunger = 10
    h_easy.feed()
    assert h_easy.hunger == 30
    h_easy.feed()
    assert h_easy.hunger == 47
    h_easy.feed()
    assert h_easy.hunger == 60

    h_hard = Hamster("하드피로", difficulty="hard")
    h_hard.hunger = 10
    h_hard.feed()
    assert h_hard.hunger == 30
    h_hard.feed()
    assert h_hard.hunger == 44
    h_hard.feed()
    assert h_hard.hunger == 52

    # 3) Easy 연쇄 붕괴 임계치 <= 20 (1.25x): 25에서는 미발동, 20에서는 발동
    h_easy_no_cascade = Hamster("이지25", difficulty="easy")
    h_easy_no_cascade.age = 0  # baby: 7 * 0.75 * 0.72 = 3.78 -> round = 4
    h_easy_no_cascade.hunger = h_easy_no_cascade.happiness = h_easy_no_cascade.cleanliness = 25
    h_easy_no_cascade.tick(1)
    assert h_easy_no_cascade.hunger == 21  # -4 (연쇄 미발동)

    h_easy_cascade = Hamster("이지20", difficulty="easy")
    h_easy_cascade.age = 0  # baby: base round = 4 -> 4 * 1.25 = 5
    h_easy_cascade.hunger = h_easy_cascade.happiness = h_easy_cascade.cleanliness = 20
    h_easy_cascade.tick(1)
    assert h_easy_cascade.hunger == 15  # -5 (연쇄 1.25x 발동)

    # 4) 난이도별 긍정/부정 이벤트 확률 경계 확인 (roll = 0.16 -> easy 긍정, normal 부정, hard 부정)
    monkeypatch.setattr("game.models.random.random", lambda: 0.16)
    monkeypatch.setattr("game.models.random.choice", lambda seq: seq[0])

    ev_easy = Hamster("이벤이지", difficulty="easy").generate_event()
    ev_normal = Hamster("이벤노말", difficulty="normal").generate_event()
    ev_hard = Hamster("이벤하드", difficulty="hard").generate_event()
    assert ev_easy is not None and "간식을 발견" in ev_easy
    assert ev_normal is not None and "밥을 엎었다" in ev_normal
    assert ev_hard is not None and "밥을 엎었다" in ev_hard

    # roll = 0.28 -> easy baby(0.18+0.10=0.28) 미발생, normal baby(0.15+0.12=0.27) 미발생, hard baby(0.15+0.15=0.30) 부정 발생
    monkeypatch.setattr("game.models.random.random", lambda: 0.28)
    assert Hamster("이벤이지2", difficulty="easy").generate_event() is None
    assert Hamster("이벤노말2", difficulty="normal").generate_event() is None
    ev_hard_neg = Hamster("이벤하드2", difficulty="hard").generate_event()
    assert ev_hard_neg is not None and "밥을 엎었다" in ev_hard_neg


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_python_js_difficulty_and_daily_run_parity():
    """Python Hamster와 JS engine.js의 난이도별 감소/피로도/연쇄 및 일일 챌린지 실행 결과 일치를 검증한다."""
    py_daily = Hamster("패리티", animal_type="hamster", difficulty="normal", daily_date="2026-12-22")
    actions = ["feed", "play", "clean", "feed", "play", "clean", "feed", "play", "clean", "feed"]
    py_events = []
    for act in actions:
        _, ev = perform_action(py_daily, act)
        py_events.append(ev)

    py_snapshot = {
        "hunger": py_daily.hunger,
        "happiness": py_daily.happiness,
        "cleanliness": py_daily.cleanliness,
        "age": py_daily.age,
        "is_alive": py_daily.is_alive,
        "daily_rng_state": py_daily.daily_rng_state,
        "events": py_events,
    }

    script = f"""
    const assert = require("assert");
    const engine = require({json.dumps(str(DOCS_DIR / "engine.js"))});

    // 1) Easy < Normal < Hard 감소량 순서 (baby 5틱, child 1틱, adult 1틱)
    const fixedHalf = () => 0.5; // 0.7 + 0.5 * 0.6 = 1.0
    for (const [mins, ages] of [
      [5, {{ easy: 0, normal: 0, hard: 0 }}],
      [1, {{ easy: 15, normal: 20, hard: 40 }}],
      [1, {{ easy: 60, normal: 90, hard: 160 }}],
    ]) {{
      const decays = {{}};
      for (const diff of ["easy", "normal", "hard"]) {{
        const p = engine.createPet("펫", "hamster", diff);
        p.age = ages[diff];
        p.hunger = p.happiness = p.cleanliness = 80;
        engine.tickPet(p, mins, fixedHalf);
        decays[diff] = 80 - p.hunger;
      }}
      assert(decays.easy < decays.normal && decays.normal < decays.hard, JSON.stringify(decays));
    }}

    // 2) Easy 피로도 완화 (+20 / +17 / +13) & 연쇄 붕괴 임계치 <= 20 (1.25x)
    const pe = engine.createPet("이지", "hamster", "easy");
    pe.hunger = 10;
    engine.applyCareAction(pe, "feed");
    assert.strictEqual(pe.hunger, 30);
    engine.applyCareAction(pe, "feed");
    assert.strictEqual(pe.hunger, 47);
    engine.applyCareAction(pe, "feed");
    assert.strictEqual(pe.hunger, 60);

    const pe25 = engine.createPet("이지25", "hamster", "easy");
    pe25.hunger = pe25.happiness = pe25.cleanliness = 25;
    engine.tickPet(pe25, 1, fixedHalf);
    assert.strictEqual(pe25.hunger, 21);

    const pe20 = engine.createPet("이지20", "hamster", "easy");
    pe20.hunger = pe20.happiness = pe20.cleanliness = 20;
    engine.tickPet(pe20, 1, fixedHalf);
    assert.strictEqual(pe20.hunger, 15);

    // 3) Python vs JS 일일 챌린지 10턴 시뮬레이션 완전 일치 검증
    const pySnap = {json.dumps(py_snapshot)};
    const sess = engine.createSession();
    engine.handleSessionAction(sess, {{
      action: "start",
      name: "패리티",
      animal_type: "hamster",
      difficulty: "normal",
      daily_mode: true,
      daily_date: "2026-12-22",
    }});
    const acts = {json.dumps(actions)};
    const jsEvents = [];
    for (const a of acts) {{
      sess.toast = "";
      engine.handleSessionAction(sess, {{ action: a }});
      jsEvents.push(sess.toast || null);
    }}
    const gs = engine.buildGameState(sess);
    assert.strictEqual(gs.hamster.hunger, pySnap.hunger);
    assert.strictEqual(gs.hamster.happiness, pySnap.happiness);
    assert.strictEqual(gs.hamster.cleanliness, pySnap.cleanliness);
    assert.strictEqual(gs.hamster.age, pySnap.age);
    assert.strictEqual(gs.hamster.is_alive, pySnap.is_alive);
    assert.strictEqual(gs.hamster.daily_rng_state, pySnap.daily_rng_state);
    assert.deepStrictEqual(jsEvents, pySnap.events);
    console.log("BALANCE_PARITY_OK");
    """
    run = subprocess.run(["node", "-e", script], capture_output=True, text=True, check=False)
    assert run.returncode == 0, run.stderr
    assert "BALANCE_PARITY_OK" in run.stdout
