const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)],
  B = $('#board'),
  world = $('#world'),
  panel = $('.panel'),
  esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m],
    ),
  I = (key, d = 18, fill = false) =>
    figmaGlyphs[key] && key !== 'AudioLines'
      ? '<img class="glyph g-' +
        key +
        '" width="' +
        d +
        '" height="' +
        d +
        '" alt="" src="' +
        figmaGlyphs[key] +
        '">'
      : '<svg aria-hidden="true" width="' +
        d +
        '" height="' +
        d +
        '" viewBox="0 0 24 24" stroke="currentColor" fill="' +
        (fill ? 'currentColor' : 'none') +
        '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
        glyphs[key] +
        '</svg>',
  bt = (a, k, t, c = 'icon', d = 19) =>
    '<button type="button" class="' +
    c +
    '" aria-label="' +
    t +
    '" title="' +
    t +
    '" data-c="' +
    a +
    '">' +
    I(k, d) +
    '</button>',
  btn = (a, s, c = 'main') =>
    '<button type="button" class="' + c + '" data-c="' + a + '">' + s + '</button>',
  stages = ['canvas', 'design', 'engine', 'ship']
$$('[data-i]').forEach((n) => (n.innerHTML = I(n.dataset.i, n.tagName === 'BUTTON' ? 19 : 16)))
Object.assign(glyphs, {
  Lasso:
    '<path d="M7.5 16.5C1 14-.5 6 7.6 3.4c8-2.6 15.1 1.1 14.1 7.4-.6 4.2-5.6 7.3-10.1 6.8M10 20q1 2 4 2"/><circle cx="9" cy="17.5" r="2.6"/>',
  Shapes:
    '<rect x="3" y="3" width="12" height="12" rx="2"/><circle cx="15.4" cy="15.4" r="5.9" fill="var(--surface)"/>',
  ArrowPath: '<path d="M4 18C4 5 19 19 19 4m-5 4 5-5 3 6"/><circle cx="4" cy="19" r="2"/>',
  BoxShape: '<rect x="3" y="4.5" width="18" height="15" rx="2"/>',
  RoundShape: '<circle cx="12" cy="12" r="9"/>',
  Rhombus: '<path d="M2 12 12 2l10 10-10 10z"/>',
  Pen: '<path d="m5 14 11-11q1-1 2 0l3 3q1 1 0 2L10 19l-7 2zM15 4l5 5M5 14l5 5"/>',
  Group:
    '<rect x="2" y="2" width="20" height="20" rx="3" stroke-dasharray="3 3"/><rect x="6" y="6" width="7" height="7"/><path d="M15 11h3v7h-7v-3"/>',
  Note: '<path d="M4 2.8h16q1.2 0 1.2 1.2v10L14 21.2H4q-1.2 0-1.2-1.2V4q0-1.2 1.2-1.2z"/><path d="M14 21v-6q0-1 1-1h6"/>',
  ChatBubble: '<path d="M20 11a8.5 8.5 0 0 1-11 8L3 21l1.8-5A8.6 8.6 0 1 1 20 11Z"/>',
})
$('.tools').innerHTML = [
  ['select', 'MousePointer2', '选择 / 框选 (V)'],
  ['hand', 'Hand', '平移 (H / 空格)'],
  null,
  ['add', 'Note', '便签 (N)'],
  ['text', 'Type', '文字 (T)'],
  ['shapes', 'Shapes', '图形 (R / O)'],
  ['link', 'ArrowPath', '连线 (L)'],
  ['ink', 'Pen', '画笔 (P)'],
  ['lasso', 'Lasso', '圈选参考区域 (A)'],
  ['pic', 'Image', '插入图片或 3D 模型'],
  ['addShot', 'Play', '插入分镜'],
  ['modelEntry', 'Box', '导入 3D 模型'],
  null,
  ['list', 'Layers', '画布对象'],
]
  .map((v) => (v ? bt(...v, 'icon', 20) : '<hr>'))
  .join('')
