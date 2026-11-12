import { useNavigate } from 'react-router-dom'
import AiTabs from './AiTabs'

// AI 하위 화면(새 모델 · 논문 · 개발 스택) 공통 2열.
// 왼쪽: 뒤로 · 크게 쓴 제목 · 탭 · 설명 (스크롤해도 따라온다), 오른쪽: 목록.
export default function AiSubLayout({ title, tabsLabel, tabs, active, onSelect, description, hint, aside, children }) {
  const navigate = useNavigate()

  // 주소를 바로 열고 들어왔으면 뒤로 갈 곳이 사이트 밖이라 AI 홈으로 보낸다.
  // (React Router 가 history.state.idx 에 이 탭에서 몇 번째 화면인지 적어 둔다)
  const goBack = () => {
    if ((window.history.state?.idx ?? 0) > 0) navigate(-1)
    else navigate('/ai')
  }

  // 목록을 한참 내려 본 뒤 (따라오는 왼쪽 열에서) 탭을 바꾸면 새 목록의 처음부터 보여준다
  const select = key => {
    if (key === active) return
    onSelect(key)
    if (window.scrollY > 0) window.scrollTo(0, 0)
  }

  return (
    <main className="ai-sub" aria-labelledby="ai-page-title">
      <div className="ai-side">
        <button type="button" className="back-btn" onClick={goBack}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" />
          </svg>
          뒤로
        </button>
        <h1 className="ai-side-title" id="ai-page-title">{title}</h1>
        {tabs && <AiTabs label={tabsLabel} items={tabs} active={active} onSelect={select} />}
        {description && <p className="ai-side-desc">{description}</p>}
        {hint && <p className="ai-side-hint">{hint}</p>}
        {aside}
      </div>

      <div className="ai-content">{children}</div>
    </main>
  )
}
