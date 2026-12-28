// Canvas coordinates are independent of the sidebar and browser zoom.
let autoFit = true,
  selectedLink = -1,
  shapeKind = 'rect',
  sketchColor = '#f2f2ef',
  inlineEdit = null,
  previewWire = null,
  objectClipboard = null
const hues = ['#ffdf75', '#96cbff', '#b8edba', '#ff9f89', '#d3b7ff', '#ffbbd8', '#f1f1ec', '#2c2e32']
const factor = (n) => n?.size || 1
const paint = (n) => n.color || { memo: hues[1], sticky: hues[0], shape: hues[4] }[n.type] || hues[6]
const titleType = (n) =>
  ({
    shot: '分镜',
    memo: '需求笔记',
    sticky: '便签',
    textnode: '文字',
    shape: '图形',
    stroke: '画笔',
    picture: '图片',
    model: '3D 模型',
    light: '时序预览',
  })[n.type]
const ext = (n) => ({ w: n.w * factor(n), h: (el(n.id)?.offsetHeight || n.h || 1) * factor(n) })
function bounds(nodes) {
  const left = Math.min(...nodes.map((n) => n.x)),
    top = Math.min(
      ...nodes.map(
        (n) => n.y - ((n.type === 'memo' || n.type === 'sticky') && !n.simple ? 25 * factor(n) : 0),
      ),
    )
  return {
    x: left,
    y: top,
    w: Math.max(...nodes.map((n) => n.x + ext(n).w)) - left,
    h: Math.max(...nodes.map((n) => n.y + ext(n).h)) - top,
  }
}
const handles = (n) =>
  ['a', 'b', 'c', 'd']
    .map(
      (c, i) => `<i class="corner ${c}" data-corner="${i}"></i><i class="port p${i}" data-port="${i}"></i>`,
    )
    .join('')
