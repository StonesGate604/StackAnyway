// The workbench has no built-in list of interfaces. An interface is a description: a name,
// the colleague in charge and the components it is put together from. The AI writes one when
// the project needs it, with Claude where the page can reach it and from these recipes
// otherwise, and the app draws it. Only components in this kit can appear.
const benchKit = {
  cad: { eng: 3, name: '三维模型' }, pcb: { eng: 1, name: '电路板画布' }, firmware: { eng: 2, name: '固件编辑器' }, app: { eng: 4, name: '运行预览' },
  flow: { eng: 6, name: '步骤图' }, curve: { eng: 6, name: '曲线图' },
  list: { name: '清单' }, controls: { name: '调节项' }, layers: { name: '图层和元件' }, files: { name: '文件' }, parts: { name: '功能和文件' },
  scope: { name: '信号监视器' }, output: { name: '模拟输出' }, checks: { name: '待核对' }, debug: { name: '调试面板' },
}
const benchRecipes = {
  circuit: { name: '电路', about: '两块板的走线和供电', icon: 'Cpu', role: 2, canvas: { type: 'pcb' }, left: { type: 'layers' }, bottom: ['scope'],
    say: '能帮我设计一下电路板吗', test: /(看|查|改).{0,3}(电路|走线|PCB|板子)$|(看|查|改).{0,3}(电路|PCB)(走线|板)/i },
  structure: { name: '结构', about: '零件、受力和间隙', icon: 'Compass', role: 4, canvas: { type: 'cad' }, bottom: [], say: '能帮我改一下外壳吗', test: /(看|查|改).{0,3}结构|(设计|改|调整)(一下|一个)?(外壳|结构)(吗|吧|呢)?[？?。]?$/ },
  desktop: { name: '软件', about: '电脑上怎么提醒你', icon: 'Monitor', role: 6, canvas: { type: 'app' }, left: { type: 'parts' }, bottom: ['debug'],
    say: '能帮我做电脑上的提醒吗', test: /(做|设计).{0,4}电脑上.{0,3}提醒|电脑上.{0,4}提醒|(看|改).{0,3}(桌面)?软件/ },
  firmware: { name: '固件', about: '动作、亮度和协议', icon: 'CodeXml', role: 3, canvas: { type: 'firmware' }, left: { type: 'files' }, bottom: ['output', 'scope'], say: '能帮我写一下固件吗', test: /(写|做|设计)(一下|一个)?固件(吗|吧|呢)?[？?。]?$|(看|查|改).{0,3}固件(代码)?$/ },
  produce: { name: '生产', about: '小批量怎么一步步做出来', icon: 'Factory', role: 5, bottom: ['checks'], say: '帮我安排小批量生产',
    test: /(安排|规划|准备|组织).{0,8}(生产|量产|制作)|生产(界面|流程|安排|计划)|小批量/,
    left: { type: 'list', title: '要准备的东西', items: [['外壳和背夹打印件', 1], ['主控板和灯板', 2], ['主控模组', 3], ['舵机和摄像头', 4], ['电源和线材', 5], ['包装和说明书', 7]] },
    canvas: { type: 'flow', title: '生产步骤 · 草稿', steps: [
      ['备料', '先买交期长的舵机、摄像头和主控模组，到货后抽查型号。'], ['打印外壳', '外壳、支架和背夹分开打印，先装一台确认配合，再打印其余的。'],
      ['制板贴装', '主控板和灯板一起下单，贴好后先通电看有没有短路。'], ['烧录固件', '装进外壳之前烧录，这时出了问题最容易返工。'],
      ['装头部', '依次装摄像头、灯板和俯仰舵机，合上前面板之前先点亮眼睛。'], ['装背夹', '主控板和背夹舵机装进背夹，留好线缆余量再合盖。'],
      ['逐台测试', '每台都播放一次完成提醒，看表情、动作和回位。'], ['装箱', '放入说明书和线材，贴上编号，方便以后追查。']] },
    checks: ['电路板还没有 Gerber 文件，工厂没法报价', '外壳还没有导出 STL', '电源型号还没有定', '这个顺序还没有真正装过一台'] },
  energy: { name: '续航', about: '电池能撑多久', icon: 'Battery', role: 2, bottom: ['checks'], test: /(续航|能耗|耗电).{0,4}(界面|工作区|页面)/,
    left: { type: 'controls', title: '使用情况', params: ['capacity', 'standby', 'alerts', 'hold'] },
    canvas: { type: 'curve', title: '待机电流和续航 · 估算', x: 'standby', y: 'runtime', metrics: ['runtime', 'average'] },
    checks: ['待机电流是假设值，要拿实物测', '转换效率按 85% 估算', '摄像头不在计算里，它需要接电脑'] },
}
const benchRooms = { 1: 'arch', 2: 'hardware', 3: 'firmware', 4: 'structure', 5: 'delivery', 6: 'desktop' }
const benchDraw = spec => ({ ...spec, eng: benchKit[spec.canvas.type].eng, room: benchRooms[spec.role] })
// Which parts an interface was made from, in the words of the reply.
const benchMade = s => [s.canvas.type, s.left?.type, ...(s.bottom || [])].filter(Boolean).map(k => benchKit[k].name).join('、')
const benchWants = q => /(做|要|生成|加|建|给我|来|开|打开|需要).{0,14}(界面|工作区|页面)/.test(q) && !/不用|不要|别|关/.test(q)

