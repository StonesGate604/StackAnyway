// Merge the project's saved design data, never transient editor or chat state.
const versionMerge = (() => {
  const shell = hardwareCatalog.findIndex(p => p.id === 'shell')
  const eye = hardwareCatalog.findIndex(p => p.id === 'eye')
  const choices = () => snaps.filter(s => branchTip(s) && s.branch !== currentSnapshot()?.branch)
  function same(a,b) {
    if (a === b) return true
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
    if (Array.isArray(a) !== Array.isArray(b)) return false
    return Object.keys(a).length === Object.keys(b).length &&
      Object.keys(a).every(k => Object.hasOwn(b,k) && same(a[k],b[k]))
  }
  const pick = (s,i) => hardwareCatalog[i].id === 'eye'
    ? s.archReview?.records?.at(-1)?.pick ?? 0
    : s.hardwareSelection?.picks?.[i] ?? 0
  const part = (s,i) => hardwareCatalog[i].list[pick(s,i)]?.name || '未选型'
  // The mechanical manufacturing route and its quotes belong with the CAD edits.
  function split(s) {
    const {picks = {}, quotes = {}, ...other} = s.hardwareSelection || {}
    const subset = (items, mechanical) => Object.fromEntries(Object.entries(items)
      .filter(([key]) => (Number(key.split('-')[0]) === shell) === mechanical))
    return {
      structure: {wall:s.wall, cadEdits:s.cadEdits, picks:subset(picks,true), quotes:subset(quotes,true)},
      hardware: {pin:s.pin, archReview:s.archReview, picks:subset(picks,false), quotes:subset(quotes,false), other},
      timing: {sec:s.sec},
      design: Object.fromEntries(['nodes','refs','links','regions','prd','archNotes','archDraft','guideStep',
        'guideJump','inspiration','journeyView','example','blankStart'].map(k => [k,s[k]])),
    }
  }
  const labels = {structure:'结构设计', hardware:'硬件方案', timing:'反馈时长', design:'构思与设计'}
  function describe(key,s,peer) {
    if (key === 'structure') return [s.cadEdits?.last || '壁厚 ' + s.wall + ' mm',
      isRobo() && part(s,shell), s.cadEdits?.last && s.wall !== peer.wall && '壁厚 ' + s.wall + ' mm']
    if (key === 'hardware') {
      const items = hardwareCatalog.flatMap((p,i) => i !== shell && pick(s,i) !== pick(peer,i) ? [part(s,i)] : [])
      if (!items.length || s.pin !== peer.pin) items.push('GPIO ' + s.pin)
      if (!same(s.archReview,peer.archReview) && pick(s,eye) === pick(peer,eye))
        items.push((s.archReview?.records?.length || 0) + ' 条适配记录')
      const h = split(s).hardware, other = split(peer).hardware
      if (!same(h.quotes,other.quotes) || !same(h.other,other.other))
        items.push((h.other.qty ?? 1) + ' 台 · ' + Object.keys(h.quotes).length + ' 项报价')
      return items
    }
    if (key === 'timing') return [s.sec + ' 秒']
    return [s.nodes.length + ' 项素材 · ' + s.refs.length + ' 项引用', s.prd?.file?.name ||
      (s.prd && '产品需求文档 · ' + s.prd.rows.length + ' 项'), s.archNotes && '架构说明']
  }
  function compose(left,right,take) {
    const dst = clone(left)
    const a = split(left), b = split(right)
    const {picks:sp,quotes:sq,...structure} = take.includes('structure') ? b.structure : a.structure
    const {picks:hp,quotes:hq,other,...hardware} = take.includes('hardware') ? b.hardware : a.hardware
    if (take.includes('structure') || take.includes('hardware')) {
      Object.assign(dst, clone({...structure,...hardware}))
      const selection = {...other}
      if (Object.keys(sp).length || Object.keys(hp).length) selection.picks = {...sp,...hp}
      if (Object.keys(sq).length || Object.keys(hq).length) selection.quotes = {...sq,...hq}
      if (Object.keys(selection).length) dst.hardwareSelection = clone(selection)
      else delete dst.hardwareSelection
    }
    for (const k of ['timing','design']) if (take.includes(k)) Object.assign(dst,clone(b[k]))
    dst.rev = Math.max(left.rev,right.rev) + 1
    dst.test = dst.note = ''
    dst.confirmed = false
    return dst
  }
  function open(seq) {
    const list = choices(), base = currentSnapshot()
    const source = list.find(s => s.seq === seq) || list[0]
    if (!base || !source) return history()
    const left = S, right = source.data
    const before = JSON.stringify(left)
    const dirty = !same(left,base.data)
    const a = split(left), b = split(right)
    const keys = Object.keys(labels)
    const differences = keys.filter(k => !same(a[k],b[k]))
    const column = (k,s,other,side) => {
      const detail = describe(k,s,other).filter(Boolean).map(t => '<span>' + esc(t) + '</span>').join('')
      return `<label class="vmOption"><input type="radio" name="vm-${k}" value="${side}" ${side ? '' : 'checked'}
        aria-label="${labels[k]} · ${esc(side ? source.name : base.name)}"><span>${detail}</span></label>`
    }
    const row = k => `<div class="vmRow" role="group" aria-label="${labels[k]}">
      <strong>${labels[k]}</strong>${differences.includes(k)
        ? column(k,left,right,0)+column(k,right,left,1)
        : '<small>两边相同</small>'}</div>`
    pop('合并分支', `
      <div class="vmGrid">
        <div class="vmRow vmHead"><strong>模块</strong>
          <div><small>合并到当前分支</small><b>${esc(base.name)}${dirty ? ' · 草稿' : ' · #' + base.seq}</b></div>
          <div><small>来源分支</small><select aria-label="来源分支" id="vmSource">${list.map(s =>
            `<option value="${s.seq}" ${s === source ? 'selected' : ''}>${esc(s.name)} · #${s.seq}</option>`).join('')}</select></div>
        </div>
        ${keys.map(row).join('')}
      </div>
      <div class="vmNotice" role="status"></div>
      <div class="vmButtons">${btn('history','取消','wide')}<button type="button" class="main" id="vmSubmit">合并为新版本</button></div>`, 'versionPanel versionMerge')
    const take = () => differences.filter(k => panel.querySelector('input[name="vm-'+k+'"]:checked').value === '1')
    const submit = $('#vmSubmit')
    const update = () => {
      const selected = take()
      submit.disabled = !selected.length
      const notice = panel.querySelector('.vmNotice')
      if (!selected.length) {
        notice.textContent = differences.length ? '逐行选择要保留的方案。默认沿用当前分支。' : '这两个分支的可合并内容相同。'
        return
      }
      const frame = selected.includes('structure') ? right : left
      const boards = selected.includes('hardware') ? right : left
      const size = s => hardwareCatalog[eye].list[pick(s,eye)]?.size
      const check = frame === boards ? '合并后需重新验证。'
        : (isRobo() && size(frame) !== size(boards)
          ? '灯板从 ' + size(frame) + ' 变为 ' + size(boards) + '，请复核外壳空间和孔位。'
          : '请复核板件尺寸、安装孔位和线材间隙。')
      notice.innerHTML = '<b>从「' + esc(source.name) + '」采用' + selected.map(k=>labels[k]).join('、') + '</b>' +
        '<span>' + (dirty ? '先保存当前草稿。' : '') + '在「' + esc(base.name) + '」生成新版本，来源分支保持不变。' +
        esc(check) + '</span>'
    }
    $('#vmSource').onchange = e => open(Number(e.target.value))
    panel.querySelector('.vmGrid').onchange = e => { if (e.target.type === 'radio') update() }
    submit.onclick = () => {
      const selected = take()
      if (!selected.length) return
      if (currentSnapshot() !== base || !choices().includes(source) || before !== JSON.stringify(S)) {
        open(source.seq)
        panel.querySelector('.vmNotice').textContent = '版本已更新，请重新核对各模块。'
        return
      }
      const next = compose(left,right,selected)
      const merge = {from:source.seq, name:source.name, taken:selected.map(k=>labels[k]),
        kept:differences.filter(k=>!selected.includes(k)).map(k=>labels[k])}
      closeIdeas()
      if (dirty) snapshot('合并前自动保存','',source.seq)
      remember()
      checkoutHistory.set(hist.at(-1),versionHead)
      S = next
      S.reason = '合并「' + source.name + '」的' + merge.taken.join('、')
      refIds = S.refs.slice()
      sel = []
      selectedLink = -1
      snapshot('合并 · ' + source.name,'',source.seq,merge)
      closePanel()
      redraw(true)
      history()
    }
    update()
  }
  return {open, choices}
})()
