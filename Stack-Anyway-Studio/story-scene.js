import { engine } from './src/bridge.js'
import { printPass } from './illustration.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { assembleCamera } from './prd-model.js'

// Coordinates are in presentation units, Y up, seated user facing -Z.
window.storyScene = (host, style) => {
  const V = (...v) => new T.Vector3(...v),
    world = new T.Scene(),
    camera = new T.OrthographicCamera(-5, 5, 3, -3, 0.01, 50)
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: false, preserveDrawingBuffer: true })
  const canvas = renderer.domElement
  host.prepend(canvas)
  canvas.setAttribute('aria-label', 'RoboCam 任务提醒的三维场景')
  const put = (g, o, x = 0, y = 0, z = 0) => {
    g.add(o)
    o.position.set(x, y, z)
    return o
  }
  const group = (g, ...pos) => put(g, new T.Group(), ...pos)
  const mats = new Map()
  const mat = (c) => {
    if (c.isMaterial) return c
    if (!mats.has(c)) mats.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.72 }))
    return mats.get(c)
  }
  const geo = (g, shape, c, ...p) => put(g, new T.Mesh(shape, mat(c)), ...p)
  const ball = (g, c, x, y, z, a, b = a, d = a) => {
    const m = geo(g, new T.SphereGeometry(1, 26, 18), c, x, y, z)
    m.scale.set(a, b, d)
    return m
  }
  const box = (g, c, x, y, z, w, h, d, r = 0) =>
    geo(g, r ? new RoundedBoxGeometry(w, h, d, 3, r) : new T.BoxGeometry(w, h, d), c, x, y, z)
  const cyl = (g, c, x, y, z, r, h, r2 = r) => geo(g, new T.CylinderGeometry(r, r2, h, 40), c, x, y, z)
  const dark = 0x2b2a3b,
    light = 0xe9e8f3,
    silver = 0x9999af,
    lavender = 0xb1a3d6,
    skin = 0xead5c7
  const tex = (w, h) => {
    const el = document.createElement('canvas')
    el.width = w
    el.height = h
    const t = new T.CanvasTexture(el)
    t.colorSpace = T.SRGBColorSpace
    return t
  }
  const desk = group(world),
    monitor = group(world),
    human = group(world),
    device = group(world, 0, 2.738, -0.242)
  const targets = new Map([
    [desk, '桌面'],
    [monitor, '电脑屏幕'],
    [human, '人物'],
    [device, 'RoboCam'],
  ])
  const { eyes } = assembleCamera(style, null, device, group(device))
  device.scale.setScalar(0.195)
  const expressions = eyes.map((e) => {
    const ink = e.children[0].material
    const bar = box(e, ink, 0, 0.09, 0, 0.193, 0.655, 0.075, 0.074)
    return { bar, ink, size: e.scale.x, light: ink.color.clone() }
  })
  // Desk accessories, keyboard and screen.
  box(desk, 0xb4b4c5, 0, -0.114, 0.54, 6.88, 0.22, 3.46, 0.108)
  for (const x of [-2.81, 2.81]) {
    box(desk, silver, x, -1.31, 0.52, 0.22, 2.4, 2.35, 0.09)
    box(desk, dark, x, -2.52, 0.52, 0.27, 0.075, 2.52, 0.03)
  }

  box(monitor, silver, 0, 0.059, -0.12, 1.47, 0.11, 0.91, 0.055)
  box(monitor, silver, 0, 0.53, -0.32, 0.32, 0.97, 0.19, 0.075)
  box(monitor, dark, 0, 1.52, -0.234, 3.63, 2.04, 0.155, 0.074)
  const screen = tex(1280, 700),
    ctx = screen.image.getContext('2d')
  screen.anisotropy = 4
  geo(monitor, new T.PlaneGeometry(3.51, 1.92), new T.MeshBasicMaterial({ map: screen }), 0, 1.52, -0.152)
  const led = ball(monitor, new T.MeshBasicMaterial({ color: 0xdcaff5 }), 1.58, 0.532, -0.15, 0.012)

  const keyboard = group(desk, 0, 0.045, 1.44)
  const mouse = group(desk, 1.37, 0.085, 1.51)
  targets.set(mouse, '鼠标')
  targets.set(keyboard, '键盘')

  box(keyboard, 0x757789, 0, 0.009, 0, 2.06, 0.099, 0.68, 0.047)
  const caps = new T.InstancedMesh(new RoundedBoxGeometry(0.129, 0.065, 0.093, 2, 0.014), mat(light), 64)
  keyboard.add(caps)
  let i = 0
  for (let r = 0; r < 5; r++)
    for (let c = 0; c < 12; c++) {
      if (r === 4 && c >= 3 && c <= 8) continue
      caps.setMatrixAt(i++, new T.Matrix4().makeTranslation((c - 5.5) * 0.161, 0.084, (r - 2) * 0.127))
    }
  caps.count = i
  box(keyboard, lavender, 0, 0.085, 0.254, 0.94, 0.065, 0.1, 0.024)
  ball(mouse, light, 0, 0, 0, 0.187, 0.117, 0.279)
  ball(mouse, silver, 0, 0.092, -0.08, 0.019, 0.022, 0.064)
  const mug = group(desk, 2.75, 0.01, 1.53)

  cyl(mug, light, 0, 0.27, 0, 0.245, 0.53, 0.21)
  cyl(mug, 0x6c5045, 0, 0.536, 0, 0.215, 0.006)
  geo(mug, new T.TorusGeometry(0.155, 0.038, 10, 32), light, 0.234, 0.281, 0)
  const plant = group(desk, -2.68, 0.01, -0.36)

  cyl(plant, light, 0, 0.259, 0, 0.34, 0.52, 0.267)
  cyl(plant, dark, 0, 0.52, 0, 0.292, 0.012)
  for (let i = 0; i < 13; i++) {
    const stem = group(plant, 0, 0.49, 0)
    stem.rotation.y = 2.4 * i + 0.66
    const leaf = ball(
      stem,
      i % 3 === 0 ? 0x689792 : 0x90b5a7,
      0,
      0.2 + 0.035 * i,
      0.27 - 0.02 * i,
      0.11,
      0.29 + 0.012 * i,
      0.053,
    )
    leaf.rotation.x = 1.05 - i * 0.076
  }
  const book = group(desk, -2.33, 0.01, 1.15)
  book.rotation.y = -0.2

  box(book, 0x666389, 0, 0.072, 0, 0.967, 0.144, 1.24, 0.039)
  box(book, 0xe5e2d8, 0.025, 0.077, 0, 0.94, 0.083, 1.19, 0.025)
  box(book, 0xc8bee4, -0.11, 0.178, -0.08, 0.56, 0.048, 0.83, 0.02)
  box(book, dark, 0.31, 0.172, 0, 0.044, 0.05, 0.91, 0.018).rotation.y = 0.12
  // Chair, seated figure and glasses. Wrists have independent targets on the desk.
  box(human, dark, 0.13, -1.09, 2.99, 1.91, 0.31, 1.64, 0.15)
  box(human, 0x5c5a72, 0.13, -0.002, 3.68, 1.87, 1.89, 0.335, 0.16).rotation.x = 0.14
  cyl(human, dark, 0.13, -1.83, 2.99, 0.16, 1.24)
  for (const s of [-1, 1]) {
    ball(human, 0x4a485e, 0.13 + s * 0.38, -0.715, 2.33, 0.36, 0.32, 1.1)
    cyl(human, 0x4a485e, 0.13 + s * 0.38, -1.52, 1.42, 0.245, 1.51, 0.21)
    ball(human, light, 0.13 + s * 0.38, -2.34, 1.21, 0.26, 0.19, 0.49)
  }
  const torso = group(human, 0.13, 0, 2.91)
  ball(torso, lavender, 0, 0.012, 0, 0.758, 1.19, 0.465)
  cyl(torso, skin, 0, 1.03, 0, 0.256, 0.46)
  ball(torso, 0x9686c2, 0, 0.717, 0.267, 0.702, 0.404, 0.46)
  geo(torso, new T.TorusGeometry(0.468, 0.154, 14, 36), lavender, 0, 0.976, 0).rotation.x = 1.52
  const head = group(torso, 0, 1.68, -0.08)
  const hair = 0x383449
  ball(head, skin, 0, 0, 0, 0.645, 0.717, 0.624)
  ball(head, skin, 0, -0.096, -0.604, 0.093, 0.087, 0.079)
  ball(head, hair, 0, 0.237, 0.14, 0.693, 0.669, 0.628)
  ball(head, hair, 0, 0.464, -0.275, 0.665, 0.367, 0.44).rotation.z = 0.12
  for (const s of [-1, 1]) {
    ball(head, 0xfafafa, s * 0.622, -0.032, 0, 0.123, 0.166, 0.116)
    ball(head, dark, s * 0.74, -0.03, -0.006, 0.012, 0.056, 0.023)
    ball(head, hair, s * 0.545, 0.27, -0.246, 0.112, 0.349, 0.19)
    ball(head, dark, s * 0.232, 0.007, -0.604, 0.036, 0.065, 0.028)
    geo(head, new T.TorusGeometry(0.188, 0.018, 12, 36), dark, s * 0.232, 0, -0.635)
    box(head, dark, s * 0.54, 0.025, -0.332, 0.039, 0.046, 0.69, 0.012).rotation.y = s * 0.329
  }
  box(head, dark, 0, 0.011, -0.635, 0.128, 0.028, 0.026)
  ball(head, hair, -0.19, 0.59, -0.288, 0.476, 0.293, 0.412).rotation.z = -0.16
  ball(head, hair, 0.3, 0.46, -0.376, 0.354, 0.315, 0.309).rotation.z = 0.22
  ball(head, hair, -0.04, 0.66, -0.185, 0.399, 0.247, 0.381).rotation.z = 0.31
  // A curved lead and fine notebook ruling remain readable at a distance.
  const cable = new T.CatmullRomCurve3([
    V(-0.72, 0.051, 1.19),
    V(-0.84, 0.039, 0.84),
    V(-1.3, 0.035, 0.78),
    V(-1.58, 0.035, 0.48),
    V(-1.32, 0.033, 0.13),
    V(-1.01, 0.05, -0.07),
    V(-1.03, 0.61, -0.236),
  ])
  geo(desk, new T.TubeGeometry(cable, 64, 0.023, 8), dark)
  for (let i = 0; i < 4; i++) box(book, 0x4a485e, -0.12, 0.204, 0.04 + i * 0.061, 0.355, 0.004, 0.011)
  const up = V(0, 1, 0)
  function link(part, a, b) {
    part.position.lerpVectors(a, b, 0.5)
    const dir = b.clone().sub(a)
    part.scale.y = dir.length() + 0.1
    part.quaternion.setFromUnitVectors(up, dir.normalize())
  }
  const arms = [-1, 1].map((s) => {
    const upper = cyl(human, lavender, 0, 0, 0, 0.246, 1, 0.209),
      lower = cyl(human, lavender, 0, 0, 0, 0.212, 1, 0.153)
    const shoulder = ball(human, lavender, 0, 0, 0, 0.247),
      elbow = ball(human, lavender, 0, 0, 0, 0.217)
    for (const part of [upper, lower, shoulder, elbow]) part.userData.join = 'sleeve' + s
    const cuff = cyl(human, 0xdad6fb, 0, 0, 0, 0.163, 1, 0.168)
    const palm = group(human)
    ball(palm, skin, 0, 0, -0.07, 0.156, 0.084, 0.197)
    const fingers = []
    for (let k = 0; k < 4; k++)
      fingers.push(
        ball(palm, skin, 0.073 * k - 0.11, -0.025, -0.234, 0.038, 0.052, 0.119 - Math.abs(k - 1.6) * 0.018),
      )
    ball(palm, skin, -s * 0.143, -0.023, -0.109, 0.058, 0.065, 0.129)
    return (t, type, reach, click) => {
      shoulder.position.copy(torso.localToWorld(V(0.61 * s, 0.654, 0)))
      const b = shoulder.position.clone(),
        toMouse = s > 0 ? reach : 0
      const wave = type * Math.sin(9 * t + s)
      const press = s > 0 ? Math.exp(-(((t - 2.52) / 0.21) ** 2)) : 0
      palm.position.set(
        0.14 + s * 0.386 + wave * 0.053 + toMouse * 0.86 + press * 0.385,
        0.256 + wave * 0.023 + toMouse * 0.045 + 0.38 * toMouse * (1 - toMouse),
        1.66 + wave * 0.05 + 0.02 * toMouse - press * 0.097,
      )
      fingers.forEach(
        (f, k) =>
          (f.position.y =
            -0.025 + type * 0.028 * Math.sin(16 * t + k * 2 + s) - (k === 1 ? click * 0.048 : 0)),
      )
      const v = palm.position.clone().sub(b)
      const n = V(s * 0.48, -1, 0.29)
        .projectOnPlane(v)
        .normalize()
      elbow.position
        .lerpVectors(b, palm.position, 0.52)
        .addScaledVector(n, Math.sqrt(Math.max(0.08, 0.805 ** 2 - v.lengthSq() * 0.25)))
      link(upper, b, elbow.position)
      link(lower, elbow.position, palm.position)
      link(cuff, elbow.position.clone().lerp(palm.position, 0.94), palm.position)
    }
  })

  let screenState = ''
  function display(mode, done, seen, strip, cursor, sent) {
    const state = [mode, done, seen, strip, cursor, sent].join()
    if (screenState === state) return
    screenState = state
    const rect = (x, y, w, h, c, r = 0) => {
      ctx.fillStyle = c
      ctx.beginPath()
      ctx.roundRect(x, y, w, h, r)
      ctx.fill()
    }
    const text = (s, x, y, size, c = '#e8e4f4') => {
      ctx.fillStyle = c
      ctx.font = '500 ' + size + 'px "Segoe UI","Microsoft YaHei",sans-serif'
      ctx.fillText(s, x, y)
    }
    const black = '#191827',
      violet = '#5743ef',
      gray = '#dcdce2'
    const line = (x, y, w, h, c = black) => rect(x, y, w, h, c)
    const border = (x, y, w, h, c = '#ffffff', r = 12) => {
      rect(x, y, w, h, black, r)
      rect(x + 5, y + 5, w - 10, h - 10, c, r - 4)
    }
    rect(0, 0, 1280, 700, '#ececf1')
    border(34, 107, 1212, 556, '#ffffff', 22)
    line(34, 178, 1212, 5)
    line(290, 181, 5, 480)
    for (let j = 0; j < 3; j++) rect(65 + j * 36, 134, 20, 20, j === 0 ? violet : black, 10)
    text(mode ? 'Notes' : 'Codex', 181, 157, 32, black)
    for (let j = 0; j < 6; j++) {
      if (j === 1) rect(61, 269, 198, 48, '#dcd8ff', 8)
      line(79, 225 + j * 62, j % 2 === 0 ? 153 : 117, 9, j === 1 ? violet : black)
    }
    text(mode ? '产品设计笔记' : '整理设计参考', 350, 271, 49, black)
    for (let j = 0; j < (mode ? 6 : 2); j++)
      line(353, 315 + j * 48, [679, 752, 610, 370, 756, 541][j], 12, j < 2 ? black : '#9998a4')
    if (!mode) {
      for (let j = 0; j < 3; j++) {
        const x = 355 + j * 272
        border(x, 413, 241, 128, j === 0 ? violet : '#f5f5f7')
        ctx.strokeStyle = j === 0 ? 'white' : black
        ctx.lineWidth = 4
        for (let k = 0; k < 3; k++) {
          ctx.beginPath()
          ctx.arc(x + 99 + k * 20, 476, 42 - k * 5, 0, Math.PI * 2)
          ctx.stroke()
        }
      }
      text(seen ? '已返回原会话' : sent ? '正在整理…' : '按 Enter 开始整理', 354, 609, 31, black)
    } else line(901, 539, 5, 41, violet)
    if (strip && sent) {
      const on = done && !seen
      border(306, 10, 668, 84, on ? violet : '#ffffff', 42)
      rect(344, 38, 26, 26, on ? 'white' : violet, 13)
      text('Codex    整理设计参考', 395, 65, 34, on ? 'white' : black)
      text(seen ? '已查看' : done ? '已完成' : '进行中', 813, 65, 34, on ? 'white' : violet)
    }
    if (cursor) {
      ctx.fillStyle = black
      ctx.beginPath()
      ctx.moveTo(815, 68)
      ctx.lineTo(822, 123)
      ctx.lineTo(839, 104)
      ctx.lineTo(868, 101)
      ctx.fill()
    }
    screen.needsUpdate = true
  }
  // Draw a small changing signal by the lens, like the motion marks in a storyboard.
  const signals = group(device)
  for (let i = -1; i <= 1; i++) {
    const tick = group(signals, -2.63, 1.04, 0)
    tick.rotation.z = -0.25 + i * 0.48
    box(tick, 0xffffff, -0.58, 0, 0, i === 0 ? 0.86 : 0.61, 0.098, 0.07, 0.035)
  }
  const print = printPass(renderer, world, screen, device)
  const ease = (x) => {
    x = T.MathUtils.clamp(x, 0, 1)
    return x * x * (3 - 2 * x)
  }
  const shots = [
    [[-5.3, 5.66, 6.59], [-0.35, 0.83, 1.07], 5.94],
    [[-5.42, 3.26, 3.64], [-0.25, 1.19, 1.43], 5.25],
    [[-0.96, 3.5, 1.38], [0, 2.734, -0.18], 1.39],
    [[3.25, 4.92, 5.82], [0.21, 1.18, 1.03], 5.75],
    [[5.47, 5.13, 6.45], [0, 0.98, 1.25], 5.84],
    [[0.1, 1.84, 2.35], [0, 1.76, -0.15], 3.76],
    [[-0.5, 3.18, 1.29], [0, 2.85, -0.21], 0.84],
  ]
  const rig = ([from, to, height]) => ({ p: V(...from), at: V(...to), h: height })
  const mix = (a, b, t) => ({ p: a.p.lerp(b.p, t), at: a.at.lerp(b.at, t), h: T.MathUtils.lerp(a.h, b.h, t) })
  let last, blend
  const size = (w, h) => {
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false)
  }
  function render(index, phase, view, config, thumb = false, cut = false) {
    const t = index + phase
    const ramp = (a, b) => ease((t - a) / (b - a))
    const opts = config[index]
    const blinkPhase = phase
    const attentive = opts.lookUp ? Math.sin(Math.PI * phase) : ramp(2.15, 2.49) - ramp(3.02, 3.28)
    const turn = (opts.turn ?? (index === 1 ? 0.32 : 0)) * Math.sin(Math.PI * phase)
    const reach = ramp(2.94, 3.34) - ramp(3.76, 4.12)
    const click = Math.exp(-((phase - 0.52) ** 2) * 950) * (index === 3 ? 1 : 0)
    const typing = (1 - ramp(1.88, 2.18) + ramp(4.15, 4.4)) * (opts.type ?? 1)
    torso.rotation.x = -0.058 + 0.054 * attentive + 0.012 * Math.sin(5 * t)
    torso.rotation.y = turn * 0.25
    head.rotation.set(
      -0.085 + attentive * 0.389 + 0.046 * Math.cos(6 * t) + 0.06 * reach,
      turn + 0.083,
      0.045 * Math.cos(t * 3.6),
    )
    arms.forEach((fn) => fn(t * 4, typing, reach, click))
    const done = index >= 2,
      seen = index >= 4 || (index === 3 && phase >= 0.52)
    display(
      index > 0 && !seen,
      done,
      seen,
      opts.strip !== false,
      index === 3 && phase > 0.26 && phase < 0.59,
      t > 0.54,
    )
    led.visible = done && !seen
    signals.visible = done && !seen
    signals.scale.x = signals.scale.y = engine.reducedMotion.matches ? 1 : 1 + Math.sin(phase * Math.PI * 4) * 0.042
    const count = opts.blinks ?? 0
    const blink = blinkPhase < 0.18 * count ? 0.98 * Math.sin((blinkPhase / 0.18) * Math.PI) ** 4 : 0
    const smile = opts.smile ?? (index === 2 || (index === 3 && !seen))
    const amount = smile ? (index === 3 && count === 0 ? 1 : ease((blinkPhase - 0.18 * count) / 0.115)) : 0
    expressions.forEach(({ bar, ink, size, light }, j) => {
      const eye = eyes[j]
      ink.color.copy(light)
      if (opts.color) ink.color.set(opts.color)
      ink.color.multiplyScalar(smile ? 1 : 0.94)
      eye.scale.y = size * Math.max(0.052, (1 - blink) * (1 - 0.86 * Math.sin(amount * Math.PI)))
      eye.children.forEach((m) => (m.visible = (m === bar) !== amount > 0.5))
    })
    const shot = view === 0 ? index : view === 1 ? 0 : view + 3
    let cam = rig(shots[shot])
    if (view === 0 && !engine.reducedMotion.matches) {
      cam.p.lerp(cam.at, 0.053 * phase)
      cam.h *= 1 - 0.053 * phase
      if (index > 0 && phase < 0.17 && !cut) {
        const prev = rig(shots[index - 1])
        prev.h *= 0.947
        prev.p.lerp(prev.at, 0.053)
        cam = mix(prev, cam, ease(phase / 0.17))
      }
    }
    const now = performance.now()
    if (!thumb && last && view !== last.view && !engine.reducedMotion.matches) blend = { start: now, cam: last.cam }
    if (blend && !thumb) {
      const f = ease((now - blend.start) / 480)
      cam = mix({ p: blend.cam.p.clone(), at: blend.cam.at.clone(), h: blend.cam.h }, cam, f)
      if (f === 1) blend = null
    }
    if (!thumb) last = { view, cam }
    const portrait = (cam.p.z < 2.55 && Math.abs(cam.p.x) < 1.65) || Math.abs(cam.p.x) < 1.36
    human.visible = !portrait
    camera.position.copy(cam.p).sub(cam.at).normalize().multiplyScalar(14).add(cam.at)
    const aspect = canvas.width / canvas.height
    const height = cam.h * Math.max(1, (shot === 6 || shot === 2 ? 1.42 : 1.69) / aspect)
    camera.left = -height * aspect * 0.5
    camera.right = -camera.left
    camera.top = height * 0.5
    camera.bottom = -camera.top
    camera.lookAt(cam.at)
    camera.updateProjectionMatrix()
    print.draw(camera, thumb)
    return !!blend
  }
  const ray = new T.Raycaster()
  function hit(x, y) {
    ray.setFromCamera({ x: x * 2 - 1, y: 1 - y * 2 }, camera)
    const top = ray.intersectObjects([desk, monitor, device, ...(human.visible ? [human] : [])], true)[0]
    let o = top?.object
    while (o && !targets.has(o)) o = o.parent
    return targets.get(o)
  }
  return {
    canvas,
    hit,
    draw(i, u, v, c, cut) {
      const d = Math.min(
        2.15,
        2060 / host.clientWidth,
        Math.sqrt(1920000 / (host.clientWidth * host.clientHeight)),
      )
      size(Math.max(1, Math.round(host.clientWidth * d)), Math.max(1, Math.round(host.clientHeight * d)))
      return render(i, u, v, c, false, cut)
    },
    still(i, c, target) {
      size((target.width * 1.45) | 0, (target.height * 1.45) | 0)
      render(i, i === 3 ? 0.41 : 0.64, 0, c, true)
      const cx = target.getContext('2d')
      cx.clearRect(0, 0, target.width, target.height)
      cx.drawImage(canvas, 0, 0, target.width, target.height)
    },
    close() {
      world.traverse((o) => {
        o.geometry?.dispose()
        o.material?.dispose()
        if (o.isInstancedMesh) o.dispose()
      })
      screen.dispose()
      print.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
}
