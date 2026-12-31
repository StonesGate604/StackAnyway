// One request, four specialties. The first draft is deliberately placed where a
// geometry check alone would put it. Each colleague passes its own check and nobody joins
// "the head turns" with "a wire runs through it"; the user does, and all four recalculate.
// Cavity sizes were measured on the Fusion v20 meshes. Electrical figures come from
// the SC09 and IP5306 datasheets. Runtime and firmware are estimates and drafts.
const powerPlans = {
  head: {
    name: '头部', mAh: 600, size: [8, 25, 30], place: '机身左后方',
    // Archive coordinates in cm: centre, and tilt around X.
    at: [-2.62, 3.85, 1.15], box: [2.5, .8, 3], turn: 0, cover: 0,
    wire: [[-2.62, 3.85, -.4], [-1.7, 3.6, -.9], [.1, 2.6, -1.3], [.2, 2.1, -3.4], [.3, 3.2, -4.6], [.3, 3.75, -5.2]],
    shape: '机身后侧空位', limit: 140,
  },
  clip: {
    name: '背夹', mAh: 1000, size: [8, 30, 40], place: '主控板后方',
    at: [.3, 4.63, -6.11], box: [3, .8, 4], turn: -15, cover: .15,
    wire: [[.3, 5.05, -4.2], [.3, 4.6, -3.85], [.3, 4.05, -4.2], [.3, 3.75, -5.2]],
    shape: '后盖外移 1.5 mm', limit: 160,
  },
}
const powerQuestion = '加电池，不连电脑也能用'
// The same formula as the verification panel, so both show one number.
const powerHours = plan => genMetrics.runtime.value({ ...proofValues(), capacity: powerPlans[plan].mAh, moving: 1 })
// What a correction is about, and the limit it leaves behind for the project.
const powerRules = {
  wire: { text: '电池线不穿过转轴', limit: '电池线不能穿过转轴（用户定的）' },
  weight: { text: '电池不放在会转动的头部', limit: '电池不能放在会转动的头部（用户定的）' },
}
const powerFault = /背夹|夹子|夹座|转轴|主板旁|别放.*头|不要.*头|头.*(重|沉|晃|转)|线.*(弯|断|扯|拉|绞|磨|转)|转.*线/
const powerWhy = q => /重|沉|晃/.test(q) ? 'weight' : /线|弯|断|扯|转|轴/.test(q) ? 'wire' : ''
// Battery parts in the plan on screen, read by the selection page so its total agrees.
let powerExtra = () => null

