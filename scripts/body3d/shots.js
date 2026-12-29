// 그림 목록: 이름 → 자세 · 보는 방향 · 밝힐 근육 · 도구. 각도의 뜻은 body.js rotations()
const R = [-1, 0.1, 0.12] // 오른쪽 옆에서 (몸이 오른쪽을 봄)
const RF = [-1, 0.14, 0.75] // 오른쪽 앞 비스듬히
const LF = [1, 0.14, 0.8]
const LEGS = 'gluteus_maximus|rectus_femoris|vastus_.*|gastrocnemius|soleus'
const HOT = '#ff4d3d'
const on = (re, c = HOT) => ({ [re]: c })
const NET = '#ff9f43'
const BB = { kind: 'ball', r: 0.12, color: '#e07a2e' }
const VB = { kind: 'ball', r: 0.105, color: '#f1e3a0', line: '#3466b8' }
const SB = { kind: 'ball', r: 0.11, color: '#f2f4f8', line: '#20242c' }
const HB = { kind: 'ball', r: 0.09, color: '#4aa3df', line: '#13324a' }
const TB = { kind: 'ball', r: 0.034, color: '#d7f04a', seam: false }
const inHand = (b, s = 'r', dy = -0.02) => ({ ...b, at: `hand_${s}`, off: [0, dy, b.r + 0.008] })
const TR = { kind: 'racket', at: 'hand_r', dims: [0.68, 0.13, 0.17] }
const BR = { kind: 'racket', at: 'hand_r', dims: [0.67, 0.1, 0.135], color: '#6ea8ff' }
const FR = [-0.15, 0.12, 1]
const FL = [0.1, 0.16, 1]
const TQ = [-0.62, 0.22, 1]
const BAT = { kind: 'bat', at: 'hand_r' }
const DISC = { kind: 'disc', at: 'hand_r', off: [0, -0.11, 0], aim: [0.05, 1, 0.12] }
const DB = { kind: 'dumbbell', at: 'hand_r', turn: [0, 0, 90] }
const LEG_R = '^(hip:(hip_bone|gluteus_maximus|gluteus_medius)|thigh:.*|leg:.*|foot:.*):r$'
const upper = (pose, more) => ({ pose, dir: R, hide: '^(thigh|leg|foot|hip):|^(arm|forearm|hand):.*:l$', ...more })
const arm = (pose, more) => ({ pose, dir: R, only: '^(arm|forearm|hand|shoulder):.*:r$', ...more })
const LOAD = { shoulder: { flex: -45 }, elbow: 15 }

