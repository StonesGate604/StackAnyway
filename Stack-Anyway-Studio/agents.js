// One project, one shared assistant, and an independent discussion per specialist workspace.
const roomNames = ['main', 'design', 'hardware', 'firmware', 'structure', 'delivery', 'desktop']
const roleOf = (key) => key==='arch'?1:(key === 'signal' ? 2 : Math.max(0, roomNames.indexOf(key)))
// The architect also runs the workbench's cost screen.
const inArch = () => prd.inSystem() || stage === 'engine'
const workspaceRole = () => stage === 'engine' ? rcLab.role() : 0
const roomFor = (r) => r===1&&inArch()?'arch':roomNames[r]
const roleStage = ['canvas', 'design', 'engine', 'engine', 'engine', 'ship', 'engine']
const subTab = { signal: 1, hardware: 1, firmware: 2, structure: 3, desktop: 4 }
const pendingTurns = new Map()
// Answers that arrive later than the presentation delay, such as a generated panel.
const turnWork = new WeakMap()
const roomViews = new WeakMap()
const emptyRoom = () => ({ messages: [], threads: [], freshChat: false })
let agentRooms = {},
  activeRoom = '',
  behind = '',
  lastSheet = '',
  previousRoom = ''
function restoreRooms(p) {
  stopHandoff()
  // Keep complete legacy transcripts together, including any archived threads.
  plans = p.plans || {}
  agentRooms = p.agentRooms || {
    main: { messages: p.messages || [], threads: p.threads || [], freshChat: !!p.freshChat },
  }
  // The retired signal workspace shared the hardware specialist.
  if (agentRooms.signal) {
    const old = agentRooms.signal
    if (!agentRooms.hardware) agentRooms.hardware = old
    else {
      const room = agentRooms.hardware
      if (old.messages.length) room.threads.push({messages:old.messages, time:p.updated || '', freshChat:old.freshChat})
      room.threads.push(...old.threads)
    }
    delete agentRooms.signal
  }
  activeRoom = behind = lastSheet = previousRoom = ''
}
function storeRoom() {
  if (!activeRoom) return
  const room = agentRooms[activeRoom]
  Object.assign(room, { messages, threads, freshChat })
  roomViews.set(room, {
    draft: promptBox.value,
    top: thread.scrollTop,
    pinned: thread.scrollHeight - thread.scrollTop - thread.clientHeight < 50,
  })
}
function useRoom() {
  const key = roomFor(getRole())
  const changed = key !== activeRoom
  if (changed) {
    storeRoom()
    previousRoom = activeRoom
    activeRoom = key
    const room = (agentRooms[key] ||= emptyRoom())
    messages = room.messages
    threads = room.threads
    freshChat = room.freshChat
    promptBox.value = roomViews.get(room)?.draft || ''
    room.unread = false
  }
  behind =
    key !== 'main'
      ? 'main'
      : workspaceRole()
        ? roomFor(workspaceRole())
        : roleOverride === 0 && previousRoom && previousRoom !== 'main' && stage !== 'engine'
          ? previousRoom
          : ''
  if (roleOverride === null && !workspaceRole()) behind = ''
  return changed
}
function flipAgent() {
  if (!behind) return
  stopHandoff()
  const target = roleOf(behind)
  exchangeSheets(target === workspaceRole() && target !== 0 ? null : target, false)
  promptBox.focus({ preventScroll: true })
}
const isWorking = () => messages.some((m) => pendingTurns.has(m))
const jobText = {
  arch:'正在核对实现方式',
  desktop: '正在检查桌面端预览',
  main: '正在梳理你的想法',
  design: '正在核对设计要求',
  signal: '正在检查信号路径',
  hardware: '正在核对硬件连接',
  firmware: '正在检查固件逻辑',
  structure: '正在核对结构参数',
  delivery: '正在检查交付清单',
}
function welcomeCopy() {
  if (prd.active()) return inArch() ? '选一个模块，和我核对方案。' : '选中要调整的部分，告诉我怎么改。'

  if (stage === 'engine' && isRobo() && activeRoom !== 'main') return rcLab.greeting()
  if (stage === 'engine') return isRobo() ? '圈出模型上想改的地方，告诉我你的想法。' : '打开示例，探索整机和零件。'
  if (stage === 'ship') return '一起检查交付清单和验证结果。'

  if(guide.active()) return '可以先讲讲最近哪件事让你觉得麻烦。'
  if(isRobo())return ({main:'想先讨论什么情况下需要提醒你？',design:'完成任务时，RoboCam 应该怎么回应？',signal:'从桌面消息到双眼反馈，一起检查信号路径。',hardware:'想看看双眼灯板和镜头的位置吗？',firmware:'一起检查点阵映射和表情时长。',structure:'先看显示器夹具，还是镜头开口？',desktop:'任务连续完成时，状态条怎么更新？',delivery:'一起核对演示包和待实测项目。'})[activeRoom]
  return {
    desktop: '要在电脑上预览设备的反馈效果吗？',
    main: '告诉我你的想法，我们一起探索。',
    design: '想先聊外观，还是看看使用流程？',
    signal: '一起看看信号是怎么传递的？',
    hardware: '你想检查哪一处硬件连接？',
    firmware: '想调整一下按键响应的时长吗？',
    structure: '一起看看外壳厚度和装配间隙？',
    delivery: '要一起核对交付清单吗？',
  }[activeRoom]
}
function welcome() {
  const r = getRole()
  const title = (prd.active() ? '一起看看这份设计' : !r && stage === 'engine' ? '想从哪里开始？' : !r && stage === 'ship' ? '准备交付了吗？' : r ? '嗨，我是' + (r === 1 && inArch() ? '系统架构师' : roles[r]) : '你想创造什么？')
  return `<div class="agentWelcome">${portrait(r, 'hello')}<h3>${title}</h3><p>${welcomeCopy()}</p></div>`
}
// Only pace offline ideation and design. The stored reply stays complete across reloads.
const streams=new WeakMap()
function thinkLabel(m){
  if(m?.searchLabel)return m.searchLabel
  return ({
    1:'正在拆解工作情境',2:'正在补充设计要求',3:'正在梳理使用场景',4:'正在整理提醒优先级',7:'正在找屏幕安装参考',8:'正在对比眼神和表情',9:'正在查看圈选区域',10:'正在核对参考范围',13:'正在对照桌面端草案',14:'正在整理保留与暂缓的方案',16:'正在推演两项任务',20:'正在整理产品目标和约束',22:'正在核对交接内容'
  })[m?.guideTurn]|| (m?.area?'正在查看圈选的模型区域':'')
}
function pace(m,project,key){
  if(m.quick)return 900
  if(m.planId||m.applied||!(stage==='canvas'||stage==='design'&&isRobo()))return m.planId?relayTiming.report:2040
  const wait=thinkLabel(m)?(m.guideTurn===7||m.guideTurn===8?3880:2870):Math.min(2540,1230+m.q.length*29)
  if(reducedMotion.matches)return wait
  const text=Array.from(m.a||'')
  const duration=Math.min(4400,text.length*52)
  setTimeout(()=>{
    if(pid!==project||!pendingTurns.has(m))return
    const start=performance.now()
    const stream=()=>{
      if(!pendingTurns.has(m)||pid!==project)return
      const time=performance.now()-start
      const part=text.slice(0,1+Math.floor(time*text.length/Math.max(1,duration))).join('')
      streams.set(m,part)
      if(activeRoom===key&&messages.at(-1)===m){
        let out=thread.querySelector('.reply.working .response')
        if(!out){
           const line=thread.querySelector('.reply.working .activityText')
           if(line){line.className='response';out=line}
        }
        const pinned=thread.scrollHeight-thread.clientHeight-thread.scrollTop<64
        if(out)out.textContent=part
        if(pinned)scrollLatest()
      }
      if(time<duration)setTimeout(stream,46)
    }
    stream()
  },wait)
  return wait+duration+135
}


