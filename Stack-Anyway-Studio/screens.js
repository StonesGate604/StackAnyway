// Second-level navigation of the workbench. It starts with the whole model only. V1's
// specialist screens are kept as they were and join as tabs once the conversation calls
// for them. Each belongs to one specialist, whose conversation stacks in front.
// Two levels. A place is where you are and which specialist you talk to. A tool is one
// thing you can do there, and opens a panel (or, for the price list, a full page).
const benchScreens = {
  home: { name: '整机', about: '看整体，跑一遍', icon: 'Box', eng: 3, role: 0, room: 'main' },
  ...Object.fromEntries(Object.entries(benchRecipes).map(([k, r]) => [k, benchDraw(r)])),
  check: { name: '验证', icon: 'Activity', eng: 3, role: 0, room: 'main', host: 'home' },
  cost: { name: '选型', icon: 'Package', eng: 5, role: 1, room: 'arch', host: 'home' },
  stress: { name: '应力', icon: 'Activity', eng: 3, role: 4, room: 'structure', host: 'structure' },
  clash: { name: '干涉', icon: 'Layers', eng: 3, role: 4, room: 'structure', host: 'structure' },
  walls: { name: '壁厚', icon: 'Box', eng: 3, role: 4, room: 'structure', host: 'structure' },
  feed: { name: '供电路径', icon: 'Workflow', eng: 1, role: 2, room: 'hardware', host: 'circuit' },
  mood: { name: '表情', icon: 'Grid2X2', eng: 4, role: 6, room: 'desktop', host: 'desktop' },
  timing: { name: '提醒时机', icon: 'Timer', eng: 4, role: 6, room: 'desktop', host: 'desktop' },
  popup: { name: '窗口样式', icon: 'Monitor', eng: 4, role: 6, room: 'desktop', host: 'desktop' },
}
// Functions that show a pending change, so they stay open to it.
const benchShared = ['cost', 'feed']
const benchPlace = k => benchScreens[k]?.host || k
// The three pages are white. A colour is bound when an interface is made. Interfaces use the exact colours of the logo and no others. Its
// yellow belongs to version history. Its red reads as an error, so it is given out last, and
// once all are in use a new interface stays grey.
const benchPalette = ['#d44fe4', '#ff794d', '#3bd27c', '#055aff']
const benchColors = [...benchPalette, '#f33442']
// The logo blue is the only one too dark for dark text.
const benchInk = hue => hue === '#055aff' ? 'light' : 'dark'

