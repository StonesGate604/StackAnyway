// Offline storyboard. Only lightweight node IDs are stored with the project.
const guide = (() => {
 const chapters=['最初的困扰','找到关键时刻','三种可能','整理灵感板','只借眼神','给想法命名','还要一个工作台吗？','让软硬件分工','两项任务同时完成','设备断开时','核对我的理解','交给设计师']
 const actions=['发送想法','明确需求','放入旅程图','选择完成提醒','探索其他办法','贴入场景图','放入 24 张参考','按用途整理','圈选两张脸','纠正参考意图','对照外观草案','命名 RoboCam','放入工作台草案','保留轻量方案','区分两项任务','推演连续完成','分开状态和动作','保留排队规则','试试断开连接','整理当前构思','确认参考范围','保存第一版','确认并进入设计']
 const active=()=>stage==='canvas'&&S.guideStep!=null&&!projectReach
 const bar=$('#guideBar')
 const imgKey=i=>'V'+String(i).padStart(2,'0')
 const mood=Array.from({length:24},(_,i)=>imgKey(i+1))
 const boardViews=[
 [],['origin','switching','miss'],['origin','switching','miss','quiet'],
 ['F04','F05','F06','F07','F08'],['F06','F07','F08','done','permission','resume'],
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
 const step=()=>S.guideStep||0
 const chapter=()=>guideTurns[Math.max(0,step()-1)]?.[0]||12
 const project=(mode)=> mode==='full'?roboProject():{...roboProject(),example:false,title:'未命名项目',nodes:[],links:[],refs:[],regions:[],guideStep:0}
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
   switch(t){
    case 1:
     note('origin',0,0,345,'我的想法',guideTurns[0][1],5)
     note('switching',515,-95,245,'工作时','总想切换窗口\n看看进度。',1)
     note('miss',515,160,245,'忙起来','任务做好了，\n我却没发现。',3)
     link('origin','switching');link('origin','miss');break
    case 2:
     note('quiet',0,280,345,'设计要求','继续写作，不切换窗口。',2,3)
     link('origin','quiet','补充',2,0);break
    case 3:
     ;['F04','F05','F06','F07','F08'].forEach((k,i)=>pic(k,-1500+i*253,0,220,225))
     break
    case 4:
     note('done',-1000,390,230,'这次先解决','任务做完了',0,3)
     note('permission',-745,390,230,'另外处理','等待本人批准',3,0)
     note('resume',-490,390,230,'留作备选','开会后接上进度',4,0)
     link('F07','permission','关联',2,0);link('F08','resume','关联',2,0);break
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
     mood.forEach((k,i)=>{const j=i*7%24;pic(k,30+j%8*222,1150+Math.floor(j/8)*255,196,155)})
     break
    case 8:
     ;['眼睛与表情','转动与关节','安装与体量','颜色与材质'].forEach((title,i)=>{
       const x=(i%2)*1220,y=1000+Math.floor(i/2)*745
       node('group'+i,'textnode',x,y,470,title,{text:'0'+(i+1)+'    '+title,weight:0,heading:true})
       for(let j=0;j<6;j++)update(imgKey(i*6+j+1),{x:x+(j%3)*235,y:y+105+Math.floor(j/3)*242})
     })
     break
    case 9:
     update('group0',{x:470})
     region('eyesPair',['V01','V02'],'想参考哪里？','等待确认参考范围',0)
     note('readEyes',808,1145,270,'小栈的猜测','圆润的外壳？\n黑色的脸屏？',4,1)
     break
    case 10:
     for(const id of ['V01','V02'])update(id,{weight:2,tags:['眼神'],focus:['交互'],intentNote:'只借眼神，不借外形与颜色。'})
     region('eyesPair',['V01','V02'],'只借眼神','只借眼睛的表达，不参考外壳和颜色。',0)
     update('group0',{x:470,text:'01   眼睛与表情'});update('readEyes',{title:'必须满足',text:'坐远一点，也能看出任务完成了。',weight:3,color:tones[2]})
     link('V02','readEyes','关联',0,0)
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
   if(n.photo){
     const src=n.photo==='scene'?roboScene:guideMedia[n.photo]?.[3]
     if(!src)return ''
     return '<img alt="'+esc(n.title)+'" draggable="false" style="height:'+n.gh+'px" src="'+src+'"><div class="row"><span data-field="title">'+esc(n.title)+'</span>'+bt('edit:'+n.id,'MoreHorizontal','编辑素材','icon',16)+'</div>'
   }
   if(n.trial)return '<div class="trialDemo"><small>时间推演　 /　相隔 1 秒</small><h3>两项任务，哪个完成了？</h3><div>整理参考 <b>已完成</b></div><div>导出图纸 <b id="trialB">已完成</b></div><div class="trialEyes"><span>⌒　⌒</span><strong id="trialState">A 正在反馈，B 已排队</strong></div><button data-c="guideTrial">'+I('Play',15)+'重播第 1 秒</button></div>'
   if(n.type==='sticky')return '<small data-field="title">'+esc(n.title)+'</small><p data-field="text">'+esc(n.text)+'</p>'
   return ''
 }
 function decorate(){
   for(const n of S.nodes)if(n.guide){
     const e=el(n.id)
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
   const h=B.clientHeight-top-bottom-35
   autoFit=false
   z=cap(Math.min((B.clientWidth-2*pad-42)/(box.w+40),h/(box.h+24)),.06,1.02)
   ox=B.clientWidth/2-(box.x+box.w/2)*z
   oy=top+28+h/2-(box.y+box.h/2)*z
   layout()
   camera?.cancel()
   if(animate&&!reducedMotion.matches&&prev)camera=world.animate([{transform:prev},{transform:world.style.transform}],{duration:610,easing:'cubic-bezier(.22,.72,.22,1)'})
 }
 function focus(t=step(),animate=true){
   frame(boardViews[t],animate&&t>1)
 }
 function pauseDemo(){
   playing=false;clearTimeout(timer)
   const b=$('#guidePlay')
   if(b){b.innerHTML=I('Play',15);b.title='自动演示';b.setAttribute('aria-label',b.title)}
 }
 function resetUI(){
   pauseDemo();clearTimeout(trialTimer);camera?.cancel()
   if(chosenDraft===promptBox.value)promptBox.value=''
   chosenDraft=''
   bar.hidden=true;bar.dataset.key=''
   $('#guideWelcome')?.remove()
 }
 function opened(){
   if(!active())return
   if(!narrow.matches)openAI()
   sync()
   focus(step(),false)
 }
 function action(){
   const label=actions[step()]
   return [isWorking()?'':'guideNext',isWorking()?'小栈正在整理…':label]
 }
 function sync(){
   if(!active()){
     if(!bar.hidden)resetUI()
     return
   }
   const t=step(),wait=isWorking(),draft=guideTurns[t]?.[1]||''
   const key=pid+'-'+t+'-'+wait
   if(bar.dataset.key===key&&!bar.hidden&&$('#guideTools'))return
   bar.hidden=false;bar.dataset.key=key
   const c=S.guideJump||chapter()
   bar.innerHTML='<button data-c="guideList" title="选择演示场次"><strong>'+String(c).padStart(2,'0')+' / 12</strong><span>'+chapters[c-1]+'</span>'+I('ChevronDown',14)+'</button><button data-c="guideFocus" title="定位当前画面" aria-label="定位当前画面">'+I('Crosshair',16)+'</button><button data-c="guidePlay" id="guidePlay" aria-label="'+(playing?'暂停演示':'自动演示')+'" title="'+(playing?'暂停演示':'自动演示')+'">'+I(playing?'Pause':'Play',15)+'</button>'
   if(t===0&&!S.nodes.length&&!$('#guideWelcome')){
     B.insertAdjacentHTML('beforeend','<div id="guideWelcome"><div class="guideDots"><i></i><i></i><i></i></div><h2>先说说你的想法</h2><p>发送右侧的第一句话，看小栈把对话整理到画布上。</p><button class="island" data-c="guidePlay">'+I('Play',15)+' 自动演示</button></div>')
   }
   if(t||S.nodes.length)$('#guideWelcome')?.remove()
   const isSample=!promptBox.value||promptBox.value===chosenDraft
   if(isSample)promptBox.value=wait?'':draft
   chosenDraft=draft
   const opt=t===8?['guideEyes','定位两张脸']:t===16||t===17?['guideTrial','重播推演']:t===20||t===21?['guideEyes','回看眼神参考']:t>=14&&t<=15?['guideOld','展开旧方案']:null
   $('#prompts').innerHTML='<div id="guideTools"><span>示例对话</span>'+(opt?btn(opt[0],opt[1],'ideaChip'):'')+btn(t<22?'guideDraft':'guideFocus',t<22?'填回台词':'定位交接单','ideaChip')+'</div>'
   $('#stepInfo').innerHTML=I('GitBranch',15)+'v1<span> · '+(t===22?'已保存':'构思中')+'</span>'
   composer()
 }
 function turn(t){
   const [num,q,a]=guideTurns[t-1]
   return {q,a,rev:S.rev,ctx:'构思演示 · '+num,at:Date.now(),guideTurn:t,speaker:0,name:roles[0]}
 }
 function jump(i){
   closePanel()
   createProject(true)
   const t=i===13?22:guideTurns.findIndex(row=>row[0]===i)
   for(let n=1;n<=t;n++){addBeat(S,n);messages.push(turn(n))}
   if(i<13)S.guideJump=i
   refIds=S.refs.slice()
   redraw()
   if(t===22)snapshot('构思 v1 · RoboCam')
   focus(t,false)
   if(t===16)trial()
   scrollLatest()
 }
 function advance(){
   if(!active()||isWorking()||approvalCue)return
   const t=step()+1
   if(t>guideTurns.length){
     pauseDemo()
     if(!hasIdea())return notify('请先添加构思内容')
     const before=pid
     return playApprovalCue(()=>{
       if(pid!==before||!active())return
       resetUI()
       sel=[];hist=[];future=[]
       S.handoff='design'
       projectReach=Math.max(projectReach,1)
       go('design')
     })
   }
   if(promptBox.value.trim()&&promptBox.value.trim()!==guideTurns[t-1][1]){
     pauseDemo();return $('#bar').requestSubmit()
   }
   promptBox.value='';chosenDraft=''
   if(D.open)closePanel()
   hideMenus();sel=[];selectedLink=-1;mode='select'
   const old=new Map(S.nodes.map(n=>[n.id,[n.x,n.y]]))
   delete S.guideJump
   addBeat(S,t)
   hist=[];future=[]
   if(t===22)refIds=S.refs.slice()
   const m=turn(t)
   postTurn(m)
   redraw()
   focus(t)
   if(!reducedMotion.matches){
     const from=$('#chatStage').getBoundingClientRect()
     let order=0
     for(const n of S.nodes){
       const e=el(n.id),prior=old.get(n.id)
       if(!n.guide||!e)continue
       if(!prior){
         const pos=vp(n.x+n.w/2,n.y)
         const travel=t<=2?'translate('+((from.x-pos.x)/z)+'px,'+((from.y-pos.y)/z)+'px)':'translateY(32px)'
         e.animate([{opacity:0,transform:travel+' scale(.5) rotate(-4deg)'},{opacity:1,transform:'none'}],{duration:t<3?600:410,delay:(t===7?1480:t<=2?750:1050)+order++*(t===7?28:80),fill:'backwards',easing:'cubic-bezier(.18,.76,.25,1.08)'})
       }else if(n.x!==prior[0]||n.y!==prior[1]){
         e.animate([{transform:'translate('+(prior[0]-n.x)+'px,'+(prior[1]-n.y)+'px)'},{transform:'none'}],{duration:940,delay:1200,easing:'cubic-bezier(.22,.72,.22,1)'})
       }
     }
   }
   if(t===16)trialTimer=setTimeout(()=>{if(active()&&step()===16)trial()},1350)
   if(t===22){snapshot('构思 v1 · RoboCam');pauseDemo()}
   if(playing)timer=setTimeout(auto,Math.min(16800,5600+(m.q.length+m.a.length)*100))
 }
 function next(){pauseDemo();advance()}
 function auto(){
   if(!active()||!playing||step()===22||document.hidden||D.open){pauseDemo();return}
   if(isWorking()){timer=setTimeout(auto,500);return}
   advance()
 }
 function prompt(q){
   if(!active())return false
   pauseDemo()
   if(q===guideTurns[step()]?.[1]){next();return true}
   postTurn({q,a:'已把补充想法放在画布上。演示沿用预设的对话，你可以继续下一步。',rev:S.rev,at:Date.now(),guideTurn:-1})
   const center=pos(B.clientWidth/2,B.offsetTop+B.clientHeight/2),box=S.nodes.length?bounds(S.nodes):null
   const n={id:'note'+uid++,type:'sticky',guide:true,simple:true,title:'补充想法',text:q,w:315,x:box?box.x+box.w+140:center.x-157,y:center.y-90,color:tones[0]}
   S.nodes.push(n);redraw();frame([n.id]);return true
 }
 function command(cmd){
   if(!cmd.startsWith('guide'))return false
   if(!active())return true
   const [key,id]=cmd.split(':')
   if(key!=='guidePlay')pauseDemo()
   switch(key){
     case 'guideNext':next();break
     case 'guidePlay':
       if(playing){pauseDemo();break}
       if(step()===22){jump(1)}
       playing=true;bar.dataset.key='';sync();auto();break
     case 'guideList':
       pop('RoboCam · 场次选择','<p>从所选场次新建演示副本。当前进度保留在「我的项目」。</p><div class="guideList">'+chapters.map((n,i)=>btn('guideJump:'+(i+1),'<small>'+String(i+1).padStart(2,'0')+'</small>'+n,'wide')).join('')+'</div>'+btn('guideJump:13','查看完整画布与交接单')+btn('guideFull','打开原版精简示例','wide'))
       break
     case 'guideJump':jump(+id);break
     case 'guideFull':closePanel();createProject('full');break
     case 'guideFocus':focus();break
     case 'guideDraft':promptBox.value=chosenDraft;composer();promptBox.focus();break
     case 'guideEyes':frame(['V01','V02','readEyes']);break
     case 'guideOld':{
       const ids=['F12','F13','F14','F15','F16']
       pop('保留的工作台草案','<p>资料仍在画布上，已退出本轮引用。</p>'+ids.filter(by).map(k=>'<p>'+esc(by(k).title)+'</p><img style="width:100%" src="'+guideMedia[k][3]+'">').join(''));break
     }
     case 'guideTrial':trial();break
   }
   return true
 }
 document.addEventListener('pointerdown',e=>{if(playing&&!e.target.closest('[data-c="guidePlay"]'))pauseDemo()},true)
 promptBox.addEventListener('input',pauseDemo)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseDemo()})
 return {active,project,action,command,next,draw,decorate,density,opened,prompt,resetUI,sync}
})()

