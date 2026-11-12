import { useSearchParams } from 'react-router-dom'
import { aiApi } from '../../api/ai'
import AiPage from '../../components/ai/AiPage'
import AiSubLayout from '../../components/ai/AiSubLayout'
import AiStatus from '../../components/ai/AiStatus'
import StackItem from '../../components/ai/StackItem'
import { groupByDay } from '../../components/ai/format'
import { useAiQuery } from '../../components/ai/useAiQuery'
import '../../styles/ai.css'

const TYPES = ['ADVISORY', 'RELEASE']

const EMPTY = {
  ALL: '최근 올라온 소식이 없어요.',
  ADVISORY: '최근 90일 동안 올라온 보안 권고가 없어요.',
  RELEASE: '최근 30일 동안 나온 새 릴리스가 없어요.',
}

// 전체를 한 번 받아 화면에서 나눈다. 30건 안팎이라 탭을 바꿀 때마다 다시 부르지 않고, 탭에 건수도 붙일 수 있다.
const loadUpdates = () => aiApi.getStackUpdates()

export default function AiStackPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const requested = searchParams.get('type')?.toUpperCase()
  const type = TYPES.includes(requested) ? requested : 'ALL'
  const query = useAiQuery('stack', loadUpdates)

  const all = query.data ?? []
  const counts = query.data
    ? {
        ALL: all.length,
        ADVISORY: all.filter(u => u.type === 'ADVISORY').length,
        RELEASE: all.filter(u => u.type === 'RELEASE').length,
      }
    : {}
  const filters = [
    { key: 'ALL', label: '전체', count: counts.ALL },
    { key: 'ADVISORY', label: '보안 권고', count: counts.ADVISORY },
    { key: 'RELEASE', label: '릴리스', count: counts.RELEASE },
  ]
  const visible = type === 'ALL' ? all : all.filter(u => u.type === type)
  const days = groupByDay(visible)

  const selectType = key => setSearchParams(key === 'ALL' ? {} : { type: key }, { replace: true })

  return (
    <AiPage section="stack">
      <AiSubLayout
        title="개발 스택"
        tabsLabel="종류"
        tabs={filters}
        active={type}
        onSelect={selectType}
        description="neeews 백엔드가 쓰는 Spring Boot · Hibernate · Jackson 등의 새 정식 릴리스(최근 30일)와 보안 권고(최근 90일)를 GitHub에서 모았어요."
      >
        <AiStatus query={query} />

        {query.data && days.length === 0 && <p className="state-msg ai-state">{EMPTY[type]}</p>}

        {days.length > 0 && (
          <div className="ai-days">
            {days.map(day => (
              <div key={day.key} className="ai-day">
                <h2 className="ai-day-date">
                  <span className="ai-mono">{day.label}</span>
                  {day.weekday && <span className="ai-day-week">{day.weekday}요일</span>}
                </h2>
                <div className="ai-day-items">
                  {day.items.map(u => (
                    <StackItem key={`${u.type}-${u.url}-${u.title}`} update={u} variant="full" level={3} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </AiSubLayout>
    </AiPage>
  )
}
