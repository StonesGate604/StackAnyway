// The level above a single project: which page of it is open, and what can be done to a whole
// project. The pages are drawn by src/browser/. Projects, versions and notes are the real ones.
const projectList = (() => {
  const pages = ['home', 'all', 'trash', 'community', 'work', 'lesson']
  const studioTitle = document.title
  let view = null, serial = 0
  // A preview frame may refuse to change the address. The pages work without it.
  const address = hash => { try { if (location.hash !== hash) location.hash = hash } catch {} }

  // Sample projects, so that these pages have something to show. They are ordinary projects.
  // news is what the team reports on the home page. Its facts are written by hand.
  const erasedKey = 'stack-anyway-v2:erased-samples'
  let erased = []
  try { erased = JSON.parse(localStorage.getItem(erasedKey)) || [] } catch {}
  function seed(id, title, hours, notes, news) {
    if (library['sample-' + id] || erased.includes(id)) return
    library['sample-' + id] = {
      data: { ...blankProject(title), sample: true, cover: id, nodes: [
        { id: 'shot', type: 'picture', title: title + ' · 示意图', src: pictures[id] || pictures.blank, x: 0, y: 0, w: 380 },
        ...notes.map((text, i) => ({ id: 'note' + i, type: 'sticky', simple: true, title: text.split('\n')[0].slice(0, 24), text, x: 420 + i % 2 * 270, y: 20 + (i >> 1) * 250, w: 240, color: hues[i % hues.length] })),
      ] }, snaps: [], messages: [], updated: '示例', savedAt: Date.now() - hours * 3600000, news,
    }
  }
  seed('pill', '七日药盒', 2, ['给独居老人用。到点没打开，就提醒家人。', '平放在桌上，一格一天。'],
    { state: 'ask', who: 4, text: '底部放不下电池，想让你选一种做法。', options: [['底壳加厚', '厚 8 mm'], ['电池移到右侧', '宽 12 mm']] })
  seed('weather', '桌面气象站', 26, ['抬头就能看到温度和湿度。', '放在书桌边，一直开着。', '第一版用料\n主控、屏幕、温湿度探头、旋钮、外壳'],
    { state: 'done', who: 5, text: '第一版用料整理好了，共 5 样。' })
  seed('arm', '桌面夹取臂', 120, ['夹起桌面上的小零件，放到指定位置。', '先做三个关节。'],
    { state: 'work', who: 2, text: '正在比较底座和夹爪用的舵机。', then: '舵机比较好了，底座和夹爪用不同大小。', note: '舵机选择\n底座用力矩大的，夹爪用小而轻的' })

  // The sample task that is running finishes while the home page is open.
  let task = 0
  function watchTask() {
    clearTimeout(task)
    if (Object.values(library).some(p => p.news?.state === 'work')) task = setTimeout(() => {
      for (const [id, p] of Object.entries(library)) {
        if (p.news?.state !== 'work') continue
        const { who, then, note } = p.news
        addNotes(id, [[note, 2]])
        p.news = { state: 'done', who, text: then }
      }
      writeLibrary()
    }, 20000)
  }
  // Notes go to the right of everything that is already on the whiteboard.
  function addNotes(id, notes) {
    const data = id === pid ? S : library[id].data
    const x = Math.max(0, ...data.nodes.map(n => n.x + (n.w || 240))) + 40
    data.nodes.push(...notes.map(([text, hue], i) => ({ id: 'm' + uid++, type: 'sticky', simple: true, title: text.split('\n')[0], text, x: x + i * 280, y: 20, w: 240, color: hues[hue] })))
    if (id === pid) library[id].data = clone(S)
  }
  // Answering on the home page is recorded in the project as a note and a version of its own.
  function decide(id, i) {
    const { news } = library[id], [answer, cost] = news.options[i]
    save()
    if (pid !== id) loadProject(id)
    stage = 'canvas'
    addNotes(id, [[`已决定\n${answer}，${cost}`, 2]])
    snapshot('决定：' + answer)
    library[id].news = { state: 'done', who: news.who, text: `收到，按「${answer}」继续。`, label: '已记下' }
    writeLibrary()
  }

  function open(name, id = '') {
    closePanel()
    if (!browsing) {
      save()
      // Nothing keeps drawing behind these pages.
      dispose()
      dispose = () => {}
      pause()
    }
    browsing = true
    document.body.dataset.browser = name
    document.title = { home: '主页', all: '全部项目', trash: '回收站', community: '社区', work: '社区', lesson: '入门' }[name] + ' · Stack Anyway'
    view = { name, id }
    if (name === 'home') watchTask()
    address('#' + name + (id ? '/' + id : ''))
    emit()
  }
  // Which of the three pages a project was left on.
  const lastPage = p => ['canvas', 'engine', 'ship'].includes(p.lastStage) ? p.lastStage : p.data.caseId === 'robocam-v1' && !p.data.liveBoard && savedReach(p) > 1 ? 'engine' : 'canvas'
  function enter(id) {
    const at = lastPage(library[id])
    // A finished task has been seen once its project is opened. A question stays until answered.
    if (library[id].news?.state === 'done') library[id].news = null
    delete document.body.dataset.browser
    view = null
    emit()
    // The project that was loaded before keeps its own time: nobody has touched it.
    chooseProject(id)
    browsing = false
    if (at !== 'canvas') go(at)
    else save()
    document.title = studioTitle
    address('#project/' + id)
    dispatchEvent(new Event('resize'))
  }
  function create(data) {
    const id = 'p' + Date.now().toString(36) + serial++
    library[id] = { data, snaps: [], messages: [] }
    enter(id)
  }
  // The words become the first message and the first note.
  function start(text) {
    if (text === opening) create({ ...boardDialogue.project(), title: 'RoboCam 从头开始' })
    else create(blankProject(text.split(/[，。,.!！?？\n]/)[0].slice(0, 18).trim() || defaultProjectTitle))
    ask(text)
    if (messages.at(-1)?.cmd === 'saveIdea') run('saveIdea')
  }
  // The scripted RoboCam conversation begins with exactly this sentence.
  const opening = boardDialogue.study.turns[0].q

  function patch(id, values) {
    Object.assign(library[id], values)
    writeLibrary()
  }
  function rename(id, title) {
    if (id === pid) S.title = title
    library[id].data.title = title
    writeLibrary()
  }
  function duplicate(id) {
    const copy = clone(library[id])
    copy.data.title += ' 副本'
    delete copy.data.demoSlot
    Object.assign(copy, { starred: false, news: null, savedAt: Date.now(), updated: stamp() })
    library['p' + Date.now().toString(36) + serial++] = copy
    writeLibrary()
  }
  function erase(id) {
    // The studio always has a project loaded. It moves to another one first.
    if (id === pid) {
      const other = Object.keys(library).find(k => k !== id && !library[k].trashedAt) || Object.keys(library).find(k => k !== id)
      if (!other) return notify('至少保留一个项目')
      loadProject(other)
      stage = 'canvas'
    }
    delete library[id]
    if (id.startsWith('sample-')) {
      erased.push(id.slice(7))
      try { localStorage.setItem(erasedKey, JSON.stringify(erased)) } catch {}
    }
    writeLibrary()
  }
  // A demo conversation nobody has started is not a project yet.
  const real = p => !(p.data.liveBoard && !p.data.guideStep && !p.data.nodes.length)
  const rows = () => Object.entries(library).filter(([, p]) => real(p)).map(([id, p]) => ({
    id, title: p.data.title, nodes: p.data.nodes, page: lastPage(p), savedAt: p.savedAt || 0,
    cover: p.data.cover || (p.data.caseId === 'robocam-v1' && !p.data.liveBoard ? 'robo' : ''),
    robo: p.data.caseId === 'robocam-v1', opened: !!p.savedAt, starred: !!p.starred, trashedAt: p.trashedAt || 0,
    news: { ask: { state: 'ask', who: 0, text: '这次改动做好了，等你看过再应用。' }, work: { state: 'work', who: 0, text: '正在改，做好了告诉你。' } }[rcLab.pending(id)] || p.news,
  })).sort((a, b) => b.savedAt - a.savedAt)

  // A community module goes in as a new version on its own branch. The module, what was decided
  // and what is left to do go onto the whiteboard, and 小栈 says so. Returns the way back.
  function put(id, { module, source, picture, cover, did, todo, checked }) {
    save()
    loadProject(id)
    stage = 'canvas'
    if (!snaps.length) snapshot('放进模块之前')
    // The conversation is stored with the project's rooms, so both change together.
    const setTalk = list => {
      messages = list
      agentRooms.main = { threads: [], ...agentRooms.main, messages: list, freshChat: false }
    }
    const old = { S: clone(S), messages: (agentRooms.main?.messages || messages).slice(), head: versionHead }
    const x = Math.max(0, ...S.nodes.map(n => n.x + (n.w || 240))) + 60, y = Math.min(0, ...S.nodes.map(n => n.y))
    const node = (extra, i) => ({ id: 'm' + uid++, x: x + i * 300, y, ...extra })
    const note = (text, i, hue) => node({ type: 'sticky', simple: true, title: text.split('\n')[0], text, w: 260, color: hues[hue] }, i)
    S.nodes.push(node({ type: 'picture', title: `${module} · 取自 ${source}`, src: picture, w: 270 }, 0))
    if (did.length) S.nodes.push(note('已决定\n' + did.join('\n'), 1, 2))
    if (todo.length) S.nodes.push(note('待办\n' + todo.join('\n'), did.length ? 2 : 1, 0))
    if (cover) S.cover = cover
    const a = !checked ? '先放到白板上了。告诉我产品的大小和怎么供电，我再核对合不合适。' : todo.length ? `已经放进来，存成了新版本。还有 ${todo.length} 处没定：${todo.join('、')}。` : '已经放进来，存成了新版本。要改的地方都定好了。'
    setTalk([...old.messages, { q: `把${source}的${module}放进来`, a, name: roles[0], speaker: 0, ctx: '社区', rev: S.rev, sec: S.sec, pin: S.pin, at: Date.now() }])
    snapshot('加入' + module, '加入' + module)
    const added = versionHead
    return () => {
      if (pid !== id) { save(); loadProject(id); stage = 'canvas' }
      S = old.S
      setTalk(old.messages)
      snaps = snaps.filter(s => s.seq !== added)
      versionHead = old.head
      save()
      notify(`已撤回，${S.title}恢复到之前的版本`)
    }
  }
  function route() {
    const [name, id = ''] = decodeURIComponent(location.hash.slice(1)).split('/')
    if (name === 'project' && library[id]) return browsing || id !== pid ? enter(id) : undefined
    const next = pages.includes(name) ? name : 'home'
    if (view?.name !== next || view.id !== id) open(next, next === 'work' || next === 'lesson' ? id : '')
  }
  window.addEventListener('hashchange', route)
  return {
    get view() { return view }, get opening() { return opening },
    // The address names the project on screen, also when a scene opens another copy of it.
    follow: () => { if (!browsing) address('#project/' + pid) },
    open, enter, decide, start, rename, duplicate, erase, put, rows, route,
    blank: () => create(blankProject()),
    // A starter kit opens as an ordinary project with its parts and first steps on the whiteboard.
    kit: ({ title, picture, cover, notes }) => create({ ...blankProject(title), cover, nodes: [
      { id: 'shot', type: 'picture', title, src: picture, x: 0, y: 0, w: 380 },
      ...notes.map((text, i) => ({ id: 'note' + i, type: 'sticky', simple: true, title: text.split('\n')[0], text, x: 420 + i * 300, y: 0, w: 270, color: hues[i] })),
    ] }),
    importModel: () => { create(blankProject()); run('modelEntry') },
    // Two scenes of the finished example, each at the page where it happens.
    example: scene => {
      enter('robocam-v2')
      if (!scene) return
      run(scene)
      // The scene has its own copy. Its name keeps the two apart in the lists.
      if (pid !== 'robocam-v2' && S.title === library['robocam-v2'].data.title) rename(pid, S.title + ' 加电池')
      emit()
    },
    dismiss: id => patch(id, { news: null }),
    star: id => patch(id, { starred: !library[id].starred }),
    trash: id => patch(id, { trashedAt: Date.now() }),
    restore: id => patch(id, { trashedAt: 0 }),
  }
})()
projectList.route()