function pendingReply(m) {
  if(streams.has(m))return '<div class="reply working"><div class="speaker">'+portrait(getRole(),'small',true)+'</div><div class="response">'+esc(streams.get(m))+'</div></div>'
  const status =thinkLabel(m)||(
    activeRoom !== 'main' && messages.at(-1)?.planId ? '收到，正在向小栈汇报' : jobText[activeRoom])
  return `<div class="reply working"><div class="speaker">${portrait(getRole(), 'small', true)}</div><div class="activityText" role="status">${status}<span aria-hidden="true"><i></i><i></i><i></i></span></div></div>`
}
function refreshActivity() {
  const jobs = [...pendingTurns.values()].filter((job) => job.project === pid)
  jobs.push(...teamJobs())
  for (const b of $$('#phases button, #engineeringNav button[data-c]')) {
    const active = jobs.some((j) => (b.dataset.c === j.stage && !(j.stage==='design'&&inArch())) || (j.stage==='design'&&inArch()&&b.dataset.c==='pd-system') || b.dataset.c === 'tab:' + j.tab)
    // Reading a pending handoff and navigating to the stage have separate rules.
    b.classList.toggle('agentRunning', active)
    if (active) b.setAttribute('aria-busy', 'true')
    else b.removeAttribute('aria-busy')
    const pending = Object.entries(agentRooms).some(
      ([room, data]) =>
        data.unread &&
        data.messages.some((m) => m.assignment) &&
        (b.dataset.c === roleStage[roleOf(room)] || b.dataset.c === 'tab:' + subTab[room]),
    )
    b.classList.toggle('hasMail', pending && !(stage === 'engine' && b.dataset.c === 'engine'))
    b.setAttribute(
      'aria-label',
      (b.dataset.c.startsWith('tab:')
        ? tabs[Number(b.dataset.c.slice(4))]
        : (b.dataset.c==='pd-system'?'系统架构':workspaceNames[stages.indexOf(b.dataset.c)])) + (b.dataset.c === 'engine' && b.title ? '，' + b.title.slice(3) : '') + (active ? '，正在处理' : pending ? '，有未读协作消息' : ''),
    )
  }
  $('#assistant').classList.toggle('hasJob', isWorking() || !!roomActivity(activeRoom))
  $('#quickChat').classList.toggle('hasJob', isWorking() || !!roomActivity(activeRoom))
}
function titleMark(role) {
  const art = role ? specialistMark(role) : assistantMark()
  return `<span class="headerMark" data-agent="${role}" aria-hidden="true">${art}</span>`
}
function updateStack() {
  const r = getRole(),
    back = $('#agentBack'),
    shell = $('#assistant')
  const layered = !!behind
  const title = $('#chatStage')
  const label =
    r===1&&inArch()?(prd.inSystem()?'架构':'成本'):r === 0
      ? '小栈'
      : rcLab.active() && r === rcLab.role()
        ? rcLab.placeName()
      : activeRoom === 'signal'
        ? '信号监视器'
        : roleStage[r] === 'engine'
          ? tabs[subTab[activeRoom]]
          : phases[stages.indexOf(roleStage[r])]
  // Keep the animated face mounted across intermediate chat renders.
  const newFace = title.firstElementChild?.dataset.agent !== String(r) ||
    title.lastChild?.nodeValue !== label
  if (newFace || !r) title.innerHTML = titleMark(r) + label
  if (r) {
    const mark=title.firstElementChild
    const working=isWorking() || !!roomActivity(activeRoom)
    if (!switchingSheets && (newFace || (working && mark.dataset.working !== 'true')))
      greetSpecialist(mark,r,working)
    mark.dataset.working=String(working)
  }
  const header = $('.assistantHead h2')
  header.textContent = r ? senderName(r) : '项目助理'
  header.title = messages[0]?.q || header.textContent
  const chatRole=r===1&&isRobo()?senderName(r):roles[r]
  shell.setAttribute('aria-label', chatRole + '对话')
  thread.setAttribute('aria-label', chatRole + '的当前对话')
  promptBox.setAttribute('aria-label', '向' + chatRole + '提问')
  if (!r && stage !== 'canvas') promptBox.placeholder = '和项目助理讨论当前项目…'
  shell.classList.toggle('hasStack', layered)
  shell.style.setProperty('--sheet-color', agentColors[r])
  shell.dataset.ink = benchInk(agentColors[r])
  title.style.setProperty('--agent-color', agentColors[r])
  back.hidden = !layered
  if (layered) {
    const br = roleOf(behind),
      room = agentRooms[behind]
    const progress = roomActivity(behind)
    const latest = room?.messages.at(-1)
    const summary = latest?.assignment === 'main' && plans[latest.planId]
    const busy = !!progress || room?.messages.some((m) => pendingTurns.has(m))
    const reported = br && latest?.planId && plans[latest.planId]?.source === behind
    const peek =
      progress ||
      (reported && (plans[latest.planId].phase === 'report' ? '正在向小栈汇报' : '已向小栈汇报')) ||
      (busy
        ? '正在工作…'
        : room?.unread
          ? summary
            ? teamStatus(summary)
            : '有新消息'
          : room?.messages.at(-1)?.q || (br ? stage === 'engine' ? '负责这个界面' : '返回专业对话' : stage === 'engine' ? '项目对话' : '构思对话'))
    back.style.setProperty('--rear-color', agentColors[br])
    back.dataset.ink = benchInk(agentColors[br])
    back.style.setProperty('--agent-color', agentColors[br])
    back.setAttribute('aria-label', '切换到' + roles[br] + '的对话')
    back.title = '切换到' + roles[br] + '，保留当前工作区'
    back.innerHTML =
      titleMark(br) +
      '<b>' +
      (br && stage === 'engine' ? roomTitle(behind) : senderName(br)) +
      '</b><span class="peekText">' +
      esc(peek) +
      '</span>' +
      (busy || (room?.unread && !reported) ? '<i class="unread"></i>' : '') +
      '<svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 20V4l-4 4m12-4v16l4-4"/></svg>'
  }
  const sheet = pid + ':' + activeRoom + ':' + behind
  if (lastSheet && lastSheet !== sheet && !switchingSheets) stopHandoff()
  if (
    lastSheet &&
    sheet !== lastSheet &&
    layered &&
    !switchingSheets &&
    !reducedMotion.matches &&
    chatVisible()
  ) {
    const card = $('#chatCard')
    card.getAnimations().forEach((anim) => anim.cancel())
    card.animate([{ transform: 'translateY(19px)' }, { transform: 'translateY(0)' }], {
      duration: 295,
      easing: 'cubic-bezier(.22,.8,.24,1)',
    })
  }
  lastSheet = sheet
  refreshActivity()
}
function settlePortrait(start) {
  const small = thread.querySelector('.working .portraitBox')
  if (!small || !start || !start.width || reducedMotion.matches) return
  scrollLatest()
  const end = small.getBoundingClientRect()
  if (!end.width) return
  const dx = start.x + start.width / 2 - end.x - end.width / 2,
    dy = start.y + start.height / 2 - end.y - end.height / 2
  small.animate(
    [
      { transform: `translate(${dx}px,${dy}px) scale(${start.width / end.width}) rotate(${start.angle})` },
      { transform: 'translate(0,0) scale(.94) rotate(2deg)', offset: 0.8 },
      { transform: 'none' },
    ],
    { duration: 480, easing: 'cubic-bezier(.26,.65,.28,1)' },
  )
}
function postTurn(m) {
  stopHandoff()
  const hello = thread.querySelector('.hello')
  const start = hello?.getBoundingClientRect()
  if (start) start.angle = getComputedStyle(hello).getPropertyValue('--tilt') || '-6deg'
  const r = getRole(),
    key = activeRoom,
    project = pid
  m.name = roles[r]
  m.speaker = r
  if (rcLab.carried()) m.brief = rcLab.carried()
  if (rcLab.passed() !== null) m.from = rcLab.passed()
  if (m.from === 0 && !m.task) m.task = taskBrief(genSubjects(m.q)[0], m.q)
  if (m.cmd?.startsWith('proposal:')) m.proposal = {key:'sec',value:Number(m.cmd.split(':')[1])}
  const jobStage = prd.active() ? 'canvas' : r && stage !== 'engine' ? roleStage[r] : stage
  const job = { project, stage: jobStage, tab: jobStage === 'engine' ? subTab[key] : null }
  pendingTurns.set(m, job)
  if (shouldCoordinate(key, m)) planTurn(m, key)
  if (m.proposal && !m.planId && inIteration()) {
    // A hypothetical question may be discussed without modifying the revision.
    m.cmd = ''
    delete m.proposal
  }
  messages = [...messages, m].slice(S.liveBoard ? -boardDialogue.turns.length - 35 : -35)
  countDemoTokens(m.q, m.a)
  save()
  if (m.applied) updateAssistant(true)
  else chat()
  settlePortrait(start)
  // This offline prototype has an immediate local answer. Only presentation is timed.
  setTimeout(
    async () => {
      if (turnWork.has(m)) {
        await turnWork.get(m).catch(() => {})
        if (pid === project) save()
      }
      pendingTurns.delete(m)
      const room = library[project]?.agentRooms?.[key]
      if (pid !== project) return
      if (activeRoom === key && messages.includes(m)) {
        const pinned = thread.scrollHeight - thread.clientHeight - thread.scrollTop < 70
        const oldTop = thread.scrollTop
        updateAssistant(true, { pinned, top: oldTop, reveal: m })
        const finished =
          thread.querySelectorAll('.reply')[messages.indexOf(m) + (thread.querySelector('.seedNote') ? 1 : 0)]
        if (finished) {
          finished.classList.add('justDone')
          cast.acknowledge(finished.querySelector('.portraitBox'))
        }
      } else {
        if (room?.messages.includes(m) && !(handoff?.f.id === m.planId && m.planId && behind === key)) {
          room.unread = true
          roomViews.set(room, { ...roomViews.get(room), pinned: true, reveal: m })
        }
        updateStack()
      }
    },
    pace(m,project,key),
  )
  if (m.planId) {
    startHandoff(plans[m.planId])
    schedulePlan(project, plans[m.planId])
  }
}