// Asking for a screen by name opens it, so a professional never has to wait for a suggestion.
const benchAsked = (q, here) => {
  if (/不用|不要|别打开|先不|关掉|关闭/.test(q)) return ''
  if (/跑一遍|跑一次|试运行|仿真|验证|实测/.test(q)) return 'check'
  if (/(打开|进入|切到|切换到|调出|看).{0,6}供电路径|^供电路径[。！!]?$/.test(q)) return 'feed'
  const tool = structureAsked(q)
  if (tool) return tool
  const soft = softAsked(q, here)
  if (soft) return soft
  if (boardAsked(q)) return 'circuit'
  const recipe = Object.keys(benchRecipes).find(k => benchRecipes[k].test.test(q) || benchRecipes[k].say === q)
  if (recipe) return recipe
  if (/选型|换型号|便宜.{0,5}(零件|型号)|(零件|型号).{0,6}(便宜|划算)/.test(q)) return 'cost'
  const names = { desktop: '软件|桌面软件|桌面端|桌面客户端', circuit: '电路|PCB|硬件界面', firmware: '固件|代码', cost: '报价表|价格表', structure: '结构|装配树', home: '整机' }
  return Object.keys(names).find(k => new RegExp(`(打开|进入|切到|切换到|调出).{0,6}(${names[k]})|^(${names[k]})(界面|页面)?[。！!]?$`, 'i').test(q)
    || k === 'desktop' && /(加|做|新增|创建|开发).{0,6}(桌面软件|桌面端)/.test(q)) || ''
}
const benchReplies = {
  ...Object.fromEntries(Object.entries(structureTools).map(([k, t]) => [k, t.reply])),
  home: '回到整机了。',
  check: '我按固件的步进规则跑一遍，电流超过上限就停下。跑不出来的项目列在下面，拿到实物后把结果记进来。',
  structure: '结构工程师来负责，在现在这版外壳上改。可以在装配树里选零件，也可以圈出要改的地方。',
  circuit: '硬件工程师来负责。两块板都已经画好，想看是怎么画出来的，就说“从头画一遍电路板”。',
  feed: '供电路径画好了，从输入到舵机，电怎么走都在这张图上。',
  firmware: '固件工程师来负责。选中代码行就可以提问。',
  produce: '交付专家来负责。步骤是按现有零件排的草稿，还没有真正装过一台。',
  energy: '硬件工程师来负责。拖动左边的数值，能看到续航怎么变。',
  cost: '选型表打开了，系统架构师来负责。可以换型号、填报价，也可以改数量。',
  desktop: '软件工程师来负责。画面是提醒出现时的样子，哪里不对就直接说，或者点它。',
}
// What the project could use next. Like the + menu in Claude 3D Builds, it offers up to
// five steps and follows the work: later ones wait for the topic that leads to them.
const benchIdeas = [
  { at: 'home', title: '跑一遍提醒', about: '从任务完成到亮眼，看哪步出问题', q: '把完成提醒跑一遍', screen: 'check' },
  { at: 'home', title: '设计电路板', about: '看工程师一步步画出来', q: '能帮我设计一下电路板吗？', screen: 'circuit' },
  { at: 'home', title: '加电池', about: '不连电脑也能用', q: '加电池，不连电脑也能用', topic: 'battery' },
  { at: 'home', title: '算成本', about: '做 50 台要多少钱', q: '做 50 台要多少钱？', topic: 'cost' },
  { at: 'home', title: '估算续航', about: '电池容量和待机电流', q: '续航能有多久？', topic: 'runtime', after: ['battery'] },
  { at: 'home', title: '比选型', about: '换型号，填写报价', q: '有没有更便宜的零件型号？', screen: 'cost', after: ['cost'] },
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
  { at: 'desktop', title: '改表情', about: '换一个笑脸，或者自己画', q: '笑脸不好看，换一个', screen: 'mood' },
  { at: 'desktop', title: '改提醒时机', about: '看提醒为什么来晚了', q: '提醒为什么晚了两秒？', screen: 'timing' },
  { at: 'desktop', title: '换窗口样式', about: '位置、样子和停留时间', q: '换个提醒窗口的样式', screen: 'popup' },
]

