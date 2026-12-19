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
  const defaults = () => ({ tint: '#84da58', baseTint: '#84da58', round: 0.29, light: '#f4ffff', gap: 1.02 })
  const intro = '显示器上的摄像头用眼神提醒你，桌面状态条告诉你哪件事完成了。'
  const config = [
    ['aim', 0, '产品定位', intro, 'summary a quiet'],
    [
      'use',
      0,
      '使用场景',
      '同时使用多个 AI 工具时，用户可以专心写作，任务完成后再回到相应的会话。',
      'origin switching miss',
    ],
    ['shell', 1, '机身与面板', '绿色横向机身搭配黑色前面板。正面的双眼与镜头共用一块完整的视觉区域。', 'a'],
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
        r.text = '屏幕状态' + source[0] + (source[1] ? '设备动作' + source[1] : '')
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
  const generating = () => active() && !doc()?.ready
  const icon = (cmd, name, title) => bt('pd-' + cmd, name, title, 'pvIcon', 16)
  const button = (cmd, text, cls = 'pvBtn') => btn('pd-' + cmd, text, cls)
  const cmd = (name) => '[data-c="pd-' + name + '"]'
  const pending = () => doc()?.patch
  const proposed = () => pending() && pending().id === chosen
  const physical = ['lens', 'eyes', 'shell', 'clip']
  function prepare() {
    if (!active()) return
    S.prd ??= create()
    if (who !== S) {
      who = S
      chosen = doc().patch?.id || 'aim'
      region = null
      lasso = false
      beat = 0
    }
    if (!entry(chosen)) chosen = doc().rows[0].id
  }
  function page() {
    return `<div class="pvRoot">
   <section class="pvIndex"><div class="pvCap">${I('FileText', 17)}产品需求 <small>PRD</small><span></span>${icon('add', 'Plus', '新增需求')}</div>
   <div class="pvTree"></div>
   <div class="pvEnd">${button('replay', I('RotateCcw', 15) + '重播生成过程', 'pvFlat')}${icon('undo', 'Undo2', '撤销修改')}${icon('redo', 'Redo2', '重做')}</div></section>
   <section class="pvSheet">
    <div class="pvTitle"><div><div class="pvLine">${I('Sparkles', 15)} 产品总览 <i></i><span id="pvState"></span></div>
    <h1>${esc(S.title)}</h1></div>
    <div class="pvFiles">${button('save', I('Download', 15) + '下载模型')}${button('upload', I('ArrowUp', 15) + '上传模型')}<input type="file" accept=".step,.stp,.glb,.gltf,.stl,.obj" id="pvFile" hidden></div></div>
    <div class="pvStage">
     <div class="pvShadow"></div><div id="pvDevice"></div>
     <div id="pvPins"></div>
     <svg id="pvSelect" aria-hidden="true"><path/></svg>
     <div id="pvLabel"></div>
     <div class="pvControls">${button('orbit', I('Hand', 16) + '旋转', 'pvTool')}${button('circle', I('Lasso', 17) + '圈选', 'pvTool')}<i></i>${icon('minus', 'Minus', '缩小')}${icon('plus', 'Plus', '放大')}${icon('reset', 'RotateCcw', '复位视图')}</div>
     <div id="pvHelper"></div>
    </div>
    <div class="pvDetails"><div class="pvNote"></div>
    <div class="pvSoftware"></div></div>
   </section>
   <div class="pvTransfer" hidden></div>
   <div class="pvHandoff" hidden role="status"></div></div>`
  }
  function tree() {
    const t = $('.pvTree'),
      top = t.scrollTop
    t.innerHTML = groups
      .map((title, i) => {
        const a = doc().rows.filter((r) => r.g === i)
        if (!a.length) return ''
        return (
          `<div class="pvGroup" data-group="${i}"><div>${I(glyph[i], 15)}${title}</div>` +
          a
            .map((r) =>
              button(
                'pick:' + r.id,
                '<span>' +
                  esc(r.title) +
                  '</span>' +
                  (r.changed ? '<em></em>' : r.id === 'open' ? '<small>待定</small>' : ''),
                'pvRow' + (r.id === chosen ? ' picked' : ''),
              ),
            )
            .join('') +
          '</div>'
        )
      })
      .join('')
    t.scrollTop = top
    $(cmd('undo')).disabled = !hist.length
    $(cmd('redo')).disabled = !future.length
    $('#pvState').textContent = 'v' + S.rev + ' · ' + (S.confirmed ? '已确认' : '设计草稿')
  }
  function detail() {
    const r = item(),
      p = proposed() && !isWorking() ? pending() : null
    $('.pvNote').innerHTML =
      `<div class="pvMeta">${I(glyph[r.g], 16)}<b>${esc(r.title)}</b><span></span>${icon('edit', 'PenLine', '编辑条目')}${icon('delete', 'Trash2', '删除条目')}</div>
   <div class="pvCopy">${p ? '<small>修改预览</small> ' : ''}${esc(p ? p.after : r.text)}</div>
   <div class="pvMeta">${button('ask', I('Sparkles', 14) + '让设计师改', 'pvFlat')}${r.refs.length ? button('refs', I('Link2', 13) + r.refs.length + ' 条依据', 'pvFlat') : ''}</div>`
    $('.pvSoftware').innerHTML =
      `<div class="pvMeta">${I('Monitor', 16)}<b>桌面联动</b><span></span>${button('trial', I('Play', 13) + '播放', 'pvFlat')}</div>
   <div class="pvStrip">${['整理参考', '导出图纸'].map((s, i) => button('task:' + i, '<i></i>' + s, 'pvTask')).join('')}</div>
   <div class="pvFoot">${button('mode', (doc().dual ? '两项连续完成' : '单项完成') + I('ChevronDown', 13), 'pvFlat')} <span id="pvStatus">示例预览</span></div>`
    if (!doc().dual) $('.pvTask:last-child').hidden = true
    if (!entry('strip')) $('.pvStrip').innerHTML = '<small>已移除状态条需求</small>'
    if (!entry('eyes') && !entry('strip')) $(cmd('trial')).disabled = true
    $('#pvLabel').innerHTML =
      esc(doc().file?.name || '外观模型') +
      (doc().file ? icon('default', 'RotateCcw', '还原内置外观模型') : '')
    const h = $('#pvHelper')
    h.innerHTML = lasso
      ? '画圈标记要修改的部分'
      : region
        ? button('retarget', '调整引用部位' + I('ChevronDown', 12), 'pvBtn')
        : ''
    $('#pvSelect').classList.toggle('drawing', lasso)
    for (const c of ['circle', 'orbit']) $(cmd(c)).classList.toggle('picked', lasso === (c === 'circle'))
    $$('.pvTag').forEach((b) => b.classList.toggle('picked', b.dataset.c === 'pd-pick:' + chosen))
  }
  function update() {
    if (!$('.pvRoot')) return
    stopTrial()
    tree()
    detail()
    updateAssistant(true)
  }
  function select(id, area = null) {
    if (
      !entry(id) ||
      generating() ||
      pending() ||
      agentRooms.design?.messages.some((m) => pendingTurns.has(m))
    )
      return
    chosen = id
    region = area
    lasso = false
    if (!area) {
      $('#pvSelect path').removeAttribute('d')
      $('#pvPins').hidden = false
    }
    $('#pvDevice').style.pointerEvents = area ? 'none' : ''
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
    host.hidden = !show || lasso
    const w = host.clientWidth,
      h = host.clientHeight
    const offsets = { lens: [0.845, 0.205], shell: [0.14, 0.255], eyes: [0.14, 0.58], clip: [0.85, 0.675] }
    for (const [k, [x, y]] of Object.entries(points)) {
      const tag = host.querySelector(cmd('pick:' + k))
      if (!tag) continue
      const [u, v] = offsets[k],
        px = x * w,
        py = y * h
      const len = Math.hypot((u - x) * w, (v - y) * h)
      tag.style.cssText = 'left:' + u * 100 + '%;top:' + v * 100 + '%'
      const line = tag.previousElementSibling
      line.style.cssText =
        'width:' +
        len +
        'px;left:' +
        px +
        'px;top:' +
        py +
        'px;transform:rotate(' +
        Math.atan2(v * h - py, u * w - px) +
        'rad)'
    }
  }
  async function mountMesh() {
    const host = $('#pvDevice'),
      id = ++workingPreview
    const pose = view?.pose()
    view?.close()
    view = null
    host.innerHTML = ''
    const model = doc().file,
      style = { ...doc().style, ...pending()?.style }
    let parsed
    $('#pvPins').innerHTML = model
      ? ''
      : physical
          .filter(entry)
          .map(
            (k) =>
              '<div class="pvWire"></div>' +
              button('pick:' + k, esc(entry(k).title), 'pvTag' + (chosen === k ? ' picked' : '')),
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
      view = window.designModel(host, style, parsed, buildPins, pose)
      if (!host.dataset.events) {
        host.dataset.events = 1
        host.addEventListener('pickpart', (e) => select(entry(e.detail) ? e.detail : item().id))
      }
    } catch (err) {
      if (host.isConnected && id === workingPreview) {
        $('#pvPins').innerHTML = ''
        host.textContent = parsed || !model ? '3D 预览需要 WebGL 2，仍可编辑左侧需求。' : err.message
      }
    }
  }
  function setupLasso() {
    const svg = $('#pvSelect'),
      path = $('#pvSelect path')
    let pts = []
    const draw = () => path.setAttribute('d', pts.length ? 'M' + pts.join(' L') + ' Z' : '')
    const point = (e) => {
      const b = svg.getBoundingClientRect()
      pts.push([cap(e.clientX - b.left, 0, b.width), cap(e.clientY - b.top, 0, b.height)])
      draw()
    }
    svg.onpointerdown = (e) => {
      pts = []
      svg.setPointerCapture(e.pointerId)
      point(e)
    }
    svg.onpointermove = (e) => {
      if (svg.hasPointerCapture(e.pointerId)) point(e)
    }
    svg.onpointercancel = () => {
      pts = []
      draw()
    }
    svg.onpointerup = (e) => {
      point(e)
      const b = svg.getBoundingClientRect(),
        xs = pts.map((p) => p[0]),
        ys = pts.map((p) => p[1])
      const x = Math.min(...xs),
        y = Math.min(...ys),
        w = Math.max(...xs) - x,
        h = Math.max(...ys) - y
      if (w < 10 || h < 10) {
        pts = []
        draw()
        return notify('请圈出稍大一点的区域')
      }
      const hits = {}
      if (view && !doc().file) {
        for (let a = 1; a <= 9; a++)
          for (let z = 1; z <= 9; z++) {
            const xx = x + (w * a) / 10,
              yy = y + (h * z) / 10
            if (!path.isPointInFill(new DOMPoint(xx, yy))) continue
            const k = view.hit(b.left + xx, b.top + yy)
            if (k && entry(k))
              hits[k] =
                (hits[k] || 0) +
                (k === 'eyes' ? 7 : k === 'lens' ? 2 : 1) / (1 + ((a - 5) ** 2 + (z - 5) ** 2) * 0.27)
          }
      }
      const k =
        Object.keys(hits).sort((a, c) => hits[c] - hits[a])[0] || (entry('shell') ? 'shell' : item().id)
      const pos =
        (x + w / 2 < b.width * 0.41 ? '左' : x + w / 2 > b.width * 0.59 ? '右' : '') +
        (y + h / 2 < b.height * 0.38 ? '上方' : y + h / 2 > b.height * 0.63 ? '下方' : '中部')
      const area = { pos, x: x / b.width, y: y / b.height, w: w / b.width, h: h / b.height }
      const canvas = $('#pvDevice canvas')
      if (canvas) {
        const thumb = document.createElement('canvas')
        thumb.width = 160
        thumb.height = 96
        const ctx = thumb.getContext('2d')
        const scale = Math.min(160 / w, 96 / h)
        ctx.drawImage(
          canvas,
          area.x * canvas.width,
          area.y * canvas.height,
          area.w * canvas.width,
          area.h * canvas.height,
          (160 - scale * w) / 2,
          (96 - scale * h) / 2,
          w * scale,
          h * scale,
        )
        area.pic = thumb.toDataURL('image/webp', 0.7)
      }
      select(k, area)
    }
  }
  const summary =
    '我把外观、设备反馈和桌面状态条放在一起了。你可以圈出模型上的一块，或选中左侧任意需求，告诉我想改什么。'
  function sync() {
    if (!active() || getRole() !== 1 || !doc()) return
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
    const name = (region ? '圈选 · ' + region.pos + ' · ' : '') + r.title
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
    const p = pending()
    let list = doc().file
      ? ['查看依据', '补充要求']
      : {
          aim: ['机身改成白色', '眼睛靠近一点'],
          shell: ['换成白色', '圆角大一点'],
          lens: ['查看依据', '补充要求'],
          clip: ['夹座改成黑色', '查看依据'],
          eyes: ['眼睛靠近一点', '眼睛换成蓝色'],
          queue: ['改成 1 秒', '查看依据'],
          strip: ['只显示任务名', '查看依据'],
        }[chosen] || ['查看依据', '补充要求']
    pre.innerHTML = init
      ? '<small>正在整理构思交接单</small>'
      : p && !isWorking()
        ? '<div class="pvReview"><b>' +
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
      if (p.style) mountMesh()
      detail()
    }
    composer()
  }
  function handoff() {
    if (!active()) return
    const root = $('.pvRoot'),
      live = generating(),
      progress = $('.pvHandoff')
    root.classList.toggle('building', live)
    progress.hidden = !live
    $('.pvSheet').inert = live
    $('.pvIndex').inert = live
    for (const g of $$('.pvGroup'))
      g.classList.toggle('pvOff', live && beat < Math.min(4, Number(g.dataset.group) + 1))
    $('.pvStage').classList.toggle('pvOff', live && beat < 2)
    $('.pvDetails').classList.toggle('pvOff', live && beat < 3)
    const transfer = $('.pvTransfer')
    transfer.hidden = !live || beat >= 2
    if (!transfer.hidden) {
      const notes = ['a', 'quiet', 'summary'].map(by).filter((n) => n && included(n))
      transfer.innerHTML =
        '<div class="pvTransferHead">' +
        portrait(0, 'small') +
        I('ArrowRight', 16) +
        portrait(1, 'small') +
        '</div><b>构思 v1' +
        (beat ? ' · 提取核心需求' : ' · 小栈移交给设计师') +
        '</b>' +
        notes.map((n) => '<div>' + I('StickyNote', 16) + '<span>' + esc(n.text) + '</span></div>').join('')
    }
    if (live) {
      progress.innerHTML =
        I('Sparkles', 15) +
        '<b>' +
        steps[beat] +
        '</b><small>' +
        (beat + 1) +
        ' / 5</small>' +
        button('skip', '跳过', 'pvFlat')
      stageTimer = setTimeout(() => {
        if (!root.isConnected) return
        if (beat < 4) {
          beat++
          handoff()
        } else finish()
      }, [1550, 1940, 2420, 2120, 1820][beat])
    }
    updateAssistant(true)
    if (live) $('#phases [data-c="design"]').classList.add('agentRunning')
  }
  function finish() {
    clearTimeout(stageTimer)
    doc().ready = true
    beat = 0
    const room = (agentRooms.design ||= emptyRoom())
    if (!room.messages.length && !room.freshChat)
      room.messages.push({
        prdIntro: true,
        speaker: 1,
        name: '设计师',
        at: Date.now(),
        q: '',
        a: summary,
        rev: S.rev,
      })
    handoff()
    save()
  }
  function mount() {
    if (!active()) return
    tree()
    detail()
    setupLasso()
    $('#pvFile').onchange = (e) => upload(e.target.files[0])
    mountMesh()
    handoff()
    return () => {
      clearTimeout(stageTimer)
      workingPreview++
      stopTrial()
      view?.close()
      view = null
      promptBox.disabled = false
      lasso = false
      region = null
    }
  }
  function action() {
    if (generating()) return ['', '正在生成总览…']
    if (active() && pending()) return ['', isWorking() ? '设计师正在调整…' : '请确认修改']
    if (active() && isWorking() && getRole() === 1) return ['', '设计师正在回复…']
    return null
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
    closePanel()
    mountMesh()
    update()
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
    if (generating() || pending()) {
      promptBox.value = q
      composer()
      notify(generating() ? '请先完成生成' : '请先处理当前修改预览')
      return true
    }
    if (inIteration() && !region && chosen === 'aim') return false
    let r = item()
    if (!region) {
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
      ctx: (region ? '圈选 · ' + region.pos + ' · ' : '') + r.title,
      ids: [r.id],
      rev: S.rev,
      at: Date.now(),
      workspaceEvent: true,
      area: region,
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
    if (after) {
      if (after === r.text) m.a = '当前条目已经是这个设置。'
      else {
        doc().patch = { id: r.id, before: r.text, after, remove, style, sec, at: String(m.at) }
        m.a ||= remove
          ? '请确认是否从产品定义中移除「' + r.title + '」。'
          : style
            ? '已在模型上预览「' + r.title + '」的调整。你可以应用修改，也可以保留原稿。'
            : '我整理了修改前后的差异，请确认是否写入「' + r.title + '」。'
      }
    }
    postTurn(m)
    return true
  }
  const trialTimers = []
  function stopTrial() {
    while (trialTimers.length) clearTimeout(trialTimers.pop())
    view?.feedback(true)
  }
  function trial() {
    stopTrial()
    const dual = doc().dual,
      n = S.sec * 1000,
      txt = $('#pvStatus')
    const later = (time, fn) => trialTimers.push(setTimeout(fn, time))
    const tasks = $$('.pvTask')
    for (const task of tasks) task.classList.remove('done')
    const show = (i, t) => {
      if (entry('eyes')) view?.feedback(i)
      txt.textContent = t
    }
    show(false, '执行中')
    later(640, () => {
      tasks[0]?.classList.add('done')
      show(true, '整理参考完成')
    })
    if (dual)
      later(1640, () => {
        tasks[1]?.classList.add('done')
        txt.textContent = '导出图纸完成'
      })
    later(640 + n, () => show(false, dual ? '等待下一次反馈' : '已完成'))
    if (dual) {
      const next = Math.max(1640, 640 + n + 380)
      later(next, () => show(true, '第二次反馈'))
      later(next + n, () => show(false, '两项均已完成'))
    }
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
      action = () =>
        commit(() => {
          doc().file = { key, name: file.name }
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
    if (!active()) return false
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
      finish()
      return true
    }
    if (generating()) return true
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
    const r = item()
    switch (key) {
      case 'retarget':
        pop(
          '这块区域对应哪项需求？',
          doc()
            .rows.map((r) => button('target:' + r.id, esc(r.title), 'wide'))
            .join(''),
        )
        break
      case 'target':
        closePanel()
        select(id, region)
        break
      case 'pick':
        closePanel()
        select(id)
        break
      case 'circle':
      case 'orbit':
        $('#pvDevice').style.pointerEvents = ''
        region = null
        lasso = key === 'circle' && !lasso
        $('#pvSelect path').removeAttribute('d')
        $('#pvPins').hidden = lasso
        update()
        break
      case 'clear':
        if (region) select(chosen)
        else sourceList()
        break
      case 'reset':
      case 'plus':
      case 'minus':
        if (region) select(chosen)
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
            if (p.style) Object.assign(doc().style, p.style)
            if (p.sec) S.sec = p.sec
          },
          '已更新「' + r.title + '」',
        )
        break
      }
      case 'cancel':
        delete doc().patch
        mountMesh()
        update()
        save()
        break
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
        action?.()
        break
      case 'default':
        commit(() => delete doc().file, '已还原内置外观模型')
        break
      case 'undo':
      case 'redo':
        undo(key === 'undo')
        break
      case 'mode':
        doc().dual = !doc().dual
        stopTrial()
        detail()
        save()
        break
      case 'task':
        select(entry('strip') ? 'strip' : item().id)
        break
      case 'trial':
        trial()
        break
      case 'replay':
        doc().ready = false
        beat = 0
        redraw()
        break
    }
    return true
  }
  document.addEventListener(
    'keydown',
    (e) => {
      if (!active() || D.open || e.target.closest('textarea,input')) return
      if (e.key === 'Escape' && (region || lasso)) {
        select(chosen)
        $('#pvPins').hidden = false
      }
      if ((pending() || generating()) && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.stopImmediatePropagation()
        e.preventDefault()
      }
    },
    true,
  )
  return { active, prepare, page, mount, ask, sync, command, action }
})()
