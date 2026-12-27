// The circuit engineer at work. RoboCam's boards are already designed, so this rebuilds the
// real layout in the order a person would draw it: outline, parts, traces, then checks that
// are computed from the same data. It is a replay and says so.
const boardGoal = /(设计|画|做|布|重画|开发).{0,8}(电路板|线路板|主控板|灯板|PCB|板子)(?!.{0,4}(界面|页面|多少|成本|价))|(电路板|线路板|PCB|板子).{0,4}(设计|画|做)(一下|出来|好)/i
const boardAsked = q => boardGoal.test(q) && !/不用|不要|多少钱|成本|报价|几块钱|生产|采购/.test(q)
const boardNames = ['主控板', '灯板']
const boardSizes = ['60.83 × 54.74', '85 × 40']
const boardPhases = ['画板框', '摆元件', '走线', '检查']
const boardPower = /^(DC_FUSED_5V|VCC|VBUS_IN|V5|3V3|LED_1 5V|\$1N(33|125|129|132))$/
const boardMm = mil => (mil * .0254).toFixed(2)

// Everything the checks say is worked out here from pads, traces and vias.
const boardFacts = (() => {
  const cache = new Map()
  const near = (x, y, s) => {
    const dx = s[4] - s[2], dy = s[5] - s[3], l = dx * dx + dy * dy
    const k = l ? Math.max(0, Math.min(1, ((x - s[2]) * dx + (y - s[3]) * dy) / l)) : 0
    return Math.hypot(x - s[2] - k * dx, y - s[3] - k * dy)
  }
  const side = (s, x, y) => (s[4] - s[2]) * (y - s[3]) - (s[5] - s[3]) * (x - s[2]) > 0
  const apart = (a, b) => side(a, b[2], b[3]) !== side(a, b[4], b[5]) && side(b, a[2], a[3]) !== side(b, a[4], a[5]) ? 0
    : Math.min(near(a[2], a[3], b), near(a[4], a[5], b), near(b[2], b[3], a), near(b[4], b[5], a))
  // A trace reaches a pad when its line crosses the pad's own rectangle.
  const touches = (t, p) => {
    const cos = Math.cos(-p.turn), sin = Math.sin(-p.turn), n = Math.max(1, Math.ceil(Math.hypot(t[4] - t[2], t[5] - t[3]) / 4))
    for (let i = 0; i <= n; i++) {
      const dx = t[2] + (t[4] - t[2]) * i / n - p.x, dy = t[3] + (t[5] - t[3]) * i / n - p.y
      if (Math.abs(dx * cos - dy * sin) <= p.w / 2 + t[6] / 2 && Math.abs(dx * sin + dy * cos) <= p.h / 2 + t[6] / 2) return true
    }
    return false
  }
  function measure(b) {
    const pads = b.chips.flatMap(([ref, , x, y, angle, list]) => list.map(([pin, px, py, w, h, tilt, net]) => {
      const r = angle * Math.PI / 180
      return { ref, pin, net, w, h, turn: (angle - tilt) * Math.PI / 180, x: x + px * Math.cos(r) - py * Math.sin(r), y: y + px * Math.sin(r) + py * Math.cos(r) }
    }))
    const nets = [...new Set(pads.map(p => p.net).filter(Boolean))], open = []
    for (const net of nets) {
      const T = b.tracks.filter(t => t[0] === net), V = b.vias.filter(v => v[3] === net), P = pads.filter(p => p.net === net)
      const root = [...Array(T.length + V.length + P.length).keys()]
      const find = i => { while (root[i] !== i) i = root[i] = root[root[i]]; return i }
      const join = (i, j) => { root[find(i)] = find(j) }
      T.forEach((t, i) => {
        // The export leaves out the short arcs at corners, so ends this close count as joined.
        for (let j = i + 1; j < T.length; j++) if (T[j][1] === t[1] && apart(t, T[j]) <= Math.max(26, (t[6] + T[j][6]) / 2)) join(i, j)
        V.forEach((v, j) => { if (near(v[0], v[1], t) <= v[2] / 2 + t[6] / 2) join(i, T.length + j) })
        P.forEach((p, j) => { if (touches(t, p)) join(i, T.length + V.length + j) })
      })
      if (new Set(P.map((p, j) => find(T.length + V.length + j))).size > 1) open.push(net)
    }
    let gap = { mil: Infinity }
    b.tracks.forEach((t, i) => {
      for (let j = i + 1; j < b.tracks.length; j++) {
        const o = b.tracks[j]
        if (o[1] !== t[1] || o[0] === t[0] || !o[0] || !t[0]) continue
        const mil = apart(t, o) - (t[6] + o[6]) / 2
        if (mil < gap.mil) {
          const [x, y] = [[t[2], t[3], o], [t[4], t[5], o], [o[2], o[3], t], [o[4], o[5], t]].sort((a, c) => near(...a) - near(...c))[0]
          gap = { mil, x, y, nets: [t[0], o[0]], layer: t[1] }
        }
      }
    })
    const inside = (x, y) => b.outline.reduce((odd, [x1, y1], i) => {
      const [x2, y2] = b.outline[(i + 1) % b.outline.length]
      return y1 > y !== y2 > y && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1 ? !odd : odd
    }, false)
    return { pads, nets, open, gap, outside: b.chips.filter(c => !inside(c[2], c[3])).map(c => c[0]) }
  }
  return b => { if (!cache.has(b)) cache.set(b, measure(b)); return cache.get(b) }
})()

