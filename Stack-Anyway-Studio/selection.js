const hardwareCatalog = (() => {
  function option(name, type, size, feature, work, check, usd = null, ref = '', qty = 1) {
    return { name, type, size, feature, work, check, usd, ref, qty }
  }
  const parts = [
    {
      title: '主控模组',
      id: 'cpu',
      unit: '块',
      note: '原工程用 XIAO ESP32-S3，当前固件按 8 MB Flash 编译。若只保留双眼与三轴动作，可以先沿用原模组。',
      list: [
        option(
          'XIAO ESP32-S3',
          1,
          '21 × 17.8 mm',
          '8 MB Flash · 11 GPIO',
          '焊接模组，沿用当前引脚',
          '核对串口、灯板和 USB 通信',
          7.49,
          'xiao',
        ),
        option(
          'XIAO ESP32-S3 Plus',
          1,
          '21 × 17.8 mm 级',
          '16 MB Flash · 20 GPIO',
          '复核底部焊盘和固件分区',
          '新增引脚能否引出需核板',
          7.9,
          'xiao',
        ),
        option(
          'ESP32-S3 自研核心板',
          2,
          '按主板空间设计',
          '自行配置存储与接口',
          '设计电源、射频和下载电路',
          '首版需制板和调试，单独计核心板',
        ),
      ],
    },
    {
      title: '摄像头',
      id: 'cam',
      unit: '个',
      note: '项目确认采用 OV5693 USB 模组，未指定采购版本。这里用两款同传感器模组估价，先核对镜头高度、夹座空间与视场。',
      list: [
        option(
          'OV5693 USB · B',
          1,
          '60.2 × 8.5 mm',
          '5 MP · 75° 视场',
          '适配细长板与前面板开孔',
          '1080p 30 fps，核对排线出口',
          24.99,
          'camB',
        ),
        option(
          'OV5693 USB · A',
          1,
          '40 × 18 mm',
          '5 MP · 对角 135°',
          '为广角镜头和双麦克风留空间',
          '1080p MJPG 15 fps，核对畸变',
          29.99,
          'camA',
        ),
      ],
    },
    {
      title: '运动系统',
      id: 'servo',
      unit: '颗',
      note: '原型使用三颗 SC09。改成两轴需重新处理三轴协议和机械限位。大扭矩舵机只能作为候选，不能直接替换。',
      list: [
        option(
          'SC09 · 三轴',
          0,
          '23.2 × 12 × 25.5 mm',
          '底座转向、中部关节、俯仰',
          '装配三轴，逐颗标定 ID',
          '2.3 kg·cm @ 6 V，实测负载与噪声',
          8.99,
          'sc09',
          3,
        ),
        option(
          'SC09 · 双轴',
          0,
          '23.2 × 12 × 25.5 mm',
          '保留转向和俯仰',
          '去掉中部关节，重做固定支架',
          '将三轴指令映射到两颗舵机',
          8.99,
          'sc09',
          2,
        ),
        option(
          'SC15 · 三轴',
          0,
          '40.5 × 40 × 20 mm',
          '大扭矩，体积增加',
          '重做舵机座和供电设计',
          '复核总线协议、峰值电流和空间',
          17.99,
          'sc15',
          3,
        ),
      ],
    },
    {
      title: '双眼灯板',
      id: 'eye',
      unit: '块',
      note: '两眼共用一块自研灯板。灯珠费用只是板上部分用料，整板报价应包含制板和贴装。',
      list: [
        option('双 6×6 · 主控转换', 2, '85 × 40 mm', '保留原协议', '', '', null, 'eyes'),
        option('双 6×6 · 桌面重绘', 2, '85 × 40 mm', '逐灯控制', '', '', null, 'eyes'),
        option('双 8×8 · 新板', 2, '约 105 × 50 mm', '原生显示', '', '', null, 'eyes'),
      ],
    },
    {
      title: '主控电路',
      id: 'pcb',
      unit: '套',
      note: 'Main_Control 板上已有 CH334R 和灯板、舵机接口。主控模组单列，填写载板报价时请扣除主控模组。',
      list: [
        option(
          'Main_Control 载板',
          2,
          '约 60.83 × 54.74 mm',
          '集成 USB Hub、灯板和舵机接口',
          '按原 PCB 打样、贴装',
          '核对 CN1、CN2 及模组焊盘',
        ),
        option(
          '成品 Hub + 转接板',
          1,
          '分体安装 · 待测量',
          '视频与主控共用上行线',
          '采购 Hub、灯板缓冲和总线转接板',
          '复核接口电平与走线占用',
        ),
      ],
    },
    {
      title: '机身结构',
      id: 'shell',
      unit: '套',
      note: '以项目 STEP 中的机身和夹座为设计依据。下列加工方式属于备选路线，实际费用需要材料、工艺和数量报价。',
      list: [
        option(
          '定制外壳 · 3D 打印',
          2,
          '沿用 STEP 外形',
          '适合小批迭代',
          '团队设计外壳、关节和夹座，外协打印',
          '复核安装公差与夹持强度',
        ),
        option(
          '定制外壳 · 注塑',
          2,
          '需重新校核壁厚',
          '批量生产重复性高',
          '设计分型、拔模和装配结构',
          '模具费单列为一次性投入',
        ),
        option(
          '成品夹座 + 外壳',
          1,
          '按夹座安装面适配',
          '减少夹座开发工作',
          '采购夹座并设计转接件、外壳',
          '验证屏幕厚度与重心',
        ),
      ],
    },
    {
      title: '供电与线材',
      id: 'power',
      unit: '套',
      note: '原项目采用独立 5 V 供电，USB-C 负责数据。电源额定电流与线材规格需通过整机峰值负载确认。',
      list: [
        option(
          '外接 5 V 电源套装',
          0,
          '适配器和线长待确认',
          '数据与供电分离',
          '采购适配器、电源线和 USB 数据线',
          '核对接口、极性与整机峰值电流',
        ),
        option(
          'USB-C 供电转接模组',
          1,
          '新增模组与接口空间',
          '保留独立数据口，改用 USB-C 电源口',
          '集成供电模组，复核外壳开孔',
          '需确认 5 V 输出能力和线材规格',
        ),
      ],
    },
  ]
  return parts
})()
// Architecture / hardware planning. Only the eye decision already writes to the system diagram.
function createSelection({ act, draw, dialog, record, estimate, boardArt, lights, openLights, money }) {
  const source = {
    xiao: ['Seeed Studio · XIAO 系列', 'https://www.seeedstudio.com/xiao-series-page/products/'],
    camB: ['Waveshare · OV5693 B', 'https://www.waveshare.com/product/ov5693-5mp-usb-camera-b.htm'],
    camA: [
      'Waveshare · OV5693 A',
      'https://www.waveshare.com/product/modules/cameras-audio-video/usb-cameras/ov5693-5mp-usb-camera-a.htm',
    ],
    sc09: ['Waveshare · SC09', 'https://www.waveshare.com/product/modules/sc09-servo.htm'],
    sc15: [
      'Waveshare · SC15',
      'https://www.waveshare.com/product/robotics/motors-servos/servos/sc15-servo.htm',
    ],
    eyes: ['亚泰盈科芯城 · WS2812C', 'https://szytsc.com/productdetail/0/1031632'],
  }
  const types = ['外购', '模组集成', '自研']
  const parts = hardwareCatalog
  const EYES = 3
  let view = 'overview',
    part = 0,
    choice = 0
  const data = () => S.hardwareSelection || {}
  const index = (i) => (i === EYES ? (record()?.pick ?? 0) : (data().picks?.[i] ?? 0))
  const variant = (i, j = index(i)) => parts[i].list[j]
  const refLink = (k) =>
    source[k]
      ? `<a href="${source[k][1]}" target="_blank" rel="noopener noreferrer">${source[k][0]} ↗</a>`
      : '项目工程 / 待询价'
  const batch = () => data().qty ?? 1,
    rate = () => data().rate ?? 7
  const quoteKey = (i, j) => (i === EYES && j === 1 ? '3-0' : i + '-' + j)
  function cost(i, j = index(i)) {
    const v = variant(i, j),
      q = data().quotes?.[quoteKey(i, j)]
    const unit = q ?? (i === EYES ? estimate(j).cost : v.usd == null ? null : v.usd * rate())
    const partial = i === EYES && q == null
    return {
      unit,
      total: unit == null ? null : Math.round(unit * v.qty * 100) / 100,
      partial,
      custom: q != null,
      missing: unit == null || partial,
    }
  }
  function summary() {
    const rows = parts.map((p, i) => cost(i)),
      amount = rows.reduce((sum, r) => sum + (r.total ?? 0), 0) + (powerExtra()?.total || 0),
      pending = rows.filter((r) => r.missing).length
    return { amount, pending, project: amount * batch() + (data().setup ?? 0) }
  }
  const link = (key, name, cl = 'axQuiet') => act('sel-' + key, name, cl)
  const tag = (i) => `<span class="spType t${i}">${types[i]}</span>`
  const fmt = (n) => (n == null ? '待询价' : money(n))
  function reset() {
    view = 'overview'
    part = choice = 0
  }
  function open(i) {
    part = i
    choice = index(i)
    view = 'detail'
    if (i === EYES) openLights(choice)
  }
  function write(patch) {
    remember()
    S.hardwareSelection = { ...data(), ...patch }
    save()
  }

  // Front-view symbols for component families, not mechanical drawings.
  function art(i, j = index(i)) {
    const pins = Array.from(
      { length: 7 },
      (_, k) =>
        `<rect x="${12 + 6 * k}" y="7" width="3.7" height="5" rx=".8"/><rect x="${12 + 6 * k}" y="36" width="3.7" height="5" rx=".8"/>`,
    ).join('')
    const vias = [12, 52]
      .map((x) => [12, 36].map((y) => `<circle cx="${x}" cy="${y}" r="2" fill="#e5c382"/>`).join(''))
      .join('')
    const shapes = [
      `<rect x="9" y="7" width="46" height="34" rx="4" fill="#28384b"/><g fill="#ebbd64">${pins}</g><rect x="6" y="17" width="14" height="14" rx="2" fill="#c2ced8"/><rect x="23" y="13" width="26" height="21" rx="2" fill="#aab8c8"/><path d="M26 22h18m-18 4h12" stroke="#677380" stroke-width="2"/>`,
      `<rect x="3" y="13" width="58" height="22" rx="4" fill="#285968"/><circle cx="10" cy="24" r="2" fill="#cbb881"/><circle cx="54" cy="24" r="2" fill="#cbb881"/><rect x="19" y="10" width="26" height="28" rx="5" fill="#212733"/><circle cx="32" cy="24" r="11" stroke="#96a0ae" stroke-width="1.4" fill="#111620"/><circle cx="32" cy="24" r="6" fill="#33527a"/><circle cx="30" cy="21" r="2" fill="#bce4fb"/>`,
      `<path d="M44 34Q58 45 61 31" stroke="#d87550" stroke-width="3" fill="none"/><rect x="13" y="10" width="36" height="32" rx="3" fill="#273342"/><path d="M6 15h50v5H6z" fill="#55616e"/><rect x="18" y="5" width="11" height="6" rx="1" fill="#d7ae61"/><rect x="18" y="23" width="26" height="13" rx="2" fill="#2776cf"/><path d="M21 27h19m-19 4h11" stroke="white" stroke-width="1.7"/>`,
      '',
      `<rect x="7" y="6" width="50" height="36" rx="5" fill="#146459"/>${vias}<path d="M11 18h15l10 10h17M11 23h12l10 10h12" fill="none" stroke="#69a596"/><rect x="23" y="14" width="17" height="17" rx="2" fill="#16262b"/><rect x="48" y="17" width="11" height="9" rx="1" fill="#b2bfc5"/><rect x="13" y="28" width="7" height="5" fill="#e5c382"/>`,
      `<rect x="24" y="30" width="15" height="9" fill="#8e949f"/><rect x="14" y="38" width="36" height="5" rx="2" fill="#adb3bf"/><rect x="4" y="6" width="56" height="28" rx="9" fill="#c8ced5" stroke="#8994a1"/><rect x="9" y="10" width="46" height="20" rx="6" fill="#293445"/><path d="M15 23q5-10 10 0m14 0q5-10 10 0" stroke="#fff" fill="none" stroke-width="2.4"/><circle cx="32" cy="15" r="3" fill="#8994a1"/>`,
      `<path d="M31 25q16 0 16 8c0 12 14 8 11-7l-2-12" stroke="#707986" stroke-width="3" fill="none"/><path d="M13 4v9m12-9v9" stroke="#a8b0b6" stroke-width="4"/><rect x="5" y="12" width="29" height="28" rx="6" fill="#323b4a"/><path d="m20 16-6 11h6l-2 8 8-12h-6z" fill="#efbd62"/><rect x="51" y="7" width="10" height="11" rx="2" fill="#555f6a"/>`,
    ]
    return i === EYES ? boardArt(j) : `<svg viewBox="0 0 64 48" aria-hidden="true">${shapes[i]}</svg>`
  }
  function stats() {
    const { amount, pending, project } = summary(),
      fixed = data().setup
    return `<div class="spStats">
 <div><small>${pending ? '单台已知物料费' : '单台物料估算'}</small><b>${money(amount)}</b></div>
 <div><small>一次性研发与打样</small><b>${fixed == null ? '待估算' : money(fixed)}</b></div>
 <div><small>${batch()} 台 · ${pending || fixed == null ? '已知费用小计' : '预计总成本'}</small><b>${money(project)}</b></div>
 <div><small>报价进度</small><b>${parts.length - pending} / ${parts.length} <span>项完整</span></b><div class="spProgress">${parts.map((_, i) => `<i class="${cost(i).partial ? 'partial' : cost(i).missing ? '' : 'priced'}"></i>`).join('')}</div></div>
 </div>`
  }
  // The battery is a change to the whole device, not a module to choose, so it only reads.
  const batteryNote = p => `${p.mAh} mAh，${p.count} 项用料${p.open ? `，${p.open} 项待询价` : ''}`
  const batteryRow = () => {
    const p = powerExtra()
    return p ? `<div class="spRow spAdded"><span class="spPart">${p.name}</span><span>${batteryNote(p)}</span><span></span><span>1 套</span><span class="spCost">${money(p.total)}</span><span></span></div>` : ''
  }
  const batteryLine = n => {
    const p = powerExtra()
    return p ? `<div class="spLine"><div class="spBomRow"><span><b>${p.name}</b> · ${batteryNote(p)}</span><span>${money(p.total)}</span><span>${n} 套</span><b>${money(p.total * n)}</b></div><span></span></div>` : ''
  }
  function overview() {
    return `<section class="spRoot">
 <div class="spHead"><h1>RoboCam <span>整机选型</span></h1>
 ${link('settings', I('SlidersHorizontal', 15) + '估算设置', 'axBorder')}
 ${link('bom', I('PartsList', 15) + '初步 BOM' + I('ChevronRight', 14), 'axBorder')}</div>
 ${stats()}
 <div class="spTable"><div class="spRow spLabels"><span>功能模块</span><span>当前方案</span><span>实现方式</span><span>单台用量</span><span>单台费用</span><span></span></div>
 ${parts
   .map((m, i) => {
     const v = variant(i),
       c = cost(i)
     return `<button class="spRow" data-c="pd-ax-sel-open:${i}"><span class="spPart"><span class="spArt">${art(i)}</span>${m.title}</span>
    <span>${v.name}${i === 1 ? '<small>候选</small>' : i === 3 && !record() ? '<small>待确认</small>' : ''}</span>${tag(v.type)}
    <span>${v.qty} ${m.unit}</span><span class="spCost">${c.partial ? '<small>仅灯珠</small>' : ''}${c.total == null ? '<span>待询价</span>' : money(c.total)}</span>${I('ChevronRight', 16)}</button>`
   })
   .join('')}${batteryRow()}</div>
 <footer class="spNote"><span>按参考单价和手动报价估算，待询价部分未计入。${rate()} 元 / 美元</span>${link('sources', '数据来源' + I('ArrowUpRight', 14))}</footer></section>`
  }
  function crumbs(name) {
    return `<div class="spCrumb">${link('home', I('ArrowLeft', 14) + '整机选型')}${I('ChevronRight', 13)}<span>${name}</span></div>`
  }
  function compare() {
    if (part === EYES) return `<div class="spEyes">${crumbs('双眼灯板')}${lights()}</div>`
    const m = parts[part],
      current = index(part),
      saved = choice === current
    const row = (name, field) =>
      `<tr><th scope="row">${name}</th>${m.list.map((v, j) => `<td class="${j === choice ? 'selected' : ''}" data-c="pd-ax-sel-pick:${j}">${field(v, j)}</td>`).join('')}</tr>`
    return `<section class="spRoot spDetail">${crumbs(m.title)}
 <div class="spHead"><h1>${m.title}方案对比</h1>${link('price:' + part, '填写报价', 'axBorder')}</div>
 <div class="axSheet"><table><colgroup><col class="axLabels"/>${m.list.map(() => '<col/>').join('')}</colgroup>
 <thead><tr><th>候选方案</th>${m.list.map((v, j) => `<th scope="col" class="${j === choice ? 'selected' : ''}"><button aria-pressed="${j === choice}" data-c="pd-ax-sel-pick:${j}"><span class="axKey">${'ABC'[j]}</span>${v.name}${j === current ? '<small>当前</small>' : ''}</button></th>`).join('')}</tr></thead>
 <tbody>
 ${row('实现方式', (v) => tag(v.type))}
 ${row('单台费用', (v, j) => {
   const c = cost(part, j)
   return `<b class="axPrice">${fmt(c.total)}</b><span class="spSub">${c.custom ? '手动报价' : v.usd ? '参考价 $' + v.usd : '待核价'} × ${v.qty} ${m.unit}</span>`
 })}
 ${row('尺寸', (v) => v.size)}${row('功能差异', (v) => v.feature)}${row('团队工作', (v) => v.work)}${row('需要确认', (v) => v.check)}
 </tbody></table></div>
 <div class="spEnd"><p>${delta()}</p>${saved ? link('home', '返回整机选型', 'axBorder') : link('apply', '选用方案 ' + 'ABC'[choice] + I('Check', 15), 'axMain')}</div>
 <footer class="spNote"><span>选择会更新选型草案和初步 BOM，原工程文件保持不变。</span>${link('sources', '数据来源' + I('ArrowUpRight', 14))}</footer></section>`
  }
  function delta() {
    const c = cost(part, choice).total,
      a = cost(part).total
    if (choice === index(part)) return parts[part].note
    if (c == null || a == null) return '报价未齐，暂时无法计算差额。可以先选择方案，再在 BOM 里补价。'
    const d = Math.round((c - a) * 100) / 100
    return `单台物料费${d === 0 ? '不变' : (d > 0 ? '增加 ' : '减少 ') + money(Math.abs(d))}，选择后单台已知物料费为 ${money(summary().amount + d)}。`
  }

  function components(i) {
    const j = index(i)
    return [
      ['核心板 × 1', '自研核心板按独立组件报价，不并入载板。'],
      ['USB 摄像头模组 × 1', '原资料只确认 OV5693，所列具体镜头版本为估价候选。'],
      ['串行舵机 × ' + variant(i).qty, '舵盘、固定件与线束规格待复核。'],
      j === 2
        ? ['WS2812C-2020-V6 × 128', '新版 PCB × 1，电容与连接器数量待定。']
        : ['WS2812C-2020-V6 × 72', '0.1 μF 电容 × 72 · 4 针连接器 × 1 · LED 板 × 1'],
      j
        ? ['成品 USB 集线器 × 1', '灯板缓冲及舵机总线转接件 × 1 套']
        : [
            'Main_Control PCB × 1 · CH334R × 1',
            'SN74AHCT125DR、SN74LVC1G126DBVR、SN74LVC1G125DBVR 各 1。其余阻容和接口待工程细化。',
          ],
      ['机壳、显示器夹座与关节件 × 1 套', '含安装件，模具费在估算设置中单列。'],
      [
        '外接电源与线材 × 1 套',
        j ? '含 USB-C 转接模组与独立数据线。' : '电源和数据线独立，接头与线长待核实。',
      ],
    ][i]
  }
  function bom() {
    const n = batch(),
      sum = summary()
    return `<section class="spRoot">${crumbs('初步 BOM')}
 <div class="spHead"><h1>初步物料清单 <span>${n} 台</span></h1>${link('settings', '估算设置', 'axBorder')}</div>
 <p class="spMuted">展开查看关键用料。子项包含在模块报价中，不单独相加。</p>
 <div class="spTable"><div class="spBomRow spLabels"><span>模块 / 关键用料</span><span>单价</span><span>总用量</span><span>物料小计</span><span></span></div>
 ${parts
   .map((p, i) => {
     const v = variant(i),
       q = cost(i)
     return `<div class="spLine"><details><summary class="spBomRow">
 <span>${I('ChevronRight', 14)}<b>${p.title}</b> · ${v.name}</span>
 <span>${q.partial ? '仅灯珠 ' : ''}${fmt(q.unit)}</span><span>${n * v.qty} ${p.unit}</span><b>${fmt(q.total == null ? null : q.total * n)}</b></summary>
 <div class="spChild"><div><b>每台用料</b>　${components(i).join('<br>')}
 <p>${v.work || '灯板由团队设计，元器件外购，PCB 和贴装另计。'}　${q.custom ? '已使用手动报价。' : v.ref ? refLink(v.ref) : '按供应商或代工报价填写。'}</p></div>
 ${link('open:' + i, '对比方案' + I('ChevronRight', 14))}</div></details>
 ${link('price:' + i, q.custom ? '改价' : '填价', 'spEdit')}</div>`
   })
   .join('')}${batteryLine(n)}
 </div><div class="spEnd"><span>已知物料小计 · 不含一次性费用</span><strong>${money(sum.amount * n)}</strong></div></section>`
  }
  function input(id, label, value, hint, min = '0', step = '0.01', max = 10000000) {
    return `<label>${label}<input type="number" id="sp${id}" min="${min}" max="${max}" step="${step}" placeholder="${hint}" value="${value ?? ''}" ${min === '0' ? '' : 'required'}></label>`
  }
  function settings() {
    dialog(
      '整机估算设置',
      `<div class="spForm">${input('Qty', '计划制作（台）', batch(), '1', '1', '1', 100000)}
 ${input('Rate', '预算汇率（元 / 美元）', rate(), '7', '0.01', '0.0001', 100)}
 ${input('Setup', '一次性研发、打样及开模（元）', data().setup, '待估算')}
 <p>批量小计 = 已知单台物料费 × 台数 + 一次性费用。按单台参考价平推，不含批量折扣、运费及额外税费。默认汇率仅用于演示。</p>
 ${link('recalc', '保存并重算', 'main')}</div>`,
    )
  }
  let pricing
  function prices(i) {
    pricing = i
    const p = parts[i],
      j = index(i)
    const items = view === 'detail' ? p.list.map((v, j) => j) : [j]
    dialog(
      p.title + ' · 填写报价',
      `<div class="spForm">
 <p>请填写人民币单价，按每${p.unit}计。留空恢复参考价或待询价状态。</p>
 ${items.map((k) => input('Quote' + k, p.list[k].name + '（元 / ' + p.unit + '）', data().quotes?.[quoteKey(i, k)], p.list[k].usd ? '参考 ' + money(p.list[k].usd * rate()) : '待询价')).join('')}
 <p>${i === EYES ? '请填整板含料和加工的单价，替代原有灯珠估价。A 和 B 复用同一块板。' : i === 4 ? '主控模组已单列，请从载板报价中扣除。' : i === 5 ? '仅填每套结构件成本，模具费请在估算设置中填写。' : '手动报价优先于参考价，仅用于当前方案。'}</p>
 ${link('savePrice', '保存报价', 'main')}</div>`,
    )
  }
  function sources() {
    dialog(
      '计价依据与数据来源',
      `<div class="spSources"><h4>项目资料</h4><p>RoboCam_Self 电路工程、固件 0.1.0、STEP 与软件检查记录。原板的 USB 集线器已在主控电路内，主控模组单独计价。结构工艺、摄像头采购版本及替代方案均待核实。</p>
 <h4>估价参考</h4><p>厂商公开单件标价按 1 美元 ≈ ${rate()} 元试算。型号链接仅作参考，非实际采购单。灯珠按单台用量阶梯估算。</p>
 ${Object.keys(source)
   .map((k) => `<p>${refLink(k)}</p>`)
   .join('')}
 <p>初步 BOM 只列关键部件，不能直接下单。整机小计仅计已知项，整板报价覆盖零散灯珠费用。</p></div>`,
    )
  }
  function sync() {
    const detail = view === 'detail'
    const total = summary()
    $('#bar .refs').innerHTML =
      '<span>' + (detail ? parts[part].title : view === 'bom' ? '初步 BOM' : '整机选型') + '</span>'
    $('#prompts').innerHTML = link('settings', '估算设置', 'vxChip') + link('sources', '数据来源', 'vxChip')
    promptBox.placeholder = detail ? '询问尺寸、成本或适配条件…' : '询问整机成本或自研范围…'
    if (!messages.length) {
      thread.classList.remove('greeting')
      const text = detail
        ? parts[part].note
        : view === 'bom'
          ? '展开模块就能看见关键部件。输入整板报价后，我会用它替换灯珠估算，避免算两遍。'
          : `目前每台已知物料费是 ${money(total.amount)}。${total.pending ? '还有 ' + total.pending + ' 个模块的报价不完整。' : '七个模块均已计价。'}建议先确认摄像头能否装进前面板，再定制灯板和机身。`
      const controls = detail
        ? link('home', '返回整机选型' + I('ArrowRight', 14), 'axAgain')
        : view === 'bom'
          ? link('home', '查看整机成本' + I('ArrowRight', 14), 'axAgain')
          : `<div class="axQuestion"><b>想先看哪一项？</b>${[1, 2, 3].map((i) => link('open:' + i, ['', '比较两款镜头', '对比双轴与三轴', '查看自研灯板'][i] + I('ChevronRight', 14), 'spAsk')).join('')}</div>`
      thread.innerHTML = response(text, controls, 1)
    }
  }
  function answer(q) {
    const s = summary(),
      found = parts.findIndex((m) => q.includes(m.title) || (!inEnglish && q.includes(m.title.slice(0, 2))))
    const i = /舵机/.test(q)
      ? 2
      : /镜头/.test(q)
        ? 1
        : /灯板/.test(q)
          ? 3
          : found >= 0
            ? found
            : view === 'detail'
              ? part
              : -1
    let a
    if (/整机|总价|总共|合计/.test(q) || (i < 0 && /成本|价格|多少|预算/.test(q)))
      a = `单台已知物料费用 ${money(s.amount)}，${batch()} 台已知费用小计 ${money(s.project)}。${s.pending ? '还有 ' + s.pending + ' 项报价不完整。' : ''}${data().setup == null ? '一次性投入尚未估算。' : ''}`
    else if (i >= 0)
      a =
        parts[i].note +
        ' 当前单台' +
        (cost(i).partial ? '仅计灯珠' : '费用') +
        ' ' +
        fmt(cost(i).total) +
        '。'
    else if (/自研|外购|采购/.test(q))
      a =
        types
          .map(
            (t, k) =>
              t +
              '包含' +
              (parts
                .filter((_, i) => variant(i).type === k)
                .map((m) => m.title)
                .join('、') || '暂无'),
          )
          .join('。') + '。'
    else a = '你可以点开模块比较技术路线，或在初步 BOM 中填写报价。'
    postTurn({
      q,
      a,
      ctx: i >= 0 ? parts[i].title : '整机选型',
      ids: ['module'],
      at: Date.now(),
      rev: S.rev,
      workspaceEvent: true,
    })
    return true
  }
  function command(key, i) {
    switch (key) {
      case 'home':
        reset()
        break
      case 'open':
        open(i)
        break
      case 'bom':
        view = 'bom'
        break
      case 'sources':
        return sources()
      case 'price':
        return prices(i)
      case 'settings':
        return settings()
      case 'pick':
        choice = i
        break
      case 'apply':
        write({ picks: { ...data().picks, [part]: choice } })
        reset()
        break
      case 'recalc':
      case 'savePrice': {
        const inputs = $$('.spForm input')
        if (!inputs.length || !inputs.every((el) => el.reportValidity())) return
        if (key === 'recalc') {
          const [qty, rate, setup] = inputs.map((el) => (el.value === '' ? null : el.valueAsNumber))
          write({ qty, rate, setup })
        } else {
          const quotes = { ...data().quotes }
          inputs.forEach((el) => {
            const id = quoteKey(pricing, Number(el.id.slice(7)))
            if (el.value === '') delete quotes[id]
            else quotes[id] = el.valueAsNumber
          })
          write({ quotes })
        }
        closePanel()
        draw()
        return
      }
    }
    draw(true)
  }
  return {
    reset,
    amount: () => summary().amount - (powerExtra()?.total || 0),
    command,
    open,
    sync,
    answer,
    showLights: () => view === 'detail' && part === EYES,
    page: () => (view === 'overview' ? overview() : view === 'bom' ? bom() : compare()),
  }
}
