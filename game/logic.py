"""게임 루프 & 상태 변화 로직"""

import json
import os
import re
import tempfile
import time
from pathlib import Path

from game.models import Hamster

# 저장 디렉토리 (프로젝트 루트/data/)
SAVE_DIR = Path(__file__).resolve().parent.parent / "data"


def perform_action(hamster: Hamster, action: str) -> list[str]:
    """행동을 수행하고 시간을 경과시킨 뒤 로그 메시지 리스트를 반환한다.

    Args:
        hamster: 햄스터 인스턴스
        action: "feed", "play", "clean" 중 하나

    Returns:
        로그 메시지 리스트
    """
    logs: list[str] = []

    if action == "feed":
        logs.append(hamster.feed())
    elif action == "play":
        logs.append(hamster.play())
    elif action == "clean":
        logs.append(hamster.clean())

    logs.append(hamster.tick())

    if not hamster.check_alive():
        reason = hamster.get_death_reason()
        logs.append(f"😭 {hamster.name}이(가) {reason}(으)로 쓰러졌어요... 게임 오버!")

    return logs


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


def create_hamster(name: str, animal_type: str = "hamster", difficulty: str = "normal") -> Hamster:
    """새 동물을 생성한다."""
    return Hamster(name, animal_type, difficulty)


# ═══════════════════════════════════════════════════════
# 저장 / 불러오기 (다중 슬롯)
# ═══════════════════════════════════════════════════════

def migrate_old_save() -> None:
    """구 저장 파일(game_state.json)을 새 형식(save_{name}.json)으로 변환한다."""
    old_file = SAVE_DIR / "game_state.json"
    if not old_file.exists():
        return
    try:
        data = json.loads(old_file.read_text(encoding="utf-8"))
        h = data.get("hamster", {})
        name = h.get("name", "unnamed")
        new_path = SAVE_DIR / f"save_{_safe_filename(name)}.json"
        if not new_path.exists():
            if "saved_at" not in data:
                data["saved_at"] = old_file.stat().st_mtime
            new_path.write_text(
                json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8"
            )
        old_file.unlink()
    except (json.JSONDecodeError, KeyError, OSError):
        pass


def _safe_filename(name: str) -> str:
    """이름을 파일명에 안전한 문자열로 변환한다."""
    safe = re.sub(r'[^\w가-힣-]', '_', name)
    return safe[:50] if safe else "unnamed"


def _save_path(hamster_name: str) -> Path:
    """저장 파일 경로를 반환한다. (레거시 호환용)"""
    return SAVE_DIR / f"save_{_safe_filename(hamster_name)}.json"


def generate_save_filename(name: str, animal_type: str = "hamster") -> str:
    """이름 + 동물종류 기반 저장 파일명을 생성한다.

    같은 이름이라도 동물종류가 다르면 별도 파일로 저장된다.
    예: save_현석이_dog.json, save_현석이_cat.json
    """
    safe = _safe_filename(name)
    return f"save_{safe}_{animal_type}.json"


def save_game(
    hamster: Hamster,
    logs: list[str],
    last_tick_time: float,
    inventory: dict,
    save_filename: str | None = None,
    user_demo: dict | None = None,
) -> str:
    """게임 상태를 JSON 파일로 저장한다.

    Args:
        save_filename: 고유 파일명 (None이면 레거시 이름 기반 경로 사용)
        user_demo: 유저 인구통계 정보 {"age_range": str, "gender": str}
    """
    try:
        SAVE_DIR.mkdir(parents=True, exist_ok=True)
        data = {
            "hamster": hamster.to_dict(),
            "logs": logs,
            "last_tick_time": last_tick_time,
            "inventory": inventory,
            "saved_at": time.time(),
        }
        if user_demo:
            data["user_demo"] = user_demo
        if save_filename:
            path = SAVE_DIR / Path(save_filename).name
        else:
            path = _save_path(hamster.name)
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
        return f"💾 게임이 저장되었어요! ({hamster.name})"
    except OSError as e:
        return f"⚠️ 저장 실패: 파일을 쓸 수 없어요 ({e})"
    except TypeError as e:
        return f"⚠️ 저장 실패: 데이터 변환 오류 ({e})"


def list_saves() -> list[dict]:
    """저장된 게임 목록을 반환한다.

    Returns:
        [{"filename": str, "name": str, "animal_type": str, "age": int,
          "is_alive": bool, "saved_at": float}, ...]
    """
    if not SAVE_DIR.exists():
        return []
    saves = []
    for f in sorted(SAVE_DIR.glob("save_*.json"), key=lambda p: p.stat().st_mtime, reverse=True):
        try:
            data = json.loads(f.read_text(encoding="utf-8"))
            h = data["hamster"]
            saves.append({
                "filename": f.name,
                "name": h.get("name", "?"),
                "animal_type": h.get("animal_type", "hamster"),
                "age": h.get("age", 0),
                "is_alive": h.get("is_alive", True),
                "saved_at": data.get("saved_at", f.stat().st_mtime),
            })
        except (json.JSONDecodeError, KeyError, OSError):
            continue
    return saves


def load_game(filename: str | None = None) -> tuple[Hamster | None, list[str], float, dict, str, str, dict]:
    """JSON 파일에서 게임 상태를 불러온다.

    Args:
        filename: 특정 저장 파일명 (None이면 가장 최근 저장 파일)

    Returns:
        (hamster, logs, last_tick_time, inventory, 메시지, save_filename, user_demo)
        실패 시 hamster=None
    """
    try:
        if filename:
            # 경로 조작 방지: 파일명만 허용
            safe_name = Path(filename).name
            path = SAVE_DIR / safe_name
        else:
            # 가장 최근 저장 파일
            saves = list(SAVE_DIR.glob("save_*.json"))
            if not saves:
                return None, [], 0, {}, "⚠️ 저장 파일이 없어요. 새 게임을 시작해주세요!", "", {}
            path = max(saves, key=lambda p: p.stat().st_mtime)

        raw = path.read_text(encoding="utf-8")
        data = json.loads(raw)

        hamster = Hamster.from_dict(data["hamster"])
        logs = data.get("logs", [])
        last_tick_time = data.get("last_tick_time", time.time())
        inventory = data.get("inventory", {})
        user_demo = data.get("user_demo", {})

        return hamster, logs, last_tick_time, inventory, f"📂 저장된 게임을 불러왔어요! ({hamster.name})", path.name, user_demo
    except FileNotFoundError:
        return None, [], 0, {}, "⚠️ 저장 파일이 없어요. 새 게임을 시작해주세요!", "", {}
    except json.JSONDecodeError:
        return None, [], 0, {}, "⚠️ 저장 파일이 손상되었어요. 새 게임을 시작해주세요!", "", {}
    except (KeyError, TypeError) as e:
        return None, [], 0, {}, f"⚠️ 저장 데이터 형식이 올바르지 않아요 ({e})", "", {}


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


def delete_save(filename: str) -> str:
    """저장 파일을 삭제한다.

    Args:
        filename: 삭제할 파일명

    Returns:
        성공/실패 메시지
    """
    try:
        safe_name = Path(filename).name
        path = SAVE_DIR / safe_name
        if not path.exists():
            return "⚠️ 해당 저장 파일이 없어요."
        if not safe_name.startswith("save_") or not safe_name.endswith(".json"):
            return "⚠️ 올바른 저장 파일이 아니에요."
        path.unlink()
        return "🗑️ 저장 파일을 삭제했어요."
    except OSError as e:
        return f"⚠️ 삭제 실패: {e}"