const storage = 'stack-anyway-studio-v2',
  sample = {
    title: '桌面机器人',
    sec: 2,
    pin: 8,
    wall: 2,
    rev: 1,
    confirmed: false,
    test: '',
    files: [true, true, true, true],
    refs: ['a'],
    links: [
      ['c', 'a', null, null, '实现', '用灯光时序实现单击反馈'],
      ['b', 'c', null, null, '补充', '长按渐暗只作为备选'],
    ],
    nodes: [
      {
        id: 'a',
        tags: ['功能', '用户需求'],
        intent: '直接采用',
        intentNote: '单击后要立刻亮起。',
        weight: 3,
        type: 'memo',
        title: '单击反馈',
        text: '按钮按下后，指示灯立即亮起。\n反馈结束时自动熄灭。',
        x: 0,
        y: 20,
        w: 352,
      },
      {
        id: 'b',
        tags: ['交互'],
        intent: '探索延伸',
        weight: 1,
        type: 'sticky',
        title: '探索便签',
        text: '长按会怎样？\n试试让光慢慢暗下去。',
        x: 84,
        y: 378,
        w: 270,
      },
      {
        id: 'c',
        type: 'light',
        title: '灯光反馈',
        x: 511,
        y: 40,
        w: 526,
        tags: ['交互'],
        intent: '参考借鉴',
        intentNote: '参考反馈时长与熄灭方式。',
        weight: 2,
      },
    ],
  }
const defaultProjectTitle = '未命名项目'
function blankProject(title = defaultProjectTitle) {
  return { ...structuredClone(sample), title, blankStart: true, refs: [], nodes: [], links: [] }
}
let newNodeId = null,
  S = blankProject(),
  snaps = [],
  req = '',
  sel = [],
  mode = 'select',
  hist = [],
  future = [],
  z = 1,
  ox = 0,
  oy = 0,
  g = null,
  space = false,
  pair = '',
  preview = 0,
  playing = false,
  tick = 0,
  hideTimer = 0,
  stage = 'canvas',
  editing = null,
  uid = Date.now(),
  snapPreview = null
const by = (id) => S.nodes.find((n) => n.id === id),
  el = (id) => document.getElementById('n-' + id),
  cap = (v, l, h) => Math.max(l, Math.min(h, v)),
  pos = (x, y) => ({ x: (x - ox) / z, y: (y - B.offsetTop - oy) / z }),
  vp = (x, y) => ({ x: x * z + ox, y: y * z + oy + B.offsetTop })
