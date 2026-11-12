import { severity } from '../../utils/aiFormat'

// 보안 권고 심각도 칩. 심각 = 빨강 채움, 높음 = 빨강 테두리, 보통 = 잉크 테두리, 낮음 = 회색 테두리.
export default function SeverityBadge({ value }) {
  const { label, tone } = severity(value)
  return (
    <span className={`ai-chip ai-sev ai-sev--${tone}`}>
      <span className="sr-only">심각도 </span>{label}
    </span>
  )
}
