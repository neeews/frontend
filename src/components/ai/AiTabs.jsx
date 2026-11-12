// 왼쪽 열의 탭 (뉴스 카테고리 화면의 정렬 토글과 같은 모양). 선택된 탭은 형광펜으로 칠한다.
// items: [{ key, label, count? }]
export default function AiTabs({ label, items, active, onSelect }) {
  return (
    <div className="ai-tabs" role="group" aria-label={label}>
      {items.map(item => (
        <button
          key={item.key}
          type="button"
          className={`ai-tab${active === item.key ? ' active' : ''}`}
          aria-pressed={active === item.key}
          onClick={() => onSelect(item.key)}
        >
          <span className="ai-tab-text">{item.label}</span>
          {item.count != null && <span className="ai-tab-count">{item.count}</span>}
        </button>
      ))}
    </div>
  )
}
