// The script is a reconstruction. The source IDs resolve to the original
// study, while all decisions, captions and connections are native canvas items.
function boardStudy(base, ids) {
  const chapters=['最初的困扰','对照用户旅程','比较提醒方式','安装与动作','表情与材质','桌面端取舍','连续完成与异常','首版范围','产品定义','交互故事板','桌面与手势','核对与交接']
  const turns=[], extras=[], links=[], moves=new Map()
  const yellow='#ffe182',rose='#ffb8a8',blue='#aed7ff',mint='#a9eac9',lilac='#d8c4ff'
  const summary='348:626'
  const topic=['problem','cases','directions','look','look','desktop','flow','brief','requirements','flow','desktop','requirements']
  const point=(id,x,y)=>moves.set('idea-'+id,{x,y})
  const item=(id,x,y,w,text,props)=>extras.push({id:'idea-'+id,x,y,w,title:text.split('\n')[0],text,
    type:'textnode',sheetGroup:'design',weight:2,...props})
  const title=(id,y,text)=>item(id,0,y,id==='forms'?495:1100,text,{heading:true,size:1.42})
  const note=(id,x,y,heading,text,color=yellow,w=368)=>item(id,x,y,w,text,{type:'sticky',title:heading,simple:true,form:'titledNote',color})
  const box=(id,x,y,w,text,color=mint)=>item(id,x,y,w,text,{type:'shape',form:'rect',h:90,color})
  const line=(a,b,from=1,to=3,kind='实现')=>links.push(['idea-'+a,'idea-'+b,from,to,kind,''])
  const down=(a,b)=>line(a,b,2,0)
  const ref=(id,x,y,w,h,label,why)=>item(id,x,y,w,'',{type:'picture',title:label,photo:id,src:'guide:'+id,
    gh:h,guide:true,referenceCard:true,intentNote:why,weight:1})
  const say=(chapter,label,q,a,add,keep='',source='',props={})=>turns.push({
    chapter,label,q,a,add:ids(add),keep:ids(keep),source,topic:topic[chapter-1],...props
  })
  function use(i,chapter,props={}){
    turns.push({...base[i-1],chapter,topic:topic[chapter-1],...props})
  }

  use(1,1)
  use(2,1,{source:'7:60',a:'先把“能看到结果”和“留在当前窗口”放在一起。我把它们标成必须满足，接下来用它们筛选方案。'})
  const options=[
    ['camera','会议助手','自动构图、跟随和补光。\n视频时保持人像居中。','开会时有用','解决了取景问题，\n写作时却还会错过结果。'],
    ['watch','任务伙伴','观察多个 AI 会话，\n只在我需要时提醒。','符合写作场景','能看到任务结果，\n同时留在当前窗口。'],
    ['coach','工作助手','管理日程、久坐提醒，\n帮我安排专注时间。','有另一种打扰','定时提醒有帮助，\n但不知道任务何时完成。']
  ]
  options.forEach(([k,label,body,why,reason],i)=>{
    note(k,474*i,646,label,body,lilac)
    note(k+'-test',474*i,922,why,reason,i===1?mint:rose)
    line('focus',k,2,0,'关联')
    down(k,k+'-test')
    down(k+'-test','choose')
  })
  box('choose',362,1206,610,'先看任务伙伴 · 哪些时刻值得打断我？')
  say(1,'展开三个产品方向','如果做一个桌面助手，除了提醒，还能帮我做什么？',
    '先摊开三个方向。开会时帮你入镜，写作时替你盯任务，或者帮你管理工作节奏。用刚才那次写作试一遍，哪一个能少切一次窗口？',
    'camera watch coach','focus','7:20')
  say(1,'用写作情境筛选','我现在不需要它管我的时间。我想把注意力留在文档里。','把三个想法放回写作场景，只有任务伙伴能知道工作何时完成。先拿它去走几条真实任务路径，另外两张留在上面。',
    'camera-test watch-test coach-test choose','focus camera watch coach','7:60',{park:'camera coach'})
  title('journey-q',1465,'同样是等待，什么时候需要我？')
  const cases=[
    ['chain','75:9','跨应用任务','我让 Codex 找参考，Claude 做网页，再到浏览器检查。每换一个工具都要通知我吗？',
     '我把长任务拆成三个节点。切换工具时让它继续，等到有预览可以看了，再通知你。',
     '跨应用｜交代目标','找一组设计参考，\n照着做出网页。','后台继续','生成页面，打开浏览器\n检查，再修正。','有结果可看','预览可用时提醒我，\n不用播报每一步。'],
    ['away','93:2','离开工位','如果我起身去拿杯咖啡呢？','你不在屏幕前，表情很容易错过。普通修正继续做，两个方向需要你选时才暂停。回来后还得找得到结果。',
     '离开工位｜人不在','交代优化目标，\n暂时离开电脑。','出现两种方向','普通问题继续修，\n风格分歧等我选。','回来能接上','留下两个方向的对比，\n等我回来再选。'],
    ['risk','98:2','覆盖前审批','要是它准备覆盖我原来的配置呢？这个得先问我。','这个节点需要你授权。我把它从“已完成”里分出来，保留恢复点，再让你看改动、决定是否覆盖。',
     '覆盖配置｜有风险','我还在写文档，\n配置即将被覆盖。','先停在覆盖前','保留恢复点，列出差异\n和可能受影响的内容。','等我来决定','确认后再继续，\n拒绝时保留原文件。'],
    ['meet','100:2','会议后恢复','还有一种，我被会议打断，回来根本记不住刚才做到哪了。','这次要留下断点。会前记住做到哪，会后只展示已完成、卡住的地方和下一步。',
     '会议打断｜暂离','五分钟后要开会，\n页面还没改完。','记下断点','保存已改文件、未解决\n的问题和下一步。','会后恢复','先给简短回顾，\n再从断点接着做。']
  ]
  cases.forEach(([k,source,label,q,a,...cells],i)=>{
    const y=1568+222*i
    for(let j=0;j<3;j++)note(k+j,474*j,y,cells[j*2],cells[j*2+1],[blue,lilac,[mint,yellow,rose,blue][i]][j])
    line(k+0,k+1);line(k+1,k+2)
    say(2,label,q,a,(i?'':'journey-q ')+k+'0 '+k+'1 '+k+'2',i?cases[i-1][0]+'0 '+cases[i-1][0]+'2':'choose',source,{journey:['F04','F06','F07','F08'][i]})
  })
  box('scope',322,2496,682,'先解决「有结果可以看了」 · 审批和恢复单独处理')
  down('choose','journey-q');down('meet1','scope')
  say(2,'分清三种提醒','这几件事不要混在一起。先解决我写东西时错过结果的问题。',
    '那就先做完成提醒。审批需要明确授权，会后要恢复上下文，这两种都不能用一个笑脸代替。','scope','journey-q chain0 chain2 meet0 meet2','7:20')
  title('remind',2590,'怎样提醒，才不打断我？')
  use(3,3,{add:ids('remind toast bar'),keep:ids('scope'),source:'7:20'})
  use(4,3,{keep:ids('scope toast bar'),park:'toast'})
  title('signal-q',3235,'余光里，什么信号刚刚好？')
  note('voice',0,3337,'语音播报','不用抬头也能听到，\n但会打断写作和通话。',rose)
  note('lamp',474,3337,'灯光','能看见状态变化，\n却要记住颜色的含义。',yellow)
  note('gaze',948,3337,'眼神与动作','让人注意到变化，\n具体内容交给状态条。',mint)
  down('both','signal-q')
  say(3,'对照声音、光和表情','为什么不直接亮个灯，或者念出来？','读出来会打断你，灯光需要记颜色。先试一个不用听、也不用记的动作。你平时的视线落在哪里？',
    'signal-q voice lamp gaze','both','7:60')

  point('scene',0,3635)
  note('sight',470,3669,'工位上的限制','视线落在屏幕上方。\n桌面留给键盘和手。',blue)
  note('edge',948,3669,'放在上沿试试','和视频摄像头共用位置，\n夹座不能压住画面。',yellow)
  line('scene','sight');line('sight','edge');down('gaze','edge')
  use(5,4,{add:ids('scene sight edge'),keep:ids('voice lamp gaze'),source:'20:10',
    a:'我把工位照片放在三种信号下面。视线经常经过屏幕上沿，正好可以和摄像头共用位置。怎么固定才不挡屏幕？'})

  // Compare one physical question at a time. References keep their original
  // photo keys for the board editor and belong to the same topic as the notes.
  title('why-new',3995,'先定放置方式，再看怎么动')
  function compare(chapter,y,key,label,q,a,photos,decision,text,color,prev='',source='358:324'){
    photos.forEach(([id,name,why],i)=>ref(id,i*318,y,286,186,name,why))
    note(key,966,y+40,decision,text,color,385)
    const names=photos.map(p=>p[0]).join(' ')
    line(photos[2][0],key,1,3,'关联')
    say(chapter,label,q,a,(key==='mount-pick'?'why-new ':key==='eyes-pick'?'eyes-q ':'')+names+' '+key,prev,source)
  }
  compare(4,4095,'mount-pick','比较夹装和折叠','给我看几种上沿固定和折叠的做法。',
    '夹装能让底座留在屏幕上，折叠相机更适合收纳。我们先留夹座，转轴的位置要给走线留空间。',
    [['V13','Logitech IRIS','看背夹和走线'],['V14','IPEVO','看折叠转轴'],['V15','支撑相机','看支撑面的位置']],
    '夹座固定','优先看屏幕遮挡。\n夹紧后还要能调俯仰。',yellow,'edge','358:466')
  compare(4,4455,'tilt-pick','比较转轴和体量','机身能不能抬头看我？想看看转轴怎么藏。','投影仪把转轴留在底座，耳机把它藏在分件处。相机还得留出镜头位置。先分开考虑固定夹座和活动机身。',
    [['V16','方形相机','看镜头和底座比例'],['V09','Bini 投影仪','看机身如何俯仰'],['V10','ASTRO 耳机','看转轴和分件线']],
    '夹座和机身分开','底座留在原位，\n让头部有转动余量。',blue,'mount-pick','358:328')
  compare(4,4815,'neck-pick','推演抬头动作','如果要有那种看向我的感觉，脖子一定要很明显吗？','我把短颈、外露关节和多关节放在一起。关节越多，需要让出的空间越多。只做提醒的话，值得让镜头也转过去吗？',
    [['V07','VU Home Robot','看短颈和抬头姿态'],['V08','机械臂','看关节的活动范围'],['V12','Galbot H1','看多关节占用的空间']],
    '提醒还是跟拍？','转头能吸引注意，\n也会改变视频取景。',rose,'tilt-pick','358:365')
  compare(4,5175,'cover-pick','分开镜头与表情','开视频时别改构图。镜头盖上以后，我还想看得见它的眼睛。',
    '我只借用上沿和面板分层的关系。让镜头与眼睛各占一块位置，再验证遮挡件会不会盖住表情。',
    [['V17','Tiny Bot','看头戴部件与脸屏'],['V18','Blossom 音箱','看上下分件留缝'],['V11','Wello','看头部和身体的朝向']],
    '视频时取景稳定','表情独立变化。\n遮挡镜头时要能看见眼睛。',mint,'neck-pick','358:428')
  title('eyes-q',5475,'离远一点，还能读懂表情吗？')
  compare(5,5645,'eyes-pick','提取眼神参考','不要照搬它的外壳。我只想让眼睛看起来有情绪。',
    '这三张都用很少的线条。取第一张的明暗对比，第二张的弧线，再用第三张检查眼距。外轮廓先放一边。',
    [['V01','MOCHI','只取深底上的亮眼'],['V02','白色圆脸机器人','只看微笑的弧度'],['V03','NOMI','看眼距与留白']],
    '只借眼神','黑色面板留出反差，\n用眼睛的形状表达状态。',yellow,'cover-pick','358:435')
  turns.at(-1).region=['只借眼神','V01 V02','只参考明暗与弧线，不沿用外壳和配色。']
  compare(5,6005,'face-pick','比较表情读法','两个圆环也像眼睛，为什么选弧线？','圆环和符号都可以试。先让待机和完成的轮廓差得足够大，拿到实际观看距离再验证。',
    [['V04','AI Rabbit','符号能否直接读懂'],['V05','Beaner','环形眼睛的识别度'],['V06','ROBOC','双眼占面板的比例']],
    '先拉开轮廓差异','直眼和弯眼做一组。\n远看能分辨才算通过。',blue,'eyes-pick','358:434')
  compare(5,6365,'color-pick','比较配色','屏幕上沿已经很显眼了，外壳还要强调色吗？','把撞色、局部点色和侧面强调色并排看。先让正面只突出表情，外壳配色留给下一轮。',
    [['V19','蓝绿撞色','看色块边界'],['V20','耳机充电盒','只取局部点色'],['V23','Rabbit R1 手表','看侧面的强调色']],
    '正面少一点颜色','先看眼神是否清楚，\n不把参考色定成成品色。',lilac,'face-pick','358:475')
  compare(5,6725,'finish-pick','比较表面与分件','侧面能不能用织物，或者做一排孔？','织物、开孔、分件线都能改变侧面观感。先把孔阵画在侧面，材质与开孔用途留待结构验证。',
    [['V21','织物音箱','看软硬表面交界'],['V22','打孔面板','看孔距与边距'],['V24','音箱造型草图','看外壳如何分件']],
    '正面留给表情','侧面试孔阵，\n材料和工艺还没定。',mint,'color-pick','358:498')
  for(const [a,b] of [['edge','mount-pick'],['mount-pick','tilt-pick'],['tilt-pick','neck-pick'],['neck-pick','cover-pick'],['cover-pick','eyes-pick'],['eyes-pick','face-pick'],['face-pick','color-pick'],['color-pick','finish-pick']])down(a,b)
  // Same visual ingredients, three distinct ways to attract attention.
  title('forms',7115,'把参考拆开重组，哪一种更合适？')
  const forms=[['post','桌面摆件','抬头时容易察觉，\n但要留一块桌面。'],['pivot','转头摄像头','不占桌面，转头提醒时\n可能改变视频构图。'],['fixed','固定夹座＋表情','留在屏幕上沿，\n只改变眼神。']]
  forms.forEach(([k,name,body],i)=>{
    const x=i*474
    const part=(id,dx,dy,w,h,color,form='rect')=>item(k+id,x+dx,dy,w,'',{title:name,type:'shape',form,h,color,group:'concept-'+k,heading:true})
    part('-base',i===0?58:88,7429,i===0?242:182,30,'#9dabc1')
    part('-neck',i===0?155:148,i===0?7335:7375,i===0?50:62,i===0?94:54,i===1?yellow:blue,i===1?'round':'rect')
    const y=i===0?7215:7255
    part('-head',54,y,252,120,'#30343e')
    if(i===2){
      const arc=Array.from({length:19},(_,j)=>[Math.round(4+54*j/18),Math.round(30-23*Math.sin(j*Math.PI/18))]).join(' ')
      for(const [id,dx] of [['-left',92],['-right',206]]){
        item(k+id,x+dx,y+48,64,'',{title:name,type:'stroke',h:36,points:arc,color:mint,group:'concept-'+k,heading:true})
      }
    }else{
      for(const [id,dx] of [['-left',i?85:118],['-right',i?182:220]]){
        part(id,dx,y+39,80,172,mint,'round')
        extras.at(-1).size=.25
      }
    }
    note(k,x,7535,name,body,i===2?mint:yellow)
    down(k,'selection')
  })
  const assemblies=forms.flatMap(([k])=>['-base','-neck','-head','-left','-right',''].map(part=>k+part)).join(' ')
  box('selection',338,7837,670,'固定夹座，优先验证远看能分辨的表情')
  say(5,'组合三个方向','把刚才那些参考拼起来看看。摆在桌上、夹在屏幕上，感觉会差多少？','左边用底座和短颈，中间用转轴，右边把动作留给表情。三组都能直接拆开改。试想一下，你正在共享屏幕，后台任务突然完成了。','forms '+assemblies,'','358:324')
  say(5,'圈出要保留的方向','选右边。镜头先别动，眼神只借刚才那两张。','我圈出了固定夹座方案。另两种留在画布上，先退出本轮参考。镜头不动和远看能辨认，作为接下来的约束。','selection','forms '+assemblies,'358:435',{park:'post pivot',region:['概念 C · 只动眼睛','fixed-base fixed-neck fixed-head fixed-left fixed-right','先验证静态取景下的完成提醒'],checkpoint:'外观筛选 · 固定夹座与表情'})
  use(7,5,{keep:ids('selection')})
  use(8,5,{keep:ids('idle idle-label selection')})
  point('expression',932,8501)
  down('selection','idle');down('selection','smile');line('smile','expression',2,0)

  // Bring back the larger desktop proposal before rejecting it. Only the
  // original UI studies are pictures. The comparison and flow are editable.
  title('hub-q',8815,'要不要再做一个管理所有任务的工作区？')
  ref('F13',0,8915,370,210,'桌面端入口','新建、打开、临时任务')
  ref('F14',478,8915,370,210,'第一版工作区','项目、文件、对话放在一起')
  ref('F15',956,8915,370,210,'任务完成页','在这里查看和交付结果')
  line('F13','F14');line('F14','F15')
  say(6,'还原完整工作区','也许我需要一个集中管理 AI 的地方？先看看做全了会是什么样。',
    '从新建项目到查看结果，我把原来的三张稿串起来了。这能集中管理文件和任务，但你已经在 Codex 里开了一个项目。还愿意再建一次吗？',
    'hub-q F13 F14 F15','','190:86')
  ref('F16',0,9275,370,208,'改版后的工作区','调整布局，仍有独立工作区')
  note('repeat',478,9331,'重复的工作','同一任务要在两个地方\n找项目、找对话。',rose)
  note('need',956,9331,'我真正需要的','知道哪个任务完成了，\n点一下就回到原会话。',yellow)
  line('F16','repeat',1,3,'冲突');line('repeat','need');down('F13','F16')
  say(6,'质疑重复入口','不想。换个布局也一样，我不想为了看结果再开一个软件。','那就保留原应用里的项目和历史。桌面端只接收状态，并记住每项任务对应哪一段会话。','F16 repeat need','F13 F14 F15','257:567')
  ref('F17',0,9645,370,220,'收起时','紧贴摄像头正下方')
  ref('F19',478,9645,370,220,'点开后','展开每一条任务')
  ref('F20',956,9645,370,220,'同一应用多项任务','图标之外还要显示任务名')
  line('F17','F19');line('F19','F20');down('need','F20')
  say(6,'比较状态条形态','我想用很窄的一条。两个任务都在 Codex 里面，怎么知道是哪一个？',
    '只显示应用图标会混淆。收起时显示状态，点开展示任务名，再按会话定位。按 Esc 或点外面就收起。','F17 F19 F20','repeat need',summary)
  box('sense',0,10065,365,'摄像头 · 吸引注意',lilac)
  box('identify',478,10065,366,'状态条 · 区分任务',blue)
  box('open-app',956,10065,370,'原会话 · 继续操作')
  line('sense','identify');line('identify','open-app');down('F19','identify')
  say(6,'明确软硬件分工','那就用这条。前面整套工作区留着，别再拿它当这版的要求。','旧稿保留在上面，已移出本轮引用。现在从摄像头看到提醒，在状态条认出任务，最后由你决定是否回到原会话。',
    'sense identify open-app','F17 F19 F20',summary,{park:'F13 F14 F15 F16',checkpoint:'方向确定 · 实体提醒与状态条'})

  use(9,7,{keep:ids('sense identify open-app'),source:summary})
  use(10,7,{source:'279:559'})
  ref('F27',0,11035,375,214,'设备掉线','电脑端任务继续执行')
  ref('F28',481,11035,375,214,'风险审批','暂停在关键操作之前')
  note('different',970,11095,'安静不等于同意','设备掉线可以继续运行，\n需要授权时仍须等人。',rose)
  line('F27','F28',1,3,'关联');line('F28','different')
  say(7,'区分掉线和审批','如果既掉线又遇到风险操作呢？','掉线只影响机器人。电脑继续显示状态，一旦需要批准，任务就停在那一步。这里把两种例外并排留作检查。','F27 F28 different','gate silent active','279:233',{topic:'risks'})
  item('trial',0,11435,566,'相隔一秒',{type:'sticky',title:'连续完成推演',trial:true,guide:true,simple:true,color:'#f3f1ea'})
  note('interval',736,11675,'候选节奏 · 待验证','原稿建议间隔 5 秒。\n用两条连续任务检验。',yellow,458)
  point('rapid',736,11450)
  line('trial','rapid');down('rapid','interval')
  use(11,7,{add:ids('trial rapid'),keep:[],source:summary,trial:true,
    a:'看左边的推演。第二项一完成，电脑就显示两项结果。机器人还在播第一项，第二个动作先排队。可以重播这一秒。'})
  say(7,'验证动作间隔','两个动作紧挨着，可能像同一次提醒。隔多久合适？','原方案留了 5 秒间隔。先把它标成待验证，看看相邻动作能不能被分辨。无论间隔多长，桌面结果都立即更新。','interval','trial rapid',summary)
  use(12,8,{keep:ids('trial interval rapid')})
  title('lens-q',12325,'还需要第二颗摄像头吗？')
  ref('F25',0,12430,400,216,'主摄与追踪摄像头','拍摄和追踪可以分工')
  ref('F26',472,12430,400,216,'单摄与独立音频','检查供电与连接路径')
  note('lens-decision',961,12479,'先验证需求','只做无声提醒时，\n没有必要先锁定双摄。',yellow,380)
  line('F25','F26',1,3,'替代');line('F26','lens-decision',1,3,'关联')
  say(8,'对照两种摄像方案','要做跟拍的话，是不是要加一颗追踪镜头？','两张架构草图的差别在拍摄和追踪是否分开。首版只验证提醒，镜头数量等跟拍和遮挡测试之后再定。',
    'lens-q F25 F26 lens-decision','test test2 test3','114:5')
  use(13,8,{keep:ids('lens-q F25 F26 lens-decision'),checkpoint:'首版范围 · 保留提醒，暂缓跟拍'})
  use(14,9,{source:'7:4'})
  use(15,9,{source:'378:2'})
  use(16,10)
  use(17,10,{source:summary})
  use(18,11,{source:summary})
  title('receipt-q',15191,'还可以怎样把提醒和具体任务对应起来？')
  ref('F23',0,15291,366,196,'跨屏互动探索','只借跨屏关系，非回执成稿')
  box('receipt-out',456,15308,400,'机器人低头 · 显示完成回执',blue)
  box('receipt-in',456,15471,400,'屏幕上沿接住 · 对应卡片亮起',mint)
  note('receipt-rule',956,15350,'备选 · 跨屏回执','多条任务并行时，\n更容易看清对应关系。',lilac)
  line('F23','receipt-out',1,3,'关联');down('receipt-out','receipt-in');line('receipt-in','receipt-rule')
  say(11,'推演跨屏回执','我想让它把一个完成的小标记丢进对应的任务里。','我借了跨屏探索稿的空间关系。回执从机器人下方出现，落在对应任务上。先保留为备选，不能让用户等动画播完才看到结果。',
    'receipt-q F23 receipt-out receipt-in receipt-rule','desktop-item1 desktop-status1',summary)
  note('hands',0,15680,'探索 · 张手与握拳','张手展开，握拳收起。\n鼠标和 Esc 仍然可用。',blue)
  note('mistake',478,15680,'动作会不会误触？','开会时挥手、全屏演示，\n都不该唤起任务条。',rose)
  note('later',956,15680,'先保留点击','手势停留和冷却时间\n留到下一轮验证。',yellow)
  line('hands','mistake',1,3,'冲突');line('mistake','later')
  say(11,'检查手势误触','能不能抬手直接展开？可我开会也会挥手。','先把张手和握拳画成备选。原稿提到停留半秒以上再识别，误触率还要实测。首版保留点击和 Esc。',
    'hands mistake later','F23 receipt-rule',summary)
  // Ideas that need the workbench. Each carries the sentence it asks there.
  title('try-q',15980,'光画不行，得真的试一下')
  ;[['power','开会回来，抬头就知道','电脑带走了它也别断电，\n任务完成照样提醒我。','加电池，不连电脑也能用',mint],
    ['light','晚上别太刺眼','关了灯写东西时，\n眼睛要暗一点。','晚上眼睛太亮，调暗一点',yellow],
    ['nod','低头看我的时候','点头的幅度大一点，\n会不会碰到自己？','点头的时候会不会碰到？',blue]
  ].forEach(([k,label,text,ask,color],i)=>{note('try-'+k,478*i,16110,label,text,color);extras.at(-1).ask=ask})
  use(19,12,{source:'7:60'})
  use(20,12,{source:summary,park:'hands F23 receipt-out receipt-in receipt-rule'})
  use(21,12,{add:ids('prd-test prd-verify prd-open try-q try-power try-light try-nod'),
    a:'验收条件和待确认的事都列好了。最后留了三个光画不够的想法，选中一张，点「带到工作台」就能在模型上试。'})
  use(22,12,{a:'这一版已保存。点上面的「版本」，可以回看外观筛选、软硬件分工和首版范围。画布上的需求、草图和分镜都还能编辑。'})

  function materials(narrow){
    const page=designBoard.materials()
    // Insert space between the original sketches only on the template.
    // Edits on a user's live canvas never pass through this layout.
    const omit=new Set(ids('why V13 V02 mount'))
    page.nodes=page.nodes.filter(n=>!omit.has(n.id))
    const offsets=[[3410,9615],[3130,9695],[2638,9305],[1895,8415],[1590,6565],[600,2070]]
    for(const n of page.nodes){
      if(moves.has(n.id))Object.assign(n,moves.get(n.id))
      else n.y+=offsets.find(([top])=>n.y>=top)?.[1]??0
    }
    page.nodes.push(...structuredClone(extras))
    const keep=new Set(page.nodes.map(n=>n.id))
    page.links=page.links.filter(([a,b])=>keep.has(a)&&keep.has(b)&&
      b!=='idea-settled' && !['idea-V13','idea-focus','idea-expression','idea-active','idea-silent','idea-rapid'].includes(a))
    for(const key of ['toast','eye','bar'])page.links.push(['idea-scope','idea-'+key,2,0,'实现',''])
    page.links.push(...structuredClone(links))
    for(const [a,b] of [['lamp','sight'],['trial','test'],['interval','test2'],['test','F25'],['test2','F26'],['test3','lens-decision'],['F26','settled']])
      page.links.push(['idea-'+a,'idea-'+b,2,0,'补充',''])
    const must=new Set(ids('focus selection need identify test test2 test3'))
    const verify=new Set(ids('interval lens-decision later'))
    for(const n of page.nodes){
      if(n.photo){
        const k=Number(n.photo.slice(1))
        const focus=n.photo==='scene'?'使用场景':n.photo[0]==='F'?(k>=25?'技术方案':'操作方式'):
          k<=6?'外观风格':k<=18?'结构装配':'材料工艺'
        n.intent='参考借鉴'
        n.tags=[focus]
        n.focus=[focus]
        n.intentNote ||= '看显示器和视线的相对位置'
      }
      if(must.has(n.id))Object.assign(n,{weight:3,intent:'直接采用',tags:['首版约束'],showPriority:true})
      if(['idea-V01','idea-V02'].includes(n.id))Object.assign(n,{weight:2,tags:['眼神'],focus:['外观风格','功能逻辑']})
      if(verify.has(n.id))Object.assign(n,{weight:1,intent:'待验证',tags:['假设'],showPriority:true})
    }
    if(!narrow)spread(page)
    return page
  }
  // The study was first written as one tall column. Cut it where a new question starts
  // and set the pieces side by side: how it should look above, how it should work below.
  const cuts=[0,1400,2588,3950,5450,7050,8800,10250,11900,13000,14640]
  function spread(page){
    const column=y=>cuts.findLastIndex(top=>y>=top)
    const at=new Map(page.nodes.map(n=>[n.id,column(n.y)]))
    const tops=cuts.map((_,i)=>Math.min(...page.nodes.filter(n=>at.get(n.id)===i).map(n=>n.y)))
    for(const n of page.nodes){
      const i=at.get(n.id)
      n.x+=i%6*1700+(i>5?850:0)
      n.y+=(i>5?2050:0)-tops[i]
    }
    // A line into the next piece leaves sideways and ends at that piece's question.
    const heads=ids('start journey-q remind why-new eyes-q forms hub-q timing check folio-book folio-software')
    for(const l of page.links){
      const to=at.get(l[1])
      if(to===at.get(l[0])+1&&to!==6)l.splice(1,3,heads[to],1,3)
    }
  }
  return {turns,chapters,materials}
}
