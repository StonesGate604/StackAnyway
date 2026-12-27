// The workbench separates three kinds of evidence. An estimate is a formula, a simulation
// runs the firmware's own stepping rules, and a measurement is typed in by a person.
// Nothing here measures a real device.
const proofLevels = { none: '待检查', estimate: '估算', simulated: '仿真', measured: '实测' }
const proofMark = (level, size = 14) => `<svg class="pfMark ${level}" width="${size}" height="${size}" viewBox="0 0 14 14" aria-hidden="true"><rect x="1" y="1" width="12" height="12" rx="3.6"/>${
  level === 'simulated' ? '<path d="M1 13 13 1V9.4A3.6 3.6 0 0 1 9.4 13Z"/>' : ''}</svg>`

// ── The reminder, stepped the way firmware 0.1.0 does it ──
// Controller.h moves every axis that is not at its target by 1° per step, and a step is
// 15 ms inside a timeline. Timeline.h rejects eased moves faster than 22.5 ms per degree.
const alertPose = [65, 100, 110], alertHome = [90, 90, 120]
function alertKeys(oneByOne, hold) {
  const need = alertPose.map((a, i) => Math.ceil(Math.abs(a - alertHome[i]) * 22.5 / 50) * 50)
  const keys = [{ t: 0, a: [...alertHome], eye: 0 }]
  const move = to => {
    const from = keys.at(-1)
    if (!oneByOne) { keys.push({ t: from.t + Math.max(...need), a: [...to], eye: 0 }); return }
    to.forEach((goal, i) => {
      // Let the previous servo come to rest, or two of them draw current at once.
      if (i) keys.push({ ...keys.at(-1), t: keys.at(-1).t + 100, a: [...keys.at(-1).a] })
      const last = keys.at(-1), a = [...last.a]
      a[i] = goal
      keys.push({ t: last.t + need[i], a, eye: 0 })
    })
  }
  move(alertPose)
  keys.at(-1).eye = 1
  keys.push({ t: keys.at(-1).t + hold, a: [...alertPose], eye: 2 })
  move(alertHome)
  return keys
}
function rehearseAlert({ oneByOne, hold, limit, lamps, board = .35 }) {
  const keys = alertKeys(oneByOne, hold), end = keys.at(-1).t
  const packet = keys.map((k, i) => `R1 0123abcd ${i + 3} SEQ_FRAME ${i} ${k.t} ${k.a.join(' ')} 7 ${k.eye} ${'0'.repeat(16)} ${'0'.repeat(16)}\n`)
    .reduce((n, s) => n + s.length, 'R1 0123abcd 1 HELLO\n'.length + 'R1 0123abcd 2 SEQ_BEGIN 00 0000 1 0\n'.length + 'R1 0123abcd 20 SEQ_RUN\n'.length)
  const lead = Math.ceil(packet / 128) // the main loop reads 128 characters per millisecond
  const pos = [...alertHome], target = [...alertHome], still = [-99, -99, -99], samples = []
  let last = 0, peak = 0, failAt = null, worst = 0
  const lit = keys.find(k => k.eye === 1).t, dark = keys.find(k => k.eye === 2).t
  for (let t = 0; t <= end + 400; t++) {
    const at = Math.min(t, end)
    let k = keys.findLastIndex(x => x.t <= at)
    const from = keys[k], to = keys[k + 1]
    for (let i = 0; i < 3; i++) {
      const f = to ? (at - from.t) / (to.t - from.t) : 0
      target[i] = to ? Math.floor(from.a[i] + (to.a[i] - from.a[i]) * f * f * (3 - 2 * f) + .5) : from.a[i]
    }
    if (t - last >= 15 && target.some((x, i) => x !== pos[i])) {
      last = t
      for (let i = 0; i < 3; i++) if (target[i] !== pos[i]) { pos[i] += Math.sign(target[i] - pos[i]); still[i] = t }
    }
    // A servo keeps drawing until it has been still for a moment.
    const moving = still.filter(x => t - x < 90).length, glow = t >= lit && t < dark
    const amps = board + moving + (glow ? lamps : .036)
    if (amps > peak) { peak = amps; worst = moving }
    if (failAt == null && amps > limit) failAt = t
    if (t % 10 === 0) samples.push({ t: t + lead, pos: [...pos], moving, amps, glow })
  }
  return { samples, lead, lit: lit + lead, dark: dark + lead, end: end + lead, peak, worst, failAt: failAt == null ? null : failAt + lead, limit }
}

