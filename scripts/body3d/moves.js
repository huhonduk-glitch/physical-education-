// 종목 「기술」 장에 쓰는 자세 (각도의 뜻은 body.js rotations(), 이름은 src/data/sportSkills.ts에서 씀)
import { POSE as P } from './shots.js'

const R = [-1, 0.1, 0.12], RF = [-1, 0.14, 0.75], F = [-0.3, 0.12, 1], FR = [-0.15, 0.12, 1], FL = [0.1, 0.16, 1]
const on = (re, c = '#ff4d3d') => ({ [re]: c })
const LEGS = 'gluteus_maximus|rectus_femoris|vastus_.*|gastrocnemius|soleus'
const ball = (r, color, line) => ({ kind: 'ball', r, color, ...(line ? { line } : { seam: false }) })
const BB = ball(0.12, '#e07a2e', '#2a1a12'), VB = ball(0.105, '#f1e3a0', '#3466b8'), SB = ball(0.11, '#f2f4f8', '#20242c'), HB = ball(0.09, '#4aa3df', '#13324a')
const TB = ball(0.034, '#d7f04a'), CB = ball(0.037, '#f4f6fa'), FB = ball(0.036, '#f4f6fa'), PB = ball(0.037, '#d7f04a'), KB = ball(0.6, '#e85a9b'), BV = ball(0.2, '#7fc4ff', '#2b5fa8')
const hold = (b, s = 'r', dy = -0.02) => ({ ...b, at: `hand_${s}`, off: [0, dy, b.r + 0.008] })
/** 두 손 사이의 공: 오른손에서 몸 가운데 쪽으로 */
const both = (b, off = [0.1, -0.03, 0.06]) => ({ ...b, at: 'hand_r', off })
const put = (b, x, y, z) => ({ ...b, pos: [x, y, z] })
const TR = { kind: 'racket', at: 'hand_r', dims: [0.68, 0.13, 0.17] }, BR = { kind: 'racket', at: 'hand_r', dims: [0.67, 0.1, 0.135], color: '#6ea8ff' }
const PD = { kind: 'racket', at: 'hand_r', dims: [0.4, 0.1, 0.125], color: '#ff9f43' }, TT = { kind: 'paddle', at: 'hand_r' }
const BAT = { kind: 'bat', at: 'hand_r' }, DISC = { kind: 'disc', at: 'hand_r', off: [0, -0.11, 0] }, STICK = { kind: 'stick', at: 'hand_r' }
const s = (pose, more = {}) => ({ pose, dir: R, floor: 0, ...more })
const low = { pitch: 26, hip: { flex: 74, abd: 18 }, knee: 74, flat: 'rl', neck: { flex: -18 } }
const step = { pitch: 8, hip_l: { flex: 34, abd: 4 }, knee_l: 22, hip_r: { flex: -14, abd: 6 }, knee_r: 26, flat: 'l', ankle_r: -12, toe_r: 24 }
const under = { pitch: 26, hip_l: { flex: 58, abd: 4 }, knee_l: 44, hip_r: { flex: 6, abd: 8 }, knee_r: 40, flat: 'l', ankle_r: -10, toe_r: 30, neck: { flex: -18 } }
/** 스틱: 오른손은 가운데, 왼손은 끝 */
const stick = (d) => { const n = Math.hypot(...d), o = d.map((v) => (-v / n) * 0.3); return [{ ik: { l: { to: 'r', out: o } } }, { ...STICK, aim: d, out: o }] }
const [GR, SR] = stick([-0.12, -0.8, 0.6]), [GB, SB2] = stick([-0.5, -0.72, -0.35]), [GS, SS] = stick([-0.1, -0.62, 0.8])
const RUN = P.sprint

