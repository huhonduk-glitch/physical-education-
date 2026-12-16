import { useState } from 'react'
import BottomSheet from '../../../components/BottomSheet'
import { METRIC_INFO, type MetricId } from '../../../lib/sljump'

// 이륙 방향은 근거가 약해 고칠 점으로 고르지 않고, 뒤로 무너짐은 있음/없음이라 범위가 없다
const JUMP_ITEMS = (Object.keys(METRIC_INFO) as MetricId[])
  .filter((id) => id !== 'toAngle' && id !== 'fallBack')
  .map((id) => ({ id: id as string, label: METRIC_INFO[id].label, unit: METRIC_INFO[id].unit as string }))
type Targets = Partial<Record<string, { min?: number; max?: number; tip?: string }>>

const num = (s: string) => (s.trim() === '' || Number.isNaN(Number(s)) ? undefined : Number(s))

/** 선생님 기준: 측정값마다 최소 · 최대 · 연습 방법. 비워 두면 그 항목은 고칠 점으로 고르지 않는다 */
export default function TargetsSheet({ targets, onSave, onClose, items = JUMP_ITEMS }: { targets: Targets; onSave: (t: Targets) => void; onClose: () => void; items?: { id: string; label: string; unit: string }[] }) {
  const IDS = items.map((x) => x.id)
  const info = Object.fromEntries(items.map((x) => [x.id, x]))
  const [rows, setRows] = useState(() =>
    Object.fromEntries(IDS.map((id) => [id, { min: targets[id]?.min?.toString() ?? '', max: targets[id]?.max?.toString() ?? '', tip: targets[id]?.tip ?? '' }])),
  )
  const set = (id: string, k: 'min' | 'max' | 'tip', v: string) => setRows((r) => ({ ...r, [id]: { ...r[id], [k]: v } }))
  const save = () => {
    const out: Targets = {}
    for (const id of IDS) {
      const r = rows[id]
      const t = { min: num(r.min), max: num(r.max), tip: r.tip.trim() || undefined }
      if (t.min !== undefined || t.max !== undefined) out[id] = t
    }
    onSave(out)
  }
  return (
    <BottomSheet title="기준 정하기" sub="공개 연구에서 각도 목표 범위를 찾지 못해 기본값이 없어요. 선생님이 지도하는 기준을 넣으면 그 기준으로 고칠 점을 골라요." onClose={onClose}>
      <div className="space-y-4">
        {IDS.map((id) => (
          <fieldset key={id} className="space-y-1.5">
            <legend className="label">
              {info[id].label} {info[id].unit && `(${info[id].unit === '다리' ? '다리 길이의 배' : info[id].unit})`}
            </legend>
            <div className="flex gap-2">
              <input className="field w-1/2" inputMode="decimal" placeholder="최소" aria-label={`${info[id].label} 최소`} value={rows[id].min} onChange={(e) => set(id, 'min', e.target.value)} />
              <input className="field w-1/2" inputMode="decimal" placeholder="최대" aria-label={`${info[id].label} 최대`} value={rows[id].max} onChange={(e) => set(id, 'max', e.target.value)} />
            </div>
            <input className="field w-full" placeholder="벗어났을 때 학생에게 할 말 (선택)" aria-label={`${info[id].label} 연습 방법`} value={rows[id].tip} onChange={(e) => set(id, 'tip', e.target.value)} />
          </fieldset>
        ))}
        <button type="button" className="btn btn-primary w-full" onClick={save}>
          저장
        </button>
      </div>
    </BottomSheet>
  )
}
