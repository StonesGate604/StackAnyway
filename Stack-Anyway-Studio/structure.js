// Structure functions on the Fusion model: stress, clearance and wall thickness.
// The heavy part was solved once from the v20 meshes (structure-data.js); sliders only
// scale or look up those results, so nothing here is a guess dressed as a number.
const structureTools = {
  stress: { ask: /应力|受力|会不会断|结实|强度|承重|压坏|掰断/, reply: '我把头部推力加在颈座上算了一遍。越红的地方越接近材料极限，拖动推力可以看变化。' },
  clash: { ask: /干涉|碰到|碰撞|打架|卡住|间隙/, reply: '我让头部从抬头转到低头，逐度量了间隙。低头约 5° 时，外壳前沿就会碰到颈座。' },
  walls: { ask: /壁厚|太薄|能不能打印|打印得出|检查外壳/, reply: '我量了每个外壳零件的壁厚。比设定值薄的地方会标红。' },
}
const structureAsked = q => Object.keys(structureTools).find(k => structureTools[k].ask.test(q)) || ''
// Typical moulded values. Printed layers are counted at half strength.
const benchPlastics = { PLA: [50, 3300], PETG: [45, 2100], ABS: [38, 2200] }
const structureNames = { 0: '颈座', 2: '背夹', 5: '背夹后盖', 6: '上夹座', 7: '前面板', 8: '内部支撑', 12: '机身外壳', 17: '舵机支架', 18: '背夹前唇' }
const clashEdge = (() => {
  const zero = rows => {
    for (let i = 1; i < rows.length; i++) if (rows[i][1] <= 0) { const [a, g] = rows[i - 1], [b, h] = rows[i]; return Math.abs(a + (b - a) * g / (g - h)) }
    return 40
  }
  const rows = rcStructure.clash
  return { down: zero(rows.filter(r => r[0] >= 0)), up: zero(rows.filter(r => r[0] <= 0).reverse()) }
})()

