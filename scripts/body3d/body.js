// 온몸 뼈 · 근육 모형을 관절 각도로 움직여 투명 배경 그림으로 뽑는다.
// 각 점은 선 자세에서 '이 관절 너머에 얼마나 있는지'(0~1)만큼 그 관절을 따라 돈다 → 근육이 관절에서 끊기지 않고 휜다.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

const { Vector3: V, Quaternion: Q, Box3 } = THREE
const parts = await (await fetch('/src/parts.json')).json()
const byId = new Map(parts.map((p) => [p.id, p]))
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
renderer.toneMapping = THREE.ACESFilmicToneMapping
document.body.append(renderer.domElement)
const scene = new THREE.Scene()
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
scene.environmentIntensity = 0.38
const camera = new THREE.PerspectiveCamera(22, 1, 0.05, 40)
const key = new THREE.DirectionalLight('#fff4e6', 2.1)
key.position.set(-0.7, 1, 1.1)
const rim = new THREE.DirectionalLight('#8fb8ff', 2.2)
rim.position.set(1.2, 0.6, -1.4)
camera.add(key, rim)
scene.add(camera)
const props = new THREE.Group()
scene.add(props)

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const pieces = []
for (const f of ['bones', 'muscles', 'organs']) {
  const g = (await loader.loadAsync(`/model/${f}.glb`)).scene
  g.updateMatrixWorld(true)
  g.traverse((o) => {
    if (!o.isMesh) return
    const [id, side, n] = (o.userData.name ?? o.parent.userData.name).split('/')
    const geo = new THREE.BufferGeometry()
    const src = o.geometry.attributes.position
    const pos = new Float32Array(src.count * 3)
    const v = new V()
    for (let i = 0; i < src.count; i++) v.fromBufferAttribute(src, i).applyMatrix4(o.matrixWorld).toArray(pos, i * 3)
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setIndex(o.geometry.index)
    const mesh = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.45 }))
    mesh.frustumCulled = false
    scene.add(mesh)
    pieces.push({ mesh, part: byId.get(id), side, n, rest: pos.slice(), box: new Box3().setFromBufferAttribute(geo.attributes.position) })
  })
}
const boxOf = (id, side) => pieces.filter((p) => p.part.id === id && (!side || p.side === side)).reduce((b, p) => b.union(p.box), new Box3())
const mid = (b) => b.getCenter(new V())
/** 뼈의 한쪽 끝 k 두께의 가운데 */
const endOf = (id, side, top, k) => {
  const b = boxOf(id, side)
  const c = new Box3()
  for (const p of pieces) if (p.part.id === id && p.side === side) for (let i = 0; i < p.rest.length; i += 3) if (top ? p.rest[i + 1] > b.max.y - k : p.rest[i + 1] < b.min.y + k) c.expandByPoint(new V(...p.rest.slice(i, i + 3)))
  return mid(c)
}
const J = {}
for (const s of ['r', 'l']) {
  const x = Math.sign(mid(boxOf('femur', s)).x)
  J[`hip_${s}`] = new V(endOf('femur', s, true, 0.03).x, 0.8193, 0.013)
  const head = new Box3()
  for (const p of pieces) if (p.part.id === 'femur' && p.side === s) for (let i = 0; i < p.rest.length; i += 3) if (Math.abs(p.rest[i + 1] - 0.8193) < 0.02) head.expandByPoint(new V(...p.rest.slice(i, i + 3)))
  J[`hip_${s}`].x = x * (Math.min(Math.abs(head.min.x), Math.abs(head.max.x)) + 0.022)
  J[`knee_${s}`] = new V(endOf('femur', s, false, 0.03).x, 0.4303, -0.0128)
  J[`ankle_${s}`] = new V(mid(boxOf('talus', s)).x, 0.0472, -0.0198)
  J[`toe_${s}`] = new V(J[`ankle_${s}`].x, 0.007, 0.092)
  J[`shoulder_${s}`] = endOf('humerus', s, true, 0.045)
  J[`elbow_${s}`] = endOf('humerus', s, false, 0.025)
  J[`wrist_${s}`] = mid(boxOf('lunate', s))
  J[`knuckle_${s}`] = endOf('metacarpals', s, false, 0.02)
  J[`girdle_${s}`] = new V(x * 0.025, mid(boxOf('manubrium')).y + 0.01, 0.02)
}
const lumbar = boxOf('lumbar')
J.lumbar = new V(0, lumbar.min.y + (lumbar.max.y - lumbar.min.y) * 0.45, mid(lumbar).z)
const cerv = boxOf('cervical')
J.thorax = new V(0, lumbar.max.y + 0.07, mid(boxOf('thoracic')).z)
J.neck = new V(0, cerv.min.y + 0.01, mid(cerv).z)
window.J = J

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const ARM = new Set(['arm', 'forearm', 'hand'])
const LEG = new Set(['thigh', 'leg', 'foot'])
/** 관절 차례: 먼 쪽부터 몸 가운데로 */
const chainOf = (s) => ({
  arm: [`finger2_${s}`, `finger_${s}`, `wrist_${s}`, `pron_${s}`, `elbow_${s}`, `shoulder_${s}`, `girdle_${s}`],
  leg: [`toe_${s}`, `ankle_${s}`, `knee_${s}`, `hip_${s}`],
})
for (const s of ['r', 'l']) {
  J[`finger_${s}`] = J[`knuckle_${s}`]
  J[`pron_${s}`] = J[`wrist_${s}`]
  const h = new V().subVectors(J[`knuckle_${s}`], J[`wrist_${s}`])
  J[`finger2_${s}`] = J[`knuckle_${s}`].clone().addScaledVector(h, 0.45)
}
function weights(p) {
  const { area, id, layer } = p.part
  const bone = layer === 0
  const s = p.side || 'r'
  const list = []
  const n = p.rest.length / 3
  const add = (j, f) => {
    const w = new Float32Array(n)
    let any = false
    for (let i = 0; i < n; i++) { w[i] = f(p.rest[i * 3], p.rest[i * 3 + 1], p.rest[i * 3 + 2]); any ||= w[i] > 0 }
    if (any) list.push({ j, w })
  }
  const along = (j, to, r) => {
    const o = J[j], d = new V().subVectors(to, o).normalize()
    return (x, y, z) => sm(-r, r, (x - o.x) * d.x + (y - o.y) * d.y + (z - o.z) * d.z)
  }
  if (p.side && (ARM.has(area) || area === 'shoulder' || area === 'trunk')) {
    const wr = J[`wrist_${s}`], el = J[`elbow_${s}`], sh = J[`shoulder_${s}`]
    if (area === 'hand' && !/thumb|pollicis/.test(id)) {
      const finger = /^fingers_/.test(id)
      const thumb = (x, y) => Math.abs(x) > Math.abs(J[`knuckle_${s}`].x) + 0.034 && y > J[`knuckle_${s}`].y - 0.045
      add(`finger2_${s}`, bone ? (x, y, z) => (finger && !thumb(x, y) ? along(`finger2_${s}`, J[`finger2_${s}`].clone().multiplyScalar(2).sub(J[`knuckle_${s}`]), 0.006)(x, y, z) : 0) : () => 0)
      add(`finger_${s}`, finger ? (x, y) => (thumb(x, y) ? 0 : 1) : () => 0)
    }
    add(`wrist_${s}`, area === 'hand' ? () => 1 : bone ? () => 0 : area === 'forearm' ? along(`wrist_${s}`, J[`knuckle_${s}`], 0.03) : () => 0)
    add(`pron_${s}`, area === 'hand' ? () => 1 : area !== 'forearm' || id === 'ulna' ? () => 0 : (x, y) => sm(el.y - 0.04, wr.y + 0.02, y))
    add(`elbow_${s}`, area === 'hand' || (bone && area === 'forearm') ? () => 1 : bone || area === 'shoulder' || area === 'trunk' ? () => 0 : along(`elbow_${s}`, wr, 0.045))
    if (area === 'trunk') {
      const a = Math.abs(sh.x)
      add(`shoulder_${s}`, bone || !/pectoralis_major|latissimus|teres/.test(id) ? () => 0 : (x, y) => sm(a - 0.055, a - 0.005, Math.abs(x)) * sm(sh.y - 0.3, sh.y - 0.14, y))
      add(`girdle_${s}`, bone ? () => 0 : (x, y) => sm(0.03, a, Math.abs(x)) * sm(sh.y - 0.3, sh.y - 0.05, y))
    } else {
      add(`shoulder_${s}`, ARM.has(area) && (bone || area !== 'arm') ? () => 1 : bone ? () => 0 : id === 'deltoid' ? (x, y) => sm(sh.y + 0.035, sh.y - 0.05, y) : /spinatus|teres|subscap/.test(id) ? (x) => sm(Math.abs(sh.x) - 0.04, Math.abs(sh.x) + 0.005, Math.abs(x)) : along(`shoulder_${s}`, el, 0.05))
      add(`girdle_${s}`, () => 1)
    }
  }
  if (p.side && (LEG.has(area) || area === 'hip')) {
    const kn = J[`knee_${s}`], hp = J[`hip_${s}`], an = J[`ankle_${s}`]
    if (area === 'foot') add(`toe_${s}`, /^toes_/.test(id) ? () => 1 : bone ? () => 0 : (x, y, z) => sm(0.08, 0.105, z))
    add(`ankle_${s}`, area === 'foot' ? () => 1 : bone || area !== 'leg' ? () => 0 : (x, y) => sm(an.y + 0.06, an.y - 0.02, y))
    add(`knee_${s}`, area === 'foot' || (bone && area === 'leg') ? () => 1 : id === 'patella' ? () => 0.62 : bone || area === 'hip' ? () => 0 : (x, y) => sm(kn.y + 0.055, kn.y - 0.045, y))
    add(`hip_${s}`, (LEG.has(area) && (bone || area !== 'thigh')) ? () => 1 : id === 'hip_bone' ? () => 0 : (x, y) => sm(hp.y + 0.1, hp.y - 0.07, y))
  }
  const up = ARM.has(area) || area === 'shoulder' || area === 'head'
  if (area === 'head') add('neck', () => 1)
  else if (area === 'neck' || (area === 'trunk' && !bone)) add('neck', (x, y) => sm(J.neck.y - 0.01, J.neck.y + 0.1, y) * (Math.abs(x) < 0.11 ? 1 : 0))
  if (!LEG.has(area)) {
    const rib = bone && /rib|costal|manub|sternum|xiph|thoracic/.test(id)
    add('thorax', up || area === 'neck' || rib ? () => 1 : id === 'hip_bone' || id === 'sacrum' ? () => 0 : (x, y) => sm(J.thorax.y - 0.07, J.thorax.y + 0.07, y))
    add('lumbar', up || area === 'neck' || rib ? () => 1 : id === 'hip_bone' || id === 'sacrum' ? () => 0 : (x, y) => sm(J.lumbar.y - 0.08, J.lumbar.y + 0.08, y))
  }
  return list
}
for (const p of pieces) p.joints = weights(p)

