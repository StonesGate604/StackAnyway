// V1's motion mapped to V2's system events. Nothing moves unless one of these happens:
// an interface is generated, a task changes hands, the workspace switches, or an applied
// change reaches other interfaces.
const calm = () => reducedMotion.matches || document.hidden
const flightLayer = () => {
  const layer = document.createElement('div')
  layer.className = 'benchFlight'
  layer.setAttribute('aria-hidden', 'true')
  document.body.append(layer)
  return layer
}
// The logo's gesture: a square leaves its plane, stretches into light and lands as a square.
function lightSquare(layer, from, to, { tone, size = 22, delay = 0, duration = 560 }) {
  const node = document.createElement('span'), dx = to.x - from.x, dy = to.y - from.y
  const angle = Math.atan2(dy, dx) * 180 / Math.PI, far = Math.hypot(dx, dy)
  node.className = 'lightSquare'
  node.style.cssText = `--tone:${tone};--size:${size}px;left:${from.x}px;top:${from.y}px;rotate:${angle}deg`
  node.innerHTML = `<i></i><b style="rotate:${-angle}deg"></b>`
  layer.append(node)
  const ease = 'cubic-bezier(.5,.02,.18,1)', set = { duration, delay, easing: ease, fill: 'both' }
  node.animate([{ transform: 'none' }, { transform: `translateX(${far}px)` }], set)
  node.querySelector('b').animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'none', opacity: 1, offset: .12 }, { transform: 'none', opacity: 1, offset: .9 }, { transform: 'scale(1.1)', opacity: 0 }], { ...set, easing: 'linear' })
  node.querySelector('i').animate([{ width: '0px', opacity: 0 }, { width: Math.min(300, far * .55) + 'px', opacity: .9, offset: .45 }, { width: '0px', opacity: 0 }], { ...set, easing: 'ease-in-out' })
}

