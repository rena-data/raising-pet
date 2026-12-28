"""Deterministic PRNG Daily Challenge replay code encoder & verifier."""

from __future__ import annotations

import datetime
import re
from collections.abc import Iterable
from typing import Any

from game.logic import perform_action
from game.models import DAILY_CHALLENGE_DIFFICULTY, Hamster, hash_date_seed
from game.spec import compute_replay_score, load_game_spec

_DATE_RE = re.compile(r"^(\d{4})-(\d{2})-(\d{2})$")
_CODE_RE = re.compile(r"^([A-Z]{2})-(\d{8})-([A-Z])([A-Z])-([FPC]+)-([0-9A-F]{8})$")


def _validate_iso_date(date_str: str) -> tuple[str, str]:
    """Validate YYYY-MM-DD calendar date and return (iso_date, yyyymmdd)."""
    if not isinstance(date_str, str):
        raise ValueError("date_str must be a YYYY-MM-DD string")
    cleaned = date_str.strip()
    m = _DATE_RE.match(cleaned)
    if not m:
        raise ValueError("date_str must match YYYY-MM-DD")
    y, mo, d = int(m.group(1)), int(m.group(2)), int(m.group(3))
    datetime.date(y, mo, d)
    return cleaned, f"{y:04d}{mo:02d}{d:02d}"


def _normalize_actions(actions: str | Iterable[str]) -> str:
    """Normalize action sequence to uppercase F/P/C string."""
    spec = load_game_spec()
    action_codes: dict[str, str] = spec["replay"]["action_codes"]
    valid_codes = set(action_codes.values())
    max_actions = int(spec["replay"]["max_actions"])

    chars: list[str] = []
    if isinstance(actions, str):
        for ch in actions.strip().upper():
            if ch not in valid_codes:
                raise ValueError(f"invalid action code: {ch!r}")
            chars.append(ch)
    else:
        for item in actions:
            if not isinstance(item, str):
                raise ValueError("action item must be a string")
            raw = item.strip()
            low = raw.lower()
            up = raw.upper()
            if low in action_codes:
                chars.append(action_codes[low])
            elif up in valid_codes:
                chars.append(up)
            else:
                raise ValueError(f"invalid action: {item!r}")

    if not chars:
        raise ValueError("actions must not be empty")
    if len(chars) > max_actions:
        raise ValueError(f"actions length exceeds max ({max_actions})")
    return "".join(chars)


def _compute_checksum(prefix: str, yyyymmdd: str, pet_code: str, diff_code: str, action_seq: str) -> str:
    payload = f"{prefix}:{yyyymmdd}:{pet_code}{diff_code}:{action_seq}"
    return f"{hash_date_seed(payload):08X}"


def encode_replay_code(
    date_str: str,
    pet_type: str,
    difficulty: str,
    actions: str | Iterable[str],
) -> str:
    """Encode a deterministic Daily Challenge replay share code (`RP-YYYYMMDD-...`)."""
    spec = load_game_spec()
    replay_cfg = spec["replay"]
    prefix: str = replay_cfg["prefix"]
    animal_codes: dict[str, str] = replay_cfg["animal_codes"]
    diff_codes: dict[str, str] = replay_cfg["difficulty_codes"]

    _, yyyymmdd = _validate_iso_date(date_str)
    if pet_type not in animal_codes:
        raise ValueError(f"unsupported pet_type: {pet_type!r}")
    if difficulty not in diff_codes:
        raise ValueError(f"unsupported difficulty: {difficulty!r}")

    action_seq = _normalize_actions(actions)
    pet_code = animal_codes[pet_type]
    diff_code = diff_codes[difficulty]
    checksum = _compute_checksum(prefix, yyyymmdd, pet_code, diff_code, action_seq)
    return f"{prefix}-{yyyymmdd}-{pet_code}{diff_code}-{action_seq}-{checksum}"


def verify_daily_replay(code: str) -> dict[str, Any]:
    """Verify a Daily Challenge replay code via FNV-1a checksum and Mulberry32 replay.

    Returns `{ "valid": True, ... }` on success or `{ "valid": False, "error": ... }` on failure.
    """
    if not isinstance(code, str) or not code.strip():
        return {"valid": False, "error": "리플레이 코드가 비어 있습니다."}

    normalized = code.strip().upper()
    m = _CODE_RE.match(normalized)
    if not m:
        return {"valid": False, "error": "리플레이 코드 형식이 올바르지 않습니다."}

    spec = load_game_spec()
    replay_cfg = spec["replay"]
    expected_prefix: str = replay_cfg["prefix"]
    max_actions = int(replay_cfg["max_actions"])
    code_to_animal = {v: k for k, v in replay_cfg["animal_codes"].items()}
    code_to_diff = {v: k for k, v in replay_cfg["difficulty_codes"].items()}
    code_to_action = {v: k for k, v in replay_cfg["action_codes"].items()}

    prefix, yyyymmdd, pet_code, diff_code, action_seq, given_checksum = m.groups()
    if prefix != expected_prefix:
        return {"valid": False, "error": "지원하지 않는 코드 접두사입니다."}

    if len(action_seq) > max_actions:
        return {"valid": False, "error": f"행동 시퀀스가 최대 길이({max_actions})를 초과했습니다."}

    try:
        iso_date = f"{yyyymmdd[0:4]}-{yyyymmdd[4:6]}-{yyyymmdd[6:8]}"
        _validate_iso_date(iso_date)
    except ValueError:
        return {"valid": False, "error": "유효하지 않은 챌린지 날짜입니다."}

    pet_type = code_to_animal.get(pet_code)
    if not pet_type:
        return {"valid": False, "error": "알 수 없는 동물 코드입니다."}

    difficulty = code_to_diff.get(diff_code)
    if not difficulty:
        return {"valid": False, "error": "알 수 없는 난이도 코드입니다."}

    if difficulty != DAILY_CHALLENGE_DIFFICULTY:
        return {"valid": False, "error": "오늘의 챌린지는 보통(normal) 난이도만 검증할 수 있습니다."}

    expected_checksum = _compute_checksum(prefix, yyyymmdd, pet_code, diff_code, action_seq)
    if given_checksum != expected_checksum:
        return {"valid": False, "error": "체크섬 불일치: 코드가 위조되었거나 손상되었습니다."}

    pet = Hamster("리플레이", animal_type=pet_type, difficulty=difficulty, daily_date=iso_date)
    executed = 0
    for ch in action_seq:
        if not pet.is_alive:
            return {
                "valid": False,
                "error": "사망 이후 불필요한 행동이 포함되어 있어 위조된 리플레이입니다.",
            }
        perform_action(pet, code_to_action[ch])
        executed += 1

    evo = pet.get_evolution()
    score = compute_replay_score(pet.age, pet.peak_stat_sum, evo["branch"])

    return {
        "valid": True,
        "code": normalized,
        "date": iso_date,
        "pet_type": pet_type,
        "difficulty": difficulty,
        "actions": action_seq,
        "action_count": executed,
        "survived_turns": pet.age,
        "survival_days": pet.age,
        "score": score,
        "is_alive": pet.is_alive,
        "death_reason": "" if pet.is_alive else pet.get_death_reason(),
        "title": pet.get_title(),
        "evolution": evo,
        "final_stats": {
            "hunger": pet.hunger,
            "happiness": pet.happiness,
            "cleanliness": pet.cleanliness,
        },
        "peak_stat_sum": pet.peak_stat_sum,
        "action_counts": dict(pet.action_counts),
        "rng_end_state": pet.daily_rng_state,
        "checksum": expected_checksum,
    }
