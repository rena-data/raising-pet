"""햄스터 상태 머신 & 게임 로직 테스트"""

import sys
import time
from pathlib import Path

import pytest

# 프로젝트 루트를 path에 추가
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from game.models import (
    INITIAL_STAT,
    STAT_MAX,
    STAT_MIN,
    ACTION_BOOST,
    TICK_DECAY,
    Hamster,
    HamsterState,
)
import game.logic
from game.logic import apply_auto_decay, create_hamster, load_game, perform_action, save_game, list_saves, delete_save, SAVE_DIR


# ═══════════════════════════════════════════════════════
# 테스트 격리: 임시 디렉토리 사용 (사용자 데이터 보호)
# ═══════════════════════════════════════════════════════

@pytest.fixture(autouse=True)
def isolated_save_dir(tmp_path, monkeypatch):
    """모든 테스트가 임시 디렉토리를 사용하여 실제 저장 파일에 영향 없음."""
    monkeypatch.setattr(game.logic, "SAVE_DIR", tmp_path)


# ═══════════════════════════════════════════════════════
# 1. 초기 상태 테스트
# ═══════════════════════════════════════════════════════

def test_initial_state():
    h = Hamster("테스트")
    assert h.name == "테스트"
    assert h.hunger == INITIAL_STAT
    assert h.happiness == INITIAL_STAT
    assert h.cleanliness == INITIAL_STAT
    assert h.age == 0
    assert h.state == HamsterState.ALIVE
    assert h.is_alive is True
    print("✅ 1. 초기 상태 테스트 통과")


# ═══════════════════════════════════════════════════════
# 2. 액션 테스트
# ═══════════════════════════════════════════════════════

def test_feed():
    h = Hamster("먹보")
    h.feed()
    assert h.hunger == INITIAL_STAT + ACTION_BOOST
    assert h.happiness == INITIAL_STAT  # 다른 스탯 불변
    print("✅ 2-1. feed() 테스트 통과")

def test_play():
    h = Hamster("놀보")
    h.play()
    assert h.happiness == INITIAL_STAT + ACTION_BOOST
    assert h.hunger == INITIAL_STAT
    print("✅ 2-2. play() 테스트 통과")

def test_clean():
    h = Hamster("깔끔이")
    h.clean()
    assert h.cleanliness == INITIAL_STAT + ACTION_BOOST
    assert h.hunger == INITIAL_STAT
    print("✅ 2-3. clean() 테스트 통과")

def test_stat_max_cap():
    h = Hamster("맥스")
    h.hunger = 95
    h.feed()
    assert h.hunger == STAT_MAX  # 100 초과 방지
    print("✅ 2-4. 최대값 100 캡 테스트 통과")

def test_dead_hamster_ignores_actions():
    h = Hamster("죽은척")
    h.state = HamsterState.DEAD
    result = h.feed()
    assert result == ""
    assert h.hunger == INITIAL_STAT  # 변하지 않음
    print("✅ 2-5. 사망 상태 액션 무시 테스트 통과")


# ═══════════════════════════════════════════════════════
# 3. 틱(시간 경과) 테스트
# ═══════════════════════════════════════════════════════

def test_tick_single():
    h = Hamster("틱")
    h.tick()
    assert h.hunger == INITIAL_STAT - TICK_DECAY
    assert h.happiness == INITIAL_STAT - TICK_DECAY
    assert h.cleanliness == INITIAL_STAT - TICK_DECAY
    assert h.age == 1
    print("✅ 3-1. 단일 틱 테스트 통과")

def test_tick_multiple_minutes():
    h = Hamster("시간")
    h.tick(3)
    expected = INITIAL_STAT - TICK_DECAY * 3
    assert h.hunger == expected
    assert h.happiness == expected
    assert h.cleanliness == expected
    assert h.age == 3
    print("✅ 3-2. 다중 분 틱 테스트 통과")

def test_tick_min_cap():
    h = Hamster("바닥")
    h.hunger = 3
    h.tick()
    assert h.hunger == STAT_MIN  # 0 미만 방지
    print("✅ 3-3. 최소값 0 캡 테스트 통과")

def test_tick_dead_ignored():
    h = Hamster("죽음")
    h.state = HamsterState.DEAD
    result = h.tick()
    assert result == ""
    assert h.age == 0
    print("✅ 3-4. 사망 상태 틱 무시 테스트 통과")


