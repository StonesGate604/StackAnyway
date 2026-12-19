// The footer follows the project task, including when an automatic report
// has brought the assistant's chat to the front. No work is started by viewing.
function currentReview() {
  if (!inIteration()) return null
  const latest = Object.values(plans).findLast(p => p.iteration)
  if (!latest || latest.closed || oldPlan(latest)) return null
  return latest
}
function localProposal() {
  const m = messages.at(-1)
  if (inIteration() || !m?.proposal || m.planId || m.closed || pendingTurns.has(m) || m.rev !== S.rev) return null
  if (m.sec !== S.sec || m.pin !== S.pin || m.proposal.value === S[m.proposal.key]) return null
  return m
}
function reportEdit(reason) {
  if (!inIteration() || stage === 'ship' || !hasIdea()) return
  postTurn({
    q:reason, a:'已更新当前草稿。请小栈复核对其他阶段的影响。', applied:true,
    rev:S.rev, at:Date.now(), ctx:contextName(), sec:S.sec, pin:S.pin
  })
}
function nextAction() {
  const productAction=prd.action()
  if(productAction)return productAction
  if (guide.active()) return guide.action()
  const reach = unlockedStage()
  const review = currentReview()
  if (review && review.phase !== 'done') return ['',teamStatus(review)]
  if (review && !review.applied) return ['taskImpact','查看影响 · '+review.tasks.length+' 项']
  if (!hasIdea()) return stage === 'canvas' ? ['startDesign','进入设计'] : ['canvas','补充构思']
  if (localProposal()) return ['localProposal','查看修改方案']
  if (stage === 'ship') {
    if (!exportReady()) return ['taskCheck','前往验证']
    return S.files.some(Boolean) ? ['export','导出交付包','Download'] : ['','请先选择文件']
  }
  if (inIteration()) {
    if (!exportReady()) return ['taskCheck',S.test === 'fail' ? '重新验证' : '前往验证']
    return null
  }
  if (stage === 'canvas') return ['startDesign',reach ? '返回设计' : '进入设计']
  if (stage === 'design' && reach < 2) return ['approve','确认并进入工程']
  if (stage === 'design' && !S.confirmed) return ['approve','确认修改']
  if (stage === 'design' && S.test === 'fail') return ['taskCheck','重新验证']
  if (stage === 'engine') return ['check',S.test === 'fail' ? '重新验证' : '验证方案']
  return null
}
function renderNextAction() {
  const step = nextAction()
  for (const b of [$('#next'),$('#quickNext')]) {
    b.hidden = !step
    b.disabled = !step?.[0] || (stage === 'canvas' && !hasIdea() && !guide.active())
    b.dataset.c = step?.[0] || ''
    b.title = step && !hasIdea() && !guide.active() ? '请先在画布上添加一个想法' : ''
    const label = step?.[1] || ''
    if (b.dataset.label !== label) {
      b.dataset.label = label
      b.innerHTML = step ? (step[0] ? arrow(label,step[2]) : esc(label)) : ''
    }
  }
}
function viewImpact() {
  const f = currentReview()
  if (!f || f.phase !== 'done' || f.applied) return
  const p = f.proposal
  const toVersion = S.rev + Number(S.confirmed || !!S.test)
  const diff = p ? `<div class="diff"><del>${S[p.key]} ${fields[p.key][1]}</del>${I('ArrowRight',19)}<b>${p.value} ${fields[p.key][1]}</b></div>` : ''
  pop('查看影响 · '+f.tasks.length+' 项',
    '<p>'+esc(f.question)+'</p>'+diff+
    f.tasks.map(t=>pairLine(esc(relayTitles[t.key]),esc(t.result))).join('')+
    '<p>'+(p ? '保存当前版本后，将修改应用到 v'+toVersion+'。需要重新验证才能导出。' :
      '这次变更需要人工确认细节。可以记录到版本说明，再进行验证。')+'</p>'+
    btn('taskApply:'+f.id,p ? (toVersion>S.rev ? '应用到新版本' : '应用到当前草稿') : '记录到版本说明')+
    btn('taskDismiss:'+f.id,'保留原方案','wide'))
}
function resolveImpact(id, apply) {
  const f = currentReview()
  if (!f || f.id !== id || f.phase !== 'done' || f.applied) return closePanel()
  f.closed = true
  if (apply) {
    snapshot('应用修改前')
    remember()
    invalidate()
    if (f.proposal) {
      S[f.proposal.key] = f.proposal.value
      S.confirmed = true
    }
    S.reason = f.question
    f.applied = true
  }
  closePanel()
  redraw()
  notify(apply ? '已更新 v'+S.rev+'，请重新验证' : '已保留当前方案')
}

// Confirm only after the arrow arrives. The design and its access state
// stay on screen during the entire launch, including a keyboard activation.
let approvalCue
function stopApprovalCue() {
  const cue = approvalCue
  if (!cue) return
  approvalCue = null
  clearTimeout(cue.timeout)
  cue.layer.remove()
  cue.button.removeAttribute('aria-busy')
  cue.effects.forEach(a=>a.cancel())
}

