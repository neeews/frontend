import { DESK_FILTERS, countByDesk } from './filterByDesk'

// [전체 · 뉴스 · AI] 거르기. 0건인 칸도 누를 수 있다 — 눌러서 '없다'는 걸 확인하는 편이 흐리게 막아 두는 것보다 덜 헷갈린다.
export default function DeskFilter({ articles, value, onChange, label }) {
  const counts = countByDesk(articles)
  return (
    <div className="mypage-desk-filter" role="group" aria-label={label}>
      {DESK_FILTERS.map(f => (
        <button
          key={f.key}
          type="button"
          className={`mypage-desk-chip mypage-desk-chip--${f.key}${value === f.key ? ' active' : ''}`}
          aria-pressed={value === f.key}
          onClick={() => onChange(f.key)}
        >
          {f.key !== 'all' && <span className="mypage-desk-swatch" aria-hidden="true" />}
          {f.label}
          <span className="mypage-desk-count">{counts[f.key]}<span className="sr-only">건</span></span>
        </button>
      ))}
    </div>
  )
}
