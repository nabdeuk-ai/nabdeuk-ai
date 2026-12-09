# CHEAT REEL — v1.0 Playable Core

> **RIG YOUR OWN LUCK**
> 네온 CRT 슬롯 로그라이트. 3×3 릴을 돌리고, **RIG GAUGE**가 차면 원하는 릴을 1칸 **NUDGE**해 3-MATCH를 강제로 만든다.

## 플레이 (GitHub Pages)

- https://nabdeuk-ai.github.io/nabdeuk-ai/cheat-reel/
- 언어 고정 링크: `?lang=ko` · `?lang=en` · `?lang=ja` · `?lang=zh` (예: `.../cheat-reel/?lang=ko`)
- 쿼리가 없으면 브라우저 언어를 자동 감지한다(한국어 브라우저 → 한국어).

## 실행

- 브라우저에서 `index.html`을 그대로 연다 (파일 직접 열기 OK).
- 로컬 서버로 열려면: `python3 -m http.server 8080` → `http://localhost:8080/`
- itch.io 업로드: `dist/cheat-reel-v1.0-web.zip`을 그대로 HTML 게임으로 업로드. ZIP 루트에 `index.html`이 있어야 한다.

## 조작

| 키 | 동작 |
| --- | --- |
| `SPACE` / SPIN 버튼 | 릴 스핀 |
| `R` / REROLL 버튼 | 다음 스핀 예고 리롤 |
| `1` `2` `3` | 넛지할 릴 선택 |
| `↑` `↓` | 선택한 릴을 위/아래 1칸 넛지 (토큰 필요) |
| `ESC` | 일시정지 |
| 마우스 | 모든 버튼·노드·카드 클릭, 옵션 슬라이더 드래그 |

## 게임 루프

1. **타이틀 로비** → `NEW RUN`(원정 시작) / `ARMORY`(스쿼드 커스텀) / `OPTIONS`(설정·언어)
2. **ARMORY** — 아군 3인 + 하우스 1인(VELVET). 팔레트·오라·헤드기어가 **실제 전투 스탯과 전장의 오라 색**에 반영된다.
3. **분기 맵** — 10개 노드: 일반 전투 · 엘리트 · VELVET 암시장 · 각성 제단 · WAVE 10 보스. 빛나는 노드만 이동 가능.
4. **전투**
   - `NEXT SPIN` 3칸은 **다음 스핀의 페이라인(가운데 줄)에 실제로 착지**한다. 3칸이 같으면 잭팟 확정.
   - 스핀 결과는 페이라인 3-MATCH/PAIR, 세로줄 3-MATCH로 판정. 심볼마다 다른 아군이 공격한다(검·방패·별·성배·번개·주사위·칩·777).
   - 매치마다 **콤보**가 쌓여 데미지 배율이 오르고, 화면 흔들림·히트스톱·데미지 팝업·적 피격 바운스가 발생한다.
   - 적은 실시간으로 공격 타이머가 돌아간다. 방치하면 파티 생명력이 깎인다.
5. **RIG NUDGE** — 스핀마다 게이지가 차고, 100%마다 넛지 토큰 1개. 토큰으로 릴을 1칸 밀어 페어를 3-MATCH로 완성한다.
6. **암시장** — 골드로 유물 8종 구매. 리롤 +1, 안전 미스, 잭팟 3배, 크리티컬 +8%, 골드 +40% 등 실제 패시브 적용.
7. **각성 제단** — CRIMSON PACT / STORM CHAIN / GILDED EDGE 중 1장. 중첩되며 전투 공식에 반영.

## 다국어 (EN · KO · JA · ZH-CN)

- `OPTIONS → LANGUAGE`에서 즉시 전환. 타이틀·맵·전투 HUD·상점·제단·설정·결과 화면 전체가 바뀐다.
- 첫 실행 시 브라우저 언어를 자동 감지한다.
- CJK는 **Noto Sans KR / JP / SC** (Google Fonts, OFL) 서브셋을 게임에 내장 — OS 폰트가 없어도 깨지지 않는다. UI 문자열 전체(199키 × 4언어)를 실제 사용 글자만 서브셋해 약 0.56MB.

## 폴더

```
index.html            게임 진입점 (1280×720 캔버스, DPR 대응)
js/kit.js             렌더 키트 (패널·네온 텍스트·글로우·스캔라인)
js/i18n.js            4개국어 문자열 + t()
js/game.js            상태 머신·전투·맵·상점·제단·설정·오디오
assets/               21종 컷아웃 + 배경 3종 (WebP 최적화, 5.2MB)
audio/bgm_reel.mp3    99.8초 루프 BGM
audio/sfx/*.wav       16종 합성 효과음 (클릭·스핀·정지·넛지·매치·잭팟·타격·구매·보스 등)
fonts/                Cinzel · Rajdhani · Noto KR/JP/SC 서브셋
tools/                에셋 최적화 · SFX 합성 · 폰트 서브셋 · Playwright 테스트
tools/playtest.py     전체 플레이 테스트 (콘솔 에러 0건 검증)
```

## 테스트

```bash
export LD_LIBRARY_PATH=/workspace/.tools/chlibs/usr/lib/x86_64-linux-gnu
python3 tools/playtest.py     # 옵션·언어·병기고·스핀·넛지·상점·제단·보스·패배·일시정지
python3 tools/autoplay.py     # 봇이 실제로 스핀/넛지/구매하며 두 루트 완주
```

- 콘솔 에러 0건, `NEXT SPIN` → 페이라인 일치 검증, 넛지 3-MATCH 데미지 검증, 상점 구매로 골드 감소·유물 적용 검증, 3개 런(승리·승리·패배) 상태 전이 검증.

## 크레딧 / 라이선스

- 아트: 이 프로젝트용으로 생성한 컷아웃 21종 (`work/nudge-prototype-v3/assets` 원본).
- BGM: `work/nudge-prototype-v2/audio/bgm_b_raw.mp3`.
- SFX: `tools/gen_sfx.py`로 합성 (NumPy/SciPy).
- 폰트: Cinzel, Rajdhani, Noto Sans (SIL Open Font License). `fonts/OFL.txt` 참조.
- 코드: 이 프로젝트 전용.

*v1.0 Playable Core — 2026-12-09*
