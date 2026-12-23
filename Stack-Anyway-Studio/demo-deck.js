// Demo shortcuts never change the gates of the project the user is editing.
const demoDeck = (() => {
  const label = key => ({canvas:'白板', eng3:'RoboCam 整机', ship:'交付'})[key]
  const location = () => stage === 'engine' ? 'eng3' : stage
  const recent = () =>
    Object.entries(library)
      .filter(([, p]) => p.data?.caseId === 'robocam-v1')
      .sort(([, a], [, b]) => (b.savedAt || 0) - (a.savedAt || 0))
  function last() {
    const pair = recent().find(([,p])=>!p.data.liveBoard || p.data.guideStep || p.data.nodes.length || p.lastDemoView!=='canvas')
    if (!pair) return null
    const [id, p] = pair
    const key = p.lastDemoView || ['canvas', 'canvas', 'eng3', 'ship'][savedReach(p)]
    const step = p.data.guideStep
    const chapter = p.data.guideJump || (p.data.liveBoard ? boardDialogue.script(p.data).turns[Math.max(0,(step||1)-1)]?.chapter : 0) || guideTurns[Math.max(0, (step || 1) - 1)]?.[0]
    const title = key === 'canvas' && step != null ? (p.data.liveBoard?boardDialogue.script(p.data).chapters:guide.chapters)[chapter - 1] : label(key)
    return { id, key, title }
  }
  function sync() {
    const button = $('#continueDemo')
    const prev = last()
    button.hidden = !prev || isRobo() || stage !== 'canvas' || !!S.nodes.length
    if (!button.hidden) button.innerHTML = I('Play', 13) + '继续 · ' + esc(prev.title)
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
    const chapters = boardDialogue.study.chapters
      .map((s, i) => link('scene' + (i + 1), '<small>' + String(i + 1).padStart(2, '0') + '</small>' + s))
      .join('')
    pop(
      'RoboCam · 演示目录',
      resume +
        group('主线', 'var(--ink)', link('story', '加电池，从便签讲到交付')) +
        group('白板', 'var(--ink)', chapters) +
        group('工作台', 'var(--ink)', link('eng3', 'RoboCam 整机') + link('circuit', '设计电路板，从头生成') + link('battery', '加电池，四处一起改') + link('generate', '一句话生成界面') + link('check', '整机跑一遍')) +
        group('交付', 'var(--ink)', link('ppt', '演示 PPT') + link('video', '演示视频') + link('build', '装配说明') + link('use', '使用说明') + link('make', '生产资料')) +
        '<div class="deckFoot">跳转使用独立的演示副本，当前项目会保留。' +
        link('scene13', '完整构思画布') +
        link('compact', '完整资料') + link('legacy','旧版构思演示') +
        '</div>',
      'demoDeck',
    )
  }
  function openView(key) {
    if (key === 'eng3') { go('engine'); if (isRobo()) rcLab.show('home') }
    if (key === 'ship') go('ship')
  }
  function command(cmd) {
    if (!cmd.startsWith('deck:')) return false
    const key = cmd.slice(5)
    if (key === 'menu') {
      menu()
      return true
    }
    outside.leave()
    if (key === 'resume') {
      const prev = last()
      if (prev) {
        if (prev.id !== pid) chooseProject(prev.id)
        openView(prev.key)
      }
      return true
    }
    if(key==='legacy') {
      guide.jump(1,true)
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
    // The main story opens on the note it starts from.
    if (key === 'story') {
      guide.jump(13)
      sel = ['idea-try-power']
      refresh()
      guide.frame(['idea-try-power'], false)
      return true
    }
    if (key === 'battery') {
      command('deck:eng3')
      if (!S.power) ask(powerQuestion)
      return true
    }
    // The interface is taken away first, so the colleague and its page are made again.
    if (key === 'circuit') {
      command('deck:eng3')
      if (rcLab.forget('circuit')) ask('能帮我设计一下电路板吗？')
      return true
    }
    if (key === 'check') {
      command('deck:eng3')
      ask('把完成提醒跑一遍')
      return true
    }
    if (['ppt', 'video', 'use', 'make', 'build'].includes(key)) {
      command('deck:ship')
      handover.open(key)
      return true
    }
    if (key === 'generate') {
      command('deck:eng3')
      ask(genExamples[1])
      return true
    }
    if (!label(key)) return true
    const rank = key === 'ship' ? 3 : 2
    const slot = rank === 3 ? 'delivery' : 'engineering'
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
      guide.jump(13,true)
      S.demoSlot = slot
      S.handoff = 'engine'
      projectReach = rank
      S.confirmed = true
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