# ═══════════════════════════════════════════════════════
# 4. 상태 전이 (게임 오버) 테스트
# ═══════════════════════════════════════════════════════

def test_game_over_hunger():
    h = Hamster("배고파")
    h.hunger = 0
    h.check_alive()
    assert h.state == HamsterState.DEAD
    assert "배고픔" in h.get_death_reason()
    print("✅ 4-1. 배고픔 게임오버 테스트 통과")

def test_game_over_happiness():
    h = Hamster("외로워")
    h.happiness = 0
    h.check_alive()
    assert h.state == HamsterState.DEAD
    assert "외로움" in h.get_death_reason()
    print("✅ 4-2. 외로움 게임오버 테스트 통과")

def test_game_over_cleanliness():
    h = Hamster("더러워")
    h.cleanliness = 0
    h.check_alive()
    assert h.state == HamsterState.DEAD
    assert "불결함" in h.get_death_reason()
    print("✅ 4-3. 불결함 게임오버 테스트 통과")

def test_game_over_multiple_reasons():
    h = Hamster("종합")
    h.hunger = 0
    h.happiness = 0
    h.check_alive()
    reason = h.get_death_reason()
    assert "배고픔" in reason and "외로움" in reason
    print("✅ 4-4. 복합 사유 게임오버 테스트 통과")


# ═══════════════════════════════════════════════════════
# 5. 기분 판정 테스트
# ═══════════════════════════════════════════════════════

def test_mood():
    h = Hamster("기분")
    h.hunger, h.happiness, h.cleanliness = 80, 80, 80
    assert h.get_mood_key() == "happy"
    assert h.get_mood() == "😊"

    h.hunger, h.happiness, h.cleanliness = 50, 50, 50
    assert h.get_mood_key() == "normal"
    assert h.get_mood() == "😐"

    h.hunger, h.happiness, h.cleanliness = 20, 20, 20
    assert h.get_mood_key() == "sad"
    assert h.get_mood() == "😢"

    h.state = HamsterState.DEAD
    assert h.get_mood_key() == "dead"
    assert h.get_mood() == "💀"
    print("✅ 5. 기분 판정 테스트 통과")


# ═══════════════════════════════════════════════════════
# 6. 직렬화 테스트
# ═══════════════════════════════════════════════════════

def test_serialization():
    h = Hamster("저장")
    h.hunger, h.happiness, h.cleanliness, h.age = 77, 33, 55, 10
    d = h.to_dict()
    h2 = Hamster.from_dict(d)
    assert h2.name == "저장"
    assert h2.hunger == 77
    assert h2.happiness == 33
    assert h2.cleanliness == 55
    assert h2.age == 10
    assert h2.is_alive is True
    print("✅ 6. 직렬화/역직렬화 테스트 통과")


# ═══════════════════════════════════════════════════════
# 7. 게임 로직 (perform_action) 테스트
# ═══════════════════════════════════════════════════════

def test_perform_action():
    h = create_hamster("로직")
    logs = perform_action(h, "feed")
    assert len(logs) == 2  # 액션 로그 + 틱 로그
    assert h.hunger == INITIAL_STAT + ACTION_BOOST - TICK_DECAY
    assert h.happiness == INITIAL_STAT - TICK_DECAY
    print("✅ 7. perform_action() 테스트 통과")


# ═══════════════════════════════════════════════════════
# 8. 자동 감소 (시간 기반) 테스트
# ═══════════════════════════════════════════════════════

def test_auto_decay_no_elapsed():
    h = Hamster("자동")
    now = time.time()
    new_time, logs = apply_auto_decay(h, now)
    assert new_time == now
    assert logs == []
    assert h.hunger == INITIAL_STAT  # 변화 없음
    print("✅ 8-1. 자동 감소 (경과 없음) 테스트 통과")

def test_auto_decay_elapsed():
    h = Hamster("자동2")
    fake_past = time.time() - 180  # 3분 전
    new_time, logs = apply_auto_decay(h, fake_past)
    assert h.hunger == INITIAL_STAT - TICK_DECAY * 3
    assert h.age == 3
    assert len(logs) >= 1
    print("✅ 8-2. 자동 감소 (3분 경과) 테스트 통과")

