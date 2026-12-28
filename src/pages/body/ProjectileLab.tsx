import { useState } from 'react'
import { Paths } from '../../components/ScienceFigure'
import { at, bestAngle, fall, range } from '../../lib/projectile'

const FIELDS = [
  { key: 'v', label: '속도', unit: 'm/s', min: 1, max: 15, step: 0.1 },
  { key: 'deg', label: '각도', unit: '°', min: 5, max: 85, step: 1 },
  { key: 'h', label: '높이 차이', unit: 'm', min: 0, max: 3, step: 0.1 },
] as const

/** 투사체 카드: 속도 · 각도 · 높이를 밀어 보며 길을 비교한다 (흐린 선 = 같은 속도로 가장 멀리 가는 길) */
export default function ProjectileLab() {
  const [x, setX] = useState({ v: 3.3, deg: 35, h: 0.2 })
  const best = bestAngle(x.v, x.h)
  // 각도를 바꿔도 눈금이 그대로이게 가장 먼 거리 · 가장 높은 높이에 맞춘다
  const max = [range(x.v, best, x.h), at(x.v, 85, x.h, fall(x.v, 85) / 2)[1]] as const
  return (
    <section className="card space-y-3">
      <h2 className="card-title">직접 밀어 보기: 투사체</h2>
      <div className="grid gap-4 md:grid-cols-2">
      <div className="overflow-hidden rounded-xl">
        <Paths fig={{ kind: 'paths', max, paths: [{ name: `${x.deg}°`, ...x, tone: 1 }, { name: `가장 먼 각도 ${best.toFixed(0)}°`, ...x, deg: best, tone: 0, faint: true }], text: '흐린 선이 가장 멀리 가는 길' }} />
      </div>
      <div>
      {FIELDS.map((f) => (
        <label key={f.key} className="block font-bold">
          {f.label} {f.key === 'deg' ? x.deg : x[f.key].toFixed(1)}
          {f.unit === '°' ? '°' : ` ${f.unit}`}
          <input type="range" className="mt-1 h-12 w-full accent-brand" min={f.min} max={f.max} step={f.step} value={x[f.key]} onChange={(e) => setX({ ...x, [f.key]: Number(e.target.value) })} />
        </label>
      ))}
      </div>
      </div>
      <p role="status" className="rounded-xl bg-line/40 p-3 font-bold">
        간 거리 {range(x.v, x.deg, x.h).toFixed(2)} m · 이 속도와 높이에서는 {best.toFixed(0)}°일 때 {max[0].toFixed(2)} m로 가장 멀어요
      </p>
      <p className="hint">공기 저항은 뺀 계산이에요. 높이 차이는 떨어지는 곳보다 얼마나 높은 데서 출발하는지예요. 사람은 각도에 따라 낼 수 있는 속도도 달라져요.</p>
    </section>
  )
}
