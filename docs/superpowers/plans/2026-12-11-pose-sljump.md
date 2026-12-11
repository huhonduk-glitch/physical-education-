# 자세 분석 · 제자리멀리뛰기 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 옆에서 찍은 제자리멀리뛰기 영상에서 몸 33점을 기기 안에서 자동으로 찾아, 핵심 순간 4개 · 각도 · 체공 시간 · 고칠 점 1~2개를 몇 초 안에 보여 준다.

**Architecture:** 브라우저 glue(`poseDetect.ts`: MediaPipe로 장면마다 몸 점) → 순수 함수(`poseSeries.ts`: 쪽 · 방향 · 빈칸 채우기 · Butterworth / `sljump.ts`: 순간 찾기 · 측정 · 고칠 점) → 화면(`src/pages/tools/pose/`). 순수 함수만 단위 시험(MediaPipe는 jsdom에서 안 돎).

**Tech Stack:** React 19 · TypeScript · Vite 8 · vite-plugin-pwa · Vitest · `@mediapipe/tasks-vision` 1.3.0

**Spec:** `docs/superpowers/specs/2026-12-11-pose-sljump-design.md`

## Global Constraints

- 영상 · 몸 점은 기기 메모리에만. 네트워크로 보내는 코드 없음. 앱이 구글 저장소 주소를 직접 부르지 않는다(인식 파일은 `import.meta.env.BASE_URL + 'pose/'`).
- 인식 파일: lite `…/pose_landmarker_lite/float16/1/pose_landmarker_lite.task` SHA-256 `59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a` (5,777,746 B), full `…/pose_landmarker_full/float16/1/pose_landmarker_full.task` SHA-256 `5134a3aad27a58b93da0088d431f366da362b44e3ccfbe3462b3827a839011b1` (9,398,198 B), 앞부분 `https://storage.googleapis.com/mediapipe-models/pose_landmarker`. 저장소에 커밋하지 않음(`.gitignore`).
- 각도는 `src/lib/motion.ts`의 `jointAngle`(0~180) · `segmentAngle`(−180~180) · `tilt`(0~90)만 쓴다. 모든 각도 값은 이 범위 안.
- 점수 · 달성률(%) 없음. 목표 범위 기본값 없음(`poseTargets` 기본 `{}`). 출처 있는 기본 문장은 팔 흔들기 하나: 「팔을 흔든 점프가 평균 21.2% 더 멀리」 — Ashby & Heegaard (2002) *J Biomech* 35:1631–1637, Zhou 외 (2020) 리뷰. 이륙 방향 참고 문장: 「29~38°가 최적으로 여겨져 왔지만 이유는 분명하지 않고, 이륙 속도가 더 중요해요 — Zhou 외 (2020) ← Wakai & Linthorne (2005)」(고칠 점으로 고르지 않음).
- 「팔 흔들기 거의 없음」을 가르는 값(팔 뒤로 20° 미만)은 목표가 아니라 **없음 감지 문턱**이라고 코드 주석에 적는다.
- 흔들림 거르기: 4차 Butterworth 저역, 6 Hz, 앞뒤 한 번씩(위상 지연 없음). fps < 15면 거르지 않음.
- 50 fps 아래 영상은 「빠른 동작이라 정확도가 떨어질 수 있어요(60fps 권장)」 안내.
- UI 한국어 · 해요체 · 터치 48px · 색은 파랑 기본 · 빨강 지도 · 초록 완료.
- 실제 학생 영상 · 몸 점 자료를 커밋하지 않는다. 시험 자료는 지어낸 궤적만.
- 커밋마다 `video-pose` 브랜치를 바로 push(CLAUDE.md). main 병합 · 배포는 교사가 「합쳐서 배포해」라고 할 때만.

## Review Focus

1. 사람이 안 보이거나 반쯤 잘린 영상 → 멈추지 않고 「사람을 찾지 못했어요 · 전신이 보이게 다시 찍어 주세요」 (Task 2 `buildSeries` null 시험, Task 4 화면 처리)
2. 오른쪽 → 왼쪽으로 뛴 영상 → 왼쪽 → 오른쪽과 같은 값 (Task 3 거울 시험)
3. 30 fps · 장면 간격이 고르지 않은 파일 → fps를 장면 간격 가운데값으로 재고 안내, 계산은 계속 (Task 2 시험)
4. 한 장면만 몸 점이 튐(옆 사람 · 잘못 인식) → 그 장면을 빈칸으로 보고 채움 (Task 2 시험)
5. 착지 전에 끊긴 영상 → landing null, 체공 시간 null, 화면은 「착지 순간을 직접 골라 주세요」 (Task 3 시험)

