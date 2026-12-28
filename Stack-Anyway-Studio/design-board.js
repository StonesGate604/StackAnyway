// Designs live in world coordinates. All positioning below runs once, on import.
const designBoard = (() => {
  const cameras = new Map()
  const available = () => isRobo() && (S.guideStep == null || projectReach > 0 || S.guideStep >= (S.liveBoard ? boardDialogue.turns.length : guideTurns.length))
  const shotStyle = () => ({...(S.prd||prd.create()).style, formScale:[[1.19,.8,.77],[1,1,1],[.76,1.08,1.08]][S.prd?.form ?? 1]})

  function prepare() {
    if (stage === 'canvas') boardDialogue.widen()
    if (stage !== 'canvas' || !available() || S.boardEdition >= 3) return
    if (S.boardEdition === 2) {
      // Existing free boards keep all their coordinates, edits and deletions.
      const book=by('folio-book')
      let left=book?.x ?? 0, top=(book?.y ?? 0)-3410
      if (S.nodes.some(n=>n.x<left+1480 && n.x+n.w*factor(n)>left-60 &&
        n.y<top+3310 && n.y+(n.h||320)*factor(n)>top))
        left=Math.max(...S.nodes.map(n=>n.x+n.w*factor(n)),0)+220
      traceIdea(left,top)
      S.boardEdition=3
      return
    }
    S.prd ||= {...prd.create(),ready:true}
    const previous = S.boardEdition === 1
    const legacy = new Map(S.nodes.filter(n => n.type === 'sheet').map(n=>[n.id,n]))
    S.nodes = S.nodes.filter(n => !legacy.has(n.id))
    S.regions ||= []
    delete S.journeyView
    for (const key of Object.keys(journeyBoard.names)) journeyBoard.unfold(S,key)
    // Never arrange an existing project again. Leave its notes and connections in place.
    const x0 = Math.max(1250,...S.nodes.filter(n=>n.sheetGroup!=='flows').map(n=>n.x+n.w*factor(n)+210))
    const y0 = 3410
    const {add,title,top}=compose(S,x0,y0)
    if (!previous) seedFlows(x0+1580,y0)
    else {
      // Move the untouched legacy diagram together. Hand-edited positions stay as saved.
      const flows=S.nodes.filter(n=>n.sheetGroup==='flows')
      const anchor=by('path-title0')
      if(anchor && anchor.y===1100 && flows.every(n=>!n.size &&
        (n.x-anchor.x)%250===0 && [0,65,210,275,436,572,637,789].includes(n.y-anchor.y))){
        const dx=x0+1580-anchor.x,dy=y0-anchor.y
        for(const n of flows){n.x+=dx;n.y+=dy}
      }
    }
    const partsX = 1580
    title('folio-bom',partsX,1080,820,'硬件选型  /  整机用料')
    hardwareCatalog.forEach((part,i)=>{
      const pick=(i===3 ? S.archReview?.records?.at(-1)?.pick : S.hardwareSelection?.picks?.[i]) ?? 0
      const y=1168+i*235
      add('part-'+i,partsX,y,184,part.title,{type:'shape',h:94,form:'rect',color:'#c7dfff'})
      part.list.forEach((v,j)=>{
        const price = S.hardwareSelection?.quotes?.[i+'-'+j]
        const cost = price!=null ? '¥'+price : v.usd!=null ? '$'+v.usd : '待询价'
        const info = [['外购','模组集成','自研'][v.type],v.qty+part.unit,cost].join(' · ')
        add('option-'+i+'-'+j,partsX+242+j*384,y,350,v.name,{form:'copyBlock partOption',text:info+'\n'+v.size+'\n'+v.feature})
      })
      if(part.list[pick]) S.links.push(['part-'+i,'option-'+i+'-'+pick,1,3,'实现',''])
    })
    const archiveY = Math.max(top+630,1280+hardwareCatalog.length*235)
    boardAtlas.forEach(([label],i)=>{
      const ratio=[1.31,1.897,3840/1840,.725][i] || .625
      const y=i<4?archiveY:archiveY+1190+Math.floor((i-4)/4)*409
      add('folio-atlas'+i,i%4*588,y,518,label,{type:'picture',sheetGroup:'atlas',form:'sourceArt',ratio,atlas:i,weight:0,omit:true})
    })
    // Migrate existing links, including links to the former shortcut cards.
    const map=id=>({'folio-flows':'path-title0','folio-system':'path-title2'})[id] || id
    for(const n of legacy.values()){
      const target=by(map(n.id))
      if(!target)continue
      for (const key of ['tags','group','focus','intent','intentNote','weight','omit'])
        if (key in n) target[key]=n[key]
    }
    S.links=S.links.map(([a,b,...tail])=>[map(a),map(b),...tail]).filter(([a,b])=>by(a)&&by(b))
    for (const r of S.regions) r.ids=r.ids.map(map).filter(by)
    traceIdea(x0,0)
    S.boardEdition=3
  }
  function materials() {
    const page={nodes:[],links:[],prd:prd.create()}
    compose(page,0,3410)
    traceIdea(0,0,page)
    return page
  }
  function compose(page,x0,y0) {
    function add(id,x,y,w,title,props={}) {
      page.nodes.push({id,x:x0+x,y:y0+y,w,title,text:title,type:'textnode',sheetGroup:'design',weight:2,...props})
    }
    const title = (id,x,y,w,label,form='flow-title') => add(id,x,y,w,label,{form,heading:true})
    const copy = (id,x,y,w) => {
      const row = page.prd.rows.find(r=>r.id===id)
      if (row) add('prd-'+id,x,y,w,row.title,{form:'copyBlock',prdId:id,text:row.text})
    }
    title('folio-book',0,0,442,'RoboCam','productName')
    title('prd-sub',2,92,442,'产品需求文档   /   AI 任务提醒','productSub')
    copy('aim',2,171,442)
    copy('use',2,311,442)
    add('folio-overview',458,72,488,'RoboCam 外观草图',{type:'picture',form:'productSketch'})
    copy('shell',962,4,392)
    copy('lens',962,151,392)
    copy('clip',962,298,392)
    title('folio-interaction',0,502,700,'AI 任务提醒  /  交互故事板')
    boardShots.forEach(([label,caption],i)=>{
      const id='folio-shot'+i
      add(id,i*280,582,246,label,{type:'shot',shot:i,form:'filmFrame',text:page.prd.story?.[i]?.caption || caption,duration:page.prd.story?.[i]?.duration || 4})
      if(i) page.links.push(['folio-shot'+(i-1),id,1,3,'实现',''])
    })
    const rest = ['scenario','function','eyes','queue','quiet','boundary','test','verify','open',
      ...page.prd.rows.filter(row=>row.id.startsWith('user')).map(row=>row.id)]
    rest.forEach((id,i)=>copy(id,i%3*471,984+Math.floor(i/3)*202,407))
    title('folio-software',0,1630+Math.max(0,Math.ceil(rest.length/3)-3)*202,534,'桌面软件  /  任务状态条')
    const top = page.nodes.at(-1).y-y0
    copy('strip',0,top+88,432)
    copy('return',0,top+244,432)
    ;[['整理设计参考','已完成'],['导出图纸','运行中']].forEach(([name,status],i)=>{
      add('desktop-item'+i,540,top+84+132*i,326,name,{type:'shape',form:'rect taskBox',color:'#ffffff',h:84})
      add('desktop-status'+i,960,top+84+132*i,208,status,{type:'shape',form:'rect taskBox',color:i?'#cee3ff':'#bdeccf',h:84})
      page.links.push(['desktop-item'+i,'desktop-status'+i,1,3,'实现',''])
    })
    return {add,title,top}
  }
  // These are ordinary whiteboard objects. The example supplies their initial
  // positions once. Moving or reconnecting them never runs a layout pass.
  function traceIdea(x,y,page=S) {
    const put=(key,dx,dy,w,text,props={})=>{
      const n={id:'idea-'+key,type:'textnode',x:x+dx,y:y+dy,w,text,
        title:text.split('\n')[0],weight:2,sheetGroup:'design',...props}
      page.nodes.push(n)
      return n
    }
    const note=(id,x,y,w,title,text,color)=>put(id,x,y,w,text,
      {title,type:'sticky',simple:true,form:'titledNote',color})
    const shape=(id,x,y,w,h,text,form,color)=>put(id,x,y,w,text,
      {type:'shape',h,form,color})
    const ink=(id,x,y,pts,color='#649af5')=>{
      const w=Math.max(...pts.map(p=>p[0]))+2,h=Math.max(...pts.map(p=>p[1]))+2
      put(id,x,y,w,'',{title:'画笔',type:'stroke',h,points:pts.join(' '),color,omit:true,heading:true})
    }
    const ref=(key,x,y,w,h,title)=>{
      const n=put(key,x,y,w,'',{type:'picture',title,photo:key,src:'guide:'+key,gh:h,guide:true})
      if(key==='scene')n.src='robocam:scene'
    }
    const connect=(a,b,from=2,to=0,relation='实现')=>page.links.push(['idea-'+a,'idea-'+b,from,to,relation,''])
    const caption=(key,x,y,w,text,size=1)=>put(key,x,y,w,text,{size,heading:true})
    const yellow='#ffe182',rose='#ffb8a8',blue='#aed7ff',mint='#a9eac9',lilac='#d8c4ff'

    caption('start',0,0,652,'AI 做完了，怎么让我知道？',1.93)
    ink('underline',10,68,[[0,5],[15,4],[89,1],[173,0],[207,2],[232,4],[164,5],[115,8],[57,10]])
    note('first',0,160,289,'我在写作','让 Codex 在后台\n整理设计参考。',yellow)
    note('switch',380,160,274,'等它的时候','总忍不住切回去看，\n刚才写到哪儿了？',rose)
    note('miss',750,160,280,'专心写作时','等我想起来再看，\n任务早就完成了。',blue)
    connect('first','switch',1,3)
    connect('switch','miss',1,3)
    ref('scene',1092,114,290,179,'我的工位 · 视线落在屏幕上')
    shape('focus',505,392,365,135,'想及时知道结果，\n也想留在当前窗口。','round',lilac)
    connect('switch','focus')
    connect('miss','focus')
    note('toast',28,642,322,'弹出系统通知','能看到结果，但弹窗会\n盖住正在写的内容。',rose)
    note('bar',525,642,325,'留一条桌面状态栏','能看清任务名，可我不一定\n会注意到它变了。',blue)
    note('eye',1021,642,332,'让桌面伙伴动一下','余光能捕捉到变化。\n可是哪件事完成了？',yellow)
    connect('focus','toast',3,0)
    connect('focus','bar')
    connect('focus','eye',1,0)
    ink('x1',11,621,[[0,0],[11,11],[28,29],[40,43]],'#f46d52')
    ink('x2',11,622,[[0,40],[12,28],[29,12],[43,1]],'#f46d52')
    caption('skip',129,846,330,'先放一放，别打断写作。',.8)
    shape('both',495,962,480,98,'用眼神引起注意，用文字说明结果。','rect',mint)
    connect('bar','both')
    connect('eye','both')
    caption('why',0,1122,795,'把提醒放在哪儿？',1.45)
    ref('V13',0,1238,286,190,'显示器上沿 · 不占桌面')
    ref('V02',346,1238,270,190,'只借眼神，不照搬外壳')
    note('mount',704,1263,299,'抬眼就能看到','把它做成摄像头，\n夹在显示器上方。',yellow)
    note('expression',1082,1263,300,'只动眼睛','平时安静待机，\n完成时弯眼微笑。',mint)
    connect('both','mount')
    connect('V02','mount',1,3,'关联')
    connect('mount','expression',1,3)
    // Two editable sketches made with the same rectangles, ellipses and
    // freehand strokes as the toolbar. Ungrouping exposes each eye and lens.
    const face=(key,dx,happy)=>{
      const start=page.nodes.length
      const dy=1590
      shape(key,dx,dy,293,156,'','rect','#2c2e32')
      page.nodes.at(-1).title=happy?'完成表情':'待机表情'
      shape(key+'-lens',dx+134,dy+16,80,80,'','round','#858a9f').size=.31
      shape(key+'-glass',dx+139,dy+21,80,80,'','round','#13151d').size=.186
      for(const [i,offset] of [78,215].entries()) {
        if(happy){
          const arch=Array.from({length:19},(_,i)=>[Math.round(5+60*i/18),Math.round(35-27*Math.sin(i*Math.PI/18))])
          ink(key+i,dx+offset-35,dy+70,arch,'#a9eac9')
        } else shape(key+i,dx+offset-10,dy+65,80,194,'','round','#aed7ff').size=.25
      }
      for(const n of page.nodes.slice(start)) {
        n.group='sketch-'+key
        n.heading=true
        delete n.omit
      }
    }
    face('idle',224,false)
    face('smile',822,true)
    caption('idle-label',320,1770,200,'任务进行中',.84)
    caption('smile-label',925,1770,184,'任务完成',.84)
    connect('idle','smile',1,3)
    connect('expression','smile')
    connect('V13','idle')
    ink('ray1',1134,1610,[[0,21],[18,6],[27,1]],'#ffa23c')
    ink('ray2',1146,1655,[[0,3],[36,0]],'#ffa23c')
    ink('ray3',1137,1691,[[0,0],[26,12]],'#ffa23c')
    caption('timing',0,1895,880,'每次完成都要动吗？',1.45)
    shape('event',0,2088,252,91,'收到任务完成事件','rect',blue)
    shape('gate',402,2016,314,235,'正在开会，或\n设备离线？','diamond',yellow)
    shape('silent',886,2088,345,94,'仅更新桌面状态，保留结果','rect',mint)
    shape('active',366,2392,387,92,'眼睛微笑，状态条显示任务名','rect',mint)
    connect('event','gate',1,3)
    connect('gate','silent',1,3)
    connect('gate','active')
    caption('yes',800,2080,77,'是',.84)
    caption('no',583,2283,77,'否',.84)
    note('rapid',878,2350,394,'如果两项任务相隔一秒完成呢？','电脑立即更新两项状态，\n摄像头按顺序播完两次表情。',lilac)
    connect('active','rapid',1,3)
    caption('check',0,2638,390,'怎么验收？',1.45)
    note('test',0,2818,366,'试一次','我不切换窗口，也能知道\n哪项任务完成了。',blue)
    note('test2',492,2818,365,'同时试两次','两条结果都能找到，第二个\n表情不会盖掉第一个。',yellow)
    note('test3',923,2818,349,'再试一次会议模式','没有声音和动作。点状态条，\n仍然能回到原来的会话。',mint)
    connect('active','test',2,1)
    connect('rapid','test2')
    connect('silent','test3',1,1)
    shape('settled',446,3130,482,92,'第一版先做无声提醒，跟拍留待验证。','rect',lilac)
    for(const k of ['test','test2','test3'])connect(k,'settled')
    if(page.nodes.some(n=>n.id==='folio-book')) page.links.push(['idea-settled','folio-book',2,0,'实现',''])
  }
  function seedFlows(x0,y0) {
    const rows = [
      ['任务提醒流程', ['发起任务','切回工作窗口','收到完成事件','点击状态条','返回原会话']],
      ['设备反馈', ['桌面更新状态','检查设备连接','检查会议模式','微笑提示','恢复待机']],
      ['指令与信号', ['桌面客户端','USB 集线器','ESP32-S3 主控','8×8 转 6×6','双眼灯板']],
    ]
    function flow(key,title,x,y,kind='step') {
      const heading = kind === 'title'
      S.nodes.push({id:'path-'+key,type:heading?'textnode':'shape',sheetGroup:'flows',
        form:heading?'flow-title':'rect',h:heading?40:82,x:x0+x,y:y0+y,w:heading?780:190, title,text:title, weight:2,
        color:({step:'#ffffff',title:'#111827',source:'#c7dfff',branch:'#ffe69c',done:'#bdeccf'})[kind]})
    }
    const link = (a,b,dir=1) => S.links.push(['path-'+a,'path-'+b,dir,(dir+2)%4,'实现',''])
    rows.forEach(([title,list],r)=>{
      const y=[0,210,572][r]
      flow('title'+r,title,0,y,'title')
      list.forEach((text,i)=>{
        flow(r+'-'+i,text,250*i,y+65,i===0?'source':i===4?'done':'step')
        if(i)link(r+'-'+(i-1),r+'-'+i)
      })
    })
    flow('offline','离线时仅桌面提示',250,436,'branch')
    flow('quiet','会议中保持静默',500,436,'branch')
    link('1-1','offline',2)
    link('1-2','quiet',2)
    flow('motion','舵机动作队列',500,789,'branch')
    flow('servo','三轴运动机构',750,789,'done')
    link('2-2','motion',2)
    link('motion','servo')
  }
  function sketch(){
    const style = S.prd?.style || prd.create().style
    return `<svg class="folioDevice" viewBox="62 0 252 166" fill="none" stroke="#202027" stroke-width="1.6" stroke-linejoin="round">
      <g transform="translate(5 1)">
      <path fill="#b9bbc1" d="M114 117l40-16 77 14-41 19v20l-76-13z"/>
      <path fill="#fff" d="M114 117l76 12v12l-76-11zM190 129l41-18v12l-41 18z"/>
      <path fill="#e6e5ea" d="M149 95v18q0 12 23 12t24-9V93"/>
      <path fill="#c6c7cf" d="M103 32L145 12q4-2 14 0l105 14q15 2 15 15v48q0 11-9 14l-39 18z"/>
      <path fill="#fff" d="M103 32L145 12q4-2 14 0l105 14q8 1 11 6l-38 20z"/>
      <g transform="matrix(1 .15 0 1 94 29)">
      <rect width="146" height="76" rx="15" fill="${esc(style.tint)}"/>
      <rect x="6" y="6" width="134" height="64" rx="10" fill="#24242b"/>
      <circle cx="73" cy="17" r="6" stroke="#878791"/><circle cx="74" cy="16" r="1.6" fill="white"/>
      <path d="M31 48q10-21 20 0m44 0q10-21 20 0" stroke="${esc(style.light)}" stroke-width="5" stroke-linecap="round"/>
      </g><path d="M251 72v18m6-21v18m6-21v18m6-21v18" stroke-width="2.8" stroke-linecap="round"/>
      </g></svg>`
  }
  const originals = new Map()
  async function loadArt(img) {
    const id = Number(img.dataset.atlas)
    const art = boardAtlas[id][1]
    // The published page keeps each sheet as a file, the offline file packs it.
    if (art.endsWith('.svg')) { img.src = art; return }
    if (!originals.has(id)) {
      const bytes = Uint8Array.from(atob(art), c=>c.charCodeAt(0))
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
      originals.set(id,new Response(stream).arrayBuffer().then(buffer=>
        URL.createObjectURL(new Blob([buffer],{type:'image/svg+xml'}))))
    }
    img.src = await originals.get(id)
  }
  const observer = new IntersectionObserver(entries=>{
    for (const e of entries) if (e.isIntersecting) {
      observer.unobserve(e.target)
      loadArt(e.target)
    }
  })
  // Far out, the questions stay readable and lead back into each part.
  const parts = [['start','为什么要提醒'],['journey-q','什么时候打断'],['remind','怎么提醒'],['why-new','放在哪里'],['eyes-q','眼神怎么读'],['forms','长什么样'],
    ['hub-q','桌面怎么配合'],['timing','出错怎么办'],['check','第一版做什么'],['folio-book','产品和故事板'],['folio-software','拿去试一试']]
  function overview() {
    let map = $('#boardMap')
    if (!map) { map=document.createElement('div'); map.id='boardMap'; B.append(map) }
    const on = S.wide && stage==='canvas' && z<.24
    map.hidden = !on
    if (!on) return
    map.innerHTML = parts.map(([id,name],i)=>{
      const n=by(id.startsWith('folio')?id:'idea-'+id)
      return n ? `<button type="button" data-c="boardPart:${n.id}" style="transform:translate(${ox+n.x*z}px,${oy+n.y*z-32}px)"><b>${i+1}</b>${name}</button>` : ''
    }).join('')
  }
  function openPart(id) {
    const n=by(id)
    if(!n)return
    const {pad,top}=boardMargins()
    autoFit=false
    z=cap((B.clientWidth-2*pad)/1400,.3,1)
    ox=pad+20-n.x*z
    oy=top+30-n.y*z
    layout()
  }
  let cache, thumbKey
  function thumbnails() {
    const frames = $$('#nodes canvas[data-frame]')
    if (!frames.length) return
    const style = shotStyle(), story = S.prd?.story || boardShots.map(()=>({}))
    const key = JSON.stringify([story,style])
    if (key !== thumbKey) {
      const container = document.createElement('div')
      let scene
      try {
        scene = window.storyScene(container,style)
        cache = boardShots.map((_,i)=>{
          const c=document.createElement('canvas')
          c.width=448; c.height=242
          scene.still(i,story,c)
          return c
        })
        thumbKey=key
      } catch {
        frames.forEach(c=>c.replaceWith(document.createTextNode(boardShots[+c.dataset.frame][1])))
        return
      } finally {scene?.close()}
    }
    for (const c of frames) c.getContext('2d').drawImage(cache[+c.dataset.frame],0,0)
  }
  const angles = ['自动运镜','第三人称','第一人称','产品特写']
  const field = (n,k) => `<${k==='title'?'strong':'p'} data-field="${k}">${esc(n[k])}</${k==='title'?'strong':'p'}>`
  function draw(n) {
    if(n.form==='titledNote'||n.form?.includes('copyBlock'))return field(n,'title')+field(n,'text')
    if(n.form==='productSketch')return sketch()+field(n,'title')
    if(n.atlas!=null)return `<img style="aspect-ratio:1 / ${n.ratio}" data-atlas="${n.atlas}" alt="${esc(n.title)}" draggable="false">`+field(n,'title')
    if(n.type!=='shot')return ''
    return `<div class="frameVisual"><canvas data-frame="${n.shot}" width="448" height="242"></canvas></div>
      <div class="frameBar">${bt('playShot:'+n.id,'Play','从这里沿连线播放','framePlay',17)}
        ${btn('viewShot:'+n.id,angles[n.view||0],'frameView')}
        <label><input type="number" min="0.5" step="0.5" max="60" value="${n.duration}" aria-label="分镜时长（秒）"> s</label>
      </div>${field(n,'title')}${field(n,'text')}`
  }
  function changed(n) {
    const row=n.prdId && S.prd?.rows.find(r=>r.id===n.prdId)
    if(row) {
      Object.assign(row,{title:n.title,text:n.text})
      S.prd.version++
    }
    if(n.id==='folio-shot'+n.shot && S.prd) {
      S.prd.story ||= boardShots.map(()=>({}))
      S.prd.story[n.shot]={...S.prd.story[n.shot],caption:n.text,duration:n.duration}
    }
  }
  let playing, raf
  function stop() {
    cancelAnimationFrame(raf)
    if (!playing) return
    const {host,scene,button}=playing
    scene.close()
    host.classList.remove('running')
    button.innerHTML=I('Play',17)
    button.title='从这里沿连线播放'
    button.setAttribute('aria-label',button.title)
    playing=null
  }
  function play(n,seen=new Set()) {
    stop()
    if(!n||seen.has(n.id)||B.hidden)return
    seen.add(n.id)
    const host=el(n.id).querySelector('.frameVisual'), button=el(n.id).querySelector('.framePlay')
    let scene
    try { scene=window.storyScene(host,shotStyle()) }
    catch { notify('当前浏览器无法播放三维分镜'); return }
    playing={n,host,scene,button}
    button.innerHTML=I('Pause',17)
    button.title='停止播放'
    button.setAttribute('aria-label',button.title)
    host.classList.add('running')
    const story=S.prd?.story || boardShots.map(()=>({}))
    const start=performance.now()
    function step(t) {
      if(!host.isConnected || B.hidden || stage!=='canvas') return stop()
      const u=cap((t-start)/(n.duration*1000),0,1)
      scene.draw(n.shot,u,n.view||0,story,true)
      if(u<1)raf=requestAnimationFrame(step)
      else {
        const next=S.links.find(([a,b])=>a===n.id&&by(b)?.type==='shot'&&!seen.has(b))
        if(next)play(by(next[1]),seen)
        else stop()
      }
    }
    raf=requestAnimationFrame(step)
  }
  function mount() {
    stop()
    observer.disconnect()
    if (B.hidden) return
    $$('#nodes [data-atlas]').forEach(img=>observer.observe(img))
    thumbnails()
    for(const input of $$('#nodes .frameBar input')) {
      input.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')input.blur()}
      input.onchange=()=>{
        const n=by(input.closest('.node').dataset.id)
        const value=cap(Number(input.value)||n.duration,.5,60)
        input.value=value
        if(n.duration===value)return
        remember()
        n.duration=value
        changed(n)
        save()
      }
    }
  }
  function command(cmd) {
    if (['design','startDesign','pd-board','pd-system'].includes(cmd)) {
      if(stage!=='canvas')go('canvas')
      return true
    }
    if(stage!=='canvas')return false
    const [c,id]=cmd.split(':')
    if(c==='boardPart') openPart(id)
    else if(c==='playShot') {
      if(playing?.n.id===id)stop()
      else play(by(id))
    } else if(c==='viewShot'){
      const n=by(id)
      remember()
      n.view=((n.view||0)+1)%4
      el(id).querySelector('.frameView').textContent=angles[n.view]
      if(playing?.n!==n)play(n)
      save()
    } else if(c==='addShot') {
      pop('插入分镜',boardShots.map(([name],i)=>btn('newShot:'+i,name+I('Plus',17),'line')).join(''))
    } else if(c==='newShot'){
      closePanel()
      remember()
      const i=+id, [title,text]=boardShots[i]
      const n={id:'m'+uid++,type:'shot',form:'filmFrame',title,text,shot:i,duration:4,
        x:(B.clientWidth/2-ox)/z-123,y:(B.clientHeight/2-oy)/z-150,w:246}
      S.nodes.push(n)
      autoFit=false
      mode='select'
      sel=[n.id]
      selectedLink=-1
      render()
      save()
    } else return false
    return true
  }
  function rememberCamera(){
    if(stage==='canvas' && S.boardEdition>=2)cameras.set(pid,[ox,oy,z])
  }
  function restore(home=false){
    if(S.liveBoard && !home && !cameras.has(pid))return
    if(!(S.boardEdition>=2))return
    const last=cameras.get(pid)
    const origin=by('idea-start')||by('folio-book')
    if(last && !home) [ox,oy,z]=last
    else if(origin && (!guide.active() || home)){
      const {pad,top,bottom}=boardMargins()
      const h=B.clientHeight-top-bottom
      z=cap(Math.min((B.clientWidth-2*pad)/1382,h/902),.05,1.14)
      ox=B.clientWidth/2-(origin.x+691)*z
      oy=top+h/2-(origin.y+451)*z
    } else return
    autoFit=false
    layout()
  }
  return {materials,prepare,overview,step(dir){
    const all=parts.map(([id])=>by(id.startsWith('folio')?id:'idea-'+id)).filter(Boolean)
    const x=(B.clientWidth/2-ox)/z,y=(B.clientHeight/2-oy)/z
    const at=all.reduce((best,n,i)=>{const d=Math.hypot(n.x+700-x,(n.y+500-y)*2);return d<best[0]?[d,i]:best},[1/0,0])[1]
    openPart(all[cap(at+dir,0,all.length-1)]?.id)
  },draw,changed,mount,restore,rememberCamera,command}
})()
