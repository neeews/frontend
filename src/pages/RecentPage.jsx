import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { articlesApi } from '../api/articles'
import { useReadArticles } from '../hooks/useReadArticles'
import { wasRead } from '../utils/articles'
import SiteHeader from '../components/SiteHeader'
import SiteFooter from '../components/SiteFooter'
import HighlightItem from '../components/HighlightItem'
import '../styles/main.css'
import '../styles/category.css'

export default function RecentPage() {
  const { isRead } = useReadArticles()
  // null = 불러오는 중 / { articles, failed }
  const [data, setData] = useState(null)

  useEffect(() => {
    let cancelled = false
    articlesApi.getRecent()
      .then(articles => { if (!cancelled) setData({ articles, failed: false }) })
      .catch(() => { if (!cancelled) setData({ articles: [], failed: true }) })
    return () => { cancelled = true }
  }, [])

  return (
    <div className="category-page desk-news">
      <SiteHeader activeCategory="요즘" />
      <main className="cat-main">
        <div className="cat-side">
          <h1 className="cat-page-title">요즘 중요한 기사</h1>
          <p className="cat-desc">
            최근 7일 동안 여러 매체가 함께 다룬 일을 많이 보도된 순서로 모았어요. 며칠 뉴스를 못 봤다면 여기부터 읽어 보세요.
          </p>
          <p className="cat-desc"><Link to="/">오늘의 기사 보기</Link></p>
        </div>
        <div className="cat-content cat-content--no-back">
          {data === null && <p className="state-msg" role="status">불러오는 중...</p>}
          {data?.failed && <p className="state-msg">지금은 불러오지 못했어요. 잠시 뒤 다시 들러 주세요.</p>}
          {data && !data.failed && data.articles.length === 0 && <p className="state-msg">아직 모인 기사가 없어요.</p>}
          {data?.articles.map((a, i) => (
            <HighlightItem key={a.id} article={a} rank={i + 1} read={wasRead(a, isRead)} />
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
