import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { NEWS_MENU } from '../constants/desks'
import '../styles/categoryNav.css'

// current: 표시한 메뉴가 지금 화면 그 자체면 'page', 그 메뉴에 속한 다른 화면(기사 상세)이면 'true'.
export default function CategoryNav({ activeCategory, current = 'page' }) {
  const navRef = useRef(null)

  // 메뉴를 누르면 화면이 바뀌며 메뉴 줄이 맨 앞으로 돌아가, 좁은 화면에서는 지금 고른 메뉴가 가려진다.
  useLayoutEffect(() => {
    const nav = navRef.current
    const active = nav.querySelector('.cat-btn.active')
    if (!active) return
    const navBox = nav.getBoundingClientRect()
    const box = active.getBoundingClientRect()
    if (box.left >= navBox.left && box.right <= navBox.right) return
    nav.scrollLeft += box.left - navBox.left - (navBox.width - box.width) / 2
  }, [activeCategory])

  return (
    <nav ref={navRef} className="category-nav" aria-label="뉴스 메뉴">
      {NEWS_MENU.map(({ key, label, to }) => (
        <Link
          key={key}
          to={to}
          className={`cat-btn${activeCategory === key ? ' active' : ''}`}
          aria-current={activeCategory === key ? current : undefined}
        >
          <span className="cat-btn-text">{label}</span>
        </Link>
      ))}
    </nav>
  )
}
