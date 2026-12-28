// Turns the finished design into files people outside the project can open: a slide deck,
// a video and printed instructions. A page is a list of text, boxes and pictures, drawn
// once to a canvas for the preview and the PDF, and written as native objects into PPTX.
const outputs = (() => {
  const paper = '#f4f4f1', ink = '#17191d', low = '#5d636e', rule = '#d9dbd8'
  const text = (x, y, w, s, size, more = {}) => ({ t: 'text', x, y, w, s: String(s), size, color: ink, ...more })
  const box = (x, y, w, h, fill, r = 0) => ({ t: 'box', x, y, w, h, fill, r })
  const pic = (x, y, w, h, img) => ({ t: 'pic', x, y, w, h, img })
  const line = (x, y, w) => box(x, y, w, 1.5, rule)
  const heading = s => text(72, 56, 1136, s, 40, { bold: true, title: true })
  const family = () => getComputedStyle(document.body).fontFamily

  // ── Pictures of the model, taken off screen ──
  async function studio(w, h, edits, power, work) {
    await loadModel()
    const wrap = document.createElement('div')
    wrap.className = 'hoStage'
    wrap.setAttribute('aria-hidden', 'true')
    wrap.style.cssText = `position:fixed;left:-9999px;top:0;width:${w}px;height:${h}px;visibility:hidden`
    wrap.innerHTML = '<div class="elViewport"><svg class="elInk"><path/></svg><div class="elMark" hidden></div><svg class="cadFloor"></svg></div><svg class="cadMeasure"></svg>'
    document.body.append(wrap)
    const u = { ...rcLab.cadInitial(), part: 0, explode: 0, tilt: 0, isolated: null, view: 0, depth: 50, points: [], section: false, noEdges: false, lampHue: () => genTones[genTone(S)].hex }
    const viewer = window.mountEngineeringCad(wrap.firstChild, u, () => {}, () => {}, () => edits, () => u.pack === undefined ? power : u.pack)
    const shot = wrap.querySelector('canvas')
    // The drawing buffer is only valid until the browser paints, so copy it at once.
    const snap = (set = {}, still = false) => {
      Object.assign(u, set)
      if (still) viewer.act?.()
      else viewer.refresh()
      const c = document.createElement('canvas')
      c.width = shot?.width || w; c.height = shot?.height || h
      if (shot) c.getContext('2d').drawImage(shot, 0, 0)
      return c
    }
    try { return await work(snap, { shot, act: () => viewer.act?.(), u }) } finally { viewer(); wrap.remove() }
  }
  const lookAt = { front: [.42, .22, 1], face: [.3, .12, 1], open: [-.75, .42, -1], back: [.8, .35, -1] }
  function stories() {
    const host = document.createElement('div'), frames = []
    let scene
    try {
      scene = window.storyScene(host, (S.prd || prd.create()).style)
      const plan = S.prd?.story || boardShots.map(() => ({}))
      boardShots.forEach((_, i) => {
        const c = document.createElement('canvas')
        c.width = 896; c.height = 484
        scene.still(i, plan, c)
        frames.push(c)
      })
    } catch { /* No WebGL. The deck keeps its words. */ } finally { scene?.close() }
    return frames
  }

  // ── The deck ──
  const flat = s => String(s || '').replace(/\s*\n\s*/g, inEnglish ? ' ' : '')
  const noteText = (id, fallback) => flat(by(id)?.text || fallback)
  async function slides(facts) {
    const frames = stories()
    const shots = await studio(900, 720, facts.cad, facts.power, async snap => ({
      hero: snap({ camera: { p: lookAt.front, z: 1.02 }, act: { yaw: 0, tilt: 0, eye: rcLab.smile() } }),
      open: snap({ camera: { p: lookAt.open, z: 1.12 }, explode: 26, act: null }),
    }))
    const list = proofs(), trail = (S.trail || []).slice(-4), cost = facts.cost
    const pages = []
    const add = (name, els, fill = paper) => pages.push({ name, fill, els })
    add('封面', [pic(500, 0, 780, 624, shots.hero), text(72, 236, 560, S.title, 92, { bold: true, title: true }), text(76, 366, 460, '任务做完了，它朝你笑一下', 28),
      text(76, 632, 500, `v${S.rev}  ·  ${new Date().toLocaleDateString(inEnglish ? 'en-US' : 'zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })}`, 17, { color: low })])
    add('问题', [heading('写东西时，总要切过去看它做完没有'),
      ...(frames[1] ? [pic(72, 150, 540, 292, frames[1])] : []),
      ...[['我在写作', noteText('idea-first', '让 Codex 在后台整理设计参考。'), '#ffe182'], ['等它的时候', noteText('idea-switch', '总忍不住切回去看，刚才写到哪儿了？'), '#ffb8a8'],
        ['专心写作时', noteText('idea-miss', '等我想起来再看，任务早就完成了。'), '#aed7ff']].flatMap(([a, b, c], i) => [box(660, 150 + i * 158, 548, 138, c, 8), text(686, 170 + i * 158, 496, a, 17, { color: '#3a3d44' }), text(686, 202 + i * 158, 496, b, 24, { bold: true })]),
      text(72, 474, 540, noteText('idea-focus', '想及时知道结果，也想留在当前窗口。'), 26, { bold: true })])
    add('怎么提醒', [heading('它用眼神提醒，任务名留在电脑上'),
      ...[1, 2, 3, 4].flatMap((k, i) => [...(frames[k] ? [pic(72 + i * 290, 184, 266, 144, frames[k])] : []), text(72 + i * 290, 352, 266, boardShots[k][0], 23, { bold: true }),
        text(72 + i * 290, 392, 256, flat(S.prd?.story?.[k]?.caption || boardShots[k][1]), 17, { color: low })]),
      line(72, 580, 1136), text(72, 604, 1136, `微笑持续 ${facts.sec} 秒。开会时不做动作，设备掉线时只更新电脑上的状态。`, 20)])
    const parts = [['镜头和双眼', '摄像头开在面板上方，下面是两只点阵眼睛'], ['三颗舵机', '左右转头、点头和底座转动'], ['主控板', 'XIAO ESP32‑S3，装在背夹里'],
      ['显示器夹座', '扣住屏幕上沿，不占桌面'], ...(facts.power ? [['电池', `${powerPlans[facts.power].mAh} mAh，放在${powerPlans[facts.power].name}`]] : [])]
    add('产品结构', [pic(40, 104, 720, 576, shots.open), heading('拆开看，它由这几部分组成'),
      ...parts.flatMap(([a, b], i) => { const y = 168 + i * (facts.power ? 98 : 118); return [...(i ? [line(790, y - 18, 418)] : []), text(790, y, 418, a, 25, { bold: true }), text(790, y + 37, 418, b, 18, { color: low })] })])
    if (trail.length) add('改动', [heading('这一版按这些话改过'),
      ...trail.flatMap((t, i) => { const y = 166 + i * 128; return [...(i ? [line(72, y - 22, 1136)] : []), text(72, y, 440, '「' + flat(t.from.text).slice(0, atMost(44)) + '」', 22, { bold: true }), text(560, y, 648, (t.fix ? '纠正：' : '') + t.what, 20, { color: low })] })])
    const two = list.length > 6
    add('验证', [heading('哪些算过，哪些还没测'),
      ...list.slice(0, 12).flatMap((p, i) => { const x = two && i % 2 ? 664 : 72, w = two ? 544 : 1136, y = 152 + (two ? Math.floor(i / 2) : i) * 80
        return [line(x, y, w), text(x, y + 14, w - 130, p.name, 17, { color: low }), text(x, y + 38, w - 130, p.value, 23, { bold: true, ...(p.bad && { color: '#c2331f' }) }), text(x + w - 120, y + 27, 120, proofLevels[p.level], 17, { align: 'r', color: low })] }),
      text(72, 662, 1136, '估算是用公式算的，仿真按固件规则或模型尺寸推演，实测是在实物上量的。', 15, { color: low })])
    add('成本', [heading('做一台，已知物料要这么多'), text(72, 150, 470, '¥' + cost.known.toFixed(2), 82, { bold: true }), text(76, 270, 440, `还有 ${cost.open} 项没有报价，成品成本会更高。`, 20, { color: low }),
      ...cost.rows.slice(0, 12).flatMap(([name, note, price], i) => { const y = 150 + i * 42; return [...(i ? [line(600, y - 7, 608)] : []), text(600, y, 340, name, 18, { bold: true }), text(900, y + 1, 180, note.split('，')[0], 16, { color: low }), text(1068, y, 140, price == null ? '待询价' : '¥' + price.toFixed(2), 18, { align: 'r', ...(price == null && { color: low }) })] })])
    const todo = [...list.filter(p => p.bad).map(p => `先解决「${p.name}」：${p.value}`), ...list.filter(p => !p.bad && p.level !== 'measured').slice(0, 3).map(p => `做出样机后实测：${p.name}`), '从嘉立创 EDA 导出电路板文件，从 Fusion 导出外壳打印文件']
    add('下一步', [heading('接下来先做一台样机'), ...todo.slice(0, 6).flatMap((s, i) => [text(72, 164 + i * 78, 50, i + 1, 26, { color: low }), text(130, 164 + i * 78, 1050, s, 25, { bold: i < 1 })])])
    return pages
  }

  // ── Drawing a page ──
  function wrap(ctx, s, w) {
    const rows = []
    for (const para of s.split('\n')) {
      let row = ''
      for (const part of para.match(inEnglish ? /\s|[^\s]+/gu : /[A-Za-z0-9_.‑\-¥%]+|./gu) || ['']) {
        if (row && ctx.measureText(row + part).width > w && !/[，。、；：！？」）]/.test(part)) { rows.push(row); row = part.trimStart() } else row += part
      }
      rows.push(row)
    }
    return rows
  }
  function paint(canvas, page, w = 1280, h = 720) {
    const ctx = canvas.getContext('2d'), k = canvas.width / w
    ctx.setTransform(k, 0, 0, k, 0, 0)
    ctx.fillStyle = page.fill
    ctx.fillRect(0, 0, w, h)
    for (const e of page.els) {
      if (e.t === 'pic') ctx.drawImage(e.img, e.x, e.y, e.w, e.h)
      if (e.t === 'box') { ctx.fillStyle = e.fill; ctx.beginPath(); ctx.roundRect(e.x, e.y, e.w, e.h, e.r); ctx.fill() }
      if (e.t !== 'text') continue
      ctx.font = `${e.bold ? 650 : 400} ${e.size}px ${e.mono ? 'Consolas, Menlo, monospace' : family()}`
      ctx.fillStyle = e.color
      ctx.textBaseline = 'alphabetic'
      ctx.textAlign = e.align === 'r' ? 'right' : e.align === 'c' ? 'center' : 'left'
      const x = e.align === 'r' ? e.x + e.w : e.align === 'c' ? e.x + e.w / 2 : e.x
      e.lines = wrap(ctx, e.s, e.w)
      e.lines.forEach((row, i) => ctx.fillText(row, x, e.y + e.size * (1.03 + i * 1.36)))
    }
    return canvas
  }
  const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
  const bytes = (canvas, type, q) => new Promise((ok, no) => canvas.toBlob(async b => b ? ok(new Uint8Array(await b.arrayBuffer())) : no(new Error('image')), type, q))

  // ── PPTX ──
  async function pptx(pages) {
    const xml = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), emu = n => Math.round(n * 9525)
    const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', ns = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"'
    const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/'
    const rels = list => head + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${list.map(([type, target], i) => `<Relationship Id="rId${i + 1}" Type="${rel}${type}" Target="${target}"/>`).join('')}</Relationships>`
    const group = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>'
    const frame = e => `<a:xfrm><a:off x="${emu(e.x)}" y="${emu(e.y)}"/><a:ext cx="${emu(e.w)}" cy="${emu(e.h)}"/></a:xfrm>`
    const fill = c => `<a:solidFill><a:srgbClr val="${c.slice(1).toUpperCase()}"/></a:solidFill>`
    const files = [], media = new Map(), out = pages.map(page => {
      const links = [['slideLayout', '../slideLayouts/slideLayout1.xml']]
      const shapes = page.els.map((e, i) => {
        const id = i + 2
        if (e.t === 'pic') {
          if (!media.has(e.img)) media.set(e.img, media.size + 1)
          links.push(['image', `../media/image${media.get(e.img)}.png`])
          return `<p:pic><p:nvPicPr><p:cNvPr id="${id}" name="图片 ${id}" descr="${xml(page.name)}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId${links.length}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>${frame(e)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`
        }
        if (e.t === 'box') return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="形状 ${id}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr>${frame(e)}<a:prstGeom prst="${e.r ? 'roundRect' : 'rect'}"><a:avLst>${e.r ? `<a:gd name="adj" fmla="val ${Math.round(e.r / Math.min(e.w, e.h) * 100000)}"/>` : ''}</a:avLst></a:prstGeom>${fill(e.fill)}<a:ln><a:noFill/></a:ln></p:spPr></p:sp>`
        const run = `<a:rPr lang="${inEnglish ? 'en-US' : 'zh-CN'}" altLang="en-US" sz="${Math.round(e.size * 75)}" b="${e.bold ? 1 : 0}" dirty="0">${fill(e.color)}<a:latin typeface="${inEnglish ? 'Segoe UI' : 'Microsoft YaHei'}"/><a:ea typeface="Microsoft YaHei"/></a:rPr>`
        const h = (e.lines?.length || 1) * e.size * 1.36 + 4
        return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${e.title ? '标题' : '文字'} ${id}"/><p:cNvSpPr${e.title ? '><a:spLocks noGrp="1"/></p:cNvSpPr>' : ' txBox="1"/>'}<p:nvPr>${e.title ? '<p:ph type="title"/>' : ''}</p:nvPr></p:nvSpPr><p:spPr>${frame({ ...e, h })}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody><a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="t"><a:noAutofit/></a:bodyPr><a:lstStyle/>${e.s.split('\n').map(s => `<a:p><a:pPr algn="${e.align === 'r' ? 'r' : e.align === 'c' ? 'ctr' : 'l'}"/><a:r>${run}<a:t>${xml(s)}</a:t></a:r></a:p>`).join('')}</p:txBody></p:sp>`
      }).join('')
      return { links, body: head + `<p:sld ${ns}><p:cSld name="${xml(page.name)}"><p:bg><p:bgPr>${fill(page.fill)}<a:effectLst/></p:bgPr></p:bg><p:spTree>${group}${shapes}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>` }
    })
    const type = (name, kind) => `<Override PartName="/ppt/${name}.xml" ContentType="application/vnd.openxmlformats-officedocument.${kind}+xml"/>`
    files.push(['[Content_Types].xml', head + `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>${type('presentation', 'presentationml.presentation.main')}${type('slideMasters/slideMaster1', 'presentationml.slideMaster')}${type('slideLayouts/slideLayout1', 'presentationml.slideLayout')}${type('theme/theme1', 'theme')}${out.map((_, i) => type('slides/slide' + (i + 1), 'presentationml.slide')).join('')}</Types>`],
      ['_rels/.rels', rels([['officeDocument', 'ppt/presentation.xml']])],
      ['ppt/_rels/presentation.xml.rels', rels([['slideMaster', 'slideMasters/slideMaster1.xml'], ['theme', 'theme/theme1.xml'], ...out.map((_, i) => ['slide', `slides/slide${i + 1}.xml`])])],
      ['ppt/presentation.xml', head + `<p:presentation ${ns}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${out.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 3}"/>`).join('')}</p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`])
    const title = `<p:sp><p:nvSpPr><p:cNvPr id="2" name="标题"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr><p:spPr>${frame({ x: 72, y: 56, w: 1136, h: 60 })}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="zh-CN"/><a:t>标题</a:t></a:r></a:p></p:txBody></p:sp>`
    files.push(['ppt/slideMasters/_rels/slideMaster1.xml.rels', rels([['slideLayout', '../slideLayouts/slideLayout1.xml'], ['theme', '../theme/theme1.xml']])],
      ['ppt/slideMasters/slideMaster1.xml', head + `<p:sldMaster ${ns}><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree>${group}${title}</p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle><a:lvl1pPr algn="l"><a:defRPr sz="3000" b="1"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mj-lt"/><a:ea typeface="+mj-ea"/></a:defRPr></a:lvl1pPr></p:titleStyle><p:bodyStyle/><p:otherStyle/></p:txStyles></p:sldMaster>`],
      ['ppt/slideLayouts/_rels/slideLayout1.xml.rels', rels([['slideMaster', '../slideMasters/slideMaster1.xml']])],
      ['ppt/slideLayouts/slideLayout1.xml', head + `<p:sldLayout ${ns} type="titleOnly" preserve="1"><p:cSld name="仅标题"><p:spTree>${group}${title}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`],
      ['ppt/theme/theme1.xml', head + `<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Stack Anyway"><a:themeElements><a:clrScheme name="Stack Anyway">${[['dk1', '17191D'], ['lt1', 'FFFFFF'], ['dk2', '5D636E'], ['lt2', 'F4F4F1'], ['accent1', 'FF7949'], ['accent2', '40D586'], ['accent3', '71B5FF'], ['accent4', 'A99BFF'], ['accent5', 'FFB8A8'], ['accent6', 'FFE182'], ['hlink', '2D6CDF'], ['folHlink', '7A5AC8']].map(([k, v]) => `<a:${k}><a:srgbClr val="${v}"/></a:${k}>`).join('')}</a:clrScheme><a:fontScheme name="Stack Anyway">${['major', 'minor'].map(k => `<a:${k}Font><a:latin typeface="Microsoft YaHei"/><a:ea typeface="Microsoft YaHei"/><a:cs typeface=""/></a:${k}Font>`).join('')}</a:fontScheme><a:fmtScheme name="Office"><a:fillStyleLst>${'<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${'<a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>'.repeat(3)}</a:lnStyleLst><a:effectStyleLst>${'<a:effectStyle><a:effectLst/></a:effectStyle>'.repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${'<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`])
    out.forEach((s, i) => files.push([`ppt/slides/slide${i + 1}.xml`, s.body], [`ppt/slides/_rels/slide${i + 1}.xml.rels`, rels(s.links)]))
    for (const [img, n] of media) files.push([`ppt/media/image${n}.png`, await bytes(img, 'image/png')])
    return new Blob([archive(files)], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' })
  }

  // ── Printed instructions, two steps to an A4 page ──
  async function manual(name, list, facts, stale, views) {
    const images = await studio(620, 500, facts.cad, facts.power, async snap => views.map(v => snap(v)))
    const pages = []
    for (let i = 0; i < list.length; i += 2) {
      const els = i ? [] : [text(56, 48, 680, S.title, 40, { bold: true }), text(56, 104, 680, `${name}  ·  v${S.rev}  ·  ${list.length} 步`, 17, { color: low })]
      if (!i && stale) els.push(text(56, 130, 680, stale, 13, { color: '#c2331f' }))
      list.slice(i, i + 2).forEach((s, j) => {
        const y = 164 + j * 462
        els.push(line(56, y, 682), pic(56, y + 22, 372, 300, images[i + j]), text(452, y + 26, 60, i + j + 1, 44, { bold: true }), text(452, y + 92, 286, s.t, 24, { bold: true }), text(452, y + 164, 286, s.d, 15, { color: low }))
        let below = y + 336
        if (s.table) for (const row of s.table) { els.push(text(56, below, 60, row[0], 13, { bold: true }), text(112, below, 130, row[1], 13), text(232, below, 506, row.slice(2).join('，'), 13, { color: low })); below += 23 }
        if (s.code) { els.push(box(56, below, 682, 24 + s.code.length * 20, '#17191d', 6), text(72, below + 11, 650, s.code.join('\n'), 14, { mono: true, color: '#e8edf2' })); below += 34 + s.code.length * 20 }
        if (s.check) els.push(text(452, y + 292, 286, '核对：' + s.check, 14, { bold: true }))
      })
      els.push(text(56, 1094, 540, name === '装配说明' ? '顺序按 Fusion v20 的装配关系整理，还没有实装过。' : '', 12, { color: low }), text(638, 1094, 100, `${i / 2 + 1} / ${Math.ceil(list.length / 2)}`, 12, { align: 'r', color: low }))
      pages.push({ name, fill: '#ffffff', els })
    }
    return pages
  }
  async function pdf(pages) {
    const enc = new TextEncoder(), chunks = [], at = []
    let size = 0
    const put = d => { const b = typeof d === 'string' ? enc.encode(d) : d; chunks.push(b); size += b.length }
    const object = (n, d, stream) => { at[n] = size; put(`${n} 0 obj\n${d}\n`); if (stream) { put('stream\n'); put(stream); put('\nendstream\n') } put('endobj\n') }
    put('%PDF-1.4\n')
    object(1, '<< /Type /Catalog /Pages 2 0 R >>')
    object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`)
    for (const [i, page] of pages.entries()) {
      const c = paint(sheet(1588, 2246), page, 794, 1123), jpg = await bytes(c, 'image/jpeg', .9), n = 3 + i * 3
      object(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /P ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`)
      const draw = enc.encode('q 595.28 0 0 841.89 0 0 cm /P Do Q')
      object(n + 1, `<< /Length ${draw.length} >>`, draw)
      object(n + 2, `<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>`, jpg)
    }
    const start = size, total = 3 + pages.length * 3
    put(`xref\n0 ${total}\n0000000000 65535 f \n${at.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`)
    return new Blob(chunks, { type: 'application/pdf' })
  }

  // ── The video: the same rehearsal the workbench runs, filmed with captions ──
  const cut = { title: 2600, work: 3400, end: 3200 }
  function film(canvas, facts) {
    const run = rehearseAlert({ oneByOne: oneByOne(), hold: facts.sec * 1000, limit: 99, lamps: 0 }), pixels = proofValues().pixels
    const length = cut.title + cut.work + run.end + 500 + cut.end
    let ready = null, close, at = 0, raf = 0
    const opened = new Promise(ok => { ready = ok })
    const life = studio(900, 640, facts.cad, facts.power, (snap, cam) => new Promise(done => {
      close = done
      snap({ camera: { p: lookAt.face, z: .92 }, act: { yaw: 0, tilt: 0, eye: null } })
      ready(cam)
    }))
    const ease = x => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3
    async function frame(t) {
      at = t
      const cam = await opened, a = cut.title, b = a + cut.work, c = b + run.end + 500, last = t >= c
      const s = t < b ? null : run.samples[Math.min(run.samples.length - 1, Math.floor((t - b) / 10))]
      cam.u.act = { yaw: s ? alertHome[0] - s.pos[0] : 0, tilt: s ? alertHome[2] - s.pos[2] : 0, eye: t < a || last || s?.glow ? pixels : null }
      cam.act()
      const els = []
      if (t < a || last) {
        const k = ease((t < a ? t : t - c) / 700)
        els.push(pic(470 + 40 * (1 - k), 40, 900, 640, cam.shot), text(80, 262, 560, S.title, 88, { bold: true }), text(84, 386, 430, t < a ? '任务做完了，它朝你笑一下' : facts.power ? '不连电脑，也能收到提醒' : '不抢窗口，也不会错过结果', 28))
      } else {
        const done = t >= b, k = ease((t - a) / 600)
        els.push(pic(190, 78, 900, 640, cam.shot), box(420, 26 - 60 * (1 - k), 440, 58, '#17191d', 14), box(444, 48 - 60 * (1 - k), 14, 14, done ? '#40d586' : '#71b5ff', 7),
          text(474, 41 - 60 * (1 - k), 250, '整理设计参考', 19, { bold: true, color: '#ffffff' }), text(720, 42 - 60 * (1 - k), 118, done ? '已完成' : '运行中', 18, { align: 'r', color: '#ffffff' }),
          text(80, 642, 700, done ? s.glow ? `微笑 ${facts.sec} 秒，任务名留在电脑上` : t - b < run.dark ? '任务完成，它转头看向你' : '回到原位，等下一项任务' : '你在写东西，任务在后台跑', 27, { bold: true }))
      }
      els.push(text(900, 676, 336, '仿真画面，动作按固件 0.1.0 推算', 14, { align: 'r', color: low }))
      paint(canvas, { fill: paper, els })
    }
    const play = (tick, from = 0) => new Promise(done => {
      const began = performance.now() - from
      const go = async now => {
        const t = Math.max(0, now - began)
        await frame(Math.min(t, length - 1))
        tick?.(t / length)
        if (t < length) raf = requestAnimationFrame(go)
        else done()
      }
      raf = requestAnimationFrame(go)
    })
    async function record(tick) {
      const kind = ['video/mp4;codecs=avc1.42E01F', 'video/webm;codecs=vp9', 'video/webm'].find(k => window.MediaRecorder?.isTypeSupported(k))
      if (!kind || !canvas.captureStream) throw new Error('recorder')
      await frame(0)
      const stream = canvas.captureStream(30), rec = new MediaRecorder(stream, { mimeType: kind, videoBitsPerSecond: 8e6 }), parts = []
      rec.ondataavailable = e => e.data.size && parts.push(e.data)
      const over = new Promise(ok => { rec.onstop = ok })
      rec.start(500)
      await play(tick)
      rec.stop()
      await over
      stream.getTracks().forEach(t => t.stop())
      return { blob: new Blob(parts, { type: kind.split(';')[0] }), ext: kind.includes('mp4') ? 'mp4' : 'webm' }
    }
    return { frame, play, record, length, pause: () => cancelAnimationFrame(raf), get at() { return at }, async close() { cancelAnimationFrame(raf); await opened; close(); await life } }
  }

  async function save(filename, blob) {
    const host = window.claude?.use && await window.claude.use('downloads').catch(() => null)
    if (host) { await host.save({ filename, data: blob }); return }
    const a = document.createElement('a')
    a.download = filename
    a.href = URL.createObjectURL(blob)
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 10000)
  }
  return { slides, paint, sheet, pptx, manual, pdf, film, save }
})()
