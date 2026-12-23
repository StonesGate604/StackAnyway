// Second-level navigation of the workbench. It starts with the whole model only. V1's
// specialist screens are kept as they were and join as tabs once the conversation calls
// for them. Each belongs to one specialist, whose conversation stacks in front.
// Two levels. A place is where you are and which specialist you talk to. A tool is one
// thing you can do there, and opens a panel (or, for the price list, a full page).
const benchScreens = {
  home: { name: '整机', about: '看整体，跑一遍', icon: 'Box', eng: 3, role: 0, room: 'main' },
  circuit: { name: '电路', about: '两块板的走线和供电', icon: 'Cpu', eng: 1, role: 2, room: 'hardware' },
  structure: { name: '结构', about: '零件、受力和间隙', icon: 'Layers', eng: 3, role: 4, room: 'structure' },
  desktop: { name: '软件', about: '电脑上的状态和表情', icon: 'Monitor', eng: 4, role: 6, room: 'desktop' },
  firmware: { name: '固件', about: '动作、亮度和协议', icon: 'CodeXml', eng: 2, role: 3, room: 'firmware' },
  check: { name: '验证', icon: 'Activity', eng: 3, role: 0, room: 'main', host: 'home' },
  cost: { name: '选型', icon: 'Package', eng: 5, role: 1, room: 'arch', host: 'home' },
  stress: { name: '应力', icon: 'Activity', eng: 3, role: 4, room: 'structure', host: 'structure' },
  clash: { name: '干涉', icon: 'Layers', eng: 3, role: 4, room: 'structure', host: 'structure' },
  walls: { name: '壁厚', icon: 'Box', eng: 3, role: 4, room: 'structure', host: 'structure' },
}
const benchPlaces = Object.keys(benchScreens).filter(k => !benchScreens[k].host)
const benchPlace = k => benchScreens[k]?.host || k
// The three pages are white. Interfaces draw from the brand palette first. Its yellow is kept
// for version history and its red for conflicts; the blue is its lighter step, so dark text reads.
const benchPalette = ['#d44fe4', '#ff794d', '#3bd27c', '#3385ff']
const benchColors = [...benchPalette, '#35c9cf', '#ff8fbe', '#c6d94f', '#a99bff']
const benchHue = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), top = Math.max(r, g, b), d = top - Math.min(r, g, b)
  return 60 * (top === r ? ((g - b) / d + 6) % 6 : top === g ? (b - r) / d + 2 : (r - g) / d + 4)
}