// ── What has to be true before anyone builds it ──
const proofKey = (s, keys) => JSON.stringify(keys.map(k => ({ power: s.power?.plan || '', cad: s.cadEdits || {}, light: s.tune?.light ?? 14, pixels: s.tune?.pixels || '', sec: s.sec, order: !!s.tune?.oneByOne, color: s.tune?.color })[k]).filter(x => x !== undefined))
const oneByOne = (s = S) => !!(s.power || s.tune?.oneByOne)
const measured = (id, s = S) => {
  const m = s.measured?.[id]
  return m && m.key === proofKey(s, proofItems.find(p => p.id === id).needs) ? m : null
}
const proofItems = [
  { id: 'react', name: '提醒多久后亮眼', unit: '毫秒', needs: ['power', 'order'], how: '用手机慢动作拍下任务完成到眼睛亮起。',
    basis: '固件每 15 毫秒转 1°，动作结束后亮眼。电脑和 USB 的延迟没有算进去。', sim: r => `${Math.round(r.lit / 10) * 10} 毫秒` },
  { id: 'peak', name: '整机峰值电流', unit: 'A', needs: ['power', 'light', 'pixels', 'order', 'color'], how: '电流表串在 5 V 供电上，播放一次提醒，记最大值。',
    basis: '舵机按堵转电流 1.0 A 一颗算最坏情况，主控按 0.35 A，不含摄像头。', sim: r => `${r.peak.toFixed(2)} A`,
    est: v => `${genMetrics.peak.value(v).toFixed(2)} A` },
  { id: 'supply', name: '电源能给多少电流', unit: 'A', needs: ['power'], how: '接电子负载，读电压掉到 4.75 V 之前的电流。',
    basis: '还没有定电源型号，按 3 A 假设。', est: v => `${v.supply} A`, when: s => !s.power },
  { id: 'standby', name: '待机电流', unit: 'mA', needs: ['power', 'light', 'color'], how: '拔掉 USB，静置 10 分钟后读平均值。',
    basis: '假设值，已算上眼睛平时亮着的电流。低于 45 mA 时 IP5306 会自动关断。', est: v => `${genIdle(v).toFixed(0)} mA`, when: s => !!s.power },
  { id: 'runtime', name: '续航', unit: '小时', needs: ['power', 'light', 'pixels', 'order', 'color'], how: '充满后按平时的提醒次数放电，直到关机。',
    basis: '按电池容量、转换效率 85% 和待机电流计算。', est: v => `${genMetrics.runtime.value(v).toFixed(1)} 小时`, when: s => !!s.power },
  { id: 'reach', name: '点头时会不会碰到自己', needs: ['cad'], how: '断电后用手慢慢转到两端，听有没有刮擦声。',
    basis: '按 Fusion v20 的舵机轴线转动外壳。固件允许离开中位 30° 和 40°，比这个范围大。', fact: () => `低头 ${clashEdge.down.toFixed(0)}° 会碰到`, bad: true },
  { id: 'glare', name: '晚上看眼睛刺不刺眼', needs: ['light', 'pixels', 'color'], how: '关灯，坐在平时的位置看 1 分钟。', basis: '每个人感受不同，只能拿实物看。' },
  { id: 'clamp', name: '夹在显示器上稳不稳', needs: ['power', 'cad'], how: '夹到显示器上连续播放 20 次提醒，看有没有滑动。', basis: '夹持力和屏幕边框有关，模型里算不出来。' },
  { id: 'cable', name: '转头时线会不会拉紧', needs: ['power', 'cad'], how: '手动把头转到两端，看线缆有没有绷直。', basis: '线缆没有画进 Fusion 模型。' },
]
function proofValues(s = S) {
  return { ...Object.fromEntries(Object.entries(genParams).map(([k, p]) => [k, p.base(s)])), pixels: s.tune?.pixels || rcLab.smile() }
}
function proofs(s = S) {
  const v = proofValues(s)
  return proofItems.filter(p => !p.when || p.when(s)).map(p => {
    const done = s.measured?.[p.id], sim = p.sim && s.rehearsal
    const live = done && done.key === proofKey(s, p.needs), fresh = sim && (sim.ok || p.id !== 'react') && sim.key === proofKey(s, ['power', 'light', 'pixels', 'sec', 'order', 'color'])
    const level = live ? 'measured' : fresh || p.fact ? 'simulated' : p.est ? 'estimate' : 'none'
    const value = live ? p.unit ? `${done.value} ${p.unit}` : done.ok ? '通过' : '没通过' : p.fact ? p.fact() : fresh ? p.sim(sim) : p.est ? p.est(v) : p.sim ? sim?.ok === false ? '没跑完' : '还没跑' : '要拿实物试'
    const bad = live ? done.ok === false : p.bad || p.id === 'peak' && +value.split(' ')[0] > v.supply
    return { ...p, level, value, bad, note: live ? done.note : '', old: !!done && !live }
  })
}
const proofCount = (list = proofs()) => list.reduce((n, p) => (n[p.level]++, n), { none: 0, estimate: 0, simulated: 0, measured: 0 })

