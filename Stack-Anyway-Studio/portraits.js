const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
function portrait(r, type = 'small', working = false) {
  const welcomeButton = type === 'hello' && !reducedMotion.matches
  const tag = welcomeButton ? 'button' : 'span'
  const desc = welcomeButton ? '和' + roles[r] + '打招呼' : roles[r]
  return `<${tag} class="portraitBox ${type}${welcomeButton ? ' salute' : ''}${working ? ' thinking' : ''}" data-person="${r}" style="--agent-color:${agentColors[r]}" ${welcomeButton ? 'type="button"' : 'role="img"'} aria-label="${desc}" title="${desc}"><span class="portraitPose"><span class="portraitAct">${type === 'tiny' ? agentMini[r] : agentArt[r]}</span></span></${tag}>`
}

// The nearest large character responds. A conversation can be replaced at any
// time during an animation, so there are no per-message event handlers.
function installPortraitMotion(panel, composerField) {
  let tracking = null,
    frame = 0,
    lastPoint,
    fallBack
  function release() {
    cancelAnimationFrame(frame)
    frame = 0
    if (!tracking) return
    tracking.style.removeProperty('--dx')
    tracking.style.removeProperty('--dy')
    tracking = null
  }
  function look(p, x, y) {
    if (p !== tracking) release()
    if (!p || reducedMotion.matches || p.matches('.salute,.thinking,.acknowledge')) return
    tracking = p
    p.style.setProperty('--dx', x.toFixed(2))
    p.style.setProperty('--dy', y.toFixed(2))
  }
  function point() {
    frame = 0
    const { clientX: x, clientY: y } = lastPoint
    const heads = panel.querySelectorAll('.portraitBox.hello')
    let target = null,
      best = Infinity,
      tx,
      ty
    for (const p of heads) {
      const b = p.getBoundingClientRect()
      if (!b.width || !b.height) continue
      const dx = x - b.left - b.width / 2,
        dy = y - b.top - b.height * 0.52
      const distance = Math.hypot(dx, dy)
      if (distance < best && (heads.length === 1 || distance < b.width * 0.77)) {
        const length = Math.max(b.width * 0.63, distance)
        best = distance
        target = p
        tx = dx / length
        ty = dy / length
      }
    }
    look(target, tx, ty)
  }
  panel.addEventListener(
    'pointermove',
    (e) => {
      if (reducedMotion.matches || e.pointerType !== 'mouse' || e.buttons) return
      lastPoint = e
      if (!frame) frame = requestAnimationFrame(point)
    },
    { passive: true },
  )
  panel.addEventListener('pointerleave', release)
  panel.addEventListener('click', (e) => {
    const p = e.target.closest('button.portraitBox.hello')
    if (!p || reducedMotion.matches || p.matches('.thinking,.acknowledge')) return
    release()
    p.classList.remove('salute')
    void p.offsetWidth
    p.classList.add('salute')
  })
  panel.addEventListener('animationend', (e) => {
    if (e.target.matches('.portraitAct') && e.target.closest('.salute'))
      e.target.closest('.salute').classList.remove('salute')
  })
  composerField?.addEventListener('input', () => {
    if (reducedMotion.matches) return
    clearTimeout(fallBack)
    look(panel.querySelector('.portraitBox.hello'), 0.06, 1)
    fallBack = setTimeout(release, 1000)
  })
  reducedMotion.addEventListener('change', () => {
    release()
    for (const p of panel.querySelectorAll('.hello')) p.classList.remove('salute')
  })
}
