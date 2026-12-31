// Shared, non-modal project chat
const narrow = matchMedia('(max-width: 900px)'),
  thread = $('.conversation'),
  promptBox = $('#prompt')
let threads = [],
  freshChat = false,
  chatCache = '',
  isClosed = false,
  thinOpen = false,
  customWidth = 0,
  dragWidth = null
const chatVisible = () => (narrow.matches ? thinOpen : !isClosed)
function resizeWorkspace() {
  $('#shapeMenu').hidden = true
  const initial = cap(Math.round(innerWidth * 0.26), 340, 450)
  const width = cap(customWidth || initial, 310, Math.min(580, Math.max(330, innerWidth * 0.43)))
  const old = B.clientWidth
  document.documentElement.style.setProperty('--chat-width', width + 'px')
  document.body.classList.toggle('chatHidden', !chatVisible())
  document.body.classList.toggle('overlayOpen', narrow.matches && thinOpen)
  $('#assistant').inert = !chatVisible()
  $('#expandAI').setAttribute('aria-expanded', String(chatVisible()))
  $('#resizeAI').setAttribute('aria-valuenow', width)
  $('#workspace').inert = B.inert = narrow.matches && thinOpen
  if (stage === 'canvas' && B.clientWidth && !firstFit) {
    if (autoFit) fit()
    else {
      ox += (B.clientWidth - old) / 2
      layout()
    }
  } else if (stage === 'design') scaleReview()
}
function toggleAI() {
  if (chatVisible()) stopHandoff()
  if (narrow.matches) thinOpen = !thinOpen
  else isClosed = !isClosed
  resizeWorkspace()
  if (chatVisible() && messages.length) scrollLatest()
}
function openAI() {
  if (!chatVisible()) toggleAI()
}
function scrollLatest() {
  thread.scrollTop = thread.scrollHeight
  $('.jump').hidden = true
}
// A long reply opens at its first line. Don't displace someone reading earlier turns.
function revealReply(m) {
  const index = messages.indexOf(m)
  const reply = thread.querySelectorAll('.reply')[index + (thread.querySelector('.seedNote') ? 1 : 0)]
  if (index === -1 || !reply) return scrollLatest()
  const y = reply.getBoundingClientRect().top - thread.getBoundingClientRect().top + thread.scrollTop
  thread.scrollTop = Math.max(0, y - 12)
}
// A task just handed over is read from its first line.
function revealTask() {
  const card = [...thread.querySelectorAll('.taskSheet')].at(-1)?.closest('.outgoing')
  if (!card) return scrollLatest()
  thread.scrollTop = Math.max(0, card.getBoundingClientRect().top - thread.getBoundingClientRect().top + thread.scrollTop - 12)
}
function updateJumpButton() {
  const gap = thread.scrollHeight - thread.scrollTop - thread.clientHeight
  $('.jump').hidden = gap < 100
}
function composer() {
  const send = $('#bar .sendChat')
  send.disabled = promptBox.disabled || !promptBox.value.trim() || isWorking()
  send.title = isWorking() ? '正在回复' : '发送'
  promptBox.style.height = 'auto'
  promptBox.style.height = cap(promptBox.scrollHeight, 52, 136) + 'px'
}
function response(text, actions = '', speaker = 0) {
  return `<div class="reply"><div class="speaker">${portrait(speaker)}</div><div class="response">${text}</div>${actions}</div>`
}
function seed() {
  if(isRobo())return roboSeed()
  const desc = esc((by('a').text || label()).slice(0, atMost(180)))
  return (
    `<div class="seedNote">${btn('locate:a', I('FileText', 14) + '需求笔记' + I('ArrowUpRight', 13), 'fromNote')}<div>${desc}</div></div>` +
    response(
      `我把<b>${esc(label())}</b>整理成了一段可以播放的灯光预览。按下按钮立即亮起，<b>${S.sec} 秒</b>后自动熄灭。`,
      `<div class="artifact">${btn('locate:c', `<span class="artIcon">${I('AudioLines', 20)}</span><span>灯光反馈<small>时序预览 · ${S.sec.toFixed(1)} s</small></span>`, 'artFocus')}${bt('play', 'Play', '播放灯光预览', 'artPlay', 16)}</div>` +
        (by('b') && !refIds.includes('b')
          ? `<p>「长按渐暗」先留作探索。要不要试试把单击时长缩短一点？</p>`
          : ''),
    )
  )
}
// Past chat messages can outlive the revision that offered an action.
function chatAction(message) {
  const command = message.cmd.split(':')[0]
  if (message.planId && plans[message.planId]?.iteration) return ''
  if (command === 'proposal' && inIteration()) return ''
  if (['design','graph','firmware','tab','signal'].includes(command)) return btn('engine', arrow('打开工作台'), 'chatAct')
  if (command === 'check' && stage === 'canvas') return btn('ship', arrow('查看交付'), 'chatAct')
  return (
    (command === 'proposal' && !message.planId ? trace(message.cmd) : '') +
    btn(message.cmd, arrow(esc(message.cta)), 'chatAct')
  )
}
function updateAssistant(force = false, view = null) {
  const changed = useRoom()
  renderNextAction()
  if (changed) view = roomViews.get(agentRooms[activeRoom])
  updateReadout()
  const ix = stages.indexOf(stage)
  const current = getRole(),
    key = JSON.stringify([
      pid,
      activeRoom,
      behind,
      isWorking(),
      S.title,
      stage,
      S.nodes.length,
      hasIdea(),
      unlockedStage(),
      eng,
      signal,
      S.rev,
      S.sec,
      S.pin,
      S.wall,
      S.test,
      label(),
      by('a')?.text,
      !!by('c'),
      !!by('b'),
      refIds,
      messages.length,
      messages.at(-1)?.at,
      freshChat,
    ])
  if (force || key !== chatCache) {
    chatCache = key
    updateStack()
    const log = messages
      .map((m, i) => {
        if(m.prdIntro)return prd.intro(m)
        if (m.board != null) return response(boardNotes(m), '', m.speaker)
        const plan = plans[m.planId]
        if (plan && m.assignment) return teamEntry(m, plan)
        const latest =
          i === messages.findLastIndex((t) => !t.assignment) && m.rev === S.rev && (!m.sec || m.sec === S.sec)
        const cue = S.liveBoard && stage==='canvas' && m.canvasCue && boardDialogue.turns[m.canvasCue-1]
        const locate = cue && boardDialogue.focusIds(m.canvasCue).some(by)
          ? btn('guideLocate:'+m.canvasCue, I('Crosshair',14)+cue.label, 'cueLink') +
            (cue.journey ? btn('guideMap:'+cue.journey,'展开旅程','cueLink cueSource') : '') +
            (cue.source && !__WEB__ ? '<a class="cueLink cueSource" href="https://www.figma.com/design/vhU77dke7wgHF7MJdIfxqY/HUAWEi--Copy-?node-id='+cue.source.replace(':','-')+'" target="_blank" rel="noopener noreferrer">Figma 原稿'+I('ArrowUpRight',12)+'</a>' : '')
          : ''
        const action = locate +
          (plan ? planPanel(plan, plan.source === 'main') : '') + (latest && m.cmd && (!plan || !oldPlan(plan)) ? chatAction(m) : '')
        const speaker = m.speaker ?? Math.max(0, roles.indexOf(m.name))
        if (m.relay)
          return (
            `<div class="relayTitle">${I('ArrowUpRight', 14)}${esc(m.name)} · v${m.rev}</div><div class="relaySubject">${esc(m.q)}</div>` +
            response(esc(spaced(m.a)), '', speaker)
          )
        const snippet = m.brief ? btn('showNote:' + m.brief.id, I('StickyNote', 13) + '<span>来自白板：' + esc(m.brief.text) + '</span>', 'quote fromNote') : m.ids?.length ? `<small class="quote">${I('Link2', 13)}${esc(m.ctx)}</small>` : ''
        return (
          outgoingMessage((m.area?.pic?'<img class="pvThumb" alt="圈选局部" src="'+esc(m.area.pic)+'">':'')+snippet + (m.task ? taskCard(m.task) : esc(m.q)), m.from ?? null, m.from === 0 ? '分配任务' : m.from ? '转交' : '') +
          (pendingTurns.has(m) ? pendingReply(m) : response(m.result ? rcLab.results.card(m.result) : esc(spaced(m.a)), action, speaker))
        )
      })
      .join('')
    const example = stage === 'canvas' && !isRobo() && !current && (S.example || pid === 'demo') && !freshChat && by('a') && by('c')
    const empty = !example && !messages.length
    if (thread.dataset.space !== (stage) || !empty || changed || !thread.classList.contains('greeting') || !thread.querySelector('.hello')) {
      thread.dataset.space = stage
      thread.innerHTML = empty ? welcome() : (example ? seed() : '') + log
      mountRelays(thread)
    } else {
      thread.querySelector('.agentWelcome p').textContent = welcomeCopy()
    }
    thread.classList.toggle('greeting', empty)
    $('#prompts').innerHTML =
      stage === 'canvas' && (S.blankStart || !S.nodes.length)
        ? btn('ideaNote', '写便签', 'ideaChip') +
          btn('ideaImage', '上传草图', 'ideaChip') +
          btn('modelEntry', I('Box', 14) + '3D 模型', 'ideaChip') +
          (S.nodes.length ? btn('organizeIdeas', '整理想法', 'ideaChip') : '')
        : qs()
            .map((t, i) => btn('q:' + i, t, 'ideaChip'))
            .join('')
    $('#stepInfo').innerHTML =
      I('GitBranch', 15) + 'v' + S.rev + `<span> · ${hasIdea() ? state() : '先添加想法'}</span>`
    $('#stepInfo').title = '版本历史 · ' + version()
    requestAnimationFrame(() => {
      if (chatCache !== key) return
      if (view && !view.pinned) thread.scrollTop = view.top || 0
      else if (view?.reveal) revealReply(view.reveal)
      else if (messages.at(-1)?.task) revealTask()
      else if (messages.length) scrollLatest()
      else thread.scrollTop = 0
      updateJumpButton()
    })
  }
  guide.sync()
  const badge = stage === 'canvas' ? ideaScope() : contextName()
  $('#ask').innerHTML =
    I(rcLab.active() && benchAt ? benchAt.icon : stage === 'ship' ? 'Carton' : ix ? roleIcon[current] : sel.length ? 'SquareDashedMousePointer' : 'Whiteboard', 15) + '<span>' + esc(badge) + '</span>' + I('ChevronDown', 13)
  $('#ask').title = '当前上下文 · ' + badge
  promptBox.disabled=false
  if(!prd.active()||current!==0)$('#bar .pvRef')?.remove()
  prd.sync()
  rcLab.syncCad()
  composer()
}
function newChat() {
  stopHandoff()
  const archived = messages.length > 0
  if (archived) threads.unshift({ messages, time: stamp(), freshChat })
  threads = threads.slice(0, 14)
  messages = []
  freshChat = true
  promptBox.value = ''
  save()
  chat()
  if (archived) notify('点击左上角项目名称可切换对话')
}
function listThreads() {
  pop(
    '项目对话',
    item('chat', 'Sparkles', esc(messages[0]?.q.slice(0, atMost(32)) || '当前对话'), '正在使用', true, 'Check') +
      threads
        .map((a, i) => item('thread:' + i, 'Sparkles', esc(a.messages[0].q.slice(0, atMost(32))), a.time))
        .join('') +
      btn('newChat', I('Plus', 16) + '新建对话'),
  )
}
// Share only text from the open thread. The preview is also the copy and export source.
function shareChat() {
  const turns = messages
    .filter((m) => !pendingTurns.has(m))
    .flatMap((m) => [
      (m.assignment ? '协作任务' : m.relay ? '同步问题' : '我') + '\n' + m.q,
      (m.name && m.name !== '产品经理' ? m.name : '项目 AI') + '\n' + spaced(m.a),
    ])
  const note = thread.querySelector('.seedNote > div')
  if (!turns.length && note) {
    turns.push('需求笔记\n' + note.innerText, '项目助理\n' + thread.querySelector('.response').innerText)
  }
  if (!turns.length) {
    pop(
      '共享对话',
      '<p>还没有可共享的消息。发送第一条消息后，就能在这里预览、复制或下载对话。</p>' +
        btn('chat', '开始对话'),
      'sharePreview',
    )
    return
  }
  pop(
    '共享对话',
    '<p>只包含下方文字，不含项目文件、附件或其他对话。</p>' +
      '<textarea id="shareContent" aria-label="共享内容预览" readonly></textarea>' +
      '<div id="copyStatus" role="status"></div><div class="shareActions">' +
      btn('saveTranscript', I('Download', 16) + '下载文本', 'wide') +
      btn('copyTranscript', I('Copy', 16) + '复制对话') +
      '</div>',
    'sharePreview',
  )
  $('#shareContent').value = [S.title, ...turns].join('\n\n')
}
async function copyTranscript() {
  const box = $('#shareContent'),
    feedback = $('#copyStatus')
  try {
    await navigator.clipboard.writeText(box.value)
    feedback.textContent = '已复制到剪贴板'
  } catch {
    if (!box.isConnected) return
    box.focus()
    box.select()
    feedback.textContent = '内容已选中，请使用系统复制功能。'
  }
}
function saveTranscript() {
  const file = document.createElement('a')
  file.href = URL.createObjectURL(
    new Blob(['\uFEFF', $('#shareContent').value], { type: 'text/plain;charset=utf-8' }),
  )
  file.download = S.title.replace(/[^\w\-\u3400-\u9fff]/g, '_') + '-对话.txt'
  file.click()
  setTimeout(() => URL.revokeObjectURL(file.href), 10000)
}
function contextPicker() {
  if (stage === 'canvas') return pickIdeas()
  pop('对话上下文', item('agent', 'Sparkles', '切换 AI 助手', getRole() ? roles[getRole()] : '跟随项目阶段'))
}
function installAssistant() {
  // Some previews block form submission, so sending does not depend on it.
  const send = () => {
    const v = promptBox.value.trim()
    if (!v || isWorking()) return
    promptBox.value = ''
    composer()
    ask(v)
  }
  $('#bar .sendChat').onclick = send
  promptBox.oninput = composer
  promptBox.onkeydown = (e) => {
    if (!e.isComposing && e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }
  thread.onscroll = () => {
    updateJumpButton()
  }
  installPortraitMotion(document.querySelector('#assistant'), promptBox)
  installRelayControls(thread)
  const bar = $('#resizeAI')
  bar.onpointerdown = (e) => {
    bar.setPointerCapture(e.pointerId)
    dragWidth = e.clientX
    document.body.classList.add('resizing')
  }
  bar.onpointermove = (e) => {
    if (dragWidth === null) return
    customWidth = innerWidth - e.clientX
    resizeWorkspace()
  }
  bar.onlostpointercapture = () => {
    dragWidth = null
    document.body.classList.remove('resizing')
  }
  bar.ondblclick = () => {
    customWidth = 0
    resizeWorkspace()
  }
  bar.onkeydown = (e) => {
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault()
      e.stopPropagation()
      customWidth = innerWidth - $('#assistant').offsetLeft + (e.key === 'ArrowLeft' ? 24 : -24)
      resizeWorkspace()
    }
  }
  narrow.onchange = () => {
    thinOpen = false
    resizeWorkspace()
  }
  resizeWorkspace()
}
function focusObject(id) {
  const a = by(id)
  if (!a) return
  if (D.open) closePanel()
  if (stage !== 'canvas') return nav('canvas')
  if (narrow.matches && chatVisible()) toggleAI()
  sel = [id]
  selectedLink = -1
  autoFit = false
  const { pad, top, bottom } = boardMargins()
  const height = B.clientHeight - top - bottom
  const {w,h}=ext(a)
  z = cap(Math.min((B.clientWidth - 2 * pad) / w, height / Math.max(60, h)), 0.06, 1.16)
  ox = B.clientWidth / 2 - (a.x + w / 2) * z
  oy = top + height / 2 - (a.y + h / 2) * z
  layout()
  refresh()
}
function ideasAction(c, id) {
  if (stage === 'canvas' && referenceAction(c, id)) return true
  switch (c) {
    case 'ideaNote':
      if (narrow.matches && chatVisible()) toggleAI()
      placeItem('sticky', pos(B.clientWidth / 2, B.offsetTop + B.clientHeight / 2))
      break
    case 'ideaImage':
      if (narrow.matches && chatVisible()) toggleAI()
      $('#pick').click()
      break
    case 'organizeIdeas':
      ask('帮我整理画布上的想法')
      break
    case 'saveIdea': {
      const message = messages.findLast((m) => !m.assignment)
      if (!message) break
      if (stage !== 'canvas') return nav('canvas')
      if (narrow.matches && chatVisible()) toggleAI()
      remember()
      const p = pos(B.clientWidth / 2, B.offsetTop + B.clientHeight / 2)
      const note = {
        id: 'm' + uid++,
        type: 'sticky',
        simple: true,
        title: message.q.slice(0, atMost(24)),
        text: message.q,
        w: 240,
        x: p.x - 120 + (S.nodes.length % 4) * 28,
        y: p.y - 100 + (S.nodes.length % 4) * 24,
        color: hues[0],
      }
      S.nodes.push(note)
      message.cmd = 'locate:' + note.id
      message.cta = '定位便签'
      sel = [note.id]
      mode = 'select'
      chatCache = ''
      render()
      save()
      break
    }
    case 'flipAgent':
      flipAgent()
      break
    case 'toggleAI':
      toggleAI()
      break
    case 'jumpLatest':
      scrollLatest()
      break
    case 'shareChat':
      shareChat()
      break
    case 'saveTranscript':
      saveTranscript()
      break
    case 'copyTranscript':
      copyTranscript()
      break
    case 'newChat':
      newChat()
      break
    case 'threadList':
      listThreads()
      break
    case 'thread': {
      const prev = threads.splice(Number(id), 1)[0]
      if (messages.length) threads.unshift({ messages, time: stamp(), freshChat })
      promptBox.value = ''
      messages = prev.messages
      freshChat = prev.freshChat
      save()
      chat()
      break
    }
    case 'chatContext':
      contextPicker()
      break
    case 'allObjects':
      sel = []
      refresh()
      chat()
      break
    case 'contextNode':
      sel = sel.includes(id) ? sel.filter((k) => k !== id) : sel.concat(id)
      refresh()
      contextPicker()
      break
    case 'attachChat':
      pop(
        '添加到对话',
        (stage === 'canvas'
          ? item('chatContext', 'Whiteboard', '引用画布内容') +
            item('attachPicture', 'ImagePlus', '添加图片', '放到画布并选中') +
            item('modelEntry', 'Box', '导入 3D 模型', '选择模型或零件作为参考')
          : '') +
          item('agent', 'Sparkles', '选择 AI 助手') +
          item('history', 'History', '查看项目版本'),
      )
      break
    case 'attachPicture':
      closePanel()
      $('#pick').click()
      break
    case 'locate':
      focusObject(id)
      break
    default:
      return boardAction(c, id)
  }
  return true
}