---

### Task 1: 인식 파일 준비 · 의존성 · PWA 캐시

**Files:**
- Create: `scripts/fetch-pose-models.mjs`
- Modify: `package.json` (dependency, `predev` · `prebuild` · `pretest` 아님), `.gitignore`, `vite.config.ts:38-50`

- [ ] **Step 1:** `npm i --save-exact @mediapipe/tasks-vision@1.3.0`
- [ ] **Step 2:** `scripts/fetch-pose-models.mjs` — lite · full을 위 주소에서 `public/pose/models/`로 받고 SHA-256이 다르면 지우고 `process.exit(1)`, 이미 있고 해시가 맞으면 건너뜀. `node_modules/@mediapipe/tasks-vision/wasm/*`를 `public/pose/wasm/`으로 복사. `package.json`에 `"fetch:pose": "node scripts/fetch-pose-models.mjs"`, `predev` · `prebuild`에서 부름.
- [ ] **Step 3:** `.gitignore`에 `public/pose/`. `vite.config.ts` workbox: `globIgnores`에 `'pose/**'`, `runtimeCaching`에 `/\/pose\//` → `CacheFirst`(cacheName `pose-assets`, 만료 없음).
- [ ] **Step 4: 확인** — `npm run build` → `dist/pose/models/pose_landmarker_full.task` · `dist/pose/wasm/vision_wasm_internal.wasm` 있음, `grep -c pose_landmarker dist/sw.js` = 0(미리 받기 목록에 없음, runtimeCaching 정규식만).
- [ ] **Step 5: 커밋 · push** — `자세 분석 1: MediaPipe 인식 파일 빌드 때 받기 · PWA 캐시`

### Task 2: 몸 점 시계열 (`poseSeries.ts`)

**Files:**
- Create: `src/lib/poseSeries.ts`
- Test: `tests/poseSeries.test.ts`

**Interfaces:**
- Produces:
  - `LM`(MediaPipe 번호: 어깨 11/12 · 팔꿈치 13/14 · 손목 15/16 · 엉덩이 23/24 · 무릎 25/26 · 발목 27/28 · 뒤꿈치 29/30 · 발끝 31/32, 왼쪽이 홀수)
  - `interface LmPt { x: number; y: number; v: number }` (0~1 정규화, y 아래로 +, v = 보임 정도)
  - `interface PoseFrame { t: number; pts: LmPt[] | null }` (t 초)
  - `type Joint = 'shoulder' | 'elbow' | 'wrist' | 'hip' | 'knee' | 'ankle' | 'heel' | 'toe'`
  - `interface Series { t: number[]; fps: number; side: 'l' | 'r'; dir: 1 | -1; leg: number; j: Record<Joint, Pt[]> }` — 좌표는 x에 가로세로비를 곱하고 `dir`이 −1이면 x를 뒤집어 **앞 = +x**, y는 아래로 +. `leg` = 엉덩이–발목 거리 가운데값.
  - `fillGaps(vals: (number | null)[]): number[]` (선형 보간, 양 끝은 가장 가까운 값)
  - `butterworth(x: number[], fs: number, fc?: number): number[]` (fc 기본 6, 4차 = 2차 구간 2개, 앞뒤 한 번씩, 끝 왜곡 줄이려 반사 덧대기)
  - `buildSeries(frames: PoseFrame[], aspect: number): Series | null` — 사람 있는 장면 10개 미만이면 null. 쪽 = 그 쪽 점 v 평균이 큰 쪽. v < 0.5 또는 엉덩이가 앞 장면보다 `leg` 넘게 튄 장면은 빈칸. 방향 = 엉덩이 x의 처음 20% 평균 → 마지막 20% 평균 부호. fps = 1 / 장면 간격 가운데값.

- [ ] **Step 1: 실패하는 시험 쓰기** — `tests/poseSeries.test.ts`:
  - `fillGaps([null, 1, null, 3, null])` → `[1, 1, 2, 3, 3]`
  - `butterworth`: fs 60, 2초 — 상수 5 → 모두 5(±1e-6); 1 Hz 사인(진폭 1) 가운데 구간 진폭 0.97~1.03, 최고점 장면 차이 ≤ 1; 20 Hz 사인 가운데 구간 진폭 < 0.1; fs 10이면 입력 그대로
  - `buildSeries`: 사람 9장면 → null; 오른쪽 점 v 0.9 · 왼쪽 0.3 → side `'r'`; 엉덩이가 x 0.2→0.7로 움직이면 dir 1, 0.7→0.2면 −1이고 Series 엉덩이 x가 늘어남; 장면 간격 [1/30, 1/30, 1/15, 1/30…] → fps 30; 가운데 한 장면만 엉덩이 x +0.5 튐 → 그 장면 값이 앞뒤 사이(보간)
