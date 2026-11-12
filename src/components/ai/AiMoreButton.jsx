// 목록 끝 '더 보기'. 다음 페이지가 있을 때만 보인다 (직전 요청이 실패해도 다시 누를 수 있게 남는다).
// total 을 주면 '20 / 23' 처럼 지금까지 본 개수를 함께 보여준다.
export default function AiMoreButton({ list, shown, total }) {
  if (!list.hasMore) return null
  return (
    <div className="ai-more">
      {list.moreError && <p className="ai-more-error" role="status">더 불러오지 못했어요. 다시 눌러 주세요.</p>}
      <button
        type="button"
        className="btn btn--line btn--block"
        onClick={list.loadMore}
        disabled={list.loadingMore}
      >
        {list.loadingMore ? '불러오는 중...' : '더 보기'}
        {!list.loadingMore && total > 0 && (
          <span className="ai-more-count">
            <span className="sr-only">(</span>{shown} / {total}<span className="sr-only">개 표시됨)</span>
          </span>
        )}
      </button>
    </div>
  )
}
