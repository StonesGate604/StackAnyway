// RoboCam product overview. Edits are reviewed in the active project, without a model API.
const prd = (() => {
  const active = () => stage === 'design' && isRobo()
  const groups = ['产品定义', '工业设计', '功能与交互', '桌面软件', '设计评审']
  const steps = [
    '接收小栈的构思交接单',
    '整理目标和使用场景',
    '标注机身、镜头与夹座',
    '关联表情与桌面状态',
    '核对验收条件和待定项',
  ]
  const glyph = ['FileText', 'Box', 'Activity', 'Monitor', 'CircleCheck']
  const defaults = () => ({ tint: '#e0dfdc', baseTint: '#e0dfdc', round: 0.29, light: '#f4ffff', gap: 1.02 })
  let acceptUpload
  const aimText = '显示器上的摄像头用眼神提醒你，桌面状态条告诉你哪件事完成了。'
  const config = [
    ['aim', 0, '产品定位', aimText, 'summary a quiet'],
    [
      'use',
      0,
      '多任务办公用户',
      '同时使用多个 AI 工具时，用户可以专心写作，任务完成后再回到相应的会话。',
      'origin switching miss',
    ],
    ['shell', 1, '机身与面板', '横向机身搭配黑色前面板。正面的双眼与镜头共用一块完整的视觉区域。', 'a'],
    ['lens', 1, '摄像头', '镜头位于双眼之间偏上，保留视频拍摄。镜头数量和遮挡方案待评估。', 'a openQ cover'],
    ['clip', 1, '显示器夹座', '夹在显示器上缘，前端避开屏幕内容。转动机身时，夹座保持固定。', 'scene a'],
    [
      'eyes',
      2,
      '双眼表情',
      '完成时用一双弯眼安静提醒。微笑是候选表情，重点是坐远一点也能辨认。',
      'readEyes V01 V02 summary',
    ],
    ['queue', 2, '连续完成', '两项任务相隔一秒完成时，状态即时更新，表情依次播放。', 'queue trial event'],
    [
      'quiet',
      2,
      '会议与掉线',
      '会议中只更新状态条。设备离线时，电脑照常记录每项结果。',
      'meeting offline quiet',
    ],
    [
      'strip',
      3,
      '任务状态条',
      '在摄像头下方显示任务名称和完成状态。保留当前窗口，不自动弹出结果。',
      'desktop lightHub event',
    ],
    [
      'return',
      3,
      '返回原会话',
      '点选任务后返回对应的 Codex 或 Claude 会话，授权也留在原应用。',
      'toApp lightHub',
    ],
    [
      'scenario',
      0,
      '专注工作时',
      '正在写作时，整理参考和导出图纸在后台运行。只在任务结束时提醒，用户自行决定何时查看。',
      'origin quiet trial',
    ],
    [
      'function',
      0,
      '视频与无声提示',
      '摄像头保留正常的视频拍摄功能。工作模式下，设备用眼神引起注意，电脑说明完成的是哪件事。',
      'a face desktop',
    ],
    [
      'boundary',
      2,
      '首版范围',
      '首版不接管原有 AI 工具的审批和文件管理。自动跟拍、手势控制与跨屏回执暂缓。',
      'meaning quiet',
    ],
    [
      'test',
      4,
      '连续完成测试',
      '让「整理参考」和「导出图纸」相隔一秒结束。第二项完成时立即检查屏幕状态，再确认两次反馈均已播放。',
      'v1 trial',
    ],
    [
      'verify',
      4,
      '验收条件',
      '单项完成能辨认，两项连续完成不遗漏。开会时设备保持静默，断开后仍能看到任务结果。',
      'v1 meaning offline',
    ],
    [
      'open',
      4,
      '待确认',
      '动作间隔、遮挡后能否看见眼睛、镜头数量。原有的 5 秒间隔仅供比较。',
      'openQ interval cover',
    ],
  ]
  const create = () => {
    let rows = config.map(([id, g, title, text, refs]) => ({
      id,
      g,
      title,
      text,
      refs: refs.split(' ').filter((k) => by(k) && included(by(k))),
    }))
    for (const n of S.nodes)
      if (n.title === '补充想法' && included(n))
        rows.push({ id: 'user' + n.id, g: 0, title: '补充想法', text: n.text, refs: [n.id] })
    const summary = by('summary')
    if (summary && included(summary) && !summary.text.includes('微笑仅作参考')) rows[0].text = summary.text
    for (const [id, refs] of [
      ['queue', ['event', 'queue']],
      ['quiet', ['meeting', 'offline']],
      ['strip', ['desktop', 'toApp']],
    ]) {
      const source = refs
        .map(by)
        .filter((n) => n && included(n))
        .map((n) => n.text)
        .filter(Boolean)
      const r = rows.find((r) => r.id === id)
      if (source.length && id === 'queue')
        r.text = '任务一完成，屏幕立即显示结果。设备的表情依次播放，不漏掉任一项。'
      if (source.length && id === 'quiet')
        r.text =
          (by('meeting') && included(by('meeting')) ? '会议中' : '设备离线时') +
          source[0] +
          (source[1] ? '设备离线时，' + source[1] : '')
    }
    return { rows, style: defaults(), ready: false, version: 0 }
  }
  let who,
    chosen = 'aim',
    lasso = false,
    region = null,
    view = null,
    run = null,
    beat = 0,
    stageTimer,
    loading = false,
    workingPreview = 0
  const doc = () => S.prd
  const entry = (id) => doc().rows.find((x) => x.id === id)
  const item = () => entry(chosen) || doc().rows[0]
  const generating = () => active() && (arrival || !doc()?.ready)
  const icon = (cmd, name, title) => bt('pd-' + cmd, name, title, 'pvIcon', 16)
  const button = (cmd, text, cls = 'pvBtn') => btn('pd-' + cmd, text, cls)
  const cmd = (name) => '[data-c="pd-' + name + '"]'
  const pending = () => doc()?.patch
  const proposed = () => pending() && pending().id === chosen
  const physical = ['lens', 'eyes', 'shell', 'clip']

  // The viewport, brief and studies share one editable product definition.
  const papers = ['产品需求文档', '工业设计', '交互设计', '软件设计']
  const directions = [
    ['轻薄横向', '把体量压低，尽量不挡屏幕。', 1.19, 0.8, 0.77, 0.21],
    ['横向圆角', '给镜头和表情留出各自的空间。', 1, 1, 1, 0.31],
    ['圆润方形', '缩短机身，让表情更集中。', 0.76, 1.08, 1.08, 0.49],
  ]
  const colors = [
    ['瓷白', '#e0dfdc'],
    ['银灰', '#979aa1'],
    ['石墨', '#393b40'],
    ['鼠尾草绿', '#84da58'],
    ['雾紫', '#b7a0da'],
  ]
  let space = 'book',
    choice = 1,
    usePins = true,
    build = null,
    playingFrame = 0,
    paperTop = 0,
    section = 0,
    selectedText = '',
    introRun
  const hasForm = () => !!(doc()?.file || doc()?.form != null)
  const inSystem = () => active() && space === 'system'
  const phaseReady = () => !!library[pid]?.archUnlocked || !!S.archUnlocked || unlockedStage() >= 2

  const chip = (text, act) => button(act, text, 'vxChip')
  const studyName = () => doc().file?.name || directions[doc().form ?? choice][0]
  const rowText = (id) => entry(id)?.text || ''
  const isModel = () => space === 'overview' && hasForm()
  // Consume only explicit demo jumps. Normal project entry keeps its handoff.
  let directSpace = ''
  function ensureIntroMessage() {
    const room = (agentRooms.design ||= emptyRoom())
    if (!room.messages.some((m) => m.prdIntro))
      room.messages.unshift({
        prdIntro: true,
        speaker: 1,
        name: '设计师',
        at: Date.now(),
        q: '',
        a: summary,
        rev: S.rev,
      })
  }
  function prepare() {
    const entering = lastStage === 'canvas' && active()
    lastStage = stage
    if (!active()) {
      space = 'book'
      arrival = false
      return
    }
    if (!S.prd) S.prd = create()
    const d = doc()
    if (d.form == null && !d.file) {
      d.form = d.candidate ?? 1
      d.style ||= defaults()
      d.style.round = directions[d.form][5]
      if (entry('shell') && !entry('shell').changed)
        entry('shell').text = directions[d.form][0] + '机身，镜头与双眼共用一块黑色前面板。'
    }
    d.schema = 3
    if (who !== S) {
      if (pid !== lastProject) {
        paperTop = 0
        bookSelection = 'aim'
        space = 'book'
        usePins = true
        section = 0
      }
      who = S
      lastProject = pid
      chosen = d.patch?.id || 'aim'
      region = null
      lasso = false
      choice = d.form ?? 1
    }
    if (!entry(chosen)) chosen = d.rows[0].id
    const direct = directSpace
    directSpace = ''
    if (direct) {
      space = direct
      arrival = false
      d.ready = true
      beat = 0
      chosen = { overview:'shell', interaction:'eyes', software:'strip' }[space] || 'aim'
      if (!entry(chosen)) chosen=d.rows[0].id
      ensureIntroMessage()
    }
    if (pending()?.story) space = 'interaction'
    if (entering && pending()?.local) {
      space = 'overview'
      chosen = pending().id
    }
    if (entering && !pending() && !direct) arrival = true
    if (generating()) {
      roleOverride = null
      beat = 0
      space = 'book'
      paperTop = 0
    }
  }
  let storyboard
  let lastProject
  function page() {
    return `<div class="pvRoot">
<div class="vxTop"></div>
 <div class="vxBody">
 <section class="pvStage">
  <div class="pvShadow"></div><div id="pvDevice"></div><div id="pvPins"></div><svg id="pvSelect" aria-hidden="true"><path/></svg>
  <div class="vxBrand"><h1>${esc(S.title)}</h1><span>AI Desktop Companion</span><div class="vxColors"></div><div class="rvRatios">${chip('调整比例' + I('ChevronDown', 14), 'ratios')}</div></div>
  <div class="pvControls">${button('orbit', I('Hand', 16) + '旋转', 'pvTool')}${button('circle', I('Lasso', 17) + '圈选修改', 'pvTool')}<i></i>${icon('pins', 'Scan', '显示或隐藏标注')}${icon('minus', 'Minus', '缩小')}${icon('plus', 'Plus', '放大')}${icon('reset', 'RotateCcw', '复位视图')}</div>
  <div id="pvHelper"></div><div class="vxBuilding" hidden></div><div class="vxPart"></div>
 </section>
 <section class="vxContent"></section>
 </div>
 <div class="pvFiles"><span id="pvLabel"></span>${icon('save', 'Download', '下载模型')}${icon('upload', 'ArrowUp', '上传模型')}<input type="file" accept=".step,.stp,.glb,.gltf,.stl,.obj" id="pvFile" hidden></div>
 <div class="vxUndo">${icon('undo', 'Undo2', '撤销')}${icon('redo', 'Redo2', '重做')}</div>
 </div>`
  }
  const num = (i) => String(i + 1).padStart(2, '0')
  const chapters = [
    ['产品概述', ['aim']],
    ['用户与场景', ['use', 'scenario']],
    ['核心功能', ['function']],
    ['工业设计', ['shell', 'lens', 'clip']],
    ['交互设计', ['eyes', 'queue']],
    ['软件设计', ['strip', 'return']],
    ['约束与例外', ['quiet', 'boundary']],
    ['验收标准', ['verify', 'test']],
    ['待确认事项', ['open']],
  ]
  const spaces = ['book', 'overview', 'interaction', 'software']
  const tabs = () => papers.map((t, i) => button('view:' + i, t, 'vxTab')).join('')
  let collapsed = false,
    lastStage,
    arrival = false
  function specRow(k) {
    const r = entry(k)
    if (!r) return ''
    const tools =
      button('discuss:' + k, I('Sparkles', 15) + '交给设计师', 'pvFlat') +
      (r.refs.length ? button('refRow:' + k, I('Link2', 15) + r.refs.length + ' 条依据', 'pvFlat') : '')
    return (
      '<article tabindex="0" role="group" aria-label="' +
      esc(r.title) +
      '" data-row="' +
      esc(k) +
      '" class="vxRow' +
      (k === chosen ? ' picked' : '') +
      '"><div class="vxRowHead"><b>' +
      esc(r.title) +
      '</b>' +
      (r.changed ? '<small>已修改</small>' : '') +
      '<span></span>' +
      icon('rewrite:' + k, 'PenLine', '编辑') +
      icon('drop:' + k, 'Trash2', '删除') +
      '</div><p>' +
      esc(r.text) +
      '</p><div class="vxTools">' +
      tools +
      '</div></article>'
    )
  }
  const expandLink = (i) => button('view:' + i, '查看' + papers[i] + I('ArrowUpRight', 15), 'rvExpand')
  function deviceCover() {
    return (
      '<div class="rvHero"><div class="rvLead"><div class="rvEdition">产品需求文档 <span>v' +
      S.rev +
      '.' +
      doc().version +
      '</span></div><h1>' +
      esc(S.title) +
      '</h1>' +
      specRow('aim') +
      '</div><figure class="rvModel"><div class="rvTurn" aria-label="RoboCam 外观模型"></div><figcaption><span class="rvLoad" role="status">小栈正在交接构思…</span><span class="rvGrab">' +
      I('Hand', 14) +
      '拖动旋转</span>' +
      expandLink(1) +
      '</figcaption></figure></div>'
    )
  }
  function expressionPreview() {
    return (
      '<div class="vxEvent rvFrames">' +
      ['待机', '任务完成', '恢复待机']
        .map(
          (t, i) =>
            '<div><svg viewBox="0 0 140 74" aria-hidden="true"><rect x="1" y="1" width="138" height="72" rx="14" fill="#141418" stroke="#ffffff26"/><circle cx="70" cy="13" r="6" stroke="#454854" fill="#151820"/><circle cx="68" cy="11" r="1.8" fill="#a9badb"/><path fill="none" stroke="' +
            esc(doc().style.light) +
            '" stroke-linecap="round" stroke-width="4.8" d="' +
            (i === 1 ? 'M22 50Q35 22 48 50M92 50Q105 22 118 50' : 'M37 35V48M103 35V48') +
            '"/></svg>' +
            t +
            '</div>',
        )
        .join('') +
      '</div>' +
      chip(I('Play', 15) + '播放反馈 · ' + S.sec + ' 秒', 'playFace')
    )
  }
  function softwarePreview() {
    return (
      '<div class="rvDesktop"><div class="vxIsland">' +
      ['整理参考', '导出图纸']
        .map((t, i) =>
          button(
            'session:' + i,
            I(i ? 'Clock3' : 'CircleCheck', 16) + t + '<small>' + (i ? '运行中' : '已完成') + '</small>',
            'vxLink',
          ),
        )
        .join('') +
      '</div><div id="vxExample" aria-live="polite">选择一项任务，预览它将打开的会话</div></div>'
    )
  }
  function visual(i) {
    if (i === 3)
      return (
        '<div class="rvOrtho">' +
        ['正视', '侧视', '背视']
          .map((t, n) =>
            button(
              'angle:' + n,
              '<canvas width="360" height="300"></canvas><span>' + t + '</span>',
              'rvAngle',
            ),
          )
          .join('') +
        '</div>'
      )
    if (i === 4) return expressionPreview()
    if (i === 5) return softwarePreview()
    return ''
  }
  function docView() {
    const ranges = chapters.map(([t, ids]) => [t, [...ids]])
    const defaults = new Set(ranges.flatMap((x) => x[1]))
    for (const r of doc().rows) if (!defaults.has(r.id)) ranges[[0, 3, 4, 5, 7][r.g]][1].push(r.id)
    const toc = ranges
      .map(([t], i) => button('chapter:' + i, '<small>' + num(i) + '</small>' + t, 'vxToc'))
      .join('')
    const rows = ranges
      .map(([t, ids], i) => {
        const head =
          i === 0
            ? '<h2 class="rvHidden">' + t + '</h2>' + deviceCover()
            : '<div class="rvSec"><h2><i>' +
              num(i) +
              '</i>' +
              t +
              '</h2>' +
              (i >= 3 && i <= 5 ? expandLink(i - 2) : '') +
              '</div>'
        let items = ids
          .filter((k) => k !== 'aim')
          .map(specRow)
          .join('')
        if (i === 1 && items && !doc().file)
          items =
            '<div class="rvMoment"><div>' +
            items +
            '</div><figure class="rvWork"><canvas width="360" height="300" aria-hidden="true"></canvas><div class="rvMonitor"><div class="rvNotice">' +
            I('CircleCheck', 14) +
            '整理参考已完成</div><div class="rvEditor"><small>产品调研笔记</small><b>桌面设备的使用场景</b><i></i><i></i><i></i></div></div></figure></div>'
        return (
          '<section id="vxCh' +
          i +
          '">' +
          head +
          visual(i) +
          items +
          (i && !items ? '<p>本节暂无需求。</p>' : '') +
          '</section>'
        )
      })
      .join('')
    return (
      '<div class="vxBook' +
      (collapsed ? ' folded' : '') +
      '"><aside class="vxLeft"><strong>文档目录</strong>' +
      toc +
      button('add', I('Plus', 16) + '新增需求', 'pvFlat') +
      '</aside><div class="vxPages" tabindex="0" aria-label="产品需求文档"><div class="rvPaper">' +
      rows +
      '</div></div></div>'
    )
  }
  function markPage() {
    const page = $('.vxPages')
    if (!page) return
    const pos = page.getBoundingClientRect().top + 70
    const n =
      page.scrollHeight - page.clientHeight - page.scrollTop < 2
        ? chapters.length - 1
        : Math.max(
            0,
            [...page.querySelectorAll('section')].filter((e) => e.getBoundingClientRect().top <= pos).length -
              1,
          )
    $$('.vxToc').forEach((b, i) => {
      b.classList.toggle('picked', i === n)
      if (i === n) b.setAttribute('aria-current', 'location')
      else b.removeAttribute('aria-current')
    })
  }
  function projectViews() {
    const views = document.querySelectorAll('.rvAngle canvas')
    if (!view || !views.length) return
    view.projections(views)
    const work = $('.rvWork canvas')
    if (work) work.getContext('2d').drawImage(views[0], 0, 0)
  }
  function tree() {
    const top = $('.vxTop'),
      body = $('.vxContent'),
      model = isModel(),
      book = space === 'book',
      sys = inSystem()
    if (!top) return
    const turn = $('.rvTurn')
    const scroll = $('.vxPages')?.scrollTop ?? paperTop
    $('.pvRoot').dataset.mode = space
    $('.pvRoot').classList.toggle('rvInk', !doc().file)
    $('.pvStage').hidden = !model
    body.hidden = model
    $('.pvFiles').hidden = !model
    const bookTools =
      icon('contents', 'Layers', '展开或收起文档目录') +
      icon('add', 'Plus', '新增需求') +
      icon('print', 'Download', '导出需求文档')
    top.innerHTML = sys
      ? button('back', I('ArrowLeft', 16) + '返回设计', 'vxChip') +
        '<span></span>' +
        button('doc', I('FileText', 15) + '产品需求文档', 'vxDoc')
      : tabs() +
        '<span></span>' +
        (book
          ? bookTools + button('replay', I('History', 15) + '<span>重播交接</span>', 'rvReplay')
          : button('doc', I('ArrowLeft', 14) + '返回文档', 'vxChip'))
    top.querySelectorAll('.vxTab').forEach((b, i) => {
      const current = space === spaces[i]
      b.classList.toggle('picked', current)
      if (current) b.setAttribute('aria-current', 'page')
    })
    if (!model && space !== 'interaction') {
      body.innerHTML = book ? docView() : sys ? systemPage() : sectionView()
      if (book) {
        const pages = $('.vxPages')
        if (turn) {
          $('.rvTurn').replaceWith(turn)
          if (!build) projectViews()
        }
        pages.scrollTop = scroll
        pages.onscroll = () => {
          paperTop = pages.scrollTop
          markPage()
        }
        markPage()
      }
    }
    $(cmd('undo')).disabled = !hist.length
    $(cmd('redo')).disabled = !future.length
  }

  function sectionView() {
    const soft = space === 'software'
    const rows = doc().rows.filter((r) => r.g === (soft ? 3 : 2))
    return (
      '<div class="vxScene"><div class="vxTitle"><small>' +
      (soft ? '03　/　桌面软件' : '02　/　交互设计') +
      '</small><h1>' +
      (soft ? '任务状态条' : '任务完成提醒') +
      '</h1><p>' +
      (soft ? '查看任务进度，点选后返回原会话。' : '屏幕状态即时更新，设备表情依次播放。') +
      '</p></div>' +
      (soft
        ? '<div class="vxIsland">' +
          ['整理参考', '导出图纸']
            .map((t, i) =>
              button(
                'session:' + i,
                I(i ? 'Clock3' : 'CircleCheck', 16) + t + '<small>' + (i ? '运行中' : '已完成') + '</small>',
                'vxLink',
              ),
            )
            .join('') +
          '</div><p id="vxExample">选择一项，预览返回目标</p>'
        : '<div class="vxEvent">' +
          ['待机', '任务完成', '恢复待机']
            .map(
              (s, i) =>
                '<div><svg viewBox="0 0 120 54"><path stroke="currentColor" stroke-linecap="round" stroke-width="4" fill="none" d="' +
                (i === 1 ? 'M18 34Q29 10 40 34M80 34Q91 10 102 34' : 'M29 20V34M91 20V34') +
                '"/></svg>' +
                s +
                '</div>',
            )
            .join('') +
          '</div>' +
          chip(I('Play', 14) + '预览 ' + S.sec + ' 秒', 'playFace')) +
      '<div class="vxItems">' +
      rows
        .map((r) =>
          button(
            'openRow:' + r.id,
            '<b>' + esc(r.title) + '</b><span>' + esc(r.text) + '</span>' + I('ChevronRight', 14),
            'vxLine',
          ),
        )
        .join('') +
      '</div></div>'
    )
  }

  function detail() {
    if (!$('.pvRoot')) return
    const r = item()
    if (isModel()) {
      $('.rvRatios').hidden = !!doc().file
      $('.vxColors').innerHTML = doc().file
        ? ''
        : colors
            .map(
              ([t, c], i) =>
                '<button data-c="pd-color:' +
                i +
                '" aria-label="' +
                t +
                '" aria-pressed="' +
                (c === doc().style.tint) +
                '" style="--paint:' +
                c +
                '" title="' +
                t +
                '"></button>',
            )
            .join('')
      $('#pvLabel').innerHTML = doc().file
        ? esc(doc().file.name) + icon('default', 'RotateCcw', '还原内置外观模型')
        : ''
      tools()
      $$('.pvTag').forEach((b) => b.classList.toggle('picked', b.dataset.c === 'pd-pick:' + chosen))
      $('.vxPart').innerHTML =
        physical.includes(chosen) && !region && !lasso && !comparing()
          ? button('openRow:' + chosen, I('FileText', 14) + esc(r.title) + I('ArrowUpRight', 14), 'vxChip')
          : ''
    }
    $$('.vxRow').forEach((e) => e.classList.toggle('picked', e.dataset.row === chosen))
  }
  function stopTrial() {
    clearTimeout(playingFrame)
  }
  function update() {
    if ($('.pvRoot')) {
      tree()
      detail()
      updateAssistant(true)
    }
  }
  function select(id, area = null) {
    if (
      !entry(id) ||
      generating() ||
      pending() ||
      agentRooms.design?.messages.some((m) => pendingTurns.has(m))
    )
      return
    selectedText = ''
    chosen = id
    region = area
    lasso = false
    if (!area) {
      $('#pvSelect path').removeAttribute('d')
      $('#pvPins').hidden = !usePins
      view?.scale(0)
    }
    if (area) roleOverride = null
    update()
    if (area) targetChat()
  }
  function targetChat() {
    if (getRole() !== 1) {
      roleOverride = null
      updateAssistant(true)
    }
    openAI()
    promptBox.focus({ preventScroll: true })
  }
  function buildPins(points, show) {
    const host = $('#pvPins')
    if (!host) return
    if (region) anchorSelection()
    host.hidden = !show || lasso || !!region || !!comparing() || !usePins
    if (host.hidden) return
    const w = host.clientWidth,
      h = host.clientHeight
    const offsets = { lens: [0.85, 0.225], shell: [0.15, 0.225], eyes: [0.15, 0.535], clip: [0.85, 0.69] }
    for (const [k, [x, y]] of Object.entries(points)) {
      const tag = host.querySelector(cmd('pick:' + k))
      if (!tag) continue
      const [u, v] = offsets[k],
        px = x * w,
        py = y * h
      const tx = u * w,
        ty = v * h,
        elbow = tx + (u < 0.5 ? 1 : -1) * (tag.offsetWidth / 2 + 12)
      tag.style.cssText = 'left:' + tx + 'px;top:' + ty + 'px'
      const line = tag.previousElementSibling
      line.firstElementChild.setAttribute('d', 'M' + tx + ' ' + ty + 'H' + elbow + 'L' + px + ' ' + py)
      line.lastElementChild.setAttribute('cx', px)
      line.lastElementChild.setAttribute('cy', py)
    }
  }
  async function mountMesh() {
    const inline = space === 'book'
    if (!isModel() && !inline) return
    const host = inline ? $('.rvTurn') : $('#pvDevice'),
      id = ++workingPreview
    if (!host) return
    const pose = view?.pose() ?? (inline && doc().file ? [-0.53, 0.18, 1] : undefined)
    view?.close()
    view = null
    host.innerHTML = ''
    const model = doc().file,
      style = {
        formScale: directions[doc().form ?? 1].slice(2, 5),
        ...doc().style,
        ...(pending()?.local ? {} : pending()?.style),
      }
    let parsed
    $('#pvPins').innerHTML = model
      ? ''
      : physical
          .filter(entry)
          .map(
            (k) =>
              '<svg class="pvWire" aria-hidden="true"><path/><circle r="4"/></svg>' +
              button(
                'pick:' + k,
                '<small>0' + (physical.indexOf(k) + 1) + '</small>' + esc(entry(k).title),
                'pvTag' + (chosen === k ? ' picked' : ''),
              ),
          )
          .join('')
    host.onpickpart = null
    try {
      if (model) {
        host.textContent = '读取本机模型…'
        const rec = await modelStore(model.key)
        if (!rec) throw Error('本机文件不可用，请重新上传。')
        parsed = await boardMesh.read(rec.file)
        if (!host.isConnected || id !== workingPreview) {
          parsed.cleanup()
          return
        }
        host.textContent = ''
      }
      view = window.designModel(host, style, parsed, inline ? () => {} : buildPins, pose)
      if (!inline && comparing() && pending().style && !original) view.appearance(pending().style)
      if (inline) {
        host.closest('.rvModel').classList.add('rvReady')
        if (!generating()) projectViews()
        return
      }
      if ($('.pvStage').dataset.orientation) view.orient(+$('.pvStage').dataset.orientation)
      if (!host.dataset.events) {
        host.dataset.events = 1
        host.addEventListener('pickpart', (e) => select(entry(e.detail) ? e.detail : item().id))
      }
    } catch (err) {
      if (host.isConnected && id === workingPreview) {
        $('#pvPins').innerHTML = ''
        if (inline) {
          console.warn('模型预览失败', err)
          host.closest('.rvModel').classList.remove('rvReady')
          host.closest('.rvModel').classList.add('rvError')
          $('.rvOrtho').hidden = true
        }
        host.textContent = parsed || !model ? '3D 预览需要 WebGL 2，仍可编辑需求文档。' : err.message
      }
    }
  }
  // A lasso references the visible component, not the whole PRD section.
  const targets = {
    lens: ['镜头', 'lens', '放大 20%', '镜头环改成银色'],
    left: ['左眼', 'eyes', '放大 15%', '改成蓝色'],
    right: ['右眼', 'eyes', '放大 15%', '改成蓝色'],
    eyes: ['双眼', 'eyes', '眼距小一点', '双眼换成蓝色'],
    clip: ['显示器夹座', 'clip', '加宽 15%', '改成石墨色'],
    panel: ['前面板', 'shell', '改成哑光', '改成深蓝色'],
    shell: ['机身外壳', 'shell', '圆角大一点', '改成雾紫色'],
    custom: ['导入模型局部', 'shell', '补充要求'],
  }
  const selectionName = () => targets[region.target][0]
  const busyDesign = () => agentRooms.design?.messages.some((m) => pendingTurns.has(m))
  const comparing = () => isModel() && pending()?.local && !busyDesign()
  let original = false
  function tools() {
    const helper = $('#pvHelper'),
      stage = $('.pvStage'),
      svg = $('#pvSelect')
    // The assistant can refresh before the model viewport is mounted.
    if (!stage || !helper || !svg) return
    const review = comparing(),
      locked = !!(busyDesign() || pending())
    stage.classList.toggle('areaMode', lasso || !!region || !!review)
    stage.classList.toggle('marking', lasso)
    stage.classList.toggle('reviewing', !!review)
    helper.className = ''
    helper.removeAttribute('style')
    helper.innerHTML = ''
    if (lasso) {
      helper.innerHTML = I('Lasso', 16) + '圈出想修改的部位' + button('orbit', '退出', 'pvExit')
    } else if (review) {
      const p = pending()
      helper.innerHTML = p.style
        ? '<span>' +
          esc(p.local.name) +
          '</span>' +
          button('before', '原稿', 'pvToggle') +
          button('after', '修改预览', 'pvToggle')
        : I('FileText', 15) + '仅修改需求文档'
      if (p.style)
        for (const k of ['before', 'after'])
          $(cmd(k)).setAttribute('aria-pressed', String(original === (k === 'before')))
    } else if (region) {
      helper.className = 'areaTag'
      helper.innerHTML = locked
        ? I('Lasso', 15) + esc(selectionName()) + ' · 设计师处理中'
        : button('retarget', I('Lasso', 15) + esc(selectionName()) + I('ChevronDown', 13), 'areaName') +
          icon('clear', 'X', '清除圈选')
      anchorSelection()
    }
    svg.classList.toggle('drawing', lasso)
    svg.classList.toggle('marked', !!region && !review)
    $('#pvDevice').style.pointerEvents = region && !review ? 'none' : ''
    if (lasso || region || review) $('#pvPins').hidden = true
    for (const k of ['circle', 'orbit']) {
      const b = $(cmd(k))
      const pressed = k === 'circle' ? lasso || (!!region && !review) : (!region && !lasso) || !!review
      b.setAttribute('aria-pressed', String(pressed))
      b.classList.toggle('picked', !!pressed)
      b.title = k === 'circle' ? (region ? '重新圈选' : '圈选修改') : '旋转模型'
      b.setAttribute('aria-label', b.title)
      b.disabled = locked && (k === 'circle' || !review)
    }
    for (const k of ['reset', 'plus', 'minus']) $(cmd(k)).disabled = lasso || (!!region && !review)
    $(cmd('pins')).disabled = lasso || !!region || !!review
    $(cmd('pins')).setAttribute('aria-pressed', String(usePins))
    $(cmd('undo')).disabled = locked || !hist.length
    $(cmd('redo')).disabled = locked || !future.length
  }
  function anchorSelection() {
    if (!region || !view || !isModel() || comparing()) return
    const [cx, cy, unit] = view.frame(),
      [ox, oy, scale] = region.frame
    const b = $('#pvSelect'),
      helper = $('#pvHelper'),
      k = unit / scale
    const tx = cx - k * ox,
      ty = cy - k * oy
    b.querySelector('path').setAttribute('transform', 'translate(' + tx + ' ' + ty + ') scale(' + k + ')')
    const [x, y, w, h] = region.bounds,
      pad = helper.offsetWidth / 2 + 10
    const top = ty + y * k
    helper.style.left = cap(tx + (x + w / 2) * k, pad, b.clientWidth - pad) + 'px'
    helper.style.top =
      cap(
        b.getBoundingClientRect().top -
          b.parentElement.getBoundingClientRect().top +
          (top < 72 ? top + h * k + 12 : top - 51),
        73,
        b.parentElement.clientHeight - 117,
      ) + 'px'
  }
  function setupLasso() {
    const svg = $('#pvSelect'),
      path = svg.querySelector('path')
    let pts = [],
      pointer = null
    const reset = () => {
      pointer = null
      pts = []
      path.removeAttribute('d')
      path.removeAttribute('transform')
    }
    function add(e) {
      const b = svg.getBoundingClientRect()
      const x = cap(e.clientX - b.left, 0, b.width),
        y = cap(e.clientY - b.top, 0, b.height)
      const prev = pts.at(-1)
      if (prev && Math.hypot(x - prev[0], y - prev[1]) < 2) return
      pts.push([x, y])
      let line = 'M' + pts[0]
      for (let i = 1; i < pts.length - 1; i++) {
        const [a, b] = pts[i],
          [u, v] = pts[i + 1]
        line += ' Q' + a + ' ' + b + ' ' + (a + u) / 2 + ' ' + (b + v) / 2
      }
      path.setAttribute('d', line + ' L' + x + ' ' + y + ' Z')
    }
    svg.onpointerdown = (e) => {
      if (!lasso || pointer != null || e.button !== 0) return
      reset()
      pointer = e.pointerId
      svg.setPointerCapture(pointer)
      add(e)
    }
    svg.onpointermove = (e) => {
      if (lasso && pointer === e.pointerId) add(e)
    }
    svg.onpointercancel = svg.onlostpointercapture = (e) => {
      if (pointer === e.pointerId) reset()
    }
    svg.onpointerup = (e) => {
      if (e.pointerId !== pointer) return
      pointer = null
      if (!lasso || !view) return reset()
      add(e)
      const b = svg.getBoundingClientRect(),
        xs = pts.map((p) => p[0]),
        ys = pts.map((p) => p[1])
      const x = Math.min(...xs),
        y = Math.min(...ys),
        w = Math.max(...xs) - x,
        h = Math.max(...ys) - y
      if (w < 10 || h < 10 || pts.length < 4) {
        reset()
        return notify('请拖动鼠标，圈出稍大一点的区域')
      }
      const scores = {}
      // Sample visible surfaces only. Give tiny features priority over their backing plate.
      for (let i = -5; i <= 5; i++)
        for (let j = -5; j <= 5; j++) {
          const u = x + w * (0.5 + i / 11),
            v = y + h * (0.5 + j / 11)
          if (!path.isPointInFill(new DOMPoint(u, v))) continue
          if (scores.custom) break
          const part = view.hit(b.left + u, b.top + v, true)
          if (!part || !targets[part]) continue
          const weight = { left: 5, right: 5, lens: 3 }[part] || 1
          scores[part] = (scores[part] || 0) + weight / (1 + (i * i + j * j) * 0.21)
        }
      let target = Object.keys(scores).sort((a, b) => scores[b] - scores[a])[0]
      if (!target) {
        reset()
        return notify('没有圈到模型，请在产品上重新圈选')
      }
      if (
        (target === 'left' || target === 'right') &&
        Math.min(scores.left, scores.right) > scores[target] * 0.18
      )
        target = 'eyes'
      const row = targets[target][1]
      if (!entry(row) && target !== 'custom') {
        reset()
        return notify('这个部位没有关联的需求条目')
      }
      const area = { target, pos: targets[target][0], frame: view.frame(), bounds: [x, y, w, h] }
      const canvas = $('#pvDevice canvas'),
        thumb = document.createElement('canvas')
      thumb.width = 192
      thumb.height = 128
      const ctx = thumb.getContext('2d'),
        scale = Math.min(160 / w, 98 / h)
      ctx.fillStyle = '#24252a'
      ctx.fillRect(0, 0, 192, 128)
      ctx.translate(96, 64)
      ctx.scale(scale, scale)
      ctx.translate(-x - w / 2, -y - h / 2)
      ctx.drawImage(canvas, 0, 0, b.width, b.height)
      ctx.strokeStyle = '#e98afa'
      ctx.lineWidth = 2.8 / scale
      ctx.stroke(new Path2D(path.getAttribute('d')))
      area.pic = thumb.toDataURL('image/webp', 0.84)
      select(entry(row) ? row : item().id, area)
    }
  }

  const summary =
    '第一版设计已整理好。RoboCam 用眼神提醒你，再由电脑显示完成的是哪项任务。可以选中一段需求，或打开工业设计圈出想改的部位。'
  const briefing =
    'RoboCam 要在不打断工作的情况下提醒用户。请保留视频拍摄和显示器顶部安装，表情只借鉴眼神，外壳配色还没定。'

  function startIntro() {
    const root = $('.pvRoot')
    if (!chatVisible() && !narrow.matches) openAI()
    const fast = reducedMotion.matches || !chatVisible()
    if (activeRoom !== 'design') {
      roleOverride = null
      syncChrome()
    }
    $('#assistant').classList.add('vxPassing')
    $('#agentBack').inert = true
    $('#phases [data-c=design]').classList.add('agentRunning')
    startHandoff({ source: 'main', recipient: 'design', id: 'prd-intro' })
    introRun = handoff
    const settle = 360
    const received = relayTiming.peek + relayTiming.letter
    const fold = received + 500

    // Keep the designer in front. Only the envelope crosses between sheets.
    const reveal = (step) => {
      if (!root.isConnected) return
      beat = step
      sync()
      if (!fast) {
        thread.lastElementChild?.animate(
          [
            { opacity: 0, transform: 'translateY(6px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 280, easing: 'ease-out' },
        )
      }
      stageTimer = setTimeout(
        () => {
          if (!root.isConnected) return
          if (step === 1) reveal(2)
          else finish()
        },
        fast ? 180 : step === 1 ? 700 : 1580,
      )
    }
    if (introRun && !fast) {
      const run = introRun
      afterBeat(run, settle, () => {
        const sender = unfurl(run, true, 0, fold)
        const receiver = unfurl(run, false, 65, fold + 115)
        if (!sender || !receiver) return
        exchangeLetter(run, sender, receiver, '#ffffff', 'design')
      })
    }
    // The transcript still advances if resizing or switching tabs stops the flight.
    stageTimer = setTimeout(() => reveal(1), fast ? 200 : settle + received + 70)
  }
  function stopIntro() {
    clearTimeout(stageTimer)
    if (introRun && handoff === introRun) stopHandoff()
    introRun = null
    $('#agentBack').inert = false
    $('#assistant').classList.remove('vxPassing')
  }
  function finish(skip = false) {
    stopIntro()
    const d = doc()
    const initial = !d.ready
    d.ready = true
    arrival = false
    beat = 0
    roleOverride = null
    ensureIntroMessage()
    if (!view) mountMesh()
    const owner = $('.rvModel')
    if (initial && owner && view && !d.file && !skip && !reducedMotion.matches) {
      build = owner
      owner.classList.add('rvMaking')
      $('#phases [data-c=design]').classList.add('agentRunning')
      view.construct((t, n) => {
        if (!owner.isConnected || owner !== build) return
        owner.querySelector('.rvLoad').textContent =
          ['采样轮廓', '构建线框', '生成素模', '添加材质', '点亮双眼'][n] + '　' + Math.round(100 * t) + '%'
        if (t === 1) {
          owner.classList.remove('rvMaking')
          build = null
          projectViews()
          updateAssistant(true)
        }
      })
    }
    updateAssistant(true)
    save()
  }
  let bookSelection = 'aim'
  function navigate(to, focus) {
    if (to === 'book') chosen = focus || (entry(bookSelection) ? bookSelection : doc().rows[0].id)
    else if (space === 'book') bookSelection = chosen
    if (space === 'book') paperTop = $('.vxPages')?.scrollTop ?? paperTop
    if (to === space) return
    selectedText = ''
    space = to
    roleOverride = null
    region = null
    lasso = false
    if (to === 'interaction' && entry('eyes')) chosen = 'eyes'
    if (to === 'software' && entry('strip')) chosen = 'strip'
    if (to === 'overview' && !physical.includes(chosen) && entry('shell')) chosen = 'shell'
    redraw()
  }
  function ratios() {
    pop(
      '调整机身比例',
      '<p>保留镜头、双眼和夹座，切换机身的宽高比例。</p>' +
        directions
          .map(([label, desc], i) =>
            button('ratio:' + i, label + '　' + desc + (doc().form === i ? '　✓' : ''), 'wide'),
          )
          .join('') +
        btn('close', '取消', 'quiet'),
    )
  }

  function generate() {
    if (build || generating()) return
    const d = doc(),
      key = choice
    remember()
    invalidate()
    d.form = key
    d.candidate = key
    d.version++
    delete d.file
    d.style.round = directions[key][5]
    const shell = entry('shell')
    if (shell && !shell.changed)
      shell.text = directions[key][0] + '机身，镜头和双眼共用黑色前面板。' + directions[key][1]
    chosen = 'aim'
    space = 'overview'
    redraw()
    const owner = $('.pvRoot')
    if (!view) {
      notify('请启用 WebGL 2 查看三维模型')
      return
    }
    if (reducedMotion.matches) {
      completeModel()
      return
    }
    build = owner
    owner.classList.add('vxMaking')
    $('#phases [data-c=design]').classList.add('agentRunning')
    const label = $('.vxBuilding')
    label.hidden = false
    view.construct((f, step) => {
      if (!owner.isConnected || build !== owner) return
      label.innerHTML =
        '<span>' +
        ['正在采样轮廓', '正在构建线框', '正在生成素模', '正在添加材质', '正在点亮双眼'][step] +
        '</span><b>' +
        Math.round(f * 100) +
        '%</b><i style="--pct:' +
        f * 100 +
        '%"></i>'
      if (f === 1) completeModel()
    })
    updateAssistant(true)
  }
  function completeModel() {
    build = null
    $('.pvRoot').classList.remove('vxMaking')
    $('.vxBuilding').hidden = true
    const m = {
      prdIntro: true,
      modelNote: true,
      speaker: 1,
      name: '设计师',
      at: Date.now(),
      q: '',
      a: '「' + studyName() + '」的外观模型已生成。试试圈住一只眼睛，告诉我想怎么调整，或从左下角比较配色。',
      rev: S.rev,
    }
    agentRooms.design.messages.push(m)
    updateAssistant(true)
    save()
  }
  function mount() {
    if (!active()) return
    original = false
    tree()
    detail()
    setupLasso()
    if (space === 'interaction') {
      storyboard = mountStoryboard($('.vxContent'), {
        style: { formScale: directions[doc().form ?? 1].slice(2, 5), ...doc().style },
        busy: busyDesign, focus: targetChat, entry, button,
      })
    }
    $('#pvFile').onchange = (e) => upload(e.target.files[0])
    $('.vxContent').onclick = (e) => {
      const row = e.target.closest('[data-row]')
      if (!row || e.target.closest('button') || pending()) return
      const sel = window.getSelection()
      const line =
        sel &&
        !sel.isCollapsed &&
        row.querySelector('p').contains(sel.anchorNode) &&
        row.querySelector('p').contains(sel.focusNode)
          ? sel.toString().trim()
          : ''
      chosen = row.dataset.row
      selectedText = line
      detail()
      updateAssistant(true)
    }
    $('.vxContent').onkeydown = (e) => {
      if (e.key === 'Enter' && e.target.matches('[data-row]')) {
        e.target.click()
        targetChat()
      }
    }
    if (isModel() || (space === 'book' && !generating())) mountMesh()
    if (generating()) startIntro()
    else updateAssistant(true)
    return () => {
      storyboard?.close()
      storyboard = null
      stopIntro()
      workingPreview++
      stopTrial()
      view?.close()
      view = null
      build = null
      promptBox.disabled = false
      lasso = false
      region = null
      selectedText = ''
    }
  }
  function action() {
    if (!active()) return null
    if (generating()) return ['pd-skip', '跳过交接']
    if (build) return ['pd-fast', '跳过生成动效']
    if (pending()) return ['', isWorking() ? '设计师正在调整…' : '请确认修改']
    if (isWorking() && getRole() === 1) return ['', '正在回复…']
    if (inSystem()) return ['pd-engine', unlockedStage() < 2 ? '确认并进入工程' : '进入工程']

    if (unlockedStage() < 2) return ['pd-system', phaseReady() ? '进入系统架构' : '确认并进入系统架构']
    return null
  }
  const systemRows = [
    ['输入与计算', '桌面客户端', '接收 Codex 和 Claude 的任务事件，维护本机状态与队列。'],
    ['设备通信', 'USB 连接', '设备断开时保留桌面记录。恢复连接后再同步当前状态。'],
    ['实体反馈', '主控与双眼灯板', '主控接收动作指令，双眼灯板显示表情。状态更新与动作播放分别处理。'],
    ['视频与装配', '镜头与夹座', '核对镜头视野、双眼间距和夹座的安装空间。'],
  ]
  function systemPage() {
    return (
      '<div class="vxArch"><div class="vxTitle"><small>03　/　系统架构</small><h1>从任务到设备</h1><p>根据当前产品定义拆分模块。选择一个模块，核对实现方式后再进入工程。</p></div><div class="vxRoute">' +
      systemRows
        .map(([title, name, desc], i) =>
          button(
            'module:' + i,
            '<small>0' +
              (i + 1) +
              '　' +
              title +
              '</small><b>' +
              name +
              '</b><span>' +
              esc(S.archNotes?.[i] || desc) +
              '</span>',
            'vxModule' + (section === i ? ' picked' : ''),
          ),
        )
        .join('') +
      '</div><div class="vxArchNote"><small>设计输入</small><p>' +
      esc(rowText(['strip', 'quiet', 'queue', 'lens'][section])) +
      '</p>' +
      chip(I('PenLine', 14) + '编辑实现方式', 'archEdit') +
      '</div></div>'
    )
  }
  function syncStage() {
    const isR = isRobo(),
      sys = inSystem()
    document.body.classList.toggle('vxArchitecture', sys)
    const arch = $('#phases [data-c="pd-system"]')
    if (!arch) return
    arch.hidden = !isR
    arch.nextElementSibling.style.display = isR ? '' : 'none'
    $('#phases').classList.toggle('vxFive', isR)
    for (const [k, n] of [
      ['engine', 4],
      ['ship', 5],
    ])
      $('#phases [data-c=' + k + '] text').textContent = '0' + (isR ? n : n - 1)
    if (!isR) return
    const opened = phaseReady()
    const eng = $('#phases [data-c=engine]')
    if (eng.disabled) {
      eng.title = '确认系统架构后进入工程'
      eng.setAttribute('aria-description', eng.title)
    }
    arch.disabled = !opened
    arch.setAttribute('aria-disabled', String(!opened))
    arch.title = opened ? '系统架构' : '在设计阶段确认外观后进入系统架构'
    arch.dataset.state = sys ? 'current' : opened ? 'available' : 'locked'
    arch.classList.toggle('here', sys)
    if (sys) {
      arch.setAttribute('aria-current', 'page')
      const des = $('#phases [data-c=design]')
      des.classList.remove('here')
      des.dataset.state = 'available'
      des.removeAttribute('aria-current')
    } else arch.removeAttribute('aria-current')
  }
  function extra(key, id) {
    if (key === 'system') {
      if (!active()) {
        if (phaseReady()) {
          go('design')
          if (generating()) finish(true)
          navigate('system')
        }
        return true
      }
      if (!hasForm() && !phaseReady()) return true
      const enter = () => {
        if (!phaseReady()) {
          S.archUnlocked = true
          snapshot('外观方案确认')
        }
        navigate('system')
      }
      if (phaseReady()) enter()
      else playApprovalCue(enter)
      return true
    }
    if (key === 'engine') {
      playApprovalCue(enterEngineering)
      return true
    }
    if (key === 'module') {
      section = +id
      tree()
      sync()
      return true
    }
    if (key === 'archEdit') {
      const row = systemRows[section]
      pop(
        '编辑实现方式',
        '<div class="pvForm"><label>' +
          row[1] +
          '<textarea id="vxArchText" rows="5">' +
          esc((S.archDraft?.idx === section ? S.archDraft.q : null) || S.archNotes?.[section] || row[2]) +
          '</textarea></label></div>' +
          button('archSave', '保存', 'main'),
      )
      return true
    }
    if (key === 'archSave') {
      const text = $('#vxArchText').value.trim()
      if (!text) return true
      remember()
      invalidate()
      ;(S.archNotes ||= {})[section] = text
      delete S.archDraft
      closePanel()
      update()
      save()
      return true
    }
    if (key === 'view') {
      navigate(spaces[+id])
      return true
    }
    if (key === 'doc') {
      navigate('book')
      return true
    }
    if (key === 'back') {
      navigate('book')
      return true
    }
    if (key === 'chapter') {
      const e = $('#vxCh' + id),
        pg = $('.vxPages')
      $('.vxBook').classList.remove('tocOpen')
      const first = e.querySelector('[data-row]')
      if (first && !pending()) {
        chosen = first.dataset.row
        selectedText = ''
        detail()
        updateAssistant(true)
      }
      pg.scrollTop += e.getBoundingClientRect().top - pg.getBoundingClientRect().top - 20
      return true
    }
    if (key === 'print') {
      const md =
        '# ' +
        S.title +
        ' · 产品需求文档\n\n' +
        $$('.vxPages section')
          .map(
            (s) =>
              '## ' +
              s.querySelector('h2').textContent +
              '\n\n' +
              [...s.querySelectorAll('article')]
                .map(
                  (a) =>
                    '### ' + a.querySelector('b').textContent + '\n\n' + a.querySelector('p').textContent,
                )
                .join('\n\n'),
          )
          .join('\n\n')
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([md], { type: 'text/markdown;charset=utf-8' }))
      link.download = 'RoboCam-PRD.md'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 8000)
      return true
    }
    if (key === 'contents') {
      const book = $('.vxBook')
      if (book.clientWidth <= 700) book.classList.toggle('tocOpen')
      else {
        collapsed = !collapsed
        book.classList.toggle('folded', collapsed)
      }
      return true
    }
    if (key === 'angle') {
      navigate('overview')
      if (view) view.orient(+id)
      else $('.pvStage').dataset.orientation = id
      return true
    }
    if (key === 'ratios') {
      ratios()
      return true
    }
    if (key === 'ratio') {
      closePanel()
      if (doc().form === +id && !doc().file) return true
      choice = +id
      snapshot('切换外观方案前')
      generate()
      return true
    }
    if (key === 'openRow') {
      navigate('book', id)
      const row = $('.vxRow.picked')
      if (row) row.scrollIntoView({ block: 'center' })
      return true
    }
    if (['rewrite', 'drop', 'refRow', 'discuss'].includes(key)) {
      if (chosen !== id) selectedText = ''
      chosen = id
      detail()
      updateAssistant(true)
      if (key === 'discuss') targetChat()
      else command('pd-' + { rewrite: 'edit', drop: 'delete', refRow: 'refs' }[key])
      return true
    }
    if (key === 'color') {
      const [name, tint] = colors[+id]
      commit(() => {
        Object.assign(doc().style, { tint, baseTint: tint })
        const r = entry('shell')
        if (r) r.text = r.text.replace(/\n配色预览：.*$/m, '') + '\n配色预览：' + name + '。'
      }, '已切换为' + name)
      return true
    }
    if (key === 'pins') {
      usePins = !usePins
      $('#pvPins').hidden = !usePins
      if (usePins) view?.scale(0)
      return true
    }
    if (key === 'session') {
      $('#vxExample').textContent =
        id === '0'
          ? 'Codex　/　整理参考　·　打开原会话（预览）'
          : 'Claude　/　导出图纸　·　打开原会话（预览）'
      return true
    }
    if (key === 'playFace') {
      const a = $$('.vxEvent div')
      a.forEach((e, i) => e.classList.toggle('picked', i === 1))
      stopTrial()
      playingFrame = setTimeout(
        () => a.forEach((e, i) => e.classList.toggle('picked', i === 2)),
        S.sec * 1000,
      )
      return true
    }
    return false
  }
  function sync() {
    if (!active() || !doc()) return
    if (generating()) {
      const peek = $('#agentBack .peekText')
      if (peek) peek.textContent = beat ? '已交接构思' : '正在发送构思'
      thread.classList.remove('greeting')
      if (!beat) thread.replaceChildren()
      else {
        if (!thread.querySelector('.vxReceipt')) thread.innerHTML = receipt()
        if (beat === 2 && !thread.querySelector('.reply'))
          thread.insertAdjacentHTML(
            'beforeend',
            response('收到。我会把使用场景、外观和交互整理成一份可审阅的设计稿。', '', 1),
          )
      }
      $('#prompts').innerHTML = beat
        ? '<small>设计师正在整理构思…</small>'
        : '<small>小栈正在交接构思…</small>'
      promptBox.disabled = true
      composer()
      return
    }
    if (getRole() !== 1) return
    if (inSystem()) {
      $('#ask').innerHTML = I('Cpu', 15) + '系统架构'
      $('#bar .refs').innerHTML = '<span>' + esc(systemRows[section][1]) + '</span>'
      $('#prompts').innerHTML = chip('编辑实现方式', 'archEdit')
      promptBox.placeholder = '补充这个模块的要求…'
      if (!messages.length) {
        thread.classList.remove('greeting')
        thread.innerHTML = response(
          '我把任务来源、设备通信、实体反馈和视频装配拆开了。先核对哪个模块？',
          '',
          1,
        )
      }
      return
    }
    const pre = $('#prompts'),
      ref = $('#bar .refs'),
      r = item()
    const init = generating()
    if (init || (!messages.length && !freshChat)) {
      thread.classList.remove('greeting')
      const text = init ? steps[beat] + '…' : summary
      thread.innerHTML = response(
        esc(text),
        init ? '<div class="pvThin"><i style="width:' + (beat + 1) * 19 + '%"></i></div>' : '',
        1,
      )
    }
    promptBox.disabled = init
    promptBox.placeholder = init
      ? '正在生成产品总览…'
      : region
        ? '告诉我，圈出的地方怎么改…'
        : '描述你想做的调整…'
    if (storyboard) return storyboard.sync()
    const name = selectedText
      ? '“' + selectedText.slice(0, 18) + '”'
      : region
        ? '圈选 · ' + region.pos
        : r.title
    $('#ask').innerHTML = I('FileText', 15) + '<span>产品需求</span>' + I('ChevronDown', 13)
    $('#ask').title = '切换需求'
    ref.innerHTML = init
      ? ''
      : button(
          'clear',
          (region?.pic ? '<img class="pvThumb" src="' + region.pic + '">' : I('Link2', 13)) +
            esc(name) +
            (region ? I('X', 12) : ''),
          'pvRef',
        )
    if (build) {
      promptBox.disabled = true
      $('#prompts').innerHTML = '<small>设计师正在生成外观模型…</small>'
      composer()
      return
    }
    const p = pending()
    if (isModel()) {
      tools()
      if (region) {
        $('#ask').innerHTML = I('Lasso', 15) + '<span>模型局部</span>' + I('ChevronDown', 13)
        $('#ask').title = '更改圈选部位'
        promptBox.placeholder = '想怎么修改' + selectionName() + '？'
        if (ref.firstElementChild) {
          ref.firstElementChild.title = '移除圈选引用'
          ref.firstElementChild.disabled = !!p || !!busyDesign()
        }
      }
      if (p?.local) promptBox.disabled = true
    }
    let list = doc().file
      ? ['查看依据', '补充要求']
      : {
          aim: ['机身改成灰色', '眼睛靠近一点'],
          shell: ['换成黑色', '圆角大一点'],
          lens: ['查看依据', '补充要求'],
          clip: ['夹座改成黑色', '查看依据'],
          eyes: ['眼睛靠近一点', '眼睛换成蓝色'],
          queue: ['改成 1 秒', '查看依据'],
          strip: ['只显示任务名', '查看依据'],
        }[chosen] || ['查看依据', '补充要求']
    if (region) list = targets[region.target].slice(2)
    pre.innerHTML = init
      ? '<small>正在整理构思交接单</small>'
      : p && !isWorking()
        ? p.local
          ? reviewLocal(p)
          : '<div class="pvReview"><b>' +
            esc(entry(p.id)?.title) +
            ' · 修改预览</b><div>' +
            (p.after.startsWith(p.before)
              ? '<p>＋ ' + esc(p.after.slice(p.before.length).trim()) + '</p>'
              : '<del>' + esc(p.before) + '</del><p>' + esc(p.after) + '</p>') +
            '</div>' +
            button('apply', '应用修改', 'main') +
            button('cancel', '保留原稿', 'pvBtn') +
            '</div>'
        : list
            .map((t, i) =>
              button(t === '查看依据' ? 'refs' : t === '补充要求' ? 'ask' : 'hint:' + i, t, 'ideaChip'),
            )
            .join('')
    for (const b of pre.querySelectorAll('[data-c^="pd-hint"]'))
      b.dataset.value = list[+b.dataset.c.split(':')[1]]
    if (p && !isWorking() && proposed() && $('.pvStage') && $('.pvStage').dataset.preview !== p.at) {
      $('.pvStage').dataset.preview = p.at
      if (p.local) {
        if (p.style) view?.appearance(p.style)
        original = false
      } else if (p.style) mountMesh()
      detail()
    }
    composer()
  }
  function receipt() {
    return (
      '<div class="vxReceipt">' +
      portrait(0, 'small') +
      '<div><b>小栈　→　设计师</b><p>' +
      briefing +
      '</p>' +
      button('basis', '查看交接资料', 'pvFlat') +
      '</div></div>'
    )
  }
  function intro(m) {
    return (m.modelNote ? '' : receipt()) + response(esc(m.modelNote ? m.a : summary), '', 1)
  }
  function commit(change, description) {
    delete doc().patch
    remember()
    invalidate()
    change()
    doc().version++
    S.reason = description
    delete doc().patch
    region = null
    lasso = false
    $('#pvDevice').style.pointerEvents = ''
    if (!entry(chosen)) chosen = doc().rows[0].id
    $('#pvSelect path').removeAttribute('d')
    selectedText = ''
    closePanel()
    tree()
    mountMesh()
    detail()
    updateAssistant(true)
    save()
    notify(description + ' · 可撤销')
    if (inIteration()) reportEdit(description)
  }
  function edit(add) {
    const r = item()
    pop(
      add ? '新增需求' : '编辑需求',
      '<div class="pvForm"><label>章节<select id="pvCategory">' +
        groups
          .map((g, i) => '<option value="' + i + '" ' + (r.g === i ? 'selected' : '') + '>' + g + '</option>')
          .join('') +
        '</select></label><label>名称<input id="pvName" maxlength="26" value="' +
        (add ? '' : esc(r.title)) +
        '"></label><label>需求内容<textarea id="pvText" maxlength="700" rows="5">' +
        (add ? '' : esc(r.text)) +
        '</textarea></label></div>' +
        button(add ? 'insert' : 'write', '保存需求', 'main') +
        btn('close', '取消', 'wide'),
    )
    $(add ? '#pvName' : '#pvText').focus()
  }
  function sourceList() {
    const r = item()
    const links = r.refs.map(by).filter(Boolean)
    pop(
      '设计依据 · ' + esc(r.title),
      '<p>来自构思画布</p>' +
        links
          .map(
            (n) =>
              '<div class="pvSource"><b>' +
              esc(n.title) +
              '</b><p>' +
              esc(n.intentNote || n.text || '') +
              '</p><small>' +
              (!included(n) ? '已退出引用' : weight(n) >= 3 ? '必须满足' : '参考') +
              '</small></div>',
          )
          .join('') +
        (physical.includes(r.id)
          ? '<p>外形依据 RoboCam 硬件展示稿第 1、11 页重建，模型仅供外观评审。</p>'
          : '') +
        (!links.length ? '<p>此项暂无关联便签。</p>' : '') +
        btn('close', '返回总览', 'wide'),
    )
  }
  function ask(q) {
    if (!active() || getRole() !== 1) return false
    if (generating() || pending() || build) {
      promptBox.value = q
      composer()
      notify(generating() ? '请先完成生成' : '请先处理当前修改预览')
      return true
    }
    if (inSystem()) {
      const idx = section
      postTurn({
        q,
        a: '这项要求可以记在「' + systemRows[idx][1] + '」中。点击编辑实现方式确认文本。',
        ctx: systemRows[idx][1],
        ids: ['module'],
        at: Date.now(),
        rev: S.rev,
        workspaceEvent: true,
      })
      S.archDraft = { idx, q }
      save()
      return true
    }

    if (storyboard) return storyboard.propose(q)
    if (inIteration() && !region && chosen === 'aim') return false
    let r = item()
    if (!region && !selectedText) {
      const k = /眼神|眼睛|双眼|眼距/.test(q)
        ? 'eyes'
        : /镜头|摄像头/.test(q)
          ? 'lens'
          : /支架|底座|夹座/.test(q)
            ? 'clip'
            : /外壳|机身|圆角|外框/.test(q)
              ? 'shell'
              : /状态条/.test(q)
                ? 'strip'
                : null
      if (k && entry(k)) {
        r = entry(k)
        chosen = k
        tree()
        detail()
      }
    }
    const m = {
      q,
      ctx: selectedText ? '选文 · ' + selectedText.slice(0, 38) : region ? '圈选 · ' + region.pos : r.title,
      ids: [r.id],
      rev: S.rev,
      at: Date.now(),
      workspaceEvent: true,
      area: region ? { pic: region.pic, pos: region.pos, target: region.target } : null,
    }
    let style = null,
      sec = null,
      after = '',
      remove = false
    const tone = Object.entries({
      白: '#f4f3ef',
      黑: '#292b30',
      蓝: '#62b8ff',
      绿: '#84da58',
      橙: '#ff794d',
      紫: '#cf73ec',
      红: '#ef474a',
      粉: '#ff9bc4',
      黄: '#ffcb40',
      灰: '#969ba4',
    }).find(([c]) => q.includes(c))
    const seconds = q.match(/(\d+(?:\.\d+)?)\s*秒/)
    if (/^(查看依据|为什么|依据|解释|怎么看|现在|介绍)|[？?]$/.test(q) && !wantsEdit(q)) {
      m.a =
        r.text +
        ' ' +
        (r.refs.length
          ? '这项关联了「' +
            r.refs
              .map((id) => by(id)?.title)
              .filter(Boolean)
              .join('」「') +
            '」。'
          : '可以直接编辑这条需求。')
    } else if (region && isModel()) {
      return localProposal(q, r, m, tone)
    } else if (
      /^(删除|删掉|移除)(这条|这个|该条|整条|此条|这项|这段|当前)?(需求|条目|内容|定义)?[。！! ]*$/.test(q) &&
      doc().rows.length > 1
    ) {
      after = '移除这条产品需求，保留原始构思和模型几何。'
      remove = true
    } else if (!doc().file && tone && ['eyes', 'shell', 'clip'].includes(r.id)) {
      const [c, h] = tone,
        key = r.id === 'eyes' ? 'light' : r.id === 'clip' ? 'baseTint' : 'tint'
      style = { [key]: h }
      const text = r.text.replace(/\n配色预览：.*$/m, '').replace(/^绿色横向/, '横向')
      after =
        text + '\n配色预览：' + { eyes: '双眼', shell: '机身', clip: '夹座' }[r.id] + '改为' + c + '色。'
    } else if (!doc().file && r.id === 'eyes' && /间距|远一点|靠近|近一|分开|眼距|往中间/.test(q)) {
      style = { gap: cap(doc().style.gap + (/远|分开|大|宽/.test(q) ? 0.13 : -0.13), 0.78, 1.29) }
      after =
        r.text.replace(/\n双眼间距.*$/m, '') +
        '\n双眼间距为原稿的 ' +
        Math.round((style.gap / defaults().gap) * 100) +
        '%。'
    } else if (
      !doc().file &&
      ['eyes', 'lens'].includes(r.id) &&
      /放大|小点|大点|缩小|小一|大一|更大|更小|调大|调小/.test(q)
    ) {
      const key = r.id === 'eyes' ? 'eyeSize' : 'lensSize'
      style = { [key]: cap((doc().style[key] || 1) + (/小/.test(q) ? -0.12 : 0.12), 0.64, 1.24) }
      after =
        r.text.replace(/\n视觉尺寸.*$/m, '') + '\n视觉尺寸为原稿的 ' + Math.round(style[key] * 100) + '%。'
    } else if (!doc().file && r.id === 'shell' && /圆角|圆润/.test(q)) {
      style = { round: cap(doc().style.round + (/小|减/.test(q) ? -0.095 : 0.095), 0.16, 0.49) }
      after =
        r.text.replace(/\n外壳圆角.*$/m, '') +
        '\n外壳圆角为原稿的 ' +
        Math.round((style.round / defaults().round) * 100) +
        '%。'
    } else if (
      seconds &&
      +seconds[1] >= 0.5 &&
      +seconds[1] <= 5 &&
      Number.isInteger(+seconds[1] * 2) &&
      ['aim', 'queue', 'eyes'].includes(r.id) &&
      !/间隔/.test(q)
    ) {
      sec = +seconds[1]
      after = r.text.replace(/\n单次反馈.*$/m, '') + '\n单次反馈持续 ' + sec + ' 秒。'
    } else if (r.id === 'strip' && /只显示任务名/.test(q)) {
      after = '默认只显示任务名，点选后回到对应会话。任务完成时更新，不自动弹出结果。'
    } else {
      const change = q.match(/^(?:把这条需求|内容|文字|文案|需求)?(?:改写为|改为|改成|替换为)[：: ]*(.+)$/s)
      after = change ? change[1] : r.text + '\n待验证 · ' + q
      m.a = change
        ? '我拟好了这条需求的新表述，确认后写回产品总览。'
        : '我把你的要求标成了待验证项。这里只更新 PRD，模型几何保持原样。'
    }
    if (isModel() && style?.light) Object.assign(style, { leftLight: null, rightLight: null })
    if (isModel() && style?.eyeSize) Object.assign(style, { leftSize: null, rightSize: null })
    if (after) {
      if (
        selectedText &&
        r.text.includes(selectedText) &&
        !remove &&
        !style &&
        !sec &&
        !after.startsWith(r.text)
      )
        after = r.text.replace(selectedText, () => after)
      if (after === r.text) m.a = '当前条目已经是这个设置。'
      else {
        doc().patch = { id: r.id, before: r.text, after, remove, style, sec, at: String(m.at) }
        m.a ||= remove
          ? '请确认是否从产品定义中移除「' + r.title + '」。'
          : style && !isModel()
            ? '确认后会将这个设置用于外观模型。'
            : style
              ? '已在模型上预览「' + r.title + '」的调整。你可以应用修改，也可以保留原稿。'
              : '我整理了修改前后的差异，请确认是否写入「' + r.title + '」。'
      }
    }
    postTurn(m)
    return true
  }
  // Offline design demo. The selected part limits what a sentence can change.
  function localProposal(q, row, m, tone) {
    const current = doc().style
    let part = region.target
    if (['left', 'right'].includes(part) && /双眼|两只|两个眼|一起|眼距|间距|靠近|分开/.test(q)) part = 'eyes'
    const name = targets[part][0],
      changes = [],
      patch = {}
    const side = part === 'left' || part === 'right',
      eyes = side || part === 'eyes'
    const pct = q.match(/(\d+(?:\.\d+)?)\s*[%％]/)
    const decrease = /小|窄|缩|减|收|靠近|紧凑|近一|方一/.test(q)
    function adjust(key, base, min, max, step, label) {
      const value = cap(
        pct ? base * (1 + ((decrease ? -1 : 1) * Number(pct[1])) / 100) : base + (decrease ? -step : step),
        min,
        max,
      )
      if (Math.abs(value - base) < 0.0005) return
      patch[key] = +value.toFixed(3)
      const change = Math.round((value / base - 1) * 100)
      changes.push(label + (change > 0 ? '增加' : '减少') + Math.abs(change) + '%')
    }
    const tint =
      Object.entries({
        石墨: '#393b40',
        雾紫: '#b7a0da',
        银: '#c1c6ce',
        深蓝: '#223968',
        金: '#daaf63',
        青: '#57ddce',
      }).find(([k]) => q.includes(k)) || tone
    if (part !== 'custom' && tint) {
      const [c, color] = tint
      const key = side
        ? part + 'Light'
        : { eyes: 'light', clip: 'baseTint', shell: 'tint', panel: 'panelTint', lens: 'ringTint' }[part]
      if (
        (current[key] || (side ? current.light : null)) !== color ||
        (part === 'eyes' && (current.leftLight || current.rightLight))
      ) {
        patch[key] = color
        if (part === 'eyes') Object.assign(patch, { leftLight: null, rightLight: null })
        changes.push((part === 'lens' ? '镜头环' : '') + '改为' + c + '色')
      }
    }
    if (eyes && /间距|靠近|分开|眼距|往中间/.test(q)) {
      adjust('gap', current.gap, 0.78, 1.24, 0.13, '间距')
    } else if ((eyes || part === 'lens') && /大|小|缩|尺寸/.test(q)) {
      const key = side ? part + 'Size' : eyes ? 'eyeSize' : 'lensSize'
      adjust(
        key,
        current[key] || (eyes ? current.eyeSize : 1) || 1,
        0.6,
        part === 'lens' ? 1.38 : 1.28,
        0.15,
        '尺寸',
      )
      if (part === 'eyes' && patch.eyeSize) Object.assign(patch, { leftSize: null, rightSize: null })
    } else if (part === 'clip' && /宽|窄|大|小|收/.test(q)) {
      adjust('clipWidth', current.clipWidth || 1, 0.72, 1.38, 0.15, '宽度')
    } else if (part === 'shell' || part === 'panel') {
      if (/圆角|圆润|圆一|方一/.test(q)) adjust('round', current.round, 0.16, 0.49, 0.09, '圆角半径')
      if (/磨砂|哑光|亮面|亮光|光滑/.test(q)) {
        const matte = /磨砂|哑光/.test(q),
          key = part === 'panel' ? 'panelMatte' : 'matte'
        if (!!current[key] !== matte) {
          patch[key] = matte
          changes.push(matte ? '改为哑光' : '改为亮面')
        }
      }
    }
    const visual = !!changes.length
    const concise = visual ? changes.join('，') : q
    const summary = visual ? name + ' · ' + concise : '待验证 · ' + name + ' · ' + q
    const after = row.text + '\n' + summary
    const local = { name, summary }
    doc().patch = {
      id: row.id,
      before: row.text,
      after,
      style: visual ? patch : null,
      at: String(m.at),
      local,
    }
    original = false
    m.a = visual
      ? summary + '。可以转动模型检查细节，切换原稿和预览对比。确认后再写入「' + row.title + '」。'
      : '已圈出' +
        name +
        '。' +
        (part === 'custom' ? '导入模型保留原文件。' : '这个改法暂时无法在模型上预览。') +
        '可以先把它记到「' +
        row.title +
        '」里，作为待验证需求。'
    postTurn(m)
    return true
  }
  function reviewLocal(p) {
    const local = p.local
    return (
      '<div class="pvReview localReview"><b>' +
      I(p.style ? 'Box' : 'FileText', 15) +
      (p.style ? '局部修改预览' : '仅补充需求') +
      '</b><p>' +
      esc(local.summary) +
      '</p>' +
      button('apply', p.style ? '应用修改' : '写入需求', 'main') +
      button('cancel', '保留原稿', 'pvBtn') +
      '</div>'
    )
  }

  async function download() {
    const owner = S
    try {
      const f = doc().file ? (await modelStore(doc().file.key))?.file : await view?.exportFile()
      if (S !== owner || !active()) return
      if (!f) throw Error('模型还未就绪，请稍后再试')
      const link = document.createElement('a')
      link.href = URL.createObjectURL(f)
      link.download = f.name
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
      notify(doc().file ? '已导出上传的原文件' : '已导出 GLB 外观模型，尺寸仅供示意')
    } catch (e) {
      notify(e.message)
    }
  }
  async function upload(file) {
    if (!file || loading || generating() || pending()) return
    if (!/\.(glb|gltf|stl|obj|step|stp)$/i.test(file.name) || !file.size || file.size > 40 * 1024 * 1024)
      return notify('请选择 40 MB 以内的 GLB、glTF、OBJ、STL 或 STEP 文件')
    loading = true
    const owner = S,
      host = $('#pvDevice')
    $('#pvFile').value = ''
    $('#pvLabel').textContent = '正在解析模型…'
    try {
      const model = await boardMesh.read(file)
      const { meta } = model
      model.cleanup()
      if (owner !== S || !host.isConnected || pending()) return
      const key = 'prd-' + pid + '-' + Date.now()
      await modelStore(key, { file })
      if (owner !== S || !host.isConnected || pending()) return
      pop(
        '使用新的外观模型？',
        '<p>' +
          esc(file.name) +
          '</p>' +
          pairLine('格式', meta.format) +
          pairLine('网格数量', meta.count) +
          pairLine('包围盒', meta.size.join(' × ') + ' ' + meta.unit) +
          '<p>保留现有 PRD，用上传的文件替换外观预览。自定义模型可圈选并补充需求，不自动修改几何或映射旧标注。</p>' +
          button('acceptFile', '使用新模型', 'main') +
          btn('close', '取消', 'wide'),
      )
      acceptUpload = () =>
        commit(() => {
          doc().file = { key, name: file.name }
          space = 'overview'
          chosen = entry('shell') ? 'shell' : item().id
        }, '已替换预览模型')
    } catch (e) {
      if (host.isConnected) notify('导入失败，已保留原模型。' + e.message)
    } finally {
      loading = false
      if (host.isConnected) detail()
    }
  }
  function command(c) {
    if (c === 'pd-system' && !active() && isRobo()) {
      if (phaseReady()) {
        go('design')
        if (generating()) finish(true)
        navigate('system')
      }
      return true
    }
    if (!active()) return false
    if (c === 'design' && inSystem()) {
      navigate('book')
      return true
    }
    if (c === 'pd-fast') {
      view?.finish()
      return true
    }
    if (c === 'pd-basis') {
      pop(
        '构思交接单',
        ['a', 'summary', 'quiet', 'meaning', 'openQ']
          .map(by)
          .filter((n) => n && included(n))
          .map((n) => '<div class="pvSource"><b>' + esc(n.title) + '</b><p>' + esc(n.text) + '</p></div>')
          .join('') + btn('close', '关闭', 'wide'),
      )
      return true
    }
    if (build && c.startsWith('pd-')) {
      if (space !== 'book') return true
      view?.finish()
    }
    if (storyboard && getRole() === 1 && storyboard.command(c)) return true
    if (c === 'chatContext' && isModel() && region && getRole() === 1) return command('pd-retarget')
    if (c === 'chatContext' && getRole() === 1) {
      pop(
        '选择产品需求',
        doc()
          .rows.map((r) => button('pick:' + r.id, esc(r.title), 'wide'))
          .join(''),
      )
      return true
    }
    if (c === 'brief:2' && entry('verify')) c = 'pd-pick:verify'
    if (!c.startsWith('pd-')) return false
    const [key, id] = c.slice(3).split(':')
    if (key === 'skip') {
      if (generating()) finish(true)
      return true
    }
    if (generating()) {
      finish(true)
      if (space !== 'book') return true
    }
    if (isModel() && ['before', 'after'].includes(key)) {
      if (comparing() && pending().style) {
        original = key === 'before'
        view?.appearance(original ? {} : pending().style)
        for (const k of ['before', 'after']) $(cmd(k)).setAttribute('aria-pressed', String(key === k))
      }
      return true
    }
    if (isModel() && region && !pending() && key === 'retarget') {
      const options = doc().file
        ? ['custom']
        : Object.keys(targets).filter((k) => k !== 'custom' && entry(targets[k][1]))
      pop(
        '选择修改部位',
        options
          .map((k) => button('part:' + k, targets[k][0] + (k === region.target ? '　✓' : ''), 'wide'))
          .join(''),
      )
      return true
    }
    if (isModel() && key === 'part' && region && targets[id] && !pending()) {
      closePanel()
      select(entry(targets[id][1]) ? targets[id][1] : chosen, { ...region, target: id, pos: targets[id][0] })
      return true
    }
    if (isModel() && pending()?.local && ['clear', 'orbit', 'ask'].includes(key)) return true
    if (
      (pending() || agentRooms.design?.messages.some((m) => pendingTurns.has(m))) &&
      ![
        'apply',
        'cancel',
        'plus',
        'minus',
        'reset',
        'orbit',
        'refs',
        'ask',
        'clear',
        'mode',
        'task',
        'trial',
      ].includes(key)
    ) {
      notify('请先等设计师回复并确认修改')
      return true
    }
    if (extra(key, id)) return true
    const r = item()
    switch (key) {
      case 'pick':
        closePanel()
        select(id)
        break
      case 'circle':
      case 'orbit':
        if (key === 'circle' && !view) {
          notify('请等模型加载完成后再圈选')
          break
        }
        $('#pvDevice').style.pointerEvents = ''
        region = null
        lasso = key === 'circle' && !lasso
        $('#pvSelect path').removeAttribute('d')
        $('#pvPins').hidden = lasso || !usePins
        if (!lasso) view?.scale(0)
        update()
        break
      case 'clear':
        if (region) select(chosen)
        else sourceList()
        break
      case 'reset':
      case 'plus':
      case 'minus':
        if (region && !comparing()) select(chosen)
        if (key === 'reset') view?.reset()
        else view?.scale(key === 'plus' ? 0.15 : -0.15)
        break
      case 'add':
      case 'edit':
        edit(key === 'add')
        break
      case 'write':
      case 'insert': {
        const title = $('#pvName').value.trim(),
          text = $('#pvText').value.trim(),
          g = +$('#pvCategory').value
        if (!title || !text) {
          notify('请填写名称和内容')
          break
        }
        commit(
          () => {
            if (key === 'insert') {
              chosen = 'p' + Date.now()
              doc().rows.push({ id: chosen, refs: [], title, text, g, changed: true })
            } else Object.assign(r, { title, text, g, changed: true })
          },
          '已保存「' + title + '」',
        )
        break
      }
      case 'delete':
        if (doc().rows.length < 2) {
          notify('请至少保留一条产品定义')
          break
        }
        pop(
          '删除「' + esc(r.title) + '」？',
          '<p>移除这条需求和关联标注，保留原始构思及模型几何。</p>' +
            button('remove', '删除需求', 'main') +
            btn('close', '取消', 'wide'),
        )
        break
      case 'remove':
        commit(() => doc().rows.splice(doc().rows.indexOf(r), 1), '已移除需求')
        break
      case 'apply': {
        const p = pending()
        if (!p || isWorking()) break
        commit(
          () => {
            const row = entry(p.id)
            if (p.remove) doc().rows.splice(doc().rows.indexOf(row), 1)
            else {
              row.text = p.after
              row.changed = true
            }
            if (p.story) doc().story = p.story.next
            if (p.style) Object.assign(doc().style, p.style)
            if (p.sec) S.sec = p.sec
          },
          p.story ? '已更新任务提醒分镜' : '已更新「' + r.title + '」',
        )
        break
      }
      case 'cancel': {
        const local = pending()?.local
        delete doc().patch
        if (local) {
          region = null
          original = false
          $('#pvSelect path').removeAttribute('d')
          view?.appearance({})
        } else mountMesh()
        update()
        save()
        break
      }
      case 'hint':
        promptBox.value = $(cmd('hint:' + id)).dataset.value
        composer()
        targetChat()
        break
      case 'refs':
        sourceList()
        break
      case 'ask':
        targetChat()
        break
      case 'save':
        download()
        break
      case 'upload':
        $('#pvFile').click()
        break
      case 'acceptFile':
        acceptUpload?.()
        break
      case 'default':
        commit(() => {
          delete doc().file
          doc().form ??= 1
        }, '已还原内置外观模型')
        break
      case 'undo':
      case 'redo':
        undo(key === 'undo')
        break

      case 'task':
        select(entry('strip') ? 'strip' : item().id)
        break

      case 'replay':
        arrival = true
        beat = 0
        redraw()
        break
    }
    return true
  }
  document.addEventListener(
    'keydown',
    (e) => {
      if (!active() || D.open || e.isComposing) return
      if (e.key === 'Escape' && (region || lasso) && !pending()) {
        e.stopImmediatePropagation()
        select(chosen)
        return
      }
      if (e.target.closest('textarea,input')) return
      if ((pending() || generating()) && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.stopImmediatePropagation()
        e.preventDefault()
      }
    },
    true,
  )
  return { openDirect: key => {directSpace=key}, currentSpace: () => space, syncStage, inSystem, intro, active, prepare, page, mount, ask, sync, command, action }
})()