function playApprovalCue(commit) {
  if (approvalCue) return
  const button = [$('#next'),$('#quickNext')].find(b=>b.getClientRects().length && !b.closest('[inert]'))
  if (!button || reducedMotion.matches || document.hidden) {
    commit()
    return
  }
  const rect=button.getBoundingClientRect(), css=getComputedStyle(button)
  const glyph=button.querySelector('svg,img')?.getBoundingClientRect()
  const {width:w,height:h}=rect
  const tip=glyph ? glyph.left+glyph.width/2-rect.left : w-h*.65
  const range=document.createRange()
  range.selectNodeContents(button.firstChild)
  const labelX=range.getBoundingClientRect().left-rect.left
  const layer=document.createElement('div')
  layer.className='stageLaunch'
  layer.setAttribute('aria-hidden','true')
  layer.innerHTML=`<div class="launchPill"><span></span></div>
    <i class="launchTail"></i>
    <svg viewBox="0 0 36 30" fill="none" stroke="currentColor" stroke-width="4.2"
      stroke-linecap="round" stroke-linejoin="round"><path d="M3 15H33 M21 3L33 15 21 27"/></svg>`
  const label=layer.querySelector('span')
  label.textContent=button.textContent
  Object.assign(label.style,{left:labelX+'px',font:css.font,letterSpacing:css.letterSpacing,color:css.color})
  Object.assign(layer.style,{left:rect.left+'px',top:rect.top+'px',width:w+'px',height:h+'px',
    color:css.backgroundColor})
  document.body.append(layer)
  button.setAttribute('aria-busy','true')
  const project=pid, design=S, version=S.rev, fromStage=stage
  const duration=635, reach=innerWidth-rect.left-w, effects=[]
  const cue=approvalCue={button,layer,effects,arrive}
  const animate=(node,frames)=>{
    const a=node.animate(frames,{duration,easing:'linear',fill:'both'})
    effects.push(a)
    return a
  }
  const ease='cubic-bezier(.34,0,.2,1)', dash='cubic-bezier(.54,.02,.86,.5)'
  const crop=(left,y=0)=>`inset(${y}px 0 ${y}px ${left}px round ${h/2}px)`
  animate(button,[{opacity:0},{opacity:0}])
  // The left edge catches up to the original arrow. Right edge stays pinned.
  animate(layer.querySelector('.launchPill'),[
    {clipPath:crop(0),transform:'none',easing:ease},
    {clipPath:crop(0),transform:'scale(.973,.94)',offset:.13,easing:ease},
    {clipPath:crop(w-h),transform:'none',opacity:1,offset:.51},
    {clipPath:crop(w-h),opacity:1,offset:.565,easing:ease},
    {clipPath:crop(w-19,h*.44),opacity:0,offset:.71},
    {clipPath:crop(w-19,h*.44),opacity:0}
  ])
  animate(label,[{transform:'none',opacity:1},{transform:'none',opacity:1,offset:.11,easing:ease},
    {transform:`translateX(${w*.28}px)`,opacity:0,offset:.38},{opacity:0}])
  // The same arrow grows out of the pill and crosses the remaining gutter.
  const axis=(x,sx,sy=sx)=>`translateX(${x-18}px) scale(${sx},${sy})`
  const arrow=animate(layer.querySelector('svg'),[
    {transform:axis(tip,.34),color:css.color},
    {transform:axis(tip-3,.36),color:css.color,offset:.13,easing:ease},
    {transform:axis(w-h/2,.57),color:css.color,offset:.51},
    {transform:axis(w-h/2,.59),color:css.color,offset:.565,easing:ease},
    {transform:axis(w-18,1),color:css.backgroundColor,offset:.708},
    {transform:axis(w-18,1),color:css.backgroundColor,offset:.753,easing:dash},
    {transform:axis(w+reach-21,1.22,.94),color:css.backgroundColor,offset:.985},
    {transform:axis(w+reach-21,1.22,.94),color:css.backgroundColor}
  ])
  const tail=layer.querySelector('.launchTail')
  tail.style.width=Math.max(44,reach+42)+'px'
  animate(tail,[{opacity:0,transform:'scaleX(.14)'},
    {opacity:0,transform:'scaleX(.14)',offset:.72,easing:dash},
    {opacity:.81,transform:`translateX(${reach-4}px) scaleX(1)`,offset:.985},
    {opacity:.81,transform:`translateX(${reach-4}px) scaleX(1)`}])
  function arrive() {
    if (approvalCue!==cue) return
    stopApprovalCue()
    if (pid!==project || S!==design || S.rev!==version || stage!==fromStage || D.open || !hasIdea()) return
    commit()
    if (reducedMotion.matches || document.hidden || !['engine','design'].includes(stage)) return
    const enter={duration:285,easing:'cubic-bezier(.16,1,.3,1)'}
    W.querySelector('.page')?.animate([{translate:'36px 0',opacity:.65},{translate:'0 0',opacity:1}],enter)
    $('#phases [data-c="'+stage+'"] .phaseLabel').animate(
      [{transform:'scale(.94)'},{transform:'scale(1.055)'},{transform:'scale(1)'}],enter)
    for(const b of [$('#next'),$('#quickNext')]) if (b.getClientRects().length)
      b.animate([{translate:'12px 0',opacity:0},{translate:'0 0',opacity:1}],{...enter,delay:65,fill:'backwards'})
  }
  arrow.finished.then(arrive,()=>{})
  cue.timeout=setTimeout(arrive,duration+120)
}
window.addEventListener('resize',()=>approvalCue?.arrive())
reducedMotion.addEventListener('change',()=>approvalCue?.arrive())