export const MOVES = {
  // 농구 · 넷볼 · 츄크볼 · 핸드볼
  'dribble-high': s({ ...RUN, pitch: 12, shoulder_r: { flex: 28, abd: 10 }, elbow_r: 62, wrist_r: -10, pron_r: 80 }, { props: [{ ...BB, at: 'hand_r', out: [0, -0.34, 0.06] }] }),
  'dribble-low': s({ ...low, shoulder_r: { flex: 14, abd: 26 }, elbow_r: 48, pron_r: 70, shoulder_l: { flex: 62, abd: 24 }, elbow_l: 70 }, { dir: RF, mark: on(LEGS), props: [{ ...BB, at: 'hand_r', off: [0, -0.2, 0.08] }] }),
  'dribble-change': s({ ...low, lumbar: { twist: 10 }, shoulder_r: { flex: 26, abd: 16, horiz: 34 }, elbow_r: 42, pron_r: 40, shoulder_l: { flex: 22, abd: 22 }, elbow_l: 44 }, { dir: F, mark: on(LEGS), props: [{ ...BB, at: 'hand_r', off: [0.14, -0.22, 0.08] }] }),
  'pass-chest': s({ ...step, pitch: 4, shoulder: { flex: 24, abd: 30 }, elbow: 122, wrist: -20, pron: 40 }, { dir: RF, props: [both(BB, [0.12, 0, 0.05])] }),
  'pass-push': s({ ...step, pitch: 12, shoulder: { flex: 88, horiz: 12 }, elbow: 6, pron: 60, wrist: 20 }, { dir: RF, mark: on('triceps_brachii|pectoralis_major'), props: [{ ...BB, at: 'hand_r', off: [0.12, -0.24, 0.05] }] }),
  'pass-bounce': s({ ...step, pitch: 20, shoulder: { flex: 62, horiz: 12 }, elbow: 8, pron: 60 }, { dir: RF, mark: on('triceps_brachii|pectoralis_major'), props: [{ ...BB, at: 'hand_r', off: [0.12, -0.3, 0.05] }] }),
  'layup-step': s({ ...RUN, pitch: 10, shoulder: { flex: 42, abd: 14 }, shoulder_r: { flex: 42, abd: 14 }, shoulder_l: { flex: 42, abd: 14 }, elbow_r: 92, elbow_l: 92, grip: 10 }, { dir: RF, props: [both(BB, [0.12, 0, 0.06])] }),
  'layup-up': s({ pitch: 2, hip_l: { flex: 0 }, knee_l: 8, ankle_l: -36, hip_r: { flex: 88 }, knee_r: 96, ankle_r: -10, shoulder_r: { flex: 164, abd: 6 }, elbow_r: 14, wrist_r: -50, grip_r: 10, shoulder_l: { flex: 70, abd: 30 }, elbow_l: 70, neck: { flex: -24 } }, { floor: 0.3, dir: RF, mark: on(LEGS), props: [hold(BB)] }),
  'guard-slide': s({ ...low, hip: { flex: 78, abd: 30 }, shoulder: { flex: 30, abd: 66 }, elbow: 36, wrist: -30 }, { dir: F, mark: on(LEGS) }),
  'box-out': s({ ...low, pitch: 18, hip: { flex: 70, abd: 28 }, shoulder: { flex: 18, abd: 74 }, elbow: 92 }, { dir: F, mark: on('gluteus_.*|rectus_femoris|vastus_.*') }),
  rebound: s({ ...P.hang, pitch: 0, knee: 34, shoulder: { flex: 170, abd: 6 }, elbow: 12, neck: { flex: -24 } }, { floor: 0.35, dir: RF, mark: on(LEGS), props: [both(BB, [0.1, -0.12, 0.02])] }),
  pivot: s({ ...low, pitch: 18, hip_r: { flex: 56, abd: 12 }, knee_r: 58, hip_l: { flex: 60, abd: 38 }, knee_l: 48, lumbar: { twist: 14 }, shoulder: { flex: 34, abd: 22 }, elbow: 104 }, { dir: F, props: [both(BB, [0.13, 0, 0.05])] }),
  'catch-front': s({ ...step, pitch: 8, shoulder: { flex: 82, horiz: 10 }, elbow: 26, wrist: -30 }, { dir: RF, props: [{ ...BB, at: 'hand_r', off: [0.12, -0.14, 0.08] }] }),
  'hb-dribble': s({ ...RUN, pitch: 14, shoulder_r: { flex: 30, abd: 10 }, elbow_r: 58, pron_r: 80 }, { props: [{ ...HB, at: 'hand_r', out: [0, -0.36, 0.06] }] }),
  'keeper-star': s({ hip: { abd: 34, flex: 8 }, knee: 14, shoulder: { abd: 118 }, elbow: 22, wrist: -20 }, { floor: 0.12, dir: F, mark: on('deltoid|gluteus_medius|adductor_.*') }),
  'keeper-ready': s({ ...low, pitch: 12, hip: { flex: 42, abd: 14 }, knee: 44, shoulder: { flex: 30, abd: 84, rot: -60 }, elbow: 74 }, { dir: F }),
  'low-catch': s({ ...low, hip: { flex: 96, abd: 20 }, knee: 92, pitch: 36, shoulder: { flex: 66, horiz: 14 }, elbow: 24, pron: -70 }, { dir: RF, mark: on(LEGS), props: [{ ...HB, at: 'hand_r', off: [0.1, -0.06, 0.09] }] }),
  'hb-pass': s({ ...P.throwCock }, { dir: RF, mark: on('external_oblique|pectoralis_major'), props: [hold(HB)] }),
  'nb-cock': s(P.throwCock, { dir: RF, mark: on('external_oblique|pectoralis_major'), props: [hold(BB)] }),
  'nb-release': s(P.throwHit, { dir: RF, mark: on('pectoralis_major|latissimus_dorsi|triceps_brachii:r'), props: [hold(BB)] }),
  // 축구 · 풋살
  'inside-kick': s({ pitch: 4, hip_l: { flex: 16 }, knee_l: 24, flat: 'l', hip_r: { flex: 34, abd: 12, rot: -72 }, knee_r: 14, ankle_r: 12, shoulder_l: { flex: 30, abd: 42 }, elbow_l: 22, shoulder_r: { flex: -30, abd: 26 }, elbow_r: 24, neck: { flex: 20 } }, { dir: RF, mark: on('adductor_.*:r|gracilis:r|sartorius:r'), props: [{ ...SB, at: 'toe_r', off: [0.13, 0.05, -0.04] }] }),
  'inside-back': s({ pitch: 8, hip_l: { flex: 22 }, knee_l: 28, flat: 'l', hip_r: { flex: -26, abd: 14, rot: -60 }, knee_r: 52, ankle_r: 10, shoulder_l: { flex: 40, abd: 40 }, elbow_l: 22, shoulder_r: { flex: -24, abd: 28 }, elbow_r: 24, neck: { flex: 22 } }, { dir: RF, props: [{ ...SB, at: 'toe_l', off: [-0.24, 0.1, 0.06] }] }),
  'instep-hit': s(P.kickHit, { mark: on('rectus_femoris:r|vastus_.*:r'), props: [{ ...SB, at: 'toe_r', off: [0, 0.03, 0.16] }] }),
  'trap-foot': s({ pitch: 4, hip_l: { flex: 14 }, knee_l: 24, flat: 'l', hip_r: { flex: 44, abd: 16, rot: -60 }, knee_r: 34, ankle_r: 10, shoulder: { flex: 14, abd: 44 }, elbow: 26, neck: { flex: 24 } }, { dir: RF, props: [{ ...SB, at: 'toe_r', off: [0.13, 0.08, 0] }] }),
  'trap-thigh': s({ pitch: -4, hip_l: { flex: 8 }, knee_l: 14, flat: 'l', hip_r: { flex: 84 }, knee_r: 82, ankle_r: -6, shoulder: { flex: 10, abd: 50 }, elbow: 26, neck: { flex: 30 } }, { dir: RF, mark: on('rectus_femoris:r|vastus_.*:r'), props: [{ ...SB, at: 'knee_r', off: [0, 0.12, 0.2] }] }),
  'trap-chest': s({ pitch: -18, hip: { flex: -4 }, knee: 34, flat: 'rl', lumbar: { flex: -12 }, thorax: { flex: -10 }, shoulder: { flex: 8, abd: 58 }, elbow: 40, neck: { flex: 26 } }, { mark: on('pectoralis_major'), props: [{ ...SB, at: 'thorax', off: [0, 0.06, 0.24] }] }),
  'sb-dribble': s({ ...RUN, pitch: 14, hip_r: { flex: 40 }, knee_r: 44, ankle_r: -14, neck: { flex: 6 } }, { props: [{ ...SB, at: 'toe_r', off: [0, 0.03, 0.15] }] }),
  'sb-shield': s({ ...low, pitch: 18, hip: { flex: 56, abd: 16 }, knee: 56, shoulder_l: { flex: 10, abd: 76 }, elbow_l: 60, shoulder_r: { flex: 0, abd: 34 }, elbow_r: 40 }, { dir: F, mark: on(LEGS), props: [{ ...SB, at: 'toe_r', off: [0.02, 0.1, 0.13] }] }),
  'header-back': s({ ...P.hang, pitch: -4, knee: 50, lumbar: { flex: -20 }, thorax: { flex: -14 }, shoulder: { flex: 50, abd: 40 }, elbow: 70, neck: { flex: -14 } }, { floor: 0.3, mark: on('rectus_abdominis|sternocleidomastoid') }),
  'header-hit': s({ pitch: 12, hip: { flex: 24 }, knee: 24, ankle: -28, lumbar: { flex: 14 }, thorax: { flex: 10 }, shoulder: { flex: -20, abd: 40 }, elbow: 70, neck: { flex: 4 } }, { floor: 0.3, mark: on('rectus_abdominis|sternocleidomastoid'), props: [{ ...SB, at: 'neck', off: [0, 0.24, 0.24] }] }),
  'gk-catch': s({ pitch: 4, hip: { flex: 18 }, knee: 24, flat: 'rl', shoulder: { flex: 128, horiz: 8 }, elbow: 42, wrist: -34 }, { dir: RF, props: [{ ...SB, at: 'hand_r', off: [0.11, -0.05, 0.1] }] }),
  'gk-hug': s({ ...low, pitch: 20, shoulder: { flex: 40, abd: 6, rot: 40 }, elbow: 118, neck: { flex: 14 } }, { dir: RF, props: [{ ...SB, at: 'thorax', off: [0, -0.02, 0.24] }] }),
  'gk-dive': s({ pitch: 0, roll: 66, hip_r: { flex: 30, abd: 0 }, knee_r: 40, hip_l: { flex: 14, abd: 20 }, knee_l: 30, ankle: -26, shoulder: { flex: 160 }, elbow: 14 }, { floor: 0.35, dir: F, props: [both(SB, [0.1, -0.12, 0.04])] }),
  'sole-stop': s({ pitch: 2, hip_l: { flex: 10 }, knee_l: 18, flat: 'l', hip_r: { flex: 62 }, knee_r: 58, ankle_r: 16, shoulder: { flex: 6, abd: 34 }, elbow: 24, neck: { flex: 26 } }, { mark: on('tibialis_anterior:r'), props: [{ ...SB, at: 'toe_r', out: [0, -0.12, -0.05] }] }),
  'sole-pull': s({ pitch: 8, hip_l: { flex: 18 }, knee_l: 28, flat: 'l', hip_r: { flex: 48 }, knee_r: 84, ankle_r: 20, shoulder: { flex: 6, abd: 40 }, elbow: 24, neck: { flex: 26 } }, { mark: on('biceps_femoris:r|semitendinosus:r'), props: [{ ...SB, at: 'toe_r', out: [0, -0.12, -0.02] }] }),
  'toe-kick': s({ ...P.kickHit, ankle_r: 6, hip_r: { flex: 30 }, knee_r: 20 }, { mark: on('rectus_femoris:r|vastus_.*:r'), props: [{ ...SB, at: 'toe_r', off: [0, 0.05, 0.17] }] }),
  // 배구 · 빅발리볼
  'vb-ready': s({ ...low, shoulder: { flex: 44, abd: 10 }, elbow: 46 }, { dir: RF, mark: on(LEGS) }),
  'vb-under': s(P.receive, { mark: on(LEGS), props: [put(VB, 0, 1.02, 0.86)] }),
  'vb-set-load': s({ pitch: 4, hip: { flex: 38 }, knee: 46, flat: 'rl', shoulder: { flex: 122, abd: 26 }, elbow: 104, wrist: -56, neck: { flex: -26 } }, { dir: RF, mark: on(LEGS), props: [{ ...VB, at: 'neck', off: [0, 0.36, 0.17] }] }),
  'vb-set-push': s({ pitch: 4, hip: { flex: 2 }, knee: 4, ankle: -26, shoulder: { flex: 152, abd: 10 }, elbow: 12, wrist: -10, neck: { flex: -30 } }, { dir: RF, mark: on('triceps_brachii|deltoid'), props: [{ ...VB, at: 'neck', off: [0, 0.82, 0.32] }] }),
  'vb-under-back': s({ ...under, shoulder_r: { flex: -52, abd: 6 }, elbow_r: 4, shoulder_l: { flex: 48, horiz: 18 }, elbow_l: 14, pron_l: -90 }, { props: [{ ...VB, at: 'hand_l', off: [0, -0.02, 0.1] }] }),
  'vb-under-hit': s({ ...under, pitch: 18, shoulder_r: { flex: 40 }, elbow_r: 4, wrist_r: -14, grip_r: 50, shoulder_l: { flex: 20, abd: 24 }, elbow_l: 30 }, { mark: on('deltoid:r|pectoralis_major:r'), props: [{ ...VB, at: 'hand_r', off: [0.02, -0.02, 0.13] }] }),
  'vb-block': s({ ...P.hang, pitch: 2, knee: 10, shoulder: { flex: 168, abd: 4 }, elbow: 4, wrist: 14, grip: -4, neck: { flex: -14 } }, { floor: 0.35, dir: RF, mark: on(LEGS) }),
  'bv-set': s({ pitch: 4, hip: { flex: 14 }, knee: 18, flat: 'rl', shoulder: { flex: 140, abd: 16 }, elbow: 44, wrist: -40, neck: { flex: -30 } }, { dir: RF, props: [{ ...BV, at: 'neck', off: [0, 0.62, 0.24] }] }),
  'bv-under': s(P.receive, { mark: on(LEGS), props: [put(BV, 0, 1.12, 0.86)] }),
  // 배드민턴 · 테니스 · 탁구 · 피클볼
  'bd-ready': s({ ...low, hip: { flex: 52, abd: 18 }, knee: 52, pitch: 18, shoulder_r: { flex: 58, abd: 14 }, elbow_r: 76, grip_r: 88, shoulder_l: { flex: 46, abd: 34 }, elbow_l: 66 }, { dir: RF, mark: on(LEGS), props: [{ ...BR, aim: [-0.1, 0.8, 0.6] }] }),
  'tn-ready': s({ ...low, hip: { flex: 52, abd: 18 }, knee: 52, pitch: 18, shoulder_r: { flex: 48, abd: 14 }, elbow_r: 76, grip_r: 88, shoulder_l: { flex: 50, horiz: 20 }, elbow_l: 66 }, { dir: RF, mark: on(LEGS), props: [{ ...TR, aim: [0.15, 0.7, 0.7] }] }),
  'bd-serve': s({ ...step, pitch: 6, shoulder_r: { flex: 4, abd: 14 }, elbow_r: 54, grip_r: 88, shoulder_l: { flex: 72, horiz: 14 }, elbow_l: 34 }, { dir: RF, props: [{ ...BR, aim: [-0.1, -0.75, 0.4] }, { ...ball(0.03, '#ffffff'), at: 'hand_l', off: [0, -0.1, 0.02] }] }),
  'bd-serve-hit': s({ ...step, pitch: 8, shoulder_r: { flex: 46 }, elbow_r: 24, grip_r: 88, pron_r: 30, shoulder_l: { flex: 50, abd: 24 }, elbow_l: 40 }, { dir: RF, mark: on('extensor_carpi_.*:r|extensor_digitorum:r'), props: [{ ...BR, aim: [0.05, -0.15, 1] }] }),
  'net-shot': s({ ...P.lunge, shoulder_r: { flex: 98 }, elbow_r: 20 }, { mark: on('gluteus_maximus|rectus_femoris:r|vastus_.*:r'), props: [{ ...BR, aim: [0, 0.05, 1] }] }),
  'bh-back': s({ ...low, hip: { flex: 48, abd: 16 }, knee: 46, pitch: 16, lumbar: { twist: 22 }, thorax: { twist: 26 }, shoulder_r: { flex: 62, horiz: 46, rot: 40 }, elbow_r: 56, grip_r: 88, shoulder_l: { flex: 56, abd: 10 }, elbow_l: 80, neck: { twist: -38 } }, { dir: F, mark: on('external_oblique'), props: [{ ...TR, aim: [0.75, 0.5, -0.3] }] }),
  'bh-hit': s({ ...step, hip_r: { flex: 40, abd: 6 }, knee_r: 26, hip_l: { flex: -8, abd: 8 }, knee_l: 28, flat: 'r', ankle_r: 0, toe_l: 22, ankle_l: -8, pitch: 12, lumbar: { twist: -2 }, thorax: { twist: -4 }, shoulder_r: { flex: 62, abd: 12 }, elbow_r: 14, grip_r: 88, shoulder_l: { flex: 6, abd: 40 }, elbow_l: 40 }, { dir: F, mark: on('deltoid:r|extensor_carpi_.*:r|extensor_digitorum:r'), props: [{ ...TR, aim: [-0.8, 0.1, 0.6] }] }),
  'fh-back': s({ ...low, hip: { flex: 50, abd: 18 }, knee: 48, pitch: 14, lumbar: { twist: -22 }, thorax: { twist: -26 }, shoulder_r: { flex: 8, abd: 58 }, elbow_r: 44, grip_r: 88, shoulder_l: { flex: 72, horiz: 24 }, elbow_l: 26, neck: { twist: 38 } }, { dir: RF, mark: on('external_oblique'), props: [{ ...TR, aim: [-0.55, 0.6, -0.55] }] }),
  'fh-hit': s({ ...step, pitch: 10, lumbar: { twist: 4 }, thorax: { twist: 6 }, shoulder_r: { flex: 52, abd: 44 }, elbow_r: 24, grip_r: 88, wrist_r: -20, shoulder_l: { flex: 30, abd: 40 }, elbow_l: 60 }, { dir: RF, mark: on('pectoralis_major|deltoid:r'), props: [{ ...TR, aim: [-0.9, 0.15, 0.35] }] }),
  'fh-follow': s({ ...step, pitch: 6, lumbar: { twist: 18 }, thorax: { twist: 22 }, shoulder_r: { flex: 104, horiz: 52 }, elbow_r: 88, grip_r: 88, shoulder_l: { flex: 50, abd: 20 }, elbow_l: 90, neck: { twist: -26 } }, { dir: RF, props: [{ ...TR, aim: [0.5, 0.55, -0.6] }] }),
  'tn-volley': s({ ...step, pitch: 14, hip_l: { flex: 52 }, knee_l: 40, shoulder_r: { flex: 74, abd: 20 }, elbow_r: 44, grip_r: 88, shoulder_l: { flex: 40, abd: 36 }, elbow_l: 60 }, { dir: RF, mark: on('extensor_carpi_.*:r|flexor_carpi_.*:r'), props: [{ ...TR, aim: [-0.25, 0.9, 0.3] }] }),
  'pb-volley': s({ ...low, hip: { flex: 50, abd: 18 }, knee: 48, pitch: 14, shoulder_r: { flex: 62, abd: 14 }, elbow_r: 60, grip_r: 88, shoulder_l: { flex: 44, abd: 26 }, elbow_l: 74 }, { dir: RF, props: [{ ...PD, aim: [-0.15, 0.9, 0.35] }] }),
  'pb-dink': s({ ...low, hip: { flex: 86, abd: 18 }, knee: 82, pitch: 24, shoulder_r: { flex: 58, abd: 10 }, elbow_r: 14, grip_r: 88, shoulder_l: { flex: 30, abd: 40 }, elbow_l: 50 }, { dir: RF, mark: on(LEGS), props: [{ ...PD, aim: [-0.2, -0.45, 0.85] }, { ...PB, at: 'hand_r', off: [0, -0.24, 0.12] }] }),
  'pb-serve-back': s({ ...under, pitch: 16, shoulder_r: { flex: -46, abd: 8 }, elbow_r: 8, grip_r: 88, shoulder_l: { flex: 52, horiz: 10 }, elbow_l: 14 }, { props: [{ ...PD, aim: [0, -0.7, -0.7] }, { ...PB, at: 'hand_l', off: [0, -0.06, 0.03] }] }),
  'pb-serve-hit': s({ ...under, pitch: 14, shoulder_r: { flex: 30 }, elbow_r: 8, grip_r: 88, shoulder_l: { flex: 20, abd: 24 }, elbow_l: 30 }, { mark: on('deltoid:r|pectoralis_major:r'), props: [{ ...PD, aim: [0, -0.75, 0.6] }, { ...PB, at: 'hand_r', off: [0, -0.24, 0.22] }] }),
  'tt-ready': s({ ...low, pitch: 28, hip: { flex: 70, abd: 20 }, knee: 58, shoulder_r: { flex: 34, abd: 14 }, elbow_r: 78, grip_r: 80, shoulder_l: { flex: 34, abd: 16 }, elbow_l: 82 }, { dir: RF, mark: on(LEGS), props: [{ ...TT, aim: [-0.2, 0.5, 0.8] }] }),
  'tt-bh': s({ ...low, pitch: 26, hip: { flex: 62, abd: 18 }, knee: 52, shoulder_r: { flex: 48, horiz: 26, rot: 30 }, elbow_r: 92, grip_r: 80, shoulder_l: { flex: 24, abd: 26 }, elbow_l: 84 }, { dir: F, props: [{ ...TT, aim: [0.75, 0.55, 0.2] }] }),
  'tt-bh-push': s({ ...low, pitch: 26, hip: { flex: 58, abd: 18 }, knee: 48, shoulder_r: { flex: 70, horiz: 12, rot: 20 }, elbow_r: 34, grip_r: 80, shoulder_l: { flex: 24, abd: 26 }, elbow_l: 84 }, { dir: F, mark: on('triceps_brachii:r|extensor_digitorum:r|extensor_carpi_.*:r'), props: [{ ...TT, aim: [0.55, 0.75, 0.3] }] }),
  'tt-cut-back': s({ ...low, pitch: 26, hip: { flex: 62, abd: 18 }, knee: 52, shoulder_r: { flex: 34, abd: 46 }, elbow_r: 112, grip_r: 80, shoulder_l: { flex: 34, abd: 20 }, elbow_l: 80 }, { dir: RF, props: [{ ...TT, aim: [-0.85, 0.5, 0.1] }] }),
  'tt-cut-hit': s({ ...low, pitch: 30, hip: { flex: 66, abd: 18 }, knee: 54, shoulder_r: { flex: 54, abd: 14 }, elbow_r: 32, grip_r: 80, shoulder_l: { flex: 24, abd: 26 }, elbow_l: 84 }, { dir: RF, mark: on('triceps_brachii:r'), props: [{ ...TT, aim: [-0.8, 0.1, 0.55] }, { ...CB, at: 'hand_r', off: [-0.16, -0.06, 0.1] }] }),
  // 야구 · 소프트볼 · 티볼 · 플레이트 야구
  'bs-cock': s(P.throwCock, { dir: RF, mark: on('external_oblique|rectus_abdominis'), props: [hold(FB)] }),
  'bs-release': s(P.throwHit, { dir: RF, mark: on('pectoralis_major|latissimus_dorsi|triceps_brachii:r'), props: [hold(FB)] }),
  'pitch-leg': s({ yaw: 0, pitch: -4, hip_r: { flex: 6 }, knee_r: 14, flat: 'r', hip_l: { flex: 104 }, knee_l: 96, ankle_l: -16, shoulder: { flex: 56, abd: 8 }, shoulder_r: { flex: 40, horiz: 26 }, shoulder_l: { flex: 56, abd: 8 }, elbow_r: 112, elbow_l: 112, grip: 50, ik: { l: { to: 'r', out: [0.07, 0, 0] } } }, { dir: [-1, 0.12, 0.45], mark: on('gluteus_medius:r|gluteus_maximus:r') }),
  'field-low': s({ ...low, pitch: 58, hip: { flex: 124, abd: 24 }, knee: 98, neck: { flex: -30 }, shoulder: { flex: 72, horiz: 12 }, elbow: 12, pron: -70, grip: 30 }, { dir: RF, mark: on(LEGS), props: [{ ...FB, at: 'hand_l', off: [-0.05, -0.05, 0.05] }] }),
  'field-up': s({ ...low, pitch: 24, hip: { flex: 58, abd: 16 }, knee: 52, shoulder: { flex: 34, abd: 12 }, elbow: 112, grip: 40 }, { dir: RF, props: [{ ...FB, at: 'hand_r', off: [0.04, 0, 0.04] }] }),
  'fly-catch': s({ pitch: -2, hip_l: { flex: 16, abd: 8 }, knee_l: 20, hip_r: { flex: 2, abd: 8 }, knee_r: 18, flat: 'rl', shoulder: { flex: 134, abd: 4 }, elbow: 62, wrist: -40, neck: { flex: -26 } }, { dir: RF, props: [{ ...FB, at: 'hand_l', off: [-0.03, -0.02, 0.06] }] }),
  'bunt': s({ ...low, pitch: 18, hip: { flex: 62, abd: 16 }, knee: 62, shoulder_r: { flex: 60, abd: 30 }, elbow_r: 74, grip: 88, shoulder_l: { flex: 60, horiz: 26 }, elbow_l: 56 }, { dir: F, mark: on(LEGS), props: [{ ...BAT, aim: [-1, 0.22, 0.08], off: [0.3, 0.02, 0] }] }),
  'mill-up': s({ ...step, pitch: 2, shoulder_r: { flex: 172 }, elbow_r: 6, shoulder_l: { flex: 78 }, elbow_l: 16 }, { mark: on('deltoid:r|latissimus_dorsi:r'), props: [hold(ball(0.049, '#e9f04a'))] }),
  'mill-back': s({ ...step, pitch: 0, hip_l: { flex: 48 }, shoulder_r: { flex: 262 }, elbow_r: 8, shoulder_l: { flex: 50 }, elbow_l: 26 }, { props: [hold(ball(0.049, '#e9f04a'))] }),
  'mill-out': s({ ...step, pitch: 2, shoulder_r: { flex: 14 }, elbow_r: 10, wrist_r: 24, shoulder_l: { flex: 24, abd: 20 }, elbow_l: 46 }, { mark: on('flexor_carpi_.*:r|flexor_digitorum_.*:r|pectoralis_major:r'), props: [hold(ball(0.049, '#e9f04a'))] }),
  'roll-back': s({ ...under, pitch: 34, hip_l: { flex: 80, abd: 4 }, knee_l: 60, shoulder_r: { flex: -44 }, elbow_r: 6, shoulder_l: { flex: 40, abd: 20 }, elbow_l: 30 }, { props: [hold(ball(0.049, '#ff9f43'))] }),
  'roll-out': s({ ...under, pitch: 52, hip_l: { flex: 108, abd: 4 }, knee_l: 76, knee_r: 60, shoulder_r: { flex: 62 }, elbow_r: 6, pron_r: -80, shoulder_l: { flex: 30, abd: 40 }, elbow_l: 30, neck: { flex: -34 } }, { mark: on(LEGS), props: [{ ...ball(0.049, '#ff9f43'), at: 'hand_r', off: [0, -0.14, 0.05] }] }),
  // 플라잉디스크
  'disc-fore': s({ ...step, hip_r: { flex: 26, abd: 24 }, knee_r: 26, hip_l: { flex: 6, abd: 10 }, knee_l: 18, flat: 'rl', ankle_r: 0, toe_r: 0, pitch: 10, shoulder_r: { flex: 0, abd: 40, rot: -40 }, elbow_r: 74, wrist_r: -44, shoulder_l: { flex: 20, abd: 40 }, elbow_l: 40 }, { dir: F, mark: on('flexor_carpi_.*:r|flexor_digitorum_.*:r'), props: [{ ...DISC, aim: [-0.25, 1, 0.1] }] }),
  'disc-fore-out': s({ ...step, hip_r: { flex: 30, abd: 26 }, knee_r: 30, hip_l: { flex: 0, abd: 10 }, knee_l: 18, flat: 'rl', toe_r: 0, pitch: 12, lumbar: { twist: 8 }, shoulder_r: { flex: 34, abd: 34, rot: -20 }, elbow_r: 30, wrist_r: 30, shoulder_l: { flex: 14, abd: 40 }, elbow_l: 40 }, { dir: F, mark: on('flexor_carpi_.*:r|flexor_digitorum_.*:r'), props: [{ ...DISC, aim: [-0.2, 1, 0.1] }] }),
  'disc-catch': s({ ...step, pitch: 6, shoulder_r: { flex: 98, horiz: 22 }, elbow_r: 22, pron_r: 80, shoulder_l: { flex: 62, horiz: 22 }, elbow_l: 30, pron_l: -80 }, { dir: R, mark: on('pectoralis_major'), props: [{ kind: 'disc', at: 'thorax', off: [0, 0.07, 0.56], aim: [0, 1, 0.05] }] }),
  'disc-putt': s({ ...step, pitch: 12, hip_r: { flex: 34, abd: 4 }, knee_r: 26, hip_l: { flex: -14 }, knee_l: 20, flat: 'r', toe_l: 24, ankle_l: -10, ankle_r: 0, toe_r: 0, shoulder_r: { flex: 84 }, elbow_r: 10, shoulder_l: { flex: -20, abd: 20 }, elbow_l: 14 }, { props: [{ ...DISC, aim: [0, 1, -0.1] }] }),
  'disc-putt-load': s({ ...step, pitch: 14, hip_r: { flex: 40, abd: 4 }, knee_r: 34, hip_l: { flex: -8 }, knee_l: 24, flat: 'r', toe_l: 22, ankle_r: 0, toe_r: 0, shoulder_r: { flex: 30, horiz: 20 }, elbow_r: 74, shoulder_l: { flex: 10, abd: 20 }, elbow_l: 20 }, { props: [{ ...DISC, aim: [0, 1, -0.1] }] }),
  // 플로어볼
  'fl-ready': s({ ...low, pitch: 30, hip: { flex: 72, abd: 18 }, knee: 56, shoulder_r: { flex: 40, abd: 16 }, elbow_r: 40, grip: 88, shoulder_l: { flex: 40, horiz: 30 }, elbow_l: 80, ...GR }, { dir: RF, mark: on(LEGS), props: [SR] }),
  'fl-back': s({ ...low, pitch: 28, hip: { flex: 62, abd: 18 }, knee: 48, lumbar: { twist: -18 }, thorax: { twist: -20 }, shoulder_r: { flex: 10, abd: 30 }, elbow_r: 20, grip: 88, shoulder_l: { flex: 50, horiz: 40 }, elbow_l: 40, neck: { twist: 34 }, ...GB }, { dir: RF, mark: on('external_oblique'), props: [SB2] }),
  'fl-shot': s({ ...step, pitch: 24, hip_l: { flex: 54 }, knee_l: 36, lumbar: { twist: 10 }, thorax: { twist: 14 }, shoulder_r: { flex: 56, abd: 14 }, elbow_r: 16, grip: 88, shoulder_l: { flex: 34, abd: 10 }, elbow_l: 74, ...GS }, { dir: RF, mark: on('external_oblique|triceps_brachii:r'), props: [SS] }),
  // 킨볼
  'kb-lift': s({ pitch: 8, hip_r: { flex: 100 }, knee_r: 96, flat: 'r', hip_l: { flex: -6 }, knee_l: 94, ankle_l: -8, toe_l: 40, shoulder: { flex: 148, abd: 14 }, elbow: 28, wrist: -64, neck: { flex: -16 } }, { props: [{ ...KB, at: 'neck', off: [0, 0.98, 0.42], free: false }] }),
  'kb-hit': s({ ...step, pitch: 16, shoulder: { flex: 116, horiz: 12 }, elbow: 8, wrist: -62, neck: { flex: -14 } }, { mark: on('triceps_brachii|pectoralis_major|deltoid'), props: [{ ...KB, at: 'neck', off: [0, 0.32, 1.12] }] }),
  'kb-catch': s({ ...low, pitch: 10, hip: { flex: 54, abd: 12 }, knee: 58, shoulder: { flex: 120, abd: 24 }, elbow: 34, wrist: -50, neck: { flex: -24 } }, { mark: on(LEGS), props: [{ ...KB, at: 'neck', off: [0, 0.62, 0.86] }] }),
  // 육상 · 체조 · 줄넘기
  'baton-reach': s({ ...RUN, pitch: 14, shoulder_l: { flex: 52 }, shoulder_r: { flex: -58, abd: 8 }, elbow_r: 4, pron_r: -90, grip_r: 6 }),
  'baton-give': s({ ...RUN, pitch: 12, hip_l: { flex: 84 }, knee_l: 100, ankle_l: 8, toe_l: 0, hip_r: { flex: -14 }, knee_r: 14, ankle_r: -26, toe_r: 26, shoulder_r: { flex: 74 }, elbow_r: 12, shoulder_l: { flex: -50 }, elbow_l: 88 }, { props: [{ kind: 'baton', at: 'hand_r', aim: [0, 0.75, 0.6] }] }),
  'hj-plant': s({ pitch: -12, hip_l: { flex: 26 }, knee_l: 8, flat: 'l', hip_r: { flex: 62 }, knee_r: 94, shoulder: { flex: 92, abd: 14 }, elbow: 74, neck: { twist: 18 } }, { mark: on(LEGS) }),
  'hj-flop': s({ pitch: -88, hip: { flex: -26 }, knee: 64, ankle: -20, lumbar: { flex: -30 }, thorax: { flex: -16 }, shoulder: { flex: -10, abd: 24 }, elbow: 14, neck: { flex: -18 } }, { floor: 0.4, mark: on('gluteus_maximus|erector_spinae|iliocostalis|longissimus.*'), props: [{ kind: 'baton', pos: [9, 9, 9], free: true }] }),
  'hj-land': s({ pitch: -112, hip: { flex: 88 }, knee: 20, ankle: -10, lumbar: { flex: 16 }, thorax: { flex: 16 }, shoulder: { flex: 10, abd: 60 }, elbow: 10, neck: { flex: 34 } }),
  'back-roll': s({ pitch: -128, hip: { flex: 132 }, knee: 70, lumbar: { flex: 28 }, thorax: { flex: 28 }, neck: { flex: 54 }, shoulder: { flex: 172, abd: 8 }, elbow: 128, wrist: -70, grip: -4 }),
  'back-push': s({ pitch: 166, hip: { flex: 92 }, knee: 74, lumbar: { flex: 16 }, neck: { flex: 34 }, shoulder: { flex: 160 }, elbow: 44, wrist: -70, grip: -4 }, { mark: on('triceps_brachii|deltoid') }),
  'cart-start': s({ hip_l: { flex: 22, abd: 24 }, knee_l: 24, hip_r: { abd: 26 }, knee_r: 4, flat: 'rl', roll: -10, shoulder: { abd: 160 }, elbow: 4 }, { dir: F }),
  'cart-over': s({ roll: 180, hip: { abd: 50 }, knee: 2, ankle: -36, shoulder: { abd: 158 }, elbow: 2, wrist: -74, grip: -6 }, { dir: F, mark: on('deltoid|adductor_.*') }),
  'cart-end': s({ roll: 24, hip_r: { flex: 20, abd: 20 }, knee_r: 24, hip_l: { abd: 40 }, knee_l: 4, shoulder: { abd: 150 }, elbow: 4 }, { dir: F }),
  'rope-cross': s({ ...P.ropeLow, shoulder_r: { flex: 40, horiz: 74 }, shoulder_l: { flex: 34, horiz: 74 }, elbow: 8 }, { floor: 0.07, dir: [-0.6, 0.12, 1], mark: on('pectoralis_major'), props: [{ kind: 'rope' }] }),
}
