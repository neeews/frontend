import { commercialUse } from '../../utils/aiFormat'

// 상업 이용 판정 칩. 라이선스 이름만 보고 낸 참고 정보라
// '라이선스 확인 필요'는 점선 테두리 회색으로 두어 '상업 이용 가능'(초록)처럼 보이지 않게 한다.
export default function CommercialBadge({ value }) {
  const { label, tone } = commercialUse(value)
  return <span className={`ai-chip ai-chip--${tone}`}>{label}</span>
}
