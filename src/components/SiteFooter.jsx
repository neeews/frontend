import { Link } from 'react-router-dom'
import '../styles/layout.css'

// 일반 화면 공통 하단. 화면 최상위 요소가 세로 flex 라야 바닥에 붙는다 (margin-top: auto).
export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <p className="footer-brand">
          <strong>neeews</strong>
          <span>뉴스는 뉴스대로, AI는 AI대로.</span>
        </p>
        <nav className="footer-links" aria-label="바로가기">
          <Link to="/">뉴스</Link>
          <Link to="/ai">AI</Link>
          <Link to="/terms">이용약관</Link>
          <Link to="/privacy">개인정보 처리방침</Link>
        </nav>
        <p className="footer-copy">© 2026 neeews</p>
      </div>
    </footer>
  )
}
