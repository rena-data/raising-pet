"""Tests for Single Source of Truth spec, deterministic PRNG replay verification,
branching evolution tree, and Codex (도감) persistence.
"""

import json
import shutil
import subprocess
from pathlib import Path

import pytest

from game.logic import perform_action
from game.models import Hamster
from game.replay import encode_replay_code, verify_daily_replay
from game.spec import (
    compute_replay_score,
    determine_evolution,
    get_codex_forms,
    load_game_spec,
)

REPO_ROOT = Path(__file__).resolve().parent.parent
SHARED_SPEC_PATH = REPO_ROOT / "shared" / "game_spec.json"
DOCS_DIR = REPO_ROOT / "docs"
UI_FRONTEND_DIR = REPO_ROOT / "ui" / "frontend"


# ═══════════════════════════════════════════════════════
# 1. Single Source of Truth Spec (shared/game_spec.json)
# ═══════════════════════════════════════════════════════


def test_shared_game_spec_structure_and_codex_catalog():
    assert SHARED_SPEC_PATH.exists()
    spec = load_game_spec()
    assert spec["version"] == 1
    assert spec["replay"]["prefix"] == "RP"
    assert set(spec["replay"]["action_codes"].keys()) == {"feed", "play", "clean"}
    assert set(spec["replay"]["animal_codes"].keys()) == {
        "hamster",
        "rabbit",
        "cat",
        "dog",
        "human",
    }

    branch_ids = [b["id"] for b in spec["evolution"]["branches"]]
    assert branch_ids == ["vitality", "joy", "hygiene", "balanced"]
    rare_ids = [r["id"] for r in spec["evolution"]["rare_variants"]]
    assert rare_ids == ["golden"]

    forms = get_codex_forms()
    assert len(forms) == 25  # 5 animals * (4 branches + 1 hidden golden variant)
    assert len({f["id"] for f in forms}) == 25


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_shared_game_spec_exact_parity_with_js():
    """shared/game_spec.json matches both docs/engine.js and docs/constants.js."""
    expected_spec = load_game_spec()
    script = f"""
    const fs = require("fs");
    const vm = require("vm");
    const assert = require("assert");

    const expected = {json.dumps(expected_spec, ensure_ascii=False)};
    const engine = require({json.dumps(str(DOCS_DIR / "engine.js"))});
    assert.deepStrictEqual(engine.GAME_SPEC, expected);

    const ctx = {{
      window: {{}},
      localStorage: {{ getItem: () => null, setItem: () => {{}}, removeItem: () => {{}}, length: 0 }},
    }};
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync({json.dumps(str(DOCS_DIR / "constants.js"))}, "utf8"), ctx);
    assert.deepStrictEqual(JSON.parse(JSON.stringify(ctx.GAME_SPEC)), expected);
    console.log("SPEC_PARITY_OK");
    """
    run = subprocess.run(["node", "-e", script], capture_output=True, text=True, check=False)
    assert run.returncode == 0, run.stderr
    assert "SPEC_PARITY_OK" in run.stdout


# ═══════════════════════════════════════════════════════
# 2. Deterministic PRNG Replay Verification (Python + JS)
# ═══════════════════════════════════════════════════════


def test_python_replay_encode_and_verify_roundtrip():
    date_str = "2026-12-28"
    pet = Hamster("콩이", animal_type="hamster", difficulty="normal", daily_date=date_str)
    actions = ["feed", "play", "clean", "feed", "play", "clean", "feed", "play", "clean"]
    for act in actions:
        if not pet.is_alive:
            break
        perform_action(pet, act)

    code = encode_replay_code(date_str, pet.animal_type, pet.difficulty, pet.action_history)
    assert code.startswith("RP-20261228-HN-")

    verified = verify_daily_replay(code)
    assert verified["valid"] is True
    assert verified["date"] == date_str
    assert verified["pet_type"] == "hamster"
    assert verified["difficulty"] == "normal"
    assert verified["actions"] == pet.action_history
    assert verified["survived_turns"] == pet.age
    assert verified["survival_days"] == pet.age
    assert verified["is_alive"] == pet.is_alive
    assert verified["rng_end_state"] == pet.daily_rng_state
    assert verified["final_stats"] == {
        "hunger": pet.hunger,
        "happiness": pet.happiness,
        "cleanliness": pet.cleanliness,
    }
    assert verified["score"] == compute_replay_score(
        pet.age, pet.peak_stat_sum, verified["evolution"]["branch"]
    )


