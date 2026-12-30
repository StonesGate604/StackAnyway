// Generated workbench interfaces. A request becomes a small JSON plan made from the
// catalogue below, never markup. The plan comes from Claude when the page is opened
// where that is available, and from the local topic rules otherwise. Every number is
// computed here from project data, so a plan can choose what to show but not invent it.
// Lamp colours this prototype can write into the firmware. `mix` is how bright red, green and
// blue are for one step of brightness, so it also sets the current. The original firmware
// is cyan. The product is white, so an untouched project carries that change as a draft.
const genTones = [
  { key: 'white', name: '白色', hex: '#ffffff', mix: [1, 1, 1], grb: 'intensity[i],intensity[i],intensity[i]', say: 'white, each channel out of 255' },
  { key: 'warm', name: '暖白', hex: '#ffdcae', mix: [1, .75, .5], grb: 'uint8_t((intensity[i]*3+2)/4),intensity[i],uint8_t((intensity[i]+1)/2)', say: 'warm white, maximum red channel out of 255' },
  { key: 'cyan', name: '青蓝', hex: '#59ecff', mix: [0, .75, 1], grb: 'uint8_t((intensity[i]*3+2)/4),0,intensity[i]', say: 'cyan, maximum blue channel out of 255' },
]
const genFirst = 2
const genTone = s => Math.max(0, genTones.findIndex(t => t.key === s.tune?.color))
const genLoad = v => genTones[v.tone].mix.reduce((a, b) => a + b, 0) * 5 * v.light / 255
const toneAsked = q => /(灯(?!板)|眼睛|双眼).{0,8}(颜色|[白青蓝黄红绿橙紫粉](?![天线])|暖)|(颜色|[白青蓝黄红绿橙紫粉]色|暖白).{0,3}(灯(?!板)|眼睛)/.test(q)
const toneNamed = q => /暖|黄/.test(q) ? 1 : /青|蓝|原来/.test(q) ? 2 : /白/.test(q) ? 0 : -1
// The idle face, two 4 × 4 squares of the 8 × 8 source, covers 18 lamps after scaling. It is
// always on, so its colour changes the standby current. An assumed standby is for the
// original lamps; a measured one is for the lamps it was measured with.
const genRest = v => 18 * genLoad(v)
const genIdle = v => v.standby + genRest(v) - genRest(measured('standby') ? { tone: genTone(S), light: S.tune?.light ?? 14 } : { tone: genFirst, light: 14 })
const genParams = {
  tone: { label: '灯色', unit: '', min: 0, max: genTones.length - 1, step: 1, base: genTone, keep: true, names: genTones.map(t => t.name) },
  light: { label: '眼睛亮度', unit: '', min: 1, max: 80, step: 1, base: s => s.tune?.light ?? 14, keep: true, hint: '固件里的 EYE_LEVEL，满值 255' },
  hold: { label: '微笑时长', unit: '秒', min: .5, max: 5, step: .5, base: s => s.sec, keep: true },
  bore: { label: '镜头孔直径', unit: 'mm', min: 5.8, max: 7.4, step: .1, base: s => +(6.6 + (s.cadEdits?.bore || 0)).toFixed(2), keep: true },
  tilt: { label: '头部俯仰', unit: '°', min: -20, max: 20, step: 1, base: () => 0, hint: '运动示意' },
  explode: { label: '分解程度', unit: '%', min: 0, max: 100, step: 1, base: () => 0 },
  moving: { label: '同时动作的舵机', unit: '颗', min: 0, max: 3, step: 1, base: s => oneByOne(s) ? 1 : 3 },
  supply: { label: '供电上限', unit: 'A', min: 1, max: 10, step: .1, base: s => s.power ? 2.1 : measured('supply', s)?.value ?? 3, hint: '没有实测时按 3 A 假设' },
  capacity: { label: '电池容量', unit: 'mAh', min: 300, max: 3000, step: 100, base: s => powerRecord(s)?.mAh ?? 1000 },
  standby: { label: '待机电流', unit: 'mA', min: 10, max: 500, step: 1, base: s => measured('standby', s)?.value ?? 100, hint: '按原来的灯色假设，待实测' },
  alerts: { label: '每小时提醒', unit: '次', min: 0, max: 60, step: 1, base: () => 6 },
  qty: { label: '制作数量', unit: '台', min: 1, max: 200, step: 1, base: () => 1 },
}
const genLit = v => v.pixels.reduce((sum, n) => sum + n, 0) * 2
const genMetrics = {
  ledCurrent: { label: '双眼灯板电流', unit: 'mA', digits: 0, value: v => genLit(v) * genLoad(v) + 72 * .5, note: '按每通道 5 mA、每颗静态 0.5 mA' },
  servoCurrent: { label: '舵机最大电流', unit: 'A', digits: 1, value: v => v.moving, note: 'SC09 堵转 1.0 A / 颗' },
  peak: { label: '整机峰值', unit: 'A', digits: 2, value: v => v.moving + genMetrics.ledCurrent.value(v) / 1000 + .35, note: '主控按 0.35 A 估算，不含摄像头' },
  margin: { label: '供电余量', unit: 'A', digits: 2, value: v => v.supply - genMetrics.peak.value(v), signed: true },
  average: { label: '平均电流', unit: 'mA', digits: 0, value: v => genIdle(v) + v.alerts / 3600 * (v.hold * genMetrics.ledCurrent.value(v) + 2 * 150 * v.moving), note: '每次动作按 2 秒估算' },
  runtime: { label: '预计续航', unit: '小时', digits: 1, value: v => v.capacity * 3.7 * .85 / (5 * genMetrics.average.value(v)), note: '转换效率按 85%' },
  unit: { label: '单台已知物料', unit: '元', digits: 2, value: () => genParts.reduce((sum, p) => sum + (p[2] || 0), 0), note: '不含待询价部分' },
  total: { label: '物料小计', unit: '元', digits: 0, value: v => genMetrics.unit.value(v) * v.qty, note: '按单台价平推，没算批量折扣' },
}
// Same reference prices as the V1 selection screen, at 7 yuan per dollar.
const genParts = [
  ['主控 XIAO ESP32‑S3', '1 块', 52.43], ['摄像头 OV5693', '1 个，型号待定', 174.93], ['舵机 SC09', '3 颗', 188.79],
  ['灯珠 WS2812C', '72 颗', 29.8], ['主控板与灯板', '制板和贴装', null], ['外壳与背夹', '3D 打印', null], ['电源与线材', '1 套', null],
]
const genCode = {
  light: ['Config.h', 8, '亮度上限'], range: ['Config.h', 10, '各轴角度范围', 3], servo: ['Config.h', 16, '舵机步进与速度', 2],
  led: ['Config.h', 5, '灯板引脚'], bus: ['Config.h', 6, '舵机总线', 2], eyes: ['Eyes.h', 47, '亮度换算'], display: ['RoboCam.ino', 72, '写入灯珠颜色'],
}
const genBoards = {
  power: [0, 'DC_FUSED_5V', '5 V 供电'], led: [0, 'LED_1 5V', '灯板供电'], leddata: [0, 'XIAO D0', '灯板数据'],
  servo: [0, 'DATA', '舵机总线'], usb: [0, 'VBUS_IN', 'USB 供电'], eyes: [1, 'VCC', '双眼灯板'],
}
const genFocus = { none: 0, lens: 1, shell: 2, clip: 5, tilt: 6, leds: 7, mainboard: 8, sides: 9, base: 10, camera: 14 }
const genExamples = ['加电池，不连电脑也能用', '晚上眼睛太亮了', '三颗舵机一起动，电够吗？', '做 50 台要多少钱？']