// The order of work and when each piece starts, in milliseconds.
function boardPlan(b) {
  const facts = boardFacts(b), big = b.chips.length > 60
  const plan = { chips: new Map(), tracks: [], notes: [], marks: [], links: [] }
  let t = 0
  const say = (phase, text, focus) => plan.notes.push({ at: t, phase, text, focus })
  say(0, big ? '灯板要放两只眼睛，先定外形' : '先看要装哪些东西，再定外形'); t += 1300
  plan.outline = [t, 1500]; say(0, `画外形 ${big ? boardSizes[1] : boardSizes[0]} mm`); t += 1900

  const kind = ([ref]) => /^H/.test(ref) ? 0 : /^(J|CN)/.test(ref) ? 1 : /^(U|Q|Y)/.test(ref) ? 2 : 3
  const groups = [
    ['先定安装孔', '固定位置最先占住'],
    [big ? '放接口' : '放电源、USB、灯板和舵机接口', '线从这里进出'],
    [big ? '排灯珠，按两只眼睛的位置' : '放主控和芯片', '走线围着它们走'],
    ['放电阻、电容和保险丝', '贴着要保护的芯片'],
  ]
  plan.phase = [0, t]
  say(1, '按谁最不能动来排先后'); t += 900
  const step = Math.min(165, 7000 / b.chips.length)
  groups.forEach(([title], k) => {
    const list = b.chips.filter(c => kind(c) === k).sort((a, c) => a[0].localeCompare(c[0], 'en', { numeric: true }))
    if (!list.length) return
    say(1, title); t += 450
    for (const c of list) { plan.chips.set(c[0], [t, 260]); t += k < 3 && !big ? step * 1.5 : step }
    t += 350
  })

  plan.phase.push(t)
  say(2, '哪些脚要连在一起，先用细线标出来'); t += 1300
  const names = [...new Set(b.tracks.map(k => k[0]))], width = n => Math.max(...b.tracks.filter(k => k[0] === n).map(k => k[6]))
  const rank = n => n === 'GND' || !n ? 3 : boardPower.test(n) ? 0 : /^(DU|D1|D2)/.test(n) ? 1 : 2
  const order = names.sort((a, c) => rank(a) - rank(c) || width(c) - width(a))
  const total = b.tracks.reduce((n, k) => n + Math.hypot(k[4] - k[2], k[5] - k[3]), 0), speed = 9500 / total
  const why = ['先走供电，线要宽', '再走 USB，两根线并排', '走信号线', '最后接地']
  let was = -1
  for (const net of order) {
    const k = rank(net)
    if (k !== was) { was = k; say(2, why[k]); t += 420 }
    // Follow the trace from end to end, so the line grows like a hand drew it.
    const left = b.tracks.map((s, i) => [s, i]).filter(([s]) => s[0] === net)
    const from = t
    let at = left[0] && [left[0][0][2], left[0][0][3]]
    while (left.length) {
      let best = 0, flip = false, d = Infinity
      left.forEach(([s], i) => {
        const a = Math.hypot(s[2] - at[0], s[3] - at[1]), z = Math.hypot(s[4] - at[0], s[5] - at[1])
        if (Math.min(a, z) < d) { d = Math.min(a, z); best = i; flip = z < a }
      })
      const [[s, i]] = left.splice(best, 1), long = Math.max(5, Math.hypot(s[4] - s[2], s[5] - s[3]) * speed)
      plan.tracks[i] = [t, long, flip]
      plan.marks.push({ at: t, x: flip ? s[4] : s[2], y: flip ? s[5] : s[3], to: flip ? [s[2], s[3]] : [s[4], s[5]], long, net, width: s[6] })
      at = flip ? [s[2], s[3]] : [s[4], s[5]]
      t += long
    }
    // Pads still waiting for a trace, joined the shortest way.
    const wait = net && net !== 'GND' ? facts.pads.filter(p => p.net === net) : []
    const done = wait.splice(0, 1)
    while (wait.length) {
      let pair, d = Infinity
      for (const a of done) for (const c of wait) { const l = Math.hypot(a.x - c.x, a.y - c.y); if (l < d) { d = l; pair = [a, c] } }
      plan.links.push([...pair, from, t])
      done.push(...wait.splice(wait.indexOf(pair[1]), 1))
    }
  }
  plan.vias = b.vias.map(([x, y, , net]) => {
    let at = t, d = Infinity
    b.tracks.forEach((s, i) => { if (s[0] === net) for (const e of [0, 2]) { const l = Math.hypot(s[2 + e] - x, s[3 + e] - y); if (l < d) { d = l; at = plan.tracks[i][0] + plan.tracks[i][1] } } })
    return at
  })
  t += 500

  plan.phase.push(t)
  for (const [i, text] of ['元件有没有超出外形', '该连的脚有没有都连上', '线和线之间最窄有多少', '还有哪些没法在这里确认'].entries()) { say(3, text, ['outline', 'nets', 'gap', ''][i]); t += 1250 }
  plan.end = t
  return plan
}