@pytest.mark.parametrize(
    "bad_code",
    [
        "",
        "   ",
        "NOT-A-REPLAY-CODE",
        "XX-20261228-HN-FPC-12345678",
        "RP-20260230-HN-FPC-12345678",  # invalid calendar date
        "RP-20261228-ZN-FPC-12345678",  # unknown animal code
        "RP-20261228-HE-FPC-12345678",  # easy difficulty disallowed in daily
        "RP-20261228-HN-FPX-12345678",  # invalid action char
        "RP-20261228-HN--12345678",     # empty actions
    ],
)
def test_verify_daily_replay_rejects_malformed_and_invalid_codes(bad_code):
    res = verify_daily_replay(bad_code)
    assert res["valid"] is False
    assert res["error"]


def test_verify_daily_replay_rejects_tampered_checksum_actions_and_post_death():
    valid_code = encode_replay_code("2026-12-28", "cat", "normal", "FPCFPCFPC")
    assert verify_daily_replay(valid_code)["valid"] is True

    # 1) Tamper checksum last char
    flipped = valid_code[:-1] + ("0" if valid_code[-1] != "0" else "1")
    res_chk = verify_daily_replay(flipped)
    assert res_chk["valid"] is False
    assert "체크섬" in res_chk["error"]

    # 2) Tamper action without updating checksum
    parts = valid_code.split("-")
    tampered_actions = "C" + parts[3][1:]
    tampered_code = f"{parts[0]}-{parts[1]}-{parts[2]}-{tampered_actions}-{parts[4]}"
    res_act = verify_daily_replay(tampered_code)
    assert res_act["valid"] is False
    assert "체크섬" in res_act["error"]

    # 3) Non-normal difficulty even with valid checksum
    easy_code = encode_replay_code("2026-12-28", "cat", "easy", "FPCFPC")
    res_diff = verify_daily_replay(easy_code)
    assert res_diff["valid"] is False
    assert "보통" in res_diff["error"]

    # 4) Trailing actions after death must be rejected
    # Feed-only spam eventually dies from loneliness/uncleanliness; append extra 'F's
    pet = Hamster("테스트", animal_type="hamster", difficulty="normal", daily_date="2026-12-28")
    while pet.is_alive and len(pet.action_history) < 100:
        perform_action(pet, "feed")
    assert not pet.is_alive
    bloated_code = encode_replay_code(
        "2026-12-28", "hamster", "normal", pet.action_history + "FF"
    )
    res_dead = verify_daily_replay(bloated_code)
    assert res_dead["valid"] is False
    assert "사망 이후" in res_dead["error"]


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_python_js_bit_exact_replay_verification_parity():
    """Python game/replay.py and JS docs/engine.js produce bit-exact replay codes & verification."""
    cases = [
        ("2026-12-28", "hamster", "FPCFPCFPCFPC"),
        ("2026-01-01", "rabbit", "FFFFPPCC"),
        ("2027-07-04", "cat", "PCPPCPFP"),
        ("2026-12-22", "dog", "CCCPPFCC"),
        ("2026-06-15", "human", "FPCFPFPC"),
    ]

    py_results = []
    code_to_action = {"F": "feed", "P": "play", "C": "clean"}
    for date_str, animal, desired_acts in cases:
        pet = Hamster("시뮬", animal_type=animal, difficulty="normal", daily_date=date_str)
        for ch in desired_acts:
            if not pet.is_alive:
                break
            perform_action(pet, code_to_action[ch])
        actual_acts = pet.action_history
        code = encode_replay_code(date_str, animal, "normal", actual_acts)
        verified = verify_daily_replay(code)
        assert verified["valid"] is True, verified
        py_results.append({"date": date_str, "animal": animal, "acts": actual_acts, "code": code, "verified": verified})

    tampered_code = py_results[0]["code"][:-1] + ("A" if py_results[0]["code"][-1] != "A" else "B")

    script = f"""
    const assert = require("assert");
    const engine = require({json.dumps(str(DOCS_DIR / "engine.js"))});
    const pyResults = {json.dumps(py_results, ensure_ascii=False)};

    for (const item of pyResults) {{
      const jsCode = engine.encodeReplayCode(item.date, item.animal, "normal", item.acts);
      assert.strictEqual(jsCode, item.code);

      const jsVer = engine.verifyDailyReplay(jsCode);
      assert.deepStrictEqual(jsVer, item.verified);
    }}

    // Verify tampered code rejection in JS too
    const badRes = engine.verifyDailyReplay({json.dumps(tampered_code)});
    assert.strictEqual(badRes.valid, false);
    assert(badRes.error.includes("체크섬"));

    // Verify session gameplay records action_history and emits verifiable replay_code
    const sess = engine.createSession();
    engine.handleSessionAction(sess, {{
      action: "start",
      name: "데일리펫",
      animal_type: "hamster",
      difficulty: "hard",
      daily_mode: true,
      daily_date: "2026-12-28",
    }});
    for (const act of ["feed", "play", "clean", "feed", "play", "clean"]) {{
      engine.handleSessionAction(sess, {{ action: act }});
    }}
    const gs = engine.buildGameState(sess);
    assert.strictEqual(gs.hamster.action_history, "FPCFPC");
    assert(gs.replay_code.startsWith("RP-20261228-HN-FPCFPC-"));
    const sessVer = engine.verifyDailyReplay(gs.replay_code);
    assert.strictEqual(sessVer.valid, true);
    assert.strictEqual(sessVer.survived_turns, gs.hamster.age);
    assert.strictEqual(sessVer.rng_end_state, gs.hamster.daily_rng_state);
    console.log("REPLAY_PARITY_OK");
    """
    run = subprocess.run(["node", "-e", script], capture_output=True, text=True, check=False)
    assert run.returncode == 0, run.stderr
    assert "REPLAY_PARITY_OK" in run.stdout


