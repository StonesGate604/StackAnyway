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
  // The way back into an unfinished demo, offered beside the menus on an empty board.
  function resumeTitle() {
    if (isRobo() || stage !== 'canvas' || S.nodes.length) return ''
    return last()?.title || ''
  }
  function earlierTitle() {
    const prev = last()
    return prev && prev.id !== pid ? prev.title : ''
  }
  function openView(key) {
    if (key === 'eng3') { go('engine'); if (isRobo()) rcLab.show('home') }
    if (key === 'ship') go('ship')
  }
  function command(cmd) {
    if (!cmd.startsWith('deck:')) return false
    const key = cmd.slice(5)
    if (key === 'menu') {
      popView('demo', {}, 'demoDeck')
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
    // Its own copy: the battery is in the clip and the lamps are still the firmware's cyan.
    if (key === 'lamp') {
      const old = recent().find(([, p]) => p.data.demoSlot === 'lamp')
      if (old) chooseProject(old[0])
      else {
        guide.jump(13, true)
        S.demoSlot = 'lamp'
        S.handoff = 'engine'
        projectReach = 2
        S.confirmed = true
      }
      S.power = { plan: 'clip', quotes: {}, rule: 'wire' }
      S.tune = { ...S.tune, color: 'cyan', light: 14 }
      save()
      openView('eng3')
      rcLab.reset()
      rcLab.prepare(['structure', 'circuit', 'firmware'])
      rcLab.show('home')
      ask('灯改成白色')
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
  return { command, resumeTitle, earlierTitle, location }
})()
