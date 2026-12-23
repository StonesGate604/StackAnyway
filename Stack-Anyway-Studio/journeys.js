// Native objects for the RoboCam journeys. The first two views share one research source.
const journeyBoard = (() => {
  const names = {
    compare: '场景对照',
    F04: '跨应用任务链',
    F05: '任务链矩阵',
    F06: '离开工位',
    F07: '覆盖前审批',
    F08: '会议中断后恢复',
  }
  const steps = [
    ['发起任务', '描述网页复刻的目标', '识别应用、产物和顺序', '看向我，显示正在理解', '它听懂了吗？'],
    ['确认计划', '查看清单，说「开始吧」', '拆分任务，预检权限', '播报任务已拆分', '知道接下来做什么'],
    ['寻找设计参考', '回到自己的工作', '打开浏览器筛选参考', '保持专注表情', '不用盯着过程'],
    ['按需查看进度', '问「现在做到哪了？」', '汇总当前执行状态', '短暂显示进度，再收起', '看一眼就能继续'],
    ['Claude 复刻网页', '等待，不操作', '提交参考页和复刻要求', '阶段完成时轻声提示', '知道它在工作'],
    [
      '浏览器预览检查',
      '偶尔看一眼屏幕',
      '检查布局与加载，回传修复',
      '提示发现两处布局问题',
      '它也会自己检查',
    ],
    ['播放音乐', '继续工作，听音乐', '在网易云搜索喜欢的歌', '短暂显示歌名和播放状态', '过程更轻松'],
    ['生成过程图片', '等待生成', '按阶段难度和心情生成图片', '显示正在生成第 4 / 6 张', '理解抽象的执行过程'],
    ['整理并交付', '收到完成提醒', '保存图片，在访达中定位', '提示完成，保留网页预览', '不用自己找文件'],
    [
      '查看结果与继续',
      '检查网页和图片，提出修改',
      '保留路径、记录和摘要',
      '提供完成和继续修改入口',
      '能追溯，也能继续',
    ],
  ]
  const matrices = {
    F05: {
      title: '协作型知识工作者',
      quote: '我不想一直盯着流程，但希望随时知道它进展顺利。',
      phases: ['理解与启动', '参考与进度', '生成与检查', '体验与记录', '交付与迭代'],
      rows: [
        [
          '描述任务，确认开始',
          '继续工作，按需询问',
          '等待复刻，偶尔预览',
          '听音乐，等待图片',
          '检查成果，提出修改',
        ],
        [
          '拆分阶段，检查权限',
          '筛选网页，汇总进度',
          '用 Claude 复刻并自检',
          '放音乐，生成过程图',
          '保存文件和任务摘要',
        ],
        [
          '展示清单，说明计划',
          '短暂展示当前进度',
          '提示问题与修复进度',
          '显示歌名和生成进度',
          '提示完成，定位成果',
        ],
        ['它听懂了吗？', '可以放心做别的事', '它还会自己检查', '过程很轻松', '成果能找到，也能改'],
        [
          '目标和权限不清楚',
          '频繁查看打断工作',
          '来回切应用，等待焦虑',
          '音乐和图片可能打扰',
          '文件分散，修改易丢上下文',
        ],
        [
          '复述目标，预检权限',
          '按需查看，关键时提醒',
          '自动预览，对比修复前后',
          '允许关闭，产物关联阶段',
          '统一入口，继续原任务',
        ],
      ],
      mood: [2, 1, 0, -1, -2],
    },
    F06: {
      title: '离位协作型用户',
      quote: '我离开电脑时，它也应该继续工作。',
      phases: ['启动与离开', '后台自修', '关键分支', '返回同步', '查看成果'],
      rows: [
        ['说「我去吃饭，你继续」', '暂时离开电脑', '在手机上选一个方案', '回到工位', '说「给我看看」'],
        [
          '确认自主决策范围',
          '自动修复排版并复查',
          '暂停相关步骤，等选择',
          '汇总离开期间的变化',
          '展示最终方案与版本对比',
        ],
        ['保持工作表情', '不提醒，只记录进度', '推送二选一卡片', '询问是否查看进度', '展开成果预览'],
        ['放心把任务交出去', '没停下来就好', '小问题不用问我', '只想看关键变化', '能马上接着做'],
        [
          '不确定能否离线继续',
          '担心改动超出授权',
          '卡片信息不足，容易误选',
          '消息过多，担心隐私',
          '成果与版本分散',
        ],
        [
          '说明哪些事必须问我',
          '保留自修和检查记录',
          '说明差异、风险和默认项',
          '回到工位再看变化摘要',
          '对比版本，一键继续',
        ],
      ],
      mood: [0, -1, -2, 2, -1],
    },
    F07: {
      title: '风险决策型用户',
      quote: '不要悄悄替我做不可逆的决定。',
      phases: ['正常执行', '发现风险', '解释与查看', '用户决策', '记录与恢复'],
      rows: [
        ['专心写文档', '还没察觉覆盖风险', '问原因，展开细节', '选择保留备份并覆盖', '之后查看任务记录'],
        [
          'Codex 修改项目配置',
          '暂停操作，保留恢复点',
          '解释影响，生成新旧差异',
          '建立备份，继续执行',
          '保存授权和修改历史',
        ],
        ['保持专注表情', '转向我，灯光提示', '短暂说明，展开差异', '确认后恢复工作表情', '可查记录，可恢复'],
        ['任务在正常运行', '为什么突然停了？', '知道风险，能做决定', '有备份就安心了', '之后还能查到'],
        [
          '风险容易被忽略',
          '暂停原因不明，怕误操作',
          '信息太多，关键改动难找',
          '危险动作容易点错',
          '恢复路径不清晰',
        ],
        [
          '对关键文件做风险检查',
          '分级提醒，提供恢复点',
          '高亮影响范围和恢复方法',
          '默认安全选项，明确授权',
          '备份、授权和恢复放一起',
        ],
      ],
      mood: [0, 2, 0, -1, -2],
    },
    F08: {
      title: '多任务切换型用户',
      quote: '回来时，请先告诉我做到哪里了。',
      phases: ['进行任务', '准备中断', '暂停离开', '返回回顾', '恢复与交付'],
      rows: [
        ['让 Codex 修改网页', '会前说「先保存一下」', '进入会议', '回来问上次做到哪', '说「继续」，收到结果'],
        [
          '分析任务并修改',
          '保存进度、文件和下一步',
          '停止改动，保留运行环境',
          '读取断点，生成摘要',
          '从断点继续，打开文件',
        ],
        [
          '保持专注表情',
          '确认进度已保存',
          '进入低干扰状态',
          '展示可恢复的任务卡片',
          '提示完成，提供查看入口',
        ],
        ['进展很顺利', '等会儿不会丢进度', '能安心开会了', '终于不用翻聊天记录', '可以直接接着做'],
        [
          '长任务的进度不透明',
          '临时离开，来不及整理',
          '环境可能失效',
          '翻日志才能想起改了什么',
          '重新分析耗时，找不到成果',
        ],
        [
          '显示阶段和修改记录',
          '一句话保存工作断点',
          '保留环境，暂停高风险修改',
          '列出完成项、问题、下一步',
          '恢复任务，汇总结果和入口',
        ],
      ],
      mood: [-1, 0, 1, -1, -2],
    },
  }
  const cases = [
    [
      'F06',
      '去吃饭，后台继续改网页。',
      '排版问题自动修，遇到方向选择再问我。',
      '手机只收关键选项，回来再看变更。',
    ],
    [
      'F07',
      '我在写文档，Codex 准备覆盖配置。',
      '先停下来。改了哪里？还能恢复吗？',
      '展示差异和备份选项，等我批准。',
    ],
    [
      'F08',
      '临时开会，先保存进度，回来接着做。',
      '不想翻聊天记录，怎么接着上次的进度做？',
      '列出已完成的事、遗留问题和下一步。',
    ],
  ]
  const rows = ['用户行为', 'Agent 行动', '设备反馈', '用户感受', '阻碍与痛点', '设计机会']
  const colors = ['#d7e9ff', '#e0dcff', '#c4eee8', '#ffebae', '#ffd8ce', '#caf0d0']
  const views = ['F04', 'F05', 'F06', 'F07', 'F08']
  function create(p, allowed = views, sheet = null) {
    const known = new Set(p.nodes.map((n) => n.id))
    function put(journey, id, type, x, y, w, title, text, style, color, weight = 0) {
      if (known.has(id)) return
      known.add(id)
      p.nodes.push({
        id,
        journey,
        type,
        x,
        y,
        w,
        title,
        text,
        guide: true,
        weight,
        journeyStyle: style,
        ...(type === 'sticky' ? { simple: true, color, intent: '背景资料', tags: [names[journey]] } : {}),
      })
    }
    function label(key, id, x, y, w, text, role = 'label') {
      put(key, id, 'textnode', x, y, w, text, text, role)
    }
    function connect(a, b, vertical = false) {
      if (known.has(a) && known.has(b) && !p.links.some((r) => r[0] === a && r[1] === b))
        p.links.push([a, b, vertical ? 2 : 1, vertical ? 0 : 3, '关联', ''])
    }
    if (!sheet || sheet === 'compare') {
      const base = -1550,
        top = -104
      label('compare', 'moments', base, top, 1210, '什么时候需要提醒我？', 'question')
      ;['用户情境', '在意什么', '期望反馈'].forEach((v, i) =>
        label('compare', 'moment-row' + i, base, top + 215 + 176 * i, 142, v),
      )
      cases.forEach(([key, ...items], i) => {
        if (!allowed.includes(key)) return
        const x = base + 165 + 365 * i
        label('compare', key + '-name', x, top + 103, 324, '0' + (i + 1) + '    ' + names[key], 'scene')
        items.forEach((text, j) => {
          const id = j === 2 ? key : key + '-brief' + j
          put(
            'compare',
            id,
            'sticky',
            x,
            top + 164 + 176 * j,
            322,
            names[key],
            text,
            'brief',
            [colors[0], colors[3], colors[5]][j],
            1,
          )
          const n = p.nodes.find((n) => n.id === id)
          n.tags = [names[key], ['情境', '关注点', '反馈'][j]]
          if (j) connect(key + '-brief' + (j - 1), id, true)
        })
      })
    }
    if (sheet === 'compare') return
    if (allowed.includes('F04')) {
      const x = -4100,
        y = -3540
      label('F04', 'F04', x, y, 1580, '跨应用任务链  /  从提出需求到交付成果', 'question')
      steps.forEach(([title, ...lines], i) => {
        const id = 'chain-' + i,
          xx = x + (i % 5) * 334,
          yy = y + 120 + Math.floor(i / 5) * 446
        put(
          'F04',
          id,
          'sticky',
          xx,
          yy,
          292,
          String(i + 1).padStart(2, '0') + '    ' + title,
          lines.map((l, j) => ['我　　', 'AI　　', '反馈　', '感受　'][j] + l).join('\n\n'),
          'chain',
          i < 5 ? colors[0] : colors[5],
          1,
        )
        if (i % 5) connect('chain-' + (i - 1), id)
      })
    }
    for (const [index, [key, chart]] of Object.entries(matrices).entries()) {
      if (!allowed.includes(key)) continue
      const x = [-1770, -4100, -1770, 560][index],
        y = index === 0 ? -3540 : -1770
      label(
        key,
        key === 'F05' ? key : key + '-sheet',
        x,
        y,
        1480,
        (key === 'F05' ? '跨应用任务链 · 矩阵' : names[key]) + '  /  ' + chart.title,
        'question',
      )
      label(key, key + '-quote', x, y + 76, 1510, '“' + chart.quote + '”', 'quote')
      rows.forEach((name, j) => label(key, key + '-row' + j, x, y + 246 + j * 134, 166, name))
      chart.phases.forEach((phase, i) => {
        const xx = x + 180 + i * 281
        label(key, key + '-stage' + i, xx, y + 148, 263, '0' + (i + 1) + '    ' + phase, 'phase')
        chart.rows.forEach((cells, j) => {
          const id = key + '-' + j + '-' + i
          const yy = y + 207 + j * 134 + (j === 3 ? chart.mood[i] * 9 : 0)
          put(
            key,
            id,
            'sticky',
            xx,
            yy,
            j === 3 ? 222 : 259,
            phase + ' · ' + rows[j],
            cells[i],
            j === 3 ? 'feeling' : 'cell',
            colors[j],
            key === 'F05' && !sheet ? 0 : 1,
          )
          if (j === 3 && i) connect(key + '-3-' + (i - 1), id)
        })
      })
    }
  }
  function decide(p, legacy = false) {
    const notes = [
      ['done', '这次先解决', '任务做完了', '#ffe181', 3],
      ['permission', '另外处理', '等待本人批准', '#ffd2c6', 0],
      ['resume', '留作备选', '开会后接上进度', '#dccbff', 0],
    ]
    notes.forEach(([id, title, text, color, weight], i) => {
      const source = cases[i][0],
        x = -1385 + i * 365
      const old = p.nodes.find((n) => n.id === id)
      if (!old && legacy) return
      if (!old)
        p.nodes.push({
          id,
          type: 'sticky',
          guide: true,
          simple: true,
          x,
          y: 608,
          w: 322,
          title,
          text,
          color,
          weight,
          journey: 'compare',
          journeyStyle: 'decision',
        })
      else if (old.guide && !old.journey)
        Object.assign(old, { journey: 'compare', journeyStyle: 'decision', x, y: 608, w: 322 })
      if (
        !legacy &&
        i &&
        p.nodes.some((n) => n.id === source) &&
        !p.links.some((r) => r[0] === source && r[1] === id)
      )
        p.links.push([source, id, 2, 0, '关联', ''])
    })
  }
  function migrate(p) {
    if (!(p.guideStep >= 3)) return
    const pics = p.nodes.filter(
      (n) =>
        n.guide &&
        n.type === 'picture' &&
        views.includes(n.id) &&
        n.photo === n.id &&
        n.src === 'guide:' + n.id,
    )
    if (!pics.length) return
    p.nodes = p.nodes.filter((n) => !pics.includes(n))
    create(
      p,
      pics.map((n) => n.id),
    )
    for (const pic of pics) {
      const dest = p.nodes.find((n) => n.id === pic.id)
      if (!dest) continue
      for (const k of ['weight', 'omit', 'tags', 'focus', 'strength', 'intent', 'intentNote', 'group'])
        if (k in pic) dest[k] = pic[k]
      if (pic.title !== guideMedia[pic.id][0]) {
        dest.title = pic.title
        if (dest.type === 'textnode') dest.text = pic.title
      }
    }
    if (p.guideStep >= 4) decide(p, true)
  }
  // Cache only generated sheets. Hand-made objects remain on the main board.
  function fold(p) {
    const key = p.journeyView
    delete p.journeyView
    if (!key || !p.openedSheets?.includes(key)) return
    const nodes = p.nodes.filter((n) => n.journey === key)
    const ids = new Set(nodes.map((n) => n.id))
    const related = ([a, b]) => ids.has(a) || ids.has(b)
    const inSheet = (r) => r.ids.some((id) => ids.has(id))
    p.journeyArchive ??= {}
    p.journeyArchive[key] = { nodes, links: p.links.filter(related), regions: p.regions.filter(inSheet) }
    p.nodes = p.nodes.filter((n) => !ids.has(n.id))
    p.links = p.links.filter((r) => !related(r))
    p.regions = p.regions.filter((r) => !inSheet(r))
  }
  function unfold(p, key) {
    const cached = p.journeyArchive?.[key]
    if (!cached) {
      if (p.openedSheets?.includes(key)) return
      ;(p.openedSheets ??= []).push(key)
      create(p, key === 'compare' ? views : [key], key)
      return
    }
    p.nodes.push(...cached.nodes)
    const ids = new Set(p.nodes.map((n) => n.id))
    p.links.push(...cached.links.filter(([a, b]) => ids.has(a) && ids.has(b)))
    for (const r of cached.regions) {
      r.ids = r.ids.filter((id) => ids.has(id))
      if (r.ids.length) p.regions.push(r)
    }
    delete p.journeyArchive[key]
  }
  function targets(key) {
    return S.nodes.filter((n) => n.journey === key).map((n) => n.id)
  }
  function nav() {
    return (
      '<div class="journeyNav" role="group" aria-label="定位旅程图">' +
      Object.entries(names)
        .map(
          ([key, title]) =>
            '<button data-c="guideMap:' +
            key +
            '" aria-pressed="' +
            (key === 'compare') +
            '">' +
            title +
            '</button>',
        )
        .join('') +
      '</div>'
    )
  }
  function select(key) {
    for (const button of $$('.journeyNav button'))
      button.setAttribute('aria-pressed', String(button.dataset.c === 'guideMap:' + key))
  }
  return { create, decide, migrate, targets, nav, select, names, fold, unfold }
})()
