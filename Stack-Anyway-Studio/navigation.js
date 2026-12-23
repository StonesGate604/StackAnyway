// Keep the original IDs for saved projects and version history.
const workspaceNames = ['白板', '设计', '工作台', '交付']
const phases = workspaceNames
const phaseIcons = ['Layers', 'Palette', 'Box', 'Package']
// Slot zero was the signal view. Keep persisted workspace IDs stable.
const tabs = [null, '电路', '固件', '结构', '软件']
const tabIcons = ['Workflow', 'Cpu', 'CodeXml', 'Box', 'CodeXml']
const markerFont = 'Segoe UI, Microsoft YaHei UI, PingFang SC, sans-serif'
function phaseMark(i, label = workspaceNames[i]) {
  return `<svg class="phaseMark" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="${i === 2 ? '11 0 71 34' : '17 0 58 34'}" style="--wide:${i === 2 ? 76 : 62}px" fill="#111820" font-family="${markerFont}">
    <rect width="96" height="34" rx="9" fill="var(--tab-hue)"/>
    <g transform="translate(${i === 2 ? 12 : 18} 8) scale(.75)" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none">${glyphs[phaseIcons[i]]}</g>
    <text x="60" y="22" font-size="14" font-weight="600" text-anchor="middle">${label}</text>
  </svg>`
}
function engineeringMark(i) {
  return `<svg class="workMark" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 96 31" fill="#091c32" font-family="${markerFont}">
    <rect width="96" height="31" rx="8" fill="var(--tab-hue)"/>
    <g transform="translate(${i === 0 ? 14 : 19} 7) scale(.71)" stroke="#091c32" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${glyphs[tabIcons[i]]}</g>
    <text x="${i === 0 ? 60 : 59}" y="20.4" font-size="13.5" text-anchor="middle" font-weight="600">${tabs[i]}</text>
  </svg>`
}
$('#phases').innerHTML = ['canvas', 'engine', 'ship'].map(id => {
  const i = stages.indexOf(id)
  return `<button type="button" data-c="${id}" aria-label="${workspaceNames[i]}"><span class="phaseLabel">${phaseMark(i)}</span></button>`
}).join('')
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
// The workbench tab mirrors the open interface, so its colour and icon can be read from
// any page. Working agents keep their own signal, the breathing icon.
let benchMarked = ''
function markBench(at) {
  const tab = $('#phases [data-c=engine]'), sign = JSON.stringify(at || '')
  if (sign === benchMarked) return
  benchMarked = sign
  const open = at && at.key !== 'home', name = open ? at.name.slice(0, 4) : ''
  tab.classList.toggle('synced', !!open)
  tab.style.setProperty('--sync', open ? at.tone : '')
  tab.dataset.ink = open ? benchInk(at.tone) : ''
  tab.title = open ? `工作台当前是${at.name}界面` : ''
  tab.querySelector('.phaseLabel').innerHTML = phaseMark(2) + (open ? `<small>${esc(name)}</small>` : '')
  if (open) tab.querySelector('.phaseMark g').innerHTML = glyphs[at.icon]
}
function syncNavigation(current) {
  if (isRobo()) rcLab.tint()
  else markBench()
  engineeringNav.hidden = true
  for (const button of $$('#phases button')) {
    const selected = button.dataset.c === stages[current]
    button.classList.toggle('here', selected)
    button.dataset.state = selected ? 'current' : 'available'
    if (selected) button.setAttribute('aria-current', 'page')
    else button.removeAttribute('aria-current')
  }
}
