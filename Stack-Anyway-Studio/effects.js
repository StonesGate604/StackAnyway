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
// stretches sideways, narrows in the middle and parts into two squares like a cell. The new
// square changes colour, grows the features of its job, then unfolds into a
// panel stacked on 小栈's. Everything stays inside the chat container. `change` opens the
// interface at the moment the two separate, so the switcher and the workspace turn with it.
const splitAt = 2100, splitHold = 1200, splitGrow = 1.5
// Everything in the conversation except the portrait steps back while it divides.
const besides = (root, face) => [...root.children].flatMap(n => !n.contains(face) ? n : n === face ? [] : besides(n, face))
function splitName(run, text, x, y, delay, length) {
  const tag = document.createElement('span')
  tag.className = 'splitTag'
  tag.setAttribute('aria-hidden', 'true')
  tag.textContent = text
  tag.style.cssText = `left:${x}px;top:${y}px`
  $('#assistant').append(tag)
  run.corners.add(tag)
  run.animations.push(tag.animate([{ opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .82 }, { opacity: 0 }], { duration: length, delay, fill: 'both' }))
}
// With reduced motion nothing travels: the two are shown side by side, then the panel opens.
function splitStill(role, change, done) {
  startHandoff({ source: 'main', recipient: true, tasks: [], count: 0, phase: 'dispatch' })
  const run = handoff
  if (!run) { change(); return done() }
  const art = document.createElement('span')
  art.className = 'splitStill'
  art.setAttribute('aria-hidden', 'true')
  art.innerHTML = [0, role].map(r => `<b style="--agent-color:${r ? agentColors[r] : '#e6e7eb'}"><svg viewBox="0 0 128 128">${cast.rest(cast.index(r))}</svg>${r ? roles[r] : '小栈'}</b>`).join('')
  $('#assistant').append(art)
  run.corners.add(art)
  run.animations.push(art.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350 }), art.lastElementChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, delay: 500, fill: 'both' }))
  let opened = false
  run.onStop = () => { if (!opened) { opened = true; change(); done() } }
  afterBeat(run, 2100, stopHandoff)
}
function splitOff(role, change, done = () => {}) {
  const shell = $('#assistant'), front = $('#chatCard'), face = [...thread.querySelectorAll(".portraitBox[data-person='0']")].at(-1)
  if (activeRoom === 'main') face?.scrollIntoView({ block: 'nearest' })
  const view = thread.getBoundingClientRect(), at = face?.getBoundingClientRect()
  if (document.hidden || !chatVisible() || activeRoom !== 'main') { change(); return done() }
  if (calm()) return splitStill(role, change, done)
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
  for (const n of besides(thread, face)) movePart(run, n, [{ opacity: 1 }, { opacity: .16 }], 420, 0, 'ease-out', 'both')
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
  const eyes = (x, size, open) => `<g transform="translate(${x} 0) scale(${size * 36 / 96})" fill="#1c1c24">${[-23, 12].map(e => `<rect x="${e}" y="${-12.5 * open}" width="11" height="${25 * open}" rx="5.5"/>`).join('')}</g>`
  const began = performance.now()
  const draw = now => {
    if (handoff !== run || opened) return
    const t = Math.min(1, Math.max(0, now - began) / splitAt)
    const { x: x0, y: y0 } = spot(), grown = k * (1 + (splitGrow - 1) * splitEase(t, 0, .2)), far = splitReach(t)
    art.innerHTML = `<g transform="translate(${x0} ${y0}) scale(${grown})"><path d="${splitShape(t)}" fill="${ground}"/>
      ${eyes(3 * splitEase(t, .12, .4) * (1 - splitEase(t, .8, .95)), 1, 1 - .9 * (splitEase(t, .5, .56) - splitEase(t, .6, .68)))}
      ${t > .56 ? eyes(far - 18, splitEase(t, .56, .7), .1 + .9 * splitEase(t, .64, .78)) : ''}</g>`
    if (t < 1) requestAnimationFrame(draw)
  }
  draw(began)
  afterBeat(run, splitAt, () => {
    face.style.visibility = ''
    const { x: x0, y: y0 } = spot(), old = takeSheet(front)
    run.corners.add(old)
    open()
    art.remove()
    // The copy of 小栈's panel keeps the enlarged portrait until the new colleague has arrived.
    const twin = [...old.querySelectorAll(".portraitBox[data-person='0']")].at(-1), log = old.querySelector('.conversation'), big = k * splitGrow
    if (twin && log) {
      for (const n of besides(log, twin)) movePart(run, n, [{ opacity: .16 }, { opacity: 1 }], 400, splitHold, 'ease-out', 'both')
      movePart(run, twin, [{ transform: `scale(${splitGrow})` }, { transform: 'none' }], 420, splitHold, 'cubic-bezier(.4,0,.2,1)', 'both')
      twin.style.transformOrigin = '50% 53%'
    }
    const x = x0 + (splitReach(1) - 18) * big, foot = y0 + 18 * big + 9
    splitName(run, '小栈', x0, foot, 0, splitHold)
    splitName(run, roles[role], x, foot, 200, splitHold - 200)
    unfoldPanel(run, role, old, { x, y: y0, size: 36 * big, ground })
  })
}
const splitEase = (t, a, b) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u) }
function splitKeys(t, ...a) {
  for (let i = 2; i < a.length; i += 2) if (t <= a[i]) return a[i - 1] + (a[i + 1] - a[i - 1]) * splitEase(t, a[i - 2], a[i])
  return a.at(-1)
}
// Right edge of the shape, in units where a portrait is 36 wide and centred on 0.
const splitReach = t => splitKeys(t, 0, 18, .12, 15, .46, 62, .74, 64, 1, 70)
// One outline all the way: a square, a bar, a bar with a waist, then two squares whose
// points draw back in. Left and right halves meet at the waist until it reaches zero.
function splitShape(t) {
  const left = splitKeys(t, 0, -18, .12, -16.5, .3, -19, 1, -18), right = splitReach(t), mid = (left + right) / 2, r = 6
  const H = splitKeys(t, 0, 18, .12, 19.5, .46, 15, .74, 17, .88, 18.6, 1, 18)
  const pinch = splitEase(t, .4, .76), back = splitEase(t, .76, .92)
  const n = t < .76 ? H * (1 - pinch) + .35 * pinch : .35 + (H - r - .35) * back
  const half = (edge, side) => {
    // `side` is 1 for the left half, whose waist lies to its right.
    const inner = edge + 36 * side, start = side > 0 ? Math.min(inner - r, mid - 2) : Math.max(inner + r, mid + 2)
    const tip = mid + (inner - mid) * back, reach = tip - start, c = start + reach * .55
    const cx = tip - reach * .55 * (1 - back), cy = n + (H - n) * .45 * back
    return `M${edge + r * side} ${-H}L${start} ${-H}C${c} ${-H} ${cx} ${-cy} ${tip} ${-n}L${tip} ${n}C${cx} ${cy} ${c} ${H} ${start} ${H}L${edge + r * side} ${H}Q${edge} ${H} ${edge} ${H - r}V${-H + r}Q${edge} ${-H} ${edge + r * side} ${-H}Z`
  }
  return half(left, 1) + half(right, -1)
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
  const square = (dx, dy, sx, sy, more) => box(bud.x - s * sx / 2 + dx, bud.y - s * sy / 2 + dy, s * sx, s * sy, '12px 12px 12px 12px', more)
  const fall = 'cubic-bezier(.5,0,.2,1)', open = 800, full = splitHold + open, part = ms => ms / full, whole = full + 485, seen = full / whole, z = s / 37.5
  // Colour first, then a blink, and the features open where the plain eyes closed.
  movePart(run, body, [
    square(0, 0, 1, 1, { backgroundColor: bud.ground }), square(0, 0, 1, 1, { backgroundColor: bud.ground, offset: part(120) }),
    square(0, 0, .94, 1.06, { backgroundColor: tone, offset: part(400) }), square(0, 0, 1.08, .94, { backgroundColor: tone, offset: part(560) }),
    square(0, 0, 1, 1, { backgroundColor: tone, offset: part(720) }), square(0, 0, 1, 1, { backgroundColor: tone, offset: part(splitHold), easing: fall }),
    box(to.x, to.y, to.w, to.h, '14px 14px 0px 0px', { backgroundColor: tone }),
  ], full, 0, 'ease-in-out', 'both')
  const mark = head.querySelector('.headerMark'), slot = centerOf(mark), shellBox = shell.getBoundingClientRect()
  const art = mark.querySelector('svg')?.getBoundingClientRect().width, land = art ? art / 50 : .8
  const seat = (sx, sy, more) => ({ left: s / 2 + 'px', top: s / 2 + 'px', transform: `translate(-50%,-50%) scale(${sx * z},${sy * z})`, ...more })
  movePart(run, body.firstElementChild, [
    seat(1, .04, { opacity: 0 }), seat(1, .04, { opacity: 0, offset: part(449) }), seat(1, .04, { opacity: 1, offset: part(450) }),
    seat(1.06, 1.1, { opacity: 1, offset: part(660) }), seat(1, 1, { opacity: 1, offset: part(780) }), seat(1, 1, { opacity: 1, offset: part(splitHold), easing: fall }),
    { left: slot.x - shellBox.left - to.x + 'px', top: slot.y - shellBox.top - to.y + 'px', transform: `translate(-50%,-50%) scale(${land})`, opacity: 1 },
  ], full, 0, 'ease-in-out', 'both')
  movePart(run, body.lastElementChild, [{ transform: 'none', opacity: 1 }, { transform: 'none', opacity: 1, offset: part(340) }, { transform: 'scaleY(.08)', opacity: 1, offset: part(449) }, { transform: 'scaleY(.08)', opacity: 0, offset: part(450) }, { transform: 'scaleY(.08)', opacity: 0 }], full, 0, 'linear', 'both')
  const rolled = `inset(-24px -24px calc(100% - ${to.h}px) -24px)`
  movePart(run, front, [{ clipPath: rolled, opacity: 0 }, { clipPath: rolled, opacity: 0, offset: seen - .01 }, { clipPath: rolled, opacity: 1, offset: seen, easing: 'cubic-bezier(.3,0,.12,1)' }, { clipPath: 'inset(-24px)', opacity: 1 }], whole, 0, 'linear', 'both')
  for (const item of head.children) if (item !== mark && !item.contains(mark)) movePart(run, item, [{ opacity: 0 }, { opacity: 1 }], 220, full - 40, 'ease-out', 'backwards')
  movePart(run, thread, [{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], 320, full + 120)
  const rise = old.offsetTop - back.offsetTop
  old.style.zIndex = 0
  movePart(run, old, [{ transform: 'none', opacity: 1 }, { transform: `translateY(${-rise}px) scale(.94)`, opacity: 1, offset: .7 }, { transform: `translateY(${-rise}px) scale(.94)`, opacity: 0 }], 1000, splitHold + 80, 'cubic-bezier(.4,0,.2,1)', 'both')
  for (const item of old.querySelector('.assistantHead').children) movePart(run, item, [{ opacity: 1 }, { opacity: 0 }], 260, splitHold + 200, 'ease-out', 'both')
  movePart(run, back, [{ opacity: 0 }, { opacity: 1 }], 260, splitHold + 660)
  afterBeat(run, whole + 120, stopHandoff)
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
