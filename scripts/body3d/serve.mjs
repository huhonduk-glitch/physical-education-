// 3D 해부 그림 만드는 곳: node scripts/body3d/serve.mjs → http://localhost:4180
// 모형과 three.js는 옆 폴더 my-apps/body-viewer 것을 읽는다(npm install 돼 있어야 함). 그린 그림은 public/body3d/에 저장.
// 열린 화면의 콘솔에서 sheet()로 모아 보고, saveAll()로 모두 저장(자리 · 크기는 src/data/body3d.json).
// 모형: BodyParts3D © DBCLS, CC BY 4.0 — 그림을 쓰는 자료의 출처 장에 꼭 적는다.
import { createServer } from 'node:http'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const viewer = join(here, '../../../body-viewer')
const out = join(here, '../../public/body3d')
const ROOTS = { '/three/': join(viewer, 'node_modules/three'), '/model/': join(viewer, 'public'), '/src/': join(viewer, 'src'), '/': here }
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary' }
mkdirSync(out, { recursive: true })
createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  if (req.method === 'POST') {
    const name = path.slice(1)
    if (!/^([a-z0-9-]+\.webp|body3d\.json)$/.test(name)) return res.writeHead(400).end()
    const parts = []
    req.on('data', (d) => parts.push(d)).on('end', () => {
      writeFileSync(name === 'body3d.json' ? join(here, '../../src/data/body3d.json') : join(out, name), Buffer.concat(parts))
      res.end('ok')
    })
    return
  }
  const [key, root] = Object.entries(ROOTS).find(([k]) => path.startsWith(k))
  const file = normalize(join(root, path === '/' ? 'index.html' : path.slice(key.length)))
  try {
    if (!file.startsWith(normalize(root))) throw 0
    const body = readFileSync(file)
    res.writeHead(200, { 'Content-Type': TYPE[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' }).end(body)
  } catch {
    res.writeHead(404).end()
  }
}).listen(4180, '127.0.0.1', () => console.log('http://localhost:4180'))
