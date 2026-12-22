// Intent and relationships belong to the idea board, not downstream engineering data.
Object.assign(glyphs, {
  RefAim:
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  SwapDir: '<path d="M4 8h16l-4-4m4 12H4l4 4"/>',
  AxisLink:
    '<path d="M7 12h10m-3-3 3 3-3 3"/><circle cx="4" cy="12" r="2.5"/><circle cx="20" cy="12" r="2.5"/>',
  MeshGrid: '<path d="M12 2 2 8v9l10 5 10-5V8L12 2Zm0 20V12L2 8m10 4 10-4M7 5l10 5v9M17 5 7 10v9"/>',
})
const uses = [
  ['直接采用', '作为方案的一部分', 'Check'],
  ['参考借鉴', '只提取指定特征', 'RefAim'],
  ['探索延伸', '生成其他可能性', 'Sparkles'],
  ['反面案例', '明确需要避开的做法', 'X'],
  ['背景资料', '帮助理解，不转成需求', 'FileText'],
  ['待验证', '作为假设，先验证再采用', 'CircleHelp'],
]
const verbs = ['关联', '依赖', '实现', '补充', '冲突', '替代']
const focusOptions = [
  '功能逻辑',
  '使用场景',
  '操作方式',
  '结构装配',
  '尺寸布局',
  '材料工艺',
  '成本控制',
  '技术方案',
  '外观风格',
]
const reciprocal = (name) => ['关联', '冲突', '替代'].includes(name)
const relationName = (link) => link?.[4] || '关联'
const refName = (n) => n?.title?.trim() || '未命名素材'
const useOf = (n) => n.intent || (n.strength ? '参考借鉴' : '意图未指定')
const relationText = (r) =>
  refName(by(r[0])) + ' ' + (reciprocal(relationName(r)) ? '↔' : '→') + ' ' + refName(by(r[1]))