function createScreens({ ui, cmd, generated, busy, touches }) {
  const desks = new Map()
  // Colours and open screens belong to the project, outside its undo history.
  function desk() {
    if (!desks.has(pid)) {
      const saved = library[pid]?.desk || {}, made = []
      for (const m of saved.made || Object.keys(benchRecipes).filter(k => saved.paint?.[benchRecipes[k].role] && k !== 'produce' && k !== 'energy')) {
        const spec = typeof m === 'string' ? benchRecipes[m] : benchCheck(m.spec)
        if (!spec) continue
        const key = typeof m === 'string' ? m : m.key
        if (typeof m !== 'string') benchScreens[key] = benchDraw(spec)
        made.push(key)
      }
      desks.set(pid, { made, hues: { ...saved.hues }, open: (saved.open || []).filter(k => benchScreens[k]?.host && (benchPlace(k) === 'home' || made.includes(benchPlace(k)))), asked: (saved.asked || []).filter(k => typeof k === 'string') })
      const d = desks.get(pid)
      made.forEach(bind)
      for (const k of made) if (d.hues[k]) agentColors[benchScreens[k].role] = d.hues[k]
    }
    return desks.get(pid)
  }
  // What is saved with the project. Composed interfaces keep their description.
  const pack = () => { const d = desk(); return { ...d, made: d.made.map(k => benchRecipes[k] ? k : { key: k, spec: benchScreens[k] }) } }
  const places = () => ['home', ...desk().made]
  const has = k => places().includes(k) || desk().open.includes(k)
  // Colours are drawn at random from the logo and never shared.
  function bind(key) {
    const d = desks.get(pid)
    if (benchColors.includes(d.hues[key])) return
    const unused = c => !Object.values(d.hues).includes(c)
    const free = benchPalette.some(unused) ? benchPalette.filter(unused) : benchColors.filter(unused)
    d.hues[key] = free[Math.floor(Math.random() * free.length)] || ''
  }
  const bound = key => desk().hues[key] || '#dfe2e8'
  // The tool the AI calls: put an interface into the project.
  function make(key, spec) {
    const d = desk()
    if (spec) benchScreens[key] = benchDraw(spec)
    if (key === 'home' || d.made.includes(key)) return
    d.made.push(key)
    bind(key)
    agentColors[benchScreens[key].role] = bound(key)
    ui().built = key
  }
  function unmake(key) {
    const d = desk()
    d.made = d.made.filter(k => k !== key)
    d.open = d.open.filter(k => benchPlace(k) !== key)
    delete d.hues[key]
  }
  function current() {
    return benchScreens[ui().screen]?.eng === eng ? ui().screen : Object.keys(benchScreens).find(k => benchScreens[k].eng === eng) || 'home'
  }
  const place = () => benchPlace(current())
  // The colleague in the chat belongs to the place, so its colour never contradicts the switcher.
  const role = () => benchScreens[place()].role || 0
  function open(keys) {
    const d = desk()
    for (const k of keys) {
      make(benchPlace(k))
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
    return benchIdeas.filter(i => i.at === place() && (i.screen ? !d.open.includes(i.screen) && !d.made.includes(i.screen) : !d.asked.includes(i.topic) && !(i.topic === 'battery' && S.power)) && (!i.after || i.after.some(known))).slice(0, 5)
  }
  const mark = icon => `<svg class="wbMark" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="7" fill="var(--tab-hue)"/><g transform="translate(5 5) scale(.583)" fill="none" style="stroke:var(--mark-ink,#15171c)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${glyphs[icon]}</g></svg>`
  const hue = k => k === 'home' ? 'var(--wb-plain)' : bound(k)
  const tone = k => `--tab-hue:${hue(k)};--mark-ink:${benchInk(hue(k)) === 'light' ? '#fff' : '#15171c'}`
  const news = k => k !== place() && benchScreens[k].role && agentRooms[benchScreens[k].room]?.unread
  const sayOrder = ['desktop', 'produce', 'circuit', 'structure', 'firmware']
  function strip() {
    const u = ui(), now = current(), here = place(), at = benchScreens[here], d = desk(), gen = u.gen?.spec && u.gen.host === now ? u.gen.id : ''
    const working = u.work?.on || u.power && places().some(busy)
    const tab = (command, label, icon, on, cls = '', extra = '') => `<button type="button" data-c="lab-${command}" class="wbTab ${on ? 'chosen' : ''} ${cls}" ${on ? 'aria-current="true"' : ''} ${extra}>${I(icon, 16)}<span>${esc(label)}</span></button>`
    const shut = (command, name) => `<button type="button" class="wbShut" data-c="lab-${command}" aria-label="收起${esc(name)}" title="收起${esc(name)}">${I('X', 13)}</button>`
    // The row holds the functions generated for this interface and nothing else, also while a
    // change is pending. What the change touches is marked in the switcher's list.
    const isOn = k => now === k && !gen && !(u.power && benchScreens[k].host && !benchShared.includes(k))
    const tools = d.open.filter(k => benchPlace(k) === here).map(k => {
      const wait = u.power && k === 'cost' && busy(k)
      return tab('screen:' + k, benchScreens[k].name, benchScreens[k].icon, isOn(k), (u.arriving?.has(k) ? 'wbNew ' : '') + (wait ? 'wbBusy' : ''), `data-room="${benchScreens[k].room}"`) + (isOn(k) && !u.power ? shut('shut:' + k, benchScreens[k].name) : '')
    }).join('')
      + generated().filter(g => benchPlace(g.host) === here).map(g => tab('gnkit:' + g.id, g.spec.title, 'SlidersHorizontal', g.id === gen) + (g.id === gen ? shut('gnclose', g.spec.title) : '')).join('')
    const touched = u.power && !u.power.before ? touches() : {}
    // 整机 takes part through the price list, so it is marked once that function exists.
    if (!d.open.includes('cost')) delete touched.home
    const share = now === 'cost' ? 'home' : here
    if (touched[share] && !touched[share].busy && (here !== 'home' || now === 'cost')) (u.power.seen ||= new Set()).add(share)
    // The selection page belongs to the whole product, so its share of a change is marked there.
    const about = k => touched[k] && !touched[k].busy ? (k === 'home' ? '选型 · ' : '') + touched[k].note : benchScreens[k].about
    const badge = k => touched[k] ? touched[k].busy ? '<em class="wbNews wbWait">修改中</em>' : `<em class="wbNews">${I('Check', 13)}有改动</em>`
      : u.reached?.includes(k) ? '<em class="wbNews">有更新</em>' : news(k) ? '<i class="wbDot"></i>' : ''
    u.arriving = null
    const next = u.menu ? ideas() : []
    return `<div class="wbNav" role="navigation" aria-label="工作台界面" style="${tone(here)}"><div class="wbWhere">
        <button type="button" class="wbPlace ${working ? 'wbBusy' : ''}" data-c="lab-places" data-room="${at.room}" aria-haspopup="true" aria-expanded="${!!u.places}" title="切换界面">${mark(at.icon)}<b>${esc(at.name)}</b>${I('ChevronDown', 15)}${places().some(k => news(k) || u.reached?.includes(k)) && !u.power || Object.keys(touched).some(k => k !== here && !touched[k].busy && !u.power.seen?.has(k)) ? '<i class="wbDot"></i>' : ''}</button>
        ${u.places ? `<div class="wbList wbPlaces" role="group" aria-label="切换界面">${places().map(k => `<div class="${k === here ? 'chosen' : ''}" style="${tone(k)}"><button type="button" data-c="lab-screen:${k}" ${k === here ? 'aria-current="true"' : ''}>${mark(benchScreens[k].icon)}<b>${esc(benchScreens[k].name)}</b><small>${esc(about(k))}</small>${badge(k)}</button>${k === 'home' || u.power ? '' : `<button type="button" class="wbShut" data-c="lab-unmake:${k}" title="移除这个界面" aria-label="移除${esc(benchScreens[k].name)}界面">${I('X', 13)}</button>`}</div>`).join('')}
          ${u.power ? '' : `<p>需要别的界面，说一声就会生成</p><div class="wbSay">${Object.keys(benchRecipes).filter(k => benchRecipes[k].say && !d.made.includes(k)).sort((a, b) => sayOrder.indexOf(a) - sayOrder.indexOf(b)).slice(0, 3).map(k => `<button type="button" data-c="lab-say:${k}">${benchRecipes[k].say}</button>`).join('')}</div>`}</div>` : ''}</div>
      ${tools || !u.power ? '<i class="wbCut"></i>' : ''}<div class="wbTabs">${tools}</div>
      ${u.power ? '' : `<div class="wbAdd"><button type="button" class="wbMenu" data-c="lab-menu" aria-haspopup="true" aria-expanded="${!!u.menu}" aria-label="添加功能" title="添加功能">${I('Plus', 17)}${tools ? '' : '<span>添加功能</span>'}</button>
      ${u.menu ? `<div class="wbList" role="group" aria-label="${at.name}里可以做">${next.map(i => `<button type="button" data-c="lab-idea:${benchIdeas.indexOf(i)}"><b>${i.title}</b><small>${i.about}</small></button>`).join('')}
        <p>${next.length ? '想要别的，直接在对话里说。' : '这里能做的都加上了。想要别的，直接在对话里说。'}</p></div>` : ''}</div>`}</div>`
  }
  // What an applied change reaches: only interfaces that read the same value, minus this one.
  const readers = { hold: ['home', 'desktop', 'energy'], rows: ['home', 'desktop'], pixels: ['home', 'desktop'], bore: ['home', 'structure'] }
  function ripple(values) {
    const u = ui(), reached = [...new Set(values.flatMap(v => readers[v] || []))].filter(k => k !== place() && places().includes(k))
    if (!reached.length) return
    u.reached = [...new Set([...(u.reached || []), ...reached])]
    lightTrail((document.activeElement || document.body).getBoundingClientRect(), reached.map(k => k === 'home' ? '#aeb4bf' : bound(k)))
  }
  // The accent follows the specialist in charge of the visible screen.
  function tint() {
    const r = role()
    document.body.dataset.bench = r ? 'specialist' : 'home'
    document.body.dataset.place = place()
    const tone = place() === 'home' ? '' : bound(place())
    // Two interfaces can share a colleague, who then wears the colour of the open one.
    if (r && tone) agentColors[r] = tone
    document.body.style.setProperty('--place-hue', tone || 'transparent')
    document.body.style.setProperty('--bench-hue', tone || '#ffffff')
    document.body.dataset.ink = benchInk(tone)
    markBench({ key: place(), name: benchScreens[place()].name, icon: benchScreens[place()].icon, tone })
  }
  return { bound, desk, pack, places, has, make, unmake, current, place, role, open, shut, learn, ideas, strip, tint, ripple }
}
