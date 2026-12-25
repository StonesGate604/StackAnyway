// Desktop system workspace. Keep previously saved architecture decisions readable.
function createArchitecture({ button, tree, select, current, rowText }) {
  const modules = [
    ['桌面客户端', 'Windows · ROBO', '接收任务结果，立即更新状态条，并生成每眼 8×8 单色表情。', 'strip'],
    ['USB 集线器', 'USB Hub', '电脑通过 USB-C 接收视频、发送指令。主板使用独立的外接 5 V 电源。', 'quiet'],
    ['主控制器', 'XIAO ESP32-S3', '解析 R1 指令，将表情数据转换为灯板亮度，单独管理动作队列。', 'queue'],
    ['摄像头', 'OV5693 · USB', '图像经 USB 集线器返回电脑，视频采集不依赖表情协议。', 'lens'],
    ['双眼灯板', '2 × 6×6 RGB', '两只眼睛共 72 颗 WS2812C。联调时核对左右顺序、方向和表情辨识度。', 'eyes'],
    ['运动机构', '3 × SC09', '底部转向、中部关节、顶部俯仰分别控制。实物标定和行程检查待完成。', 'clip'],
  ]
  const specs = [
    'ROBO R1 · EYE_FRAME。两只眼分别编码，每只眼使用 16 个十六进制字符表示 64 个单色像素。',
    '电脑分别枚举摄像头和控制板。控制通道使用 USB CDC，电脑端串口参数为 115200，视频单独传输。',
    'D0 连接双眼灯板，D6 / D7 用于舵机通信。主控解析 R1 指令并返回执行状态。',
    'USB 视频链路独立于表情指令。需核对镜头视野、灯板间距与夹座遮挡。',
    '双 6×6 WS2812C 串联，默认左眼在前，按行排列。固件支持旋转、镜像和交换左右眼。',
    '三轴分别用于底部转向、中间关节和顶部俯仰。SC09 总线与电脑控制串口为两条独立链路。',
  ]
  // Node indices also key saved implementation notes. Preserve the original six.
  modules.push(
    ['视频预览', 'BlazeFace · 人脸定位', '摄像头画面回到电脑，在本地预览并检测人脸位置。', 'lens'],
    ['任务监听', 'Codex / Claude', '接收任务完成事件，保留任务名、来源和原会话入口。', 'strip'],
    ['提醒队列', '状态条与表情分流', '立即更新桌面状态条，按完成顺序排队播放设备表情。', 'queue'],
    ['串口桥', 'Windows COM · 115200', '把表情和动作请求发送至主控，并将回执交回桌面。', 'quiet'],
    ['指令解析', 'R1 · JSON 回执', '识别指令类型，将表情和动作分开处理，再把状态送回电脑。', 'queue'],
    ['表情映射', 'Eyes.h', '读取左右眼图案，将每只眼的 64 个单色像素转换为 36 颗 RGB 灯的亮度。', 'eyes'],
    ['动作控制', 'ServoBus.h', '检查启用状态和标定结果，计算三轴目标位置。首次上电默认禁用动作。', 'clip'],
  )
  specs.push(
    '视频流直接进入 Windows。人脸位置用于跟踪，检测逻辑已做模拟测试，未做实物跟随测试。',
    '产品需求中的事件输入。应用授权与会话内容留在原工具，提醒只需要来源、任务信息和完成状态。',
    '会议模式只更新状态条。即使设备未连接，桌面端也保留任务结果。',
    '基础包内的 FangzaiSerialBridge.exe 负责串口通信。ROBO 以 115200 打开 COM，发送文本指令，接收 JSON。',
    'Controller.h 处理 HELLO、PING、STATUS、EYE_FRAME、NOD 等请求。回执表示指令处理状态，不能证明机械到位。',
    '两幅 8×8 图案分别映射到 6×6。用 24×24 公共网格进行面积平均，支持左右眼互换、旋转与镜像。',
    'NOD 指令改变逻辑轴 3 的目标并回中。UART1 经板上换向电路连接单线总线，默认 1 Mbps。',
  )
  const rationale = {
    1: '镜头和主控共享一根上行数据线，电脑仍可分别识别视频设备与控制串口。需检查同时传输时的稳定性。',
    2: '现有 XIAO ESP32-S3 可分别处理 USB 通信、灯板输出和舵机串口。保留主控可复用现有固件与引脚定义。',
    3: '沿用 OV5693 的独立 USB 视频通路，省去主控转发视频。需在实物上核对视野和前面板开孔。',
    4: '现有面板每眼可显示 36 个像素。保留灯板须转换图案，改成 64 个像素则要重新检查面板空间和供电。',
    5: '三颗 SC09 可以共用一条总线，按 ID 区分。逻辑轴与实际安装位置仍需逐一标定。',
  }
  const scenarios = [
    ['AI 任务提醒', [7, 8, 9, 1, 10, 11, 4], '状态条即时更新，表情经串口发送，最后由双眼灯板显示。'],
    ['视频采集', [3, 1, 6], '摄像头通过集线器传回画面，由电脑处理视频。'],
    ['机身点头', [9, 1, 10, 12, 5], '主控接收点头请求，标定并启用后才会驱动舵机。'],
  ]
  const routes = [
    {
      title: '在主控里转换',
      priority: '保留现有客户端和灯板',
      impact: '主控固件',
      detail: '主控收到 8×8 图案后，按像素覆盖面积换算出每颗灯的亮度。',
      cost: '细线会变暗，需用实物检查能否看清表情。',
      next: '用实物检查左右眼方向和微笑弧度。',
    },
    {
      title: '在电脑上重绘',
      priority: '逐颗控制现有灯板',
      impact: '桌面软件、主控固件',
      detail: '在电脑端重绘 6×6 表情，主控按新的帧格式接收。',
      cost: '需要更新通信协议，同时兼容旧版客户端。',
      next: '验证新旧客户端能否正常切换。',
    },
    {
      title: '换用 8×8 灯板',
      priority: '完整保留 8×8 图案',
      impact: '灯板、机身结构、驱动',
      detail: '每只眼改用 64 颗灯，按原图逐点显示。',
      cost: '需要重新核对安装空间、开孔与功耗。',
      next: '复核灯板尺寸、功耗和驱动。',
    },
  ]
  const patterns = [
    ['微笑', [0, 0, 60, 126, 195, 129, 0, 0], [0, 12, 30, 51, 33, 0]],
    ['眨眼', [0, 0, 0, 0, 255, 126, 0, 0], [0, 0, 0, 63, 0, 0]],
    ['注视', [0, 24, 60, 60, 60, 60, 24, 0], [0, 12, 12, 12, 12, 0]],
  ]
  // Same 24×24 common grid and 14-level rounding as RoboCam/Eyes.h.
  function pixels(face, kind) {
    const source = patterns[face][kind === 1 ? 2 : 1]
    const lit = (x, y) => (source[y] >> (source.length - 1 - x)) & 1
    if (kind !== 0) return source.flatMap((r, y) => source.map((_, x) => lit(x, y)))
    return Array.from({ length: 36 }, (_, i) => {
      let hits = 0
      for (let v = 0; v < 4; v++)
        for (let u = 0; u < 4; u++)
          hits += lit(Math.floor((4 * (i % 6) + u) / 3), Math.floor((4 * Math.floor(i / 6) + v) / 3))
      return Math.floor((hits * 14 + 8) / 16) / 14
    })
  }
  const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
  function dots(face, kind, size, lit, off) {
    const values = pixels(face, kind),
      n = Math.sqrt(values.length),
      pitch = size / n
    return values
      .map(
        (v, i) =>
          `<circle cx="${((i % n) + 0.5) * pitch}" cy="${(Math.floor(i / n) + 0.5) * pitch}" r="${pitch * 0.39}" stroke="none" fill="${v ? lit : off}" opacity="${v ? Math.max(0.16, v) : 1}"/>`,
      )
      .join('')
  }
  let tab = 0,
    scene = -1,
    face = 0,
    pick = 0,
    last,
    traceTimer, simulation
  const log = () => S.archReview?.records || []
  const record = () => log().at(-1)
  const act = (key, text, cls = 'axQuiet') => button('ax-' + key, text, cls)
  const tabs = () =>
    ['系统架构图', '技术方案与硬件选型']
      .map((name, i) =>
        button(
          'ax-tab:' + i,
          I(i ? 'GitBranch' : 'Workflow', 16) + name + (i && !record() ? '<em>1</em>' : ''),
          'vxTab',
        ),
      )
      .join('') +
    '<span></span>' +
    button('doc', I('FileText', 15) + '<b>产品需求文档</b>', 'vxDoc')
  const positions = [
    [0, 5, 8, 238, 485],
    [2, 544, 8, 242, 485],
    [6, 21, 80, 206, 72],
    [7, 21, 181, 206, 72],
    [8, 21, 288, 206, 72],
    [9, 21, 395, 206, 78],
    [3, 294, 72, 182, 88],
    [1, 294, 205, 182, 104],
    [11, 560, 74, 210, 84],
    [10, 560, 215, 210, 84],
    [12, 560, 363, 210, 84],
    [4, 887, 55, 218, 165],
    [5, 887, 318, 218, 175],
  ]
  // Routed edges reflect logical traffic, including two directions on the shared USB connection.
  const wires = [
    [3, 1, 'M385 160V205', 413, 187, 'USB', '视频采集', 'OV5693 的图像走独立 USB 通道，集线器只转发数据。'],
    [
      1,
      6,
      'M294 235 H273 Q261 235 261 223 V128 Q261 116 249 116 H227',
      261,
      101,
      '视频',
      '视频回传',
      'Windows 从摄像头读取图像，在电脑端完成预览与人脸位置检测。',
    ],
    [
      7,
      8,
      'M124 253V288',
      0,
      0,
      '',
      '任务完成事件',
      '状态条立即标记完成，提醒队列按时间排列，用户可返回原会话。',
    ],
    [
      8,
      9,
      'M124 360V395',
      0,
      0,
      '',
      '下发提醒',
      '桌面端保留任务名称，发给设备的是表情数据。会议模式或设备离线时不发送表情。',
    ],
    [
      9,
      1,
      'M227 434 H373 Q385 434 385 422 V309',
      304,
      420,
      'USB-C',
      '控制与回执',
      'Windows 串口桥发送 R1 文本指令，并通过同一通道接收 JSON 回执。',
    ],
    [
      1,
      10,
      'M476 257 H560',
      518,
      244,
      'CDC',
      '主控通信',
      'USB CDC 提供虚拟串口。上位机以 115200 打开串口，主控负责握手、心跳与状态回复。',
    ],
    [
      10,
      11,
      'M665 215V158',
      722,
      192,
      'EYE_FRAME',
      '表情帧',
      'R1 的 EYE_FRAME 为左右眼分别提供 16 个十六进制字符，每只眼表示 64 个单色像素。',
    ],
    [10, 12, 'M665 299V363', 697, 336, 'NOD', '点头指令', '主控检查动作是否启用，未标定时不执行点头。'],
    [
      11,
      4,
      'M770 116 H887',
      828,
      103,
      'D0 · CN1',
      '灯板数据',
      'GPIO1 经板上缓冲连接 CN1，RMT 输出 GRB 数据。默认左眼在前，右眼在后，按行排列。',
    ],
    [
      12,
      5,
      'M770 405 H887',
      828,
      392,
      'D6/D7 · CN2',
      '舵机总线',
      'D6 / GPIO43 与 D7 / GPIO44 分别为 UART1 的 TX 和 RX。板上换向电路接 CN2 单线总线，默认速率 1 Mbps。',
    ],
  ]
  const icons = [
    '<rect x="2" y="4" width="20" height="14" rx="2"/><path d="M8 21h8m-4 0v-3"/>',
    '<rect x="2" y="9" width="20" height="11" rx="2"/><path d="M12 9V3h6M6 14v1m6-1v1m6-1v1"/>',
    '<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3"/>',
    '<rect x="2" y="5" width="20" height="15" rx="3"/><circle cx="12" cy="12.5" r="4"/><path d="M18 8h.1"/>',
    repeat(
      9,
      (i) =>
        `<circle cx="${5 + (i % 3) * 7}" cy="${5 + Math.floor(i / 3) * 7}" r="1.6" stroke="none" fill="currentColor"/>`,
    ),
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v6m-3 3H3m9 3v6m3-9h6"/>',
  ]
  const alternate = [
    {},
    {
      0: '电脑端重绘 6×6 表情，按扩展协议发送。',
      2: '主控接收新的 6×6 帧，同时兼容旧版 8×8 指令。',
      9: '通过扩展协议发送重绘的 6×6 图案，保留原始 R1 支持。',
      10: '识别新旧表情帧，分别交给直传和旧版转换逻辑。',
      11: '新的 6×6 图案直接驱动灯板，旧版表情仍需转换。',
    },
    {
      2: '主控按 8×8 逐点驱动新灯板，不再缩放图案。',
      4: '拟换用两组 8×8 灯板，共 128 颗灯。需复核尺寸、供电和驱动。',
      11: '保留左右眼全部 64 个像素，不缩小原图。',
    },
  ]
  function diagram() {
    const path = scenarios[scene]?.[1] || [],
      decision = record()?.pick
    const groups = [0, 2]
    const group = ([i, x, y, w, h]) =>
      `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="14" class="axArea"/></g>`
    const links = wires
      .map(([a, b, d, x, y, name, title], k) => {
        const index = path.indexOf(a),
          hot = index >= 0 && path[index + 1] === b
        const both = [4, 5, 9].includes(k)
        const label = k === 6 && decision === 1 ? '新帧 / R1' : name
        return `<g data-c="pd-ax-link:${k}" class="axWire ${hot ? 'hot' : ''}" role="button" tabindex="0" aria-label="${title}">
      <path stroke="transparent" fill="none" d="${d}" stroke-width="18"/>
      <path class="axPath" d="${d}" fill="none" stroke="currentColor" stroke-width="1.6" ${both ? 'marker-start="url(#axDir)"' : ''} marker-end="url(#axDir)"/>
      ${label ? `<text x="${x}" y="${y}">${label}</text>` : ''}
      ${k === 5 ? '<text x="518" y="282">JSON</text>' : k === 9 ? '<text x="828" y="432">1 Mbps</text>' : k === 8 ? '<text x="828" y="142">GRB</text>' : ''}
      ${hot ? `<circle class="axPulse" data-order="${index}" r="5" fill="currentColor"></circle>` : ''}</g>`
      })
      .join('')
    const subtitles = [
      'ROBO · Windows',
      'USB Hub',
      'XIAO ESP32-S3',
      'OV5693 · USB',
      decision === 2 ? '拟换用 2 × 8×8' : 'WS2812C · 72 颗',
      'SC09 × 3',
      'BlazeFace 人脸定位',
      'Codex / Claude',
      '状态条 · 表情队列',
      decision === 1 ? '扩展协议 · 6×6' : 'COM · 115200',
      'R1 指令 / JSON 回执',
      decision == null ? '8×8 输入 · 待适配' : ['8×8 → 6×6', '6×6 直传 / 旧版转换', '8×8 逐点输出'][decision],
      '标定检查 · 位置控制',
    ]
    const nodes = positions
      .map(([i, x, y, w, h]) => {
        const outer = groups.includes(i),
          small = i >= 6,
          name = i === 11 && decision === 2 ? '表情输出' : modules[i][0]
        const icon = icons[i]
          ? `<g transform="translate(16 ${outer ? 14 : 17}) scale(.90)" stroke="currentColor" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${icons[i]}</g>`
          : ''
        const extra =
          [
            '',
            '<text class="axPart" x="16" y="82">视频 / 控制分流</text>',
            '',
            '',
            repeat(
              2,
              (j) =>
                `<g transform="translate(${22 + 94 * j} 81)">${dots(0, decision ?? 0, 61, 'var(--axInk)', 'var(--edge)')}</g>`,
            ),
            repeat(
              3,
              (j) =>
                `<text x="16" y="${95 + j * 26}" class="axPart">轴 ${j + 1}　${['底部转向', '中部关节', '顶部俯仰'][j]}</text>`,
            ),
          ][i] || ''
        return `<g class="axUnit ${path.includes(i) ? 'hot' : ''} ${outer ? 'axParent' : ''}" role="button" data-id="${i}" aria-label="${name} · ${subtitles[i]}" data-c="pd-ax-node:${i}" tabindex="0" transform="translate(${x} ${y})">
        <rect width="${w}" height="${outer ? 62 : h}" rx="10" class="${outer ? 'axGroupTitle' : 'axBox'}"/>${icon}
        <text class="axName" x="${small ? 15 : 46}" y="${outer ? 31 : small ? 30 : 34}">${name}</text>
        <text class="axPart" x="16" y="${outer ? 55 : small ? 55 : 60}">${subtitles[i]}</text>${extra}</g>`
      })
      .join('')
    return `<svg class="axDiagram" viewBox="0 0 1110 502" role="group" aria-label="RoboCam 软件、通信与硬件连接">
      <defs><marker id="axDir" orient="auto-start-reverse" markerWidth="9" markerHeight="9" refX="9" refY="4.5" markerUnits="userSpaceOnUse"><path d="M0 0L9 4.5L0 9Z" fill="context-stroke"/></marker></defs>
      ${positions.slice(0, 2).map(group).join('')}${nodes}${links}
      <g transform="translate(887 228)" class="axBridge" tabindex="0" role="button" data-c="pd-ax-eyes" aria-label="查看表情适配方案">
      <rect width="218" height="36" rx="8"/><text x="109" y="23">${record() ? '✓ ' + routes[decision].title : '8×8 → 6×6　待选择'}　›</text></g>
      <text class="axNote" x="996" y="308">逻辑轴 · 实物待标定</text>
      </svg>`
  }
  function mapView() {
    close()
    const running = scene >= 0
    const choice = (key,text,on) => `<button data-c="pd-ax-${key}" aria-pressed="${on}" class="${on ? 'chosen' : ''}">${text}</button>`
    return `<section class="axMap ${scene === 0 ? 'axTask' : ''} ${running ? 'axRunning' : ''}">
      <div class="axModes axSwitch" role="group" aria-label="架构图模式">
        ${choice('mode:0',I('Workflow',15)+'架构模式',!running)}
        ${choice('mode:1',I('Play',15)+'运行模式',running)}
      </div>
      <div class="axGraph">${diagram()}</div>
      <div class="axCaption" aria-live="polite"><span>${scenarios[scene]?.[2] || '点击模块查看选型与功能，点击连线查看传输内容。'}</span></div>
      ${running ? `<div class="axBar"><div class="axSwitch" role="group" aria-label="模拟场景">${scenarios.map(([n],j)=>choice('scene:'+j,n,j===scene)).join('')}</div>
        ${act('trace', I('Play', 14)+'运行模拟','axQuiet')}</div>` : ''}
      </section>`
  }
  // The two existing matrices use a 5 mm pitch. The larger board keeps
  // the optical opening, inside clearance and outside margins fixed.
  const variants = [
    {
      name: '主控转换',
      n: 6,
      benefit: '兼容原有 8×8 表情',
      limit: '细线亮度会降低',
      work: '沿用现有固件',
      part: '现有灯板',
    },
    {
      name: '桌面端重绘',
      n: 6,
      benefit: '逐颗控制灯珠',
      limit: '需要重绘每个表情',
      work: '修改客户端及固件协议',
      part: '现有灯板',
    },
    {
      name: '原生 8×8',
      n: 8,
      benefit: '保留全部 64 个像素',
      limit: '需要更大的安装空间',
      work: '重做灯板、面板及驱动',
      part: '新灯板',
    },
  ]
  let priceOverride = null
  function estimate(i) {
    const { n } = variants[i],
      count = 2 * n * n
    const unit = priceOverride ?? (count >= 80 ? 0.40687 : 0.413885)
    const expansion = (n - 6) * 5
    return { n, count, unit, cost: unit * count, width: 85 + 2 * expansion, height: 40 + expansion }
  }
  const money = (value) => '¥' + value.toFixed(2)
  function boardArt(i) {
    const { n, width: w, height: h } = estimate(i),
      ext = w - 85,
      cx = ext / 2
    const profile = `M0 3L3 0H${30.24 + cx}l3 3v7.77l3 3h13.52l3.36-3.13V3l3-3H${w - 3}l3 3V${h - 3}l-3 3H3l-3-3Z`
    const values = pixels(face, i)
    const eyes = repeat(2, (j) => {
      const x = j ? 56.17 + cx : 3.59,
        y = j ? 3.42 : 3.32
      return `<g transform="translate(${x} ${y})">
        ${repeat(n, (row) => `<path d="M0 ${row * 5}h${(n - 1) * 5}" stroke="#353f4b" stroke-width=".28"/>`)}
        ${values
          .map(
            (v, k) => `<g transform="translate(${(k % n) * 5} ${Math.floor(k / n) * 5})">
        <rect width="3.55" height="3.55" x="-1.775" y="-1.775" rx=".72" fill="#364250" stroke="#465360" stroke-width=".15"/>
        ${v ? `<rect width="3.55" height="3.55" x="-1.775" y="-1.775" rx=".72" fill="#82f1fe" opacity="${Math.max(v, 0.19)}"/>` : ''}</g>`,
          )
          .join('')}</g>`
    })
    return `<svg class="axBoardArt" role="img" aria-label="${variants[i].name}，${patterns[face][0]}，每眼 ${n} × ${n}" viewBox="0 0 116 56">
      <g transform="translate(${(116 - w) / 2} ${(56 - h) / 2})">
        <path d="${profile}" fill="#181e27" stroke="#485465" stroke-width=".42"/>
        <path d="M2 ${h - 5}l3 3h${w - 10}l3-3M5 ${h - 8}h${w / 2 - 15}l2 2h16l2-2H${w - 5}" fill="none" stroke="#3b4755" stroke-width=".35"/>
        ${eyes}
        <g transform="translate(${w / 2} ${h - 10})" fill="#95a4b7"><text text-anchor="middle" font-family="Arial,sans-serif" font-size="2.35" letter-spacing=".2">ROBOCAM</text>
        ${repeat(4, (k) => `<rect x="${-4 + k * 2.25}" y="5.1" width="1.6" height="2.9" rx=".35" fill="#dbb574"/>`)}</g>
      </g></svg>`
  }
  function decisions() {
    const saved = record()?.pick === pick
    const row = (label, render, cls = '') =>
      `<tr class="${cls}"><th scope="row">${label}</th>${variants.map((v, i) => `<td class="${i === pick ? 'selected' : ''}" data-c="pd-ax-pick:${i}">${render(v, i, estimate(i))}</td>`).join('')}</tr>`
    return `<section class="axDecision">
      <div class="axHead"><div><h1>双眼灯板选型</h1><p class="axLead">RoboCam · 桌面端每眼输出 8×8 表情，现有灯板每眼只有 6×6 颗灯。</p></div>
      ${act('bom', I('PartsList', 16) + '用料与估算', 'axBorder')}</div>
      <div class="axSheet">
        <table aria-label="双眼显示方案对比"><colgroup><col class="axLabels"/><col/><col/><col/></colgroup>
        <thead><tr><th scope="col">技术路线</th>
        ${variants.map((v, i) => `<th scope="col" class="${i === pick ? 'selected' : ''}"><button data-c="pd-ax-pick:${i}" aria-pressed="${pick === i}"><span class="axKey">${'ABC'[i]}</span>${v.name}${record()?.pick === i ? '<small>已采用</small>' : !i && !record() ? '<small>推荐</small>' : ''}</button></th>`).join('')}
        </tr></thead>
        <tbody>
        ${row(`<div class="axScenes" role="group" aria-label="表情预览">${patterns.map(([name], i) => `<button aria-pressed="${face === i}" data-c="pd-ax-face:${i}">${name}</button>`).join('')}</div>`, (_, i) => boardArt(i), 'axBoards')}
        ${row('单机灯珠成本', (_, i, e) => `<b class="axPrice">${money(e.cost)}</b>${i === 2 ? `<small>+${money(e.cost - estimate(0).cost)}</small>` : ''}`)}
        ${row('灯板外形', (_, i, e) => `<b>${e.width} × ${e.height} mm</b>${i === 2 ? '<small>估算</small>' : ''}`)}
        ${row('双眼配置', (v, i, e) => `${v.n}×${v.n} / 眼 · 共 ${e.count} 颗`)}
        ${row('显示效果', (v) => v.benefit)}
        ${row('主要限制', (v) => v.limit)}
        ${row('实施改动', (v) => v.work)}
        </tbody></table>
      </div>
      <div class="axBasis"><span>图示同比例 · WS2812C-2020-V6 · ${priceOverride === null ? '按单台用量估算' : '自定单价 ¥' + priceOverride + ' / 颗'}，仅计灯珠费用。</span>
      ${act('editPrice', '调整灯珠单价' + I('ChevronRight', 13))}</div>
      <div class="axFoot">${act('sel-home', I('ArrowLeft', 15) + '整机选型')}${log().length ? act('log', I('History', 15) + '选择记录') : ''}
        <span></span>${saved ? act('sel-home', I('Check', 15) + '已采用方案 ' + 'ABC'[pick] + ' · 查看整机', 'axBorder') : act('apply', '采用方案 ' + 'ABC'[pick] + ' 并更新架构图' + I('ArrowRight', 16), 'axMain')}</div>
    </section>`
  }
  function bill() {
    const a = estimate(0),
      c = estimate(2)
    dialog(
      '用料与估算 · 单台 RoboCam',
      `
      <section class="axEstimate">
      <h4>双眼灯板 · WS2812C-2020-V6</h4>
      ${[a, c].map((e, i) => `<p><b>${i ? 'C' : 'A / B'}</b><span>${e.count} 颗 × ¥${e.unit}</span><strong>${money(e.cost)}</strong></p>`).join('')}
      <div class="axSetPrice"><label for="axPrice">自定含税单价（元 / 颗）</label>
        <input id="axPrice" type="number" min="0" max="9999" step="any" placeholder="按阶梯价" value="${priceOverride ?? ''}"/>
        ${act('quote', '重算', 'main')}${priceOverride !== null ? act('resetQuote', '恢复参考价', 'wide') : ''}</div>
      <p>参考<a href="https://szytsc.com/productdetail/0/1031632" target="_blank" rel="noopener noreferrer">亚泰盈科芯城的含税阶梯价</a>，40 颗起 ¥0.413885，80 颗起 ¥0.40687。自定单价仅用于当前项目试算。未计运费、损耗、PCB、贴装、结构和开发费。</p>
      <h4>哪些部件需要换？</h4>
      <p>A、B 沿用原板。原工程包含 72 颗灯、72 颗 0.1 μF 电容和 1 个 4 针连接器。C 多用 56 颗灯，需要重新布板，外围元件待定。</p>
      <p>三种方案共用 XIAO ESP32-S3、OV5693、USB 集线器和 3 颗 SC09 舵机，不计入灯珠成本。</p>
      <h4>尺寸依据 · RoboCam_Self / LED</h4>
      <p>原 PCB 外框为 85 × 40 mm，相邻灯珠中心距 5 mm。按原间距保留镜头缺口和板边余量，双眼各加两列、两行，整板需加宽 20 mm、加高 10 mm。105 × 50 mm 为布局估算，需核对装配与功耗。</p>
      </section>`,
    )
  }
  const selection = createSelection({
    act,
    draw,
    dialog,
    record,
    estimate,
    boardArt,
    money,
    lights: decisions,
    openLights: (i) => {
      pick = i
    },
  })
  function page() {
    return tab ? selection.page() : mapView()
  }
  function close() {
    cancelAnimationFrame(traceTimer)
    simulation = null
  }
  function mount(startTab) {
    if (last !== S) {
      close()
      last = S
      selection.reset()
      priceOverride = S.hardwareSelection?.ledUnit ?? null
      tab = face = 0
      scene = -1
      pick = record()?.pick ?? 0
    }
    if (startTab != null) {
      selection.reset()
      tab = startTab
    }
  }
  function draw(reset = false) {
    close()
    const panel = $('.vxContent')
    const y = reset ? 0 : panel.scrollTop
    tree()
    panel.scrollTop = y
    updateAssistant(true)
  }
  function dialog(title, html) {
    pop(title, '<div class="axDialog">' + html + '</div>', 'axModal')
  }
  function trace() {
    if (simulation?.svg.isConnected) return simulation.toggle()
    close()
    const svg = $('.axDiagram')
    const caption = $('.axCaption span')
    const [, route, desc] = scenarios[scene]
    if (!svg || !caption) return
    const play = $('[data-c="pd-ax-trace"]')
    const steps = [
      [
        '桌面收到 Codex 或 Claude 的任务完成事件。',
        '状态条立即更新，表情按完成顺序排队。',
        record()?.pick === 1
          ? '电脑重绘 6×6 图案，通过扩展协议发送。'
          : '串口桥将两只眼的 8×8 图案编码为表情帧。',
        '集线器将控制数据转发到主控 USB 串口。',
        '主控识别表情帧，并回传处理状态。',
        [
          '每只眼从 64 个像素转换为 36 颗灯的亮度。',
          '新帧按 6×6 直接输出，旧帧仍执行缩放。',
          '新灯板保留每只眼全部 64 个像素。',
        ][record()?.pick ?? 0],
        '双眼微笑 ' + S.sec + ' 秒后复位，桌面保留任务结果。',
      ],
      ['OV5693 采集视频画面。', 'USB 集线器把图像回传电脑。', '电脑预览画面，并在本地检测人脸位置。'],
      [
        '串口桥发出 NOD 指令。',
        '集线器转发控制数据。',
        '主控识别点头请求。',
        '核对标定和启用状态，计算逻辑轴 3 的位置。',
        '模拟已启用的设备点头后回中。',
      ],
    ][scene]
    const units = svg.querySelectorAll('.axUnit')
    const interval = 1100
    const lastStep = route.length - 1
    const finishAt = lastStep * interval + (scene === 0 ? S.sec * 1000 : interval)
    let pos = 0, prior = -1, since = performance.now(), paused = false, pulse, wire, length
    function frame(now) {
      if (!svg.isConnected || paused) return
      pos += Math.max(0,now-since)
      since = now
      const index = pos >= finishAt ? route.length : Math.min(lastStep, Math.floor(pos/interval))
      if (prior !== index) {
        prior = index
        units.forEach(g => g.classList.toggle('sending', +g.dataset.id === route[index]))
        if (pulse) pulse.style.opacity = 0
        if (index >= route.length) {
          caption.textContent = '模拟完成 · ' + (scene === 0 ? '双眼恢复待机，桌面保留任务结果。' : desc)
          play.innerHTML = I('RotateCcw',14)+'重播'
          simulation = null
          return
        }
        caption.textContent = (index+1)+' / '+route.length+'　'+steps[index]
        pulse = svg.querySelector('.axPulse[data-order="'+index+'"]')
        wire = pulse?.parentNode.querySelector('.axPath')
        length = wire?.getTotalLength()
      }
      if (wire && !reducedMotion.matches) {
        const f = Math.min(1, Math.max(0, (pos/interval-index-.18)/.80))
        const point = wire.getPointAtLength(length*f)
        pulse.setAttribute('cx',point.x)
        pulse.setAttribute('cy',point.y)
        pulse.style.opacity = Math.min(1,f*8,(1-f)*8)
      }
      traceTimer = requestAnimationFrame(frame)
    }
    simulation = {svg, toggle(){
      paused = !paused
      if (paused) cancelAnimationFrame(traceTimer)
      else { since = performance.now(); frame(since) }
      play.innerHTML = paused ? I('Play',14)+'继续' : I('Pause',14)+'暂停'
    }}
    play.innerHTML = I('Pause',14)+'暂停'
    frame(since)
  }
  function panel(i) {
    select(i)
    const [name, part, desc, prdId] = modules[i]
    const proposed = alternate[record()?.pick ?? 0][i]
    const basis = rationale[i] ? '<h4>选型依据</h4><p>' + rationale[i] + '</p>' : ''
    updateAssistant(true)
    dialog(
      name,
      `<small>${proposed ? '原方案 · ' : ''}${part}</small><p>${esc(S.archNotes?.[i] || desc)}</p>${proposed ? '<h4>拟修改</h4><p>' + proposed + '</p>' : ''}${basis}<details><summary>技术接口 · 原始工程</summary><p>${specs[i]}</p></details><h4>关联需求</h4><p>${esc(rowText(prdId) || '待补充')}</p>` +
        (record() && [0, 2, 4, 9, 10, 11].includes(i)
          ? '<h4>表情适配 · 已采用</h4><p>' +
            routes[record().pick].title +
            ' · ' +
            esc(record().reason) +
            '</p>'
          : '') +
        button('archEdit', '编辑实现方式', 'wide') +
        ([0, 2, 4, 9, 10, 11].includes(i) ? act('eyes', '查看表情兼容方案', 'main') : ''),
    )
  }
  function sync() {
    const title = tab ? '表情适配' : modules[current()][0]
    $('#quickChat').innerHTML = portrait(1, 'tiny') + '系统架构师'
    $('#ask').innerHTML = I('Cpu', 15) + '系统架构'
    $('#bar .refs').innerHTML = '<span>' + title + '</span>'
    $('#prompts').innerHTML =
      (!tab ? button('archEdit', '编辑实现方式', 'vxChip') : '') +
      (messages.length && !tab ? act('eyes', '表情适配', 'vxChip') : act('evidence', '技术依据', 'vxChip'))
    if (tab && !selection.showLights()) return selection.sync()
    promptBox.placeholder = tab ? '说说你想保留的部分…' : '补充这个模块的要求…'
    if (!messages.length) {
      thread.classList.remove('greeting')
      if (tab) {
        const tip = [
          '如果手上已有 6×6 灯板，我建议先用 A。它和 B 的灯珠成本相同，都能复用原板。A 已通过固件模拟，切到眨眼看看细线亮度，最后还需用实物确认。',
          '如果你想逐颗控制亮度，可以选 B。它和 A 用同一块灯板，额外工作在桌面端重绘表情，以及让固件同时支持新旧协议。',
          `如果要完整保留 8×8 图案，C 多用 56 颗灯，单台灯珠多花 ${money(estimate(2).cost - estimate(0).cost)}。按原间距，前面板还得多留 20 mm 宽、10 mm 高，先确认装得下。`,
        ][pick]
        thread.innerHTML = response(tip, '', 1)
        return
      }
      const chosen = record() && routes[record().pick]
      const text = chosen
        ? '已更新架构图，采用「' + chosen.title + '」。' + chosen.next
        : '桌面发来 8×8 表情，灯板只有 6×6。建议由主控转换，保留现有软件和灯板。'
      const options = chosen
        ? act('eyes', '查看或更改方案' + I('ArrowRight', 14), 'axAgain')
        : '<div class="axQuestion"><b>你更看重哪一点？</b>' +
          routes
            .map(
              (r, i) =>
                `<button data-c="pd-ax-pick:${i}"><em>${'ABC'[i]}</em>${r.priority}${I('ChevronRight', 14)}</button>`,
            )
            .join('') +
          '</div>'
      thread.innerHTML = response(text, options, 1)
    }
  }
  function answer(q) {
    if (tab && !selection.showLights()) return selection.answer(q)
    let a = ''
    if (tab && /成本|价格|多少钱|预算|贵|便宜/.test(q)) {
      a =
        'A 和 B 共用原板，单台灯珠约 ' +
        money(estimate(0).cost) +
        '。C 多 56 颗，灯珠多花 ' +
        money(estimate(2).cost - estimate(0).cost) +
        '，还要另算重新制板和结构修改的费用。'
    } else if (tab && /尺寸|宽|厚|大小|空间/.test(q)) {
      a =
        '原灯板外框是 85 × 40 mm。按现有 5 mm 间距扩展到 8×8，左右各需多两列，估算外框为 105 × 50 mm。能否装进机身仍需验证。'
    } else if (/测试|验证|实物/.test(q))
      a = '固件已通过软件映射测试。还需要检查实际灯板的左右顺序、亮度与辨识度。'
    else if (/为什么|推荐|比较|区别|方案|兼容|8.?8|6.?6|映射|灯板|表情|客户端|重绘|逐颗/.test(q)) {
      const i = /不换|不改|保留现有/.test(q)
        ? 0
        : /换.*灯板|保留.*8|方案\s*C/i.test(q)
          ? 2
          : /逐颗|重绘|软件适配|方案\s*B/i.test(q)
            ? 1
            : 0
      a = routes[i].title + '。' + routes[i].detail + routes[i].cost
    }
    if (!a && tab) a = '我会把这条补充留在对话里。可以选择对比表中的方案，对比需要改动的部分。'
    if (!a) return false
    postTurn({ q, a, ctx: '表情适配', ids: ['module'], at: Date.now(), rev: S.rev, workspaceEvent: true })
    return true
  }
  function command(key, id) {
    const i = Number(id)
    if (key.startsWith('sel-')) return selection.command(key.slice(4), i)
    switch (key) {
      case 'eyes':
        if (D.open) closePanel()
        tab = 1
        selection.open(3)
        draw(true)
        break
      case 'tab':
        if (D.open) closePanel()
        if (i !== tab || i === 1) {
          selection.reset()
          tab = i
          pick = record()?.pick ?? 0
          draw(true)
        }
        break
      case 'doc':
        closePanel()
        prd.command('pd-doc')
        break
      case 'link': {
        const [a, b, , , , , title, detail] = wires[i]
        const extra =
          i === 6 && record()?.pick === 1 ? '<h4>拟修改</h4><p>增加 6×6 帧，同时保留旧版 R1 表情。</p>' : ''
        dialog(
          title,
          '<small>' +
            modules[a][0] +
            ([4, 5, 9].includes(i) ? ' ↔ ' : ' → ') +
            modules[b][0] +
            '</small><p>' +
            detail +
            '</p>' +
            extra +
            ([6, 8].includes(i) ? act('eyes', '查看表情适配方案', 'main') : ''),
        )
        break
      }
      case 'node':
        panel(i)
        break
      case 'mode':
        if ((scene >= 0) === Boolean(i)) break
        scene = i ? 0 : -1
        draw()
        if (scene >= 0) trace()
        break
      case 'scene':
        scene = i
        draw()
        if (scene >= 0) trace()
        break
      case 'trace':
        trace()
        break
      case 'face':
        face = i
        draw()
        break
      case 'pick': {
        const entering = !tab
        selection.open(3)
        pick = i
        tab = 1
        draw(entering)
        break
      }
      case 'editPrice':
        bill()
        $('#axPrice').focus()
        break
      case 'bom':
        bill()
        break
      case 'quote':
      case 'resetQuote': {
        const input = $('#axPrice')
        if (key === 'quote' && !input.reportValidity()) break
        remember()
        priceOverride = key === 'resetQuote' || input.value === '' ? null : input.valueAsNumber
        S.hardwareSelection = { ...S.hardwareSelection, ledUnit: priceOverride }
        save()
        closePanel()
        draw()
        break
      }
      case 'evidence':
        dialog(
          '技术依据 · RoboCam',
          '<h4>设计需求 · 双眼表情</h4><p>' +
            esc(rowText('eyes') || '待补充') +
            '</p>' +
            '<h4>ROBO 客户端 · R1</h4><p>每眼 8×8 单色，每帧 16 个十六进制字符。灯板为两组 6×6 RGB 点阵。</p>' +
            '<h4>固件 0.1.0 · Eyes.h</h4><p>方案 A 按固件算法在 24×24 公共网格上计算覆盖面积，将亮度映射到 0–14。屏幕预览已归一化，示例表情不代表实物亮度。B、C 为候选方案示意。</p>' +
            '<h4>TESTS.md · 验证范围</h4><p>eye_map_projection 模拟通过。尚未接入实物，需检查左右顺序、安装方向和实际辨识度。</p>' +
            act('doc', '查看产品需求文档', 'wide'),
        )
        break
      case 'apply': {
        if (record()?.pick === pick) break
        remember()
        invalidate()
        const data = (S.archReview ||= {})
        const route = routes[pick]
        ;(data.records ||= []).push({ pick, reason: route.priority, time: stamp(), rev: S.rev })
        selection.reset()
        scene = -1
        snapshot('表情适配 · ' + route.title)
        draw(true)

        break
      }
      case 'log':
        dialog(
          '表情适配 · 选择记录',
          log()
            .slice()
            .reverse()
            .map(
              (r) =>
                '<h4>v' +
                r.rev +
                '　' +
                routes[r.pick].title +
                '</h4><small>' +
                esc(r.time) +
                '</small><p>' +
                esc(r.reason) +
                '</p>',
            )
            .join(''),
        )
        break
    }
  }
  return { amount: selection.amount, page, tabs, tab: () => tab, command, close, mount, sync, answer, modules }
}