// ── Turning a request into a plan ──
const genTopics = {
  tone: { test: { test: toneAsked }, title: '灯色', say: v => {
      const from = { ...proofValues(), tone: genTone(S) }, name = genTones[v.tone].name
      if (from.tone === v.tone) return `眼睛现在就是${name}，固件里的改动也写好了，还没有编译。想换颜色可以在这里选。`
      const more = genRest(v) - genRest(from), hours = x => genMetrics.runtime.value(x).toFixed(1)
      return `可以，外壳和电路板都不用动。但灯色写死在固件里，要改一行代码。\n眼睛平时也亮着，换成${name}后待机${more > 0 ? '多' : '少'}用约 ${Math.abs(more).toFixed(0)} mA` +
        (S.power ? `，续航从约 ${hours(from)} 小时变成 ${hours({ ...from, tone: v.tone, light: v.light })} 小时` : '') + `。${more > 0 ? '亮度可以保持，也可以调低来抵消。' : ''}你看过再应用。`
    }, focus: 'none',
    blocks: [{ type: 'eyes' }, { type: 'controls', params: ['tone'] }, { type: 'impact' }, { type: 'code', refs: ['display', 'light'] }], next: [] },
  light: { test: /亮|暗|刺眼|晃眼|夜|晚上/, title: '眼睛亮度', say: v => v.light === 5 ? '先调到夜间亮度，还没有写进项目。看着合适就点「应用到项目」，也可以接着拖动。' : '拖动亮度，灯板预览和电流会一起变。', focus: 'leds',
    blocks: [{ type: 'eyes' }, { type: 'controls', params: ['light'] }, { type: 'presets', items: [['白天', { light: 14 }], ['夜间', { light: 5 }], ['最暗', { light: 1 }]] }, { type: 'metrics', ids: ['ledCurrent'] }],
    next: ['把固件改动也加上', '微笑久一点会多费电吗？'] },
  face: { test: /表情|笑|眼神|图案|像素|眨眼/, title: '表情编辑', say: '直接点灯珠就能改图案，两只眼睛同步。', focus: 'leds',
    blocks: [{ type: 'eyes', edit: true }, { type: 'controls', params: ['hold'] }],
    next: ['把亮度也加上', '也看看电流'] },
  power: { test: /舵机|电流|供电|电源|够吗|够不够|功率|一起动|费电|耗电/, title: '供电余量', say: v => { const n = genMetrics.margin.value(v), p = genMetrics.peak.value(v).toFixed(2); return `${v.moving} 颗舵机同时堵转时，整机峰值约 ${p} A。` + (n < 0 ? `按 ${v.supply} A 供电不够，还差 ${(-n).toFixed(2)} A。` : `按 ${v.supply} A 供电够用，余 ${n.toFixed(2)} A。`) }, focus: 'base',
    blocks: [{ type: 'bars' }, { type: 'controls', params: ['moving', 'supply'] }, { type: 'metrics', ids: ['peak', 'margin'] }],
    next: ['电路板上的供电线也加上', '把固件里的舵机设置也加上'] },
  runtime: { test: /续航|多久|几个小时|几小时|待机|容量/, title: '续航估算', say: v => `按 ${v.capacity} mAh 估算约 ${genMetrics.runtime.value(v).toFixed(1)} 小时，主要取决于待机电流，这一项还需要实测。`, focus: 'none',
    blocks: [{ type: 'metrics', ids: ['runtime', 'average'] }, { type: 'curve', x: 'standby', y: 'runtime' }, { type: 'controls', params: ['capacity', 'standby', 'alerts'] }],
    next: ['把亮度也加上', '也看看供电余量'] },
  cost: { test: /成本|多少钱|价格|预算|台|采购|用料|物料|报价|BOM/i, title: '数量与成本', say: v => `${v.qty} 台的已知物料约 ${Math.round(genMetrics.total.value(v)).toLocaleString('en-US')} 元，还有三项没报价，暂时没算进去。`, focus: 'none',
    blocks: [{ type: 'metrics', ids: ['total', 'unit'] }, { type: 'controls', params: ['qty'] }, { type: 'bom' }],
    next: ['去掉用料清单'] },
  tilt: { test: /抬头|低头|点头|俯仰|角度|转动|活动范围/, title: '点头角度', say: '固件允许俯仰舵机在 90° 到 160° 之间转动，中位是 120°。拖动滑块可以看模型的动作示意。', focus: 'tilt',
    blocks: [{ type: 'controls', params: ['tilt'] }, { type: 'code', refs: ['range'] }, { type: 'checks', items: ['转到两端时，线缆有没有被拉紧', '夹在显示器上，低头会不会碰到屏幕'] }],
    next: ['也看看供电余量'] },
  bore: { test: /镜头|孔|开口|取景|视野/, title: '镜头孔', say: '拖动直径，模型上的孔会实时变化。', focus: 'lens',
    blocks: [{ type: 'controls', params: ['bore'] }, { type: 'checks', items: ['镜头边缘有没有被孔边挡住', '孔边离灯板缺口还剩多少'] }],
    next: ['看看里面怎么装的'] },
  inside: { test: /拆|分解|内部|里面|怎么装|装配|结构/, title: '内部结构', say: '拖动滑块把外壳拆开，可以看清每块板和舵机的位置。', focus: 'none', open: true,
    blocks: [{ type: 'controls', params: ['explode'] }, { type: 'locate', items: ['leds', 'mainboard', 'camera', 'base'] }],
    next: ['主控板上的供电线也加上'] },
  board: { test: /电路|走线|接口|焊盘|引脚|灯板|主控板|数据线|供电线|PCB/i, title: '电路连接', say: '高亮的是这条线路，切换名称可以看其他线路。', focus: 'mainboard',
    blocks: [{ type: 'board', ref: 'power' }], next: ['把对应的固件也加上'] },
  code: { test: /固件|代码|程序|参数在哪/, title: '固件', say: '这些是真实固件里的位置，改动会标出来。', focus: 'mainboard',
    blocks: [{ type: 'code', refs: ['light', 'range', 'bus'] }], next: ['电路连接也加上'] },
}
// The firmware line that sends the lamps their colour, rewritten for another one.
const genPaint = (line, tone) => line.replace(/\{.*\}/, '{' + genTones[tone].grb + '}')
const genKey = b => b.type + (b.params || b.ids || b.refs || (b.ref ? [b.ref] : [])).join()

