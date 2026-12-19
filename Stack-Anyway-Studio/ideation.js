// Board-local intent editing. Only metadata is stored in the revision.
// The transient lens and card selection never replace the design page's approved refs.
Object.assign(glyphs, {
  IdeaTag: '<path d="M4 3h8l9 9q1 1 0 2l-7 7q-1 1-2 0L3 12V4q0-1 1-1Z"/><circle cx="7.5" cy="7.5" r="1.25"/>',
  IdeaLens:
    '<path d="M3 8V5q0-2 2-2h3m8 0h3q2 0 2 2v3M3 16v3q0 2 2 2h3m8 0h3q2 0 2-2v-3"/><path d="M12 5.8c0 4-2.2 6.2-6.2 6.2 4 0 6.2 2.2 6.2 6.2 0-4 2.2-6.2 6.2-6.2-4 0-6.2-2.2-6.2-6.2Z"/>',
  HalfMoon: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor"/>',
  NoEye:
    '<path d="m3 3 18 18M10 5.2l2-.2c5.3 0 8.8 5 10 7a16 16 0 0 1-3 3.7M6 6.7A17 17 0 0 0 2 12c2.8 4.8 6.3 7.1 10 7.1q3 0 5.5-1.7M10 10a3 3 0 0 0 4 4"/>',
  Crosshair:
    '<circle cx="12" cy="12" r="7.8"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/><circle cx="12" cy="12" r="1"/>',
  DotGrip: '<path d="M9 5v.2m6-.2v.2M9 12v.2m6-.2v.2M9 19v.2m6-.2v.2" stroke-width="3"/>',
})
const IP = $('#ideaPopup'),
  lensButton = $('#inspectAI')
const weights = ['本轮暂缓', '可以考虑', '优先满足', '必须满足']
const weightShort = ['暂缓', '可选', '优先', '必须']
const dimensions = ['造型', '配色', '材质', '交互']
const regionHues = ['#ffcb49', '#88c4ff', '#bda3ff', '#74dfb4', '#ff987d']
const defaultTags = [
  '使用场景',
  '用户需求',
  '功能',
  '交互',
  '外观',
  '结构',
  '技术',
  '成本',
  '制造',
  '材料',
  '商业',
  '竞品',
  '设计约束',
  '技术资料',
]
const themes = [
  ['gold', '品牌黄', 'ffca3d', 'ffca3d'],
  ['white', '纯白', 'ffffff', 'ffffff'],
]
const ideaThemeKey = 'stack-anyway-board-theme'
const themeIds = themes.map((t) => t[0])
function setIdeaTheme(v, write = false) {
  document.body.dataset.ideaTheme = v === 'light' ? 'white' : themeIds.includes(v) ? v : 'gold'
  if (write)
    try {
      localStorage.setItem(ideaThemeKey, v)
    } catch {}
  $('#ideaTheme').innerHTML = I('HalfMoon', 17)
  $('#ideaTheme').title = '构思强调色 · ' + themes.find((t) => t[0] === document.body.dataset.ideaTheme)[1]
}
try {
  setIdeaTheme(localStorage.getItem(ideaThemeKey))
} catch {
  setIdeaTheme('gold')
}
let pane = '',
  regionDraft = null,
  editLoop = null,
  lensView = null,
  tagQuery = '',
  regionDrag = null
const ideaPopupKind = () => pane
const regions = () => S.regions || []
const weight = (n) => n.weight ?? 1
const included = (n) => !n.omit && (weight(n) > 0 || n.omit === false)
const activeIdeas = (all = false) =>
  (all || !sel.length ? S.nodes : sel.map(by))
    .filter((n) => n && included(n))
    .sort((a, b) => weight(b) - weight(a))
const rangeIcons = (n) => `<span class="power p${n}" aria-hidden="true"><i></i><i></i><i></i></span>`
const pickedIdeas = () => sel.map(by).filter(Boolean)
const sameMembers = (arr, ids) => arr.length === ids.length && arr.every((id) => ids.includes(id))
let chosenArea = null
const selectedArea = () =>
  regions().find((r) => r.id === chosenArea && sameMembers(r.ids, sel)) ||
  regions().find((r) => sameMembers(r.ids, sel))
