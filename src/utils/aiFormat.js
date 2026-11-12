// AI 데스크 표시용 포맷 함수 모음

// Hugging Face pipeline_tag → 한국어 이름. 모르는 태그는 원문 그대로 보여준다.
const PIPELINE_LABEL = {
  'text-generation': '텍스트 생성',
  'text2text-generation': '텍스트 생성',
  'image-text-to-text': '멀티모달',
  'any-to-any': '멀티모달',
  'visual-question-answering': '멀티모달',
  'text-to-image': '이미지 생성',
  'image-to-image': '이미지 편집',
  'text-to-video': '영상 생성',
  'image-to-video': '영상 생성',
  'text-to-speech': '음성 합성',
  'text-to-audio': '오디오 생성',
  'automatic-speech-recognition': '음성 인식',
  'audio-text-to-text': '음성 이해',
  'feature-extraction': '임베딩',
  'sentence-similarity': '임베딩',
  'text-ranking': '리랭커',
  'text-classification': '텍스트 분류',
  'token-classification': '개체명 인식',
  'translation': '번역',
  'summarization': '요약',
  'image-classification': '이미지 분류',
  'object-detection': '객체 탐지',
  'image-segmentation': '이미지 분할',
  'depth-estimation': '깊이 추정',
  'time-series-forecasting': '시계열 예측',
  'robotics': '로보틱스',
  'reinforcement-learning': '강화학습',
  'video-text-to-text': '영상 이해',
  'image-to-3d': '3D 생성',
  'text-to-3d': '3D 생성',
  'keypoint-detection': '키포인트 탐지',
  'zero-shot-image-classification': '이미지 분류',
}

export const pipelineLabel = tag => (tag ? PIPELINE_LABEL[tag] ?? tag : null)

// 4741793792 → '4.7B', 763205315794 → '763B', 209312256 → '209M'
export function formatParams(count) {
  if (!count || count <= 0) return null
  const units = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']]
  for (const [size, unit] of units) {
    if (count >= size) {
      const v = count / size
      return `${v >= 100 ? Math.round(v) : Number(v.toFixed(1))}${unit}`
    }
  }
  return String(count)
}

const compact = new Intl.NumberFormat('ko-KR', { notation: 'compact', maximumFractionDigits: 1 })
const full = new Intl.NumberFormat('ko-KR')

// 4880 → '4,880', 47817 → '4.8만'
export const formatCount = n => (n == null ? '0' : n >= 10000 ? compact.format(n) : full.format(n))

// 백엔드 CommercialUse. 라이선스 id만으로 확정되는 것만 '가능/불가'로 판정하고 나머지는 확인 필요로 둔다.
// 자동 판정을 믿고 상업 서비스에 쓰면 안 되므로 '확인 필요'를 '가능'처럼 보이게 하지 않는다.
export const COMMERCIAL_USE = {
  ALLOWED: { label: '상업 이용 가능', tone: 'ok' },
  NON_COMMERCIAL: { label: '비상업 전용', tone: 'danger' },
  CHECK_REQUIRED: { label: '라이선스 확인 필요', tone: 'check' },
}

export const commercialUse = value => COMMERCIAL_USE[value] ?? COMMERCIAL_USE.CHECK_REQUIRED

// GitHub 보안 권고 severity (low | medium | moderate | high | critical)
const SEVERITY = {
  critical: { label: '심각', tone: 'critical', rank: 0 },
  high: { label: '높음', tone: 'high', rank: 1 },
  medium: { label: '보통', tone: 'medium', rank: 2 },
  moderate: { label: '보통', tone: 'medium', rank: 2 },
  low: { label: '낮음', tone: 'low', rank: 3 },
}

export const severity = value => SEVERITY[value?.toLowerCase?.()] ?? { label: value ?? '알 수 없음', tone: 'low', rank: 4 }

// '2026-11-03T12:53:54' → '11.3' (올해) / '2025.11.3' (다른 해)
export function formatShortDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const sameYear = d.getFullYear() === new Date().getFullYear()
  return sameYear
    ? `${d.getMonth() + 1}.${d.getDate()}`
    : `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`
}

// 외부 링크 공통 속성
export const EXTERNAL = { target: '_blank', rel: 'noopener noreferrer' }
