// Stage and workspace markers retain their solid fill in every state.
const phaseArrow =
  '<svg class="phaseArrow" width="20" height="16" viewBox="0 0 20 16" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8H17M12 3L17 8L12 13"/></svg>'
const phases = ['构思', '设计', '工程', '交付']
const workspaceNames = ['白板', '会议室', '工作室', '交付台']
const phaseIcons = ['Lightbulb', 'Palette', 'Cpu', 'Package']
// Slot zero was the signal view. Keep persisted workspace IDs stable.
const tabs = [null, '硬件', '固件', '结构', '桌面软件']
const tabIcons = ['Workflow', 'Cpu', 'CodeXml', 'Box', 'CodeXml']
const markerFont = 'Segoe UI, Microsoft YaHei UI, PingFang SC, sans-serif'
function phaseMark(i, label = workspaceNames[i]) {
  return `<svg class="phaseMark" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 96 34" fill="#111820" font-family="${markerFont}">
    <rect width="96" height="34" rx="9" fill="var(--tab-hue)"/>
    <text x="19" y="21.6" font-size="12.5" font-weight="650" text-anchor="middle">0${i + 1}</text>
    <path stroke="#111820" stroke-width="1" d="M36 10v14" opacity=".25"/>
    <text x="65" y="22" font-size="${label.length > 3 ? 12 : 14}" font-weight="600" text-anchor="middle">${label}</text>
  </svg>`
}
function engineeringMark(i) {
  return `<svg class="workMark" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 96 31" fill="#091c32" font-family="${markerFont}">
    <rect width="96" height="31" rx="8" fill="var(--tab-hue)"/>
    <g transform="translate(${i === 0 ? 14 : 19} 7) scale(.71)" stroke="#091c32" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${glyphs[tabIcons[i]]}</g>
    <text x="${i === 0 ? 60 : 59}" y="20.4" font-size="13.5" text-anchor="middle" font-weight="600">${tabs[i]}</text>
  </svg>`
}
$('#phases').innerHTML = stages
  .map(
    (
      id,
      i,
    ) => `<button type="button" data-c="${id}" aria-label="${workspaceNames[i]}" ${id === 'engine' ? 'aria-controls="engineeringNav"' : ''}>
 <span class="phaseLabel">${phaseMark(i)}</span>
</button>`,
  )
  .join(phaseArrow)
$('#phases [data-c=engine]').insertAdjacentHTML('beforebegin',
 '<button data-c="pd-system" hidden aria-label="系统架构"><span class="phaseLabel">'+
 phaseMark(2, '系统架构')+'</span></button>'+phaseArrow)
const engineeringNav = $('#engineeringNav')
engineeringNav.innerHTML = tabs.slice(1)
  .map(
    (
      label,
      i,
    ) => `<button type="button" data-c="tab:${i+1}" aria-controls="workspace" aria-label="${label}" title="${label}">
  ${engineeringMark(i+1)}
</button>`,
  )
  .join('')
// Workspace access belongs to the project, outside its undo and version stacks.
let projectReach = 0
function savedReach(project) {
  if (Number.isInteger(project.reach)) return Math.max(0, Math.min(3, project.reach))
  // Older projects only recorded confirmations on individual snapshots.
  const history = [project.data, ...(project.snaps || []).map(s => s.data)]
  return Math.max(...history.map(s =>
    s.confirmed && s.test === 'ok' ? 3 : s.confirmed || s.handoff === 'engine' ? 2 : s.handoff === 'design' ? 1 : 0
  ))
}
function hasIdea() {
  return S.nodes.some((n) => !['sticky', 'textnode'].includes(n.type) || n.text?.trim())
}
function unlockedStage() {
  return projectReach
}
const inIteration = () => projectReach === 3
const exportReady = () => inIteration() && hasIdea() && S.confirmed && S.test === 'ok'
const unlockHint = [
  '',
  '在构思画布上添加内容，再点「进入设计」',
  '在设计页确认方案后进入工程',
  '在工程页记录验证通过后进入交付',
]
function lockedReason(target) {
  if (guide.active() && target==='design' && hasIdea()) return '点击「进入设计」交接当前构思'
  return stages.indexOf(target) > unlockedStage() ? unlockHint[stages.indexOf(target)] : ''
}
function syncNavigation(current, workspace) {
  const expanded = stages[current] === 'engine'
  const context = $('#chatStage')
  if (context.dataset.stage !== stages[current]) {
    context.dataset.stage = stages[current]
    context.innerHTML = I(phaseIcons[current], 18) + phases[current]
  }
  if (!expanded) desktopSpace.finish()
  desktopSpace.sync()
  engineeringNav.hidden = !expanded
  const limit = unlockedStage()
  $$('#phases button:not([data-c=pd-system])').forEach((button, i) => {
    const locked = i > limit
    button.disabled = locked
    button.setAttribute('aria-disabled', String(locked))
    button.dataset.state = locked ? 'locked' : i === current ? 'current' : 'available'
    if (locked) {
      button.title = unlockHint[i]
      button.setAttribute('aria-description', unlockHint[i])
    } else {
      button.removeAttribute('title')
      button.removeAttribute('aria-description')
    }
  })
  $('#phases [data-c=engine]').setAttribute('aria-expanded', String(expanded))
  for (const [selector, index] of [
    ['#phases button:not([data-c=pd-system])', current],
    ['#engineeringNav button[data-c]', expanded ? workspace : -1],
  ]) {
    $$(selector).forEach((button, i) => {
      const selected = (button.dataset.c.startsWith('tab:') ? Number(button.dataset.c.slice(4)) : i) === index
      button.classList.toggle('here', selected)
      if (selected) button.setAttribute('aria-current', 'page')
      else button.removeAttribute('aria-current')
    })
  }
}
engineeringNav.addEventListener('keydown', (e) => {
  const buttons = $$('#engineeringNav button[data-c]:not([hidden]):not([inert]):not(:disabled)')
  const i = buttons.indexOf(e.target.closest('button'))
  if (i < 0 || e.altKey || e.ctrlKey || e.metaKey) return
  const next = {
    ArrowRight: (i + 1) % buttons.length,
    ArrowLeft: (i + buttons.length - 1) % buttons.length,
    Home: 0,
    End: buttons.length - 1,
  }[e.key]
  if (next === undefined) return
  e.preventDefault()
  e.stopPropagation()
  buttons[next].focus({ preventScroll: true })
  buttons[next].click()
})
