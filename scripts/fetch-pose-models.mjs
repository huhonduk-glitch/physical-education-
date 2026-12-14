// 자세 분석 인식 파일을 public/pose/에 둔다 (저장소에는 넣지 않음, 빌드 · 개발 서버 전에 실행).
// 앱은 구글 저장소를 직접 부르지 않고 이 사본만 쓴다 — 학교망 차단 · 개인정보(0-4).
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const BASE = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker'
const MODELS = {
  lite: '59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a',
  full: '5134a3aad27a58b93da0088d431f366da362b44e3ccfbe3462b3827a839011b1',
  heavy: '64437af838a65d18e5ba7a0d39b465540069bc8aae8308de3e318aad31fcbc7b', // 정밀 분석 (30.7 MB)
}
const sha = (buf) => createHash('sha256').update(buf).digest('hex')

mkdirSync('public/pose/models', { recursive: true })
mkdirSync('public/pose/wasm', { recursive: true })

for (const [name, hash] of Object.entries(MODELS)) {
  const out = `public/pose/models/pose_landmarker_${name}.task`
  if (existsSync(out) && sha(readFileSync(out)) === hash) continue
  const res = await fetch(`${BASE}/pose_landmarker_${name}/float16/1/pose_landmarker_${name}.task`)
  if (!res.ok) throw new Error(`pose model ${name}: HTTP ${res.status}`)
  const buf = Buffer.from(await res.arrayBuffer())
  if (sha(buf) !== hash) throw new Error(`pose model ${name}: SHA-256 mismatch`)
  writeFileSync(out, buf)
  console.log(`pose model ${name}: ${buf.length} bytes`)
}

// FilesetResolver.forVisionTasks()가 기본으로 찾는 두 파일만 (module 판은 쓰지 않음)
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) {
  copyFileSync(`node_modules/@mediapipe/tasks-vision/wasm/${f}`, `public/pose/wasm/${f}`)
}
