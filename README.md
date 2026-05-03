# 명언 카드 (Web_app_04)

브라우저만으로 동작하는 **랜덤 명언 카드** 페이지입니다. 내장 명언과 사용자가 저장한 명언을 합쳐 무작위로 보여 주고, 복사·공유·목록 관리까지 한 화면에서 처리합니다.

## 구성 파일

| 파일 | 설명 |
|------|------|
| [index.html](index.html) | 시맨틱 마크업, 접근성 속성(`aria-*`), 스킵 링크, 폼·버튼·목록 레이아웃 |
| [style.css](style.css) | 모바일 퍼스트 스타일, 다크 모드(`prefers-color-scheme`), 명언 페이드 인 애니메이션 |
| [app.js](app.js) | 명언 풀·난수 선택·localStorage CRUD·복사·공유 로직 (IIFE) |

별도 빌드 도구나 패키지 매니저는 사용하지 않습니다.

## 실행 방법

1. [index.html](index.html)을 브라우저에서 직접 엽니다.

**참고:** `navigator.clipboard`는 보통 **보안 출처(https 또는 localhost)** 에서만 동작합니다. 파일을 `file://`로 열면 복사 버튼이 동작하지 않을 수 있습니다. 이때는 [Live Server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer) 등으로 로컬 HTTP 서버를 띄우거나 브라우저에서 허용 정책을 확인합니다.

## 주요 기능

### 명언 표시

- 코드에 포함된 **내장 명언 20개**(배열 `BUILTIN_QUOTES`)를 기본 후보로 사용합니다.
- **다음 명언** 버튼으로 `Math.random()` 기반 인덱스를 뽑습니다. 가능하면 **직전에 본 카드와 같은 인덱스는 다시 뽑지 않습니다**(연속 중복 회피).
- 새 카드가 나올 때 **페이드 인** 애니메이션(`#quotePanel`의 클래스 전환으로 CSS 재생)을 적용합니다.

### 사용자 명언 (localStorage)

- 폼으로 **명언 문구·저자**를 입력해 **내 목록에 저장**할 수 있습니다.
- 저장 형식: JSON 배열. 키는 `quoteCardUserQuotes:v1` ([app.js](app.js)의 `STORAGE_KEY`)입니다.
- 각 항목은 `{ id, text, author }` 형태이며, `id`는 `crypto.randomUUID()` 또는 타임스탬프+난수로 생성합니다.
- **삭제** 버튼으로 항목을 제거한 뒤, 남은 명언이 있으면 새로 랜덤 카드를 띄웁니다.
- **검증:** 문구와 저자는 `trim()` 후 비어 있으면 저장하지 않으며, 에러 메시지를 `#addFormError`에 표시합니다.
- **중복 방지:** 정규화한 `문구+저자` 쌍이 내장 목록 또는 저장 목록에 이미 있으면 저장하지 않습니다.

### 복사 및 공유

- **클립보드 복사:** `navigator.clipboard.writeText` 우선, 구형 환경에서는 숨김 `textarea` + `document.execCommand("copy")` 폴백.
- **공유:** `navigator.share`가 있으면 OS 공유 시트를 호출합니다. 미지원·실패 시 **X(트위터) 인텐트** URL로 새 탭을 엽니다 (`text` 및 현재 페이지 URL 인코딩).
- 결과 메시지는 `#statusRegion`에 표시됩니다 (`aria-live`로 보조 기술에도 전달).

## UI · 접근성

- **모바일 퍼스트:** 카드 `max-width` 제한, 좁은 화면에서는 주요 버튼을 세로로 쌓습니다.
- **스킵 링크:** 첫 포커스 시 본문(`#main`)으로 이동. 비포커스 상태에서는 뷰포트 밖(`left: -10000px`)에 두어 화면 좌상단에 깜빡이는 픽셀 박스가 생기지 않도록 했습니다.
- 라벨·`aria-required`·`aria-describedby`·역할 속성 등으로 폼과 상태 영역을 보조합니다.
- 명언 입력 `textarea`에는 브라우저 맞춤법 UI 간섭을 줄이기 위해 `spellcheck="false"`가 설정되어 있습니다.
- **테마:** `prefers-color-scheme: dark`에서 색 변수를 교체합니다.
- 성능 관점에서 카드에는 **backdrop-filter 블러를 사용하지 않습니다**(입력 시 합성 비용 완화).

## 코드 네비게이션

- 로직 구역은 [app.js](app.js) 주석 헤더(저장소, DOM, localStorage, 난수·표시, 복사, 공유, 폼, 이벤트, 초기화)로 구분해 두었습니다.
- 스타일 블록은 [style.css](style.css)에 섹션 주석으로 묶여 있습니다.

## 배포 및 품질 확인

정적 호스팅(GitHub Pages, Netlify, Vercel 등)에 세 파일만 올리면 됩니다.

접근성·성능 점검에는 Chrome 개발자 도구의 **Lighthouse**를 사용할 수 있습니다(측정 시 권장: 로컬 서버에서 https 또는 localhost).

## 라이선스

별도 명시 없음 — 필요 시 저장소 소유 정책에 맞게 추가하면 됩니다.
