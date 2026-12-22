"""🐹 햄스터 키우기 게임 - Streamlit 메인 앱

JavaScript 커스텀 컴포넌트를 사용한 동적 UI 버전.
모든 화면(시작/플레이/게임오버)을 JS에서 렌더링하고,
사용자 액션을 Python으로 전달받아 게임 로직을 처리한다.
"""

import time

import streamlit as st

from game.logic import (
    apply_auto_decay,
    create_hamster,
    perform_action,
    save_inquiry,
)
from game.models import Hamster
from ui.component import render_game

# ── 페이지 설정 ──────────────────────────────────────────
st.set_page_config(
    page_title="동물 키우기",
    page_icon="🐾",
    layout="centered",
)

# ── 세션 상태 초기화 ─────────────────────────────────────
if "hamster" not in st.session_state:
    st.session_state.hamster = None
if "logs" not in st.session_state:
    st.session_state.logs = []
if "game_started" not in st.session_state:
    st.session_state.game_started = False
if "last_tick_time" not in st.session_state:
    st.session_state.last_tick_time = time.time()
if "inventory" not in st.session_state:
    st.session_state.inventory = {}
if "last_action_ts" not in st.session_state:
    st.session_state.last_action_ts = 0
if "toast" not in st.session_state:
    st.session_state.toast = ""
if "user_demo" not in st.session_state:
    st.session_state.user_demo = {}


def reset_game() -> None:
    """게임 상태를 초기화한다."""
    st.session_state.hamster = None
    st.session_state.logs = []
    st.session_state.game_started = False
    st.session_state.last_tick_time = time.time()
    st.session_state.inventory = {}
    st.session_state.toast = ""
    st.session_state.user_demo = {}


# ══════════════════════════════════════════════════════════
# 게임 상태 빌드 (Python → JS)
# ══════════════════════════════════════════════════════════

def build_game_state() -> dict:
    """현재 세션 상태를 JS 컴포넌트용 딕셔너리로 변환한다."""
    hamster = st.session_state.hamster

    # 시작 화면
    if not st.session_state.game_started:
        state = {"screen": "start"}
        if st.session_state.toast:
            state["toast"] = st.session_state.toast
            st.session_state.toast = ""
        return state

    # 자동 감소 적용
    if hamster.is_alive:
        new_tick, decay_logs = apply_auto_decay(
            hamster, st.session_state.last_tick_time
        )
        if decay_logs:
            st.session_state.last_tick_time = new_tick
            st.session_state.logs.extend(decay_logs)

    # 기본 데이터
    state = {
        "hamster": hamster.to_dict(),
        "mood": hamster.get_mood_key(),
        "logs": st.session_state.logs,
        "inventory": st.session_state.inventory,
        "save_meta": {
            "user_demo": st.session_state.user_demo,
        },
        "daily_mode": hamster.daily_mode,
        "daily_date": hamster.daily_date,
    }

    # 토스트 메시지 (1회성)
    if st.session_state.toast:
        state["toast"] = st.session_state.toast
        st.session_state.toast = ""

    # 게임오버 화면
    if not hamster.is_alive:
        state["screen"] = "gameover"
        state["death_reason"] = hamster.get_death_reason()
    else:
        state["screen"] = "play"

    return state


# ══════════════════════════════════════════════════════════
# 액션 핸들러 (JS → Python)
# ══════════════════════════════════════════════════════════

def handle_action(result: dict) -> bool:
    """JS에서 전달된 액션을 처리한다. rerun 필요 시 True 반환."""
    action = result.get("action")

    if action == "start":
        name = result.get("name", "").strip()
        animal_type = result.get("animal_type", "hamster")
        daily_mode = bool(result.get("daily_mode", False))
        daily_date = str(result.get("daily_date", "")).strip() if daily_mode else ""
        difficulty = "normal" if (daily_mode and daily_date) else result.get("difficulty", "normal")
        age_range = result.get("age_range", "")
        gender = result.get("gender", "")
        if name:
            st.session_state.hamster = create_hamster(
                name, animal_type, difficulty, daily_date=daily_date
            )
            st.session_state.game_started = True
            st.session_state.last_tick_time = time.time()
            if daily_mode and daily_date:
                st.session_state.logs = [
                    f"🗓️ [오늘의 챌린지 {daily_date}] {name}의 도전이 시작되었어요!"
                ]
            else:
                st.session_state.logs = [f"🎉 {name}이(가) 태어났어요! 잘 돌봐주세요!"]
            st.session_state.user_demo = {"age_range": age_range, "gender": gender}
            return True

    elif action == "restore":
        data = result.get("save_data", {})
        try:
            hamster = Hamster.from_dict(data["hamster"])
            st.session_state.hamster = hamster
            st.session_state.logs = data.get("logs", [])
            st.session_state.last_tick_time = time.time()
            st.session_state.inventory = data.get("inventory", {})
            st.session_state.user_demo = data.get("user_demo", {})
            st.session_state.game_started = True
            st.session_state.logs.append(f"📂 저장된 게임을 불러왔어요! ({hamster.name})")
            return True
        except (KeyError, TypeError, ValueError):
            st.session_state.toast = "⚠️ 저장 데이터를 불러올 수 없어요."
            return True

    elif action in ("feed", "play", "clean"):
        hamster = st.session_state.hamster
        if hamster and hamster.is_alive:
            new_logs, event_msg = perform_action(hamster, action)
            st.session_state.logs.extend(new_logs)
            if event_msg:
                st.session_state.toast = event_msg
            return True

    elif action == "contact":
        contact_type = result.get("contact_type", "")
        email = result.get("email", "")
        message = result.get("message", "")
        msg = save_inquiry(contact_type, email, message)
        st.session_state.toast = msg
        return True

    elif action == "restart":
        reset_game()
        return True

    return False


# ══════════════════════════════════════════════════════════
# 메인 렌더링
# ══════════════════════════════════════════════════════════

game_state = build_game_state()
result = render_game(game_state)

# 액션 처리 (중복 방지: 타임스탬프 비교)
if result is not None:
    ts = result.get("ts", 0)
    if ts != st.session_state.last_action_ts:
        st.session_state.last_action_ts = ts
        if handle_action(result):
            st.rerun()