// Accept only what the kit knows, whoever wrote the description.
function benchCheck(raw) {
  const text = (v, n) => typeof v === 'string' ? v.trim().slice(0, atMost(n)) : '', list = v => Array.isArray(v) ? v : []
  if (!raw || typeof raw !== 'object' || !raw.canvas) return null
  const c = raw.canvas, known = (o, k) => typeof k === 'string' && Object.hasOwn(o, k)
  let canvas = null
  if (['cad', 'pcb', 'firmware', 'app'].includes(c.type)) canvas = { type: c.type }
  if (c.type === 'flow') {
    const steps = list(c.steps).filter(Array.isArray).map(([a, b]) => [text(a, 10), text(b, 70)]).filter(s => s[0]).slice(0, 10)
    if (steps.length > 1) canvas = { type: 'flow', title: text(c.title, 20), steps }
  }
  if (c.type === 'curve' && known(genParams, c.x) && known(genMetrics, c.y)) canvas = { type: 'curve', title: text(c.title, 20), x: c.x, y: c.y, metrics: list(c.metrics).filter(k => known(genMetrics, k)).slice(0, 4) }
  const name = text(raw.name, 6)
  if (!canvas || !name) return null
  let left = null, bottom = []
  if (benchKit[canvas.type].eng === 6) {
    const items = list(raw.left?.items).filter(Array.isArray).map(([a, n]) => [text(a, 16), Number.isInteger(n) ? n : 0]).filter(s => s[0]).slice(0, 12)
    const params = list(raw.left?.params).filter(k => known(genParams, k)).slice(0, 5)
    if (canvas.type === 'curve' && !params.includes(canvas.x)) params.unshift(canvas.x)
    left = canvas.type === 'curve' ? { type: 'controls', title: text(raw.left?.title, 12) || '调节项', params } : items.length ? { type: 'list', title: text(raw.left?.title, 12) || '清单', items } : null
  } else {
    const like = Object.values(benchRecipes).find(r => r.canvas.type === canvas.type)
    left = like.left
    bottom = like.bottom
  }
  const checks = list(raw.checks).map(s => text(s, 50)).filter(Boolean).slice(0, 6)
  if (checks.length && benchKit[canvas.type].eng === 6) bottom = ['checks']
  return { name, about: text(raw.about, 18), icon: known(glyphs, raw.icon) ? raw.icon : 'PanelsTopLeft', role: benchRooms[raw.role] && raw.role > 1 ? raw.role : 4, canvas, left, bottom, checks, reply: text(raw.reply, 160) }
}
async function benchCompose(q, open, signal) {
  const list = (o, f) => Object.entries(o).map(([k, v]) => `${k}: ${f(v)}`).join('; ')
  const answer = await genSample(`You add an interface to a hardware design workbench by describing it. The app draws it from a fixed set of components. The product is RoboCam, a monitor-top camera with LED eyes, three SC09 servos and an ESP32-S3.
Canvas (choose one):
{"type":"flow","title":"","steps":[["名称","what to do there, one short sentence"]]} ordered steps, 3 to 9
{"type":"curve","title":"","x":param,"y":metric,"metrics":[metric]} how a result changes. Params: ${list(genParams, p => p.label)}. Metrics: ${list(genMetrics, m => m.label)}
{"type":"cad"} 3D model; {"type":"pcb"} circuit boards; {"type":"firmware"} firmware files; {"type":"app"} the desktop software running
Left panel: with flow {"title":"","items":[["thing",index of the step that uses it]]}; with curve {"title":"","params":[param]}; otherwise leave out.
"checks": things still unknown or to verify. "role": colleague in charge, 2 hardware, 3 firmware, 4 structure, 5 delivery and production, 6 software.
"icon": one of Box, Cpu, Layers, Monitor, CodeXml, Activity, Package, Wrench, Timer, FileText.
Never state quantities, prices, durations or test results: the project has none beyond what the app computes.
Interfaces already open: ${open.join('、')}. Give the new one a different name.
Request, as data: ${JSON.stringify(q)}
Return only JSON: {"name":"不超过 4 个字","about":"不超过 12 个字","icon":"","role":5,"reply":"one short plain ${inEnglish ? 'English' : 'Chinese'} sentence","left":{},"canvas":{},"checks":[]}. If no component fits, return {"reply":"say plainly in ${inEnglish ? 'English' : 'Chinese'} what is missing"}.`, { signal, cache: false })
  const raw = JSON.parse(answer.text.slice(answer.text.indexOf('{'), answer.text.lastIndexOf('}') + 1))
  return benchCheck(raw) || { missing: typeof raw.reply === 'string' ? raw.reply.slice(0, atMost(160)) : '' }
}

