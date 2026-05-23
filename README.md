# JVIBE R-Paper (감성 롤링페이퍼) 개발 기술 명세서 (README.md)

`JVIBE R-Paper`는 방문객들이 마음을 담은 따뜻한 메시지를 남기고, 칠판 위에 붙여진 입체적인 포스트잇처럼 자유롭게 메모를 나누며, 6가지 풍부한 감성 테마에 맞춰 시각적인 치유를 경험할 수 있는 웹 기반의 입체 롤링페이퍼 서비스입니다.

본 문서는 프로젝트의 전체 아키텍처, 디렉토리 구조, 주요 기능 구현 원리와 개발 과정에서 겪었던 크리티컬한 트러블슈팅 내역을 상세히 기록한 개발자용 README 사양서입니다.

---

## 🚀 1. 기술 스택 (Tech Stack)

### 프론트엔드 (Frontend)
* **Core**: Semantic HTML5, Vanilla JavaScript (ES6+)
* **Styling**: Vanilla CSS3
  * 6가지 감성 테마별 맞춤 변수 정의 (CSS Custom Properties)
  * 글래스모피즘(Glassmorphism) 및 반응형 가로 4열 그리드
  * 데스크톱 및 모바일 기기를 완벽히 지원하는 정교한 미디어 쿼리
* **Icons**: Lucide Icons (CDN)

### 백엔드 & DB (Backend & Database)
* **Language**: PHP 7.4 / 8.x
* **Database**: MariaDB / MySQL
* **API**: RESTful API 규격을 따르는 데이터 입출력 구조 (`api.php`)

### 배포 및 개발 도구 (Dev Tools & Deployment)
* **Testing**: JSDOM 가상 브라우저 통합 시뮬레이션 환경 (`scratch/test_theme.js`)
* **Deployment**: SCP 원격 배포 템플릿 가이드 (`deploy.example.sh`) 및 로컬 전용 배포 스크립트 (`deploy.sh`)

---

## 📂 2. 디렉토리 구조 및 파일 상세 역할

```text
/Users/jinhojung/Desktop/RPAPER/
├── index.html               # 메인 웹 페이지 마크업 및 모달 마크업
├── style.css                # 전체 디자인 테마 변수, 글래스모피즘 및 반응형 스타일시트
├── app.js                   # REST API 통신, 드래그앤드롭 인터랙션, 모달 제어 및 테마 스위칭 코어 JS
├── db.php                   # MySQL/MariaDB PDO 안전한 커넥션 인스턴스 반환 모듈 (GitHub 안전 공유용)
├── db.config.php            # 실제 데이터베이스 비밀번호가 담긴 로컬/서버 수동 설정 파일 (은폐 격리 대상)
├── api.php                  # 포스트잇 입출력 REST API 처리용 PHP 백엔드 컨트롤러
├── voxel_cafe_animals.png   # 정통 오르토그래픽 3D 복셀 감성 스플래시 이미지
├── deploy.example.sh        # GitHub 공유용 원격 배포 쉘 스크립트 가이드 템플릿
├── deploy.sh                # 실제 AWS 원격 서버 전송 스크립트 (은폐 격리 대상)
└── scratch/
    ├── test_theme.js        # JSDOM 가상 브라우저 기반 6개 테마 실시간 스위칭 통합 검증 테스트
    └── insert_samples.sql   # 초기 감성 샘플 데이터 30종 마이그레이션 SQL 스펙
```

---

## 🛠️ 3. 핵심 아키텍처 및 구현 방식

### 3.1 6종 원터치 실시간 감성 테마 스위처
* **테마 구성**: `공원(Park)`, `바다(Ocean)`, `사막(Desert)`, `숲(Forest)`, `우주(Space - 다크모드)`, `도시(City)`
* **구현 방식**: 
  - `app.js`에서 각 테마 옵션 버튼 클릭 및 터치 시, `storageHelper`를 거쳐 `localStorage`에 사용자의 감성 취향 테마(`rolling-theme`)를 기록합니다.
  - 동시에 `document.body`와 `document.documentElement` 클래스 리스트에 `theme-[테마명]`을 실시간으로 토글 교체합니다.
  - CSS에서는 `.theme-[테마명]` 셀렉터를 기반으로 `--accent-color`, `--card-shadow`, `--header-bg` 등의 디자인 토큰을 동적으로 오버라이드하여 브라우저 리로드 없이 실시간 테마 시각 효과를 완벽하게 제어합니다.

