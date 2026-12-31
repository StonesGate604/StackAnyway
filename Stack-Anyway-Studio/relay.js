// The transcript owns the messages. This file only presents the transfer between
// each conversation header and the real stage navigation, including read-only replay.
const senderName = (r) => (r === 0 ? '小栈 · 项目助理' : r===1&&isRobo()?(inArch()?'系统架构师':'设计师'):roles[r])
const roomTitle = key => key === 'arch' ? '系统架构师' : roles[roleOf(key)]
// Workbench tasks fly to the screen tabs, everything else to the project tabs.
const targetStages = (f) => f.bench ? f.tasks.map((t) => 'lab:' + t.key) : [...new Set(f.tasks.map((t) => roleStage[roleOf(t.key)]))]
function targetNames(f) {
  const labels = f.bench ? f.tasks.map((t) => roomTitle(t.key)) : targetStages(f).map((key) => phases[stages.indexOf(key)])
  return labels.length === 1 ? labels[0] : labels.slice(0, -1).join('、') + '和' + labels.at(-1)
}
function outgoingMessage(body, from = null, label = '') {
  const self = from === null
  const name = self ? '我' : from === 0 ? '小栈' : roles[from]
  const avatar = self
    ? '<span class="selfPortrait" role="img" aria-label="我的头像"></span>'
    : portrait(from, 'tiny')
  return `<div class="outgoing" data-from="${self ? 'me' : from}">
    <div class="byline"><strong>${name}</strong>${label ? '<span>' + label + '</span>' : ''}${avatar}</div>
    <div class="question">${body}</div></div>`
}
function syncAvatars() {
  const face = $('#avatar .portrait').firstElementChild
  if (face)
    for (const box of thread.querySelectorAll('.selfPortrait')) box.replaceChildren(face.cloneNode(true))
}
function relayLabel(f) {
  return {
    reply: '正在接收',
    report: roomTitle(f.source) + '正在汇报',
    review: '正在判断影响范围',
    dispatch: f.grow ? '正在生成要用的界面' : '发送至' + targetNames(f),
    work: (f.bench ? '处理中 · ' : '复核中 · ') + f.count + ' / ' + f.tasks.length,
    collect: '小栈正在汇总',
    done: '已汇总 ' + f.tasks.length + ' 项反馈',
  }[f.phase]
}
const relayTitles = {
  desktop: '软件',
  design: '设计',
  signal: '信号监视器',
  hardware: '电路',
  firmware: '固件',
  structure: '结构',
  delivery: '交付',
  arch: '成本',
}
function relayIcon(kind) {
  const mark = {
    path: '<circle cx="5" cy="12" r="2.6"/><circle cx="18.5" cy="5" r="2.6"/><circle cx="18.5" cy="19" r="2.6"/><path d="M8 12c5 0 3-7 8-7M8 12c5 0 3 7 8 7"/>',
    done: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.6 2.8L16 9"/>',
    play: '<path d="M4 10a8.4 8.4 0 1 1 1.6 7M4 5v5h5"/><path fill="currentColor" stroke="none" d="M10 8l6 4-6 4z"/>',
    stop: '<rect x="5" y="5" width="14" height="14" rx="3" fill="currentColor" stroke="none"/>',
    check: '<path d="m5 12 4.8 5L19 7"/>',
  }
  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${kind === 'check' ? 3 : 1.85}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${mark[kind]}</svg>`
}
function relayRows(f) {
  return f.tasks
    .map((t, i) => {
      const finished = i < f.count
      const busy = !finished && f.phase === 'work'
      return `<div class="reviewLine" data-progress="${finished ? 'done' : busy ? 'working' : 'waiting'}">
        <span class="reviewMark">${finished ? relayIcon('check') : '<i class="reviewDot"></i>'}</span>
        <strong>${relayTitles[t.key]}</strong><span class="relayResult">${esc(finished ? t.result : t.label)}</span>
      </div>`
    })
    .join('')
}
function relayBlock(f, recipient) {
  if (recipient) {
    const complete = f.count > f.tasks.findIndex((t) => t.key === activeRoom)
    return `<div class="reportDone">${complete ? relayIcon('check') + '已反馈给小栈' : relayIcon('path') + '正在复核'}</div>`
  }
  const action =
    f.phase === 'done'
      ? `<button type="button" class="relayReplay" aria-label="回放本次协作" aria-pressed="false">${relayIcon('play')}回放</button>`
      : ''
  const items = ['dispatch', 'work', 'collect', 'done'].includes(f.phase) ? relayRows(f) : ''
  return `<div class="relayBlock"><div class="relayBar"><b role="status">${relayIcon(f.phase === 'done' ? 'done' : 'path')}${relayLabel(f)}</b>${action}</div>
    ${items ? '<div class="reviews">' + items + '</div>' : ''}</div>`
}

// A handoff belongs to the visible project, never to a background or restored job.
let handoff = null,
  switchingSheets = false
function stopHandoff() {
  finishExchange()
  const run = handoff
  if (!run) return
  handoff = null
  const ending = run.onStop
  run.timers.forEach(clearTimeout)
  run.animations.forEach((a) => a.cancel())
  run.layer?.remove()
  run.corners.forEach(n=>n.remove())
  for (const el of document.querySelectorAll('.replayWorking')) el.classList.remove('replayWorking')
  $('#assistant').classList.remove('sortingSheets')
  if (run.replay && run.card?.isConnected) run.card.innerHTML = run.saved
  ending?.()
}
function startHandoff(f, card = null, swapping = false) {
  // A letter may be queued while the panels are still changing places.
  if (!swapping) stopHandoff()
  if (!chatVisible() || document.hidden) return
  handoff = {
    f,
    project: pid,
    stage,
    replay: !!card,
    card,
    saved: card?.innerHTML,
    timers: [], corners:new Set(),
    animations: [],
  }
}
function afterBeat(run, delay, fn) {
  run.timers.push(
    setTimeout(() => {
      if (run === handoff && chatVisible() && !document.hidden) fn()
    }, delay / (run.rate || 1)),
  )
}
function movePart(run, node, frames, duration, delay = 0, easing = 'cubic-bezier(.22,.78,.26,1)', fill = 'backwards') {
  if (!node || reducedMotion.matches) return
  const rate = run.rate || 1
  const a = node.animate(frames, { duration: duration / rate, delay: delay / rate, easing, fill })
  run.animations.push(a)
}
function centerOf(el) {
  const b = el.getBoundingClientRect()
  return { x: b.left + b.width / 2, y: b.top + b.height / 2 }
}
const stageMark = key => key.startsWith('lab:') ? document.querySelector('.wbTab[data-room="' + key.slice(4) + '"] > :first-child') || document.querySelector('.wbPlace .wbMark') : document.querySelector('#phases [data-c="' + key + '"] .phaseMark')
let sheetMotion
function finishExchange() {
  if (!sheetMotion) return
  const old = sheetMotion
  sheetMotion = null
  clearTimeout(old.timer)
  old.animations.forEach(a=>a.cancel())
  old.outgoing.remove()
  $('#assistant').classList.remove('sortingSheets')
}

// Keep a non-interactive impression of the departing sheet until the new one
// covers it. Only the live conversation owns focus, control IDs and events.
function takeSheet(front) {
  const copy = front.cloneNode(true)
  const controls = [front, ...front.querySelectorAll('[id]')]
  const copies = [copy,...copy.querySelectorAll('[id]')]
  copies.forEach((node,i)=>{
    const css = getComputedStyle(controls[i])
    for (const prop of ['display','align-items','justify-content','flex-direction','flex','font',
        'gap','padding','margin','width','height','min-height','border','border-radius','color',
        'background-color','box-shadow','overflow','white-space','text-overflow']) {
      node.style.setProperty(prop,css.getPropertyValue(prop))
    }
    node.removeAttribute('id')
  })
  copy.classList.add('departingSheet')
  copy.setAttribute('aria-hidden','true')
  copy.inert=true
  copy.style.setProperty('--sheet-color',getComputedStyle(front).getPropertyValue('--sheet-color'))
  copy.style.cssText+=';position:absolute;top:'+front.offsetTop+'px;left:'+front.offsetLeft+'px;margin:0;'
  copy.querySelectorAll('[data-c],[data-menu]').forEach(e=>{e.removeAttribute('data-c');e.removeAttribute('data-menu')})
  front.parentElement.append(copy)
  copy.querySelector('.conversation').scrollTop=thread.scrollTop
  return copy
}

const exchangeSheets = (target,automatic) => stackSwap(() => { roleOverride=target; syncChrome() }, automatic)
// Any change that puts another conversation in front.
function stackSwap(change,automatic,rate=1) {
  finishExchange()
  const shell=$('#assistant'), front=$('#chatCard'), back=$('#agentBack')
  const animate=!reducedMotion.matches && chatVisible()
  const old=animate ? takeSheet(front) : null
  if (animate) shell.classList.add('sortingSheets')
  switchingSheets=true
  try {
    change()
    if (automatic) scrollLatest()
  } finally { switchingSheets=false }
  if(!old) return
  const run=sheetMotion={outgoing:old,animations:[],rate}
  if (back.hidden) return finishExchange()
  const step=front.offsetTop-back.offsetTop, rise=old.offsetTop-back.offsetTop
  const room=shell.getBoundingClientRect().left
  const slide=Math.min(76,Math.max(12,room*.58))
  const angle=room>100? -2.8:-.7
  const duration=automatic ? relayTiming.swap : 860
  const dim=bodyIsLight() ? .87 : .69
  const under='brightness('+dim+') saturate(.76)'
  const soft='cubic-bezier(.36,.05,.26,.98)'
  // Let the title recede before the next one crosses it.
  for (const item of old.querySelector('.assistantHead').children) {
    movePart(run,item,[{opacity:1},{opacity:1,offset:.22},{opacity:0,offset:.43},{opacity:0}],duration,0,soft,'both')
  }
  // Pull the front card away, then seat it in the narrower slot. Colour and
  // shadow change in the same direction as the movement through depth.
  movePart(run,old,[
    {transform:'none',opacity:1,filter:'none'},
    {transform:`translate(${-.38*slide}px,13px) scale(.996) rotate(${angle*.32}deg)`,opacity:1,offset:.22},
    {transform:`translate(${-slide}px,6px) scale(.965) rotate(${angle}deg)`,opacity:1,filter:'brightness(.86)',offset:.43},
    {transform:`translate(${-slide*.76}px,${-rise*.55}px) scale(.92) rotate(${angle*.82}deg)`,filter:under,opacity:.74,offset:.56},
    {transform:`translate(${-slide*.22}px,${-rise}px) scale(.92) rotate(-.5deg)`,filter:under,opacity:0,offset:.69},
    {transform:`translateY(${-rise}px) scale(.92)`,filter:under,opacity:0}
  ],duration,0,soft)
  movePart(run,back,[
    {transform:`translate(${-slide}px,20px) scale(.92)`,opacity:0},
    {transform:`translate(${-slide*.83}px,12px) scale(.95) rotate(${angle*.82}deg)`,opacity:0,offset:.48},
    {transform:`translate(${-slide*.4}px,-3px) rotate(${angle*.44}deg)`,opacity:1,offset:.65},
    {transform:'translate(1px,-2px)',opacity:1,offset:.85},
    {transform:'none',opacity:1}
  ],duration,0,soft)
  movePart(run,front,[
    {transform:`translateY(${-step}px) scaleX(.95)`,filter:under},
    {transform:`translate(5px,${-step-3}px) scale(.948) rotate(.6deg)`,filter:under,offset:.32},
    {transform:`translate(10px,${-step*.42}px) scale(.942) rotate(.9deg)`,filter:'brightness(.89)',offset:.54},
    {transform:'translate(0,7px) scale(.997)',filter:'none',offset:.81},
    {transform:'none',filter:'none'}
  ],duration,0,soft)
  movePart(run,thread,[{opacity:0,transform:'translateY(-5px)'},{opacity:1,transform:'none'}],duration*.34,duration*.53)
  run.timer=setTimeout(finishExchange,duration/rate)
}
const bodyIsLight = () => document.body.dataset.theme === 'light'

// The left end of a title bar is its character's head. At rest it is the bar's own corner;
// leaning out, it is a rounded square tilted by `lean`, joined to the bar by two soft curves.
// `high` is the visible height of the bar, so a bar at the back never reaches over the one in front.
const lean = -20, barHigh = 52
function cornerPose(t, role=1, high=barHigh) {
  const blend=(a,b)=>a+(b-a)*t
  const half=high<48 ? 16.5 : 18.5, round=12, cx=-7, cy=high<48 ? 17.5 : 20, foot=high-1.5
  const c=Math.cos(lean*Math.PI/180), s=Math.sin(lean*Math.PI/180)
  const at=(x,y)=>[cx+x*c-y*s, cy+x*s+y*c], k=.4477*round, h=half, q=half-round
  // Each point: where it lies on the plain corner, then where it lies on the leaning head.
  const points=[
    [[0,foot],[0,foot]],
    [[0,foot-3],[0,foot-7]], [[0,foot-6],at(-q+4,h)], [[0,foot-9],at(-q,h)],
    [[0,foot-11],at(-h+k,h)], [[0,foot-14],at(-h,h-k)], [[0,foot-17],at(-h,q)],
    [[0,26],at(-h,q/3)], [[0,20],at(-h,-q/3)], [[0,14],at(-h,-q)],
    [[0,6.3],at(-h,-h+k)], [[6.3,0],at(-h+k,-h)], [[14,0],at(-q,-h)],
    [[17,0],at(-q/3,-h)], [[20,0],at(q/3,-h)], [[24,0],at(q,-h)],
    [[31,0],at(q+11,-h)], [[38,0],[34,0]], [[48,0],[48,0]],
  ].map(([a,b])=>blend(a[0],b[0]).toFixed(2)+' '+blend(a[1],b[1]).toFixed(2))
  const rim='M'+points[0]+points.slice(1).map((p,i)=>(i%3?' ':'C')+p).join('')
  const place=(x,y,a,sx=1,sy=sx)=>`translate(${x}px,${y}px) rotate(${a}deg) scale(${sx},${sy})`
  const fx=blend(role===1 ? 19.5 : 20.5,cx), fy=blend(26.5,cy)
  // The headset is worn level around the eyes. Hats rest on the corner and move to the top of the head.
  const hat=role===3
    ? place(fx,fy,lean*t,blend(1,1.1),blend(1,.84))
    : (([x,y,a],[u,v])=>place(blend(x,u),blend(y,v),blend(a,lean-3),blend(1,.95)))(role===1 ? [6.4,12.4,-31] : [10.3,11.6,-24], at(-1,-h+1))
  // Inside the bar the fill stops at once, so the shadow that falls on the bar stays whole.
  return { d:rim+`L48 1.5 L16 2 L6 6 L1.5 16 L1.5 ${foot} Z`, rim, fx, fy, hat, frames:place(fx,fy,lean*t,blend(1,.92)) }
}
// Reuse the full-size silhouettes for the trim; the chat sheet itself is the body.
const plainEyes = '<g class="gaze"><g class="edgeEyes"><rect x="-9.3" y="-4.9" width="4.5" height="9.8" rx="2.25"/><rect x="4.8" y="-4.9" width="4.5" height="9.8" rx="2.25"/></g></g>'
const edgeArt = {
  1: '<g transform="scale(.37) translate(-55 -32)"><path d="M53 9l-2-5" stroke="#653D80" stroke-width="5"/><path d="M12 27C12 15 32 7 55 7S98 15 98 27C98 33 83 34 55 34S12 33 12 27Z" fill="#653D80"/></g>',
  2: '',
  3: '<g fill="#B94728"><path d="M-16 0V-11.5A16 16 0 0 1 16 -11.5V0" fill="none" stroke="#B94728" stroke-width="2.1"/><rect x="-19.2" y="-6.6" width="6.4" height="13.2" rx="3.1"/><rect x="12.8" y="-6.6" width="6.4" height="13.2" rx="3.1"/></g>',
  4: '<g transform="scale(.33) translate(-64 -41)"><path d="M16 39Q18 11 53 11H75Q110 11 112 39Z" fill="#FFA45A"/><rect x="8" y="36" width="112" height="11" rx="5.5" fill="#FFBF73"/><rect x="56" y="7" width="16" height="29" rx="4" fill="#FFBF73"/></g>',
  5: '<g transform="scale(.33) translate(-64 -40)"><path d="M16 41Q13 10 55 10H74Q107 10 112 35L16 41Z" fill="#18955E"/><path d="M15 41C44 28 95 19 120 29Q129 35 112 40Q99 43 79 41Q47 38 15 44Z" fill="#116C4C"/></g>',
  6: '<g transform="scale(.35) translate(-64 -33)">'+cast.hair+'</g>'
}
function specialistMark(role) {
  const architecture = cast.index(role) === 2
  const rest = cornerPose(0,role)
  const glasses = architecture
    ? '<g fill="none" stroke="#1C1C24" stroke-width="1.6"><rect x="-13.4" y="-7" width="12.4" height="14" rx="3.4"/><rect x="1" y="-7" width="12.4" height="14" rx="3.4"/><path d="M-18-1h4M-1-1h2M14-1h4"/></g>'
    : role===2 ? '<g fill="none" stroke="#1C1C24" stroke-width="1.7"><circle cx="7" r="8.3"/><path d="M15.5 0h2.2"/></g>' : ''
  return `<svg class="roleEdge" viewBox="0 0 60 40" aria-hidden="true" focusable="false" fill="#1C1C24" stroke-linecap="round" stroke-linejoin="round">
    <path class="paperEdge" d="${rest.d}"/><path class="paperRim" d="${rest.rim}"/>
    <g class="hatPose" style="transform:${rest.hat}"><g class="edgeTrim">${architecture?'':edgeArt[role]}</g></g>
    <g class="framePose" style="transform:${rest.frames}">${glasses}${plainEyes}</g>
  </svg>`
}
function assistantMark() {
  return '<svg viewBox="0 0 128 128" aria-hidden="true" fill="#1C1C24"><g class="gaze"><g class="eyelids"><rect x="40" y="51" width="11" height="26" rx="5.5"/><rect x="77" y="51" width="11" height="26" rx="5.5"/></g><g class="joy" opacity="0"><path d="M36 66q9-16 18 0M74 66q9-16 18 0" fill="none" stroke="#1C1C24" stroke-linecap="round"/></g></g></svg>'
}
// Short, one-shot acknowledgements. Never loop while the user is reading.
function greetSpecialist(mark,role,working) {
  if (reducedMotion.matches || !chatVisible() || !mark?.isConnected) return
  const play=(selector,frames,duration,lag=0)=>{
    const part=mark.querySelector(selector)
    if (!part) return
    part.getAnimations().forEach(a=>a.cancel())
    part.animate(frames,{duration,delay:lag+(working?0:240),easing:'ease-in-out'})
  }
  if (role===5) {
    play('.edgeEyes',[{transform:'scaleY(1)'},{transform:'scaleY(.12)',offset:.46},{transform:'scaleY(1)'}],172,130)
    play('.edgeTrim',[{transform:'none'},{transform:'translateY(-1.7px) rotate(-7deg)',offset:.38},
      {transform:'translateY(.4px) rotate(1deg)',offset:.78},{transform:'none'}],530)
    return
  }
  play('.edgeEyes',[{transform:'scaleY(1)'},{transform:'scaleY(.12)',offset:.46},
    {transform:'scaleY(1)'}],172,role===3?200:130)
  if (role===3) {
    play('.edgeTrim',[{transform:'none'},{transform:'scale(.93,1.06)',offset:.3},
      {transform:'scale(1.03,.98)',offset:.63},{transform:'none'}],430)
  } else if (role===4) {
    play('.edgeTrim',[{transform:'none'},{transform:'translateY(1.65px) rotate(4deg)',offset:.43},
      {transform:'translateY(-.9px) rotate(-2deg)',offset:.7},{transform:'none'}],450)
  }
}
// A copy that leaves the title bar also leaves the rules that colour it there.
function keepInk(mark, copy) {
  const filter = selector => { const part = mark.querySelector(selector); return part ? getComputedStyle(part).filter : 'none' }
  for (const [from, to] of [['.eyelids', '.eyelids'], ['.edgeEyes', '.edgeEyes'], ['.roleEdge', '.framePose']]) {
    const part = copy.querySelector(to)
    if (part) part.style.filter = filter(from)
  }
}
// The colour behind a title. 小栈's own title bar is transparent and shows its panel.
const paperOf = (...nodes) => nodes.map(n => getComputedStyle(n).backgroundColor).find(c => c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') || '#fff'
const visibleHeight = (rear, bounds) => rear ? Math.min(barHigh, $('#chatCard').getBoundingClientRect().top - bounds.top) : bounds.height
function specialistHandoff(run, rear, head, mark, delay, foldAt) {
  const role=Number(mark.dataset.agent)
  const shell=$('#assistant'), base=shell.getBoundingClientRect(), bounds=head.getBoundingClientRect()
  const slot=document.createElement('span')
  slot.setAttribute('aria-hidden','true')
  slot.className='cornerBud specialistBud '+(rear?'rearBud':'frontBud')
  slot.style.left=bounds.left-base.left-shell.clientLeft+'px'
  slot.style.top=bounds.top-base.top-shell.clientTop+'px'
  slot.style.setProperty('--edge-paper',paperOf(head))
  slot.style.setProperty('--agent-color',agentColors[role])
  const high=visibleHeight(rear,bounds)
  const amount=bounds.left<54 ? .32 : 1
  const end=cornerPose(amount,role,high)
  slot.style.setProperty('--face-x',end.fx+'px')
  slot.style.setProperty('--face-y',end.fy+'px')
  // Use a stable replica through transcript updates, which rebuild the titles.
  slot.innerHTML='<span class="budAnchor"><span class="budFace"></span></span>'
  slot.firstElementChild.dataset.tilt=lean*amount
  const face=slot.querySelector('.budFace')
  face.dataset.agent=role
  face.append(mark.querySelector('.roleEdge').cloneNode(true))
  keepInk(mark,face)
  shell.append(slot)
  run.corners.add(slot)
  const duration=foldAt+395-delay
  const stops=[
    [0,0],[270,1.055],[405,1],[560,.94],[690,1.025],[820,1],
    [foldAt-delay,1],[duration,0]
  ]
  const frames=stops.map(([ms,t])=>({offset:ms/duration,...cornerPose(t*amount,role,high)}))
  for (const [selector,key,value] of [
    ['.paperEdge','d',f=>'path("'+f.d+'")'],['.paperRim','d',f=>'path("'+f.rim+'")'],['.hatPose','transform',f=>f.hat],
    ['.framePose','transform',f=>f.frames]
  ]) {
    movePart(run,slot.querySelector(selector),frames.map(f=>({
      [key]:value(f),offset:f.offset,easing:'cubic-bezier(.33,0,.24,1)'
    })),duration,delay,'linear','both')
  }
  afterBeat(run,delay+duration,()=>{slot.remove();run.corners.delete(slot)})
  return slot.querySelector('.budAnchor')
}

// 小栈 leans out in the same way, drawn with its own plain eyes.
function unfurl(run, rear, delay, foldAt) {
  const head = rear ? $('#agentBack') : $('#chatCard .assistantHead')
  const mark = head?.querySelector('.headerMark')
  if (!mark || reducedMotion.matches || !head.getClientRects().length) return null
  if (mark.querySelector('.roleEdge')) return specialistHandoff(run,rear,head,mark,delay,foldAt)
  const shell = $('#assistant')
  const slot = document.createElement('span')
  slot.className = 'cornerBud ' + (rear ? 'rearBud' : 'frontBud')
  slot.setAttribute('aria-hidden', 'true')
  slot.innerHTML = '<span class="budAnchor"></span>'
  const face = mark.cloneNode(true)
  face.className = 'budFace'
  keepInk(mark,face)
  const anchor = slot.querySelector('.budAnchor')
  anchor.append(face)
  shell.append(slot)
  run.corners.add(slot)
  const bounds = head.getBoundingClientRect(), base = shell.getBoundingClientRect()
  const icon = mark.getBoundingClientRect()
  const h = visibleHeight(rear,bounds)
  const scale = Math.min(1, h/46)
  const amount = bounds.left < 54 ? .32 : 1, pose = cornerPose(amount,0,h)
  const tilt = lean*amount, x = pose.fx, y = pose.fy, size = 34*scale
  slot.style.left = bounds.left - base.left - shell.clientLeft + 'px'
  slot.style.top = bounds.top - base.top - shell.clientTop + 'px'
  anchor.dataset.tilt = tilt
  Object.assign(anchor.style, {left:x+'px',top:y+'px',width:size+'px',height:size+'px'})
  const dx = icon.left + icon.width/2 - bounds.left - x
  const dy = icon.top + icon.height/2 - bounds.top - y
  const start = `translate(${dx}px,${dy}px) rotate(0deg) scale(${icon.width/size})`
  // A small overshoot, then a held pose during the exchange.
  const total = foldAt-delay+395
  const unfold = (part, key, initial, peak, held) => {
    if (!part) return
    movePart(run,part,[
      {[key]:initial,easing:'cubic-bezier(.31,0,.24,1)'},
      {[key]:peak,offset:275/total,easing:'cubic-bezier(.2,.65,.3,1)'},
      {[key]:held,offset:405/total},
      {[key]:held,offset:1-395/total,easing:'cubic-bezier(.48,0,.24,1)'},
      {[key]:initial}
    ],total,delay,'linear','both')
  }
  slot.insertAdjacentHTML('afterbegin','<svg class="relayCheek" viewBox="0 0 60 40"><path class="paperEdge"/><path class="paperRim"/></svg>')
  slot.style.setProperty('--edge-paper',rear ? paperOf(head) : paperOf(head,$('#chatCard'),shell))
  for (const [part,key] of [['.paperEdge','d'],['.paperRim','rim']]) {
    const shape=t=>'path("'+cornerPose(t*amount,0,h)[key]+'")'
    unfold(slot.querySelector(part),'d',shape(0),shape(1.05),shape(1))
  }
  unfold(face,'transform',start,
    `translate(0px,-1px) rotate(${tilt-2}deg) scale(1.025)`,
    `translate(0px,0px) rotate(${tilt}deg) scale(1)`)

  // Only the assistant uses the plain, two-eye mark.
  afterBeat(run, delay+total, () => {
    slot.remove()
    run.corners.delete(slot)
  })
  return anchor
}
// Convert a screen-space target to the tilted 128-unit portrait. Otherwise
// looking straight at the moving letter would make the character look past it.
function sight(actor, point, amount = 1) {
  const center = centerOf(actor)
  const role = actor.querySelector('.budFace')?.dataset.agent
  const dx = point.x - center.x, dy = (point.y - center.y) * 1.6
  const distance = Math.hypot(dx, dy, 10)
  const range = role === '0' ? 19 : role === '1' ? 1.6 : role === '2' ? 1.35 : 1.9
  const angle = Number(actor.dataset.tilt || 0)*Math.PI/180
  const c = Math.cos(angle), s = Math.sin(angle)
  const k = range*amount/distance
  return `translate(${k*(c*dx+s*.78*dy)}px,${k*(-s*dx+c*.78*dy)}px)`
}
const straightAhead = 'translate(0px,0px)'
function glance(run, actor, points) {
  const gaze = actor?.querySelector('.budFace .gaze')
  if (!gaze) return
  const start = points[0][0], duration = points.at(-1)[0] - start
  const frames = points.map(([time,transform]) => ({
    offset:(time-start)/duration, transform, easing:'cubic-bezier(.3,0,.2,1)'
  }))
  // A later glance must not override the envelope tracking during its delay.
  movePart(run, gaze, frames, duration, start, 'linear', 'forwards')
}

// One motion for both directions of a conversation. Only the sender,
// receiver and colour of the letter change between report and handover.
function exchangeLetter(run, origin, recipient, hue, goal='main') {
  const {peek,letter}=relayTiming
  const received=peek+letter
  const toReceiver=sight(origin,centerOf(recipient))
  glance(run,origin,[
    [95,straightAhead],[315,toReceiver],[received,toReceiver],[received+270,straightAhead]
  ])
  const toSender=sight(recipient,centerOf(origin))
  glance(run,recipient,[
    [165,straightAhead],[peek-45,toSender],[peek+60,toSender],[received-150,straightAhead]
  ])
  afterBeat(run,peek-110,()=>{
    bounce(run,origin,0,-1)
    sendLetter(run,origin,recipient,hue,{report:true,goal,delay:110,duration:letter})
  })
}
function peekHandoff(run) {
  if (reducedMotion.matches) return
  const {peek, letter, pause} = relayTiming
  const outgoing = run.f.source !== 'main'
  const received = outgoing ? peek+letter : 0
  const dispatch = received+pause
  const reportingInFront = activeRoom === run.f.source
  if (outgoing) {
    run.origin = reportingInFront || behind === run.f.source
      ? unfurl(run, !reportingInFront, 0, received+15)
      : stageMark(roleStage[roleOf(run.f.source)])
  }
  const hub = run.hub = unfurl(run, activeRoom !== 'main', outgoing?65:0, dispatch+1150)
  if (!hub) return
  if (outgoing && run.origin) {
    exchangeLetter(run,run.origin,hub,agentColors[roleOf(run.f.source)])
  }
  const eyes = hub.querySelector('.eyelids')
  if (outgoing) {
    // A quick smile acknowledges receipt before attention shifts to the tabs.
    const beat = received+24
    movePart(run,eyes,[
      {opacity:1,transform:'none'}, {opacity:0,transform:'scaleY(.16)',offset:.19},
      {opacity:0,transform:'scaleY(.16)',offset:.73}, {opacity:1,transform:'none'}
    ],350,beat,'ease-in-out')
    movePart(run,hub.querySelector('.joy'),[
      {opacity:0,transform:'scaleY(.2)'}, {opacity:1,transform:'scaleY(1)',offset:.22},
      {opacity:1,transform:'scaleY(1)',offset:.69}, {opacity:0,transform:'scaleY(.2)'}
    ],315,beat+18,'ease-in-out')
  } else {
    movePart(run,eyes,[{transform:'none'},{transform:'scaleY(.08)',offset:.48},{transform:'none'}],
      180,400,'ease-in-out')
  }
  // Look at the actual destinations in reading order, even on replay, mobile,
  // or a single-recipient run. Hold the look until the envelopes arrive.
  const targets = targetStages(run.f).map(stageMark).filter(Boolean).map(centerOf).sort((a,b)=>a.x-b.x)
  if (!targets.length) return
  const lookAt = received+(outgoing?400:625)
  const beat = (dispatch-110-lookAt)/targets.length
  const scan = [[lookAt,straightAhead]]
  targets.forEach((pt,i)=>{
    const at = lookAt+i*beat
    const pose = sight(hub,pt)
    // Consecutive tabs have similar bearings. Relax briefly between fixations.
    if (i) scan.push([at+beat*.17,sight(hub,targets[i-1],.48)])
    scan.push([at+Math.min(195,beat*.52),pose],[at+beat,pose])
  })
  scan.push([dispatch+1050,scan.at(-1)[1]],[dispatch+1410,straightAhead])
  glance(run,hub,scan)
}
function armOverlay(run) {
  if (run.layer) return run.layer
  const layer = document.createElement('div')
  layer.className = 'relayFlight'
  layer.setAttribute('aria-hidden', 'true')
  document.body.append(layer)
  return (run.layer = layer)
}
function bounce(run, actor, delay, sign = 1) {
  if (actor.closest('.specialistBud')) return // its edge already nods with the throw
  movePart(
    run,
    actor,
    [
      { transform: 'none' },
      { transform: `translateY(1px) scale(1.04,.95) rotate(${-3 * sign}deg)`, offset: 0.25 },
      { transform: `translateY(-1px) scale(1.02) rotate(${2 * sign}deg)`, offset: 0.56 },
      { transform: 'none' },
    ],
    380,
    delay,
    'ease-in-out',
  )
}
function sendLetter(run, from, to, hue, config = {}) {
  if (!from || !to || reducedMotion.matches) return
  const { delay = 0, duration = 880, branch = 0, report = false, goal = 'main' } = config
  if (!to.getBoundingClientRect().width || !from.getBoundingClientRect().width) return
  const host = armOverlay(run), node = document.createElement('div')
  node.className = 'letterRoute'
  node.dataset.to = goal
  node.style.setProperty('--letter',hue)
  // Keep the envelope beside the eyes at take-off and landing. The path
  // only supplies coordinates, so no guideline ever appears on the page.
  const source = centerOf(from), destination = centerOf(to)
  const compact = Math.min(source.x,destination.x) < 105
  const clear = compact ? 9 : report || run.f.source!=='main' ? 43 : 23
  const a = {x:source.x-(from.classList.contains('budAnchor')?clear:0), y:source.y}
  const b = {x:destination.x-(report?clear:0), y:destination.y}
  const close = Math.abs(b.x-a.x)<100
  const reach = Math.min(146,100+Math.abs(b.y-a.y)*.38)
  const depth = 13+42*branch
  const d = compact && report
    ? `M${a.x} ${a.y} C10 ${a.y-9} 10 ${b.y+7} ${b.x} ${b.y}`
    : compact
      ? `M${a.x} ${a.y} C8 ${a.y-25} 9 ${b.y+21} 42 ${b.y+20} S${b.x-12} ${b.y+35} ${b.x} ${b.y}`
      : report || close
        ? `M${a.x} ${a.y} C${a.x-reach} ${a.y-24} ${b.x-reach} ${b.y+24} ${b.x} ${b.y}`
        : `M${a.x} ${a.y} C${a.x+(b.x-a.x)*.38} ${a.y+depth} ${b.x+(a.x-b.x)*.12} ${b.y+Math.max(78,a.y-b.y)*.72+depth} ${b.x} ${b.y}`
  const path = document.createElementNS('http://www.w3.org/2000/svg','path')
  path.setAttribute('d',d)
  node.innerHTML = `<span class="letter"><svg viewBox="0 0 34 28" width="34" height="28" fill="none" stroke-linejoin="round" stroke-linecap="round">
    <rect x="2" y="3" width="30" height="22" rx="5" fill="currentColor" stroke="currentColor" stroke-width="1.5"/>
    <path d="m5.5 7.2 9.2 7.2a3.9 3.9 0 0 0 4.6 0l9.2-7.2" stroke="#16171d" stroke-width="2.5"/>
    <path d="m5.6 21 6-5.4m16.8 5.4-6-5.4" stroke="#16171d" opacity=".45" stroke-width="1.5"/>
    </svg></span><span class="arrival"></span>`
  host.append(node)
  const length = path.getTotalLength()
  const samples = Array.from({length:49},(_,i)=>path.getPointAtLength(length*i/48))
  const frames = samples.map((point,i)=>{
    const t = i/48, offset = Math.min(1,t*6,(1-t)*6)
    const tilt = (report?-1:1)*(-14+29*t)
    const scale = (.4+.68*offset)*(compact ? .72 : 1)
    return {
      opacity:Math.min(1,offset*3.5),
      transform:`translate3d(${point.x}px,${point.y}px,0) rotate(${tilt}deg) scale(${scale})`
    }
  })
  const ease = 'cubic-bezier(.32,.03,.36,.97)'
  movePart(run,node.querySelector('.letter'),frames,duration,delay,ease)
  // A few soft, delayed silhouettes travel on the same arc. Their spacing
  // grows with speed and collapses naturally as the envelope slows.
  for (const [lag, strength] of [[14,23],[29,16],[44,10],[59,5]]) {
    const echo = document.createElement('span')
    echo.className = 'letterEcho'
    echo.style.setProperty('--strength',strength+'%')
    node.append(echo)
    movePart(run,echo,frames.map((f,i)=>({...f,opacity:Math.min(1,i/16,(48-i)/16)})),duration,delay+lag,ease)
  }
  if (report) {
    const gaze = to.querySelector('.budFace .gaze')
    const tracking = samples.map((point,i)=>{
      const t = i/48
      const target = {x:point.x + (source.x-a.x)*Math.max(0,1-t*9), y:point.y}
      return {transform:sight(to,target,Math.min(1,(1-t)*5))}
    })
    // Release the gaze on receipt, so it is free for the next fixation.
    movePart(run,gaze,tracking,duration,delay,ease,'none')
  }
  const arrival = node.querySelector('.arrival')
  arrival.style.left = b.x + 'px'
  arrival.style.top = b.y + 'px'
  movePart(
    run,
    arrival,
    [
      { transform: 'scale(.38)', opacity: 0 },
      { transform: 'scale(.78)', opacity: 0.9, offset: 0.25 },
      { transform: 'scale(1.6)', opacity: 0 },
    ],
    460,
    delay + duration - 125,
  )
  if (report) bounce(run, to, delay + duration - 100)
  else if (to.querySelector('rect')) {
    // Crossfade a copy of the stage artwork. The real tab keeps its locked
    // colour, hit target and focus, even mid-flight.
    const bounds = to.getBoundingClientRect()
    const imprint = to.cloneNode(true)
    imprint.setAttribute('class', 'deliveredMark')
    imprint.querySelector('rect').setAttribute('fill', hue)
    Object.assign(imprint.style, {
      left: bounds.left + 'px',
      top: bounds.top + 'px',
      width: bounds.width + 'px',
      height: bounds.height + 'px',
    })
    node.append(imprint)
    movePart(
      run,
      imprint,
      [
        { transform: 'none', opacity: 0 },
        { transform: 'translateY(-2px) scale(1.05)', opacity: 1, offset: 0.23 },
        { transform: 'none', opacity: 1, offset: 0.52 },
        { transform: 'none', opacity: 0 },
      ],
      640,
      delay + duration - 130,
      'ease-out',
    )
  }
  afterBeat(run, delay + duration + 540, () => node.remove())
}
function dispatchLetters(run) {
  const hub=run.hub
  if(!hub?.isConnected) return
  const ordered = targetStages(run.f).sort((a, b) => stages.indexOf(a) - stages.indexOf(b))
  bounce(run, hub, 0, -1)
  ordered.forEach((key, i) => {
    const btn = stageMark(key)
    const hue = getComputedStyle(btn).getPropertyValue('--tab-hue').trim()
    const compact = centerOf(hub).x < 105
    sendLetter(run, hub, btn, hue, {
      goal: key,
      delay: 80 + i * (compact ? 185 : 125),
      duration: compact ? 890 : 920 + i * 42,
      branch: ordered.length - 1 - i,
    })
  })
}
function advanceHandoff(f) {
  const run = handoff
  if (!run || run.f !== f || run.replay) return false
  if (run.project !== pid || run.stage !== stage || !chatVisible() || document.hidden || D.open) {
    stopHandoff()
    return false
  }
  if (f.phase === 'report') {
    // A manual switch or a draft takes priority. Background work is still
    // recorded by publishPlan, without moving the current user's focus.
    if (
      activeRoom !== f.source ||
      behind !== 'main' ||
      promptBox.value.trim() ||
      !messages.some((m) => m.planId === f.id)
    ) {
      stopHandoff()
      return false
    }
    exchangeSheets(0,true)
    if (!reducedMotion.matches) afterBeat(run,relayTiming.swap,()=>{
      finishExchange()
      peekHandoff(run)
    })
    return true
  }
  if (f.phase==='review' && f.source==='main' && !reducedMotion.matches) afterBeat(run,20,()=>peekHandoff(run))
  if (f.phase === 'dispatch' && !reducedMotion.matches) afterBeat(run, 15, () => dispatchLetters(run))
  if (f.phase === 'done') stopHandoff()
  return false
}
// Replay projects an existing result onto the navigation. It never writes a chat,
// switches workspaces, consumes quota, or marks another conversation as read.
function mountRelays(root) {
  // Keep the portrait on the newest reply in each run, including a pending
  // turn. User follow-ups continue the run, agent handoffs start a new one.
  let nextAgent = null
  for (const item of Array.from(root.children).reverse()) {
    if (item.matches('.outgoing')) {
      if (item.dataset.from !== 'me') nextAgent = null
      continue
    }
    const avatar = item.querySelector(':scope > .speaker > .portraitBox[data-person]')
    if (!avatar) continue
    const current = avatar.dataset.person
    if (current === nextAgent) {
      item.setAttribute('role', 'group')
      item.setAttribute('aria-label', avatar.getAttribute('aria-label'))
      avatar.closest('.speaker').remove()
    }
    nextAgent = current
  }
  syncAvatars()
  if (handoff?.replay && !root.contains(handoff.card)) stopHandoff()
}
function installRelayControls(root) {
  new MutationObserver(syncAvatars).observe($('#avatar .portrait'), { childList: true })
  root.addEventListener('click', (e) => {
    const button = e.target.closest('.relayReplay')
    if (!button || reducedMotion.matches) return
    const card = button.closest('.planPanel')
    const stop = handoff?.card === card
    stopHandoff()
    const f = plans[card.dataset.plan]
    if (stop || !f || f.phase !== 'done') return
    startHandoff(f, card)
    const run = handoff
    if (!run) return
    button.setAttribute('aria-pressed', 'true')
    button.setAttribute('aria-label', '停止回放')
    button.innerHTML = relayIcon('stop') + '停止'
    const label = card.querySelector('.relayBar b')
    const describe = (text) => {
      label.innerHTML = relayIcon('path') + text
    }
    const timing=relayTiming
    const delay = f.source === 'main' ? 0 : timing.peek+timing.letter
    if (delay) describe('回放 · ' + roomTitle(f.source) + '汇报')
    peekHandoff(run)
    afterBeat(run,delay,()=>describe('回放 · 小栈确认影响范围'))
    afterBeat(run,delay+timing.pause,()=>{
      describe('回放 · 发送至'+targetNames(f))
      dispatchLetters(run)
    })
    const base=delay-timing.review
    afterBeat(run,base+timing.work,()=>{
      describe('回放 · '+targetNames(f)+'正在复核')
      targetStages(f).forEach(key=>{
        const el=stageMark(key).closest('button')
        const last=f.tasks.findLastIndex(t=>key==='lab:'+t.key||roleStage[roleOf(t.key)]===key)
        el.classList.add('replayWorking')
        afterBeat(run,timing.returned(last)-timing.work,()=>el.classList.remove('replayWorking'))
      })
    })
    afterBeat(run,base+timing.done(f.tasks.length),stopHandoff)
  })
  reducedMotion.addEventListener('change', stopHandoff)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopHandoff()
  })
  window.addEventListener('resize', stopHandoff)
  promptBox.addEventListener('input', () => {
    if (handoff?.f.phase === 'reply' && activeRoom !== 'main') stopHandoff()
  })
  $('#resizeAI').addEventListener('pointerdown', stopHandoff)
}
