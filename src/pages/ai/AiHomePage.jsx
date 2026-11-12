import { Link } from 'react-router-dom'
import { aiApi } from '../../api/ai'
import { AI_SOURCES } from '../../constants/desks'
import { useReadArticles } from '../../hooks/useReadArticles'
import { wasRead } from '../../utils/articles'
import { EXTERNAL, formatParams, pipelineLabel } from '../../utils/aiFormat'
import { timeAgo } from '../../utils/time'
import ArticleByline from '../../components/ArticleByline'
import AiPage from '../../components/ai/AiPage'
import AiSectionHead from '../../components/ai/AiSectionHead'
import AiStatus from '../../components/ai/AiStatus'
import ExternalMark from '../../components/ai/ExternalMark'
import ModelStats from '../../components/ai/ModelStats'
import ModelTags from '../../components/ai/ModelTags'
import PaperItem from '../../components/ai/PaperItem'
import StackItem from '../../components/ai/StackItem'
import { modelAuthor, modelName, sortAdvisories } from '../../components/ai/format'
import { useAiQuery } from '../../components/ai/useAiQuery'
import '../../styles/ai.css'

// 영역마다 따로 불러온다. 하나가 실패해도 나머지는 그대로 보인다.
const loadReleases = () => aiApi.getReleases(1).then(d => d?.models ?? [])
const loadTrending = () => aiApi.getTrending()
const loadArticles = () => aiApi.getArticles('latest', 1).then(d => d?.articles ?? [])
const loadPapers = () => aiApi.getPapers('top').then(d => d?.papers ?? [])
const loadStack = () => aiApi.getStackUpdates()

const ARTICLE_STATE = { desk: 'ai' } // 기사 상세가 불러오는 동안에도 AI 데스크 색으로 그리도록

export default function AiHomePage() {
  const releases = useAiQuery('releases', loadReleases)
  const trending = useAiQuery('trending', loadTrending)
  const articles = useAiQuery('articles', loadArticles)
  const papers = useAiQuery('papers', loadPapers)
  const stack = useAiQuery('stack', loadStack)
  const { isRead } = useReadArticles()

  return (
    <AiPage section="home">
      <AiBand latest={releases.data?.[0]} />

      <main className="ai-main">
        <h1 className="sr-only">AI 데스크</h1>
        <div className="ai-layout">
          <div className="ai-col">
            <NewModelsSection query={releases} />
            <AiArticlesSection query={articles} isRead={isRead} />
            <PapersSection query={papers} />
          </div>

          <div className="ai-col ai-col--side">
            <TrendingSection query={trending} />
            <StackSection query={stack} />
          </div>
        </div>
      </main>
    </AiPage>
  )
}

// ── 상단 띠 (뉴스 데스크의 속보 티커 자리) ──
function AiBand({ latest }) {
  return (
    <div className="ai-band">
      <div className="ai-band-inner">
        <span className="ai-band-label">AI</span>
        <p className="ai-band-intro">새 모델 출시 · 논문 · 개발 소식을 한곳에</p>
        {latest && (
          <a className="ai-band-latest" href={latest.url} {...EXTERNAL}>
            <span className="ai-band-kicker">새 출시</span>
            <span className="ai-band-name">{modelName(latest)}</span>
            {latest.releasedAt && <span className="ai-band-time">{timeAgo(latest.releasedAt)}</span>}
            <ExternalMark />
          </a>
        )}
      </div>
    </div>
  )
}

// ── ① 새로 나온 모델 ──
function NewModelsSection({ query }) {
  const models = query.data ?? []
  const [lead, ...rest] = models
  const grid = rest.slice(0, 4)

  return (
    <section className="ai-section" aria-labelledby="ai-new-models">
      <AiSectionHead id="ai-new-models" title="새로 나온 모델" note="Hugging Face · 좋아요 100개 이상" />
      <AiStatus query={query} />

      {query.data && models.length === 0 && (
        <p className="ai-empty-line">
          아직 기준을 넘긴 새 모델이 없어요. 감시하는 조직이 올린 모델이 좋아요 100개를 넘기면 여기에 올라와요.
        </p>
      )}

      {lead && <ModelLead model={lead} />}

      {grid.length > 0 && (
        <div className="ai-grid2">
          {grid.map(m => <ModelCell key={m.id} model={m} />)}
        </div>
      )}

      {models.length > 0 && (
        <Link className="btn btn--line btn--block ai-more" to="/ai/models">모델 출시 전체 보기</Link>
      )}
    </section>
  )
}

