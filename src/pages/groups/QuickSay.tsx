import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../../components/Icon'
import type { ClassGroup, Student } from '../../db/types'
import type { CheckItem } from '../../lib/checkBoard'
import { memberNo } from '../../lib/groups'
import { actionLabel, parseSay, type SayAction, type SayMember } from '../../lib/quickSay'

const OPEN_KEY = 'pe.quickSay.open'
const readOpen = () => {
  try {
    return localStorage.getItem(OPEN_KEY) === '1'
  } catch {
    return false
  }
}

interface SpeechRecognitionLike {
  lang: string
  interimResults: boolean
  continuous: boolean
  processLocally?: boolean
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null
  onerror: ((ev: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

type SpeechCtor = new () => SpeechRecognitionLike

function getSpeechCtor(): SpeechCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor }
  const C = w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
  // 0-4: 보통 음성 인식은 소리를 구글 · 애플 서버로 보낸다(학생 이름 · 관찰이 기기 밖으로).
  // 기기 안 인식(processLocally)을 지원하는 브라우저에서만 쓰고, 없으면 버튼을 숨긴다.
  return C && 'processLocally' in C.prototype ? C : null
}

interface Props {
  group: ClassGroup
  list: Student[]
  items: CheckItem[]
  readOnly: boolean
  /** 확인한 뒤 저장. 화면에 보여 줄 결과 글을 돌려준다 */
  onApply: (studentIds: string[], action: SayAction) => Promise<string>
}

/**
 * 빠른 입력 (2026-11-11, Phase B 고도화): "3 7 체육복" · "12 견학 부상" · "5 지각" · "3 관찰 팀원 격려 #협동심"처럼
 * 적거나 말하면 읽은 내용을 보여 주고, [기록]을 눌러야 저장한다. 규칙 기반 오프라인 파싱 + 브라우저 음성 입력(지원 기기).
 */
export function QuickSay({ group, list, items, readOnly, onApply }: Props) {
  const [open, setOpenState] = useState(readOpen)
  const [text, setText] = useState('')
  const [asked, setAsked] = useState('')
  const [done, setDone] = useState('')
  const [busy, setBusy] = useState(false)
  const [listening, setListening] = useState(false)
  const [voiceErr, setVoiceErr] = useState('')
  const recogRef = useRef<SpeechRecognitionLike | null>(null)
  const speechSupported = useMemo(() => getSpeechCtor() !== null, [])
  const members: SayMember[] = useMemo(() => list.map((s) => ({ id: s.id, no: memberNo(group, s), name: s.name })), [group, list])
  const result = useMemo(() => (asked ? parseSay(asked, members, items) : null), [asked, members, items])

  useEffect(() => {
    return () => {
      try {
        recogRef.current?.stop()
      } catch {
        /* 무시 */
      }
    }
  }, [])

  const setOpen = (v: boolean) => {
    setOpenState(v)
    try {
      localStorage.setItem(OPEN_KEY, v ? '1' : '0')
    } catch {
      /* 무시 */
    }
  }

  const toggleVoice = () => {
    setVoiceErr('')
    if (listening) {
      try {
        recogRef.current?.stop()
      } catch {
        /* 무시 */
      }
      setListening(false)
      return
    }
    const Ctor = getSpeechCtor()
    if (!Ctor) return
    try {
      const r = new Ctor()
      r.lang = 'ko-KR'
      r.interimResults = true
      r.continuous = false
      r.processLocally = true
      r.onresult = (ev) => {
        const parts: string[] = []
        for (let i = 0; i < ev.results.length; i++) {
          parts.push(ev.results[i][0].transcript)
        }
        const heard = parts.join(' ').trim()
        if (heard) setText(heard)
      }
      r.onerror = (ev) => {
        setListening(false)
        if (ev.error === 'not-allowed') setVoiceErr('마이크 권한을 허용해 주세요.')
        else if (ev.error !== 'no-speech' && ev.error !== 'aborted') setVoiceErr('이 기기에서는 기기 안 한국어 음성 인식을 쓸 수 없어요. 글로 적어 주세요.')
      }
      r.onend = () => {
        setListening(false)
      }
      recogRef.current = r
      setListening(true)
      r.start()
    } catch {
      setListening(false)
      setVoiceErr('이 브라우저에서는 음성 입력을 시작할 수 없어요.')
    }
  }

  const apply = async () => {
    if (!result?.ok || busy) return
    setBusy(true)
    try {
      setDone(
        await onApply(
          result.students.map((s) => s.id),
          result.action,
        ),
      )
      setText('')
      setAsked('')
    } finally {
      setBusy(false)
    }
  }

  if (readOnly) return null
  if (!open)
    return (
      <button type="button" className="block px-1 text-sm font-bold text-brand" onClick={() => setOpen(true)}>
        빠른 입력 열기 — “3 7 체육복” · “3 관찰 팀원 격려 #협동심” ›
      </button>
    )
  return (
    <section className="card space-y-2" aria-label="빠른 입력">
      <div className="flex items-center gap-2">
        <p className="card-title flex-1">빠른 입력</p>
        <button type="button" className="text-sm font-bold text-ink-3" onClick={() => setOpen(false)}>
          접기
        </button>
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          setDone('')
          setVoiceErr('')
          setAsked(text.trim())
        }}
      >
        <input
          className="field min-h-[48px] flex-1"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="예: 3 7 체육복 · 12 견학 부상 · 3 관찰 팀원 격려 #협동심"
          aria-label="빠른 입력 글"
          enterKeyHint="done"
        />
        {speechSupported && (
          <button
            type="button"
            className={`btn min-h-[48px] px-3 ${listening ? 'btn-danger' : 'btn-soft'}`}
            aria-pressed={listening}
            aria-label={listening ? '음성 입력 멈추기' : '음성으로 입력'}
            title={listening ? '듣는 중… 누르면 멈춤' : '음성 입력'}
            onClick={toggleVoice}
          >
            <Icon name="mic" size={20} />
          </button>
        )}
        <button type="submit" className="btn btn-soft px-4" disabled={!text.trim()}>
          읽기
        </button>
      </form>
      {listening && (
        <p className="text-xs font-bold text-danger" role="status">
          듣고 있어요… “3번 7번 체육복” 또는 “3번 관찰 모둠원 격려”처럼 말해 보세요.
        </p>
      )}
      {voiceErr && (
        <p className="text-xs font-bold text-caution" role="alert">
          {voiceErr}
        </p>
      )}
      {result && !result.ok && (
        <p className="rounded-xl bg-danger-light px-3 py-2 text-sm font-bold text-danger" role="alert">
          {result.error}
        </p>
      )}
      {result?.ok && (
        <div className="space-y-2 rounded-2xl bg-brand-light p-3">
          <p className="font-extrabold text-brand">{actionLabel(result.action)}</p>
          <p className="leading-relaxed font-bold">{result.students.map((s) => `${s.no} ${s.name}`).join(' · ')}</p>
          {result.action.kind === 'observation' && (
            <div className="space-y-1.5 rounded-xl bg-white/80 px-3 py-2 text-sm">
              <p className="font-semibold text-ink">{result.action.note}</p>
              {result.action.tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {result.action.tags.map((tag) => (
                    <span key={tag} className="rounded-full bg-brand-light px-2 py-0.5 text-xs font-bold text-brand">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
          <div className="flex gap-2">
            <button type="button" className="btn btn-outline flex-1" onClick={() => setAsked('')}>
              취소
            </button>
            <button type="button" className="btn btn-primary flex-1" disabled={busy} onClick={() => void apply()}>
              {result.students.length}명 기록
            </button>
          </div>
        </div>
      )}
      {done && <p className="text-sm font-bold text-ok">{done}</p>}
      {!result && !done && (
        <p className="hint">
          학생 번호(또는 이름) + 할 일. 항목 · 견학 · 결석/지각/조퇴/결과 · 자유 관찰 메모(예: 3 관찰 리시브 정확함 #배구). 읽은 내용을 확인한 뒤 저장해요.
        </p>
      )}
    </section>
  )
}
