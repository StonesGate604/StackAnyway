// One request, four specialties. The first draft is deliberately placed where a
// geometry check alone would put it; the user's correction recalculates all four.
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
const powerHours = plan => powerPlans[plan].mAh * 3.7 * .85 / 1000 / .5

function createPowerJob({ ui, cmd, icon, glyphs, paint }) {
  const views = [['shape', '结构'], ['circuit', '电路'], ['code', '固件'], ['cost', '成本']]
  const BASE = 445.95, CHIP = 1.05
  const wants = q => /(加|装|放|用|换).{0,4}电池|不连电脑|不插电脑|不接电脑|脱离电脑|无线使用/.test(q)
  const parts = plan => [
    ['cell', `锂电池 ${powerPlans[plan].size.join(' × ')} mm`, `约 ${powerPlans[plan].mAh} mAh，带保护板`, null],
    ['chip', '充放电芯片 IP5306-LC', '立创标价 $0.15，按 7 元 / 美元', CHIP],
    ['coil', '电感与阻容', '按 IP5306 参考电路配齐', null],
    ['gate', '舵机负载开关', '静止时断开舵机供电', null],
    ['plug', '电池接插件', '2 针，带防反插', null],
    ...(plan === 'head' ? [['flex', '穿轴柔性线', '反复弯折，需做寿命测试', null]] : []),
  ]
  const extra = (plan, quotes = {}) => parts(plan).reduce((sum, [id, , , price]) => sum + (quotes[id] ?? price ?? 0), 0)
  const open = (plan, quotes = {}) => parts(plan).filter(([id, , , price]) => (quotes[id] ?? price) == null).length
  const yuan = n => '¥' + n.toFixed(2)
  const brief = plan => ({
    shape: powerPlans[plan].shape,
    circuit: plan === 'head' ? '电池线穿过转轴' : '电池就近接主板',
    code: plan === 'head' ? '省电，限制点头' : '省电，动作不变',
    cost: `新增 ${parts(plan).length} 项用料`,
  })
  const job = () => ui().power
  const busy = j => j && j.done < 4

  function begin(q, plan) {
    const u = ui(), old = u.power
    const m = {
      q, ctx: 'RoboCam 整机', at: Date.now(), rev: S.rev, workspaceEvent: true,
      a: plan === 'head'
        ? '可以。不插线时，完成提醒改走 Wi‑Fi，视频还是要接 USB。\n我量了外壳内部，头部左后方有一块空位，先把电池放在那里。电路、固件和成本也一起改了，你看看。'
        : '你说得对。头会转，电池线每次都要跟着弯。\n已改到背夹里，紧挨主控板，还能换大一号的电池。后盖要外移 1.5 mm。另外三项也重算了，点头角度不用再限制。',
    }
    Object.assign(u, { parts: false, viewMenu: false, spreadOpen: false, section: false, measure: false,
      drawing: false, region: null, points: [], explode: 0, tilt: 0, cadMode: 0 })
    u.power = { m, plan, done: -1, view: 'shape', before: false, draft: (old?.draft || 0) + 1,
      quotes: { ...old?.quotes }, camera: old?.camera, last: old?.plan }
    paint()
    postTurn(m)
    return true
  }
  // Called whenever the conversation is redrawn. Starts once the reply has landed.
  function sync() {
    const j = job()
    if (!j || j.done >= 0 || pendingTurns.has(j.m)) return
    const project = pid
    j.done = 0
    const step = () => {
      if (pid !== project || job() !== j) return
      j.done++
      if ($('.elCad')) paint()
      if (busy(j)) setTimeout(step, reducedMotion.matches ? 60 : 620)
      else if (stage === 'engine') updateAssistant(true)
    }
    setTimeout(step, reducedMotion.matches ? 60 : 500)
  }
  function reply(q, a) {
    postTurn({ q, a, ctx: '电池', at: Date.now(), rev: S.rev, workspaceEvent: true })
    return true
  }
  function ask(q) {
    const j = job()
    const plan = j?.plan || S.power?.plan
    if (!j && !wants(q)) return false
    if (busy(j)) {
      promptBox.value = q
      notify('小栈正在改，请稍候')
      return true
    }
    if (!j && plan && !/电池|背夹|头部/.test(q)) return false
    if (j && /多久|续航|几个小时|几小时/.test(q))
      return reply(q, `约 ${powerHours(plan).toFixed(1)} 小时。按 ${powerPlans[plan].mAh} mAh、转换效率 85%、待机平均 100 mA 估算，舵机频繁动作时会更短。待机电流需要拿实物测。`)
    if (!j && plan) {
      if (/背夹|夹子|头部|去掉|拿掉|挪|移/.test(q)) reopen()
      else return reply(q, `电池已经加在${powerPlans[plan].name}里了。点左上角的「已加电池」可以重新查看或修改。`)
    }
    const current = job()
    if (!current) return begin(q, 'head')
    if (/背夹|夹子|夹座|转轴|别放.*头|不要.*头|头.*(重|晃|转)|主板旁|线.*(弯|断|扯)/.test(q))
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
    ui().power = { plan: saved.plan, done: 4, view: 'shape', before: false, draft: 0, quotes: { ...saved.quotes }, saved: true }
    Object.assign(ui(), { parts: false, viewMenu: false, spreadOpen: false, section: false, explode: 0, tilt: 0, region: null, drawing: false, measure: false })
  }

  // ── Views called up on the canvas ──
  const node = (x, y, w, title, note, on = '') =>
    `<g class="pwBox ${on}" transform="translate(${x} ${y})"><rect width="${w}" height="66" rx="9"/><text x="15" y="28">${title}</text><text class="pwSub" x="15" y="49">${note}</text></g>`
  function circuit(plan) {
    const added = !!plan, head = plan === 'head'
    const wire = (d, on = '') => `<path class="pwWire ${on}" d="${d}"/>`
    return `<svg class="pwCircuit" viewBox="0 0 930 440" role="img" aria-label="${added ? '加入电池后的供电路径' : '原供电路径'}">
      <rect class="pwZone" x="610" y="22" width="300" height="${head ? 396 : 290}" rx="14"/><text class="pwZoneName" x="628" y="48">头部与转轴 · 会转动</text>
      <rect class="pwZone" x="20" y="22" width="528" height="396" rx="14"/><text class="pwZoneName" x="38" y="48">背夹 · 固定</text>
      ${added ? wire('M190 105H222', 'new') + wire('M382 105H414') : wire('M190 105H414')}
      ${wire('M534 105H575V213H630')}${wire('M534 105H630')}
      ${wire('M456 138V200')}
      ${wire('M190 351H222')}${wire('M382 351H456V266')}
      ${head ? wire('M630 351H575V300H302V138', 'new risk') + '<g class="pwRisk"><rect x="481" y="284" width="112" height="32" rx="8"/><text x="537" y="305" text-anchor="middle">穿过转轴</text></g>' : ''}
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
  function code(plan) {
    const p = plan && powerPlans[plan]
    const file = (name, rows) => `<section><h3>${name}</h3><pre>${rows.map(([sign, text]) =>
      `<code class="${sign === '+' ? 'add' : sign === '-' ? 'del' : ''}"><i>${sign}</i>${esc(text)}</code>`).join('')}</pre></section>`
    const range = 'constexpr int HIGH_DEG[AXES] = {180, 120, '
    const kept = [[' ', 'constexpr int NEUTRAL[AXES] = {90, 90, 120};']]
    return `<div class="pwCode">${file('Config.h', plan ? [
      [' ', 'constexpr int LED_PIN = 1;'],
      ['+', 'constexpr int SERVO_POWER = 4;      // D3，舵机供电开关'],
      ['+', `constexpr int BATTERY_MAH = ${p.mAh};`],
      ['+', 'constexpr int MOVING_AXES = 1;      // 每次只动一颗'],
      ...kept,
      ...(p.limit === 160 ? [[' ', range + '160};']] : [['-', range + '160};'], ['+', range + '140};  // 避免拉扯电池线']]),
    ] : [[' ', 'constexpr int LED_PIN = 1;'], ...kept, [' ', range + '160};']])}
    ${file('RoboCam.ino', plan ? [
      [' ', 'void loop() {'], [' ', '  robot.tick(millis());'],
      ['+', '  if (!Serial) notice.poll();         // 没插 USB，改从 Wi‑Fi 收提醒'],
      ['+', '  digitalWrite(rc::SERVO_POWER, robot.moving());'],
      [' ', '  for (int i=0;i<128 && Serial.available();i++) {'],
      ['-', '  delay(1);'], ['+', '  delay(robot.moving() ? 1 : 20);     // 静止时降低轮询'], [' ', '}'],
    ] : [[' ', 'void loop() {'], [' ', '  robot.tick(millis());'], [' ', '  for (int i=0;i<128 && Serial.available();i++) {'], [' ', '  delay(1);'], [' ', '}']])}</div>
    <p class="pwFoot">${plan ? '改动草稿，尚未编译。桌面端也要新增 Wi‑Fi 发送。' : '节选自固件 0.1.0。'}</p>`
  }
  function cost(plan, j) {
    const rows = plan ? parts(plan) : []
    return `<div class="pwCost"><div class="pwTotal"><span>单台已知物料</span><strong>${yuan(BASE + (plan ? extra(plan, j.quotes) : 0))}</strong>
        <span>${plan ? `原来 ${yuan(BASE)}，增加 ${yuan(extra(plan, j.quotes))}` + (open(plan, j.quotes) ? `，还有 ${open(plan, j.quotes)} 项待询价` : '') : '不含未报价部分'}</span></div>
      ${rows.map(([id, name, note, price]) => `<label class="pwRow"><span><b>${name}</b><small>${note}</small></span>
        <span class="pwPrice">¥<input type="number" min="0" max="9999" step="0.01" data-quote="${id}" value="${j.quotes[id] ?? price ?? ''}" placeholder="待询价" aria-label="${name}单价"></span></label>`).join('')
        || '<p class="pwFoot">原方案没有电池相关用料。</p>'}
    </div>${plan ? '<p class="pwFoot">填入报价后总价会更新。' + (plan === 'clip' ? '背夹后盖改版并入外壳报价。' : '') + '</p>' : ''}`
  }
  const titles = { circuit: '供电路径', code: '固件改动', cost: '用料与成本' }
  function overlay(u) {
    const j = u.power
    if (!j) return S.power ? cmd('pwopen', '已加电池', 'pwSaved', '查看这次改动') : ''
    if (j.done < 0) return ''
    const p = powerPlans[j.plan], plan = j.before ? null : j.plan
    const sheet = j.view === 'shape' ? '' : `<div class="pwSheet" tabindex="0"><div class="pwPage"><h2>${titles[j.view]}</h2>
      ${j.view === 'circuit' ? circuit(plan) : j.view === 'code' ? code(plan) : cost(plan, j)}</div></div>`
    const tag = j.view === 'shape' && !j.before && j.done ? `<div class="pwTag ${j.note ? 'open' : ''}">
      ${j.note ? `<div class="cadFloat pwNote"><div class="cadHead"><b>电池</b><span class="elGrow"></span>${icon('pwnote', 'X', '关闭')}</div>
        <textarea id="pwText" rows="2" maxlength="300" aria-label="对电池的修改要求" placeholder="例如，${j.plan === 'head' ? '放到背夹里，别让线穿过转轴' : '放回头部看看'}">${esc(j.text || '')}</textarea>
        <footer><small>${p.place} · 约 ${powerHours(j.plan).toFixed(1)} 小时</small><span class="elGrow"></span>${cmd('pwsend', glyphs.send, 'cadPrimary', '发送修改要求')}</footer></div>`
        : cmd('pwnote', `<b>电池</b> ${p.size.join(' × ')} mm`, 'cadFloat pwLabel', '修改电池')}</div>` : ''
    return sheet + tag
  }
  function dock(u) {
    const j = u.power, text = brief(j.plan), ready = !busy(j)
    if (j.done < 0) return '<div class="cadBottom cadFloat pwDock"><span class="pwWait" role="status">小栈正在量外壳内部的空位…</span></div>'
    return `<div class="cadBottom cadFloat pwDock">
      <div class="pwTabs" role="group" aria-label="这次改动影响的部分">${views.map(([id, name], i) => {
        const done = i < j.done
        return `<button type="button" data-c="lab-pwview:${id}" class="${id === j.view ? 'chosen' : ''} ${done ? '' : 'pwBusy'}" aria-pressed="${id === j.view}" ${done ? '' : 'disabled'}><b>${name}</b><small>${done ? text[id] : '正在改…'}</small></button>`
      }).join('')}</div>
      <div class="pwActs">${cmd('pwbefore', '原始', j.before ? 'chosen' : '')}${cmd('pwafter', '修改后', j.before ? '' : 'chosen')}<i></i>
      ${j.saved ? cmd('pwremove', '去掉电池') + cmd('pwclose', '完成', 'cadPrimary')
        : cmd('pwdiscard', '放弃') + `<button type="button" data-c="lab-pwapply" class="cadPrimary" ${ready ? '' : 'disabled'}>应用修改</button>`}</div></div>`
  }
  function bind(u) {
    const j = u.power, box = $('#pwText')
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
      if (!j || k === 'origin') return false
      notify(busy(j) ? '小栈正在改，请稍候' : '请先应用或放弃这次修改')
      return true
    }
    if (k === 'pwstart') { ask(powerQuestion); return true }
    if (k === 'pwopen') { reopen(); paint(); updateAssistant(true); return true }
    if (!j) return true
    if (busy(j) && ['pwapply', 'pwnote', 'pwsend'].includes(k)) return true
    if (k === 'pwfix') { ask('放到背夹里，别让线穿过转轴'); return true }
    if (k === 'pwtime') { ask('能用多久？'); return true }
    if (k === 'pwview') { j.view = arg; j.note = false }
    if (k === 'pwbefore' || k === 'pwafter') { j.before = k === 'pwbefore'; j.note = false }
    if (k === 'pwnote') j.note = !j.note
    if (k === 'pwsend') {
      const q = j.text?.trim()
      if (!q) { $('#pwText')?.focus(); return true }
      ask(q)
      if (job() === j) { j.note = false; j.text = ''; paint() }
      return true
    }
    if (k === 'pwapply') {
      store({ plan: j.plan, quotes: j.quotes })
      S.reason = `加电池，不连电脑也能收到提醒。${powerPlans[j.plan].mAh} mAh 电池放在${powerPlans[j.plan].name}，同步修改结构、电路、固件和用料。`
      u.power = null
      save()
      notify('四项修改已应用到草稿，可撤销')
    }
    if (k === 'pwremove') {
      store(null)
      S.reason = '去掉电池，恢复外接供电'
      u.power = null
      save()
      notify('已去掉电池，可撤销')
    }
    if (k === 'pwclose' || k === 'pwdiscard') {
      if (k === 'pwclose' && JSON.stringify(j.quotes) !== JSON.stringify(S.power?.quotes || {})) {
        store({ plan: j.plan, quotes: j.quotes })
        save()
      }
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
    return (j.plan === 'head' ? cmd('pwfix', '放到背夹里，别让线穿过转轴', 'ideaChip') : '') + cmd('pwtime', '能用多久？', 'ideaChip')
  }
  return { ask, sync, overlay, dock, bind, command, prompts, wants }
}
// The delivery page and verification dialog read the same record.
const powerRecord = (s = S) => s.power && powerPlans[s.power.plan] ? { ...powerPlans[s.power.plan], hours: powerHours(s.power.plan) } : null
const powerChecks = () => {
  const p = powerRecord()
  return p ? [
    ['结构', `${p.name}装配间隙与电池膨胀余量`],
    ['电路', '待机电流是否低于 45 mA，舵机峰值电流'],
    ['固件', '编译，拔掉 USB 后能否收到提醒'],
    ['续航', `估算约 ${p.hours.toFixed(1)} 小时，需放电实测`],
  ] : []
}
