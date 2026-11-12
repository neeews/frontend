import { Link } from 'react-router-dom'
import { AI_SECTIONS } from '../constants/desks'
import '../styles/categoryNav.css'

// AI 데스크 하위 메뉴. 뉴스 카테고리 메뉴와 같은 모양을 쓰되 화면 이동이라 링크로 만든다.
// current: 표시한 메뉴가 지금 화면 그 자체면 'page', 그 메뉴에 속한 다른 화면(기사 상세 등)이면 'true'.
export default function AiSectionNav({ activeSection, current = 'page' }) {
  return (
    <nav className="category-nav" aria-label="AI 메뉴">
      {AI_SECTIONS.map(s => (
        <Link
          key={s.key}
          to={s.to}
          className={`cat-btn${activeSection === s.key ? ' active' : ''}`}
          aria-current={activeSection === s.key ? current : undefined}
        >
          <span className="cat-btn-text">{s.label}</span>
        </Link>
      ))}
    </nav>
  )
}