function ModelLead({ model }) {
  return (
    <article className="story ai-lead">
      <p className="ai-lead-kicker">
        <span className="ai-chip ai-chip--marker">가장 최근 출시</span>
        <span className="ai-lead-author ai-mono">{modelAuthor(model)}/</span>
      </p>
      <h3 className="ai-lead-name">
        <a className="story-link" href={model.url} {...EXTERNAL}>
          {modelName(model)}<ExternalMark visual={false} />
        </a>
      </h3>
      <ModelTags model={model} linkLicense />
      {model.summary && <p className="ai-lead-summary">{model.summary}</p>}
      <ModelStats model={model} />
      <span className="ai-lead-cta" aria-hidden="true">Hugging Face에서 보기 {'↗︎'}</span>
    </article>
  )
}

function ModelCell({ model }) {
  return (
    <article className="story ai-model">
      <p className="ai-model-author ai-mono">{modelAuthor(model)}/</p>
      <h3 className="ai-model-name">
        <a className="story-link" href={model.url} {...EXTERNAL}>
          {modelName(model)}<ExternalMark />
        </a>
      </h3>
      <ModelTags model={model} compact />
      <ModelStats model={model} likesOnly />
    </article>
  )
}

// ── ② AI 기사 ──
function AiArticlesSection({ query, isRead }) {
  const list = (query.data ?? []).slice(0, 6)
  const [lead, ...rest] = list
  const titleClass = a => `story-link${wasRead(a, isRead) ? ' title-read' : ''}`

  return (
    <section className="ai-section" aria-labelledby="ai-articles">
      <AiSectionHead id="ai-articles" title="AI 기사" note={`AI 매체 ${AI_SOURCES.length}곳`} />
      <AiStatus query={query} />

      {query.data && list.length === 0 && (
        <div className="ai-empty">
          <p className="ai-empty-text">
            아직 수집된 AI 기사가 없어요. AI타임스·GeekNews·OpenAI 같은 매체 글이 들어오면 여기에 모아 보여드려요.
          </p>
          <div className="ai-empty-sources">
            <span className="ai-empty-label" id="ai-sources-label">모으는 매체</span>
            <ul className="ai-tags" aria-labelledby="ai-sources-label">
              {AI_SOURCES.map(s => <li key={s}><span className="ai-chip ai-chip--quiet">{s}</span></li>)}
            </ul>
          </div>
        </div>
      )}

      {lead && (
        <article className="story ai-article-lead">
          <h3 className="ai-article-lead-title">
            <Link to={`/articles/${lead.id}`} state={ARTICLE_STATE} className={titleClass(lead)}>{lead.title}</Link>
          </h3>
          {lead.summary && <p className="ai-article-lead-summary">{lead.summary}</p>}
          <ArticleByline article={lead} hideCategory />
        </article>
      )}

      {rest.length > 0 && (
        <div className="ai-article-list">
          {rest.map(a => (
            <article key={a.id} className="story ai-article-item">
              <h3 className="ai-article-title">
                <Link to={`/articles/${a.id}`} state={ARTICLE_STATE} className={titleClass(a)}>{a.title}</Link>
              </h3>
              <ArticleByline article={a} hideCategory />
            </article>
          ))}
        </div>
      )}

      {list.length > 0 && (
        <Link className="btn btn--line btn--block ai-more" to="/ai/news">AI 기사 모두 보기</Link>
      )}
    </section>
  )
}

// ── ③ 지금 주목받는 논문 ──
function PapersSection({ query }) {
  const list = (query.data ?? []).slice(0, 6)

  return (
    <section className="ai-section" aria-labelledby="ai-papers">
      <AiSectionHead id="ai-papers" title="지금 주목받는 논문" note="Hugging Face Daily Papers · 최근 이틀 추천순" />
      <AiStatus query={query} />

      {query.data && list.length === 0 && (
        <p className="ai-empty-line">최근 이틀 동안 소개된 논문이 아직 없어요.</p>
      )}

      {list.length > 0 && (
        <div className="ai-grid2">
          {list.map(p => <PaperItem key={p.id} paper={p} variant="card" level={3} />)}
        </div>
      )}

      {list.length > 0 && (
        <Link className="btn btn--line btn--block ai-more" to="/ai/papers">논문 더 보기</Link>
      )}
    </section>
  )
}

