// V1's motion in the workbench. Each effect stands for one thing that has just happened:
// 小栈 splits when an interface and its colleague are generated, a letter carries the task
// over, and a light trail shows an applied change reaching other interfaces. Idle is still.
const calm = () => reducedMotion.matches || document.hidden
const flightLayer = () => {
  const layer = document.createElement('div')
  layer.className = 'benchFlight'
  layer.setAttribute('aria-hidden', 'true')
  document.body.append(layer)
  return layer
}
// The logo's gesture: a square leaves its plane, stretches into light and lands as a square.
function lightSquare(layer, from, to, { tone, size = 22, delay = 0, duration = 560, face = false }) {
  const node = document.createElement('span'), dx = to.x - from.x, dy = to.y - from.y
  const angle = Math.atan2(dy, dx) * 180 / Math.PI, far = Math.hypot(dx, dy)
  node.className = 'lightSquare'
  node.style.cssText = `--tone:${tone};--size:${size}px;left:${from.x}px;top:${from.y}px;rotate:${angle}deg`
  node.innerHTML = `<i></i><b style="rotate:${-angle}deg">${face ? '<u></u><u></u>' : ''}</b>`
  layer.append(node)
  const ease = 'cubic-bezier(.5,.02,.18,1)', set = { duration, delay, easing: ease, fill: 'both' }
  node.animate([{ transform: 'none' }, { transform: `translateX(${far}px)` }], set)
  node.querySelector('b').animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'none', opacity: 1, offset: .12 }, { transform: 'none', opacity: 1, offset: .9 }, { transform: 'scale(1.1)', opacity: 0 }], { ...set, easing: 'linear' })
  node.querySelector('i').animate([{ width: '0px', opacity: 0 }, { width: Math.min(300, far * .55) + 'px', opacity: .9, offset: .45 }, { width: '0px', opacity: 0 }], { ...set, easing: 'ease-in-out' })
}
const landing = (node, delay) => node?.animate([{ transform: 'scale(.55)' }, { transform: 'scale(1.16)', offset: .55 }, { transform: 'none' }], { duration: 380, delay, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'backwards' })

// `fresh` is a new interface; otherwise the task goes to a colleague who already has one.
function introduce(tone, fresh) {
  const rear = $('#agentBack'), place = $('.wbPlace')
  if (calm() || !chatVisible() || rear.hidden || !place || stage !== 'engine') return
  startHandoff({ source: 'main', recipient: true, tasks: [], count: 0, phase: 'dispatch' })
  const run = handoff
  if (!run) return
  const { peek, letter } = relayTiming, lead = fresh ? 640 : 0, received = lead + peek + letter
  if (fresh) {
    const from = centerOf(rear.querySelector('.headerMark') || rear), mark = place.querySelector('.wbMark')
    const layer = run.layer = flightLayer()
    movePart(run, rear.querySelector('.headerMark'), [{ transform: 'none' }, { transform: 'scale(1.35,.8)', offset: .4 }, { transform: 'scale(.86,1.12)', offset: .7 }, { transform: 'none' }], 420)
    lightSquare(layer, from, centerOf(mark), { tone, delay: 150, duration: 600, face: true })
    landing(mark, 690)
    // The colour arrives with the square, then runs along the bar.
    run.animations.push(document.body.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], { pseudoElement: '::before', duration: 620, delay: 660, easing: 'cubic-bezier(.3,0,.1,1)', fill: 'backwards' }))
    const tab = $('#phases [data-c=engine] .phaseMark')
    movePart(run, tab, [{ opacity: .2 }, { opacity: 1 }], 320, 900)
    afterBeat(run, 800, () => { layer.remove(); run.layer = null })
  }
  const hub = unfurl(run, true, lead, received + 80), friend = unfurl(run, false, lead + 65, received + 420)
  if (hub && friend) afterBeat(run, lead, () => exchangeLetter(run, hub, friend, tone, 'specialist'))
  afterBeat(run, received + 880, stopHandoff)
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
