import { EXTERNAL } from '../../utils/aiFormat'
import { modelName } from './format'
import ExternalMark from './ExternalMark'
import ModelTags from './ModelTags'
import ModelStats from './ModelStats'

// 새 모델 화면의 한 줄. 행 전체가 Hugging Face 모델 페이지로 가고, 라이선스 칩은 원문으로 따로 간다.
// rank 를 주면(트렌딩) 왼쪽에 순위 숫자가 온다. 1위만 형광펜.
export default function ModelRow({ model, rank }) {
  return (
    <article className={`story ai-mrow${rank ? ' ai-mrow--ranked' : ''}`}>
      {rank && (
        <span className={`ai-rank${rank === 1 ? ' ai-rank--top' : ''}`}>
          {rank}<span className="sr-only">위</span>
        </span>
      )}
      <div className="ai-mrow-body">
        <h2 className="ai-mrow-name">
          <a className="story-link" href={model.url} {...EXTERNAL}>
            {modelName(model)}<ExternalMark />
          </a>
        </h2>
        <p className="ai-mrow-id ai-mono">{model.id}</p>
        <ModelTags model={model} showBase linkLicense />
        {model.summary && <p className="ai-mrow-summary">{model.summary}</p>}
      </div>
      <ModelStats model={model} dateStyle="short" stacked />
    </article>
  )
}
