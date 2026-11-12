// 새 창으로 열리는 외부 링크(Hugging Face · GitHub · arXiv) 표시. 화면에는 ↗, 스크린 리더에는 '(새 창)'.
// visual={false}: ↗ 를 다른 자리에 따로 그릴 때(말줄임으로 잘릴 수 있는 제목 등) 읽기용 글만 남긴다.
// U+FE0E 는 일부 기기에서 ↗ 가 이모지 그림으로 바뀌지 않게 글자 모양으로 고정한다.
export default function ExternalMark({ visual = true }) {
  return (
    <>
      {visual && <span className="ai-ext" aria-hidden="true">{'↗︎'}</span>}
      <span className="sr-only">(새 창)</span>
    </>
  )
}