function drawNode(n) {
  const design = designBoard.draw(n)
  if (design) return design
  if (n.guide) {const guided=guide.draw(n); if (guided) return guided}
  const edit = bt('edit:' + n.id, 'MoreHorizontal', '编辑素材', 'icon', 18)
  const txt = `<p data-field="text">${esc(n.text || '')}</p>`
  switch (n.type) {
    case 'light':
      return screen()
    case 'memo':
      return `<div class="row"><div class="label">${I('FileText', 17)}需求笔记</div>${edit}</div><h2 data-field="title">${esc(n.title)}</h2>${txt}<div class="meta">触发 <span><b>${isRobo()?'任务完成':'单击'}</b></span> 持续 <b>${S.sec} 秒</b></div>`
    case 'sticky':
      return n.simple ? txt : `<div class="row"><b data-field="title">${esc(n.title)}</b>${edit}</div>${txt}`
    case 'model':
      return modelCard(n)
    case 'picture':
      return `<img alt="参考素材" draggable="false" src="${n.src==="robocam:scene"?roboScene:esc(n.src)}" ${n.src==="robocam:scene"?'width="710" height="474" class="rcScene"':""}><div class="row"><span data-field="title">${esc(n.title)}</span>${edit}</div>`
    case 'textnode':
      return txt
    case 'shape':
      return `<div style="min-height:${n.h}px" class="shapeContent">${txt}</div>`
    case 'stroke':
      return `<svg width="${n.w}" height="${n.h}" viewBox="0 0 ${n.w} ${n.h}"><polyline points="${n.points}" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`
  }
}
function wire() {
  const svg = $('#edges')
  const edgePath = (a, b) => {
    const dx = b.x - a.x,
      dy = b.y - a.y
    const x = a.dir % 2,
      y = b.dir % 2
    let h = cap(Math.max(Math.abs(dx), Math.abs(dy)) * 0.45, 16, 155)
    const control = (p) =>
      [p.x + (p.dir === 1 ? h : p.dir === 3 ? -h : 0), p.y + (p.dir === 0 ? -h : p.dir === 2 ? h : 0)].join(
        ' ',
      )
    return `M${a.x} ${a.y} C${control(a)},${control(b)},${b.x} ${b.y}`
  }
  const port = (n, dir, k = 0.5) => {
    const { w, h } = ext(n)
    return { x: n.x + w * [k, 1, k, 0][dir], y: n.y + h * [0, k, 1, k][dir], dir }
  }
  const headings = (n, m) => {
    const a = ext(n),
      b = ext(m),
      dx = m.x + b.w / 2 - n.x - a.w / 2,
      dy = m.y + b.h / 2 - n.y - a.h / 2
    return Math.abs(dx) / (a.w + b.w) > Math.abs(dy) / (a.h + b.h) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0
  }
  let html = S.links
    .map(([i, j, s, e], k) => {
      const n = by(i),
        m = by(j)
      if (!n || !m) return ''
      const first = s ?? headings(n, m),
        last = e ?? (first + 2) % 4,
        col = relationColor(k)
      const anchor = (item, other, side) =>
        item.type==='shot' && side%2 ? {...port(item,side),y:item.y+68*factor(item)} : port(
          item,
          side,
          item.type !== 'light'
            ? 0.5
            : side % 2
              ? other.type === 'sticky'
                ? 0.69
                : 0.38
              : other.type === 'sticky'
                ? 0.74
                : isRobo() && item.id === 'c' ? 0.80 : 0.26,
        )
      const a = anchor(n, m, first),
        b = anchor(m, n, last)
      let path = edgePath(a, b)
      return relationPaths(k, path, a, b, col)
    })
    .join('')
  if (previewWire) {
    const { from, dir, x, y } = previewWire
    const a = port(by(from), dir)
    html += `<path d="${edgePath(a, { x, y, dir: (dir + 2) % 4 })}" fill="none" stroke="var(--accent)" stroke-width="2.2"/><circle cx="${x}" cy="${y}" r="5" fill="var(--accent)"/>`
  }
  if (g?.kind === 'ink')
    html += `<polyline points="${g.pts.join(' ')}" stroke="${sketchColor}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
  svg.innerHTML = html
  svg.style.zIndex = '4'
  drawCaptions()
  layoutIdeas()
}
function hideMenus() {
  $('#colorMenu').hidden = $('#shapeMenu').hidden = true
  closeIdeas()
}
function updateMenu() {
  const menu = $('#objectMenu'),
    picked = sel.map(by).filter(Boolean),
    n = picked[0]
  menu.hidden = true
  if (stage !== 'canvas' || inlineEdit || g?.moved || mode !== 'select') return
  if (!n && selectedLink < 0) return
  let centerX,
    top,
    bottom,
    items = ''
  if (n) {
    if (!el(n.id)) return
    const b = bounds(picked)
    centerX = ox + (b.x + b.w / 2) * z
    top = oy + b.y * z
    bottom = top + b.h * z
    if (picked.length === 1 && !['shot', 'light', 'picture', 'model'].includes(n.type)) {
      items += btn('colorMenu', `<i style="background:${paint(n)}"></i>` + I('ChevronDown', 12), 'swatch')
    }
    if (picked.length === 1 && n.type === 'model') items += bt('viewModel:' + n.id, 'Box', '查看 3D 模型')
    else if (picked.length === 1 && n.type !== 'stroke')
      items += bt(
        'editHere',
        n.type === 'light' ? 'SlidersHorizontal' : 'PenLine',
        n.type === 'light' ? '编辑时长' : '编辑内容',
      )
    if (picked.length===1 && !n.guide && ((n.simple && n.type==='sticky') || n.type==='textnode')) {
      if (n.form==='titledNote' || n.form?.includes('copyBlock'))
        items += btn('titleEdit', '改标题', 'noteTitleAction')
      else items += btn('titleAdd','加标题','noteTitleAction')
    }
    if (picked.length > 1) items += bt('group', 'Group', n.group ? '取消编组' : '编组')
    if (isRobo() && picked.length === 1 && (n.text || n.ask) && n.type !== 'stroke' && !n.heading)
      items += btn('bringNote', I('Bench', 15) + '带到工作台', 'noteTitleAction bringNote')
    items += ideaButtons(picked)
    items +=
      bt('talk', 'Sparkles', '引用到对话') +
      bt('duplicate', 'CopyPlus', '复制 (Ctrl+D)') +
      bt('deleteNode', 'Trash2', '删除')
  } else {
    const e = $('[data-edge="' + selectedLink + '"]')
    if (!e) return
    const r = e.getBoundingClientRect()
    centerX = r.left + r.width * 0.5
    top = bottom = r.top + r.height * 0.5 - B.offsetTop
    items = relationTools(selectedLink)
  }
  if (((centerX < 0 || centerX > B.clientWidth) && !picked.length) || bottom < 0 || top > B.clientHeight)
    return
  // How much of the neighbouring items a menu at this height would hide.
  const covered = y => S.nodes.reduce((sum, m) => {
    const x = ox + m.x * z, t = oy + m.y * z
    if (picked.includes(m) || t > y + menu.offsetHeight || x > left + menu.offsetWidth) return sum
    const { w, h } = ext(m)
    return sum + Math.max(0, Math.min(x + w * z, left + menu.offsetWidth) - Math.max(x, left)) * Math.max(0, Math.min(t + h * z, y + menu.offsetHeight) - Math.max(t, y))
  }, 0)
  menu.hidden = false
  menu.innerHTML = items
  const left = cap(centerX - menu.offsetWidth / 2, 6, B.clientWidth - menu.offsetWidth - 6)
  // On a wide screen the top of the canvas belongs to the page controls.
  const floor = innerWidth > 900 ? 78 :
    left < 242 || ($('.zoom').offsetTop < 50 && left + menu.offsetWidth > $('.zoom').offsetLeft) ? 62 : 8
  const dockTop = $('.canvasDock').offsetTop
  let y = top - (n ? 91 : 59)
  if (n) {
    // Above, below, or close above when no label sits there. The first that hides least wins.
    const spots = [y, bottom + 13]
    if (picked.length === 1 && !$(`#flags [data-flag="${n.id}"]`)) spots.push(top - 52)
    const free = spots.filter(s => s >= floor && s + 46 < dockTop)
    const cost = free.map(covered)
    if (free.length) y = free[cost.indexOf(Math.min(...cost))]
  } else if (y < floor && bottom + 62 < dockTop) y = bottom + 16
  menu.style.left = left + 'px'
  menu.style.top = cap(y, floor, dockTop - 52) + 'px'
}
function showColors() {
  const menu = $('#colorMenu'),
    box = $('#objectMenu')
  if (!menu.hidden) {
    menu.hidden = true
    return
  }
  menu.innerHTML = hues.map((h, i) => btn('paint:' + i, `<i style="background:${h}"></i>`, 'swatch')).join('')
  menu.hidden = false
  menu.style.left = cap(box.offsetLeft, 5, B.clientWidth - menu.offsetWidth - 5) + 'px'
  menu.style.top =
    (box.offsetTop + 98 < $('.canvasDock').offsetTop ? box.offsetTop + 48 : box.offsetTop - 50) + 'px'
}
// A note becomes a request in the workbench. Whatever is applied for it keeps the
// note as its source, so the delivery page can lead back here.
function bringNote(n) {
  const q = n.ask || [n.title, n.text].filter((s, i, all) => s && all.indexOf(s) === i).join('：').replace(/\s*\n\s*/g, inEnglish ? ' ' : '').slice(0, atMost(160))
  const from = { id: n.id, text: (n.text || n.title).replace(/\s*\n\s*/g, '') }
  sel = []
  go('engine')
  rcLab.show('home')
  rcLab.bring(q, from)
}
function showNote(id) {
  const n = by(id)
  if (!n) return notify('这张便签已经从白板删掉了')
  go('canvas')
  requestAnimationFrame(() => {
    sel = [id]
    refresh()
    guide.frame([id])
  })
}
// Every applied change remembers the sentence that asked for it.
function credit(from) {
  S.trail = [...(S.trail || []), { what: S.reason, from: from || rcLab.from(), at: Date.now() }].slice(-12)
}
function boardAction(c, id) {
  if (ideaAction(c, id)) return true
  switch (c) {
    case 'shapes': {
      const a = $('#shapeMenu'),
        icon = $('[data-c=shapes]').getBoundingClientRect()
      if (!a.hidden) {
        a.hidden = true
        break
      }
      hideMenus()
      a.innerHTML = [
        ['rect', 'BoxShape', '矩形 (R)'],
        ['round', 'RoundShape', '圆形 (O)'],
        ['diamond', 'Rhombus', '菱形'],
      ]
        .map(([v, k, t]) => bt('form:' + v, k, t))
        .join('')
      a.hidden = false
      a.style.left =
        cap(icon.left + (icon.width - a.offsetWidth) / 2, 8, B.clientWidth - a.offsetWidth - 8) + 'px'
      a.style.top = $('.canvasDock').offsetTop - a.offsetHeight - 9 + 'px'
      break
    }
    case 'form':
      shapeKind = id
      tool('shape')
      break
    case 'ink':
      tool('ink')
      break
    case 'original':
      zoom(1 / z)
      break
    case 'colorMenu':
      showColors()
      break
    case 'paint':
      remember()
      sel
        .map(by)
        .filter(Boolean)
        .forEach((n) => (n.color = hues[id]))
      hideMenus()
      render()
      save()
      break
    case 'group': {
      remember()
      const val = by(sel[0]).group ? null : 'group' + uid++
      sel.map(by).forEach((n) => (n.group = val))
      save()
      refresh()
      notify(val ? '已编组' : '已取消编组')
      break
    }
    case 'deleteNode':
      remove(sel)
      break
    case 'deleteEdge':
      deleteEdge()
      break
    case 'titleEdit':
      editHere(sel[0],'title')
      break
    case 'titleAdd': {
      const n=by(sel[0])
      if (!n) break
      remember()
      n.form=n.type==='sticky'?'titledNote':'copyBlock'
      n.title='标题'
      render()
      save()
      editHere(n.id,'title')
      break
    }
    case 'editHere':
      editHere(sel[0])
      break
    case 'bringNote':
      bringNote(by(sel[0]))
      break
    case 'talk':
      openAI()
      promptBox.focus()
      break
    case 'duplicate':
      duplicate(sel)
      break
    case 'selectAll':
      selectedLink = -1
      sel = S.nodes.map((n) => n.id)
      refresh()
      break
    case 'copyNodes':
      objectClipboard = clipped(sel)
      break
    case 'pasteNodes':
      duplicate([], objectClipboard)
      objectClipboard = clipped(sel)
      break
    default:
      return false
  }
  return true
}
function deleteEdge() {
  if (!S.links[selectedLink]) return
  remember()
  hideMenus()
  S.links.splice(selectedLink, 1)
  selectedLink = -1
  wire()
  refresh()
  save()
}
function editHere(id, field = 'text', isNew = false) {
  const n = by(id)
  if (!n) return
  if (n.type === 'light') return parameter('sec')
  if (n.type === 'model') return openModel(n.id)
  if (n.type === 'picture') field = 'title'
  const t = el(id).querySelector('[data-field="' + field + '"]')
  if (!t || inlineEdit) return
  inlineEdit = { id, field }
  sel = [id]
  refresh()
  B.classList.add('typing')
  t.contentEditable = 'plaintext-only'
  t.spellcheck = false
  t.focus({ preventScroll: true })
  const range = document.createRange()
  range.selectNodeContents(t)
  getSelection().removeAllRanges()
  getSelection().addRange(range)
  let done = false
  function finish(cancel) {
    if (done) return
    done = true
    let v = t.innerText.trim().slice(0, field === 'title' ? 48 : 1500)
    t.contentEditable = 'false'
    inlineEdit = null
    B.classList.remove('typing')
    if (isNew && (cancel || !v) && n.type !== 'shape') {
      S.nodes = S.nodes.filter((a) => a.id !== id)
      hist.pop()
      sel = []
      render()
      save()
      return
    }
    let revised = false
    if (!cancel && v !== n[field] && (v || n.type === 'shape')) {
      if (!isNew) remember()
      revised = !isNew && (affectsDesign(id) || n.type === 'memo')
      if (revised || (isNew && affectsDesign(id))) invalidate()
      n[field] = v
      designBoard.changed(n)
      if ((n.simple && !n.journey && n.form!=='titledNote' && !n.guide) || n.type === 'shape' || (n.type === 'textnode' && !n.form?.includes('copyBlock')))
        n.title = v.split('\n')[0].slice(0, atMost(28)) || titleType(n)
    }
    t.textContent = n[field] || ''
    wire()
    refresh()
    save()
    if (revised) reportEdit('已修改设计引用「'+n.title+'」')
  }
  t.onkeydown = (e) => {
    e.stopPropagation()
    if (e.isComposing) return
    if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey)) {
      e.preventDefault()
      finish(e.key === 'Escape')
      t.blur()
    }
  }
  t.onblur = () => finish(false)
  t.oninput = () => {
    wire()
    if (isNew && !hasIdea()) updateAdvanceButtons(!t.innerText.trim())
  }
}
function placeItem(type, p, file, size) {
  remember()
  const n = { id: 'm' + uid++, type, x: p.x, y: p.y, w: 208, title: titleType({ type }), text: '' }
  if (type === 'sticky') {
    n.simple = true
    n.color = hues[0]
  }
  if (type === 'textnode') n.w = 270
  if (type === 'shape') {
    n.form = shapeKind
    Object.assign(n, size || { w: shapeKind === 'round' ? 158 : 215, h: 158 })
  }
  if (file) {
    n.src = file.src
    n.title = file.name
    n.w = 300
  }
  if (!size) {
    n.x -= n.w / 2
    n.y -= type === 'textnode' ? 18 : type === 'shape' ? n.h / 2 : 90
  }
  S.nodes.push(n)
  autoFit = false
  sel = [n.id]
  mode = 'select'
  selectedLink = -1
  render()
  if (!file && type !== 'shape') editHere(n.id, 'text', true)
  else save()
}
function clipped(ids) {
  return clone({
    nodes: ids.map(by).filter(Boolean),
    links: S.links.filter(([a, b]) => ids.includes(a) && ids.includes(b)),
  })
}
function duplicate(ids, source = clipped(ids)) {
  if (!source.nodes.length) return
  remember()
  const map = {},
    groups = {}
  sel = []
  for (const n of clone(source.nodes)) {
    const id = 'm' + uid++
    map[n.id] = id
    n.id = id
    delete n.prdId
    n.x += 33 / z
    n.y += 33 / z
    if (n.group) n.group = groups[n.group] ||= (uid++).toString()
    sel.push(id)
    S.nodes.push(n)
  }
  source.links.forEach(([a, b, ...r]) => S.links.push([map[a], map[b], ...r]))
  render()
  save()
}
function boardKey(e) {
  if (stage !== 'canvas') return false
  const k = e.key.toLowerCase()
  if (e.ctrlKey || e.metaKey) {
    if (k === 'a') {
      e.preventDefault()
      boardAction('selectAll')
      return true
    }
    if (k === '0') {
      e.preventDefault()
      fit()
      return true
    }
    if (k === 'c' && sel.length) {
      boardAction('copyNodes')
      e.preventDefault()
      return true
    }
    if (k === 'v' && objectClipboard) {
      e.preventDefault()
      boardAction('pasteNodes')
      return true
    }
    if (k === 'd' && sel.length) {
      e.preventDefault()
      duplicate(sel)
      return true
    }
    if (k === 'g' && sel.length > 1) {
      e.preventDefault()
      boardAction('group')
      return true
    }
    return false
  }
  if (['delete', 'backspace'].includes(k) && selectedLink >= 0) {
    e.preventDefault()
    deleteEdge()
    return true
  }
  if (e.target.closest('.rail')) return false
  if (S.boardEdition && ['pageup','pagedown','home'].includes(k)) {
    e.preventDefault()
    if(k==='home')designBoard.restore(true)
    else if(S.wide)designBoard.step(k==='pageup'?-1:1)
    else {
      autoFit=false
      oy+=(k==='pageup'?1:-1)*(B.clientHeight-176)*.9
      layout()
    }
    return true
  }
  if (k === 'a') {
    e.preventDefault()
    tool('lasso')
    return true
  }
  if (k === 'p' || k === 'r' || k === 'o') {
    e.preventDefault()
    if (k === 'p') tool('ink')
    else boardAction('form', k === 'r' ? 'rect' : 'round')
    return true
  }
  if (k === 'escape') return false
  if (sel.length && k.startsWith('arrow')) {
    e.preventDefault()
    if (!e.repeat) remember()
    let d = e.shiftKey ? 10 : 1
    sel.map(by).forEach((a) => {
      a.x += (k === 'arrowleft' ? -1 : k === 'arrowright' ? 1 : 0) * d
      a.y += (k === 'arrowup' ? -1 : k === 'arrowdown' ? 1 : 0) * d
    })
    render()
    save()
    return true
  }
  return false
}

