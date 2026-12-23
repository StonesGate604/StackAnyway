// The pages outside a project: website, entry (我的项目), community and a work's own page.
// They lie over the project pages and share the app's header, so entering a project only
// changes the tabs. Projects, versions and the whiteboard are the real ones.
const outside = (() => {
  const box = document.createElement('div'), places = document.createElement('div'), body = document.body
  box.id = 'outside'
  box.hidden = true
  places.id = 'places'
  places.setAttribute('role', 'navigation')
  places.setAttribute('aria-label', '项目之外')
  places.innerHTML = [['home', 'FolderOpen', '我的项目'], ['community', 'Grid2X2', '社区']].map(([k, icon, name]) => `<button type="button" data-out="${k}">${I(icon, 17)}<span>${name}</span></button>`).join('')
  $('#phases').before(places)
  $('header').after(box)
  const media = outsideMedia, pages = ['site', 'home', 'community', 'work']
  const pic = (k, alt = '') => `<img src="${media[k]}" alt="${alt}" draggable="false">`
  const q = s => box.querySelector(s)
  let page = '', lang = 'zh'
  try { lang = localStorage.getItem('stack-anyway-v2:language') === 'en' ? 'en' : 'zh' } catch {}

  // Sample projects that a community module can go into. They are ordinary projects.
  const seed = (id, title, notes) => library['sample-' + id] ??= {
    data: { ...blankProject(title), sample: true, sampleShot: id, nodes: [
      { id: 'shot', type: 'picture', title: title + ' · 示意图', src: media[id], x: 0, y: 0, w: 380 },
      ...notes.map((text, i) => ({ id: 'note' + i, type: 'sticky', simple: true, title: text.slice(0, 24), text, x: 420 + i * 270, y: 20, w: 240, color: hues[i % hues.length] })),
    ] }, snaps: [], messages: [], updated: '示例',
  }
  seed('pill', '七日药盒', ['给独居老人用。到点没打开，就提醒家人。', '平放在桌上，一格一天。'])
  seed('weather', '桌面气象站', ['抬头就能看到温度和湿度。', '放在书桌边，一直开着。'])

  // ── Routing ──
  const read = () => location.hash.slice(1).split('/')
  function open(name, detail = '') {
    const next = '#' + name + (detail ? '/' + detail : '')
    if (location.hash === next) return route()
    location.hash = next
  }
  // Called whenever a project is opened, from here or from any menu.
  const projectTab = document.title
  function leave() {
    document.title = projectTab
    if (page) {
      page = ''
      box.hidden = true
      box.replaceChildren()
      delete body.dataset.out
      for (const e of [B, W, $('#assistant'), $('#mobileDock')]) e.inert = false
      dispatchEvent(new Event('resize'))
    }
    // Browsing back returns to the page the project was opened from.
    const next = '#project/' + pid
    if (location.hash !== next) location.hash = next
  }
  function route() {
    const [name, a = ''] = read()
    if (name === 'project') {
      if (a && a !== pid && library[a]) return chooseProject(a)
      return leave()
    }
    const next = pages.includes(name) ? name : 'site'
    const back = pages.indexOf(next) < pages.indexOf(page), moved = page !== next
    closePanel()
    if (!page) save()
    page = next
    body.dataset.out = page
    for (const e of [B, W, $('#assistant'), $('#mobileDock')]) e.inert = true
    box.hidden = false
    box.lang = page === 'site' && lang === 'en' ? 'en' : 'zh-CN'
    document.title = page === 'site' ? outsideWords[lang].title : `${{ home: '我的项目', community: '社区', work: '作品' }[page]} · ${outsideWords.zh.brand}`
    if (page === 'work') work.open(a)
    else box.innerHTML = { site, home, community }[page]()
    if (page === 'community') list()
    if (page === 'site') showShot(shot)
    for (const b of places.children) {
      const on = b.dataset.out === (page === 'work' ? 'community' : page)
      b.classList.toggle('here', on)
      if (on) b.setAttribute('aria-current', 'page')
      else b.removeAttribute('aria-current')
    }
    box.scrollTop = 0
    if (moved && !calm()) box.firstElementChild.animate([{ opacity: 0, transform: `translateX(${back ? -18 : 18}px)` }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.7,.2,1)' })
  }

  // ── Starting a project ──
  const askBox = t => `<form class="oxAsk"><input name="idea" aria-label="${t.ask}" placeholder="${t.ask}" autocomplete="off" maxlength="300"><button class="oxGo" aria-label="${t.go}">${I('ArrowUp', 20)}</button></form><div class="oxIdeas">${t.ideas.map(x => `<button type="button" data-idea="${x}">${x}</button>`).join('')}</div>`
  // The words become the first message and the first note. The workbench holds only the whole
  // product until a request needs more.
  function start(text) {
    const title = text.split(/[，。,.!！?？\n]/)[0].slice(0, 18).trim() || defaultProjectTitle, id = 'p' + uid++
    library[id] = { data: blankProject(title), snaps: [], messages: [] }
    chooseProject(id)
    ask(text)
    if (messages.at(-1)?.cmd === 'saveIdea') run('saveIdea')
  }

  // ── Website ──
  const shots = [['s-structure', '#3bd27c'], ['s-circuit', '#055aff'], ['s-firmware', '#d44fe4'], ['s-cost', '']]
  let shot = 0
  function site() {
    const t = outsideWords[lang], en = lang === 'en'
    return `<div class="oxPage oxSite">
      <div class="oxTop"><div class="oxW"><button type="button" class="oxLogo" data-out="site" aria-label="Stack Anyway"><img src="assets/stack-anyway.svg" alt="" class="wordmark"></button>
        <nav><button type="button" data-to="change">${t.nav[0]}</button><button type="button" data-out="community">${t.nav[1]}</button></nav>
        <div class="oxLang" role="group" aria-label="Language"><button type="button" data-lang="zh" aria-pressed="${!en}">中文</button><button type="button" data-lang="en" aria-pressed="${en}">EN</button></div>
        <button type="button" class="oxB l oxMine" data-out="home">${t.nav[2]}</button><button type="button" class="oxB" data-to="top">${t.nav[3]}</button></div></div>
      <section class="oxHero oxDots"><div class="oxW"><div>${t.brand ? `<p class="oxBrand">${t.brand}</p>` : ''}<h1>${t.h1}</h1><p class="oxLead">${t.lead}</p>${askBox(t)}<p class="oxNote">${t.free}</p></div>
        <div class="oxPic">${pic('robo', t.robo)}${['#d44fe4', '#3bd27c', '#ff794d'].map((c, i) => `<span style="--c:${c}"><i></i>${t.tags[i]}</span>`).join('')}</div></div></section>
      <section class="oxChange" id="oxChange"><div class="oxW"><div class="oxHead"><h2>${t.change}</h2><p></p></div><div class="oxSeg" role="tablist">${t.shots.map((s, i) => `<button type="button" role="tab" data-shot="${i}">${s[0]}</button>`).join('')}</div><div class="oxShot"><img alt=""></div>
        <ol class="oxSaid">${t.said.map(([a, b]) => `<li><b>${a}</b><p>${b}</p></li>`).join('')}</ol><button type="button" class="oxB oxTry" data-play>${t.try}${I('ArrowRight', 17)}</button></div></section>
      <section class="oxSec"><div class="oxW"><h2>${t.three}</h2><div class="oxThree">${t.places.map(([a, b], i) => `<figure>${pic(['s-board', 's-structure', 's-make'][i])}<h3>${a}</h3><p>${b}</p></figure>`).join('')}</div></div></section>
      <section class="oxSec oxTools"><div class="oxW"><div><h2>${t.tools}</h2><p>${t.toolsText}</p></div><ul>${t.formats.map(r => `<li><b>${r[0]}</b><span>${r[1]}</span><span>${r[2]}</span></li>`).join('')}</ul></div></section>
      <section class="oxSec"><div class="oxW"><div class="oxRow"><h2>${t.works}</h2><button type="button" class="oxB l" data-out="community">${t.worksGo}</button></div><div class="oxGrid">${['eyes', 'power', 'knob', 'robo'].map(id => card(outsideWorks.find(w => w.id === id), '', t)).join('')}</div></div></section>
      <section class="oxEnd"><div class="oxW"><img src="assets/stack-anyway.svg" alt="Stack Anyway"><h2>${t.end}</h2><button type="button" class="oxB" data-to="top">${t.endGo}</button></div></section>
      <footer class="oxW"><b>${t.brand ? t.brand + ' ' : ''}Stack Anyway</b><p>${t.foot}</p></footer></div>`
  }
  function showShot(i) {
    shot = i
    const [image, hue] = shots[i], t = outsideWords[lang], sec = q('.oxChange')
    sec.style.setProperty('--f', hue || '')
    sec.dataset.ink = hue ? benchInk(hue) : ''
    sec.querySelector('.oxHead p').textContent = t.shots[i][1]
    const img = sec.querySelector('.oxShot img')
    img.src = media[image]
    img.alt = t.shots[i][0]
    sec.querySelectorAll('[data-shot]').forEach((b, j) => b.setAttribute('aria-selected', String(i === j)))
  }

  // ── Entry ──
  // What is waiting for a decision comes from the project itself.
  function waiting() {
    for (const [id, p] of Object.entries(library)) {
      const w = rcLab.pending(id)
      if (w) return { id, name: p.data.title, ...w }
    }
  }
  function projectCard([id, p]) {
    const d = p.data, robo = d.caseId === 'robocam-v1', note = d.nodes.find(n => n.text)?.text
    const cover = d.sampleShot ? pic(d.sampleShot) : robo ? pic('robo') : `<p>${esc(note || '还没有内容')}</p>`
    const at = d.sample || !robo ? '白板' : ['白板', '白板', '工作台', '交付'][savedReach(p)]
    const facts = [id === 'robocam-v2' ? '整机已经做好' : d.liveBoard ? (d.guideStep ? `对话进行到第 ${d.guideStep} 句` : '从第一句话开始') : at, p.snaps?.length > 1 && p.snaps.length + ' 个版本', d.sample || robo ? '示例' : p.updated]
    return `<button type="button" class="oxCard" data-project="${id}"><span class="oxCover">${cover}</span><b>${esc(d.title)}</b><span class="oxFacts">${facts.filter(Boolean).map(f => `<span>${f}</span>`).join('')}</span></button>`
  }
  const isExample = d => d.sample || d.caseId === 'robocam-v1'
  function home() {
    const w = waiting()
    const all = Object.entries(library).filter(([id, p]) => !(p.data.liveBoard && !p.data.guideStep && id !== pid)).sort(([, a], [, b]) => (b.savedAt || 0) - (a.savedAt || 0))
    const fresh = !w && all.every(([, p]) => isExample(p.data) && !(p.snaps?.length > 1))
    return `<div class="oxPage"><section class="oxStart oxDots"><div><h1>今天想做什么？</h1>${askBox(outsideWords.zh)}</div></section><div class="oxW oxBelow">
      ${w ? `<section class="oxWait"><span class="oxCover">${pic('robo')}</span><div><p>${esc(w.name)} 在等你决定</p><h2>${w.fix ? '电池放头部，还是放背夹？' : '电池先放在头部，看看行不行？'}</h2><p>${w.fix ? `头部约 ${powerHours('head').toFixed(1)} 小时，线要穿过转轴。背夹约 ${powerHours('clip').toFixed(1)} 小时，后盖外移 1.5 mm。` : `四处改动都做好了，还没有应用。约 ${powerHours('head').toFixed(1)} 小时。`}</p></div><button type="button" class="oxB" data-decide="${w.id}">${w.fix ? '看两个方案' : '去看改动'}</button></section>` : ''}
      ${fresh ? `<section class="oxFirst"><div class="oxRow"><div><h2>先看一个做完的</h2><p>RoboCam，显示器上的提醒摄像头。从便签一直走到交付。</p></div><button type="button" class="oxB l" data-project="robocam-v2" data-stage="engine">打开 RoboCam</button></div><div class="oxSteps">${[['s-board', '把问题讲清楚', 'deck:scene1'], ['s-structure', '装进电池', 'deck:battery'], ['s-circuit', '画电路板', 'deck:circuit'], ['s-make', '整理交付', 'deck:make']].map(([k, n, c]) => `<button type="button" data-c="${c}">${pic(k)}<b>${n}</b></button>`).join('')}</div></section>` : ''}
      <h2>全部项目</h2><div class="oxGrid">${all.map(projectCard).join('')}</div></div></div>`
  }

  // ── Community ──
  const filter = { module: true, state: -1, text: '' }
  let into = ''
  const targets = () => Object.entries(library).filter(([, p]) => p.data.caseId !== 'robocam-v1' && !p.data.liveBoard)
  const kind = id => id.startsWith('sample-') ? id.slice(7) : ''
  // [rank, words, colour]. A project without a sample has nothing to check against yet.
  function fitOf(key, id) {
    const f = outsideModules[key][kind(id)]
    return !f ? [3, '还不能核对', ''] : f.no ? [2, '不合适', '#f33442'] : f.fix.length ? [1, `要改 ${f.fix.length} 处`, '#ff794d'] : [0, '能直接用', '#3bd27c']
  }
  function card(w, target = '', t = outsideWords.zh) {
    const fit = target && w.module ? fitOf(w.key, target) : null, en = t !== outsideWords.zh
    return `<button type="button" class="oxCard ${fit?.[0] === 2 ? 'no' : ''}" data-work="${w.id}"><span class="oxCover">${pic(w.id)}${fit ? `<em style="--c:${fit[2] || 'transparent'}">${fit[1]}</em>` : ''}</span><b>${en ? w.en : w.name}</b><span class="oxFacts"><span class="oxState s${w.state}">${t.states[w.state]}</span>${(en ? w.enFacts : w.facts).map(f => `<span>${f}</span>`).join('')}</span></button>`
  }
  const community = () => `<div class="oxPage oxW oxCommunity"><h1>拿一个做好的模块，<wbr>放进你的项目</h1>
    <div class="oxBar"><label class="oxFind">${I('Search', 18)}<input type="search" id="oxFind" value="${esc(filter.text)}" placeholder="想加什么？例如 表情、转动、电池" aria-label="搜索模块和整机"></label><label class="oxInto">放进<select id="oxInto"><option value="">先不选项目</option>${targets().map(([id, p]) => `<option value="${id}" ${id === into ? 'selected' : ''}>${esc(p.data.title)}</option>`).join('')}</select></label></div>
    <div class="oxBar"><div class="oxKind" role="group" aria-label="种类"></div><div class="oxStates" role="group" aria-label="验证状态"></div><small>作品、价格和核对结果均为示意，RoboCam 的数据来自原型</small></div>
    <p class="oxTold" hidden></p><div class="oxGrid"></div><p class="oxNone" hidden></p></div>`
  function list() {
    if (into && !library[into]) into = ''
    const words = filter.text.toLowerCase()
    const all = outsideWorks.filter(w => (filter.state < 0 || w.state === filter.state) && (w.name + w.find + w.facts.join('')).toLowerCase().includes(words))
    const rows = all.filter(w => !!w.module === filter.module)
    if (into && filter.module) rows.sort((a, b) => fitOf(a.key, into)[0] - fitOf(b.key, into)[0])
    q('.oxKind').innerHTML = [[true, '模块'], [false, '整机']].map(([m, n]) => `<button type="button" data-kind="${m}" aria-pressed="${m === filter.module}">${n} ${all.filter(w => !!w.module === m).length}</button>`).join('')
    q('.oxStates').innerHTML = [2, 1, 0].map(i => `<button type="button" data-state="${i}" aria-pressed="${i === filter.state}">${outsideStates[i]}</button>`).join('')
    q('.oxCommunity .oxGrid').innerHTML = rows.map(w => card(w, into)).join('')
    const other = all.length - rows.length, none = q('.oxNone'), names = filter.module ? ['模块', '整机'] : ['整机', '模块']
    none.hidden = !!rows.length
    none.textContent = other ? `${names[0]}里没有，${names[1]}里有 ${other} 个。` : '没有找到。换个词，或者去掉一个条件。'
    const told = q('.oxTold')
    told.hidden = !into || !filter.module
    if (told.hidden) return
    const n = [0, 0, 0, 0], name = esc(library[into].data.title)
    outsideWorks.filter(w => w.module).forEach(w => n[fitOf(w.key, into)[0]]++)
    told.innerHTML = portrait(0, 'oxFace') + `<span>${n[3] ? `「${name}」还没有尺寸和供电信息，现在没法核对。可以先放进去，说清楚以后我再查。` : `我对照了${name}：${n[0]} 个能直接用，${n[1]} 个要改一点，${n[2]} 个不合适。`}</span>`
  }

  // ── A work's own page ──
  const work = (() => {
    const later = '先记成待办'
    let from = 'robo', sel = '', mode = '', tab = 'module', to = '', picks = {}, view = 'after', undoPut = null
    const taken = []
    const title = id => esc(library[id].data.title)
    function openWork(id) {
      const w = outsideWorks.find(x => x.id === id && (x.module || x.id === 'robo')) || outsideWorks.find(x => x.id === 'robo')
      from = w.module && outsideModules[w.key].from ? w.key : 'robo'
      sel = w.key || ''
      to = sel && into && library[into] ? into : ''
      mode = to ? 'check' : ''
      picks = {}; tab = 'module'; view = 'after'; undoPut = null
      box.innerHTML = '<div class="oxPage oxWork"><section class="oxStage oxDots"></section><aside class="oxSide"></aside></div>'
      draw()
    }
    const fit = () => outsideModules[sel]?.[kind(to)]
    function stageHtml() {
      const m = outsideModules[sel], f = to && fit(), k = kind(to), shown = ['check', 'done'].includes(mode) && f && !f.no
      const head = shown ? [title(to), view === 'after' ? `加入${m.name}后` : '现在的版本'] : from === 'robo' ? ['RoboCam', '显示器上的提醒摄像头'] : [m.name, '取自' + m.from]
      let model, dock = ''
      if (shown) {
        model = `<div class="oxModel one">${pic(view === 'after' ? k + '-' + sel : k, head.join('，'))}</div>`
        dock = [['before', '原来的' + title(to)], ['after', '放进后']].map(([v, n]) => `<button type="button" data-w="view:${v}" aria-pressed="${view === v}">${n}</button>`).join('')
      } else if (from !== 'robo') model = `<div class="oxModel one">${pic(m.image, m.name)}</div>`
      else {
        const whole = mode === 'whole'
        model = `<div class="oxModel ${whole ? 'whole' : ''} ${sel && !whole ? 'dim' : ''}">${pic(whole ? 'robo' : 'expl', whole ? 'RoboCam 整机' : 'RoboCam 分解图')}${whole ? '' : (sel ? outsideSpots[sel].shape.map(p => `<img class="lit" src="${media.expl}" alt="" style="clip-path:polygon(${p})">`).join('') : '')
          + Object.entries(outsideSpots).map(([key, s]) => `<button type="button" class="oxSpot ${s.left ? 'left' : ''}" style="left:${s.dot[0]}%;top:${s.dot[1]}%" data-w="module:${key}" aria-pressed="${key === sel}" aria-label="${outsideModules[key].name}"><span>${outsideModules[key].name}</span></button>`).join('')}</div>`
        dock = `<button type="button" data-w="split" aria-pressed="${!whole}">分解</button><button type="button" data-w="whole" aria-pressed="${whole}">整机</button>`
      }
      return `<div class="oxName"><button type="button" data-out="community">${I('ArrowLeft', 16)}社区</button><h1>${head[0]}</h1><p>${head[1]}</p></div>${model}${dock ? `<div class="oxDock">${dock}</div>` : ''}`
    }
    const say = t => `<div class="oxSay">${portrait(0, 'oxFace')}<p>${t}</p></div>`
    const checks = rows => rows.length ? `<ul class="oxChecks">${rows.map(([t, todo]) => `<li class="${todo ? 'todo' : ''}">${I(todo ? 'CircleHelp' : 'Check', 17)}<span>${t}</span></li>`).join('')}</ul>` : ''
    const branch = () => `<ul class="oxBranch"><li><b>${outsideModules[sel]?.from || 'RoboCam'}</b><p>原作</p></li>${taken.map(t => `<li><b>${t.project}，新版本</b><p>取用了${t.module}</p></li>`).join('') || '<li><b>你的下一版</b><p>放进项目后，会接在这里</p></li>'}</ul>`
    const button = (cmd, text, kindOf = '') => `<button type="button" class="oxB ${kindOf}" data-w="${cmd}">${text}</button>`
    function sideHtml() {
      const m = outsideModules[sel], f = to && fit()
      if (tab === 'talk') return [from === 'robo' ? outsideTalk.map(([n, k, t]) => `<div class="oxTalk"><button type="button" data-w="module:${k}">${n}</button><p>${t}</p></div>`).join('') + '<small>示意留言。每条都挂在具体零件上，点名字就能定位。</small>' : '<p>还没有人留言。</p>', '']
      if (tab === 'from') return [`<h2>从哪里来，去了哪里</h2>${branch()}<small>原作以后有更新，会先告诉你差在哪里，不会自动改你的项目。</small>`, '']
      if (mode === 'pick') return [`<h2>把${m.name}放进哪个项目？</h2>${targets().map(([id, p]) => `<button type="button" class="oxPick" data-w="to:${id}">${p.data.sampleShot ? pic(p.data.sampleShot) : I('FolderOpen', 24)}<span><b>${esc(p.data.title)}</b><small>${fitOf(sel, id)[1]}</small></span></button>`).join('')}`, button('back', '返回', 'l')]
      if (mode === 'check' && !f) return [`<h2>${m.name}放进${title(to)}</h2>${say('这个项目还没有尺寸和供电信息，现在没法核对。先放到白板上，说清楚以后我再查合不合适。')}`, button('put', '放到白板上') + button('pick', '换个项目', 'l')]
      if (mode === 'check' && f.no) return [`<h2>${m.name}不适合${title(to)}</h2>${say(f.no)}`, (f.instead ? button('instead:' + f.instead, '看看' + outsideModules[f.instead].name) : '') + button('pick', '换个项目', 'l')]
      if (mode === 'check') {
        const left = f.fix.filter((_, i) => picks[i] == null).length
        return [`<h2>${m.name}放进${title(to)}</h2>${say(f.fix.length ? `大部分能直接用，${f.fix.length} 处要你决定。图里是放进去的样子。` : '都对得上，可以直接放。图里是放进去的样子。')}
          ${f.fix.map((x, i) => `<div class="oxFix"><b>${x[0]}</b><div>${[x[1], x[2], later].map((t, j) => `<button type="button" data-w="choose:${i}:${j}" aria-pressed="${picks[i] === j}">${t}</button>`).join('')}</div></div>`).join('')}${checks(f.ok.map(t => [t]))}`,
          button('put', '放进去，存成新版本') + (left ? `<small>还有 ${left} 处没选，会记成待办。</small>` : '') + button('pick', '换个项目', 'l')]
      }
      if (mode === 'done') {
        const { did, todo } = settled()
        return [`<h2>已放进${title(to)}</h2><p>${f ? '存成了新版本，之前的版本没有动。' : '放在白板上了，之前的版本没有动。'}</p>${checks([...did.map(t => [t]), ...todo.map(t => ['待办：' + t, true])])}${branch()}`, button('open', '打开' + title(to)) + button('undo', '撤回', 'l')]
      }
      if (m) return [`<h2>${m.name}</h2><p>${m.about}</p><dl>${m.specs.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`, button('pick', '放进我的项目') + (from === 'robo' ? button('whole', '看整机资料', 'l') : '')]
      return [`<h2>任务做完了，它朝你笑一下</h2><p>点模型上的圆点，选一个模块带走。</p><dl><div><dt>验证</dt><dd><span class="oxState s1">模拟通过</span></dd></div><div><dt>已知物料</dt><dd>¥445.95，还有 3 项没报价</dd></div><div><dt>主控</dt><dd>XIAO ESP32-S3</dd></div><div><dt>资料</dt><dd>用料、7 步装配、固件源码</dd></div><div><dt>还缺</dt><dd>电路板生产文件、外壳打印文件</dd></div></dl>`, button('fork', '从整机改一版', 'l')]
    }
    function draw() {
      q('.oxStage').innerHTML = stageHtml()
      const [main, foot] = sideHtml()
      q('.oxSide').innerHTML = `<div class="oxTabs" role="tablist">${[['module', from === 'robo' && !sel ? '整机' : '模块'], ['talk', '讨论'], ['from', '来源']].map(([k, n]) => `<button type="button" role="tab" aria-selected="${tab === k}" data-w="tab:${k}">${n}</button>`).join('')}</div><div class="oxBody">${main}</div>${foot ? `<div class="oxFoot">${foot}</div>` : ''}`
    }
    const settled = () => {
      const fix = fit()?.fix || []
      return { did: fix.flatMap((x, i) => picks[i] < 2 ? [x[0] + '：' + x[1 + picks[i]]] : []), todo: fix.flatMap((x, i) => picks[i] == null || picks[i] === 2 ? [x[0]] : []) }
    }
    // A new version on its own branch. The module, what was decided and what is left to do go
    // onto the project's whiteboard, and 小栈 says so in its conversation.
    function setTalk(list) {
      messages = list
      agentRooms.main = { threads: [], ...agentRooms.main, messages: list, freshChat: false }
    }
    function put() {
      const m = outsideModules[sel], { did, todo } = settled(), k = kind(to), source = m.from || 'RoboCam'
      save()
      loadProject(to)
      stage = 'canvas'
      if (!snaps.length) snapshot('放进模块之前')
      const old = { S: clone(S), messages: (agentRooms.main?.messages || messages).slice(), head: versionHead }
      const x = Math.max(0, ...S.nodes.map(n => n.x + (n.w || 240))) + 60, y = Math.min(0, ...S.nodes.map(n => n.y))
      const node = (extra, i) => ({ id: 'm' + uid++, x: x + i * 300, y, ...extra })
      const note = (text, i, hue) => node({ type: 'sticky', simple: true, title: text.split('\n')[0], text, w: 260, color: hues[hue] }, i)
      S.nodes.push(node({ type: 'picture', title: `${m.name} · 取自 ${source}`, src: media[m.image || 'expl'], w: 270 }, 0))
      if (did.length) S.nodes.push(note('已决定\n' + did.join('\n'), 1, 2))
      if (todo.length) S.nodes.push(note('待办\n' + todo.join('\n'), did.length ? 2 : 1, 0))
      if (k) S.sampleShot = k + '-' + sel
      const a = fit() ? `已经放进来，存成了新版本。${todo.length ? `还有 ${todo.length} 处没定：${todo.join('、')}。` : '要改的地方都定好了。'}` : '先放到白板上了。告诉我产品的大小和怎么供电，我再核对合不合适。'
      setTalk([...old.messages, { q: `把${source}的${m.name}放进来`, a, name: roles[0], speaker: 0, ctx: '社区', rev: S.rev, sec: S.sec, pin: S.pin, at: Date.now() }])
      snapshot('加入' + m.name, '加入' + m.name)
      redraw(true)
      const project = pid, added = versionHead, record = { project: esc(S.title), module: m.name }
      taken.push(record)
      undoPut = () => {
        if (pid !== project) { save(); loadProject(project) }
        S = old.S
        setTalk(old.messages)
        snaps = snaps.filter(s => s.seq !== added)
        versionHead = old.head
        taken.splice(taken.indexOf(record), 1)
        stage = 'canvas'
        redraw(true)
        notify(`已撤回，${S.title}恢复到之前的版本`)
      }
    }
    function command(cmd) {
      const [c, a, b] = cmd.split(':')
      if (c === 'module') { sel = a; from = 'robo'; mode = ''; tab = 'module'; to = ''; picks = {} }
      else if (c === 'tab') tab = a
      else if (c === 'view') view = a
      else if (c === 'split') mode = ''
      else if (c === 'whole') { mode = 'whole'; sel = ''; tab = 'module' }
      else if (c === 'pick') { mode = 'pick'; to = '' }
      else if (c === 'back') mode = ''
      else if (c === 'to') { to = into = a; picks = {}; view = 'after'; mode = 'check' }
      else if (c === 'instead') { from = 'robo'; sel = a; picks = {}; view = 'after'; mode = 'check' }
      else if (c === 'choose') picks[a] = +b
      else if (c === 'put') { put(); mode = 'done' }
      else if (c === 'undo') { undoPut?.(); undoPut = null; mode = 'check' }
      else if (c === 'open') return chooseProject(to)
      else if (c === 'fork') {
        const id = 'p' + uid++
        library[id] = { data: { ...roboProject(), title: 'RoboCam 改版', confirmed: true, handoff: 'engine' }, reach: 2, snaps: [], messages: [] }
        chooseProject(id)
        return go('engine')
      }
      draw()
      q(`.oxWork [data-w="${cmd}"]`)?.focus({ preventScroll: true })
    }
    return { open: openWork, command }
  })()

  // ── Events ──
  document.addEventListener('click', e => {
    const b = e.target.closest('#outside button, #places button, header .wordmark')
    if (!b || (b.matches('.wordmark') && !page)) return
    const d = b.dataset
    if (b.matches('header .wordmark')) open('site')
    else if (d.out) open(d.out)
    else if (d.w) work.command(d.w)
    else if (d.work) {
      const w = outsideWorks.find(x => x.id === d.work)
      if (w.module || w.id === 'robo') open('work', w.id)
      else notify('整机样例只做了 RoboCam，这件是示意')
    }
    else if (d.project) { chooseProject(d.project); if (d.stage) go(d.stage) }
    else if (d.decide) { chooseProject(d.decide); go('engine') }
    else if ('play' in d) run('deck:story')
    else if (d.idea) { const i = b.closest('div:not(.oxIdeas)').querySelector('[name=idea]'); i.value = d.idea; i.focus() }
    else if (d.shot) { showShot(+d.shot); b.focus() }
    else if (d.kind) { filter.module = d.kind === 'true'; list(); q(`[data-kind=${d.kind}]`).focus() }
    else if (d.state) { filter.state = filter.state === +d.state ? -1 : +d.state; list(); q(`[data-state="${d.state}"]`).focus() }
    else if (d.to) {
      const smooth = calm() ? 'auto' : 'smooth'
      if (d.to === 'top') { box.scrollTo({ top: 0, behavior: smooth }); q('[name=idea]').focus({ preventScroll: true }) }
      else q('#oxChange').scrollIntoView({ behavior: smooth })
    }
    else if (d.lang) {
      lang = d.lang
      try { localStorage.setItem('stack-anyway-v2:language', lang) } catch {}
      const at = box.scrollTop
      route()
      box.scrollTop = at
      q(`[data-lang=${lang}]`).focus({ preventScroll: true })
    }
  })
  box.addEventListener('submit', e => {
    e.preventDefault()
    const input = e.target.elements.idea, text = input.value.trim()
    if (text) start(text)
    else input.focus()
  })
  box.addEventListener('input', e => { if (e.target.id === 'oxFind') { filter.text = e.target.value.trim(); list() } })
  box.addEventListener('change', e => { if (e.target.id === 'oxInto') { into = e.target.value; list() } })
  // The project's shortcuts rest while another page lies over it.
  window.addEventListener('keydown', e => { if (page && !e.target.closest?.('header, #appMenu, dialog')) e.stopPropagation() }, true)
  window.addEventListener('hashchange', route)

  return { open, leave, route }
})()
outside.route()
