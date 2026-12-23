// Community samples. RoboCam's figures come from this prototype. Every other work, price,
// comment and fit result is written by hand to show the interaction, nothing was calculated.
const outsideStates = ['只有方案', '模拟通过', '做出实物']
const outsideWorks = [
  { id: 'eyes', key: 'eyes', name: '双眼灯板', en: 'Two-eye LED board', module: true, state: 1, facts: ['5 V，一根数据线', '取自 RoboCam'], enFacts: ['5 V, one data line', 'From RoboCam'], find: 'WS2812C 表情 灯珠 提醒' },
  { id: 'power', key: 'main', name: '主控和供电', en: 'Controller and power', module: true, state: 1, facts: ['5 V 输出', '取自 RoboCam'], enFacts: ['5 V output', 'From RoboCam'], find: '电池 IP5306 充电 ESP32-S3' },
  { id: 'knob', key: 'knob', name: '旋钮输入', en: 'Knob input', module: true, state: 2, facts: ['3.3 V，三根线', '取自剪辑旋钮键盘'], enFacts: ['3.3 V, three wires', 'From an editing keypad'], find: '编码器 按键 转动 旋转' },
  { id: 'pivot', key: 'servo', name: '转轴和舵机', module: true, state: 1, facts: ['总线舵机', '取自 RoboCam'], find: '转动 舵机 SC09' },
  { id: 'probe', key: 'probe', name: '温湿度探头', module: true, state: 2, facts: ['3.3 V，I²C', '取自桌面气象站'], find: '温度 湿度 传感器' },
  { id: 'panel', key: 'panel', name: '墨水屏', module: true, state: 1, facts: ['3.3 V，SPI', '取自墨水屏日历'], find: '屏幕 低功耗 显示' },
  { id: 'pump', key: 'pump', name: '小水泵驱动', module: true, state: 2, facts: ['5 V，一根控制线', '取自自动浇花器'], find: '浇水 水泵 植物' },
  { id: 'robo', name: 'RoboCam', en: 'RoboCam', state: 1, facts: ['已知物料 ¥445.95', '5 个模块可取用'], enFacts: ['Known parts ¥445.95', '5 modules to take'], find: '舵机 摄像头 灯珠 提醒 表情 转动 电池' },
  { id: 'pill', name: '七日药盒', state: 2, facts: ['约 ¥86', '3 个模块可取用'], find: '老人 提醒 灯' },
  { id: 'weather', name: '桌面气象站', state: 2, facts: ['约 ¥120', '2 个模块可取用'], find: '屏幕 温度 传感器' },
  { id: 'keys', name: '剪辑旋钮键盘', state: 2, facts: ['约 ¥95', '3 个模块可取用'], find: '按键 编码器 旋钮' },
  { id: 'arm', name: '桌面夹取臂', state: 0, facts: ['待询价', '4 个模块可取用'], find: '舵机 夹爪 机械臂 转动' },
  { id: 'plant', name: '自动浇花器', state: 2, facts: ['约 ¥64', '2 个模块可取用'], find: '水泵 湿度 植物' },
  { id: 'ink', name: '墨水屏日历', state: 1, facts: ['约 ¥150', '2 个模块可取用'], find: '屏幕 低功耗 日历' },
]
// Two sample projects a module can go into. fits: no = why it does not suit, ok = works as it
// is, fix = [what has to be settled, first way, second way].
const outsideTargets = { pill: '七日药盒', weather: '桌面气象站' }
const outsideModules = {
  eyes: { name: '双眼灯板', image: 'eyes', about: '两块灯板拼出眼神，完成时变成笑眼。', specs: [['元件', 'WS2812C，72 颗'], ['接口', '5 V，加一根数据线'], ['已知物料', '¥29.80']],
    pill: { ok: ['5 V 供电可以共用', '主控还有空的数据引脚'], fix: [['前面板没有开口', '开一个窗，居中放', '只留透光薄壁，不开口'], ['72 颗灯全亮很费电', '限制亮度', '只在提醒时点亮']] },
    weather: { ok: ['5 V 供电可以共用', '主控型号相同'], fix: [['屏幕已占满正面', '机身下方加高一截', '缩小屏幕，挤出位置']] } },
  main: { name: '主控和供电', image: 'power', about: '主控板，加上不插线时用的充放电电路。', specs: [['主控', 'XIAO ESP32-S3，¥52.43'], ['充放电', 'IP5306，5 V，最大 2.1 A'], ['电池', '8 × 30 × 40 mm，约 1000 mAh']],
    pill: { ok: ['主控型号相同，固件可以合并'], fix: [['底部放不下电池', '底壳加厚一层', '电池移到侧面'], ['待机电流太小，芯片会自动关断', '定时唤醒一次', '换一颗充放电芯片']] },
    weather: { ok: ['主控型号相同，固件可以合并', '5 V 输出够用'], fix: [['底部放不下电池', '底座加高一层', '电池挂在背面']] } },
  servo: { name: '转轴和舵机', image: 'pivot', about: '头部的转动和点头。', specs: [['元件', 'SC09 总线舵机，3 颗'], ['堵转电流', '每颗约 1.0 A'], ['已知物料', '¥188.79']],
    pill: { no: '药盒转动时药片会移位，也容易碰倒。只想引起注意的话，双眼灯板更合适。', instead: 'eyes' },
    weather: { ok: ['总线接口可以共用'], fix: [['三颗同时堵转约 3 A，供电不够', '限制为每次动一颗', '单独加一路供电'], ['屏幕排线会跟着转', '换成更长的柔性线', '限制转动角度']] } },
  clip: { name: '显示器背夹', image: 'clipm', about: '夹在显示器上沿，里面装主控板。', specs: [['做法', '3D 打印'], ['可装电池', '8 × 30 × 40 mm'], ['费用', '待询价']],
    pill: { no: '药盒要平放着打开，夹在显示器上不方便取药。' },
    weather: { ok: ['可以独立打印'], fix: [['机身底部没有安装孔', '底壳加两个螺丝柱', '用卡扣固定']] } },
  shell: { name: '头部外壳', about: '包住屏幕、灯板和舵机。', specs: [['做法', '3D 打印'], ['费用', '待询价']],
    pill: { no: '这个外壳按 RoboCam 的零件定做，装不下药盒。' }, weather: { no: '这个外壳按 RoboCam 的零件定做，屏幕尺寸对不上。' } },
  knob: { name: '旋钮输入', image: 'knob', from: '剪辑旋钮键盘', about: '转动选择，按下确认。', specs: [['接口', '3.3 V，三根信号线'], ['验证', '做出实物'], ['费用', '约 ¥6']],
    pill: { ok: ['3.3 V 供电可以共用', '引脚够用'], fix: [['盒身没有放旋钮的位置', '右侧加一截', '放到顶面，减少一格药']] },
    weather: { ok: ['3.3 V 供电可以共用', '引脚够用'], fix: [] } },
  probe: { name: '温湿度探头', image: 'probe', from: '桌面气象站', about: '测温度和湿度。', specs: [['接口', '3.3 V，I²C 两根线'], ['验证', '做出实物'], ['费用', '约 ¥12']],
    pill: { ok: ['3.3 V 供电可以共用', 'I²C 接口空着'], fix: [] }, weather: { no: '这个项目里已经有一个了。' } },
  panel: { name: '墨水屏', image: 'panel', from: '墨水屏日历', about: '断电也能保留画面。', specs: [['接口', '3.3 V，SPI'], ['验证', '模拟通过'], ['费用', '约 ¥68']],
    pill: { no: '屏幕比药盒的前面板高，放不下。' },
    weather: { ok: ['3.3 V 供电可以共用', '能替换现在的屏幕'], fix: [['刷新一次要几秒', '降低更新频率', '保留原来的屏幕，另加这一块']] } },
  pump: { name: '小水泵驱动', image: 'pump', from: '自动浇花器', about: '按设定抽水。', specs: [['接口', '5 V，一根控制线'], ['验证', '做出实物'], ['费用', '约 ¥15']],
    pill: { no: '药盒里不该有水。' }, weather: { no: '水泵要接水箱，气象站里没有位置，也会让湿度读数不准。' } },
}
// Where RoboCam's modules sit on its exploded picture: the dot, and the outline that stays lit.
const outsideSpots = {
  eyes: { dot: [35, 31], left: true, shape: ['17% 16%,32% 21%,32% 26%,36% 27.5%,40% 26%,40% 20.5%,54% 24%,54% 41.5%,38% 38.5%,38% 33%,17% 29%'] },
  servo: { dot: [47, 8], shape: ['37% 0,57% 0,56% 15%,53% 15.5%,46% 16%,37% 12%', '61.5% 4%,74% 6%,73.5% 20.5%,61.5% 19%', '20% 64%,38% 64%,38% 80.5%,20% 80.5%'] },
  shell: { dot: [87, 20], shape: ['74% 7%,100% 5%,100% 37%,66% 33%,68% 28%,77% 26%,78% 14%,73.5% 13%'] },
  clip: { dot: [55, 74], shape: ['31% 52%,39% 51.6%,39% 48%,64% 48%,64% 57%,75% 61.5%,72% 100%,33% 100%,34% 84%,38.5% 85%,43% 62%,31% 60%'] },
  main: { dot: [87, 76], shape: ['78% 59%,102% 62%,100% 101%,71.5% 101%,73% 88%'] },
}
const outsideTalk = [['转轴和舵机', 'servo', '这里会转，电池线别从中间过。'], ['双眼灯板', 'eyes', '蓝色调低一点，晚上不刺眼。'], ['显示器背夹', 'clip', '我的显示器上沿有弧度，要加一层软垫。']]
