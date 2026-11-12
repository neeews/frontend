import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import CategoryNav from './CategoryNav'
import AiSectionNav from './AiSectionNav'
import '../styles/brand.css'
import '../styles/layout.css'

const DESKS = [
  { key: 'news', label: '뉴스', to: '/' },
  { key: 'ai', label: 'AI', to: '/ai' },
]

// 일반 화면 공통 상단 헤더.
// desk: 'news'(기본) | 'ai' — 로고 옆 데스크 전환과 그 옆 메뉴가 데스크에 따라 바뀐다.
//   news: 카테고리 버튼. 누르면 기본으로 메인의 해당 카테고리로 가고, 화면마다 onSelectCategory 로 바꿀 수 있다.
//   ai:   AI 하위 메뉴 링크. activeSection 으로 현재 메뉴를 표시한다 (AI_SECTIONS 의 key).
// 데스크 색(형광펜)은 헤더가 아니라 화면 최상위 요소의 .desk-ai 클래스가 정한다.
export default function SiteHeader({ desk = 'news', activeCategory, onSelectCategory, activeSection }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { isLoggedIn, logout } = useAuth()

  const selectCategory = onSelectCategory
    ?? (cat => navigate(cat === '전체' ? '/' : `/?category=${encodeURIComponent(cat)}`))

  // 기사 상세에서는 그 기사가 속한 메뉴를 표시만 할 뿐, 메뉴 화면 자체에 있는 것은 아니다.
  const navCurrent = pathname.startsWith('/articles/') ? 'true' : 'page'

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <header className={`site-header site-header--${desk}`}>
      <div className="header-inner">
        <div className="header-brand">
          <Link to="/" className="logo" aria-label="neeews 메인으로">
            <img src="/favicon.png" alt="" className="logo-mark" />
            <span className="logo-text">neeews</span>
          </Link>

          <nav className="desk-switch" aria-label="데스크">
            {DESKS.map(d => (
              <Link
                key={d.key}
                to={d.to}
                className={`desk-tab desk-tab--${d.key}${desk === d.key ? ' active' : ''}`}
                aria-current={desk === d.key ? 'true' : undefined}
              >
                {d.label}
              </Link>
            ))}
          </nav>
        </div>

        {desk === 'ai'
          ? <AiSectionNav activeSection={activeSection} current={navCurrent} />
          : <CategoryNav activeCategory={activeCategory} onSelect={selectCategory} current={navCurrent} />}

        <div className="header-actions">
          {pathname !== '/search' && (
            <Link to="/search" state={{ desk }} className="header-icon-btn" aria-label="검색">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="square">
                <circle cx="10.5" cy="10.5" r="6.5" />
                <line x1="15.5" y1="15.5" x2="21" y2="21" />
              </svg>
            </Link>
          )}
          {isLoggedIn ? (
            <>
              <Link to="/mypage" className="header-link">마이페이지</Link>
              <button type="button" className="header-link header-link--quiet" onClick={handleLogout}>로그아웃</button>
            </>
          ) : (
            <Link to="/login" className="btn header-login">로그인</Link>
          )}
        </div>
      </div>
    </header>
  )
}