// ── 오른쪽 ① 트렌딩 모델 ──
function TrendingSection({ query }) {
  const list = (query.data ?? []).slice(0, 10)

  return (
    <section className="ai-section" aria-labelledby="ai-trending">
      <AiSectionHead id="ai-trending" title="트렌딩 모델" note="Hugging Face" />
      <AiStatus query={query} compact />

      {query.data && list.length === 0 && (
        <p className="ai-empty-line">트렌딩 목록을 아직 받아 오지 못했어요. 잠시 뒤 다시 확인해 주세요.</p>
      )}

      {list.length > 0 && (
        <div className="ai-rank-list">
          {list.map((m, i) => <TrendingItem key={m.id} model={m} rank={i + 1} />)}
        </div>
      )}

      {list.length > 0 && (
        <Link className="btn btn--line btn--block ai-more" to="/ai/models?tab=trending">트렌딩 모델 자세히 보기</Link>
      )}
    </section>
  )
}

function TrendingItem({ model, rank }) {
  const kind = pipelineLabel(model.pipelineTag)
  const params = formatParams(model.parameterCount)

  return (
    <article className="story ai-rank-item">
      <span className={`ai-rank${rank === 1 ? ' ai-rank--top' : ''}`}>
        {rank}<span className="sr-only">위</span>
      </span>
      <div className="ai-rank-body">
        <h3 className="ai-rank-name">
          <a className="story-link" href={model.url} {...EXTERNAL}>
            {modelName(model)}<ExternalMark />
          </a>
        </h3>
        <p className="ai-meta">
          <span className="ai-mono">{modelAuthor(model)}</span>
          {kind && <span>{kind}</span>}
          {params && <span className="ai-mono">{params}</span>}
        </p>
      </div>
      <ModelStats model={model} likesOnly />
    </article>
  )
}

// ── 오른쪽 ② 개발 스택 ──
function StackSection({ query }) {
  const all = query.data ?? []
  const advisories = all.filter(u => u.type === 'ADVISORY')
  const releases = all.filter(u => u.type === 'RELEASE')
  const topAdvisories = sortAdvisories(advisories).slice(0, 3)
  const recentReleases = releases.slice(0, 4)

  return (
    <section className="ai-section" aria-labelledby="ai-stack">
      <AiSectionHead id="ai-stack" title="개발 스택" note="GitHub" />
      <AiStatus query={query} compact />

      {query.data && (
        <>
          <div className="ai-subhead">
            <h3 className="ai-subhead-title">보안 권고</h3>
            <p className="ai-subhead-note">
              {advisories.length > 0 ? <>심각도 순 · 90일 <span className="ai-mono">{advisories.length}</span>건</> : '최근 90일'}
            </p>
          </div>
          {topAdvisories.length > 0
            ? (
              <div className="ai-sitem-list">
                {topAdvisories.map(u => <StackItem key={`${u.type}-${u.url}-${u.title}`} update={u} variant="compact" level={4} />)}
              </div>
            )
            : <p className="ai-empty-line ai-empty-line--sm">최근 90일 동안 올라온 보안 권고가 없어요.</p>}

          <div className="ai-subhead ai-subhead--gap">
            <h3 className="ai-subhead-title">최근 릴리스</h3>
            <p className="ai-subhead-note">
              {releases.length > 0 ? <>30일 <span className="ai-mono">{releases.length}</span>건</> : '최근 30일'}
            </p>
          </div>
          {recentReleases.length > 0
            ? (
              <div className="ai-sitem-list">
                {recentReleases.map(u => <StackItem key={`${u.type}-${u.url}-${u.title}`} update={u} variant="compact" level={4} />)}
              </div>
            )
            : <p className="ai-empty-line ai-empty-line--sm">최근 30일 동안 나온 새 릴리스가 없어요.</p>}

          {all.length > 0 && (
            <Link className="btn btn--line btn--block ai-more" to="/ai/stack">개발 스택 전체 보기</Link>
          )}
        </>
      )}
    </section>
  )
}