- [ ] **Step 2:** `npx vitest run tests/poseSeries.test.ts` → FAIL(모듈 없음)
- [ ] **Step 3:** `src/lib/poseSeries.ts` 구현(위 Interfaces). Butterworth 계수는 쌍선형 변환(사전 왜곡 `tan(π·fc/fs)`), 4차는 Q = 0.5412 · 1.3066 두 구간.
- [ ] **Step 4:** 시험 PASS
- [ ] **Step 5: 커밋 · push** — `자세 분석 2: 몸 점 시계열(쪽 · 방향 · 빈칸 · Butterworth 6Hz)`

### Task 3: 제자리멀리뛰기 계산 (`sljump.ts`)

**Files:**
- Create: `src/lib/sljump.ts`, `tests/fixtures/sljumpSynth.ts`
- Test: `tests/sljump.test.ts`

**Interfaces:**
- Consumes: `Series`, `Joint` (Task 2), `jointAngle` · `segmentAngle` · `tilt` (`motion.ts`)
- Produces:
  - `interface Phases { lowest: number | null; takeoff: number | null; apex: number | null; landing: number | null }` (Series 장면 번호)
  - `findPhases(s: Series): Phases` — 바닥 = 최저점 전 발(뒤꿈치 · 발끝 중 아래쪽) y 가운데값; 떠 있음 = 아래쪽 발 y < 바닥 − 0.03·leg; 가장 긴 떠 있음 구간의 첫 장면 = takeoff, 그 뒤 첫 닿음 = landing(없으면 null); lowest = takeoff 전 엉덩이 y 최대; apex = 떠 있음 구간 엉덩이 y 최소. 떠 있음 구간이 없으면 takeoff · apex · landing null, lowest는 전체 엉덩이 y 최대.
  - `type MetricId = 'kneeLow' | 'hipLow' | 'ankleLow' | 'trunkLow' | 'armBack' | 'kneeTo' | 'hipTo' | 'leanTo' | 'armFwd' | 'toAngle' | 'flight' | 'landReach' | 'fallBack'`
  - `interface Metric { id: MetricId; label: string; value: number | null; unit: '°' | '초' | '다리' | ''; at: keyof Phases }`
  - `armTrunk(s: Series, i: number): number | null` — 몸통 아래 방향(어깨→엉덩이)에서 팔(어깨→손목)까지 부호 있는 각, **뒤로 = +**, (−180, 180]
  - `measure(s: Series, p: Phases): Metric[]` — kneeLow 엉덩이–무릎–발목 / hipLow 어깨–엉덩이–무릎 / ankleLow 무릎–발목–발끝 / trunkLow 90 − tilt(엉덩이, 어깨) (수직에서 기운 정도) / armBack = lowest−0.5초 ~ takeoff 사이 armTrunk 최대 / kneeTo · hipTo = takeoff 관절각 / leanTo = tilt(발목, 어깨) / armFwd = −armTrunk(takeoff) / toAngle = takeoff → takeoff+max(1, round(0.05·fps)) 엉덩이 이동 segmentAngle / flight = t[landing] − t[takeoff] (소수 둘째) / landReach = landing 때 (발끝 x − 엉덩이 x)/leg (소수 둘째) / fallBack = landing 뒤 0.5초 안에 엉덩이 x < landing 때 뒤꿈치 x 이면 1, 아니면 0. 순간이 null이면 그 값 null.
  - `type PoseTargets = Partial<Record<MetricId, { min?: number; max?: number; tip?: string }>>`
  - `interface Feedback { id: MetricId | 'armSwing'; say: string; why: string; off: number }`
  - `pickFeedback(m: Metric[], targets: PoseTargets): Feedback[]` — 최대 2개, off 큰 것 먼저. 팔 흔들기: armBack < 20(없음 감지 문턱)이면 `{ id: 'armSwing', say: '팔을 뒤로 크게 흔들었다가 앞위로 뻗어요', why: '팔을 흔든 점프가 평균 21.2% 더 멀리 — Ashby & Heegaard (2002)', off: 1 }`. 교사 기준: 범위 밖이면 off = 벗어난 양 / max(1, max − min 또는 10), say = tip 또는 `${label} ${value}${unit} → 목표 ${범위}`, why = `선생님 기준`. toAngle은 고르지 않음.
  - `TO_ANGLE_NOTE` (Global Constraints의 이륙 방향 문장 그대로)
