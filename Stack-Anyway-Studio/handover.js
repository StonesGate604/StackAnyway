// Delivery turns the finished design into something to hand over: a deck, a video, or
// instructions. The deck and the video are drawn from the current design. The written
// folders keep the design they were written for, so a later change shows up as "out of
// date" instead of silently rewriting the text.
const handover = (() => {
  const folders = {
    ppt: { name: '演示 PPT', hue: '#ff9c86', icon: 'Presentation' },
    video: { name: '演示视频', hue: '#b3a6ff', icon: 'Play' },
    build: { name: '装配说明', hue: '#45d98b', needs: ['power', 'cad'], icon: 'Wrench' },
    use: { name: '使用说明', hue: '#7dbcff', needs: ['power', 'sec'], icon: 'BookOpen' },
    make: { name: '生产资料', hue: '#ffbb7a', needs: ['power', 'cad', 'light'], icon: 'Package' },
  }
  const written = Object.keys(folders).filter(k => folders[k].needs)
  const views = new Map()
  const view = () => views.get(pid) || views.set(pid, { open: 'ppt', step: { use: 0, build: 0 }, qty: 1, slide: 0, skip: new Set() }).get(pid)
  const facts = () => ({ power: S.power?.plan || '', cad: S.cadEdits || {}, sec: S.sec, light: S.tune?.light ?? 14 })
  const same = (a, b, keys) => keys.every(k => JSON.stringify(a[k]) === JSON.stringify(b[k]))
  function book() {
    if (!S.book) { S.book = Object.fromEntries(written.map(k => [k, facts()])); save() }
    return S.book
  }
  const stale = k => !!folders[k].needs && !same(book()[k], facts(), folders[k].needs)
  function changes(k) {
    const a = book()[k], b = facts(), out = []
    for (const key of folders[k].needs) if (!same(a, b, [key]))
      out.push({ power: b.power ? a.power ? `电池改到${powerPlans[b.power].name}` : `加了电池，放在${powerPlans[b.power].name}` : '去掉了电池',
        sec: `微笑时长 ${a.sec} → ${b.sec} 秒`, light: `眼睛亮度 ${a.light} → ${b.light}`,
        cad: (a.cad.bore || 0) !== (b.cad.bore || 0) ? `镜头孔 ${(6.6 + (a.cad.bore || 0)).toFixed(1)} → ${(6.6 + (b.cad.bore || 0)).toFixed(1)} mm` : '移动了零件' }[key])
    return out.join('，')
  }

  // ── Content. Part numbers are the groups of the Fusion archive. ──
  const all = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14]
  const front = [.58, .35, 1], back = [-.75, .5, -1]
  function useSteps(f) {
    return [
      { t: '夹到显示器上', d: '把背夹打开，前唇扣住屏幕上沿，后面贴紧屏幕背板。镜头朝向你。', on: [4, 5], from: [1, .3, .55], proof: 'clamp' },
      f.power ? { t: '充电', d: '圆孔插座接 5 V 电源。充好后可以拔掉，单独用来提醒。', on: [5, 8], from: back, proof: 'runtime' }
        : { t: '接电源和电脑', d: '圆孔插座接 5 V 电源，USB‑C 接电脑。两根线都从背夹后面走。', on: [5, 8], from: back, proof: 'supply' },
      { t: '打开桌面端', d: f.power ? '第一次先插 USB 配好 Wi‑Fi。以后不插线也能收到提醒，摄像头画面仍要接 USB。' : '桌面端会显示正在后台跑的任务。摄像头也走同一根 USB 线。', on: [14], from: front },
      { t: '看懂它的眼睛', d: `任务完成时，它转头看向你，微笑 ${f.sec} 秒，然后回到原位。任务名留在电脑的状态条上。`, on: [], from: [.12, .1, 1], eye: true, proof: 'glare' },
    ]
  }
  function buildSteps(f) {
    const clip = f.power === 'clip', head = f.power === 'head'
    return [
      { t: '摄像头和灯板装进前面板', d: '镜头对准前面板的圆孔，灯板的缺口让开镜头。', add: [1, 7, 14], check: '镜头没有被孔边挡住', from: [-.6, .35, -1] },
      { t: '装上内部支撑和舵机', d: '支撑先固定到前面板，再放进侧面和俯仰舵机。', add: [3, 6, 9], check: '舵机转到中位再锁螺丝', from: [-.7, .45, -1] },
      ...(head ? [{ t: '放电池', d: '电池贴在机身左后方的空位，线沿着转轴穿下去。', add: [], pack: true, check: '电池四周留出膨胀余量', from: [-.7, .45, -1] }] : []),
      { t: '接上转轴，合上外壳', d: '转轴穿过上夹座。灯板线和舵机线先穿过转轴，再合外壳。', add: [2, 4, 11], check: '手动把头转到两端，线没有绷紧', from: [.6, .3, 1] },
      { t: '主控板装进背夹', d: '背夹舵机先装，主控板最后放。圆孔插座和 USB‑C 朝外。', add: [5, 8, 10], check: clip ? '后盖先别合，下一步还要放电池' : '插头能插到底', from: back },
      ...(clip ? [{ t: '放电池，合后盖', d: '电池放在主控板后面，就近接线。后盖比原来外移 1.5 mm。', add: [], pack: true, check: '合盖后电池没有被压住', from: back }] : []),
      { t: '接线', d: '灯板接 CN1，舵机总线接 CN2。', add: [], on: [7, 8], hide: [2, 5], check: '通电前量一次 5 V 和地，没有短路', from: back, table: [['CN1', '灯板', '5 V、数据、地'], ['CN2', '舵机总线', '数据、供电、地'], ['J1', '5 V 电源', '圆孔插座'], ['J2', '电脑', 'USB‑C']] },
      { t: '烧录和标定', d: 'Arduino 里选 XIAO_ESP32S3，打开 USB CDC On Boot。烧录后在串口依次输入下面的命令。', add: [], on: [8], hide: [5], check: '标定前先拆下舵机摇臂', from: back, code: ['RC SCAN', 'RC READ 1', 'RC CAL 1 …', 'RC VERIFY', 'RC ENABLE'] },
      { t: '跑一遍提醒', d: '夹到显示器上，播放一次完成提醒，把测到的结果记下来。', add: [], check: '记进工作台的验证里', from: front, go: true },
    ]
  }
  const steps = k => (k === 'use' ? useSteps : buildSteps)(book()[k])
  const battery = f => f.power ? [[`锂电池 ${powerPlans[f.power].size.join(' × ')} mm`, `${powerPlans[f.power].mAh} mAh，带保护板`, null, '买'], ['充放电芯片 IP5306', '1 颗', S.power?.quotes?.chip ?? 1.05, '买'],
    ['电感、负载开关、接插件', '1 套', null, '买'], ...(f.power === 'head' ? [['穿轴柔性线', '1 根', null, '买']] : [])] : []
  const bom = f => [...genParts.map(([name, note, price], i) => [name.replace('‑', '-'), note, price, [4, 5].includes(i) ? '做' : '买']), ...battery(f)]
  const ready = () => proofs().filter(p => p.level === 'measured' && !p.bad).length

  // ── Page ──
  const cmd = (k, html, cls = '', extra = '') => `<button type="button" data-c="ho:${k}" class="${cls}" ${extra}>${html}</button>`
  function proof(id) {
    const p = proofs().find(x => x.id === id)
    return p ? cmd('check:' + id, `${proofMark(p.level)}<span>${p.name}</span><b>${p.value}</b>`, 'hoProof ' + (p.bad ? 'bad' : ''), `title="${proofLevels[p.level]}，点开看依据"`) : ''
  }
  function walk(k) {
    const list = steps(k), at = Math.min(view().step[k], list.length - 1)
    return `<div class="hoWalk"><div class="hoStage"><div class="elViewport"><svg class="elInk" aria-hidden="true"><path/></svg><div class="elMark" hidden></div><svg class="cadFloor" aria-hidden="true"></svg></div><svg class="cadMeasure" aria-hidden="true"></svg></div>
      <ol class="hoSteps">${list.map((s, i) => `<li class="${i === at ? 'on' : i < at ? 'past' : ''}">${cmd(`step:${i}`, `<i>${i + 1}</i><b>${s.t}</b>`, '', i === at ? 'aria-current="step"' : '')}
        ${i === at ? `<div><p>${s.d}</p>${s.table ? `<table>${s.table.map(r => `<tr>${r.map((c, j) => j ? `<td>${c}</td>` : `<th>${c}</th>`).join('')}</tr>`).join('')}</table>` : ''}${s.code ? `<pre>${s.code.join('\n')}</pre>` : ''}
          ${s.check ? `<p class="hoCheck">${I('Check', 15)}${s.check}</p>` : ''}${s.proof ? proof(s.proof) : ''}
          <footer>${s.eye ? cmd('smile', I('Play', 14) + '看一次', 'hoSoft') : ''}${s.go ? cmd('check', '打开验证' + I('ArrowRight', 14), 'hoSoft') : ''}${i < list.length - 1 ? cmd(`step:${i + 1}`, '下一步', 'hoMain') : ''}</footer></div>` : ''}</li>`).join('')}</ol></div>`
  }
  function make() {
    const f = book().make, q = view().qty, rows = bom(f), known = rows.reduce((n, r) => n + (r[2] || 0), 0), open = rows.filter(r => r[2] == null).length
    const total = proofs().length, done = ready(), money = n => '¥' + n.toLocaleString('en-US', { minimumFractionDigits: q > 1 ? 0 : 2, maximumFractionDigits: q > 1 ? 0 : 2 })
    const files = [['固件源码', '6 个文件，0.1.0 版' + (f.power ? '。电池相关改动是草稿，还没编译' : ''), true], ['用料清单', `${rows.length} 行，可导入表格`, true], ['装配步骤', `${buildSteps(book().build).length} 步`, true],
      ['电路板生产文件', '从嘉立创 EDA 导出 Gerber、BOM 和坐标文件', false], ['外壳打印文件', '从 Fusion v20 导出 STL 或 STEP' + (f.cad.bore ? `，镜头孔改为 ${(6.6 + f.cad.bore).toFixed(1)} mm` : ''), false]]
    return `<div class="hoMake"><section><div class="hoSum"><div><strong>${money(known * q)}</strong><span>已知物料，还有 ${open} 项没报价</span></div>
        <div class="hoQty" role="group" aria-label="制作数量">${[1, 10, 50].map(n => cmd('qty:' + n, n + ' 台', n === q ? 'on' : '', `aria-pressed="${n === q}"`)).join('')}</div></div>
      <table class="hoBom"><thead><tr><th>用料</th><th>单台用量</th><th>来源</th><th>${q} 台</th></tr></thead><tbody>${rows.map(([name, note, price, how]) => `<tr><th>${name}</th><td>${note}</td><td>${how === '做' ? '自己做' : '外购'}</td><td>${price == null ? '<span>待询价</span>' : money(price * q)}</td></tr>`).join('')}</tbody></table></section>
      <section class="hoSide"><div class="hoFirst"><h3>${done < total ? '先做 1 台样机' : '可以准备小批量'}</h3><p>${done < total ? `${total} 项结论里只有 ${done} 项实测过。先做一台测完，再决定要不要做 ${q > 1 ? q : 50} 台。` : `${total} 项结论都实测过了。`}</p>${cmd('check', '看哪些还没测' + I('ArrowRight', 14), 'hoDark')}</div>
        <h3>生产文件</h3><ul class="hoFiles">${files.map(([a, b, ok]) => `<li class="${ok ? '' : 'miss'}">${I(ok ? 'Check' : 'Minus', 16)}<div><b>${a}</b><small>${b}</small></div>${ok ? '' : '<em>缺</em>'}</li>`).join('')}</ul></section></div>`
  }
  const known = f => { const rows = bom(f); return { rows, known: rows.reduce((n, r) => n + (r[2] || 0), 0), open: rows.filter(r => r[2] == null).length } }
  const now = () => ({ ...facts(), cost: known(facts()) })
  const lines = {
    ppt: () => '文字和图片都能在 PowerPoint 或 WPS 里继续改',
    video: () => '约 ' + Math.round((10 + rehearseAlert({ oneByOne: oneByOne(), hold: S.sec * 1000, limit: 99, lamps: 0 }).end / 1000 - .3)) + ' 秒，仿真画面，不是实拍',
    build: () => `${steps('build').length} 步，每步配一张模型图，A4 可打印`,
    use: () => `${steps('use').length} 步，每步配一张模型图，A4 可打印`,
    make: () => `固件、用料清单和验证记录，${bom(book().make).length} 项用料`,
  }
  const action = { ppt: '导出 PPT', video: '导出视频', build: '导出 PDF', use: '导出 PDF', make: '导出压缩包' }
  function deck() {
    return `<div class="hoDeck"><div class="hoSlide"><canvas id="hoSlide" width="1920" height="1080" aria-label="当前页"></canvas><p class="hoWait" role="status">正在排版</p></div><ol class="hoThumbs" aria-label="全部页面"></ol></div>`
  }
  const cinema = () => `<div class="hoFilm"><canvas id="hoFilm" width="1280" height="720" aria-label="演示视频"></canvas><button type="button" class="hoPlay" data-c="ho:play" aria-label="播放">${I('Play', 26)}</button><div class="hoReel"><i></i></div></div>`
  // The sentence behind each change, with the way back to where it was said.
  function trail() {
    const list = (S.trail || []).slice(-3).reverse()
    return list.length ? `<ul class="hoTrail">${list.map((t, i) => `<li>${t.from.id ? btn('showNote:' + t.from.id, I('StickyNote', 15) + `<q>${esc(t.from.text)}</q>`, '') : `<span>${I('MessageCircle', 15)}<q>${esc(t.from.text)}</q></span>`}<p>${esc(t.what)}</p></li>`).join('')}</ul>` : ''
  }
  function page() {
    const n = proofCount(), v = view(), k = v.open
    return `<div class="hoPage"><div class="hoHead"><h1>${esc(S.title)}</h1><div class="hoTrust">${['measured', 'simulated', 'estimate', 'none'].filter(x => n[x]).map(x => cmd('check', `${proofMark(x)}${proofLevels[x]} <b>${n[x]}</b>`)).join('')}</div></div>${trail()}
      <div class="hoTabs" role="tablist" aria-label="选择要导出的成品">${Object.entries(folders).map(([id, f]) => `<button type="button" role="tab" data-c="ho:open:${id}" class="hoTab ${id === k ? 'open' : ''}" style="--hue:${f.hue}" aria-selected="${id === k}">${I(f.icon, 17)}<span>${f.name}</span>${stale(id) ? '<b>要更新</b>' : ''}</button>`).join('')}</div>
      <section class="hoSheet" style="--hue:${folders[k].hue}"><div class="hoBar"><p>${lines[k]()}</p>${cmd('export', I('Download', 16) + `<span>${action[k]}</span>`, 'hoMain')}</div>
        ${stale(k) ? `<div class="hoStale" role="status"><p>${changes(k)}。这一份还是改之前的内容。</p>${cmd('update:' + k, '更新', 'hoMain')}</div>` : ''}${{ ppt: deck, video: cinema, make }[k]?.() || walk(k)}</section></div>`
  }

  // ── Deck and film previews ──
  let pages = [], drawn = '', reel = null
  async function layDeck() {
    const key = pid + JSON.stringify([now(), S.trail, S.title, S.rev, S.rehearsal, S.measured, S.prd?.version, S.prd?.story])
    if (key !== drawn) { pages = await outputs.slides(now()); drawn = key }
    if ($('#hoSlide')) showDeck()
  }
  function showDeck() {
    const v = view(), list = $('.hoThumbs')
    v.slide = Math.min(v.slide, pages.length - 1)
    outputs.paint($('#hoSlide'), pages[v.slide])
    $('.hoWait')?.remove()
    list.innerHTML = pages.map((p, i) => `<li class="${i === v.slide ? 'on' : ''} ${v.skip.has(p.name) ? 'skip' : ''}">${cmd('slide:' + i, '<canvas width="384" height="216"></canvas><span></span>', '', i === v.slide ? 'aria-current="true"' : '')}${cmd('skip:' + i, I(v.skip.has(p.name) ? 'EyeOff' : 'Eye', 15), 'hoEye', `title="${v.skip.has(p.name) ? '放回 PPT' : '不放进 PPT'}" aria-pressed="${v.skip.has(p.name)}"`)}</li>`).join('')
    list.querySelectorAll('li').forEach((li, i) => { outputs.paint(li.querySelector('canvas'), pages[i]); li.querySelector('span').textContent = `${i + 1}  ${pages[i].name}` })
  }
  const bar = t => { const i = $('.hoReel i'); if (i) i.style.transform = `scaleX(${t})` }
  async function playFilm() {
    const r = reel
    if (!r || busy) return
    $('.hoPlay').hidden = true
    await r.play(bar)
    if (reel === r && $('.hoPlay')) $('.hoPlay').hidden = false
  }

  // ── Model beside the steps ──
  let stop = () => {}, u = null, viewer = null, timer = 0
  function posed(k, at) {
    const list = steps(k), s = list[at], f = book()[k]
    const shown = k === 'use' ? all : [...new Set(list.slice(0, at + 1).flatMap(x => x.add))], lit = s.on || s.add || []
    const tree = rcLab.assembly, whole = tree.nodes.get(0).members, group = i => tree.nodes.get(tree.owner(i)).part
    return {
      muted: new Set(whole.filter(i => !shown.includes(group(i)) || s.hide?.includes(group(i)))),
      selected: new Set(whole.filter(i => lit.includes(group(i)))),
      camera: { p: s.from, z: 1.24 },
      explode: k === 'build' && s.add?.length && at < 5 ? 14 : 0,
      pack: f.power && (k === 'use' || list.slice(0, at + 1).some(x => x.pack)) ? f.power : null,
      act: s.eye ? { yaw: 0, tilt: 0, eye: rcLab.smile() } : null,
    }
  }
  function dress(k) { Object.assign(u, posed(k, Math.min(view().step[k], steps(k).length - 1))) }
  function mount() {
    const k = view().open
    if (k === 'ppt') { const t = setTimeout(() => layDeck().catch(e => { console.error(e); notify('这台电脑没能排出 PPT，请刷新再试') }), 60); return () => clearTimeout(t) }
    if (k === 'video') {
      const r = outputs.film($('#hoFilm'), now())
      reel = r
      r.frame(r.length - 5200)
      return () => { if (reel === r) reel = null; r.close() }
    }
    const host = $('.hoStage .elViewport')
    if (!host) return () => {}
    u = { ...rcLab.cadInitial(), part: 0, explode: 0, tilt: 0, isolated: null, view: 0, depth: 50, points: [], section: false, noEdges: false }
    dress(k)
    viewer = window.mountEngineeringCad(host, u, () => {}, () => {}, () => book()[k].cad, () => u.pack)
    return () => { cancelAnimationFrame(timer); viewer?.(); viewer = null }
  }
  function smile() {
    const f = book().use, v = proofValues()
    const r = rehearseAlert({ oneByOne: oneByOne(), hold: f.sec * 1000, limit: 99, lamps: 0 }), began = performance.now()
    cancelAnimationFrame(timer)
    const tick = now => {
      if (!viewer) return
      const t = now - began, s = r.samples[Math.min(r.samples.length - 1, Math.floor(t / 10))]
      u.act = { yaw: alertHome[0] - s.pos[0], tilt: alertHome[2] - s.pos[2], eye: s.glow ? v.pixels : null }
      viewer.act?.()
      if (t < r.end + 300) timer = requestAnimationFrame(tick)
      else { u.act = { yaw: 0, tilt: 0, eye: v.pixels }; viewer.act?.() }
    }
    timer = requestAnimationFrame(tick)
  }
  function open(k) { view().open = k; redraw() }
  function command(c) {
    if (!c.startsWith('ho:')) return false
    const [, k, arg] = c.split(':'), v = view()
    if (k === 'open') { if (v.open !== arg) open(arg) }
    if (k === 'step') {
      v.step[v.open] = +arg
      if (!viewer) return true
      cancelAnimationFrame(timer)
      dress(v.open)
      const old = $('.hoSteps'), next = document.createElement('div')
      next.innerHTML = walk(v.open)
      old.replaceWith(next.querySelector('.hoSteps'))
      viewer.refresh()
      $('.hoSteps [aria-current]')?.focus({ preventScroll: true })
      $('.hoSteps .on')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }
    if (k === 'qty') { v.qty = +arg; redraw() }
    if (k === 'export') pack()
    if (k === 'slide') { v.slide = +arg; showDeck(); $('.hoThumbs [aria-current]')?.focus({ preventScroll: true }) }
    if (k === 'skip') { const name = pages[+arg].name; if (!v.skip.delete(name)) v.skip.add(name); showDeck() }
    if (k === 'play') playFilm()
    if (k === 'smile') smile()
    if (k === 'update') { remember(); S.book = { ...S.book, [arg]: facts() }; redraw(); notify('已按现在的设计更新') }
    if (k === 'check') { go('engine'); rcLab.show('check'); if (arg) rcLab.command('lab-pfopen:' + arg) }
    return true
  }

  // ── Chat and export ──
  function answer(q) {
    const left = proofs().filter(p => p.level !== 'measured'), old = written.filter(stale)
    if (/ppt|幻灯|演示文稿|汇报|路演/i.test(q)) return ['按现在的设计排好了，从最初的问题讲到下一步。不想要的页可以关掉，导出后文字还能改。', 'ho:open:ppt', '打开演示 PPT']
    if (/视频|录屏|录像|影片/.test(q)) return ['做了一段任务完成时的演示，动作按固件规则推算，画面上标了仿真。', 'ho:open:video', '打开演示视频']
    if (/装配|组装|怎么装|接线|烧录/.test(q)) return [`分 ${steps('build').length} 步，从前面板装到背夹，最后接线、烧录。顺序按 Fusion 装配关系整理，还没有实装过。`, 'ho:open:build', '打开装配步骤']
    if (/生产|多少钱|\d+ *台|采购|打样|下单|用料/.test(q)) return ['先做 1 台样机。电路板和外壳的生产文件还没有导出，几项用料也没报价，这时候下 50 台风险太大。', 'ho:open:make', '打开生产资料']
    if (/使用|怎么用|说明书/.test(q)) return ['夹好、接线、打开桌面端，然后看懂它的眼睛就行。', 'ho:open:use', '打开使用说明']
    return [`还缺三类东西。电路板和外壳的生产文件要从原软件导出。${left.length} 项结论还没实测，包括${left.slice(0, 2).map(p => p.name).join('、')}。${old.length ? `${old.map(k => folders[k].name).join('、')}要按新设计更新。` : '几项用料没有报价。'}`, 'ho:check', '看哪些还没测']
  }
  function bundle() {
    const head = `${S.title} v${S.rev}`, text = (k, list) => `# ${head} · ${folders[k].name}\n\n` + (stale(k) ? `> 设计改过，这一份还没更新：${changes(k)}\n\n` : '') +
      list.map((s, i) => `## ${i + 1}. ${s.t}\n\n${s.d}\n${s.table ? '\n' + s.table.map(r => '- ' + r.join('，')).join('\n') + '\n' : ''}${s.code ? '\n```\n' + s.code.join('\n') + '\n```\n' : ''}${s.check ? '\n核对：' + s.check + '\n' : ''}`).join('\n')
    const cell = x => '"' + String(x).replace(/"/g, '""') + '"'
    const files = [
      ['使用说明.md', text('use', steps('use'))],
      ['装配步骤.md', text('build', steps('build')) + '\n顺序按 Fusion v20 装配关系整理，未经实装。\n'],
      ['用料清单.csv', '\ufeff' + [['用料', '单台用量', '来源', '单台参考价（元）'], ...bom(book().make).map(([a, b, c, d]) => [a, b, d === '做' ? '自己做' : '外购', c ?? '待询价'])].map(r => r.map(cell).join(',')).join('\r\n')],
      ['验证记录.md', `# ${head} · 验证记录\n\n` + proofs().map(p => `- ${p.name}：${p.value}（${proofLevels[p.level]}）${p.note ? '，' + p.note : ''}\n  依据：${p.basis}`).join('\n') + '\n'],
      ...Object.entries(rcEngineeringData.firmware).map(([name, body]) => ['firmware/RoboCam/' + name, body]),
    ]
    return archive(files)
  }
  // Model views for the printed steps, the same ones the page shows.
  function printed(k) {
    return steps(k).map((_, i) => posed(k, i))
  }
  let busy = false
  async function pack() {
    if (busy) return
    const k = view().open, name = `${S.title.replace(/[^\w\-\u3400-\u9fff]/g, '_')}-v${S.rev}-${folders[k].name.replace(' ', '')}`, project = pid
    const label = s => { const b = $('[data-c="ho:export"] span'); if (b && pid === project && view().open === k) b.textContent = s }
    busy = true
    $('[data-c="ho:export"]').disabled = true
    label('正在生成')
    try {
      let blob, ext = { ppt: 'pptx', build: 'pdf', use: 'pdf', make: 'zip' }[k]
      if (k === 'ppt') {
        await layDeck()
        const list = pages.filter(p => !view().skip.has(p.name))
        if (!list.length) { notify('至少留一页'); return }
        list.forEach(p => outputs.paint(outputs.sheet(1280, 720), p))
        blob = await outputs.pptx(list)
      } else if (k === 'video') {
        reel.pause()
        $('.hoPlay').hidden = true
        const made = await reel.record(t => { bar(t); label(`录制 ${Math.round(t * 100)}%`) })
        blob = made.blob; ext = made.ext
      } else if (k === 'make') blob = bundle()
      else blob = await outputs.pdf(await outputs.manual(folders[k].name, steps(k), book()[k], stale(k) ? `设计改过，这一份还没更新：${changes(k)}` : '', printed(k)))
      if (pid !== project) return
      try { await outputs.save(`${name}.${ext}`, blob) } catch { notify('没有保存，可以再试一次'); return }
      notify(`已导出${folders[k].name}`)
    } catch (e) {
      console.error(e)
      notify(e.message === 'recorder' ? '这个浏览器不能录视频，请换 Chrome 或 Edge' : '没有导出成功，请再试一次')
    } finally {
      busy = false
      const b = $('[data-c="ho:export"]')
      if (b) b.disabled = false
      label(action[k])
      if ($('.hoPlay')) $('.hoPlay').hidden = false
    }
  }
  return { page, mount, open, command, answer, pack }
})()