function genCompose(q, open, values) {
  // Only a panel that keeps some of its parts keeps the values being tried in it.
  const say = (t, set) => typeof t.say === 'function' ? t.say({ ...(open && t.blocks.some(b => open.blocks.some(o => genKey(o) === genKey(b))) ? values : proofValues()), ...set }) : t.say
  const adding = open && /加上|也要|再加|还要|顺便|放进来|补上|一起看|也看看|也加/.test(q)
  const removing = open && /去掉|不要|删掉|隐藏|移除|不用看/.test(q)
  let hits = Object.keys(genTopics).filter(k => genTopics[k].test.test(q))
  // A colour brings its own brightness choice and firmware lines.
  if (hits.includes('tone')) hits = ['tone']
  // A more specific phrase wins over the broad word it contains.
  if (hits.includes('code') && /舵机|亮度/.test(q)) hits = hits.filter(k => k !== 'power' && k !== 'light')
  if (hits.includes('board')) hits = hits.filter(k => k !== 'power')
  if (/笑.*费电|费电.*笑/.test(q)) hits = ['face', 'power']
  if (removing) {
    const types = [[/清单|用料|物料/, 'bom'], [/代码|固件/, 'code'], [/电路|走线/, 'board'], [/曲线|图/, 'curve'], [/眼睛|表情|预览/, 'eyes'], [/核对|检查/, 'checks'], [/数字|指标|电流/, 'metrics'], [/对比|柱/, 'bars']]
      .filter(([re]) => re.test(q)).map(t => t[1])
    if (types.length) return { ...open, blocks: open.blocks.filter(b => !types.includes(b.type)), reply: '去掉了。', next: [] }
  }
  if (!hits.length) return null
  const topics = hits.slice(0, 3).map(k => genTopics[k])
  let blocks = structuredClone(topics.flatMap(t => t.blocks))
  if (hits.includes('board')) {
    const ref = /舵机/.test(q) ? 'servo' : /USB/i.test(q) ? 'usb' : /数据/.test(q) ? 'leddata' : /灯板|眼/.test(q) ? 'led' : 'power'
    blocks.forEach(b => { if (b.type === 'board') b.ref = ref })
  }
  if (hits.includes('code')) {
    const used = open?.blocks.flatMap(b => b.params || []) || []
    const refs = /舵机/.test(q) ? ['servo', 'bus'] : /亮/.test(q) || used.includes('light') ? ['light', 'display'] : open?.blocks.some(b => b.type === 'board') ? ['led', 'bus'] : ['light', 'range', 'bus']
    blocks.forEach(b => { if (b.type === 'code') b.refs = refs })
  }
  if (/笑.*费电|费电.*笑/.test(q)) blocks = [{ type: 'eyes' }, { type: 'controls', params: ['hold', 'alerts'] }, { type: 'metrics', ids: ['average', 'ledCurrent', 'runtime'] }]
  const amount = q.match(/(\d+)\s*(?:台|套|个)/), set = {}
  if (hits.includes('cost') && amount) set.qty = +amount[1]
  // A clear direction gets a first proposal. The slider and undo stay with the user.
  if (hits.includes('light') && /太亮|暗一|调暗|刺眼|晃眼/.test(q)) set.light = 5
  if (hits[0] === 'tone') {
    const tone = toneNamed(q)
    if (tone >= 0) set.tone = tone
    else if (/[红绿橙紫粉]/.test(q)) return { title: '灯色', reply: `这个原型只准备了${genTones.map(t => t.name).join('、')}三种灯色，先从这几种里选。`, focus: 'none', blocks, set, next: [] }
  }
  if (adding) {
    const seen = new Set(open.blocks.map(genKey))
    const fresh = blocks.filter(b => !seen.has(genKey(b)))
    if (!fresh.length) return { ...open, reply: '这部分已经在界面里了。', next: [] }
    return { ...open, blocks: [...open.blocks, ...fresh], set, focus: open.focus, reply: `加上了${topics.map(t => t.title).join('和')}，和原来的数值联动。`, next: [] }
  }
  return { title: topics.map(t => t.title).slice(0, 2).join('、'), reply: topics.length > 1 ? '这几项我放在一起了。' + topics.slice(0, 2).map(t => say(t, set)).join('') : say(topics[0], set),
    focus: topics[0].focus, open: topics.some(t => t.open), blocks, set, next: topics[0].next }
}
// Accept only what the catalogue knows. This also runs on the local plans.
function genCheck(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.blocks)) return null
  const text = (v, n) => typeof v === 'string' ? v.trim().slice(0, atMost(n)) : ''
  const pick = (list, known, n) => [...new Set(Array.isArray(list) ? list : [])].filter(k => typeof k === 'string' && Object.hasOwn(known, k)).slice(0, n)
  const values = set => Object.fromEntries(Object.entries(set && typeof set === 'object' ? set : {})
    .filter(([k, v]) => Object.hasOwn(genParams, k) && Number.isFinite(v)).map(([k, v]) => [k, Math.min(genParams[k].max, Math.max(genParams[k].min, v))]))
  const used = new Set(), blocks = []
  for (const b of raw.blocks) {
    if (!b || blocks.length >= 7) continue
    let out = null
    if (b.type === 'controls') {
      const params = pick(b.params, genParams, 5).filter(k => !used.has(k))
      params.forEach(k => used.add(k))
      if (params.length) out = { type: b.type, params }
    } else if (b.type === 'metrics') {
      const ids = pick(b.ids, genMetrics, 4)
      if (ids.length) out = { type: b.type, ids }
    } else if (b.type === 'curve' && Object.hasOwn(genParams, b.x) && Object.hasOwn(genMetrics, b.y)) out = { type: b.type, x: b.x, y: b.y }
    else if (b.type === 'code') {
      const refs = pick(b.refs, genCode, 4)
      if (refs.length) out = { type: b.type, refs }
    } else if (b.type === 'board' && Object.hasOwn(genBoards, b.ref)) out = { type: b.type, ref: b.ref }
    else if (b.type === 'eyes') out = { type: b.type, edit: !!b.edit }
    else if (b.type === 'bars' || b.type === 'bom' || b.type === 'impact') out = { type: b.type }
    else if (b.type === 'locate') {
      const items = pick(b.items, genFocus, 5).filter(k => k !== 'none')
      if (items.length) out = { type: b.type, items }
    } else if (b.type === 'checks') {
      const items = (Array.isArray(b.items) ? b.items : []).map(s => text(s, 60)).filter(Boolean).slice(0, 5)
      if (items.length) out = { type: b.type, items }
    } else if (b.type === 'presets') {
      const items = (Array.isArray(b.items) ? b.items : []).filter(Array.isArray).map(([name, set]) => [text(name, 12), values(set)]).filter(([name, set]) => name && Object.keys(set).length).slice(0, 4)
      if (items.length) out = { type: b.type, items }
    }
    if (out && !blocks.some(x => genKey(x) === genKey(out) && x.type !== 'presets' && x.type !== 'checks')) blocks.push(out)
  }
  return { title: text(raw.title, 14) || '项目视图', reply: text(raw.reply, 220) || '界面已经准备好了。', focus: Object.hasOwn(genFocus, raw.focus) ? raw.focus : 'none',
    open: !!raw.open, blocks, set: values(raw.set), next: (Array.isArray(raw.next) ? raw.next : []).map(s => text(s, 22)).filter(Boolean).slice(0, 2) }
}
// Which colleagues can take a topic, and where its owner works.
const genRemit = { tone: [3], light: [3], face: [6, 3], power: [2], runtime: [2], cost: [1], tilt: [4, 3], bore: [4], inside: [4], code: [3], board: [2] }
const genPlaces = { 2: 'circuit', 3: 'firmware', 4: 'structure', 6: 'desktop' }
const genSubjects = q => {
  const hits = Object.keys(genTopics).filter(k => genRemit[k] && genTopics[k].test.test(q))
  // A line on the board is about the board, not about how much power there is.
  // Whether a smile uses more power is a question about power.
  if (hits.includes('power') && /费电|耗电/.test(q)) return ['power']
  return hits.includes('board') ? hits.filter(k => k !== 'power') : hits
}
// Which specialist answers for a panel.
function genOwner({ blocks }) {
  const has = t => blocks.some(b => b.type === t), uses = k => blocks.some(b => b.params?.includes(k))
  return has('bom') ? 1 : uses('light') || uses('tone') ? 3 : has('eyes') ? 6 : has('bars') || has('board') || uses('standby') || uses('capacity') ? 2 : has('code') && !uses('tilt') ? 3 : 4
}
let genSample
const genReady = window.claude?.use ? window.claude.use('sample').then(s => genSample = s, () => null) : Promise.resolve(null)
async function genAsk(q, open, state, signal) {
  const values = { ...state, toJSON: () => Object.fromEntries(Object.keys(genParams).map(k => [k, state[k]])) }
  const list = (o, f) => Object.entries(o).map(([k, v]) => `${k}: ${f(v)}`).join('; ')
  const answer = await genSample(`You compose a small task panel shown beside a 3D model in a hardware design workbench. The product is RoboCam, a monitor-top camera with LED eyes, three SC09 servos and an ESP32-S3.
Pick only the components that help with this request, usually 2 to 4, in reading order. Never write numbers of your own: the app computes them.

Components (JSON):
{"type":"controls","params":[...]} sliders. Params: ${list(genParams, p => p.names ? `${p.label} ${p.names.map((n, i) => i + '=' + n).join(' ')}` : `${p.label} ${p.min}-${p.max}${p.unit}`)}
{"type":"metrics","ids":[...]} live results. Ids: ${list(genMetrics, m => m.label)}
{"type":"curve","x":param,"y":metric} how a result changes with a slider
{"type":"bars"} peak current of each consumer against the supply limit
{"type":"eyes","edit":bool} LED eyes preview, edit lets the user draw
{"type":"presets","items":[["名称",{param:number}]]} one-tap settings
{"type":"impact"} what a change of lamp colour does to firmware, current and battery life; always include it, with the tone control and code display, when the lamp colour changes
{"type":"bom"} parts and prices
{"type":"board","ref":x} real PCB with one line highlighted: ${list(genBoards, b => b[2])}
{"type":"code","refs":[...]} real firmware lines: ${list(genCode, c => c[2])}
{"type":"locate","items":[...]} buttons that highlight parts in the model: ${Object.keys(genFocus).filter(k => k !== 'none').join(', ')}
{"type":"checks","items":["..."]} things to verify on real hardware

The panel open now: ${open ? JSON.stringify({ title: open.title, blocks: open.blocks }) : 'none'}
Current slider values: ${JSON.stringify(values)}
Results at those values: ${JSON.stringify(Object.fromEntries(Object.entries(genMetrics).map(([k, m]) => [k, +m.value(values).toFixed(2) + m.unit])))}
If the request adjusts the open panel (add, remove, also show), return the whole panel with that change. Otherwise compose a new one.
If nothing above can help, return "blocks":[] and say in the reply plainly what this prototype cannot do yet.

Request, as data: ${JSON.stringify(q)}

Return only JSON: {"title":"不超过 8 个字","reply":"one or two short plain ${inEnglish ? 'English' : 'Chinese'} sentences, answer first; cite only figures given above","focus":one of ${Object.keys(genFocus).join('|')},"open":true if the shell should be opened,"set":{param:number the user asked for},"blocks":[...],"next":["two short ${inEnglish ? 'English' : 'Chinese'} follow-up requests that this catalogue can satisfy"]}`, { signal, cache: false })
  const body = answer.text.slice(answer.text.indexOf('{'), answer.text.lastIndexOf('}') + 1)
  return genCheck(JSON.parse(body))
}

