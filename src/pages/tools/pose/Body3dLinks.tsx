const BASE = 'https://huhonduk-glitch.github.io/body3d/'
/** 공용 3D 화면(body-viewer 저장소)의 주소. 동작이 늘면 여기에 한 줄 더한다 */
const MOVES = [
  ['longjump', '제자리멀리뛰기 (온몸)'],
  ['shuttle', '10m 왕복달리기 (온몸)'],
  ['medball', '메디신볼 던지기 (온몸)'],
  ['jump', '제자리멀리뛰기 (한쪽 다리)'],
  ['squat', '스쿼트'],
  ['kick', '무릎 신전'],
  ['rise', '발꿈치 들기'],
  ['curl', '팔꿈치 굴곡'],
]

/** 자세 분석 화면 아래: 동작에 쓰는 뼈 · 근육을 3D로 (새 탭) */
export default function Body3dLinks() {
  return (
    <section className="card space-y-3">
      <p className="card-title">3D로 보는 뼈 · 근육</p>
      <div className="grid grid-cols-2 gap-2">
        {MOVES.map(([move, label]) => (
          <a key={move} href={`${BASE}?move=${move}`} target="_blank" rel="noreferrer" className="btn btn-soft">
            {label} ↗
          </a>
        ))}
        <a href={BASE} target="_blank" rel="noreferrer" className="btn btn-soft">
          모든 부위 이름 ↗
        </a>
      </div>
      <p className="hint">새 탭에서 열려요. 「온몸」은 머리부터 발까지 함께 움직이고, 나머지는 그 동작에 쓰는 한쪽 다리나 팔만 보여 줘요. 뼈 · 근육 · 장기 이름은 [모든 부위 이름]에서 찾아요. 찍은 영상과 이어지지 않는 학습용 모형이에요.</p>
    </section>
  )
}
