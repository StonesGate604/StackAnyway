// Standalone importers for the idea board. No URL requests, including external glTF assets.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js'
import { STLLoader } from 'three/addons/loaders/STLLoader.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

function stepGeometry(buffer) {
  return new Promise((ok, fail) => {
    const [js, wasm] = window.stepPayload
    const work = URL.createObjectURL(
      new Blob(
        [
          atob(js),
          `
 self.onmessage=async ({data})=>{
 try {
 const api=await occtimportjs({wasmBinary:Uint8Array.from(atob(data.wasm),c=>c.charCodeAt(0))})
 const out=api.ReadStepFile(new Uint8Array(data.buffer),{linearUnit:"millimeter",linearDeflectionType:"bounding_box_ratio",linearDeflection:0.001,angularDeflection:0.4})
 if(!out.success || !out.meshes.length)throw new Error()
 const arr=out.meshes.map(({name,color,attributes,index})=>({name,color,positions:new Float32Array(attributes.position.array),normals:attributes.normal && new Float32Array(attributes.normal.array),indices:new Uint32Array(index.array)}))
 self.postMessage(arr)
 }catch(e){self.postMessage(null)}
 }`,
        ],
        { type: 'text/javascript' },
      ),
    )
    const worker = new Worker(work)
    const done = () => {
      clearTimeout(timer)
      worker.terminate()
      URL.revokeObjectURL(work)
    }
    const bad = () => {
      done()
      fail(Error('无法解析 STEP，请检查文件或简化装配后重试。'))
    }
    const timer = setTimeout(bad, 60000)
    worker.onerror = bad
    worker.onmessage = ({ data }) => {
      done()
      if (!data) return bad()
      try {
        const group = new T.Group()
        for (const x of data) {
          const geo = new T.BufferGeometry()
          geo.setAttribute('position', new T.BufferAttribute(x.positions, 3))
          if (x.normals?.length) geo.setAttribute('normal', new T.BufferAttribute(x.normals, 3))
          geo.setIndex(new T.BufferAttribute(x.indices, 1))
          const mesh = new T.Mesh(geo, clay(x.color ? new T.Color(...x.color) : 0xc7d0df))
          mesh.name = x.name || ''
          group.add(mesh)
        }
        ok(group)
      } catch {
        bad()
      }
    }
    worker.postMessage({ wasm, buffer })
  })
}
const clay = (color = 0xc8d2df) =>
  new T.MeshStandardMaterial({ color, roughness: 0.59, metalness: 0.1, side: T.DoubleSide })
