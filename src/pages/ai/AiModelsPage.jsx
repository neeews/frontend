import { useSearchParams } from 'react-router-dom'
import { aiApi } from '../../api/ai'
import AiPage from '../../components/ai/AiPage'
import AiSubLayout from '../../components/ai/AiSubLayout'
import AiStatus from '../../components/ai/AiStatus'
import AiMoreButton from '../../components/ai/AiMoreButton'
import CommercialBadge from '../../components/ai/CommercialBadge'
import ModelRow from '../../components/ai/ModelRow'
import { useAiPagedList } from '../../components/ai/useAiQuery'
import '../../styles/ai.css'

const RELEASE_PAGE_SIZE = 20 // 백엔드 ModelReleaseService.PAGE_SIZE

const TABS = [
  { key: 'releases', label: '새 출시' },
  { key: 'trending', label: '트렌딩' },
]

const DESCRIPTION = {
  releases: 'Qwen·DeepSeek·Meta·Google·NVIDIA 등 14개 조직이 Hugging Face에 올린 새 모델 중 좋아요 100개를 넘긴 것만 모았어요.',
  trending: 'Hugging Face에서 지금 가장 주목받는 모델 10개예요. 30분마다 새로 받아 와요.',
}

const EMPTY = {
  releases: '아직 기준을 넘긴 새 모델이 없어요. 감시하는 조직이 올린 모델이 좋아요 100개를 넘기면 여기에 올라와요.',
  trending: '트렌딩 목록을 아직 받아 오지 못했어요. 잠시 뒤 다시 확인해 주세요.',
}

const LOADERS = {
  releases: page => aiApi.getReleases(page).then(d => {
    const items = d?.models ?? []
    const total = d?.total ?? 0
    return { items, total, hasMore: items.length > 0 && page * RELEASE_PAGE_SIZE < total }
  }),
  trending: () => aiApi.getTrending().then(items => ({ items, hasMore: false })),
}

// 자동 판정 결과를 믿고 상업 서비스에 쓰지 않도록, 목록 옆에 판정 기준을 늘 같이 둔다.
function LicenseNotice() {
  return (
    <aside className="ai-notice" aria-labelledby="ai-notice-title">
      <p className="ai-notice-title" id="ai-notice-title">상업 이용 표시는 참고용이에요</p>
      <p>
        상업 이용 표시는 라이선스 이름만 보고 판정한 참고 정보예요.
        서비스에 쓰기 전에 라이선스 원문을 꼭 확인하세요.
      </p>
      <ul className="ai-legend">
        <li>
          <CommercialBadge value="ALLOWED" />
          <span>MIT·Apache-2.0처럼 상업 이용을 허락하는 라이선스</span>
        </li>
        <li>
          <CommercialBadge value="NON_COMMERCIAL" />
          <span>CC BY-NC 계열처럼 비영리 조항이 붙은 라이선스</span>
        </li>
        <li>
          <CommercialBadge value="CHECK_REQUIRED" />
          <span>자체 라이선스이거나 조건이 붙어 있어 원문을 읽어야 하는 경우</span>
        </li>
      </ul>
    </aside>
  )
}

export default function AiModelsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = searchParams.get('tab') === 'trending' ? 'trending' : 'releases'
  const list = useAiPagedList(tab, LOADERS[tab])

  const selectTab = key => setSearchParams(key === 'releases' ? {} : { tab: key }, { replace: true })

  return (
    <AiPage section="models">
      <AiSubLayout
        title="새 모델"
        tabsLabel="모델 목록"
        tabs={TABS}
        active={tab}
        onSelect={selectTab}
        description={DESCRIPTION[tab]}
        aside={<LicenseNotice />}
      >
        <AiStatus query={list} />

        {!list.loading && !list.error && list.items.length === 0 && (
          <p className="state-msg ai-state">{EMPTY[tab]}</p>
        )}

        {list.items.length > 0 && (
          <div className="ai-rows">
            {list.items.map((m, i) => (
              <ModelRow key={m.id} model={m} rank={tab === 'trending' ? i + 1 : null} />
            ))}
          </div>
        )}

        <AiMoreButton list={list} shown={list.items.length} total={list.total} />
      </AiSubLayout>
    </AiPage>
  )
}
