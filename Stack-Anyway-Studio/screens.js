// Second-level navigation of the workbench. V1's specialist screens are kept as they
// were; a request, or the menu, opens them. Each screen belongs to one specialist,
// whose conversation then stacks in front of the assistant's.
const benchScreens = {
  home: { name: '整机', icon: 'Box', eng: 3, role: 0, room: 'main' },
  structure: { name: '结构', icon: 'Layers', eng: 3, role: 4, room: 'structure' },
  circuit: { name: '电路', icon: 'Cpu', eng: 1, role: 2, room: 'hardware' },
  firmware: { name: '固件', icon: 'CodeXml', eng: 2, role: 3, room: 'firmware' },
  cost: { name: '成本', icon: 'Package', eng: 5, role: 1, room: 'arch' },
  desktop: { name: '桌面软件', icon: 'Monitor', eng: 4, role: 6, room: 'desktop' },
}
// Yellow stays with version history and white with the assistant.
const benchColors = ['#ff7949', '#40d586', '#71b5ff', '#dc7cea', '#ff7480', '#3fcbd0', '#ff9cc4', '#a9ce53']
const benchHue = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), top = Math.max(r, g, b), d = top - Math.min(r, g, b)
  return 60 * (top === r ? ((g - b) / d + 6) % 6 : top === g ? (b - r) / d + 2 : (r - g) / d + 4)
}

function createScreens({ ui, cmd, generated, busy }) {
  const desks = new Map()
  // Colours and open screens belong to the project, outside its undo history.
  function desk() {
    if (!desks.has(pid)) {
      const saved = library[pid]?.desk || {}
      desks.set(pid, { paint: { ...saved.paint }, open: (saved.open || []).filter(k => benchScreens[k]) })
    }
    const d = desks.get(pid)
    for (const [role, hue] of Object.entries(d.paint)) if (benchColors.includes(hue)) agentColors[role] = hue
    return d
  }
  function paint(role) {
    const d = desk()
    if (!role) return '#ffffff'
    if (!benchColors.includes(d.paint[role])) {
      const free = benchColors.filter(c => !Object.values(d.paint).includes(c))
      // Random, but never next to a hue already in use.
      const used = Object.values(d.paint).map(benchHue)
      const room = c => Math.min(180, ...used.map(h => { const gap = Math.abs(h - benchHue(c)); return Math.min(gap, 360 - gap) }))
      const best = Math.max(...free.map(room)), fits = free.filter(c => room(c) >= best * .6)
      agentColors[role] = d.paint[role] = fits[Math.floor(Math.random() * fits.length)]
    }
    return d.paint[role]
  }
  function current() {
    if (eng !== 3) return Object.keys(benchScreens).find(k => benchScreens[k].eng === eng) || 'home'
    return ui().screen === 'structure' ? 'structure' : 'home'
  }
  const role = () => current() === 'home' ? ui().gen?.owner || 0 : benchScreens[current()].role
  function open(keys) {
    const d = desk()
    for (const k of keys) {
      if (k === 'home' || d.open.includes(k)) continue
      paint(benchScreens[k].role)
      d.open.push(k)
      ;(ui().arriving ||= new Set()).add(k)
    }
  }
  const mark = icon => `<svg class="wbMark" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="7" fill="var(--tab-hue)"/><g transform="translate(5 5) scale(.583)" fill="none" stroke="#15171c" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${glyphs[icon]}</g></svg>`
  function strip() {
    const u = ui(), now = current(), gen = now === 'home' && u.gen?.spec ? u.gen.id : ''
    const tab = (command, label, icon, hue, on, extra = '', cls = '') =>
      `<button type="button" data-c="lab-${command}" class="wbTab ${on ? 'chosen' : ''} ${cls}" style="--tab-hue:${hue}" ${on ? 'aria-current="true"' : ''} ${extra}>${mark(icon)}<span>${esc(label)}</span></button>`
    const fixed = ['home', ...desk().open].map(k => {
      const s = benchScreens[k], fresh = u.arriving?.has(k)
      return tab('screen:' + k, s.name, s.icon, k === 'home' ? 'var(--wb-plain)' : paint(s.role), now === k && !gen,
        `data-room="${s.room}"`, (fresh ? 'wbNew' : '') + (busy(k) ? ' wbBusy' : '') + (k !== 'home' && now !== k && agentRooms[s.room]?.unread ? ' wbMail' : ''))
    })
    u.arriving = null
    const made = generated().map(g => tab('gnkit:' + g.id, g.spec.title, 'Sparkles', paint(g.owner), g.id === gen))
    return `<div class="wbNav" role="navigation" aria-label="工作台界面"><button type="button" class="wbMenu" data-c="lab-menu" aria-haspopup="true" aria-expanded="${!!u.menu}">RoboCam${I('ChevronDown', 14)}</button>
      <div class="wbTabs">${fixed.join('')}${made.join('')}</div>
      ${u.menu ? `<div class="wbList" role="group" aria-label="选择界面">${Object.entries(benchScreens).map(([k, s]) =>
        `<button type="button" data-c="lab-screen:${k}" class="${k === now ? 'chosen' : ''}" style="--tab-hue:${k === 'home' ? 'var(--wb-plain)' : paint(s.role)}">${mark(s.icon)}<span>${s.name}<small>${s.role === 0 ? '小栈' : s.role === 1 ? '系统架构师' : roles[s.role]}</small></span></button>`).join('')}
        ${cmd('origin', '模型来源与说明', 'wbOrigin')}</div>` : ''}</div>`
  }
  // The accent follows the specialist in charge of the visible screen.
  function tint() {
    const r = role()
    document.body.dataset.bench = r ? 'specialist' : 'home'
    document.body.style.setProperty('--bench-hue', paint(r))
  }
  return { desk, paint, current, role, open, strip, tint }
}