const boardResult = (b, i) => {
  const f = boardFacts(b), rest = f.nets.length - f.open.length, gnd = f.open.includes('GND'), others = f.open.filter(n => n !== 'GND')
  return [
    f.outside.length ? `${f.outside.join('、')} 的中心在外形之外` : `${b.chips.length} 个元件都在外形以内`,
    `${rest} 组连线已接通（圆弧转角没有导出，断口小于 0.7 mm 按连着算）` + (others.length ? `，${others.join('、')} 还断着` : '') + (gnd ? '。GND 要靠铺铜，这份数据里没有铺铜，没法确认' : ''),
    `两条线最窄处约 ${boardMm(f.gap.mil)} mm，在 ${f.gap.nets.join(' 和 ')} 之间，下单前要问板厂能不能做`,
    i ? '亮度和发热没有实测，Gerber 还没导出' : '供电按 3 A 估算，没有实测，Gerber 还没导出',
  ]
}

// What the engineer writes in the conversation while drawing. Reloading shows it finished.
function boardNotes(m) {
  const b = rcEngineeringData.pcb[m.board], live = boardLive?.m === m ? boardLive : null, step = live ? live.phase : 4
  const text = [
    `${boardSizes[m.board]} mm`,
    live && step === 1 ? `${live.placed} / ${b.chips.length} 个` : `${b.chips.length} 个，先放固定位置的，再放芯片，最后放小件`,
    live && step === 2 ? live.note : '供电最宽，然后是信号，最后接地',
    live && step === 3 ? live.note : '四项，结果在下面',
  ]
  const rows = boardPhases.map((name, i) => `<li class="${i < step ? 'done' : i === step ? live.on ? 'now' : 'held' : ''}"><i>${i < step ? I('Check', 12) : ''}</i><b>${name}</b><span>${i <= step ? esc(text[i]) : ''}</span></li>`).join('')
  return `<ol class="bwSteps">${rows}</ol>` + (step < 4 ? '' : `<p class="bwSum">${boardNames[m.board]}画好了，检查结果：</p><ul class="bwFound">${boardResult(b, m.board).map(s => `<li>${esc(s)}</li>`).join('')}</ul>
    <div class="bwNext">${btn('lab-bwgap:' + m.board, '看最窄处', 'chatAct')}${btn('lab-bwstart:' + (1 - m.board), '接着画' + boardNames[1 - m.board], 'chatAct')}</div>`)
}
let boardLive = null

