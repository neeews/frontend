import { EXTERNAL } from '../../utils/aiFormat'
import ExternalMark from './ExternalMark'

// HF 의 'other' 는 목록에 없는 라이선스라는 뜻이라 id 그대로 두면 읽히지 않는다.
const LICENSE_LABEL = { other: '기타 라이선스' }

// 라이선스 칩. link 면 라이선스 원문(licenseUrl)으로 간다 — 상업 이용 판정을 직접 확인할 곳.
export default function LicenseChip({ model, link = false }) {
  const id = model.license
  const known = Boolean(id) && !LICENSE_LABEL[id]
  const label = id ? (LICENSE_LABEL[id] ?? id) : '라이선스 미표기'
  // 라이선스 id 는 'nvidia-open-model-license-agreement' 처럼 길어서 좁은 화면에서 칩 안에서 줄을 바꾼다
  const className = `ai-chip${known ? ' ai-chip--mono ai-chip--wrap' : ''}`
  const content = <><span className="sr-only">라이선스 </span>{label}</>

  if (link && model.licenseUrl) {
    return (
      <a className={`${className} ai-chip--link`} href={model.licenseUrl} {...EXTERNAL}>
        {content}<ExternalMark />
      </a>
    )
  }
  return <span className={className}>{content}</span>
}