const D = Math.PI / 180
const X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1)
const rot = (axis, deg) => new Q().setFromAxisAngle(axis, deg * D)
/** 각도(도) → 관절 회전. flex 굴곡(+)/신전(−), abd 벌림, rot 안쪽돌림(+), horiz 수평으로 앞(+) */
function rotations(pose) {
  const q = {}
  for (const s of ['r', 'l']) {
    const m = s === 'r' ? 1 : -1 // 오른쪽 = −x
    const g = (k) => pose[`${k}_${s}`] ?? pose[k] ?? {}
    const three = (o, sign) => rot(Y, m * (o.horiz ?? 0)).multiply(rot(Z, -m * (o.abd ?? 0))).multiply(rot(X, sign * (o.flex ?? 0))).multiply(rot(Y, m * (o.rot ?? 0)))
    const n = (k) => (typeof g(k) === 'number' ? g(k) : (g(k).flex ?? 0))
    q[`hip_${s}`] = three(g('hip'), -1)
    q[`knee_${s}`] = rot(X, n('knee'))
    q[`ankle_${s}`] = rot(X, -n('ankle'))
    q[`toe_${s}`] = rot(X, -n('toe'))
    q[`shoulder_${s}`] = three(g('shoulder'), -1)
    q[`girdle_${s}`] = rot(Z, -m * n('girdle'))
    q[`elbow_${s}`] = rot(X, -n('elbow'))
    q[`pron_${s}`] = rot(new V().subVectors(J[`elbow_${s}`], J[`wrist_${s}`]).normalize(), m * n('pron'))
    q[`wrist_${s}`] = rot(X, -n('wrist'))
    q[`finger_${s}`] = rot(X, -n('grip'))
    q[`finger2_${s}`] = rot(X, -n('grip') * 1.1)
  }
  const tri = (o = {}) => rot(Y, o.twist ?? 0).multiply(rot(Z, o.side ?? 0)).multiply(rot(X, o.flex ?? 0))
  q.lumbar = tri(pose.lumbar)
  q.thorax = tri(pose.thorax)
  q.neck = tri(pose.neck)
  return q
}
const ONE = new Q()
let root = new THREE.Matrix4()
let now = {}
const CHAIN = (j) => {
  const s = j.at(-1)
  const { arm, leg } = chainOf(s)
  const a = arm.indexOf(j), l = leg.indexOf(j)
  return a >= 0 ? [...arm.slice(a), 'thorax', 'lumbar'] : l >= 0 ? leg.slice(l) : j === 'neck' ? ['neck', 'thorax', 'lumbar'] : j === 'thorax' ? ['thorax', 'lumbar'] : [j]
}
/** 선 자세의 점 v를 관절 j에 단단히 붙여 옮긴 자리 */
const carry = (j, v) => {
  const o = v.clone()
  for (const k of CHAIN(j)) if (now[k]) o.sub(J[k]).applyQuaternion(now[k]).add(J[k])
  return o.applyMatrix4(root)
}
const turnOf = (j) => {
  const q = new Q()
  for (const k of CHAIN(j)) if (now[k]) q.premultiply(now[k])
  return q.premultiply(new Q().setFromRotationMatrix(root))
}
/** 발바닥을 바닥에 붙이는 발목 각도: 정강이가 앞으로 기운 만큼 */
const flat = (pose, s) => {
  const g = (k, f) => { const v = pose[`${k}_${s}`] ?? pose[k] ?? 0; return typeof v === 'number' ? v : v[f] ?? 0 }
  return g('knee') - g('hip', 'flex') + (pose.pitch ?? 0)
}
/** 손을 목표 점으로: 어깨 · 팔꿈치 각도를 조금씩 바꿔 가장 가까운 자세를 찾는다 */
function reach(pose, s, goal, tip) {
  const o = pose[`shoulder_${s}`] ?? pose.shoulder ?? {}
  const p = [o.flex ?? 30, o.abd ?? 10, o.rot ?? 0, pose[`elbow_${s}`] ?? pose.elbow ?? 30, o.horiz ?? 0]
  const first = [...p]
  const put = () => { pose[`shoulder_${s}`] = { flex: p[0], abd: p[1], rot: p[2], horiz: p[4] }; pose[`elbow_${s}`] = p[3] }
  const cost = () => { put(); now = rotations(pose); return carry(`wrist_${s}`, tip).distanceTo(goal) + p.reduce((a, v, i) => a + Math.abs(v - first[i]), 0) * 0.00004 + (p[3] < 0 || p[3] > 145 ? 1 : 0) }
  let best = cost()
  for (let step = 24; step > 0.4; step *= 0.7) for (let n = 0; n < 4; n++) for (let i = 0; i < 5; i++) for (const d of [step, -step]) { p[i] += d; const c = cost(); if (c < best) best = c; else p[i] -= d }
  cost()
}
function setPose(pose) {
  pose = structuredClone(pose)
  for (const s of pose.flat ?? '') pose[`ankle_${s}`] = flat(pose, s)
  now = rotations(pose)
  root = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler((pose.pitch ?? 0) * D, (pose.yaw ?? 0) * D, (pose.roll ?? 0) * D, 'YXZ'))
  const c = J.lumbar.clone()
  root.multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z)).premultiply(new THREE.Matrix4().makeTranslation(c.x, c.y, c.z))
  for (const [s, k] of Object.entries(pose.ik ?? {})) {
    const grip = (h) => J[`wrist_${h}`].clone().lerp(J[`knuckle_${h}`], 0.95).add(new V(0, 0, 0.022))
    const goal = Array.isArray(k) ? new V(...k) : carry(`wrist_${k.to}`, grip(k.to).add(new V(...(k.off ?? [0, 0, 0])))).add(new V(...(k.out ?? [0, 0, 0])))
    reach(pose, s, goal, grip(s))
  }
  now = rotations(pose)
  const q = new Q(), v = new V()
  for (const p of pieces) {
    if (!p.mesh.visible) continue
    const a = p.mesh.geometry.attributes.position
    for (let i = 0; i < a.count; i++) {
      v.fromArray(p.rest, i * 3)
      for (const { j, w } of p.joints) {
        if (!w[i]) continue
        q.slerpQuaternions(ONE, now[j], w[i])
        v.sub(J[j]).applyQuaternion(q).add(J[j])
      }
      v.applyMatrix4(root).toArray(a.array, i * 3)
    }
    a.needsUpdate = true
    p.mesh.geometry.computeVertexNormals()
  }
}

