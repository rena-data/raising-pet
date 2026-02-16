# 동물 키우기 게임

브라우저에서 즐기는 다마고치 스타일 펫 육성 게임.

## 플레이

```bash
pip install -r requirements.txt
streamlit run app.py
```

## 동물 종류

| 동물 | 설명 |
|------|------|
| 🐹 햄스터 | 통통하고 볼주머니가 귀여운 기본 캐릭터 |
| 🐰 토끼 | 긴 귀와 솜뭉치 꼬리 |
| 🐱 고양이 | 도도하고 사랑스러운 |
| 🐶 강아지 | 충성스럽고 활발한 |
| 👦 아이 | 호기심 많은 장난꾸러기 |

## 게임 규칙

- **배고픔 / 행복 / 청결** 3가지 스탯을 관리
- 시간이 지나면 스탯이 자동 감소
- 스탯이 0이 되면 게임 오버
- 난이도(쉬움/보통/어려움)에 따라 성장 속도가 달라짐
- 성장 단계: 아기 → 유아 → 청년 → 성체

## 저장 시스템

- 브라우저 localStorage 기반 (유저별 자동 격리)
- 서버에 저장 데이터가 전송되지 않음
- 여러 세이브 슬롯 지원

## 기술 스택

- **백엔드**: Python + Streamlit
- **프론트엔드**: 순수 HTML/CSS/JS (커스텀 Streamlit 컴포넌트)
- **저장**: 브라우저 localStorage
- **테스트**: pytest (35개 테스트)

## 프로젝트 구조

```
app.py                  # Streamlit 메인 앱
game/
  models.py             # 동물 상태 모델 (Hamster 클래스)
  logic.py              # 게임 로직 (행동, 자동감소, 문의 저장)
ui/
  component.py          # Streamlit 커스텀 컴포넌트 래퍼
  frontend/
    index.html          # 프론트엔드 진입점
    constants.js         # 상수, 통신, localStorage 헬퍼
    app.js              # 이벤트 핸들러, 렌더 디스패처
    screens.js          # 화면 렌더러 (시작/게임/게임오버)
    animals.js          # 동물 SVG 렌더링
    effects.js          # 애니메이션, 말풍선
    styles.css          # 전체 스타일
tests/
  test_game.py          # 유닛 테스트 (35개)
.streamlit/
  config.toml           # Streamlit 프로덕션 설정
```

## 테스트

```bash
python -m pytest tests/ -v
```
