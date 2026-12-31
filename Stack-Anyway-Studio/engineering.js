// RoboCam engineering review. Transient selection and viewport state are local to each project.
const rcLab = (() => {
  const projects = new Map()
  const ui = () => {
    if (!projects.has(pid))
      projects.set(pid, {
        tree: true,
        focus: 1,
        board: 1,
        layer: [true, true, true, true],
        chip: 'CN1',
        net: '',
        file: 'Eyes.h',
        line: 40,
        end: 40,
        part: 0,
        explode: 0,
        ...cadInitial(),
        cadMode: 0,
        tilt: 0,
        depth: 50,
        parts: false,
        points: [],
        view: 0,
        face: 0,
        logs: [],
        zoom: 1,
        pan: [0, 0],
      })
    return projects.get(pid)
  }
  const active = () => stage === 'engine' && isRobo()
  const { pcb, firmware } = rcEngineeringData
  const cadNames = [
    '整机装配',
    '前面板',
    '机身外壳',
    '内部支撑',
    '转轴与上夹座',
    '背夹组件',
    '俯仰舵机',
    '双眼灯板',
    '主控板',
    '侧面舵机 × 2',
    '背夹舵机',
    '连接件',
    '显示器参照',
    '辅助实体',
    'OV5693 摄像头',
  ]
  const cadInfo = [
    'Fusion v20 · 选择装配树中的部件，或直接点击模型。',
    '检查镜头开孔和透光区域。',
    '检查顶面开口与后壳装配间隙。',
    '检查内部支撑的安装空间与固定点。',
    '检查转轴的活动范围和上夹座的接触面。',
    '检查背夹开合和线缆余量。',
    '内置装配 · 检查俯仰行程和顶部避让。',
    '3D_LED · 核对双眼灯板与前面板的间距。',
    '3D_Main_Control · 核对接线和背夹内部空间。',
    'SC09 · 核对左右安装位置和旋转范围。',
    'SC09 · 核对转轴与背夹的间隙。',
    '检查连接件与机身的配合。',
    'Fusion 中的显示器参照，供检查安装位置。',
    '源文件中隐藏的辅助实体，可能与现有零件重叠。',
    'Waveshare OV5693 B · 由原始实体截面生成，安装方向待复核。',
  ]
  const assembly = createAssemblyBrowser(rcFusionArchive, cadNames)
  function cadInitial() {
    const initial = assembly.init()
    // The coupler belongs in the assembled silhouette.
    assembly.nodes.get(11).members.forEach(id => initial.muted.delete(id))
    return initial
  }
  const files = ['RoboCam.ino', 'Config.h', 'Controller.h', 'Eyes.h', 'ServoBus.h', 'Timeline.h']
  const labels = ['任务完成', '表情转换', '双眼显示']
  const presets = ['微笑', '眨眼', '注视']
  const board = () => pcb[ui().board]
  const sourceName = () => (ui().board ? 'LED' : 'Main_Control')
  const pick = () => S.archReview?.records?.at(-1)?.pick ?? 0
  const inputSize = () => (pick() === 1 ? 6 : 8)
  const outputSize = () => (pick() === 2 ? 8 : 6)
  const context = () => {
    const u = ui()
    if (eng === 4) return software.context()
    if (eng === 6) return benchScreens[screens.current()].name
    return [
      labels[u.focus],
      sourceName() + ' · ' + (u.net || u.chip),
      u.file + ' · L' + u.line + (u.end > u.line ? '–' + u.end : ''),
      assembly.name(u),
      '',
      '整机成本',
    ][eng]
  }
  const cmd = (k, label, cl = '', title = '') =>
    '<button type="button" data-c="lab-' +
    k +
    '" class="' +
    cl +
    '" ' +
    (title ? 'title="' + esc(title) + '" aria-label="' + esc(title) + '"' : '') +
    '>' +
    label +
    '</button>'
  const icon = (k, img, title, on = false) => cmd(k, I(img, 16), on ? 'chosen' : '', title)
  const group = (label, body) => '<div class="elGroup"><h5>' + label + '</h5>' + body + '</div>'
  const item = (k, img, label, on = false, extra = '') =>
    cmd(k, I(img, 15) + '<span>' + esc(label) + '</span>' + extra, 'elItem' + (on ? ' chosen' : ''), label)
  const toolbar = (img, label, opts = '') =>
    '<div class="elTools">' +
    icon('tree', 'PanelRight', ui().tree ? '收起资源栏' : '展开资源栏') +
    '<i></i>' +
    I(img, 16) +
    '<strong>' +
    label +
    '</strong><div class="elGrow"></div>' +
    opts +
    '</div>'
  const runBtn = () => cmd('run', I('Play', 14) + '<span>运行模拟</span>', 'elRun')
  const inspect = (name, note, actions = '') =>
    '<div class="elInfo"><div><strong>' +
    esc(name) +
    '</strong><p>' +
    esc(note) +
    '</p></div>' +
    actions +
    cmd('ask', I('Sparkles', 15) + '询问工程师', 'elAsk') +
    '</div>'
  // Each interface's description names the panels under its canvas.
  const bottoms = () => (benchScreens[screens.place()].bottom || []).map(k => ({ scope: monitor, output: consolePane, checks: faces.checks, debug: software.debug })[k]()).join('')
  const changeBar = () => ui().power ? powerJob.dock(ui()) : ''
  const frame = (head, tree, center, footer) =>
    '<section class="elRoot ' +
    (ui().tree ? '' : 'narrow') +
    '"><aside><div class="elHeading">' +
    head +
    '</div><div class="elList">' +
    tree +
    '</div></aside><div class="elMain">' +
    center + bottoms() +
    '</div>' + changeBar() + '<div class="elStatus">' +
    I('GitBranch', 14) +
    ' RoboCam <b>/</b> ' +
    footer +
    '<span></span>' +
    I('CloudCheck', 15) +
    ' 本地原型 · 未连接设备</div></section>'
  const math = (n) => Array.from({ length: n }, (_, i) => i)
  function pattern() {
    const u = ui(),
      six = inputSize() === 6
    const base = (
      six
        ? [
            [0, 12, 30, 51, 33, 0],
            [0, 0, 0, 63, 0, 0],
            [0, 12, 12, 12, 12, 0],
          ]
        : [
            [0, 0, 60, 126, 195, 129, 0, 0],
            [0, 0, 0, 0, 255, 126, 0, 0],
            [0, 24, 60, 60, 60, 60, 24, 0],
          ]
    )[u.face]
    return u.custom?.length === base.length ? u.custom : base
  }
  function pixels(out) {
    const a = pattern(),
      n = a.length,
      m = out ? outputSize() : n
    const bit = (x, y) => (a[y] >> (n - 1 - x)) & 1
    if (n === m) return math(n * n).map((i) => bit(i % n, Math.floor(i / n)))
    return softShrink(a)
  }
  // A single scope follows the project. Expanding it leaves the CAD/PCB viewport mounted.
  function monitor() {
    const u = ui()
    const traces = isRobo() ? ['桌面事件','主控输出','双眼表情'] : ['按钮输入','计时器','指示灯']
    return `<section class="elScope" aria-label="调试面板">
      <div class="elScopeHead">
        <button class="elScopeToggle" data-c="lab-monitor" aria-controls="elScopePlot" aria-expanded="${!!u.monitor}">
          ${I('Activity',16)}信号监视器${I('ChevronDown',14)}</button>
        <small>离线模拟</small><span class="elGrow"></span>
        <div class="elScopeActions">
          <output>0.00 s</output>
          ${cmd('duration',S.sec+' 秒 '+I('SlidersHorizontal',14))}
          ${icon('restart','RotateCcw','复位模拟')}${runBtn()}
        </div>
      </div>
      <div class="elChart" id="elScopePlot" ${u.monitor?'':'hidden'}>
        <div>${traces.map((t,i)=>`<button data-c="lab-focus:${i}" aria-pressed="${u.focus===i}">${t}</button>`).join('')}</div>
        <div class="elLanes">${traces.map((_,i)=>
          `<svg aria-hidden="true" viewBox="0 0 1000 32" preserveAspectRatio="none"><path d="M0 25H45V7H${i===0?90:955}V25H1000"/></svg>`
        ).join('')}<em></em><footer>${math(5).map(i=>'<span>'+Number(((S.sec*i)/4).toFixed(3))+' s</span>').join('')}</footer></div>
      </div></section>`
  }
  function monitorCommand(k,n,u) {
    if (k === 'monitor') {
      const toggle = $('.elScopeToggle')
      u.monitor = !u.monitor
      toggle.setAttribute('aria-expanded',String(u.monitor))
      $('#elScopePlot').hidden = !u.monitor
      progress()
    } else if (k === 'focus') {
      u.focus = n
      $$('.elChart button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)))
    } else if (k === 'duration') run('duration')
    else if (k === 'run') play()
    else if (k === 'restart') { preview = 0; pause() }
    else return false
    return true
  }
  const flow = () => screens.current() === 'feed'
  // The layout uses native board coordinates. Draw both traces and pads on selection.
  const netPads = () =>
    board().chips.flatMap((chip) => chip[5].filter((p) => p[6] === ui().net).map((p) => chip[0] + '.' + p[0]))
  function layout() {
    const u = ui(),
      b = board(),
      sel = b.chips.find((c) => c[0] === u.chip) || b.chips[0]
    const tree =
      group(
        '电路板',
        ['Main_Control', 'LED'].map((s, i) => item('board:' + i, 'Cpu', s, !flow() && u.board === i)).join(''),
      ) +
      group(
        '显示图层',
        ['顶层铜箔', '底层铜箔', '焊盘与过孔', '元件位号']
          .map((n, i) =>
            cmd(
              'layer:' + i,
              '<i class="elSw sw' + i + '"></i><span>' + n + '</span>' + I(u.layer[i] ? 'Check' : 'Plus', 15),
              'elItem' + (u.layer[i] ? '' : ' muted'),
            ),
          )
          .join(''),
      ) +
      group(
        '元件 · ' + b.chips.length,
        '<label>' +
          I('Search', 14) +
          '<input aria-label="查找位号" placeholder="查找位号" id="elFind"></label><div class="elChips">' +
          b.chips
            .slice()
            .sort((a, c) => a[0].localeCompare(c[0], 'en', { numeric: true }))
            .map((c) => item('chip:' + c[0], 'Cpu', c[0], !u.net && u.chip === c[0]))
            .join('') +
          '</div>',
      )
    const nets = [...new Set(b.tracks.map((t) => t[0]).filter(Boolean))].sort()
    const netBox =
      '<select aria-label="高亮网络" id="elNet"><option value="">全部网络</option>' +
      nets.map((t) => '<option ' + (u.net === t ? 'selected' : '') + '>' + esc(t) + '</option>').join('') +
      '</select>'
    if (flow()) return frame('硬件资源', tree, toolbar('Workflow', '供电路径') + '<div class="pwFlow">' + powerJob.circuit() + '</div>', '供电路径示意 · ' + (powerJob.active() ? '电池方案' : '外接供电'))
    return frame(
      '硬件资源',
      tree,
      toolbar(
        'Cpu',
        sourceName() + '.pcb',
        boardWork.shown() ? boardWork.bar() : netBox +
          icon('minus', 'Minus', '缩小') +
          cmd('fit', Math.round(u.zoom * 100) + '%', 'elZoom', '适合视图') +
          icon('plus', 'Plus', '放大') +
          icon('fit', 'Scan', '适合视图') +
          (boardWork.now() ? '' : icon('bwstart', 'RotateCcw', '从头看这块板怎么画出来')),
      ) +
        '<div class="elBoard"><canvas aria-label="PCB 走线，拖动平移，滚轮缩放"></canvas><small>' +
        (u.board ? '85 × 40' : '60.83 × 54.74') +
        ' mm　/　' +
        b.tracks.length +
        ' 段走线</small>' + boardWork.layer() + '</div>' +
        (u.net
          ? inspect(
              u.net + ' · ' + netPads().length + ' 个焊盘',
              netPads().join(' · ') || '暂无焊盘分配',
              cmd('pins', '查看连接'),
            )
          : inspect(
              sel[0] + '　' + (sel[0] === 'U1' && !u.board ? 'XIAO ESP32-S3' : sel[1]),
              '关联网络　' +
                ([...new Set(sel[5].map((p) => p[6]).filter(Boolean))].join(' · ') || '无电气连接'),
              cmd('pins', '查看焊盘'),
            )),
      'PCB 原始布局 · ' +
        b.chips.length +
        ' 个元件' +
        (u.board && pick() === 2 ? ' · 8×8 方案待重新布板' : ''),
    )
  }

  function boardView() {
    const canvas = $('.elBoard canvas'),
      u = ui(),
      b = board(),
      c = canvas.getContext('2d')
    const box = b.outline.map((p) => p[0]),
      ys = b.outline.map((p) => p[1])
    const lo = Math.min(...box),
      top = Math.min(...ys),
      w = Math.max(...box) - lo,
      h = Math.max(...ys) - top
    let scale, ox, oy, drag
    function draw() {
      const part = boardWork.amount()
      const d = window.devicePixelRatio || 1,
        W = canvas.clientWidth,
        H = canvas.clientHeight
      canvas.width = W * d
      canvas.height = H * d
      scale = Math.min((W - 58) / w, (H - 66) / h) * u.zoom
      ox = W / 2 + u.pan[0] - scale * (lo + w / 2)
      oy = H / 2 - 6 + u.pan[1] - scale * (top + h / 2)
      c.setTransform(d * scale, 0, 0, d * scale, d * ox, d * oy)
      c.lineCap = 'round'
      c.lineJoin = 'round'
      const edge = () => {
        c.beginPath()
        b.outline.forEach(([x, y]) => c.lineTo(x, y))
        c.closePath()
      }
      edge()
      c.fillStyle = '#18263a'
      if (part) c.globalAlpha = Math.max(0, part.outline * 4 - 3)
      c.fill()
      c.globalAlpha = 1
      c.strokeStyle = part?.check === 'outline' ? '#71ffdc' : '#96b5cc'
      c.lineWidth = (part?.check === 'outline' ? 3 : 1.4) / scale
      if (part && part.outline < 1) {
        const at = part.outline * b.outline.length
        c.beginPath()
        for (let i = 0; i <= at; i++) c.lineTo(...b.outline[i % b.outline.length])
        const i = Math.floor(at), [x, y] = b.outline[i % b.outline.length], [x1, y1] = b.outline[(i + 1) % b.outline.length]
        if (at) c.lineTo(x + (x1 - x) * (at - i), y + (y1 - y) * (at - i))
      }
      c.stroke()
      const color = (net, base) => (u.net ? (net === u.net ? '#fff175' : base + '38') : base)
      for (const layer of [2, 1])
        if (u.layer[layer - 1]) {
          for (const [i, [net, l, xa, ya, xb, yb, width]] of b.tracks.entries()) {
            const k = part ? part.track(i) : 1
            if (l !== layer || !k) continue
            const back = k < 1 && part.flip(i), x = back ? xb : xa, y = back ? yb : ya
            const x1 = x + ((back ? xa : xb) - x) * k, y1 = y + ((back ? ya : yb) - y) * k
            c.strokeStyle = color(net, l === 1 ? '#fc6966' : '#418cff')
            c.lineWidth = Math.max(0.75 / scale, width * 0.89)
            c.beginPath()
            c.moveTo(x, y)
            c.lineTo(x1, y1)
            c.stroke()
          }
        }
      const dot = (x, y, r, fill) => {
        c.fillStyle = fill
        c.beginPath()
        c.arc(x, y, r, 0, Math.PI * 2)
        c.fill()
      }
      if (u.layer[2])
        for (const [i, [x, y, size, net]] of b.vias.entries()) {
          if (part && !part.via(i)) continue
          dot(x, y, size / 2, color(net, '#94b8bb'))
          dot(x, y, size * 0.23, '#0e1621')
        }
      for (const [name, model, x, y, angle, pads] of b.chips) {
        c.save()
        c.translate(x, y)
        c.rotate((angle * Math.PI) / 180)
        const set = part ? part.chip(name) : 1
        c.globalAlpha = set
        if (set < 1) c.scale(1.35 - set * .35, 1.35 - set * .35)
        if (u.layer[2] && set)
          for (const [pin, px, py, pw, ph, rot, net, hole] of pads) {
            c.save()
            c.translate(px, py)
            c.rotate((-rot * Math.PI) / 180)
            c.fillStyle = color(net, '#edbd74')
            c.beginPath()
            c.roundRect(-pw / 2, -ph / 2, pw, ph, Math.min(pw, ph) * (hole ? 0.49 : 0.14))
            c.fill()
            if (hole) dot(0, 0, Math.min(pw, ph) * 0.22, '#121a29')
            c.restore()
          }
        c.restore()
      }
      for (const [name, model, x, y, angle, pads] of b.chips) {
        const sel = !u.net && name === u.chip && !part?.track
        if (part && part.chip(name) < 1) continue
        if (!u.layer[3] && !sel) continue
        const size = Math.min(15 / scale, Math.max(6 / scale, u.board ? 34 : 49))
        c.font = 'bold ' + size + 'px Consolas, monospace'
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.fillStyle = sel ? '#71ffdc' : '#0b1627cc'
        const sw = c.measureText(name).width + size * 0.52
        c.fillRect(x - sw / 2, y - size * 0.63, sw, size * 1.26)
        c.fillStyle = sel ? '#082330' : '#fff'
        c.fillText(name, x, y)
        if (sel) {
          c.strokeStyle = '#71ffdc'
          c.lineWidth = 1.7 / scale
          c.strokeRect(
            x - sw / 2 - 4 / scale,
            y - size * 0.63 - 4 / scale,
            sw + 8 / scale,
            size * 1.26 + 8 / scale,
          )
        }
      }
      // Pins still waiting for a trace, then the tightest gap.
      if (part?.links.length) {
        c.strokeStyle = '#d5e6ff'
        c.lineWidth = 0.8 / scale
        c.globalAlpha = part.fade * 0.5
        c.beginPath()
        for (const [p, q] of part.links) { c.moveTo(p.x, p.y); c.lineTo(q.x, q.y) }
        c.stroke()
        c.globalAlpha = 1
      }
      const tight = part?.check === 'gap' || u.spot?.board === u.board
      if (tight) {
        const { x, y } = boardFacts(b).gap
        c.strokeStyle = '#ffca3d'
        c.lineWidth = 2.4 / scale
        c.beginPath()
        c.arc(x, y, 20 / scale, 0, Math.PI * 2)
        c.stroke()
      }
      if ($('.elZoom')) $('.elZoom').textContent = Math.round(u.zoom * 100) + '%'
    }
    const resize = new ResizeObserver(draw)
    resize.observe(canvas)
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId)
      drag = [e.offsetX, e.offsetY, ...u.pan]
    }
    canvas.onpointermove = (e) => {
      if (!drag) return
      u.pan = [drag[2] + e.offsetX - drag[0], drag[3] + e.offsetY - drag[1]]
      draw()
    }
    canvas.onpointercancel = () => (drag = null)
    canvas.onpointerup = (e) => {
      if (!drag) return
      const dist = Math.hypot(e.offsetX - drag[0], e.offsetY - drag[1])
      drag = null
      if (dist > 4) return
      const distTo = (t) => Math.hypot(t[2] * scale + ox - e.offsetX, t[3] * scale + oy - e.offsetY)
      const near = b.chips.slice().sort((a, b) => distTo(a) - distTo(b))[0]
      if (distTo(near) < Math.max(19, scale * 95)) command('lab-chip:' + near[0])
    }
    canvas.onwheel = (e) => {
      e.preventDefault()
      const z = cap(u.zoom * Math.exp(-e.deltaY * 0.0018), 0.6, 9),
        t = 1 - z / u.zoom
      u.pan[0] += t * (e.offsetX - canvas.clientWidth / 2 - u.pan[0])
      u.pan[1] += t * (e.offsetY - canvas.clientHeight / 2 + 6 - u.pan[1])
      u.zoom = z
      draw()
    }
    $('#elFind').oninput = (e) => {
      $$('.elChips button').forEach(
        (n) => (n.hidden = !n.textContent.toLowerCase().includes(e.target.value.toLowerCase())),
      )
    }
    if ($('#elNet')) $('#elNet').onchange = (e) => {
      u.net = e.target.value
      repaint()
      $('#elNet').focus({ preventScroll: true })
    }
    if (u.spot?.board === u.board && !u.spot.seen) {
      u.spot.seen = true
      u.zoom = 1
      u.pan = [0, 0]
      draw()
      const { x, y } = u.spot, z = 5
      u.pan = [-(x - lo - w / 2) * scale * z, -(y - top - h / 2) * scale * z]
      u.zoom = z
    }
    draw()
    boardWork.sync()
    const rest = boardWork.run(draw, ([x, y]) => [x * scale + ox, y * scale + oy])
    return () => { rest(); resize.disconnect() }
  }
  function syntax(line) {
    return line
      .split(
        /(\/\/.*|"[^"]*"|'[^']*'|#\w+|\b(?:constexpr|namespace|void|if|else|uint\d+_t|bool|return|int|for|static|inline|class|struct|true|false|char|long|const|unsigned|enum|auto|function|let|await|async|export|import|from|new)\b|\b\d+\b)/g,
      )
      .map((s, i) =>
        i % 2
          ? '<span class="' +
            (s.startsWith('//')
              ? 'comment'
              : /^["']/.test(s)
                ? 'string'
                : /^\d/.test(s)
                  ? 'num'
                  : 'keyword') +
            '">' +
            esc(s) +
            '</span>'
          : esc(s),
      )
      .join('')
  }
  // Applied settings and the battery draft appear inside the original file.
  function drafted(file) {
    const out = powerJob.patch(file), lines = firmware[file].split('\n')
    for (const [text, add, replace] of out.after || []) {
      const at = lines.findLastIndex(l => l.trim().startsWith(text)) + 1
      if (!at) continue
      if (replace) out.cut.push(at)
      out.add[at] = add
    }
    const light = S.tune?.light || 14, tone = genTone(S)
    if (file === 'Config.h' && (light !== 14 || tone !== genFirst)) {
      out.cut.push(8)
      out.add[8] = [lines[7].replace(/= *\d+/, '= ' + light).replace(/\/\/.*/, '// ' + genTones[tone].say)]
    }
    if (file === 'RoboCam.ino' && tone !== genFirst) {
      const at = genCode.display[1]
      out.cut.push(at)
      out.add[at] = [genPaint(lines[at - 1], tone)]
    }
    return out
  }
  const edited = file => Object.keys(drafted(file).add).length > 0
  function editor(code, draft = { add: {}, cut: [] }) {
    const u = ui()
    return (
      '<div class="elCode">' +
      code
        .split('\n')
        .map((l, i) =>
          cmd(
            'line:' + (i + 1),
            '<span>' + (i + 1) + '</span><code>' + syntax(l) + '</code>',
            (i + 1 >= u.line && i + 1 <= u.end ? 'chosen' : '') + (draft.cut.includes(i + 1) ? ' elCut' : ''),
          ) + (draft.add[i + 1] || []).map((s) => '<button type="button" class="elAdd" tabindex="-1"><span>+</span><code>' + syntax(s) + '</code></button>').join(''),
        )
        .join('') +
      '</div>'
    )
  }
  function consolePane() {
    return (
      '<div class="elConsole"><div class="elConsoleBar"><strong>' +
      I('Activity', 14) +
      ' 模拟输出</strong><span class="elGrow"></span><small>' +
      'USB CDC　115200' +
      '</small>' +
      icon('clear', 'Trash2', '清空输出') +
      '</div><div class="elLines">' +
      ui()
        .logs.map((l) => '<div>' + esc(l) + '</div>')
        .join('') +
      '</div></div>'
    )
  }
  function ide() {
    const u = ui()
    return frame(
      '资源管理器',
      group('RoboCam / 0.1.0', files.map((f, i) => item('file:' + i, 'CodeXml', f, f === u.file, edited(f) ? '<em>有改动</em>' : '')).join('')) +
        group(
          '快速定位',
          item('jump:0', 'Grid2X2', '像素映射') +
            item('jump:1', 'Cable', '引脚配置') +
            item('jump:2', 'Settings', '舵机通信'),
        ),
      toolbar(
        'CodeXml',
        u.file,
        icon('copy', 'Copy', '复制文件内容') + icon('download', 'ArrowDownToLine', '导出当前文件') + runBtn(),
      ) +
        editor(firmware[u.file], drafted(u.file)) +
        inspect(context(), edited(u.file) ? '绿色是改动草稿，尚未编译。原始固件只读。' : '单击选行，按住 Shift 扩选。原始固件只读。'),
      'C++ · ESP32-S3 · 固件快照 0.1.0',
    )
  }
  const cadActive = () => active() && eng === 3
  const includesBore = (u) => u.part === 1 && u.region?.hits.some((hit) => hit.id === 1 && hit.bore)
  const markedPart = (u) => (includesBore(u) ? '前面板 · 镜头孔' : cadNames[u.part])
  function cadHints(u) {
    const first = includesBore(u) ? '镜头孔加大 0.6 mm' : u.part === 5 ? '背夹后移 3 mm' : '向上移 2 mm'
    return [first, u.part === 1 ? '向前移 2 mm' : '向右移 2 mm', '检查装配间隙']
  }
  // Only the structural editor owns these controls. Keep its view state separate
  // from the resource rail, desktop client and shared signal monitor.
  const cadGlyph = (path) =>
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="' + path + '"/></svg>'
  const cadIcons = {
    measure: cadGlyph('M2 15 15 2 22 9 9 22Z M6 11 9 14 M9 8l2 2 M12 5l3 3'),
    cut: cadGlyph('M4 8 19 3V16L4 21Z M12 1V23 M1 13 23 10'),
    draw: cadGlyph('M6 19H3l1-5a9 9 0 1 1 6 6 M15 15v7 M11.5 18.5h7'),
    make: cadGlyph('M8 8 13 3Q18 3 21 9L18 8 15 11Z M12 10 5 20Q2 22 2 18L10 9'),
    edge: cadGlyph('M12 2 21 7V17L12 22 3 17V7Z'),
  }
  const cadButton = (k, glyph, title, on, label = '') =>
    cmd(k, (cadIcons[glyph] || I(glyph, 17)) + label, on ? 'chosen' : '', title)
  let costBook = null
  // V1's whole-product selection and price list, reused as the cost screen.
  function costs() {
    costBook ||= createArchitecture({ button: (k, text, cls) => btn('pd-' + k, text, cls), tree: () => { if (eng === 5) repaint() },
      select() {}, current: () => 0, rowText: () => '' })
    if (costOf !== S) { costBook.mount(1); costOf = S }
    return costBook
  }
  let costOf = null
  const powerJob = createPowerJob({ results: () => results, ui, cmd, icon, paint: () => eng === 3 ? repaintCad() : repaint(), base: () => costs().amount(), screen: () => screens.current(),
    glyphs: { send: cadGlyph('M12 20V4M5 11l7-7 7 7') } })
  // The panel edits the native 6 × 6 frame, after the firmware's own scaling.
  function eyeFrame(face = 0) {
    const u = ui(), kept = [u.face, u.custom]
    u.face = face
    u.custom = null
    const frame = pixels(true)
    ;[u.face, u.custom] = kept
    return frame.length === 36 ? frame : Array(36).fill(0)
  }
  const screens = createScreens({ ui, cmd, generated: () => generator.list(), busy: k => !!ui().power && !powerJob.ready(k), touches: () => powerJob.touches() })
  const generator = createGenerator({ ui, show, ripple: v => screens.ripple(v), screen: () => screens.current(), cmd, icon, assembly, paint: paintTool, pcb, firmware, eyes: eyeFrame,
    refreshModel: () => disposeView.refresh?.(),
    seeLine: ([file, line]) => {
      if (!screens.has('firmware')) screens.make('firmware')
      show('firmware')
      openFile(files.indexOf(file), line)
      flash(() => $('.elCode .elAdd'))
    },
    fresh: (u) => Object.assign(u, cadInitial(), { isolated: null, camera: null, part: 0, explode: 0, tilt: 0, section: false }) })
  const verifier = createVerifier({ ui, cmd, screen: () => screens.current(), paint: repaintCad, act: () => disposeView.act?.() })
  const structureJob = createStructure({ ui, cmd, screen: () => screens.current(), paint: paintTool, refreshModel: () => disposeView.refresh?.() })
  const software = createDesktop({ ui, cmd, icon, screen: () => screens.current(), frame: (...a) => frame(...a), toolbar, syntax, repaint: () => repaint(), paint: paintTool, show, ripple: v => screens.ripple(v) })
  const boardWork = createBoardWork({ ui, cmd, room: benchScreens.circuit.room, refresh: () => { if (eng === 1 && stage === 'engine') repaint(); else updateAssistant(true) } })
  const faces = createInterfaces({ ui, cmd, screen: () => screens.current(), frame: (...a) => frame(...a), toolbar, inspect, curve: generator.curve, repaint: () => repaint(), keep: f => f() })
  const toolPanel = u => u.power ? '' : generator.overlay(u) + verifier.overlay(u) + structureJob.overlay(u) + software.overlay(u)
  // The band and the function panel belong to every place, so they redraw on their own.
  function repaintFrame() {
    const u = ui(), side = $('.wbSide')
    if (!side) return
    screens.tint()
    const html = toolPanel(u), body = side.querySelector('.gnBody'), y = body?.scrollTop || 0, label = side.querySelector('.gnPanel')?.getAttribute('aria-label')
    syncNav()
    side.classList.toggle('on', !!html)
    side.firstElementChild.innerHTML = html
    if (side.querySelector('.gnPanel')?.getAttribute('aria-label') === label && side.querySelector('.gnBody')) side.querySelector('.gnBody').scrollTop = y
  }
  // The switcher and its row are a component. It shows what was true at the last sync.
  let nav = null, freshness = ''
  function syncNav() {
    nav = screens.nav()
    emit()
  }
  function bindTools(u) {
    generator.bind(u)
    verifier.bind(u)
    structureJob.bind(u)
    software.bind()
  }
  function paintTool() {
    if (eng === 3) return repaintCad()
    repaintFrame()
    bindTools(ui())
  }
  const results = createResults({ ui, cmd, shot: () => cadActive() && disposeView.picture?.() || '', repaint: () => { if (active()) repaint() },
    open(r, again) {
      if (r.plan) return
      if (screens.current() !== 'structure') show('structure')
      if (!again) return
      const u = ui(), patch = { ...structuredClone(r), focus: null }
      Object.assign(u, { region: null, drawing: false, measure: false, points: [] })
      aim(u, patch)
      Object.assign(u, { review: patch, before: false })
      repaint()
      results.picture(r)
    } })
  addEventListener('workbench-ask', (e) => { if (active()) ask(e.detail) })
  const boreSize = (edits) => (6.6 + (edits?.bore || 0)).toFixed(2)
  const buildSteps = [
    ['机身与摄像头', '对照前面板开孔，检查镜头位置、灯板与内部支撑。', [1,2,3,6,7,9,14]],
    ['俯仰总成', '核对舵机支架、转轴与上夹座的位置关系。', [2,4,6,11]],
    ['背夹与主控板', '检查背夹内的主控板、舵机和线缆预留空间。', [4,5,8,10]],
    ['整机装配', '合拢组件，复核前面板孔位与背夹安装方向。', [1,2,3,4,5,6,7,8,9,10,11,14]],
  ]
  function cadPanel(u) {
    const close = cmd('parts', I('X', 16), '', '收起零件面板')
    const node = assembly.nodes.get(u.branch)
    const title = assembly.name(u)
    const editable = u.part && ![12,13].includes(u.part)
    const number = (label, key, value, min, max) =>
      `<label>${label}<span><input type="number" required data-dim="${key}" value="${value}" step="0.01" min="${min}" max="${max}" aria-label="${label}">mm</span></label>`
    const control = u.part === 1
      ? number('镜头孔直径', 'bore', boreSize(S.cadEdits), 5.8, 7.4)
      : editable ? `<label>移动方向<select id="cadAxis" aria-label="移动方向">${['向上','向下','向左','向右','向前','向后'].map(s=>'<option>'+s+'</option>').join('')}</select></label>` +
        number('整组移动', 'shift', 2, 0.01, 15) : ''
    return `<div class="cadPanel cadFloat" ${u.parts ? '' : 'hidden'}>
      <div class="cadHead"><strong>装配树</strong><span class="elGrow"></span>${cmd('origin','Fusion v20','cadSource','模型来源')}${close}</div>
      <div class="elList">${assembly.render(u)}</div>
      <div class="cadProps">
        <div class="cadHead"><strong>${esc(title)}</strong><span class="elGrow"></span>${cmd('props',I('ChevronDown',15),u.propsHidden?'folded':'',u.propsHidden?'展开属性':'收起属性')}</div>
        <div ${u.propsHidden?'hidden':''}>
          <label>外形尺寸<output id="cadDims"></output></label>
          ${control || '<p>'+esc(!u.branch && S.cadEdits?.last || (u.part ? cadInfo[u.part] : node.members.length+' 个实体 · 选择零件查看属性'))+'</p>'}
          <footer>${cmd('isolate', u.isolated?'退出隔离':u.branch?'单独查看':assembly.inside(u)?'原始视图':'显示内部')}
          ${editable ? cmd('dimension','预览修改','cadPrimary') : cmd('ask',I('Sparkles',14)+(getRole() ? '询问工程师' : '询问小栈'),'cadPrimary')}</footer>
        </div>
      </div>
    </div>`
  }
  function cadDock(u) {
    if (u.power) return powerJob.dock(u)
    const rev = u.review
    const r = u.region
    if (rev) return `<div class="cadBottom cadFloat cadReview">
      <strong title="${esc(rev.note)}">${esc(rev.title)}</strong><i></i>
      ${cmd('before','原始',u.before?'chosen':'')}${cmd('after','修改后',!u.before?'chosen':'')}
      <i></i>${cmd('discard','放弃')}${cmd('apply',cadGlyph('M4 12l5 5L20 6')+'应用修改','cadPrimary','应用到本地草稿')}
    </div>`
    if (u.cadMode === 1)
      return `<div class="cadBottom cadFloat cadRange">${I('RotateCcw',16)} 俯仰角
        <input type="range" id="cadTilt" aria-label="俯仰角" min="-20" max="20" value="${u.tilt}"><output>${u.tilt}°</output>
        <i></i>${cmd('level','回正')}<small>运动示意</small></div>`
    if (u.cadMode === 2) {
      const [title,desc] = buildSteps[u.buildStep]
      return `<div class="cadBottom cadFloat cadBuild"><div><b>${u.buildStep+1} / 4　${title}</b><p>${desc}</p></div>
        ${u.buildStep ? icon('step:-1','ArrowLeft','上一步') : ''}
        ${u.buildStep<3 ? cmd('step:1','下一步'+I('ArrowRight',15),'cadPrimary') : cmd('cadmode:0','返回编辑器','cadPrimary')}</div>`
    }
    const tip = u.drawing ? '单击或拖动圈选要修改的地方　Esc 取消'
      : u.measure ? '依次点击两个表面测量直线距离　Esc 退出' : ''
    return (tip ? '<div class="cadTip">'+tip+'</div>' : '') +
      `<div class="cadBottom cadFloat">
        ${cadButton('orbit','MousePointer2','选择零件 · 拖动旋转',!u.measure&&!u.drawing&&!r)}
        ${cadButton('measure','measure','测量两点距离',u.measure)}
        <i></i>${cadButton('manual','PenLine','手动编辑尺寸',u.parts&&u.branch)}
        ${cadButton('lasso','draw',r?'重新圈选':'圈选修改',u.drawing||r,r?'重选':'圈选修改')}
      </div>`
  }
  // Whoever is in front of the chat answers.
  const answerer = () => getRole() ? roles[getRole()] : '小栈'
  function cadMarker(u) {
    if (!u.region) return ''
    if (u.waiting) return `<div class="cadBusy" role="status">${u.waiting.hand ? '正在交给结构工程师…' : answerer() + '正在检查选区…'}</div>`
    const target = u.region.hits.length > 1
      ? '<select aria-label="选择圈内零件" id="elTarget">'+u.region.hits.map(({id}) =>
        '<option value="'+id+'" '+(id===u.part?'selected':'')+'>'+(id===u.part?markedPart(u):cadNames[id])+'</option>').join('')+'</select>'
      : esc(markedPart(u))
    return `<div class="cadHead">${cadIcons.draw}${target}<span class="elGrow"></span>${icon('clear','X','取消圈选')}</div>
      <textarea maxlength="600" rows="2" id="cadPrompt" aria-label="局部修改要求" placeholder="例如，${cadHints(u)[0]}">${esc(u.cadText||'')}</textarea>
      <footer>${cmd('cadchat',`发给${answerer()} `+I('ArrowUpRight',13),'','在右侧继续对话')}<span class="elGrow"></span>
      ${cmd('cadsend',cadGlyph('M12 20V4M5 11l7-7 7 7'),'cadPrimary','发送修改要求')}</footer>`
  }
  function cadOverlay(u) {
    const busy = u.power || u.review || u.waiting || u.region || u.drawing
    const cut = u.section ? `<div class="cadFloat cadRange">剖切深度<input id="cadSlice" type="range" min="1" max="99" value="${u.depth}" aria-label="剖切深度"><output>${u.depth}%</output></div>` : ''
    const views = u.viewMenu ? `<div class="cadFloat cadViews">${['等轴测','正视','右视','俯视'].map((name,i)=>cmd('view:'+i,name,i===u.view?'chosen':'')).join('')}</div>` : ''
    return `<svg class="cadAxis" viewBox="-46 -46 92 92" role="group" aria-label="坐标轴，点击切换视图" ${u.region || u.drawing ? 'hidden' : ''}></svg>
      <div class="cadTop" ${busy?'hidden':''}>
        <div class="cadFloat cadBar">${cmd('home','重置','','复位装配与相机')}<i></i>
        ${cadButton('views','Axis3d','标准视图',u.viewMenu)}
        ${u.cadMode===0 ? cadButton('explode','Explode','分解视图',u.spreadOpen||u.explode) + cadButton('slice','cut','剖切视图',u.section) : ''}
        ${cadButton('edges','edge','切换轮廓线',u.noEdges)}
        ${u.cadMode===0 ? '<i></i>'+cmd('parts',I('ListTree',15)+'装配树',u.parts?'chosen':'','装配树与属性') : ''}</div>
        ${views}${cut}
        <div class="cadFloat cadRange" ${u.spreadOpen?'':'hidden'}>分解视图<input id="elSpread" type="range" aria-label="装配分解" min="0" max="100" value="${u.explode}"><output>${u.explode}%</output></div>
      </div>
      ${powerJob.overlay(u)}
      ${cadPanel(u)}
      <div class="elMark cadFloat">${cadMarker(u)}</div>
      ${cadDock(u)}`
  }
  function closeCadPanels(u) {
    u.parts = u.viewMenu = u.spreadOpen = false
  }
  function cadCommand(u, k, n, clear) {
    switch (k) {
      case 'cadchat':
        roleOverride = null
        chat()
        if (!promptBox.value && u.cadText) {
          promptBox.value = u.cadText
          promptBox.dispatchEvent(new Event('input', {bubbles:true}))
        }
        return true
      case 'cadsend': {
        const q = u.cadText?.trim()
        if (!q) { $('#cadPrompt')?.focus(); return true }
        roleOverride = null
        updateAssistant(true)
        ask(q)
        return true
      }
      case 'dimension': {
        const field = $('.elCad [data-dim]')
        if (!field || !field.reportValidity() || !field.value) return true
        const hole = field.dataset.dim === 'bore'
        if (hole && +field.value === +boreSize(S.cadEdits)) {
          notify('请先输入新的孔径，范围为 5.80 至 7.40 mm')
          field.select()
          return true
        }
        const patch = cadChange((hole ? '孔径改为' : $('#cadAxis').value+'移') + field.value+' mm', u.part)
        if (!patch.edits) { notify(patch.a); return true }
        patch.focus = disposeView.partFocus(u.part)
        patch.base = JSON.stringify(S.cadEdits)
        u.review = patch
        u.before = false
        closeCadPanels(u)
        repaint()
        return true
      }
      case 'props':
        u.propsHidden = !u.propsHidden
        break
      case 'parts':
      case 'manual': {
        const show = k === 'manual' || !u.parts
        clear()
        closeCadPanels(u)
        u.parts = show
        if (k === 'manual') u.propsHidden = false
        repaint()
        if (show) revealSelected()
        if (k === 'manual') {
          const field = $('.elCad [data-dim]')
          if (field) { field.focus(); field.select() }
          else notify('选择要编辑的零件')
        }
        return true
      }
      case 'measure': {
        const enable = !u.measure
        clear()
        closeCadPanels(u)
        u.measure = enable
        break
      }
      case 'views':
        u.viewMenu = !u.viewMenu
        u.parts = u.spreadOpen = false
        break
      case 'edges':
        u.noEdges = !u.noEdges
        break
      case 'slice':
        clear()
        closeCadPanels(u)
        u.section = !u.section
        u.depth = 50
        if (u.section && !u.isolated) {
          u.explode = 0
          if (!assembly.inside(u)) {
            assembly.locate(u, 0)
            assembly.isolate(u)
            u.explode = 0
          }
        }
        break
      case 'explode': {
        const enable = !u.spreadOpen
        clear()
        closeCadPanels(u)
        u.section = false
        if (u.isolated) assembly.isolate(u)
        if (enable && !assembly.inside(u)) {
          assembly.locate(u,0)
          assembly.isolate(u)
        }
        u.spreadOpen = enable
        u.explode = enable ? (u.explode || 45) : 0
        break
      }
      case 'level':
        u.tilt = 0
        break
      case 'home':
      case 'cadmode':
      case 'step': {
        if (k === 'cadmode' && n === u.cadMode) return true
        clear()
        closeCadPanels(u)
        if (k === 'cadmode') u.cadMode = n
        u.buildStep = k === 'step' ? u.buildStep + n : 0
        Object.assign(u, cadInitial(), { isolated:null, camera:null, noEdges:false,
          view:0, part:0, explode:0, tilt:0, section:false })
        if (u.cadMode === 2) {
          const ids = buildSteps[u.buildStep][2]
          u.muted = new Set(assembly.nodes.get(0).members.filter(i => !ids.includes(assembly.nodes.get(assembly.owner(i)).part)))
          u.explode = u.buildStep === 3 ? 0 : 36
        }
        break
      }
      default: return false
    }
    repaint()
    return true
  }
  function cadChange(q, id) {
    const name = cadNames[id],
      edits = structuredClone(S.cadEdits || {})
    const mm = q.match(/(\d+(?:\.\d+)?)\s*(mm|毫米|cm|厘米|公分)/i)
    const amount = mm ? Number(mm[1]) * (/cm|厘米|公分/i.test(mm[2]) ? 10 : 1) : null
    const round = (v) => Math.round(v * 100) / 100
    const review =
      /检查|评估|会不会|能否|是否|先别|先不|不要|别改|不改|只看|如何|为什么|怎么改|假如|如果|有什么影响/.test(
        q,
      )
    if (review)
      return { a: '已定位到' + name + '。' + cadInfo[id] + ' 当前预览不能验证实际间隙，请在 Fusion 中核对。' }
    const hole = /孔|孔径|开口/.test(q)
    if (hole && id === 1 && !includesBore(ui()) && ui().region)
      return { a: '选区没有覆盖镜头孔。请重新圈住孔边，再告诉我想调整多少。' }
    if (
      (includesBore(ui()) || (id === 1 && !ui().region && hole)) &&
      !/厚度|外壳|壁厚|尺寸|圆角/.test(q) &&
      /放大|加大|变大|大一点|大点|增大|扩大|拓宽|扩孔|加宽|增加|调大|小一点|小点|缩小|减小|变小|调小|收窄|减少|改大|改小|改为|改成|调到|扩大到|缩小到|设为/.test(q)
    ) {
      const absolute = /改为|改成|调到|扩大到|缩小到|设为/.test(q)
      if (absolute && amount == null) return { a: '请指定镜头孔的目标直径，单位为 mm。' }
      const delta = absolute ? round(amount - Number(boreSize(edits))) : round(
        (amount ?? 0.6) * (/缩小|调小|改小|减小|变小|小点|小一点|收窄|减少/.test(q) ? -1 : 1),
      )
      const total = round((edits.bore || 0) + delta)
      if (!delta || Math.abs(total) > 0.8)
        return { a: '这版预览的镜头孔直径相对原件最多增减 0.8 mm。请换一个调整量，或在 Fusion 里复核边距。' }
      edits.bore = total
      edits.last = '前面板 · 镜头孔直径' + (delta > 0 ? '增大 ' : '减小 ') + Math.abs(delta) + ' mm'
      return {
        aperture: true,
        edits,
        title: edits.last,
        note: '保留前面板外轮廓，需复核镜头间隙和孔边余量。',
      }
    }
    const move = q.match(
      /(?:向|往|朝)?([上下左右前后])(?:方|边)?(?:挪|移|偏|调|抬|推|退|滑)|(?:挪|移|调)(?:动)?(?:到|向|往)([上下左右前后])/,
    )
    if (move && !hole && !/开孔|厚度|壁厚|倒角|圆角|改为|改成|移到|旋转|镜头|螺丝/.test(q)) {
      const dir = (move[1] || move[2]).toLowerCase(),
        index = ['左', '右', '前', '后', '下', '上'].indexOf(dir),
        axis = Math.floor(index / 2)
      const xyz = edits[id] || [0, 0, 0],
        len = round(amount ?? 2)
      xyz[axis] = round(xyz[axis] + (index % 2 ? 1 : -1) * len)
      if (!len || Math.abs(xyz[axis]) > 15)
        return { a: '演示支持每个方向累计偏移 15 mm 以内。请重新指定非零距离。' }
      edits[id] = xyz
      edits.last = name + ' · 向' + dir + '移 ' + len + ' mm'
      return { edits, title: edits.last, note: '整组零件按整机坐标平移，需在 Fusion 中复核干涉和约束。' }
    }
    return {
      a:
        '已保留「' +
        name +
        '」的圈选和要求。这里能预览部件平移' +
        (id === 1 ? '和镜头孔径调整' : '') +
        '，其他几何修改需在 Fusion 中完成。可以试试「' +
        cadHints(ui())[0] +
        '」。',
    }
  }
  // Local tool choices for the first V2 workspace. A selected region takes priority.
  const workbenchTools = [
    { cmd:'lab-pwstart', label:powerQuestion },
    { cmd:'lab-parts', label:'查看零件' },
    { cmd:'lab-explode', label:'分解视图' },
    { cmd:'lab-lasso', label:'圈选修改' },
  ]
  function workbenchReply(q) {
    const request = { q, ctx:context(), at:Date.now(), rev:S.rev, workspaceEvent:true }
    const info = answer(q)
    if (info) return { ...request, a:info[0], cmd:info[1], cta:info[2] }
    const tool = /分解|爆炸/.test(q) ? workbenchTools[2] :
      /剖切|截面/.test(q) ? {cmd:'lab-slice', label:'剖切视图'} :
      /测量|距离/.test(q) ? {cmd:'lab-measure', label:'测量两点'} :
      /改|调|移|扩大|缩小/.test(q) ? workbenchTools[3] :
      /零件|装配|内部|属性|结构|外壳|查看/.test(q) ? workbenchTools[1] : null
    if (/验证/.test(q)) return { ...request, a:'可以。先看模拟结果，再核对需要拿实物测的项目。', cmd:'check', cta:'打开验证' }
    if (!tool) return { ...request, a:'这个原型还接不住这个要求。可以试试加电池，或者在模型上圈出要改的地方，告诉我方向和距离。', cmd:'lab-lasso', cta:'圈选修改' }
    const a = {
      'lab-explode':'拖动分解滑块，可以看清外壳、灯板与支撑件之间的位置关系。',
      'lab-slice':'拖动剖切深度滑块查看内部装配，点击重置可恢复整机。',
      'lab-measure':'在模型上依次点击两个表面，查看两点间的直线距离。',
      'lab-lasso':'先在模型上圈出要改的部位，再告诉我调整方向和距离。我会先给你看预览。',
      'lab-parts':'可以在装配树中选中零件，单独查看它的属性，也可以隐藏外壳检查内部组件。',
    }[tool.cmd]
    return { ...request, a, cmd:tool.cmd, cta:tool.label }
  }
  // ── Project search ──
  // Only what is in the project now. The contents of an interface are found once it exists.
  function index() {
    const u = ui(), out = [], made = screens.places(), d = screens.desk()
    const hue = k => k === 'home' ? '' : screens.bound(k)
    const add = (place, what, title, note, icon, open, more) => out.push({ kind: `${benchScreens[place].name} · ${what}`, title, note, icon, hue: hue(place), open, ...more })
    // A code line shows its statement, and its comment moves to the description.
    const parted = (line, where) => { const [, code, , say] = line.trim().match(/^(.*?)(\s*\/\/\s*(.*))?$/); return code ? [code, where + (say ? ' · ' + say : '')] : [say || line.trim(), where] }
    // The page may be another one, and a pending change can keep a function closed.
    const visit = (key, then) => () => { go('engine'); command('lab-screen:' + key); if (screens.current() === key || benchPlace(screens.current()) === key) then?.() }
    for (const p of powerJob.pieces()) add('home', '选型', p.name, p.note, 'Package', visit('cost', () => flash(() => $(`[data-quote="${p.id}"]`)?.closest('.pwRow'))))
    cadNames.forEach((name, id) => { if (id && ![11, 13].includes(id)) add('home', '零件', name, cadInfo[id], 'Box', visit('home', () => command('lab-part:' + id))) })
    for (const k of made) if (k !== 'home') add(k, '界面', benchScreens[k].name, benchScreens[k].about, benchScreens[k].icon, visit(k))
    const about = { cost: '型号、报价和用料', feed: powerJob.pieces().length ? '电池、充放电芯片和主板怎么接' : '从输入到舵机，电怎么走', check: '把完成提醒跑一遍，看哪步出问题', stress: '推一下头部，看哪里最吃力', clash: '点头时外壳会不会碰到', walls: '哪里太薄，打印不出来' }
    for (const k of d.open) add(benchPlace(k), '功能', benchScreens[k].name, about[k] || '', benchScreens[k].icon, visit(k, () => flash(() => $(`.wbTabs [data-c="lab-screen:${k}"]`))))
    for (const g of [...(u.gens || [])]) if (g.spec && made.includes(benchPlace(g.host))) add(benchPlace(g.host), '功能', g.spec.title, g.source ? `因为你说「${g.source}」` : '', 'SlidersHorizontal', () => { go('engine'); command('lab-gnkit:' + g.id) })
    const rule = S.power && powerJob.ruleNow()
    if (rule) out.push({ kind: '约束', title: powerRules[rule].text, note: '你定的，之后的修改都要遵守', icon: 'Check', open: visit(made.includes('circuit') ? 'feed' : 'cost', () => flash(() => $('.pwFlow, .pwCost'))) })
    if (made.includes('firmware')) for (const [i, file] of files.entries()) {
      const draft = drafted(file)
      firmware[file].split('\n').forEach((line, n) => {
        for (const text of draft.add[n + 1] || []) if (text.trim()) add('firmware', '代码', ...parted(text, `${file} · 新加的一行`), 'CodeXml', visit('firmware', () => { openFile(i, n + 1); flash(() => $$('.elCode .elAdd').find(e => e.querySelector('code').textContent === text)) }), { code: true })
        if (!/[\w\u4e00-\u9fff]/.test(line) || draft.cut.includes(n + 1)) return
        const label = Object.values(genCode).find(c => c[0] === file && c[1] === n + 1)?.[2]
        add('firmware', '代码', ...parted(line, `${file} · 第 ${n + 1} 行${label ? ' · ' + label : ''}`), 'CodeXml', visit('firmware', () => { openFile(i, n + 1); flash(() => $(`[data-c="lab-line:${n + 1}"]`)) }), { code: true })
      })
    }
    if (made.includes('circuit')) pcb.forEach((b, i) => b.chips.forEach(c => add('circuit', '元件', c[0], `${c[1]} · ${i ? '灯板' : '主控板'}`, 'Cpu',
      visit('circuit', () => { command('lab-board:' + i); command('lab-chip:' + c[0]); flash(() => $(`[data-c="lab-chip:${c[0]}"]`)) }))))
    return out
  }
  // What handing these words to 小栈 would bring, said before the person decides.
  function foresee(q) {
    const names = ks => ks.map(k => `「${benchScreens[k].name}」`).join('、')
    if (powerJob.wants(q)) {
      if (S.power || ui().power) return '电池已经加过了，小栈会带你去看'
      const fresh = ['structure', 'circuit', 'firmware'].filter(k => !screens.has(k))
      return '会改到结构、电路、固件和用料' + (fresh.length ? `，并生成${names(fresh)}界面` : '')
    }
    const { key, bill } = route(q, 'home'), at = key && benchPlace(key)
    if (bill) return '系统架构师会来回答'
    if (!key || screens.has(key)) return ''
    const who = benchScreens[at].role ? `需要${roles[benchScreens[at].role]}，` : ''
    return `${who}会生成${screens.has(at) ? '' : `「${benchScreens[at].name}」界面${key === at ? '' : '和里面的'}`}${key === at ? '' : names([key])}`
  }
  // Words handed over from the search start at 小栈 on the whole model.
  function hear(q) {
    if (!settled(ui()) || isWorking()) { promptBox.value = q; composer(); chat(); return notify('工作台里还有没应用的修改，先处理完再发送这一条') }
    show('home')
    openAI()
    setTimeout(() => ask(q), 350)
  }
  // Whose work a request is. 小栈 only assigns: `key` is the interface or tool it needs, `later`
  // means its colleague answers there with a panel, and `bill` is for the architect, who has no
  // interface and works on the whole model.
  function route(q, here) {
    const u = ui(), named = benchAsked(q, here)
    if (named) return { key: named, bill: named === 'cost' }
    // Changes to the open panel, the battery and general notes are answered where they are.
    if (u.gen?.spec && /也|加上|去掉/.test(q) || S.power && /电池|背夹|头部/.test(q) && !/续航|多久|几个小时|几小时/.test(q) || powerJob.wants(q) || passed === null && /注意事项|帮我检查|核对当前/.test(q)) return {}
    const owner = genRemit[genSubjects(q)[0]]?.[0], home = genPlaces[owner]
    if (owner === 1) return { key: 'home', bill: true, later: true }
    const tool = home && benchAsked(q, home)
    return tool ? { key: tool } : { key: home, later: !!home }
  }
  // A screen asked for by name joins once the answer has been given.
  function askScreen(q) {
    const u = ui(), here = screens.place(), r = getRole()
    // A question without a tool of its own is asked again once its colleague is in front.
    const draws = benchAsked(q, here) === 'circuit' && boardAsked(q), which = /灯板|眼睛/.test(q) ? 1 : 0
    if (u.power || u.review || u.waiting || u.region || u.gen?.wait || u.joining) return false
    // A colleague in front has already passed on what is not theirs.
    const { key, later, bill } = r && !benchAsked(q, here) ? {} : route(q, here)
    if (bill && r === 1 && later) return false
    if (!key) return benchWants(q) && composeScreen(q)
    if (key === 'structure' && here === 'structure') return false
    const at = benchPlace(key), fresh = !screens.places().includes(at), soft = at === 'desktop' && key !== at
    // Say which tool ran and what it was made from, then what to do there.
    const made = fresh ? `生成了「${benchScreens[at].name}」界面，用到${benchMade(benchScreens[at])}。\n` : ''
    const say = draws ? boardWork.intro(which) : soft ? software.reply(key, q) : fresh || benchScreens[key].host || key === 'home' || passed !== null ? benchReplies[key] : key === 'circuit' ? '电路界面在这里。想重新看它怎么生成，就说“能帮我设计一下电路板吗”。' : `回到${benchScreens[at].name}界面了。`
    // 小栈 only assigns a colleague's work; the answer waits in that colleague's panel.
    const owner = bill ? 1 : benchScreens[at].role, assign = !r && owner && (draws || fresh || later || key !== at || passed !== null)
    if (later) screens.learn(q)
    const m = { q, a: made + (assign ? fresh ? `我写好了任务卡，交给新来的${roles[owner]}。` : `这件事归${bill ? roomTitle('arch') : roles[owner]}，任务卡转过去了。` : say), ctx: context(), at: Date.now(), rev: S.rev, workspaceEvent: true }
    u.joining = { m, key, later: later && q, bill, say: assign && !later && say, soft: soft && q, draws: draws && which + 1, task: taskBrief(draws ? 'draw' : key === 'cost' ? 'parts' : key, q, { board: which }), run: key === 'check' && !/实测/.test(q) }
    postTurn(m)
    return true
  }
  // No recipe fits, so Claude describes the interface when it can be reached.
  function composeScreen(q) {
    const u = ui(), project = pid, m = { q, a: '这次没有生成出来，请再说一次。', ctx: context(), at: Date.now(), rev: S.rev, workspaceEvent: true }
    const job = u.joining = { m, key: '' }
    turnWork.set(m, (async () => {
      await Promise.race([genReady, new Promise(r => setTimeout(r, 1500))])
      if (!genSample) { m.a = '离线时只认得几种目标，比如“能帮我设计一下电路板吗”“帮我安排小批量生产”。在 Claude 里打开，就能按你的描述现场拼一个。'; return }
      const abort = new AbortController(), timer = setTimeout(() => abort.abort(), 40000)
      try {
        const spec = await benchCompose(q, screens.places().map(k => benchScreens[k].name), abort.signal)
        if (pid !== project || ui().joining !== job) return
        if (spec.missing != null) { m.a = spec.missing || '现有组件还拼不出这个界面。'; return }
        job.key = 'ui-' + crypto.randomUUID().slice(0, 8)
        job.spec = spec
        m.a = `生成了「${spec.name}」界面，用到${benchMade(spec)}。`
        if (spec.role && !getRole()) {
          m.a += `\n我写好了任务卡，交给${roles[spec.role]}。`
          job.say = spec.reply || '界面准备好了，可以直接改数值，也可以提要求。'
          job.task = taskBrief('', q, { spec })
        } else if (spec.reply) m.a += '\n' + spec.reply
      } catch (e) { if (e?.code === 'not_granted') { genSample = null; m.a = '没有得到使用 Claude 的许可，暂时只能生成电路、结构、软件、固件、生产和续航界面。' } } finally { clearTimeout(timer) }
    })())
    postTurn(m)
    return true
  }
  // The first sentence of a job stays its source until the job is applied or dropped.
  let carried = null
  const settled = u => !(u.power && !u.power.saved) && !u.review && !u.waiting && !u.region && !generator.dirty(u) && !software.dirty()
  function bring(q, from) {
    carried = from
    if (!settled(ui()) || isWorking()) { carried = null; promptBox.value = q; composer(); return notify('工作台里还有没应用的修改，先处理完再发送这一条') }
    show('home')
    window.setTimeout(() => {
      if (!askCad(q)) { promptBox.value = q; composer(); chat() }
      carried = null
    }, 350)
  }
  // Requests outside a colleague's remit: another colleague's interface or tool, one that
  // does not exist yet, or a change that touches several. Naming an open interface only
  // switches to it.
  let passed = null
  function beyond(q) {
    const u = ui(), here = screens.place(), role = getRole()
    if (!role || role !== 1 && role !== screens.role() || u.power || u.review || u.waiting || u.region || u.gen?.wait || u.joining) return false
    if (powerJob.wants(q)) return !S.power
    const key = benchAsked(q, here), at = key && benchPlace(key)
    if (!key) {
      const about = genSubjects(q)
      if (u.gen?.spec && /也|加上|去掉/.test(q)) return false
      return benchWants(q) || about.length > 0 && !about.some(k => genRemit[k].includes(role))
    }
    if (role === 1) return key !== 'cost'
    if (at === here || key === 'home' || benchScreens[at].role === role) return false
    return !(key === at && screens.places().includes(at) && /^(请|帮我)?(打开|切换?到|回到|去|看看?|进入)/.test(q))
  }
  function handUp(q) {
    const m = { q, a: '这件事不归我管，我交给小栈安排。', ctx: context(), at: Date.now(), rev: S.rev, workspaceEvent: true, quick: true }
    ui().joining = { m, up: { q, role: getRole() } }
    postTurn(m)
    return true
  }
  const shapeReply = patch => patch.a || '改好了，等你确认。' + patch.title + '。' + patch.note
  // The card beside the answer. Without a change to show, the answer stays plain text.
  const shapeResult = patch => patch.edits && { id: patch.id = Date.now(), part: patch.part, aperture: patch.aperture, title: patch.title, note: patch.note, edits: patch.edits, base: patch.base }
  function askCad(q) {
    if (!active()) return false
    const told = eng === 1 && boardWork.heard(q)
    if (told) { postTurn({ q, a: told, ctx: context(), at: Date.now(), rev: S.rev, workspaceEvent: true, quick: true }); return true }
    if (beyond(q)) return handUp(q)
    if (settled(ui())) ui().from = carried || { text: q }
    ui().menu = ui().places = false
    // A mark about light or cost is not a change of shape, so its owner answers without it.
    if (ui().region && !ui().waiting) {
      const about = genSubjects(q)
      if (about.length && !about.some(k => genRemit[k].includes(4)) && !cadChange(q, ui().part).edits) command('lab-clear')
    }
    if (askShape(q)) return true
    if (askScreen(q)) return true
    screens.learn(q)
    if (!cadActive()) {
      if (ui().power) return powerJob.ask(q)
      const info = answer(q)
      if (info) { postTurn({ q, a: info[0], cmd: info[1], cta: info[2], ctx: context(), at: Date.now(), rev: S.rev, workspaceEvent: true }); return true }
      if (eng === 5 && !powerJob.wants(q)) return costs().answer(q)
      if (!powerJob.wants(q)) return generator.can(q) && generator.ask(q)
      show('home')
    }
    const u = ui(),
      r = u.region
    if (!u.review && !u.waiting && !r) {
      if (u.gen?.wait) return generator.ask(q)
      if (powerJob.wants(q) && screens.current() === 'check') show('home')
      if (powerJob.ask(q)) {
        if (u.power) generator.close(u, false)
        return true
      }
      if (!/验证|注意事项|帮我检查|核对当前|测量|检查装配间隙/.test(q) && !/[上下左右前后]移|挪/.test(q)) return generator.ask(q)
    }
    if (u.review || u.waiting) {
      promptBox.value = q
      composer()
      notify('请先应用或放弃当前预览')
      return true
    }
    if (!r) return false
    const target = u.part,
      pos = markedPart(u),
      hit = r.hits.find((h) => h.id === target)
    const patch = cadChange(q, target)
    patch.base = JSON.stringify(S.cadEdits)
    patch.part = target
    const { span, tw, th, ox, oy } = r
    patch.overview = { tw, th, ox, oy }
    patch.focus = patch.aperture
      ? { id: target, span, xyz: hit.xyz, base: S.cadEdits?.[target] || [0, 0, 0] }
      : disposeView.partFocus(target)
    const mark = {
      q,
      ids: ['cad-' + target],
      ctx: '圈选 · ' + pos,
      workspaceEvent: true,
      rev: S.rev,
      area: { pic: r.pic, pos, target, xyz: hit.xyz },
    }
    const reply = shapeReply(patch)
    u.from = carried || { text: q }
    u.cadText = ''
    return giveShape(u, mark, reply, patch, pos)
  }
  // Shape belongs to the structural engineer. 小栈 only passes on the spot and the words, and
  // the answer appears in 结构.
  function giveShape(u, mark, reply, patch, pos) {
    const own = getRole() === 4, fresh = !screens.places().includes('structure'), sent = mark.area ? '你圈的位置和任务卡都转过去了。' : '任务卡转过去了。'
    const result = shapeResult(patch) || undefined
    const m = { ...mark, at: Date.now(), result: own ? result : undefined, a: own ? reply : `「${pos}」的结构归结构工程师管。\n` + (fresh ? '生成了「结构」界面，' : '') + sent }
    u.waiting = { m, patch, hand: !own }
    if (!own) u.joining = { m, key: 'structure', mark: { ...mark, result, a: reply, task: taskBrief('shape', mark.q, { shape: { pos, title: patch.title } }) } }
    if (cadActive()) repaintCad()
    postTurn(m)
    return true
  }
  // A move that names its part needs no circle.
  const shapeNames = [[/背夹|夹子/, 5], [/前面板|面罩/, 1], [/内部支撑/, 3], [/转轴|上夹座/, 4], [/灯板/, 7], [/主控板/, 8], [/摄像头/, 14], [/外壳|机身/, 2]]
  function askShape(q) {
    const u = ui(), role = getRole(), id = shapeNames.find(([test]) => test.test(q))?.[1]
    if (!id || role && role !== 4 || /电池/.test(q) || u.power || u.review || u.waiting || u.region || u.gen?.wait || u.joining) return false
    const patch = cadChange(q, id)
    if (!patch.edits) return false
    patch.base = JSON.stringify(S.cadEdits)
    patch.part = id
    if (role === 4) aim(u, patch)
    return giveShape(u, { q, ctx: cadNames[id], workspaceEvent: true, rev: S.rev }, shapeReply(patch), patch, cadNames[id])
  }
  function aim(u, patch) {
    if (!patch.part || patch.focus) return
    if (u.gen) generator.close(u, false)
    if (screens.current() !== 'structure') show('structure')
    closeCadPanels(u)
    patch.focus = disposeView.partFocus(patch.part)
    repaintCad()
  }
  // The engineer takes over the marked spot once their panel is in front.
  function takeMark(u, project, mark) {
    const { patch } = u.waiting, m = { ...mark, at: Date.now() }
    if (pid !== project) { u.waiting = u.region = null; return }
    if (active() && getRole() === 4) {
      aim(u, patch)
      u.waiting = { m, patch }
      repaintCad()
      passed = 0
      try { postTurn(m) } finally { passed = null }
      return
    }
    // The person looked elsewhere meanwhile. The answer waits in the engineer's panel.
    ;(agentRooms.structure ||= emptyRoom()).messages.push({ ...m, from: 0, name: roles[4], speaker: 4 })
    u.waiting = null
    if (patch.edits && patch.focus) {
      Object.assign(u, { review: patch, before: false, region: null })
      const r = results.find(patch.id)
      if (r) results.picture(r)
    }
    if (active()) repaint()
  }
  const pill = i => cmd('idea:' + benchIdeas.indexOf(i), i.screen ? i.q : i.q.replace(/[？?]$/, ''), 'ideaChip')
  function syncCad() {
    results.sync()
    $('#bar .elCadRef')?.remove()
    if (!active()) return
    const u = ui()
    if (u.joining && !pendingTurns.has(u.joining.m)) {
      const { key, run, spec, soft, up, say, later, m, draws, task, mark, bill } = u.joining, project = pid
      u.joining = null
      if (up) {
        queueMicrotask(() => reportUp(() => {
          passed = up.role
          try { if (!askCad(up.q)) postTurn(workbenchReply(up.q)) } finally { passed = null }
        }))
        return
      }
      if (!key) return
      const staff = screens.places().map(k => benchScreens[k].role), fresh = spec || !screens.places().includes(benchPlace(key))
      if (spec) screens.make(key, spec)
      if (soft) software.take(key, soft)
      queueMicrotask(() => {
        const { role, room } = bill ? benchScreens.cost : benchScreens[benchPlace(key)]
        const open = () => { show(key); if (bill) { screens.hire(); roleOverride = 1; syncChrome() } if (run) verifier.start() }
        if (say) (agentRooms[room] ||= emptyRoom()).messages.push({ q: m.q, a: say, from: 0, task, name: roles[role], speaker: role, ctx: m.ctx, at: Date.now(), rev: S.rev, workspaceEvent: true })
        if (bill) return handOver(role, open, () => { if (later && active() && getRole() === role) { passed = 0; try { generator.ask(later) } finally { passed = null } } })
        // Asking again shows the interface being put together again too.
        if (draws) { boardWork.prepare(draws - 1); u.built = 'circuit' }
        const next = () => {
          if (mark) return takeMark(u, project, mark)
          if (draws) return boardWork.begin()
          if (!later || !active() || getRole() !== role) return
          passed = 0
          try { generator.ask(later) } finally { passed = null }
        }
        if (activeRoom !== 'main' || !role) { open(); next() }
        // Designing a board makes the interface again, so its colleague is seen arriving again too.
        else if (draws || fresh && !staff.includes(role)) splitOff(role, open, next)
        else handOver(role, open, next)
      })
      return
    }
    generator.sync()
    if (!cadActive()) {
      if (eng === 5 && activeRoom === 'arch' && !u.power) costs().sync()
      else $('#prompts').innerHTML = u.power ? powerJob.prompts(u) : u.gen ? u.gen.wait ? '' : generator.prompts(u, 2) : screens.ideas().slice(0, 2).map(pill).join('')
      return
    }
    if (u.review && u.review.base !== JSON.stringify(S.cadEdits)) u.review = null
    if (u.waiting && !u.waiting.hand && !pendingTurns.has(u.waiting.m)) {
      const { m, patch } = u.waiting
      u.waiting = null
      if (
        patch.edits &&
        patch.base === JSON.stringify(S.cadEdits) &&
        Object.values(agentRooms).some(room => room?.messages?.includes(m))
      ) {
        u.review = patch
        u.before = false
        u.region = null
        const r = results.find(patch.id)
        if (r) results.picture(r)
      }
      if ($('.elCad') && disposeView.refresh) repaintCad()
    }
    promptBox.placeholder = u.region ? '想怎么修改' + cadNames[u.part] + '？' : u.gen ? '继续改这个界面，或说说别的…' : '说说你想看什么、改什么…'
    if (u.region && !u.waiting) {
      $('#bar .refs').innerHTML = cmd(
        'clear',
        '<img class="pvThumb" alt="局部截图" src="' + u.region.pic + '">圈选 · ' + markedPart(u) + I('X', 13),
        'pvRef elCadRef',
        '移除圈选引用',
      )
    }
    if (u.power) $('#prompts').innerHTML = powerJob.prompts(u)
    else if (u.gen) {
      $('#prompts').innerHTML = u.gen.wait ? '' : generator.prompts(u, 2)
    }
    else if (u.waiting || u.review) {
      $('#prompts').innerHTML = ''
    } else if (u.region) {
      $('#prompts').innerHTML = cadHints(u)
        .map((s, i) => cmd('qcad:' + i, s, 'ideaChip'))
        .join('')
    } else $('#prompts').innerHTML = screens.ideas().slice(0, 2).map(pill).join('')
  }
  function focusCad() {
    roleOverride = null
    chat()
  }
  function finishMark(u, region) {
    u.drawing = false
    u.region = region
    const lens = region.hits.find(h => h.id === 1 && h.bore)
    assembly.locate(u, assembly.owner((lens || region.hits[0]).occurrence))
    roleOverride = null
    repaint()
    $('#cadPrompt')?.focus({preventScroll:true})
  }
  function repaintCad() {
    const u = ui()
    const rail = $('.elCad .elList')
    if (!rail) return
    const y = rail.scrollTop
    $('.cadOverlay').innerHTML = cadOverlay(u)
    $('.elCad .elList').scrollTop = y
    repaintFrame()
    bindCadTarget()
    disposeView.refresh?.()
  }
  function bindCadTarget() {
    const u = ui()
    powerJob.bind(u)
    bindTools(u)
    const target = $('#elTarget')
    if (target) target.onchange = () => {
      assembly.locate(u, assembly.owner(u.region.hits.find(hit => hit.id === +target.value).occurrence))
      repaint()
      $('#cadPrompt')?.focus()
    }
    const box = $('#cadPrompt')
    if (box) {
      box.oninput = () => { u.cadText = box.value }
      box.onkeydown = e => {
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
          e.preventDefault()
          command('lab-cadsend')
        }
      }
    }
    const size = $('.elCad [data-dim]')
    if (size) size.onkeydown = e => {
      if (e.key === 'Enter') { e.preventDefault(); command('lab-dimension') }
    }
    for (const [id,key,suffix] of [['elSpread','explode','%'],['cadSlice','depth','%'],['cadTilt','tilt','°']]) {
      const range = $('#'+id)
      if (!range) continue
      range.oninput = () => {
        u[key] = +range.value
        range.nextElementSibling.textContent = range.value + suffix
        disposeView.refresh?.()
      }
    }
  }
  function revealSelected() {
    const row = $('.elRow.chosen')
    if (row) row.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  function cad() {
    return `<section class="elRoot cadWorkspace"><div class="elMain">
      <div class="elCad"><div class="elViewport"><svg class="cadFloor" aria-hidden="true"></svg></div>
      <svg class="elInk" xmlns="http://www.w3.org/2000/svg"><path /></svg>
      <svg class="cadMeasure" aria-hidden="true"></svg>
      <div class="cadOverlay">${cadOverlay(ui())}</div></div></div></section>`
  }
  function costPage() {
    return '<div class="wbCost">' + (powerJob.active() && !ui().power?.before ? powerJob.cost() : '') +
      '<div class="pvRoot" data-mode="system"><div class="vxContent">' + costs().page() + '</div></div></div>'
  }
  function show(key) {
    const u = ui()
    // A pending change is seen on the path it changes.
    if (key === 'circuit' && u.power && screens.has('feed')) key = 'feed'
    const to = benchScreens[key]
    if (!to) return
    const leaving = eng !== to.eng, look = benchPlace(key) !== screens.place() && switchLook()
    u.menu = u.places = false
    if (key !== 'home') {
      if (u.gen && u.gen.host !== key && !u.gen.wait) generator.close(u, false)
      if (benchPlace(key) === 'desktop' && !agentRooms.desktop) agentRooms.desktop = emptyRoom()
      roleOverride = null
    } else if (!u.gen) roleOverride = null
    if (benchScreens[u.screen]?.host || to.host || u.heat) {
      verifier.leave()
      Object.assign(u, cadInitial(), { isolated: null, camera: null, part: 0, explode: 0, tilt: 0, section: false, measure: false, region: null, drawing: false, view: 0 })
    }
    u.screen = key
    u.reached = u.reached?.filter(k => k !== benchPlace(key))
    if (leaving && eng === 3) Object.assign(u, { region: null, drawing: false, measure: false, points: [] })
    // The architect answers for the price list, except while 小栈 is running a change.
    if (key === 'cost' && !u.power) { screens.hire(); roleOverride = 1 }
    screens.open([key])
    if (u.gen?.host === key && u.gen.spec) closeCadPanels(u)
    else if (key === 'structure' && (!u.power || u.built === key)) { closeCadPanels(u); u.parts = !u.region }
    else if (to.host || key === 'home') u.parts = false
    eng = to.eng
    structureJob.stage(u)
    pause()
    if (leaving) redraw()
    else if (eng === 3) { repaintCad(); assemble() }
    else repaint()
    syncChrome()
    if (look) morphSwitch(look)
    save()
  }
  // The whole model and 结构 share one 3D view, so only the panels over it are put together.
  function assemble() {
    const box = $('.wbScreen')
    if (!box || !built()) return
    box.classList.add('wbFresh')
    setTimeout(() => box.classList.remove('wbFresh'), 1500)
  }
  // ── A request makes the interfaces it needs, one after another ──
  // 小栈 has decided who takes part. Each interface that does not exist yet is made in task
  // order: the first at full length, the others with the same beats played faster. One that
  // exists is left alone. The view then returns to where the request was made.
  const growFirst = 2500, growNext = 2100, growBack = 900, growRate = 1.6
  let growth = null
  const wanted = f => f.tasks.map(t => Object.keys(benchScreens).find(k => benchScreens[k].room === t.key && !(benchScreens[k].host && k !== 'cost')))
  // The functions of this request: the battery's supply path, and its share of the price list.
  const lends = { circuit: ['circuit', 'feed'] }
  function growAll(f) {
    const all = wanted(f).flatMap(k => lends[k] || [k]).filter(k => !screens.has(k))
    if (!all.length) return
    screens.open(all)
    ui().built = null
  }
  function grow(f) {
    const missing = wanted(f).filter(k => k !== 'cost' && !screens.has(k)), from = screens.current(), project = pid
    if (!missing.length) return growAll(f)
    f.grow = growFirst + growNext * (missing.length - 1) + growBack + 1500
    const here = () => growth === job && active() && pid === project
    const job = growth = {
      skip() {
        if (growth !== job) return
        growth = null
        stopHandoff()
        if (pid === project) growAll(f)
        startWork(project, f)
      },
    }
    const next = i => {
      if (!here()) return job.skip()
      const rate = i ? growRate : 1
      if (i === missing.length) return stackSwap(() => {
        show(from)
        if (f.source !== 'main') { roleOverride = 0; syncChrome() }
        growAll(f)
        repaintFrame()
      }, true, rate), setTimeout(() => { if (here()) { growth = null; startWork(project, f) } }, relayTiming.swap / rate)
      const key = missing[i]
      const open = () => {
        if (!here()) return
        screens.open(lends[key] || [key])
        ui().quick = i > 0
        show(key)
      }
      const split = () => here() ? splitOff(benchScreens[key].role, open, () => setTimeout(next, i ? 260 : 420, i + 1), rate) : job.skip()
      if (!i) return split()
      // 小栈 comes back to the front, because every colleague parts from its title bar.
      stackSwap(() => { roleOverride = 0; syncChrome() }, true, 2)
      setTimeout(split, relayTiming.swap / 2 + 40)
    }
    setTimeout(next, 30, 0)
  }
  // Called for each step of a delegated change.
  function onPlan(f) {
    const u = ui()
    if (stage !== 'engine' || u.power?.f !== f) return
    if (f.phase === 'dispatch') grow(f)
    // Late or in the background: whatever is missing is added at once.
    else if (f.phase === 'work') { if (growth) { growth = null; stopHandoff() } growAll(f) }
    if (f.phase === 'review' || f.phase === 'report') return
    if (f.phase === 'done' && f.result) results.picture(f.result)
    if (eng === 3) repaintCad()
    else repaint()
  }
  const greeting = () => ({
    structure: '圈出要改的零件，告诉我方向和距离。', hardware: '选中元件或网络，我来核对连接。', firmware: '选中代码行，我来解释或检查。',
    arch: '想改数量、换型号或填报价，都可以告诉我。', desktop: '哪里不对就直接说，比如提醒来晚了、笑脸不好看。', delivery: '想加步骤、改顺序，都可以告诉我。',
  })[eng === 6 ? '' : activeRoom] || (eng === 6 ? '想加内容、改数值，直接告诉我。' : '') || '想看什么，直接告诉我。'
  let disposeView = () => {}
  // Draws the open interface. React owns the frame, the switcher and the row of functions;
  // each interface still fills the two boxes inside it.
  function paint() {
    const f = ui().power?.f
    // The work may have begun while another page or project was open.
    if (f && ['work', 'collect', 'done'].includes(f.phase)) growAll(f)
    screens.tint()
    const page = [null, layout, ide, cad, software.page, costPage, faces.page][eng]() + (eng === 5 ? changeBar() : '')
    const html = toolPanel(ui())
    freshness = built()
    nav = screens.nav()
    showPage('workbench')
    $('.wbMain').innerHTML = page
    $('.wbSide').classList.toggle('on', !!html)
    $('.wbSide').firstElementChild.innerHTML = html
  }
  // The panels of a new interface arrive one after another, once.
  function built() {
    const u = ui(), fresh = u.built && u.built === screens.place()
    if (!fresh) return ''
    u.built = null
    return 'wbFresh' + (u.quick ? ' wbQuick' : '')
  }
  function addLog(text) {
    const u = ui()
    u.logs.push(text)
    u.logs = u.logs.slice(-50)
    const lines = $('.elLines')
    if (lines) {
      const line = document.createElement('div')
      line.textContent = text
      lines.append(line)
      lines.scrollTop = lines.scrollHeight
    }
  }
  function progress() {
    if (eng === 4 || stage !== 'engine' || !$('.elScope')) return
    const u = ui(),
      percent = preview * 100
    const line = $('.elLanes em'),
      out = $('.elScope output')
    if (line) {
      line.style.left = 4.5 + percent * 0.91 + '%'
      out.textContent = (preview * S.sec).toFixed(2) + ' s'
    }
    for (const r of $$('.elRun')) {
      const mode = playing ? 'pause' : preview > 0 && preview < 1 ? 'resume' : 'run'
      if (r.dataset.mode === mode) continue
      r.dataset.mode = mode
      r.dataset.busy = String(playing)
      r.innerHTML =
        I(playing ? 'Pause' : 'Play', 14) +
        '<span>' +
        (playing ? '暂停模拟' : preview > 0 && preview < 1 ? '继续模拟' : '运行模拟') +
        '</span>'
    }
    if (!active()) return
    if (playing && !u.running) {
      u.running = true
      const hex = pattern()
        .map((v) => v.toString(16).padStart(2, '0'))
        .join('')
      addLog('[0.00 s]  TASK_DONE   ' + presets[u.face] + '  /  ' + ms() + ' ms')
      addLog(
        '[0.00 s]  ' +
          (pick() === 1 ? '6×6 拟议帧' : 'EYE_FRAME') +
          '   ' +
          hex +
          '   ' +
          hex +
          '  →  ' +
          outputSize() ** 2 * 2 +
          ' LED',
      )
    }
    if (!playing && u.running && (preview === 1 || preview === 0)) {
      u.running = false
      if (preview === 1) addLog('[' + S.sec.toFixed(2) + ' s]  AUTO   已恢复待机')
    }
  }
  function mount() {
    const u = ui()
    if (!u.logs.length && !u.cleared) u.logs = ['[准备]  离线模拟器已就绪。点击运行模拟，观察完成提醒。']
    const lines = $('.elLines')
    if (lines) {
      lines.textContent = ''
      for (const s of u.logs) {
        const el = document.createElement('div')
        el.textContent = s
        lines.append(el)
      }
      lines.scrollTop = lines.scrollHeight
    }
    if (eng === 1 && !flow()) disposeView = boardView()
    if (eng !== 3) { powerJob.bind(u); bindTools(u) }
    if (eng === 4) { software.bindMain(); disposeView = software.stop }
    if (eng === 6) faces.bind()
    if (eng === 2) {
      const code = $('.elCode')
      code.scrollTop = (u.line - 1) * 23 - Math.floor(code.clientHeight * 0.3)
    }
    // At rest the model shows its face, as on the delivery page. A rehearsal takes over the lamps.
    if (eng === 3) u.face3d = () => S.tune?.pixels || eyeFrame()
    if (eng === 3) u.lampHue = () => generator.hue(u)
    if (eng === 3)
      disposeView = window.mountEngineeringCad(
        $('.elViewport'),
        u,
        (occurrence) => {
          if (u.cadMode || u.power || u.review || u.waiting || u.drawing || u.region) return
          if (u.gen) {
            assembly.locate(u, occurrence == null ? 0 : assembly.owner(occurrence), false)
            disposeView.refresh?.()
            return
          }
          command('lab-part:' + (occurrence == null ? 0 : assembly.owner(occurrence)))
          revealSelected()
        },
        (region) => finishMark(u, region),
        () => (u.review && !u.before ? u.review.edits : generator.edits(u, S.cadEdits || {})),
        () => S.power?.plan,
      )
    if (eng === 3) bindCadTarget()
    progress()
    return () => {
      u.running = false
      disposeView()
      disposeView = () => {}
    }
  }
  function repaint() {
    if (eng === 3 && disposeView.refresh) {
      repaintCad()
      updateAssistant(true)
      return
    }
    const list = $('.elList')?.scrollTop || 0,
      sheet = $('.wbCost')?.scrollTop || 0,
      code = $('.elCode'),
      pos = code && [code.scrollLeft, code.scrollTop]
    const q = $('#elFind')?.value
    disposeView()
    disposeView = () => {}
    paint()
    mount()
    if (q && $('#elFind')) {
      $('#elFind').value = q
      $('#elFind').oninput({ target: $('#elFind') })
    }
    if ($('.elList')) $('.elList').scrollTop = list
    if ($('.wbCost')) $('.wbCost').scrollTop = sheet
    if (pos && $('.elCode')) $('.elCode').scrollTo(...pos)
    updateAssistant(true)
  }
  function openFile(i, line) {
    const u = ui()
    u.file = files[i]
    u.line = u.end = line
    repaint()
    $('.elCode').scrollTop = (line - 1) * 23 - $('.elCode').clientHeight * 0.3
  }
  function command(key, shift = false) {
    if (!key.startsWith('lab-') || stage !== 'engine') return false
    const [k, arg] = key.slice(4).split(':'),
      n = Number(arg),
      u = ui()
    if (eng === 4 && active() && software.command(k, arg)) return true
    if (monitorCommand(k,n,u)) return true
    if (eng === 6 && active() && faces.command(k, arg)) return true
    if (!active()) return false
    if (boardWork.command(k, arg)) return true
    if (k === 'screen') {
      // The other functions change the model themselves, so they wait for the pending change.
      if (u.power && benchScreens[arg]?.host && !benchShared.includes(arg)) { notify('请先应用或放弃这次修改'); return true }
      if (u.waiting) { notify(answerer() + '正在查看选区'); return true }
      growth?.skip()
      show(arg)
      return true
    }
    if (k === 'tab') { show([null, 'circuit', 'firmware', 'structure', 'desktop'][n]); return true }
    if (k === 'idea') {
      u.menu = false
      if (benchIdeas[n]) ask(benchIdeas[n].q)
      if ($('.wbList')) { repaintFrame(); bindTools(u) }
      return true
    }
    if (k === 'say') { u.places = false; repaintFrame(); bindTools(u); ask(benchRecipes[arg].say); return true }
    if (k === 'unmake') {
      const was = screens.place(), name = benchScreens[arg]?.name
      if (u.power) { notify('请先应用或放弃这次修改'); return true }
      screens.unmake(arg)
      if (was === arg) show('home')
      else { repaintFrame(); bindTools(u) }
      save()
      notify(`移除了${name}界面，设计内容还在。需要时再说一声`)
      return true
    }
    if (k === 'shut') {
      screens.shut(arg)
      show(benchPlace(arg))
      return true
    }
    if (k === 'menu' || k === 'places') {
      const open = !u[k]
      u.menu = u.places = false
      u[k] = open
      repaintFrame()
      bindTools(u)
      $(k === 'menu' ? '.wbMenu' : '.wbPlace')?.focus({ preventScroll: true })
      return true
    }
    if (results.command(k, arg)) return true
    if (powerJob.command(k, arg)) return true
    if (verifier.command(k, arg)) return true
    // The tree and the editing tools need the panel's space.
    if (structureJob.command(k, arg)) return true
    if (benchScreens[screens.current()].host && eng === 3 && ['parts', 'manual', 'lasso', 'explode', 'slice', 'measure', 'part'].includes(k)) {
      if (k === 'part') return true
      show(screens.place())
    }
    if (k.startsWith('gn')) return generator.command(k, arg)
    if (cadActive()) {
      if (generator.command(k, arg)) return true
      const clear = () => {
        u.drawing = false
        u.region = null
        u.measure = false
        u.points = []
        u.cadText = ''
      }
      if (k === 'fold') {
        if (u.expanded.has(n)) u.expanded.delete(n)
        else u.expanded.add(n)
        const tree = $('.elAssembly'),
          rail = $('.elList'),
          scroll = rail.scrollTop
        const keyboard = document.activeElement?.matches('.elTwist:focus-visible')
        tree.outerHTML = assembly.render(u)
        rail.scrollTop = scroll
        if (keyboard) document.querySelector('[data-c="lab-fold:' + n + '"]')?.focus({ preventScroll: true })
        return true
      }
      if (u.waiting && !pendingTurns.has(u.waiting.m)) syncCad()
      if (u.waiting && k !== 'origin') {
        notify(answerer() + '正在查看选区')
        return true
      }
      if (u.review && !['before','after','apply','discard','origin'].includes(k)) {
        notify('请先应用或放弃当前预览')
        return true
      }
      if (cadCommand(u, k, n, clear)) return true
      if (['part', 'hide', 'isolate', 'view'].includes(k)) clear()
      if (k === 'view') u.viewMenu = false
      if (k === 'part') {
        u.parts = !!n || u.parts
        u.propsHidden = false
        u.viewMenu = u.spreadOpen = false
      }
      switch (k) {
        case 'qcad':
          ask(cadHints(u)[n])
          return true
        case 'orbit':
        case 'clear':
          clear()
          repaint()
          return true
        case 'lasso': {
          const drawing = !u.drawing
          clear()
          closeCadPanels(u)
          u.drawing = drawing
          repaint()
          return true
        }
        case 'before':
        case 'after':
          u.before = k === 'before'
          repaintCad()
          return true
        case 'discard':
          results.settle(results.find(u.review?.id), 'dropped')
          u.review = null
          u.before = false
          assembly.locate(u, 0)
          repaint()
          save()
          return true
        case 'apply': {
          if (!u.review) return true
          const { edits, title, id } = u.review
          remember()
          invalidate()
          S.cadEdits = edits
          results.settle(results.find(id), 'applied')
          S.reason = '结构修改 · ' + title
          credit()
          u.review = null
          u.before = false
          assembly.locate(u, 0)
          roleOverride = null
          repaint()
          save()
          notify('已应用到本地草稿 · 可撤销')
          return true
        }
      }
    }
    switch (k) {
      case 'tree':
        u.tree = !u.tree
        $('.elRoot').classList.toggle('narrow', !u.tree)
        return true
      case 'wall':
        run(k)
        return true
      case 'board':
        if (flow()) u.screen = 'circuit'
        u.board = n
        u.chip = 'CN1'
        u.net = ''
        $('#elFind').value = ''
        u.zoom = 1
        u.pan = [0, 0]
        break
      case 'layer':
        u.layer[n] = !u.layer[n]
        break
      case 'probe':
        if (flow()) u.screen = 'circuit'
        closePanel()
        $('#elFind').value = ''
        u.zoom = 2
      case 'chip': {
        if (flow()) { u.screen = 'circuit'; u.zoom = 1; u.pan = [0, 0] }
        u.net = ''
        u.chip = arg
        const b = board(),
          chip = b.chips.find((v) => v[0] === arg)
        if (!chip) return true
        const xx = b.outline.map((p) => p[0]),
          yy = b.outline.map((p) => p[1]),
          min = Math.min,
          max = Math.max
        const a = max(...xx) - min(...xx),
          h = max(...yy) - min(...yy)
        const canvas = $('.elBoard canvas')
        if (canvas && (u.zoom > 1 || u.pan.some(Boolean))) {
          const scale = min((canvas.clientWidth - 58) / a, (canvas.clientHeight - 66) / h) * u.zoom
          u.pan = [(min(...xx) + a / 2 - chip[2]) * scale, (min(...yy) + h / 2 - chip[3]) * scale]
        }
        break
      }
      case 'pins': {
        if (u.net) {
          pop(
            esc(u.net) + ' · 连接焊盘',
            netPads()
              .map((pin) => btn('lab-probe:' + pin.split('.')[0], esc(pin) + I('ArrowUpRight', 14), 'wide'))
              .join('') || '<p>暂无焊盘分配</p>',
          )
          return true
        }
        const c = board().chips.find((c) => c[0] === u.chip)
        pop(
          esc(u.chip) + ' · 焊盘网络',
          c[5].map((p) => pairLine('焊盘 ' + esc(String(p[0])), esc(p[6] || '未分配'))).join('') ||
            '<p>无电气连接</p>',
        )
        return true
      }
      case 'fit':
        u.zoom = 1
        u.pan = [0, 0]
        break
      case 'plus':
      case 'minus':
        u.zoom = cap(u.zoom * (k === 'plus' ? 1.25 : 0.8), 0.6, 9)
        break
      case 'file':
        openFile(n, 1)
        return true
      case 'jump':
        openFile([3, 1, 4][n], [40, 5, 1][n])
        return true
      case 'line':
        if (shift) {
          u.end = Math.max(u.line, n)
          u.line = Math.min(u.line, n)
        } else u.line = u.end = n
        break
      case 'copy':
        navigator.clipboard.writeText(firmware[u.file]).then(
          () => notify('已复制代码'),
          () => notify('浏览器未允许剪贴板访问'),
        )
        return true
      case 'download': {
        const a = document.createElement('a')
        a.download = u.file
        a.href = URL.createObjectURL(new Blob([firmware[u.file]], { type: 'text/plain' }))
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 5000)
        return true
      }
      case 'clear':
        u.logs = []
        u.cleared = true
        $('.elLines').textContent = ''
        return true
      case 'origin':
        pop(
          'RoboCam · Fusion 装配',
          '<p>原始文件　robocam（真）.f3z　/　v20</p><p>机身、夹座、舵机及电路板使用归档中的显示网格与实例位置。摄像头由源文件的实体截面生成，安装方向待复核。颜色、分组名称和分解方向为浏览器预览设置。</p><p>电路板按功能归组。每块板和板上元件已分别进行网格布尔合并。默认隐藏外部参照和辅助实体。选中零件面板中的条目可查看或隔离部件，复位恢复初始视图。</p><p>本页仅供装配审阅，尺寸、公差和装配约束请在 Fusion 中核对。</p>' +
            btn('close', '知道了'),
        )
        return true
      case 'part':
        assembly.pick(u, n)
        break
      case 'hide':
        if (!assembly.visibility(u, n)) {
          notify('请保留至少一个可见部件')
        }
        break
      case 'view':
        if (D.open) closePanel()
        u.view = n
        if (u.review) u.review.camera = {}
        else if (u.power) u.power.camera = { p: [[.58,.35,1], [0,0,1], [1,0,0], [0,1,.00001]][n], z: 1 }
        else u.camera = null
        break
      case 'isolate':
        assembly.isolate(u)
        if (u.camera) u.camera.z = 1
        break
      case 'ask':
        roleOverride = null
        chat()
        if (!promptBox.value) promptBox.value = '帮我检查「' + context() + '」的注意事项。'
        promptBox.dispatchEvent(new Event('input', { bubbles: true }))
        return true
    }
    repaint()
    return true
  }
  function answer(q) {
    const u = ui()
    if (!active() || !/注意事项|帮我检查|解释这|核对当前/.test(q) || eng > 4) return null
    const chip = board().chips.find((c) => c[0] === u.chip)
    const notes = [
      [
        '核对任务完成事件是否只触发一次，连续完成时检查队列顺序。',
        '对照桌面帧与灯板分辨率。当前选择' +
          inputSize() +
          '×' +
          inputSize() +
          ' 输入和 ' +
          outputSize() +
          '×' +
          outputSize() +
          ' 输出。',
        '实物联调时检查左右顺序、镜像和亮度。',
      ][u.focus],
      u.net
        ? '高亮的是 ' +
          u.net +
          '，共 ' +
          board().tracks.filter((t) => t[0] === u.net).length +
          ' 段直线。请在 EDA 中核对覆铜、间距与连通性。'
        : chip[1] + ' 共 ' + chip[5].length + ' 个焊盘。核对封装方向和网络分配，原图未包含此次方案变更。',
      u.file === 'Eyes.h'
        ? '原始 coverage 用 24×24 公共网格把 8×8 映射到 6×6。修改分辨率时还要检查灯序和缓存长度。'
        : '选区起始内容为 ' +
          firmware[u.file].split('\n')[u.line - 1]?.trim() +
          '。当前为只读快照，修改后需在本机编译并联调。',
      cadInfo[u.part],
      '任务名立即显示，表情持续 ' + S.sec + ' 秒。需检查连续事件下的顺序和复位。',
    ]
    return [
      context() + ' · ' + notes[eng],
      eng === 1 ? 'lab-pins' : eng === 3 ? 'lab-home' : 'lab-run',
      eng === 1 ? (u.net ? '查看连接' : '查看焊盘') : eng === 3 ? '复位装配' : '运行模拟',
    ]
  }
  const suggestions = () =>
    [
      ['检查双眼灯板', '改成 1 秒', '验证方案'],
      ['帮我检查选区', '检查双眼灯板', '验证方案'],
      ['帮我检查选区', '改成 1 秒', '验证方案'],
      ['核对当前装配', '查看夹具', '验证方案'],
      ['连续完成怎么办？', '改成 1 秒', '验证方案'],
    ][eng] || []
  document.addEventListener('pointerdown', (e) => {
    if (!active() || !(ui().menu || ui().places) || e.target.closest('.wbNav')) return
    ui().menu = ui().places = false
    syncNav()
  }, true)
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape' || !cadActive() || D.open) return
      const u = ui()
      if (u.waiting || u.review) return
      if (u.region || u.drawing || u.measure) command('lab-clear')
      else if (u.parts || u.viewMenu || u.spreadOpen || u.section) {
        closeCadPanels(u)
        u.section = false
        repaintCad()
      } else return
      e.stopImmediatePropagation()
    },
    true,
  )
  return {
    askCad,
    workbenchTools,
    workbenchReply,
    syncCad,
    onPlan,
    results,
    greeting,
    screen: () => active() ? screens.current() : '',
    role: () => active() ? screens.role() : 0,
    desk: screens.pack, tint: screens.tint,
    place: () => screens.place(), placeName: () => benchScreens[screens.place()].name,
    smile: () => eyeFrame(0),
    show,
    assembly,
    cadInitial,
    bring, from: () => ui().from, carried: () => carried, passed: () => passed,
    costs: (c) => { const [key, id] = c.slice(6).split(':'); costs().command(key, Number.isNaN(+id) ? id : +id) },
    active,
    paint, syncNav,
    get nav() { return nav }, get freshness() { return freshness },
    index, foresee, hear,
    monitor,
    // Whether a change is still being made, or finished and waiting for a decision. For the home page.
    pending: id => { const f = projects.get(id)?.power?.f; return f ? f.phase === 'done' ? 'ask' : 'work' : '' },
    forget: (key) => {
      if (ui().power) { notify('请先应用或放弃这次修改'); return false }
      screens.unmake(key)
      show('home')
      return true
    },
    reset: () => { const u = ui(); if (u.power) u.power = null; generator.close(u, false) },
    // Interfaces a demo starts with, as if an earlier request had made them.
    prepare: keys => keys.forEach(k => screens.make(k)),
    // Every line the project changes in the firmware, for the files handed over.
    drafts: () => files.flatMap(file => {
      const { add, cut } = drafted(file), lines = firmware[file].split('\n')
      const rows = [...new Set([...cut, ...Object.keys(add).map(Number)])].sort((a, b) => a - b)
        .flatMap(n => [cut.includes(n) ? `- ${n}: ${lines[n - 1]}` : `  ${n}: ${lines[n - 1]}`, ...(add[n] || []).map(s => '+ ' + s)])
      return rows.length ? [`## ${file}\n\n\`\`\`diff\n${rows.join('\n')}\n\`\`\``] : []
    }),
    showMonitor: () => { ui().monitor = true },
    mount,
    command,
    context,
    progress,
    answer,
    suggestions,
  }
})()

window.rcLabProgress = rcLab.progress