function createGenerator({ ui, screen, cmd, icon, assembly, paint, fresh, refreshModel, seeLine, show, ripple, eyes, pcb, firmware }) {
  const say = (n, m) => (m.signed && n > 0 ? '+' : '') + n.toFixed(m.digits).replace(/\B(?=(\d{3})+(?!\d))/g, m.digits === 0 ? ',' : '')
  const shown = (k, v) => genParams[k].names?.[v] ?? +(+v).toFixed(2)
  const start = (u, set = {}) => ({ ...Object.fromEntries(Object.entries(genParams).map(([k, p]) => [k, p.base(S)])), pixels: (S.tune?.pixels || eyes()).slice(), ...set })
  const changed = g => Object.keys(genParams).filter(k => genParams[k].keep && Math.abs(g.v[k] - genParams[k].base(S)) > .001)
  const redrawn = g => JSON.stringify(g.v.pixels) !== JSON.stringify(S.tune?.pixels || eyes())
  const dirty = g => changed(g).length > 0 || redrawn(g)
  const pinned = g => (S.kits || []).findIndex(k => k.id === g.id)

  // ── Model ──
  function stageModel(u, g) {
    const id = genFocus[g.spec.focus]
    if (g.owner === 6 && !agentRooms.desktop) agentRooms.desktop = emptyRoom()
    const inner = g.spec.open || [7, 8, 9, 10, 14].includes(id)
    fresh(u)
    if (inner) {
      u.muted = new Set(assembly.nodes.get(0).members.filter(i => [11, 12, 13].includes(assembly.nodes.get(assembly.owner(i)).part)))
      if (!g.v.explode) g.v.explode = 55
    }
    assembly.locate(u, id, false)
    u.explode = g.v.explode
    u.tilt = g.v.tilt
  }
  function close(u, repaint = true) {
    if (!u.gen) return
    roleOverride = null
    u.gen.abort?.abort()
    u.gen = null
    fresh(u)
    if (repaint) { paint(); updateAssistant(true) }
  }
  // ── Conversation ──
  function ask(q) {
    const u = ui(), old = u.gen?.spec ? u.gen : null
    if (u.gen && !u.gen.spec) {
      promptBox.value = q
      notify('小栈正在拼界面，请稍候')
      return true
    }
    const m = { q, a: '这次没有生成完，请再说一次。', ctx: old ? '界面 · ' + old.spec.title : 'RoboCam 整机', at: Date.now(), rev: S.rev, workspaceEvent: true }
    const abort = new AbortController(), project = pid
    const g = { id: old?.id || crypto.randomUUID(), host: old?.host || benchPlace(screen()), wait: true, abort, old, v: old?.v }
    for (const k of ['parts', 'viewMenu', 'spreadOpen', 'section', 'measure', 'drawing']) u[k] = false
    u.region = null
    u.gen = g
    const work = (async () => {
      let spec = null, source = '预设规则'
      await Promise.race([genReady, new Promise(r => setTimeout(r, 1500))])
      if (genSample) {
        const timer = setTimeout(() => abort.abort(), 40000)
        try {
          spec = await genAsk(q, old?.spec, old?.v || start(u), abort.signal)
          source = 'Claude 实时生成'
        } catch (e) {
          if (e?.code === 'not_granted') genSample = null
        } finally { clearTimeout(timer) }
      }
      if (!spec) spec = genCheck(genCompose(q, old?.spec, old?.v || start(u)))
      if (pid !== project || ui().gen !== g) return
      if (!spec?.blocks.length) {
        m.a = spec?.reply && source !== '预设规则' ? spec.reply : '现有组件拼不出这个界面。可以问亮度、表情、供电、续航、成本、角度、电路或固件。'
        return
      }
      m.a = spec.reply
      const same = old && spec.blocks.some(b => old.spec.blocks.some(o => genKey(o) === genKey(b)))
      g.id = same ? old.id : crypto.randomUUID()
      const known = same ? old.spec.blocks.map(genKey) : []
      g.ready = { spec, source, v: same ? { ...old.v, ...spec.set } : start(u, spec.set), known }
    })()
    g.turn = m
    turnWork.set(m, work)
    paint()
    postTurn(m)
    return true
  }
  function sync() {
    const u = ui(), g = u.gen
    if (!g?.wait) return
    if (!g.ready) {
      // Answered without a panel: put the previous one back.
      if (!pendingTurns.has(g.turn)) {
        u.gen = g.old
        if ($('.elCad')) paint()
      }
      return
    }
    const { spec, source, v, known } = g.ready
    // The panel names the colleague who answered.
    Object.assign(g, { spec, owner: g.turn.speaker || genOwner(spec), source, v, ready: null, wait: false, old: null, fresh: spec.blocks.filter(b => !known.includes(genKey(b))).map(genKey) })
    u.gens = [...(u.gens || []).filter(x => x.id !== g.id), g].slice(-4)
    // A function stays in the place where it was asked for. Only one that needs the model
    // moves, to the structure.
    const solid = spec.open || spec.blocks.some(b => b.type === 'locate' || b.params?.some(p => ['bore', 'tilt', 'explode'].includes(p)))
    if (solid && benchScreens[g.host].eng !== 3) g.host = 'structure'
    // Cost is about the whole product, whichever place the question came from.
    else if (spec.blocks.some(b => b.type === 'bom')) g.host = 'home'
    stageModel(u, g)
    if (screen() !== g.host) show(g.host)
    else if ($('.elCad')) paint()
    if (known.length) $('.gnNew')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    g.fresh = []
    composer()
    queueMicrotask(() => updateAssistant(true))
  }
  // ── Components ──
  const row = k => {
    const p = genParams[k], v = ui().gen.v[k]
    if (p.names) return `<div class="gnSlider"><span>${p.label}</span><output data-out="${k}">${shown(k, v)}</output><div class="gnChips gnTones">${genTones.map((t, i) => `<button type="button" data-tone="${i}" class="${i === v ? 'chosen' : ''}" aria-pressed="${i === v}"><i style="background:${t.hex}"></i>${t.name}</button>`).join('')}</div></div>`
    return `<label class="gnSlider"><span>${p.label}${p.hint ? `<small>${p.hint}</small>` : ''}</span><output data-out="${k}">${shown(k, v)} ${p.unit}</output>
      <input type="range" data-param="${k}" min="${p.min}" max="${p.max}" step="${p.step}" value="${v}" aria-label="${p.label}"></label>`
  }
  const draw = {
    controls: b => b.params.map(row).join(''),
    metrics: (b, v) => `<div class="gnMetrics">${b.ids.map(id => {
      const m = genMetrics[id], n = m.value(v)
      return `<div class="${id === 'margin' ? n < 0 ? 'bad' : 'good' : ''}"><small>${m.label}</small><strong>${say(n, m)}<em>${m.unit}</em></strong>${m.note ? `<small>${m.note}</small>` : ''}</div>`
    }).join('')}</div>`,
    presets: b => `<div class="gnChips">${b.items.map(([name, set], i) => `<button type="button" data-preset="${i}" class="${Object.entries(set).every(([k, n]) => Math.abs(ui().gen.v[k] - n) < .001) ? 'chosen' : ''}">${esc(name)}</button>`).join('')}</div>`,
    bars(b, v) {
      const rows = [['舵机', v.moving], ['主控', .35], ['灯板', genMetrics.ledCurrent.value(v) / 1000]], total = genMetrics.peak.value(v)
      const max = Math.max(total, v.supply) * 1.08, over = total > v.supply
      return `<div class="gnBars ${over ? 'over' : ''}" role="img" aria-label="峰值 ${total.toFixed(2)} A，供电上限 ${v.supply} A"><div class="gnStack">${rows.map(([, n], i) => `<i class="s${i}" style="width:${n / max * 100}%"></i>`).join('')}<b style="left:${v.supply / max * 100}%"></b></div>
        <p>${rows.map(([name, n], i) => `<span><i class="s${i}"></i>${name} ${n.toFixed(2)} A</span>`).join('')}</p><p class="gnVerdict">${over ? '超过供电上限，需要减少同时动作的舵机，或换更大的电源。' : '峰值在供电上限以内。'}</p></div>`
    },
    curve(b, v) {
      const p = genParams[b.x], m = genMetrics[b.y], W = 316, H = 128
      const pts = Array.from({ length: 41 }, (_, i) => { const x = p.min + (p.max - p.min) * i / 40; return [x, m.value({ ...v, [b.x]: x })] })
      const top = Math.max(...pts.map(q => q[1])) * 1.1 || 1, low = Math.min(0, ...pts.map(q => q[1]))
      const X = x => 8 + (x - p.min) / (p.max - p.min) * (W - 16), Y = y => H - 22 - (y - low) / (top - low) * (H - 46)
      const x = X(v[b.x]), y = Y(m.value(v))
      return `<svg class="gnCurve" viewBox="0 0 ${W} ${H}" role="img" aria-label="${m.label}随${p.label}变化"><path class="axis" d="M8 ${H - 22}H${W - 8}"/><path class="line" d="M${pts.map(q => X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1)).join('L')}"/>
        <path class="mark" d="M${x} ${H - 22}V${y}"/><circle cx="${x}" cy="${y}" r="5"/><text x="${Math.min(W - 44, Math.max(44, x))}" y="${Math.max(13, y - 11)}" text-anchor="middle">${say(m.value(v), m)} ${m.unit}</text>
        <text class="low" x="8" y="${H - 5}">${p.min}</text><text class="low" x="${W / 2}" y="${H - 5}" text-anchor="middle">${p.label}</text><text class="low" x="${W - 8}" y="${H - 5}" text-anchor="end">${p.max} ${p.unit}</text></svg>`
    },
    eyes(b, v) {
      const glow = .22 + .78 * Math.min(1, Math.sqrt(v.light / 80))
      const eye = () => `<div class="gnEye">${v.pixels.map((n, i) => b.edit ? `<button type="button" data-pixel="${i}" class="${n ? 'on' : ''}" style="--v:${n * glow}" aria-label="第 ${Math.floor(i / 6) + 1} 行第 ${i % 6 + 1} 列" aria-pressed="${n > 0}"></button>` : `<i class="${n ? 'on' : ''}" style="--v:${n * glow}"></i>`).join('')}</div>`
      return `<div class="gnFace" style="--lamp:${genTones[v.tone].hex}">${eye()}<span></span>${eye()}</div>${b.edit ? `<div class="gnChips">${['微笑', '眨眼', '注视'].map((t, i) => `<button type="button" data-face="${i}">${t}</button>`).join('')}<button type="button" data-face="-1">清空</button></div>` : ''}`
    },
    // What the colour reaches outside the model, before and after.
    impact(b, v) {
      const g = ui().gen, from = { ...v, ...(g.was || { tone: genTone(S), light: S.tune?.light ?? 14 }) }, a = genTones[from.tone], z = genTones[v.tone]
      if (from.tone === v.tone && from.light === v.light) return '<h5>连带影响</h5><p class="gnSame">和现在一样，没有别的要改。</p>'
      const line = (name, note, value, low) => `<div><span>${name}<small>${note}</small></span><b class="${low ? 'low' : ''}">${value}</b></div>`
      const step = (m, unit, digits = 0) => { const [p, q] = [from, v].map(m), [x, y] = [p, q].map(n => n.toFixed(digits)); return x === y || Math.abs(q / p - 1) < .01 ? `${x} ${unit}，基本不变` : `${x} → ${y} ${unit}` }
      const sum = t => t.mix.reduce((p, q) => p + q, 0), even = Math.max(1, Math.round(from.light * sum(a) / sum(z))), wrote = g.was && !dirty(g)
      const lines = (a !== z) + (from.light !== v.light)
      return `${a !== z && even !== from.light ? `<h5>亮度怎么取</h5><div class="gnChips">${[[from.light, '亮度值不变'], [even, sum(z) > sum(a) ? '抵消多出的耗电' : '耗电和原来一样']].map(([n, why]) => `<button type="button" data-light="${n}" class="${v.light === n ? 'chosen' : ''}" aria-pressed="${v.light === n}">${n}，${why}</button>`).join('')}</div>` : ''}<h5 class="gnPickHead">连带影响<small>电流和续航是估算，没有实测</small></h5><div class="gnRows gnImpact">
        ${line('固件', wrote ? '改动写进草稿了，还没有编译' : a === z ? '改亮度上限' : a.mix[0] ? '灯色写死在代码里' : '红灯在代码里写死为 0', wrote ? `已改 ${lines} 行` : `要改 ${lines} 行`)}
        ${line('待机电流', '眼睛平时也亮着', step(genIdle, 'mA'))}
        ${line('灯板电流', '微笑提醒的时候', step(genMetrics.ledCurrent.value, 'mA'))}
        ${S.power ? line('续航', `${v.capacity} mAh 电池`, step(genMetrics.runtime.value, '小时', 1)) : ''}
        ${line('灯板和走线', '每颗灯珠里本来就有红绿蓝三种灯', '不用改', true)}
        ${sum(z) * v.light > sum(a) * from.light ? line('晚上刺不刺眼', '比原来亮，要拿实物看', '待检查', true) : ''}</div>
        ${wrote && a !== z ? cmd('gnsee', '在固件里看这一行', 'gnSee') : ''}`
    },
    bom: (b, v) => `<div class="gnRows">${genParts.map(([name, note, price]) => `<div><span>${name}<small>${note}</small></span><b class="${price == null ? 'low' : ''}">${price == null ? '待询价' : '¥' + say(price * v.qty, { digits: v.qty > 1 ? 0 : 2 })}</b></div>`).join('')}</div>`,
    code: (b, v) => b.refs.map(ref => {
      const [file, line, name, n = 1] = genCode[ref]
      const text = firmware[file].split('\n').slice(line - 1, line - 1 + n).map(s => n > 1 ? s : s.trim())
      const lit = ref === 'light' && v.light !== 14, hue = ref === 'display' && v.tone !== genFirst
      const line1 = (s, no, c = '') => `<code class="${c}"><i>${no}</i>${esc(s.replace(/\s*\/\/.*/, ''))}</code>`
      if (hue) return `<div class="gnCode gnWrap"><h5>${name}<small>${file}</small></h5><pre>${line1(text[0], '-', 'del')}${line1(genPaint(text[0], v.tone), '+', 'add')}</pre></div>`
      return `<div class="gnCode"><h5>${name}<small>${file}</small></h5><pre>${text.map((s, i) => lit && !i ? line1(s, '-', 'del') + line1(s.replace(/= *\d+/, '= ' + v.light), '+', 'add') : line1(s, line + i)).join('')}</pre></div>`
    }).join(''),
    board: b => `<div class="gnBoard"><canvas data-board="${b.ref}" role="img" aria-label="${genBoards[b.ref][2]}线路"></canvas><div class="gnChips">${Object.entries(genBoards).map(([k, x]) => `<button type="button" data-net="${k}" class="${k === b.ref ? 'chosen' : ''}">${x[2]}</button>`).join('')}</div></div>`,
    locate: b => `<div class="gnChips">${b.items.map(k => `<button type="button" data-focus="${k}" class="${ui().gen.spec.focus === k ? 'chosen' : ''}">${{ lens: '前面板', shell: '外壳', clip: '背夹', tilt: '俯仰舵机', leds: '灯板', mainboard: '主控板', sides: '侧面舵机', base: '背夹舵机', camera: '摄像头' }[k]}</button>`).join('')}</div>`,
    checks: b => `<h5>实物上要核对</h5><div class="gnChecks">${b.items.map((s, i) => `<label><input type="checkbox" data-tick="${i}" ${ui().gen.ticks?.includes(s) ? 'checked' : ''}><span>${esc(s)}</span></label>`).join('')}</div>`,
  }
  const names = { controls: '调节项', metrics: '数值', presets: '预设', impact: '连带影响', bars: '供电对比', curve: '曲线', eyes: '灯板预览', bom: '用料清单', code: '固件', board: '电路板', locate: '定位', checks: '核对项' }
  function overlay(u) {
    const g = u.gen
    if (!g || screen() !== g.host) return ''
    if (g.wait && !g.old) return '<div class="gnPanel cadFloat gnWaiting" role="status"><p>正在拼界面…</p><i></i><i></i><i></i></div>'
    const show = g.wait ? g.old : g, { spec } = show
    return `<section class="gnPanel cadFloat ${g.wait ? 'gnBusy' : ''}" aria-label="${esc(spec.title)}" ${g.wait ? 'inert' : ''}><div class="gnHead"><h3>${esc(spec.title)}</h3><button type="button" class="gnOwner" data-c="lab-gntalk" title="和负责这个界面的同事聊"><i style="background:${agentColors[show.owner]}"></i>${show.owner === 1 ? '系统架构师' : roles[show.owner]}</button>
      <button type="button" data-c="lab-gnpin" class="${pinned(show) >= 0 ? 'chosen' : ''}" aria-pressed="${pinned(show) >= 0}">${pinned(show) >= 0 ? '已留下' : '留下'}</button></div>
      <div class="gnBody">${spec.blocks.map((b, i) => `<div class="gnBlock ${show.fresh?.includes(genKey(b)) ? 'gnNew' : ''}" style="--i:${Math.max(0, show.fresh?.indexOf(genKey(b)) ?? 0)}" data-block="${i}"><div class="gnLive">${g.wait ? '' : draw[b.type](b, show.v)}</div>
        <button type="button" class="gnDrop" data-c="lab-gndrop:${i}" aria-label="移除${names[b.type]}" title="移除${names[b.type]}">${I('X', 13)}</button></div>`).join('')}
        <p class="gnSource">${show.source}，数值由项目数据和厂商资料估算</p></div>
      <div class="gnFoot" ${!g.wait && dirty(show) ? '' : 'hidden'}><span></span>${cmd('gnreset', '还原')}${cmd('gnapply', '应用到项目', 'cadPrimary')}</div></section>`
  }
  function board(canvas) {
    const [n, net] = genBoards[canvas.dataset.board], b = pcb[n], c = canvas.getContext('2d')
    const xs = b.outline.map(p => p[0]), ys = b.outline.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys)
    const w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, W = canvas.clientWidth, scale = Math.min((W - 16) / w, 270 / h), H = h * scale + 16, d = devicePixelRatio || 1
    canvas.style.height = H + 'px'
    canvas.width = W * d; canvas.height = H * d
    c.setTransform(d * scale, 0, 0, d * scale, d * ((W - w * scale) / 2 - x0 * scale), d * (8 - y0 * scale))
    c.lineCap = c.lineJoin = 'round'
    c.beginPath(); b.outline.forEach(p => c.lineTo(...p)); c.closePath()
    c.fillStyle = '#17333a'; c.fill()
    const trace = on => { for (const [name, , x, y, x1, y1, size] of b.tracks) {
      if ((name === net) !== on) continue
      c.strokeStyle = on ? '#ffca3d' : '#5f8f8f55'; c.lineWidth = Math.max((on ? 2.4 : .6) / scale, size * .9)
      c.beginPath(); c.moveTo(x, y); c.lineTo(x1, y1); c.stroke()
    } }
    trace(false)
    const tags = []
    for (const [name, , x, y, angle, pads] of b.chips) {
      c.save(); c.translate(x, y); c.rotate(angle * Math.PI / 180)
      let on = false
      for (const [, px, py, pw, ph, rot, padNet] of pads) {
        const hit = padNet === net; on ||= hit
        c.save(); c.translate(px, py); c.rotate(-rot * Math.PI / 180); c.fillStyle = hit ? '#ffca3d' : '#9fb7ad88'; c.fillRect(-pw / 2, -ph / 2, pw, ph); c.restore()
      }
      c.restore()
      if (on && !/^[CR]\d/.test(name)) tags.push([name, x, y])
    }
    trace(true)
    if (n === 0) for (const [name, x, y] of tags) {
      const size = 11 / scale; c.font = `600 ${size}px sans-serif`; const tw = c.measureText(name).width + size * .8
      c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x - tw / 2, y - size * .75, tw, size * 1.5, size * .35); c.fill()
      c.fillStyle = '#14252a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, x, y)
    }
  }
  function update(skip) {
    const u = ui(), g = u.gen
    $$('.gnBlock').forEach(el => {
      const b = g.spec.blocks[+el.dataset.block], live = el.querySelector('.gnLive')
      if (!b || ['checks', 'board', 'locate'].includes(b.type)) return
      if (b.type === 'controls') for (const k of b.params) {
        el.querySelector(`[data-out="${k}"]`).textContent = shown(k, g.v[k]) + ' ' + genParams[k].unit
        el.querySelectorAll('[data-tone]').forEach(t => { const on = +t.dataset.tone === g.v.tone; t.classList.toggle('chosen', on); t.setAttribute('aria-pressed', on) })
        const input = el.querySelector(`[data-param="${k}"]`)
        if (input && input !== skip) input.value = g.v[k]
      } else {
        const at = document.activeElement?.closest('.gnLive') === live ? [...live.querySelectorAll('button')].indexOf(document.activeElement) : -1
        live.innerHTML = draw[b.type](b, g.v)
        if (at >= 0) live.querySelectorAll('button')[at]?.focus({ preventScroll: true })
      }
    })
    const foot = $('.gnFoot')
    if (foot) {
      foot.hidden = !dirty(g)
      foot.querySelector('span').textContent = [...changed(g).map(k => genParams[k].label), ...(redrawn(g) ? ['表情'] : [])].join('、') + '有改动'
    }
    u.explode = g.v.explode
    u.tilt = g.v.tilt
    refreshModel()
  }
  function bind(u) {
    const g = u.gen, panel = $('.gnPanel')
    if (!g || g.wait || !panel) return
    panel.querySelectorAll('canvas[data-board]').forEach(board)
    panel.oninput = e => {
      const k = e.target.dataset.param
      if (k) { g.v[k] = +e.target.value; update(e.target) }
    }
    panel.onchange = e => {
      if (e.target.dataset.tick == null) return
      const item = g.spec.blocks[+e.target.closest('.gnBlock').dataset.block].items[+e.target.dataset.tick]
      g.ticks = (g.ticks || []).filter(s => s !== item)
      if (e.target.checked) g.ticks.push(item)
    }
    panel.addEventListener('click', e => {
      const t = e.target.closest('button')
      if (!t || t.dataset.c) return
      const b = g.spec.blocks[+t.closest('.gnBlock')?.dataset.block], { preset, pixel, face, net, focus, tone, light } = t.dataset
      if (preset != null) Object.assign(g.v, b.items[+preset][1])
      else if (tone != null) g.v.tone = +tone
      else if (light != null) g.v.light = +light
      else if (pixel != null) g.v.pixels[+pixel] = g.v.pixels[+pixel] ? 0 : 1
      else if (face != null) g.v.pixels = +face < 0 ? Array(36).fill(0) : eyes(+face)
      else if (net) { b.ref = net; paint(); return }
      else if (focus) { g.spec.focus = focus; g.spec.open = true; stageModel(u, g); paint(); return }
      else return
      update()
    })
    const foot = $('.gnFoot')
    if (foot && !foot.hidden) update()
  }
  function command(k, arg) {
    const u = ui(), g = u.gen
    if (!k.startsWith('gn')) {
      // The tree, manual edit and lasso need the same space, so they take over.
      if (g && ['parts', 'manual', 'lasso', 'explode', 'slice', 'home', 'cadmode'].includes(k)) close(u, false)
      return false
    }
    if (k === 'gnkit') {
      if (g?.wait || u.power) { notify(u.power ? '请先应用或放弃这次修改' : '小栈正在拼界面，请稍候'); return true }
      const next = list().find(x => x.id === arg)
      if (!next) return true
      u.gen = next
      roleOverride = null
      stageModel(u, next)
      show(next.host)
      if (next.owner === 1) { roleOverride = 1; syncChrome(); updateAssistant(true) }
      return true
    }
    if (!g) return true
    if (k === 'gnclose') { u.gens = (u.gens || []).filter(x => x !== g && x !== g.old); roleOverride = null; close(u); return true }
    if (g.wait) return true
    if (k === 'gntalk') { roleOverride = g.owner; chat(); return true }
    if (k === 'gnnext') { window.setTimeout(() => ask2(g.spec.next[+arg])); return true }
    if (k === 'gndrop') {
      g.spec.blocks.splice(+arg, 1)
      if (!g.spec.blocks.length) { close(u); return true }
    }
    if (k === 'gnpin') {
      const at = pinned(g)
      remember()
      S.kits = (S.kits || []).slice()
      if (at >= 0) S.kits.splice(at, 1)
      else {
        const set = Object.fromEntries(Object.keys(genParams).filter(p => !genParams[p].keep && g.v[p] !== genParams[p].base(S)).map(p => [p, g.v[p]]))
        S.kits = [...S.kits, { id: g.id, title: g.spec.title, host: g.host, source: g.source, set, spec: structuredClone(g.spec) }].slice(-5)
      }
      save()
    }
    if (k === 'gnsee') { seeLine(genCode.display); return true }
    if (k === 'gnreset') g.v = { ...g.v, ...Object.fromEntries(Object.keys(genParams).filter(p => genParams[p].keep).map(p => [p, genParams[p].base(S)])), pixels: (S.tune?.pixels || eyes()).slice() }
    if (k === 'gnapply') {
      const done = [...changed(g).map(p => `${genParams[p].label} ${shown(p, genParams[p].base(S))} → ${shown(p, g.v[p])} ${genParams[p].unit}`.trim()), ...(redrawn(g) ? ['重画表情'] : [])]
      if (!done.length) return true
      const touched = changed(g), drew = redrawn(g), pixels = drew ? g.v.pixels.slice() : S.tune?.pixels
      remember()
      invalidate()
      g.was = { tone: genTone(S), light: S.tune?.light ?? 14 }
      S.sec = g.v.hold
      S.tune = { ...S.tune, light: g.v.light, color: g.v.tone ? genTones[g.v.tone].key : undefined, ...(pixels && { pixels }) }
      // The software keeps its own 8 × 8 source; a drawing made on the lamps replaces it.
      if (drew) S.soft = { ...S.soft, rows: undefined }
      if (Math.abs(g.v.bore - genParams.bore.base(S)) > .001) S.cadEdits = { ...S.cadEdits, bore: +(g.v.bore - 6.6).toFixed(2) }
      S.reason = done.join('，')
      credit()
      save()
      ripple([...touched, ...(drew ? ['pixels'] : [])])
      notify('已应用到草稿，可撤销')
    }
    paint()
    updateAssistant(true)
    return true
  }
  // Kept panels come back from the project, the rest live until the page closes.
  function list() {
    const u = ui()
    for (const kit of S.kits || []) {
      const spec = !(u.gens || []).some(g => g.id === kit.id) && genCheck(kit.spec)
      if (spec) u.gens = [...(u.gens || []), { id: kit.id, host: benchScreens[kit.host] && !benchScreens[kit.host].host ? kit.host : 'home', spec, owner: genOwner(spec), source: kit.source, v: start(u, kit.set), wait: false, fresh: [] }]
    }
    return (u.gens || []).filter(g => g.spec)
  }
  const ask2 = q => q && window.dispatchEvent(new CustomEvent('workbench-ask', { detail: q }))
  const prompts = (u, most) => u.gen.wait ? '' : (u.gen.spec.next || []).slice(0, most).map((s, i) => cmd('gnnext:' + i, esc(s), 'ideaChip')).join('')
  const edits = (u, base) => u.gen?.v && !u.gen.wait ? { ...base, bore: +(u.gen.v.bore - 6.6).toFixed(2) } : base
  // The lamp colour on the model: the one being tried, or the project's.
  const hue = u => genTones[u.gen?.v?.tone ?? genTone(S)].hex
  return { list, hue, curve: draw.curve, dirty: u => !!u.gen?.v && (!!u.gen.wait || changed(u.gen).length > 0 || redrawn(u.gen)), can: q => !!genSample || !!genCompose(q, null, start(ui())), ask, sync, overlay, bind, command, prompts, edits, close }
}