// Event A. AI generates an interface whose colleague is new. 小栈's portrait in the chat
// stretches, a bud parts from it, takes the new colour and features, then unfolds into a
// panel stacked on 小栈's. Everything stays inside the chat container. `change` opens the
// interface at the moment the two separate, so the switcher and the workspace turn with it.
const splitAt = 900
function splitOff(role, change, done = () => {}) {
  const shell = $('#assistant'), front = $('#chatCard'), face = [...thread.querySelectorAll(".portraitBox[data-person='0']")].at(-1)
  const view = thread.getBoundingClientRect(), at = face?.getBoundingClientRect()
  if (calm() || !chatVisible() || activeRoom !== 'main') { change(); return done() }
  if (!at?.width || at.top < view.top - 4 || at.bottom > view.bottom) return handOver(role, change, done)
  startHandoff({ source: 'main', recipient: true, tasks: [], count: 0, phase: 'dispatch' })
  const run = handoff
  if (!run) { change(); return done() }
  const k = at.width * .75 / 36
  // The conversation can still scroll while the bud grows.
  const spot = () => {
    const base = shell.getBoundingClientRect(), b = face.getBoundingClientRect()
    return { x: b.left + b.width / 2 - base.left - shell.clientLeft, y: b.top + b.height * .53 - base.top - shell.clientTop }
  }
  const ground = getComputedStyle(face.querySelector('svg rect')).fill
  const art = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  art.setAttribute('class', 'splitArt')
  art.setAttribute('aria-hidden', 'true')
  shell.append(art)
  face.style.visibility = 'hidden'
  run.corners.add(art)
  let opened = false
  const open = () => {
    if (opened) return
    opened = true
    switchingSheets = true
    try { change() } finally { switchingSheets = false }
  }
  run.onStop = () => { face.style.visibility = ''; open(); done() }
  // The switcher feels the same pull before it changes.
  const place = $('.wbPlace')
  if (place) movePart(run, place, [0, .34, .5, .68, .875, 1].map((offset, i) => ({ offset, transform: ['none', 'none', 'scale(1.05,.9)', 'scale(.96,1.08)', 'none', 'scale(1.04,.94)'][i] })), splitAt)
  const eyes = (x, size, alpha, blink = 1) => `<g opacity="${alpha}" transform="translate(${x} 0) scale(${size / 96})" fill="#1c1c24">${[-23, 12].map(e => `<rect x="${e}" y="${-12.5 * blink}" width="11" height="${25 * blink}" rx="5.5"/>`).join('')}</g>`
  const began = performance.now()
  const draw = now => {
    if (handoff !== run || opened) return
    const t = Math.min(1.12, Math.max(0, now - began) / splitAt * 1.12)
    // It gathers, stretches towards the bud and settles once the neck lets go.
    const w = splitKeys(t, 0, 36, .3, 33, .62, 42, .95, 39, 1.12, 35), h = splitKeys(t, 0, 36, .3, 38, .62, 32, .95, 34.5, 1.12, 37)
    const { x: x0, y: y0 } = spot(), look = 4 * splitEase(t, .3, .6), edge = w - 18
    art.innerHTML = `<g transform="translate(${x0} ${y0}) scale(${k})"><rect x="-18" y="${-h / 2}" width="${w}" height="${h}" rx="6" fill="${ground}"/>
      <g transform="translate(${edge} 0) rotate(90)">${sprout(t, 0, ground)}</g>${eyes(w / 2 - 18 + look, 36, 1, 1 - .9 * (splitEase(t, .5, .56) - splitEase(t, .6, .68)))}
      ${t > .74 ? eyes(edge - budMiddle(t), 30, splitEase(t, .74, .89)) : ''}</g>`
    if (t < 1.12) requestAnimationFrame(draw)
  }
  draw(began)
  afterBeat(run, splitAt, () => {
    face.style.visibility = ''
    const { x: x0, y: y0 } = spot(), old = takeSheet(front)
    run.corners.add(old)
    open()
    art.remove()
    unfoldPanel(run, role, old, { x: x0 + (17 - budMiddle(1.12)) * k, y: y0, size: 30 * k, ground })
  })
}
const splitEase = (t, a, b) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u) }
function splitKeys(t, ...a) {
  for (let i = 2; i < a.length; i += 2) if (t <= a[i]) return a[i - 1] + (a[i + 1] - a[i - 1]) * splitEase(t, a[i - 2], a[i])
  return a.at(-1)
}
const budSize = t => splitKeys(t, 0, 0, .46, 0, .68, 13, .89, 23, 1.12, 30)
const budMiddle = t => -48 * splitEase(t, .46, 1.1) + budSize(t) / 2
// V1's bud: a neck between the title bar and the new square, thinning until it parts.
function sprout(t, top, fill) {
  if (t <= .46) return ''
  const mix = (a, b, u) => a + (b - a) * u, bud = splitEase(t, .46, .8), pinch = splitEase(t, .79, 1.12)
  const h = -48 * splitEase(t, .46, 1.1), size = budSize(t), w = (12 + 3 * splitEase(t, .82, 1.09)) * bud
  const foot = h + size, mid = (foot + top) / 2, thin = mix(6.8 * bud, .28, pinch), a = 12 * bud - pinch * 5, r = Math.min(w * .56, size * .4, 5.4)
  return `<path fill="${fill}" d="M${-a} ${top + 1}V${top}C${-(a * .38 + thin * .62)} ${top} ${-thin} ${mid + 3 * pinch} ${-thin} ${mid}C${-thin} ${foot} ${-w + r} ${foot} ${-w + r} ${foot}Q${-w} ${foot} ${-w} ${foot - r}V${h + r}Q${-w} ${h} ${-w + r} ${h}H${w - r}Q${w} ${h} ${w} ${h + r}V${foot - r}Q${w} ${foot} ${w - r} ${foot}C${w - r} ${foot} ${thin} ${foot} ${thin} ${mid}C${thin} ${mid + 3 * pinch} ${a * .38 + thin * .62} ${top} ${a} ${top}V${top + 1}Z"/>`
}
// The free square becomes the new colleague's title bar, and the panel unrolls below it
// while 小栈's panel moves back in the same stack.
function unfoldPanel(run, role, old, bud) {
  const shell = $('#assistant'), front = $('#chatCard'), back = $('#agentBack'), head = front.querySelector('.assistantHead'), tone = agentColors[role]
  const body = document.createElement('span'), to = { x: front.offsetLeft, y: front.offsetTop, w: front.offsetWidth, h: head.offsetHeight }
  body.className = 'splitBody'
  body.setAttribute('aria-hidden', 'true')
  body.style.setProperty('--agent-color', tone)
  body.innerHTML = `<svg viewBox="0 0 128 128">${cast.rest(cast.index(role))}</svg><i></i>`
  shell.append(body)
  run.corners.add(body)
  const s = bud.size, box = (x, y, w, h, r, more) => ({ left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', borderRadius: r, ...more })
  const square = (dx, dy, sx, sy, more) => box(bud.x - s * sx / 2 + dx, bud.y - s * sy / 2 + dy, s * sx, s * sy, '7px 7px 7px 7px', more)
  const fall = 'cubic-bezier(.5,0,.2,1)', full = 900
  movePart(run, body, [
    square(0, 0, 1, 1, { backgroundColor: bud.ground }), square(6, -6, .92, 1.1, { backgroundColor: bud.ground, offset: .12 }),
    square(8, 2, 1.12, .9, { backgroundColor: tone, offset: .3 }), square(8, 0, 1, 1, { backgroundColor: tone, offset: .52, easing: fall }),
    box(to.x, to.y, to.w, to.h, '14px 14px 0px 0px', { backgroundColor: tone }),
  ], full, 0, 'ease-in-out', 'both')
  // The portrait has a square of its own, a little larger than its body.
  const mark = head.querySelector('.headerMark'), slot = centerOf(mark), shellBox = shell.getBoundingClientRect()
  movePart(run, body.firstElementChild, [
    { left: s / 2 + 'px', top: s / 2 + 'px', transform: 'translate(-50%,-50%) scale(1)', opacity: 0 }, { left: s / 2 + 'px', top: s / 2 + 'px', transform: 'translate(-50%,-50%) scale(1)', opacity: 0, offset: .14 },
    { left: s / 2 + 'px', top: s / 2 + 'px', transform: 'translate(-50%,-50%) scale(1.08)', opacity: 1, offset: .34 }, { left: s / 2 + 'px', top: s / 2 + 'px', transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .52, easing: fall },
    { left: slot.x - shellBox.left - to.x + 'px', top: slot.y - shellBox.top - to.y + 'px', transform: 'translate(-50%,-50%) scale(.8)', opacity: 0 },
  ], full, 0, 'ease-in-out', 'both')
  movePart(run, body.lastElementChild, [{ opacity: 1 }, { opacity: 1, offset: .16 }, { opacity: 0, offset: .3 }, { opacity: 0 }], full, 0, 'linear', 'both')
  const rolled = `inset(-24px -24px calc(100% - ${to.h}px) -24px)`
  movePart(run, front, [{ clipPath: rolled, opacity: 0 }, { clipPath: rolled, opacity: 0, offset: .64 }, { clipPath: rolled, opacity: 1, offset: .65, easing: 'cubic-bezier(.3,0,.12,1)' }, { clipPath: 'inset(-24px)', opacity: 1 }], full / .65, 0, 'linear', 'both')
  for (const item of head.children) movePart(run, item, [{ opacity: 0 }, { opacity: 1 }], 220, full - 40, 'ease-out', 'backwards')
  movePart(run, thread, [{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], 320, full + 120)
  const rise = old.offsetTop - back.offsetTop
  old.style.zIndex = 0
  movePart(run, old, [{ transform: 'none', opacity: 1 }, { transform: `translateY(${-rise}px) scale(.94)`, opacity: 1, offset: .7 }, { transform: `translateY(${-rise}px) scale(.94)`, opacity: 0 }], 1000, 180, 'cubic-bezier(.4,0,.2,1)', 'both')
  for (const item of old.querySelector('.assistantHead').children) movePart(run, item, [{ opacity: 1 }, { opacity: 0 }], 260, 300, 'ease-out', 'both')
  movePart(run, back, [{ opacity: 0 }, { opacity: 1 }], 260, 760)
  afterBeat(run, 1500, stopHandoff)
}

// 小栈 passes a task to a colleague who already has a panel: the panels change places as in
// V1, then the letter follows.
function handOver(role, change, done = () => {}) {
  if (calm() || !chatVisible() || activeRoom !== 'main') { change(); return done() }
  stackSwap(change, true)
  if (stage !== 'engine' || activeRoom === 'main') return done()
  startHandoff({ source: 'main', recipient: true, tasks: [], count: 0, phase: 'dispatch' }, null, true)
  const run = handoff
  if (!run) return done()
  run.onStop = done
  afterBeat(run, relayTiming.swap, () => { finishExchange(); passLetter(run, true, agentColors[role], stopHandoff) })
}
// Event B. A request beyond the colleague's remit goes back to 小栈, who decides.
function reportUp(then) {
  if (calm() || !chatVisible() || $('#agentBack').hidden || activeRoom === 'main') { roleOverride = 0; syncChrome(); return then() }
  const role = getRole()
  startHandoff({ source: activeRoom, tasks: [], count: 0, phase: 'dispatch' })
  const run = handoff
  if (!run) return then()
  // Leaving early skips the motion, never the task.
  run.onStop = () => { if (stage === 'engine' && !document.hidden) { roleOverride = 0; syncChrome(); then() } }
  passLetter(run, false, agentColors[role], () => {
    run.onStop = null
    stopHandoff()
    exchangeSheets(0, true)
    setTimeout(() => { if (stage === 'engine' && activeRoom === 'main') then() }, relayTiming.swap + 60)
  })
}
function passLetter(run, down, tone, done) {
  const { peek, letter } = relayTiming, received = peek + letter
  const rear = unfurl(run, true, down ? 0 : 65, received + (down ? 60 : 200)), front = unfurl(run, false, down ? 65 : 0, received + (down ? 200 : 60))
  if (rear && front) exchangeLetter(run, down ? rear : front, down ? front : rear, tone, down ? 'specialist' : 'main')
  afterBeat(run, received + (rear && front ? 640 : 0), done)
}

// The switcher, the accent bar and the page tab turn from one interface to the next, and the
// workspace container changes as a whole.
function switchLook() {
  const place = $('.wbPlace')
  if (!place || calm()) return null
  const color = (node, part) => getComputedStyle(node, part).backgroundColor
  return { width: place.offsetWidth, tone: color(place), bar: color(document.body, '::before'), tab: color($('#phases [data-c=engine]'), '::before') }
}
function morphSwitch(from) {
  const place = $('.wbPlace')
  if (!from || !place) return
  const time = { duration: 560, easing: 'cubic-bezier(.4,0,.16,1)' }, to = switchLook()
  place.animate([{ width: from.width + 'px', backgroundColor: from.tone, borderRadius: '12px' }, { borderRadius: '21px', transform: 'scale(1.03,.93)', offset: .45 }, { width: to.width + 'px', backgroundColor: to.tone, borderRadius: '12px' }], time)
  for (const part of place.children) part.animate([{ opacity: 0, transform: 'scale(.7)' }, { opacity: 0, transform: 'scale(.7)', offset: .3 }, { opacity: 1, transform: 'none' }], time)
  document.body.animate([{ backgroundColor: from.bar }, { backgroundColor: to.bar }], { ...time, pseudoElement: '::before' })
  $('#phases [data-c=engine]').animate([{ backgroundColor: from.tab }, { backgroundColor: to.tab }], { ...time, pseudoElement: '::before' })
  if (!$('.wbFresh')) $('.wbBody')?.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.7,.2,1)' })
}

// An applied change travels from its button to the switcher, once per interface it reaches.
function lightTrail(from, tones) {
  const place = $('.wbPlace')
  const land = () => { const at = $('.wbPlace'); if (at && !at.querySelector('.wbDot')) at.insertAdjacentHTML('beforeend', '<i class="wbDot"></i>') }
  if (!place || calm() || !from.width) return land()
  const layer = flightLayer(), start = { x: from.left + from.width / 2, y: from.top + from.height / 2 }, box = place.getBoundingClientRect()
  tones.forEach((tone, i) => lightSquare(layer, start, { x: box.right - 8, y: box.top + 8 }, { tone, size: 12, delay: i * 110, duration: 640 }))
  setTimeout(() => { layer.remove(); land() }, 660 + tones.length * 110)
}
