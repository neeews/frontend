import { useSearchParams } from 'react-router-dom'
import { aiApi, PAPER_PERIODS, isoWeek, yearMonth } from '../../api/ai'
import AiPage from '../../components/ai/AiPage'
import AiSubLayout from '../../components/ai/AiSubLayout'
import AiStatus from '../../components/ai/AiStatus'
import AiMoreButton from '../../components/ai/AiMoreButton'
import PaperItem from '../../components/ai/PaperItem'
import { useAiPagedList } from '../../components/ai/useAiQuery'
import '../../styles/ai.css'

const PERIOD_KEYS = PAPER_PERIODS.map(p => p.key)

// 이번 주·이번 달의 기간 값(서울 날짜 기준). 목록 키·요청·안내가 모두 이 값 하나를 쓴다.
const periodValueOf = period => (period === 'week' ? isoWeek() : period === 'month' ? yearMonth() : '')

// 탭마다 무엇을 어떤 순서로 보여주는지. 이번 주·이번 달은 기간 값을 같이 보여준다.
function periodHint(period, value) {
  if (period === 'top') return '최근 이틀 · 추천 많은 순'
  if (period === 'latest') return '새로 소개된 순'
  return <><span className="ai-mono">{value}</span> · 추천 많은 순</>
}

const EMPTY = {
  top: '최근 이틀 동안 소개된 논문이 아직 없어요.',
  latest: '아직 소개된 논문이 없어요.',
  week: '이번 주에 소개된 논문이 아직 없어요. 주 초에는 비어 있을 수 있어요.',
  month: '이번 달에 소개된 논문이 아직 없어요.',
}

const loadPapers = (period, value) => page => aiApi.getPapers(period, page, value || undefined).then(d => ({
  items: d?.papers ?? [],
  hasMore: period !== 'top' && Boolean(d?.hasNext), // '지금 추천'은 한 페이지뿐이다
}))

export default function AiPapersPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const requested = searchParams.get('period')
  const period = PERIOD_KEYS.includes(requested) ? requested : 'top'
  const periodValue = periodValueOf(period)
  // 키에 기간 값을 넣어, 날짜가 바뀌면 새 기간의 1페이지부터 다시 받는다 (이전 주 목록 뒤에 다음 주가 붙지 않게)
  const list = useAiPagedList(`${period}:${periodValue}`, loadPapers(period, periodValue))

  const selectPeriod = key => setSearchParams(key === 'top' ? {} : { period: key }, { replace: true })

  return (
    <AiPage section="papers">
      <AiSubLayout
        title="논문"
        tabsLabel="기간"
        tabs={PAPER_PERIODS}
        active={period}
        onSelect={selectPeriod}
        description="Hugging Face Daily Papers에 소개된 AI 논문이에요. 요약은 Hugging Face가 만든 영문 요약이에요."
        hint={periodHint(period, periodValue)}
      >
        <AiStatus query={list} />

        {!list.loading && !list.error && list.items.length === 0 && (
          <p className="state-msg ai-state">{EMPTY[period]}</p>
        )}

        {list.items.length > 0 && (
          <div className="ai-rows">
            {list.items.map(p => <PaperItem key={p.id} paper={p} variant="row" level={2} />)}
          </div>
        )}

        <AiMoreButton list={list} />
      </AiSubLayout>
    </AiPage>
  )
}