# ═══════════════════════════════════════════════════════
# 3. Branching Evolution Determination (Python + JS)
# ═══════════════════════════════════════════════════════


@pytest.mark.parametrize(
    ("counts", "age", "peak", "expected_branch", "expected_unlocked"),
    [
        ({"feed": 2, "play": 1, "clean": 1}, 4, 180, "balanced", False),
        ({"feed": 6, "play": 2, "clean": 2}, 10, 180, "vitality", True),
        ({"feed": 2, "play": 6, "clean": 2}, 10, 180, "joy", True),
        ({"feed": 2, "play": 2, "clean": 6}, 10, 180, "hygiene", True),
        ({"feed": 4, "play": 4, "clean": 4}, 12, 180, "balanced", True),
        ({"feed": 10, "play": 10, "clean": 10}, 35, 240, "golden", True),
        # Peak stat too low -> falls back to balanced instead of golden
        ({"feed": 10, "play": 10, "clean": 10}, 35, 200, "balanced", True),
    ],
)
def test_branching_evolution_determination_python(
    counts, age, peak, expected_branch, expected_unlocked
):
    evo = determine_evolution("cat", counts, age, difficulty="normal", peak_stat_sum=peak)
    assert evo["branch"] == expected_branch
    assert evo["unlocked"] is expected_unlocked
    assert evo["id"] == f"cat:{expected_branch}"
    if expected_branch == "golden":
        assert evo["rarity"] == "hidden"
        assert "황금" in evo["form_name"]
    else:
        assert evo["rarity"] == "common"


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_codex_unlocking_completion_ui_and_sw_v6():
    """Verify Codex (도감) unlocking, completion %, replay modal rendering, and sw.js v6."""
    sw_code = (DOCS_DIR / "sw.js").read_text(encoding="utf-8")
    assert 'CACHE_NAME = "raising-pet-v6"' in sw_code

    script = f"""
    const fs = require("fs");
    const vm = require("vm");
    const assert = require("assert");

    const store = new Map();
    const mockStorage = {{
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
      get length() {{ return store.size; }},
      key: (i) => Array.from(store.keys())[i] || null,
    }};

    const engine = require({json.dumps(str(DOCS_DIR / "engine.js"))});
    const ctx = {{
      window: {{ RaisingPetEngine: engine }},
      document: {{
        getElementById: () => null,
        querySelectorAll: () => [],
        addEventListener: () => {{}},
        body: {{ appendChild: () => {{}}, scrollHeight: 500 }},
      }},
      localStorage: mockStorage,
      navigator: {{ clipboard: {{ writeText: () => Promise.resolve() }} }},
      setTimeout: () => 0,
      clearTimeout: () => {{}},
      setInterval: () => 0,
      clearInterval: () => {{}},
      Date,
      Math,
      JSON,
      Number,
      String,
      Array,
      Object,
      Boolean,
      RegExp,
      console,
    }};
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync({json.dumps(str(DOCS_DIR / "constants.js"))}, "utf8"), ctx);
    vm.runInContext(fs.readFileSync({json.dumps(str(DOCS_DIR / "animals.js"))}, "utf8"), ctx);
    vm.runInContext(fs.readFileSync({json.dumps(str(DOCS_DIR / "screens.js"))}, "utf8"), ctx);

    // 1) Initial codex summary is 0%
    const initial = ctx.getCollectionSummary();
    assert.strictEqual(initial.totalEvolutionCount, 25);
    assert.strictEqual(initial.unlockedEvolutionCount, 0);
    assert.strictEqual(initial.completionPercent, 0);

    // 2) Record a vitality hamster run -> unlocks hamster:vitality & vitality title
    const r1 = ctx.recordCollectionGameOver(
      {{
        name: "먹보",
        animal_type: "hamster",
        difficulty: "normal",
        age: 18,
        hunger: 40,
        happiness: 0,
        cleanliness: 50,
        action_counts: {{ feed: 7, play: 1, clean: 1 }},
        peak_stat_sum: 190,
      }},
      "외로움"
    );
    assert.deepStrictEqual(Array.from(r1.newlyUnlockedEvolutions), ["hamster:vitality"]);
    assert.deepStrictEqual(Array.from(r1.newlyUnlockedEvoTitles), ["🍖 미식 수호자"]);

    // 3) Record a hidden golden cat run -> unlocks cat:golden & golden title
    const r2 = ctx.recordCollectionGameOver(
      {{
        name: "황금냥",
        animal_type: "cat",
        difficulty: "normal",
        age: 42,
        hunger: 0,
        happiness: 70,
        cleanliness: 70,
        action_counts: {{ feed: 14, play: 14, clean: 14 }},
        peak_stat_sum: 255,
      }},
      "배고픔"
    );
    assert.deepStrictEqual(Array.from(r2.newlyUnlockedEvolutions), ["cat:golden"]);
    assert.deepStrictEqual(Array.from(r2.newlyUnlockedEvoTitles), ["✨ 황금빛 기적의 집사"]);

    const after = ctx.getCollectionSummary();
    assert.strictEqual(after.unlockedEvolutionCount, 2);
    assert.strictEqual(after.unlockedEvoTitleCount, 2);
    assert(after.completionPercent > 0 && after.completionPercent <= 100);

    // 4) Render Codex modal & verify evolution section, completion %, and hidden golden badge
    const modalHtml = ctx.renderCollectionModal();
    assert(modalHtml.includes("분기 진화 도감"));
    assert(modalHtml.includes("전체 도감 완성도"));
    assert(modalHtml.includes("golden-unlocked"));
    assert(modalHtml.includes("🍖 미식 수호자"));
    assert(modalHtml.includes("✨ 황금빛 기적의 집사"));

    // 5) Render Replay Verification modal & result card (valid + invalid + XSS safe)
    const verifyModalHtml = ctx.renderReplayVerifyModal('<script>alert(1)</script>');
    assert(!verifyModalHtml.includes("<script>alert(1)</script>"));
    assert(verifyModalHtml.includes("replayCodeInput"));

    const code = engine.encodeReplayCode("2026-12-28", "hamster", "normal", "FPCFPCFPC");
    const verOk = engine.verifyDailyReplay(code);
    const okHtml = ctx.renderReplayVerificationResult(verOk);
    assert(okHtml.includes("공식 검증 완료"));
    assert(okHtml.includes(String(verOk.score) + "점"));

    const badHtml = ctx.renderReplayVerificationResult({{ valid: false, error: "<img src=x onerror=alert(1)>" }});
    assert(badHtml.includes("검증 실패"));
    assert(!badHtml.includes("<img src=x"));
    console.log("CODEX_AND_UI_OK");
    """
    run = subprocess.run(["node", "-e", script], capture_output=True, text=True, check=False)
    assert run.returncode == 0, run.stderr
    assert "CODEX_AND_UI_OK" in run.stdout
