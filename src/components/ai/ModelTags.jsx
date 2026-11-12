import { formatParams, pipelineLabel } from '../../utils/aiFormat'
import CommercialBadge from './CommercialBadge'
import LicenseChip from './LicenseChip'

const fullNumber = new Intl.NumberFormat('ko-KR')

// 모델 태그 줄: 종류 · 파라미터 · (베이스 모델) · 라이선스 · 상업 이용.
// compact: 좁은 칸용 — 라이선스 칩은 빼되 상업 이용 판정은 남긴다.
export default function ModelTags({ model, showBase = false, linkLicense = false, compact = false }) {
  const kind = pipelineLabel(model.pipelineTag)
  const params = formatParams(model.parameterCount)
  const base = showBase && model.baseModel && model.baseModel !== model.id ? model.baseModel : null

  return (
    <ul className="ai-tags">
      {kind && <li><span className="ai-chip">{kind}</span></li>}
      {params && (
        <li>
          <span className="ai-chip ai-chip--mono" title={`파라미터 ${fullNumber.format(model.parameterCount)}개`}>
            <span className="sr-only">파라미터 </span>{params}
          </span>
        </li>
      )}
      {base && (
        <li>
          <span className="ai-chip ai-chip--mono ai-chip--quiet ai-chip--wrap">
            <span className="ai-chip-key">base:</span> {base}
          </span>
        </li>
      )}
      {!compact && <li><LicenseChip model={model} link={linkLicense} /></li>}
      <li><CommercialBadge value={model.commercialUse} /></li>
    </ul>
  )
}
