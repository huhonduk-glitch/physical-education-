import { SETEUK_SOURCES } from '../../lib/seteukSource'
import { useApp } from '../../state/AppContext'

/** 세특에 반영할 근거 종류 켜고 끄기 (모든 학생에 같이 적용, 한 학생만은 근거 옆 [빼기]) */
export default function SourceChips() {
  const { settings, updateSettings, readOnly } = useApp()
  const off = settings.seteukOff
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="세특에 반영할 것">
      {SETEUK_SOURCES.map(({ id, label }) => {
        const on = !off.includes(id)
        return (
          <button key={id} type="button" aria-pressed={on} disabled={readOnly} className={`min-h-[44px] rounded-full px-3 text-[0.8rem] font-bold lg:min-h-[30px] ${on ? 'bg-brand text-white' : 'bg-fill text-ink-3 line-through'}`} onClick={() => updateSettings({ seteukOff: on ? [...off, id] : off.filter((x) => x !== id) })}>
            {label}
          </button>
        )
      })}
    </div>
  )
}