function createPowerJob({ ui, cmd, icon, glyphs, paint, base, screen, open, results }) {
  const CHIP = 1.05
  const wants = q => /(加|装|放|用|换).{0,4}电池|不连电脑|不插电脑|不接电脑|脱离电脑|无线使用/.test(q)
  const parts = plan => [
    ['cell', `锂电池 ${powerPlans[plan].size.join(' × ')} mm`, `约 ${powerPlans[plan].mAh} mAh，带保护板`, null],
    ['chip', '充放电芯片 IP5306-LC', '立创标价 $0.15，按 7 元 / 美元', CHIP],
    ['coil', '电感与阻容', '按 IP5306 参考电路配齐', null],
    ['gate', '舵机负载开关', '静止时断开舵机供电', null],
    ['plug', '电池接插件', '2 针，带防反插', null],
    ...(plan === 'head' ? [flaw() ? ['flex', '穿轴柔性线', '反复弯折，需做寿命测试', null] : ['flex', '加长电池线', '从头部接到主控板', null]] : []),
  ]
  const extra = (plan, quotes = {}) => parts(plan).reduce((sum, [id, , , price]) => sum + (quotes[id] ?? price ?? 0), 0)
  const unpriced = (plan, quotes = {}) => parts(plan).filter(([id, , , price]) => (quotes[id] ?? price) == null).length
  const yuan = n => '¥' + n.toFixed(2)
  const brief = (plan, rule = ruleNow()) => ({
    shape: plan === 'clip' ? powerPlans.clip.shape : rule === 'weight' ? '放得下，但头会变重' : '头部左后方放得下，不碰零件',
    circuit: plan === 'clip' ? '电池就近接主板' : rule === 'wire' ? '电池线穿过转轴' : '接通，供电够用',
    code: plan === 'head' && rule === 'wire' ? '省电，限制点头' : '省电，动作不变',
    cost: `新增 ${parts(plan).length} 项用料`,
  })
  const job = () => ui().power
  const ruleNow = () => (job() || S.power)?.rule || ''
  const flaw = () => ruleNow() === 'wire'
  // The model asks the job what to draw, so the battery appears once structure has reported.
  const track = j => Object.defineProperties(j, {
    view: { get: () => shown('structure') }, flaw: { get: flaw },
  })
  const busy = j => !!j?.plan && j.f && j.f.phase !== 'done'
  const order = ['structure', 'circuit', 'firmware', 'cost']
  const part = { structure: 'shape', circuit: 'circuit', firmware: 'code', cost: 'cost' }
  // A specialist's screen changes once that specialist has reported back.
  function ready(key) {
    const j = job()
    if (!j?.f || !order.includes(key)) return true
    const i = j.f.tasks.findIndex(t => t.key === benchScreens[key].room)
    // After a correction the faulty wire stays in view until the others start work.
    return i < 0 ? j.last ? ['work', 'collect', 'done'].includes(j.f.phase) : j.f.phase !== 'reply' : j.f.count > i
  }
  function shown(key) {
    const j = job()
    return j ? j.before ? null : ready(key) ? j.peek || j.plan : j.last || null : S.power?.plan || null
  }

  function begin(q, plan) {
    const u = ui(), old = u.power, why = plan === 'clip' ? powerWhy(q) : '', rule = why || old?.rule || ''
    const cost = '改到背夹里，紧挨主控板，还能换大一号的电池。代价是后盖外移 1.5 mm，其余几项一起重算。'
    const keep = why ? `\n「${powerRules[why].text}」记成这个项目的约束了。` : ''
    const m = {
      q, ctx: 'RoboCam 整机', at: Date.now(), rev: S.rev, workspaceEvent: true,
      a: plan === 'head' && old
        ? rule ? `可以放回头部，但这和你定的「${powerRules[rule].text}」冲突。我照做，并把冲突标出来，你再比较。` : '好，放回头部左后方的空位，其余几项一起重算。'
        : plan === 'head' ? '可以。不插线时，完成提醒改走 Wi‑Fi，视频还是要接 USB。\n电池放在哪里，由结构工程师量过空位再定。我把结构、电路、固件和成本分给四位同事一起改。'
        : why === 'wire' ? '你说得对。放得下、接得通，但头会转，电池线每次都要跟着弯。我们各查各的，漏了这一点。\n' + cost + keep
        : why === 'weight' ? '你说得对。电池放在头部，会转的部分更重，舵机也更吃力。\n' + cost + keep
        : '好。' + cost,
    }
    Object.assign(u, { parts: false, viewMenu: false, spreadOpen: false, section: false, measure: false,
      drawing: false, region: null, points: [], explode: 0, tilt: 0, cadMode: 0 })
    const source = activeRoom, text = brief(plan, rule), limit = rule && plan === 'clip' ? powerRules[rule].limit : ''
    const tasks = [['structure', '量空位和装配间隙', text.shape], ['circuit', '改供电路径', text.circuit], ['firmware', '改省电和动作', text.code], ['cost', '重算用料', text.cost]]
      .map(([key, label, result]) => ({ key: benchScreens[key].room, label, result, task: taskBrief(benchScreens[key].room, q, { plan: { ...powerPlans[plan], limit, open: plan === 'head' && !old } }) })).filter(t => t.key !== source)
    m.planId = m.at + '-' + source
    const f = plans[m.planId] = { id: m.planId, source, bench: true, iteration: true, question: q.slice(0, atMost(160)), report: m.a,
      start: Date.now(), rev: S.rev, sec: S.sec, pin: S.pin, wall: S.wall, phase: 'reply', count: 0, tasks,
      summary: '四项都改好了。点左上角切换界面，可以逐个查看，成本在整机的「选型」里。满意再应用。' }
    f.result = { id: m.at, plan, title: `加电池 · 放在${powerPlans[plan].name}`, note: '点左上角切换界面，可以逐个查看。成本在整机的「选型」里。' }
    if (old && !old.saved) results().settle(old.f?.result, 'replaced')
    Object.assign(u, { file: 'Config.h', line: 5, end: 5 })
    const fix = plan === 'clip' && old ? { q, what: '电池从头部移到背夹' + (why === 'wire' ? '，电池线不再穿过转轴' : why === 'weight' ? '，转动的部分不再变重' : '') + '。结构、电路、固件和用料一起重算。' } : null
    u.power = track({ m, f, plan, rule, fix, compare: innerWidth > 1250, before: false, draft: (old?.draft || 0) + 1,
      quotes: { ...old?.quotes }, camera: old?.camera, last: old?.plan })
    paint()
    postTurn(m)
    return true
  }
  function reply(q, a) {
    postTurn({ q, a, ctx: '电池', at: Date.now(), rev: S.rev, workspaceEvent: true })
    return true
  }
  function ask(q) {
    const j = job()
    const plan = j?.plan || S.power?.plan
    if (busy(j)) {
      promptBox.value = q
      notify('小栈正在改，请稍候')
      return true
    }
    const late = !j && plan === 'head' && powerFault.test(q) && /线|电池|背夹|重|沉|晃/.test(q)
    if (!j && !late && !wants(q)) return false
    if (!j && plan && !late && !/电池|背夹|头部/.test(q)) return false
    if (j && /多久|续航|几个小时|几小时/.test(q))
      return reply(q, `约 ${powerHours(plan).toFixed(1)} 小时。按 ${powerPlans[plan].mAh} mAh、转换效率 85%、待机平均 ${genIdle(proofValues()).toFixed(0)} mA 估算，舵机频繁动作时会更短。待机电流需要拿实物测。`)
    if (!j && plan) {
      if (late || /背夹|夹子|头部|去掉|拿掉|挪|移/.test(q)) reopen()
      else return reply(q, `电池已经加在${powerPlans[plan].name}里了。点模型左上角的「已加电池」可以重新查看或修改。`)
    }
    const current = job()
    if (!current) return begin(q, 'head')
    if (powerFault.test(q))
      return current.plan === 'clip' ? reply(q, '电池现在就在背夹里，线不经过转轴。') : begin(q, 'clip')
    if (/头部|机身|放回/.test(q))
      return current.plan === 'head' ? reply(q, '电池现在就在头部。可以换到背夹里，再比较一下。') : begin(q, 'head')
    if (/大|容量|小/.test(q))
      return reply(q, `${powerPlans[current.plan].name}里量到的空位只放得下 ${powerPlans[current.plan].size.join(' × ')} mm。再大就要改外壳轮廓，这个原型还没有做。`)
    return reply(q, '这个原型里，电池可以放在头部或背夹，也可以问我能用多久。')
  }
  function reopen() {
    const saved = S.power
    if (!saved) return
    ui().power = track({ plan: saved.plan, rule: saved.rule || '', before: false, draft: 0, quotes: { ...saved.quotes }, saved: true })
    Object.assign(ui(), { parts: false, viewMenu: false, spreadOpen: false, section: false, explode: 0, tilt: 0, region: null, drawing: false, measure: false })
  }

  // ── Views called up on the canvas ──
  const node = (x, y, w, title, note, on = '') =>
    `<g class="pwBox ${on}" transform="translate(${x} ${y})"><rect width="${w}" height="66" rx="9"/><text x="15" y="28">${title}</text><text class="pwSub" x="15" y="49">${note}</text></g>`
  function circuit(plan) {
    const added = !!plan, head = plan === 'head', risk = head && flaw()
    const wire = (d, on = '') => `<path class="pwWire ${on}" d="${d}"/>`
    return `<svg class="pwCircuit" viewBox="0 0 930 440" role="img" aria-label="${added ? '加入电池后的供电路径' : '原供电路径'}">
      <rect class="pwZone" x="610" y="22" width="300" height="${head ? 396 : 290}" rx="14"/><text class="pwZoneName" x="628" y="48">头部与转轴 · 会转动</text>
      <rect class="pwZone" x="20" y="22" width="528" height="396" rx="14"/><text class="pwZoneName" x="38" y="48">背夹 · 固定</text>
      ${added ? wire('M190 105H222', 'new') + wire('M382 105H414') : wire('M190 105H414')}
      ${wire('M534 105H575V213H630')}${wire('M534 105H630')}
      ${wire('M456 138V200')}
      ${wire('M190 351H222')}${wire('M382 351H456V266')}
      ${head ? wire('M630 351H575V300H302V138', risk ? 'new risk' : 'new') + (risk ? '<g class="pwRisk"><rect x="481" y="284" width="112" height="32" rx="8"/><text x="537" y="305" text-anchor="middle">穿过转轴</text></g>' : '') : ''}
      ${added && !head ? wire('M130 202V170H302V138', 'new') : ''}
      ${node(40, 72, 150, '5 V 输入', '圆孔插座 J1')}
      ${added ? node(222, 72, 160, 'IP5306 充放电', '5 V，最大 2.1 A', 'new') : ''}
      ${node(414, 72, 120, '5 V 供电', '主控板')}
      ${node(384, 200, 144, '主控 ESP32‑S3', added ? '新增 Wi‑Fi 提醒' : '串口接收提醒', added ? 'new' : '')}
      ${node(40, 318, 150, 'USB‑C', '接电脑 J2')}
      ${node(222, 318, 160, 'USB 集线器', added ? '不插线时停用' : '视频与控制')}
      ${node(630, 72, 258, '舵机 SC09 × 3', added ? '静止时断电，每次只动一颗' : '堵转电流 1.0 A / 颗', added ? 'new' : '')}
      ${node(630, 180, 258, '双眼灯板', '72 颗 WS2812C')}
      ${added ? head ? node(630, 318, 258, '电池 600 mAh', '8 × 25 × 30 mm', 'new') : node(40, 202, 180, '电池 1000 mAh', '8 × 30 × 40 mm', 'new') : ''}
    </svg>
    <p class="pwFoot">${added ? '三颗舵机同时堵转约 3.0 A，超过 IP5306 的 2.1 A，所以固件要改成逐颗动作。待机低于 45 mA 时芯片会自动关断，需要实测。' : '现在由外接 5 V 供电，提醒和视频都经 USB 传输。'}</p>`
  }
  function cost(plan) {
    const quotes = job()?.quotes || S.power?.quotes || {}
    const rows = plan ? parts(plan) : []
    return `<div class="pwCost"><div class="pwTotal"><span>加电池后，单台已知物料</span><strong>${yuan(base() + (plan ? extra(plan, quotes) : 0))}</strong>
        <span>${plan ? `原来 ${yuan(base())}，增加 ${yuan(extra(plan, quotes))}` + (unpriced(plan, quotes) ? `，电池相关还有 ${unpriced(plan, quotes)} 项待询价` : '') : '不含未报价部分'}</span></div>
      ${rows.map(([id, name, note, price]) => `<label class="pwRow"><span><b>${name}</b><small>${note}</small></span>
        <span class="pwPrice">¥<input type="number" min="0" max="9999" step="0.01" data-quote="${id}" value="${quotes[id] ?? price ?? ''}" ${job() ? '' : 'disabled'} placeholder="待询价" aria-label="${name}单价"></span></label>`).join('')
        || '<p class="pwFoot">原方案没有电池相关用料。</p>'}
    </div>${plan ? '<p class="pwFoot">填入报价后总价会更新。' + (plan === 'clip' ? '背夹后盖改版并入外壳报价。' : '') + '</p>' : ''}`
  }
  // The draft that was corrected stays beside the new one. A column shows its plan on the model.
  function versus(j) {
    if (!j.compare || !j.last || j.last === j.plan || busy(j)) return ''
    const now = shown('structure'), pair = ['head', 'clip']
    const row = (name, f) => `<tr><th scope="row">${name}</th>${pair.map(k => `<td class="${k === now ? 'on' : ''}">${f(powerPlans[k], k)}</td>`).join('')}</tr>`
    return `<section class="cadFloat pwVersus" aria-label="两个方案对比"><div class="cadHead"><b>两个方案</b><span class="elGrow"></span>${icon('pwversus', 'X', '收起对比')}</div>
      <table><thead><tr><td></td>${pair.map(k => `<th scope="col" class="${k === now ? 'on' : ''}">${cmd('pwpeek:' + k, powerPlans[k].name, '', '在模型上看' + powerPlans[k].name + '方案')}</th>`).join('')}</tr></thead><tbody>
      ${row('容量', p => p.mAh + ' mAh')}${row('续航', (p, k) => `约 ${powerHours(k).toFixed(1)} 小时`)}
      ${row('电池线', (p, k) => k === 'head' ? '<em>穿过转轴</em>' : '不过转轴')}${row('新增用料', (p, k) => parts(k).length + ' 项')}
      ${row('外壳', p => p.cover ? `后盖外移 ${p.cover * 10} mm` : '不变')}</tbody></table></section>`
  }
  function overlay(u) {
    const j = u.power
    if (!j) return S.power ? cmd('pwopen', '已加电池', 'pwSaved', '查看这次改动') : ''
    if (!ready('structure')) return ''
    const p = powerPlans[shown('structure') || j.plan]
    return versus(j) + (!j.before ? `<div class="pwTag ${j.note ? 'open' : ''}">
      ${j.note ? `<div class="cadFloat pwNote"><div class="cadHead"><b>电池</b><span class="elGrow"></span>${icon('pwnote', 'X', '关闭')}</div>
        <textarea id="pwText" rows="2" maxlength="300" aria-label="对电池的修改要求" placeholder="${j.plan === 'head' ? '哪里不对，直接说' : '例如，放回头部看看'}">${esc(j.text || '')}</textarea>
        <footer><small>${p.place} · 约 ${powerHours(j.peek || j.plan).toFixed(1)} 小时</small><span class="elGrow"></span>${cmd('pwsend', glyphs.send, 'cadPrimary', '发送修改要求')}</footer></div>`
        : cmd('pwnote', `<b>电池</b> ${p.size.join(' × ')} mm`, 'cadFloat pwLabel', '修改电池')}</div>` : '')
  }
  function dock(u) {
    const j = u.power, key = screen() === 'home' ? 'structure' : screen(), wait = busy(j)
    const done = order.filter(ready).length
    const both = j.last && j.last !== j.plan && !j.saved
    const note = wait ? done || j.f?.phase === 'work' ? `${done} / 4 项已改好` : '小栈正在分配' : brief(j.peek || j.plan)[part[key]] || powerPlans[j.peek || j.plan].name
    return `<div class="cadBottom cadFloat pwDock"><span class="pwBrief" role="status"><b>${wait ? '正在加电池' : j.saved ? '已加电池' : '加电池'}</b><small>${note}</small></span>
      <div class="pwActs">${cmd('pwbefore', '原始', j.before ? 'chosen' : '')}${cmd('pwafter', '修改后', j.before || j.peek && j.peek !== j.plan ? '' : 'chosen')}${both && !wait && !j.compare ? cmd('pwversus', '对比方案') : ''}<i></i>
      ${j.saved ? cmd('pwremove', '去掉电池') + cmd('pwclose', '完成', 'cadPrimary')
        : cmd('pwdiscard', '放弃') + `<button type="button" data-c="lab-pwapply" class="cadPrimary" ${wait ? 'disabled' : ''}>${both ? `应用${powerPlans[j.plan].name}方案` : '应用修改'}</button>`}</div></div>`
  }
  function bind(u) {
    const j = u.power, box = $('#pwText')
    if (!j) return
    if (box) {
      box.oninput = () => { j.text = box.value }
      box.onkeydown = e => {
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); run('lab-pwsend') }
      }
    }
    for (const input of $$('.pwCost input')) input.onchange = () => {
      const value = input.value === '' ? null : +input.value
      if (value != null && !input.checkValidity()) return notify('请填写 0 至 9999 之间的单价')
      if (value == null) delete j.quotes[input.dataset.quote]
      else j.quotes[input.dataset.quote] = value
      paint()
    }
  }
  function store(value) {
    remember()
    invalidate()
    if (value) S.power = value
    else delete S.power
  }
  function command(k, arg) {
    const u = ui(), j = u.power
    if (!k.startsWith('pw')) {
      if (!j || eng !== 3 || ['origin', 'screen', 'menu', 'places', 'idea', 'view', 'tab'].includes(k)) return false
      notify(busy(j) ? '小栈正在改，请稍候' : '请先应用或放弃这次修改')
      return true
    }
    if (k === 'pwstart') { ask(powerQuestion); return true }
    if (k === 'pwopen') { reopen(); paint(); updateAssistant(true); return true }
    if (!j) return true
    if (busy(j) && ['pwapply', 'pwnote', 'pwsend'].includes(k)) return true
    if (k === 'pwtime') { ask('能用多久？'); return true }
    if (k === 'pwbefore' || k === 'pwafter') { j.before = k === 'pwbefore'; j.note = false; j.peek = '' }
    if (k === 'pwpeek') { if (!powerPlans[arg]) return true; j.peek = arg; j.before = j.note = false }
    if (k === 'pwversus') j.compare = !j.compare
    if (k === 'pwnote') j.note = !j.note
    if (k === 'pwsend') {
      const q = j.text?.trim()
      if (!q) { $('#pwText')?.focus(); return true }
      ask(q)
      if (job() === j) { j.note = false; j.text = ''; paint() }
      return true
    }
    if (k === 'pwapply') {
      const moved = S.power && j.fix
      store({ plan: j.plan, quotes: j.quotes, rule: j.rule })
      results().settle(j.f?.result, 'applied')
      S.reason = moved ? j.fix.what : `加电池，不连电脑也能收到提醒。${powerPlans[j.plan].mAh} mAh 电池放在${powerPlans[j.plan].name}，同步修改结构、电路、固件和用料。`
      credit(moved ? { text: j.fix.q } : null)
      // The correction is kept as its own line, in the person's words.
      if (j.fix) S.trail = moved ? S.trail.map((t, i, all) => i === all.length - 1 ? { ...t, fix: true } : t)
        : [...S.trail, { what: j.fix.what, from: { text: j.fix.q }, fix: true, at: Date.now() }].slice(-12)
      u.power = null
      save()
      notify('四项修改已应用到草稿，可撤销')
    }
    if (k === 'pwremove') {
      store(null)
      S.reason = '去掉电池，恢复外接供电'
      credit()
      u.power = null
      save()
      notify('已去掉电池，可撤销')
    }
    if (k === 'pwdiscard' && busy(j)) { notify('小栈正在改，请稍候'); return true }
    if (k === 'pwclose' || k === 'pwdiscard') {
      if (k === 'pwclose' && JSON.stringify(j.quotes) !== JSON.stringify(S.power?.quotes || {})) {
        store({ plan: j.plan, quotes: j.quotes, rule: j.rule })
        save()
      }
      if (k === 'pwdiscard') results().settle(j.f?.result, 'dropped')
      u.power = null
    }
    paint()
    updateAssistant(true)
    if (k === 'pwnote' && j.note) $('#pwText')?.focus({ preventScroll: true })
    return true
  }
  const prompts = u => {
    const j = u.power
    if (busy(j)) return ''
    return cmd('pwtime', '能用多久？', 'ideaChip')
  }
  // Real firmware lines, with the draft written into them.
  function patch(file) {
    const plan = shown('firmware'), out = { add: {}, cut: [] }
    if (!plan) return out
    const p = powerPlans[plan], limit = plan === 'head' && flaw() ? p.limit : 160
    if (file === 'Config.h') {
      out.add[7] = ['constexpr int SERVO_POWER = 4;               // D3，舵机供电开关', `constexpr int BATTERY_MAH = ${p.mAh};`.padEnd(45) + '// 电池容量']
      out.add[9] = ['constexpr int MOVING_AXES = 1;               // 每次只动一颗']
      if (limit !== 160) { out.cut.push(12); out.add[12] = [`constexpr int HIGH_DEG[AXES] = {180, 120, ${limit}};  // 避免拉扯电池线`] }
    }
    if (file === 'RoboCam.ino') {
      out.after = [['robot.tick(millis());', ['  if (!Serial) notice.poll();                // 没插 USB，改从 Wi‑Fi 收提醒', '  digitalWrite(rc::SERVO_POWER, robot.moving());']],
        ['delay(1);', ['  delay(robot.moving() ? 1 : 20);            // 静止时降低轮询'], true]]
    }
    return out
  }
  const active = () => !!(job() || S.power)
  // Which interfaces the pending change reaches, for the switcher's list.
  function touches() {
    const j = job()
    if (!j) return {}
    const text = brief(j.peek || j.plan)
    return Object.fromEntries(order.map(k => [k === 'cost' ? 'home' : k, { busy: !ready(k), note: text[part[k]] }]))
  }
  powerExtra = () => {
    const plan = shown('cost'), quotes = (job() || S.power)?.quotes
    return plan ? { name: '电池与充放电', mAh: powerPlans[plan].mAh, count: parts(plan).length, total: extra(plan, quotes), open: unpriced(plan, quotes) } : null
  }
  // Battery parts in the applied plan or the draft on screen, for the project search.
  const pieces = () => { const plan = shown('cost'); return plan ? parts(plan).map(([id, name, note]) => ({ id, name, note: id === 'cell' ? `${note}，放在${powerPlans[plan].name}` : note })) : [] }
  return { ask, pieces, ruleNow, overlay, dock, bind, command, prompts, wants, busy: () => busy(job()), ready, active, patch, touches,
    circuit: () => circuit(shown('circuit')), cost: () => cost(shown('cost')) }
}
// The delivery page and verification dialog read the same record.
const powerRecord = (s = S) => s.power && powerPlans[s.power.plan] ? { ...powerPlans[s.power.plan], get hours() { return powerHours(s.power.plan) } } : null
const powerChecks = () => {
  const p = powerRecord()
  return p ? [
    ['结构', `${p.name}装配间隙与电池膨胀余量`],
    ['电路', '待机电流是否低于 45 mA，舵机峰值电流'],
    ['固件', '编译，拔掉 USB 后能否收到提醒'],
    ['续航', `估算约 ${p.hours.toFixed(1)} 小时，需放电实测`],
  ] : []
}