export const POSE = {
  stand: { elbow: 12, shoulder: { abd: 6 } },
  squatBack: { pitch: 48, hip: { flex: 128 }, knee: 105, flat: 'rl', ...LOAD, neck: { flex: -25 } },
  squatStill: { pitch: 48, hip: { flex: 128 }, knee: 105, flat: 'rl', shoulder: { flex: 40 }, elbow: 20, neck: { flex: -25 } },
  drive: { pitch: 38, hip: { flex: 68 }, knee: 62, flat: 'rl', shoulder: { flex: 25 }, elbow: 25, neck: { flex: -18 } },
  takeoff: { pitch: 38, hip: { flex: 2 }, knee: 6, ankle: -38, shoulder: { flex: 158 }, elbow: 12, neck: { flex: -20 } },
  hang: { pitch: 6, hip: { flex: -8 }, knee: 62, ankle: -25, shoulder: { flex: 165 }, elbow: 15, lumbar: { flex: -10 }, neck: { flex: -5 } },
  legsForward: { pitch: 34, hip: { flex: 118 }, knee: 28, ankle: 10, shoulder: { flex: 60 }, elbow: 8 },
  landSoft: { pitch: 42, hip: { flex: 122 }, knee: 100, flat: 'rl', shoulder: { flex: 75 }, elbow: 10, neck: { flex: -20 } },
  landStiff: { pitch: 6, hip: { flex: 10 }, knee: 3, flat: 'rl', shoulder: { flex: 30, abd: 15 }, elbow: 10 },
  landSit: { pitch: -8, hip: { flex: 78 }, knee: 48, ankle: 5, shoulder: { flex: -45, abd: 15 }, elbow: 10 },
  shotLoad: { pitch: 14, hip: { flex: 58 }, knee: 72, flat: 'rl', shoulder_r: { flex: 78 }, elbow_r: 118, pron_r: 150, wrist_r: -60, grip_r: 12, shoulder_l: { flex: 78, horiz: 22 }, elbow_l: 105, neck: { flex: -8 } },
  shotElbow: { pitch: 4, hip: { flex: 12 }, knee: 16, flat: 'rl', shoulder_r: { flex: 125 }, elbow_r: 62, pron_r: 160, wrist_r: -62, grip_r: 10, shoulder_l: { flex: 120, horiz: 18 }, elbow_l: 60, neck: { flex: -14 } },
  shotRelease: { pitch: 3, hip: { flex: 2 }, knee: 3, ankle: -34, shoulder_r: { flex: 152 }, elbow_r: 6, pron_r: 170, wrist_r: 62, grip_r: 18, shoulder_l: { flex: 130, horiz: 5 }, elbow_l: 35, neck: { flex: -18 } },
  spikeCock: { pitch: 2, hip: { flex: -12 }, knee_r: 78, knee_l: 60, ankle: -30, lumbar: { flex: -14, twist: -18 }, thorax: { flex: -8, twist: -22 }, shoulder_r: { abd: 112, rot: -70 }, elbow_r: 100, grip_r: 8, shoulder_l: { flex: 140, abd: 12 }, elbow_l: 12, girdle_r: 12, neck: { flex: -12, twist: 30 } },
  spikeTurn: { pitch: 6, hip: { flex: 6 }, knee: 45, ankle: -30, lumbar: { twist: 8 }, thorax: { twist: 12 }, shoulder_r: { abd: 128, rot: -20, horiz: 25 }, elbow_r: 88, grip_r: 8, shoulder_l: { flex: 70, abd: 10 }, elbow_l: 55, girdle_r: 14, neck: { flex: -10, twist: -15 } },
  spikeHit: { pitch: 8, hip: { flex: 14 }, knee: 28, ankle: -30, lumbar: { flex: 8, twist: 14, side: -6 }, thorax: { flex: 4, twist: 16, side: -8 }, shoulder_r: { flex: 160, abd: 14 }, elbow_r: 6, pron_r: 165, wrist_r: 28, grip_r: 5, girdle_r: 18, shoulder_l: { flex: 25, abd: 10 }, elbow_l: 80, neck: { flex: -14, twist: -20 } },
  receive: { pitch: 46, hip: { flex: 104, abd: 14 }, knee: 82, flat: 'rl', shoulder: { flex: 92, horiz: 30 }, elbow: 2, neck: { flex: -28 }, grip: 20 },
  receiveLate: { pitch: 20, hip: { flex: 24, abd: 8 }, knee: 10, flat: 'rl', shoulder: { flex: 128, horiz: 26 }, elbow: 18, neck: { flex: -10 }, grip: 20 },
  kickBack: { pitch: 6, hip_l: { flex: 24 }, knee_l: 26, flat: 'l', hip_r: { flex: -28, abd: 6 }, knee_r: 92, ankle_r: -35, lumbar: { flex: -8, twist: -20 }, shoulder_l: { flex: 40, abd: 70 }, elbow_l: 15, shoulder_r: { flex: -35, abd: 28 }, elbow_r: 20, neck: { flex: 22, twist: 15 } },
  kickThigh: { pitch: 2, hip_l: { flex: 14 }, knee_l: 22, flat: 'l', hip_r: { flex: 26, abd: 4 }, knee_r: 84, ankle_r: -38, lumbar: { flex: 4 }, shoulder_l: { flex: 30, abd: 62 }, elbow_l: 18, shoulder_r: { flex: -28, abd: 24 }, elbow_r: 20, neck: { flex: 26 } },
  kickHit: { pitch: -6, hip_l: { flex: 2 }, knee_l: 14, flat: 'l', hip_r: { flex: 36, abd: 2 }, knee_r: 18, ankle_r: -40, lumbar: { flex: 14, twist: 14 }, shoulder_l: { flex: 48, abd: 40 }, elbow_l: 20, shoulder_r: { flex: -40, abd: 22 }, elbow_r: 20, neck: { flex: 26 } },
  wide: { pitch: 26, hip: { flex: 74, abd: 24 }, knee: 74, flat: 'rl', shoulder: { flex: 25, abd: 40 }, elbow: 55, neck: { flex: -16 } },
  narrow: { hip: { abd: -2 }, shoulder: { abd: 10 }, elbow: 15 },
  smashCock: { pitch: -4, hip_r: { flex: 6, abd: 14 }, knee_r: 32, hip_l: { flex: 22, abd: 8 }, knee_l: 24, ankle: 8, lumbar: { flex: -8, twist: -24 }, thorax: { flex: -4, twist: -26 }, shoulder_r: { abd: 104, rot: -72 }, elbow_r: 108, pron_r: 40, wrist_r: -30, grip_r: 88, shoulder_l: { flex: 128, abd: 14 }, elbow_l: 20, neck: { flex: -20, twist: 34 } },
  smashHit: { pitch: 8, hip_r: { flex: 4 }, knee_r: 20, hip_l: { flex: 24 }, knee_l: 12, ankle: -22, lumbar: { flex: 4, twist: 12, side: -6 }, thorax: { twist: 14, side: -8 }, shoulder_r: { flex: 148, abd: 14 }, elbow_r: 18, pron_r: 150, wrist_r: 6, grip_r: 88, girdle_r: 16, shoulder_l: { flex: 30, abd: 14 }, elbow_l: 85, neck: { flex: -18, twist: -14 } },
  lunge: { pitch: 14, hip_r: { flex: 88 }, knee_r: 72, flat: 'r', hip_l: { flex: -28, abd: 6 }, knee_l: 18, ankle_l: 22, toe_l: 28, shoulder_r: { flex: 88 }, elbow_r: 14, pron_r: 60, grip_r: 88, shoulder_l: { flex: -42, abd: 32 }, elbow_l: 20, neck: { flex: -8 } },
  ttBack: { pitch: 30, hip: { flex: 72, abd: 20 }, knee: 62, flat: 'rl', lumbar: { twist: -22 }, thorax: { twist: -26 }, shoulder_r: { flex: -18, abd: 34 }, elbow_r: 50, pron_r: 70, grip_r: 80, shoulder_l: { flex: 48, abd: 22 }, elbow_l: 75, neck: { flex: -18, twist: 40 } },
  ttHit: { pitch: 24, hip: { flex: 52, abd: 18 }, knee: 42, flat: 'rl', lumbar: { twist: 12 }, thorax: { twist: 18 }, shoulder_r: { flex: 66, abd: 24 }, elbow_r: 78, pron_r: 80, grip_r: 80, shoulder_l: { flex: 10, abd: 28 }, elbow_l: 80, neck: { flex: -16, twist: -18 } },
  setBlocks: { pitch: 98, hip_r: { flex: 94 }, knee_r: 56, hip_l: { flex: 124 }, knee_l: 92, ankle: 4, toe: 42, shoulder: { flex: 104 }, elbow: 2, wrist: -40, grip: -20, neck: { flex: -22 } },
  startPush: { pitch: 54, hip_l: { flex: 4 }, knee_l: 10, ankle_l: -22, toe_l: 30, hip_r: { flex: 104 }, knee_r: 98, ankle_r: 12, shoulder_l: { flex: 88 }, elbow_l: 82, shoulder_r: { flex: -62 }, elbow_r: 62, grip: 45, neck: { flex: -26 } },
  sprint: { pitch: 8, hip_l: { flex: -14 }, knee_l: 14, ankle_l: -26, toe_l: 26, hip_r: { flex: 84 }, knee_r: 104, ankle_r: 8, shoulder_l: { flex: 58 }, elbow_l: 98, shoulder_r: { flex: -56 }, elbow_r: 88, grip: 45, lumbar: { twist: 4 }, thorax: { twist: -8 }, neck: { flex: -3 } },
  sprintLand: { pitch: 6, hip_r: { flex: 28 }, knee_r: 20, flat: 'r', hip_l: { flex: 22 }, knee_l: 122, ankle_l: -20, shoulder_l: { flex: 12 }, elbow_l: 95, shoulder_r: { flex: -8 }, elbow_r: 95, grip: 45 },
  curve: { pitch: 8, roll: 20, hip_l: { flex: -8 }, knee_l: 14, ankle_l: -20, toe_l: 20, hip_r: { flex: 78 }, knee_r: 100, shoulder_l: { flex: 46 }, elbow_l: 95, shoulder_r: { flex: -50, abd: 14 }, elbow_r: 88, grip: 45, neck: { side: -10 } },
  rollStart: { pitch: 104, hip: { flex: 96 }, knee: 46, ankle: 4, toe: 30, lumbar: { flex: 24 }, thorax: { flex: 24 }, neck: { flex: 50 }, shoulder: { flex: 118 }, elbow: 34, wrist: -56 },
  tuck: { pitch: -28, hip: { flex: 128 }, knee: 132, ankle: 0, lumbar: { flex: 28 }, thorax: { flex: 26 }, neck: { flex: 42 }, shoulder: { flex: 62, horiz: 8 }, elbow: 62, grip: 40 },
  handstand: { pitch: 180, hip: { flex: 0 }, knee: 0, ankle: -45, shoulder: { flex: 176 }, elbow: 0, wrist: -82, grip: -6, girdle: 14, neck: { flex: -18 } },
  handArch: { pitch: 158, hip: { flex: -18 }, knee: 6, ankle: -42, lumbar: { flex: -28 }, thorax: { flex: -12 }, shoulder: { flex: 158 }, elbow: 4, wrist: -80, grip: -6, girdle: 10, neck: { flex: -30 } },
  vaultHands: { pitch: 122, hip: { flex: 38, abd: 34 }, knee: 4, ankle: -38, shoulder: { flex: 132 }, elbow: 4, wrist: -58, neck: { flex: -28 } },
  batReady: { yaw: 0, pitch: 16, hip: { flex: 42, abd: 16 }, knee: 44, flat: 'rl', lumbar: { twist: -10 }, thorax: { twist: -22 }, shoulder_r: { flex: 50, abd: 42, rot: -10 }, elbow_r: 122, grip: 88, wrist_r: -10, neck: { twist: 62 }, shoulder_l: { flex: 82, horiz: 42 }, elbow_l: 78, ik: { l: { to: 'r', off: [0, 0, 0] } } },
  batStride: { yaw: 34, pitch: 14, hip_l: { flex: 34, abd: 12 }, knee_l: 18, hip_r: { flex: 14, abd: 14 }, knee_r: 46, flat: 'rl', lumbar: { twist: -18 }, thorax: { twist: -28 }, shoulder_r: { flex: 50, abd: 42, rot: -10 }, elbow_r: 118, grip: 88, wrist_r: -10, neck: { twist: 48 }, shoulder_l: { flex: 82, horiz: 42 }, elbow_l: 60, ik: { l: { to: 'r', off: [0, 0, 0] } } },
  batHit: { yaw: 66, pitch: 4, hip_l: { flex: 28, abd: 6 }, knee_l: 6, flat: 'l', hip_r: { flex: -6, abd: 8 }, knee_r: 52, ankle_r: -14, toe_r: 26, lumbar: { twist: -4, side: 5 }, thorax: { twist: 6 }, shoulder_r: { flex: 62, horiz: 4 }, elbow_r: 34, pron_r: 30, grip: 88, wrist_r: 0, neck: { flex: 10, twist: 6 }, shoulder_l: { flex: 72, horiz: 34 }, elbow_l: 12, ik: { l: { to: 'r', off: [0, 0, 0] } } },
  batFollow: { yaw: 82, pitch: 0, hip_l: { flex: 26, abd: 6 }, knee_l: 6, flat: 'l', hip_r: { flex: -10, abd: 6 }, knee_r: 58, ankle_r: -18, toe_r: 28, lumbar: { twist: 22 }, thorax: { twist: 34 }, shoulder_r: { flex: 62, horiz: 62, rot: 30 }, elbow_r: 58, grip: 88, neck: { twist: -52 }, shoulder_l: { flex: 34, abd: 62, rot: 20 }, elbow_l: 120, ik: { l: { to: 'r', off: [0, 0, 0] } } },
  throwCock: { pitch: 0, hip_l: { flex: 36, abd: 4 }, knee_l: 22, flat: 'l', hip_r: { flex: -16, abd: 6 }, knee_r: 28, ankle_r: -10, toe_r: 24, lumbar: { flex: -8, twist: -26 }, thorax: { flex: -4, twist: -28 }, shoulder_r: { abd: 96, rot: -64, horiz: -6 }, elbow_r: 84, wrist_r: -20, grip_r: 20, shoulder_l: { flex: 78, abd: 14 }, elbow_l: 24, neck: { twist: 42 } },
  throwBend: { pitch: 4, hip_l: { flex: 34, abd: 4 }, knee_l: 20, flat: 'l', hip_r: { flex: -18, abd: 6 }, knee_r: 34, ankle_r: -14, toe_r: 28, lumbar: { twist: -2 }, thorax: { twist: 0 }, shoulder_r: { abd: 98, rot: -82, horiz: 8 }, elbow_r: 106, wrist_r: -24, grip_r: 20, shoulder_l: { flex: 46, abd: 24 }, elbow_l: 70, neck: { twist: 4 } },
  throwHit: { pitch: 16, hip_l: { flex: 44, abd: 4 }, knee_l: 14, flat: 'l', hip_r: { flex: -14, abd: 6 }, knee_r: 40, ankle_r: -20, toe_r: 30, lumbar: { flex: 10, twist: 16 }, thorax: { flex: 6, twist: 20 }, shoulder_r: { flex: 122, abd: 30 }, elbow_r: 20, pron_r: 150, wrist_r: 24, grip_r: 10, shoulder_l: { flex: 10, abd: 20 }, elbow_l: 90, neck: { flex: -14, twist: -22 } },
  jumpShot: { pitch: 2, hip_l: { flex: 4 }, knee_l: 22, ankle: -28, hip_r: { flex: 52, abd: 26 }, knee_r: 86, lumbar: { flex: -8, twist: -24 }, thorax: { flex: -4, twist: -26 }, shoulder_r: { abd: 104, rot: -68, horiz: -6 }, elbow_r: 86, wrist_r: -20, grip_r: 20, shoulder_l: { flex: 84, abd: 14 }, elbow_l: 30, neck: { twist: 40 } },
  toss: { pitch: -2, hip_l: { flex: 16, abd: 6 }, knee_l: 16, hip_r: { flex: 4, abd: 12 }, knee_r: 18, flat: 'rl', lumbar: { flex: -6, twist: -20 }, thorax: { twist: -18 }, shoulder_l: { flex: 164, abd: 4 }, elbow_l: 4, wrist_l: -10, grip_l: -4, shoulder_r: { flex: -24, abd: 52 }, elbow_r: 34, grip_r: 88, neck: { flex: -30, twist: 26 } },
  trophy: { pitch: 6, hip_l: { flex: 52, abd: 4 }, knee_l: 66, hip_r: { flex: 40, abd: 10 }, knee_r: 66, flat: 'rl', lumbar: { flex: -16, twist: -22 }, thorax: { flex: -10, twist: -22 }, shoulder_r: { abd: 100, rot: -76 }, elbow_r: 100, pron_r: 30, grip_r: 88, shoulder_l: { flex: 158, abd: 8 }, elbow_l: 6, neck: { flex: -30, twist: 32 } },
  serveTurn: { pitch: 6, hip_l: { flex: 10 }, knee_l: 14, hip_r: { flex: 0, abd: 8 }, knee_r: 20, ankle: -32, lumbar: { flex: -8, twist: 4 }, thorax: { flex: -4, twist: 6 }, shoulder_r: { abd: 122, rot: -112, horiz: 10 }, elbow_r: 118, pron_r: 20, grip_r: 88, girdle_r: 12, shoulder_l: { flex: 84, abd: 14 }, elbow_l: 60, neck: { flex: -26, twist: -4 } },
  serveHit: { pitch: 10, hip_l: { flex: 12 }, knee_l: 8, hip_r: { flex: -6, abd: 6 }, knee_r: 30, ankle: -34, lumbar: { twist: 12, side: -8 }, thorax: { twist: 14, side: -10 }, shoulder_r: { flex: 160, abd: 18 }, elbow_r: 5, pron_r: 160, wrist_r: 0, grip_r: 88, girdle_r: 18, shoulder_l: { flex: 34, abd: 14 }, elbow_l: 90, neck: { flex: -24, twist: -14 } },
  ropeLow: { pitch: 3, hip: { flex: 10 }, knee: 16, ankle: -30, shoulder: { flex: 4, abd: 12 }, elbow: 62, pron: -20, grip: 80 },
  ropeHigh: { pitch: 10, hip: { flex: 78 }, knee: 98, ankle: -20, shoulder: { flex: 10, abd: 14 }, elbow: 62, pron: -20, grip: 80 },
  ropeArms: { pitch: 3, hip: { flex: 10 }, knee: 16, ankle: -30, shoulder: { flex: 10, abd: 64 }, elbow: 24, grip: 80 },
  discBack: { yaw: 20, pitch: 12, hip_r: { flex: 34, abd: 10 }, knee_r: 26, hip_l: { flex: 18, abd: 16 }, knee_l: 34, flat: 'rl', lumbar: { twist: 22 }, thorax: { twist: 28 }, shoulder_r: { flex: 74, horiz: 52, rot: 84 }, elbow_r: 40, pron_r: 60, wrist_r: 34, grip_r: 74, shoulder_l: { flex: -20, abd: 26 }, elbow_l: 40, neck: { twist: -62 } },
  discPull: { yaw: 0, pitch: 8, hip_r: { flex: 26, abd: 12 }, knee_r: 14, hip_l: { flex: 4, abd: 14 }, knee_l: 30, flat: 'r', ankle_l: -8, toe_l: 22, lumbar: { twist: 4 }, thorax: { twist: 0 }, shoulder_r: { flex: 72, horiz: 20, rot: 84 }, elbow_r: 104, pron_r: 60, wrist_r: 30, grip_r: 74, shoulder_l: { flex: -16, abd: 24 }, elbow_l: 50, neck: { twist: -40 } },
  discOut: { yaw: -24, pitch: 6, hip_r: { flex: 22, abd: 10 }, knee_r: 8, hip_l: { flex: -8, abd: 10 }, knee_l: 34, flat: 'r', ankle_l: -14, toe_l: 26, lumbar: { twist: -14 }, thorax: { twist: -16 }, shoulder_r: { flex: 40, abd: 74 }, elbow_r: 10, pron_r: 80, wrist_r: -14, grip_r: 40, shoulder_l: { flex: -20, abd: 34 }, elbow_l: 40, neck: { twist: -14 } },
  spring: { pitch: -8, hip: { flex: 24 }, knee: 30, ankle: -4, shoulder: { flex: 118 }, elbow: 14, neck: { flex: 4 } },
  rollEnd: { pitch: 46, hip: { flex: 132 }, knee: 134, ankle: 34, shoulder: { flex: 108 }, elbow: 6, lumbar: { flex: 10 }, neck: { flex: -24 } },
  march: { hip_r: { flex: 82 }, knee_r: 84, shoulder_l: { flex: 60 }, elbow_l: 70, shoulder_r: { flex: -30 }, elbow_r: 60 },
  star: { hip: { abd: 22 }, shoulder: { abd: 88 }, elbow: 4 },
  turn: { lumbar: { twist: -24 }, thorax: { twist: -24 }, neck: { twist: -26 }, shoulder_r: { abd: 72 }, shoulder_l: { flex: 72, horiz: 38 }, elbow: 22 },
  reachFar: { shoulder_r: { flex: 90 }, elbow_r: 2, grip_r: 85, shoulder_l: { abd: 4 }, elbow_l: 10 },
  reachNear: { shoulder_r: { flex: 34 }, elbow_r: 128, grip_r: 85, shoulder_l: { abd: 4 }, elbow_l: 10 },
}
const curl = (e) => ({ shoulder_r: { flex: 4 }, elbow_r: e, grip_r: 85, shoulder_l: { abd: 4 }, elbow_l: 10 })
const sit = (k) => ({ hip: { flex: 88 }, knee: k, ankle: 4 })
const shot = (pose, more = {}) => ({ pose, dir: R, floor: 0, ...more })
const P = POSE
const HEART = { ra: 'right_atrium', rv: 'right_ventricle', la: 'left_atrium', lv: 'left_ventricle', pa: 'pulmonary_artery', pv: 'pulmonary_vein', ao: 'aorta', vc: 'superior_vena_cava|inferior_vena_cava', tv: 'tricuspid_valve', puv: 'pulmonary_valve', mv: 'mitral_valve', aov: 'aortic_valve' }
/** 심장: 같은 자리에 겹쳐 쓰도록 자르지 않는다. base = 전체, 나머지 = 그 부분만 */
const heart = (k) => ({ pose: {}, dir: [0.1, 0.05, 1], size: [1100, 770], crop: false, long: 1100, fit: 'heart:', pad: 1.35, only: k === 'base' ? `^heart:|:(${HEART.pa}|${HEART.pv}|${HEART.ao}|${HEART.vc}):` : `:(${HEART[k]}):`, ...(k === 'base' && { glass: 'atrium|ventricle_wall' }), box: [[-0.05, 1.182, 0], [0.08, 1.318, 0.08]] })
export const SHOTS = {
  'squat-back': shot(P.squatBack, { mark: on(LEGS) }),
  'squat-still': shot(P.squatStill, { mark: on(LEGS) }),
  drive: shot(P.drive, { mark: on(LEGS) }),
  takeoff: shot(P.takeoff, { mark: on(LEGS) }),
  hang: shot(P.hang, { floor: 0.3 }),
  'legs-forward': shot(P.legsForward, { floor: 0.25, mark: on('rectus_abdominis|iliacus|psoas_major|rectus_femoris') }),
  'land-soft': shot(P.landSoft, { mark: on(LEGS) }),
  'land-stiff': shot(P.landStiff),
  'land-sit': shot(P.landSit),
  'shot-load': shot(P.shotLoad, { mark: on(LEGS), props: [inHand(BB)] }),
  'shot-elbow': shot(P.shotElbow, { mark: on('triceps_brachii'), props: [inHand(BB)] }),
  'shot-release': shot(P.shotRelease, { mark: on('flexor_carpi_.*|flexor_digitorum_.*|palmaris_longus') }),
  'spike-cock': shot(P.spikeCock, { floor: 0.35, dir: RF, mark: on('external_oblique|rectus_abdominis|pectoralis_major') }),
  'spike-turn': shot(P.spikeTurn, { floor: 0.35, dir: RF, mark: on('pectoralis_major|latissimus_dorsi|subscapularis|teres_major') }),
  'spike-hit': shot(P.spikeHit, { floor: 0.35, dir: RF, mark: on('triceps_brachii|flexor_carpi_.*'), props: [inHand(VB)] }),
  receive: shot(P.receive, { mark: on(LEGS) }),
  'receive-late': shot(P.receiveLate),
  'kick-back': shot(P.kickBack, { mark: on('rectus_femoris:r|iliacus:r|psoas_major:r') }),
  'kick-thigh': shot(P.kickThigh, { mark: on('rectus_femoris:r|vastus_.*:r') }),
  'kick-hit': shot(P.kickHit, { mark: on('rectus_femoris:r|vastus_.*:r') }),
  wide: shot(P.wide, { dir: [-0.25, 0.1, 1], mark: on(LEGS) }),
  narrow: shot(P.narrow, { dir: [-0.25, 0.1, 1] }),
  'smash-cock': shot(P.smashCock, { dir: RF, mark: on('external_oblique|pectoralis_major'), props: [{ ...BR, aim: [0.1, 0.5, -0.85] }] }),
  'smash-hit': shot(P.smashHit, { dir: RF, mark: on('pectoralis_major|latissimus_dorsi|triceps_brachii'), props: [{ ...BR, aim: [-0.05, 1, 0.25] }] }),
  lunge: shot(P.lunge, { mark: on('gluteus_maximus|rectus_femoris:r|vastus_.*:r'), props: [{ ...BR, aim: [0, 0.25, 1] }] }),
  'tt-back': shot(P.ttBack, { dir: RF, mark: on('external_oblique'), props: [{ kind: 'paddle', at: 'hand_r', aim: [-0.75, -0.2, 0.6] }] }),
  'tt-hit': shot(P.ttHit, { dir: RF, mark: on('deltoid|pectoralis_major'), props: [{ kind: 'paddle', at: 'hand_r', aim: [0.1, 0.75, 0.65] }] }),
  'start-set': shot(P.setBlocks, { mark: on('gluteus_maximus|rectus_femoris|vastus_.*') }),
  'start-push': shot(P.startPush, { mark: on('gluteus_maximus|biceps_femoris|gastrocnemius') }),
  sprint: shot(P.sprint, { mark: on('gluteus_maximus|gastrocnemius|soleus') }),
  'sprint-land': shot(P.sprintLand, { mark: on('gastrocnemius|soleus') }),
  curve: shot(P.curve, { dir: [0.1, 0.1, 1] }),
  'roll-start': shot(P.rollStart),
  tuck: shot(P.tuck),
  handstand: shot(P.handstand),
  'hand-arch': shot(P.handArch),
  'vault-hands': shot(P.vaultHands),
  'bat-stride': shot(P.batStride, { dir: FR, mark: on('gluteus_.*|external_oblique'), props: [{ ...BAT, aim: [-0.5, 0.85, -0.1] }] }),
  'bat-hit': shot(P.batHit, { dir: FR, mark: on('external_oblique|pectoralis_major'), props: [{ ...BAT, aim: [0.8, -0.04, 0.6] }] }),
  'bat-follow': shot(P.batFollow, { dir: FR, props: [{ ...BAT, aim: [0.1, 0.45, -0.9] }] }),
  'throw-cock': shot(P.throwCock, { dir: RF, mark: on('external_oblique|rectus_abdominis'), props: [inHand(HB)] }),
  'throw-bend': shot(P.throwBend, { dir: RF, mark: on('biceps_brachii:r|brachialis:r|triceps_brachii:r'), props: [inHand(HB)] }),
  'throw-hit': shot(P.throwHit, { dir: RF, mark: on('pectoralis_major|latissimus_dorsi|triceps_brachii:r'), props: [inHand(HB)] }),
  'jump-shot': shot(P.jumpShot, { floor: 0.35, dir: RF, mark: on('external_oblique|rectus_abdominis|pectoralis_major'), props: [inHand(HB)] }),
  'serve-toss': shot(P.toss, { dir: RF, props: [{ ...TR, aim: [-0.3, -0.5, 0.8] }, { ...TB, at: 'hand_l', off: [0, -0.34, 0.03] }] }),
  'serve-trophy': shot(P.trophy, { dir: RF, mark: on(LEGS), props: [{ ...TR, aim: [0.15, 0.95, -0.35] }] }),
  'serve-turn': shot(P.serveTurn, { floor: 0.12, dir: RF, mark: on('external_oblique|rectus_abdominis'), props: [{ ...TR, aim: [0.1, -0.9, -0.45] }] }),
  'serve-hit': shot(P.serveHit, { floor: 0.18, dir: RF, mark: on('pectoralis_major|latissimus_dorsi|subscapularis|triceps_brachii:r'), props: [{ ...TR, aim: [-0.05, 1, 0.22] }] }),
  'vb-serve': shot({ ...P.throwHit, shoulder_r: { flex: 150, abd: 12 }, elbow_r: 8, pitch: 8, hip_l: { flex: 36, abd: 4 } }, { dir: RF, mark: on('external_oblique|pectoralis_major'), props: [inHand(VB)] }),
  'rope-low': shot(P.ropeLow, { floor: 0.07, dir: [-0.6, 0.12, 1], mark: on('gastrocnemius|soleus|calcaneal_tendon'), props: [{ kind: 'rope' }] }),
  'rope-high': shot(P.ropeHigh, { floor: 0.34, dir: [-0.6, 0.12, 1], props: [{ kind: 'rope' }] }),
  'rope-arms': shot(P.ropeArms, { floor: 0.07, dir: [-0.6, 0.12, 1], mark: on('deltoid'), props: [{ kind: 'rope' }] }),
  'rope-wrist': shot(P.ropeLow, { hide: '^(thigh|leg|foot):', floor: undefined, dir: [-0.6, 0.12, 1], mark: on('extensor_carpi_.*|flexor_carpi_.*|flexor_digitorum_.*|extensor_digitorum') }),
  'disc-back': shot(P.discBack, { dir: FL, mark: on('external_oblique'), props: [DISC] }),
  'disc-pull': shot(P.discPull, { dir: FL, mark: on('triceps_brachii:r'), props: [DISC] }),
  'disc-out': shot(P.discOut, { dir: FL, mark: on('extensor_carpi_.*:r|extensor_digitorum:r') , props: [DISC] }),
  'lean-push': shot(P.startPush, { floor: undefined, mark: on('gluteus_maximus|biceps_femoris|gastrocnemius') }),
  'lean-run': shot(P.sprint, { floor: undefined, mark: on('gluteus_maximus|gastrocnemius|soleus') }),
  straight: { pose: { ...P.takeoff, pitch: 0, ankle: -38, shoulder: { flex: 176 }, neck: {} }, dir: R },
  'tuck-air': { pose: P.tuck, dir: R },
  chest: { pose: { shoulder: { abd: 14 } }, dir: [0, 0.02, 1], size: [1000, 700], crop: false, only: '^(trunk:(ribs|costal_cartilage|manubrium|sternum_body|xiphoid|thoracic)|hip:lumbar|shoulder:(clavicle|scapula)|neck:cervical|heart:)', ghost: 0.3, box: [[-0.26, 1.0, 0], [0.26, 1.4, 0]], pad: 1 },
  lungs: { pose: {}, dir: [0, 0.02, 1], only: ':(lung_right|lung_left|trachea|bronchus):' },
  thigh: { pose: {}, dir: [-0.5, 0.05, 1], only: ':rectus_femoris:r$' },
  spring: shot(P.spring, { mark: on('gastrocnemius|soleus|vastus_.*|rectus_femoris') }),
  'roll-end': shot(P.rollEnd, { mark: on(LEGS) }),
  'hand-press': shot(P.handstand, { floor: undefined, only: '^(hand|forearm):.*:r$', dir: [-0.8, 0.5, -0.7], mark: on('flexor_digitorum_.*|flexor_carpi_.*') }),
  'sprint-front': shot(P.sprint, { dir: [-0.2, 0.08, 1], mark: on('deltoid|external_oblique') }),
  baton: shot({ ...P.sprint, shoulder_r: { flex: -62 }, elbow_r: 12, pron_r: -60, shoulder_l: { flex: 50 } }, { props: [{ kind: 'baton', at: 'hand_r' }] }),
  'squat-swing': shot(P.squatBack, { mark: on('deltoid|latissimus_dorsi|teres_major') }),
  'takeoff-arms': shot(P.takeoff, { mark: on('deltoid|trapezius') }),
  'plane-sagittal': shot(P.march, { dir: TQ, mark: on('rectus_femoris|iliacus|psoas_major') }),
  'plane-frontal': shot(P.star, { dir: TQ, mark: on('deltoid|gluteus_medius') }),
  'plane-transverse': shot(P.turn, { dir: TQ, mark: on('external_oblique') }),
  stand: shot(P.stand, { dir: R }),
  'curl-up': arm(curl(112), { mark: on('biceps_brachii:r|brachialis:r'), props: [DB] }),
  'curl-hold': arm(curl(90), { mark: on('biceps_brachii:r|brachialis:r'), props: [DB] }),
  'curl-down': arm(curl(42), { mark: on('biceps_brachii:r|brachialis:r'), props: [DB] }),
  'reach-far': upper(P.reachFar, { mark: on('deltoid:r'), props: [DB] }),
  'reach-near': upper(P.reachNear, { mark: on('deltoid:r'), props: [DB] }),
  ...Object.fromEntries(Object.entries({ 'arm-up': 126, 'arm-bone': 78, 'arm-down': 32, 'arm-60': 138, 'arm-30': 108 }).map(([k, e]) => [k, { pose: curl(e), dir: R, only: '^(arm:(humerus|biceps_brachii|brachialis)|forearm:(radius|ulna)|hand:.*|shoulder:(scapula|clavicle)):r$', hide: 'interossei|lumbricals|pollicis|digiti', mark: on('biceps_brachii|brachialis'), props: [DB] }])),
  'knee-bent': { pose: sit(88), dir: R, only: LEG_R, mark: on('rectus_femoris|vastus_.*') },
  'knee-mid': { pose: sit(45), dir: R, only: LEG_R, mark: on('rectus_femoris|vastus_.*') },
  'knee-straight': { pose: sit(4), dir: R, only: LEG_R, mark: on('rectus_femoris|vastus_.*') },
  'knee-ham': { pose: sit(88), dir: R, only: LEG_R, mark: on('biceps_femoris|semitendinosus|semimembranosus') },
  heel: { pose: { ankle: -34, toe: 34 }, dir: R, only: '^(leg|foot):.*:r$', mark: { ...on('gastrocnemius|soleus'), calcaneal_tendon: '#ffe3a3' } },
  neck: { pose: { neck: { flex: 14 } }, dir: R, only: '^(head|neck):|splenius', hide: 'splenius_cervicis|sternocleid|omohyoid|sternohyoid|sternothyroid|thyroid|trachea|carotid|jugular|cerebr|cerebell|brain|pons|medulla|eyeball|:platysma', mark: on('splenius_capitis|suboccipitals') },
  'bat-ready': shot(P.batReady, { dir: [-0.35, 0.12, 1], props: [{ ...BAT, aim: [-0.35, 0.93, -0.1] }] }),
  ...Object.fromEntries(['base', 'ra', 'rv', 'la', 'lv', 'pa', 'pv', 'ao', 'vc', 'tv', 'puv', 'mv', 'aov'].map((k) => [`heart-${k}`, heart(k)])),
}
/** 앱 그림이 위치를 맞추는 데 쓰는 관절 (이름_r · _l = 관절, 그 밖은 부위 이름) */
const SIDE6 = ['hip_r', 'knee_r', 'ankle_r', 'toe_r']
const PTS = {
  stand: SIDE6, 'squat-still': SIDE6, 'squat-back': SIDE6, drive: SIDE6, takeoff: SIDE6, hang: SIDE6, 'legs-forward': SIDE6, 'land-soft': SIDE6, 'land-sit': SIDE6, spring: SIDE6, straight: ['hip_r', 'toe_r', 'shoulder_r'], 'tuck-air': ['hip_r', 'shoulder_r', 'knee_r'], handstand: ['hip_r', 'wrist_r', 'toe_r'],
  'lean-push': ['hip_l', 'toe_l', 'shoulder_r'], 'lean-run': ['hip_l', 'toe_l', 'shoulder_r'], curve: ['hip_l', 'toe_l'], narrow: ['hip_r', 'hip_l', 'ankle_r', 'ankle_l'], wide: ['hip_r', 'hip_l', 'ankle_r', 'ankle_l'],
  'kick-back': [...SIDE6, 'toe_l'], 'kick-thigh': [...SIDE6, 'toe_l'], 'kick-hit': [...SIDE6, 'toe_l'],
  ...Object.fromEntries(['arm-up', 'arm-bone', 'arm-down', 'arm-60', 'arm-30'].map((k) => [k, ['shoulder_r', 'elbow_r', 'knuckle_r', 'biceps_brachii:r']])),
  'reach-far': ['shoulder_r', 'knuckle_r'], 'reach-near': ['shoulder_r', 'knuckle_r'],
  ...Object.fromEntries(['knee-bent', 'knee-mid', 'knee-straight', 'knee-ham'].map((k) => [k, ['hip_r', 'knee_r', 'ankle_r', 'patella:r', 'rectus_femoris:r', 'biceps_femoris:r']])),
  heel: ['ankle_r', 'toe_r', 'calcaneus:r'], neck: ['atlas:.*', 'maxilla:.*', 'occipital:.*', 'splenius_capitis:r'], chest: ['sternum_body:.*', 'clavicle:r', 'clavicle:l', 'xiphoid:.*', 'ventricle_wall:.*'],
  'plane-sagittal': ['lumbar'], 'plane-frontal': ['lumbar'], 'plane-transverse': ['lumbar'],
}
for (const [k, pts] of Object.entries(PTS)) SHOTS[k].pts = pts
