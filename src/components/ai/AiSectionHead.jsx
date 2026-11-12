// 굵은 선 아래 섹션 제목. note 는 오른쪽 끝의 작은 출처 표시 (예: 'Hugging Face').
export default function AiSectionHead({ id, title, note }) {
  return (
    <div className="ai-section-head">
      <h2 className="ai-section-title" id={id}>{title}</h2>
      {note && <p className="ai-section-note">{note}</p>}
    </div>
  )
}
