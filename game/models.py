"""햄스터 상태 머신 모델 클래스"""

import random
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
TICK_DECAY = 7          # 1틱(1분)당 기본 감소량
MAX_AGE = 100           # 최대 수명 (턴)
INITIAL_STAT = 50       # 시작 스탯

# ── 칭호 시스템 ──────────────────────────────────────────
TITLES = [
    (100, "전설의 집사"),
    (80, "동물 마스터"),
    (60, "프로 집사"),
    (40, "베테랑 집사"),
    (25, "3일차 집사"),
    (15, "초보 집사"),
    (0, "학대범"),
]

# ── 성장 단계별 감소 배율 ────────────────────────────────
GROWTH_DECAY_MULT = {
    "baby": 0.75,
    "child": 0.95,
    "teen": 1.2,
    "adult": 1.4,
}
HARD_ADULT_DECAY_MULT = 1.6

# ── 난이도별 밸런스 설정 ─────────────────────────────────
DIFFICULTY_DECAY_MULT = {
    "easy": 0.72,
    "normal": 0.90,
    "hard": 1.0,
}

DIFFICULTY_FATIGUE = {
    "easy": (1.0, 0.85, 0.65),
    "normal": (1.0, 0.7, 0.4),
    "hard": (1.0, 0.7, 0.4),
}

DIFFICULTY_CASCADE = {
    "easy": (20, 1.25),
    "normal": (30, 1.5),
    "hard": (30, 1.5),
}

DIFFICULTY_EVENT_CHANCES = {
    "easy": {
        "baby": (0.18, 0.10),
        "child": (0.18, 0.15),
        "teen": (0.18, 0.20),
        "adult": (0.18, 0.25),
    },
    "normal": {
        "baby": (0.15, 0.12),
        "child": (0.15, 0.20),
        "teen": (0.15, 0.28),
        "adult": (0.15, 0.35),
    },
    "hard": {
        "baby": (0.15, 0.15),
        "child": (0.15, 0.25),
        "teen": (0.15, 0.35),
        "adult": (0.15, 0.45),
    },
}

# ── 난이도별 성장 단계 기준 ──────────────────────────────
DAILY_CHALLENGE_DIFFICULTY = "normal"

DIFFICULTY_GROWTH = {
    "easy": {"baby": 10, "child": 25, "teen": 50},
    "normal": {"baby": 15, "child": 40, "teen": 80},
    "hard": {"baby": 30, "child": 80, "teen": 150},
}


def hash_date_seed(seed_str: str) -> int:
    """FNV-1a 32-bit hash matching JS hashDateSeed() bit-for-bit."""
    h = 2166136261
    for ch in str(seed_str or ""):
        h ^= ord(ch)
        h = (h * 16777619) & 0xFFFFFFFF
    return h


class Mulberry32:
    """Deterministic 32-bit PRNG matching JS mulberry32() bit-for-bit."""

    def __init__(self, seed: int):
        self.state: int = int(seed) & 0xFFFFFFFF

    def random(self) -> float:
        a = (self.state + 0x6D2B79F5) & 0xFFFFFFFF
        self.state = a
        t = ((a ^ (a >> 15)) * (1 | a)) & 0xFFFFFFFF
        t = ((t + (((t ^ (t >> 7)) * (61 | t)) & 0xFFFFFFFF)) ^ t) & 0xFFFFFFFF
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296.0

    def uniform(self, low: float, high: float) -> float:
        return low + self.random() * (high - low)

    def choice(self, seq):
        return seq[int(self.random() * len(seq))]


def create_daily_rng(date_str: str, initial_state: int | None = None) -> Mulberry32:
    """Create a deterministic Mulberry32 PRNG for a daily challenge date."""
    if initial_state is not None:
        return Mulberry32(int(initial_state) & 0xFFFFFFFF)
    return Mulberry32(hash_date_seed(f"raising-pet-daily:{date_str.strip()}"))

# ── 랜덤 이벤트 ─────────────────────────────────────────
EVENTS_POSITIVE = [
    {"msg": "🍀 간식을 발견했다!", "hunger": 15, "happiness": 0, "cleanliness": 0},
    {"msg": "🐾 친구가 놀러왔다!", "hunger": 0, "happiness": 15, "cleanliness": 0},
    {"msg": "🌧️ 비가 와서 시원하다!", "hunger": 0, "happiness": 0, "cleanliness": 10},
    {"msg": "☀️ 양지에서 낮잠을 잤다!", "hunger": -5, "happiness": 10, "cleanliness": 0},
]

