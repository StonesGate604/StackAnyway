// The software interface. Its skeleton is fixed: resources, canvas, debug panel. The canvas
// opens on the running program, because most people judge the reminder, not its code. Tools
// arrive by request. Tools, preview and code all edit one draft, which is accepted or
// rejected change by change. The source below is an example and is never compiled.
const softBase = { rows: [0, 0, 60, 126, 195, 129, 0, 0], hold: 2, poll: 2000, place: 'bottom-right', look: 'window', stay: 5 }
const softFaces = [['原来的笑脸', [0, 0, 60, 126, 195, 129, 0, 0]], ['圆一点', [0, 60, 126, 231, 195, 0, 0, 0]], ['眯眯眼', [0, 0, 0, 126, 255, 129, 0, 0]], ['眨眼', [0, 0, 0, 0, 255, 126, 0, 0]], ['注视', [0, 24, 60, 60, 60, 60, 24, 0]]]
const softPlaces = { 'bottom-right': '右下角', 'top-right': '右上角', 'top-center': '顶部居中', 'bottom-left': '左下角' }
const softLooks = { window: '标准窗口', card: '卡片', pill: '细条' }
const softTime = n => n < 1000 ? `${Math.round(n)} 毫秒` : `${+(n / 1000).toFixed(1)} 秒`
// Fields a tool edits, the file they live in and how a change reads.
const softFields = {
  rows: { file: 'eyes.ts', tool: 'mood', name: '笑脸图案', read: () => '重画' },
  hold: { file: 'eyes.ts', tool: 'mood', name: '微笑时长', read: v => v + ' 秒' },
  poll: { file: 'watcher.ts', tool: 'timing', name: '检查间隔', read: softTime },
  place: { file: 'reminder.ts', tool: 'popup', name: '窗口位置', read: v => softPlaces[v] },
  look: { file: 'reminder.ts', tool: 'popup', name: '窗口样式', read: v => softLooks[v] },
  stay: { file: 'reminder.ts', tool: 'popup', name: '停留时间', read: v => v + ' 秒' },
}
const softAsked = (q, here) => {
  if (/费电|电流|亮度|太亮|太暗|成本/.test(q)) return ''
  const at = here === 'desktop'
  if (/提醒.{0,8}(晚|慢|延迟|不及时)|(晚|慢)了.{0,4}(秒|才)/.test(q) || at && /晚|延迟|太慢|及时|检查间隔|隔多久/.test(q)) return 'timing'
  if (/提醒(的)?(窗口|弹窗|框|通知)|弹窗/.test(q) || at && /窗口|通知|右上|右下|左下|顶部|停留|卡片|细条/.test(q)) return 'popup'
  if (at && /笑|表情|眼神|眨眼|注视|图案|像素|重画/.test(q)) return 'mood'
  return ''
}
// Firmware 0.1.0 maps 8 × 8 to 6 × 6 by area on a shared 24 × 24 grid.
const softShrink = rows => Array.from({ length: 36 }, (_, i) => {
  let lit = 0
  for (let v = 0; v < 4; v++) for (let k = 0; k < 4; k++) lit += rows[Math.floor((4 * Math.floor(i / 6) + v) / 3)] >> (7 - Math.floor((4 * (i % 6) + k) / 3)) & 1
  return Math.floor((14 * lit + 8) / 16) / 14
})
const softSource = v => ({
  'main.ts': `import { watchTask } from './watcher'
import { showReminder } from './reminder'
import { SMILE, HOLD } from './eyes'
import { play } from './robocam'

// 任务做完时，窗口和 RoboCam 一起提醒
watchTask(name => {
  showReminder(name)
  play(SMILE, HOLD)
})`,
  'watcher.ts': `import { currentTask } from './tasks'

// 每隔一段时间看一次任务做完没有
const CHECK_EVERY = ${v.poll} // 毫秒

export function watchTask(done: (name: string) => void) {
  let last = currentTask().state
  setInterval(() => {
    const task = currentTask()
    if (last !== 'done' && task.state === 'done') done(task.name)
    last = task.state
  }, CHECK_EVERY)
}`,
  'reminder.ts': `import { BrowserWindow } from 'electron'
import { corner } from './layout'

const style = {
  place: '${v.place}',
  look: '${v.look}',
  stay: ${v.stay * 1000}, // 毫秒
}

export function showReminder(task: string) {
  const win = new BrowserWindow({ ...corner(style.place), frame: false, show: false })
  win.loadFile('reminder.html', { query: { task, look: style.look } })
  // 显示时不抢走正在输入的光标
  win.once('ready-to-show', () => win.showInactive())
  setTimeout(() => win.close(), style.stay)
}`,
  'eyes.ts': `// 8 × 8 图案，1 是点亮。固件会缩成灯板上的 6 × 6
export const SMILE = [
${v.rows.map(n => `  0b${n.toString(2).padStart(8, '0')},`).join('\n')}
]

// 笑多久，毫秒
export const HOLD = ${v.hold * 1000}`,
  'robocam.ts': `import { port } from './serial'

// 把图案发给 RoboCam，两只眼睛相同
export function play(rows: number[], hold: number) {
  const hex = rows.map(n => n.toString(16).padStart(2, '0')).join('')
  port.write(sequence(hex, hex, hold))
}`,
})

