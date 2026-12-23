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

// Event A. AI generates an interface whose colleague is new. The title bar is the
// character's body, so the title bar is what divides: it stretches sideways while a second
// pair of eyes leaves 小栈's, narrows in the middle and parts into two bars. The new one
// changes colour, grows the features of its job, then slides in front as the title bar of
// its own panel, which unrolls below it. 小栈's bar moves to the back of the stack. `change`
// opens the interface as the two part, so the switcher and the workspace turn with it.
const splitLead = 220, splitAt = 1900, splitHold = 1200, splitOpen = 760, splitGap = 14, splitFaceGrow = 1.35
// With reduced motion nothing travels: the two bars are shown side by side, then the panel opens.
function splitStill(role, change, done) {
  startHandoff({ source: 'main', recipient: true, tasks: [], count: 0, phase: 'dispatch' })
  const run = handoff, front = $('#chatCard')
  if (!run) { change(); return done() }
  const art = document.createElement('span')
  art.className = 'splitStill'
  art.setAttribute('aria-hidden', 'true')
  art.style.cssText = `left:${front.offsetLeft}px;top:${front.offsetTop}px;width:${front.offsetWidth}px;height:${front.querySelector('.assistantHead').offsetHeight}px`
  const tone = r => r ? agentColors[r] : '#e6e7eb'
  art.innerHTML = [0, role].map(r => `<b style="--agent-color:${tone(r)};background:${tone(r)}${r && benchInk(tone(r)) === 'light' ? ';color:#fff' : ''}"><svg viewBox="0 0 128 128">${cast.rest(cast.index(r))}</svg>${r ? roles[r] : '小栈'}</b>`).join('')
  $('#assistant').append(art)
  run.corners.add(art)
  let opened = false
  run.onStop = () => { if (!opened) { opened = true; change(); done() } }
  afterBeat(run, 1800, stopHandoff)
}
function splitOff(role, change, done = () => {}) {
  if (document.hidden || !chatVisible() || activeRoom !== 'main') { change(); return done() }
  if (calm()) return splitStill(role, change, done)
  const shell = $('#assistant'), front = $('#chatCard'), back = $('#agentBack'), head = front.querySelector('.assistantHead'), lids = head.querySelector('.headerMark .eyelids')
  if (!lids) return handOver(role, change, done)
  startHandoff({ source: 'main', recipient: true, tasks: [], count: 0, phase: 'dispatch' })
  const run = handoff
  if (!run) { change(); return done() }
  const base = head.getBoundingClientRect(), pair = lids.getBoundingClientRect()
  const bar = { x: front.offsetLeft, y: front.offsetTop, w: head.offsetWidth, h: head.offsetHeight }
  const face = { x: pair.left + pair.width / 2 - base.left, y: pair.top + pair.height / 2 - base.top - bar.h / 2, size: pair.width / 46 }
  const dark = document.body.dataset.theme === 'dark', body = dark ? '#f0f2f5' : '#e6e7eb', sheet = [front, shell].map(n => getComputedStyle(n).backgroundColor).find(c => c !== 'rgba(0, 0, 0, 0)') || body
  const mix = (from, to, t) => `color-mix(in srgb, ${from}, ${to} ${Math.round(t * 100)}%)`
  const early = run.animations.length
  for (const item of head.children) movePart(run, item, [{ opacity: 1 }, { opacity: 0 }], splitLead, 0, 'ease-out', 'both')
  movePart(run, thread, [{ opacity: 1 }, { opacity: .35 }], 420, 0, 'ease-out', 'both')
  // A colleague already waiting behind steps out of sight before the new one arrives.
  if (!back.hidden) movePart(run, back, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(26px)', opacity: 0 }], 360, 0, 'ease-in', 'both')
  const art = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  art.setAttribute('class', 'splitArt')
  art.setAttribute('aria-hidden', 'true')
  let opened = false
  const open = () => {
    if (opened) return
    opened = true
    switchingSheets = true
    try { change() } finally { switchingSheets = false }
  }
  run.onStop = () => { open(); done() }
  // The switcher feels the same pull before it changes.
  const place = $('.wbPlace')
  if (place) movePart(run, place, [0, .34, .5, .68, .875, 1].map((offset, i) => ({ offset, transform: ['none', 'none', 'scale(1.05,.9)', 'scale(.96,1.08)', 'none', 'scale(1.04,.94)'][i] })), splitAt, splitLead)
  const eyes = (x, grow, open, ink) => `<g transform="translate(${x} ${face.y}) scale(${face.size * grow} ${face.size * grow * 1.12})" fill="${ink}">${[-23, 12].map(e => `<rect x="${e}" y="${-12.5 * open}" width="11" height="${25 * open}" rx="5.5"/>`).join('')}</g>`
  let began
  const draw = now => {
    if (handoff !== run || opened) return
    const t = Math.min(1, Math.max(0, now - began) / splitAt), part = splitEase(t, .22, .62), shift = -splitOut(t)
    const grow = 1 + (splitFaceGrow - 1) * splitEase(t, .05, .3), ink = mix(dark ? '#fff' : '#1c1c24', '#1c1c24', splitEase(t, 0, .14))
    const blink = 1 - .9 * (splitEase(t, .14, .2) - splitEase(t, .24, .31))
    art.innerHTML = `<g transform="translate(${bar.x} ${bar.y + bar.h / 2})"><path d="${splitShape(t, bar.w, bar.h / 2)}" style="fill:${mix(sheet, body, splitEase(t, 0, .2))}"/>
      ${eyes(face.x + shift, grow, blink, ink)}
      ${t > .22 ? eyes(face.x + shift * (1 - part) + (bar.w + splitGap) / 2 * part, grow, blink, ink) : ''}</g>`
    if (t < 1) requestAnimationFrame(draw)
  }
  afterBeat(run, splitLead, () => {
    // From here the drawing stands in for the title bar.
    front.style.clipPath = `inset(${bar.h}px -24px -24px -24px)`
    shell.append(art)
    run.corners.add(art)
    began = performance.now()
    draw(began)
  })
  const stop = run.onStop
  run.onStop = () => { front.style.clipPath = ''; stop() }
  afterBeat(run, splitLead + splitAt, () => {
    front.style.clipPath = ''
    const old = takeSheet(front)
    old.style.clipPath = `inset(${bar.h}px -24px -24px -24px)`
    old.style.zIndex = -1
    old.style.background = sheet
    old.querySelector('.conversation').style.opacity = .35
    run.corners.add(old)
    for (const a of run.animations.slice(early)) a.cancel()
    const mine = splitBar(run, 0, head.querySelector('.headerMark'), base, '小栈')
    open()
    const theirs = splitBar(run, role, head.querySelector('.headerMark'), head.getBoundingClientRect(), roles[role])
    unfoldPanel(run, role, { bar, face, body, mine, theirs })
    art.remove()
  })
}
const splitEase = (t, a, b) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u) }
function splitKeys(t, ...a) {
  for (let i = 2; i < a.length; i += 2) if (t <= a[i]) return a[i - 1] + (a[i + 1] - a[i - 1]) * splitEase(t, a[i - 2], a[i])
  return a.at(-1)
}
// One outline all the way: the title bar draws in, stretches past its panel, gets a waist,
// then becomes two bars whose points draw back in. The halves meet until the waist is zero.
const splitOut = t => splitKeys(t, 0, 0, .14, -16, .42, 7, .7, 5, .86, -2, 1, 0)
function splitShape(t, w, h) {
  const out = splitOut(t), H = h * splitKeys(t, 0, 1, .14, 1.06, .42, .82, .74, .92, .88, 1.03, 1, 1)
  const mid = w / 2, r = 14, low = 14 * splitEase(t, 0, .1), pinch = splitEase(t, .4, .76), back = splitEase(t, .76, .94)
  const n = t < .76 ? H * (1 - pinch) + .4 * pinch : .4 + (H - r - .4) * back
  const half = side => {
    // `side` is 1 for the left half, whose waist lies to its right.
    const edge = mid - side * (mid + out), tip = mid - side * splitGap / 2 * back, start = tip - side * (74 - (74 - r) * back)
    const reach = tip - start, c = start + reach * .55, cx = tip - reach * .55 * (1 - back), cy = n + (H - n) * .45 * back
    return `M${edge + r * side} ${-H}L${start} ${-H}C${c} ${-H} ${cx} ${-cy} ${tip} ${-n}L${tip} ${n}C${cx} ${cy} ${c} ${H} ${start} ${H}L${edge + low * side} ${H}Q${edge} ${H} ${edge} ${H - low}V${-H + r}Q${edge} ${-H} ${edge + r * side} ${-H}Z`
  }
  return half(1) + half(-1)
}
// A bar with the title bar's own face, at the place it has in the title bar.
function splitBar(run, role, mark, head, name) {
  const node = document.createElement('span'), at = mark.getBoundingClientRect(), svg = mark.querySelector('svg').getBoundingClientRect()
  // A specialist's art is placed from the corner of the title bar, 小栈's from its own box.
  const edge = !!mark.querySelector('.roleEdge'), spot = edge ? svg : at
  node.className = 'splitBody'
  node.setAttribute('aria-hidden', 'true')
  node.dataset.agent = role
  node.style.setProperty('--agent-color', agentColors[role])
  node.style.color = role && benchInk(agentColors[role]) === 'light' ? '#fff' : '#1c1c24'
  node.innerHTML = '<span class="assistantHead"></span>'
  const copy = mark.cloneNode(true), text = document.createElement('b')
  copy.style.cssText = `position:absolute;margin:0;left:${spot.left - head.left}px;top:${spot.top - head.top}px;width:${spot.width}px;height:${spot.height}px;transform-origin:${edge ? '20.5px 26.5px' : '50% 50%'}`
  text.textContent = name
  text.style.left = Math.max(at.right, svg.right) - head.left + (edge ? 10 : 14) + 'px'
  node.firstChild.append(copy, text)
  $('#assistant').append(node)
  run.corners.add(node)
  return node
}
// The new bar takes its colour and features, then becomes the title bar of the panel in
// front while 小栈's bar becomes the one behind.
function unfoldPanel(run, role, { bar, face, body, mine, theirs }) {
  const front = $('#chatCard'), back = $('#agentBack'), head = front.querySelector('.assistantHead'), tone = agentColors[role]
  const box = (x, y, w, h, r, more) => ({ left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', borderRadius: r, ...more })
  const half = (bar.w - splitGap) / 2, other = bar.x + half + splitGap, all = '14px 14px 14px 14px'
  const fall = 'cubic-bezier(.5,0,.2,1)', full = splitHold + splitOpen, part = ms => ms / full
  const pulse = (x, sx, sy, more) => box(x + half * (1 - sx) / 2, bar.y + bar.h * (1 - sy) / 2, half * sx, bar.h * sy, all, more)
  // Colour first, then a blink, and the features open where the plain eyes closed.
  movePart(run, theirs, [
    pulse(other, 1, 1, { backgroundColor: body }), pulse(other, 1, 1, { backgroundColor: body, offset: part(100) }),
    pulse(other, .97, 1.08, { backgroundColor: tone, offset: part(400) }), pulse(other, 1.02, .95, { backgroundColor: tone, offset: part(560) }),
    pulse(other, 1, 1, { backgroundColor: tone, offset: part(720) }), pulse(other, 1, 1, { backgroundColor: tone, offset: part(splitHold), easing: fall }),
    box(front.offsetLeft, front.offsetTop, front.offsetWidth, head.offsetHeight, '14px 14px 0px 0px', { backgroundColor: tone }),
  ], full, 0, 'ease-in-out', 'both')
  const plain = document.createElement('i')
  plain.style.cssText = `left:${face.x}px;top:${face.y + bar.h / 2}px;width:${46 * face.size}px;height:${28 * face.size}px`
  theirs.append(plain)
  const g = splitFaceGrow, still = 'translate(-50%,-50%) '
  movePart(run, plain, [{ transform: still + `scale(${g})`, opacity: 1 }, { transform: still + `scale(${g})`, opacity: 1, offset: part(340) }, { transform: still + `scale(${g},${g * .08})`, opacity: 1, offset: part(449) }, { transform: still + `scale(${g},${g * .08})`, opacity: 0, offset: part(450) }, { transform: still + `scale(${g},.1)`, opacity: 0 }], full, 0, 'linear', 'both')
  const seat = (sx, sy, opacity, ms, more) => ({ transform: `scale(${sx},${sy})`, opacity, offset: part(ms), ...more })
  movePart(run, theirs.querySelector('.headerMark'), [seat(g, .06, 0, 0), seat(g, .06, 0, 449), seat(g, .06, 1, 450), seat(g * 1.06, g * 1.12, 1, 660), seat(g, g, 1, 780), seat(g, g, 1, splitHold, { easing: fall }), seat(1, 1, 1, full)], full, 0, 'ease-in-out', 'both')
  const rear = Math.max(20, front.offsetTop - back.offsetTop)
  movePart(run, mine, [
    pulse(bar.x, 1, 1, { backgroundColor: body }), pulse(bar.x, 1, 1, { backgroundColor: body, offset: part(splitHold), easing: fall }),
    box(back.offsetLeft, back.offsetTop, back.offsetWidth, rear + 14, '13px 13px 0px 0px', { backgroundColor: '#f0f2f5' }),
  ], full, 0, 'linear', 'both')
  const own = mine.querySelector('.headerMark'), from = centerOf(own), rest = centerOf(back.querySelector('.headerMark') || own), corner = back.getBoundingClientRect(), now = mine.getBoundingClientRect()
  const dx = rest.x - corner.left - (from.x - now.left), dy = rest.y - corner.top - (from.y - now.top)
  movePart(run, own, [{ transform: `scale(${g})` }, { transform: `scale(${g})`, offset: part(splitHold), easing: fall }, { transform: `translate(${dx}px,${dy}px) scale(1)` }], full, 0, 'linear', 'both')
  for (const [node, wait] of [[mine, 80], [theirs, 620]]) movePart(run, node.querySelector('b'), [{ opacity: 0 }, { opacity: 1, offset: part(wait + 200) }, { opacity: 1, offset: part(splitHold) }, { opacity: 0, offset: part(splitHold + 200) }, { opacity: 0 }], full, 0, 'linear', 'both')
  movePart(run, front, [{ opacity: 0 }, { opacity: 0 }], full + 400, 0, 'linear', 'both')
  movePart(run, back, [{ opacity: 0 }, { opacity: 0 }], full + 400, 0, 'linear', 'both')
  const hidden = run.animations.slice(-2)
  afterBeat(run, full, () => {
    // The real panel takes over under the two bars.
    for (const a of hidden) a.cancel()
    theirs.remove()
    mine.remove()
    movePart(run, front, [{ clipPath: `inset(-24px -24px calc(100% - ${head.offsetHeight}px) -24px)` }, { clipPath: 'inset(-24px)' }], 485, 0, 'cubic-bezier(.3,0,.12,1)')
    for (const bar of [head, back]) for (const item of bar.children) if (!item.matches('.headerMark') && !item.querySelector('.headerMark')) movePart(run, item, [{ opacity: 0 }, { opacity: 1 }], 240)
    movePart(run, thread, [{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], 320, 120)
  })
  afterBeat(run, full + 600, stopHandoff)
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
