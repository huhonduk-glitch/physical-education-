import { lazy, StrictMode, Suspense, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { defaultSettings, type AppSettings } from './db/settings'
import type { PapsStandards } from './lib/paps'
import PosePage from './pages/tools/pose/PosePage'
import RecordPage from './pages/tools/pose/RecordPage'
import { AppContext, type AppContextValue } from './state/AppContext'
import 'pretendard/dist/web/variable/pretendardvariable.css'
import './index.css'

// 운동생리학 · 운동역학 수업자료: 임용 학습 앱에서 연결 (2026-12-29 교사 요청)
const BodyPage = lazy(() => import('./pages/body/BodyPage'))
const BodyDeckPage = lazy(() => import('./pages/body/BodyPage').then((m) => ({ default: m.BodyDeckPage })))
const BodySlidesPage = lazy(() => import('./pages/body/BodyPage').then((m) => ({ default: m.BodySlidesPage })))

/** 자세 분석만 따로 여는 페이지(/motion/). 기준(선생님이 정한 범위)만 이 브라우저에 두고, 학생 자료 저장소는 쓰지 않는다 */
const KEY = 'pelog.motion.targets'
type Targets = Pick<AppSettings, 'poseTargets' | 'repTargets'>

function readTargets(): Partial<Targets> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Targets>
  } catch {
    return {}
  }
}

function Standalone() {
  const [settings, setSettings] = useState<AppSettings>(() => ({ ...defaultSettings(), ...readTargets() }))
  const ctx = useMemo<AppContextValue>(
    () => ({
      settings,
      updateSettings: async (patch) => {
        const next = { ...settings, ...patch }
        setSettings(next)
        try {
          localStorage.setItem(KEY, JSON.stringify({ poseTargets: next.poseTargets, repTargets: next.repTargets }))
        } catch {
          /* 저장 못 해도 이 화면에서는 쓴다 */
        }
      },
      lock: () => {},
      readOnly: false,
      standards: {} as PapsStandards, // 자세 분석은 PAPS 기준표를 쓰지 않는다
    }),
    [settings],
  )
  return (
    <AppContext.Provider value={ctx}>
      <Suspense fallback={<p className="p-6 text-center">불러오는 중…</p>}>
      <Routes>
        <Route path="/tools/record" element={<RecordPage />} />
        <Route path="/body" element={<BodyPage />} />
        <Route path="/mechanics" element={<BodyPage field="운동역학" />} />
        {['/body/:deck', '/mechanics/:deck'].map((p) => <Route key={p} path={p} element={<BodyDeckPage />} />)}
        {['/body/:deck/slides', '/mechanics/:deck/slides'].map((p) => <Route key={p} path={p} element={<BodySlidesPage />} />)}
        <Route path="*" element={<PosePage />} />
      </Routes>
      </Suspense>
    </AppContext.Provider>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <Standalone />
    </HashRouter>
  </StrictMode>,
)