function ideaScope() {
  const active = activeIdeas()
  if (sel.length)
    return active.length ? (selectedArea()?.name || '已选') + ' · ' + active.length + ' 项' : '未纳入上下文'
  return active.length === S.nodes.length ? '整个画布' : '已纳入 ' + active.length + ' 项'
}
function currentWeight(nodes) {
  const first = weight(nodes[0])
  return nodes.every((n) => weight(n) === first) ? first : -1
}
function ideaButtons(nodes) {
  const w = currentWeight(nodes)
  return (
    `<i class="ideaSep"></i>` +
    btn('setTags', I('IdeaTag', 16) + '<span>标签</span>', 'intentTool') +
    btn('setWeight', rangeIcons(w) + '<span>权重</span>', 'intentTool') +
    btn('setIntent', I('RefAim', 16) + '<span>参考意图</span>', 'intentTool intentPick') +
    bt('makeArea', 'Lasso', '创建参考区域') +
    '<i class="ideaSep"></i>'
  )
}
function iconDo(key, icon, label, size = 16) {
  return `<button type="button" data-do="${key}" title="${label}" aria-label="${label}" class="ideaIcon">${I(icon, size)}</button>`
}
function lineTitle(title) {
  return `<div class="intentTop"><strong>${title}</strong>${iconDo('close', 'X', '关闭')}</div>`
}
function dimSummary(n) {
  return (n.intent && n.intent !== '参考借鉴' ? [] : n.strength || [])
    .map((v, i) => [dimensions[i], v])
    .sort((a, b) => b[1] - a[1])
    .map((a) => a[0] + ' ' + a[1] + '%')
}
function tagSummary(n) {
  return [...(n.tags || []).map((t) => '#' + t), ...dimSummary(n)].join(' · ')
}
function ideaFlag(n) {
  let w = weight(n),
    t = n.tags || [],
    d = dimSummary(n)
  const label = [
    weights[w],
    n.intent,
    n.focus?.join('、'),
    n.intentNote,
    tagSummary(n),
    included(n) ? '' : '未纳入 AI',
  ]
    .filter(Boolean)
    .join(' · ')
  return `<button type="button" class="ideaFlag" data-flag="${n.id}" aria-label="${esc(n.title + ' · ' + label)}" title="${esc(label)}">
  <span class="level" data-prio="${w}">${rangeIcons(w)}<b>${weightShort[w]}</b></span>
  ${n.intent ? `<span class="flagUse">${esc(n.intent)}</span>` : ''}
  ${t.length ? `<span class="flagTag">#${esc(t[0])}</span>${t.length > 1 ? '<small>+' + (t.length - 1) + '</small>' : ''}` : ''}
  ${d.length ? `<span class="flagDim">${d[0]}</span>` : ''}
  ${included(n) ? '' : I('NoEye', 13)}</button>`
}
function syncIdeas() {
  if (stage !== 'canvas') {
    if (pane) closeIdeas()
    return
  }
  const count = activeIdeas(true).length
  const summary = count + ' / ' + S.nodes.length
  if (lensButton.dataset.count !== summary) {
    lensButton.innerHTML = I('IdeaLens', 17) + '<b>AI 上下文</b><span>' + summary + '</span>'
    lensButton.dataset.count = summary
    lensButton.title = '查看 AI 上下文 · 已纳入 ' + count + ' 项'
  }
  const key = JSON.stringify(
    S.nodes.map((n) => [
      n.id,
      n.title,
      n.weight,
      n.tags,
      n.strength,
      n.omit,
      n.intent,
      n.focus,
      n.intentNote,
      n.part,
    ]),
  )
  const flags = $('#flags')
  if (flags.dataset.key !== key) {
    flags.innerHTML = S.nodes.map(ideaFlag).join('')
    flags.dataset.key = key
  }
  S.nodes.forEach((n) => el(n.id)?.classList.toggle('notInAI', !included(n)))
  layoutIdeas()
}
function layoutIdeas() {
  if (stage !== 'canvas' || B.hidden) return
  for (const f of $$('#flags .ideaFlag')) {
    const n = by(f.dataset.flag)
    if (!n || !el(n.id)) continue
    const b = bounds([n])
    f.style.left = b.x + 'px'
    f.style.top = b.y + 'px'
    f.style.maxWidth = Math.max(88, b.w * z + 12) + 'px'
    f.classList.toggle('omitted', !included(n))
    f.classList.toggle('smallFlag', z * factor(n) < 0.55 || b.w * z < 121)
    // Keep freehand sketches legible. Only show unmarked strokes while inspecting them.
    const bareStroke =
      n.type === 'stroke' &&
      n.weight == null &&
      !n.tags?.length &&
      !n.strength &&
      !n.omit &&
      !n.intent &&
      !n.intentNote &&
      !n.focus?.length
    f.classList.toggle('unmarkedStroke', bareStroke && !(sel.length === 1 && sel[0] === n.id))
    f.hidden = (n.guide && (z < .52 || (n.type === 'picture' && !sel.includes(n.id)))) || inlineEdit?.id === n.id || z * factor(n) < 0.15
  }
  drawRegions()
}
function closeIdeas() {
  if (!pane) return
  if (pane === 'context' && lensView) {
    if (
      lensView.width === B.clientWidth &&
      lensView.height === B.clientHeight &&
      lensView.scope === pid &&
      lensView.active &&
      stage === 'canvas'
    ) {
      ox = lensView.ox
      oy = lensView.oy
      z = lensView.z
      autoFit = lensView.fit
      layout()
    }
    lensView = null
  }
  pane = ''
  IP.hidden = true
  IP.replaceChildren()
  regionDraft = null
  editLoop = null
  lensButton.setAttribute('aria-expanded', 'false')
  B.classList.remove('inspectingIdeas')
  $('#loopPreview').innerHTML = ''
  $('#loopPreview').style.removeProperty('--loopColor')
  $$('#objectMenu .intentTool').forEach((b) => b.classList.remove('open'))
}
function placeIdeaPopup() {
  if (!pane || IP.hidden) return
  const w = B.clientWidth,
    h = B.clientHeight,
    dock = $('.canvasDock').offsetTop
  let x = 14,
    y = 60
  const room = Math.max(125, dock - 18)
  IP.style.maxHeight = room + 'px'
  const s = IP.offsetWidth
  if (pane === 'relation') {
    const a = $('#objectMenu')
    x = a.offsetLeft + (a.offsetWidth - s) / 2
    y = a.offsetTop + a.offsetHeight + 9
    if (y + IP.offsetHeight > dock && a.offsetTop > IP.offsetHeight + 8) y = a.offsetTop - IP.offsetHeight - 9
  } else if (pane === 'context' || pane === 'theme') {
    IP.style.maxHeight = room - 52 + 'px'
    if (pane === 'context' && w < 680) IP.style.maxHeight = Math.min(room - 52, h * 0.49) + 'px'
    if (pane === 'theme') x = $('#ideaTheme').getBoundingClientRect().right - s
  } else {
    const anchor = $('#objectMenu')
    const nodes = pane === 'area' ? regionDraft.ids.map(by).filter(Boolean) : pickedIdeas()
    if (!nodes.length) return
    const b = bounds(nodes)
    const left = ox + b.x * z,
      right = left + b.w * z,
      top = oy + b.y * z
    const gap = pane === 'intent' ? 10 : 22
    const rightFit = right + gap + s <= w - 8,
      leftFit = left >= s + 8 + gap
    const blockBottom = anchor.hidden ? top : anchor.offsetTop + anchor.offsetHeight
    if (rightFit || leftFit) {
      x = rightFit ? right + gap : left - s - gap
      y = top - 34
      if (!anchor.hidden && x < anchor.offsetLeft + anchor.offsetWidth + 10 && x + s > anchor.offsetLeft - 10)
        y = Math.max(y, blockBottom + 9)
    } else {
      x = (left + right - s) / 2
      y = blockBottom + 9
      if (!anchor.hidden && y + IP.offsetHeight > dock && anchor.offsetTop > IP.offsetHeight + 18)
        y = anchor.offsetTop - IP.offsetHeight - 9
    }
  }
  IP.style.left = cap(x, 8, w - s - 8) + 'px'
  IP.style.top = cap(y, 8, dock - IP.offsetHeight - 8) + 'px'
}
function showIdeaPopup(kind, html) {
  pane = kind
  IP.dataset.kind = kind
  IP.innerHTML = html
  IP.scrollTop = 0
  IP.hidden = false
  IP.setAttribute('aria-label', IP.querySelector('strong')?.textContent || '构思')
  placeIdeaPopup()
  $$('#objectMenu .intentTool').forEach((b) =>
    b.classList.toggle(
      'open',
      b.dataset.c ===
        { tags: 'setTags', weight: 'setWeight', intent: 'setIntent', relation: 'editRelation' }[kind],
    ),
  )
}
function markChanges(change) {
  remember()
  change()
  chatCache = ''
  refresh()
  save()
}
function weightMenu() {
  const nodes = pickedIdeas()
  if (!nodes.length) return closeIdeas()
  const value = currentWeight(nodes)
  showIdeaPopup(
    'weight',
    lineTitle('需求权重' + (nodes.length > 1 ? ' · ' + nodes.length + ' 项' : '')) +
      `<div class="rankChoices">${[3, 2, 1, 0].map((w) => `<button data-do="rank:${w}" aria-pressed="${value === w}">${rangeIcons(w)}<span>${weights[w]}</span><small>${['留给后续版本', '保留备选', '尽量实现', '不可违反'][w]}</small>${value === w ? I('Check', 16) : ''}</button>`).join('')}</div><p class="refHint">暂缓的想法仍可供 AI 了解背景。可在「参考意图」里单独移出。</p>`,
  )
}
function tagMenu(focus = false) {
  const nodes = pickedIdeas()
  if (!nodes.length) return closeIdeas()
  const assigned = [...new Set(nodes.flatMap((n) => n.tags || []))]
  const options = [...new Set([...assigned, ...S.nodes.flatMap((n) => n.tags || []), ...defaultTags])]
  showIdeaPopup(
    'tags',
    lineTitle('标签' + (nodes.length > 1 ? ' · ' + nodes.length + ' 项' : '')) +
      `<div class="tagInput"><input id="customTag" maxlength="24" placeholder="输入标签，按回车添加" aria-label="自定义标签" value="${esc(tagQuery)}">${iconDo('addTag', 'Plus', '添加标签')}</div>
  <div class="ideaChips">${options
    .map((t, i) => {
      const all = nodes.every((n) => n.tags?.includes(t))
      return `<button data-do="label:${i}" aria-pressed="${all}" data-t="${esc(t)}">${esc(t)}${all ? I('X', 12) : assigned.includes(t) ? ' ±' : ''}</button>`
    })
    .join('')}</div>`,
  )
  if (focus) $('#customTag').focus({ preventScroll: true })
}
function assignTag(t, remove = false) {
  const clean = t.trim().replace(/^#+/, '').trim().slice(0, 24)
  if (!clean) return $('#customTag').focus()
  markChanges(() =>
    pickedIdeas().forEach((n) => {
      const a = n.tags || []
      n.tags = remove ? a.filter((v) => v !== clean) : [...new Set([clean, ...a])]
    }),
  )
  tagQuery = ''
  tagMenu(true)
}
function themeMenu() {
  showIdeaPopup(
    'theme',
    lineTitle('构思强调色') +
      themes
        .map(
          ([v, name, front, base]) =>
            `<button class="themeChoice" data-do="theme:${v}" aria-pressed="${v === document.body.dataset.ideaTheme}"><i style="--ink:#${front};--paper:#${base}"></i>${name}${v === document.body.dataset.ideaTheme ? I('Check', 16) : ''}</button>`,
        )
        .join(''),
  )
}

// Lasso geometry is in world coordinates so zooming does not change membership.
function withinLoop(points, x, y) {
  let hit = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[i],
      [bx, by] = points[j]
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit
  }
  return hit
}
function lassoMembers(points) {
  return S.nodes
    .filter((n) => {
      const b = bounds([n])
      return withinLoop(points, b.x + b.w / 2, b.y + b.h / 2)
    })
    .map((n) => n.id)
}
function clearLasso() {
  $('#loopPreview').innerHTML = ''
  $$('.inLoop').forEach((n) => n.classList.remove('inLoop'))
}
function traceLasso(p) {
  const [x, y] = g.pts.at(-1)
  if (Math.hypot(x - p.x, y - p.y) * z < 3) return
  g.pts.push([p.x, p.y])
  $('#loopPreview').innerHTML = `<polygon class="tracing" points="${g.pts.join(' ')}"/>`
  const ids = lassoMembers(g.pts)
  S.nodes.forEach((n) => el(n.id)?.classList.toggle('inLoop', ids.includes(n.id)))
}
function finishLasso(end, p) {
  clearLasso()
  let points = end.pts.concat([[p.x, p.y]])
  const ids = lassoMembers(points)
  if (!end.moved || !ids.length) {
    notify('沿素材外围画圈，圈住素材的中心点')
    return
  }
  tool('select')
  sel = ids
  refresh()
  const stride = Math.max(1, Math.ceil(points.length / 128))
  points = points.filter((p, i) => i % stride === 0).map((p) => p.map((n) => +n.toFixed(2)))
  openArea(null, points)
}
function anchorBounds(ids) {
  const nodes = ids.map(by).filter(Boolean)
  return nodes.length ? bounds(nodes) : null
}
function mappedLoop(r) {
  const b = anchorBounds(r.ids)
  if (!b) return []
  const a = r.anchor || b
  let pts = r.points
  if (!pts?.length) {
    const x = b.x - 34,
      y = b.y - 66,
      w = b.w + 68,
      h = b.h + 106,
      k = Math.min(55, w / 3, h / 3)
    pts = [
      [x, y + k],
      [x, y],
      [x + k, y],
      [x + w - k, y],
      [x + w, y],
      [x + w, y + k],
      [x + w, y + h - k],
      [x + w, y + h],
      [x + w - k, y + h],
      [x + k, y + h],
      [x, y + h],
      [x, y + h - k],
    ]
  } else pts = pts.map(([x, y]) => [b.x + ((x - a.x) * b.w) / a.w, b.y + ((y - a.y) * b.h) / a.h])
  return pts.map(([x, y]) => [x + (r.dx || 0), y + (r.dy || 0)])
}
function loopPath(points) {
  if (!points.length) return ''
  let prev = points.at(-1)
  const half = ([x, y], [a, b]) => [(x + a) / 2, (y + b) / 2]
  return (
    'M' +
    half(prev, points[0]) +
    ' ' +
    points.map((p, i) => 'Q' + p + ' ' + half(p, points[(i + 1) % points.length])).join(' ') +
    'Z'
  )
}
function areaBox(r) {
  const pts = mappedLoop(r)
  if (!pts.length) return null
  const xs = pts.map((p) => p[0]),
    ys = pts.map((p) => p[1])
  return {
    l: Math.min(...xs),
    t: Math.min(...ys),
    r: Math.max(...xs),
    b: Math.max(...ys),
    path: loopPath(pts),
  }
}
function boardContentBounds() {
  const b = bounds(S.nodes)
  let left = b.x,
    top = b.y,
    right = b.x + b.w,
    bottom = b.y + b.h
  for (const r of regions()) {
    const rect = areaBox(r)
    if (!rect) continue
    left = Math.min(left, rect.l)
    top = Math.min(top, rect.t)
    right = Math.max(right, rect.r)
    bottom = Math.max(bottom, rect.b)
  }
  return { x: left, y: top, w: right - left, h: bottom - top }
}
function drawRegions() {
  let paths = '',
    labels = ''
  for (const r of regions()) {
    const rect = areaBox(r)
    if (!rect) continue
    const hue = regionHues[r.color],
      active = sameMembers(r.ids, sel)
    paths += `<path d="${rect.path}" stroke="${hue}" fill="${hue}" fill-opacity="${active ? 0.105 : 0.055}" stroke-width="${active ? 2 : 1.5}" vector-effect="non-scaling-stroke" />`
    labels += `<button type="button" data-area="${r.id}" style="--tone:${hue};left:${(rect.l + rect.r) / 2}px;top:${rect.t}px" title="单击编辑，拖动整个区域，按 Alt 只移动边界" aria-label="编辑参考区域 ${esc(r.name)}">${I('DotGrip', 14)}<b>${esc(r.name)}</b><small>${r.ids.length}</small>${I('MoreHorizontal', 15)}</button>`
  }
  $('#regions').innerHTML = paths
  if (!regionDrag) $('#regionsBar').innerHTML = labels
  else
    for (const btn of $$('#regionsBar button')) {
      const r = regions().find((r) => r.id === btn.dataset.area),
        rect = r && areaBox(r)
      if (rect) {
        btn.style.left = (rect.l + rect.r) / 2 + 'px'
        btn.style.top = rect.t + 'px'
      }
    }
}
function cleanRegions() {
  if (S.regions)
    S.regions = S.regions.filter((r) => {
      const ids = r.ids.filter(by)
      if (ids.length !== r.ids.length) {
        r.points = null
        r.anchor = null
        r.ids = ids
      }
      return ids.length
    })
}
function openArea(existing = null, points = null) {
  closeIdeas()
  if (!existing && !sel.length) return
  const n = regions().length
  regionDraft = existing
    ? clone(existing)
    : {
        id: 'r' + uid++,
        name: '方向 ' + (n < 26 ? String.fromCharCode(n + 65) : n + 1),
        ids: sel.slice(),
        note: '',
        points,
        anchor: bounds(pickedIdeas()),
        color: n % regionHues.length,
      }
  const r = regionDraft
  editLoop = existing?.id || null
  const preview = areaBox(r)
  $('#loopPreview').style.setProperty('--loopColor', regionHues[r.color])
  $('#loopPreview').innerHTML = `<path class="tracing" d="${preview.path}"/>`
  showIdeaPopup(
    'area',
    lineTitle(existing ? '参考区域' : '创建参考区域') +
      `<input aria-label="参考区域名称" id="areaName" maxlength="30" value="${esc(r.name)}" placeholder="方向名称">
    <div class="areaPalette">${regionHues.map((color, i) => `<button type="button" aria-label="${['金黄', '天蓝', '淡紫', '薄荷', '珊瑚'][i]}" style="--tone:${color}" data-do="tone:${i}" aria-pressed="${r.color === i}"></button>`).join('')}</div>
    <textarea aria-label="参考说明" rows="2" maxlength="240" placeholder="希望 AI 参考什么？例如只参考旋钮的造型" id="areaNote">${esc(r.note)}</textarea>
    <details class="areaList"><summary>${I('Lasso', 16)}<span id="memberLabel">${r.ids.length} 项素材</span>${I('ChevronDown', 14)}</summary>
    ${S.nodes.map((m) => `<label><input type="checkbox" value="${m.id}" ${r.ids.includes(m.id) ? 'checked' : ''}><span>${esc(m.title)}</span></label>`).join('')}</details>
    <div class="ideaFoot">${existing ? '<button data-do="dissolve" class="removeArea">解散区域</button>' : '<button data-do="selectionOnly">仅选中</button>'}
    <button data-do="saveArea" class="applyIdea">${existing ? '保存' : '创建区域'}</button></div>
    ${existing ? `<button class="askArea" data-do="askArea">${I('IdeaLens', 16)} 保存并只问这组</button>` : ''}`,
  )
  IP.querySelector('details').ontoggle = () => placeIdeaPopup()
  if (!existing && !narrow.matches) $('#areaName').select()
}
function saveArea(askOnly) {
  const r = regionDraft
  if (!r || !r.ids.length) return
  r.name = $('#areaName').value.trim() || r.name
  r.note = $('#areaNote').value.trim()
  const old = regions().find((m) => m.id === r.id)
  const changed = JSON.stringify(r) !== JSON.stringify(old)
  closeIdeas()
  chosenArea = r.id
  sel = askOnly ? r.ids.slice() : []
  if (changed)
    markChanges(() => {
      if (old) Object.assign(old, r)
      else (S.regions ??= []).push(r)
    })
  else refresh()
  if (!askOnly && areaBox(r).t * z + oy < 90) fit()
  if (askOnly) {
    openAI()
    if (!promptBox.value.trim()) promptBox.value = '整理这组参考，按权重列出重点'
    composer()
    promptBox.focus()
  }
}
IP.addEventListener('change', (e) => {
  if (!e.target.closest('.areaList')) return
  regionDraft.ids = $$('.areaList input:checked').map((n) => n.value)
  regionDraft.points = null
  regionDraft.dx = regionDraft.dy = 0
  const count = regionDraft.ids.length
  $('#memberLabel').textContent = count + ' 项素材'
  $$('#ideaPopup [data-do=saveArea],#ideaPopup [data-do=askArea],#ideaPopup [data-do=selectionOnly]').forEach(
    (b) => (b.disabled = !count),
  )
  $('#loopPreview').innerHTML = count ? `<path class="tracing" d="${areaBox(regionDraft).path}"/>` : ''
})
const regionBar = $('#regionsBar')
regionBar.onpointerdown = (e) => {
  const target = e.target.closest('button')
  if (!target || e.button !== 0) return
  hideMenus()
  const r = regions().find((r) => r.id === target.dataset.area)
  if (!r) return
  regionDrag = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    r,
    target,
    ox: r.dx || 0,
    oy: r.dy || 0,
    boundary: e.altKey,
    nodes: r.ids.map((id) => {
      const n = by(id)
      return { n, x: n.x, y: n.y }
    }),
  }
  regionBar.setPointerCapture(e.pointerId)
}
regionBar.onpointermove = (e) => {
  const d = regionDrag
  if (!d || d.id !== e.pointerId) return
  const x = (e.clientX - d.x) / z,
    y = (e.clientY - d.y) / z
  if (!d.moved) {
    if (Math.hypot(x, y) * z < 4) return
    d.moved = true
    autoFit = false
    remember()
    $('#objectMenu').hidden = true
  }
  if (d.boundary) {
    d.r.dx = d.ox + x
    d.r.dy = d.oy + y
  } else
    d.nodes.forEach((v) => {
      v.n.x = v.x + x
      v.n.y = v.y + y
      el(v.n.id).style.left = v.n.x + 'px'
      el(v.n.id).style.top = v.n.y + 'px'
    })
  wire()
}
function editArea(r) {
  if (!r) return
  chosenArea = r.id
  tool('select')
  sel = r.ids.slice()
  refresh()
  openArea(r)
}
regionBar.onpointerup = regionBar.onpointercancel = (e) => {
  if (!regionDrag || regionDrag.id !== e.pointerId) return
  const d = regionDrag
  regionDrag = null
  if (d.moved) {
    refresh()
    save()
  } else if (e.type === 'pointerup') editArea(d.r)
}
regionBar.onclick = (e) => {
  if (!e.detail) editArea(regions().find((r) => r.id === e.target.closest('button')?.dataset.area))
}

// The context lens and the local chat read from one set of included objects.
function showLens() {
  const all = S.nodes
    .slice()
    .sort((a, b) => Number(included(b)) - Number(included(a)) || weight(b) - weight(a))
  const list = all
    .map(
      (n) => `<div class="ctxRow" data-id="${n.id}">
    <button class="ctxCheck" aria-pressed="${included(n)}" aria-label="${esc((included(n) ? '移出 ' : '纳入 ') + n.title)}" title="${included(n) ? '移出 AI 上下文' : '纳入 AI 上下文'}" data-do="include:${n.id}">${included(n) ? I('Check', 12) : ''}</button>
    <button class="ctxTitle" data-do="locate:${n.id}" title="定位到素材"><span>${esc(n.title || titleType(n))}</span><small>${esc([useOf(n), n.focus?.join('、'), tagSummary(n) || titleType(n)].filter(Boolean).join(' · '))}</small></button>
    <button class="ctxRank" data-do="weight:${n.id}" title="调整权重">${rangeIcons(weight(n))} ${weightShort[weight(n)]}</button>
  </div>`,
    )
    .join('')
  showIdeaPopup(
    'context',
    lineTitle('AI 上下文') +
      (all.length
        ? `<div class="contextTotal"><span>已纳入 ${activeIdeas(true).length} 项</span><button data-do="toggleAll">${all.every(included) ? '全部移出' : '全部纳入'}</button></div>
    <button class="ctxPreview" data-do="previewAll">${I('RefAim', 16)}预览给 AI 的参考内容 ${I('ChevronRight', 15)}</button>
    ${list}
    ${relationList(activeIdeas(true))}
    ${regions().length ? `<div class="contextTotal"><span>参考区域 · ${regions().length}</span></div>` : ''}
    ${regions()
      .map(
        (
          r,
        ) => `<div class="ctxRow areaRow"><button class="ctxTitle" data-do="area:${r.id}"><span><i style="background:${regionHues[r.color]}"></i>${esc(r.name)} · ${r.ids.length}</span><small>${esc(r.note || '编辑参考区域')}</small></button>
    <button class="ctxRank" data-do="only:${r.id}">只问这组</button></div>`,
      )
      .join('')}
    <div class="contextNote">点击名称定位素材。选中内容后，对话只引用选区内已纳入的素材。</div>
    <button class="askArea" data-do="outline" ${activeIdeas(true).length ? '' : 'disabled'}>${I('IdeaLens', 16)} 按权重整理全部想法</button>`
        : '<div class="contextNote">添加便签、图片或模型后，在这里管理项目 AI 能引用的内容。</div>'),
  )
  B.classList.add('inspectingIdeas')
  lensButton.setAttribute('aria-expanded', 'true')
  if (!lensView && all.length) {
    const h = $('.canvasDock').offsetTop
    const isWide = B.clientWidth >= 680
    const left = isWide ? IP.offsetLeft + IP.offsetWidth + 16 : 0
    const t = isWide ? 83 : IP.offsetTop + IP.offsetHeight + 48
    const a = boardContentBounds()
    const w = B.clientWidth - left
    if (h - t > 90) {
      lensView = {
        z,
        ox,
        oy,
        width: B.clientWidth,
        height: B.clientHeight,
        fit: autoFit,
        scope: pid,
        active: true,
      }
      z = cap(Math.min((w - 40) / a.w, (h - t - 16) / a.h, 1.05), 0.03, 1.05)
      ox = left + (w - a.w * z) / 2 - a.x * z
      oy = t + (h - t - a.h * z) / 2 - a.y * z
      layout()
    }
  }
}
function setInclude(n, on) {
  n.omit = !on
}
function pickIdeas() {
  const list = activeIdeas(true)
  pop(
    '对话上下文',
    item(
      'allObjects',
      'Layers',
      '所有已纳入素材',
      list.length + ' 项 · 共 ' + S.nodes.length + ' 个对象',
      !sel.length,
    ) +
      regions()
        .map((r) =>
          item(
            'useArea:' + r.id,
            'Lasso',
            esc(r.name),
            r.ids.filter((k) => included(by(k))).length + ' 项可引用',
            sameMembers(sel, r.ids),
          ),
        )
        .join('') +
      list
        .map((n) =>
          item(
            'contextNode:' + n.id,
            n.type === 'model' ? 'Box' : n.type === 'picture' ? 'Image' : 'StickyNote',
            esc(n.title),
            esc([weights[weight(n)], tagSummary(n)].filter(Boolean).join(' · ')),
            sel.includes(n.id),
            sel.includes(n.id) ? 'Check' : 'Plus',
          ),
        )
        .join('') +
      btn('chat', '完成') +
      btn('manageContext', '管理 AI 上下文', 'wide') +
      item('agent', 'Sparkles', '切换 AI 助手', getRole() ? roles[getRole()] : '跟随项目阶段'),
  )
}
function answerFromBoard(q) {
  if (!S.nodes.length) return false
  const nodes = activeIdeas()
  const area = selectedArea()
  const summary =
    /整理|汇总|总结|优先|上下文|权重|哪些|方向|标签|梳理|参考|分析|提炼|这组|关系|模型|零件|冲突|意图/.test(q)
  if (!summary && !sel.length && !nodes.some((n) => n.type === 'model') && nodes.length === S.nodes.length)
    return false
  const scope = area?.name || (sel.length ? '选区' : '画布')
  const a = summarizeReferences(nodes, scope)
  const answer = {
    q,
    a,
    ctx: scope + ' · ' + nodes.length + ' 项',
    name: '项目 AI',
    rev: S.rev,
    ids: nodes.map((n) => n.id),
    at: Date.now(),
  }
  if (!summary && S.blankStart) {
    answer.cmd = 'saveIdea'
    answer.cta = '放到画布上'
  }
  postTurn(answer)
  return true
}
function ideaAction(c, id) {
  if (stage !== 'canvas') return false
  const region = regions().find((a) => a.id === id)
  switch (c) {
    case 'manageContext':
      closePanel()
      if (narrow.matches && chatVisible()) toggleAI()
      tool('select')
      sel = []
      refresh()
      showLens()
      break
    case 'useArea':
      if (region) {
        chosenArea = region.id
        sel = region.ids.slice()
        refresh()
        chat()
      }
      break
    case 'inspectAI':
    case 'ideaTheme':
    case 'setWeight':
    case 'setIntent':
    case 'setTags': {
      const type = {
        setIntent: 'intent',
        inspectAI: 'context',
        ideaTheme: 'theme',
        setTags: 'tags',
        setWeight: 'weight',
      }[c]
      const same = pane === type
      hideMenus()
      if (same) return true
      if (type === 'context') {
        tool('select')
        sel = []
        refresh()
        showLens()
      }
      if (type === 'theme') themeMenu()
      if (type === 'intent') intentMenu()
      if (type === 'weight') weightMenu()
      if (type === 'tags') {
        tagQuery = ''
        tagMenu(true)
      }
      break
    }
    case 'lasso':
      tool(mode === 'lasso' ? 'select' : 'lasso')
      if (mode === 'lasso') notify('圈住素材中心，松开后创建参考区域')
      break
    case 'makeArea':
      hideMenus()
      openArea()
      break
    default:
      return false
  }
  return true
}
IP.onclick = (e) => {
  const trigger = e.target.closest('[data-do]')
  if (!trigger) return
  const [cmd, id] = trigger.dataset.do.split(':')
  if (referenceDo(cmd, id, trigger)) return
  const r = regions().find((a) => a.id === id)
  switch (cmd) {
    case 'close':
      closeIdeas()
      break
    case 'theme':
      setIdeaTheme(id, true)
      closeIdeas()
      break
    case 'rank': {
      markChanges(() =>
        pickedIdeas().forEach((n) => {
          n.omit = !included(n)
          n.weight = +id
        }),
      )
      closeIdeas()
      break
    }
    case 'label':
      assignTag(trigger.dataset.t, trigger.getAttribute('aria-pressed') === 'true')
      break
    case 'addTag':
      assignTag($('#customTag').value)
      break
    case 'selectionOnly':
      sel = regionDraft.ids.slice()
      closeIdeas()
      refresh()
      break
    case 'saveArea':
    case 'askArea':
      saveArea(cmd === 'askArea')
      break
    case 'dissolve': {
      const rid = editLoop
      closeIdeas()
      markChanges(() => (S.regions = regions().filter((r) => r.id !== rid)))
      notify('已解散区域，保留全部素材')
      break
    }
    case 'tone':
      regionDraft.color = +id
      $$('.areaPalette button').forEach((b) => b.setAttribute('aria-pressed', String(b === trigger)))
      $('#loopPreview').style.setProperty('--loopColor', regionHues[id])
      break
    case 'area':
      editArea(r)
      break
    case 'only':
      if (r) {
        closeIdeas()
        chosenArea = r.id
        sel = r.ids.slice()
        refresh()
        openAI()
        promptBox.focus()
      }
      break
    case 'locate':
      closeIdeas()
      focusObject(id)
      break
    case 'weight':
      closeIdeas()
      focusObject(id)
      weightMenu()
      break
    case 'include':
    case 'toggleAll': {
      const prev = IP.scrollTop
      const on = !S.nodes.every(included)
      markChanges(() => {
        if (cmd === 'include') setInclude(by(id), !included(by(id)))
        else S.nodes.forEach((n) => setInclude(n, on))
      })
      showLens()
      IP.scrollTop = prev
      break
    }
    case 'outline':
      closeIdeas()
      sel = []
      refresh()
      ask('按权重整理全部想法与参考方向')
      break
  }
}
IP.oninput = (e) => {
  if (e.target.matches('[data-dim]')) e.target.nextElementSibling.textContent = e.target.value + '%'
  if (e.target.id === 'customTag') {
    tagQuery = e.target.value
    $$('.ideaChips button').forEach(
      (b) =>
        (b.hidden = !b.dataset.t.toLowerCase().includes(tagQuery.trim().replace(/^#/, '').toLowerCase())),
    )
  }
}
$('#flags').onclick = (e) => {
  const f = e.target.closest('[data-flag]')
  if (!f || mode !== 'select') return
  const id = f.dataset.flag
  const action = e.target.closest('.flagUse')
    ? 'setIntent'
    : e.target.closest('.flagTag')
      ? 'setTags'
      : 'setWeight'
  hideMenus()
  sel = [id]
  selectedLink = -1
  refresh()
  ideaAction(action)
}
function handleIdeaKey(e) {
  if (e.key === 'Escape' && (pane || g?.kind === 'lasso' || mode === 'lasso')) {
    e.preventDefault()
    if (g?.kind === 'lasso') {
      g = null
      touches.clear()
      clearLasso()
    }
    if (pane) closeIdeas()
    else tool('select')
    return true
  }
  if (!IP.contains(e.target)) return false
  if (e.key === 'Enter' && e.target.id === 'relationNote') {
    e.preventDefault()
    saveRelation()
    return true
  }
  if (e.key === 'Enter' && e.target.matches('input[type=text],input:not([type])')) {
    e.preventDefault()
    if (e.target.id === 'customTag') assignTag(e.target.value)
    if (e.target.id === 'areaName') saveArea(false)
  }
  return true
}
document.addEventListener(
  'pointerdown',
  (e) => {
    if (lensView && e.target.closest('.node,#regionsBar,#edges')) lensView.active = false
    if (pane && !e.target.closest('#ideaPopup,#objectMenu .intentTool,#ideaHead,#flags')) closeIdeas()
  },
  true,
)
new ResizeObserver(() => {
  if (pane) placeIdeaPopup()
}).observe(B)
