import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
// Procedural presentation model. All dimensions in scene units, not manufacturing dimensions.
window.mountRobot = (host, wall, large, robo=false) => {
  let renderer
  try {
    renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  } catch {
    host.innerHTML = '<div class="fallback"><b>•　•</b></div>'
    window.lamp = (v) => host.classList.toggle('lit', v)
    return () => {
      window.lamp = null
    }
  }
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-3, 3, 2.35, -2.35, 0.05, 80)
  cam.position.set(0, 2.9, 10)
  cam.lookAt(0, 0, 0)
  renderer.setPixelRatio(Math.min(2, devicePixelRatio))
  host.append(renderer.domElement)
  const base = new T.Group()
  scene.add(base)
  const mat = (color, roughness = 0.52, metalness = 0.08, emissive = 0) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, emissive })
  const snow = mat(0xe6e6df),
    cream = mat(0xf3f3ed),
    edge = mat(0x727880),
    black = mat(0x161a1e),
    glass = mat(0x080c12, 0.18),
    blue = mat(0x92e3ff, 0.3, 0.08, 0x489cdf),
    amber = mat(0xff5426)
  function put(geo, m, x, y, z) {
    let mesh = new T.Mesh(geo, m)
    mesh.position.set(x, y, z)
    base.add(mesh)
    return mesh
  }
  const box = (w, h, d, r, m, x, y, z) => put(new RoundedBoxGeometry(w, h, d, 5, r), m, x, y, z)
  const disk = (r, h, m, x, y, z) => put(new T.CylinderGeometry(r, r, h, 64), m, x, y, z)
  let showEyes
  if (robo) {
    // Stylised Fusion v20 silhouette. The viewer does not import manufacturing dimensions.
    const orange=mat(0xff794d), shadow=mat(0xc9532c), off=mat(0x182633)
    const eye=mat(0xffffff,.35,0,0xd8d8d8)
    box(3.55,1.78,1.53,.33,orange,0,.95,0)
    box(3.45-(wall-2)*.06,1.69-(wall-2)*.06,.24,.12,black,0,.95,.68)
    box(3.34-(wall-2)*.06,1.58-(wall-2)*.06,.10,.05,glass,0,.95,.765)
    const lens=(r,z,m)=>{disk(r,.032,m,0,1.29,z).rotation.x=Math.PI/2}
    lens(.18,.83,edge);lens(.148,.85,black);lens(.091,.872,mat(0x254763,.2))
    disk(.35,.28,shadow,0,-.045,0); disk(.42,.12,orange,0,-.21,0)
    box(2.05,.23,1.7,.10,orange,0,-.345,.03)
    box(2.05,.34,.18,.066,orange,0,-.53,.79)
    box(2.05,.17,1.46,.07,black,0,-.485,.015)
    const jaw=box(1.91,1.36,.26,.11,shadow,0,-1.02,-.5)
    jaw.rotation.x=-.41
    box(1.91,.23,.6,.086,orange,0,-1.64,-.09)
    const hinge=disk(.22,2.13,orange,0,-.41,-.58)
    hinge.rotation.z=Math.PI/2
    const dots=[]
    for(const side of [-1,1])for(let y=0;y<6;y++)for(let x=0;x<6;x++){
      const light=disk(.045,.017,off,side*.81+(x-2.5)*.133,.9-(y-2.5)*.133,.819)
      light.rotation.x=Math.PI/2
      dots.push([light,x,y])
    }
    showEyes=lit=>{for(const [dot,x,y] of dots)dot.material=(lit? [3,2,1,1,2,3][x]===y:(x===2||x===3)&&y>0&&y<5)?eye:off}
    showEyes(false)
  } else {
  disk(1.08, 0.1, black, 0, -1.47, 0)
  disk(1.12, 0.23, snow, 0, -1.31, 0)
  disk(1, 0.04, edge, 0, -1.18, 0)
  disk(0.45, 0.51, black, 0, -0.94, 0)
  disk(0.51, 0.2, edge, 0, -0.8, 0)
  const lamp = disk(1.095, 0.047, amber, 0, -1.21, 0)
  box(2.88, 2.22, 1.85, 0.49, snow, 0, 0.28, -0.05)
  box(2.895, 2.23, 0.04, 0.02, edge, 0, 0.28, -0.15).visible = false
  const width = 2.54 - (wall - 2) * 0.1,
    height = 1.88 - (wall - 2) * 0.1
  box(width, height, 0.62, 0.31, black, 0, 0.29, 0.615)
  box(width - 0.09, height - 0.09, 0.55, 0.27, glass, 0, 0.29, 0.688)
  for (const x of [-0.47, 0.47]) box(0.19, 0.53, 0.075, 0.037, blue, x, 0.33, 0.96)
  const smile = new T.CatmullRomCurve3([
    new T.Vector3(-0.16, 0.13, 0.971),
    new T.Vector3(0, 0.06, 0.971),
    new T.Vector3(0.16, 0.13, 0.971),
  ])
  put(new T.TubeGeometry(smile, 24, 0.025, 8, false), blue, 0, 0, 0)
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 4; i++)
      for (const side of [-1, 1]) {
        const a = disk(0.035, 0.015, black, 1.439 * side, 0.33 + (j - 2) * 0.146, (i - 1.5) * 0.146 - 0.16)
        a.rotation.z = Math.PI / 2
      }
  box(0.55, 0.18, 0.15, 0.07, black, 0, -0.3, -0.95)
  disk(0.305, 0.1, edge, 0, 1.404, 0)
  disk(0.26, 0.126, amber, 0, 1.49, 0)
  }
  const key = new T.DirectionalLight(0xfff8ee, 2.2)
  key.position.set(3, 5, 4)
  scene.add(key)
  const rim = new T.DirectionalLight(0xb5d6ff, 2.9)
  rim.position.set(-4, 3, -3)
  scene.add(rim)
  scene.add(new T.HemisphereLight(0xf4f6ff, 0x7b8998, 1.65))
  const point = new T.PointLight(0xff5c23, 0, 2)
  point.position.set(0, 1.76, 0.15)
  scene.add(point)
  const draw = () => renderer.render(scene, cam)
  const resize = () => {
    let w = host.clientWidth,
      h = host.clientHeight
    if (!w || !h) return
    let r = robo ? Math.max(large ? 2.42 : 3.05, (2.3*h)/w) : Math.max(large ? 2.1 : 2.32, (2.1 * h) / w)
    cam.top = r
    cam.bottom = -r
    cam.left = (-r * w) / h
    cam.right = -cam.left
    cam.updateProjectionMatrix()
    renderer.setSize(w, h)
    draw()
  }
  const ob = new ResizeObserver(resize)
  ob.observe(host)
  window.resetModel = () => {
    base.rotation.set(0.04, -0.53, 0)
    draw()
  }
  window.resetModel()
  resize()
  let start,
    active = false
  host.onpointerdown = (e) => {
    host.setPointerCapture(e.pointerId)
    start = [e.clientX, e.clientY, base.rotation.y, base.rotation.x]
  }
  host.onpointermove = (e) => {
    if (start) {
      base.rotation.y = start[2] + (e.clientX - start[0]) * 0.014
      base.rotation.x = T.MathUtils.clamp(start[3] + (e.clientY - start[1]) * 0.011, -1.3, 1.3)
      draw()
    }
  }
  host.onpointerup = host.onpointercancel = () => (start = null)
  window.lamp = (v) => {
    if (v === active) return
    active = v
    host.classList.toggle('lit', !!v)
    if(robo){showEyes(v); draw(); return}
    amber.emissive.setHex(v ? 0xff5c03 : 0)
    point.intensity = v ? 2.8 : 0
    blue.emissive.setHex(v ? 0x4ddcff : 0x489cdf)
    draw()
  }
  return () => {
    ob.disconnect()
    base.traverse((m) => {
      m.geometry?.dispose()
      m.material?.dispose()
    })
    renderer.dispose()
    renderer.forceContextLoss()
    window.lamp = window.resetModel = null
  }
}