def test_auto_decay_game_over():
    h = Hamster("자동죽음")
    h.hunger = 10
    h.happiness = 10
    h.cleanliness = 10
    fake_past = time.time() - 180  # 3분 → 각 -15
    new_time, logs = apply_auto_decay(h, fake_past)
    assert h.is_alive is False
    assert any("게임 오버" in log for log in logs)
    print("✅ 8-3. 자동 감소 게임오버 테스트 통과")


# ═══════════════════════════════════════════════════════
# 10. 저장 / 불러오기 테스트
# ═══════════════════════════════════════════════════════

def test_save_and_load():
    h = Hamster("저장테스트")
    h.hunger, h.happiness, h.cleanliness, h.age = 80, 60, 40, 5
    logs = ["테스트 로그1", "테스트 로그2"]
    tick_time = time.time() - 120
    inventory = {"해바라기씨": 3}

    msg = save_game(h, logs, tick_time, inventory)
    assert "저장되었어요" in msg

    loaded, loaded_logs, loaded_tick, loaded_inv, load_msg, _, _ = load_game("save_저장테스트.json")
    assert loaded is not None
    assert loaded.name == "저장테스트"
    assert loaded.hunger == 80
    assert loaded.happiness == 60
    assert loaded.cleanliness == 40
    assert loaded.age == 5
    assert loaded_logs == ["테스트 로그1", "테스트 로그2"]
    assert abs(loaded_tick - tick_time) < 0.01
    assert loaded_inv == {"해바라기씨": 3}
    assert "불러왔어요" in load_msg
    print("✅ 10-1. 저장/불러오기 왕복 테스트 통과")


def test_load_no_file():
    loaded, _, _, _, msg, _, _ = load_game()
    assert loaded is None
    assert "저장 파일이 없어요" in msg
    print("✅ 10-2. 파일 없을 때 불러오기 테스트 통과")


def test_load_corrupt_json():
    save_dir = game.logic.SAVE_DIR
    save_dir.mkdir(parents=True, exist_ok=True)
    corrupt_file = save_dir / "save_corrupt.json"
    corrupt_file.write_text("{invalid json!!!", encoding="utf-8")
    loaded, _, _, _, msg, _, _ = load_game("save_corrupt.json")
    assert loaded is None
    assert "손상되었어요" in msg
    print("✅ 10-3. 손상된 JSON 불러오기 테스트 통과")


def test_load_missing_keys():
    save_dir = game.logic.SAVE_DIR
    save_dir.mkdir(parents=True, exist_ok=True)
    bad_file = save_dir / "save_badkeys.json"
    bad_file.write_text('{"foo": "bar"}', encoding="utf-8")
    loaded, _, _, _, msg, _, _ = load_game("save_badkeys.json")
    assert loaded is None
    assert "올바르지 않아요" in msg
    print("✅ 10-4. 잘못된 데이터 형식 불러오기 테스트 통과")


def test_save_dead_hamster():
    h = Hamster("죽은햄스터")
    h.state = HamsterState.DEAD
    h.hunger = 0
    msg = save_game(h, ["게임 오버"], time.time(), {})
    assert "저장되었어요" in msg

    loaded, _, _, _, _, _, _ = load_game("save_죽은햄스터.json")
    assert loaded is not None
    assert loaded.is_alive is False
    print("✅ 10-5. 사망 상태 저장/불러오기 테스트 통과")


def test_list_saves():
    h1 = Hamster("햄찌", "hamster")
    h1.hunger, h1.happiness, h1.cleanliness, h1.age = 80, 70, 60, 3
    save_game(h1, [], time.time(), {})

    h2 = Hamster("토순이", "rabbit")
    h2.hunger, h2.happiness, h2.cleanliness, h2.age = 90, 85, 75, 7
    save_game(h2, [], time.time(), {})

    saves = list_saves()
    assert len(saves) >= 2
    names = [s["name"] for s in saves]
    assert "햄찌" in names
    assert "토순이" in names
    for s in saves:
        assert "filename" in s
        assert "animal_type" in s
        assert "age" in s
        assert "is_alive" in s
        assert "saved_at" in s
    print("✅ 10-6. list_saves() 테스트 통과")


def test_delete_save():
    h = Hamster("삭제대상")
    save_game(h, [], time.time(), {})

    save_dir = game.logic.SAVE_DIR
    save_file = save_dir / "save_삭제대상.json"
    assert save_file.exists()

    msg = delete_save("save_삭제대상.json")
    assert "삭제했어요" in msg
    assert not save_file.exists()

    msg2 = delete_save("save_없는파일.json")
    assert "없어요" in msg2

    msg3 = delete_save("notasave.txt")
    assert "없어요" in msg3
    print("✅ 10-7. delete_save() 테스트 통과")


