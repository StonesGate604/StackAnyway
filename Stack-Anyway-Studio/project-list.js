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
  function seed(id, title, hours, question, notes, links, news) {
    if (erased.includes(id)) return
    const old = library['sample-' + id]
    const board = {
      nodes: [
        { id: 'question', type: 'textnode', heading: true, size: 1.42, title: question, text: question, x: 0, y: -96, w: 860 },
        ...notes.map(([text, hue, down = 0], i) => ({ id: 'note' + i, type: 'sticky', simple: true, title: text.split('\n')[0], text, x: i % 3 * 300, y: Math.floor(i / 3) * 230 + down, w: 260, color: hues[hue] })),
      ],
      links: links.map(([a, b, from, to]) => ['note' + a, 'note' + b, from, to, '关联', '']),
    }
    // Earlier copies began with a drawing. The ones nobody has opened get the new whiteboard.
    if (old?.updated === '示例' && old.data.nodes[0]?.id === 'shot') Object.assign(old.data, board)
    if (!old) library['sample-' + id] = {
      data: { ...blankProject(title), sample: true, ...board }, snaps: [], messages: [], updated: '示例', savedAt: Date.now() - hours * 3600000, news,
    }
  }
  const across = [[0, 1, 1, 3], [1, 2, 1, 3]]
  seed('pill', '七日药盒', 2, '到点没吃药，谁能知道？', [
    ['奶奶一个人住\n早晚各吃一次药，常常记不清吃没吃。', 0],
    ['闹钟响了就关\n响过以后，没人知道药有没有吃。', 3],
    ['到点没打开\n先亮灯，过半小时再告诉家人。', 1],
    ['平放在桌上\n一格一天，抬手就能打开。', 2],
    ['要能不插电\n餐桌旁边没有插座。', 2],
    ['还没想好\n电池放在哪里？', 4]], [...across, [4, 5, 1, 3]],
    { state: 'ask', who: 4, text: '底部放不下电池，想让你选一种做法。', options: [['底壳加厚', '厚 8 mm'], ['电池移到右侧', '宽 12 mm']] })
  seed('weather', '桌面气象站', 26, '房间闷不闷，看一眼就知道', [
    ['坐久了才觉得闷\n要不要开窗，全凭感觉。', 1],
    ['手机里的天气帮不上\n它说的是外面，不是这间房。', 6],
    ['放在书桌边\n抬头就能看到温度和湿度，一直开着。', 1, 90],
    ['旋钮只做一件事\n转一下，看前几天的记录。', 0],
    ['第一版用料\n主控、屏幕、温湿度探头、旋钮、外壳', 2],
    ['还没想好\n晚上屏幕要不要变暗？', 6, 90]], [...across, [2, 5, 2, 0]],
    { state: 'done', who: 5, text: '第一版用料整理好了，共 5 样。' })
  seed('arm', '桌面夹取臂', 120, '桌上的小零件，谁来夹？', [
    ['螺丝总是掉\n零件太小，手一抖就找不到。', 3],
    ['夹起来，放过去\n一次一个，放进分好的格子。', 0, 70],
    ['先做三个关节\n能转、能抬、能伸，够得到半张桌子。', 4],
    ['先不做\n不用自己认零件，位置由我来点。', 6],
    ['底座要稳\n伸到最远也不能翻。', 4, 70],
    ['还没想好\n底座和夹爪用哪种舵机？', 1]], [...across, [4, 5, 1, 3]],
    { state: 'work', who: 2, text: '正在比较底座和夹爪用的舵机。', then: '舵机比较好了，底座和夹爪用不同大小。', note: '舵机选择\n底座用力矩大的，夹爪用小而轻的' })

  seed('fan', '桌面小风扇', 170, '吹得到人，吹不乱纸', [
    ['夏天坐着就出汗\n空调开低了，同事又冷。', 0],
    ['风只吹到我\n桌上的纸不能飞起来。', 1],
    ['还没想好\n用旋钮，还是自己感应？', 4]], across)
  seed('bell', '静音门铃', 260, '孩子睡着了，也不错过敲门', [
    ['铃一响，孩子就醒\n拔了电池，又会错过快递。', 3],
    ['用灯代替声音\n客厅和书房各放一盏。', 1],
    ['还没想好\n门口那一头怎么供电？', 4]], across)
  seed('keys', '出门提醒灯', 390, '门都关上了，才想起钥匙', [
    ['总在关门以后想起来\n钥匙、门卡、耳机，轮着忘。', 0],
    ['挂在门边\n人走近就亮，少了哪样亮哪盏。', 2],
    ['还没想好\n怎么知道东西还在不在？', 4]], across)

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
    id, title: p.data.title, sample: !!p.data.sample, page: lastPage(p), savedAt: p.savedAt || 0,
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
