"""Single Source of Truth spec loader and branching evolution rules."""

from __future__ import annotations

import json
import math
from functools import lru_cache
from pathlib import Path
from typing import Any

SPEC_PATH = Path(__file__).resolve().parent.parent / "shared" / "game_spec.json"


@lru_cache(maxsize=1)
def load_game_spec() -> dict[str, Any]:
    """Load shared/game_spec.json as the single source of truth."""
    return json.loads(SPEC_PATH.read_text(encoding="utf-8"))


def get_evolution_catalog() -> list[dict[str, Any]]:
    """Return all evolution branches + rare variants from spec."""
    spec = load_game_spec()
    evo = spec["evolution"]
    return list(evo["branches"]) + list(evo["rare_variants"])


def get_codex_forms() -> list[dict[str, Any]]:
    """Expand animals x evolution forms into the complete codex catalog."""
    spec = load_game_spec()
    animals = spec["codex"]["animals"]
    catalog = get_evolution_catalog()
    forms: list[dict[str, Any]] = []
    for animal in animals:
        for branch in catalog:
            forms.append(
                {
                    "id": f"{animal['id']}:{branch['id']}",
                    "animal": animal["id"],
                    "animal_name": animal["name"],
                    "animal_emoji": animal["emoji"],
                    "branch": branch["id"],
                    "branch_name": branch["name"],
                    "badge": branch["badge"],
                    "form_name": f"{branch['name']} {animal['name']} · {branch['form_suffix']}",
                    "title_reward": branch["title"],
                    "rarity": branch["rarity"],
                    "accent": branch["accent"],
                }
            )
    return forms


def determine_evolution(
    animal_type: str,
    action_counts: dict[str, int] | None,
    age: int,
    difficulty: str = "normal",
    peak_stat_sum: int = 150,
) -> dict[str, Any]:
    """Deterministically resolve the evolution branch or hidden golden variant.

    Matches JS `determineEvolution()` in docs/engine.js and docs/constants.js.
    """
    spec = load_game_spec()
    evo_cfg = spec["evolution"]
    animals = {a["id"]: a for a in spec["codex"]["animals"]}
    safe_animal = animal_type if animal_type in animals else "hamster"
    animal_meta = animals[safe_animal]

    counts = action_counts or {}
    feed = max(0, int(counts.get("feed", 0) or 0))
    play = max(0, int(counts.get("play", 0) or 0))
    clean = max(0, int(counts.get("clean", 0) or 0))
    total = feed + play + clean

    safe_age = max(0, int(age or 0))
    safe_peak = max(0, int(peak_stat_sum or 0))

    ratios = (
        {"feed": feed / total, "play": play / total, "clean": clean / total}
        if total > 0
        else {"feed": 0.0, "play": 0.0, "clean": 0.0}
    )

    branch_map = {b["id"]: b for b in evo_cfg["branches"]}
    rare_map = {r["id"]: r for r in evo_cfg["rare_variants"]}

    golden_rule = evo_cfg["golden_rule"]
    min_actions = int(evo_cfg["min_actions"])
    dom_threshold = float(evo_cfg["dominant_threshold"])

    # Check hidden golden variant first
    ratio_values = (ratios["feed"], ratios["play"], ratios["clean"])
    ratio_spread = max(ratio_values) - min(ratio_values)
    is_golden = (
        safe_age >= int(golden_rule["min_age"])
        and min(feed, play, clean) >= int(golden_rule["min_each_action"])
        and total > 0
        and ratio_spread <= float(golden_rule["max_ratio_spread"]) + 1e-9
        and safe_peak >= int(golden_rule["min_peak_stat_sum"])
    )

    if is_golden:
        chosen = rare_map["golden"]
        unlocked = True
    elif total < min_actions:
        chosen = branch_map["balanced"]
        unlocked = False
    else:
        if ratios["feed"] >= dom_threshold and feed >= play and feed >= clean:
            chosen = branch_map["vitality"]
        elif ratios["play"] >= dom_threshold and play > feed and play >= clean:
            chosen = branch_map["joy"]
        elif ratios["clean"] >= dom_threshold and clean > feed and clean > play:
            chosen = branch_map["hygiene"]
        else:
            chosen = branch_map["balanced"]
        unlocked = True

    return {
        "id": f"{safe_animal}:{chosen['id']}",
        "animal": safe_animal,
        "branch": chosen["id"],
        "name": chosen["name"],
        "badge": chosen["badge"],
        "form_name": f"{chosen['name']} {animal_meta['name']} · {chosen['form_suffix']}",
        "title": chosen["title"],
        "description": chosen["description"],
        "accent": chosen["accent"],
        "rarity": chosen["rarity"],
        "unlocked": unlocked,
        "difficulty": difficulty,
        "ratios": {
            "feed": int(math.floor(ratios["feed"] * 100 + 0.5)),
            "play": int(math.floor(ratios["play"] * 100 + 0.5)),
            "clean": int(math.floor(ratios["clean"] * 100 + 0.5)),
        },
    }


def compute_replay_score(age: int, peak_stat_sum: int, branch_id: str) -> int:
    """Pure-integer deterministic score formula matching JS bit-for-bit."""
    spec = load_game_spec()
    golden_bonus = int(spec["replay"]["golden_score_bonus"])
    safe_age = max(0, int(age or 0))
    safe_peak = max(0, int(peak_stat_sum or 0))
    bonus = golden_bonus if branch_id == "golden" else 0
    return safe_age * 100 + (safe_peak // 3) + bonus
