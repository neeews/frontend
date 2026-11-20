# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

No test framework is configured.

## Stack

- **React 19** + **Vite 8**, plain JavaScript (no TypeScript)
- ESLint configured for browser globals, JSX, react-hooks, and react-refresh rules
- Entry: `src/main.jsx` → `src/App.jsx`
- Static assets served from `public/` (e.g. `icons.svg` referenced via `<use href="/icons.svg#...">` in JSX)

## 오류 기록 규칙

작업 중 오류가 발생하고 해결한 경우, **반드시** 프로젝트 루트의 `ERRORS.md` 끝에 **오류 하나당 섹션 하나**를 추가한다. 파일이 없으면 만든다. `ERRORS.md`는 `.gitignore`에 들어 있어 커밋하지 않는다.

```markdown
## 오류 제목

**발생 시점:** YYYY-MM-DD, 무엇을 하다가

**증상**
...

**원인**
...

**해결**
...
```

- 섹션 제목 = 오류 이름 (예: `rolldown 네이티브 바이너리 누락으로 Vite 개발 서버 기동 실패`)
- 본문은 **발생 시점 / 증상 / 원인 / 해결** 순서로 작성
- 사소한 오탈자 수정은 제외하고, 빌드 실패·서버 오류·설정 오류 등 재현 가능한 문제만 기록한다.

## Notes

- The project uses ES modules (`"type": "module"` in package.json); avoid CommonJS patterns.
- To add TypeScript, the README references the `template-react-ts` Vite template and `typescript-eslint`.
- The React Compiler is intentionally not enabled due to dev/build performance impact.

## Response

- 반드시 모든 응답을 한국어로 작성하세요.
- push는 사용자에게 허락을 받은 뒤에만 한다. 커밋을 마쳤더라도 push 전에 무엇을(브랜치, 커밋) 어디로(원격) 올릴지 알리고 허락을 받는다.