def test_load_specific_file():
    h1 = Hamster("첫번째")
    h1.hunger = 80
    save_game(h1, ["로그1"], time.time(), {})

    h2 = Hamster("두번째")
    h2.hunger = 30
    save_game(h2, ["로그2"], time.time(), {})

    loaded, _, _, _, msg, _, _ = load_game("save_첫번째.json")
    assert loaded is not None
    assert loaded.name == "첫번째"
    assert loaded.hunger == 80
    print("✅ 10-8. 특정 파일 불러오기 테스트 통과")


# ═══════════════════════════════════════════════════════
# 11. 동물 타입 테스트
# ═══════════════════════════════════════════════════════

def test_animal_type_default():
    h = Hamster("기본")
    assert h.animal_type == "hamster"
    print("✅ 11-1. 기본 동물 타입 테스트 통과")


def test_animal_type_valid():
    for animal in ("hamster", "rabbit", "cat", "dog", "human"):
        h = Hamster("동물", animal)
        assert h.animal_type == animal
    print("✅ 11-2. 유효한 동물 타입 테스트 통과")


def test_animal_type_invalid():
    h = Hamster("잘못된", "dragon")
    assert h.animal_type == "hamster"  # 잘못된 타입은 hamster로 기본값
    print("✅ 11-3. 잘못된 동물 타입 기본값 테스트 통과")


def test_animal_type_serialization():
    h = Hamster("토끼", "rabbit")
    d = h.to_dict()
    assert d["animal_type"] == "rabbit"
    h2 = Hamster.from_dict(d)
    assert h2.animal_type == "rabbit"
    print("✅ 11-4. 동물 타입 직렬화 테스트 통과")


def test_animal_type_backward_compat():
    data = {
        "name": "옛날햄스터",
        "hunger": 50, "happiness": 50, "cleanliness": 50,
        "age": 5, "is_alive": True,
    }
    h = Hamster.from_dict(data)
    assert h.animal_type == "hamster"  # animal_type 없으면 hamster
    print("✅ 11-5. 동물 타입 하위호환 테스트 통과")


def test_create_hamster_with_animal_type():
    h = create_hamster("강아지", "dog")
    assert h.name == "강아지"
    assert h.animal_type == "dog"
    assert h.is_alive is True
    print("✅ 11-6. create_hamster 동물 타입 테스트 통과")


def test_save_load_with_animal_type():
    h = Hamster("고양이", "cat")
    h.hunger, h.happiness, h.cleanliness = 70, 80, 90
    msg = save_game(h, ["고양이 생성"], time.time(), {})
    assert "저장되었어요" in msg

    loaded, _, _, _, _, _, _ = load_game("save_고양이.json")
    assert loaded is not None
    assert loaded.animal_type == "cat"
    assert loaded.name == "고양이"
    print("✅ 11-7. 동물 타입 저장/불러오기 테스트 통과")


# ═══════════════════════════════════════════════════════
# 실행
# ═══════════════════════════════════════════════════════

if __name__ == "__main__":
    test_initial_state()
    test_feed()
    test_play()
    test_clean()
    test_stat_max_cap()
    test_dead_hamster_ignores_actions()
    test_tick_single()
    test_tick_multiple_minutes()
    test_tick_min_cap()
    test_tick_dead_ignored()
    test_game_over_hunger()
    test_game_over_happiness()
    test_game_over_cleanliness()
    test_game_over_multiple_reasons()
    test_mood()
    test_serialization()
    test_perform_action()
    test_auto_decay_no_elapsed()
    test_auto_decay_elapsed()
    test_auto_decay_game_over()
    test_save_and_load()
    test_load_no_file()
    test_load_corrupt_json()
    test_load_missing_keys()
    test_save_dead_hamster()
    test_list_saves()
    test_delete_save()
    test_load_specific_file()
    test_animal_type_default()
    test_animal_type_valid()
    test_animal_type_invalid()
    test_animal_type_serialization()
    test_animal_type_backward_compat()
    test_create_hamster_with_animal_type()
    test_save_load_with_animal_type()

    print("\n" + "=" * 50)
    print("🎉 전체 35개 테스트 모두 통과!")
    print("=" * 50)
