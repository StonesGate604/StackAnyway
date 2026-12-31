// Local coordination. A delegated review is terminal.
let plans = {}
const planTimers = new Map()
const changeRequest =
  /修改|变更|调整|改[成为用下小大]|改一下|换[成个]|加上|增加|新增|替换|缩短|延长|做成|变成|改到|我希望|我想让|能不能让|我想把|想要/
const formIdea =
  /外壳|外观|造型|圆角|圆形|方形|按键形状|按钮形状|按钮位置|材质|配色|颜色|哑光|磨砂|开孔|壁厚|尺寸/
// First-pass conversations never create work in another room. After delivery
// only a change request from an earlier workspace can start coordination.
function wantsEdit(q) {
  if (/不用(同步|分配|汇报|转发)|不要(同步|分配|汇报|转发)|仅讨论|只问|先聊聊|暂不|先不|别改|不要改|不修改|假如|假设|如果|会影响|有什么影响|有什么区别|为什么|怎么改|如何改|改[过完好]了|修改了|改了吗|改动了|怎么样|有没有|是否|可行吗|影响哪些|先看看|先别|先不动|只看|先讨论|先评估/.test(q)) return false
  return changeRequest.test(q) || /改为|改成|调成|改动|调到|更新为|去掉|删掉|取消掉|改至|设为|设置为|帮我改|换为/.test(q)
}
function shouldCoordinate(source, m) {
  if (m.workspaceEvent) return false
  if (!inIteration() || stage === 'ship' || !hasIdea()) return false
  if (m.applied) return true
  if (m.cmd === 'duration' || m.cmd === 'history' || (m.cmd === 'play' && /当前已是/.test(m.a))) return false
  return wantsEdit(m.q.trim())
}
function reviewPlan(source, message) {
  const q = message.q
  const candidate = message.proposal?.key === 'sec' ? message.proposal.value : null
  const sec = candidate ?? S.sec,
    pin = message.proposal?.key === 'pin' ? message.proposal.value : S.pin,
    wall = message.proposal?.key === 'wall' ? message.proposal.value : S.wall
  const span = sec + ' 秒',
    ms = sec * 1000 + ' ms'
  const timing = [
    ['design', '核对交互说明', '单击后亮起，' + span + '后熄灭'],
    ['hardware', '核对信号时序', '计时器应设为 ' + ms],
    ['firmware', '核对固件计时', 'DURATION_MS 应为 ' + sec * 1000],
  ]
  const pinReview = [
    ['hardware', '核对接口分配', '按键输入 GPIO 0，灯光输出 GPIO ' + pin],
    ['firmware', '核对引脚映射', 'LED_PIN 应与 GPIO ' + pin + ' 一致'],
    ['structure', '复核接口位置', '装配前需确认接口开孔与板边间隙'],
  ]
  const fit = [
    ['structure', '核对外壳参数', '当前壁厚 ' + wall + ' mm，需再核对内腔尺寸'],
    ['design', '检查外观影响', '保留按钮行程和指示灯开窗'],
    ['hardware', '检查装配空间', '主板与外壳的间隙需用样机确认'],
  ]
  const verify = [
    ['firmware', '复核重复单击', '再次单击应从头计时 ' + ms],
    ['hardware', '检查灯光输出', '核对 GPIO ' + pin + ' 的亮起与复位'],
    ['design', '核对验收标准', '单击立即亮起，' + span + '后自动熄灭'],
  ]
  let review, summary, report
  if (message.cmd === 'history') {
    review = [
      ['design', '确认设计基准', '当前设计基于 v' + S.rev + '，反馈时长 ' + S.sec + ' 秒'],
      ['delivery', '检查版本记录', '已有 ' + snaps.length + ' 条版本记录可供对比'],
    ]
    summary = '当前工作版本为 v' + S.rev + '。请在版本历史中核对差异后再决定是否恢复。'
  } else if (candidate !== null || /时长|计时|毫秒|秒|时序/.test(q)) {
    review = timing
    summary =
      candidate !== null
        ? '建议把交互时长调整为 ' + span + '，信号时序和固件统一使用 ' + ms + '。引脚不变，方案尚未应用。'
        : '信号时序和固件应统一为 ' + ms + '。建议在样机上复测连续单击。'
  } else if (/长按/.test(q)) {
    review = [
      ['design', '确认长按手势', '需要明确按住多久才触发'],
      ['firmware', '核对按键逻辑', '需区分单击与长按的触发时机'],
      ['hardware', '核对信号时序', '当前只有单击路径，需增加判断分支'],
    ]
    summary = '先确定长按阈值和渐暗时长，再补充信号时序与固件分支。'
  } else if (/验收|验证|测试/.test(q)) {
    review = verify
    summary = '验收时请检查立即亮起、' + span + '后熄灭和重复单击重新计时。还需实际验证。'
  } else if (message.proposal?.key === 'wall') {
    review = fit
    summary = '核对 ' + wall + ' mm 壁厚下的装配空间和按键行程。'
  } else if (formIdea.test(q) && changeRequest.test(q)) {
    const colorOnly = /颜色|配色|色彩/.test(q) && !/开孔|尺寸|造型|壁厚/.test(q)
    review = colorOnly
      ? [
          ['design', '核对配色方案', '需对照实物色样确认配色'],
          ['structure', '核对表面处理', '打样时检查材料与表面颜色是否一致'],
        ]
      : fit
    report = colorOnly
      ? '这次调整涉及外观配色，需要复核色样和表面处理。'
      : '已记录造型调整，需要复核结构和装配空间。'
    summary = colorOnly
      ? '先确认色样，再更新配色说明。原方案保持不变。'
      : '待核对装配空间和按键行程后再确认外观调整。'
  } else if (/交付|缺什么|清单|导出/.test(q) || source === 'delivery') {
    review = [
      ['design', '核对交互方案', S.confirmed ? '设计已确认' : '设计仍待确认'],
      ['firmware', '核对交付固件', '交付前核对计时值 ' + ms],
      ['delivery', '检查交付内容', '清单已选择 ' + S.files.filter(Boolean).length + ' 项'],
    ]
    summary =
      S.test === 'ok'
        ? '已记录模拟通过。导出前请确认所选文件和版本。'
        : '请先确认设计并记录验证结果，再导出交付包。'
  } else if (/引脚|接线|接口|硬件|GPIO|电路/i.test(q)) {
    review = /开孔|插口|安装|装配|外壳/.test(q) ? pinReview : pinReview.slice(0, 2)
    summary = '请对照 GPIO ' + pin + ' 检查接线与固件配置，再进行通电验证。'
  } else if (/结构|外壳|壁厚|装配|外观|造型/.test(q) || source === 'structure') {
    review = fit
    summary = '以 ' + wall + ' mm 壁厚为基准，下一步用样机核对按钮行程和主板间隙。'
  } else if (source === 'hardware' || source === 'signal') {
    review = pinReview
    summary = '接口与固件应共用 GPIO ' + pin + '。装配前再核对接口位置。'
  } else {
    review = timing
    summary = '当前反馈时长为 ' + span + '。交互预览、信号时序和固件应使用同一计时值。'
  }
  // A changed specification also goes to the release notes. A request for an
  // engineering check alone never creates a delivery task.
  const change = !!message.proposal || !!message.applied || wantsEdit(q)
  const shipping = /交付|说明书|清单|导出|发布/.test(q)
  if (
    source !== 'delivery' &&
    (shipping || (change && !/仅工程|只.*工程|不.*交付/.test(q))) &&
    !review.some(([k]) => k === 'delivery')
  ) {
    review = [
      ...review,
      [
        'delivery',
        '核对交付说明',
        candidate !== null
          ? '方案确认后，将说明中的亮灯时长更新为 ' + span
          : '待方案确认后，同步更新交付清单和版本说明',
      ],
    ]
  }
  if(isRobo()){
    const waiting=/授权|审批/.test(q)
    const topic=waiting?'等待授权':'任务完成'
    summary=waiting?'为等待授权增加安静的眼神提示，审批仍在电脑端完成。':'核对 '+topic+' 的双眼反馈和桌面状态。'
    review=[
      ['design','核对眼神反馈',waiting?'待确认的眼神需与完成微笑区分':'微笑持续 '+span+' 后恢复待机'],
      [agentRooms.desktop?'desktop':'hardware','核对桌面事件','即时更新任务状态，保留原窗口焦点'],
      ['firmware','检查双眼点阵','检查每眼 8 × 8 到 6 × 6 的映射'],
      ['delivery','更新模拟验收项',topic+' · 无声提醒，待实物验证']
    ]
    if(message.proposal?.key==='wall'||formIdea.test(q))review=fit.map(([id,name,detail])=>[id,name,detail.replace('按钮行程和指示灯开窗','镜头开口和双眼灯板间隙')])
  }
  const tasks = review
    .filter(([key]) => roleOf(key) !== roleOf(source))
    .map(([key, label, result]) => ({ key, label, result }))
  return { tasks, summary, report: report || message.a.slice(0, atMost(220)) }
}
function planTurn(m, source) {
  const review = reviewPlan(source, m)
  if (!review.tasks.length) return
  if (
    changeRequest.test(m.q) &&
    formIdea.test(m.q) &&
    !m.proposal && !m.applied &&
    source === 'design'
  ) {
    m.a = review.report
    m.cmd = ''
  }
  const id = m.at + '-' + source
  m.planId = id
  plans[id] = {
    id,
    source,
    iteration: true,
    proposal: m.proposal,
    applied: !!m.applied,
    question: m.q.slice(0, atMost(160)),
    start: Date.now(),
    rev: S.rev,
    pin: S.pin,
    wall: S.wall,
    sec: S.sec,
    phase: 'reply',
    count: 0,
    ...review,
  }
  // Drop orphaned results after the last copy of a thread has been discarded.
  if (Object.keys(plans).length > 80) {
    const refs = new Set([id])
    for (const room of Object.values(agentRooms)) {
      for (const t of [room, ...room.threads])
        for (const turn of t.messages) if (turn.planId) refs.add(turn.planId)
    }
    for (const old of Object.values(plans))
      if (old.phase === 'done' && !refs.has(old.id)) delete plans[old.id]
  }
}
const oldPlan = (f) => !f.bench && ['rev', 'sec', 'pin', 'wall'].some((k) => S[k] !== f[k])
const teamStatus = (f) =>
  ({
    reply: '正在接收反馈',
    report: '正在接收汇报',
    review: '正在判断影响范围',
    dispatch: '正在分配任务',
    work: (f.bench ? '处理中 · ' : '复核中 · ') + f.count + '/' + f.tasks.length,
    collect: '正在汇总反馈',
    done: '已汇总 ' + f.count + ' 项反馈',
  })[f.phase]
