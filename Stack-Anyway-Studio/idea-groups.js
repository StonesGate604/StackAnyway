// Topic counts describe what the assistant will use, independently of the number of canvas primitives.
const ideaGroups = (() => {
  const topics = {
    sheets: '设计稿与流程',
    problem: '问题与目标',
    cases: '使用场景',
    requirements: '核心需求',
    journey: '用户旅程研究',
    directions: '提醒方式',
    look: '外观与表情参考',
    desktop: '桌面端方案',
    flow: '交互规则',
    risks: '边界情况',
    brief: '构思交接单',
    extra: '补充想法',
    media: '参考素材',
    models: '三维模型',
  }
  const topicIds = {
    problem: 'origin switching miss',
    cases: 'awayCase permission resume',
    requirements: 'quiet done a',
    directions: 'choice notify strip friend',
    look: 'scene readEyes cover F01 F10',
    desktop: 'lightHub face desktop toApp F19 F20',
    flow: 'trial receipt F23 event queue interval',
    risks: 'offline meeting',
    brief: 'summary meaning backlog openQ v1',
  }
  const ids = new Map(
    Object.entries(topicIds).flatMap(([topic, keys]) => keys.split(' ').map((k) => [k, topic])),
  )
  function key(n) {
    if (n.journey) return 'journey'
    if (n.ideaTopic && Object.hasOwn(topics, n.ideaTopic)) return n.ideaTopic
    if (n.sheetGroup) return 'sheets'
    if (n.guide) {
      if (ids.has(n.id)) return ids.get(n.id)
      if (/^V\d+$/.test(n.id)) return 'look'
      if (/^F1[2-7]$/.test(n.id)) return 'desktop'
      if (/^F2[5-8]$/.test(n.id)) return 'risks'
    }
    return n.type === 'picture' ? 'media' : n.type === 'model' ? 'models' : 'extra'
  }
  const material = (n) => n.sheetGroup !== 'atlas' && !n.heading && !(n.journey && n.type === 'textnode')
  function list(nodes) {
    const groups = new Map()
    for (const n of nodes) {
      if (!material(n)) continue
      const id = key(n)
      if (!groups.has(id)) groups.set(id, { id, name: topics[id], items: [] })
      groups.get(id).items.push(n)
    }
    return [...groups.values()]
  }
  const count = (nodes) => list(nodes).length + ' 组'
  function toggle(nodes) {
    const off = nodes.some(included)
    const restore = nodes.some((n) => n.pausedByGroup)
    for (const n of nodes) {
      if (off) {
        if (included(n)) {
          n.pausedByGroup = true
          n.omit = true
        }
      } else if (!restore || n.pausedByGroup) {
        delete n.pausedByGroup
        n.omit = false
      }
    }
  }
  function render(nodes, row, picker = false) {
    const open = new Set(
      [
        ...document.querySelectorAll(
          picker ? '#modal details[data-topic][open]' : '#ideaPopup details[data-topic][open]',
        ),
      ].map((d) => d.dataset.topic),
    )
    const order = Object.keys(topics)
    return list(nodes)
      .sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
      .map(({ id, name, items }) => {
        const num = items.filter(included).length
        const check = picker
          ? ''
          : '<button class="ctxCheck" data-do="toggleGroup:' +
            id +
            '" aria-pressed="' +
            (num === items.length ? 'true' : num ? 'mixed' : 'false') +
            '" aria-label="' +
            (num ? '移出' : '纳入') +
            name +
            '">' +
            (num ? I(num === items.length ? 'Check' : 'Minus', 12) : '') +
            '</button>'
        const ask =
          !picker && num
            ? '<button type="button" class="topicAsk" data-do="onlyGroup:' +
              id +
              '">只引用这组 ' +
              I('ArrowRight', 13) +
              '</button>'
            : ''
        const details =
          '<details data-topic="' +
          id +
          '" ' +
          (open.has(id) ? 'open' : '') +
          '><summary>' +
          I('ChevronRight', 14) +
          '<b>' +
          name +
          '</b><small>' +
          (picker ? items.length + ' 项' : num + ' / ' + items.length) +
          '</small></summary>' +
          ask +
          items.map(row).join('') +
          '</details>'
        return '<div class="topicBlock ' + (picker ? 'topicPicker' : '') + '">' + check + details + '</div>'
      })
      .join('')
  }
  function overview(nodes, scope) {
    const groups = list(nodes)
    return [
      scope + ' · ' + groups.length + ' 组参考',
      ...groups.map(({ name, items }) => {
        const snippets = [
          ...new Set(
            items
              .map((n) => (n.intentNote || n.text || n.title || titleType(n)).trim().replace(/\s+/g, ' '))
              .filter(Boolean),
          ),
        ]
        return (
          name +
          '（' +
          items.length +
          ' 项）\n' +
          snippets
            .slice(0, 2)
            .map((s) => '· ' + (s.length > atMost(72) ? s.slice(0, atMost(72) - 1) + '…' : s))
            .join('\n')
        )
      }),
    ].join('\n\n')
  }
  function supplement(text, anchor, color) {
    const n = {
      id: 'note' + uid++,
      type: 'sticky',
      guide: true,
      simple: true,
      title: '补充想法',
      text,
      w: 284,
      weight: 2,
      color,
      x: anchor ? anchor.x + anchor.w + 130 : 0,
      y: anchor ? anchor.y : -300,
    }
    const boxes = S.nodes.map((o) => (el(o.id) ? bounds([o]) : { ...o, h: 180 }))
    const h = 130 + Math.ceil(text.length / 10) * 36
    for (let i = 0; i <= boxes.length; i++) {
      const hit = boxes.find(
        (b) => b.x < n.x + n.w + 55 && b.x + b.w + 55 > n.x && b.y < n.y + h + 65 && b.y + b.h + 65 > n.y,
      )
      if (!hit) break
      n.y = hit.y + hit.h + 80
    }
    return n
  }
  // Offline conversation: keep the user's words intact and classify only explicit cues.
  function record(q, anchor, tones) {
    const chunks = q
      .split(/(?<=[。！？；])\s*|\n+/)
      .map((s) => s.trim())
      .filter(Boolean)
    const parts = chunks.length > 1 && chunks.length <= 4 && chunks.every((s) => s.length >= 6) ? chunks : [q]
    const added = []
    for (const text of parts) {
      const [topic, title, color] = /不要|希望|需要|必须|想要|不能|可以考虑/.test(text)
        ? ['requirements', '设计要求', 2]
        : /困扰|问题|不方便|错过|总是|麻烦|没发现/.test(text)
          ? ['problem', '遇到的问题', 3]
          : /场景|的时候|工位|开会|写作|在家/.test(text)
            ? ['cases', '使用场景', 1]
            : ['extra', S.nodes.length ? '补充想法' : '最初的想法', 0]
      const n = supplement(text, anchor, tones[color])
      Object.assign(n, { title, ideaTopic: topic })

      if (S.guideStep != null && !anchor) n.y = -820
      S.nodes.push(n)
      added.push(n)
      if (anchor) S.links.push([anchor.id, n.id, null, null, '补充', ''])
      anchor = n
    }
    return added
  }
  function arrange() {
    const notes = S.nodes.filter((n) => n.ideaTopic && el(n.id) && (!sel.length || sel.includes(n.id)))
    if (notes.length < 2) return []
    const rest = S.nodes.filter((n) => !notes.includes(n) && el(n.id))
    const y0 = rest.length
      ? Math.min(...rest.map((n) => n.y)) - 300 - Math.max(...notes.map((n) => bounds([n]).h))
      : 0
    const columns = list(notes)
    let x = 0
    for (const { items } of columns) {
      let y = y0 - items.reduce((sum, n) => sum + bounds([n]).h + 112, 0)
      for (const n of items) {
        n.x = x
        n.y = y
        y += bounds([n]).h + 112
      }
      x += Math.max(...items.map((n) => n.w)) + 170
    }
    return notes.map((n) => n.id)
  }
  const positions = () => new Map(S.nodes.map((n) => [n.id, [n.x, n.y]]))
  function reveal(old, t) {
    if (reducedMotion.matches) return
    const times = new Map(),
      moving = new Set()
    let seq = 0,
      shift = 0
    const ease = 'cubic-bezier(.2,.75,.25,1)'
    const fade = (el, delay, duration = 240) =>
      el?.animate([{ opacity: 0 }, { opacity: 1 }], { delay, duration, fill: 'backwards' })
    for (const n of S.nodes) {
      const e = el(n.id),
        prior = old.get(n.id)
      if ((!n.guide && t!=='dialogue') || !e) continue
      const flag = document.querySelector('#flags [data-flag="' + n.id + '"]')
      if (!prior) {
        const i = seq++
        const delay =
          t === 'dialogue' ? 730+i*Math.min(590,2770/Math.max(1,S.nodes.length-old.size-1)) : t === 'sheet'
            ? Math.min(1200, 360 + Math.floor(i / 6) * 93)
            : t === 7 || t === 8
              ? n.heading
                ? 500
                : n.type === 'sticky'
                  ? 2720
                  : 540 + i * 515
              : t === 4
                ? 1560 + i * 290
                : t <= 3
                  ? 570 + i * 785
                  : 620 + i * 325
        const duration = t === 'sheet' || t === 7 || t === 8 ? 465 : 505
        times.set(n.id, delay)
        if(t==='dialogue' && n.type==='stroke'){
          const line=e.querySelector('polyline')
          const length=line.getTotalLength()+1
          line.animate([{strokeDashoffset:length,strokeDasharray:length+'px'},
            {strokeDashoffset:0,strokeDasharray:length+'px'}],{delay,duration:460,fill:'backwards',easing:ease})
          continue
        }
        e.animate(
          [
            { opacity: 0, translate: '0 24px', scale: '.94' },
            { opacity: 1, translate: '0 -2px', scale: '1.008', offset: 0.78 },
            { translate: '0 0', scale: '1' },
          ],
          { delay, duration, fill: 'backwards', easing: ease },
        )
        fade(flag, delay + 260)
      } else if (n.x !== prior[0] || n.y !== prior[1]) {
        const delay = 410 + shift++ * (t === 8 ? 68 : 145)
        const duration = t === 8 ? 895 : 820
        const translate = prior[0] - n.x + 'px ' + (prior[1] - n.y) + 'px'
        for (const target of [e, flag])
          target?.animate([{ translate }, { translate: '0px 0px' }], {
            duration,
            delay,
            easing: ease,
            fill: 'backwards',
          })
        times.set(n.id, delay + duration - 220)
        moving.add(n.id)
      }
    }
    S.links.forEach(([a, b], i) => {
      if (!times.has(a) && !times.has(b)) return
      const g = document.querySelector('#edges [data-edge="' + i + '"]')?.parentElement
      if (!g) return
      const path = g.firstElementChild
      const delay =
        Math.max(times.get(a) || 0, times.get(b) || 0) + (moving.has(a) || moving.has(b) ? 195 : 90)
      const duration = 445,
        dist = path.getTotalLength() + 1
      if (path.hasAttribute('stroke-dasharray')) {
        const start = path.getPointAtLength(0),
          end = path.getPointAtLength(dist - 1)
        const dx = end.x - start.x,
          dy = end.y - start.y
        const clipPath =
          Math.abs(dx) > Math.abs(dy)
            ? dx > 0
              ? 'inset(0 100% 0 0)'
              : 'inset(0 0 0 100%)'
            : dy > 0
              ? 'inset(0 0 100% 0)'
              : 'inset(100% 0 0 0)'
        path.style.transformBox = 'stroke-box'
        path.animate([{ clipPath }, { clipPath: 'inset(0 0 0 0)' }], { delay, duration, fill: 'backwards' })
        fade(path, delay)
      } else
        path.animate(
          [
            { strokeDasharray: dist + 'px', strokeDashoffset: dist + 'px' },
            { strokeDasharray: dist + 'px', strokeDashoffset: '0px' },
          ],
          { delay, duration, fill: 'backwards', easing: ease },
        )
      for (const dot of g.querySelectorAll('circle,path[transform]')) fade(dot, delay + 260)
      fade(document.querySelector('#edgeCaptions [data-c="edge:' + i + '"]'), delay + 280)
    })
  }
  return { record, arrange, positions, reveal, material, list, count, render, toggle, overview }
})()
