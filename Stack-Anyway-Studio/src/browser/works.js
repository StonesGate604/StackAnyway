// Community samples. RoboCam's figures come from this prototype. Every other work, author, count,
// price and fit result is written by hand to show the interaction, nothing was calculated.
export const states = ['只有方案', '模拟通过', '做出实物']
// by and used are samples too. chips: what it runs on. on: the boards it has been tried with.
const S3 = 'ESP32-S3', C3 = 'ESP32-C3', RP = 'RP2040'
const xiao = 'XIAO ESP32-S3', kitC = 'ESP32-S3-DevKitC', mini = 'ESP32-C3 SuperMini', pico = 'Raspberry Pi Pico'
export const boards = { [S3]: [xiao, kitC], [C3]: [mini], [RP]: [pico] }
const own = 'Stack Anyway'
export const works = [
  { id: 'eyes', key: 'eyes', kind: 'module', name: '双眼灯板', state: 1, by: own, used: 64, chips: [S3, C3, RP], on: [xiao], find: 'WS2812C 表情 灯珠 提醒' },
  { id: 'power', key: 'main', kind: 'module', name: '主控和供电', state: 1, by: own, used: 51, chips: [S3], on: [xiao], find: '电池 IP5306 充电' },
  { id: 'knob', key: 'knob', kind: 'module', name: '旋钮输入', state: 2, by: '木一', used: 88, chips: [S3, C3, RP], on: [pico, mini], find: '编码器 按键 转动 旋转' },
  { id: 'pivot', key: 'servo', kind: 'module', name: '转轴和舵机', state: 1, by: own, used: 37, chips: [S3, C3], on: [xiao], find: '转动 舵机 SC09' },
  { id: 'probe', key: 'probe', kind: 'module', name: '温湿度探头', state: 2, by: '阿禾', used: 73, chips: [S3, C3, RP], on: [mini, kitC], find: '温度 湿度 传感器' },
  { id: 'panel', key: 'panel', kind: 'module', name: '墨水屏', state: 1, by: '小北', used: 42, chips: [S3, C3], on: [kitC], find: '屏幕 低功耗 显示' },
  { id: 'pump', key: 'pump', kind: 'module', name: '小水泵驱动', state: 2, by: '阿禾', used: 29, chips: [S3, C3, RP], on: [mini], find: '浇水 水泵 植物' },
  { id: 'robo', kind: 'whole', name: 'RoboCam', state: 1, by: own, used: 128, chips: [S3], on: [xiao], line: '任务做完了，它朝你笑一下', tint: '#232733', find: '舵机 摄像头 灯珠 提醒 表情 转动 电池' },
  { id: 'plant', kind: 'whole', name: '自动浇花器', state: 2, by: '阿禾', used: 96, chips: [C3], on: [mini], tint: '#dcebdc', about: '土干了就浇一点，出门几天也不用托人照看。', cost: '约 ¥64', parts: ['probe', 'pump'], find: '植物 花盆' },
  { id: 'keys', kind: 'whole', name: '剪辑旋钮键盘', state: 2, by: '木一', used: 83, chips: [RP], on: [pico], tint: '#e9def5', about: '剪视频时，左手转旋钮找画面，按键下刀。', cost: '约 ¥95', parts: ['knob'], find: '按键 编码器 旋钮' },
  { id: 'lamp', kind: 'whole', name: '日出唤醒灯', state: 2, by: 'Lin', used: 71, chips: [C3], on: [mini], line: '先天亮，再叫你', tint: '#2b3354', about: '起床前半小时慢慢变亮，用光把人叫醒。', cost: '约 ¥58', parts: ['knob'], find: '台灯 起床 闹钟 夜灯' },
  { id: 'speaker', kind: 'whole', name: '旋钮小音箱', state: 2, by: '小北', used: 57, chips: [S3], on: [kitC], line: '只有一个旋钮', tint: '#f6e0d6', about: '转一下调音量，按一下换台，不用掏手机。', cost: '约 ¥120', parts: ['knob', 'power'], find: '音乐 喇叭 声音' },
  { id: 'feeder', kind: 'whole', name: '定时喂猫机', state: 1, by: 'Lin', used: 46, chips: [S3], on: [xiao], tint: '#d9ebe6', about: '到点放一小份猫粮，吃完了屏幕会笑。', cost: '约 ¥140', parts: ['pivot', 'eyes'], find: '宠物 猫粮 舵机' },
  { id: 'timer', kind: 'whole', name: '番茄钟', state: 2, by: '木一', used: 39, chips: [RP], on: [pico], tint: '#f9dedb', about: '转一下开始二十五分钟，时间到了轻轻响一声。', cost: '约 ¥45', parts: ['knob'], find: '计时 专注' },
  { id: 'ink', kind: 'whole', name: '墨水屏日历', state: 1, by: '小北', used: 34, chips: [S3], on: [kitC], tint: '#ece5d8', about: '每天早上换一页，平时不亮也不耗电。', cost: '约 ¥150', parts: ['panel'], find: '屏幕 低功耗 日历' },
  { id: 'kit-eyes', kind: 'kit', name: '会眨眼的提醒灯', by: own, used: 112, chips: [S3], on: [xiao], line: '一块主控，两块灯板', tint: '#dde6fb', about: '让两块灯板眨眨眼，再接上你想收到的提醒。', parts: ['eyes'], list: ['XIAO ESP32-S3 主控 1 块', '双眼灯板 1 组', '杜邦线 3 根', 'USB-C 数据线 1 根'], first: ['接上电源、地线和一根数据线', '烧录示例程序，看到眨眼', '改成你想要的表情'], find: '灯珠 表情 新手' },
  { id: 'kit-air', kind: 'kit', name: '看得见的温湿度', by: own, used: 90, chips: [C3], on: [mini], line: '测一测房间，写在墨水屏上', tint: '#dcebe4', about: '量出房间的温度和湿度，显示在不发光的屏幕上。', parts: ['probe', 'panel'], list: ['ESP32-C3 SuperMini 主控 1 块', '温湿度探头 1 个', '墨水屏 1 块', '杜邦线 10 根'], first: ['先接探头，在电脑上看到读数', '再接墨水屏，显示一行字', '把读数写到屏幕上'], find: '传感器 屏幕 新手' },
  { id: 'kit-knob', kind: 'kit', name: '一个旋钮管电脑', by: own, used: 67, chips: [RP], on: [pico], line: '转一转调音量，按一按静音', tint: '#e9e0f4', about: '插上电脑就能用，先调音量，再换成你常用的操作。', parts: ['knob'], list: ['Raspberry Pi Pico 主控 1 块', '旋钮输入 1 个', '按键 4 个', '杜邦线 8 根'], first: ['接旋钮，在电脑上看到转动方向', '让电脑把它认成键盘', '给每个按键派一件事'], find: '键盘 按键 新手' },
]
// Short lessons. Every picture is taken from this prototype, and each ends in the example it shows.
export const lessons = [
  { id: 'talk', name: '从一句困扰开始', about: '不用先想好方案，说说哪里不方便就行。', go: '打开示例，自己说一遍', find: '新手 白板 便签',
    steps: [['写一句最近的困扰', '在主页的输入框里，像跟朋友抱怨一样写下来。'], ['看小栈把它画出来', '白板上会出现几张便签，说清楚事情卡在哪一步。'], ['回答它的问题', '每答一次，白板就多一点。想改哪张便签，直接点开改。']] },
  { id: 'power', name: '说一句话，改整台机器', about: '结构、电路、固件和成本会一起改。', go: '打开示例，看它怎么改', find: '工作台 电池 修改',
    steps: [['说清楚想要的结果', '例子里说的是「加电池，不连电脑也能用」，没有说怎么做。'], ['看几位专家分头改', '左上角可以切换结构、电路和固件，看每个人改了什么。'], ['觉得不对就直说', '比较「原始」和「修改后」，哪里不对直接告诉小栈，满意再应用。']] },
  { id: 'robo', name: '看懂一台做完的机器', about: '从想法、零件到能交出去的文件。', go: '打开 RoboCam', find: '工作台 交付 导出',
    steps: [['转一转整机', '在工作台拖动模型，点一个零件看它的尺寸和用途。'], ['翻回最初的想法', '白板上留着当时的困扰、试过的方案和做决定的理由。'], ['导出能交出去的文件', '交付里有演示、装配说明和生产资料，每一份都能直接导出。']] },
  { id: 'take', name: '把别人的模块放进来', about: '先看合不合适，再决定怎么改。', go: '去社区拿一个模块', find: '社区 模块 版本',
    steps: [['选好自己的项目', '在社区右上角选一个项目，每个模块会写明要改几处。'], ['决定怎么改', '每处给两种做法。拿不准就先记成待办。'], ['放进去，存成新版本', '原来的版本不会动，不满意随时撤回。']] },
]
// What the sample projects need before a module fits. fits: no = why it does not suit, ok = works as it
// is, fix = [what has to be settled, first way, second way].
export const modules = {
  eyes: { name: '双眼灯板', image: 'eyes', about: '两块灯板拼出眼神，完成时变成笑眼。', specs: [['元件', 'WS2812C，72 颗'], ['接口', '5 V，加一根数据线'], ['已知物料', '¥29.80']],
    pill: { ok: ['5 V 供电可以共用', '主控还有空的数据引脚'], fix: [['前面板没有开口', '开一个窗，居中放', '只留透光薄壁，不开口'], ['72 颗灯全亮很费电', '限制亮度', '只在提醒时点亮']] },
    weather: { ok: ['5 V 供电可以共用', '主控型号相同'], fix: [['屏幕已占满正面', '机身下方加高一截', '缩小屏幕，挤出位置']] },
    arm: { ok: ['5 V 供电可以共用'], fix: [['关节上没有平面可以装', '装在底座正面', '夹爪旁加一块小支架']] } },
  main: { name: '主控和供电', image: 'power', about: '主控板，加上不插线时用的充放电电路。', specs: [['主控', 'XIAO ESP32-S3，¥52.43'], ['充放电', 'IP5306，5 V，最大 2.1 A'], ['电池', '8 × 30 × 40 mm，约 1000 mAh']],
    pill: { ok: ['主控型号相同，固件可以合并'], fix: [['底部放不下电池', '底壳加厚一层', '电池移到侧面'], ['待机电流太小，芯片会自动关断', '定时唤醒一次', '换一颗充放电芯片']] },
    weather: { ok: ['主控型号相同，固件可以合并', '5 V 输出够用'], fix: [['底部放不下电池', '底座加高一层', '电池挂在背面']] },
    arm: { ok: ['主控型号相同，固件可以合并'], fix: [['三个关节一起动，电池供不上', '一次只动一个关节', '继续插线，电池只作备用']] } },
  servo: { name: '转轴和舵机', image: 'pivot', about: '头部的转动和点头。', specs: [['元件', 'SC09 总线舵机，3 颗'], ['堵转电流', '每颗约 1.0 A'], ['已知物料', '¥188.79']],
    pill: { no: '药盒转动时药片会移位，也容易碰倒。只想引起注意的话，双眼灯板更合适。', instead: 'eyes' },
    weather: { ok: ['总线接口可以共用'], fix: [['三颗同时堵转约 3 A，供电不够', '限制为每次动一颗', '单独加一路供电'], ['屏幕排线会跟着转', '换成更长的柔性线', '限制转动角度']] },
    arm: { ok: ['总线接口相同', '底座能当转台用'], fix: [['夹爪伸远时力臂更长', '缩短前臂', '换力矩更大的舵机']] } },
  clip: { name: '显示器背夹', image: 'clipm', about: '夹在显示器上沿，里面装主控板。', specs: [['做法', '3D 打印'], ['可装电池', '8 × 30 × 40 mm'], ['费用', '待询价']],
    pill: { no: '药盒要平放着打开，夹在显示器上不方便取药。' },
    weather: { ok: ['可以独立打印'], fix: [['机身底部没有安装孔', '底壳加两个螺丝柱', '用卡扣固定']] },
    arm: { no: '夹取臂要稳稳放在桌面上，夹在显示器上会晃。' } },
  shell: { name: '头部外壳', about: '包住屏幕、灯板和舵机。', specs: [['做法', '3D 打印'], ['费用', '待询价']],
    pill: { no: '这个外壳按 RoboCam 的零件定做，装不下药盒。' }, weather: { no: '这个外壳按 RoboCam 的零件定做，屏幕尺寸对不上。' },
    arm: { no: '这个外壳按 RoboCam 的零件定做，装不下关节。' } },
  knob: { name: '旋钮输入', image: 'knob', from: '剪辑旋钮键盘', about: '转动选择，按下确认。', specs: [['接口', '3.3 V，三根信号线'], ['验证', '做出实物'], ['费用', '约 ¥6']],
    pill: { ok: ['3.3 V 供电可以共用', '引脚够用'], fix: [['盒身没有放旋钮的位置', '右侧加一截', '放到顶面，减少一格药']] },
    weather: { ok: ['3.3 V 供电可以共用', '引脚够用'], fix: [] },
    arm: { ok: ['3.3 V 供电可以共用', '引脚够用', '底座顶面有位置'], fix: [] } },
  probe: { name: '温湿度探头', image: 'probe', from: '自动浇花器', about: '测温度和湿度。', specs: [['接口', '3.3 V，I²C 两根线'], ['验证', '做出实物'], ['费用', '约 ¥12']],
    pill: { ok: ['3.3 V 供电可以共用', 'I²C 接口空着'], fix: [] }, weather: { no: '这个项目里已经有一个了。' },
    arm: { no: '可以接上，但夹取臂用不到温湿度。' } },
  panel: { name: '墨水屏', image: 'panel', from: '墨水屏日历', about: '断电也能保留画面。', specs: [['接口', '3.3 V，SPI'], ['验证', '模拟通过'], ['费用', '约 ¥68']],
    pill: { no: '屏幕比药盒的前面板高，放不下。' },
    weather: { ok: ['3.3 V 供电可以共用', '能替换现在的屏幕'], fix: [['刷新一次要几秒', '降低更新频率', '保留原来的屏幕，另加这一块']] },
    arm: { ok: ['3.3 V 供电可以共用'], fix: [['底座放不下整块屏幕', '立在底座旁边', '换一块小的']] } },
  pump: { name: '小水泵驱动', image: 'pump', from: '自动浇花器', about: '按设定抽水。', specs: [['接口', '5 V，一根控制线'], ['验证', '做出实物'], ['费用', '约 ¥15']],
    pill: { no: '药盒里不该有水。' }, weather: { no: '水泵要接水箱，气象站里没有位置，也会让湿度读数不准。' },
    arm: { no: '水泵要接水箱，和夹取零件无关。' } },
}
// Where RoboCam's modules sit on its exploded picture: the dot, and the outline that stays lit.
export const spots = {
  eyes: { dot: [35, 31], left: true, shape: ['17% 16%,32% 21%,32% 26%,36% 27.5%,40% 26%,40% 20.5%,54% 24%,54% 41.5%,38% 38.5%,38% 33%,17% 29%'] },
  servo: { dot: [47, 8], shape: ['37% 0,57% 0,56% 15%,53% 15.5%,46% 16%,37% 12%', '61.5% 4%,74% 6%,73.5% 20.5%,61.5% 19%', '20% 64%,38% 64%,38% 80.5%,20% 80.5%'] },
  shell: { dot: [87, 20], shape: ['74% 7%,100% 5%,100% 37%,66% 33%,68% 28%,77% 26%,78% 14%,73.5% 13%'] },
  clip: { dot: [55, 74], shape: ['31% 52%,39% 51.6%,39% 48%,64% 48%,64% 57%,75% 61.5%,72% 100%,33% 100%,34% 84%,38.5% 85%,43% 62%,31% 60%'] },
  main: { dot: [87, 76], shape: ['78% 59%,102% 62%,100% 101%,71.5% 101%,73% 88%'] },
}
