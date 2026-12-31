import * as T from 'three'

// Studio lighting for the assembly: one soft key from above, two strip lights that draw
// highlights along the rounded edges, and a contact shadow on the floor.
const surfaces = {
  green: { roughness: 0.5, grain: 0.05, clearcoat: 0.18, clearcoatRoughness: 0.5 },
  black: { roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, color: 0x0b0c0f },
  inside: { roughness: 0.6 }, servo: { roughness: 0.55 }, monitor: { roughness: 0.4 },
  pcb: { roughness: 0.45, clearcoat: 0.4 }, led: { roughness: 0.4 },
  silver: { roughness: 0.3, metalness: 0.9 }, gold: { roughness: 0.3, metalness: 0.9 },
  glass: { roughness: 0.05, clearcoat: 1, color: 0x0a1222 }, selected: { roughness: 0.5 },
}
export function finish(key, color) {
  const { grain, ...look } = surfaces[key] || {}
  const mat = new T.MeshPhysicalMaterial({ color, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...look })
  // A fine moulded texture, in the part's own coordinates so that it turns with the part.
  // A flat glossy panel seen without perspective reflects one even tone, so it gets the
  // falloff of a softbox across its face.
  if (key === 'black') mat.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPlace;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = (modelMatrix * vec4(position, 1.)).xyz;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPlace;')
      .replace('#include <opaque_fragment>', 'outgoingLight += vec3(.05, .055, .066) * smoothstep(-6., 7., vPlace.y * .9 - vPlace.x * .55);\n#include <opaque_fragment>')
  }
  if (grain) mat.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGrain;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrain = position;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vGrain;
      float hash3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float noise3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
        return mix(mix(mix(hash3(i), hash3(i+vec3(1,0,0)), f.x), mix(hash3(i+vec3(0,1,0)), hash3(i+vec3(1,1,0)), f.x), f.y),
          mix(mix(hash3(i+vec3(0,0,1)), hash3(i+vec3(1,0,1)), f.x), mix(hash3(i+vec3(0,1,1)), hash3(i+vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 g = vGrain * 34.; float fade = 1. - smoothstep(.25, .9, length(fwidth(g)));
        normal = normalize(normal + ${grain.toFixed(3)} * fade * (vec3(noise3(g), noise3(g + 19.), noise3(g + 47.)) * 2. - 1.)); }`)
  }
  return mat
}
let haloMap
export function makeHalo() {
  if (!haloMap) {
    const c = document.createElement('canvas'), x = c.getContext('2d')
    c.width = c.height = 64
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, '#fff'); g.addColorStop(0.35, '#ffffff66'); g.addColorStop(1, '#fff0')
    x.fillStyle = g; x.fillRect(0, 0, 64, 64)
    haloMap = new T.CanvasTexture(c)
  }
  return new T.Mesh(haloGeo, new T.MeshBasicMaterial({ map: haloMap, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }))
}
const haloGeo = new T.PlaneGeometry(1.5, 1.5)

export function studioLight(renderer, scene) {
  renderer.toneMapping = T.NeutralToneMapping
  renderer.toneMappingExposure = 1
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  // What the surfaces reflect: a dark room with a ceiling softbox and two strips.
  const room = new T.Scene(), geo = new T.PlaneGeometry(1, 1), parts = []
  room.background = new T.Color(0.055, 0.058, 0.066)
  const panel = (w, h, at, r, g, b) => {
    const mat = new T.MeshBasicMaterial({ color: new T.Color(r, g, b), side: T.DoubleSide }), m = new T.Mesh(geo, mat)
    m.scale.set(w, h, 1); m.position.set(...at); m.lookAt(0, 0, 0); room.add(m); parts.push(mat)
  }
  panel(9, 6, [-2, 8, 3], 5, 4.9, 4.7)
  panel(2, 9, [-9, 1, 3], 4.5, 4.5, 4.7)
  panel(1.2, 10, [8, 2, -4], 6, 5.8, 5.6)
  panel(12, 6, [4, 1, 11], 1.1, 1.08, 1.06)
  const maker = new T.PMREMGenerator(renderer), env = maker.fromScene(room, 0.03)
  scene.environment = env.texture
  scene.environmentIntensity = 0.8
  // The key is a wide softbox: several lamps spread over it, so shadows soften with distance.
  const keys = [[-14, 33, 26], [-11, 35, 24], [-17, 31, 24], [-13, 31, 29], [-10, 33, 28], [-16, 34, 27], [-12, 36, 27], [-15, 35, 22]].map(at => {
    const key = new T.DirectionalLight(0xfff6ec, 1.9 / 8)
    key.position.set(...at)
    key.castShadow = true
    key.shadow.mapSize.set(512, 512)
    Object.assign(key.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 90 })
    key.shadow.normalBias = 0.09
    key.shadow.bias = -0.0015
    key.shadow.radius = 3.5
    return key
  })
  const fill = new T.DirectionalLight(0xffffff, 0.75)
  fill.position.set(6, 5, 30)
  const rim = new T.DirectionalLight(0xffe9dc, 0.35)
  rim.position.set(24, 12, -18)
  const c = document.createElement('canvas'), x = c.getContext('2d')
  c.width = c.height = 128
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, '#000000d9'); g.addColorStop(0.35, '#00000085'); g.addColorStop(0.7, '#0000001f'); g.addColorStop(1, '#0000')
  x.fillStyle = g; x.fillRect(0, 0, 128, 128)
  const floorMat = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })
  const floor = new T.Mesh(new T.PlaneGeometry(1, 1), floorMat)
  floor.rotation.x = -Math.PI / 2
  floor.renderOrder = -1
  scene.add(...keys, fill, rim, floor)
  // The contact shadow lies under the clip, the part that stands on the floor.
  const box = new T.Box3(), size = new T.Vector3()
  const rest = part => {
    floor.visible = part.visible
    box.setFromObject(part)
    box.getSize(size)
    box.getCenter(floor.position)
    floor.position.y = box.min.y - 0.02
    floor.scale.set(size.x * 2.1, size.z * 2.1, 1)
  }
  return { rest, dispose() { for (const m of parts) m.dispose(); geo.dispose(); env.dispose(); maker.dispose(); floorMat.map.dispose(); floorMat.dispose(); floor.geometry.dispose(); for (const key of keys) key.dispose() } }
}
