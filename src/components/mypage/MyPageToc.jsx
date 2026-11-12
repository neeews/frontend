import { useEffect, useState } from 'react'

const TOC_ITEMS = [
  { id: 'mypage-briefing', label: '아침 브리핑' },
  { id: 'mypage-interests', label: '관심 분야' },
  { id: 'mypage-bookmarks', label: '북마크' },
  { id: 'mypage-history', label: '읽은 기사' },
  { id: 'mypage-suggestion', label: '건의하기' },
  { id: 'mypage-account', label: '계정' },
]

const prefersReducedMotion = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// 넓은 화면(≥1024px)의 왼쪽 목차. 좁은 화면에서는 CSS 로 숨긴다.
// 주소에 #해시를 남기지 않는다 — 남기면 '뒤로'(navigate(-1))가 이전 화면이 아니라 이전 목차 위치로 간다.
export default function MyPageToc() {
  const [active, setActive] = useState(TOC_ITEMS[0].id)

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return
    const sections = TOC_ITEMS.map(i => document.getElementById(i.id)).filter(Boolean)
    const visible = new Set()
    const observer = new IntersectionObserver(entries => {
      entries.forEach(e => (e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id)))
      // 맨 아래까지 내리면 짧은 마지막 구역(계정)은 위쪽 띠에 닿지 못하므로 따로 본다.
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
      const current = atBottom
        ? TOC_ITEMS[TOC_ITEMS.length - 1]
        : TOC_ITEMS.find(i => visible.has(i.id))
      if (current) setActive(current.id)
    }, { rootMargin: '-120px 0px -55% 0px' })
    sections.forEach(s => observer.observe(s))
    return () => observer.disconnect()
  }, [])

  const jump = (e, id) => {
    e.preventDefault()
    const section = document.getElementById(id)
    if (!section) return
    section.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
    // 키보드 사용자도 그 구역부터 이어서 읽게 제목으로 초점을 옮긴다.
    section.querySelector('h2')?.focus({ preventScroll: true })
    setActive(id)
  }

  return (
    <nav className="mypage-toc" aria-label="마이페이지 목차">
      <p className="mypage-toc-title" aria-hidden="true">마이페이지</p>
      <ol className="mypage-toc-list">
        {TOC_ITEMS.map(item => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              className={`mypage-toc-link${active === item.id ? ' active' : ''}`}
              aria-current={active === item.id ? 'location' : undefined}
              onClick={e => jump(e, item.id)}
            >
              {item.id === 'mypage-briefing' && <span className="mypage-toc-swatches" aria-hidden="true" />}
              {item.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}