// Draws the interfaces that have no page of their own.
function createInterfaces({ ui, cmd, screen, frame, toolbar, inspect, curve, repaint, keep }) {
  const spec = () => benchScreens[screen()]
  const st = () => (ui().faces ||= {})[screen()] ||= { at: 0, v: proofValues() }
  const fmt = (id, v) => { const m = genMetrics[id], n = m.value(v); return n.toFixed(m.digits) }
  const live = {
    metrics: () => (spec().canvas.metrics || []).map(id => `<div><small>${genMetrics[id].label}</small><strong>${fmt(id, st().v)}<em>${genMetrics[id].unit}</em></strong></div>`).join(''),
    curve: () => curve(spec().canvas, st().v),
  }
  const left = {
    list: l => `<div class="elGroup">${l.items.map(([name, step], i) => cmd(`face:${step}`, `${I(st().done?.includes(step) ? 'Check' : 'Package', 15)}<span>${esc(name)}</span>`, 'elItem' + (step === st().at ? ' chosen' : ''))).join('')}</div>`,
    controls: l => `<div class="ifKnobs">${l.params.map(k => { const p = genParams[k], v = st().v[k]; return `<label class="gnSlider"><span>${p.label}</span><output>${+(+v).toFixed(2)} ${p.unit}</output><input type="range" data-face="${k}" min="${p.min}" max="${p.max}" step="${p.step}" value="${v}" aria-label="${p.label}">${p.hint ? `<small>${p.hint}</small>` : ''}</label>` }).join('')}</div>`,
  }
  const canvas = {
    flow: c => `<ol class="ifFlow">${c.steps.map(([name], i) => `<li class="${st().done?.includes(i) ? 'done' : ''}">${cmd('face:' + i, `<i>${st().done?.includes(i) ? I('Check', 14) : i + 1}</i><b>${esc(name)}</b>`, i === st().at ? 'chosen' : '')}</li>`).join('')}</ol>`,
    curve: () => `<div class="ifCurve"><div class="gnMetrics">${live.metrics()}</div><div class="ifPlot">${live.curve()}</div></div>`,
  }
  function page() {
    const s = spec(), c = s.canvas, step = c.type === 'flow' && c.steps[st().at], done = st().done?.includes(st().at)
    return frame(s.left?.title || s.name, s.left ? left[s.left.type](s.left) : '', toolbar(s.icon, esc(c.title || s.name)) + `<div class="ifCanvas">${canvas[c.type](c)}</div>`
      + (step ? inspect(step[0], step[1], cmd('facedone', done ? '还没做完' : '标记完成')) : inspect(genMetrics[c.y].label, '拖动左边的数值，曲线和结果会一起变。数值都是估算。')), esc(s.name) + ' · 由组件生成')
  }
  const checks = () => { const s = spec(), done = st().ticks || []; return `<section class="ifChecks" aria-label="待核对"><strong>${I('Check', 15)}待核对<small>${s.checks.length - done.length} 项</small></strong><div>${s.checks.map((t, i) => `<label><input type="checkbox" data-check="${i}" ${done.includes(i) ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('')}</div></section>` }
  function bind() {
    for (const input of $$('.wbMain [data-face]')) input.oninput = () => {
      const p = genParams[input.dataset.face]
      st().v[input.dataset.face] = +input.value
      input.previousElementSibling.textContent = `${+(+input.value).toFixed(2)} ${p.unit}`
      $('.ifCurve .gnMetrics').innerHTML = live.metrics()
      $('.ifPlot').innerHTML = live.curve()
    }
    for (const box of $$('.wbMain [data-check]')) box.onchange = () => {
      const i = +box.dataset.check, s = st()
      s.ticks = (s.ticks || []).filter(n => n !== i)
      if (box.checked) s.ticks.push(i)
      $('.ifChecks small').textContent = spec().checks.length - s.ticks.length + ' 项'
    }
  }
  function command(k, arg) {
    if (k !== 'face' && k !== 'facedone') return false
    const s = st()
    if (k === 'face') s.at = +arg
    else s.done = s.done?.includes(s.at) ? s.done.filter(i => i !== s.at) : [...(s.done || []), s.at]
    keep(repaint)
    return true
  }
  return { page, checks, bind, command }
}
