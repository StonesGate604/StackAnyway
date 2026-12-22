// A cue adds ordinary objects to the current canvas. Its camera may also
// include objects from earlier turns. The playback head never re-lays them out.
const boardDialogue = (() => {
  const chapters=['最初的困扰','比较提醒方式','屏幕上的伙伴','画出眼神','会议和离线','连续完成','划定首版范围','外观与功能','交互故事板','桌面状态条','核对需求','交给工程']
  const ids = s=>s.split(' ').filter(Boolean).map(k=>/^(prd|desktop|folio)-/.test(k)?k:'idea-'+k)
  const turns=[]
  function cue(chapter,label,q,a,add,keep=''){
    turns.push({chapter,label,q,a,add:ids(add),keep:ids(keep)})
  }
  cue(1,'记录困扰','我写东西的时候，Codex 在后台跑。我总忍不住切过去看，真忙起来，它做完了我又没发现。',
    '我画下了你写作时的两个瞬间。去看进度，会打断思路。专心写，又会错过结果。你最想先解决哪一个？',
    'start underline first switch miss')
  cue(1,'明确需求','先解决任务完成时的提醒。我想继续写，别把我的窗口抢走。',
    '那就把这两个要求放在一起。要看得见结果，也要留在当前窗口。','focus','start first switch miss')
  cue(2,'比较两种通知','电脑弹个通知不就行了吗？',
    '弹窗够显眼，但会盖住文字。换成一条常驻状态栏，能看清任务名，又可能注意不到变化。','toast bar','focus')
  cue(2,'保留两种优点','不要弹窗。能不能有个小伙伴在旁边动一下？',
    '把弹窗先划掉。小伙伴负责引起注意，状态条负责告诉你是哪件事。','x1 x2 skip eye both','focus toast bar')
  cue(3,'看工位','我想到显示器上的摄像头。平时写字，余光就能看见它。',
    '我把工位照片放回最初的场景旁边。摄像头就在视线上方，不需要你再转头看另一个屏幕。','scene','start first switch miss focus')
  cue(3,'找安装参考','只参考安装位置，别挡住屏幕。提醒可以只靠眼神吗？',
    '左边看显示器上沿的夹装方式，右边看眼神。外壳和颜色先不定。','why V13 V02 mount','both')
  cue(4,'画待机表情','平时就留两只眼睛。镜头还要能正常拍视频。',
    '我在面板上留了镜头，下面是两只睁开的眼睛。你可以拆开这张草图，单独挪动眼睛。','idle idle-lens idle-glass idle0 idle1 idle-label','V13 V02 mount')
  cue(4,'画完成表情','它做完了就笑一下。像参考里那样，远远地也能看懂。',
    '我把直眼改成了两道弧线，放在待机表情旁边。这样只动眼睛，机身不用转。','expression smile smile-lens smile-glass smile0 smile1 smile-label ray1 ray2 ray3','why V13 V02 mount idle idle-label')
  cue(5,'画正常流程','任务做完，摄像头笑一下，电脑显示任务名。',
    '从收到完成事件开始，我把设备的动作和屏幕的变化连在一起。有没有不该做动作的时候？','timing event active','idle smile')
  cue(5,'补充例外','开会就别动了。万一摄像头掉线，任务结果也不能丢。',
    '我从同一个判断点接了另一条线。会议中或设备离线时，只更新桌面状态，结果照常保留。','gate no yes silent','timing event active')
  cue(6,'推演连续完成','两项任务只差一秒完成，第二项是不是得等它笑完？',
    '状态条立即显示两项结果，眼睛按顺序播放两次表情。你可以先看到结果，不用等动作结束。','rapid','event gate silent active')
  cue(6,'写验收条件','把刚才说的情况变成能实际检查的要求。',
    '我把单项完成、连续完成和会议静默各写成一条验收条件。可以沿线往回看，每条都对应刚才的一个选择。','check test test2 test3','active rapid silent')
  cue(7,'确定第一版','第一版就做无声提醒。跟拍以后再试，名字叫 RoboCam。',
    '先保留无声提醒，把跟拍留到后面。我会沿着这些决定往下整理，前面的推演都留在原处。','settled','check test test2 test3')
  cue(8,'写产品定义','帮我写清楚这个东西给谁用，解决什么问题。',
    '产品定位和使用人群已经写在验收条件下面。你可以双击任意一段直接改。','folio-book prd-sub prd-aim prd-use','settled')
  cue(8,'整理外观要求','让镜头、眼睛和夹座出现在同一张图上。遮挡的设计还没定。',
    '我把外观草图放在需求旁，分别写下机身、镜头和夹座的要求。遮挡方案保留为待确认项。','folio-overview prd-shell prd-lens prd-clip','folio-book prd-sub prd-aim prd-use')
  cue(9,'画前三个分镜','我想看看，从发起任务到被提醒，人在干什么？',
    '先画三镜。你发起任务，回去写作，然后摄像头微笑。点任意一镜下方的播放键，可以沿连线看动作。','folio-interaction folio-shot0 folio-shot1 folio-shot2','prd-aim folio-overview prd-clip')
  cue(9,'补全返回路径','提醒后不要直接跳转，我想看结果时再点。',
    '接上点击状态条、回到会话和恢复待机。五个分镜可以分别改时间、视角和说明。','folio-shot3 folio-shot4','folio-interaction folio-shot0 folio-shot1 folio-shot2')
  cue(10,'画桌面状态','电脑上同时跑两个任务，怎么分清是哪一个好了？',
    '我把任务名和状态分别画出来。整理参考已完成，导出图纸还在运行。点哪一项，就回到它自己的会话。','folio-software desktop-item0 desktop-status0 desktop-item1 desktop-status1 prd-strip prd-return')
  cue(11,'核对表情与场景','微笑是举例，最重要的是我坐远一点也知道做完了。',
    '我把这个区别写进需求。验收看能否辨认完成状态，表情造型可以继续探索。','prd-scenario prd-function prd-eyes','folio-shot0 folio-shot2 folio-shot4')
  cue(11,'核对边界','再看看连续完成、静默和暂时不做的功能。',
    '这三条分别说明了动作排队、会议与掉线、首版范围。它们都能在这里直接编辑。','prd-queue prd-quiet prd-boundary','prd-scenario prd-function prd-eyes')
  cue(12,'整理待验证项','开始做之前，哪些要验收，哪些还没定？',
    '已经把连续完成测试和验收条件放在一起。动作间隔、镜头数量和遮挡仍待验证。','prd-test prd-verify prd-open','prd-scenario prd-function prd-eyes prd-queue prd-quiet prd-boundary')
  cue(12,'保存构思版本','就按这版保存。进入工程前，我还想回头看看刚才一起画的内容。',
    '已保存 RoboCam 的第一版。我把视角移回产品定义和故事板。往上能看到每次取舍，往下是详细需求和验收条件。','','folio-book prd-sub prd-aim prd-use folio-overview prd-shell prd-lens prd-clip folio-interaction folio-shot0 folio-shot4')

  const study=boardStudy(turns,ids)
  const original={chapters,turns,materials:()=>designBoard.materials()}
  const script=(p=S)=>p.dialogueVersion===2?study:original
  function project(){
    return {...roboProject(),title:'RoboCam',example:false,liveBoard:true,boardEdition:3,dialogueVersion:2,wide:true,
      nodes:[],links:[],refs:[],regions:[],guideStep:0}
  }
  function append(t){
    const {turns,materials}=script()
    const cue=turns[t-1]
    const {nodes,links,prd:doc}=materials(!S.wide)
    const added=new Set(cue.add)
    const topic=cue.topic || ['problem','directions','look','look','flow','flow','brief','requirements','flow','desktop','requirements','brief'][cue.chapter-1]
    for(const id of cue.add){
      const n=nodes.find(a=>a.id===id)
      if(!n || by(id))continue
      if (n.prdId || n.form==='productSketch' || n.type==='shot'){
        S.prd ||= {...doc,rows:[],ready:true}
        if(n.prdId)S.prd.rows.push(doc.rows.find(row=>row.id===n.prdId))
      }
      n.ideaTopic=topic
      S.nodes.push(n)
    }
    // A scripted decision must not demote a reference the user has edited.
    for(const key of ids(cue.park||'')){
      const n=by(key),source=nodes.find(row=>row.id===key)
      if(n && source && n.omit==null && ['weight','text','title','intent','intentNote','focus','tags'].every(k=>JSON.stringify(n[k])===JSON.stringify(source[k]))){
        n.weight=0
        n.omit=true
      }
    }
    if(cue.region && !S.wide){
      const [name,keys,note]=cue.region
      const members=ids(keys).filter(by)
      if(members.length)S.regions.push({id:'study-'+t,ids:members,name,note,color:0})
    }
    // An exception discovered later splits the initial path at the same
    // endpoints. Leave a manually rewired or deleted path alone.
    let split=true
    if(added.has('idea-event')&&by('idea-event')&&by('idea-active'))S.links.push(['idea-event','idea-active',2,3,'实现',''])
    if(added.has('idea-gate')){
      const i=S.links.findIndex(([a,b,,,kind,note])=>a==='idea-event'&&b==='idea-active'&&kind==='实现'&&!note)
      split=i>=0
      if(split)S.links.splice(i,1)
    }
    for(const link of links){
      if(!split && (link[0]==='idea-event'||link[1]==='idea-active'))continue
      const [a,b]=link
      if((added.has(a)||added.has(b)) && by(a)&&by(b))S.links.push(link)
    }
    S.guideStep=t
    if(t===turns.length)S.refs=['prd-aim','prd-verify','prd-strip'].filter(id=>by(id)&&included(by(id)))
  }
  // Boards saved in the tall layout move over only while nobody has arranged them.
  function widen(){
    if(!S.liveBoard||S.wide||S.dialogueVersion!==2)return
    const from=new Map(study.materials(true).nodes.map(n=>[n.id,n]))
    if(S.nodes.some(n=>{const a=from.get(n.id);return !a||a.x!==n.x||a.y!==n.y}))return
    const next=study.materials()
    const to=new Map(next.nodes.map(n=>[n.id,n]))
    for(const n of S.nodes)Object.assign(n,{x:to.get(n.id).x,y:to.get(n.id).y})
    study.materials(true).links.forEach(([a,b],i)=>{
      const l=S.links.find(l=>l[0]===a&&l[1]===b)
      if(l)l.splice(1,3,...next.links[i].slice(1,4))
    })
    S.regions=S.regions.filter(r=>!/^study-/.test(r.id))
    S.wide=true
    if(S.guideStep>=study.turns.length)S.nodes.push(...next.nodes.filter(n=>/^idea-(remind|try-)/.test(n.id)&&!by(n.id)))
  }
  function focusIds(t){
    const cue=script().turns[t-1]
    return cue?[...cue.keep,...cue.add]:[]
  }
  const draft=()=>script().turns[S.guideStep]?.q||''
  function turn(t){
    const {chapters,turns}=script()
    const {chapter,label,q,a}=turns[t-1]
    return {q,a,canvasCue:t,rev:S.rev,ctx:chapters[chapter-1],at:Date.now(),guideTurn:t,speaker:0,name:roles[0],searchLabel:'正在'+label}
  }
  return {get chapters(){return script().chapters},get turns(){return script().turns},
    script,study,project,append,widen,focusIds,draft,turn}
})()