// Asking for a screen by name opens it, so a professional never has to wait for a suggestion.
const benchAsked = q => {
  if (/不用|不要|别打开|先不|关掉|关闭/.test(q)) return ''
  if (/跑一遍|跑一次|试运行|仿真|验证|实测/.test(q)) return 'check'
  const tool = structureAsked(q)
  if (tool) return tool
  if (/选型|换型号/.test(q)) return 'cost'
  const names = { desktop: '软件|桌面软件|桌面端|桌面客户端', circuit: '电路|PCB|硬件界面', firmware: '固件|代码', cost: '报价表|价格表', structure: '结构|装配树', home: '整机' }
  return Object.keys(names).find(k => new RegExp(`(打开|进入|切到|切换到|调出).{0,6}(${names[k]})|^(${names[k]})(界面|页面)?[。！!]?$`, 'i').test(q)
    || k === 'desktop' && /(加|做|新增|创建|开发).{0,6}(桌面软件|桌面端)/.test(q)) || ''
}
const benchReplies = {
  ...Object.fromEntries(Object.entries(structureTools).map(([k, t]) => [k, t.reply])),
  home: '回到整机了。',
  check: '我按固件的步进规则跑一遍，电流超过上限就停下。跑不出来的项目列在下面，拿到实物后把结果记进来。',
  structure: '结构界面打开了，结构工程师来负责。可以在装配树里选零件，也可以圈出要改的地方。',
  circuit: '电路界面打开了，硬件工程师来负责。两块板的走线和元件都在里面。',
  firmware: '固件界面打开了，固件工程师来负责。选中代码行就可以提问。',
  cost: '选型表打开了，系统架构师来负责。可以换型号、填报价，也可以改数量。',
  desktop: '软件界面打开了，软件工程师来负责。可以改表情，看设备上的效果。',
}
// What the project could use next. Like the + menu in Claude 3D Builds, it offers up to
// five steps and follows the work: later ones wait for the topic that leads to them.
const benchIdeas = [
  { at: 'home', title: '跑一遍提醒', about: '从任务完成到亮眼，看哪步出问题', q: '把完成提醒跑一遍', screen: 'check' },
  { at: 'home', title: '加电池', about: '不连电脑也能用', q: '加电池，不连电脑也能用', topic: 'battery' },
  { at: 'home', title: '算成本', about: '做 50 台要多少钱', q: '做 50 台要多少钱？', topic: 'cost' },
  { at: 'home', title: '估算续航', about: '电池容量和待机电流', q: '续航能有多久？', topic: 'runtime', after: ['battery'] },
  { at: 'home', title: '比选型', about: '换型号，填写报价', q: '打开选型表', screen: 'cost', after: ['cost'] },
  { at: 'home', title: '看内部', about: '拆开外壳，看零件怎么装', q: '看看里面怎么装的', topic: 'inside' },
  { at: 'structure', title: '查应力', about: '推一下头部，会不会断', q: '推一下头部，颈座会不会断？', screen: 'stress' },
  { at: 'structure', title: '查干涉', about: '点头时外壳会不会碰到', q: '点头的时候会不会碰到？', screen: 'clash' },
  { at: 'structure', title: '查壁厚', about: '哪里太薄，打印不出来', q: '检查外壳壁厚', screen: 'walls' },
  { at: 'structure', title: '调镜头孔', about: '拖动直径，看模型变化', q: '镜头孔能开大一点吗？', topic: 'bore' },
  { at: 'circuit', title: '查供电', about: '三颗舵机一起动够不够', q: '三颗舵机一起动，电够吗？', topic: 'power' },
  { at: 'circuit', title: '找线路', about: '高亮一条线，看它接到哪', q: '主控板上的供电线在哪？', topic: 'board' },
  { at: 'circuit', title: '估算待机', about: '待机电流对续航的影响', q: '待机电流会影响续航吗？', topic: 'runtime' },
  { at: 'firmware', title: '调眼睛亮度', about: '晚上放在桌边会不会太亮', q: '晚上眼睛太亮了', topic: 'light' },
  { at: 'firmware', title: '找参数', about: '亮度、角度和接口在哪一行', q: '这些参数在固件哪里？', topic: 'code' },
  { at: 'desktop', title: '重画表情', about: '逐颗灯珠改图案', q: '重画眼睛表情', topic: 'face' },
]