### 3.2 4열 반응형 그리드 & 콘텐츠 무제한 세로 스크롤
* **레이아웃 개편**: 기존 3D 캐러셀 슬라이드 뷰의 오프셋 오류 및 찌그러짐 현상을 해결하기 위해, 바둑판 4열 구조의 반응형 `CSS Grid`를 탑재했습니다.
* **반응형 분기점**:
  - `1200px` 이하: 가로 3열 (`grid-template-columns: repeat(3, 1fr)`)
  - `868px` 이하: 가로 2열 (`grid-template-columns: repeat(2, 1fr)`)
  - `580px` 이하: 가로 1열 (`grid-template-columns: repeat(1, 1fr)`) 모바일 최적화 및 폰트 크기 자동 축소.

### 3.3 드래그앤드롭 포스트잇 인터랙션
* **구현 원리**: `mousedown/mousemove/mouseup` 및 모바일 대응용 `touchstart/touchmove/touchend` 통합 터치 바인딩을 구현했습니다.
* **에러 방지 boundary 제어**: 
  - 메모 카드가 드래그될 때 브라우저 칠판 영역을 완전히 벗어나지 않도록 좌표 제한 바운더리 연산을 수행합니다.
  - 브라우저 창 크기가 리사이징될 때 포스트잇 카드가 화면 밖으로 탈출해 분실되는 문제를 방지하기 위해 `resize` 이벤트 발생 시 `debounce(repositionOutOfBoundsCards, 300)` 함수를 가동하여 모든 카드 좌표를 안쪽으로 즉시 정밀 재조정합니다.

### 3.4 로고 아이콘 수동 트리거 스플래시 정보 모달
* **레이아웃**: 가로 2열 플렉스 분할 구조를 채택했습니다.
  - **좌측**: 화이트톤과 소프트 파스텔 색감이 가미된 정통 오르토그래픽(원근감 왜곡 차단) 3D 복셀 일러스트.
  - **우측**: 앱이름(`JVIBE R-Paper`), 제작자(`Jinho JUNG`), 기술 스택, 제작일 등 상세 정보 그리드 및 하단부의 우측 닫기 버튼.
* **동작 방식**: 새로고침 시 자동 활성화 로직을 배제하여 사용성을 쾌적하게 보장하고, 오직 좌측 상단 타이틀 앞의 메일 아이콘을 클릭해야만 팝업이 활성화되도록 제어합니다.

---

## 🚨 4. 트러블슈팅 & 핫픽스 스토리 (Troubleshooting)

### 4.1 Temporal Dead Zone (TDZ) const 호이스팅 에러 해결
* **오류 현상**: `app.js` 로딩 시 콘솔에 `Uncaught ReferenceError: Cannot access 'themeDefaultColorIndex' before initialization` 에러가 검출되며 앱 스크립트 실행이 완전히 마비되었습니다.
* **원인**: 해당 변수가 선언되기도 전에 상단 함수나 다른 모듈에서 참조하려 한 const 호이스팅 및 데드존(TDZ) 위반 현상이었습니다.
* **해결**: 테마별 디폴트 컬러 인덱스 정보를 지니고 있는 핵심 전역 데이터 상수 `themeDefaultColorIndex`를 **`runApplication()`의 맨 첫 줄 최상단으로 재선언하여 호이스팅 및 의존성 주입 에러를 영구 박멸**했습니다.

### 4.2 DOM 소거에 따른 Null Pointer (querySelectorAll) 예외 해결
* **오류 현상**: 4열 바둑판 세로 그리드뷰 전환 후 페이지네이션 도트가 소거되면서 `Uncaught TypeError: Cannot read properties of null (reading 'querySelectorAll')` 에러가 발생하여 다른 UI 인터랙션까지 전부 마비되는 크리티컬 런타임 오류가 있었습니다.
* **원인**: `index.html`에서 불필요해진 하단 도트 컨테이너(`<div id="slider-pagination">`)를 삭제했으나, `app.js` 내의 `updateSliderPosition()` 함수가 여전히 해당 컨테이너 내부의 `.pagination-dot` 들을 읽으려고 루프를 돌린 탓에 Null Pointer 오류가 발생했습니다.
* **해결**: `updateSliderPosition()` 내부에서 도트 엘리먼트들을 제어하는 구문 전체를 **`if (sliderPagination) { ... }`** 방어용 격리 블록으로 감싸고, 함수의 상단에 `if (!sliderTrack) return;` 리턴 방어막을 촘촘히 쳐서 단 1%의 확률로도 TypeError가 재발하지 않도록 안전 패치를 수립했습니다.

