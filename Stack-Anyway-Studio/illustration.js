import * as T from 'three'

// Render flat spot colours and a surface ID together. Contours are drawn in screen
// space so they stay hairline-thin from the wide shot to the camera close-up.
export function printPass(renderer, world, screen, device) {
  const sheet = new T.WebGLRenderTarget(1, 1, { minFilter: T.NearestFilter, magFilter: T.NearestFilter })
  const quad = new T.Scene(),
    flatCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  const contour = new T.ShaderMaterial({
    uniforms: { art: { value: sheet.texture }, strength: { value: 1 } },
    vertexShader: `void main(){gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
   uniform sampler2D art;
   uniform float strength;
   void main(){
    ivec2 p=ivec2(gl_FragCoord.xy);
    vec4 c=texelFetch(art,p,0);
    float stroke=0.;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
      float tag=texelFetch(art,clamp(p+ivec2(i,j),ivec2(0),textureSize(art,0)-1),0).a;
      if(abs(tag-c.a)>.002 && max(c.a,tag)<.999)
       stroke=max(stroke,i*j==0?1.:.46);
    }
    float a=max(step(.001,c.a),stroke);
    gl_FragColor=vec4(mix(c.rgb,vec3(.085,.079,.115),stroke*strength)*a,a);
   }`,
  })
  const face = new T.Mesh(new T.PlaneGeometry(2, 2), contour)
  face.frustumCulled = false
  quad.add(face)
  const tagged = new Set(),
    keys = new Map()
  let id = 0
  const tag = (k) => {
    if (!keys.has(k)) keys.set(k, ++id)
    return keys.get(k)
  }
  device.traverse((m) => tagged.add(m))
  const palette = new Map([
    [0x2b2a3b, 0x181722],
    [0xe9e8f3, 0xffffff],
    [0x9999af, 0xe4e4ea],
    [0xb1a3d6, 0xffffff],
    [0xead5c7, 0xfffefa],
    [0xb4b4c5, 0xfdfdfc],
    [0x9686c2, 0xfdfbfe],
    [0x383449, 0x171620],
    [0x4a485e, 0x33313c],
    [0x5c5a72, 0x282633],
    [0x757789, 0x909099],
    [0x666389, 0xffffff],
    [0xc8bee4, 0xfafafa],
    [0xe5e2d8, 0xffffff],
    [0x6c5045, 0x1b1926],
    [0x689792, 0x201e2c],
    [0x90b5a7, 0xffffff],
  ])
  const layers = [],
    rays = new T.Color()
  world.traverse((m) => {
    if (!m.isMesh) return
    const source = m.material,
      hex = source.color.getHex()
    const display = !!screen && source.map === screen,
      part = tagged.has(m)
    const signal = part && m.name === '' && hex === 0xffffff
    const luminous = part && (source.isMeshBasicMaterial || signal)
    const top =
      m.geometry.type === 'BoxGeometry' || (m.geometry.type === 'CylinderGeometry' && hex !== 0xb1a3d6)
    const joined = [0x383449, 0xead5c7, 0x4a485e].includes(hex)
    const region = tag(m.userData.join ?? (joined ? hex : m))

    const tone = luminous ? (signal ? rays : source.color) : new T.Color(palette.get(hex) ?? hex)
    const ink = new T.ShaderMaterial({
      uniforms: {
        tone: { value: tone },
        grain: { value: false },
        tag: { value: luminous ? 1 : region / 255 },
        plane: { value: display ? screen : null },
        isUI: { value: display },
        isBox: { value: top && !display && !luminous },
      },
      vertexShader: `
       varying vec3 n;
       varying vec2 coords;
       varying float instanceTag;
       void main(){
         n=normal;
         instanceTag=0.;
         coords=uv;
         vec4 pt=vec4(position,1.);
         #ifdef USE_INSTANCING
           pt=instanceMatrix*pt; instanceTag=(float(gl_InstanceID)+1.)/255.;
         #endif
         gl_Position=projectionMatrix*modelViewMatrix*pt;
       }`,
      fragmentShader: `
      uniform vec3 tone;
      uniform float tag;
      uniform sampler2D plane;
      uniform bool isUI, isBox, grain;
      varying vec3 n;
      varying vec2 coords;
      varying float instanceTag;
      void main(){
        vec3 ink=isUI?texture2D(plane,coords).rgb:tone;
        if(isBox){
          vec3 axis=abs(normalize(n));
          ink*=axis.x>.71?.69:axis.y>.71?1.:.9;
        }
        if(grain){
          float stipple=length(fract(gl_FragCoord.xy/8.)-.5);
          ink=mix(ink,vec3(.3),.34*(1.-smoothstep(.09,.2,stipple)));
        }
        gl_FragColor=vec4(sRGBTransferOETF(vec4(ink,1.)).rgb,tag+instanceTag);
      }`,
    })
    layers.push({ mesh: m, source, ink, part: part && !luminous })
  })

  // Keep the physical materials available for editing, picking and GLB export.
  function refresh() {
    for (const { mesh, source, ink, part } of layers) {
      if (!part) continue
      const hex = source.color.getHex()
      let color = hex
      if (hex === 0xe0dfdc) color = mesh.name === 'shell' ? 0xffffff : 0xf5f5fa
      if (hex === 0x11131b) color = screen ? 0x5140e9 : 0x181721
      if (mesh.name === 'lens') {
        if (hex === 0x48515b) color = 0xedeafa
        else if (hex === 0x8aa3c5) color = 0xffffff
        else if (hex === 0x1c2c44) color = 0x5041ca
      }
      ink.uniforms.tone.value.setHex(color)
      ink.uniforms.grain.value = source.roughness > 0.8
    }
  }
  refresh()
  return {
    refresh,
    draw(camera, thumb) {
      const { width, height } = renderer.domElement
      sheet.setSize(width, height)
      rays.set(thumb || document.body.dataset.theme === 'light' ? 0x5843df : 0xffffff)
      contour.uniforms.strength.value = thumb ? 0.68 : 0.97
      const target = renderer.getRenderTarget()
      try {
        for (const layer of layers) layer.mesh.material = layer.ink
        renderer.setRenderTarget(sheet)
        renderer.render(world, camera)
      } finally {
        for (const layer of layers) layer.mesh.material = layer.source
        renderer.setRenderTarget(target)
      }
      renderer.render(quad, flatCam)
    },
    dispose() {
      sheet.dispose()
      face.geometry.dispose()
      contour.dispose()
      layers.forEach(({ ink }) => ink.dispose())
    },
  }
}
