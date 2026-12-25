// Offline storyboard. Only lightweight node IDs are stored with the project.
const guide = (() => {
 const chapters=['最初的困扰','找到关键时刻','三种可能','一起找参考','只借眼神','给想法命名','还要一个工作台吗？','让软硬件分工','两项任务同时完成','设备断开时','核对我的理解','交给设计师']
 const actions=['发送想法','明确需求','梳理使用场景','聚焦完成提醒','探索其他办法','贴入场景图','找安装参考','找眼神参考','圈选两张脸','纠正参考意图','对照外观草案','命名 RoboCam','放入工作台草案','保留轻量方案','区分两项任务','推演连续完成','分开状态和动作','保留排队规则','试试断开连接','整理当前构思','确认参考范围','保存第一版']
 const active=()=>stage==='canvas'&&S.guideStep!=null&&(!projectReach||S.liveBoard)
 const onWelcome=()=>stage==='canvas'&&S.blankStart&&!library[pid]&&!S.nodes.length&&!messages.length&&!projectReach
 const bar=$('#guideBar')
 const player=$('#demoPlayer')
 const grip=player.querySelector('.demoGrip')
 let drag=null
 function positionPlayer(x,y){
   const left=Math.max(6,Math.min(innerWidth-player.offsetWidth-6,x))
   const top=Math.max(6,Math.min(innerHeight-player.offsetHeight-6,y))
   Object.assign(player.style,{left:left+'px',top:top+'px',bottom:'auto'})
 }
 grip.addEventListener('pointerdown',e=>{
   if(e.button!==0||drag)return
   const rect=player.getBoundingClientRect()
   drag={id:e.pointerId,x:e.clientX-rect.left,y:e.clientY-rect.top}
   grip.setPointerCapture(e.pointerId)
 })
 grip.addEventListener('pointermove',e=>{
   if(drag?.id===e.pointerId)positionPlayer(e.clientX-drag.x,e.clientY-drag.y)
 })
 grip.addEventListener('lostpointercapture',()=>{drag=null})
 function fitPlayer(){
   if(!player.hidden&&player.style.top)positionPlayer(player.offsetLeft,player.offsetTop)
 }
 window.addEventListener('resize',fitPlayer)
 const imgKey=i=>'V'+String(i).padStart(2,'0')
 const mood=Array.from({length:24},(_,i)=>imgKey(i+1))
 const boardViews=[
 [],['origin','switching','miss'],['origin','switching','miss','quiet'],
 ['origin','switching','miss','quiet','awayCase','resume','permission'],['origin','switching','miss','quiet','done','awayCase','resume','permission','laterTitle'],
 ['choice','notify','strip','friend'],['notify','strip','friend','scene'],
 mood,[...mood,'group0','group1','group2','group3'],
 ['V01','V02','V03','V04','V05','V06','readEyes'],
 ['V01','V02','V03','V04','V05','V06','readEyes'],
 ['F01','F10','scene','cover'],['F01','F10','scene','a','cover'],
 ['F12','F13','F14','F15','F16','F17'],['F12','F13','F14','F15','F16','F17','lightHub'],
 ['F17','F19','F20','face','desktop','toApp'],['trial','receipt'],
 ['trial','event','queue'],['trial','event','queue','interval'],
 ['F25','F26','F27','F28','offline'],['summary','meaning','backlog','openQ'],
 ['summary','meaning','backlog','openQ'],['summary','meaning','backlog','openQ','v1']
 ]
 let playing=false, timer=0, chosenDraft='', camera=null, trialTimer=0
 const length=()=>S.liveBoard?boardDialogue.turns.length:guideTurns.length
 const step=()=>S.guideStep||0
 const chapter=()=>S.liveBoard?(boardDialogue.turns[Math.max(0,step()-1)]?.chapter||1):guideTurns[Math.max(0,step()-1)]?.[0]||12
 const project=(mode)=> mode==='full'?roboProject():mode!=='legacy'?boardDialogue.project():{...roboProject(),example:false,title:'未命名项目',nodes:[],links:[],refs:[],regions:[],guideStep:0}
 const tones=['#ffe181','#a5d3ff','#b9edc3','#f7b8aa','#d5baff','#f3f1ea']
 function addBeat(p,t){
   const find=id=>p.nodes.find(n=>n.id===id)
   function node(id,type,x,y,w,title,props){
     if(!find(id))p.nodes.push({id,type,x,y,w,title,guide:true,weight:1,...props})
   }
   function note(id,x,y,w,title,text,color=0,weight=2,extra={}){
     node(id,'sticky',x,y,w,title,{text,color:tones[color],simple:true,weight,...extra})
   }
   function pic(id,x,y,w,h,weight=1){
     let [title,kind,note]=guideMedia[id]||['工位场景','使用场景','只参考安装位置']
     node(id,'picture',x,y,w,title,{weight,src:'guide:'+id,photo:id,gh:h,tags:[kind],intent:'参考借鉴',intentNote:note})
   }
   function link(a,b,kind='关联',start=1,end=3){
     if(find(a)&&find(b))p.links.push([a,b,start,end,kind,''])
   }
   function update(id,v){const n=find(id);if(n)Object.assign(n,v)}
   function region(id,ids,name,note,color){
     ids=ids.filter(find)
     if(!ids.length)return
     const old=p.regions.find(r=>r.id===id)
     if(old)Object.assign(old,{name,note})
     else p.regions.push({id,ids,name,note,color})
   }
   // Leave a clear gutter above the visual reference board.
   const startY=-330
   switch(t){
    case 1:
     note('origin',0,startY,245,'使用情境','我在写作，Codex\n在后台跑任务。',5)
     note('switching',350,startY,245,'用户行为','总忍不住切窗口\n查看任务进度。',1)
     note('miss',700,startY,245,'遇到的问题','忙起来，又错过了\n任务完成的消息。',3)
     link('origin','switching');link('switching','miss');break
    case 2:
     note('quiet',331,startY+275,283,'设计要求','让我继续写作，\n提醒时不抢走窗口。',2,3)
     link('miss','quiet','补充',2,1);break
    case 3:
     note('awayCase',0,startY+545,253,'离开工位','人不在电脑前，\n会错过哪些消息？',1,1)
     note('resume',346,startY+545,253,'会议中断后','开完会回来，\n怎么接上进度？',4,1)
     note('permission',692,startY+545,253,'覆盖前审批','操作有风险时，\n如何让我确认？',3,1)
     for(const id of ['awayCase','resume','permission'])link('quiet',id,'关联',2,0)
     break
    case 4:
     if(find('moments')&&!find('awayCase')){journeyBoard.decide(p);break}
     node('laterTitle','textnode',0,startY+227,268,'稍后再看',{text:'稍后再看',weight:0,heading:true})
     ;['awayCase','resume','permission'].forEach((id,i)=>{
       const n=find(id)
       if(n)update(id,{x:0,y:startY+318+i*215,weight:n.weight===1?0:n.weight})
     })
     p.links=p.links.filter(([a,b,,,kind,note])=>!(a==='quiet'&&['awayCase','resume','permission'].includes(b)&&kind==='关联'&&!note))
     update('quiet',{x:420,y:startY+336})
     note('done',420,startY+632,283,'这次先解决','我还在工位时，\n提醒我任务已完成。',0,3)
     link('quiet','done','补充',2,0)
     break
    case 5:
     note('choice',1120,120,252,'如果刚好在写作','我该怎么知道\n后台任务好了？',5)
     note('notify',1550,-145,273,'方向 A','系统通知',0,1)
     note('strip',1550,94,273,'方向 B','屏幕顶部的窄条',1,1)
     note('friend',1550,333,273,'方向 C','余光里的桌面伙伴',2,1)
     for(const b of ['notify','strip','friend'])link('choice',b)
     break
    case 6:
     pic('scene',1960,75,465,285,2)
     link('friend','scene');update('friend',{weight:2});update('notify',{weight:0});break
    case 7:
     update('scene',{intentNote:'只参考安装位置，不限定外观。',tags:['安装位置']})
     inspiration.search(p,'mount')
     break
    case 8:
     if(p.inspiration){
       inspiration.write(p,'motion','暂缓 · 机械动作','先用眼神提醒，不加转动机构。')
       for(const id of inspiration.present(p,'motion')){const n=find(id);if(!p.inspiration.decisions?.motion&&n.omit==null&&n.weight===1)n.weight=0}
       inspiration.search(p,'eyes')
     }
     break
    case 9:
     if(p.inspiration){
       inspiration.search(p,'eyes')
       inspiration.write(p,'eyes','想参考哪里？','外形、黑色脸屏，还是眼睛的表达？')
     }else update('group0',{x:470})
     region('eyesPair',inspiration.eyeIds(p),'想参考哪里？','等待确认参考范围',0)
     if(p.inspiration)inspiration.arrange(p)
     note('readEyes',808,1145,270,'小栈的猜测','圆润的外壳？\n黑色的脸屏？',4,1)
     break
    case 10:
     for(const id of inspiration.eyeIds(p))update(id,{weight:2,tags:['眼神'],focus:['交互'],intentNote:'只借眼神，不借外形与颜色。'})
     region('eyesPair',inspiration.eyeIds(p),'只借眼神','只借眼睛的表达，不参考外壳和颜色。',0)
     update('group0',{x:470,text:'01   眼睛与表情'});update('readEyes',{title:'必须满足',text:'坐远一点，也能看出任务完成了。',weight:3,color:tones[2]})
     if(!p.inspiration)link('V02','readEyes','关联',0,0)
     break
    case 11:
     pic('F01',2570,-70,265,328);pic('F10',2550,400,310,190)
     note('cover',1950,510,425,'待确认','合上遮挡后，还能看见眼睛吗？',4,1)
     break
    case 12:
     p.title='RoboCam'
     note('a',3020,122,340,'任务完成提醒','显示器上的摄像头，用眼神安静地提醒我。',0,3,{tags:['产品构思']})
     link('F01','a');link('F10','a')
     break
    case 13:
     ;['F12','F13','F14','F15','F16','F17'].forEach((id,i)=>pic(id,-1600+i%3*350,1030+Math.floor(i/3)*315,308,200))
     break
    case 14:
     ;['F12','F13','F14','F15','F16'].forEach((id,i)=>update(id,{x:-1600+i*46,y:1030+i*58,w:286,gh:190,weight:0,omit:true}))
     update('F17',{x:-865,y:1050,w:450,gh:275,weight:2})
     note('lightHub',-865,1510,450,'保留轻量方案','任务继续在原应用运行。\n只看一眼，知道哪个完成了。',2,3)
     link('F17','lightHub','补充',2,0);break
    case 15:
     pic('F19',-870,1880,395,236,2);pic('F20',-350,1880,352,210,2)
     note('face',-1480,1765,350,'实体伙伴','用眼神引起注意。',4)
     note('desktop',-1480,2020,350,'桌面状态条','告诉我，哪件事做完了。',1,3)
     note('toApp',-330,1440,310,'用户点选后','回到对应的会话。',0,3)
     link('face','F19');link('desktop','F19');link('F19','F20')
     break
    case 16:
     note('trial',-1540,2730,570,'两项任务连续完成','整理参考和导出图纸相隔一秒完成。',5,2,{trial:true})
     note('receipt',-859,2810,295,'留作备选','跨屏回执与手势控制',4,0)
     pic('F23',-857,3060,260,200,0);break
    case 17:
     note('event',-1720,3260,300,'屏幕状态','每项完成时立即更新。',1,3)
     note('queue',-1300,3260,300,'机器人的动作','依次提醒，不漏掉任一项。',2,3)
     link('event','queue','关联');break
    case 18:
     note('interval',-970,3510,350,'还要再试','上次提过间隔 5 秒，\n具体节奏待设计验证。',0,1)
     break
    case 19:
     pic('F25',380,2750,408,209);pic('F26',875,2750,408,209)
     pic('F27',380,3090,338,185);pic('F28',1410,2750,350,209)
     note('offline',880,3150,406,'硬件掉线','电脑仍然记录任务结果。',1,3)
     link('F27','offline');break
    case 20:
     note('meeting',1410,3150,350,'会议中','仅保留桌面状态条。',3,3)
     note('summary',2780,1250,410,'RoboCam  /  第一版','任务完成时，摄像头用微笑提醒，电脑显示任务名。',0,3)
     note('meaning',3340,1100,365,'交互约束','安静，不抢焦点。状态即时，动作依次播放。',2,3)
     note('backlog',3340,1380,365,'本轮暂缓','完整工作台、自动跟拍、手势和跨屏回执。',4,0)
     note('openQ',3340,1650,365,'要再试的事','动作间隔、开合遮挡、单摄还是双摄。',1,1)
     for(const k of ['meaning','backlog','openQ'])link('summary',k)
     break
    case 21:
     update('summary',{text:'让人一眼认出任务完成。微笑仅作参考，电脑显示任务名。'})
     break
    case 22:
     note('v1',2770,1640,423,'已保存  /  构思 v1','先看单项完成，再看两项连续完成。',5,3)
     link('summary','v1','补充',2,0)
     p.refs=['a','meaning','desktop'].filter(k=>find(k)&&included(find(k)))
     break
   }
   p.guideStep=t
 }
 function draw(n){
   if(n.journey&&n.type==='sticky'&&!['decision','chain'].includes(n.journeyStyle))
     return '<p data-field="text">'+esc(n.text)+'</p>'
   if(n.photo){
     const src=n.photo==='scene'?roboScene:guideMedia[n.photo]?.[3]
     if(!src)return ''
     return '<img alt="'+esc(n.title)+'" draggable="false" style="height:'+n.gh+'px" src="'+src+'"><div class="row"><span data-field="title">'+esc(n.title)+'</span>'+bt('edit:'+n.id,'MoreHorizontal','编辑素材','icon',16)+'</div>'+(n.referenceCard?'<span class="refHintLine">'+esc(n.intentNote)+'</span>':'')
   }
   if(n.trial)return '<div class="trialDemo"><small>时间推演　 /　相隔 1 秒</small><h3>两项任务，哪个完成了？</h3><div>整理参考 <b>已完成</b></div><div>导出图纸 <b id="trialB">已完成</b></div><div class="trialEyes"><span>⌒　⌒</span><strong id="trialState">A 正在反馈，B 已排队</strong></div><button data-c="guideTrial">'+I('Play',15)+'重播第 1 秒</button></div>'
   if(n.type==='sticky')return '<small data-field="title">'+esc(n.title)+'</small><p data-field="text">'+esc(n.text)+'</p>'
   return ''
 }
 function decorate(){
   for(const n of S.nodes)if(n.guide){
     const e=el(n.id)
     if(n.journey)e.classList.add('journey',n.journeyStyle)
     if(n.heading)e.classList.add('guideHeading')
     if(n.trial)e.classList.add('guideTest')
     if(n.photo&&n.photo.startsWith('V'))e.classList.add('moodPic')
   }
 }
 function trial(){
   clearTimeout(trialTimer)
   const b=$('#trialB'),s=$('#trialState')
   if(!b)return
   b.textContent='运行中';s.textContent='A 正在反馈，B 还在运行'
   b.classList.add('running')
   trialTimer=setTimeout(()=>{b.textContent='已完成';b.classList.remove('running');s.textContent='A 仍在反馈，B 已排队'},1000)
 }
 function density(){
   B.classList.toggle('guideSmall',S.guideStep!=null && z<.49)
 }
 function frame(ids,animate=true){
   const list=ids.map(by).filter(n=>n&&el(n.id))
   if(!list.length||B.hidden)return
   const prev=world.style.transform
   const box=bounds(list),{pad,top,bottom}=boardMargins()
   const gutter=S.journeyView?45:0
   const h=B.clientHeight-top-bottom-35-gutter-(S.liveBoard && !player.style.top?42:0)
   autoFit=false
   z=cap(Math.min((B.clientWidth-2*pad-42)/(box.w+40),h/(box.h+24)),.06,1.02)
   ox=B.clientWidth/2-(box.x+box.w/2)*z
   oy=top+gutter+28+h/2-(box.y+box.h/2)*z
   layout()
   camera?.cancel()
   if(animate&&!reducedMotion.matches&&prev)camera=world.animate([{transform:prev},{transform:world.style.transform}],{duration:610,easing:'cubic-bezier(.22,.72,.22,1)'})
 }
 function focus(t=step(),animate=true){
   if(S.liveBoard) {
     if(S.journeyView){journeyBoard.fold(S);redraw()}
     const targets=boardDialogue.focusIds(t)
     if(targets.length)frame(targets,animate && (t>1 || step()>1))
     return
   }
   if(S.journeyView){journeyBoard.fold(S);redraw()}
   if(t>=7&&t<=10&&S.inspiration)return frame(inspiration.focus(S),animate)
   if((t===3||t===4)&&by('moments')&&!by('awayCase'))frame(journeyBoard.targets('compare'),animate)
   else frame(boardViews[t],animate&&t>1)
 }
 function showMap(key){
   if(S.boardEdition>=2&&!S.liveBoard){frame(journeyBoard.targets(key));return}
   if((key!=='back'&&!Object.hasOwn(journeyBoard.names,key))||step()<3)return
   hideMenus()
   sel=[];selectedLink=-1
   if(key==='back'){focus();return}
   if(key!==S.journeyView)journeyBoard.fold(S)
   const old=ideaGroups.positions()
   if(!journeyBoard.targets(key).length){
     journeyBoard.unfold(S,key)
   }
   S.journeyView=key
   redraw()
   journeyBoard.select(key)
   frame(journeyBoard.targets(key))
   ideaGroups.reveal(old,'sheet')
 }
 function syncPlay(){
   if(player.hidden)return
   const b=$('#guidePlay')
   b.setAttribute('aria-pressed',String(playing))
   b.title=playing?'暂停演示':step()>=length()?'重新演示':onWelcome()?'播放演示':'自动演示'
   b.setAttribute('aria-label',b.title)
 }
 function pauseDemo(){
   playing=false;clearTimeout(timer)
   syncPlay()
 }
 function resetUI(){
   pauseDemo();clearTimeout(trialTimer);camera?.cancel()
   if(chosenDraft===promptBox.value)promptBox.value=''
   chosenDraft=''
   player.hidden=true
   bar.hidden=true;bar.dataset.key=''
   $('#guideWelcome')?.remove()
 }
 function opened(){
   if(!active())return
   if(!narrow.matches)openAI()
   sync()
   if(S.journeyView)frame(journeyBoard.targets(S.journeyView),false)
   else focus(step(),false)
 }
 function syncPlayer(t,wait){
   player.classList.toggle('demoStart',t===0&&!playing)
   player.hidden=false
   fitPlayer()
   syncPlay()
   const done=t>=length()
   const label=S.liveBoard?boardDialogue.turns[t]?.label:inspiration.pending(S)?'找转动参考':t===8&&S.inspiration&&inspiration.eyeIds(S).length!==2?'确认参考':actions[t]
   const next=$('#guideNext')
   next.disabled=done||wait
   next.setAttribute('aria-label',done?'已播完':wait?'小栈正在整理':'演示下一步 · '+label)
   if(S.liveBoard){
     const display=$('#guidePlay span')
     display.textContent=done?'重新演示':t?'继续演示':'播放演示'
     player.classList.toggle('demoStart',!playing && (done||t===0))
   }else $('#guidePlay span').textContent='播放演示'
   next.title=wait?'小栈正在整理…':done?'构思演示已结束，可点击「打开工作台」':'演示下一步 · '+label
 }
 function sync(){
   if(!active()){
     if(!bar.hidden)resetUI()
     if(onWelcome())syncPlayer(0,false)
     else player.hidden=true
     return
   }
   const t=step(),wait=isWorking(),draft=S.liveBoard?boardDialogue.draft():inspiration.draft(S)
   const key=[pid,t,wait,S.journeyView,inspiration.current(S),S.inspiration?.seen.length,inspiration.pending(S)].join('-')
   if(bar.dataset.key===key&&!bar.hidden&&$('#guideTools'))return
   bar.hidden=false;bar.dataset.key=key
   const c=S.guideJump||chapter()
   bar.innerHTML='<button class="demoOnly" data-c="guideList" title="选择演示场次"><strong>'+String(c).padStart(2,'0')+' / 12</strong><span>'+(S.liveBoard?boardDialogue.chapters:chapters)[c-1]+'</span>'+I('ChevronDown',14)+'</button><button class="demoOnly" data-c="guideFocus" title="定位当前画面" aria-label="定位当前画面">'+I('Crosshair',16)+'</button>'
   if(t>=3 && (!S.boardEdition||S.liveBoard)){
     const map=S.journeyView
     bar.insertAdjacentHTML('beforeend','<button class="mapOpen" data-c="guideMap:'+(map?'back':'compare')+'">'+I(map?'ArrowLeft':'Route',15)+(map?'返回构思':'展开旅程图')+'</button>'+(map?journeyBoard.nav():''))
     if(map)journeyBoard.select(map)
   }
   syncPlayer(t,wait)
   if(t===0&&!S.nodes.length&&!$('#guideWelcome')){
     B.insertAdjacentHTML('beforeend','<div id="guideWelcome"><div class="guideDots"><i></i><i></i><i></i></div><h2>先说说你的想法</h2><p>发送第一句话，看小栈把对话整理到画布上。</p></div>')
   }
   if(t||S.nodes.length)$('#guideWelcome')?.remove()
   const isSample=!promptBox.value||promptBox.value===chosenDraft
   if(isSample)promptBox.value=wait?'':draft
   chosenDraft=draft
   if(S.liveBoard) {
     const done=t>=boardDialogue.turns.length
     $('#prompts').innerHTML='<div id="guideTools" class="demoOnly"><span>示例对话 · '+t+' / '+length()+'</span>'+
       (done?btn('guideFocus','回看设计','ideaChip'):btn('guideDraft','填回台词','ideaChip'))+'</div>'
     $('#stepInfo').innerHTML=I('GitBranch',15)+'v1<span> · '+(done?'已保存':'构思中')+'</span>'
     composer()
     return
   }
   const opt=t===8?['guideEyes','定位两张脸']:t===16||t===17?['guideTrial','重播推演']:t===20||t===21?['guideEyes','回看眼神参考']:t>=14&&t<=15?['guideOld','展开旧方案']:null
   $('#prompts').innerHTML='<div id="guideTools"'+(opt?'':' class="demoOnly"')+'><span class="demoOnly">示例对话 · '+t+' / '+length()+'</span>'+(opt?btn(opt[0],opt[1],'ideaChip'):'')+btn(t<22?'guideDraft':'guideFocus',t<22?'填回台词':'定位交接单','ideaChip demoOnly')+'</div>'
   if(t>=7&&t<=10&&S.inspiration&&!wait&&!S.journeyView){
     $('#prompts').innerHTML='<div id="guideTools" class="refChoices">'+inspiration.tools(S)+btn('guideDraft','填回台词','ideaChip demoOnly')+'</div>'
   }
   $('#stepInfo').innerHTML=I('GitBranch',15)+'v1<span> · '+(t===22?'已保存':'构思中')+'</span>'
   composer()
 }
 function turn(t){
   if(S.liveBoard)return boardDialogue.turn(t)
   let [num,q,a]=guideTurns[t-1]
   if(t===9&&S.inspiration){
     q=inspiration.draft({...S,guideStep:8})
     const count=inspiration.eyeIds(S).length
     if(count!==2)a=count?'我圈出了你保留的这张。你想借鉴的是外形，还是眼睛的表达？':'好，先不引用这组图片。提醒的效果要怎么判断？'
   }
   if(t===10&&S.inspiration&&inspiration.eyeIds(S).length!==2){
     q=inspiration.draft({...S,guideStep:9})
     a='明白，坐远了也能看出任务完成。外形和颜色都不作为限制。'
   }
   return {q,a,rev:S.rev,ctx:'构思演示 · '+num,at:Date.now(),guideTurn:t,speaker:0,name:roles[0]}
 }
 function jump(i,legacy=false){
   closePanel()
   createProject(legacy?'legacy':true)
   if(S.liveBoard){
     const t=i===13?boardDialogue.turns.length:boardDialogue.turns.findIndex(row=>row.chapter===i)
     for(let n=1;n<=t;n++){
       boardDialogue.append(n)
       messages.push(turn(n))
       if(boardDialogue.turns[n-1].checkpoint)snapshot(boardDialogue.turns[n-1].checkpoint)
     }
     if(i<13)S.guideJump=i
     refIds=S.refs.slice()
     redraw()
     if(i===13)snapshot('构思 v1 · RoboCam')
     // Jumping to a scene replays old versions. None of them is news.
     seeVersions()
     focus(t,false)
     scrollLatest()
     return
   }
   const t=i===13?22:guideTurns.findIndex(row=>row[0]===i)
   for(let n=1;n<=t;n++){
     addBeat(S,n);messages.push(turn(n))
     if(n===7&&t>=8)messages.push(motionRound())
   }
   if(i<13)S.guideJump=i
   refIds=S.refs.slice()
   redraw()
   if(t===22)snapshot('构思 v1 · RoboCam')
   seeVersions()
   if(i===13 && by('idea-start'))designBoard.restore(true)
   else focus(t,false)
   if(t===16)trial()
   scrollLatest()
 }
 function motionRound(){
   const q=inspiration.draft(S)
   const a=q===inspiration.motionTurn[1]?inspiration.motionTurn[2]:'抬头需要留出关节空间。我挑了三张转动参考。机身一定要动起来吗？'
   inspiration.motion(S)
   return inspiration.message(q,a,'motion')
 }
 function advance(){
   if(!active()||isWorking()||approvalCue)return
   const intermediate=inspiration.pending(S)
   const t=step()+(intermediate?0:1)
   if(t>length())return pauseDemo()
   // A scripted turn must never submit a personal draft.
   if(promptBox.value.trim()===(S.liveBoard?boardDialogue.draft():inspiration.draft(S)))promptBox.value=''
   chosenDraft=''
   if(D.open)closePanel()
   hideMenus();sel=[];selectedLink=-1;mode='select'
   const old=ideaGroups.positions()
   journeyBoard.fold(S)
   delete S.guideJump
   if(S.liveBoard)boardDialogue.append(t)
   else if(!intermediate)addBeat(S,t)
   hist=[];future=[]
   if(t===length())refIds=S.refs.slice()
   const m=intermediate?motionRound():turn(t)
   postTurn(m)
   redraw()
   focus(t)
   ideaGroups.reveal(old,S.liveBoard?'dialogue':t)
   if(!S.liveBoard&&t===16)trialTimer=setTimeout(()=>{if(active()&&step()===16)trial()},1350)
   const cue=S.liveBoard && boardDialogue.turns[t-1]
   if(cue?.trial)trialTimer=setTimeout(()=>{if(active()&&step()===t)trial()},1380)
   if(cue?.checkpoint)snapshot(cue.checkpoint)
   if(t===length()){snapshot('构思 v1 · RoboCam');pauseDemo();syncPlayer(t,isWorking())}
   if(playing)timer=setTimeout(auto,S.liveBoard ? 6200+Math.min(3000,m.a.length*35) : Math.min(16800,5600+(m.q.length+m.a.length)*100))
 }
 function next(){pauseDemo();advance()}
 function auto(){
   if(!active()||!playing||step()===length()||document.hidden||D.open||inlineEdit){pauseDemo();return}
   if(isWorking()){timer=setTimeout(auto,500);return}
   advance()
 }
 function prompt(q){
   const blank=stage==='canvas'&&S.blankStart&&!projectReach
   if(!active()&&!blank)return false
   if(blank&&(/^(嗨|你好|hello|hi)[！!。.]?$/i.test(q)||/模型|零件|参考意图|待验证|按权重/.test(q)||/[?？]$/.test(q)))return false
   pauseDemo()
   if(!blank&&q===(S.liveBoard?boardDialogue.draft():inspiration.draft(S))){next();return true}
   if(!blank&&!S.liveBoard&&!S.journeyView&&step()>=6&&step()<=10&&!/旅程|场景对照/.test(q)){
     const old=ideaGroups.positions()
     const before=structuredClone(S)
     const reply=inspiration.request(S,q)
     if(reply){
       hist.push(before);if(hist.length>50)hist.shift();future=[]
       sel=[];selectedLink=-1;hideMenus()
       delete S.guideJump
       postTurn(reply);redraw()
       frame(inspiration.focus(S));ideaGroups.reveal(old,7)
       return true
     }
   }
   if(step()>=3&&/旅程|场景对照/.test(q)&&!/不看|不要/.test(q)){
     const id=/收起|返回/.test(q)?'back':/离开|离席/.test(q)?'F06':/覆盖|审批/.test(q)?'F07':/开会|会议/.test(q)?'F08':/矩阵/.test(q)?'F05':/跨应用|任务链/.test(q)?'F04':'compare'
     showMap(id)
     postTurn({q,a:id==='back'?'已回到构思画布。':'已展开「'+journeyBoard.names[id]+'」。可以直接改动便签，或点「返回构思」继续。',rev:S.rev,at:Date.now(),guideTurn:-1})
     return true
   }
   if(/整理|汇总|总结|上下文|权重|梳理|参考方向|参考意图|冲突|提炼|排版|重新排列/.test(q)){
     if(/整理画布|重新排[列版]|整理便签|整理一下画布/.test(q)&&S.nodes.filter(n=>n.ideaTopic&&(!sel.length||sel.includes(n.id))).length>1){
       remember()
       const old=ideaGroups.positions(),ids=ideaGroups.arrange()
       redraw();frame(ids);ideaGroups.reveal(old,'arrange')
     }
     if(answerFromBoard(q))return true
     if(blank)return false
   }
   const old=ideaGroups.positions()
   const anchor=by(sel[0])||S.nodes.findLast(n=>n.type==='sticky'&&(S.journeyView?n.journey===S.journeyView:!n.journey))
   remember()
   const notes=ideaGroups.record(q,anchor,tones)
   sel=[];selectedLink=-1
   const a=(anchor?'补充了 '+notes.length+' 张便签，已连到「'+anchor.title+'」。':'记下了 '+notes.length+' 张便签。')+(blank?'还有哪些使用场景或限制？':'可以继续补充。')
   postTurn({q,a,rev:S.rev,at:Date.now(),guideTurn:-1})
   redraw();frame([...(anchor?[anchor.id]:[]),...notes.map(n=>n.id)]);ideaGroups.reveal(old,'custom');return true
 }
 function command(cmd){
   if(!cmd.startsWith('guide'))return false
   // Launch in the same independent example as the central RoboCam entry.
   if((cmd==='guidePlay'||cmd==='guideNext')&&onWelcome())loadExample()
   if(!active())return true
   const [key,id]=cmd.split(':')
   if(key!=='guidePlay')pauseDemo()
   switch(key){
     case 'guideMap':showMap(id);break
     case 'guideFind':{
       if(!S.inspiration||isWorking())break
       if(id==='all'){frame(S.nodes.filter(n=>n.ideaTopic==='look').map(n=>n.id));break}
       const q=id==='more'?'再找几张同类参考，和刚才的放在一起。':'我想看看'+inspiration.sources[id].title+'的参考。'
       prompt(q);break
     }
     case 'guideNext':next();break
     case 'guidePlay':
       if(playing){pauseDemo();break}
       if(step()===length()){jump(1,!S.liveBoard)}
       playing=true;bar.dataset.key='';sync();auto();break
     case 'guideList':demoDeck.command('deck:menu');break
     case 'guideJump':jump(+id,!S.liveBoard);break
     case 'guideFull':closePanel();createProject('full');break
     case 'guideLocate':{
       if(!S.liveBoard || !boardDialogue.turns[+id-1])break
       hideMenus();sel=[];selectedLink=-1;refresh()
       focus(+id)
       if(!reducedMotion.matches)for(const key of boardDialogue.turns[+id-1].add){
         el(key)?.animate([{opacity:.42},{opacity:1}],{delay:510,duration:660})
       }
       break
     }
     case 'guideFocus':focus();break
     case 'guideDraft':promptBox.value=chosenDraft;composer();promptBox.focus();break
     case 'guideEyes':frame([...inspiration.eyeIds(S),'readEyes']);break
     case 'guideOld':{
       const ids=['F12','F13','F14','F15','F16']
       pop('保留的工作台草案','<p>资料仍在画布上，已退出本轮引用。</p>'+ids.filter(by).map(k=>'<p>'+esc(by(k).title)+'</p><img style="width:100%" src="'+guideMedia[k][3]+'">').join(''));break
     }
     case 'guideTrial':trial();break
   }
   return true
 }
 document.addEventListener('pointerdown',e=>{if(playing&&!player.contains(e.target))pauseDemo()},true)
 promptBox.addEventListener('input',pauseDemo)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseDemo()})
 return {chapters,jump,active,project,pauseDemo,command,draw,decorate,density,frame,opened,prompt,resetUI,sync}
})()