const pointTarget = (x, y) => document.elementFromPoint(x, y)?.closest('.node')
const sides = (n, p) => {
  const d = ext(n),
    u = (p.x - n.x) / d.w - 0.5,
    v = (p.y - n.y) / d.h - 0.5
  return Math.abs(u) > Math.abs(v) ? (u > 0 ? 1 : 3) : v > 0 ? 2 : 0
}
function connectNodes(a, b, first, last) {
  if (!a || !b || a === b) return
  let ix = S.links.findIndex(([i, j]) => (i === a && j === b) || (i === b && j === a))
  if (ix < 0) {
    remember()
    ix = S.links.push([a, b, first ?? null, last ?? null, '关联', '']) - 1
    save()
  }
  chooseEdge(ix, true)
}
B.addEventListener('contextmenu', (e) => {
  if (!e.target.isContentEditable) e.preventDefault()
})
B.addEventListener('pointerdown', (e) => {
  if (e.target.closest('.island,button,input,.track,[contenteditable="plaintext-only"]')) return
  if (inlineEdit) document.activeElement.blur()
  hideMenus()
  let x = e.clientX,
    y = e.clientY,
    p = pos(x, y),
    n = e.target.closest('.node'),
    id = n?.dataset.id
  const pan = space || e.button === 1 || e.button === 2 || mode === 'hand'
  if (e.target.dataset.edge !== undefined && !pan && mode === 'select') {
    chooseEdge(+e.target.dataset.edge, true)
    return
  }
  if (selectedLink >= 0) {
    selectedLink = -1
    wire()
  }
  touches.set(e.pointerId, { x, y })
  B.setPointerCapture(e.pointerId)
  if (touches.size === 2) {
    clearLasso()
    g = { kind: 'pinch', ...twin() }
    $('.box').hidden = true
    return
  }
  if (touches.size !== 1) return
  const merge = e.shiftKey || e.ctrlKey || e.metaKey
  g = { x, y, ox, oy, p, id, merge, initial: sel.slice(), moved: false }
  if (pan || (mode === 'select' && !id && e.pointerType === 'touch')) {
    g.kind = 'pan'
    B.classList.add('grabbing')
    return
  }
  if (mode === 'add' || mode === 'text' || mode === 'shape') {
    g.kind = 'place'
    g.type = mode === 'add' ? 'sticky' : mode === 'text' ? 'textnode' : 'shape'
    return
  }
  if (mode === 'ink') {
    g.kind = 'ink'
    g.pts = [[p.x, p.y]]
    return
  }
  if (mode === 'lasso') {
    g.kind = 'lasso'
    g.pts = [[p.x, p.y]]
    return
  }
  if (id && (mode === 'link' || e.target.dataset.port !== undefined)) {
    if (mode === 'link' && pair && id !== pair) {
      g = null
      connectNodes(pair, id)
      return
    }
    g.kind = 'wire'
    g.dir = e.target.dataset.port !== undefined ? +e.target.dataset.port : sides(by(id), p)
    sel = [id]
    refresh()
    return
  }
  if (e.target.dataset.corner !== undefined && id) {
    g.kind = 'size'
    g.start = clone(by(id))
    g.dim = ext(g.start)
    g.corner = +e.target.dataset.corner
    return
  }
  if (mode === 'link') {
    tool('select')
    g = null
    return
  }
  if (id) {
    const ids = by(id).group ? S.nodes.filter((i) => i.group === by(id).group).map((i) => i.id) : [id]
    g.kind = 'node'
    g.ids = ids
    if (merge) sel = sel.includes(id) ? sel.filter((a) => !ids.includes(a)) : [...new Set([...sel, ...ids])]
    else if (!sel.includes(id)) sel = ids
    g.at = sel.map((k) => clone(by(k)))
  } else {
    g.kind = 'box'
    if (!merge) sel = []
  }
  refresh()
})
function showBox(x, y) {
  let r = $('.box')
  r.hidden = false
  Object.assign(r.style, {
    left: Math.min(x, g.x) + 'px',
    top: Math.min(y, g.y) - B.offsetTop + 'px',
    width: Math.abs(x - g.x) + 'px',
    height: Math.abs(y - g.y) + 'px',
  })
}
B.addEventListener('pointermove', (e) => {
  if (!touches.has(e.pointerId) || !g) return
  const x = e.clientX,
    y = e.clientY,
    p = pos(x, y)
  touches.set(e.pointerId, { x, y })
  if (g.kind === 'pinch') {
    if (touches.size !== 2) return
    let b = twin()
    ox += b.x - g.x
    oy += b.y - g.y
    zoom(b.r / Math.max(1, g.r), b.x, b.y)
    Object.assign(g, b)
    return
  }
  let dx = x - g.x,
    dy = y - g.y
  if (!g.moved && Math.hypot(dx, dy) < 3) return
  if (!g.moved && ['size', 'node', 'ink'].includes(g.kind)) remember()
  g.moved = true
  if (!['lasso', 'box'].includes(g.kind)) autoFit = false
  $('#objectMenu').hidden = true
  switch (g.kind) {
    case 'lasso':
      traceLasso(p)
      break
    case 'pan':
      ox = g.ox + dx
      oy = g.oy + dy
      layout()
      break
    case 'wire': {
      previewWire = { from: g.id, dir: g.dir, x: p.x, y: p.y }
      const target = pointTarget(x, y)
      $$('.node').forEach((n) => n.classList.toggle('target', n === target && n.dataset.id !== g.id))
      wire()
      break
    }
    case 'ink':
      g.pts.push([p.x, p.y])
      wire()
      break
    case 'size': {
      const a = by(g.id),
        left = [0, 2].includes(g.corner),
        top = g.corner < 2
      const ratio = cap(
        factor(g.start) *
          (1 +
            ((left ? -dx : dx) * g.dim.w + (top ? -dy : dy) * g.dim.h) / (z * (g.dim.w ** 2 + g.dim.h ** 2))),
        0.25,
        5,
      )
      a.size = ratio
      const k = ratio / factor(g.start)
      a.x = g.start.x + (left ? g.dim.w * (1 - k) : 0)
      a.y = g.start.y + (top ? g.dim.h * (1 - k) : 0)
      let t = el(g.id)
      t.style.setProperty('--scale', ratio)
      t.style.left = a.x + 'px'
      t.style.top = a.y + 'px'
      wire()
      break
    }
    case 'node':
      g.at.forEach((o) => {
        let a = by(o.id)
        a.x = o.x + dx / z
        a.y = o.y + dy / z
        const t = el(a.id)
        t.style.left = a.x + 'px'
        t.style.top = a.y + 'px'
        t.classList.add('moving')
      })
      wire()
      break
    case 'place':
      if (g.type === 'shape') showBox(x, y)
      break
    case 'box': {
      showBox(x, y)
      const a = pos(Math.min(x, g.x), Math.min(y, g.y)),
        b = pos(Math.max(x, g.x), Math.max(y, g.y))
      const matches = S.nodes.filter(
        (n) => n.x + ext(n).w > a.x && n.x < b.x && n.y + ext(n).h > a.y && n.y < b.y,
      )
      sel = [
        ...new Set([
          ...(g.merge ? g.initial : []),
          ...S.nodes
            .filter((n) => matches.includes(n) || (n.group && matches.some((m) => m.group === n.group)))
            .map((n) => n.id),
        ]),
      ]
      refresh()
      break
    }
  }
})
function release(e) {
  if (!touches.delete(e.pointerId)) return
  const end = g
  g = null
  B.classList.remove('grabbing')
  $('.box').hidden = true
  previewWire = null
  $$('.moving,.target').forEach((n) => n.classList.remove('moving', 'target'))
  if (touches.size === 1) {
    g = { kind: 'pan', ...[...touches.values()][0], ox, oy }
    return
  }
  if (!end) return
  const p = pos(e.clientX, e.clientY)
  if (e.type === 'pointercancel') {
    clearLasso()
    wire()
    refresh()
    save()
    return
  }
  switch (end.kind) {
    case 'lasso':
      finishLasso(end, p)
      return
    case 'node':
      if (!end.moved && !end.merge) sel = end.ids
      else if (end.moved) save()
      break
    case 'size':
      if (end.moved) save()
      break
    case 'pan':
      if (!end.moved) sel = []
      break
    case 'wire': {
      const target = pointTarget(e.clientX, e.clientY)?.dataset.id
      if (end.moved && target && target !== end.id)
        connectNodes(end.id, target, end.dir, sides(by(target), p))
      else if (!end.moved && mode === 'link') pair = end.id
      wire()
      break
    }
    case 'place': {
      const size =
        end.moved && end.type === 'shape'
          ? { w: Math.max(70, Math.abs(p.x - end.p.x)), h: Math.max(70, Math.abs(p.y - end.p.y)) }
          : null
      placeItem(end.type, size ? { x: Math.min(p.x, end.p.x), y: Math.min(p.y, end.p.y) } : p, null, size)
      return
    }
    case 'ink': {
      if (!end.moved) return
      let xx = end.pts.map((p) => p[0]),
        yy = end.pts.map((p) => p[1]),
        x = Math.min(...xx) - 6,
        y = Math.min(...yy) - 6
      const n = {
        type: 'stroke',
        id: 'm' + uid++,
        x,
        y,
        w: Math.max(...xx) - x + 6,
        h: Math.max(...yy) - y + 6,
        title: '手绘线条',
        color: sketchColor,
        points: end.pts.map(([a, b]) => (a - x).toFixed(1) + ',' + (b - y).toFixed(1)).join(' '),
      }
      S.nodes.push(n)
      render()
      save()
      break
    }
  }
  refresh()
}
B.addEventListener('pointerup', release)
B.addEventListener('pointercancel', release)
B.addEventListener('dblclick', (e) => {
  if (e.target.closest('.island,button,input,.track,[data-edge]') || mode !== 'select' || inlineEdit) return
  const target = document.elementFromPoint(e.clientX, e.clientY)
  if (target?.closest('button,.island,.track')) return
  const n = target?.closest('.node')
  if (n) editHere(n.dataset.id, target.closest('[data-field]')?.dataset.field)
  else placeItem('sticky', pos(e.clientX, e.clientY))
})
B.addEventListener(
  'wheel',
  (e) => {
    if (e.target.isContentEditable || e.target.closest('#ideaPopup')) return
    if (ideaPopupKind() && ideaPopupKind() !== 'context') closeIdeas()
    e.preventDefault()
    autoFit = false
    if (e.target.closest('.frameBar input'))e.target.blur()
    if (e.ctrlKey || e.metaKey || (!S.boardEdition && !e.deltaX && Math.abs(e.deltaY) > 48 && !e.shiftKey))
      zoom(Math.exp(-e.deltaY * 0.00235), e.clientX, e.clientY - B.offsetTop)
    else {
      ox -= e.shiftKey ? e.deltaY : e.deltaX
      oy -= e.shiftKey ? 0 : e.deltaY
      layout()
    }
  },
  { passive: false },
)
function imageAt(file, p) {
  if (!file || file.size > 2400000 || !/^image\/(png|jpeg|webp|gif)$/.test(file.type))
    return notify('请使用小于 2.4 MB 的 JPG、PNG、WebP 或 GIF')
  const reader = new FileReader()
  reader.onload = () => placeItem('picture', p, { name: file.name, src: reader.result })
  reader.readAsDataURL(file)
}
B.ondragover = (e) => {
  e.preventDefault()
  e.dataTransfer.dropEffect = 'copy'
}
B.ondrop = (e) => {
  e.preventDefault()
  if (e.dataTransfer.files.length) importBoardFile(e.dataTransfer.files[0], pos(e.clientX, e.clientY))
}
document.addEventListener('paste', (e) => {
  if (browsing || stage !== 'canvas' || D.open || inlineEdit || e.target.closest('textarea,input')) return
  const f = e.clipboardData.files[0],
    t = e.clipboardData.getData('text/plain'),
    p = pos(B.clientWidth * 0.5, B.offsetTop + B.clientHeight * 0.5)
  if (f) importBoardFile(f, p)
  else if (t) {
    placeItem('sticky', p)
    const field = el(sel[0]).querySelector('p')
    field.textContent = t
    field.blur()
  }
})
