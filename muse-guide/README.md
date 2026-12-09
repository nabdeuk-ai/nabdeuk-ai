# 뮤즈 사용설명서 · MUSE PLAYBOOK (v2)

메타 뮤즈(Meta Muse)를 실제로 써 본 기록으로 만든 **비공식 실전 가이드** 정적 웹페이지.
v2(2026-12-09)에서 공식 로고·방문자 카운터·이미지/영상 픽 10선·국내 작품 3선·납득이×뮤즈 콜라주 일러스트를 더했습니다.

- 제작: 납득이 | 쉬운 AI 연구소 (@nabdeuk_ai) · 2026-12-09
- 공개 주소: https://nabdeuk-ai.github.io/nabdeuk-ai/muse-guide/
- 배포 위치: GitHub `nabdeuk-ai/nabdeuk-ai` 리포 `muse-guide/` · GitHub Pages(branch `main`, `/ (root)`)
- 의존성: 없음. 빌드 없음. HTML/CSS/JS 3파일 + 이미지 16장(WebP, 총 750KB) + Pretendard CDN

## 파일

| 파일 | 설명 |
| --- | --- |
| `index.html` | 전 섹션 본문. 히어로·입문·프롬프트 12종·픽 10선·국내 작품·참여·테스트·FAQ |
| `styles.css` | 전체 디자인. 색·간격은 맨 위 `:root` 변수. v2 블록은 맨 아래 |
| `app.js` | 복사·필터·조립기·테스트·뽑기·스크롤 메뉴·**방문자 카운터** |
| `assets/muse-logo.svg` | muse.ai 공식 로고(공식 배포 SVG, 소개 목적) |
| `assets/*.webp` | 납득이×뮤즈 콜라주 5종 + 뮤즈 마스코트 1종 + 픽 대표 이미지 10종 |
| `assets/src/` | 원본 PNG와 X 게시물 이미지(용량 큰 원본, 배포에는 미포함) |
| `og.png` · `og-v2.png` | X·블로그 공유 카드 1200×630 (납득이×뮤즈 일러스트판). 현재 메타는 X 캐시 우회용 `og-v2.png`를 가리킴 |
| `live_desktop_v2.png` · `live_mobile_v2.png` | 실서버 1440×900 / 390×844 캡처 |
| `qa_frames`(삭제됨) | 뷰포트 검증용 임시 페이지(Jekyll 제외 회피 위해 `qa-frames.html`) |

## 방문자 카운터

- 오픈소스 무료 카운터 **Abacus**(`abacus.jasoncameron.dev`, CORS 허용·키 불필요) REST 사용
- 키: `nabdeuk-muse-guide/total`(누적) · `nabdeuk-muse-guide/d-YYYYMMDD`(KST 기준 오늘)
- 같은 탭(세션)에서는 `get`, 새 세션에서만 `hit` → 새로고침 중복 집계 방지
- 첫 요청이 404(새 키 동시 생성)면 350ms 뒤 `hit` 재시도 → `get` 폴백, 두 숫자는 독립 처리(`allSettled`)
- 실패 시 숫자를 `—`로 두고 나머지 화면은 정상 동작, 마지막 성공값은 `localStorage`에 캐시
- 오늘 키는 KST 자정에 새로 만들어짐(과거 키는 그대로 남음)

### 다른 카운터로 바꾸려면
`app.js`의 `API`·`NS`·`key` 생성부(`kstDay()`)만 교체하면 됩니다. Firebase RTDB를 쓰려면 REST `PATCH`+`GET`으로 같은 인터페이스를 만들면 됩니다.

## 내용 고치기

- 프롬프트 문구: `index.html`의 `<div class="prompt" data-prompt>`
- 픽 카드: `<article class="pick">` (카드 그림은 각 장면을 표현한 **대표 이미지**, 원본은 출처 링크)
- 국내 작품: `<article class="kr">` — 실제 `@nabdeuk_ai` 게시물 링크만 넣기
- 초대코드: `#inviteCode` (AHDNI2)
- 테스트 질문·결과: `app.js`의 `QUIZ`, `REFERENCES`

## 사실 근거

- 출시 지역 36개국·한국 미출시: 2026-12-07~09 확인(공식 페이지·고객센터)
- 영상 403(12-04) → 해제(12-05), 국내 커넥터 제약: 자체 사용 기록
- 국내 작품 3건: 실제 게시물 확인
  - 제국의 기원 1화 `status/2129096699859931168` (2026-12-05)
  - 제국의 기원 2화 `status/2129501365894520985` (2026-12-06 18:01, 8컷)
  - AI 비서 매칭 `status/2130227191141281860` (2026-12-08 18:05, 8장)
- 글로벌 픽 출처 5곳 HTTP 200 확인: museaivideo.org · shipwithmuse.live · createmyaivideo.com · okai.uz · musevideo.site
- 픽 카드 그림은 모두 새로 생성한 대표 이미지이며, 원작자 이미지를 복제하지 않았습니다.

## 수익 퍼널 카드

`index.html`의 `.links` 5장 — X · 굼로드(영문 스토어, `nabdeuk.gumroad.com`) · 크티 · 퍼블리 1호 · 유튜브.
판매자 정보(이름·연락처·주소)가 공개 노출되는 링크 허브는 2026-12-09 제거했습니다(재추가 금지).
브랜드 표기는 **`납득이 | 쉬운 AI 연구소`**로 통일(본문·메타·JSON-LD·푸터·공유 카드).

## 검증 (2026-12-09 실서버)

- 데스크톱 1440×900 · 모바일 390×844: 런타임 에러 0, 깨진 이미지 0, 가로 스크롤 0
- 카운터 실동작: 총계 0→2 증가, 오늘 키 생성값 1 표시
- 섹션 10개·픽 10·국내 3·템플릿 12·사진 밴드 3 정상 렌더
- 복사 버튼(프롬프트·조립기·초대코드) 및 3분 테스트 결과 정상

## 고지

공식 사이트가 아닌 비공식 가이드입니다(푸터에 작게 표기). Muse 로고·마스코트는 Meta의 자산이며 소개 목적으로만 사용했습니다.
