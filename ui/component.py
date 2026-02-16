"""Streamlit custom component: 햄스터 키우기 JS 게임 UI

JS frontend(index.html)와 양방향 통신하는 Streamlit 컴포넌트.
- Python → JS: game_state dict (화면, 햄스터 상태, 로그 등)
- JS → Python: action dict (버튼 클릭 이벤트)
"""

from pathlib import Path

import streamlit.components.v1 as components

_FRONTEND_DIR = Path(__file__).parent / "frontend"

_component_func = components.declare_component(
    "hamster_game",
    path=str(_FRONTEND_DIR),
)


def render_game(game_state: dict, key: str = "hamster_game") -> dict | None:
    """JS 게임 UI를 렌더링하고 사용자 액션을 반환한다.

    Args:
        game_state: 게임 상태 딕셔너리
            - screen: "start" | "play" | "gameover"
            - hamster: Hamster.to_dict() 결과 (screen != "start" 일 때)
            - mood: "happy" | "normal" | "sad" | "dead"
            - logs: 활동 로그 리스트
            - inventory: 인벤토리 딕셔너리
            - death_reason: 사망 사유 (screen == "gameover" 일 때)
            - toast: 토스트 메시지 (선택)
        key: 컴포넌트 고유 키

    Returns:
        JS에서 보내온 액션 딕셔너리 또는 None
        예: {"action": "feed", "ts": 1234567890}
             {"action": "start", "name": "햄찌", "ts": ...}
    """
    result = _component_func(
        game_state=game_state,
        key=key,
        default=None,
    )
    return result
