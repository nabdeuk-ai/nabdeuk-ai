# CHEAT REEL — v2.0 Web Build

> **RIG YOUR OWN LUCK**
> 네온 CRT 슬롯 × 오토배틀 × 로그라이트. 3×3 릴을 돌리고, **RIG GAUGE**가 차면 원하는 릴을 1칸 **NUDGE**해 3-MATCH를 강제로 만든다.

## 플레이 (GitHub Pages)

- https://nabdeuk-ai.github.io/nabdeuk-ai/cheat-reel/
- 언어 고정 링크: `?lang=ko` · `?lang=en` · `?lang=ja` · `?lang=zh` (예: `.../cheat-reel/?lang=ko`)
- 쿼리가 없으면 브라우저 언어를 자동 감지한다(한국어 브라우저 → 한국어).

## 실행

- 브라우저에서 `index.html`을 그대로 연다 (파일 직접 열기 OK).
- 로컬 서버: `python3 -m http.server 8080` → `http://localhost:8080/`
- itch.io 업로드: `dist/cheat-reel-v2.0-web.zip`을 그대로 HTML 게임으로 업로드. ZIP 루트에 `index.html`이 있어야 한다.

## v2.0 핵심 변경

### 게임성
1. **첫 1분 777 보장** — 시작 넛지 토큰 1개. Wave 1 세 번째 스핀은 `[SEVEN][SEVEN][CHIP]` + 3열 하단 SEVEN으로 고정되고, 그 스핀은 **넛지 대기** 상태로 멈춘다. ▲ 한 번으로 777 잭팟을 직접 완성한다. 첫 전투 적 HP 3×123, 클리어 회복 +20(이후 +15), 1전투 한정 적 피해 ×0.8.
2. **빈 스핀 제로화** — 무매치여도 페이라인 3심볼이 기본 타격/회복(CHIP FIRE)을 넣는다.
3. **치트 불릿타임** — 릴을 조준(호버·탭·1~3키)하는 동안 `timeScale 0.18`, 최대 4.5초, 120ms 이징. 3-MATCH 0.35×450ms, 777 0.25×900ms, 보스 처치 0.3×1200ms 슬로모션.
4. **넛지 손맛** — 열 이동 140ms `ease-out-back` 보간 + 오버슈트 + 고스트 + 성공 금색 링.
5. **교차 치트 핸드 3종** — 3×3에 BLADE+STORM+SIGIL이 모이면 ×1.9, AEGIS+GRAIL+CHIP이면 ×1.4+회복 14, DICE+SEVEN이면 모든 타격 2회 발동.
6. **판정·연출 일치** — SEVEN **페어**에는 777 오버레이/크리티컬음이 나오지 않는다. 세로 열 3-MATCH도 350ms 하이라이트에 포함. 페어 넛지는 `넛지 → 페어`, 3-MATCH/열 3-MATCH만 `넛지 → 3-MATCH`. 히트스톱은 `S.hitstop`으로 통일, 데미지 숫자는 `dt` 기반(120Hz 화면에서도 1초 유지).
7. **보스 3페이즈 룰 브레이킹** — P1 예고 1칸 차폐 → P2 넛지 방향 반전 → P3 골드 압류 심볼(매치 시 골드 15% 강탈).
8. **상점 2회 · 제단 2회** — 맵 노드 4·7 상점, 5·9 제단. 1런에서 유물 8칸·각성 중첩을 실제로 쌓을 수 있다. 상점 첫 리롤 무료.

