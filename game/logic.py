"""게임 루프 & 상태 변화 로직"""

import json
import os
import tempfile
import time
from pathlib import Path

from game.models import Hamster

# 저장 디렉토리 (프로젝트 루트/data/)
SAVE_DIR = Path(__file__).resolve().parent.parent / "data"


def perform_action(hamster: Hamster, action: str) -> tuple[list[str], str | None]:
    """행동을 수행하고 시간을 경과시킨 뒤 로그 메시지 리스트를 반환한다.

    Args:
        hamster: 햄스터 인스턴스
        action: "feed", "play", "clean" 중 하나

    Returns:
        (로그 메시지 리스트, 이벤트 메시지 또는 None)
    """
    if not hamster.is_alive or action not in ("feed", "play", "clean"):
        return [], None

    logs: list[str] = []

    if action == "feed":
        msg = hamster.feed()
    elif action == "play":
        msg = hamster.play()
    else:
        msg = hamster.clean()
    if msg:
        logs.append(msg)

    tick_msg = hamster.tick()
    if tick_msg:
        logs.append(tick_msg)

    # 랜덤 이벤트
    event_msg = hamster.generate_event()
    if event_msg:
        logs.append(event_msg)

    if not hamster.check_alive():
        reason = hamster.get_death_reason()
        logs.append(f"😭 {hamster.name}이(가) {reason}(으)로 쓰러졌어요... 게임 오버!")

    return logs, event_msg


def apply_auto_decay(hamster: Hamster, last_tick_time: float) -> tuple[float, list[str]]:
    """마지막 틱 이후 경과한 분 수만큼 자동 감소를 적용한다.

    Args:
        hamster: 햄스터 인스턴스
        last_tick_time: 마지막 자동 감소 시각 (time.time())

    Returns:
        (갱신된 tick 시각, 로그 메시지 리스트)
    """
    if not hamster.is_alive:
        return last_tick_time, []

    now = time.time()
    elapsed_minutes = int((now - last_tick_time) / 60)

    if elapsed_minutes <= 0:
        return last_tick_time, []

    logs: list[str] = []
    msg = hamster.tick(elapsed_minutes)
    if msg:
        logs.append(msg)

    if not hamster.check_alive():
        reason = hamster.get_death_reason()
        logs.append(f"😭 {hamster.name}이(가) {reason}(으)로 쓰러졌어요... 게임 오버!")

    new_tick_time = last_tick_time + elapsed_minutes * 60
    return new_tick_time, logs


def create_hamster(
    name: str,
    animal_type: str = "hamster",
    difficulty: str = "normal",
    daily_date: str = "",
) -> Hamster:
    """새 동물을 생성한다."""
    return Hamster(name, animal_type, difficulty, daily_date=daily_date)


def save_inquiry(contact_type: str, email: str, message: str) -> str:
    """문의 내용을 JSON 파일에 저장한다 (atomic write)."""
    try:
        SAVE_DIR.mkdir(parents=True, exist_ok=True)
        path = SAVE_DIR / "inquiries.json"
        inquiries = []
        if path.exists():
            try:
                inquiries = json.loads(path.read_text(encoding="utf-8"))
            except (json.JSONDecodeError, OSError):
                inquiries = []
        inquiries.append({
            "type": contact_type,
            "email": email,
            "message": message,
            "created_at": time.time(),
        })
        # Atomic write: temp file → rename (POSIX atomic)
        fd, tmp_path = tempfile.mkstemp(dir=str(SAVE_DIR), suffix=".tmp")
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as f:
                json.dump(inquiries, f, ensure_ascii=False, indent=2)
            Path(tmp_path).replace(path)
        except BaseException:
            Path(tmp_path).unlink(missing_ok=True)
            raise
        return "📨 문의가 접수되었어요! 감사합니다."
    except OSError as e:
        return f"⚠️ 문의 저장 실패: {e}"
