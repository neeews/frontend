import { authRequest as request } from './client'

export const adminApi = {
  getSuggestions: () => request('/admin/suggestions'),
  updateSuggestionStatus: (id, status) =>
    request(`/admin/suggestions/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteSuggestion: (id) => request(`/admin/suggestions/${id}`, { method: 'DELETE' }),

  // ── 중요도 라벨링 ──
  // 서버는 아직 내가 매기지 않은 기사만 내려준다. 기존 라벨·AI 예측은 응답에 담기지 않는데,
  // 숫자를 먼저 보면 판단이 끌려가 독립적인 정답지가 되지 않기 때문이다.
  getLabelingQueue: ({ size = 20, round = 0, filter = 'ALL' } = {}) =>
    request(`/admin/labeling/next?${new URLSearchParams({ size, round, filter })}`),
  labelArticle: (articleId, label, round = 0) =>
    request(`/admin/labeling/${articleId}`, {
      method: 'POST',
      body: JSON.stringify({ label, round }),
    }),
  getLabelingStats: () => request('/admin/labeling/stats'),

  // ── 헬스체크 ──
  // RSS 수집 → 중요도 판정 → AI 요약, 뉴스 파이프라인 3단계 상태를 서버가 DB 흔적으로 판정해 내려준다.
  // (muni·Ollama를 직접 찌르지 않는다 — 헬스체크 자체가 부하가 되는 걸 피하기 위해서다.)
  getHealth: () => request('/admin/health'),

  // ── 방문자 통계 ──
  // 집계 자체(하루 1회 판단)는 프론트(VisitTracker)가 하고, 여기서는 쌓인 숫자만 조회한다.
  getVisitStats: () => request('/admin/visits/stats'),

  // ── 아침 브리핑 ──
  // 미리보기는 JSON 이 아니라 메일 본문 HTML 문자열이다 (text/html). 지금 시각 기준 24시간 치로 새로 만든다.
  getBriefingPreview: () => request('/admin/briefing/preview', { as: 'text' }),
  // 실제 발송 경로(SMTP)로 관리자 본인에게 한 통 보낸다. 응답 { sentTo }.
  // SMTP 설정이 없거나 틀리면 백엔드가 500 '서버에 연결할 수 없습니다.'로 감싸 돌려준다.
  sendBriefingTest: () => request('/admin/briefing/test', { method: 'POST' }),

  // ── 수집 관리 (/rss/**, ROLE_ADMIN) ──
  // [{ category, count }] 기사 수 많은 순. category 가 null 이면 '(null)'.
  getCategoryStats: () => request('/rss/categories').then(d => d?.categories ?? []),
  // 수집 중단된 매체를 뺀 전 매체를 지금 수집한다. 매체마다 본문 크롤링까지 해서 몇 분 걸릴 수 있다. { saved }
  syncAll: () => request('/rss/sync', { method: 'POST' }).then(d => d?.saved ?? 0),
  // source: 백엔드 NewsSource 이름 (예: 'YONHAP_POLITICS'). 없는 이름이면 400. { saved }
  syncSource: (source) => request(`/rss/sync/${source}`, { method: 'POST' }).then(d => d?.saved ?? 0),
  // 최근 7일 기사 중 본문이 500자 미만인 것을 최대 200건 다시 크롤링한다. { updated }
  recrawlSource: (source) => request(`/rss/recrawl/${source}`, { method: 'POST' }).then(d => d?.updated ?? 0),
  // 제목에 남은 &apos; 같은 HTML 엔티티를 정리한다. '&' 가 든 제목만 보고, 여러 번 눌러도 안전하다. { updated }
  cleanTitles: () => request('/rss/clean-titles', { method: 'POST' }).then(d => d?.updated ?? 0),
  // 전체 기사(20만 건 이상)를 한 트랜잭션에서 읽어 옛 세부 카테고리를 7개 분야로 맞춘다. 무겁다. { updated }
  normalizeCategories: () => request('/rss/normalize-categories', { method: 'POST' }).then(d => d?.updated ?? 0),
}