function createScreens({ ui, cmd, generated, busy }) {
  const desks = new Map()
  // Colours and open screens belong to the project, outside its undo history.
  function desk() {
    if (!desks.has(pid)) {
      const saved = library[pid]?.desk || {}
      desks.set(pid, { paint: { ...saved.paint }, open: (saved.open || []).filter(k => benchScreens[k]?.host), asked: (saved.asked || []).filter(k => typeof k === 'string') })
    }
    const d = desks.get(pid)
    for (const [role, hue] of Object.entries(d.paint)) if (benchColors.includes(hue)) agentColors[role] = hue
    return d
  }
  function paint(role) {
    const d = desk()
    if (!role) return '#ffffff'
    if (!benchColors.includes(d.paint[role])) {
      const unused = c => !Object.values(d.paint).includes(c)
      const free = benchPalette.some(unused) ? benchPalette.filter(unused) : benchColors.filter(unused)
      // Random within the palette. Later colours keep their distance from the hues in use.
      const used = Object.values(d.paint).map(benchHue)
      const room = c => Math.min(180, ...used.map(h => { const gap = Math.abs(h - benchHue(c)); return Math.min(gap, 360 - gap) }))
      const best = Math.max(...free.map(room)), fits = free.filter(c => benchPalette.includes(c) || room(c) >= best * .6)
      agentColors[role] = d.paint[role] = fits[Math.floor(Math.random() * fits.length)]
    }
    return d.paint[role]
  }
  function current() {
    if (eng !== 3) return Object.keys(benchScreens).find(k => benchScreens[k].eng === eng) || 'home'
    return benchScreens[ui().screen]?.eng === 3 ? ui().screen : 'home'
  }
  const place = () => benchPlace(current())
  // The colleague in the chat belongs to the place, so its colour never contradicts the switcher.
  const role = () => benchScreens[place()].role || 0
  function open(keys) {
    const d = desk()
    for (const k of keys) {
      paint(benchScreens[benchPlace(k)].role)
      if (!benchScreens[k].host || d.open.includes(k)) continue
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
    return benchIdeas.filter(i => i.at === place() && (i.screen ? !d.open.includes(i.screen) : !d.asked.includes(i.topic) && !(i.topic === 'battery' && S.power)) && (!i.after || i.after.some(known))).slice(0, 5)
  }
  const mark = icon => `<svg class="wbMark" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="7" fill="var(--tab-hue)"/><g transform="translate(5 5) scale(.583)" fill="none" stroke="#15171c" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${glyphs[icon]}</g></svg>`
  // An interface has no colour until it is generated.
  const hue = k => k === place() && benchScreens[k].role ? paint(benchScreens[k].role) : desk().paint[benchScreens[k].role] || 'var(--wb-plain)'
  const news = k => k !== place() && benchScreens[k].role && agentRooms[benchScreens[k].room]?.unread
  function strip() {
    const u = ui(), now = current(), here = place(), at = benchScreens[here], d = desk(), gen = u.gen?.spec && u.gen.host === now ? u.gen.id : ''
    const working = u.power && benchPlaces.some(busy)
    const tab = (command, label, icon, on, cls = '', extra = '') => `<button type="button" data-c="lab-${command}" class="wbTab ${on ? 'chosen' : ''} ${cls}" ${on ? 'aria-current="true"' : ''} ${extra}>${I(icon, 16)}<span>${esc(label)}</span></button>`
    const shut = (command, name) => `<button type="button" class="wbShut" data-c="lab-${command}" aria-label="收起${esc(name)}" title="收起${esc(name)}">${I('X', 13)}</button>`
    let tools
    // During a delegated change the row lists what it touches, in every place.
    if (u.power) tools = ['structure', 'circuit', 'firmware', 'cost'].map(k => tab('screen:' + k, k === 'cost' ? '成本' : benchScreens[k].name, busy(k) ? 'Activity' : 'Check', now === k || k === 'structure' && now === 'home', busy(k) ? 'wbBusy' : '', `data-room="${benchScreens[k].room}"`)).join('')
    else tools = d.open.filter(k => benchPlace(k) === here).map(k => tab('screen:' + k, benchScreens[k].name, benchScreens[k].icon, now === k && !gen, u.arriving?.has(k) ? 'wbNew' : '') + (now === k ? shut('shut:' + k, benchScreens[k].name) : '')).join('')
      + generated().filter(g => benchPlace(g.host) === here).map(g => tab('gnkit:' + g.id, g.spec.title, 'SlidersHorizontal', g.id === gen) + (g.id === gen ? shut('gnclose', g.spec.title) : '')).join('')
    u.arriving = null
    const next = u.menu ? ideas() : []
    return `<div class="wbNav" role="navigation" aria-label="工作台界面" style="--tab-hue:${hue(here)}"><div class="wbWhere">
        <button type="button" class="wbPlace ${working ? 'wbBusy' : ''}" data-c="lab-places" data-room="${at.room}" aria-haspopup="true" aria-expanded="${!!u.places}" title="切换界面">${mark(at.icon)}<b>${at.name}</b>${I('ChevronDown', 15)}${benchPlaces.some(news) && !u.power ? '<i class="wbDot"></i>' : ''}</button>
        ${u.places ? `<div class="wbList wbPlaces" role="group" aria-label="切换界面">${benchPlaces.map(k => `<button type="button" data-c="lab-screen:${k}" class="${k === here ? 'chosen' : ''}" style="--tab-hue:${hue(k)}" ${k === here ? 'aria-current="true"' : ''}>${mark(benchScreens[k].icon)}<b>${benchScreens[k].name}</b><small>${benchScreens[k].about}</small>${news(k) ? '<i class="wbDot"></i>' : ''}</button>`).join('')}</div>` : ''}</div>
      <i class="wbCut"></i><div class="wbTabs">${tools}</div>
      ${u.power ? '' : `<div class="wbAdd"><button type="button" class="wbMenu" data-c="lab-menu" aria-haspopup="true" aria-expanded="${!!u.menu}" aria-label="添加功能" title="添加功能">${I('Plus', 17)}${tools ? '' : '<span>添加功能</span>'}</button>
      ${u.menu ? `<div class="wbList" role="group" aria-label="${at.name}里可以做">${next.map(i => `<button type="button" data-c="lab-idea:${benchIdeas.indexOf(i)}"><b>${i.title}</b><small>${i.about}</small></button>`).join('')}
        <p>${next.length ? '想要别的，直接在对话里说。' : '这里能做的都加上了。想要别的，直接在对话里说。'}</p></div>` : ''}</div>`}</div>`
  }
  // The accent follows the specialist in charge of the visible screen.
  function tint() {
    const r = role()
    document.body.dataset.bench = r ? 'specialist' : 'home'
    document.body.dataset.place = place()
    document.body.style.setProperty('--place-hue', benchScreens[place()].role ? paint(benchScreens[place()].role) : 'transparent')
    document.body.style.setProperty('--bench-hue', paint(r))
  }
  return { desk, paint, current, place, role, open, shut, learn, ideas, strip, tint }
}