function notify(s) {
  clearTimeout(hideTimer)
  $('.hint').textContent = s
  hideTimer = setTimeout(() => ($('.hint').textContent = ''), 2200)
}
function remember() {
  hist.push(structuredClone(S))
  if (hist.length > 50) hist.shift()
  future = []
  refresh()
}
function refresh() {
  $('#undo').disabled = !hist.length
  $('#redo').disabled = !future.length
  $('#project span').textContent = S.title
  $('#project').title = S.title + ' · 项目设置'
  $('#empty').hidden = !!S.nodes.length || guide.active()
  $('.refs').innerHTML = (stage === 'canvas' ? sel.filter((k) => by(k) && included(by(k))) : [])
    .filter(by)
    .map((id) => btn('unref:' + id, esc(by(id).title.slice(0, 14)) + I('X', 13), ''))
    .join('')
  $$('.node').forEach((k) => k.classList.toggle('selected', sel.includes(k.dataset.id)))
  $$('.tools button').forEach((b) => b.classList.toggle('active', b.dataset.c === mode))
  syncIdeas()
  syncChrome()
  B.style.cursor =
    space || mode === 'hand'
      ? 'grab'
      : mode === 'select'
        ? 'default'
        : mode === 'text'
          ? 'text'
          : 'crosshair'
  B.dataset.tool = mode
  $('.tools [data-c=shapes]').classList.toggle('active', mode === 'shape')
}
function contours(phase = -1) {
  let s = '',
    paths = '',
    marks = '',
    row = (t, d) => {
      let a = Math.max(0, Math.min(1, (t - 0.1) / 0.29)),
        b = Math.max(0, Math.min(1, (0.91 - t) / 0.245)),
        m = a * a * (3 - 2 * a) * b * b * (3 - 2 * b),
        z = (Math.sin(3.1416 * d) * 0.28 + 0.72) * m * (99 + 5 * Math.sin(15 * t + 3 * d))
      return [+(57 + 342 * t + 72 * d).toFixed(1), +(188 + 24 * t - 81 * d - z).toFixed(1)]
    }
  for (let i = 19; i >= 0; i--) {
    let path = ''
    for (let j = 0; j <= 60; j++) {
      let [x, y] = row(j / 60, i / 19)
      path += (j ? 'L' : 'M') + x + ' ' + y
    }
    paths +=
      '<path d="' +
      path +
      '" stroke="' +
      (i === 0 ? 'var(--plot-line,#F6F6EF)' : i === 8 ? 'var(--accent-ink)' : 'var(--contour)') +
      '" stroke-width="' +
      (i === 0 ? 1.7 : 1.05) +
      '" fill="none"/>'
  }
  for (let i = 0; i <= 40; i++) {
    let [x, y] = row(i / 40, 0),
      xx = 57 + (342 * i) / 40,
      yy = 205 + (24 * i) / 40
    s += 'M' + xx + ' ' + yy + 'l-3 ' + (i % 5 ? 3 : 8) + ' '
  }
  s = '<path d="' + s + '" stroke="#72777D" stroke-width="1" fill="none"/>' + paths
  for (let [t, d, c, num] of [
    [0.1, 0.03, 'var(--accent-ink)', 1],
    [0.48, 0.45, 'var(--plot-focus,var(--accent))', 2],
    [0.92, 0.88, 'var(--plot-line,#F6F6EF)', 3],
  ]) {
    let [x, y] = row(t, d)
    marks +=
      '<path d="M' +
      x +
      ' ' +
      y +
      'v-37" stroke="' +
      c +
      '" stroke-width="1.5"/><circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="4" fill="' +
      c +
      '"/><circle cx="' +
      x +
      '" cy="' +
      (y - 39) +
      '" r="8.5" stroke="' +
      c +
      '" fill="var(--plot-bg,#212224)" stroke-width="1.5"/><circle cx="' +
      x +
      '" cy="' +
      (y - 39) +
      '" r="3.5" fill="' +
      c +
      '"/>'
  }
  return (
    '<svg viewBox="0 0 526 248" width="526" height="248" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">' +
    s +
    marks +
    '</svg>'
  )
}
function screen() {
  return (
    '<div class="screen"><div class="row"><div class="label">' +
    I('AudioLines', 20) + (isRobo() ? 'RoboCam <span class="unit">双眼表情预览</span></div>' : '灯光反馈 <span class="unit">时序预览</span></div>') +
    bt('duration', 'SlidersHorizontal', '调整时长', 'icon', 16) +
    '</div>' + (isRobo()?roboEyes():'<div class="topo" title="左侧为触发，中间为持续反馈，右侧为复位">'+contours()+'</div>') +
    '<div class="track"><div class="control">' +
    bt('play', 'Play', '播放预览', 'play', 20) +
    '<div class="rail" role="slider" aria-label="播放进度" tabindex="0" aria-valuemin="0" aria-valuemax="100"><svg viewBox="0 0 318 60" preserveAspectRatio="none"><path d="M0 34H318 M0 7H318" stroke="#ffffff1f"/><path d="M0 34 L13 34 L13 8 H304 V34 H318" stroke="#739cff" stroke-width="2" fill="none"/><path d="M14 9 H303 V34 H14Z" fill="#537ffe35"/></svg><i></i><div class="scale"><span>0 s</span><span>' +
    Number((S.sec / 2).toFixed(2)) +
    ' s</span><span>' +
    S.sec +
    ' s</span></div></div></div><button type="button" title="修改持续时长" class="time" data-c="duration">' +
    S.sec.toFixed(1) +
    '<small>s</small></button></div></div>'
  )
}
function showProgress() {
  if(window.rcLabProgress)window.rcLabProgress()
  const a = $('.artPlay')
  if (a && a.dataset.busy !== String(playing)) {
    a.dataset.busy = String(playing)
    a.innerHTML = I(playing ? 'Pause' : 'Play', 16)
    a.title = playing ? '暂停' : isRobo()?'播放表情预览':'播放灯光预览'
    a.setAttribute('aria-label', a.title)
  }
  if(isRobo()){
    const active=playing||(preview>0&&preview<1)
    for(const face of $$('.rcFace')){
      if(face.classList.contains('smile')!==active){
        face.classList.toggle('smile',active)
        face.querySelector('.rcState').textContent=active?'任务完成 · 微笑':'待机'
      }
    }
  }
  W.classList.toggle('energized', playing)
  window.lamp?.(playing || (preview > 0 && preview < 1))
  let w = $('.pulse i')
  if (w) {
    w.style.left = 6 + 88 * preview + '%'
    let b = $('.wave .play')
    let title = playing ? '暂停' : '播放信号'
    if (b.title !== title) {
      b.title = title
      b.innerHTML = I(playing ? 'Pause' : 'Play', 18)
      b.setAttribute('aria-label', title)
    }
  }
  for (let v of document.querySelectorAll('.screen')) {
    let $ = (q) => v.querySelector(q)
    v.classList.toggle('running', playing)
    v.classList.toggle('off', preview >= 1)
    $('.rail i').style.left = preview * 100 + '%'
    $('.rail').setAttribute('aria-valuenow', Math.round(100 * preview))
    let plot = v.querySelectorAll('.topo path')
    if (plot.length) {
      for (let r = 1; r <= 20; r++) {
        let item = plot[r]
        if (!item.dataset.base) item.dataset.base = item.getAttribute('stroke')
        item.setAttribute(
          'stroke',
          preview > 0 && preview < 1 && Math.abs(r - preview * 20) < 2
            ? 'var(--plot-focus,var(--accent))'
            : item.dataset.base,
        )
      }
    }
    let b = $('.play'),
      label = playing ? '暂停' : '播放预览'
    if (b.title !== label) {
      b.innerHTML = I(playing ? 'Pause' : 'Play', 20, true)
      b.title = label
      b.setAttribute('aria-label', label)
    }
  }
}
function pause() {
  cancelAnimationFrame(tick)
  playing = false
  showProgress()
}
function play() {
  if (playing) return pause()
  if (preview >= 1) preview = 0
  let start = performance.now() - preview * S.sec * 1000
  playing = true
  function step(t) {
    preview = cap((t - start) / (1000 * S.sec), 0, 1)
    if (preview >= 1) playing = false
    showProgress()
    if (playing) tick = requestAnimationFrame(step)
  }
  step(performance.now())
}
function render() {
  journeyBoard.migrate(S)
  pause()
  preview = 0
  sel = sel.filter(by)
  $('#nodes').innerHTML = S.nodes
    .map((n) => {
      let m = drawNode(n)
      return (
        '<article tabindex="0" data-id="' +
        n.id +
        '" id="n-' +
        n.id +
        '" class="node ' +
        n.type + (n.guide ? ' guidedItem' : '') +
        (n.simple ? ' simple' : '') +
        (n.form ? ' ' + n.form : '') +
        '" style="--scale:' +
        factor(n) +
        ';--paint:' +
        paint(n) +
        ';width:' +
        n.w +
        'px;left:' +
        n.x +
        'px;top:' +
        n.y +
        'px">' +
        m +
        handles(n) +
        '</article>'
      )
    })
    .join('')
  guide.decorate()
  designBoard.mount()
  mountModels()
  $$('.picture:not(.guidedItem) img').forEach((k) => (k.onload = wire))
  wire()
  refresh()
  layout()
}
function layout() {
  world.style.transform = 'translate(' + ox + 'px,' + oy + 'px) scale(' + z + ')'
  let grid = z * 22
  while (grid < 13) grid *= 2
  B.style.backgroundSize = grid + 'px ' + grid + 'px,cover'
  B.style.backgroundPosition = ox + 'px ' + oy + 'px,center'
  $('#ratio').textContent = Math.round(100 * z) + '%'
  world.style.setProperty('--iz', 1 / z)
  layoutIdeas()
  designBoard.overview()
  guide.density()
  updateMenu()
}
function adapt() {
  if (S.regions?.length) return
  if (S.nodes.length !== 3 || !by('a') || !by('b') || !by('c')) return
  const mobile = B.clientWidth <= 650,
    a = by('a'),
    b = by('b'),
    c = by('c')
  if (
    a.x !== 0 ||
    a.y !== 20 ||
    !(
      (b.x === 84 && [323, 378].includes(b.y) && c.x === 511 && c.y === 40) ||
      (b.x === 385 && b.y === 53 && c.x === 60 && [326, 392].includes(c.y))
    )
  )
    return
  Object.assign(b, mobile ? { x: 385, y: 53 } : { x: 84, y: 378 })
  Object.assign(c, mobile ? { x: 60, y: 392 } : { x: 511, y: 40 })
  for (let n of [b, c]) {
    let e = el(n.id)
    e.style.left = n.x + 'px'
    e.style.top = n.y + 'px'
  }
  wire()
}
function boardMargins() {
  const pad = B.clientWidth <= 650 ? 18 : 42
  // The row of page controls covers the top of the canvas on a wide screen.
  const top = innerWidth > 900 ? 100 : 92
  const bottom = B.clientHeight - $('.canvasDock').offsetTop + 18
  return { pad, top, bottom }
}
function fit() {
  if (!S.nodes.length || B.hidden) return
  adapt()
  autoFit = true
  const { x, y, w, h } = boardContentBounds()
  const { pad, top: t, bottom: b } = boardMargins()
  const w1 = B.clientWidth - 2 * pad,
    h1 = B.clientHeight - t - b
  z = cap(Math.min(w1 / w, h1 / h, 1.12), 0.03, 1.12)
  ox = (B.clientWidth - w * z) / 2 - x * z
  oy = t + (h1 - h * z) / 2 - y * z
  layout()
}
function zoom(k, x = B.clientWidth / 2, y = B.clientHeight / 2) {
  autoFit = false
  let v = cap(z * k, 0.025, 5)
  ox = x - ((x - ox) * v) / z
  oy = y - ((y - oy) * v) / z
  z = v
  layout()
}
function tool(k) {
  hideMenus()
  mode = k
  pair = ''
  const hadWire = selectedLink >= 0
  selectedLink = -1
  if (hadWire) wire()
  if (!['select', 'hand'].includes(k)) sel = []
  refresh()
}
const touches = new Map()
function twin() {
  let [a, b] = [...touches.values()]
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - B.offsetTop, r: Math.hypot(a.x - b.x, a.y - b.y) }
}
function scrub(e) {
  let a = e.target.closest('.screen .rail')
  if (!a) return
  pause()
  let r = a.getBoundingClientRect()
  preview = cap((e.clientX - r.left) / r.width, 0, 1)
  showProgress()
  a.setPointerCapture(e.pointerId)
}
document.addEventListener('pointerdown', scrub)
document.addEventListener('pointermove', (e) => {
  if (e.buttons && e.target.closest('.rail')) scrub(e)
})
function create(type, file, p) {
  placeItem(type, p || pos(B.clientWidth * 0.5, B.offsetTop + B.clientHeight * 0.45), file)
}
function editor(id) {
  const n = by(id)
  if (!n) return
  editing = id
  if (n.type === 'model') return openModel(n.id)
  if (n.type === 'light') return parameter('sec')
  pop(
    '编辑素材',
    '<label>名称<input id="title" maxlength="48" value="' +
      esc(n.title) +
      '"></label>' +
      (n.src
        ? ''
        : '<label>内容<textarea rows="5" maxlength="400" id="content">' +
          esc(n.text) +
          '</textarea></label>') +
      btn('apply', '完成') +
      btn('remove', '移除素材', 'wide danger'),
  )
  $('#content')?.select()
}
function remove(ids) {
  if (!ids.length) return
  remember()
  const changed = ids.some(affectsDesign)
  if (changed) invalidate()
  S.refs = refIds = refIds.filter((k) => !ids.includes(k))
  if (S.boardEdition>=2 && S.prd) S.prd.rows=S.prd.rows.filter(r=>!ids.some(id=>by(id)?.prdId===r.id))
  S.nodes = S.nodes.filter((n) => !ids.includes(n.id))
  cleanRegions()
  if (!hasIdea()) {
    invalidate()
    delete S.handoff
  }
  S.links = S.links.filter((a) => a.slice(0, 2).every((o) => !ids.includes(o)))
  sel = []
  closePanel()
  render()
  save()
  if (changed) reportEdit('已移除影响设计的素材')
}
function listing() {
  pop('画布对象',
    '<input type="search" id="findObject" placeholder="搜索标题或正文" aria-label="搜索画布对象">'+
    '<div id="objectHits"></div>'+btn('add', '添加便签'))
  const search=$('#findObject'), results=$('#objectHits')
  function update() {
    const q=search.value.trim().toLowerCase()
    const found=S.nodes.filter(n=>
      [titleType(n),n.title,n.text,n.prdId?'PRD':'',n.type==='shot'?'故事板':'']
        .join(' ').toLowerCase().includes(q))
    results.innerHTML=found.map(n=>btn('focus:'+n.id,
      '<span><small>'+esc(titleType(n)||'素材')+'</small>'+esc((n.title||n.text||'').slice(0,18))+'</span>'+I('Scan',18),'line')
    ).join('') || '<p>没有找到匹配的画布对象</p>'
  }
  search.oninput=update
  search.onkeydown=e=>{
    if(e.key==='Enter'&&!e.isComposing) {
      e.preventDefault()
      e.stopPropagation()
      results.querySelector('button')?.click()
    }
  }
  update()
  search.focus()
}
for (const input of [$('#pick'), $('#pickModel')])
  input.onchange = (e) => {
    const file = input.files[0]
    input.value = ''
    if (file) importBoardFile(file)
  }
