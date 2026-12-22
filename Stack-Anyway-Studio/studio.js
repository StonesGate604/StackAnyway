// Project store. Revisions contain product decisions. The conversation belongs to the project.
const W = $('#workspace'),
  D = $('#modal'),
  clone = structuredClone
const roles = ['项目助理', '工业设计师', '硬件工程师', '固件工程师', '结构工程师', '交付专家', '软件工程师']
const roleIcon = ['Lightbulb', 'Palette', 'Cpu', 'CodeXml', 'Box', 'Package', 'CodeXml']
const contents = ['交互方案', '信号时序', 'feedback.ts', '版本说明'],
  fileIcons = ['Layers', 'Workflow', 'CodeXml', 'GitBranch']
const fields = {
  sec: ['反馈时长', '秒', 0.5, 5, 0.5],
  pin: ['指示灯引脚', '', 1, 21, 1],
  wall: ['外壳壁厚', 'mm', 1, 4, 0.1],
}
let library = {},
  pid = 'p' + uid++,
  messages = [],
  eng = 1,
  signal = 1,
  brief = 0,
  shipDoc = 0,
  roleOverride = null,
  refIds = S.refs.slice(),
  action = null,
  dispose = () => {},
  snapshotId = 0
const stamp = () =>
  new Date().toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
function loadProject(id) {
  guide.resetUI()
  desktopSpace.finish()
  closeIdeas()
  const p = library[id]
  pid = id
  projectReach = savedReach(p)
  stopApprovalCue()
  S = clone(p.data)
  initHistory(p)
  restoreRooms(p)
  chatCache = ''
  sel = []
  selectedLink = -1
  $('#prompt').value = $('#startPrompt').value = ''
  hist = []
  future = []
  sel = []
  refIds = S.refs.slice()
  eng = 1
  brief = shipDoc = 0
  signal = 1
  roleOverride = null
  mode = 'select'
  pair = ''
  $('#prompt').value = ''
}
// Always start on the empty idea board. Restoring the library is independent
// of opening a specific project, including projects saved by older versions.
const emptyDraft = JSON.stringify(S)
try {
  const data = JSON.parse(localStorage.getItem(storage))
  if (data?.library) {
    const { media } = data
    for (const p of Object.values(data.library)) {
      for (const view of [p.data, ...(p.snaps || []).map((s) => s.data)]) {
        if (media) for (const n of view.nodes) if (typeof n.src === 'number') n.src = media[n.src]
        if (!data.projectNameVersion && view.blankStart && view.title === '项目 AI')
          view.title = defaultProjectTitle
      }
    }
    library = data.library
    while (library[pid]) pid = 'p' + uid++
  }
} catch {}
function save() {
  storeRoom()
  // Merely viewing the welcome screen or opening a saved project must not
  // create a new empty project or overwrite an earlier unnamed draft.
  if (
    !library[pid] &&
    !snaps.length &&
    !Object.values(agentRooms).some(room => room.messages.length || room.threads.length) &&
    !S.nodes.length &&
    JSON.stringify(S) === emptyDraft
  ) {
    $('#cloud').innerHTML = I('CloudCheck', 17)
    $('#cloud').title = '开始编辑后自动保存到本机'
    return
  }
  library[pid] = {
    data: clone(S),
    reach: projectReach,
    lastDemoView: isRobo()?demoDeck.location():undefined,
    archUnlocked: !!(library[pid]?.archUnlocked || S.archUnlocked),
    snaps,
    versionHead,
    agentRooms,
    plans,
    updated: stamp(),
    savedAt: Date.now(),
  }
  writeLibrary()
}
function writeLibrary() {
  try {
    const media = []
    localStorage.setItem(
      storage,
      JSON.stringify({ library, pid, media, projectNameVersion: 1 }, (k, v) => {
        if (k !== 'src' || typeof v !== 'string') return v
        let i = media.indexOf(v)
        return i < 0 ? media.push(v) - 1 : i
      }),
    )
    $('#cloud').innerHTML = I('CloudCheck', 17)
    $('#cloud').title = '已保存到本机'
  } catch {
    $('#cloud').innerHTML = I('CircleHelp', 17)
    $('#cloud').title = '浏览器存储空间不足'
    notify('本机存储不可用，当前修改仅在本次打开期间保留')
  }
}
function affectsDesign(id) {
  return (
    refIds.includes(id) ||
    id === 'a' ||
    id === 'c' ||
    (S.blankStart && !refIds.length && S.nodes.find((n) => n.text)?.id === id)
  )
}
function invalidate() {
  // Revising a specification invalidates this release only.
  if (S.confirmed || S.test) {
    S.rev++
    S.confirmed = false
    S.test = ''
    S.note = ''
    S.reason = '更新方案与素材'
  }
}
// The product revision (v1, v2…) is independent of the project's checkpoint number.
let versionHead = null
const checkoutHistory = new WeakMap()
const currentSnapshot = () => snaps.find(s => s.seq === versionHead)
const branchTip = s => s.branch != null && snaps.find(v => v.branch === s.branch) === s
function initHistory(project) {
  snaps = project.snaps || []
  // Older saves had no parent references. Only use the latest as a starting point.
  snaps.forEach((s, i) => {
    if (s.seq != null) return
    s.seq = snaps.length - i
    if (!i) Object.assign(s, { branch: 0, name: '主线' })
  })
  versionHead = project.versionHead ?? snaps[0]?.seq ?? null
}
function nextBranchName() {
  let i = 1
  while (snaps.some(s => s.name === '分支 ' + i)) i++
  return '分支 ' + i
}
function snapshot(label = '手动保存', forkName = '', keep = null, merge = null) {
  const base = currentSnapshot()
  const seq = (snaps[0]?.seq || 0) + 1
  // A checkout followed by undo can also put us behind an existing tip.
  const fork = forkName || (base && !branchTip(base) ? nextBranchName() : '')
  snaps.unshift({
    time: stamp(), data: clone(S), id: Date.now() + snapshotId++, label, seq,
    ...(merge && {merge}), parent: versionHead, branch: fork ? seq : base?.branch ?? 0,
    name: fork || base?.name || '主线',
  })
  versionHead = seq
  if (snaps.length > 18) {
    // Prefer retaining branch tips and fork points. Never invent a replacement parent.
    const oldest = [...snaps].reverse().filter(s => s.seq !== keep && s.seq !== versionHead && (!merge || s.seq !== base?.seq))
    const ancestor = s => s.via ?? s.parent
    const drop = oldest.find(s => !branchTip(s) && snaps.filter(t => ancestor(t) === s.seq || t.merge?.from === s.seq).length < 2)
      || oldest.find(s => !branchTip(s)) || oldest[0]
    // Keep the actual source number. A dashed edge can skip expired intermediates.
    for (const child of snaps) {
      if (ancestor(child) === drop.seq) child.via = ancestor(drop) ?? null
    }
    snaps = snaps.filter(s => s !== drop)
  }
  save()
}
function undo(back = true) {
  const [src, dst] = back ? [hist, future] : [future, hist]
  if (!src.length) return
  const target = src.pop()
  if (checkoutHistory.has(target)) {
    checkoutHistory.set(S, versionHead)
    versionHead = checkoutHistory.get(target)
    checkoutHistory.delete(target)
  }
  dst.push(S)
  S = target
  selectedLink = -1
  hideMenus()
  sel = []
  refIds = S.refs.slice()
  closePanel()
  redraw()
  notify(back ? '已撤销' : '已重做')
}
function getRole() {
  return roleOverride ?? workspaceRole()
}
const state = (s = S) =>
  s.test === 'ok' ? (s.caseId==='robocam-v1'?'模拟通过':'已验证') : s.test === 'fail' ? '待修正' : s.confirmed ? '待验证' : '方案草稿'
const version = () => `v${S.rev} · ${state()}`,
  ms = () => Math.round(S.sec * 1000)
const label = () =>
  by('a')?.title || (isRobo()?'任务完成提醒':S.blankStart ? S.nodes.find((n) => n.text)?.title || S.title : '单击反馈')
const refs = () => S.nodes.filter((n) => refIds.includes(n.id))
const source = () =>
  refs()
    .map((n) => n.text || n.title)
    .join('\n') ||
  (isRobo()?'尚未引用需求':S.blankStart ? S.nodes.find((n) => n.text)?.text || '还没有引用素材' : '按下按钮后，指示灯亮起。')