const dispose = (root) => {
  const materials = new Set(),
    textures = new Set()
  root.traverse((m) => {
    if (m.geometry) m.geometry.dispose()
    if (m.material) for (const mat of [].concat(m.material)) materials.add(mat)
  })
  for (const mat of materials) {
    for (const t of Object.values(mat)) if (t?.isTexture) textures.add(t)
    mat.dispose()
  }
  for (const t of textures) {
    t.dispose()
    t.image?.close?.()
  }
}
async function read(file) {
  const ext = file.name.toLowerCase().split('.').at(-1)
  const data = await file.arrayBuffer()
  let root
  if (ext === 'stl') {
    const geometry = new STLLoader().parse(data)
    if (!geometry.getAttribute('position')?.count) throw Error('STL 中没有可预览的三角面。')
    root = new T.Mesh(geometry, clay())
  } else if (ext === 'obj') {
    root = new OBJLoader().parse(new TextDecoder().decode(data))
  } else if (ext === 'step' || ext === 'stp') {
    root = await stepGeometry(data)
  } else {
    const view = new DataView(data)
    const bin = ext === 'glb'
    if (bin && (view.byteLength < 20 || view.getUint32(0, true) !== 0x46546c67))
      throw Error('GLB 文件头无效。')
    const info = JSON.parse(
      new TextDecoder().decode(bin ? new Uint8Array(data, 20, view.getUint32(12, true)) : data),
    )
    if (info.asset?.version !== '2.0') throw Error('请使用 glTF 2.0 格式。')
    if ([...(info.buffers || []), ...(info.images || [])].some((v) => v.uri && !v.uri.startsWith('data:')))
      throw Error('该文件引用了外部资源，请导出为内嵌资源的 GLB 再导入。')
    if (info.extensionsRequired?.some((k) => /draco|meshopt|basisu/i.test(k)))
      throw Error('请使用未压缩的 GLB 或 glTF。')
    const manager = new T.LoadingManager()
    manager.setURLModifier((u) => {
      if (!/^(blob:|data:)/i.test(u)) throw Error('不加载外部资源')
      return u
    })
    root = (await new GLTFLoader(manager).parseAsync(data, '')).scene
  }
  const meshes = []
  let triangles = 0
  root.traverse((m) => {
    if (m.isLight || m.isCamera) {
      m.visible = false
      return
    }
    if (!m.isMesh || !m.geometry?.attributes?.position?.count) return
    const g = m.geometry
    if (!g.attributes.normal) g.computeVertexNormals()
    for (const mat of [].concat(m.material)) {
      mat.side = T.DoubleSide
    }
    triangles += Math.floor((g.index?.count || g.attributes.position.count) / 3)
    meshes.push(m)
  })
  if (!meshes.length || !triangles) throw Error('没有找到实体网格。请导出包含三角面的模型。')
  if (triangles > 2400000) throw Error('面数超过 240 万，请先简化模型。')
  const mm = ['step', 'stp', 'glb', 'gltf'].includes(ext)
  const box = new T.Box3().setFromObject(root, true),
    s = box.getSize(new T.Vector3()),
    d = s.length()
  if (!Number.isFinite(d) || d <= 0) throw Error('模型范围无效。')
  const meta = {
    format: ext.toUpperCase(),
    triangles,
    count: meshes.length,
    unit: mm ? 'mm' : '模型单位',
    size: s.toArray().map((n) => +(n * (['glb', 'gltf'].includes(ext) ? 1000 : 1)).toPrecision(5)),
  }
  const pivot = new T.Group()
  pivot.add(root)
  if (['step', 'stp', 'stl'].includes(ext)) pivot.rotation.x = -Math.PI / 2
  const container = new T.Group()
  container.add(pivot)
  const center = new T.Box3().setFromObject(pivot, true).getCenter(new T.Vector3())
  pivot.position.sub(center)
  container.scale.setScalar(2.9 / d)
  const partSize = (m) => {
    const span = new T.Box3().setFromObject(m, true).getSize(new T.Vector3())
    if (pivot.rotation.x !== 0) [span.y, span.z] = [span.z, span.y]
    const scale = (['glb', 'gltf'].includes(ext) ? 1000 : 1) / container.scale.x
    return span.toArray().map((num) => +(num * scale).toPrecision(5))
  }
  return { container, meta, meshes, partSize, cleanup: () => dispose(container) }
}

let renderer, env
function getRenderer() {
  if (!renderer) {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1))
    const room = new RoomEnvironment()
    const gen = new T.PMREMGenerator(renderer)
    env = gen.fromScene(room, 0.03).texture
    room.dispose()
    gen.dispose()
  }
  return renderer
}
function view(model, host = null) {
  const r = getRenderer(),
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(33, 1, 0.01, 200)
  scene.environment = env
  scene.environmentIntensity = 0.92
  const main = new T.DirectionalLight(0xfff8ec, 1.6)
  main.position.set(-4, 6, 5)
  const rim = new T.DirectionalLight(0xcde8ff, 1.1)
  rim.position.set(2, 3, -5)
  scene.add(main, rim, model.container, new T.HemisphereLight(0xffffff, 0xc6cfdb, 0.68))
  const draw = () => r.render(scene, cam)
  const size = () => {
    const w = host?.clientWidth || 640,
      h = host?.clientHeight || 410
    cam.aspect = w / h
    cam.updateProjectionMatrix()
    r.setSize(w, h, false)
    draw()
  }
  size()
  let target = model.container
  const center = new T.Vector3()
  const fit = () => {
    const box = new T.Box3().setFromObject(target, true)
    box.getCenter(center)
    const pts = []
    for (let i = 0; i < 8; i++)
      pts.push(new T.Vector3(...['x', 'y', 'z'].map((key, k) => (i & (1 << k) ? box.max : box.min)[key])))
    cam.position.set(3.5, 3.8, 6).normalize()
    cam.lookAt(0, 0, 0)
    const inv = cam.quaternion.clone().invert(),
      tan = Math.tan((cam.fov * Math.PI) / 360)
    let dist = 0
    for (const point of pts) {
      point.sub(center).applyQuaternion(inv)
      dist = Math.max(
        dist,
        point.z + (Math.max(Math.abs(point.x) / cam.aspect, Math.abs(point.y)) * 1.12) / tan,
      )
    }
    cam.position.multiplyScalar(Math.max(dist, target === model.container ? 1 : 0.06)).add(center)
    cam.lookAt(center)
    draw()
  }
  fit()
  if (!host) return r.domElement.toDataURL('image/png')
  host.append(r.domElement)
  const controls = new OrbitControls(cam, r.domElement)
  controls.minDistance = 0.04
  controls.maxDistance = 36
  controls.enablePan = false
  controls.addEventListener('change', draw)
  controls.update()
  const refit = () => {
    fit()
    controls.target.copy(center)
    controls.update()
  }
  const observer = new ResizeObserver(size)
  observer.observe(host)
  return {
    reset: refit,
    pick(x, y) {
      const rect = r.domElement.getBoundingClientRect()
      const ray = new T.Raycaster()
      ray.setFromCamera(
        new T.Vector2(((x - rect.left) * 2) / rect.width - 1, 1 - ((y - rect.top) * 2) / rect.height),
        cam,
      )
      const hit = ray.intersectObjects(model.meshes, false)[0]
      return hit ? model.meshes.indexOf(hit.object) : -1
    },
    wire(on) {
      model.meshes.forEach((m) =>
        [].concat(m.material).forEach((t) => {
          t.wireframe = on
        }),
      )
      draw()
    },
    part(index) {
      target = model.meshes[index] || model.container
      model.meshes.forEach((m, i) => m.layers.set(index < 0 || i === index ? 0 : 1))
      refit()
      return index < 0 ? null : model.partSize(target)
    },
    close() {
      observer.disconnect()
      controls.dispose()
      r.domElement.remove()
      model.cleanup()
      r.renderLists.dispose()
    },
  }
}

