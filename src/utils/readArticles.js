const STORAGE_KEY = 'readArticleIds'
const MAX_STORED = 500

export function getReadArticleIds() {
  try {
    return new Set(JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [])
  } catch {
    return new Set()
  }
}

// 마이페이지에서 읽은 기록을 지울 때, 서버 기록만 지우면 이 브라우저에서는 계속 읽은 기사로 흐리게 보인다.
export function forgetArticleRead(id) {
  const ids = getReadArticleIds()
  if (!ids.delete(id)) return ids
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...ids])) } catch { /* 저장 실패면 다음에 다시 지운다 */ }
  return ids
}

export function clearReadArticles() {
  try { localStorage.removeItem(STORAGE_KEY) } catch { /* 저장소를 못 쓰면 지울 것도 없다 */ }
  return new Set()
}

export function markArticleRead(id) {
  const ids = getReadArticleIds()
  if (ids.has(id)) return ids
  ids.add(id)
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...ids].slice(-MAX_STORED)))
  return ids
}
