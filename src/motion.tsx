import { StrictMode, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { defaultSettings, type AppSettings } from './db/settings'
import type { PapsStandards } from './lib/paps'
import PosePage from './pages/tools/pose/PosePage'
import RecordPage from './pages/tools/pose/RecordPage'
import { AppContext, type AppContextValue } from './state/AppContext'
import 'pretendard/dist/web/variable/pretendardvariable.css'
import './index.css'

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
      <Routes>
        <Route path="/tools/record" element={<RecordPage />} />
        <Route path="*" element={<PosePage />} />
      </Routes>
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
