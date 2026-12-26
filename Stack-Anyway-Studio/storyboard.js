// One editable scenario. Shot time is normalized so duration edits never affect another pose.
const boardShots = [
    ['发起任务', '用户在 Codex 发起「整理设计参考」，RoboCam 进入工作状态。'],
    ['继续工作', '用户切回设计笔记，任务在后台运行，状态条留在屏幕上方。'],
    ['任务提醒', '整理完成。RoboCam 弯眼微笑，电脑只更新状态条。'],
    ['查看结果', '用户抬头看到提醒，点击任务状态条，回到原会话查看结果。'],
    ['恢复待机', '用户继续工作，RoboCam 恢复待机，等待下一项任务。'],
  ]
function mountStoryboard(host, api) {
  const shots = boardShots
  const num = (i) => String(i + 1).padStart(2, '0')
  const base = () => S.prd.story || shots.map(() => ({}))
  const patch = () => S.prd.patch?.story
  const busy = () => api.busy() || !!S.prd.patch
  let index = patch()?.from ?? api.shot ?? 0,
    u = 0,
    view = 0,
    playing = false,
    cutAt = -1,
    end = 4,
    lastTick,
    raf,
    selection = patch()?.selection,
    mode = false,
    drag,
    stroke,
    shown = null,
    original = false,
    anchor = index
  const current = () => (!original && shown ? shown.next : base())
  const length = (i) => current()[i].duration || 4
  const frameName = (a, b) =>
    a === b ? num(a) + ' ' + shots[a][0] : num(a) + ' – ' + num(b) + ' · ' + (b - a + 1) + ' 个分镜'
  const title = () => (selection ? selection.label : frameName(index, index))
  const cams = ['自动运镜', '第三人称', '第一人称', '产品特写']
  const control = (name, content, title, cls = '') =>
    '<button type="button" class="' +
    cls +
    '" data-sb="' +
    name +
    '" title="' +
    title +
    '" aria-label="' +
    title +
    '">' +
    content +
    '</button>'
  host.innerHTML = `<div class="sbWrap">
 <div class="sbHeader"><h2>AI 任务提醒</h2>
 <div class="sbCams">${cams.map((c, i) => control('cam' + i, (i ? '' : I('Sparkles', 14)) + c, c)).join('')}</div></div>
 <div class="sbStage">
 <svg class="sbInk" preserveAspectRatio="none" aria-hidden="true"><path/></svg>
 <div class="sbBadge"></div>
 <div class="sbCompare" hidden>${control('before', '原稿', '原稿')}${control('after', '修改预览', '修改预览')}</div>
 </div>
 <div class="sbCaption"><span></span><div><b></b><p></p></div></div>
 <div class="sbControls">
 ${control('play', '', '播放全部', 'sbPlay')}
 ${control('prev', I('ArrowLeft', 17), '上一镜')}
 ${control('replay', I('RotateCcw', 16), '重播当前分镜')}
 ${control('next', I('ArrowRight', 17), '下一镜')}
 <time></time>
 <input type="range" min="0" max="1000" aria-label="播放进度">
 ${control('lasso', I('Lasso', 16) + '圈选修改', '在画面上圈选对象', 'sbPick')}
 ${control('edit', I('Sparkles', 15) + '让设计师修改', '让设计师修改所选分镜', 'sbEdit')}
 </div>
 <div class="sbStrip" aria-label="故事板分镜">${shots.map(([name], i) => `<button data-shot="${i}" title="点击选中，拖动可连续选择"><canvas width="360" height="192"></canvas><span><em>${num(i)}</em>${name}<small></small></span></button>`).join('')}</div>
 <div class="sbTip">点击分镜查看，拖动可连续选择</div></div>`
  const el = (s) => host.querySelector(s),
    btnOf = (n) => el('[data-sb="' + n + '"]')
  const sceneHost = el('.sbStage'),
    ink = el('.sbInk'),
    range = el('input'),
    badge = el('.sbBadge')
  const cards = [...host.querySelectorAll('[data-shot]')]
  let saved = S.prd.story,
    scene
  try {
    scene = window.storyScene(sceneHost, api.style)
  } catch (e) {
    console.error(e)
    host.innerHTML = '<p class="sbFallback">无法打开三维预览，请启用浏览器硬件加速后重新加载。</p>'
    return null
  }
  const thumbnails = () => cards.forEach((b, i) => scene.still(i, current(), b.querySelector('canvas')))
  const sec = (t) =>
    String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(Math.floor(t % 60)).padStart(2, '0')
  const sum = (n) => shots.slice(0, n).reduce((s, _, i) => s + length(i), 0)
  const bounds = () => (selection ? [selection.from, selection.to] : [index, index])
  function paint() {
    const blending = scene.draw(index, u, view, current(), cutAt === index)
    const elapsed = sum(index) + u * length(index)
    range.value = (1000 * elapsed) / sum(5)
    range.style.setProperty('--fill', range.value / 10 + '%')
    el('time').textContent = sec(elapsed) + ' / ' + sec(sum(5))
    if (blending && !playing) queue()
  }
  function refresh() {
    const [a, b] = bounds(),
      config = current()[index]
    cards.forEach((card, i) => {
      card.classList.toggle('current', index === i)
      card.setAttribute('aria-pressed', i >= a && i <= b)
      card.classList.toggle('modified', !!shown?.changes.some((c) => c.i === i))
      card.querySelector('small').textContent = length(i) + 's'
    })
    cams.forEach((_, i) => btnOf('cam' + i).setAttribute('aria-pressed', view === i))
    btnOf('play').innerHTML =
      I(playing ? 'Pause' : 'Play', 15, true) +
      (playing
        ? '暂停'
        : selection
          ? '播放选段'
          : (index === 0 && u === 0) || (index === 4 && u === 1)
            ? '播放全部'
            : '继续播放')
    btnOf('play').title = btnOf('play').ariaLabel = btnOf('play').textContent
    btnOf('prev').disabled = index === 0
    btnOf('next').disabled = index === 4
    btnOf('lasso').setAttribute('aria-pressed', mode)
    btnOf('lasso').disabled = btnOf('edit').disabled = !!busy()
    el('.sbCompare').hidden = !shown
    btnOf('before').setAttribute('aria-pressed', original)
    btnOf('after').setAttribute('aria-pressed', !original)
    el('.sbCaption span').textContent = num(index) + ' / 05'
    el('.sbCaption b').textContent = shots[index][0]
    el('.sbCaption p').textContent = config.caption || shots[index][1]
    badge.hidden = !(mode || (selection && !playing && !shown))
    badge.innerHTML = mode
      ? '在画面上圈出要修改的对象 · Esc 取消'
      : selection
        ? esc(selection.label) + control('clear', I('X', 13), '移除选区')
        : ''
    sceneHost.classList.toggle('drawing', mode)
    ink.toggleAttribute(
      'hidden',
      !mode &&
        !(
          selection?.path &&
          selection.from === index &&
          view === selection.view &&
          u === selection.u &&
          !playing &&
          !shown
        ),
    )
    if (!mode && selection?.path) {
      ink.setAttribute('viewBox', selection.box)
      el('.sbInk path').setAttribute('d', selection.path)
    }
    paint()
  }
  function queue() {
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(tick)
  }
  function tick(t) {
    if (!playing) {
      paint()
      return
    }
    let dt = lastTick ? Math.min(0.3, (t - lastTick) / 1000) : 0
    lastTick = t
    u += dt / length(index)
    if (u >= 1) {
      if (index === end) {
        u = 1
        playing = false
      } else {
        u = ((u - 1) * length(index)) / length(index + 1)
        index++
      }
      refresh()
      if (!selection) sync()
    } else paint()
    if (playing) queue()
  }
  function stop() {
    playing = false
    lastTick = 0
    cancelAnimationFrame(raf)
  }
  function start(first, limit, phase = 0) {
    stop()
    mode = false
    playing = true
    index = first
    end = limit
    u = phase
    cutAt = phase === 0 ? first : -1
    refresh()
    sync()
    queue()
  }
  function toggle() {
    if (playing) {
      stop()
      refresh()
      return
    }
    const a = selection?.from ?? 0,
      b = selection?.to ?? 4
    if ((index === b && u === 1) || index < a || index > b || (selection && u === selection.u)) start(a, b)
    else start(index, b, u)
  }
  function clear() {
    if (busy()) return
    mode = false
    selection = null
    refresh()
    sync()
  }
  function seek(i, phase = 0.57) {
    stop()
    mode = false
    cutAt = -1
    index = i
    u = phase
    if (!busy()) selection = null
    refresh()
    sync()
  }
  function select(a, b = a, focus = false) {
    if (busy()) return
    stop()
    mode = false
    const from = Math.min(a, b),
      to = Math.max(a, b)
    index = b
    u = 0.57
    selection = { from, to, u, label: frameName(from, to) }
    refresh()
    if (focus) api.focus()
    sync()
  }
  range.oninput = () => {
    let t = (range.value * sum(5)) / 1000,
      i = 0
    while (i < 4 && t >= length(i)) t -= length(i++)
    seek(i, Math.min(1, t / length(i)))
  }
  const strip = el('.sbStrip')
  strip.onpointerdown = (e) => {
    const b = e.target.closest('[data-shot]')
    if (!b || e.button !== 0) return
    const at = +b.dataset.shot
    if (busy()) {
      seek(at)
      return
    }
    strip.setPointerCapture(e.pointerId)
    if (!e.shiftKey) anchor = at
    drag = at
    select(anchor, at)
  }
  strip.onpointermove = (e) => {
    if (drag == null) return
    const b = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-shot]')
    if (b && drag !== +b.dataset.shot) {
      drag = +b.dataset.shot
      select(anchor, drag)
    }
  }
  strip.onlostpointercapture = () => {
    drag = null
  }
  strip.onclick = (e) => {
    const b = e.target.closest('[data-shot]')
    if (b && e.detail === 0) busy() ? seek(+b.dataset.shot) : select(+b.dataset.shot)
  }
  function lasso() {
    if (busy()) return
    stop()
    mode = !mode
    selection = null
    el('.sbInk path').removeAttribute('d')
    refresh()
    sync()
  }
  const loc = (e) => {
    const r = ink.getBoundingClientRect()
    return [
      Math.round(Math.max(0, Math.min(r.width, e.clientX - r.left))),
      Math.round(Math.max(0, Math.min(r.height, e.clientY - r.top))),
    ]
  }
  ink.onpointerdown = (e) => {
    if (!mode || e.button !== 0) return
    ink.setPointerCapture(e.pointerId)
    ink.setAttribute('viewBox', '0 0 ' + ink.clientWidth + ' ' + ink.clientHeight)
    stroke = [loc(e)]
  }
  ink.onpointermove = (e) => {
    if (!stroke || !mode) return
    stroke.push(loc(e))
    el('.sbInk path').setAttribute('d', 'M' + stroke.join('L') + 'Z')
  }
  ink.onpointercancel = () => {
    stroke = null
    clear()
  }
  ink.onpointerup = (e) => {
    if (!stroke || !mode) return
    const points = stroke
    stroke = null
    const xs = points.map((p) => p[0]),
      ys = points.map((p) => p[1])
    const x = Math.min(...xs),
      y = Math.min(...ys),
      w = Math.max(...xs) - x,
      h = Math.max(...ys) - y
    const path = 'M' + points.join('L') + 'Z',
      shape = new Path2D(path)
    const sample = document.createElement('canvas'),
      cx = sample.getContext('2d'),
      counts = {}
    const W = ink.clientWidth,
      H = ink.clientHeight
    if (w > 9 && h > 9)
      for (let i = 0.5; i < 9; i++)
        for (let j = 0.5; j < 9; j++) {
          const px = x + (i * w) / 9,
            py = y + (j * h) / 9
          if (!cx.isPointInPath(shape, px, py)) continue
          const hit = scene.hit(px / W, py / H)
          if (hit) counts[hit] = (counts[hit] || 0) + 1
        }
    const object = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0]
    if (!object) {
      el('.sbInk path').removeAttribute('d')
      notify('请重新圈住人物、屏幕或 RoboCam')
      return
    }
    sample.width = 190
    sample.height = 118
    cx.fillStyle = '#393742'
    cx.fillRect(0, 0, 190, 118)
    const ratio = Math.min(180 / w, 108 / h)
    cx.translate(95, 59)
    cx.scale(ratio, ratio)
    cx.translate(-x - w / 2, -y - h / 2)
    cx.drawImage(scene.canvas, 0, 0, W, H)
    cx.strokeStyle = '#eb8ef9'
    cx.lineWidth = 2 / ratio
    cx.stroke(shape)
    mode = false
    selection = {
      from: index,
      to: index,
      u,
      label: num(index) + ' ' + shots[index][0] + ' · ' + object,
      object,
      pic: sample.toDataURL('image/jpeg', 0.78),
      path,
      view,
      box: ink.getAttribute('viewBox'),
    }
    refresh()
    api.focus()
    sync()
  }
  el('.sbWrap').addEventListener('click', (e) => {
    const action = e.target.closest('[data-sb]')?.dataset.sb
    if (!action) return
    if (action.startsWith('cam')) {
      view = +action.slice(-1)
      mode = false
      refresh()
      return
    }
    switch (action) {
      case 'play':
        toggle()
        break
      case 'replay':
        start(index, index)
        break
      case 'prev':
        busy() ? seek(index - 1) : select(index - 1)
        break
      case 'next':
        busy() ? seek(index + 1) : select(index + 1)
        break
      case 'lasso':
        lasso()
        break
      case 'clear':
        clear()
        break
      case 'edit':
        stop()
        if (!selection) selection = { from: index, to: index, label: frameName(index, index), u }
        refresh()
        api.focus()
        sync()
        break
      case 'before':
      case 'after':
        stop()
        original = action === 'before'
        thumbnails()
        refresh()
        break
    }
  })

  // Rule-based demo: every change is bounded to the cited shots and can be reviewed.
  function propose(q) {
    stop()
    mode = false
    if (!selection) selection = { from: index, to: index, label: frameName(index, index), u }
    const { from, to, label, pic } = selection
    const next = base().map((x) => ({ ...x })),
      changes = []
    const duration = q.match(/(\d+(?:\.\d+)?)\s*秒/)
    const palette = {
      蓝: '#58beff',
      黄: '#ffcf63',
      紫: '#db85ff',
      绿: '#66e5a9',
      粉: '#ff8dab',
      白: '#ffffff',
      橙: '#ff9655',
    }
    const color = Object.entries(palette).find(([k]) => q.toLowerCase().includes(k))
    const blink = /眨|闪烁/.test(q),
      quiet = /只更新状态|静默|不要表情|不.{0,2}(微笑|笑脸)|取消表情/.test(q)
    const editsFace = blink || quiet || /笑|眼睛|表情|眼神/.test(q) || color
    for (let i = from; i <= to; i++) {
      const shot = next[i],
        edits = []

      if (duration && +duration[1] >= 1 && +duration[1] <= 12) {
        const d = Number(duration[1])
        shot.duration = Math.max(
          1,
          Math.min(12, /延长|增加/.test(q) ? length(i) + d : /缩短|减少/.test(q) ? length(i) - d : d),
        )
        edits.push('分镜时长 ' + shot.duration + ' 秒')
      } else if (/慢|延长|长一|停留|久一/.test(q) || /快|缩短|短一/.test(q)) {
        shot.duration = Math.max(1, Math.min(12, length(i) + (/慢|延长|长一|停留|久一/.test(q) ? 2 : -1)))
        edits.push('分镜时长 ' + shot.duration + ' 秒')
      }
      if (editsFace && (i === 2 || from === to || from > 2 || to < 2)) {
        if (quiet) {
          shot.smile = false
          shot.blinks = 0
          edits.push('保持静默，不显示笑脸')
        } else {
          if (blink) {
            shot.blinks = /不眨|取消眨/.test(q)
              ? 0
              : /眨.{0,3}(三|3)(下|次)/.test(q)
                ? 3
                : /眨.{0,3}(两|二|2)(下|次)/.test(q)
                  ? 2
                  : 1
            edits.push(shot.blinks ? '眨眼 ' + shot.blinks + ' 次' : '取消眨眼')
          }
          if (/笑|开心/.test(q) || (blink && i === 2)) {
            shot.smile = true
            edits.push('显示笑脸')
          }
          if (color) {
            shot.color = color[1]
            edits.push('眼睛改为' + color[0] + '色')
          }
        }
      }
      if (/抬头|看向|转头|扭头|另一块|移开视线/.test(q)) {
        if (/摄像头|镜头|抬头|RoboCam/i.test(q)) {
          shot.turn = 0
          shot.lookUp = true
          edits.push('人物抬头看向 RoboCam')
        } else {
          shot.turn = /左/.test(q) ? 0.88 : -0.88
          shot.lookUp = false
          edits.push('人物转头看向' + (shot.turn > 0 ? '左侧' : '右侧'))
        }
      }
      if (/停止打字|继续打字|暂停打字/.test(q) && [0, 1, 4].includes(i)) {
        shot.type = /继续/.test(q) ? 1 : 0
        edits.push(shot.type ? '继续打字' : '暂停打字')
      }
      if (/隐藏状态条|不显示状态条|关闭状态条|显示状态条|保留状态条/.test(q)) {
        shot.strip = !/隐藏|不显示|关闭/.test(q)
        edits.push(shot.strip ? '显示状态条' : '隐藏状态条')
      }
      if (edits.length) {
        const note = edits.join('，')
        shot.caption =
          shots[i][1].split(/[，。]/)[0] +
          ' · ' +
          [
            shot.blinks ? '眨眼 ' + shot.blinks + ' 次' : '',
            shot.smile === true ? '显示笑脸' : shot.smile === false ? '不显示笑脸' : '',
            shot.color ? Object.entries(palette).find(([, c]) => c === shot.color)?.[0] + '色眼睛' : '',
            shot.lookUp ? '抬头看向 RoboCam' : shot.turn ? (shot.turn > 0 ? '向左看' : '向右看') : '',
            shot.type === 0 ? '暂停打字' : '',
            shot.strip === false ? '隐藏状态条' : '',
            shot.duration ? shot.duration + ' 秒' : '',
          ]
            .filter(Boolean)
            .join('，') +
          '。'
        changes.push({ i, note })
      }
    }
    const m = {
      q,
      ctx: '分镜 · ' + label,
      ids: ['scenario'],
      at: Date.now(),
      rev: S.rev,
      workspaceEvent: true,
      area: pic ? { pic } : null,
    }
    if (changes.length) {
      const row = api.entry('scenario') || api.entry('eyes') || S.prd.rows[0]
      const summary = changes.map((c) => num(c.i) + ' ' + c.note).join('；')
      const after =
        row.text.split('\n分镜修改 · ')[0] +
        '\n分镜修改 · ' +
        next
          .map((s, i) => (s.caption ? num(i) + ' ' + s.caption : ''))
          .filter(Boolean)
          .join('；')
      S.prd.patch = {
        id: row.id,
        before: row.text,
        after,
        story: { next, changes, summary, from, to, selection },
        at: String(m.at),
      }
      m.a = '这次调整了 ' + summary + '。可以重播选段，对比原稿。确认后会同步到「' + row.title + '」。'
    } else if (/不.{0,3}弹窗|不要.{0,4}弹出/.test(q))
      m.a = '当前方案已经保留前台窗口。任务完成时只更新状态条和表情，点选状态条才会回到原会话。'
    else m.a = '这条要求暂时无法在离线演示中模拟。可以试试「眨两下眼再微笑」「人物看向右侧」或「改成 6 秒」。'
    postTurn(m)
    refresh()
    return true
  }
  function sync() {
    if (!host.isConnected || getRole() !== 0) return
    const proposal = patch()
    if (!proposal && (shown || saved !== S.prd.story)) {
      stop()
      if (shown) {
        index = shown.changes[0].i
        u = 0.68
      }
      saved = S.prd.story
      shown = null
      original = false
      selection = null
      thumbnails()
      refresh()
    }
    if (proposal && !api.busy() && shown !== proposal) {
      shown = proposal
      original = false
      selection = proposal.selection
      if (
        shown.changes.some((c) => /人物|打字/.test(c.note)) &&
        (view > 1 || (view === 0 && shown.from <= 2 && shown.to >= 2))
      )
        view = 1
      thumbnails()
      if (reducedMotion.matches) seek(shown.changes[0].i, 0.66)
      else start(shown.from, shown.to)
    }
    const p = promptBox
    p.disabled = !!proposal
    p.placeholder = shown
      ? '请先应用修改或保留原稿'
      : busy()
        ? '设计师正在调整分镜…'
        : '想怎么改「' + title() + '」？'
    $('#ask').innerHTML = I('PanelsTopLeft', 15) + '<span>故事板</span>' + I('ChevronDown', 13)
    $('#ask').title = '选择分镜'
    $('#bar .refs').innerHTML = api.button(
      'sbClear',
      (selection?.pic ? '<img class="pvThumb" src="' + selection.pic + '">' : I('Link2', 14)) +
        esc(title()) +
        (selection ? I('X', 12) : ''),
      'pvRef',
    )
    $('#bar .pvRef').disabled = !!busy()
    const suggestions =
      selection?.object === '人物'
        ? ['转头看向左侧', '看向右侧', '延长 2 秒']
        : selection?.object === '电脑屏幕'
          ? ['隐藏状态条', '显示状态条', '改成 6 秒']
          : index === 2 ||
              selection?.object === 'RoboCam' ||
              (selection && selection.from < 2 && selection.to >= 2)
            ? ['眨两下再微笑', '眼睛改成蓝色', '改成 6 秒']
            : ['改成 6 秒', '人物看向右侧', '眨两下再微笑']
    $('#prompts').innerHTML = shown
      ? '<div class="pvReview localReview"><b>' +
        esc(title()) +
        ' · 修改预览</b><p>' +
        esc(shown.summary) +
        '</p>' +
        api.button('apply', '应用修改', 'main') +
        api.button('cancel', '保留原稿', 'pvBtn') +
        '</div>'
      : api.busy()
        ? '<small>设计师正在查看分镜…</small>'
        : suggestions.map((t, i) => api.button('hint:' + i, t, 'ideaChip')).join('')
    for (const b of $('#prompts').querySelectorAll('[data-c^="pd-hint"]')) b.dataset.value = b.textContent
    btnOf('lasso').disabled = btnOf('edit').disabled = !!busy()
    composer()
  }
  function command(c) {
    if (c === 'pd-sbClear' && selection) {
      clear()
      return true
    }
    if (c === 'chatContext' || c === 'pd-sbClear') {
      if (!busy())
        pop('选择分镜', shots.map((s, i) => api.button('sbShot:' + i, frameName(i, i), 'wide')).join(''))
      return true
    }
    if (c.startsWith('pd-sbShot:')) {
      closePanel()
      const i = +c.split(':')[1]
      select(i, i, true)
      return true
    }
    return false
  }
  function pauseForDraft() {
    if (getRole() === 0 && playing && !busy()) {
      stop()
      refresh()
      sync()
    }
  }
  function keys(e) {
    if (D.open || e.target.closest('textarea,input,[contenteditable]') || e.isComposing) return
    if (e.key === 'Escape' && (mode || selection) && !busy()) {
      clear()
      e.stopImmediatePropagation()
    }
    if (e.code === 'Space' && !e.target.closest('button')) {
      e.preventDefault()
      e.stopImmediatePropagation()
      if (!e.repeat) toggle()
    }
  }
  const observer = new ResizeObserver(paint)
  observer.observe(sceneHost)
  promptBox.addEventListener('input', pauseForDraft)
  document.addEventListener('keydown', keys, true)
  thumbnails()
  refresh()
  return {
    sync,
    propose,
    command,
    close() {
      stop()
      promptBox.removeEventListener('input', pauseForDraft)
      observer.disconnect()
      document.removeEventListener('keydown', keys, true)
      scene.close()
    },
  }
}
