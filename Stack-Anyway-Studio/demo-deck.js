// Demo shortcuts never change the gates of the project the user is editing.
const demoDeck = (() => {
  const design = { book: '产品需求文档', overview: '工业设计', interaction: '交互设计', software: '软件设计' }
  const names = {
    ...design,
    system: '系统架构',
    ship: '交付',
    canvas: '构思',
    intro: '交接动画',
    iterate: '交付后修改',
  }
  const label = (key) => (key.startsWith('eng') ? tabs[Number(key.slice(3)) || 1] : names[key])
  function location() {
    if (stage === 'engine') return 'eng' + eng
    if (stage === 'design') return prd.currentSpace()
    return stage
  }
  const recent = () =>
    Object.entries(library)
      .filter(([, p]) => p.data?.caseId === 'robocam-v1')
      .sort(([, a], [, b]) => (b.savedAt || 0) - (a.savedAt || 0))
  function last() {
    const pair = recent()[0]
    if (!pair) return null
    const [id, p] = pair
    const key = p.lastDemoView || ['canvas', 'book', 'eng1', 'ship'][savedReach(p)]
    const step = p.data.guideStep
    const chapter = p.data.guideJump || guideTurns[Math.max(0, (step || 1) - 1)]?.[0]
    const title = key === 'canvas' && step != null ? guide.chapters[chapter - 1] : label(key)
    return { id, key, title }
  }
  function sync() {
    const button = $('#continueDemo')
    const prev = last()
    // Inside your own project the only way into the demo is the start page.
    $('.demoMenu').hidden = !isRobo()
    button.hidden = !prev || isRobo() || stage !== 'canvas' || !!S.nodes.length
    if (!button.hidden) button.innerHTML = '继续上次 · ' + esc(prev.title)
  }
  const link = (key, text) => btn('deck:' + key, text, 'deckLink')
  function menu() {
    const prev = last()
    const resume =
      prev && prev.id !== pid
        ? link('resume', I('Play', 15) + '继续上次 · ' + esc(prev.title) + I('ArrowRight', 15))
        : ''
    const group = (title, color, items) =>
      '<section style="--spot:' + color + '"><h3>' + title + '</h3><div>' + items + '</div></section>'
    const chapters = guide.chapters
      .map((s, i) => link('scene' + (i + 1), '<small>' + String(i + 1).padStart(2, '0') + '</small>' + s))
      .join('')
    const later = Object.entries(design)
      .map(([id, s]) => link(id, s))
      .join('')
    pop(
      'RoboCam · 演示目录',
      resume +
        group('构思', 'var(--ink)', chapters) +
        group('设计', '#d457e0', link('intro', '交接动画') + later) +
        group('系统架构', '#f64c5c', link('system', '模块与分工')) +
        group('工程', '#ff824d', tabs.slice(1).map((s, i) => link('eng' + (i+1), s)).join('')) +
        group('交付', '#41c985', link('ship', '交付清单') + link('iterate', '交付后修改')) +
        '<div class="deckFoot">跳转使用独立的演示副本，当前项目会保留。' +
        link('scene13', '完整构思画布') +
        link('compact', '精简示例') +
        '</div>',
      'demoDeck',
    )
  }
  function openView(key) {
    if (key === 'canvas') return
    if (key.startsWith('eng')) {
      eng = Number(key.slice(3)) || 1
      go('engine')
    } else if (key === 'ship') go('ship')
    else {
      if (key !== 'intro') prd.openDirect(key === 'iterate' ? 'book' : key)
      go('design')
    }
  }
  function command(cmd) {
    if (!cmd.startsWith('deck:')) return false
    const key = cmd.slice(5)
    if (key === 'menu') {
      menu()
      return true
    }
    if (key === 'resume') {
      const prev = last()
      if (prev) {
        if (prev.id !== pid) chooseProject(prev.id)
        openView(prev.key)
      }
      return true
    }
    if (key === 'compact') {
      closePanel()
      createProject('full')
      return true
    }
    if (key.startsWith('scene')) {
      guide.jump(Number(key.slice(5)))
      return true
    }
    if (!label(key)) return true
    const rank = key === 'iterate' || key === 'ship' ? 3 : key.startsWith('eng') ? 2 : 1
    const slot =
      rank === 3 ? 'delivery' : rank === 2 ? 'engineering' : key === 'system' ? 'architecture' : 'design'
    const cached = recent().find(
      ([, p]) =>
        p.data.demoSlot === slot &&
        savedReach(p) === rank &&
        !p.data.prd?.patch &&
        (rank !== 3 || (p.data.confirmed && p.data.test === 'ok')),
    )
    if (cached) {
      chooseProject(cached[0])
    } else {
      guide.jump(13)
      S.demoSlot = slot
      S.handoff = rank >= 2 ? 'engine' : 'design'
      S.archUnlocked = key === 'system' || rank >= 2
      projectReach = rank
      if (rank >= 2) S.confirmed = true
      if (rank === 3) {
        S.test = 'ok'
        S.note = 'RoboCam 演示 · 模拟验证通过'
      }
      save()
    }
    openView(key)
    return true
  }
  return { command, sync, location }
})()