function createStructure({ ui, cmd, screen, paint, refreshModel }) {
  const cache = {}
  const bytes = (key, s) => cache[key] ||= Uint8Array.from(atob(s), c => c.charCodeAt(0))
  const st = () => ui().st ||= { load: 'push', force: 40, plastic: 'PETG', deg: 0, thin: 1.2 }
  function gap(deg) {
    const rows = rcStructure.clash, i = Math.min(rows.length - 2, Math.max(0, Math.floor((deg - rows[0][0]) / 2))), a = rows[i], b = rows[i + 1], f = (deg - a[0]) / 2
    return { mm: a[1] + (b[1] - a[1]) * f, near: f < .5 ? a : b }
  }
  function stress() {
    const s = st(), d = rcStructure.stress, peak = d.top * Math.max(...bytes(s.load, d[s.load])) / 255 * s.force
    const [strength, stiff] = benchPlastics[s.plastic], limit = strength / 2
    return { peak, limit, spare: limit / peak, most: limit / (peak / s.force), move: d.move[s.load] * s.force / stiff }
  }
  // What the viewer should show for the open function.
  function stage(u) {
    const key = screen(), s = st()
    u.nod = 0
    if (!structureTools[key]) { u.heat = null; return }
    if (key === 'stress') {
      const { limit } = stress(), k = rcStructure.stress.top * s.force / limit / 255
      u.camera ||= { p: [-.95, .42, -.8], z: 1.25 }
      u.heat = { fade: .06, key: [key, s.load, s.force, s.plastic].join(), show: [0], ghost: [2, 5, 6, 7, 12, 18], paint: { 0: bytes(s.load, rcStructure.stress[s.load]) }, ramp: v => Math.min(1, v * k) }
    } else if (key === 'clash') {
      const hit = gap(s.deg).mm < 0, near = gap(s.deg).near
      u.nod = s.deg
      u.heat = { key: [key, hit, near[3], near[4]].join(), show: near[2] === '舵机' ? [near[3], near[4], 0] : [0, 6, 7], ghost: near[2] === '舵机' ? [7, 12, 6, 2, 5, 18] : [12, 2, 5, 18],
        flat: hit ? { [near[3]]: 1, [near[4]]: 1 } : {} , spot: hit ? near[5] : null }
      if (hit) u.heat.ghost = u.heat.ghost.filter(i => !u.heat.show.includes(i))
    } else {
      const parts = rcStructure.walls.parts
      u.heat = { key: key + s.thin, show: Object.keys(parts).map(Number).filter(i => !s.only || i === s.only), ghost: s.only ? Object.keys(parts).map(Number).filter(i => i !== s.only) : [],
        paint: Object.fromEntries(Object.entries(parts).map(([i, b]) => [i, bytes('w' + i, b)])), ramp: v => v / 255 * rcStructure.walls.scale < s.thin ? 1 : 0 }
    }
  }
  const slider = (k, name, unit, min, max, step) => `<label class="gnSlider"><span>${name}</span><output>${st()[k]} ${unit}</output><input type="range" data-st="${k}" min="${min}" max="${max}" step="${step}" value="${st()[k]}" aria-label="${name}"></label>`
  const chips = (k, list) => `<div class="gnChips" role="group">${list.map(([v, name]) => cmd(`st:${k}=${v}`, name, st()[k] === v ? 'chosen' : '')).join('')}</div>`
  const num = (label, value, unit, bad) => `<div class="${bad == null ? '' : bad ? 'bad' : 'good'}"><small>${label}</small><strong>${value}<em>${unit}</em></strong></div>`
  const live = {
    stress() {
      const r = stress(), over = r.spare < 1
      return `<div class="gnMetrics">${num('最大应力', r.peak.toFixed(1), 'MPa')}${num('还有几倍余量', r.spare > 20 ? '20+' : r.spare.toFixed(1), '倍', over)}</div>
        <div class="stScale"><i></i><span>0</span><span>${r.limit.toFixed(0)} MPa 可能断裂</span></div>
        <p class="stSay">${over ? '这个力会让颈座拐角开裂。可以加厚拐角，或者加一条筋。' : `推到约 ${Math.round(r.most)} N，也就是 ${(r.most / 9.8).toFixed(0)} 公斤力，拐角才会有断裂风险。头部会偏 ${r.move.toFixed(1)} mm。`}</p>`
    },
    clash() {
      const s = st(), g = gap(s.deg), hit = g.mm < 0, rows = rcStructure.clash, X = d => 8 + (d + 40) / 80 * 304, Y = v => 58 - Math.max(-3, Math.min(3, v)) * 13
      const l = X(-clashEdge.up), r = X(clashEdge.down)
      return `<div class="gnMetrics">${num(g.near[2] === '舵机' ? '支撑到舵机' : `外壳到${g.near[2]}`, hit ? '碰到了' : g.mm.toFixed(1), hit ? '' : 'mm', hit)}${num('可以转动', Math.floor(clashEdge.up) + Math.floor(clashEdge.down), '°')}</div>
        <svg class="stGap" viewBox="0 0 320 118" role="img" aria-label="低头 ${clashEdge.down.toFixed(0)}° 或抬头 ${clashEdge.up.toFixed(0)}° 以外会碰到"><rect x="8" y="8" width="${l - 8}" height="92"/><rect x="${r}" y="8" width="${312 - r}" height="92"/>
          <path class="axis" d="M8 58H312"/><path class="line" d="M${rows.map(q => X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1)).join('L')}"/><path class="now" d="M${X(s.deg)} 8V100"/><circle cx="${X(s.deg)}" cy="${Y(g.mm)}" r="5"/>
          <text x="8" y="115">抬头 40°</text><text x="${X(0)}" y="115" text-anchor="middle">平视</text><text x="312" y="115" text-anchor="end">低头 40°</text></svg>
        <p class="stSay">${hit ? s.deg > 0 ? '外壳前沿压进了颈座。把颈座前沿改低，或者限制低头角度。' : '内部支撑碰到舵机。支撑上这一角可以切掉。' : `抬头约 ${clashEdge.up.toFixed(0)}°、低头约 ${clashEdge.down.toFixed(0)}° 以内不会碰。固件允许离开中位 30° 和 40°，比这个范围大。`}</p>`
    },
    walls() {
      const s = st(), list = Object.entries(rcStructure.walls.thin).sort((a, b) => a[1] - b[1]), n = list.filter(x => x[1] < s.thin).length
      return `<p class="stSay">${n ? `${n} 个零件有比 ${s.thin} mm 更薄的地方。` : `所有外壳零件都不薄于 ${s.thin} mm。`}</p>
        <div class="stParts">${list.map(([i, t]) => cmd('st:only=' + (s.only === +i ? 0 : i), `<i style="--w:${Math.min(100, t / 5 * 100)}%"></i><span>${structureNames[i]}</span><b>${t.toFixed(1)} mm</b>`, (t < s.thin ? 'thin ' : '') + (s.only === +i ? 'chosen' : ''))).join('')}</div>`
    },
  }
  const knobs = {
    stress: () => chips('load', [['push', '从正面推头部'], ['press', '往下压头部']]) + slider('force', '推力', 'N', 5, 150, 5) + chips('plastic', Object.keys(benchPlastics).map(k => [k, k])),
    clash: () => slider('deg', '点头角度', '°', -40, 40, 1),
    walls: () => slider('thin', '最薄允许', 'mm', .6, 3, .1),
  }
  const titles = { stress: '应力', clash: '干涉', walls: '壁厚' }
  const notes = { stress: '仿真。0.7 mm 网格有限元，底部按固定处理。强度取注塑件典型值的一半，没有拉过实物。', clash: '仿真。按 Fusion v20 的舵机轴线转动外壳，每 2° 量一次。不含线缆和打印误差。', walls: '测量。沿法线方向量 Fusion v20 网格，圆角处会有偏差。' }
  function overlay(u) {
    const key = screen()
    if (!structureTools[key]) return ''
    return `<section class="gnPanel cadFloat stPanel" aria-label="${titles[key]}"><div class="gnHead"><h3>${titles[key]}</h3></div>
      <div class="gnBody"><div class="stKnobs">${knobs[key]()}</div><div class="stLive">${live[key]()}</div><p class="gnSource">${notes[key]}</p></div></section>`
  }
  function bind(u) {
    for (const input of $$('[data-st]')) input.oninput = () => {
      const k = input.dataset.st
      st()[k] = +input.value
      input.previousElementSibling.textContent = `${input.value} ${{ force: 'N', deg: '°', thin: 'mm' }[k]}`
      $('.stLive').innerHTML = live[screen()]()
      stage(u)
      refreshModel()
    }
  }
  function command(k, arg) {
    if (k !== 'st') return false
    const [key, v] = arg.split('=')
    st()[key] = key === 'only' ? +v : v
    stage(ui())
    paint()
    return true
  }
  return { overlay, bind, command, stage }
}