// An original miniature controller for trying the same GLB import path without a file.
async function demo() {
  const all = new T.Group()
  const paint = (color, metalness = 0.08, roughness = 0.48) =>
    new T.MeshStandardMaterial({ color, roughness, metalness })
  const steel = paint(0xdce0e2, 0.65, 0.33),
    ink = paint(0x25282c),
    shell = paint(0xf2ede0, 0.19),
    amber = paint(0xff5217),
    top = paint(0xf86529),
    black = paint(0x090d10)
  const piece = (name, geo, mat, x, y, z) => {
    let m = new T.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.name = name
    all.add(m)
    return m
  }
  const box = (name, w, h, d, r, mat, x, y, z) =>
    piece(name, new RoundedBoxGeometry(w, h, d, 4, r), mat, x, y, z)
  const cyl = (name, rad, h, mat, x, y, z) =>
    piece(name, new T.CylinderGeometry(rad, rad, h, 64), mat, x, y, z)
  box('底壳', 129, 13, 83, 6, ink, 0, 7, 0)
  box('铝合金面板', 130, 15, 84, 6, steel, 0, 15, 0)
  box('上盖', 129, 9, 83, 4, shell, 0, 22, 0)
  cyl('旋钮底座', 30, 2, ink, -24, 27, 0)
  cyl('调节旋钮', 26.8, 16, amber, -24, 35, 0)
  cyl('旋钮盖', 26.2, 1.2, top, -24, 43, 0)
  box('刻度指针', 2.5, 0.5, 9, 0.2, ink, -24, 43.7, -18)
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12
    box(
      '刻度',
      1.25,
      0.3,
      i % 6 === 0 ? 4 : 2.1,
      0.12,
      ink,
      -24 + Math.sin(a) * 33,
      26.52,
      Math.cos(a) * 33,
    ).rotation.y = a
  }
  box('屏幕', 43, 2, 25, 0.95, black, 32, 27, -17)
  const ice = paint(0x9ee3ff)
  for (let i = 0; i < 10; i++) {
    const h = 3 + 11 * Math.abs(Math.sin(i * 1.05))
    box('反馈条', 1.7, 0.35, h, 0.1, ice, 17 + i * 3.3, 28, -17)
  }
  for (let i = 0; i < 3; i++)
    box(['切换键', '暂停键', '确认键'][i], 12, 6, 20, 2, i === 2 ? amber : ink, 17 + i * 15, 28, 14)
  box('接口', 13, 4, 2, 1, black, 36, 14, 41.5)
  for (let i = 0; i < 9; i++) box('开孔', 1.6, 4, 2, 0.5, ink, -43 + i * 4, 14, 41.5)
  all.scale.setScalar(0.001)
  const bytes = await new GLTFExporter().parseAsync(all, { binary: true })
  dispose(all)
  return new File([bytes], 'Dial-01.glb', { type: 'model/gltf-binary' })
}
window.boardMesh = { read, view, demo }