function roomActivity(key) {
  for (const f of Object.values(plans).reverse()) {
    if (f.phase === 'reply' || f.phase === 'done') continue
    if (key === 'main') return teamStatus(f)
    if (f.phase === 'work' && f.tasks.slice(f.count).some((t) => t.key === key)) return '正在复核'
  }
  return ''
}
function teamJobs() {
  const jobs = []
  for (const f of Object.values(plans)) {
    if (['report', 'review', 'dispatch', 'collect'].includes(f.phase)) jobs.push({ stage: f.bench ? 'engine' : 'canvas' })
    if (f.phase === 'work')
      for (const t of f.bench ? [] : f.tasks.slice(f.count)) {
        jobs.push({ stage: roleStage[roleOf(t.key)], tab: subTab[t.key] })
      }
  }
  return jobs
}
// Absolute milestones make resuming a background tab or a saved project idempotent.
// One clock for reporting, review, flights into the top navigation and receipt.
const relayTiming = {
  report: 520,
  swap: 1070,
  peek: 380,
  letter: 620,
  pause: 1510,
  get review() { return this.report + this.swap + this.peek + this.letter },
  get dispatch() { return this.review + this.pause },
  get work() { return this.dispatch + 1380 },
  returned(i) { return this.work + 1850 + 590 * i },
  done(n) { return this.returned(n - 1) + 670 },
}
function nextStep(f) {
  if (f.phase === 'reply') return relayTiming.report
  const skip = f.source === 'main' ? relayTiming.review - relayTiming.report : 0
  // Interfaces that a request still needs are made before the work in them starts.
  const grown = f.grow || 0
  if (f.phase === 'report') return relayTiming.review
  if (f.phase === 'review') return relayTiming.dispatch - skip
  if (f.phase === 'dispatch') return relayTiming.work - skip + grown
  if (f.phase === 'work') return relayTiming.returned(f.count) - skip + grown
  if (f.phase === 'collect') return relayTiming.done(f.tasks.length) - skip + grown
  return Infinity
}
function schedulePlan(project, f) {
  const tag = project + ':' + f.id
  if (f.phase === 'done' || planTimers.has(tag)) return
  const tick = () => {
    planTimers.delete(tag)
    const p = library[project]
    if (p?.plans?.[f.id] !== f) return
    const elapsed = Date.now() - f.start
    while (elapsed >= nextStep(f)) {
      if (f.phase === 'reply') f.phase = f.source === 'main' ? 'review' : 'report'
      else if (f.phase === 'report') f.phase = 'review'
      else if (f.phase === 'review') f.phase = 'dispatch'
      else if (f.phase === 'dispatch') f.phase = 'work'
      else if (f.phase === 'work') {
        f.count++
        if (f.count === f.tasks.length) f.phase = 'collect'
      } else f.phase = 'done'
    }
    if (f.phase !== 'reply') publishPlan(project, p, f)
    schedulePlan(project, f)
  }
  planTimers.set(tag, setTimeout(tick, Math.max(0, f.start + nextStep(f) - Date.now())))
}
// The interfaces are ready, so the work starts now instead of at the latest time allowed.
function startWork(project, f, wait = 260) {
  const tag = project + ':' + f.id
  if (f.phase !== 'dispatch') return
  f.grow += Math.min(0, Date.now() + wait - f.start - nextStep(f))
  clearTimeout(planTimers.get(tag))
  planTimers.delete(tag)
  schedulePlan(project, f)
}
function resumePlans() {
  for (const [project, p] of Object.entries(library)) {
    for (const f of Object.values(p.plans || {})) schedulePlan(project, f)
  }
}
function publishPlan(project, p, f) {
  const live = project === pid
  const pinned = thread.scrollHeight - thread.clientHeight - thread.scrollTop < 55
  const top = thread.scrollTop
  const relevant =
    live && (activeRoom === f.source || activeRoom === 'main' || f.tasks.some((t) => t.key === activeRoom))
  function emit(key, question, answer, complete) {
    if (key === 'signal') key = 'hardware'
    const room = (p.agentRooms[key] ||= emptyRoom())
    // If the conversation was archived mid-task, finish in that same transcript.
    const target = [room, ...room.threads].find((t) => t.messages.some((m) => m.planId === f.id)) || room
    let item = target.messages.find((m) => m.planId === f.id)
    const added = !item
    if (!item) {
      item = {
        planId: f.id,
        assignment: key,
        name: roomTitle(key),
        speaker: roleOf(key),
        at: Date.now(),
        rev: f.rev,
        q: question,
      }
      target.messages.push(item)
      if (target.messages.length > 35) target.messages.shift()
    }
    item.a = answer
    if (target === room && (!live || key !== activeRoom || !chatVisible()) && (added || complete)) {
      room.unread = true
      roomViews.set(room, { ...roomViews.get(room), pinned: true, reveal: item })
    }
  }
  if (f.source !== 'main')
    emit(
      'main',
      f.question,
      roomTitle(f.source) +
        '反馈了「' +
        f.question +
        '」。' +
        (f.phase === 'done'
          ? f.tasks.map((t) => roomTitle(t.key) + ' · ' + t.result).join('\n') + '\n' + f.summary
          : teamStatus(f)),
      f.phase === 'done',
    )
  // In the workbench the task card is there when its panel first opens.
  if (['work', 'collect', 'done'].includes(f.phase) || f.bench && f.phase === 'dispatch') {
    f.tasks.forEach((t, i) =>
      emit(t.key, t.label + ' · ' + f.question, i < f.count ? t.result : f.bench ? '正在处理' : '正在复核', i < f.count),
    )
  }
  writeLibrary()
  if (!live) return
  if (f.bench) rcLab.onPlan(f)
  renderNextAction()
  if (advanceHandoff(f)) return
  if (relevant && messages.some((m) => m.planId === f.id)) {
    updateAssistant(true, { pinned, top })
  } else updateStack()
}
function planPanel(f, main = false, recipient = false) {
  const summary = oldPlan(f)
    ? '参数或版本已变更，本轮结论仅供参考。'
    : f.phase === 'done' && main
      ? f.result ? '' : f.summary
      : ''
  return `<section class="planPanel${main ? ' onMain' : ''}${recipient ? ' onRecipient' : ''}" data-plan="${esc(f.id)}" data-progress="${f.phase}" aria-label="协作进度">
       ${relayBlock(f, recipient)}
       ${summary ? `<div class="planSummary">${esc(summary)}</div>` : ''}
     </section>${f.result && f.phase === 'done' && main ? rcLab.results.card(f.result) : ''}`
}
function teamEntry(m, f) {
  const main = m.assignment === 'main'
  const i = f.tasks.findIndex((t) => t.key === m.assignment)
  const busy = main ? f.phase !== 'done' : i >= f.count
  const speaker = main ? 0 : roleOf(m.assignment)
  const from = main ? roleOf(f.source) : 0
  const target = targetNames(f)
  const label = main ? '自动汇报' : '分配任务'
  const quote = main
    ? f.phase === 'report'
      ? '正在发送汇报…'
      : '「' + f.question + '」\n' + f.report
    : f.tasks[i].label + '\n' + '「' + f.question + '」'
  const sheet = !main && f.tasks[i].task
  const copy = main
    ? {
        report: '正在接收' + roles[from] + '的汇报…',
        review: f.bench ? '收到了。我来看看还有哪些部分要跟着改。' : '收到了。我来看看这次修改会影响哪些阶段。',
        dispatch: '我正在把任务发给' + target + '。',
        work: '已发给' + target + '，' + (f.bench ? '正在等他们改完。' : '正在等他们复核。'),
        collect: '已收到反馈，正在汇总。',
        done: target + (f.bench ? '都改完了。' : '已反馈。以下是复核结果。'),
      }[f.phase]
    : busy
      ? '收到，正在' + f.tasks[i].label + '…'
      : f.tasks[i].result + '。'
  return (
    outgoingMessage(sheet ? taskCard(sheet) : esc(quote), from, label) +
    `<div class="reply teamReply"><div class="speaker">${portrait(speaker, 'small', busy)}<strong>${senderName(speaker)}</strong></div><div class="response">${esc(copy)}</div>
    ${planPanel(f, main, !main)}</div>`
  )
}
