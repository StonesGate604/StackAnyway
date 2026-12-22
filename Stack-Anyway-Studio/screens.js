// Second-level navigation of the workbench. It starts with the whole model only. V1's
// specialist screens are kept as they were and join as tabs once the conversation calls
// for them. Each belongs to one specialist, whose conversation stacks in front.
const benchScreens = {
  home: { name: '整机', icon: 'Box', eng: 3, role: 0, room: 'main' },
  check: { name: '验证', icon: 'Activity', eng: 3, role: 0, room: 'main' },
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

// Asking for a screen by name opens it, so a professional never has to wait for a suggestion.
const benchAsked = q => {
  if (/不用|不要|别打开|先不|关掉|关闭/.test(q)) return ''
  if (/跑一遍|跑一次|试运行|仿真|验证|实测/.test(q)) return 'check'
  const names = { desktop: '桌面软件|桌面端|桌面客户端', circuit: '电路|PCB|硬件界面', firmware: '固件|代码', cost: '成本|选型|报价表', structure: '结构|装配树' }
  return Object.keys(names).find(k => new RegExp(`(打开|进入|切到|切换到|调出).{0,6}(${names[k]})|^(${names[k]})(界面|页面)?[。！!]?$`, 'i').test(q)
    || k === 'desktop' && /(加|做|新增|创建|开发).{0,6}(桌面软件|桌面端)/.test(q)) || ''
}
const benchReplies = {
  check: '我按固件的步进规则跑一遍，电流超过上限就停下。跑不出来的项目列在下面，拿到实物后把结果记进来。',
  structure: '结构界面打开了，结构工程师来负责。可以在装配树里选零件，也可以圈出要改的地方。',
  circuit: '电路界面打开了，硬件工程师来负责。两块板的走线和元件都在里面。',
  firmware: '固件界面打开了，固件工程师来负责。选中代码行就可以提问。',
  cost: '成本界面打开了，系统架构师来负责。可以换型号、填报价，也可以改数量。',
  desktop: '桌面软件界面打开了，软件工程师来负责。可以改表情，看设备上的效果。',
}
// What the project could use next. Like the + menu in Claude 3D Builds, it offers up to
// five steps and follows the work: later ones wait for the topic that leads to them.
const benchIdeas = [
  { title: '跑一遍提醒', about: '从任务完成到亮眼，看哪步出问题', q: '把完成提醒跑一遍', screen: 'check' },
  { title: '打开电路', about: '在板子上查供电走线', q: '打开电路界面', screen: 'circuit', after: ['power', 'runtime', 'board'] },
  { title: '打开固件', about: '看这些参数在哪一行', q: '打开固件界面', screen: 'firmware', after: ['light', 'code', 'tilt'] },
  { title: '打开成本', about: '比较型号，填写报价', q: '打开成本界面', screen: 'cost', after: ['cost'] },
  { title: '打开结构', about: '选零件，圈出要改的地方', q: '打开结构界面', screen: 'structure', after: ['inside', 'bore'] },
  { title: '加桌面软件', about: '在电脑上预览完成提醒', q: '打开桌面软件界面', screen: 'desktop', after: ['face'] },
  { title: '重画表情', about: '逐颗灯珠改图案', q: '重画眼睛表情', topic: 'face', after: ['light'] },
  { title: '估算续航', about: '电池容量和待机电流', q: '续航能有多久？', topic: 'runtime', after: ['power', 'battery'] },
  { title: '试点头角度', about: '看抬头低头的范围', q: '点头角度能到多少？', topic: 'tilt', after: ['inside', 'power'] },
  { title: '调镜头孔', about: '拖动直径，看模型变化', q: '镜头孔能开大一点吗？', topic: 'bore', after: ['inside', 'structure'] },
  { title: '加电池', about: '不连电脑也能用', q: '加电池，不连电脑也能用', topic: 'battery' },
  { title: '调眼睛亮度', about: '晚上放在桌边会不会太亮', q: '晚上眼睛太亮了', topic: 'light' },
  { title: '查供电', about: '三颗舵机一起动够不够', q: '三颗舵机一起动，电够吗？', topic: 'power' },
  { title: '算成本', about: '做 50 台要多少钱', q: '做 50 台要多少钱？', topic: 'cost' },
  { title: '看内部', about: '拆开外壳，看零件怎么装', q: '看看里面怎么装的', topic: 'inside' },
]

function createScreens({ ui, cmd, generated, busy }) {
  const desks = new Map()
  // Colours and open screens belong to the project, outside its undo history.
  function desk() {
    if (!desks.has(pid)) {
      const saved = library[pid]?.desk || {}
      desks.set(pid, { paint: { ...saved.paint }, open: (saved.open || []).filter(k => benchScreens[k]), asked: (saved.asked || []).filter(k => typeof k === 'string') })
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
    return ['structure', 'check'].includes(ui().screen) ? ui().screen : 'home'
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
  function shut(key) {
    const d = desk()
    d.open = d.open.filter(k => k !== key)
  }
  // Topics the conversation has reached. They decide what is offered next.
  function learn(q) {
    const d = desk(), found = Object.keys(genTopics).filter(k => genTopics[k].test.test(q))
    d.asked = [...new Set([...d.asked, ...found, ...(/电池|不连电脑/.test(q) ? ['battery'] : [])])]
  }
  function ideas() {
    const d = desk(), known = k => d.asked.includes(k) || d.open.includes(k)
    return benchIdeas.filter(i => (i.screen ? !d.open.includes(i.screen) : !d.asked.includes(i.topic) && !(i.topic === 'battery' && S.power)) && (!i.after || i.after.some(known))).slice(0, 5)
  }
  const mark = icon => `<svg class="wbMark" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="7" fill="var(--tab-hue)"/><g transform="translate(5 5) scale(.583)" fill="none" stroke="#15171c" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${glyphs[icon]}</g></svg>`
  function strip() {
    const u = ui(), now = current(), gen = now === 'home' && u.gen?.spec ? u.gen.id : ''
    const tab = (command, label, icon, hue, on, extra = '', cls = '') =>
      `<button type="button" data-c="lab-${command}" class="wbTab ${on ? 'chosen' : ''} ${cls}" style="--tab-hue:${hue}" ${on ? 'aria-current="true"' : ''} ${extra}>${mark(icon)}<span>${esc(label)}</span></button>`
    const fixed = ['home', ...desk().open].map(k => {
      const s = benchScreens[k], fresh = u.arriving?.has(k)
      return tab('screen:' + k, s.name, s.icon, !s.role ? 'var(--wb-plain)' : paint(s.role), now === k && !gen,
        `data-room="${s.room}"`, (fresh ? 'wbNew' : '') + (busy(k) ? ' wbBusy' : '') + (s.role && now !== k && agentRooms[s.room]?.unread ? ' wbMail' : ''))
        + (now === k && k !== 'home' && !u.power ? `<button type="button" class="wbShut" data-c="lab-shut:${k}" aria-label="收起${s.name}界面" title="收起${s.name}界面">${I('X', 13)}</button>` : '')
    })
    u.arriving = null
    const made = generated().map(g => tab('gnkit:' + g.id, g.spec.title, 'Sparkles', paint(g.owner), g.id === gen))
    const next = u.menu ? ideas() : [], few = fixed.length + made.length < 2
    return `<div class="wbNav" role="navigation" aria-label="工作台界面"><div class="wbTabs">${fixed.join('')}${made.join('')}</div>
      <div class="wbAdd"><button type="button" class="wbMenu" data-c="lab-menu" aria-haspopup="true" aria-expanded="${!!u.menu}" aria-label="添加功能" title="添加功能">${I('Plus', 17)}${few ? '<span>添加</span>' : ''}</button>
      ${u.menu ? `<div class="wbList" role="group" aria-label="接下来可以做">${next.map(i =>
        `<button type="button" data-c="lab-idea:${benchIdeas.indexOf(i)}"><b>${i.title}</b><small>${i.about}</small></button>`).join('')}
        <p>${next.length ? '也可以在对话里说「打开固件」。' : '想要什么功能，直接在对话里说。'}</p></div>` : ''}</div></div>`
  }
  // The accent follows the specialist in charge of the visible screen.
  function tint() {
    const r = role()
    document.body.dataset.bench = r ? 'specialist' : 'home'
    document.body.style.setProperty('--bench-hue', paint(r))
  }
  return { desk, paint, current, role, open, shut, learn, ideas, strip, tint }
}