const status = () => `<span class="status ${S.test}"><i></i>${version()}</span>`
const arrow = (t, ico = 'ArrowRight') => t + I(ico, 16)
const titleRow = (t, c) => `<div class="row"><h3>${t}</h3>${c || ''}</div>`
const sub = (s) => `<small>${s}</small>`
const pairLine = (name, val) => `<div class="kv"><span>${name}</span><b>${val}</b></div>`
const item = (a, ico, t, d = '', on = false, marker = 'ChevronRight') =>
  btn(
    a,
    I(ico, 19) + `<span>${t}${d ? sub(d) : ''}</span>` + (marker ? I(marker, 16) : ''),
    'entry' + (on ? ' on' : ''),
  )
function updateAdvanceButtons(needsIdea) {
  for (const button of [$('#next'), $('#quickNext')]) {
    button.disabled = needsIdea
    if (needsIdea) button.title = '先在画布上添加一个想法'
    else button.removeAttribute('title')
  }
}
function syncChrome() {
  const ix = stages.indexOf(stage),
    r = getRole()
  document.body.dataset.phase = stage
  if (rcLab.active()) agentRooms.desktop ??= emptyRoom()
  syncNavigation(ix, eng)
  prd.syncStage()
  demoDeck.sync()
  renderNextAction()
  $('#quickChat').innerHTML = portrait(r, 'tiny') + roles[r]
  $('#prompt').placeholder = [
    sel.length ? '围绕选中内容提问…' : S.nodes.length ? '和 AI 讨论画布上的想法…' : '说说你想做的产品…',
    '调整方案，或检查验收条件…',
    '改成 1 秒会影响哪些文件？',
    '检查交付包还缺什么…',
  ][ix]
  if (eng === 4 && stage === 'engine') $('#prompt').placeholder = '讨论桌面端预览和交互…'
  if(rcLab.active()) $('#prompt').placeholder = ['询问信号路径或调整时长…','检查选中元件或网络…','讨论选中的代码行…','检查零件与装配关系…','讨论表情和桌面提醒…'][eng]
  updateAssistant()
  updateMenu()
}
function closePanel() {
  if (D.open) D.close()
  panel.innerHTML = ''
  action = null
  if (newNodeId) {
    const id = newNodeId
    newNodeId = null
    if (by(id)) undo()
  }
}
function pop(title, html, kind = '') {
  D.className = kind
  panel.innerHTML = `<div class="row modalTop"><h2 id="panelTitle">${title}</h2>${bt('close', 'X', '关闭')}</div>${html}`
  if (!D.open) D.showModal()
  panel.scrollTop = 0
}
function redraw(reset = false) {
  // Undo, restore and edits can all put the current screen beyond this revision.
  const limit = unlockedStage()
  if (stages.indexOf(stage) > limit) {
    stage = stages[limit]
    roleOverride = null
    reset = true
  }
  dispose()
  dispose = () => {}
  pause()
  preview = 0
  B.hidden = stage !== 'canvas'
  W.hidden = !B.hidden
  W.className = stage
  prd.prepare()
  render()
  if (!B.hidden && (reset || firstFit)) {
    fit()
    firstFit = false
  }
  W.innerHTML =
    stage === 'canvas'
      ? ''
      : stage === 'design'
        ? designPage()
        : stage === 'engine'
          ? engineering()
          : delivery()
  if(rcLab.active()) dispose=rcLab.mount()
  else if (stage === 'engine') rcLab.progress()
  else if(prd.active()) dispose=prd.mount()
  else if (stage === 'design') scaleReview()
  if ($('#model')) {
    dispose = window.mountRobot($('#model'), S.wall, eng === 3,isRobo())
  }
  if (reset) W.scrollTop = 0
  save()
}
let firstFit = true
function go(next) {
  const blocked = lockedReason(next)
  if (blocked) return notify(blocked)
  const changed = stage !== next
  if (changed) { guide.resetUI(); stopApprovalCue() }
  if (changed) {
    closeIdeas()
    if (mode === 'lasso') mode = 'select'
  }
  const pendingRefs =
    next === 'design' && stage === 'canvas'
      ? sel.filter((k) => by(k) && included(by(k)) && by(k).type !== 'light' && !refIds.includes(k))
      : []
  if (changed) {
    roleOverride = null
    if (narrow.matches && chatVisible()) toggleAI()
    selectedLink = -1
  }
  if (changed) {
    $('.hint').textContent = ''
    clearTimeout(hideTimer)
  }
  stage = next
  closePanel()
  redraw(changed && next === 'canvas')
  if (pendingRefs.length) openRefs(pendingRefs)
  if (changed) {
    W.scrollTop = 0
    W.querySelector('.page')
      ?.getAnimations()
      .forEach((a) => a.play())
  }
}
function nav(next) {
  if (next === stage) return
  if (stages.indexOf(stage) > stages.indexOf(next)) {
    action = () => go(next)
    pop(
      '回到' + phases[stages.indexOf(next)] + '前保存版本？',
      `<div class="snapshot">${status()}<b>${esc(label())} · ${S.sec} 秒</b></div>
 <p>保存后可以随时对比或恢复。返回查看不会改变当前参数，修改已确认的方案后需要重新验证。</p>` +
        btn('keep', '保存版本并返回') +
        btn('continue', '直接返回', 'wide') +
        btn('close', '取消', 'quiet'),
    )
  } else go(next)
}
function startDesign() {
  if (stage !== 'canvas' || !hasIdea()) return
  if (guide.active()) {
    guide.pauseDemo()
    return playApprovalCue(() => {
      if (!guide.active()) return
      journeyBoard.fold(S)
      sel = []; hist = []; future = []
      enterDesign()
    })
  }
  enterDesign()
}
function enterDesign() {
  if (!unlockedStage()) S.handoff = 'design'
  projectReach = Math.max(1, projectReach)
  go('design')
}
function approve() {
  if(prd.action())return
  if (stage !== 'design' || !hasIdea()) return
  if (unlockedStage() < 2) return playApprovalCue(enterEngineering)
  enterEngineering()
}
function enterEngineering() {
  if (!S.confirmed) {
    remember()
    projectReach = Math.max(2, projectReach)
    S.handoff = 'engine'
    S.refs = refIds.filter(by)
    S.confirmed = true
    snapshot('设计确认')
  }
  go('engine')
}
function scaleReview() {
  const e = $('.stageScreen')
  if (e) e.querySelector('.screen').style.zoom = e.clientWidth / 526
}
function designPage() {
  if(prd.active())return prd.page()
  const engineeringLink = (command, label) => {
    const hint = lockedReason('engine')
    return hint
      ? `<button class="flat" type="button" disabled title="${hint}">${label}</button>`
      : btn(command, label + I('ArrowUpRight', 13), 'flat')
  }
  const card = (i, h, t, body) => `<section class="dfile d${i} ${i === brief ? 'open' : ''}">
 ${btn('brief:' + i, `<span>${I(['FileText', 'Activity', 'CircleCheck'][i], 16)}${h}</span><strong>${t}</strong>` + I('ChevronDown', 17), 'folderTitle')}
 ${brief === i ? `<div class="filebody">${body}</div>` : ''}</section>`
  let left =
    card(
      0,
      '需求来源',
      refs().length + ' 项引用',
      `<p>${esc(isRobo()?source().replaceAll('\n',' ').replace('场景概念图 ', '场景概念图。 '):source())}</p>${btn('refs', '编辑引用' + I('PenLine', 14), 'inline')}`,
    ) +
    card(
      1,
      '交互行为',
      isRobo()?`微笑 ${S.sec} 秒后待机`:`亮起 ${S.sec} 秒后熄灭`,
      `<p>${isRobo()?'电脑端立即显示任务名，双眼微笑后恢复待机。多项任务连续完成时，表情依次播放。':'按钮按下时立即点亮。期间再次单击，重新计时。'}</p>${btn('duration', '编辑时长' + I('SlidersHorizontal', 15), 'inline')}`,
    ) +
    card(
      2,
      '验收条件',
      '3 项检查',
      `<p>${isRobo()?'及时显示完成的任务名<br>不发声，不切换窗口<br>微笑 '+S.sec+' 秒后恢复待机':'单击后立即亮起<br>保持 '+S.sec+' 秒，重复单击重新计时<br>到时自动熄灭，等待下一次触发'}</p>${btn('play', '播放时序' + I('Play', 14), 'inline')}`,
    )
  return `<div class="page plan"><div class="planInfo"><div class="eyebrow">${I('Sparkles', 15)} ${S.confirmed ? '已确认' : 'AI 草稿'} <i></i> 交互方案</div>
 <div class="row"><h1>${esc(label())}</h1>${bt('history', 'History', '版本记录')}</div>
 <div class="folders">${left}</div>
 <div class="scope">${I('Link2', 15)} ${S.confirmed ? '已同步到' : '确认后同步到'} ${engineeringLink('graph', '信号时序')} ${engineeringLink('firmware', '固件')}</div>
 </div><div class="stageScreen">${screen()}</div></div>`
}
function openRefs(pending = []) {
  pop(
    '引用素材',
    '<p>只把勾选的内容写入方案，其他探索留在画布上。</p>' +
      S.nodes
        .filter((n) => n.type !== 'light')
        .map(
          (n) =>
            `<label class="tick"><input type="checkbox" name="ref" value="${n.id}" ${refs().includes(n) || pending.includes(n.id) ? 'checked' : ''}><span>${esc(n.title)}${sub(esc((n.text || '图片').slice(0, 52)))}</span></label>`,
        )
        .join('') +
      btn('saverefs', '更新引用') +
      btn('canvas', '返回画布', 'wide'),
  )
}
function firmware() {
  if(isRobo())return roboCode()
  return `// ${label().replace(/[\n\r]/g, ' ')} · v${S.rev}
const LED_PIN = ${S.pin};
const DURATION_MS = ${ms()};
let reset: ReturnType<typeof setTimeout>;

export function onClick(write: (pin: number, on: boolean) => void) {
  clearTimeout(reset);
  write(LED_PIN, true);
  reset = setTimeout(() => {
    write(LED_PIN, false);
  }, DURATION_MS);
}`
}
const codeView = (sourceCode = firmware()) =>
  `<pre class="source">${sourceCode
    .split('\n')
    .map(
      (s, i) =>
        `<code><i>${i + 1}</i>${
          i
            ? esc(s)
                .replace(/\b(const|let|function|export|typeof|number|boolean|void)\b/g, '<em>$1</em>')
                .replace(/(?<!&#)\b(\d+|true|false)\b/g, '<b>$1</b>')
            : esc(s)
        }</code>`,
    )
    .join('')}</pre>`
function parts() {
  if(isRobo())return '<div class="parts">'+roboParts().map(([ic,t,v,b],i)=>btn('rcPart:'+i,I(ic,20)+'<span>'+t+sub(v)+'</span><b>'+b+'</b>'+I('ChevronRight',15),'entry')).join('')+'</div>'
  return `<div class="parts">${[
    ['Cpu', 'ESP32-S3', '主控制器', 'USB-C'],
    ['MousePointer2', '轻触开关', '输入', 'GPIO 0'],
    ['Lightbulb', 'RGB 指示灯', '输出', 'GPIO ' + S.pin],
    ['Monitor', 'OLED 屏幕', '显示', 'I²C'],
    ['Box', '一体式外壳', '结构', S.wall + ' mm'],
  ]
    .map(([ic, t, v, b], i) =>
      btn(
        ['pin', 'signal:0', 'pin', 'display', 'wall'][i],
        `${I(ic, 20)}<span>${t}${sub(v)}</span><b>${b}</b>${I('ChevronRight', 15)}`,
        'entry',
      ),
    )
    .join('')}</div>`
}
function engineering() {
  if(rcLab.active())return rcLab.render()
  let big = eng === 3
  const preview = `<div class="viewer"><div id="model" aria-label="可旋转的设备三维预览"></div><div class="modeltop"><span>${I('Box', 15)} ${isRobo()?'RoboCam · 结构示意':'3D 预览'}</span>${bt(big ? 'tab:1' : 'tab:3', big ? 'PanelsTopLeft' : 'Maximize2', big ? '返回硬件' : '打开结构编辑器')}</div><div class="modelbtm">${bt('spin', 'RotateCcw', '重置视角', 'icon', 16)}<small>拖动旋转</small>${bt('play', 'Play', isRobo()?'模拟任务完成':'模拟单击', 'play', 16)}</div></div>`
  const p = [
          ['', ''],
          isRobo()?['双眼灯板','72 颗 RGB 灯','rcPart:1']:['输出引脚', 'GPIO ' + S.pin, 'pin'],
          ['DURATION_MS', ms() + ' ms', 'duration'],
          ['外壳壁厚', S.wall.toFixed(1) + ' mm', 'wall'],
          ['桌面预览时长', S.sec.toFixed(1) + ' 秒', 'duration'],
        ][eng]
  return `<div class="page bench">
 <aside class="files"><h3>项目文件</h3>
 ${item('design', 'Layers', '交互方案', '', false, '')}${item('firmware', 'FileText', 'feedback.ts', '', eng === 2, '')}${item('check', 'CircleCheck', '验证记录', '', false, '')}
 <div class="bottomNav">${item('history', 'GitBranch', '项目版本', 'v' + S.rev)}</div></aside>
 <section class="editor"><div class="edTitle"><div><div class="editorName"><h1>${[esc(label()), '硬件清单', 'feedback.ts', '外壳与装配', 'desktop.ts'][eng]}</h1>${status()}</div><p>${['选择节点，查看参数和关联文件。', '5 个组件 · 选择组件查看接口与约束。', isRobo()?'表情控制示意代码，供模拟评审。':'由交互方案生成，可调整时长与输出参数。', '拖动模型旋转视角，检查设备外观。', isRobo()?'状态条即时更新，完成表情排队播放。':'在电脑端模拟单击反馈，时长与固件保持一致。'][eng]}</p></div>
 ${eng === 4 ? bt('play', 'Play', isRobo()?'模拟任务完成':'模拟单击') : eng === 2 ? bt('copy', 'Copy', '复制代码') : ''}</div>
 ${['', parts(), codeView(), big ? preview : '', eng === 4 ? codeView(desktopCode()) : ''][eng]}${rcLab.monitor()}</section>
 <aside class="props">${big ? '' : preview}<div class="propInfo"><h5>${p[0]}</h5>
 <div class="row param"><b>${p[1]}</b>${isRobo()&&['tab:1','rcPart:1'].includes(p[2])?btn(p[2],'查看灯板','pill'): btn(p[2], I('SlidersHorizontal', 16) + '调整', 'pill')}</div>
 <h5>引用与依赖</h5>${item('design', 'Layers', '交互方案', esc(label()))}${item(eng === 2 ? 'graph' : 'firmware', eng === 2 ? 'Workflow' : 'CodeXml', eng === 2 ? '反馈逻辑' : 'feedback.ts', ms() + ' ms · GPIO ' + S.pin)}
 ${item('check', 'CircleCheck', '验收条件', state())}
 ${btn('check', arrow('验证方案', 'Play'), 'main')}</div></aside></div>`
}
function delivery() {
  const docs = [
    S.sec + ' 秒 · ' + esc(label()),
    isRobo()?'桌面事件 / 表情 / 双眼灯板':'输入 / 计时 / 输出',
    ms() + ' ms · GPIO ' + S.pin,
    'v' + S.rev + ' · ' + state(),
  ]
  const good = S.test === 'ok',
    needsFix = S.test === 'fail',
    count = S.files.filter(Boolean).length
  return `<div class="page shipment"><div class="shipHead"><div><div class="eyebrow">${I('Package', 15)} 交付工作区</div><h1>${esc(S.title)}</h1></div>${btn('history', I('History', 16) + ' 版本记录', 'pill')}</div>
 <div class="shipping"><section class="packing"><div class="row"><h2>交付清单</h2>${sub(count + ' / 4 项已选')}</div>
 ${contents.map((t, i) => `<div class="deliverLine ${shipDoc === i ? 'chosen' : ''}"><input type="checkbox" aria-label="包含${t}" data-file="${i}" ${S.files[i] ? 'checked' : ''}>${item('doc:' + i, fileIcons[i], t, docs[i])}</div>`).join('')}
 <div class="lock">${I('LockKeyhole', 16)} 仅导出到本机，排除聊天和未引用的素材</div></section>
 <section class="shipRight"><div class="bigstamp ${good ? 'passed' : needsFix ? 'failed' : ''}"><div class="row"><span>${I(good ? 'CircleCheck' : needsFix ? 'X' : 'Timer', 19)} ${state()}</span>${btn('check', arrow(good ? '查看验证' : '前往验证', 'ArrowUpRight'), 'flat')}</div>
 <div class="row"><b>v${S.rev}</b><div class="bundle">${I('Package', 66)}</div></div></div>
 <div class="inspect"><div class="row"><h3>${contents[shipDoc]}</h3>${btn(['design', 'graph', 'firmware', 'history'][shipDoc], I('ArrowUpRight', 16), 'icon')}</div>
 ${shipDoc === 0 ? `<p>${esc(source())}</p>${pairLine('触发', isRobo()?'任务完成':'单击')}${pairLine('持续时间', S.sec + ' 秒')}` : shipDoc === 1 ? `<p>${isRobo()?'任务完成 → 微笑 → 双眼恢复待机':'按钮单击 → 计时器 → 指示灯'}</p>${pairLine('计时器', ms() + ' ms')}${pairLine('输出', 'GPIO ' + S.pin)}` : shipDoc === 2 ? codeView() : `<p>${esc(S.reason || '首次整理交互方案')}</p>${pairLine('当前版本', version())}${pairLine('验证记录', esc(S.note || '暂无'))}`}
 </div></section></div></div>`
}
function validate() {
  if (stage !== 'engine' && stage !== 'ship') return notify('请先进入工程，再验证方案')
  if (!hasIdea()) return notify('请先回到构思画布补充内容')
  let good = S.test === 'ok'
  pop(
    isRobo()?'验证完成提醒 · 模拟':'验证单击反馈',
    `<div class="snapshot">${status()}<b>${S.sec} 秒 · GPIO ${S.pin}</b></div>
 <p>${isRobo()?'模拟一项后台任务完成，观察双眼表情及复位。仅验证交互时序，实物表现待测。':'按下播放，观察指示灯亮起与复位。连续单击可以重新计时。这里记录的是原型模拟结果。'}</p>
 <button data-c="simulate" class="sim">${isRobo()?roboEyes():'<i></i>'}<span>${isRobo()?'模拟任务完成':'模拟单击'}</span>${I('Play', 17)}</button>
 <div class="checks">${isRobo()?pairLine('任务状态','已完成')+pairLine('眼神反馈','微笑 '+S.sec+' 秒')+pairLine('结束后','恢复待机'):pairLine('单击触发', '立即亮起') + pairLine('计时复位', ms() + ' ms') + pairLine('重复触发', '重新计时')}</div>
 <label ${S.confirmed ? '' : 'hidden'}>验证备注<textarea id="verifyNote" placeholder="记录观察到的现象…" maxlength="300">${esc(S.note || '')}</textarea></label>
 ${S.confirmed ? btn('pass', good ? '更新验证记录' : '记录通过并查看交付') + btn('fail', '反馈与预期不符', 'wide') : btn('approveCheck', '确认当前方案并继续验证') + btn('design', '返回设计检查', 'wide')}`,
  )
}
let simHandle, simRAF
function simulate() {
  const b = $('.sim')
  const sec = S.sec,
    started = performance.now()
  clearTimeout(simHandle)
  cancelAnimationFrame(simRAF)
  pause()
  preview = 0
  play()
  b.classList.add('lit')
  function sim(t) {
    if (!b.isConnected) return
    const left = Math.max(0, sec - (t - started) / 1000)
    b.querySelector(':scope > span').textContent = isRobo()?(left?'任务已完成 · '+left.toFixed(1)+' s':'已恢复待机 · 重新模拟'):left ? '亮起 · ' + left.toFixed(1) + ' s' : '已熄灭 · 再次单击'
    if (left > 0) simRAF = requestAnimationFrame(sim)
    else b.classList.remove('lit')
  }
  sim(started)
}
function record(ok) {
  if (!S.confirmed || !D.open || !$('#verifyNote') || !['engine', 'ship'].includes(stage)) return
  remember()
  S.test = ok ? 'ok' : 'fail'
  if (ok) projectReach = 3
  S.note = $('#verifyNote').value.trim() || (ok ? '时序预览通过' : '需要重新调整反馈')
  snapshot(ok ? '模拟验证通过' : '验证未通过')
  if (ok) {
    go('ship')
    notify('已保存验证记录，可以导出交付包')
  } else {
    go('engine')
    pop(
      '已记录问题',
      `<p>${esc(S.note)}</p><p>可以先调整反馈时长，或回到设计阶段重新检查交互行为。</p>` +
        btn('duration', '修改时长') +
        btn('design', '返回设计', 'wide'),
    )
  }
}
function parameter(k = 'sec') {
  const [t, unit, min, max, step] = fields[k]
  pop(
    t,
    `<div class="snapshot"><small>${state()} · v${S.rev}</small><b id="val"></b></div><input type="range" id="seconds" min="${min}" max="${max}" step="${step}" value="${S[k]}" aria-label="${t}">
 <div class="row"><small>${min} ${unit}</small><small>${max} ${unit}</small></div>
 <div class="suggest">${(k === 'sec' ? [0.5, 1, 1.5, 2, 3, 5] : k === 'pin' ? [2, 4, 8, 10, 12] : [1, 1.5, 2, 2.5, 3, 4]).map((n) => btn('preset:' + n, n + (k === 'pin' ? '' : ' ' + unit), 'pill')).join('')}</div>
 <p>${['保存后将同步更新交互方案、信号时序和固件。', '在示例项目中切换逻辑引脚，仅供界面演示。', '调整结构示意模型的边框厚度。'][['sec', 'pin', 'wall'].indexOf(k)]}</p>
 ${btn('time:' + k, '查看变更') + btn('close', '取消', 'wide')}`,
  )
  const s = $('#seconds')
  s.oninput = () => {
    $('#val').textContent = k === 'pin' ? 'GPIO ' + s.value : (+s.value).toFixed(1) + ' ' + unit
    $$('.suggest button').forEach((b) => b.classList.toggle('on', +b.dataset.c.split(':')[1] === +s.value))
  }
  s.oninput()
}
function change(k, v) {
  if (S[k] === v) {
    closePanel()
    return
  }
  const [t, u] = fields[k],
    before = S[k]
  const reason = `${t}从 ${before} ${u} 调整为 ${v} ${u}`
  const affected =
    k === 'sec'
      ? [
          ['交互方案', v + ' 秒后复位'],
          ['信号时序 · 计时器', v * 1000 + ' ms'],
          ['feedback.ts', 'DURATION_MS = ' + v * 1000],
        ]
      : k === 'pin'
        ? [
            ['硬件连接', 'GPIO ' + v],
            ['feedback.ts', 'LED_PIN = ' + v],
          ]
        : [
            ['外壳模型', v + ' mm'],
            ['结构规格', v + ' mm'],
          ]
  action = () => {
    const coordinate = inIteration() && stage !== 'ship'
    remember()
    invalidate()
    S[k] = v
    S.reason = reason
    S.note = ''
    closePanel()
    redraw()
    notify('已同步 ' + affected.length + ' 项修改，可撤销')
    if (coordinate) reportEdit(reason)
  }
  pop(
    '确认变更',
    `<p>${t}</p><div class="diff"><del>${before} ${u}</del>${I('ArrowRight', 19)}<b>${v} ${u}</b></div>${affected.map((a) => pairLine(...a)).join('')}
 <p>${S.confirmed ? '将创建 v' + (S.rev + 1) + ' 草稿，需要重新确认与验证。' : '修改会同步到当前草稿。'}${k === 'sec' ? '硬件引脚和结构保持不变。' : ''}</p>` +
      btn('keep', '保存当前版本并应用') +
      btn('continue', '直接应用', 'wide') +
      btn('close', '取消', 'quiet'),
  )
}
function versionGraph() {
  if (!snaps.length) return '<p>保存第一个版本后，就可以从它创建不同的方案分支。</p>'
  const lanes = [...new Set(snaps.map(s => s.branch ?? 0))].sort((a,b) => a-b)
  const gap = Math.min(19, 126 / Math.max(1, lanes.length - 1))
  const width = 28 + gap * (lanes.length - 1)
  const hue = s => s.branch == null ? 'var(--muted)' : 'var(--version-ink)'
  const x = s => 14 + lanes.indexOf(s.branch ?? 0) * gap
  const y = i => i * 68 + 34
  const edges = snaps.map((s,i) => {
    const j = snaps.findIndex(t => t.seq === (s.via ?? s.parent))
    if (j <= i) return ''
    const a = x(s), b = x(snaps[j]), end = y(j)
    return `<path d="M${a} ${y(i)} V${end-32} C${a} ${end-10} ${b} ${end-22} ${b} ${end}" stroke="${hue(s)}"${s.via ? ' stroke-dasharray="4 4"' : ''}/>`
  }).join('')
  const merges = snaps.map((s,i) => {
    if (!s.merge) return ''
    const j = snaps.findIndex(t => t.seq === s.merge.from)
    if (j <= i) return ''
    const a = x(s), b = x(snaps[j]), start = y(i)
    return `<path d="M${a} ${start} C${a} ${start+20} ${b} ${start+14} ${b} ${start+34} V${y(j)}" stroke="${hue(s)}"/>`
  }).join('')
  const nodes = snaps.map((s,i) => {
    const here = s.seq === versionHead
    return `<g transform="translate(${x(s)} ${y(i)})" fill="${s.branch == null ? 'var(--muted)' : hue(s)}">
      ${here ? '<circle r="9" opacity=".22"/>' : ''}
      ${s.merge ? '<rect x="-5" y="-5" width="10" height="10" rx="2" transform="rotate(45)"/>' : `<circle r="${here ? 5.5 : 4.5}"/>`}</g>`
  }).join('')
  const rows = snaps.map((s,i) => {
    const here = s.seq === versionHead
    const parent = snaps.find(t => t.seq === s.parent)
    const source = s.merge ? ' · #' + s.parent + ' + #' + s.merge.from : s.via ? ' · 追溯至 #' + s.via : !parent ? '' : parent.branch !== s.branch ? ' · 源自 #' + s.parent : ''
    const name = s.name || '旧记录'
    const switchable = !here && branchTip(s)
    return `<div class="vhRow ${here ? 'vhHere' : ''}" style="--lane:${hue(s)}">
      <button class="vhView" data-c="compare:${s.seq}" ${here ? 'aria-current="true"' : ''} title="对比 #${s.seq} · ${esc(name)} · ${esc(s.label)}">
        <span class="vhTitle"><b>${esc(name)}</b><span>${esc(s.label)}</span>${here ? '<em>当前</em>' : ''}</span>
        <small>#${s.seq}${source}　${s.time}　${s.data.sec} 秒 · ${state(s.data)}</small>
      </button>
      ${switchable ? btn('compare:' + s.seq, '切换分支' + I('ChevronRight',14), 'vhSwitch') : ''}
      <button class="vhFork" data-c="fork:${s.seq}" aria-label="从 #${s.seq} 新建分支" title="从 #${s.seq} 新建分支">${I('GitBranch',15)}${switchable ? '' : '新建分支'}</button>
    </div>`
  }).join('')
  return `<div class="vhTree" style="--rail:${width}px"><svg aria-hidden="true" width="${width}" height="${snaps.length*68}"><g fill="none" stroke-width="2">${edges}${merges}</g>${nodes}</svg>${rows}</div>`
}
function history() {
  const base = currentSnapshot()
  const count = new Set(snaps.map(s => s.branch).filter(b => b != null)).size
  pop(
    '项目版本',
    `<div class="vhHeading">
      <div><b>${esc(S.title)}</b><small>${I('GitBranch',14)}${esc(base?.name || '主线')} · ${version()} · ${S.sec} 秒</small></div>
      ${versionMerge.choices().length ? btn('merge', I('GitBranch',15) + '合并分支', 'vhMerge') : ''}
      ${btn('snapshot', I('Plus', 16) + '保存版本')}
    </div>
    <div class="vhCaption"><h3>历史记录</h3><small>${count} 条分支 · ${snaps.length} 个版本</small></div>
    <div class="vhList">${versionGraph()}</div>
    <small class="vhFoot">${snaps.some(s => !s.name) ? '旧记录未保存分支关系。' : ''}${snaps.some(s => s.via) ? '虚线表示中间版本已过期。' : ''}本机最多保留 18 条记录。切换前自动保存改动。</small>`,
    'versionPanel versionTree',
  )
  const list = panel.querySelector('.vhList')
  const index = snaps.indexOf(base)
  if ((index + 1) * 68 > list.clientHeight) list.scrollTop = index * 68 - list.clientHeight / 2 + 34
}
function forkDialog(s) {
  pop('新建分支', `<div class="snapshot"><small>起点 #${s.seq} · ${esc(s.name || '旧记录')} · ${s.time}</small><b>${esc(s.label)}</b></div>
    <label>分支名称<input id="branchName" maxlength="24" value="${nextBranchName()}" autocomplete="off"></label>
    <p>将从这个版本继续编辑，原方案会保留。</p>` +
    btn('newBranch:' + s.seq, '创建并切换') + btn('history','取消','wide'), 'versionPanel')
  const input = $('#branchName')
  input.select()
  input.oninput = () => input.setCustomValidity('')
  input.onkeydown = e => {
    if (e.isComposing || e.key !== 'Enter') return
    e.preventDefault()
    e.stopPropagation()
    run('newBranch:' + s.seq)
  }
}
function checkoutVersion(s, name = '') {
  closeIdeas()
  const base = currentSnapshot()
  if (!base || JSON.stringify(base.data) !== JSON.stringify(S)) snapshot('切换前自动保存', '', s.seq)
  remember()
  checkoutHistory.set(hist.at(-1), versionHead)
  S = clone(s.data)
  versionHead = s.seq
  if (name) snapshot('创建分支', name, s.seq)
  refIds = S.refs.slice()
  sel = []
  selectedLink = -1
  closePanel()
  redraw(true)
  history()
}
function compare(a) {
  const old = a.data
  const switchable = branchTip(a) && a.seq !== versionHead
  const provenance = a.merge ? `<div class="vhOrigin">
    <b>合并来源</b>
    <span>#${a.merge.from} · ${esc(a.merge.name)}　${esc(a.merge.taken.join('、'))}</span>
    <span>#${a.parent} · ${esc(a.name)}　${esc(a.merge.kept.join('、') || '其余内容')}</span>
  </div>` : ''
  const changed = JSON.stringify(old) !== JSON.stringify(S)
  let rows = [
    ['项目', old.title, S.title],
    ['时长', old.sec + ' 秒', S.sec + ' 秒'],
    ['输出', 'GPIO ' + old.pin, 'GPIO ' + S.pin],
    ['壁厚', old.wall + ' mm', S.wall + ' mm'],
    ['状态', state(old), state()],
    ['引用素材', old.refs.length, S.refs.length],
    ['素材数量', old.nodes.length, S.nodes.length],
    ['需求', old.nodes.find((n) => n.id === 'a')?.text || '—', by('a')?.text || '—'],
  ]
  pop(
    '版本对比',
    `<p>#${a.seq} · ${esc(a.name || '旧记录')} · ${esc(a.label)} · ${a.time}</p>${provenance}<div class="comparison"><b></b><b>#${a.seq} · v${old.rev}</b><b>当前 · v${S.rev}</b>
 ${rows.map(([k, l, r]) => `<small>${k}</small><div>${esc(l)}</div><div class="${l !== r ? 'changed' : ''}">${esc(r)}</div>`).join('')}</div>
 <p>切换时恢复素材、参数和验证记录，项目对话保持不变。</p>` +
      (switchable ? btn('restore:' + a.seq, '切换到「' + esc(a.name) + '」') : '') +
      (switchable && a.branch !== currentSnapshot()?.branch ? btn('merge:' + a.seq,'合并到当前分支','wide') : '') +
      (changed && !switchable ? btn('fork:' + a.seq, '恢复到新分支') :
        btn('fork:' + a.seq, '从此版本新建分支', switchable ? 'wide' : 'main')) +
      btn('history', '返回历史记录', 'quiet'),
    'versionPanel',
  )
}
function projects() {
  pop(
    '我的项目',
    Object.entries(library)
      .sort(([, a], [, b]) => (b.savedAt || 0) - (a.savedAt || 0))
      .map(([id, p]) =>
        item(
          'open:' + id,
          'FolderOpen',
          esc(p.data.title),
          p.updated + ' · ' + state(p.data),
          id === pid,
          id === pid ? 'Check' : 'ChevronRight',
        ),
      )
      .join('') +
      btn('new', '新建项目' + I('Plus', 16)) +
      btn('demo', '新建 RoboCam 示例', 'wide'),
  )
}
function chooseProject(id) {
  save()
  loadProject(id)
  ox = oy = 0
  z = 1
  autoFit = true
  hideMenus()
  if (narrow.matches && chatVisible()) toggleAI()
  go('canvas')
  fit()
  guide.opened()
}
function createProject(template) {
  const data = template ? guide.project(template) : blankProject($('#newname').value.trim() || defaultProjectTitle)

  const id = 'p' + uid++
  library[id] = { data, snaps: [], messages: [] }
  chooseProject(id)
}
function loadExample() {
  // Always start a fresh example. Prior work remains under My Projects.
  createProject(true)
}
function agent() {
  pop(
    '项目 AI · 切换职责',
    '<p>默认跟随工作区，也可以指定一个角色继续讨论。各角色共享当前项目参数。</p>' +
      roles.slice(0, agentRooms.desktop ? 7 : 6)
        .map((r, i) =>
          item(
            'role:' + i,
            roleIcon[i],
            r,
            [
              '整理需求与范围',
              '交互与外观评审',
              '接口与信号检查',
              '固件行为',
              '外壳与装配',
              '验收与资料整理',
              '桌面软件与设备交互',
            ][i],
            i === getRole(),
            i === getRole() ? 'Check' : '',
          ),
        )
        .join('') +
      btn('autoRole', '跟随工作区', 'wide'),
  )
}
function contextName() {
  if(rcLab.active())return rcLab.context()
  return stage === 'canvas'
    ? sel
        .map(by)
        .filter(Boolean)
        .map((n) => n.title)
        .join('、') || '全部画布'
    : stage === 'design'
      ? (isRobo()?'产品需求':'交互方案')
      : stage === 'engine'
        ? [(isRobo()?['任务完成','表情时长','双眼灯板']:['单击', '计时器', '指示灯'])[signal], '硬件清单', 'feedback.ts', '外壳模型', 'desktop.ts'][eng]
        : '交付清单'
}
const qs = () => rcLab.active() && activeRoom!=="main" ? rcLab.suggestions() : isRobo()?roboQs():
  activeRoom === 'desktop' ? ['预览时长', '改成 1 秒', '验证方案'] :
  [
    ['整理需求', '改成 1 秒', '长按怎么处理？'],
    ['检查验收条件', '改成 1 秒', '查看工程影响'],
    ['改成 1 秒会影响什么？', '检查引脚', '验证方案'],
    ['还缺什么？', '对比版本', '整理交付包'],
  ][stages.indexOf(stage)]
function trace(cmd) {
  const v = +cmd.split(':')[1]
  return `<div class="trace">${[
    [1, '交互方案', v + ' 秒'],
    [2, '信号时序', v * 1000 + ' ms'],
    [3, 'feedback.ts', v * 1000 + ' ms'],
    [4, '外壳', '无变动'],
  ]
    .map(
      ([r, k, d]) => `<div><i>${I(roleIcon[r], 14)}</i><span>${roles[r]}${sub(k)}</span><b>${d}</b></div>`,
    )
    .join('')}</div>`
}
function chat() {
  if (D.open) closePanel()
  openAI()
  updateAssistant(true)
  $('#prompt').focus({ preventScroll: true })
}
function ask(q) {
  if (!q) return chat()
  if (isWorking()) return notify(roles[getRole()] + '正在回复，请稍候')
  if(rcLab.askCad(q))return
  if(prd.ask(q))return
  if (guide.prompt(q)) return
  if (desktopRequest(q)) return
  const revising = inIteration() && stage !== 'ship' && wantsEdit(q)
  if (revising && !isRobo()) {
    const pin = q.match(/(?:引脚|GPIO)[^\d。！？]{0,10}(\d+(?:\.\d+)?)/i)
    const wall = q.match(/壁厚[^\d。！？]{0,10}(\d+(?:\.\d+)?)/)
    if (wall || pin) {
      const key = wall ? 'wall' : 'pin', value = Number((wall || pin)[1])
      const [title,unit,min,max,step] = fields[key]
      if (value < min || value > max || Math.abs(value/step-Math.round(value/step)) > .0001)
        return notify(title+'支持 '+min+' 至 '+max+' '+unit+'，每次调整 '+step+' '+unit)
      if (S[key] === value) return notify(title+'已经是 '+value+' '+unit)
      return postTurn({q, proposal:{key,value}, ctx:contextName(), rev:S.rev, at:Date.now(),
        sec:S.sec,pin:S.pin,a:'建议将'+title+'从 '+S[key]+' 调整为 '+value+' '+unit+'。先复核影响，当前版本保持不变。'})
    }
  }
  if (!revising && stage === 'canvas' && answerFromBoard(q)) return
  if (!revising && stage === 'canvas' && S.blankStart) {
    const greeting = /^(你好|hi|hello|嗨)[！!。. ]*$/i.test(q)
    const parts = (sel.length ? sel.map(by) : S.nodes).filter(Boolean)
    const outline = /整理|总结|梳理/.test(q) && parts.length
    const a = greeting
      ? '你好！你想为谁设计一款什么样的产品？'
      : outline
        ? '画布上有这些想法，哪些是第一版必须解决的？\n' +
          parts
            .slice(0, 5)
            .map((n) => '· ' + (n.text || n.title).slice(0, 110))
            .join('\n')
        : '可以先把这个想法放到画布上。再想一想，谁会在什么场景下用到它？'
    postTurn({
      q,
      a,
      name: '项目 AI',
      ctx: contextName(),
      rev: S.rev,
      at: Date.now(),
      ids: sel.slice(),
      cmd: greeting || outline ? '' : 'saveIdea',
      cta: '放到画布上',
    })
    return
  }
  const dur = Array.from(
      q
        .replace(
          /([半一二两三四五])秒/g,
          (_, s) => ({ 半: 0.5, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5 })[s] + '秒',
        )
        .matchAll(/(\d+(?:\.\d+)?)\s*(毫秒|秒|ms|s)/gi),
    ).pop(),
    r = getRole()
  let ans = [
    '已从画布整理出「' +
      label() +
      '」。单击立即亮起，' +
      S.sec +
      ' 秒后熄灭。' +
      (by('b') && !refs().some((n) => n.id === 'b') ? '长按仍是探索项，未写入需求。' : ''),
    'design',
    '查看方案',
  ]
  if (dur) {
    const t = +dur[1] / (/ms|毫秒/i.test(dur[2]) ? 1000 : 1)
    ans =
      t < 0.5 || t > 5 || (t * 2) % 1
        ? ['原型支持 0.5 到 5 秒，每次调节 0.5 秒。', 'duration', '选择时长']
        : t === S.sec
          ? ['当前已是 ' + t + ' 秒，对应 ' + ms() + ' ms。', 'play', '播放预览']
          : [
              isRobo()?`建议把微笑时长从 ${S.sec} 秒改为 ${t} 秒，电脑端的任务状态仍即时更新。`:`建议把反馈时长从 ${S.sec} 秒改为 ${t} 秒。交互方案、信号时序和固件需要一起调整，GPIO ${S.pin} 保持不变。`,
              'proposal:' + t,
              '查看变更',
            ]
  } else if (isRobo()) ans=rcLab.answer(q)||roboReply(q)
  else if (/长按/.test(q))
    ans = [
      '当前信号时序只处理单击。长按渐暗需要单独定义触发阈值和渐暗时间，建议保留为探索便签。',
      'canvas',
      '查看画布',
    ]
  else if (/验收|验证|测试/.test(q))
    ans = [
      `检查按下后立即亮起、${S.sec} 秒后熄灭，以及重复单击重新计时。当前状态为${state()}。`,
      'check',
      '验证方案',
    ]
  else if (/对比|版本|回退/.test(q))
    ans = [
      '已保留 ' + snaps.length + ' 条版本记录。可以先核对时长、引脚和验收状态，再决定是否恢复。',
      'history',
      '查看版本',
    ]
  else if (/交付|缺什么|导出/.test(q) || r === 5)
    ans =
      S.test === 'ok'
        ? [
            '当前模拟已通过，已选择 ' +
              S.files.filter(Boolean).length +
              ' 项资料。聊天和未引用素材将保留在本机。',
            'ship',
            '检查清单',
          ]
        : [
            '交付前还需要' + (S.confirmed ? '通过模拟验证。' : '确认设计、记录模拟验证。'),
            S.confirmed ? 'check' : 'design',
            '检查进度',
          ]
  else if (/引脚|硬件/.test(q) || r === 2)
    ans = [
      '单击从 GPIO 0 输入，输出使用 GPIO ' + S.pin + '。改变时长无需改变硬件连接。',
      'tab:1',
      '查看硬件',
    ]
  else if (/结构|外壳/.test(q) || r === 4)
    ans = [
      '当前外壳壁厚 ' + S.wall + ' mm。改变时长不影响结构，装配间隙仍需实物验证。',
      'tab:3',
      '检查结构',
    ]
  else if (r === 6) ans = ['桌面端预览使用当前方案的 ' + S.sec + ' 秒反馈时长。重复单击会重新计时。', 'play', isRobo()?'模拟任务完成':'模拟单击']
  else if (/固件|代码|影响/.test(q) || r === 3)
    ans = [
      '单击会清除上一次计时，再等待 ' + ms() + ' ms 后熄灭。时长来自同一份设计方案。',
      'firmware',
      '查看固件',
    ]
  else if (/整理|需求|方案/.test(q) || r === 1) {
    if (r === 1)
      ans = ['单击、持续和自动熄灭均已写入行为说明。可以对照预览检查反馈是否过长。', 'play', '播放预览']
  } else
    ans = [
      '这个本地演示可以整理当前需求、分析时长变更影响，或检查交付状态。试试输入「改成 1 秒」。',
      'design',
      '查看方案',
    ]
  if (!dur && stage === 'canvas' && /选中|分析|这张|这个|这些|总结|整理/.test(q) && sel.length) {
    const selected = sel.map(by).filter(Boolean)
    ans = [
      selected
        .map(
          (n) =>
            '「' +
            n.title +
            '」' +
            (n.type === 'light'
              ? '的持续时间是 ' + S.sec + ' 秒。'
              : n.type === 'picture'
                ? '是参考图片，暂不解析图像。'
                : (n.text || '已选中').slice(0, 160)),
        )
        .join('\n') + '\n可以在设计页核对引用范围。',
      'design',
      '查看引用',
    ]
  }
  const [a, cmd, cta] = ans
  postTurn({
    q,
    name: r === 0 ? '项目 AI' : roles[r],
    ctx: contextName(),
    rev: S.rev,
    a,
    cmd,
    cta,
    at: Date.now(),
    ids: stage === 'canvas' ? activeIdeas().map((n) => n.id) : [],
    sec: S.sec,
    pin: S.pin,
  })
}

// Small, dependency-free ZIP writer for UTF-8 files, stored without compression.
function archive(files) {
  const enc = new TextEncoder(),
    local = [],
    index = []
  let offset = 0
  const word = (n, k = 2) => Array.from({ length: k }, (_, i) => (n >>> (i * 8)) & 255),
    long = (n) => word(n, 4)
  for (const [name, str] of files) {
    const body = enc.encode(str),
      fn = enc.encode(name)
    let crc = -1
    for (let n of body) {
      crc ^= n
      for (let i = 0; i < 8; i++) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1
    }
    const rec = [
      20,
      0,
      0,
      8,
      0,
      0,
      0,
      0,
      33,
      0,
      ...long(~crc),
      ...long(body.length),
      ...long(body.length),
      ...word(fn.length),
      0,
      0,
    ]
    const chunk = new Uint8Array([80, 75, 3, 4, ...rec, ...fn])
    local.push(chunk, body)
    index.push(...[80, 75, 1, 2, 20, 0, ...rec, ...Array(10).fill(0), ...long(offset), ...fn])
    offset += chunk.length + body.length
  }
  return new Blob(
    [
      ...local,
      new Uint8Array(index),
      new Uint8Array([
        80,
        75,
        5,
        6,
        0,
        0,
        0,
        0,
        ...word(files.length),
        ...word(files.length),
        ...long(index.length),
        ...long(offset),
        0,
        0,
      ]),
    ],
    { type: 'application/zip' },
  )
}
function deliver() {
  if (stage !== 'ship' || lockedReason('ship')) return
  if (!exportReady()) return notify('当前版本需要重新验证，通过后才能导出')
  const files = [
    [
      'Interaction.md',
      `# ${S.title} · ${label()}\n\n${source()}\n\n${isRobo()?'任务完成后，桌面端显示任务名，双眼微笑 '+S.sec+' 秒后恢复待机。连续完成时表情排队。':'单击后立即点亮，'+S.sec+' 秒后复位。重复单击重新计时。'}\n\n外壳壁厚（示意）${S.wall} mm`,
    ],
    [
      'Signal.json',
      JSON.stringify(
        {
          project: S.title,
          version: S.rev,
          trigger: isRobo()?'task.completed':'click',
          delayMs: ms(),
          output: S.pin,
          mode: isRobo()?'queue':'restart',
        },
        null,
        2,
      ),
    ],
    ['feedback.ts', firmware()],
    [
      'Release.md',
      `# ${S.title} v${S.rev}\n\n${S.reason || '交互方案'}\n\n模拟验证记录\n\n${S.note}\n\n本包用于交互原型演示，未经实物验证。`,
    ],
  ].filter((f, i) => S.files[i])
  if (!files.length) return notify('请至少选择一项交付文件')
  const a = document.createElement('a')
  a.download = S.title.replace(/[^\w\-\u3400-\u9fff]/g, '_') + '-v' + S.rev + '.zip'
  a.href = URL.createObjectURL(archive(files))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
  notify('已生成交付包 · ' + files.length + ' 项文件')
}
function run(cmd,shift=false) {
  if(rcLab.command(cmd,shift))return
  if(demoDeck.command(cmd))return
  if(prd.command(cmd))return
  if (guide.command(cmd)) return
  const [c, id] = cmd.split(':'),
    i = +id
  if (ideasAction(c, id)) return
  if (stages.includes(c)) return nav(c)
  switch (c) {
    case 'close':
      closePanel()
      break
    case 'keep':
    case 'continue': {
      const todo = action
      if (c === 'keep') snapshot('调整前保存')
      todo?.()
      break
    }
    case 'startDesign':
      startDesign()
      break
    case 'approve':
      approve()
      break
    case 'localProposal': {
      const message = localProposal()
      if (!message) return
      message.closed = true
      renderNextAction()
      change(message.proposal.key,message.proposal.value)
      break
    }
    case 'taskImpact':
      viewImpact()
      break
    case 'taskDismiss':
    case 'taskApply':
      resolveImpact(id,c === 'taskApply')
      break
    case 'taskCheck':
      if (stage !== 'engine') go('engine')
      validate()
      break
    case 'approveCheck':
      if (!['engine','ship'].includes(stage) || !D.open || !$('#verifyNote') || !hasIdea()) return
      remember()
      S.confirmed = true
      S.refs = refIds.slice()
      snapshot('设计确认')
      redraw()
      validate()
      break
    case 'agent':
      agent()
      break
    case 'role':
      roleOverride = i
      refresh()
      chat()
      break
    case 'autoRole':
      roleOverride = null
      refresh()
      chat()
      break
    case 'duration':
      parameter('sec')
      break
    case 'pin':
    case 'wall':
      parameter(c)
      break
    case 'preset':
      $('#seconds').value = i
      $('#seconds').oninput()
      break
    case 'time':
      change(id, +$('#seconds').value)
      break
    case 'proposal':
      change('sec', i)
      break
    case 'check':
      validate()
      break
    case 'simulate':
      simulate()
      break
    case 'pass':
    case 'fail':
      record(c === 'pass')
      break
    case 'doc':
      shipDoc = i
      redraw()
      break
    case 'brief':
      brief = i
      redraw()
      break
    case 'export':
      deliver()
      break
    case 'refs':
      openRefs()
      break
    case 'saverefs': {
      const next = $$('input[name=ref]:checked').map((x) => x.value)
      if (!next.length) {
        if (!$('#needref')) panel.insertAdjacentHTML('beforeend', '<p id="needref">请至少选一个素材</p>')
        break
      }
      const changed = next.join(',') !== refIds.join(',')
      if (changed) {
        remember()
        invalidate()
        S.refs = refIds = next
      }
      sel = []
      closePanel()
      redraw()
      if (changed) reportEdit('更新了设计引用，当前使用 '+next.length+' 项素材。')
      break
    }
    case 'graph':
    case 'firmware':
    case 'tab':
    case 'signal': {
      if (lockedReason('engine')) return notify(unlockHint[2])
      const monitor = c === 'graph' || c === 'signal' || (c === 'tab' && i === 0)
      const dest = c === 'firmware' ? 2 : monitor ? (stage === 'engine' ? eng : 1) : i
      if (!tabs[dest]) return
      if (dest === 4 && !agentRooms.desktop) return
      if (dest === 4) desktopSpace.finish()
      if (c === 'signal') signal = i
      if (stage === 'ship') {
        action = () => {
          if (monitor) rcLab.showMonitor()
          eng = dest
          go('engine')
        }
        pop(
          '返回工程前保存版本？',
          '<p>可以随时恢复到当前交付清单。</p>' +
            btn('keep', '保存并返回') +
            btn('continue', '直接返回', 'wide'),
        )
        break
      }
      if (monitor) rcLab.showMonitor()
      if (dest !== eng) roleOverride = null
      eng = dest
      go('engine')
      break
    }
    case 'rcPart': {
      const [,name,kind,detail,info]=roboParts()[i]
      pop(name,pairLine(kind,detail)+'<p>'+info+'</p>'+btn('tab:3','查看结构示意'))
      break
    }
    case 'display':
      pop(
        'OLED 屏幕',
        pairLine('接口', 'I²C') + pairLine('显示', '表情与设备状态') + btn('tab:3', '查看外观'),
      )
      break
    case 'copy':
      navigator.clipboard?.writeText(firmware()).then(
        () => notify('代码已复制'),
        () => notify('请选中代码后复制'),
      )
      break
    case 'spin':
      window.resetModel?.()
      break
    case 'chat':
      chat()
      break
    case 'q':
      ask(qs()[i])
      break
    case 'project':
      pop(
        '当前项目',
        `<label>项目名称<input id="rename" maxlength="36" value="${esc(S.title)}"></label>` +
          btn('name', '保存名称') +
          item('projects', 'FolderOpen', '我的项目') +
          item('new', 'Plus', '新建项目') +
          (threads.length ? item('threadList', 'Sparkles', '切换项目对话') : '') +
          item('history', 'History', '项目版本') +
          item('help', 'CircleHelp', '使用帮助'),
      )
      break
    case 'open':
      chooseProject(id)
      break
    case 'projects':
      projects()
      break
    case 'new':
      pop(
        '新建项目',
        `<label>项目名称<input id="newname" placeholder="${defaultProjectTitle}" maxlength="36"></label>` +
          btn('create', '创建并打开'),
      )
      break
    case 'example':
      loadExample()
      break
    case 'create':
    case 'demo':
      createProject(c === 'demo')
      break
    case 'history':
      history()
      break
    case 'snapshot':
      snapshot()
      history()
      break
    case 'merge':
      return versionMerge.open(i)
    case 'compare':
    case 'fork':
    case 'newBranch':
    case 'restore': {
      const record = snaps.find(s => s.seq === i)
      if (!record) return history()
      if (c === 'compare') return compare(record)
      if (c === 'fork') return forkDialog(record)
      if (c === 'restore') {
        if (!branchTip(record)) return forkDialog(record)
        return checkoutVersion(record)
      }
      const field = $('#branchName')
      const name = field.value.trim()
      if (!name || snaps.some(s => s.name === name)) {
        field.setCustomValidity(name ? '已有同名分支，请换个名称' : '请输入分支名称')
        return field.reportValidity()
      }
      checkoutVersion(record, name)
      break
    }
    case 'remove':
      if (newNodeId) closePanel()
      else remove([editing])
      break
    case 'play':
      if (stage === 'ship') validate()
      else play()
      break
    case 'undo':
      undo()
      break
    case 'redo':
      undo(false)
      break
    case 'plus':
      zoom(1.18)
      break
    case 'minus':
      zoom(1 / 1.18)
      break
    case 'fit':
      fit()
      break
    case 'select':
    case 'link':
    case 'hand':
      closePanel()
      tool(c)
      break
    case 'pic':
    case 'upload':
      $('#pick').click()
      break
    case 'add':
    case 'text':
      if (D.open) closePanel()
      tool(c)
      break
    case 'list':
      listing()
      break
    case 'unref':
      sel = sel.filter((n) => n !== id)
      refresh()
      break
    case 'edit':
      editor(id)
      break
    case 'apply': {
      let n = by(editing)
      if (!n) return
      if (n.id !== newNodeId) remember()
      newNodeId = null
      const revised = (n.type === 'memo' || affectsDesign(n.id)) &&
        (n.title !== $('#title').value.trim() || ($('#content') && n.text !== $('#content').value))
      if (revised) invalidate()
      n.title = $('#title').value.trim() || '素材'
      if ($('#content')) n.text = $('#content').value
      render()
      save()
      closePanel()
      if (revised) reportEdit('已修改设计引用「'+n.title+'」')
      break
    }
    case 'name':
      remember()
      S.title = $('#rename').value.trim() || defaultProjectTitle
      closePanel()
      redraw()
      break
    case 'focus':
      focusObject(id)
      break
    case 'help':
      pop(
        '操作帮助',
        '<p>双击空白处写便签。拖动框选，按住 Shift 多选。选中后用浮动工具栏添加标签、调整权重，拖动圆点连线或拖动四角缩放。</p><p>按 A 圈住素材的中心，松开后可为参考区域命名。点击区域名编辑，拖动它可一起移动素材。</p><p>左上角「AI 上下文」可检查或排除素材。旁边的半圆按钮可切换构思强调色。右上角的太阳和月亮按钮可切换整个软件的浅色与深色外观。</p><p>滚轮或双指捏合缩放，按住空格、中键或右键拖动平移。</p><p>V　选择　 H　平移　 F　适应画布<br>N　便签　 T　文字　 L　连线<br>R　矩形　 O　圆形　 P　画笔<br>Ctrl + D 复制　 Ctrl + G 编组<br>Ctrl + Z 撤销　 Delete 删除<br>Ctrl + Shift + Z 重做</p><p>这是本地交互原型。方案由示例规则生成，数据保存在本机浏览器。</p>',
      )
      break
  }
}
document.addEventListener('click', (e) => {
  let t = e.target.closest('[data-c]')
  if (t && !t.disabled) run(t.dataset.c,e.shiftKey)
})
D.addEventListener('click', (e) => {
  if (e.target === D) closePanel()
})
D.addEventListener('cancel', (e) => {
  e.preventDefault()
  closePanel()
})
W.addEventListener('change', (e) => {
  if (e.target.matches('[data-file]')) {
    remember()
    S.files[+e.target.dataset.file] = e.target.checked
    redraw()
  }
})
installAssistant()
installHome()
document.addEventListener('keydown', (e) => {
  if (D.open || e.isComposing || e.target.isContentEditable) return
  if (stage === 'canvas' && handleIdeaKey(e)) return
  if (e.key === 'Escape' && narrow.matches && chatVisible()) {
    toggleAI()
    return
  }
  if (e.key === 'Escape') {
    selectedLink = -1
    hideMenus()
    sel = []
    tool('select')
    document.activeElement.blur()
    return
  }
  if (e.target.closest('input,textarea,[contenteditable]')) return
  if (boardKey(e)) return
  if (e.target.closest('.rail') && e.key.startsWith('Arrow')) {
    e.preventDefault()
    pause()
    preview = cap(preview + (e.key === 'ArrowRight' ? 0.05 : -0.05), 0, 1)
    showProgress()
    return
  }
  if (e.metaKey || e.ctrlKey) {
    if (e.key.toLowerCase() === 'z') {
      e.preventDefault()
      undo(!e.shiftKey)
    }
    return
  }
  if (e.code === 'Space' && (stage === 'canvas' || !e.target.closest('button'))) {
    e.preventDefault()
    space = true
    refresh()
    return
  }
  if (stage !== 'canvas') return
  if (e.key === 'Enter' && sel.length === 1 && !e.target.closest('button')) editHere(sel[0])
  if (e.key === 'Delete' || e.key === 'Backspace') {
    if (sel.length) {
      e.preventDefault()
      remove(sel)
    }
  }
  if (e.repeat) return
  let a = {
    n: 'add',
    t: 'text',
    l: 'link',
    v: 'select',
    h: 'hand',
    f: 'fit',
    '?': 'help',
    '+': 'plus',
    '-': 'minus',
  }[e.key.toLowerCase()]
  if (a) run(a)
})
document.addEventListener('keyup', (e) => {
  if (e.code === 'Space' && space) {
    space = false
    refresh()
  }
})
window.onblur = () => {
  space = false
  refresh()
}
window.onresize = () => {
  resizeWorkspace()
}
redraw()
resumePlans()
