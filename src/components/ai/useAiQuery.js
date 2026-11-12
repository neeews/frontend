import { useEffect, useEffectEvent, useState } from 'react'
import { uniqueById } from '../../utils/articles'

// AI 화면 데이터 로딩 훅.
// 로딩 여부는 '받아 둔 결과가 지금 key 의 것인가'로 렌더 중에 파생한다.
// effect 본문에서 setLoading(true) 같은 동기 setState 를 하지 않기 위해서다 (react-hooks/set-state-in-effect).
// 다시 시도도 attempt 를 올려 key 를 바꾸는 방식이라 같은 규칙을 지킨다.

// 한 번에 받는 데이터. load 는 key 가 같으면 같은 요청을 보내는 함수여야 한다.
export function useAiQuery(key, load) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState({ token: null })
  const token = `${key}#${attempt}`
  const run = useEffectEvent(() => load())

  useEffect(() => {
    let cancelled = false // 탭을 빠르게 바꿀 때 늦게 도착한 이전 응답이 덮어쓰지 않도록
    run().then(
      data => { if (!cancelled) setResult({ token, data }) },
      () => { if (!cancelled) setResult({ token, failed: true }) },
    )
    return () => { cancelled = true }
  }, [token])

  const settled = result.token === token
  return {
    loading: !settled,
    error: settled && Boolean(result.failed),
    data: settled && !result.failed ? result.data : undefined,
    retry: () => setAttempt(n => n + 1),
  }
}

// '더 보기'로 이어 붙이는 목록. loadPage(page) → Promise<{ items, hasMore, total? }>
export function useAiPagedList(key, loadPage) {
  const [attempt, setAttempt] = useState(0)
  const [list, setList] = useState({ token: null })
  const [more, setMore] = useState({ list: null, loading: false, failed: false })
  const token = `${key}#${attempt}`
  const runFirst = useEffectEvent(() => loadPage(1))

  useEffect(() => {
    let cancelled = false
    runFirst().then(
      res => {
        if (cancelled) return
        setList({
          token,
          items: uniqueById(res?.items ?? []),
          page: 1,
          hasMore: Boolean(res?.hasMore),
          total: res?.total,
        })
      },
      () => { if (!cancelled) setList({ token, failed: true }) },
    )
    return () => { cancelled = true }
  }, [token])

  const settled = list.token === token
  const ready = settled && !list.failed
  // '더 보기' 상태는 그 목록 객체에 묶는다. 탭을 바꿨다 돌아와 새로 받은 목록에는 이전 요청 결과가 붙지 않는다.
  const moreState = more.list === list ? more : { loading: false, failed: false }

  const loadMore = () => {
    if (!ready || !list.hasMore || moreState.loading) return
    const base = list
    const next = base.page + 1
    setMore({ list: base, loading: true, failed: false })
    loadPage(next).then(
      res => {
        const items = res?.items ?? []
        setList(prev => (prev !== base ? prev : {
          ...prev,
          items: uniqueById([...prev.items, ...items]),
          page: next,
          // 빈 페이지가 오면 더 받을 것이 없다고 본다 (total 이 그사이 줄었을 때 무한히 누르지 않게)
          hasMore: Boolean(res?.hasMore) && items.length > 0,
          total: res?.total ?? prev.total,
        }))
      },
      () => setMore(m => (m.list === base ? { list: base, loading: false, failed: true } : m)),
    )
  }

  return {
    loading: !settled,
    error: settled && Boolean(list.failed),
    items: ready ? list.items : [],
    hasMore: ready && list.hasMore,
    total: ready ? list.total : undefined,
    loadingMore: moreState.loading,
    moreError: moreState.failed,
    loadMore,
    retry: () => setAttempt(n => n + 1),
  }
}