- `tests/fixtures/sljumpSynth.ts`: `synthJump(o?: { fps?: number; dir?: 1 | -1; cutBeforeLanding?: boolean; noArm?: boolean }): { frames: PoseFrame[]; truth: { lowest: number; takeoff: number; landing: number } }` — 서기 0.5초 → 웅크리기(무릎 약 90°, 팔 뒤로) → 이륙(다 폄, 팔 앞위) → 포물선 비행 0.5초 → 착지 → 0.5초 서 있음. 모든 점 v 1.

- [ ] **Step 1: 실패하는 시험 쓰기** — `tests/sljump.test.ts`:
  - `findPhases(buildSeries(synthJump().frames, 1))`: lowest · takeoff · landing이 truth와 ±2장면, apex는 takeoff와 landing 사이
  - `flight`가 truth 체공 시간 ±0.05초
  - `dir: -1`로 만든 영상의 measure 값이 `dir: 1`과 각 ±1° 같음
  - `cutBeforeLanding` → landing null, flight null, landReach null
  - armTrunk: 몸통 수직 · 팔 수평 뒤 → 90 ±1, 수평 앞 → −90 ±1, 몸통과 나란히 아래 → 0 ±1
  - 모든 각도 값이 정의 범위 안(관절각 0~180, armBack · armFwd −180~180, trunkLow · leanTo 0~90)
  - pickFeedback: `noArm` → 첫 항목 id `'armSwing'`; targets `{ kneeLow: { min: 80, max: 100 } }`이고 kneeLow 54 → `kneeLow` 항목 포함, 3개 이상 벗어나도 길이 2; targets `{}` · 팔 흔듦 → `[]`; toAngle 기준이 있어도 고르지 않음
- [ ] **Step 2:** `npx vitest run tests/sljump.test.ts` → FAIL
- [ ] **Step 3:** `src/lib/sljump.ts` 구현(위 Interfaces)
- [ ] **Step 4:** 시험 PASS (문턱 0.03·leg는 시험이 통과하는 범위에서 조정 가능)
- [ ] **Step 5: 커밋 · push** — `자세 분석 3: 제자리멀리뛰기 순간 찾기 · 측정 · 고칠 점`

### Task 4: 화면 (찍기 · 분석 · 결과)

**Files:**
- Create: `src/lib/poseDetect.ts`, `src/pages/tools/pose/PosePage.tsx`, `src/pages/tools/pose/PoseResult.tsx`, `src/pages/tools/pose/skeleton.ts`, `src/pages/tools/pose/TargetsSheet.tsx`
- Modify: `src/App.tsx` (lazy route `/tools/pose`), `src/lib/nav.ts:119` (다음 줄에 `{ to: '/tools/pose', label: '자세 분석', icon: 'eye', desc: '제자리멀리뛰기 · 자동 뼈대', feature: 'tools' }`), `src/pages/tools/VideoPage.tsx` (맨 위에 자세 분석 바로가기 줄), `src/db/settings.ts` (`poseTargets: PoseTargets`, 기본 `{}`)
- Test: `tests/poseResult.test.tsx`

**Interfaces:**
- Consumes: Task 2 · 3 전부, `useToolPeople` · `SourceCard`(`src/pages/tools/common.tsx`), `BottomSheet`, `Collapse`, `ActionBar`, `PageHeader`, `useWakeLock`, `saveBlob`
- Produces:
  - `loadLandmarker(model: 'lite' | 'full'): Promise<PoseLandmarker>` — `FilesetResolver.forVisionTasks(BASE + 'pose/wasm')`, `modelAssetPath: BASE + 'pose/models/pose_landmarker_<model>.task'`, `runningMode: 'VIDEO'`, `numPoses: 1`, GPU 먼저 · 실패하면 CPU
  - `analyzeVideo(video: HTMLVideoElement, lm: PoseLandmarker, onProgress: (p: number) => void, signal: AbortSignal): Promise<PoseFrame[]>` — 재생하며 `requestVideoFrameCallback`마다 `pause()` → `detectForVideo(video, mediaTime·1000)` → `play()`(장면을 놓치지 않게). 같은 mediaTime은 건너뜀. rVFC가 없으면 1/30초씩 seek하며 읽기.
  - `drawSkeleton(ctx: CanvasRenderingContext2D, pts: LmPt[], w: number, h: number, side: 'l' | 'r'): void` — 얼굴 점 빼고 선 · 점(가까운 쪽 진하게), 흰 선 + 검은 테두리(DrawLayer와 같은 모양)
  - `PoseResult` props: `{ url: string; frames: PoseFrame[]; aspect: number; targets: PoseTargets; label: string; onNext: () => void }`

