"""햄스터 상태 머신 모델 클래스"""

from enum import Enum


class HamsterState(Enum):
    """햄스터 생존 상태"""
    ALIVE = "alive"
    DEAD = "dead"


class Mood(Enum):
    """기분 상태 (평균 스탯 기반)"""
    HAPPY = "happy"      # avg >= 70
    NORMAL = "normal"    # avg >= 40
    SAD = "sad"          # avg < 40
    DEAD = "dead"        # 사망


# 상수: 밸런스 조정 시 이곳만 수정
STAT_MIN = 0
STAT_MAX = 100
ACTION_BOOST = 20      # 액션 1회 증가량
TICK_DECAY = 7          # 1틱(1분)당 감소량
MAX_AGE = 100           # 최대 수명 (턴)
INITIAL_STAT = 50       # 시작 스탯


class Hamster:
    """햄스터의 상태를 관리하는 상태 머신 클래스.

    상태 전이:
        ALIVE --[any stat <= 0]--> DEAD
        DEAD 상태에서는 모든 액션이 무시된다.
    """

    VALID_ANIMALS = ("hamster", "rabbit", "cat", "dog", "human")

    VALID_DIFFICULTIES = ("easy", "normal", "hard")

    def __init__(self, name: str, animal_type: str = "hamster", difficulty: str = "normal"):
        self.name = name
        self.animal_type = animal_type if animal_type in self.VALID_ANIMALS else "hamster"
        self.difficulty = difficulty if difficulty in self.VALID_DIFFICULTIES else "normal"
        self.hunger: int = INITIAL_STAT
        self.happiness: int = INITIAL_STAT
        self.cleanliness: int = INITIAL_STAT
        self.age: int = 0               # 경과 틱 수
        self.state = HamsterState.ALIVE

    # ── 편의 프로퍼티 ─────────────────────────────────────

    @property
    def is_alive(self) -> bool:
        return self.state == HamsterState.ALIVE

    @is_alive.setter
    def is_alive(self, value: bool) -> None:
        self.state = HamsterState.ALIVE if value else HamsterState.DEAD

    @property
    def avg_stat(self) -> float:
        return (self.hunger + self.happiness + self.cleanliness) / 3

    # ── 액션 ──────────────────────────────────────────────

    def feed(self) -> str:
        """밥 주기: hunger +ACTION_BOOST"""
        if not self.is_alive:
            return ""
        self.hunger = min(STAT_MAX, self.hunger + ACTION_BOOST)
        return f"{self.name}에게 밥을 줬어요! 배고픔 +{ACTION_BOOST}"

    def play(self) -> str:
        """놀아주기: happiness +ACTION_BOOST"""
        if not self.is_alive:
            return ""
        self.happiness = min(STAT_MAX, self.happiness + ACTION_BOOST)
        return f"{self.name}와(과) 놀아줬어요! 행복 +{ACTION_BOOST}"

    def clean(self) -> str:
        """목욕하기: cleanliness +ACTION_BOOST"""
        if not self.is_alive:
            return ""
        self.cleanliness = min(STAT_MAX, self.cleanliness + ACTION_BOOST)
        return f"{self.name}을(를) 깨끗이 씻겨줬어요! 청결 +{ACTION_BOOST}"

    # ── 시간 경과 (상태 머신 전이) ────────────────────────

    def tick(self, minutes: int = 1) -> str:
        """시간 경과: 각 상태 -TICK_DECAY × minutes.

        Args:
            minutes: 경과된 분 수 (1분 = 1틱)

        Returns:
            로그 메시지
        """
        if not self.is_alive or minutes <= 0:
            return ""

        decay = TICK_DECAY * minutes
        self.hunger = max(STAT_MIN, self.hunger - decay)
        self.happiness = max(STAT_MIN, self.happiness - decay)
        self.cleanliness = max(STAT_MIN, self.cleanliness - decay)
        self.age += minutes

        if minutes == 1:
            return "시간이 지나 상태가 조금 감소했어요..."
        return f"⏰ {minutes}분이 지나 상태가 감소했어요... (각 -{decay})"

    def check_alive(self) -> bool:
        """상태 0 이하 또는 수명 초과 시 DEAD 전이"""
        if self.hunger <= STAT_MIN or self.happiness <= STAT_MIN or self.cleanliness <= STAT_MIN:
            self.state = HamsterState.DEAD
        elif self.age >= MAX_AGE:
            self.state = HamsterState.DEAD
        return self.is_alive

    # ── 기분 판정 ─────────────────────────────────────────

    def get_mood(self) -> str:
        """평균 상태에 따른 기분(이모지) 반환"""
        mood = self._calc_mood()
        return {"happy": "😊", "normal": "😐", "sad": "😢", "dead": "💀"}[mood]

    def get_mood_key(self) -> str:
        """그래픽 렌더링용 기분 키"""
        return self._calc_mood()

    def _calc_mood(self) -> str:
        if not self.is_alive:
            return Mood.DEAD.value
        if self.avg_stat >= 70:
            return Mood.HAPPY.value
        elif self.avg_stat >= 40:
            return Mood.NORMAL.value
        return Mood.SAD.value

    # ── 게임 오버 ─────────────────────────────────────────

    def get_death_reason(self) -> str:
        reasons = []
        if self.age >= MAX_AGE:
            reasons.append("수명")
        if self.hunger <= STAT_MIN:
            reasons.append("배고픔")
        if self.happiness <= STAT_MIN:
            reasons.append("외로움")
        if self.cleanliness <= STAT_MIN:
            reasons.append("불결함")
        return ", ".join(reasons) if reasons else "수명"

    # ── 직렬화 ────────────────────────────────────────────

    def to_dict(self) -> dict:
        return {
            "name": self.name,
            "animal_type": self.animal_type,
            "difficulty": self.difficulty,
            "hunger": self.hunger,
            "happiness": self.happiness,
            "cleanliness": self.cleanliness,
            "age": self.age,
            "is_alive": self.is_alive,
        }

    @classmethod
    def from_dict(cls, data: dict) -> "Hamster":
        hamster = cls(data["name"], data.get("animal_type", "hamster"), data.get("difficulty", "normal"))
        hamster.hunger = data["hunger"]
        hamster.happiness = data["happiness"]
        hamster.cleanliness = data["cleanliness"]
        hamster.age = data["age"]
        hamster.is_alive = data["is_alive"]
        return hamster