### 디자인
- 8심볼 **8색 1:1**(중복 3쌍 해소) + 잉크·에나멜/금속 타일 재질 + 릴 뒤 방사형 글로우.
- 라벨 최소 12px(PC 1280×720 기준), 숫자/DOWN/HP바 레인 분리, 결과창이 릴을 덮지 않음.
- 병기고: **색 띠(새시)** 와 **헤드기어(가면·뿔·베일)** 가 캐릭터에 실제로 그려지고 수치도 반영. 캐릭터별 스탯/스쿼드 스탯 분리 표기.
- 릴 회전: 열별 감속·정지 + 정지음 3피치 + 60ms 스케일 바운스. 피격 3단(임팩트·잔상·감쇠) + `CRIT` 라벨. 캐릭터 절차형 호흡/전진/바운스.
- **모바일 세로 풀스크린**: `100dvh` 꽉 채움, 3분할(상단 HUD·적 / 중앙 3×3 릴 / 하단 큰 스핀·넛지), 키보드 힌트 숨김. 아이폰 390×844 · 폴드6 커버(374×844 CSS) · 폴드6 펼침(1856×2160) 검증.
- 안드로이드 웹 햅틱(`navigator.vibrate`) — 스핀 정지·넛지·크리·777. 옵션에서 ON/OFF, 미지원 기기 무오류.

## 조작

| 키 | 동작 |
| --- | --- |
| `SPACE` / SPIN 버튼 | 릴 스핀 |
| `R` / REROLL 버튼 | 다음 스핀 예고 리롤 |
| `1` `2` `3` | 넛지할 릴 선택(불릿타임 진입) |
| `↑` `↓` | 선택한 릴을 위/아래 1칸 넛지 (토큰 필요) |
| `C` | 조작 도감(심볼·핸드·유물) |
| `ESC` | 일시정지 / 도감 닫기 |
| 마우스·터치 | 모든 버튼·노드·카드, 릴 탭으로 열 선택 |

모바일에서는 릴을 탭해 열을 고르고 하단 큰 ▲▼ 로 넛지한다.

## 폴더

```
index.html            게임 진입점 (동적 캔버스, DPR 대응, 100dvh)
js/kit.js             렌더 키트 (패널·네온 텍스트·심볼 타일·글로우·스캔라인)
js/i18n.js            4개국어 문자열 + t() / symLabel() / itemName()
js/game.js            상태 머신·전투·핸드·보스 페이즈·맵·상점·제단·설정·오디오
js/ui1.js             데스크톱 레이아웃 (1280×720)
js/ui2.js             폰 세로 레이아웃 + 도감 + 렌더 디스패치
assets/               21종 컷아웃 + 배경 3종 (WebP)
audio/bgm_reel.mp3    99.8초 루프 BGM
audio/sfx/*.wav       16종 합성 효과음
fonts/                Cinzel · Rajdhani · Noto KR/JP/SC 서브셋
tools/                에셋 최적화 · SFX · 폰트 서브셋 · Playwright 검증
```

## 테스트 (v2.0)

```bash
export LD_LIBRARY_PATH=/workspace/.tools/chlibs/usr/lib/x86_64-linux-gnu
python3 tools/verify_v2.py      # 첫 3스핀 777 / 페어 무연출 / 열 하이라이트 / 핸드 / 불릿타임 / 보스 3페이즈 / HUD 리셋
python3 tools/autoplay_v2.py    # 봇 완주 2루트 (상점 루트 · 제단 루트) → 승리 확인
python3 tools/verify_layout.py  # 6개 뷰포트에서 모든 히트 영역이 캔버스 안에 있는지
python3 tools/shots_final_v2.py # 1920×1080 · 390×844 · 폴드6 커버 · 폴드6 펼침 스크린샷
```

## 크레딧 / 라이선스

- 아트: 이 프로젝트용으로 생성한 컷아웃 21종.
- BGM: `work/nudge-prototype-v2/audio/bgm_b_raw.mp3`.
- SFX: `tools/gen_sfx.py`로 합성 (NumPy/SciPy).
- 폰트: Cinzel, Rajdhani, Noto Sans (SIL Open Font License). `fonts/OFL.txt` 참조.
- 코드: 이 프로젝트 전용.

*v2.0 — 2026-12-09*
