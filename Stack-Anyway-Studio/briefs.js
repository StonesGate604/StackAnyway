// The task sheet 小栈 hands to a colleague: goal, input, limits, output and the conditions
// for accepting the work. The person's own words stay at the bottom, unedited.
const briefRows = [['goal', '目标'], ['input', '输入'], ['limits', '约束'], ['output', '交付物'], ['check', '验收标准']]
const briefSheets = {
  draw: which => ({
    goal: `画出 RoboCam 的${boardNames[which]}，每一步都能看到`,
    input: `现有 PCB 数据：${rcEngineeringData.pcb[which].chips.length} 个元件和它们的连接关系`,
    limits: `外形 ${boardSizes[which]} mm，两层走线；沿用已有设计，不改元件位置`,
    output: '板框、元件和走线，外加一份检查结果',
    check: '元件都在外形以内；除 GND 外全部接通；写明最窄线距和没法确认的项目',
  }),
  circuit: () => ({ goal: '让用户能查看两块板的走线和供电', input: '主控板和灯板的现有 PCB 数据', limits: '只读，不改走线', output: '电路界面：图层、元件、网络和画布', check: '两块板都能打开；选中元件能看到它连到哪里' }),
  structure: () => ({ goal: '让用户能在现有外壳上直接修改', input: 'RoboCam 的 Fusion v20 装配模型', limits: '先预览，用户确认后才应用', output: '结构界面：选零件、圈选、对比修改前后', check: '能选中单个零件；修改可以对比，也可以放弃' }),
  desktop: () => ({ goal: '做出任务完成时电脑上的提醒', input: `提醒停留 ${S.sec} 秒，以及现在的表情`, limits: '不抢走正在输入的光标；代码是示例，没有编译过', output: '可以运行的提醒预览', check: '点运行能看到提醒出现和收起；位置和样子可以改' }),
  firmware: () => ({ goal: '让用户能看懂并定位固件参数', input: 'RoboCam 的固件源码', limits: '只读快照，改动要在本机编译后联调', output: '固件界面：文件、代码和模拟输出', check: '能找到亮度、角度和接口所在的行' }),
  produce: () => ({ goal: '排出小批量生产的步骤', input: '现有用料清单和零件关系', limits: '还没有真正装过一台，步骤只能当草稿', output: '分步生产计划和要准备的东西', check: '每步写清要做什么；缺的文件单独列出' }),
  energy: () => ({ goal: '估算电池能用多久', input: '电池容量、待机电流、每小时提醒次数和微笑时长', limits: '全部是估算，转换效率按 85%，摄像头不算在内', output: '续航曲线和可以调的数值', check: '改数值后续航跟着变；写明哪些是假设' }),
  parts: () => ({ goal: '比较零件型号和总价', input: '现有用料清单和已知报价', limits: '没有报价的零件标成待询价，不猜价格', output: '选型表和合计', check: '换型号或改数量后，合计跟着变' }),
  stress: () => ({ goal: '判断推一下头部，颈座会不会断', input: '外壳模型和材料的典型强度', limits: '打印件按一半强度算；仿真不代替实测', output: '标在模型上的受力分布', check: '指出最弱的位置；推力可以调' }),
  clash: () => ({ goal: '找出点头时会碰到的地方', input: '外壳模型和固件允许的角度', limits: '按模型计算，没有拿实物验证', output: '每个角度的间隙和碰撞位置', check: '写明从多少度开始碰到' }),
  walls: () => ({ goal: '找出太薄、不好打印的外壳', input: '全部外壳零件的模型', limits: '按设定的最小壁厚判断', output: '每个零件的壁厚和标红的位置', check: '列出低于设定值的零件' }),
  mood: () => ({ goal: '换一个更合适的提醒表情', input: '现在的灯珠图案', limits: '两只眼睛同步，先预览再应用', output: '表情编辑工具', check: '改动能马上在预览里看到' }),
  timing: () => ({ goal: '找出提醒来晚的原因', input: '从任务完成到亮眼的每一步耗时', limits: '弹窗时间是假设值，其余按固件规则仿真', output: '分步耗时和可以调的间隔', check: '指出最慢的一步；调整后能看到总时间变化' }),
  popup: () => ({ goal: '给提醒窗口换一个样式', input: '现在的位置、样子和停留时间', limits: '不抢走正在输入的光标', output: '可以切换的窗口样式', check: '每种样式都能运行预览' }),
}
// A question passed on by subject, without a tool of its own.
const briefTopics = {
  tone: ['换眼睛的灯色，列出连带影响', '固件里写灯色的那一行、灯珠的电流'],
  light: ['把眼睛调到合适的亮度', '固件里的亮度设置'], face: ['改眼睛的图案', '现在的灯珠图案'], power: ['判断现在的供电够不够', '舵机、灯板和主控的电流'],
  runtime: ['估算能用多久', '电池容量和待机电流'], cost: ['算出总价', '用料清单和已知报价'], tilt: ['看清点头能转多大角度', '固件允许的角度范围'], bore: ['改镜头孔的大小', '前面板模型和现在的孔径'],
  inside: ['看清内部怎么装', 'RoboCam 的装配模型'], code: ['找到参数在哪一行', 'RoboCam 的固件源码'], board: ['找到线路接到哪里', '两块板的现有 PCB 数据'],
}
const briefShared = {
  hardware: ['circuit', p => ({ goal: '改供电路径，不插线也能工作', input: `电池 ${p.mAh} mAh，充放电芯片 IP5306`, limits: '芯片最大输出 2.1 A，舵机不能一起动' + (p.limit ? '；' + p.limit : ''), output: '新的供电路径和新增用料', check: '标出新增的线路，核对供电上限' })],
  structure: ['structure', p => ({ goal: p.open ? '找到能放下电池的空位' : `在${p.name}里放下电池`, input: `现有外壳模型，电池 ${p.size.join(' × ')} mm`, limits: '不能碰到其他零件' + (p.limit ? '；' + p.limit : ''), output: '电池位置和需要改的外壳', check: '写明空位尺寸和装配间隙' })],
  firmware: ['firmware', () => ({ goal: '用电池时省电，提醒照常送达', input: '现有固件和新的供电上限', limits: '一次只动一颗舵机，静止时断电', output: '要改的参数和代码位置', check: '最大电流不超过供电上限；改动逐条标出' })],
  arch: ['cost', () => ({ goal: '重算加电池后的单台用料', input: '现有用料清单和新增零件', limits: '没有报价的零件标成待询价', output: '更新后的用料和合计', check: '新增项单独列出，合计能对上' })],
}
// A change to a marked part. Without a size or direction the first job is to find out.
const briefShape = ({ pos, title }) => ({
  goal: title || `看清「${pos}」能不能这样改`, input: `圈选的位置「${pos}」和 RoboCam 的 Fusion v20 装配模型`,
  limits: '只改圈到的零件；先预览，用户确认后才应用', output: title ? '模型上的修改前后对比' : '结论，以及能预览的改法',
  check: title ? '能切换原始和修改后；写明还要在 Fusion 里复核什么' : '说清能改什么、不能改什么',
})
function taskBrief(key, q, { board = 0, spec, plan, shape } = {}) {
  let sheet
  if (shape) sheet = briefShape(shape)
  else if (plan) sheet = briefShared[key]?.[1](plan)
  else if (spec) sheet = { goal: spec.about || spec.name, input: '用户的描述和 RoboCam 的现有数据', limits: '只用现有组件；估算值要标明', output: `「${spec.name}」界面`, check: '能直接操作；待核对的项目单独列出' }
  else if (key === 'draw') sheet = briefSheets.draw(board)
  else if (briefTopics[key]) sheet = { goal: briefTopics[key][0], input: briefTopics[key][1], limits: '没有实测的数值按估算标明；改动先预览', output: '一个可以调整的功能面板和结论', check: '先回答问题，再给出依据' }
  else sheet = briefSheets[key]?.()
  return sheet ? { ...sheet, q } : null
}
// The card shows the goal; the rest opens on request and stays open when the chat redraws.
const openTasks = new Set(), taskId = t => t.goal + '|' + t.q
const taskRows = (t, rows) => `<dl>${rows.map(([k, name]) => `<dt>${name}</dt><dd>${esc(t[k])}</dd>`).join('')}</dl>`
const taskCard = t => `<details class="taskSheet" data-task="${esc(taskId(t))}"${openTasks.has(taskId(t)) ? ' open' : ''}><summary><span><b>任务卡</b><i>${I('ChevronDown', 16)}</i></span>${taskRows(t, briefRows.slice(0, 1))}</summary>${taskRows(t, briefRows.slice(1))}<p>用户原话：${esc(t.q)}</p></details>`
document.addEventListener('toggle', e => {
  const id = e.target.dataset?.task
  if (id) openTasks[e.target.open ? 'add' : 'delete'](id)
}, true)
