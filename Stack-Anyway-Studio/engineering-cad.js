import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { gunzipSync } from 'three/addons/libs/fflate.module.js'
import { engine } from './src/bridge.js'

// Archive coordinates are in cm with Z up. Keep occurrence transforms intact.
// The browser only changes the viewing transform and temporary exploded offsets.
const palette = {
  green: 0xff794d, // the archive's name for the shell material; the product is orange
  black: 0x393c41,
  inside: 0x464a55,
  servo: 0x635e5b,
  monitor: 0x505660,
  pcb: 0x2d7966,
  led: 0xf8ebd2,
  silver: 0xa5acb3,
  gold: 0xd9aa49,
  glass: 0x162236,
}
const move = [
  [0, 0, 0],
  [-1, -11, 0],
  [0, 8, 0],
  [0, 1, 0],
  [0, 0, -3],
  [0, 1, -6],
  [0, 0, 4],
  [0, -5, 1],
  [8, 3, -5],
  [0, 3, 3.5],
  [-5, 0, -8],
  [0, 6, 2],
  [0, 0, 0],
  [0, 10, 0],
  [0, -2.6, 3],
]
const transform = (values) => new T.Matrix4().set(...values, 0, 0, 0, 1)
// Flat drafting colours. Face tones are tied to the assembly axes,
// never to a lamp, the camera or a reflection map.
function faceTones(geo, pose) {
  const normal = geo.getAttribute('normal'),
    v = new T.Vector3()
  const tones = new Float32Array(normal.count * 3)
  for (let i = 0; i < normal.count; i++) {
    v.fromBufferAttribute(normal, i).transformDirection(pose)
    const tone = 0.65 + 0.34 * Math.max(-0.62, 0.78 * v.z - 0.42 * v.x - 0.46 * v.y)
    tones.fill(tone, 3 * i, 3 * i + 3)
  }
  geo.setAttribute('color', new T.BufferAttribute(tones, 3))
}
// r11 is the Fusion v20 faceplate. Move only the concentric bore and
// countersink rings, never the border of the faceplate or the entire mesh.
function aperture(mesh, delta) {
  const geo = mesh.geometry,
    pos = geo.attributes.position
  if (!mesh.userData.source) mesh.userData.source = pos.array.slice()
  const inv = mesh.matrix.clone().invert(),
    v = new T.Vector3()
  pos.array.set(mesh.userData.source)
  for (let i = 0; i < pos.count && delta; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrix)
    const dx = v.x - 0.2929,
      dz = v.z - 2.666,
      radius = Math.hypot(dx, dz)
    if (radius > 0.56 || radius < 0.31) continue
    v.x += ((dx / radius) * delta) / 20
    v.z += ((dz / radius) * delta) / 20
    v.applyMatrix4(inv)
    pos.setXYZ(i, v.x, v.y, v.z)
  }
  pos.needsUpdate = true
  geo.computeBoundingBox()
  geo.computeBoundingSphere()
  const lines = mesh.children[0]
  lines.geometry.dispose()
  lines.geometry = new T.EdgesGeometry(geo, 25)
}
// Lasso and the orbit controls share the same camera. Discard strokes on
// view changes instead of projecting a stale screen path onto a different part.
function cadLasso(host, u, canvas, hit, draw, done) {
  const svg = host.querySelector('.elInk'),
    path = svg.querySelector('path')
  let stroke = [],
    pointer = null
  const point = (e) => {
    const box = svg.getBoundingClientRect()
    const p = [e.clientX - box.left, e.clientY - box.top],
      last = stroke.at(-1)
    if (!last || Math.hypot(last[0] - p[0], last[1] - p[1]) >= 2) stroke.push(p)
    path.setAttribute('d', 'M' + stroke.join('L'))
  }
  function clear() {
    pointer = null
    stroke = []
    path.removeAttribute('d')
  }
  svg.onpointerdown = (e) => {
    if (!u.drawing || pointer !== null || e.button !== 0) return
    clear()
    svg.setPointerCapture((pointer = e.pointerId))
    point(e)
  }
  svg.onpointermove = (e) => {
    if (e.pointerId === pointer) point(e)
  }
  svg.onpointercancel = svg.onlostpointercapture = (e) => {
    if (e.pointerId === pointer) clear()
  }
  svg.onpointerup = (e) => {
    if (pointer !== e.pointerId || !u.drawing) return
    point(e)
    pointer = null
    const w = svg.clientWidth,
      h = svg.clientHeight
    if (stroke.length < 4 || stroke.every(([x,y])=>Math.hypot(x-stroke[0][0],y-stroke[0][1])<6)) {
      const [cx,cy] = stroke[0]
      stroke = Array.from({length:40}, (_,i) => {
        const a = i * Math.PI / 20
        return [cx + 26 * Math.cos(a), cy + 26 * Math.sin(a)]
      })
    }
    const xs = stroke.map((p) => p[0]),
      ys = stroke.map((p) => p[1])
    const x = Math.min(...xs),
      y = Math.min(...ys),
      dx = Math.max(...xs) - x,
      dy = Math.max(...ys) - y
    const fail = (msg) => {
      clear()
      engine.notify(msg)
    }
    if (stroke.length < 4 || dx < 10 || dy < 10) return fail('请拖动鼠标，圈出稍大一点的区域')
    path.setAttribute('d', 'M' + stroke.join('L') + 'Z')
    const scores = new Map()
    for (let i = -5; i <= 5; i++)
      for (let j = -5; j <= 5; j++) {
        const px = x + dx * (0.5 + i / 11),
          py = y + dy * (0.5 + j / 11)
        if (px < 0 || py < 0 || px > w || py > h || !path.isPointInFill(new DOMPoint(px, py))) continue
        const touch = hit(px, py)
        if (!touch) continue
        const id = touch.object.userData.id,
          dist = i * i + j * j
        const info = scores.get(id) || { id, score: 0, dist: Infinity }
        info.score += 1 / (1 + dist * 0.22)
        const local = touch.object.parent.worldToLocal(touch.point.clone())
        if (id === 1 && Math.hypot(local.x - 0.2929, local.z - 2.666) < 0.62) info.bore = true
        if (dist < info.dist) {
          info.dist = dist
          info.occurrence = touch.object.userData.occurrence
          info.xyz = local.toArray().map((v) => Math.round(v * 100) / 10)
        }
        scores.set(id, info)
      }
    if (!scores.size) return fail('没有圈到可见零件，请在模型上重新圈选')
    const hits = [...scores.values()].sort((a, b) => b.score - a.score)
    const thumb = document.createElement('canvas')
    thumb.width = 252
    thumb.height = 168
    const ctx = thumb.getContext('2d'),
      scale = Math.min(194 / dx, 126 / dy)
    ctx.fillStyle = getComputedStyle(host).getPropertyValue('--rail')
    ctx.fillRect(0, 0, 252, 168)
    ctx.translate(126, 84)
    ctx.scale(scale, scale)
    ctx.translate(-x - dx / 2, -y - dy / 2)
    draw()
    ctx.drawImage(canvas, 0, 0, w, h)
    const outline = new Path2D(path.getAttribute('d'))
    ctx.fillStyle = '#549aff25'
    ctx.fill(outline)
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 5 / scale
    ctx.stroke(outline)
    ctx.strokeStyle = '#398aea'
    ctx.lineWidth = 3 / scale
    ctx.stroke(outline)
    const region = {
      hits,
      pic: thumb.toDataURL('image/webp', 0.86),
      stroke,
      diameter: Math.max(dx, dy),
      w,
      h,
      x: x + dx / 2,
      y,
      y2: y + dy,
    }
    stroke = []
    done(region)
  }
  return (project) => {
    const r = u.region
    svg.classList.toggle('draw', !!u.drawing)
    svg.classList.toggle('marked', !!r)
    if (!r) { clear(); return }
    const w = svg.clientWidth, h = svg.clientHeight
    const points = r.world.map(project)
    path.setAttribute('d', 'M' + points.join('L') + 'Z')
    const tag = host.querySelector('.elMark')
    const bottom = Math.max(...points.map(p=>p[1]))
    const top = Math.min(...points.map(p=>p[1]))
    const x = project(r.center)[0], half = tag.offsetWidth/2 + 8
    tag.style.left = Math.max(half, Math.min(w-half, x))+'px'
    const height = tag.offsetHeight
    const y = bottom + 19 + height < h-68 || top < height+25 ? bottom+19 : top-height-19
    tag.style.top = Math.max(8, Math.min(h-height-68, y))+'px'
  }
}
function loadAssembly(data) {
  const bytes = gunzipSync(data.bytes || Uint8Array.from(atob(data.mesh), (c) => c.charCodeAt(0)))
  const geometries = new Map(),
    materials = new Map()
  const root = new T.Group()
  root.rotation.x = -Math.PI / 2
  const groups = move.map((_, i) => {
    const g = new T.Group()
    g.userData.id = i
    root.add(g)
    return g
  })
  let occurrence = 0
  function material(key) {
    if (!materials.has(key))
      materials.set(
        key,
        new T.MeshBasicMaterial({
          color: palette[key],
          vertexColors: true,
          side: T.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 1,
        }),
      )
    return materials.get(key)
  }
  function place(id, geo, t, key) {
    let mat
    if (Array.isArray(key)) {
      let offset = 0
      mat = key.map(([color, len], index) => {
        geo.addGroup(offset, len, index)
        offset += len
        return material(color)
      })
    } else mat = material(key)
    const part = new T.Mesh(geo, mat)
    part.matrixAutoUpdate = false
    part.matrix.copy(transform(t))
    if (!geo.attributes.color) faceTones(geo, part.matrix)
    part.userData = { id, occurrence: occurrence++, base: part.material }
    groups[id].add(part)
  }
  for (const [id, key, pose, mat] of data.instances) {
    if (!geometries.has(key)) {
      const [offset, n, k] = data.models[key],
        g = new T.BufferGeometry(),
        a = bytes.byteOffset + offset
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(bytes.buffer, a, 3 * n), 3))
      g.setAttribute(
        'normal',
        new T.BufferAttribute(new Int16Array(bytes.buffer, a + 12 * n, 3 * n), 3, true),
      )
      const indices =
        n < 65536
          ? new Uint16Array(bytes.buffer, a + 18 * n, k)
          : new Uint32Array(bytes.buffer, a + Math.ceil((18 * n) / 4) * 4, k)
      g.setIndex(new T.BufferAttribute(indices, 1))
      geometries.set(key, g)
    }
    place(id, geometries.get(key), pose, mat)
  }
  // The OV5693 file contains eight planar/cylindrical solids with no cached triangles.
  // Tessellate the extracted ASM contours, through holes and axial extents.
  for (const [outer, holes, z0, z1, key] of data.camera) {
    const path = (points) => points.map(([x, y]) => new T.Vector2(x, y))
    const shape = new T.Shape(path(outer))
    shape.holes = holes.map((p) => new T.Path(path(p)))
    const geo = new T.ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false })
    geo.translate(0, 0, z0)
    geometries.set(geo.uuid, geo)
    place(14, geo, data.cameraPose, key)
  }
  const selected = new T.MeshBasicMaterial({
    color: 0x86b5ef,
    vertexColors: true,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  })
  const outline = new T.ShaderMaterial({
    side: T.BackSide,
    uniforms: { screen: { value: new T.Vector2() } },
    vertexShader: `
      uniform vec2 screen;
      void main(){
        vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);
        vec2 n=(normalMatrix*normal).xy;
        p.xy+=n*1.28/screen;
        p.z+=0.000055;
        gl_Position=p;
      }`,
    fragmentShader: `void main(){gl_FragColor=vec4(.27,.30,.31,1.);}`,
  })
  const silverLine = new T.LineBasicMaterial({ color: 0x8f939d, transparent: true, opacity: 0.68 })
  const edges = new T.LineBasicMaterial({ color: 0x181c24, transparent: true, opacity: 0.49 })
  for (const group of groups.slice(1, 7))
    for (const m of group.children) {
      m.add(new T.LineSegments(new T.EdgesGeometry(m.geometry, 25), group === groups[1] ? silverLine : edges))
      const hull = new T.Mesh(m.geometry, outline)
      m.add(hull)
    }
  function destroy() {
    for (const g of geometries.values()) g.dispose()
    for (const mat of materials.values()) mat.dispose()
    selected.dispose()
    for (const group of groups) for (const m of group.children) m.children[0]?.geometry.dispose()
    edges.dispose()
    outline.dispose()
    silverLine.dispose()
  }
  return { root, groups, selected, destroy, outline }
}
window.mountEngineeringCad = (host, u, select, mark, edits, savedPower = () => null) => {
  let renderer
  try {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
  } catch {
    host.innerHTML = '<p>请在支持 WebGL 2 的浏览器中查看 Fusion 装配。</p>'
    const slider = document.getElementById('elSpread')
    slider.disabled = true
    const off = () => {}
    off.refresh = () => {}
    return off
  }
  const { root, groups, selected, destroy, outline } = loadAssembly(engine.rcFusionArchive)
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-9, 9, 9, -9, 0.01, 600)
  scene.add(root)
  // Battery proposal. It follows its host group, so exploding or tilting stays correct.
  const packs = Object.fromEntries(Object.entries(engine.powerPlans).map(([key, plan]) => {
    const pack = new T.Group(), cell = new T.Group()
    const geo = new T.BoxGeometry(...plan.box)
    faceTones(geo, new T.Matrix4())
    cell.add(new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xffca3d, vertexColors: true })))
    cell.add(new T.LineSegments(new T.EdgesGeometry(geo), new T.LineBasicMaterial({ color: 0x4d3a08 })))
    cell.position.fromArray(plan.at)
    cell.rotation.x = T.MathUtils.degToRad(plan.turn)
    const path = new T.CatmullRomCurve3(plan.wire.map((p) => new T.Vector3(...p)), false, 'catmullrom', 0.2)
    const wire = new T.Mesh(new T.TubeGeometry(path, 48, 0.075, 8),
      new T.MeshBasicMaterial({ color: 0x2f7fd6, depthTest: false, transparent: true }))
    wire.renderOrder = 5
    pack.add(cell, wire)
    pack.userData = { host: key === 'head' ? 3 : 5, cell, wire }
    pack.visible = false
    root.add(pack)
    return [key, pack]
  }))
  // See-through parts are grey, so they don't tint what is inside or read as heat.
  const ghost = new T.MeshBasicMaterial({ color: 0xaab2bd, vertexColors: true, side: T.DoubleSide,
    transparent: true, opacity: 0.2, depthWrite: false })
  // The 72 lamps sit behind the front panel. Pitch and offsets come from the LED board.
  const lamps = new T.Group(), lampGeo = new T.PlaneGeometry(0.4, 0.4)
  {
    root.updateMatrixWorld(true)
    const world = new T.Box3().setFromObject(groups[7]), mid = root.worldToLocal(world.getCenter(new T.Vector3()))
    const front = root.worldToLocal(new T.Box3().setFromObject(groups[1]).max.clone()).y
    for (const eye of [-1, 1]) for (let i = 0; i < 36; i++) {
      const lamp = new T.Mesh(lampGeo, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }))
      lamp.position.set(mid.x + eye * 2.63 + (i % 6 - 2.5) * 0.5, front - 0.03, mid.z + 0.41 - (Math.floor(i / 6) - 2.5) * 0.5)
      lamp.rotation.x = Math.PI / 2
      lamp.userData.pixel = i
      lamps.add(lamp)
    }
    root.add(lamps)
  }
  function glow() {
    const eye = u.act ? u.act.eye : u.face3d?.()
    lamps.visible = !!eye && groups[1].visible
    lamps.position.copy(groups[1].position)
    lamps.rotation.copy(groups[1].rotation)
    const hue = u.lampHue?.() || '#ffffff'
    if (eye) for (const lamp of lamps.children) lamp.material.color.set(hue), lamp.material.opacity = eye[lamp.userData.pixel] ? 0.35 + 0.65 * eye[lamp.userData.pixel] : 0
  }
  // r8 is the rear cover of the clip, the only shell part this change moves.
  const cover = groups[5].children[1], coverHome = cover.matrix.clone()
  function placePower() {
    const plan = u.power ? u.power.view : savedPower()
    const inside = !!u.power || !u.isolated && groups[8].children[0].visible
    for (const [key, pack] of Object.entries(packs)) {
      const host = groups[pack.userData.host]
      pack.visible = key === plan && inside
      pack.position.copy(host.position)
      pack.rotation.copy(host.rotation)
      pack.userData.wire.visible = !!u.power
      if (key === 'head') pack.userData.wire.material.color.set(u.power?.flaw ? 0xdf5336 : 0x2f7fd6)
    }
    const shift = plan ? engine.powerPlans[plan].cover : 0
    cover.matrix.copy(coverHome).premultiply(new T.Matrix4().makeTranslation(0, 0.966 * shift, -0.259 * shift))
  }
  const canvas = renderer.domElement
  host.append(canvas)
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minZoom = 0.45
  controls.maxZoom = 10
  const layer = host.parentElement
  const floor = host.querySelector('.cadFloor')
  const overlay = layer.querySelector('.cadMeasure')
  const slice = new T.Plane(new T.Vector3(0,0,-1), 0)
  const project = point => {
    const v = point.clone().project(camera)
    return [(1+v.x)*host.clientWidth/2, (1-v.y)*host.clientHeight/2]
  }
  // Orthographic floor follows the model's coordinate system, including orbit and zoom.
  function drawFloor() {
    if (u.region || review || u.isolated) { floor.innerHTML = ''; return }
    const pt = (x,z) => project(new T.Vector3(x,-9.95,z))
    const [x,y] = pt(0,0), a = pt(.6,0), b = pt(0,.6)
    const matrix = [a[0]-x,a[1]-y,b[0]-x,b[1]-y,x,y]
    if (Math.abs(matrix[0]*matrix[3]-matrix[1]*matrix[2]) < 22) { floor.innerHTML=''; return }
    if (floor.firstChild) {
      floor.firstChild.setAttribute('transform', 'matrix('+matrix.join(' ')+')')
      return
    }
    let lines = ''
    for (let j=-125;j<=125;j++)
      lines += 'M'+j+' -125V125M-125 '+j+'H125'
    floor.innerHTML = `<g transform="matrix(${matrix.join(' ')})" fill="none" vector-effect="non-scaling-stroke">
      <path d="${lines}" stroke="currentColor" stroke-width=".7" vector-effect="non-scaling-stroke"/>
      <path d="M-125 0H125M0 -125V125" stroke="#cb9176" stroke-width=".95" vector-effect="non-scaling-stroke"/></g>`
  }
  // Follows the camera. Each end turns to the matching standard view.
  function drawAxis() {
    const svg = layer.querySelector('.cadAxis')
    if (!svg) return
    const turn = groups[5].getWorldQuaternion(new T.Quaternion()).premultiply(camera.quaternion.clone().invert())
    const ends = [['X', 1, 0, 0, '#e5484d', 2], ['Y', 0, 1, 0, '#2f9e5b', 1], ['Z', 0, 0, 1, '#3478e5', 3]]
      .map(([name, x, y, z, hue, view]) => ({ name, hue, view, at: new T.Vector3(x, y, z).applyQuaternion(turn) }))
      .sort((a, b) => a.at.z - b.at.z)
    svg.innerHTML = ends.map(({ name, hue, view, at }) => {
      const x = (at.x * 33).toFixed(1), y = (-at.y * 33).toFixed(1)
      return `<path d="M0 0L${x} ${y}" stroke="${hue}" stroke-width="2.6" stroke-linecap="round"/><g data-c="lab-view:${view}"><title>${['', '正视', '右视', '俯视'][view]}</title><circle cx="${x}" cy="${y}" r="9.5" fill="${hue}"/><text x="${x}" y="${y}">${name}</text></g>`
    }).join('')
  }
  const point = p => '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="4" fill="#388ae8" stroke="white" stroke-width="1.6"/>'
  function annotate() {
    let svg = ''
    const pts = u.points.map(project)
    if (pts.length===2 || review?.aperture) {
      const lens = review?.aperture
      const pos = lens ? project(groups[1].localToWorld(new T.Vector3(.62,-.013,2.666))) : pts[0]
      const [x,y] = pos
      const label = lens ? 'Ø '+(6.6+(edits().bore||0)).toFixed(2)+' mm' :
        (u.points[0].distanceTo(u.points[1])*10).toFixed(2)+' mm'
      const tx = T.MathUtils.clamp(lens ? x+154 : (x+pts[1][0])/2,60,host.clientWidth-60)
      const ty = T.MathUtils.clamp(lens ? y-66 : (y+pts[1][1])/2-27,22,host.clientHeight-25)
      svg = `<path d="M${pos} L${lens ? [tx-68,ty]+'H'+tx : pts[1]}" fill="none" stroke="#66afff" stroke-width="1.8"/>
        <rect x="${tx-53}" y="${ty-17}" width="106" height="34" rx="8" fill="var(--paper)" stroke="var(--rule)"/>
        <text x="${tx}" y="${ty+5}" text-anchor="middle" font-size="14" font-weight="600" fill="var(--high)">${label}</text>`
      if (lens) svg += point(pos)
    }
    const tag = layer.querySelector('.pwTag')
    if (tag && u.power) {
      const at = project(packs[u.power.view || u.power.plan].userData.cell.getWorldPosition(new T.Vector3()))
      const open = tag.classList.contains('open')
      const x = T.MathUtils.clamp(at[0] + 190, 175, host.clientWidth - 175)
      const y = T.MathUtils.clamp(at[1] - (open ? 60 : 40), 80, host.clientHeight - (open ? 280 : 130))
      tag.style.transform = `translate(${x}px,${y}px)`
      svg += `<path d="M${at} L${x - (open ? 161 : 60)} ${y + (open ? 26 : 0)}" fill="none" stroke="var(--em)" stroke-width="1.6"/>` + point(at)
    }
    overlay.innerHTML = svg + pts.map(point).join('')
  }
  function draw() {
    camera.updateMatrixWorld()
    outline.uniforms.screen.value.set(host.clientWidth, host.clientHeight)
    renderer.render(scene, camera)
    drawFloor()
    drawAxis()
    annotate()
    if (u.region) drawMark(project)
  }
  // The CAD camera is orthographic. Move its orbit pivot as well as zoom,
  // keeping the original edit and the proposal in exactly the same frame.
  let flight = 0,
    mounted = false,
    review = u.review
  const orientation = () => camera.position.clone().sub(controls.target).normalize()
  function pose() {
    return {
      target: controls.target.clone(),
      rotation: camera.quaternion.clone(),
      zoom: camera.zoom,
      ox: (camera.left + camera.right) / 2,
      oy: (camera.top + camera.bottom) / 2,
      radius: (camera.top - camera.bottom) / 2,
    }
  }
  function glide(from) {
    const to = pose()
    const start = performance.now(),
      duration = review ? 720 : 490
    controls.enabled = false
    function moveCamera(now) {
      const t = T.MathUtils.clamp((now - start) / duration, 0, 1)
      const f = t * t * (3 - 2 * t)
      // Interpolate magnification logarithmically, then compensate the pan
      // so the selected point travels smoothly even for a very small hole.
      const radius = T.MathUtils.lerp(from.radius, to.radius, f)
      const a = from.zoom / from.radius,
        b = to.zoom / to.radius
      const mag = a * Math.pow(b / a, f)
      const pan = Math.abs(b - a) < 1e-6 ? f : (1 - a / mag) / (1 - a / b)
      const x = T.MathUtils.lerp(from.ox, to.ox, pan),
        y = T.MathUtils.lerp(from.oy, to.oy, pan)
      const span = (radius * host.clientWidth) / Math.max(1, host.clientHeight)
      controls.target.lerpVectors(from.target, to.target, pan)
      camera.quaternion.slerpQuaternions(from.rotation, to.rotation, f)
      camera.position.set(0, 0, 160).applyQuaternion(camera.quaternion).add(controls.target)
      Object.assign(camera, {
        zoom: mag * radius,
        left: x - span,
        right: x + span,
        top: y + radius,
        bottom: y - radius,
      })
      camera.updateProjectionMatrix()
      if (t === 1) {
        flight = 0
        controls.enabled = !(u.drawing || u.region)
        controls.update()
      } else flight = requestAnimationFrame(moveCamera)
      draw()
    }
    moveCamera(start)
  }
  function placeParts(change) {
    groups.forEach((g, i) => {
      g.rotation.x = [1,2,3,7,9,14].includes(i) ? T.MathUtils.degToRad(u.tilt + (u.act?.tilt || 0) + (u.nod || 0)) : 0
      g.position.fromArray(move[i]).multiplyScalar(u.isolated ? 0 : u.explode * 0.01)
      if (g.rotation.x) {
        const hinge = new T.Vector3(.24, 2.4261, 1.6628) // the pitch servo's shaft
        g.position.add(hinge.clone().sub(hinge.applyQuaternion(g.quaternion)))
      }
      if (change[i]) g.position.addScaledVector(new T.Vector3(...change[i]), 0.1)
      // A rehearsal turns the head about the neck, on top of the pitch.
      const turn = [1,2,3,4,6,7,9,11,14].includes(i) && u.act?.yaw
      g.rotation.order = 'ZXY'
      g.rotation.z = turn ? T.MathUtils.degToRad(u.act.yaw) : 0
      if (turn) {
        const neck = new T.Vector3(.24, 2.45, 0)
        g.position.sub(neck).applyAxisAngle(new T.Vector3(0, 0, 1), g.rotation.z).add(neck)
      }
    })
    placePower()
    glow()
    root.updateMatrixWorld(true)
  }
  // Results painted on the model. Tone comes from the shape, hue from the value.
  const heatMat = new T.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })
  const stops = [[.78, .82, .8], [.98, .85, .42], [1, .55, .2], [.93, .2, .14]].map(c => new T.Color(...c))
  let heated = ''
  function heat() {
    const h = u.heat
    if (heated === (h?.key || '')) return
    heated = h?.key || ''
    const c = new T.Color()
    for (const g of groups) for (const m of g.children) {
      const geo = m.geometry
      if (geo.userData.tones) geo.setAttribute('color', geo.userData.tones)
      const values = h?.paint?.[m.userData.occurrence], flat = h?.flat?.[m.userData.occurrence]
      m.userData.hot = !!values || flat != null
      if (!m.userData.hot) continue
      const tones = geo.userData.tones ||= geo.attributes.color, out = new Float32Array(tones.count * 3)
      for (let i = 0; i < tones.count; i++) {
        const v = flat ?? h.ramp(values[i]), at = Math.min(2.999, v * 3), k = Math.floor(at)
        c.lerpColors(stops[k], stops[k + 1], at - k).multiplyScalar(Math.min(1, tones.getX(i) * 1.1)).toArray(out, i * 3)
      }
      geo.setAttribute('color', new T.BufferAttribute(out, 3))
    }
  }
  let footprint
  function fit(animate = false) {
    const from = animate && !matchMedia('(prefers-reduced-motion: reduce)').matches ? pose() : null
    if (flight) {
      cancelAnimationFrame(flight)
      flight = 0
      controls.enabled = !(u.drawing || u.region)
    }
    const view = review?.camera || (u.power ? u.power.camera || { p: [-0.62, 0.36, -1], z: 1 } : u.camera)
    const w = Math.max(1, host.clientWidth),
      h = Math.max(1, host.clientHeight)
    const change = edits()
    placeParts({})
    const bounds = new T.Box3()
    for (const g of groups)
      if (g.visible) for (const m of g.children) if (m.visible) bounds.union(new T.Box3().setFromObject(m))
    if (bounds.isEmpty()) return
    slice.constant = T.MathUtils.lerp(bounds.max.z,bounds.min.z,u.depth/100)
    const center = bounds.getCenter(new T.Vector3())
    const direction = new T.Vector3()
      .fromArray(view?.p || [[.58,.35,1], [0,0,1], [1,0,0], [0,1,.00001]][u.view])
      .normalize()
    camera.position.copy(center).addScaledVector(direction, 160)
    camera.zoom = view?.z || 1
    controls.target.copy(center)
    camera.lookAt(center)
    camera.updateMatrixWorld(true)
    const localBounds = new T.Box3(),
      mat = new T.Matrix4()
    for (const group of groups)
      if (group.visible)
        for (const part of group.children) {
          if (!part.visible) continue
          mat.multiplyMatrices(camera.matrixWorldInverse, part.matrixWorld)
          localBounds.union(part.geometry.boundingBox.clone().applyMatrix4(mat))
        }
    const size = localBounds.getSize(new T.Vector3()),
      offset = localBounds.getCenter(new T.Vector3())
    const saved = u.region || footprint
    const tw = saved?.tw ?? size.x,
      th = saved?.th ?? size.y
    const r = Math.max(th, (tw * h) / w) * (h < 470 ? 0.78 : 0.68)
    if (saved) {
      offset.x = saved.ox
      offset.y = saved.oy
    }
    footprint = { tw, th, ox: offset.x, oy: offset.y }
    if (u.region) {
      const region = u.region
      controls.target.copy(region.center)
      camera.position.copy(region.center).addScaledVector(direction,160)
      camera.zoom = Math.min(controls.maxZoom,Math.max(u.camera?.z||1, 2*r*Math.min(.265, w/h*.55)/region.span))
      offset.x = 0
      offset.y = -r * (h < 440 ? .4 : .21) / camera.zoom
    }
    if (review) {
      const { id, xyz, span, base } = review.focus
      // The lens opening itself has no surface for a ray to hit. Use the
      // centre of its front rim instead of a sample of the surrounding lip.
      const pivot = review.aperture
        ? new T.Vector3(0.2929, -0.0127, 2.666)
        : new T.Vector3(...xyz).multiplyScalar(0.1)
      const before = new T.Vector3(...base),
        after = new T.Vector3(...(review.edits[id] || base))
      const extent = review.aperture ? 5.8 : Math.max(3, span * 1.65 + before.distanceTo(after) * 0.1)
      pivot.addScaledVector(before.lerp(after, 0.5), 0.1)
      groups[id].localToWorld(pivot)
      controls.target.copy(pivot)
      camera.position.copy(pivot).addScaledVector(direction, 160)
      camera.zoom =
        review.camera?.z ??
        T.MathUtils.clamp((2 * r * Math.min(1, w / h)) / extent, u.camera?.z || 1, controls.maxZoom)
      offset.x = offset.y = 0
    }
    Object.assign(camera, {
      left: offset.x - (r * w) / h,
      right: offset.x + (r * w) / h,
      top: offset.y + r,
      bottom: offset.y - r,
    })
    // Frame against the unmodified assembly so that moving an isolated
    // component does not move the camera along with it.
    camera.updateProjectionMatrix()
    placeParts(change)
    if (from) return glide(from)
    controls.update()
    draw()
  }
  const ray = new T.Raycaster()
  function hit(x, y) {
    ray.setFromCamera(
      new T.Vector2((x / canvas.clientWidth) * 2 - 1, 1 - (y / canvas.clientHeight) * 2),
      camera,
    )
    return ray.intersectObjects(
      groups
        .filter((g) => g.visible)
        .flatMap((g) => g.children)
        .filter((m) => m.visible),
      false,
    ).find(h=>!u.section || slice.distanceToPoint(h.point)>=0)
  }
  const drawMark = cadLasso(layer, u, canvas, hit, draw, (r) => {
    // Keep the freehand stroke on a camera-aligned plane through the orbit target.
    const depth = controls.target.clone().project(camera).z
    const toWorld = ([x,y]) => new T.Vector3(2*x/r.w-1,1-2*y/r.h,depth).unproject(camera)
    mark({ ...r, ...footprint, world:r.stroke.map(toWorld), center:toWorld([r.x,(r.y+r.y2)/2]),
      span: (r.diameter * (camera.top - camera.bottom)) / camera.zoom / r.h })
  })
  let region = u.region,
    powered = !!u.power
  let bore = 0,
    before = u.before
  function refresh() {
    const change = edits()
    const next = change.bore || 0
    if (bore !== next) {
      bore = next
      aperture(groups[1].children[0], bore)
    }
    if (review && u.review === review && u.before !== before) {
      before = u.before
      placeParts(change)
      draw()
      return
    }
    const animate = mounted && (!!u.review !== !!review || region !== u.region || powered !== !!u.power)
    powered = !!u.power
    region = u.region
    const returning = review && !u.review ? review.overview : null
    review = u.review
    before = u.before
    mounted = true
    controls.enabled = !(u.drawing || u.region)
    if (!u.region && !u.drawing) footprint = returning

    heat()
    ghost.opacity = !u.power && u.heat?.fade || .2
    renderer.clippingPlanes = u.section ? [slice] : []
    const range = layer.querySelector('#elSpread')
    if (range) range.disabled = !!u.isolated || !controls.enabled
    for (const g of groups) {
      for (const m of g.children) {
        const { occurrence, base } = m.userData
        // A battery review looks through the shell at every fitted component.
        const body = m.userData.id
        const h = !u.power && u.heat, dim = h && h.ghost.includes(occurrence)
        m.visible = u.power ? ![12, 13].includes(body) : h ? dim || h.show.includes(occurrence) : !u.muted.has(occurrence)
        const seen = u.power && body < 6 || dim
        // The silhouette shell has no clipping shader. Hide it in a section
        // so the back of the cutaway cannot obscure the interior.
        for (const edge of m.children) edge.visible = !u.noEdges && !((u.section || seen) && edge.isMesh) && !(dim && u.heat.fade)
        m.material = seen ? ghost : h && m.userData.hot ? heatMat :
          controls.enabled && !u.isolated && !u.review && u.selected.has(occurrence) ? selected : base
      }
      g.visible = g.children.some((m) => m.visible)
    }
    fit(animate)
    const dims = layer.querySelector('#cadDims')
    if (dims && !dims.textContent) {
      const box = new T.Box3()
      for (const g of groups) for (const m of g.children)
        if (u.branch ? u.selected.has(m.userData.occurrence) : m.visible)
          box.expandByObject(m, true)
      dims.textContent = box.getSize(new T.Vector3()).toArray().map(n=>(n*10).toFixed(2)).join(' × ')+' mm'
    }
    if (!u.region) drawMark(project)
  }
  const resize = new ResizeObserver(() => {
    if (!host.clientWidth || !host.clientHeight) return
    renderer.setSize(host.clientWidth, host.clientHeight)
    if (!u.region) footprint = null
    fit()
  })
  resize.observe(host)
  renderer.setSize(host.clientWidth, host.clientHeight)
  refresh()
  controls.addEventListener('change', () => {
    if (flight || u.region) { draw(); return }
    const current = { p: orientation().toArray(), z: camera.zoom }
    if (review) review.camera = current
    else if (u.power) u.power.camera = current
    else u.camera = current
    draw()
  })
  let start
  canvas.onpointerdown = (e) => (start = [e.clientX, e.clientY])
  canvas.onpointerup = (e) => {
    if (flight || !start || Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 4) return
    const picked = hit(e.offsetX, e.offsetY)
    if (u.measure) {
      if (!picked) return engine.notify('请点击可见零件的表面')
      if (u.points.length === 2) u.points = []
      u.points.push(picked.point.clone())
      draw()
    } else select(picked?.object.userData.occurrence)
  }
  const dispose = () => {
    cancelAnimationFrame(flight)
    resize.disconnect()
    controls.dispose()
    ghost.dispose()
    heatMat.dispose()
    lampGeo.dispose()
    for (const lamp of lamps.children) lamp.material.dispose()
    for (const pack of Object.values(packs)) pack.traverse((m) => { m.geometry?.dispose(); m.material?.dispose() })
    destroy()
    renderer.dispose()
  }
  dispose.partFocus = (id) => {
    const box = new T.Box3().setFromObject(groups[id],true)
    const local = groups[id].worldToLocal(box.getCenter(new T.Vector3()))
    return { id, span:box.getSize(new T.Vector3()).length()*.52, xyz:local.multiplyScalar(10).toArray(), base:edits()[id]||[0,0,0] }
  }
  dispose.refresh = refresh
  // A small picture of what is in the middle of the canvas, once the camera is still.
  dispose.picture = () => {
    if (flight || !canvas.width || !canvas.height) return ''
    const out = document.createElement('canvas')
    out.width = 252
    out.height = 198
    const ctx = out.getContext('2d'), high = Math.min(canvas.height, canvas.width * 198 / 252), wide = high * 252 / 198
    ctx.fillStyle = getComputedStyle(host).getPropertyValue('--rail')
    ctx.fillRect(0, 0, 252, 198)
    draw()
    ctx.drawImage(canvas, (canvas.width - wide) / 2, (canvas.height - high) / 2, wide, high, 0, 0, 252, 198)
    return out.toDataURL('image/webp', 0.86)
  }
  // One frame of a rehearsal. The camera and the framing stay where they are.
  dispose.act = () => { placeParts(edits()); draw() }
  return dispose
}
