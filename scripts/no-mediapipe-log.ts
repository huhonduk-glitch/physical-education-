import type { Plugin } from 'vite'

// MediaPipe tasks-vision 1.3.0 · 1.4.0은 사용 통계(쓴 기능 · 기기 종류 · 처리 속도 · 판)를 60초마다 Google로 보낸다(끄는 옵션 없음).
// CLAUDE.md 0-4(분석 도구 금지)라 빌드 때 주소를 about:invalid로 바꾼다 → 네트워크 없이 바로 실패하고 기록기가 스스로 멈춘다.
export const MP_LOG_URL = 'https://odml.pa.googleapis.com/v1/log'

export function stripMediapipeLog(code: string): string {
  const n = code.split(MP_LOG_URL).length - 1
  if (n !== 1) throw new Error(`MediaPipe 기록 주소가 ${n}곳 — 판이 바뀌었으면 보내기 막는 방법을 다시 확인하세요`)
  return code.replace(MP_LOG_URL, 'about:invalid')
}

export const noMediapipeLog = (): Plugin => ({
  name: 'no-mediapipe-log',
  enforce: 'pre',
  transform(code, id) {
    if (id.includes('@mediapipe') && code.includes(MP_LOG_URL)) return { code: stripMediapipeLog(code), map: null }
  },
  generateBundle(_, bundle) {
    for (const f of Object.values(bundle)) {
      if (f.type === 'chunk' && f.code.includes('odml.pa.googleapis.com')) this.error(`${f.fileName}에 MediaPipe 사용 통계 주소가 남아 있어요`)
    }
  },
})
