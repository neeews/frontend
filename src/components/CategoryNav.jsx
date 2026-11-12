import { NEWS_CATEGORIES } from '../constants/desks'
import '../styles/categoryNav.css'

// current: 표시한 카테고리가 지금 화면 그 자체면 'page', 그 카테고리에 속한 다른 화면(기사 상세)이면 'true'.
export default function CategoryNav({ activeCategory, onSelect, current = 'page' }) {
  return (
    <nav className="category-nav" aria-label="뉴스 카테고리">
      {NEWS_CATEGORIES.map(cat => (
        <button
          key={cat}
          type="button"
          className={`cat-btn${activeCategory === cat ? ' active' : ''}`}
          aria-current={activeCategory === cat ? current : undefined}
          onClick={() => onSelect(cat)}
        >
          <span className="cat-btn-text">{cat}</span>
        </button>
      ))}
    </nav>
  )
}