function createVerifier({ ui, cmd, screen, paint, act }) {
  let frame = 0
  const quiet = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  const steps = r => [
    ['任务完成', '电脑发出提醒', 0], ['固件收到动作', `约 ${r.lead} 毫秒读完指令`, r.lead],
    ['转头看向你', oneByOne() ? '三颗舵机一颗接一颗' : '三颗舵机同时动', r.lead + 20],
    ['眼睛亮起', `微笑 ${S.sec} 秒`, r.lit], ['回到原位', '恢复待机', r.dark], ['结束', '', r.end + 90],
  ]
  function stop() { cancelAnimationFrame(frame); frame = 0 }
  function pose(r, t) {
    const s = r.samples[Math.min(r.samples.length - 1, Math.max(0, Math.round((t - r.lead) / 10)))] || r.samples[0]
    ui().act = { yaw: (alertHome[0] - s.pos[0]), tilt: alertHome[2] - s.pos[2], eye: s.glow ? proofValues().pixels : null }
    act()
    return s
  }
  function mark(r, t) {
    const s = pose(r, t), at = $('.pfNow'), read = $('.pfRead')
    if (at) at.setAttribute('transform', `translate(${x(r, t)} 0)`)
    if (read) read.textContent = `${(t / 1000).toFixed(2)} 秒　${s.amps.toFixed(2)} A`
    const range = $('#pfTime')
    if (range) range.value = t
    $$('.pfSteps li').forEach((li, i) => {
      const from = steps(r)[i][2]
      li.className = r.stopped && r.failAt >= from && (steps(r)[i + 1]?.[2] ?? 1e9) > r.failAt ? 'bad' : t >= from ? 'done' : ''
    })
  }
  const x = (r, t) => (8 + t / (r.end + 400) * 304).toFixed(1)
  function start() {
    const u = ui(), v = proofValues()
    stop()
    const r = rehearseAlert({ oneByOne: oneByOne(), hold: ms(), limit: v.supply, lamps: genMetrics.ledCurrent.value(v) / 1000 })
    u.run = { ...r, playing: true, stopped: false }
    paint()
    const until = r.failAt ?? r.end + 400, began = performance.now(), project = pid
    const finish = () => {
      stop()
      if (pid !== project || ui().run !== u.run) return
      u.run.playing = false
      u.run.stopped = r.failAt != null
      settle(r)
      paint()
      updateAssistant(true)
    }
    if (quiet()) return finish()
    const tick = now => {
      if (!$('.pfGraph') || ui().run !== u.run) return stop()
      const t = Math.min(until, now - began)
      mark(u.run, t)
      if (t >= until) finish()
      else frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  }
  // The verdict is stored with a key of everything it depended on.
  function settle(r) {
    const ok = r.failAt == null
    S.rehearsal = { key: proofKey(S, ['power', 'light', 'pixels', 'sec', 'order', 'color']), ok, peak: r.peak, lit: r.lit, limit: r.limit, at: Date.now() }
    S.test = ok ? 'ok' : 'fail'
    S.confirmed ||= ok
    S.note = ok ? `整机仿真通过，峰值 ${r.peak.toFixed(2)} A` : `仿真停在转头，峰值 ${r.peak.toFixed(2)} A 超过 ${r.limit} A`
    save()
    renderNextAction()
  }
  function graph(r) {
    const top = Math.max(r.limit, r.peak) * 1.16, y = a => (86 - a / top * 74).toFixed(1)
    const until = r.stopped ? r.failAt : 1e9
    const line = r.samples.filter(s => s.t <= until + 10).map(s => x(r, s.t) + ' ' + y(s.amps)).join('L')
    return `<svg class="pfGraph" viewBox="0 0 320 104" role="img" aria-label="提醒过程中的电流，最高 ${r.peak.toFixed(2)} A，上限 ${r.limit} A">
      ${r.stopped ? '' : `<rect x="${x(r, r.lit)}" y="8" width="${(x(r, r.dark) - x(r, r.lit)).toFixed(1)}" height="78" class="lit"/><text x="${+x(r, r.lit) + 6}" y="52" class="low">亮眼</text>`}
      <path class="base" d="M8 86H312"/><path class="cap" d="M8 ${y(r.limit)}H312"/><text x="312" y="${y(r.limit) - 5}" text-anchor="end" class="low">上限 ${r.limit} A</text>
      <path class="amps" d="M${line}"/><g class="pfNow" transform="translate(${x(r, r.stopped ? r.failAt : r.playing ? 0 : r.end)} 0)"><path d="M0 6V88"/></g>
      <text x="8" y="101" class="low">0</text><text x="312" y="101" text-anchor="end" class="low">${((r.end + 400) / 1000).toFixed(1)} 秒</text></svg>`
  }
  function form(p) {
    const m = S.measured?.[p.id]
    return `<div class="pfForm">${p.unit ? `<label>测到<input id="pfValue" type="number" min="0" step="any" inputmode="decimal" value="${p.level === 'measured' ? m.value : ''}" aria-label="${p.name}实测值">${p.unit}</label>`
      : `<div class="pfPick" role="group" aria-label="结果">${cmd('pfok:1', '通过', ui().pfOk === true ? 'chosen' : '')}${cmd('pfok:0', '没通过', ui().pfOk === false ? 'chosen' : '')}</div>`}
      <input id="pfNote" maxlength="120" placeholder="怎么测的，可不填" value="${esc(p.note || '')}" aria-label="备注">
      <div>${p.level === 'measured' ? cmd('pfdrop:' + p.id, '删除记录') : ''}<span></span>${cmd('pfsave:' + p.id, '记为实测', 'cadPrimary')}</div></div>`
  }
  function overlay(u) {
    if (screen() !== 'check') return ''
    const r = u.run, list = proofs(), n = proofCount(list)
    return `<section class="gnPanel cadFloat pfPanel" aria-label="验证"><div class="gnBody">
      <div class="pfRun"><div class="pfTitle"><h3>跑一遍完成提醒</h3>${cmd('pfrun', I(r?.playing ? 'RotateCcw' : 'Play', 14) + (r?.playing ? '重来' : r ? '再跑一次' : '开始'), r?.stopped ? '' : 'cadPrimary')}</div>
      ${r ? `${graph(r)}<input id="pfTime" type="range" min="0" max="${r.stopped ? r.failAt : r.end + 400}" value="${r.stopped ? r.failAt : r.playing ? 0 : r.end}" aria-label="拖动时间" ${r.playing ? 'disabled' : ''}><p class="pfRead">${r.playing ? '' : `最高 ${(r.stopped ? r.samples.find(s => s.t >= r.failAt).amps : r.peak).toFixed(2)} A`}</p>
        ${r.stopped ? `<div class="pfStop" role="alert"><b>停在转头这一步</b><p>三颗舵机同时起动，最坏要 ${r.peak.toFixed(2)} A，超过电源的 ${r.limit} A。主控可能重启。</p>${cmd('pfsplit', '改成逐颗转动', 'cadPrimary')}</div>`
          : `<ol class="pfSteps">${steps(r).slice(0, -1).map(([a, b, t]) => `<li class="${r.playing ? '' : 'done'}"><b>${a}</b><small>${b}</small><time>${(t / 1000).toFixed(2)}</time></li>`).join('')}</ol>`}
        ${!r.playing && !r.stopped ? `<p class="pfGood">峰值 ${r.peak.toFixed(2)} A，没超过 ${r.limit} A。${oneByOne() ? '逐颗转动后，亮眼要等到 ' + (r.lit / 1000).toFixed(2) + ' 秒。' : ''}</p>` : ''}`
        : '<p class="pfLead">从任务完成到眼睛亮起，按固件的步进规则走一遍。电流超过上限就停下。</p>'}</div>
      <div class="pfSum">${['estimate', 'simulated', 'measured'].map(k => `<div class="${k}"><strong>${n[k]}</strong><span>${proofMark(k)}${proofLevels[k]}</span></div>`).join('')}</div>
      <div class="pfList">${list.map(p => `<div class="pfItem ${u.pfOpen === p.id ? 'open' : ''}"><button type="button" data-c="lab-pfopen:${p.id}" aria-expanded="${u.pfOpen === p.id}">${proofMark(p.level)}<span>${p.name}${p.old ? '<small>设计改过，要重测</small>' : ''}</span><b class="${p.bad ? 'bad' : p.level === 'none' ? 'low' : ''}">${p.value}</b></button>
        ${u.pfOpen === p.id ? `<div class="pfMore"><p>${p.basis}</p><p><b>怎么测</b>${p.how}</p>${form(p)}</div>` : ''}</div>`).join('')}</div>
      </div></section>`
  }
  function bind(u) {
    const range = $('#pfTime')
    if (range) range.oninput = () => mark(u.run, +range.value)
    if (u.run && !u.run.playing && screen() === 'check') pose(u.run, u.run.stopped ? u.run.failAt : u.run.end)
  }
  function command(k, arg) {
    if (!k.startsWith('pf')) return false
    const u = ui()
    if (k === 'pfrun') { start(); return true }
    if (k === 'pfsplit') {
      remember()
      invalidate()
      S.tune = { ...S.tune, oneByOne: true }
      S.reason = '舵机改成逐颗转动'
      credit({ text: '验证时发现，三颗舵机同时动会超过供电上限' })
      save()
      notify('已改成逐颗转动，可撤销')
      start()
      return true
    }
    if (k === 'pfopen') { u.pfOpen = u.pfOpen === arg ? '' : arg; u.pfOk = S.measured?.[arg]?.ok }
    if (k === 'pfok') u.pfOk = arg === '1'
    if (k === 'pfsave') {
      const p = proofItems.find(x => x.id === arg), value = $('#pfValue')?.value, note = $('#pfNote').value.trim()
      if (p.unit ? !(+value > 0) : u.pfOk == null) { notify(p.unit ? '请先填测到的数值' : '请先选择通过或没通过'); return true }
      remember()
      S.measured = { ...S.measured, [arg]: { ...(p.unit ? { value: +value } : { ok: u.pfOk }), note, at: Date.now(), key: proofKey(S, p.needs) } }
      u.pfOpen = ''
      // A measured limit or standby current replaces the assumption everywhere.
      if (['supply', 'standby'].includes(arg)) { u.run = null; S.rehearsal = null; S.test = '' }
      save()
      notify('已记为实测，相关估算会改用这个数')
    }
    if (k === 'pfdrop') {
      remember()
      S.measured = Object.fromEntries(Object.entries(S.measured).filter(([id]) => id !== arg))
      save()
    }
    paint()
    renderNextAction()
    return true
  }
  function leave() { stop(); const u = ui(); u.act = null; if (u.run?.playing) u.run = null }
  return { overlay, bind, command, start, leave }
}
