# neeews 프론트엔드

여러 언론사의 뉴스를 한곳에 모아 보여주는 뉴스 큐레이션 서비스 **neeews**의 웹 프론트엔드입니다.

## 기술 스택

| 분류 | 기술 |
|------|------|
| 프레임워크 | React 19 + Vite 8 |
| 라우팅 | React Router 7 (`BrowserRouter`) |
| 언어 | JavaScript (TypeScript 미사용) |
| 스타일 | 일반 CSS — 디자인 토큰은 `src/index.css`, 화면별 CSS는 `src/styles/` |
| 글꼴 | [Wanted Sans](https://github.com/wanteddev/wanted-sans) Variable (jsDelivr CDN) |
| 인증 | JWT access/refresh 토큰 — `localStorage` 저장 |
| 배포 · 분석 | Vercel, Vercel Web Analytics, Speed Insights |

테스트 프레임워크는 설정되어 있지 않습니다.

## 시작하기

```bash
npm install        # 패키지 설치
npm run dev        # 개발 서버 (http://localhost:5173)
npm run build      # 프로덕션 빌드 → dist/
npm run preview    # 빌드 결과 미리보기
npm run lint       # ESLint
```

### 환경 변수

루트에 `.env` 파일을 만듭니다.

```env
VITE_API_BASE_URL=/api
```

모든 API 요청은 `${VITE_API_BASE_URL}/경로`로 나갑니다. `/api`로 두면 개발 중에는 Vite 프록시가, 배포 환경에서는 `vercel.json`의 라우팅이 백엔드로 넘겨줍니다.

### 백엔드 연결

`vite.config.js`의 프록시가 `/api/*` 요청에서 `/api`를 떼고 백엔드로 전달합니다 (`/api/images/*`는 이미지 프록시라서 경로를 그대로 둡니다). 로컬 백엔드 주소가 다르면 `target`을 바꾸세요.

```js
'/api': {
  target: 'http://172.31.128.1:9080',
  rewrite: (path) => path.replace(/^\/api/, ''),
}
```

### WSL에서 개발할 때

- `node_modules`를 WSL에서 설치했다면 개발 서버도 WSL 안에서 띄워야 합니다. Vite 8의 번들러(rolldown)는 설치한 OS용 네이티브 바이너리만 받기 때문입니다.
  ```bash
  wsl -d Ubuntu -- bash -ic "npm run dev"
  ```
- 프로젝트가 Windows 디스크(`/mnt/c/...`)에 있으면 WSL의 Vite가 파일 변경을 감지하지 못합니다. 이럴 때는 `server.watch`에 `{ usePolling: true }`를 켜거나 서버를 다시 띄우세요.

## 페이지 구성

사이트는 **뉴스 데스크**와 **AI 데스크**로 나뉩니다. 헤더 로고 옆의 `[뉴스 | AI]` 전환으로 오갑니다.
데스크 정의는 `src/constants/desks.js`에 있습니다.

- **뉴스 데스크** — 정치·경제·사회·연예/문화·스포츠·세계·IT/과학. 백엔드는 `AI/개발` 기사를 속보·최신·핫 피드에 섞어 주므로 프론트가 걸러 냅니다 (`withoutAi`).
- **AI 데스크** — `AI/개발` 카테고리 기사(AI타임스, GeekNews, OpenAI, Hugging Face, Google DeepMind, Google AI), Hugging Face 새 모델·트렌딩·논문, 백엔드 개발 스택의 릴리스·보안 권고.

| 경로 | 데스크 | 화면 | 접근 조건 |
|------|--------|------|----------|
| `/` | 뉴스 | 메인 — 속보 티커, 핫 이슈 1~6위, 최신 뉴스, 이번 주 꼭 알아야 할 일, 분야별 주요 기사 | 누구나 |
| `/?category=정치` | 뉴스 | 메인 — 선택한 카테고리의 주요 기사 | 누구나 |
| `/category/:name` | 뉴스 | 카테고리별 기사 목록 (`전체`는 AI/개발 제외). `AI/개발`은 `/ai/news`로 보냄 | 누구나 |
| `/ai` | AI | AI 홈 — 새로 나온 모델, AI 기사, 지금 주목받는 논문, 트렌딩 모델, 개발 스택 | 누구나 |
| `/ai/news` | AI | AI/개발 기사 목록 (최신순·인기순, 무한 스크롤) | 누구나 |
| `/ai/models?tab=trending` | AI | 새 모델 출시(좋아요 100 이상) / 트렌딩 모델 | 누구나 |
| `/ai/papers?period=` | AI | Hugging Face Daily Papers — 지금 추천·최신·이번 주·이번 달 | 누구나 |
| `/ai/stack?type=` | AI | 개발 스택 릴리스(30일)·보안 권고(90일) | 누구나 |
| `/articles/:id` | 기사 카테고리 따라 | 기사 상세 + 관련 기사 | 누구나 |
| `/search?q=&filter=` | 들어온 데스크 따라 | 검색 결과 (두 데스크 기사를 함께 찾음) | 누구나 |
| `/login` | 로그인 | 누구나 |
| `/signup` | 회원가입 (이메일 인증, 약관 동의) | 누구나 |
| `/forgot-password` | 비밀번호 재설정 (이메일 인증) | 누구나 |
| `/terms` | 이용약관 | 누구나 |
| `/privacy` | 개인정보 처리방침 | 누구나 |
| `/mypage` | 프로필, 아침 브리핑 구독, 관심 분야, 북마크, 최근 읽은 기사, 건의하기, 회원 탈퇴 | 로그인 |
| `/admin?tab=` | 관리자 페이지 (건의함, 라벨링, 헬스체크, 아침 브리핑, 수집 관리, 방문자 통계) | `ROLE_ADMIN` |

## 주요 기능

**뉴스 보기**
- 메인 상단의 속보 티커는 기사 상세에 다녀와도 흐르던 위치를 이어서 보여줍니다.
- 핫 이슈 1~6위를 보여주고, 카테고리를 고르면 해당 카테고리의 인기 기사로 바뀝니다.
- 오른쪽 아래 **오늘의 뉴스** 버튼을 누르면 여러 매체가 다룬 사건의 AI 요약을 보여줍니다.
- 카테고리 목록은 스크롤하면 다음 페이지를 이어 불러오고(무한 스크롤), 뒤로 가기로 돌아오면 보던 위치를 복원합니다.
- 한 번 읽은 기사는 제목을 흐리게 표시합니다 (브라우저에 최근 500건 저장 + 로그인하면 서버의 읽음 기록).
- **이번 주 꼭 알아야 할 일**: 최근 7일 동안 여러 매체가 함께 다룬 사건 Top 10을 AI 요약으로 보여줍니다 (`/articles/weekly`).
- **분야별 주요 기사**: 분야마다 중요도 높은 기사를 모읍니다 (`/articles/headlines`). 관심 분야를 고르면 그 분야만 보입니다.

**AI 데스크**
- 새 모델: 감시 조직 14곳(Qwen, DeepSeek, Meta, Google, NVIDIA 등)이 Hugging Face에 올린 모델 중 좋아요 100개 이상. 종류·파라미터 수·라이선스·상업 이용 여부·한국어 요약.
- 상업 이용 표시는 라이선스 id만 보고 판정한 참고 정보라, "확인 필요"를 "가능"처럼 보이지 않게 하고 라이선스 원문 링크를 함께 둡니다.
- 논문: Hugging Face Daily Papers를 지금 추천·최신·이번 주(ISO 주차)·이번 달로 봅니다.
- 개발 스택: Spring Boot·Hibernate·Jackson 등 백엔드가 쓰는 라이브러리의 정식 릴리스와 보안 권고(심각도·영향 범위·수정 버전).

**검색**
- 카테고리와 언론사 필터를 함께 걸 수 있고, 검색어 없이 필터만으로도 검색됩니다. 필터는 뉴스 묶음과 AI 묶음으로 나뉩니다.
- 최근 검색어 5개를 저장하고, 결과에서 검색어를 형광펜으로 표시합니다.
- 결과는 10건씩 **더 보기**로 이어서 불러옵니다.

**회원**
- 이메일 인증 코드(3분 제한)로 가입하고 비밀번호를 재설정합니다.
- 관심 카테고리를 고르면 메인의 분야별 주요 기사가 그 분야만으로 좁혀집니다.
- **아침 브리핑**: 마이페이지 스위치로 구독합니다. 매일 07:00(KST)에 오늘의 뉴스 사건 7건과 AI·개발 기사, 새 모델, 개발 스택 소식을 메일 한 통으로 보냅니다. 서버 설정 `BRIEFING_ENABLED=true`일 때만 실제로 발송됩니다.
- **최근 읽은 기사**: 로그인 상태로 읽은 기사 최근 50건(서버 기록). 하나씩 또는 모두 지울 수 있고, 지우면 이 브라우저의 읽음 표시도 함께 지웁니다.
- 북마크와 최근 읽은 기사는 [전체 · 뉴스 · AI]로 나눠 볼 수 있습니다.
- 건의하기, 회원 탈퇴를 지원합니다.
- access 토큰이 만료되면 refresh 토큰으로 자동 재발급합니다. 여러 요청이 동시에 만료를 만나도 재발급은 한 번만 보냅니다 (`src/api/client.js`).

**관리자** (`/admin`)
- 건의함: 상태 변경(미처리 → 처리 중 → 처리 완료), 삭제
- 중요도 라벨링: 기사를 중요/안 중요로 매겨 모델 학습·채점용 데이터 만들기
- 헬스체크: 백엔드 처리 단계(RSS 수집 → 중요도 판정 → AI 요약)별 상태
- 방문자 통계: 하루 한 번 보내는 방문 핑(한국 날짜 기준)을 집계
- 아침 브리핑: 메일 미리보기(지금 기준 24시간 치, 데스크톱 600px/모바일 375px), 나에게 테스트 메일 보내기
- 수집 관리: 카테고리 분포(정규화 대상 표시), 지금 전체 수집, 매체별 수집·본문 재크롤링, 제목의 HTML 엔티티 정리, 카테고리 정규화(전체 기사를 한 번에 읽는 무거운 작업이라 확인 문구를 입력해야 실행). 한 번에 한 작업만 실행되고, 마지막 실행 결과는 이 브라우저에 남습니다.
- 선택한 메뉴는 주소(`?tab=`)에 남아 새로고침해도 유지됩니다.

## 디자인 시스템

흰 종이 위 검정 잉크에 **형광펜 하나**만 강조색으로 쓰는 굵은 미니멀 스타일입니다. 형광펜 색은 데스크마다 다릅니다: 뉴스 = 노랑(`--marker-news`), AI = 하늘색(`--marker-ai`). 화면 최상위 요소에 `.desk-ai`를 붙이면 그 안의 `--marker`가 하늘색으로 바뀝니다. 토큰은 모두 `src/index.css`의 `:root`에 있습니다.

| 토큰 | 값 | 쓰임 |
|------|-----|------|
| `--paper` | `#fff` | 배경 |
| `--ink` | `#000` | 글자, 굵은 구분선, 기본 버튼 |
| `--graphite` | `#4d4d4d` | 요약문 같은 보조 글 |
| `--muted` | `#6b6b6b` | 시간, 출처 같은 메타 정보 |
| `--read` | `#a6a6a6` | 읽은 기사 제목 |
| `--hairline` | `#e3e3e3` | 목록 사이 가는 선 |
| `--marker` | 데스크 색 | 지금 데스크의 형광펜 (`--marker-news` `#ffe500` / `--marker-ai` `#5ce1ff`) |
| `--font-mono` | 시스템 고정폭 | AI 데스크의 숫자·식별자 (파라미터 수, 버전, CVE, arXiv id) |
| `--danger` / `--ok` | `#d7261e` / `#0a7d32` | 오류·탈퇴 / 성공 |

**규칙**
- 형광펜(`--marker`)은 "표시해 둔 것"에만 씁니다: 속보, 선택한 카테고리·정렬, 검색어, 1위 숫자, 입력 중인 칸. 장식용으로 쓰지 않습니다.
- 카드·그림자·둥근 모서리를 쓰지 않습니다. 구역은 굵은 선(`--rule`, 3px)으로, 목록 항목은 `--hairline`으로 나눕니다.
- 카테고리는 색이 아니라 굵은 글자(`.cat-label`)로 구분합니다. 예외는 `AI/개발` 하나로, 어느 화면에 나오든 하늘색 밑줄(`.cat-label--ai`)을 붙여 일반 뉴스와 구분합니다.
- 한 화면에는 크게 보이는 요소를 하나만 둡니다 (메인은 1위 헤드라인, 카테고리 화면은 카테고리 이름, 검색 화면은 검색창).

**공통 컴포넌트와 클래스**

| 이름 | 위치 | 설명 |
|------|------|------|
| `SiteHeader` | `src/components/SiteHeader.jsx` | 로고 · 데스크 전환 · 카테고리(뉴스) 또는 AI 메뉴 · 검색 · 로그인. `desk="ai"`면 AI 메뉴 |
| `SiteFooter` | `src/components/SiteFooter.jsx` | 공통 하단 (화면 최상위가 세로 flex여야 바닥에 붙음) |
| `ArticleByline` | `src/components/ArticleByline.jsx` | 카테고리 · 출처 · 시간 한 줄 (AI/개발은 하늘색, 링크는 `/ai/news`) |
| AI 조각 | `src/components/ai/` | 모델 행·논문·스택 항목, 칩(종류·라이선스·상업 이용·심각도), 탭, 로딩/실패 상태 |
| `.story` / `.story-link` | `src/index.css` | 기사 한 건. 제목 링크가 항목 전체를 덮어 어디를 눌러도 기사로 이동 |
| `.btn`, `.btn--line`, `.btn--block`, `.btn--danger` | `src/index.css` | 버튼 (마우스를 올리면 형광펜색) |
| `.back-btn`, `.text-btn` | `src/index.css` | 뒤로 가기, 글자만 있는 버튼 |

## 프로젝트 구조

```
src/
├── api/
│   ├── client.js        # 공통 fetch, 인증 헤더, 토큰 재발급
│   ├── auth.js          # 로그인·회원가입·이메일 인증·비밀번호 재설정·토큰 저장
│   ├── articles.js      # 기사·검색·북마크·건의·내 정보·이번 주 사건·분야별 헤드라인
│   ├── ai.js            # AI 데스크: 모델 출시·트렌딩·논문·개발 스택
│   ├── admin.js         # 관리자 API
│   └── visits.js        # 방문 핑
├── components/          # SiteHeader, SiteFooter, ArticleByline, CategoryNav, AiSectionNav, 라우트 가드, 관리자 패널 등
│   ├── ai/              # AI 데스크 화면 조각
│   ├── mypage/          # 마이페이지 구역 (브리핑, 북마크, 읽은 기사, 목차)
│   └── admin/           # 관리자 수집 관리·아침 브리핑 패널
├── constants/
│   ├── desks.js         # 뉴스/AI 데스크 정의 (카테고리, AI 메뉴, 매체 목록)
│   ├── newsSources.js   # 백엔드 NewsSource enum 46개 (관리자 매체별 수집용)
│   └── privacy.js       # 약관·처리방침에 쓰는 운영자 정보
├── context/
│   └── AuthContext.jsx  # 로그인 상태
├── hooks/
│   ├── useBookmark.js
│   └── useReadArticles.js
├── pages/               # 라우트별 화면 (ai/ = AI 데스크)
├── styles/              # 화면별 CSS (layout.css = 헤더·푸터)
├── utils/
│   ├── readArticles.js  # 읽은 기사 저장
│   ├── articles.js      # AI 기사 거르기, 읽음·북마크 필드 읽기 (백엔드는 read·bookmarked로 보냄)
│   ├── aiFormat.js      # 파라미터 수·모델 종류·라이선스·심각도 표시
│   └── time.js          # '32분 전' 같은 시간 표시
├── index.css            # 디자인 토큰과 공통 스타일
├── App.jsx              # 라우팅
└── main.jsx             # 진입점
```

## 브라우저 저장소

| 키 | 저장소 | 내용 |
|----|--------|------|
| `accessToken`, `refreshToken`, `user` | localStorage | 로그인 정보 |
| `interestCategories` | localStorage | 관심 카테고리 |
| `recentSearches` | localStorage | 최근 검색어 (최대 5개) |
| `readArticleIds` | localStorage | 읽은 기사 id (최대 500개) |
| `lastVisitPingDate` | localStorage | 오늘 방문 핑을 보냈는지 |
| `neeews.admin.collect.lastRuns` | localStorage | 관리자 수집 관리 작업별 마지막 실행 결과 |
| `categoryPage:{이름}` | sessionStorage | 카테고리 목록·스크롤 위치 (뒤로 가기 복원용) |
| `scrollPositions` | sessionStorage | 화면별(방문 기록 키별) 스크롤 위치, 최근 50개 (뒤로 가기 복원용) |

## 배포

Vercel에 배포합니다. `vercel.json`이 다음 순서로 요청을 넘깁니다.

1. `/api/images/*` → 백엔드 `/api/images/*` (이미지 프록시)
2. `/api/*` → 백엔드 루트 (`/api` 제거)
3. `/images/*` → 백엔드 `/images/*`
4. 정적 파일이 아니면 모두 `index.html` (SPA 라우팅)

## 개발 규칙

- 커밋 메시지는 Conventional Commits 형식에 한국어로 씁니다 (예: `feat: 검색 결과에 더 보기 추가`).
- 작업 중 생기고 해결한 오류는 루트의 `ERRORS.md`에 기록합니다 (git에는 올리지 않음).

## 관련 저장소

- 백엔드: [neeews/backend](https://github.com/neeews/backend)
