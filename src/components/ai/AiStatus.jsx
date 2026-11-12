// AI 화면 공통 로딩 · 실패 표시. 빈 상태는 화면마다 문구가 달라 각 화면이 그린다.
// query: useAiQuery / useAiPagedList 결과. compact: 홈의 작은 영역용 (여백을 줄인다).
export default function AiStatus({ query, compact = false }) {
  const className = `state-msg ai-state${compact ? ' ai-state--compact' : ''}`

  if (query.loading) return <p className={className} role="status">불러오는 중...</p>
  if (!query.error) return null
  return (
    <div className={className} role="status">
      <span>지금은 불러오지 못했어요.</span>
      {query.retry && (
        <button type="button" className="text-btn ai-retry" onClick={query.retry}>다시 시도</button>
      )}
    </div>
  )
}
