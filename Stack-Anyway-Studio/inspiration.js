// Local reference library. Each request materializes one short list as native board objects.
const inspiration = (() => {
  const sources = {
    mount: {
      title: '安装与体量',
      label: '安装',
      start: 13,
      match: /夹|支架|安装|固定|体量|屏幕上|屏幕顶|显示器|底座|折叠|走线/,
      brief: '怎么固定在屏幕上，又不遮住画面？',
      ask: '你更看重夹得稳，还是收起来足够薄？',
      color: '#a5d3ff',
    },
    motion: {
      title: '转动与关节',
      label: '转动',
      start: 7,
      match: /转动|关节|转轴|机械|抬头|动作|转头|点头|云台|摆头|运动/,
      brief: '任务完成时，要不要抬头看我一眼？',
      ask: '要让整个机身动起来，还是先试试只动眼睛？',
      color: '#d5baff',
    },
    eyes: {
      title: '眼睛与表情',
      label: '眼神',
      start: 1,
      match: /眼|表情|脸|神态|微笑|笑脸|神情/,
      brief: '只动眼睛，坐远一点还能看懂吗？',
      ask: '哪两张最接近你想要的感觉？',
      color: '#ffe181',
    },
    finish: {
      title: '颜色与材质',
      label: '材质',
      start: 19,
      match: /材质|材料|织物|配色|色彩|颜色|质感|表面|撞色|打孔|外壳/,
      brief: '放在屏幕上方，什么质感不抢注意力？',
      ask: '想参考表面处理，还是颜色的分区？',
      color: '#f7b8aa',
    },
  }
  const ids = (k) => Array.from({ length: 6 }, (_, i) => 'V' + String(sources[k].start + i).padStart(2, '0'))
  const heading = (k) => 'refTitle-' + k
  const memo = (k) => (k === 'eyes' ? 'readEyes' : 'refBrief-' + k)
  const find = (p, id) => p.nodes.find((n) => n.id === id)
  const present = (p, k) => ids(k).filter((id) => find(p, id))
  const current = (p) => p.inspiration?.order[0]
  function eyeIds(p) {
    const available = present(p, 'eyes').filter((id) => find(p, id).omit !== true)
    return available.slice(0, 2)
  }
  function write(p, k, title, text, confirmed = false) {
    if (p.inspiration?.decisions?.[k] && k !== 'eyes') return
    const note = find(p, memo(k))
    if (!note) return
    if (confirmed && note.omit) delete note.omit
    Object.assign(note, {
      title,
      text,
      color: confirmed ? '#b9edc3' : sources[k].color,
      weight: confirmed ? 2 : 1,
    })
  }
  function arrange(p) {
    let lane = 0,
      y = 1000
    for (const k of p.inspiration.order) {
      const cards = present(p, k)
      const paired = k === 'eyes' && p.regions?.some((r) => r.id === 'eyesPair')
      const extra = paired ? 105 : 0
      const height = (cards.length > 3 ? (paired ? 754 : 704) : 403) + extra
      if (
        y + height > 2640 ||
        (p.inspiration.order.length < 4 && lane === 0 && y > 1000 && (cards.length > 3 || y >= 1690))
      ) {
        lane++
        y = 1000
      }
      const x = lane * 1320
      Object.assign(find(p, heading(k)) || {}, { x, y })
      cards.forEach((id, i) =>
        Object.assign(find(p, id), {
          x: x + (i % 3) * (paired ? 300 : 276),
          y: y + 89 + extra + Math.floor(i / 3) * (paired ? 317 : 272),
        }),
      )
      Object.assign(find(p, memo(k)) || {}, { x: x + (paired ? 910 : 885), y: y + 122 + extra })
      y += height
    }
  }
  function search(p, k, more = false) {
    const book = (p.inspiration ??= { order: [], seen: [] })
    const spec = sources[k]
    const put = (n) => {
      if (!find(p, n.id)) p.nodes.push({ guide: true, x: 0, y: 0, ideaTopic: 'look', ...n })
    }
    if (!book.order.includes(k)) {
      put({
        id: heading(k),
        type: 'textnode',
        heading: true,
        title: spec.title,
        text: spec.title,
        w: 660,
        weight: 0,
      })
      put({
        id: memo(k),
        type: 'sticky',
        title: '想确认',
        text: spec.brief,
        w: 265,
        color: spec.color,
        simple: true,
        weight: 1,
      })
    }
    const batch = ids(k)
      .filter((id) => !book.seen.includes(id) && !find(p, id))
      .slice(0, 3)
    const fetch = !book.order.includes(k) || more
    if (fetch) {
      for (const id of batch) {
        const [title, tag, intent] = guideMedia[id]
        put({
          id,
          type: 'picture',
          title,
          w: 250,
          gh: 183,
          photo: id,
          src: 'guide:' + id,
          tags: [tag],
          intent: '参考借鉴',
          intentNote: intent.split('。')[0],
          weight: 1,
          referenceCard: true,
        })
        book.seen.push(id)
      }
    }
    book.order = [k, ...book.order.filter((other) => other !== k)]
    arrange(p)
    return fetch ? batch : []
  }
  function focus(p, withPrevious = true) {
    const rows = p.inspiration.order
    const top = rows[0]
    const keys =
      withPrevious && present(p, top).length <= 3 && rows[1] && present(p, rows[1]).length <= 3
        ? rows.slice(0, 2)
        : [top]
    return keys.flatMap((k) => [heading(k), ...present(p, k), memo(k)])
  }
  const motionTurn = [
    4,
    '夹在屏幕上就好。任务完成时，它能不能稍微抬头看我一眼？',
    '我把固定方式记在上一组旁边了。再看这三个转动方案，抬头需要留出关节空间。你希望机身真的动起来吗？',
  ]
  function motion(p) {
    write(p, 'mount', '保留 · 安装方式', '夹在屏幕上方，不遮挡画面。', true)
    search(p, 'motion')
    p.inspiration.motionDiscussed = true
  }
  const pending = (p) => p.guideStep === 7 && !!p.inspiration && !p.inspiration.motionDiscussed
  function draft(p) {
    if (p.guideStep === 8 && p.inspiration) {
      const names = eyeIds(p).map((id) => find(p, id).title)
      return names.length
        ? '我想仔细看看' + names.join('和') + '，就是这种感觉。'
        : '这一组先不选，记住提醒要看得懂就行。'
    }
    if (pending(p) && (!p.inspiration.order.includes('mount') || p.inspiration.decisions?.mount))
      return '能再看看它抬头提醒我的样子吗？'
    if (p.guideStep === 9 && p.inspiration && eyeIds(p).length !== 2)
      return '只要坐远了也能一眼看出任务已经完成，外形和颜色都不用照搬。'
    return pending(p) ? motionTurn[1] : guideTurns[p.guideStep]?.[1] || ''
  }
  function message(q, a, k) {
    return {
      q,
      a,
      rev: S.rev,
      ctx: '灵感板 · ' + sources[k].title,
      at: Date.now(),
      speaker: 0,
      name: roles[0],
      guideTurn: 7,
      searchLabel: '正在对照' + sources[k].title + '参考',
    }
  }
  function tools(p) {
    const k = current(p)
    const other = ['finish', 'mount', 'motion', 'eyes'].find((key) => !p.inspiration.order.includes(key))
    return (
      (ids(k).some((id) => !p.inspiration.seen.includes(id))
        ? btn('guideFind:more', '再找同类', 'ideaChip')
        : '') +
      (other ? btn('guideFind:' + other, '看' + sources[other].label, 'ideaChip') : '') +
      btn('guideFind:all', '看全板', 'ideaChip')
    )
  }
  function request(p, q) {
    const prev = current(p)
    if (p.guideStep < 6 || p.guideStep > 10 || (!prev && p.guideStep !== 6)) return null
    const positive = q
      .split(/[，。！？；]/)
      .filter((s) => !/不想|不要|不加|不用|不做|别找|不考虑|先不|暂缓/.test(s))
      .join(' ')
    const explicit = Object.keys(sources).filter((k) => sources[k].match.test(positive))
    const next = explicit.find((k) => k !== prev) || explicit[0]
    const ask =
      /找|搜|看看|看下|看一看|换|对比|来几|参考|再来|再给|想看|先看|回看|有没有|同类|多看|推荐|给我|试试|再看/.test(
        q,
      )
    const only = q.match(/(?:只留|只要|只保留|保留|就用|喜欢|选中?)第?([一二三四五六1-6])张/)
    if (only && prev && !/不喜欢|别选|不选|不保留|张[和跟、]/.test(q)) {
      const i = Number(only[1]) || ['一', '二', '三', '四', '五', '六'].indexOf(only[1].toLowerCase()) + 1
      const cards = present(p, prev)
      if (!cards[i - 1]) return null
      const keep = find(p, cards[i - 1])
      const exclusive = /只留|只要|只保留|就用|只喜欢|只选/.test(q)
      for (const id of cards) {
        const n = find(p, id)
        if (exclusive) n.omit = n !== keep
        if (n === keep) {
          n.omit = false
          n.weight = 2
        }
      }
      if (p.inspiration.decisions) delete p.inspiration.decisions[prev]
      write(p, prev, '保留 · ' + keep.title, keep.intentNote, true)
      ;(p.inspiration.decisions ??= {})[prev] = keep.id
      if (prev === 'eyes' && exclusive) {
        const r = p.regions?.find((r) => r.id === 'eyesPair')
        if (r) Object.assign(r, { ids: [keep.id], points: null, anchor: null })
      }
      if (!exclusive)
        return message(q, '记下了。我把「' + keep.title + '」设为优先参考，其他图的权重保持不变。', prev)
      return message(q, '这一组只引用「' + keep.title + '」。其他图留在原处，随时可以重新纳入。', prev)
    }
    if (
      prev &&
      (!ask || (/只参考|只借鉴/.test(q) && !/再找|换一|看一看/.test(q))) &&
      /这组|先不考虑|先不做|先放一边|暂缓|留作备选|只参考|只借鉴|不想要|我喜欢|我更喜欢/.test(q)
    ) {
      const defer = !/只参考|只借鉴/.test(q) && /暂缓|放一边|先不|不想要|备选|不要|不保留/.test(q)
      if (p.inspiration.decisions) delete p.inspiration.decisions[prev]
      write(p, prev, defer ? '暂缓 · 先留在画布' : '保留 · 参考意图', q, !defer)
      if (defer)
        for (const id of [...present(p, prev), memo(prev)]) {
          const n = find(p, id)
          if (n) n.omit = true
        }
      ;(p.inspiration.decisions ??= {})[prev] = defer ? 'defer' : 'keep'
      if (prev === 'motion' && defer) p.inspiration.motionDiscussed = true
      return message(
        q,
        defer ? '这组先留在画布上，已移出本轮引用。' : '我把你的意见记在这组旁边了。还想看看别的方向吗？',
        prev,
      )
    }
    if (/不要再找|不用再找|先别找|暂时不找/.test(q)) return null
    if (!ask || (!next && !/同类|再找|再来|类似|这组|换一批/.test(q))) return null
    const k = next || prev || 'mount',
      known = !!p.inspiration?.order.includes(k)
    const more = known && (/再|更多|同类|类似|换|其他|另外/.test(q) || k === prev)
    const batch = search(p, k, more)
    if (prev && prev !== k && /暂缓|先不做|先放一边|不加|先不要/.test(q)) {
      write(p, prev, '暂缓 · 先留在画布', '暂时不采用这组方案。')
      for (const id of [...present(p, prev), memo(prev)]) if (find(p, id)) find(p, id).omit = true
    }
    if (p.guideStep === 6) {
      p.guideStep = 7
      const scene = find(p, 'scene')
      if (scene) Object.assign(scene, { intentNote: '只参考安装位置，不限定外观。', tags: ['安装位置'] })
    }
    if (k === 'motion') p.inspiration.motionDiscussed = true
    if (k === 'eyes' && p.guideStep === 7) p.guideStep = 8
    const reply =
      known && !more
        ? '已把「' + sources[k].title + '」移回眼前。'
        : !batch.length
          ? '这组本地参考已经看完了，可以圈选喜欢的部分，或换个方向。'
          : (known ? '又找了' : '我从项目素材里挑了') +
            batch.length +
            ' 张，分别看' +
            batch.map((id) => find(p, id).intentNote).join('、') +
            '。'
    return message(q, reply + (!batch.length ? '' : sources[k].ask), k)
  }
  return {
    search,
    write,
    focus,
    eyeIds,
    arrange,
    pending,
    motionTurn,
    motion,
    draft,
    message,
    tools,
    request,
    current,
    sources,
    present,
  }
})()
