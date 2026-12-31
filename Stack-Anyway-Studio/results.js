// What a colleague hands back: one card with a picture, the change and where it stands.
// Green is kept for changes that are in the draft. Until then the card says it is waiting.
function createResults({ ui, cmd, shot, open, repaint }) {
  const all = () => [...Object.values(agentRooms).flatMap(room => room?.messages || []).map(m => m.result), ...Object.values(plans).map(f => f.result)].filter(Boolean)
  const find = id => all().find(r => r.id === id)
  const waiting = r => r.plan ? ui().power?.f?.result?.id === r.id : ui().review?.id === r.id
  // The draft keeps the list of changes it holds, so undo and older versions are told apart.
  const landed = r => !!S.landed?.includes(r.id)
  const same = r => !r.plan && r.base === JSON.stringify(S.cadEdits)
  const status = r => waiting(r) ? 'waiting' : landed(r) ? 'done' : r.state || 'closed'
  const words = { waiting: '等你确认，还没写入草稿', done: '已应用到草稿', applied: '已撤销，不在草稿里', dropped: '已放弃，草稿没有变', replaced: '已换成新方案', closed: '预览已关闭，还没有应用' }
  function inner(r) {
    const now = status(r)
    const act = now === 'waiting' ? cmd('resultshow:' + r.id, '看前后对比' + I('ArrowRight', 14)) : now !== 'done' && same(r) ? cmd('resultopen:' + r.id, '重新预览' + I('ArrowRight', 14)) : ''
    return `<span class="resultPic">${r.pic ? `<img src="${esc(r.pic)}" alt="">` : I('Box', 22)}${now === 'done' ? `<i>${I('Check', 12)}</i>` : ''}</span><div><b>${esc(r.title)}</b><small role="status">${words[now]}</small>${act}</div>`
  }
  const card = r => `<section class="resultCard" data-result="${r.id}" data-state="${status(r)}" aria-label="修改结果">${inner(r)}</section>${r.note ? `<p class="resultNote">${esc(r.note)}</p>` : ''}`
  // Cards change in place, so the conversation does not scroll.
  function sync() {
    for (const el of thread.querySelectorAll('.resultCard')) {
      const r = find(+el.dataset.result)
      if (!r) continue
      const now = status(r), key = now + !!r.pic + same(r)
      if (el.dataset.key === key) continue
      el.dataset.key = key
      el.dataset.state = now
      el.innerHTML = inner(r)
    }
  }
  // The picture is taken from the model once the camera has settled on the change.
  function picture(r, tries = 12) {
    const project = pid
    setTimeout(() => {
      if (pid !== project || r.pic || !waiting(r)) return
      const pic = (r.plan ? ui().power : ui()).before ? '' : shot()
      if (pic) { r.pic = pic; sync(); save() } else if (tries) picture(r, tries - 1)
    }, 500)
  }
  function settle(r, state) {
    if (!r) return
    r.state = state
    if (state === 'applied') S.landed = [...(S.landed || []), r.id].slice(-40)
  }
  // Shows the original for a moment, then the change again, in the same frame.
  let timer
  function compare(r) {
    const u = ui(), job = r.plan ? u.power : u.review, holder = r.plan ? job : u
    if (r.plan) job.peek = ''
    clearTimeout(timer)
    holder.before = true
    repaint()
    timer = setTimeout(() => {
      if ((r.plan ? ui().power : ui().review) !== job || !holder.before) return
      holder.before = false
      repaint()
    }, 1100)
  }
  function command(k, arg) {
    if (k !== 'resultshow' && k !== 'resultopen') return false
    const r = find(+arg)
    if (!r) return true
    if (k === 'resultshow') { if (waiting(r)) { open(r); compare(r) } }
    else if (ui().power || ui().review || ui().waiting) notify('请先应用或放弃当前预览')
    else if (same(r)) open(r, true)
    sync()
    return true
  }
  return { card, sync, picture, settle, find, command, stop: () => clearTimeout(timer) }
}
