import SiteHeader from '../SiteHeader'
import SiteFooter from '../SiteFooter'
import '../../styles/ai.css'

// AI 데스크 화면 틀. 최상위 .desk-ai 가 그 안의 형광펜(--marker)을 하늘색으로 바꾼다.
// .ai-page 는 세로 flex 라 SiteFooter 가 바닥에 붙는다.
export default function AiPage({ section, children }) {
  return (
    <div className="desk-ai ai-page">
      <SiteHeader desk="ai" activeSection={section} />
      {children}
      <SiteFooter />
    </div>
  )
}