function createDesktop({ ui, cmd, icon, screen, frame, toolbar, syntax, repaint, paint, show, ripple }) {
  const st = () => ui().soft ||= { draft: {}, why: {}, view: 'app', file: 'watcher.ts', line: 0, tabs: ['watcher.ts'], pane: '', device: 'both', logs: [], tty: [] }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
  // A pattern drawn on the 6 × 6 lamps elsewhere is enlarged for the 8 × 8 source.
  function base() {
    const kept = S.soft || {}, lamps = S.tune?.pixels
    const rows = kept.rows || lamps && Array.from({ length: 8 }, (_, y) => Array.from({ length: 8 }, (_, x) => lamps[Math.floor(y * .75) * 6 + Math.floor(x * .75)] > .3 ? 1 << (7 - x) : 0).reduce((a, b) => a | b))
    return { ...softBase, ...kept, hold: S.sec, ...(rows && { rows }) }
  }
  const now = () => ({ ...base(), ...st().draft })
  const seen = () => st().before ? base() : now()
  const changes = () => Object.keys(st().draft)
  function set(key, value, why = '') {
    const s = st()
    s.before = false
    if (same(value, base()[key])) { delete s.draft[key]; delete s.why[key] }
    else { s.draft[key] = value; if (why || !s.why[key]) s.why[key] = why || '你在工具里改的' }
  }
  const lineOf = (key, row = 0) => {
    const at = { rows: 3 + row, hold: 13, poll: 4, place: 5, look: 6, stay: 7 }[key]
    return [softFields[key].file, at]
  }
  const keyAt = (file, line) => Object.keys(softFields).find(k => softFields[k].file === file && (k === 'rows' ? line > 2 && line < 11 : lineOf(k)[1] === line))
  function open(file, line = 0) {
    const s = st()
    Object.assign(s, { file, line })
    if (!s.tabs.includes(file)) s.tabs.push(file)
  }

  // ── Conversation: a request opens a tool with a first proposal in it ──
  function propose(key, q) {
    const v = now(), put = {}
    const sec = q.match(/(\d+(?:\.\d+)?)\s*(毫秒|秒)/), ms = sec && +sec[1] * (sec[2] === '秒' ? 1000 : 1)
    if (key === 'timing') {
      const aim = sec && /检查|间隔|每|改/.test(q) ? Math.min(3000, Math.max(100, Math.round(ms / 100) * 100)) : 200
      if (aim !== v.poll) put.poll = [aim, `现在每 ${softTime(v.poll)}才看一次任务状态，刚好错过就要等满这么久。`]
    } else if (key === 'popup') {
      const place = /右上/.test(q) ? 'top-right' : /左下/.test(q) ? 'bottom-left' : /右下/.test(q) ? 'bottom-right' : /顶|上面|居中/.test(q) ? 'top-center' : ''
      const look = /卡片/.test(q) ? 'card' : /细条|小一点|低调|简单/.test(q) ? 'pill' : /标准/.test(q) ? 'window' : ''
      if (place) put.place = [place, '按你说的位置。']
      if (look) put.look = [look, '按你说的样子。']
      if (ms) put.stay = [Math.min(15, Math.max(1, Math.round(ms / 1000))), '按你说的时间。']
      if (!place && !look && !ms && v.look === 'window') put.look = ['card', '去掉标题栏，先看到哪件事做完了。']
    } else {
      const pick = /眨眼/.test(q) ? 3 : /注视|盯/.test(q) ? 4 : /眯/.test(q) ? 2 : /原来|还原/.test(q) ? 0 : /不好看|换|圆|难看|别扭|重新/.test(q) ? 1 : -1
      if (ms) put.hold = [Math.min(5, Math.max(.5, Math.round(ms / 500) / 2)), '按你说的时间。']
      else if (pick >= 0) put.rows = [softFaces[pick][1], pick === 1 ? '原来的弧线缩到 6 × 6 后边缘发虚，加粗后更清楚。' : '按你说的表情。']
    }
    for (const [k, [value]] of Object.entries(put)) if (same(value, v[k])) delete put[k]
    return put
  }
  function reply(key, q) {
    const v = now(), put = propose(key, q)
    const list = Object.entries(put).map(([k, [value]]) => k === 'rows' ? '换了一个笑脸' : `${softFields[k].name}改成${softFields[k].read(value)}`).join('，')
    if (key === 'timing') return put.poll ? `软件每 ${softTime(v.poll)}才检查一次任务，所以最多会晚这么久。我先改成 ${softTime(put.poll[0])}检查一次，你可以运行看看，合适再应用。` : `现在每 ${softTime(v.poll)}检查一次，最多晚这么久。拖动右边的数值可以再调。`
    if (list) return `${list}，左边已经能看到效果。合适就应用，也可以在右边接着调。`
    return key === 'mood' ? '点格子就能重画，屏幕上方的 RoboCam 会一起变。' : '在右边换位置、样子和停留时间，左边会一起变。'
  }
  function take(key, q) {
    for (const [k, [value, why]] of Object.entries(propose(key, q))) set(k, value, why)
    const first = Object.keys(softFields).find(k => softFields[k].tool === key)
    open(...lineOf(st().draft[first] === undefined ? Object.keys(st().draft).find(k => softFields[k].tool === key) || first : first))
    if (key === 'mood' && st().draft.rows) open('eyes.ts', 3 + Math.max(0, now().rows.findIndex((n, y) => n !== base().rows[y])))
    rest()
  }
  function settle(keys, yes) {
    const s = st(), v = s.draft
    keys = keys.filter(k => k in v)
    if (!keys.length) return
    if (yes) {
      const b = base()
      remember()
      invalidate()
      S.reason = keys.map(k => k === 'rows' ? '重画笑脸' : `${softFields[k].name} ${softFields[k].read(b[k])} → ${softFields[k].read(v[k])}`).join('，')
      const { hold, ...rest } = Object.fromEntries(keys.map(k => [k, v[k]]))
      if (hold) S.sec = hold
      if (Object.keys(rest).length) S.soft = { ...S.soft, ...rest }
      if (rest.rows) S.tune = { ...S.tune, pixels: softShrink(rest.rows) }
    }
    for (const k of keys) { delete s.draft[k]; delete s.why[k] }
    s.before = false
    if (s.view === 'diff' && !changes().length) s.view = 'app'
    if (yes) { credit(); save(); ripple(keys); notify('已应用到草稿，可撤销') }
  }

  // ── The run: slowest case, one detection interval after the task ends ──
  const lag = 50
  function moments(v = seen()) {
    const r = rehearseAlert({ oneByOne: oneByOne(), hold: v.hold * 1000, limit: 99, lamps: 0 })
    const found = v.poll, shown = found + lag, lit = found + r.lit, dark = found + r.dark, gone = shown + v.stay * 1000
    return { found, shown, lit, dark, gone, end: Math.max(dark, gone), list: [[0, '任务做完了', 'main.ts', 7], [found, '软件发现任务完成', ...lineOf('poll')], [shown, '提醒窗口出现', 'reminder.ts', 15], [lit, 'RoboCam 笑了', 'main.ts', 9], [dark, '笑脸结束，恢复待机', ...lineOf('hold')], [gone, '窗口自己关掉', 'reminder.ts', 16]].sort((a, b) => a[0] - b[0]) }
  }
  let timer = 0
  function rest() { cancelAnimationFrame(timer); st().run = null }
  function start() {
    const s = st()
    if (s.run?.on) { s.run.on = false; cancelAnimationFrame(timer); return stageRun() }
    if (!s.run || s.run.done) { s.run = { t: -700, at: -1 }; s.logs = [] }
    s.run.on = true
    let last = performance.now()
    const tick = n => {
      const r = s.run
      if (!r?.on || !$('.sfScene')) return
      r.t += Math.min(60, n - last)
      last = n
      if (r.t >= moments().end + 300) Object.assign(r, { on: false, done: true })
      stageRun()
      if (r.on) timer = requestAnimationFrame(tick)
    }
    stageRun()
    timer = requestAnimationFrame(tick)
  }
  function step() {
    const s = st(), m = moments()
    cancelAnimationFrame(timer)
    if (!s.run || s.run.done) { s.run = { t: -1, at: -1 }; s.logs = [] }
    s.run.on = false
    const next = m.list.find(e => e[0] > s.run.t)
    if (next) s.run.t = next[0]
    if (next === m.list.at(-1)) s.run.done = true
    stageRun()
  }
  // Put one moment on screen. Without a run it is the moment the reminder is up.
  function stageRun() {
    const s = st(), scene = $('.sfScene'), m = moments(), r = s.run, v = seen()
    if (r) {
      const at = m.list.findLastIndex(e => e[0] <= r.t)
      while (r.at < at) {
        const [t, name, file, line] = m.list[++r.at]
        s.logs.push(`${(t / 1000).toFixed(2)} 秒  ${name}`)
        r.now = [file, line]
        if (s.view === 'code' && !r.on) { open(file, line); repaintMain(); return }
      }
    }
    const run = $('.elTools .elRun span')
    if (run) run.textContent = r?.on ? '暂停' : r && !r.done ? '继续' : '运行'
    const lines = $('.sfOut')
    if (lines) { lines.innerHTML = output(); lines.scrollTop = lines.scrollHeight }
    if (!scene) return
    const up = !r || r.t >= m.shown && r.t < m.gone, glow = !r || r.t >= m.lit && r.t < m.dark, done = !r || r.t >= 0
    scene.classList.toggle('up', up)
    scene.classList.toggle('done', done)
    const face = softShrink(v.rows), lamps = !s.draft.rows && S.tune?.pixels || face
    scene.querySelectorAll('.sfEye i').forEach((dot, i) => {
      const x = i % 6, y = Math.floor(i % 36 / 6)
      dot.style.setProperty('--v', glow ? (s.before ? softShrink(base().rows) : lamps)[i % 36] : x > 1 && x < 4 && y > 0 && y < 5 ? .8 : 0)
    })
    $('.sfWork output').textContent = done ? '已完成' : `${Math.max(90, Math.min(99, 100 + Math.floor(r.t / 70)))}%`
    $('.sfNow').textContent = !r ? '提醒出现时的样子。点窗口或 RoboCam 可以直接改' : r.t < 0 ? '任务快做完了…' : `${(Math.min(r.t, m.end) / 1000).toFixed(2)} 秒　${m.list[r.at]?.[1] || ''}`
  }

  // ── Canvas ──
  const eye = () => `<span class="sfEye">${'<i></i>'.repeat(36)}</span>`
  function preview() {
    const v = seen(), s = st()
    return `<div class="sfStage elDots"><div class="sfScene up done ${s.device}" data-place="${v.place}" data-look="${v.look}">
      ${cmd('screen:mood', `<span class="sfShell"></span><span class="sfFront"><b></b>${eye()}${eye()}</span><span class="sfClip"></span>`, 'sfCam' + (screen() === 'mood' ? ' chosen' : ''), '修改表情')}
      <div class="sfMonitor"><div class="sfWork"><div class="sfDots"><i></i><i></i><i></i></div><main><b>设计稿导出</b><progress max="100" value="100"></progress><output>已完成</output></main></div>
        ${cmd('screen:popup', `<span class="sfTitle">ROBO<em>×</em></span><span class="sfMsg"><i>${I('Check', 15)}</i><span><b>设计稿导出完成</b><small>RoboCam · 刚刚</small></span></span>`, 'sfPop' + (screen() === 'popup' ? ' chosen' : ''), '修改窗口样式')}
        <div class="sfBar"><i></i><i></i><i></i><i></i></div></div><div class="sfFoot"></div></div><p class="sfNow"></p></div>`
  }
  function code() {
    const s = st(), v = softSource(now())[s.file].split('\n'), b = softSource(base())[s.file].split('\n')
    const row = (text, n, cl, mark) => cmd('softline:' + n, `<span>${mark || n}</span><code>${syntax(text)}</code>`, cl)
    return `<div class="sfFiles" role="group" aria-label="打开的文件">${s.tabs.map(f => `<div class="${f === s.file ? 'chosen' : ''}">${cmd('softfile:' + f, f)}${s.tabs.length > 1 ? cmd('softclose:' + f, I('X', 12), '', '关闭 ' + f) : ''}</div>`).join('')}</div>
      <div class="elCode sfCode">${v.map((l, i) => (l === b[i] ? '' : row(b[i], i + 1, 'elCut', '−')) + row(l, i + 1, (l === b[i] ? '' : 'elAdd ') + (i + 1 === s.line ? 'chosen' : '') + (keyAt(s.file, i + 1) ? ' linked' : ''))).join('')}</div>`
  }
  function hunk(k) {
    const f = softFields[k].file, v = softSource({ ...base(), [k]: now()[k] })[f].split('\n'), b = softSource(base())[f].split('\n')
    const at = b.map((l, i) => l === v[i] ? -1 : i).filter(i => i >= 0), line = (i, l, m) => `<code class="${m === '−' ? 'del' : 'add'}"><i>${m}</i>${esc(l)}</code>`
    return at.map(i => line(i, b[i], '−')).join('') + at.map(i => line(i, v[i], '+')).join('')
  }
  function diff() {
    const list = changes()
    return `<div class="sfDiff">${list.length ? list.map(k => { const f = softFields[k]; return `<article><div class="sfHead"><b>${f.name}</b><span>${k === 'rows' ? '' : `${f.read(base()[k])} → ${f.read(now()[k])}`}</span>${cmd('softno:' + k, '拒绝')}${cmd('softyes:' + k, I('Check', 14) + '接受', 'elAsk')}</div>
      <p>${esc(st().why[k])}</p><div class="gnCode">${cmd('softgo:' + k, f.file, 'sfGo', '在代码里查看')}<pre>${hunk(k)}</pre></div></article>` }).join('') : '<p class="sfNone">没有等你决定的修改。在对话里说想改什么，或者点预览里的窗口和 RoboCam。</p>'}</div>`
  }
  function info() {
    const list = changes(), v = now()
    if (!list.length) return `<div class="elInfo"><div><strong>完成提醒</strong><p>${softPlaces[v.place]}弹出${softLooks[v.look]}，停留 ${v.stay} 秒。RoboCam 笑 ${v.hold} 秒。</p></div>${cmd('ask', I('Sparkles', 15) + '询问工程师', 'elAsk')}</div>`
    return `<div class="elInfo sfReview"><div><strong>${list.length} 处修改等你决定</strong><p>${list.map(k => softFields[k].name).join('、')}</p></div>
      ${st().view === 'app' ? `<span class="sfSwap">${cmd('softwas:1', '原来', st().before ? 'chosen' : '')}${cmd('softwas:0', '修改后', st().before ? '' : 'chosen')}</span>` : ''}${st().view === 'diff' ? '' : cmd('softview:diff', '逐处查看')}${cmd('softno', '放弃')}${cmd('softyes', I('Check', 14) + '应用', 'elRun')}</div>`
  }

  // ── Debug panel ──
  function problems() {
    const v = now(), out = [], m = moments(v)
    if (v.poll >= 1000) out.push(['timing', `提醒最多会晚 ${softTime(v.poll)}`, ...lineOf('poll')])
    if (!v.rows.some(Boolean)) out.push(['mood', '眼睛一颗灯都没亮', ...lineOf('rows')])
    if (m.gone < m.dark) out.push(['popup', '窗口比笑脸先消失', ...lineOf('stay')])
    return out
  }
  const output = () => st().logs.length ? st().logs.map(l => `<div>${esc(l)}</div>`).join('') : '<div>还没运行过。点「运行」会按最慢的情况走一遍，从任务做完开始计时。</div>'
  function debug() {
    const s = st(), list = problems(), tab = (k, name, n = '') => `<button type="button" data-c="lab-softpane:${k}" aria-pressed="${s.pane === k}" class="${s.pane === k ? 'chosen' : ''}">${name}${n ? `<b>${n}</b>` : ''}</button>`
    const body = { problems: () => list.length ? list.map(([tool, text, file, line], i) => `<div class="sfProblem">${cmd('screen:' + tool, esc(text))}${cmd(`softopen:${file}=${line}`, `${file} 第 ${line} 行`)}</div>`).join('') : '<div>没有发现问题</div>', output,
      terminal: () => s.tty.map(l => `<div>${esc(l)}</div>`).join('') + `<label class="sfType">robo ›<input id="sfType" autocomplete="off" spellcheck="false" aria-label="终端命令" placeholder="输入 help 看看能做什么"></label>` }
    return `<section class="elConsole sfDebug ${s.pane ? 'open' : ''}" aria-label="调试面板"><div class="elConsoleBar">${tab('output', '输出')}${tab('problems', '问题', list.length)}${tab('terminal', '终端')}<span class="elGrow"></span>
      ${s.pane ? cmd('softpane:' + s.pane, I('ChevronDown', 15), '', '收起调试面板') : ''}</div>${s.pane ? `<div class="elLines ${s.pane === 'output' ? 'sfOut' : ''}">${body[s.pane]()}</div>` : ''}</section>`
  }
  function type(text) {
    const s = st(), say = l => s.tty.push(...[].concat(l))
    s.tty.push('robo › ' + text)
    if (text === 'run') { say('开始运行，结果在「输出」里'); s.pane = 'output'; s.run = null; repaintMain(); start(); return }
    if (text === 'diff') say(changes().length ? changes().map(k => `${softFields[k].file}  ${softFields[k].name}`) : '没有修改')
    else if (text === 'ls') say(Object.keys(softSource(base())).map(f => 'src/' + f))
    else if (text === 'clear') s.tty = []
    else if (text === 'help') say(['run    运行一遍提醒', 'diff   列出还没应用的修改', 'ls     列出文件', 'clear  清空'])
    else say('这是原型里的模拟终端，只认识 run、diff、ls 和 clear')
    s.tty = s.tty.slice(-60)
    repaintMain()
    $('#sfType')?.focus()
  }

  function page() {
    const s = st(), files = Object.keys(softSource(base())), touched = f => changes().some(k => softFields[k].file === f)
    const row = (k, img, name, on, mark) => cmd(k, I(img, 15) + `<span>${name}</span>` + (mark ? '<em>有改动</em>' : ''), 'elItem' + (on ? ' chosen' : ''), name)
    const part = (tool, img, name) => row('screen:' + tool, img, name, screen() === tool, changes().some(k => softFields[k].tool === tool))
    const view = (k, name) => cmd('softview:' + k, name, s.view === k ? 'chosen' : '')
    return frame('桌面软件', `<div class="elGroup"><h5>提醒由什么组成</h5>${part('popup', 'Monitor', '提醒窗口')}${part('mood', 'Grid2X2', 'RoboCam 表情')}${part('timing', 'Timer', '提醒时机')}</div>
      <div class="elGroup"><h5>代码 · src</h5>${files.map(f => row('softfile:' + f, 'CodeXml', f, s.view === 'code' && s.file === f, touched(f))).join('')}</div>`,
      toolbar('Monitor', '完成提醒', `<span class="sfSwap" role="group" aria-label="画布内容">${view('app', '预览')}${view('code', '代码')}${changes().length ? view('diff', '修改 ' + changes().length) : ''}</span>
        <select id="sfDevice" aria-label="运行设备">${[['both', '电脑和 RoboCam'], ['pc', '只有电脑']].map(([k, n]) => `<option value="${k}" ${s.device === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
        ${cmd('softstep', I('ArrowRight', 15), '', '单步运行，停在下一件事')}${cmd('softrun', I('Play', 14) + '<span>运行</span>', 'elRun')}`)
      + { app: preview, code, diff }[s.view]() + info(), 'TypeScript 示例代码 · 没有编译')
  }

  // ── Generated tools ──
  const chips = (key, list) => `<div class="gnChips">${list.map(([v, name]) => cmd(`softset:${key}=${v}`, name, String(now()[key]) === String(v) ? 'chosen' : '')).join('')}</div>`
  const slider = (key, name, unit, min, max, step, f = v => v) => `<label class="gnSlider"><span>${name}</span><output>${f(now()[key])}${unit}</output><input type="range" data-soft="${key}" min="${min}" max="${max}" step="${step}" value="${now()[key]}" aria-label="${name}"></label>`
  const tools = {
    mood: () => `<div class="sfGrid" role="group" aria-label="8 × 8 图案">${now().rows.map((n, y) => Array.from({ length: 8 }, (_, x) => cmd(`softbit:${y * 8 + x}`, '', n >> (7 - x) & 1 ? 'on' : '', `第 ${y + 1} 行第 ${x + 1} 列`)).join('')).join('')}</div>
      <div class="gnChips">${softFaces.map(([name, rows], i) => cmd('softface:' + i, name, same(rows, now().rows) ? 'chosen' : '')).join('')}</div>${slider('hold', '笑多久', ' 秒', .5, 5, .5)}`,
    timing: () => slider('poll', '多久检查一次任务', '', 100, 3000, 100, softTime),
    popup: () => `<h5>样子</h5>${chips('look', Object.entries(softLooks))}<h5>位置</h5>${chips('place', Object.entries(softPlaces))}${slider('stay', '停留多久', ' 秒', 1, 15, 1)}`,
  }
  const lead = { mood: 'rows', timing: 'poll', popup: 'look' }
  function live(tool) {
    const s = st(), keys = changes().filter(k => softFields[k].tool === tool), k = keys.includes(s.key) ? s.key : keys[0] || lead[tool]
    const [file, line] = lineOf(k, k !== 'rows' ? 0 : s.file === 'eyes.ts' && s.line > 2 && s.line < 11 ? s.line - 3 : Math.max(0, now().rows.findIndex((n, y) => n !== base().rows[y]))), text = softSource(base())[file].split('\n')[line - 1]
    let top = ''
    if (tool === 'timing') {
      const m = moments(now()), W = Math.max(m.lit, 1200) * 1.04, bar = (a, b, c) => `<i class="${c}" style="left:${a / W * 100}%;width:${(b - a) / W * 100}%"></i>`
      top = `<div class="gnMetrics"><div><small>看到窗口，最慢</small><strong>${(m.shown / 1000).toFixed(2)}<em>秒</em></strong></div><div><small>看到笑脸，最慢</small><strong>${(m.lit / 1000).toFixed(2)}<em>秒</em></strong></div></div>
        <div class="sfTime"><p>等软件发现<span>${softTime(m.found)}</span></p><div>${bar(0, m.found, 'wait')}</div><p>弹出窗口<span>约 ${lag} 毫秒</span></p><div>${bar(m.found, m.shown, 'win')}</div><p>转头再亮眼<span>${softTime(m.lit - m.found)}</span></p><div>${bar(m.found, m.lit, 'eye')}</div></div>`
    }
    return top + `<div class="gnCode sfLink"><h5>对应的代码${cmd('softgo:' + k + (k === 'rows' ? '=' + (line - 3) : ''), `${file} 第 ${line} 行`, 'sfGo', '在代码里查看')}</h5><pre>${k in s.draft && softSource(now())[file].split('\n')[line - 1] !== text ? hunkLine(text, '−') + hunkLine(softSource(now())[file].split('\n')[line - 1], '+') : `<code><i>${line}</i>${esc(text.trim())}</code>`}</pre></div>`
  }
  const hunkLine = (l, m) => `<code class="${m === '−' ? 'del' : 'add'}"><i>${m}</i>${esc(l.trim())}</code>`
  const notes = { mood: '实物是两块 6 × 6 灯板，斜线会比这里柔和。', timing: '发现时间按最慢算。弹窗 50 毫秒是假设，转头和亮眼来自固件规则仿真。', popup: '窗口出现时不会抢走正在输入的光标。' }
  const titles = { mood: '表情', timing: '提醒时机', popup: '窗口样式' }
  function overlay(u) {
    const tool = screen()
    if (!tools[tool] || u.gen) return ''
    return `<section class="gnPanel cadFloat sfTool" aria-label="${titles[tool]}"><div class="gnHead"><h3>${titles[tool]}</h3></div><div class="gnBody"><div class="sfKnobs">${tools[tool]()}</div><div class="sfLive">${live(tool)}</div><p class="gnSource">${notes[tool]}</p></div></section>`
  }

  // ── Wiring ──
  // Redraw around the control in use, so focus and a drag survive.
  function keep(draw) {
    const c = document.activeElement?.dataset?.c, code = $('.sfCode'), at = code && [code.scrollLeft, code.scrollTop, st().file]
    draw()
    const next = $('.sfCode'), line = next?.querySelector('.chosen')
    if (at && next && at[2] === next.dataset.file) next.scrollTo(at[0], at[1])
    line?.scrollIntoView({ block: 'nearest' })
    if (c) document.querySelector(`[data-c="${CSS.escape(c)}"]`)?.focus({ preventScroll: true })
  }
  function repaintMain() {
    const main = $('.wbMain')
    if (!main) return
    keep(() => { const list = main.querySelector('.elList')?.scrollTop || 0; main.innerHTML = page(); if (main.querySelector('.elList')) main.querySelector('.elList').scrollTop = list; bindMain() })
  }
  function bindMain() {
    const device = $('#sfDevice'), input = $('#sfType')
    if (device) device.onchange = () => { st().device = device.value; repaintMain() }
    if (input) input.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing && input.value.trim()) { e.preventDefault(); type(input.value.trim()) } }
    if (input) input.closest('.elLines').scrollTop = 1e6
    stageRun()
  }
  function bind() {
    for (const input of $$('[data-soft]')) input.oninput = () => {
      const k = input.dataset.soft
      set(k, +input.value)
      st().key = k
      open(...lineOf(k))
      rest()
      input.previousElementSibling.textContent = k === 'poll' ? softTime(+input.value) : input.value + ' 秒'
      $('.sfLive').innerHTML = live(screen())
      repaintMain()
    }
  }
  function command(k, arg = '') {
    if (!k.startsWith('soft') && k !== 'run' && k !== 'restart') return false
    const s = st(), [a, b] = arg.split('=')
    let tool = false
    if (k === 'softrun' || k === 'run') { start(); return true }
    if (k === 'softstep') { step(); return true }
    if (k === 'softview') { s.view = a; if (a === 'code' && !s.line) open(s.file) }
    else if (k === 'softfile') { open(a); s.view = 'code' }
    else if (k === 'softclose') { s.tabs = s.tabs.filter(f => f !== a); if (s.file === a) open(s.tabs.at(-1)) }
    else if (k === 'softopen') { open(a, +b); s.view = 'code' }
    else if (k === 'softgo') { open(...lineOf(a, +b || 0)); s.view = 'code' }
    else if (k === 'softline') {
      open(s.file, +a)
      const key = keyAt(s.file, +a)
      if (key) { s.key = key; if (screen() !== softFields[key].tool) { show(softFields[key].tool); return true } tool = true }
    } else if (k === 'softpane') s.pane = s.pane === a ? '' : a
    else if (k === 'softwas') { s.before = a === '1'; rest() }
    else if (k === 'softyes' || k === 'softno') { settle(a ? [a] : changes(), k === 'softyes'); rest(); tool = true }
    else {
      if (k === 'softset') { set(a, b); s.key = a; open(...lineOf(a)) }
      if (k === 'softface') { set('rows', softFaces[+a][1]); s.key = 'rows'; open(...lineOf('rows', 3)) }
      if (k === 'softbit') { const rows = now().rows.slice(), y = Math.floor(a / 8); rows[y] ^= 1 << (7 - a % 8); set('rows', rows); s.key = 'rows'; open(...lineOf('rows', y)) }
      rest()
      tool = true
    }
    repaintMain()
    if (tool) keep(paint)
    if (k === 'softyes') updateAssistant(true)
    return true
  }
  const context = () => { const s = st(), tool = titles[screen()]; return s.view === 'code' ? s.file + (s.line ? ' · 第 ' + s.line + ' 行' : '') : tool || '完成提醒' }
  return { page, debug, overlay, bind, bindMain, command, reply, take, context, stop: () => { cancelAnimationFrame(timer); if (st().run) st().run.on = false }, dirty: () => changes().length > 0 }
}