- [ ] **Step 1: 실패하는 시험 쓰기** — `tests/poseResult.test.tsx`: `synthJump({ noArm: true })`로 `PoseResult`를 그리면 「최저점」 「이륙」 「최고점」 「착지」 칩, 「팔을 뒤로 크게 흔들었다가」 문장, 「체공」 글자가 보임. `frames`가 사람 없는 장면뿐이면 「사람을 찾지 못했어요」.
- [ ] **Step 2:** 시험 FAIL 확인
- [ ] **Step 3:** 구현 — PosePage 흐름: 학생 고르기(선택) → 촬영 안내(옆에서 · 폰 고정 · 전신과 구름선 · 일반 촬영 60fps · 다른 사람 없이) → [앱으로 찍기](카메라 + lite 뼈대 미리보기, MediaRecorder로 녹화) / [찍어 둔 영상 고르기] → full로 분석(진행 막대 · [그만]) → `PoseResult`. 결과: 영상 + 뼈대(지금 시각에 가장 가까운 장면) · ◀▶ 한 장씩 · 0.25×/1× · 순간 칩(누르면 그 장면, 칩을 고른 채 ◀▶ = 그 순간 옮기기 → 다시 measure) · 큰 「이번엔 이것 하나!」 칸(pickFeedback 첫 항목, 없으면 측정값 요약 + 「[기준 정하기]에 목표를 넣으면 고칠 점을 골라 줘요」) · 체공 · fps(50 미만 안내) · Collapse 「측정값 표」(값 · 기준 · 이륙 방향 참고 문장) · Collapse 「같은 날 시도 비교」(PosePage가 들고 있는 시도 배열, 시도마다 줄자 기록 cm 입력 칸, 가장 먼 시도 강조) · [장면 저장](PNG). TargetsSheet: 측정값마다 최소 · 최대 · 연습 방법 → `settings.poseTargets`. 화면을 나가면 objectURL · 카메라 · landmarker 정리. 영상 파일 · 몸 점은 저장하지 않음.
- [ ] **Step 4:** `npx vitest run` 전체 PASS, `npx tsc -b` 오류 0
- [ ] **Step 5: 커밋 · push** — `자세 분석 4: 찍기 · 분석 · 결과 화면, 메뉴 · 기준 정하기`

### Task 5: 문서 · 실제 브라우저 확인

**Files:**
- Modify: `public/changelog.json`(맨 위, `to: '/tools/pose'`), `CHANGELOG.md`(v1.31.0), `package.json` version, `src/pages/HelpPage.tsx:136` 아래 한 단락, `src/data/botFaq.ts`(답 `pose`: 자세 분석 쓰는 법 · 촬영 요령 · 영상은 기기 안), `portfolio/manual.md`(동작 영상 절 아래), `public/manual/index.html`(같은 내용 한 단락), `CLAUDE.md`(6-35 새 절: 무엇 · 근거 · 파일 · 확인 결과)

- [ ] **Step 1:** 위 문서 고치기(사실은 spec · 이 계획에 있는 것만)
- [ ] **Step 2: 확인** — `npx vitest run` · `TZ=UTC npx vitest run` · `npm run build` 모두 통과
- [ ] **Step 3: 실제 브라우저** — `npx vite preview` + Playwright(폰 390×844): 자유 이용 제자리멀리뛰기 영상(위키미디어 공용 등, 저장소 밖 scratchpad)으로 [찍어 둔 영상 고르기] → 분석 시간 · 순간 칩 · 뼈대 겹침 · 고칠 점이 보이는지 캡처. 네트워크 기록에 앱 주소 밖 요청이 없는지 확인. 영상이 없으면 그 사실을 보고하고 교사 영상을 기다림.
- [ ] **Step 4: 커밋 · push** — `자세 분석 5: 사용법 · 설명서 · 업데이트 소식, v1.31.0`
- [ ] **Step 5:** 교사에게 보고: 캡처 · 분석 시간 · 정확도 확인(Kinovea 대조)은 교사 영상 3~5개가 오면 한다는 것 · 「합쳐서 배포해」 기다림