const edgesOf = (nodes) => {
  const ids = new Set(nodes.map((n) => n.id))
  return S.links.filter((r) => ids.has(r[0]) && ids.has(r[1]))
}
const unitText = (n) => (n?.model?.unit === 'mm' ? 'mm' : '模型单位')
function modelFacts(n) {
  const info = n.model
  if (!info) return ''
  return (
    info.format +
    ' · 整体包围盒 ' +
    info.size.join(' × ') +
    ' ' +
    unitText(n) +
    ' · ' +
    info.count +
    ' 个网格' +
    (n.part
      ? ' · 仅参考 ' +
        n.part.name +
        (n.part.size ? '，零件包围盒 ' + n.part.size.join(' × ') + ' ' + unitText(n) : '')
      : '') +
    (info.unit === 'mm' ? '' : ' · 原文件未声明长度单位')
  )
}
function updateReadout() {
  const el = $('#aiReadout')
  el.hidden = stage !== 'canvas' || !S.nodes.length
  if (el.hidden) return
  const nodes = activeIdeas(),
    links = edgesOf(nodes)
  const local = sel.length ? selectedArea()?.name || '选区' : '画布'
  el.innerHTML =
    I('IdeaLens', 16) +
    '<span>' +
    esc(local) +
    ' · ' +
    (sel.length ? nodes.length + ' 项' : ideaGroups.count(nodes)) +
    (sel.length && links.length ? ' · ' + links.length + ' 条关系' : '') +
    '</span><b>预览引用</b>' +
    I('ChevronRight', 13)
  el.title = '查看本次对话使用的素材、意图和关系'
}
function intentMenu() {
  const nodes = pickedIdeas()
  if (!nodes.length) return
  const n = nodes[0]
  const value = nodes.every((m) => useOf(m) === useOf(n)) ? useOf(n) : ''
  const hasBoth = nodes.some(included) && !nodes.every(included)
  const same = nodes.every((m) => (m.intentNote || '') === (n.intentNote || ''))
  const examples = {
    model: '例如，只参考旋钮结构，忽略外壳尺寸。',
    picture: '例如，借鉴按键布局，不沿用配色。',
  }
  const visual = nodes.every((m) => m.type === 'picture') || nodes.some((m) => m.strength)
  const points = focusOptions
    .map((label, i) => {
      const count = nodes.filter((m) => m.focus?.includes(label)).length
      const status = count === nodes.length ? 'true' : count ? 'mixed' : 'false'
      return `<button data-do="point:${i}" aria-pressed="${status}">${label}${status === 'mixed' ? ' ±' : ''}</button>`
    })
    .join('')
  showIdeaPopup(
    'intent',
    lineTitle(
      '参考意图' +
        (nodes.length > 1
          ? ' · ' + nodes.length + ' 项'
          : n.part
            ? ' · ' + esc(n.part.name.slice(0, 16))
            : ''),
    ) +
      `<div class="useGrid">${uses.map(([u, txt, icon], i) => `<button data-do="usage:${i}" aria-pressed="${value === u}" title="${txt}">${I(icon, 15)}${u}</button>`).join('')}</div>
 <p id="usageHint">${uses.find((r) => r[0] === value)?.[1] || (value ? '选择希望 AI 如何使用这份素材' : '保留每项原有的用途')}</p>
 <fieldset class="focusSet"><legend>关注哪些方面 · 可多选</legend><div class="ideaChips">${points}</div></fieldset>
 <label for="useNote">给 AI 的说明</label>
 <textarea id="useNote" rows="2" maxlength="420" placeholder="${!same ? '留空保留各自说明' : examples[n.type] || '例如，保留单击功能，长按以后再做。'}">${esc(same ? n.intentNote || '' : '')}</textarea>
 ${visual ? `<details class="strength" ${value !== '参考借鉴' ? 'hidden' : ''}><summary>${I('SlidersHorizontal', 15)} 细化参考维度 ${I('ChevronDown', 14)}</summary><div class="intensity">${dimensions.map((d, i) => `<label>${d}<input type="range" min="0" max="100" step="5" data-dim="${i}" value="${n.strength?.[i] ?? 50}"><output>${n.strength?.[i] ?? 50}%</output></label>`).join('')}<button data-do="clearLevels">清除强度</button></div></details>` : ''}
 <label class="keepRef"><input id="includeRef" type="checkbox" ${nodes.every(included) ? 'checked' : ''}>纳入 AI 上下文</label>
 <div class="ideaFoot"><button data-do="applyAsk">${I('Sparkles', 15)} 应用并提问</button><button class="applyIdea" data-do="applyUse">应用</button></div>`,
  )
  $('#includeRef').indeterminate = hasBoth
  IP.dataset.sameNote = same ? 'yes' : 'no'
  IP.dataset.levels = ''
  IP.querySelectorAll('[data-dim]').forEach((c) =>
    c.addEventListener('input', () => (IP.dataset.levels = 'set')),
  )
  const sync = () => {
    IP.querySelector('[data-do=applyAsk]').disabled =
      !$('#includeRef').checked && !$('#includeRef').indeterminate
  }
  $('#includeRef').onchange = sync
  sync()
  const details = IP.querySelector('details')
  if (details) details.ontoggle = placeIdeaPopup
}
function applyUse(askNow) {
  const use = IP.querySelector('.useGrid [aria-pressed=true]')
  const useName = use ? uses[+use.dataset.do.split(':')[1]][0] : ''
  const note = $('#useNote').value.trim(),
    c = $('#includeRef')
  const values = $$('#ideaPopup input[data-dim]').map((e) => +e.value)
  markChanges(() =>
    pickedIdeas().forEach((n) => {
      if (useName) n.intent = useName
      const focus = new Set(n.focus || [])
      IP.querySelectorAll('.focusSet button[data-changed]').forEach((b) => {
        const name = focusOptions[Number(b.dataset.do.split(':')[1])]
        if (b.getAttribute('aria-pressed') === 'true') focus.add(name)
        else focus.delete(name)
      })
      if (focus.size) n.focus = [...focus]
      else delete n.focus
      if (note || IP.dataset.sameNote === 'yes') n.intentNote = note
      if (!c.indeterminate) setInclude(n, c.checked)
      if (IP.dataset.levels === 'clear') delete n.strength
      if (IP.dataset.levels === 'set' && useOf(n) === '参考借鉴') n.strength = values.slice()
    }),
  )
  closeIdeas()
  if (askNow) askSelection()
}
function askSelection() {
  openAI()
  if (!promptBox.value.trim()) promptBox.value = '按参考意图整理选区，指出冲突和待验证项。'
  composer()
  promptBox.focus()
}
function relationColor(ix) {
  if (ix === selectedLink) return 'var(--wireSelected)'
  const name = relationName(S.links[ix])
  return name === '冲突' ? 'var(--conflict)' : name === '替代' ? 'var(--alternate)' : 'var(--wire)'
}
function relationPaths(i, path, a, b, color) {
  const name = relationName(S.links[i])
  const directed = !reciprocal(name)
  const end = directed
    ? `<path d="M-9 -4.5L0 0l-9 4.5" transform="translate(${b.x} ${b.y}) rotate(${[90, 180, 270, 0][b.dir]})" fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/>`
    : ''
  return `<g><path d="${path}" stroke="${color}" stroke-width="${i === selectedLink ? 2.6 : 1.7}" fill="none" ${['冲突', '补充', '替代'].includes(name) ? 'stroke-dasharray="5 5"' : ''}/>
 <path data-edge="${i}" d="${path}" stroke="transparent" stroke-width="15" fill="none" style="pointer-events:stroke;cursor:pointer"/>
 ${(directed ? [a] : [a, b]).map((p) => `<circle cx="${p.x}" cy="${p.y}" r="4.4" stroke="${color}" stroke-width="1.8" fill="var(--ipanel)"/>`).join('')}${end}</g>`
}
function drawCaptions() {
  const target = $('#edgeCaptions')
  if (!target || B.hidden) return
  target.innerHTML = $$('#edges [data-edge]')
    .map((path) => {
      const k = +path.dataset.edge,
        r = S.links[k],
        name = relationName(r),
        p = path.getPointAtLength(path.getTotalLength() / 2)
      if (k !== selectedLink && S.boardEdition && z < .26) return ''
      if (k !== selectedLink && by(r[0])?.sheetGroup && by(r[1])?.sheetGroup && !r[5]) return ''
      if (k !== selectedLink && name === '关联' && !r[5] && by(r[0])?.journey && by(r[1])?.journey) return ''
      const txt = name === '关联' && !r[4] ? '关联' : name
      const title = relationText(r) + ' · ' + name + (r[5] ? ' · ' + r[5] : '')
      return `<button class="wireLabel ${k === selectedLink ? 'current' : ''}" style="left:${p.x}px;top:${p.y}px;--lc:${relationColor(k)}" title="${esc(title)}" aria-label="${esc(title)}" data-c="edge:${k}">${esc(txt)}${r[5] ? '<i></i>' : ''}</button>`
    })
    .join('')
}
function relationTools(i) {
  const r = S.links[i]
  return r
    ? btn('editRelation', I('AxisLink', 17) + esc(relationName(r)) + I('ChevronDown', 13), 'intentTool') +
        (reciprocal(relationName(r)) ? '' : bt('reverseEdge', 'SwapDir', '交换起点与终点')) +
        btn('askEdge', I('Sparkles', 16) + '引用两端', 'intentTool') +
        bt('deleteEdge', 'Trash2', '删除连线')
    : ''
}
function chooseEdge(i, open = false) {
  if (!S.links[i]) return
  hideMenus()
  mode = 'select'
  sel = []
  pair = ''
  selectedLink = i
  wire()
  refresh()
  if (open) edgeMenu()
}
function edgeMenu() {
  const r = S.links[selectedLink]
  if (!r) return
  showIdeaPopup(
    'relation',
    lineTitle('连线关系') +
      `<div class="relNodes"><b>${esc(refName(by(r[0])))}</b>${I('ArrowRight', 16)}<b>${esc(refName(by(r[1])))}</b></div>
 <div class="useGrid relGrid">${verbs.map((s, i) => `<button data-do="verb:${i}" aria-pressed="${s === relationName(r)}">${s}</button>`).join('')}</div>
 <p class="refHint" id="relHint"></p>
 <input id="relationNote" maxlength="120" aria-label="关系说明" placeholder="添加说明，例如两种方案只能二选一" value="${esc(r[5] || '')}">
 <div class="ideaFoot"><button data-do="flip">${I('SwapDir', 15)} 反向</button><button data-do="saveVerb" class="applyIdea">应用关系</button></div>`,
  )
  IP.dataset.reversed = '0'
  updateVerb()
}
function pendingLink() {
  const r = S.links[selectedLink].slice()
  r[4] = verbs[+IP.querySelector('.relGrid [aria-pressed=true]').dataset.do.split(':')[1]]
  r[5] = $('#relationNote').value.trim()
  return IP.dataset.reversed === '1' ? reverseOf(r) : r
}
function reverseOf([a, b, s, e, ...meta]) {
  return [b, a, e ?? null, s ?? null, ...meta]
}
function updateVerb() {
  const r = pendingLink()
  $('.relNodes').innerHTML =
    `<b>${esc(refName(by(r[0])))}</b><span>${reciprocal(r[4]) ? '↔' : '→'}</span><b>${esc(refName(by(r[1])))}</b>`
  $('#relHint').textContent = [
    '两项相关，可一起理解',
    '前者需要后者才能成立',
    '前者是实现后者的方式',
    '前者补充后者的要求',
    '两项可能矛盾，需要确认取舍',
    '两项是可替换的方案',
  ][verbs.indexOf(r[4])]
  IP.querySelector('[data-do=flip]').disabled = reciprocal(r[4])
  placeIdeaPopup()
}
function saveRelation() {
  const r = pendingLink()
  closeIdeas()
  if (JSON.stringify(r) !== JSON.stringify(S.links[selectedLink]))
    markChanges(() => (S.links[selectedLink] = r))
  wire()
  refresh()
}
function relationList(nodes) {
  const edges = edgesOf(nodes)
  return !edges.length
    ? ''
    : `<div class="contextTotal">素材关系 · ${edges.length}</div>${edges.map((e) => `<button class="edgeJump" data-do="jumpEdge:${S.links.indexOf(e)}"><em>${esc(relationName(e))}</em><span>${esc(relationText(e))}</span></button>`).join('')}`
}