EVENTS_NEGATIVE = [
    {"msg": "😡 밥을 엎었다!", "hunger": -15, "happiness": 0, "cleanliness": -20},
    {"msg": "🏃 탈출을 시도했다!", "hunger": -10, "happiness": -10, "cleanliness": -10},
    {"msg": "🤒 컨디션이 안 좋다...", "hunger": -5, "happiness": -15, "cleanliness": 0},
    {"msg": "😱 악몽을 꿨다!", "hunger": 0, "happiness": -20, "cleanliness": 0},
    {"msg": "💩 진흙 놀이를 했다...", "hunger": 0, "happiness": 10, "cleanliness": -25},
    {"msg": "🍖 먹이를 물고 도망쳤다!", "hunger": 10, "happiness": 0, "cleanliness": -15},
]


class Hamster:
    """햄스터의 상태를 관리하는 상태 머신 클래스.

    상태 전이:
        ALIVE --[any stat <= 0]--> DEAD
        DEAD 상태에서는 모든 액션이 무시된다.
    """

    VALID_ANIMALS = ("hamster", "rabbit", "cat", "dog", "human")

    VALID_DIFFICULTIES = ("easy", "normal", "hard")

    def __init__(
        self,
        name: str,
        animal_type: str = "hamster",
        difficulty: str = "normal",
        daily_date: str = "",
        daily_rng_state: int | None = None,
    ):
        self.name = name
        self.animal_type = animal_type if animal_type in self.VALID_ANIMALS else "hamster"
        clean_daily = daily_date.strip() if isinstance(daily_date, str) else ""
        self.daily_date: str = clean_daily
        self.daily_mode: bool = bool(clean_daily)
        if self.daily_mode:
            self.difficulty = DAILY_CHALLENGE_DIFFICULTY
        else:
            self.difficulty = difficulty if difficulty in self.VALID_DIFFICULTIES else "normal"
        self.hunger: int = INITIAL_STAT
        self.happiness: int = INITIAL_STAT
        self.cleanliness: int = INITIAL_STAT
        self.age: int = 0               # 경과 틱 수
        self.state = HamsterState.ALIVE
        self.last_action: str = ""       # 피로도 추적
        self.consecutive_count: int = 0  # 연속 같은 액션 횟수
        self.action_history: str = ""    # F/P/C 행동 시퀀스 (리플레이 검증용)
        self.action_counts: dict[str, int] = {"feed": 0, "play": 0, "clean": 0}
        self.peak_stat_sum: int = self.hunger + self.happiness + self.cleanliness
        self._rng = (
            create_daily_rng(clean_daily, initial_state=daily_rng_state)
            if self.daily_mode
            else None
        )

    @property
    def daily_rng_state(self) -> int | None:
        return self._rng.state if self._rng is not None else None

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

    # ── 내부 헬퍼 ────────────────────────────────────────

    def _get_growth_stage(self) -> str:
        """현재 성장 단계 반환"""
        thresholds = DIFFICULTY_GROWTH.get(self.difficulty, DIFFICULTY_GROWTH["normal"])
        if self.age <= thresholds["baby"]:
            return "baby"
        if self.age <= thresholds["child"]:
            return "child"
        if self.age <= thresholds["teen"]:
            return "teen"
        return "adult"

    def _get_fatigue_multiplier(self, action: str) -> float:
        """연속 같은 액션 시 효과 감소 (난이도별 피로도 차등 적용)"""
        if action == self.last_action:
            self.consecutive_count += 1
        else:
            self.consecutive_count = 0
        self.last_action = action

        tiers = DIFFICULTY_FATIGUE.get(self.difficulty, DIFFICULTY_FATIGUE["normal"])
        if self.consecutive_count <= 0:
            return tiers[0]
        elif self.consecutive_count == 1:
            return tiers[1]
        else:
            return tiers[2]

    # ── 액션 ──────────────────────────────────────────────

    def _record_action_stat(self, action: str, code: str) -> None:
        self.action_counts[action] = self.action_counts.get(action, 0) + 1
        self.action_history += code
        self._update_peak_stat_sum()

    def _update_peak_stat_sum(self) -> None:
        total = self.hunger + self.happiness + self.cleanliness
        if total > self.peak_stat_sum:
            self.peak_stat_sum = total

    def feed(self) -> str:
        """밥 주기: hunger +ACTION_BOOST (피로도 적용)"""
        if not self.is_alive:
            return ""
        mult = self._get_fatigue_multiplier("feed")
        boost = round(ACTION_BOOST * mult)
        self.hunger = min(STAT_MAX, self.hunger + boost)
        self._record_action_stat("feed", "F")
        if mult < 1.0:
            return f"{self.name}에게 밥을 줬어요! 배고픔 +{boost} (또 밥이야... 🙄)"
        return f"{self.name}에게 밥을 줬어요! 배고픔 +{boost}"

    def play(self) -> str:
        """놀아주기: happiness +ACTION_BOOST (피로도 적용)"""
        if not self.is_alive:
            return ""
        mult = self._get_fatigue_multiplier("play")
        boost = round(ACTION_BOOST * mult)
        self.happiness = min(STAT_MAX, self.happiness + boost)
        self._record_action_stat("play", "P")
        if mult < 1.0:
            return f"{self.name}와(과) 놀아줬어요! 행복 +{boost} (같은 놀이는 지루해... 😒)"
        return f"{self.name}와(과) 놀아줬어요! 행복 +{boost}"

    def clean(self) -> str:
        """목욕하기: cleanliness +ACTION_BOOST (피로도 적용)"""
        if not self.is_alive:
            return ""
        mult = self._get_fatigue_multiplier("clean")
        boost = round(ACTION_BOOST * mult)
        self.cleanliness = min(STAT_MAX, self.cleanliness + boost)
        self._record_action_stat("clean", "C")
        if mult < 1.0:
            return f"{self.name}을(를) 깨끗이 씻겨줬어요! 청결 +{boost} (또 씻어?! 😤)"
        return f"{self.name}을(를) 깨끗이 씻겨줬어요! 청결 +{boost}"

    # ── 시간 경과 (상태 머신 전이) ────────────────────────

    def tick(self, minutes: int = 1) -> str:
        """시간 경과: 랜덤 편차 + 성장 단계 배율 + 스탯 상호작용 적용.

        Args:
            minutes: 경과된 분 수 (1분 = 1틱)

        Returns:
            로그 메시지
        """
        if not self.is_alive or minutes <= 0:
            return ""

        base_decay = TICK_DECAY * minutes

        # 성장 단계별 & 난이도별 배율
        stage = self._get_growth_stage()
        stage_mult = (
            HARD_ADULT_DECAY_MULT
            if self.difficulty == "hard" and stage == "adult"
            else GROWTH_DECAY_MULT.get(stage, 1.0)
        )
        diff_mult = DIFFICULTY_DECAY_MULT.get(self.difficulty, 0.90)
        decay_base = base_decay * stage_mult * diff_mult

        # 각 스탯별 독립적 랜덤 감소 (±30% 편차)
        rng = self._rng if self._rng is not None else random
        h_decay = round(decay_base * rng.uniform(0.7, 1.3))
        p_decay = round(decay_base * rng.uniform(0.7, 1.3))
        c_decay = round(decay_base * rng.uniform(0.7, 1.3))

        # 스탯 간 상호작용: 하나가 낮으면 연쇄 감소 (난이도별 임계치/배율 적용)
        cascade_threshold, cascade_mult = DIFFICULTY_CASCADE.get(
            self.difficulty, DIFFICULTY_CASCADE["normal"]
        )
        if self.cleanliness <= cascade_threshold:
            p_decay = round(p_decay * cascade_mult)
        if self.happiness <= cascade_threshold:
            h_decay = round(h_decay * cascade_mult)
        if self.hunger <= cascade_threshold:
            c_decay = round(c_decay * cascade_mult)

        self.hunger = max(STAT_MIN, self.hunger - h_decay)
        self.happiness = max(STAT_MIN, self.happiness - p_decay)
        self.cleanliness = max(STAT_MIN, self.cleanliness - c_decay)
        self.age += minutes

        if minutes == 1:
            return "시간이 지나 상태가 조금 감소했어요..."
        return f"⏰ {minutes}분이 지나 상태가 감소했어요..."

    def check_alive(self) -> bool:
        """상태 0 이하 또는 수명 초과 시 DEAD 전이"""
        if (
            self.hunger <= STAT_MIN
            or self.happiness <= STAT_MIN
            or self.cleanliness <= STAT_MIN
            or self.age >= MAX_AGE
        ):
            self.state = HamsterState.DEAD
        return self.is_alive

    # ── 랜덤 이벤트 ─────────────────────────────────────

    def generate_event(self) -> str | None:
        """랜덤 이벤트 생성. 성장 단계에 따라 부정 이벤트 확률 증가."""
        if not self.is_alive:
            return None

        stage = self._get_growth_stage()
        diff_chances = DIFFICULTY_EVENT_CHANCES.get(
            self.difficulty, DIFFICULTY_EVENT_CHANCES["normal"]
        )
        pos_chance, neg_chance = diff_chances.get(stage, (0.15, 0.20))

        rng = self._rng if self._rng is not None else random
        roll = rng.random()
        if roll < pos_chance:
            event = rng.choice(EVENTS_POSITIVE)
        elif roll < pos_chance + neg_chance:
            event = rng.choice(EVENTS_NEGATIVE)
        else:
            return None

        self.hunger = max(STAT_MIN, min(STAT_MAX, self.hunger + event["hunger"]))
        self.happiness = max(STAT_MIN, min(STAT_MAX, self.happiness + event["happiness"]))
        self.cleanliness = max(STAT_MIN, min(STAT_MAX, self.cleanliness + event["cleanliness"]))
        self._update_peak_stat_sum()

        changes = []
        for stat_name, key in [("배고픔", "hunger"), ("행복", "happiness"), ("청결", "cleanliness")]:
            val = event[key]
            if val != 0:
                sign = "+" if val > 0 else ""
                changes.append(f"{stat_name} {sign}{val}")

        return f"{event['msg']} ({', '.join(changes)})"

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

    def get_title(self) -> str:
        """생존 턴 수 기반 칭호 반환"""
        for threshold, title in TITLES:
            if self.age >= threshold:
                return title
        return TITLES[-1][1]

    def get_evolution(self) -> dict:
        """양육 스타일 비율 및 최고 스탯 기반 분기 진화/히든 변종 판정"""
        from game.spec import determine_evolution

        return determine_evolution(
            self.animal_type,
            self.action_counts,
            self.age,
            difficulty=self.difficulty,
            peak_stat_sum=self.peak_stat_sum,
        )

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
            "last_action": self.last_action,
            "consecutive_count": self.consecutive_count,
            "daily_mode": self.daily_mode,
            "daily_date": self.daily_date,
            "daily_rng_state": self.daily_rng_state,
            "action_history": self.action_history,
            "action_counts": dict(self.action_counts),
            "peak_stat_sum": self.peak_stat_sum,
        }

    @classmethod
    def from_dict(cls, data: dict) -> "Hamster":
        if not isinstance(data, dict):
            raise TypeError("save data must be a dict")
        name = data["name"]
        if not isinstance(name, str) or not name.strip():
            raise ValueError("hamster name must be a non-empty string")
        daily_date = data.get("daily_date", "") if data.get("daily_mode") else ""
        raw_rng_state = data.get("daily_rng_state") if daily_date else None
        rng_state: int | None = None
        if raw_rng_state is not None and not isinstance(raw_rng_state, bool):
            try:
                rng_state = int(raw_rng_state) & 0xFFFFFFFF
            except (TypeError, ValueError):
                rng_state = None
        hamster = cls(
            name,
            data.get("animal_type", "hamster"),
            data.get("difficulty", "normal"),
            daily_date=daily_date if isinstance(daily_date, str) else "",
            daily_rng_state=rng_state,
        )
        hamster.hunger = max(STAT_MIN, min(STAT_MAX, round(float(data["hunger"]))))
        hamster.happiness = max(STAT_MIN, min(STAT_MAX, round(float(data["happiness"]))))
        hamster.cleanliness = max(STAT_MIN, min(STAT_MAX, round(float(data["cleanliness"]))))
        hamster.age = max(0, int(data["age"]))
        hamster.is_alive = bool(data.get("is_alive", True))
        last_action = data.get("last_action", "")
        hamster.last_action = last_action if last_action in ("", "feed", "play", "clean") else ""
        hamster.consecutive_count = max(0, int(data.get("consecutive_count", 0)))
        raw_history = data.get("action_history", "")
        if isinstance(raw_history, str):
            hamster.action_history = "".join(ch for ch in raw_history.upper() if ch in ("F", "P", "C"))
        raw_counts = data.get("action_counts")
        if isinstance(raw_counts, dict):
            hamster.action_counts = {
                "feed": max(0, int(raw_counts.get("feed", 0) or 0)),
                "play": max(0, int(raw_counts.get("play", 0) or 0)),
                "clean": max(0, int(raw_counts.get("clean", 0) or 0)),
            }
        elif hamster.action_history:
            hamster.action_counts = {
                "feed": hamster.action_history.count("F"),
                "play": hamster.action_history.count("P"),
                "clean": hamster.action_history.count("C"),
            }
        current_sum = hamster.hunger + hamster.happiness + hamster.cleanliness
        raw_peak = data.get("peak_stat_sum")
        if raw_peak is not None and not isinstance(raw_peak, bool):
            try:
                hamster.peak_stat_sum = max(current_sum, min(STAT_MAX * 3, int(raw_peak)))
            except (TypeError, ValueError):
                hamster.peak_stat_sum = max(INITIAL_STAT * 3, current_sum)
        else:
            hamster.peak_stat_sum = max(INITIAL_STAT * 3, current_sum)
        return hamster
