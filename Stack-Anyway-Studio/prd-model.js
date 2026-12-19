// Appearance study in presentation units. These are NOT manufacturing dimensions.
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

window.designModel = (host, style, imported, report, pose) => {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-3, 3, 3, -3, 0.01, 60)
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  renderer.toneMapping = T.NeutralToneMapping
  renderer.toneMappingExposure = 0.94
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  const room = new RoomEnvironment(),
    gen = new T.PMREMGenerator(renderer),
    map = gen.fromScene(room, 0.04)
  scene.environment = map.texture
  scene.environmentIntensity = 0.49
  gen.dispose()
  room.dispose()
  const key = new T.DirectionalLight(0xfffaf4, 1.48),
    rim = new T.DirectionalLight(0xeeeaff, 1.82)
  key.position.set(-3, 6, 4)
  rim.position.set(4, 2, -6)
  const pivot = new T.Group(),
    product = new T.Group(),
    head = new T.Group()
  pivot.add(product)
  scene.add(pivot, key, rim, new T.HemisphereLight(0xf9faff, 0xc6c9ef, 0.81))
  camera.position.z = 10
  const paint = (color, roughness = 0.44, metalness = 0.04) =>
    new T.MeshStandardMaterial({ color, roughness, metalness })
  const shell = paint(style.tint, 0.33),
    trim = paint(style.baseTint || style.tint, 0.52),
    foot = paint(style.baseTint || style.tint, 0.33),
    ebony = paint(0x171922),
    glass = paint(0x11131b, 0.21, 0.23),
    steel = paint(0x48515b, 0.3, 0.87)
  const ink = new T.MeshBasicMaterial({ color: style.light })
  const parts = [],
    eyes = []
  const piece = (group, id, geo, mat, x, y, z) => {
    const m = new T.Mesh(geo, mat)
    m.name = id
    m.position.set(x, y, z)
    group.add(m)
    parts.push(m)
    return m
  }
  const box = (g, id, w, h, d, r, m, x, y, z) =>
    piece(g, id, new RoundedBoxGeometry(w, h, d, 6, r), m, x, y, z)
  const disc = (g, id, r, h, m, x, y, z) => piece(g, id, new T.CylinderGeometry(r, r, h, 64), m, x, y, z)
  const marks = {}
  const pin = (g, id, ...xyz) => {
    const o = new T.Object3D()
    o.position.set(...xyz)
    g.add(o)
    marks[id] = o
  }
  if (imported) {
    const g = imported.container
    const bounds = new T.Box3().setFromObject(g),
      v = bounds.getSize(new T.Vector3())
    g.scale.multiplyScalar(4.3 / Math.max(v.x, v.y, v.z))
    product.add(g)
  } else {
    product.add(head)
    head.position.y = 0.97
    head.rotation.z = -0.06
    head.scale.set(...(style.formScale || [1, 1, 1]))
    head.position.y = 1.11 * head.scale.y - 0.14
    box(head, 'shell', 4.24, 2.22, 1.61, style.round, shell, 0, 0, 0)
    box(head, 'shell', 4.132, 2.112, 0.44, Math.min(0.217, style.round * 0.8), ebony, 0, 0, 0.6)
    box(head, 'shell', 4.088, 2.068, 0.415, Math.min(0.203, style.round * 0.74), glass, 0, 0, 0.62)
    for (const [r, z, mat] of [
      [0.245, 0.835, steel],
      [0.216, 0.848, ebony],
      [0.16, 0.865, paint(0x090b10, 0.08, 0.45)],
      [0.103, 0.874, paint(0x1c2c44, 0.08, 0.56)],
      [0.064, 0.886, paint(0x08091a, 0.11)],
    ]) {
      disc(head, 'lens', r * (style.lensSize || 1), 0.026, mat, 0, 0.627, z).rotation.x = Math.PI / 2
    }
    disc(head, 'lens', 0.025, 0.012, paint(0x8aa3c5), -0.047, 0.68, 0.903).rotation.x = Math.PI / 2
    for (const s of [-1, 1]) {
      const pair = new T.Group()
      head.add(pair)
      pair.position.set(s * style.gap, -0.19, 0.84)
      pair.scale.setScalar(style.eyeSize || 1)
      eyes.push(pair)
      const path = new T.CatmullRomCurve3(
        [
          [-0.46, -0.13],
          [-0.39, 0.15],
          [-0.22, 0.34],
          [0, 0.404],
          [0.22, 0.34],
          [0.39, 0.15],
          [0.46, -0.13],
        ].map(([x, y]) => new T.Vector3(x, y, 0)),
      )
      piece(pair, 'eyes', new T.TubeGeometry(path, 40, 0.035, 10, false), ink, 0, 0, 0)
      for (const t of [0, 1])
        piece(pair, 'eyes', new T.SphereGeometry(0.035, 12, 10), ink, ...path.getPoint(t).toArray())
      const cheek = piece(pair, 'eyes', new T.TorusGeometry(0.088, 0.018, 10, 28), ink, s * 0.59, -0.24, 0)
      cheek.scale.y = 0.46
    }
    disc(product, 'clip', 0.49, 0.37, trim, 0, -0.23, -0.15)
    disc(product, 'clip', 0.64, 0.22, foot, 0, -0.47, -0.15)
    disc(product, 'clip', 0.65, 0.035, ebony, 0, -0.585, -0.15)
    disc(product, 'clip', 0.69, 0.14, foot, 0, -0.65, -0.15)
    box(product, 'clip', 2.22, 0.27, 1.86, 0.115, foot, 0, -0.83, 0.015)
    box(product, 'clip', 2.22, 0.39, 0.18, 0.08, foot, 0, -0.958, 0.859)
    box(product, 'clip', 2.04, 0.065, 1.36, 0.03, ebony, 0, -0.987, 0.058)
    box(product, 'clip', 2.14, 1.52, 0.56, 0.18, trim, 0, -1.42, -0.74).rotation.x = -0.32
    box(product, 'clip', 2.12, 0.27, 0.83, 0.115, foot, 0, -2.045, -0.345)
    box(product, 'clip', 1.93, 0.065, 0.43, 0.032, ebony, 0, -1.89, -0.23)
    for (const s of [-1, 1])
      disc(product, 'clip', 0.17, 0.055, trim, s * 1.058, -0.976, -0.687).rotation.z = Math.PI / 2
    pin(head, 'shell', -2.073, 0.62, 0.56)
    pin(head, 'eyes', -style.gap, -0.1, 0.88)
    pin(head, 'lens', 0.03, 0.65, 0.91)
    pin(product, 'clip', 0.91, -1.03, 0.87)
  }
  let stopMaking = null
  function construct(stage) {
    const cloud = [],
      edges = [],
      geos = []
    product.updateMatrixWorld(true)
    const bare = new T.MeshStandardMaterial({
      color: 0xc2c3c9,
      roughness: 0.7,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    })
    const rayMat = new T.LineBasicMaterial({ color: 0xc171db, transparent: true, opacity: 0.77 })
    const ptsMat = new T.PointsMaterial({ color: 0xc67ee3, size: 0.014, transparent: true })
    const original = new Map()
    for (const p of parts) {
      original.set(p, p.material)
      if (p.name === 'eyes') continue
      const edge = new T.EdgesGeometry(p.geometry, 8)
      const line = new T.LineSegments(edge, rayMat)
      const sampler = new MeshSurfaceSampler(p).build()
      const size = p.name === 'shell' ? 4300 : p.name === 'lens' ? 180 : 720
      const array = new Float32Array(size * 3),
        pos = new T.Vector3()
      for (let i = 0; i < size; i++) {
        sampler.sample(pos)
        pos.toArray(array, i * 3)
      }
      const sample = new T.BufferGeometry()
      sample.setAttribute('position', new T.BufferAttribute(array, 3))
      geos.push(sample)
      const pt = new T.Points(sample, ptsMat)
      p.add(line, pt)
      cloud.push(pt)
      edges.push(line)
      geos.push(edge)
      p.material = bare
    }
    const start = performance.now()
    let raf,
      done = false
    const dest = yaw
    const finish = (emit = true) => {
      if (done) return
      done = true
      cancelAnimationFrame(raf)
      parts.forEach((p) => {
        p.material = original.get(p)
        p.visible = true
      })
      for (const e of [...cloud, ...edges]) e.removeFromParent()
      geos.forEach((g) => g.dispose())
      ptsMat.dispose()
      rayMat.dispose()
      bare.dispose()
      yaw = dest
      smile = true
      eyes.forEach((e) => e.scale.setScalar(style.eyeSize || 1))
      stopMaking = null
      if (emit) {
        draw()
        stage(1, 4)
      }
    }
    stopMaking = finish
    function tick(now) {
      const t = Math.max(0, (now - start) / 4900)
      if (t >= 1) {
        finish()
        return
      }
      yaw = dest - 0.47 * (1 - t) ** 3
      const step = t < 0.24 ? 0 : t < 0.46 ? 1 : t < 0.7 ? 2 : t < 0.87 ? 3 : 4
      ptsMat.opacity = Math.max(0, Math.min(1, t * 9, (0.49 - t) * 8))
      rayMat.opacity = Math.max(0, Math.min(0.8, (t - 0.18) * 9, (0.59 - t) * 6))
      bare.visible = t >= 0.44
      bare.transparent = t < 0.62
      bare.opacity = Math.min(1, (t - 0.44) * 6)
      for (const p of parts) {
        if (t > 0.7 && p.name !== 'eyes') p.material = original.get(p)
        if (p.name === 'eyes') {
          p.visible = t > 0.87
          if (p.visible) p.material = original.get(p)
        }
      }
      if (t > 0.87) eyes.forEach((e) => (e.scale.y = (style.eyeSize || 1) * Math.min(1, (t - 0.87) * 12)))
      draw()
      stage(t, step)
      raf = requestAnimationFrame(tick)
    }
    tick(start)
  }
  let yaw = -0.52,
    tilt = 0.19,
    zoom = 1,
    start,
    smile = true
  if (pose) [yaw, tilt, zoom] = pose
  const cv = renderer.domElement
  host.append(cv)
  const draw = () => {
    pivot.rotation.set(tilt, yaw, 0, 'YXZ')
    camera.zoom = zoom
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    const points = {}
    for (const [id, node] of Object.entries(marks)) {
      const v = node.getWorldPosition(new T.Vector3()).project(camera)
      points[id] = [(v.x + 1) / 2, (1 - v.y) / 2]
    }
    report(points, Math.abs(yaw) < 0.96 && Math.abs(tilt) < 0.76 && zoom < 1.36)
  }
  const resize = () => {
    const w = host.clientWidth,
      h = host.clientHeight
    if (!w || !h) return
    const r = host.classList.contains('rvTurn')
      ? Math.max(2.86, (2.96 * h) / w)
      : Math.max(3.26, (4.45 * h) / w, (2.34 * h) / Math.max(100, h - 110))
    const lift = 0.078 * r
    Object.assign(camera, { left: (-r * w) / h, right: (r * w) / h, top: r - lift, bottom: -r - lift })
    renderer.setSize(w, h, false)
    draw()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  resize()
  const ray = new T.Raycaster()
  const hit = (x, y) => {
    const b = cv.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2(((x - b.left) / b.width) * 2 - 1, 1 - ((y - b.top) / b.height) * 2),
      camera,
    )
    const top = ray.intersectObjects(parts, false)[0]
    if (top?.object.name === 'shell') {
      const p = head.worldToLocal(top.point.clone())
      if (p.z > 0.8 && Math.abs(Math.abs(p.x) - style.gap) < 0.51 && Math.abs(p.y + 0.11) < 0.4) return 'eyes'
    }
    return top?.object.name
  }
  cv.onpointerdown = (e) => {
    start = [e.clientX, e.clientY, yaw, tilt]
    cv.setPointerCapture(e.pointerId)
  }
  cv.onpointermove = (e) => {
    if (!start) return
    const dx = e.clientX - start[0],
      dy = e.clientY - start[1]
    if (Math.hypot(dx, dy) < 4) return
    yaw = start[2] + dx * 0.011
    tilt = T.MathUtils.clamp(start[3] + dy * 0.011, -1.52, 1.52)
    draw()
  }
  cv.onpointercancel = () => (start = null)
  cv.onpointerup = (e) => {
    if (start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 4) {
      host.dispatchEvent(new CustomEvent('pickpart', { detail: hit(e.clientX, e.clientY) || 'shell' }))
    }
    start = null
  }
  return {
    orient(index) {
      yaw = [0, Math.PI / 2, Math.PI][index]
      tilt = 0
      zoom = 1
      draw()
    },
    projections(canvases) {
      const original = [yaw, tilt, zoom]
      for (const [index, canvas] of canvases.entries()) {
        yaw = [0, Math.PI / 2, Math.PI][index]
        tilt = 0
        zoom = 1
        draw()
        const g = canvas.getContext('2d')
        const f = Math.min(canvas.width / cv.width, canvas.height / cv.height)
        g.clearRect(0, 0, canvas.width, canvas.height)
        g.drawImage(
          cv,
          (canvas.width - cv.width * f) / 2,
          (canvas.height - cv.height * f) / 2,
          cv.width * f,
          cv.height * f,
        )
      }
      ;[yaw, tilt, zoom] = original
      draw()
    },
    construct,
    finish: () => stopMaking?.(),
    hit,
    pose: () => [yaw, tilt, zoom],
    reset() {
      yaw = -0.52
      tilt = 0.19
      zoom = 1
      draw()
    },
    scale(d) {
      zoom = T.MathUtils.clamp(zoom + d, 0.6, 2.2)
      draw()
    },
    feedback(on) {
      smile = on
      eyes.forEach((e) => e.scale.set(on ? 1 : 0.18, on ? 1 : 0.72, 1).multiplyScalar(style.eyeSize || 1))
      draw()
    },
    async exportFile() {
      const copy = product.clone()
      copy.scale.setScalar(0.025)
      if (!smile)
        for (const child of copy.children[0].children)
          if (child.isGroup) child.scale.setScalar(style.eyeSize || 1)
      const data = await new GLTFExporter().parseAsync(copy, { binary: true })
      return new File([data], 'RoboCam-preview.glb', { type: 'model/gltf-binary' })
    },
    close() {
      stopMaking?.(false)
      observer.disconnect()
      if (imported) imported.cleanup()
      for (const m of parts) {
        m.geometry.dispose()
        m.material.dispose()
      }
      map.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      cv.remove()
    },
  }
}
