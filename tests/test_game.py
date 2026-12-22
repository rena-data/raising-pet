"""햄스터 상태 머신 & 게임 로직 테스트"""

import sys
import time
from pathlib import Path

import pytest

# 프로젝트 루트를 path에 추가
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import game.logic
from game.logic import apply_auto_decay, create_hamster, perform_action
from game.models import (
    ACTION_BOOST,
    INITIAL_STAT,
    STAT_MAX,
    STAT_MIN,
    Hamster,
    HamsterState,
)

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
    """단일 틱: 랜덤 편차(±30%) + 성장 배율(baby=0.8x) 적용"""
    h = Hamster("틱")
    h.tick()
    # baby stage: 7 * 0.8 * [0.7, 1.3] → round(3.92)~round(7.28) → 4~7
    assert STAT_MIN <= h.hunger <= INITIAL_STAT
    assert h.hunger < INITIAL_STAT  # 반드시 감소
    assert h.age == 1
    print("✅ 3-1. 단일 틱 테스트 통과")

def test_tick_multiple_minutes():
    """다중 틱: 랜덤 편차 + 성장 배율 적용"""
    h = Hamster("시간")
    h.tick(3)
    # baby stage: 7*3 * 0.8 * [0.7, 1.3] → round(11.76)~round(21.84)
    assert STAT_MIN <= h.hunger <= INITIAL_STAT
    assert h.hunger < INITIAL_STAT  # 반드시 감소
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

def test_perform_action(monkeypatch):
    """perform_action: 액션 + 틱 + 선택적 이벤트, 반환값 (logs, event_msg)"""
    monkeypatch.setattr("game.models.random.random", lambda: 0.99)  # 랜덤 이벤트 미발생으로 결정적 검증
    monkeypatch.setattr("game.models.random.uniform", lambda a, b: 1.0)
    h = create_hamster("로직")
    logs, _event_msg = perform_action(h, "feed")
    assert len(logs) >= 2  # 액션 로그 + 틱 로그 (+ 선택적 이벤트)
    assert h.hunger > INITIAL_STAT  # feed로 증가 후 tick 감소해도 여전히 초기값보다 높음
    assert h.happiness < INITIAL_STAT  # tick으로 감소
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
    """자동 감소: 3분 경과 시 랜덤 편차 적용"""
    h = Hamster("자동2")
    fake_past = time.time() - 180  # 3분 전
    _new_time, logs = apply_auto_decay(h, fake_past)
    assert h.hunger < INITIAL_STAT  # 반드시 감소
    assert h.age == 3
    assert len(logs) >= 1
    print("✅ 8-2. 자동 감소 (3분 경과) 테스트 통과")

def test_auto_decay_game_over():
    h = Hamster("자동죽음")
    h.hunger = 10
    h.happiness = 10
    h.cleanliness = 10
    fake_past = time.time() - 180  # 3분 → 각 -15
    _new_time, logs = apply_auto_decay(h, fake_past)
    assert h.is_alive is False
    assert any("게임 오버" in log for log in logs)
    print("✅ 8-3. 자동 감소 게임오버 테스트 통과")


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
    test_animal_type_default()
    test_animal_type_valid()
    test_animal_type_invalid()
    test_animal_type_serialization()
    test_animal_type_backward_compat()
    test_create_hamster_with_animal_type()

    print("\n" + "=" * 50)
    print("🎉 전체 26개 테스트 모두 통과!")
    print("=" * 50)
