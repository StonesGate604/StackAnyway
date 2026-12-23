// One search for the whole project. It only finds what the project already holds, so it never
// turns into a menu of features. Words that find nothing become a request to 小栈, which
// makes the interface they need. Each result says where it lives and wears that colour.
const finder = (() => {
  const box = document.createElement('dialog'), most = 4
  box.id = 'finder'
  box.setAttribute('aria-label', '搜索这个项目')
  box.innerHTML = `<div class="fdTop">${I('Search', 19)}<input type="text" id="finderText" placeholder="搜索这个项目" role="combobox" aria-expanded="true" aria-controls="finderList" aria-autocomplete="list" aria-label="搜索这个项目" autocomplete="off" spellcheck="false" maxlength="80"><kbd>Esc</kbd></div><div id="finderList" role="listbox" aria-label="搜索结果"></div>`
  document.body.append(box)
  const input = box.querySelector('input'), list = box.querySelector('#finderList')
  let rows = [], at = 0, all = []

  const flat = s => String(s || '').replace(/\s*\n\s*/g, '')
  const gather = () => [
    ...(isRobo() ? rcLab.index() : []),
    ...(isRobo() ? (S.trail || []).slice(-3).map((t, i) => ({ kind: '修改记录', title: t.what, note: `因为你说「${flat(t.from?.text)}」`, icon: 'History', hue: '#ffca3d',
      open: () => { go('ship'); flash(() => $$('.hoTrail > li')[i]) } })) : []),
    ...snaps.map(s => ({ kind: '版本', title: s.label || '未命名版本', note: `#${s.seq} · ${s.name || '旧记录'} · ${s.time || ''}`, icon: 'GitBranch', hue: '#ffca3d',
      open: () => { history(); flash(() => panel.querySelector(`[data-c="compare:${s.seq}"]`)?.closest('.vhRow')) } })),
    ...S.nodes.filter(n => n.title || n.text).map(n => ({ kind: '白板', title: flat(n.title || n.text), note: n.title && flat(n.text) !== flat(n.title) ? flat(n.text) : '', icon: n.type === 'picture' || n.type === 'image' ? 'Image' : n.type === 'shape' ? 'Workflow' : 'StickyNote',
      open: () => showNote(n.id) })),
  ]
  // Every word has to appear. A match in the title comes first.
  function match(q) {
    const words = q.toLowerCase().split(/\s+/)
    const found = all.filter(r => words.every(w => (r.title + '\n' + (r.note || '') + '\n' + (r.also || '')).toLowerCase().includes(w)))
    const score = r => r.title.toLowerCase() === words.join(' ') ? 0 : words.every(w => r.title.toLowerCase().includes(w)) ? 1 : 2
    // Kinds keep their order, except that an exact name puts its kind first.
    const exact = found.filter(r => !score(r))
    const kinds = [...new Set([...exact, ...found].map(r => r.kind))]
    const shown = kinds.flatMap(k => found.filter(r => r.kind === k).sort((a, b) => score(a) - score(b)).slice(0, most))
    return { shown, more: found.length - shown.length }
  }
  function mark(text, q) {
    const words = q.split(/\s+/).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    return text.split(new RegExp(`(${words.join('|')})`, 'i')).map((s, i) => i % 2 ? `<mark>${esc(s)}</mark>` : esc(s)).join('')
  }
  // Keep the match in sight when a long note is cut off.
  function clip(text, q) {
    const i = text.toLowerCase().indexOf(q.toLowerCase().split(/\s+/)[0])
    return i > 26 ? '…' + text.slice(i - 12) : text
  }
  const face = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><rect x="3.5" y="4" width="3" height="10" rx="1.5" fill="currentColor"/><rect x="11.5" y="4" width="3" height="10" rx="1.5" fill="currentColor"/></svg>'
  function draw() {
    const q = input.value.trim()
    if (!q) {
      rows = []
      list.innerHTML = '<p class="fdNote">零件、便签、代码、约束、修改记录，只要项目里有，就能找到。</p>'
      input.removeAttribute('aria-activedescendant')
      return
    }
    const { shown, more } = match(q), hint = isRobo() ? rcLab.foresee(q) : ''
    rows = [...shown, { ask: true, open: () => hand(q) }]
    at = 0
    list.innerHTML = (shown.length ? '' : `<p class="fdNote">这个项目里还没有「${esc(q)}」。</p>`) + rows.map((r, i) => r.ask
      ? `${more ? `<p class="fdNote fdMore">还有 ${more} 条，多打几个字可以缩小范围。</p>` : ''}<div class="fdRow fdAsk" role="option" id="fd${i}" data-at="${i}"><span class="fdIcon">${face}</span><span class="fdText"><b>${shown.length ? '都不是？' : ''}把「${esc(q)}」交给小栈</b><small>${esc(hint || '小栈会先看看能不能做，需要谁来做')}</small></span><kbd>${shown.length ? 'Ctrl Enter' : 'Enter'}</kbd></div>`
      : `<div class="fdRow" role="option" id="fd${i}" data-at="${i}"><span class="fdIcon" style="${r.hue ? `background:${r.hue};color:${r.hue === '#055aff' ? '#fff' : '#15171c'}` : ''}">${I(r.icon, 18)}</span><span class="fdText"><b class="${r.code ? 'fdCode' : ''}">${mark(clip(r.title, q), q)}</b>${r.note ? `<small>${mark(clip(r.note, q), q)}</small>` : ''}</span><em>${esc(r.kind)}</em></div>`).join('')
    choose(0)
  }
  function choose(i) {
    at = (i + rows.length) % rows.length
    list.querySelectorAll('.fdRow').forEach((e, j) => e.setAttribute('aria-selected', String(j === at)))
    const row = list.querySelector('#fd' + at)
    row?.scrollIntoView({ block: 'nearest' })
    input.setAttribute('aria-activedescendant', 'fd' + at)
  }
  function take(i) {
    const row = rows[i]
    if (!row) return
    box.close()
    row.open()
  }
  // The words go to 小栈 exactly as typed.
  function hand(q) {
    if (isWorking()) { promptBox.value = q; composer(); return chat() }
    if (!isRobo()) { openAI(); return ask(q) }
    go('engine')
    rcLab.hear(q)
  }
  // Show where the result is once its page has been drawn.
  function flash(find, tries = 20) {
    const e = find()
    if (!e) return tries ? void setTimeout(() => flash(find, tries - 1), 60) : undefined
    e.scrollIntoView({ block: 'center', inline: 'nearest' })
    e.classList.remove('fdFound')
    void e.offsetWidth
    e.classList.add('fdFound')
    setTimeout(() => e.classList.remove('fdFound'), 2400)
  }
  function open() {
    if (box.open || D.open) return
    hideMenus()
    all = gather()
    input.value = ''
    draw()
    box.showModal()
    input.focus()
  }
  input.addEventListener('input', draw)
  list.addEventListener('pointermove', e => {
    const row = e.target.closest('.fdRow')
    if (row && +row.dataset.at !== at) choose(+row.dataset.at)
  })
  box.addEventListener('click', e => {
    if (e.target === box) return box.close()
    const row = e.target.closest('.fdRow')
    if (row) take(+row.dataset.at)
  })
  $('#finderOpen').addEventListener('click', open)
  // Runs before the page's own shortcuts, which must not react to typing here.
  window.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      e.stopImmediatePropagation()
      box.open ? box.close() : open()
      return
    }
    if (!box.open) return
    e.stopImmediatePropagation()
    if (e.isComposing) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (rows.length) choose(at + (e.key === 'ArrowDown' ? 1 : -1))
    }
    if (e.key === 'Enter') {
      e.preventDefault()
      take(e.ctrlKey || e.metaKey ? rows.length - 1 : at)
    }
  }, true)
  return { open, flash }
})()