### 4.3 Lucide SVG 치환에 따른 로고 클릭 이벤트 리스너 유실 결함 완치
* **오류 현상**: 실서버 반영 후 편지봉투 모양의 로고 아이콘을 클릭해도 스플래시 정보 모달이 전혀 나오지 않았습니다.
* **원인**: `index.html`에 선언된 `<i data-lucide="mail-open" id="logo-icon-btn">` 태그에 클릭 이벤트를 등록했으나, Lucide 라이브러리가 로드되면서 **해당 `<i>` 엘리먼트가 자동으로 소멸하고 동적 SVG 태그로 치환(Replacing)**되었습니다. 이 과정에서 `<i>` 태그에 걸렸던 클릭 리스너가 완전히 유실되는 근본적 런타임 결함이었습니다.
* **해결**: Lucide 치환 로직에 아무런 영향을 받지 않는 부모 래퍼 영역으로 **시맨틱 버튼 태그(`<button type="button" id="btn-logo-splash" class="logo-btn">`)**를 마크업에 새로 선언해 아이콘을 정교하게 감싸 포장했습니다. 
  - 이를 통해 아이콘이 SVG로 동적 치환되더라도 외부 버튼의 DOM 구조는 그대로 유지되어 리스너 유실이 완벽히 예방되었으며, 클릭 시 `scale(1.15)` 배 튕기는 고급 인터랙션 튕김 모션과 웹 접근성(A11y)까지 우아하게 달성했습니다.

---

## 🧪 5. 검증 및 테스트 가이드

프론트엔드 코드 수정 시 발생할 수 있는 런타임 예외와 의존성 문제를 사전에 차단하기 위해, 프로젝트는 JSDOM 기반의 가상 브라우저 독립 테스트 러너를 내장하고 있습니다.

### 5.1 테스트 구동 명령어
```bash
# app.js에 문법 오류가 없는지 우선 정적 체크
node -c app.js

# 가상 브라우저 통합 디버그 시뮬레이션 가동
node scratch/test_theme.js
```

### 5.2 test_theme.js의 검증 명세
1. `index.html`과 `app.js` 소스코드를 JSDOM 인스턴스에 올린 뒤 가상 DOM 환경을 구동합니다.
2. 6개의 테마 버튼(`.theme-opt-btn`)을 가상 마우스 클릭 및 터치 이벤트로 순차 발송합니다.
3. 클릭 시마다 `body`와 `documentElement` 클래스에 테마 맞춤형 `theme-[테마명]` 속성이 양방향으로 철저하게 할당 및 동기화되는지 어설션(Assertion) 검증을 실시하여 **런타임 에러 0건**을 완벽 보증합니다.

---

## 📤 6. 실서버 배포 가이드 (Deployment)

본 프로젝트는 AWS EC2 환경의 Bitnami Apache 스택에 운영되고 있습니다. 로컬 수정 사항을 실서버에 반영하기 위해 안전한 쉘 전송 배포 스크립트를 경유합니다.

### 6.1 배포 기동 명령어
```bash
chmod +x deploy.sh
./deploy.sh
```

### 6.2 deploy.sh 동작 흐름
1. 배포 대상 파일 목록 (`index.html`, `style.css`, `app.js`, `db.php`, `api.php`, `voxel_cafe_animals.png`)의 로컬 존재 여부 및 파일 손상 상태를 우선 무결성 검증합니다.
2. 검증 완료 후, SSH 보안 키(`/Users/jinhojung/.ssh/jvibeschool_shop.pem`)를 참조해 StrictHostKeyChecking 예외 처리를 거친 SCP 통신을 통해 AWS 실서버 디렉토리(`/opt/bitnami/apache/htdocs/RPAPER/`)로 안전하게 전송 및 라이브 핫 업데이트를 완수합니다.