const COLOR = { bone: '#e2d3b2', cartilage: '#b9cfd2', muscle: '#8a2f27', tendon: '#cbbd9f', artery: '#d8342b', vein: '#3b6fd0', heart: '#b5423b', lung: '#d99a94', chamberR: '#4f7fd8', chamberL: '#d8463f', cavityR: '#3b6fd0', cavityL: '#d8342b', valve: '#ffe08a', brain: '#e2b3a4', airway: '#cfdfe0' }
const FACE = /^(orbicularis|zygomaticus|frontalis|risorius|nasalis|procerus|levator_labii|depressor|mentalis|platysma|epicranial|occipitalis|corrugator|buccinator|levator_anguli)/
/**
 * shot = { pose, only?(보일 부위 id/area/정규식), hide?, mark?: {부위 id: 색}, ghost?: 안 밝힌 근육 투명도, layer: 0~3 겉근육까지,
 *          side?, dir: [x,y,z] 보는 방향, size: [w,h], fit?: 부위 묶음으로 화면 맞춤, pad, box: [minX,maxX,minY,maxY] 직접, props }
 */
window.draw = (shot) => {
  const { pose = {}, layer = 3, mark = {}, size = [1000, 700], dir = [0, 0, 1], pad = 1.05 } = shot
  const only = shot.only && new RegExp(shot.only), hide = shot.hide && new RegExp(shot.hide)
  const marks = Object.entries(mark).map(([k, c]) => [new RegExp(`^(${k})$`), c])
  for (const p of pieces) {
    const { id, kind, layer: L, area } = p.part
    const tag = `${area}:${id}:${p.side}`
    p.mesh.visible = (only ? only.test(tag) : L <= Math.min(3, layer) && !FACE.test(id)) && id !== 'iliotibial_tract' && !(hide && hide.test(tag))
    const hit = marks.find(([re]) => re.test(id) || re.test(`${id}:${p.side}`))
    const m = p.mesh.material
    m.color.set(hit ? hit[1] : COLOR[kind] ?? '#c98f7a')
    if (!hit && kind === 'muscle' && marks.length) m.color.lerp(new THREE.Color('#7d6a66'), shot.mute ?? 0.45)
    m.emissive.set(hit ? hit[1] : '#000')
    m.emissiveIntensity = hit ? 0.28 : 0
    const o = hit ? 1 : kind === 'muscle' || kind === 'tendon' ? (shot.ghost ?? 1) : (shot.boneGhost ?? 1)
    if (shot.glass && new RegExp(shot.glass).test(id)) { m.transparent = true; m.opacity = 0.35; m.depthWrite = false; p.mesh.renderOrder = 2; continue }
    if (o === 0) p.mesh.visible = false
    m.transparent = o < 1
    m.opacity = o
    m.depthWrite = o === 1
    p.mesh.renderOrder = o < 1 ? 1 : 0
  }
  if (!shot.same) setPose(pose)
  for (const m of [...props.children]) props.remove(m)
  for (const o of shot.props ?? []) props.add(prop(o))
  const body = new Box3()
  for (const p of pieces) if (p.mesh.visible) body.union(new Box3().setFromBufferAttribute(p.mesh.geometry.attributes.position))
  if (shot.floor !== undefined) {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const g = c.getContext('2d'), k = g.createRadialGradient(128, 128, 4, 128, 128, 126)
    k.addColorStop(0, 'rgba(120,150,190,.55)'); k.addColorStop(0.35, 'rgba(80,105,140,.32)'); k.addColorStop(1, 'rgba(60,80,110,0)')
    g.fillStyle = k; g.fillRect(0, 0, 256, 256)
    const m = body.getCenter(new V())
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false }))
    disc.rotation.x = -Math.PI / 2
    disc.position.set(m.x, body.min.y - shot.floor, m.z)
    disc.userData.free = true
    props.add(disc)
  }
  const box = new Box3()
  if (shot.box) box.set(new V(...shot.box[0]), new V(...shot.box[1]))
  else {
    const re = shot.fit && new RegExp(shot.fit)
    for (const p of pieces) if (p.mesh.visible && (!re || re.test(`${p.part.area}:${p.part.id}:${p.side}`))) box.union(new Box3().setFromBufferAttribute(p.mesh.geometry.attributes.position))
    if (!re) for (const o of props.children) if (!o.userData.free) box.union(new Box3().setFromObject(o))
  }
  const d = new V(...dir).normalize()
  const c = box.getCenter(new V())
  const right = new V().crossVectors(Y, d).normalize(), up = new V().crossVectors(d, right)
  camera.aspect = size[0] / size[1]
  camera.updateProjectionMatrix()
  const tv = Math.tan((camera.fov * D) / 2), th = tv * camera.aspect
  let dist = 0.1
  for (let i = 0; i < 8; i++) {
    const q = new V(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(c)
    dist = Math.max(dist, q.dot(d) + Math.max(Math.abs(q.dot(right)) / th, Math.abs(q.dot(up)) / tv) * pad)
  }
  const shift = shot.shift ?? [0, 0]
  c.addScaledVector(right, -shift[0] * th * dist * 2).addScaledVector(up, shift[1] * tv * dist * 2)
  camera.position.copy(c).addScaledVector(d, dist)
  camera.lookAt(c)
  renderer.setPixelRatio(1)
  renderer.setSize(...size)
  renderer.render(scene, camera)
  camera.updateMatrixWorld()
  const at = (v) => { const q = v.clone().project(camera); return [Math.round((q.x + 1) * size[0] / 2), Math.round((1 - q.y) * size[1] / 2)] }
  const pts = {}
  window.ppm = size[1] / (2 * tv * dist) // 1 m = 몇 픽셀
  for (const j of Object.keys(J)) pts[j] = at(carry(j.replace('knuckle', 'wrist'), J[j]))
  for (const [k, o] of Object.entries(shot.props ?? []).map(([, o], i) => [o.name ?? i, props.children[i]])) pts[k] = at(new Box3().setFromObject(o).getCenter(new V()))
  for (const id of (shot.pts ?? []).filter((n) => !J[n])) {
    const b = new Box3()
    for (const p of pieces) if (new RegExp(`^${id}$`).test(`${p.part.id}:${p.side}`)) b.union(new Box3().setFromBufferAttribute(p.mesh.geometry.attributes.position))
    if (!b.isEmpty()) pts[id] = at(b.getCenter(new V()))
  }
  return pts
}
/** 도구: 손(at: 'hand_r')에 붙이거나 pos에 둔다 */
function prop(o) {
  const mat = (c, r = 0.5, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, side: THREE.DoubleSide })
  const g = new THREE.Group()
  const rod = (len, r, c, y = 0, r2 = r) => { const k = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, len, 24), mat(c)); k.position.y = y + len / 2; return k }
  const ring = (rx, ry, t, c, y) => { const k = new THREE.Mesh(new THREE.TorusGeometry(1, t / rx, 12, 60), mat(c)); k.scale.set(rx, ry, rx); k.position.y = y; return k }
  if (o.kind === 'ball') {
    g.add(new THREE.Mesh(new THREE.SphereGeometry(o.r, 40, 28), mat(o.color ?? '#e8762c', 0.7)))
    for (const [a, b] of o.seam === false ? [] : [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(o.r * 1.002, o.r * 0.022, 8, 60), mat(o.line ?? '#2a1a12')); t.rotation.set(a + 0.4, b + 0.5, 0.2); g.add(t) }
  } else if (o.kind === 'dumbbell') {
    const b = rod(0.3, 0.012, '#aab2c0', -0.15); g.add(b)
    for (const y of [-0.12, 0.12]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.07, 28), mat('#39424f', 0.4, 0.4)); w.position.y = y; g.add(w) }
  } else if (o.kind === 'racket') {
    const [len, rx, ry] = o.dims ?? [0.68, 0.13, 0.17]
    g.add(rod(len - ry * 2, 0.012, o.color ?? '#dfe5ee'), ring(rx, ry, 0.009, o.color ?? '#dfe5ee', len - ry))
    for (let i = -5; i <= 5; i++) {
      const x = (i / 6) * rx, h = ry * Math.sqrt(1 - (x / rx) ** 2)
      const a = rod(h * 2, 0.0012, '#ffffff', len - ry - h); a.position.x = x; g.add(a)
      const y = (i / 6) * ry, w = rx * Math.sqrt(1 - (y / ry) ** 2)
      const c = rod(w * 2, 0.0012, '#ffffff'); c.rotation.z = Math.PI / 2; c.position.set(0, len - ry + y, 0); g.add(c)
    }
    g.add(rod(0.16, 0.017, '#30343c', -0.05))
  } else if (o.kind === 'paddle') {
    const k = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.012, 40), mat('#c62f2f', 0.8)); k.rotation.x = Math.PI / 2; k.position.y = 0.15
    g.add(rod(0.12, 0.014, '#c99a5b', -0.03), k)
  } else if (o.kind === 'bat') g.add(rod(0.35, 0.014, '#c99a5b', -0.05), rod(0.5, 0.016, '#d9ae6c', 0.3, 0.033))
  else if (o.kind === 'disc') { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.137, 0.028, 48), mat(o.color ?? '#f4f6fa', 0.4)); g.add(k) }
  else if (o.kind === 'floor') { const k = new THREE.Mesh(new THREE.BoxGeometry(o.w ?? 2, 0.02, o.d ?? 0.8), mat(o.color ?? '#2a3342', 0.9)); k.position.y = -0.012; g.add(k) }
  else if (o.kind === 'stick') { const b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.25), mat('#ffd60a')); b.position.set(0, 0.95, 0.1); g.add(rod(0.92, 0.013, '#dfe5ee'), rod(0.25, 0.017, '#30343c'), b) }
  else if (o.kind === 'tee') g.add(rod(0.72, 0.02, '#6d7687'), rod(0.02, 0.14, '#6d7687'))
  else if (o.kind === 'baton') g.add(rod(0.29, 0.018, '#ffd60a', -0.1))
  else if (o.kind === 'rope') {
    const at = (s) => carry(`wrist_${s}`, J[`wrist_${s}`].clone().lerp(J[`knuckle_${s}`], 0.95).add(new V(0, 0, 0.022)))
    const a = at('r'), b = at('l'), m = new V().addVectors(a, b).multiplyScalar(0.5)
    const low = new V().addVectors(carry('toe_r', J.toe_r), carry('toe_l', J.toe_l)).multiplyScalar(0.5).add(new V(0, -0.06, 0)).sub(m)
    const pts = Array.from({ length: 41 }, (_, i) => { const t = (i / 40) * Math.PI; return m.clone().addScaledVector(new V().subVectors(a, b), Math.cos(t) * 0.5 * (1 + 0.25 * Math.sin(t))).addScaledVector(low, Math.sin(t)) })
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.006, 8), mat('#ffd60a')))
    return g
  } else if (o.kind === 'bench') { const k = new THREE.Mesh(new THREE.BoxGeometry(...o.dims), mat('#3a4556', 0.8)); g.add(k) }
  g.rotation.set(...(o.turn ?? [0, 0, 0]).map((a) => a * D))
  if (o.at) {
    const s = o.at.at(-1), j = o.at.startsWith('hand') ? `wrist_${s}` : o.at
    const h = o.at.startsWith('hand') ? J[`wrist_${s}`].clone().lerp(J[`knuckle_${s}`], 0.95).add(new V(0, 0, 0.022)) : J[j].clone()
    h.add(new V(...(o.off ?? [0, 0, 0])))
    g.position.copy(carry(j, h)).add(new V(...(o.out ?? [0, 0, 0]))) // out = 바깥 방향으로 더 옮기기(m)
    if (o.aim) g.quaternion.premultiply(new Q().setFromUnitVectors(Y, new V(...o.aim).normalize())) // 도구가 향할 쪽 (몸 기준이 아니라 바깥 방향)
    else g.quaternion.premultiply(turnOf(j))
  } else g.position.set(...(o.pos ?? [0, 0, 0]))
  g.userData.free = o.free
  return g
}
/** 그림을 몸에 맞게 잘라 저장하고 [너비, 높이, 관절 위치(잘린 그림 안 0~1)]를 돌려준다. crop: false면 화면 그대로 */
window.save = async (name, shot, long = 880) => {
  const big = shot.crop === false ? shot.size : [1200, 1200]
  const cv = renderer.domElement
  let [x, y, w, h] = [0, 0, ...big], ground
  if (shot.crop !== false) {
    draw({ ...shot, floor: undefined, size: big })
    const c = new OffscreenCanvas(...big), g = c.getContext('2d')
    g.drawImage(cv, 0, 0)
    const px = g.getImageData(0, 0, ...big).data
    let [x0, y0, x1, y1] = [big[0], big[1], 0, 0]
    for (let i = 3, n = 0; i < px.length; i += 4, n++) if (px[i] > 24) { const cx = n % big[0], cy = (n / big[0]) | 0; if (cx < x0) x0 = cx; if (cx > x1) x1 = cx; if (cy < y0) y0 = cy; if (cy > y1) y1 = cy }
    const m = 14, foot = shot.floor === undefined ? m : 44 + shot.floor * window.ppm
    ground = y1 + (shot.floor ?? 0) * window.ppm
    x = Math.max(0, x0 - m); y = Math.max(0, y0 - m); w = Math.min(big[0], x1 + m) - x; h = (shot.floor === undefined ? Math.min(big[1], y1 + foot) : Math.round(y1 + foot)) - y
  }
  const pts = draw({ ...shot, floor: undefined, size: big, same: shot.crop !== false })
  const k = Math.min(1, long / Math.max(w, h)), W = Math.round(w * k), H = Math.round(h * k)
  const out = new OffscreenCanvas(W, H), g = out.getContext('2d')
  g.imageSmoothingQuality = 'high'
  if (shot.floor !== undefined) {
    // 바닥 그림자: 그림 너비 안에서 사라지는 납작한 빛
    const gy = (ground - y - 12) * k, ry = Math.min(H - gy, 40 * k)
    g.save()
    g.translate(W / 2, gy)
    g.scale(W / 2 / ry, 1)
    const f = g.createRadialGradient(0, 0, 0, 0, 0, ry)
    f.addColorStop(0, 'rgba(135,165,205,.55)'); f.addColorStop(0.5, 'rgba(95,120,160,.28)'); f.addColorStop(1, 'rgba(60,80,110,0)')
    g.fillStyle = f
    g.beginPath(); g.arc(0, 0, ry, 0, 7); g.fill()
    g.restore()
  }
  g.drawImage(cv, x, y, w, h, 0, 0, W, H)
  const blob = await out.convertToBlob({ type: 'image/webp', quality: 0.8 })
  const res = await fetch(`/${name}.webp`, { method: 'POST', body: blob })
  if (!res.ok) throw new Error(name)
  const keep = Object.fromEntries((shot.pts ?? []).map((j) => [j, [+((pts[j][0] - x) / w).toFixed(3), +((pts[j][1] - y) / h).toFixed(3)]]))
  return { w: W, h: H, kb: Math.round(blob.size / 1024), m: Math.round(window.ppm * k), ...(shot.pts && { p: keep }) }
}
window.ready = true
document.title = 'ready'
const shots = async () => ({ ...(await import(`/shots.js?${Date.now()}`)).SHOTS, ...(await import(`/moves.js?${Date.now()}`)).MOVES })
// 이름을 고르면 그 그림만, 없으면 모두 그려 한 장에 모아 본다: sheet(['serve-hit'])
window.sheet = async (names, cols = 7) => {
  const SHOTS = await shots()
  const list = names ?? Object.keys(SHOTS)
  const out = document.createElement('canvas'), w = 300, h = 210
  out.width = cols * w; out.height = Math.ceil(list.length / cols) * h
  const g = out.getContext('2d')
  g.fillStyle = '#12161d'; g.fillRect(0, 0, out.width, out.height); g.font = 'bold 16px sans-serif'
  list.forEach((n, i) => {
    const x = (i % cols) * w, y = Math.floor(i / cols) * h
    draw({ ...SHOTS[n], size: [w, h] })
    g.drawImage(renderer.domElement, x, y); g.fillStyle = '#ffd60a'; g.fillText(n, x + 6, y + 18)
  })
  document.body.replaceChildren(out)
  return [out.width, out.height]
}
/** 모두 그려 저장하고 크기 · 관절 위치 표를 만든다 */
window.saveAll = async () => {
  const SHOTS = await shots()
  const all = {}
  let kb = 0
  for (const [n, s] of Object.entries(SHOTS)) { const { kb: b, ...o } = await save(n, s, s.long); all[n] = o; kb += b }
  await fetch('/body3d.json', { method: 'POST', body: `{\n${Object.entries(all).map(([k, v]) => `  "${k}": ${JSON.stringify(v)}`).join(',\n')}\n}\n` })
  return [Object.keys(all).length, kb]
}