function createBoardWork({ ui, cmd, room, refresh }) {
  const plans = new Map()
  const planOf = i => { if (!plans.has(i)) plans.set(i, boardPlan(rcEngineeringData.pcb[i])); return plans.get(i) }
  const now = () => ui().work || null
  // The board on screen, if the engineer is still drawing it.
  const shown = () => { const w = now(); return w && w.board === ui().board ? w : null }

  // An empty board waits while the interface is put together.
  function prepare(i) {
    const u = ui()
    u.work = { board: i, t: 0, on: false, phase: 0, note: '', placed: 0, m: null }
    Object.assign(u, { board: i, chip: i ? 'CN1' : 'U1', net: '', zoom: 1, pan: [0, 0], layer: [true, true, true, true] })
    boardLive = null
  }
  function start() {
    const w = now()
    if (!w || w.m) return
    w.m = { q: '', a: boardNames[w.board] + '画好了。', board: w.board, name: roles[2], speaker: 2, ctx: '电路', at: Date.now(), rev: S.rev, workspaceEvent: true }
    ;(agentRooms[room] ||= emptyRoom()).messages.push(w.m)
    w.on = true
    boardLive = w
    if (calm()) w.t = planOf(w.board).end
    refresh()
    // On from the task sheet to the steps.
    requestAnimationFrame(() => requestAnimationFrame(() => { if (now() === w) scrollLatest() }))
  }
  // The task sheet stays in view for a moment before the first line is drawn.
  function begin() {
    const w = now()
    if (w) setTimeout(() => { if (now() === w) start() }, calm() ? 0 : 1800)
  }
  function finish() {
    const w = now()
    if (!w) return
    ui().work = null
    boardLive = null
    ;(ui().drawn ||= {})[w.board] = true
    refresh()
    save()
  }
  const skip = () => { const w = now(); if (w) { if (!w.m) start(); if (now()) finish() } }
  function hold(on = !now()?.on) {
    const w = now()
    if (!w?.m || w.on === on) return
    w.on = on
    sync()
  }

  const intro = i => `收到。${boardNames[i]}已经设计好了，我按真实数据从头画一遍，不是现场新设计。可以随时说“停一下”或“跳过”。`
  // Words that steer the work while it runs.
  function heard(q) {
    if (!now()) return ''
    if (/^(先)?(停|暂停|等一下|等等)/.test(q)) { hold(false); return `好，停在“${boardPhases[now().phase]}”这一步。说“继续”我就接着画。` }
    if (/^(继续|接着画|接着来|往下)/.test(q) && !/灯板|主控/.test(q)) { hold(true); return '好，接着画。' }
    if (/^(跳过|直接(看|给)|快进|不看了)/.test(q)) {
      const i = now().board
      skip()
      return `好，${boardNames[i]}直接画完了。\n` + boardResult(rcEngineeringData.pcb[i], i).join('。\n') + '。'
    }
    return ''
  }

  // How much of each piece is on the board at this moment. 1 once nothing is being drawn.
  function amount() {
    const w = shown()
    if (!w) return null
    const p = planOf(w.board), part = (at, long) => Math.max(0, Math.min(1, (w.t - at) / long))
    return {
      outline: part(...p.outline), chip: ref => part(...p.chips.get(ref)), track: i => part(p.tracks[i][0], p.tracks[i][1]), flip: i => p.tracks[i][2],
      via: i => w.t >= p.vias[i], links: w.t >= p.phase[2] ? p.links.filter(l => w.t < l[3]) : [], fade: part(p.phase[2], 700), check: p.notes.findLast(n => n.at <= w.t)?.focus || '',
    }
  }
  const last = (list, t) => { let a = 0, z = list.length; while (a < z) { const k = a + z >> 1; list[k].at <= t ? a = k + 1 : z = k } return list[a - 1] }
  // Where the engineer's hand is, in board units.
  function hand() {
    const w = shown(), b = rcEngineeringData.pcb[w.board], p = planOf(w.board)
    if (w.phase === 0) {
      const k = Math.max(0, Math.min(1, (w.t - p.outline[0]) / p.outline[1])) * b.outline.length, i = Math.floor(k), a = b.outline[i % b.outline.length], z = b.outline[(i + 1) % b.outline.length]
      return [a[0] + (z[0] - a[0]) * (k - i), a[1] + (z[1] - a[1]) * (k - i)]
    }
    if (w.phase === 1) { const c = b.chips.find(c => c[0] === w.ref); return c ? [c[2], c[3]] : b.outline[0] }
    if (w.phase === 2) {
      const s = last(p.marks, w.t)
      if (!s) { const c = b.chips.find(c => c[0] === w.ref); return c ? [c[2], c[3]] : b.outline[0] }
      const k = Math.min(1, (w.t - s.at) / s.long)
      return [s.x + (s.to[0] - s.x) * k, s.y + (s.to[1] - s.y) * k]
    }
    const f = boardFacts(b)
    return [f.gap.x, f.gap.y]
  }

  const bar = () => {
    const w = shown()
    if (!w) return ''
    return `<div class="bwBar"><div><b></b><span></span></div>${cmd('bwhold', I('Pause', 14) + '<span>暂停</span>', 'bwHold')}${cmd('bwskip', '跳过')}<i class="bwLine"><i></i></i></div>`
  }
  const layer = () => !shown() ? '' : `<em class="bwTag">回放 RoboCam 已有的设计</em>
      <div class="bwHand" hidden><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M3 2 17 9.2 10.6 11 8 17Z"/></svg><span>${roles[2]}</span></div>`
  const put = (el, text) => { if (el && el.textContent !== text) el.textContent = text }
  let wrote = '', x, y
  // Everything around the canvas follows the hand: list, properties, count and conversation.
  function sync() {
    const w = shown()
    if (!w || !$('.bwBar')) return
    const b = rcEngineeringData.pcb[w.board], p = planOf(w.board)
    w.phase = w.t < p.phase[1] ? 0 : w.t < p.phase[2] ? 1 : w.t < p.phase[3] ? 2 : 3
    w.note = w.m ? last(p.notes, w.t)?.text || '' : '正在准备画布'
    w.placed = 0
    for (const [ref, [at]] of p.chips) if (at <= w.t) { w.placed++; w.ref = ref }
    let lines = 0
    for (const [at] of p.tracks) if (at <= w.t) lines++
    put($('.bwBar b'), w.m ? w.on ? boardPhases[w.phase] : '已暂停' : '准备')
    put($('.bwBar div span'), w.note)
    $('.bwLine i').style.width = w.t / p.end * 100 + '%'
    const hold = $('.bwHold')
    if (hold.dataset.on !== String(w.on)) { hold.dataset.on = String(w.on); hold.innerHTML = I(w.on || !w.m ? 'Pause' : 'Play', 14) + `<span>${w.on || !w.m ? '暂停' : '继续'}</span>`; hold.disabled = !w.m }
    // The switcher breathes while the board is being drawn.
    if (rcLab.nav && rcLab.nav.working !== w.on) queueMicrotask(() => { if (rcLab.active()) rcLab.syncNav() })
    put($('.elBoard small'), w.phase < 1 ? boardSizes[w.board] + ' mm' : `${w.placed} / ${b.chips.length} 个元件　${lines} / ${b.tracks.length} 段走线`)
    // The parts list fills as parts reach the board.
    if (Number($('.elChips').dataset.n) !== w.placed) {
      $('.elChips').dataset.n = w.placed
      for (const n of $$('.elChips button')) n.hidden = !(p.chips.get(n.dataset.c.split(':')[1])?.[0] <= w.t)
      put($('.elChips').closest('.elGroup').querySelector('h5'), '元件 · ' + w.placed)
      const fresh = $(`.elChips [data-c="lab-chip:${w.ref}"]`), list = $('.elChips')
      for (const n of $$('.elChips button.chosen')) n.classList.remove('chosen')
      if (fresh && w.phase === 1) { fresh.classList.add('chosen'); const rail = fresh.closest('.elList'), low = fresh.getBoundingClientRect().bottom - rail.getBoundingClientRect().bottom; if (low > 0) rail.scrollTop += low + 12 }
    }
    const c = b.chips.find(c => c[0] === w.ref), s = last(p.marks, w.t), info = w.phase === 0 ? ['外形', boardSizes[w.board] + ' mm']
      : w.phase === 1 ? c ? [`${c[0]}　${c[0] === 'U1' && !w.board ? 'XIAO ESP32-S3' : c[1]}`, `连到　${[...new Set(c[5].map(k => k[6]).filter(Boolean))].join(' · ') || '没有电气连接'}`] : ['元件', '还没开始放']
      : w.phase === 2 ? s ? [s.net || '未命名网络', `线宽 ${boardMm(s.width)} mm　连 ${boardFacts(b).pads.filter(k => k.net === s.net).length} 个焊盘`] : ['走线', '细线表示还没连上的脚']
      : ['检查', w.note]
    put($('.elInfo strong'), info[0]); put($('.elInfo p'), info[1])
    // The conversation is only rewritten when its words change.
    const words = [w.phase, w.on, w.phase === 1 ? w.placed : w.note].join()
    const steps = w.m && [...thread.querySelectorAll('.bwSteps')].at(-1)
    if (steps && words !== wrote) {
      wrote = words
      const box = document.createElement('div')
      box.innerHTML = boardNotes(w.m)
      steps.replaceChildren(...box.querySelector('.bwSteps').children)
    }
  }
  // Runs with the canvas. Leaving the page or the board leaves the work where it was.
  function run(draw, place) {
    let frame, was = performance.now(), dead = false
    x = y = undefined
    const tick = time => {
      if (dead) return
      const w = shown()
      if (!w) return
      const dt = Math.min(90, time - was)
      was = time
      if (w.on) w.t += dt
      if (w.t >= planOf(w.board).end) return finish()
      sync()
      draw()
      const el = $('.bwHand')
      if (el && w.m) {
        const [hx, hy] = place(hand())
        const k = x === undefined ? 1 : 1 - Math.exp(-dt / (w.phase === 2 ? 45 : 90))
        x = (x ?? hx) + (hx - (x ?? hx)) * k; y = (y ?? hy) + (hy - (y ?? hy)) * k
        el.hidden = false
        el.style.transform = `translate(${x}px,${y}px)`
      }
      frame = requestAnimationFrame(tick)
    }
    if (shown()) { wrote = ''; frame = requestAnimationFrame(tick) }
    return () => { dead = true; cancelAnimationFrame(frame) }
  }
  function command(k, arg) {
    const u = ui(), w = now()
    if (k === 'bwhold') hold()
    else if (k === 'bwskip') skip()
    else if (k === 'bwstart') { prepare(arg === undefined ? u.board : Number(arg)); start() }
    else if (k === 'bwgap') {
      const i = Number(arg), b = rcEngineeringData.pcb[i], g = boardFacts(b).gap
      if (w) skip()
      Object.assign(u, { board: i, net: '', spot: { board: i, x: g.x, y: g.y } })
      refresh()
    } else {
      // Picking something yourself means you want to look, so the engineer waits.
      if (w?.on && ['chip', 'net'].includes(k)) { hold(false); notify('先停在这里，点“继续”接着画') }
      return false
    }
    return true
  }
  return { prepare, start, begin, skip, intro, heard, amount, bar, layer, run, sync, command, now, shown }
}