function describeRelation(r) {
  const name = relationName(r)
  const verb =
    { 依赖: '依赖', 实现: '用于实现', 补充: '补充', 替代: '可替代', 冲突: '可能与', 关联: '关联' }[name] ||
    '关联'
  return (
    '「' +
    refName(by(r[0])) +
    '」' +
    verb +
    '「' +
    refName(by(r[1])) +
    '」' +
    (name === '冲突' ? '冲突' : '') +
    (r[5] ? ' · ' + r[5] : '')
  )
}
function summarizeReferences(nodes, scope) {
  return referenceReply(nodes, scope, true)
}
function referenceReply(nodes, scope, compact = false) {
  if (!nodes.length) return '当前范围没有可引用内容。请在 AI 上下文中勾选素材，或清空选区。'
  const ids = new Set(nodes.map((n) => n.id))
  const edges = edgesOf(nodes)
  const area = selectedArea()
  const areas = regions().filter(
    (r) => (!area || r.id === area.id) && r.ids.length && r.ids.every((id) => ids.has(id)),
  )
  const blocks = [
    compact
      ? '按权重整理了 ' + nodes.length + ' 项参考。'
      : scope + ' · ' + nodes.length + ' 项素材 / ' + edges.length + ' 条关系',
  ]
  nodes.forEach((n, k) => {
    if (compact) {
      const topic = n.focus?.length ? n.focus.join('、') : ''
      const advice = {
        直接采用: '纳入方案',
        背景资料: '仅作背景',
        反面案例: '避免沿用',
        参考借鉴: '仅借鉴',
        探索延伸: '继续探索',
        待验证: '先验证',
        意图未指定: '保留原意',
      }[useOf(n)]
      const what = n.part?.name || refName(n)
      const extra = []
      if (n.model) extra.push((n.part?.size || n.model.size).join(' × ') + ' ' + unitText(n))
      if (n.type === 'light') extra.push(S.sec + ' 秒')
      if (n.intentNote || (n.text && n.text.trim() !== n.title)) extra.push(n.intentNote || n.text.trim())
      if (tagSummary(n)) extra.push(tagSummary(n))
      blocks.push(
        '· ' +
          weightShort[weight(n)] +
          '　' +
          what +
          '\n' +
          (weight(n) === 0 ? '本轮不执行，保留作背景。' : advice + (topic ? ' · ' + topic : '')) +
          (extra.length ? '\n' + extra.join('\n') : ''),
      )
      return
    }
    const lines = [k + 1 + '. ' + refName(n) + '　' + weights[weight(n)] + ' · ' + useOf(n)]
    if (n.type === 'model') lines.push(modelFacts(n))
    if (n.type === 'light') lines.push('反馈时长 ' + S.sec + ' 秒')
    if (n.text?.trim() && n.type !== 'model' && n.text.trim() !== n.title) lines.push(n.text.trim())
    if (tagSummary(n)) lines.push(tagSummary(n))
    if (n.focus?.length) lines.push('关注｜' + n.focus.join('、'))
    lines.push(
      '用途｜' +
        (weight(n) === 0 ? '本轮不执行。' : '') +
        (uses.find((u) => u[0] === useOf(n))?.[1] || '保留原意，有疑问先确认') +
        (n.intentNote ? '。' + n.intentNote : ''),
    )
    blocks.push(lines.join('\n'))
  })
  if (areas.length)
    blocks.push(
      '参考区域\n' +
        areas
          .map(
            (r) =>
              '· ' +
              r.name +
              '（' +
              r.ids
                .filter((x) => ids.has(x))
                .map((x) => refName(by(x)))
                .join('、') +
              '）' +
              (r.note ? '　' + r.note : ''),
          )
          .join('\n'),
    )
  if (edges.length) blocks.push('素材关系\n' + edges.map((r) => '· ' + describeRelation(r)).join('\n'))
  if (compact && !sel.length && (S.guideStep != null || nodes.some((n) => n.ideaTopic)))
    blocks.splice(0, blocks.length, ideaGroups.overview(nodes, scope))
  const caution = []
  for (const r of edges) {
    const a = by(r[0]),
      b = by(r[1])
    if (r[4] === '冲突' && weight(a) && weight(b))
      caution.push('请确认「' + refName(a) + '」与「' + refName(b) + '」如何取舍。')
    if (r[4] === '依赖' && weight(a) && (!weight(b) || useOf(b) === '待验证'))
      caution.push(
        '「' +
          refName(b) +
          '」' +
          (!weight(b) ? '本轮暂缓' : '尚未验证') +
          '，请确认「' +
          refName(a) +
          '」能否继续。',
      )
  }
  for (const n of nodes)
    if (weight(n) > 0 && useOf(n) === '待验证') caution.push('验证「' + refName(n) + '」后再决定是否采用。')
  if (caution.length) blocks.push('待确认\n' + caution.join('\n'))
  if (compact) blocks.push('本地演示 · 依据画布标注整理')
  return blocks.join('\n\n')
}
function previewRefs() {
  hideMenus()
  const nodes = activeIdeas(),
    scope = selectedArea()?.name || (sel.length ? '选区' : '画布')
  const text = referenceReply(nodes, scope)
  const grouped = !sel.length && nodes.length
  pop(
    'AI 引用预览',
    `<p>以下是本次引用的内容。图片仅引用文字说明，3D 模型会附上尺寸和选中的零件信息。原文件保留在本机。</p>
 ${grouped ? '<pre class="topicPreview">' + esc(ideaGroups.overview(nodes, scope)) + '</pre><details class="topicLinks"><summary>查看完整引用与关系</summary>' : ''}
 <pre id="referenceText">${esc(text)}</pre>${grouped ? '</details>' : ''}
 <div class="refActions">${btn('copyRefs', I('Copy', 15) + '复制参考内容', 'pill')}${btn('askRefs', I('Sparkles', 15) + '整理参考', 'main')}</div><small id="refResult">本地演示 · 可复制给其他 AI 使用</small>`,
    'refPanel',
  )
  $('#modal [data-c=askRefs]').disabled = !nodes.length
}
function referenceAction(c, id) {
  switch (c) {
    case 'modelEntry':
      modelEntry()
      break
    case 'choose3D':
      $('#pickModel').click()
      break
    case 'demo3D':
      importDemo()
      break
    case 'viewModel':
      openModel(id)
      break
    case 'edge':
      chooseEdge(+id, true)
      break
    case 'editRelation':
      if (pane === 'relation') closeIdeas()
      else edgeMenu()
      break
    case 'askEdge': {
      const r = S.links[selectedLink]
      if (!r) return true
      if (!r.slice(0, 2).every((k) => included(by(k)))) {
        notify('连线两端都需要纳入 AI 上下文')
        break
      }
      tool('select')
      sel = r.slice(0, 2)
      wire()
      refresh()
      askSelection()
      break
    }
    case 'reverseEdge':
      if (S.links[selectedLink]) {
        hideMenus()
        markChanges(() => (S.links[selectedLink] = reverseOf(S.links[selectedLink])))
        wire()
        refresh()
      }
      break
    case 'referencePreview':
      previewRefs()
      break
    case 'copyRefs': {
      const field = $('#referenceText'),
        range = new Range()
      if (field.closest('details')) field.closest('details').open = true
      range.selectNodeContents(field)
      window.getSelection().removeAllRanges()
      window.getSelection().addRange(range)
      let copied = false
      try {
        copied = document.execCommand('copy')
      } catch {}
      $('#refResult').textContent = copied ? '已复制，可粘贴到 AI 对话。' : '内容已选中，按 Ctrl+C 复制。'
      break
    }
    case 'askRefs':
      closePanel()
      ask('按参考意图整理当前素材、关系和待验证项。')
      break
    default:
      return false
  }
  return true
}
function referenceDo(cmd, id, trigger) {
  switch (cmd) {
    case 'point':
      trigger.dataset.changed = 'yes'
      trigger.setAttribute('aria-pressed', trigger.getAttribute('aria-pressed') !== 'true')
      trigger.textContent = focusOptions[id]
      break
    case 'usage':
      $$('.useGrid button').forEach((b) => b.setAttribute('aria-pressed', b === trigger))
      $('#usageHint').textContent = uses[id][1]
      if (IP.querySelector('details')) IP.querySelector('details').hidden = +id !== 1
      placeIdeaPopup()
      break
    case 'clearLevels':
      IP.dataset.levels = 'clear'
      $$('#ideaPopup [data-dim]').forEach((input) => {
        input.value = 50
        input.nextElementSibling.textContent = '—'
      })
      break
    case 'applyAsk':
    case 'applyUse':
      applyUse(cmd === 'applyAsk')
      break
    case 'verb':
      $$('.relGrid button').forEach((b) => b.setAttribute('aria-pressed', b === trigger))
      updateVerb()
      break
    case 'flip':
      IP.dataset.reversed = IP.dataset.reversed === '1' ? '0' : '1'
      updateVerb()
      break
    case 'saveVerb':
      saveRelation()
      break
    case 'jumpEdge':
      closeIdeas()
      chooseEdge(+id, true)
      break
    case 'previewAll':
      closeIdeas()
      previewRefs()
      break
    default:
      return false
  }
  return true
}
