// Design sources stay in the project. The board stores positions and references, never rendered images.
const designBoard = (() => {
  const nav = $('#sheetNav')
  const views = {ideas:'构思', designs:'设计稿', flows:'流程图', journey:'用户旅程', atlas:'项目图集'}
  const positions = new Map()
  const available = () => isRobo() && (S.guideStep == null || projectReach > 0 || S.guideStep >= guideTurns.length)
  const section = () => S.journeyView ? 'journey' : (positions.get(pid)?.section || (S.guideStep == null ? 'designs' : 'ideas'))
  const num = n => String(n + 1).padStart(2,'0')
  const shotStyle = () => ({...S.prd.style, formScale:[[1.19,.8,.77],[1,1,1],[.76,1.08,1.08]][S.prd.form ?? 1]})
  function prepare() {
    if (stage !== 'canvas' || !available()) return
    if (!S.prd) S.prd = {...prd.create(), ready:true}
    if (S.boardEdition) {
      for (const node of S.nodes) {
        if (node.shot != null) node.text = S.prd.story?.[node.shot]?.caption || boardShots[node.shot][1]
      }
      return
    }
    S.boardEdition = 1
    const x0 = Math.max(3300,...S.nodes.map(n=>n.x+n.w*factor(n)+440))
    function sheet(key, title, x, y, w, text, extra={}) {
      S.nodes.push({id:'folio-'+key, type:'sheet', sheet:key, title, text, x:x+x0, y, w,
        sheetGroup:'designs', tags:[title], weight:2, intent:'直接采用', ...extra})
    }
    sheet('book','产品需求文档',0,0,384,'产品定义、用户场景与验收标准')
    sheet('overview','工业设计',408,0,384,'机身、镜头与显示器夹座')
    sheet('software','桌面软件',816,0,384,'任务状态条与返回会话')
    sheet('interaction','交互故事板',0,268,1200,'AI 任务提醒')
    boardShots.forEach(([title,text],i)=>sheet('shot'+i,title,i*244,338,224,text,{shot:i}))
    sheet('flows','交互流程图',0,564,384,'任务完成、会议静默与离线分支')
    sheet('system','系统架构图',408,564,384,'桌面客户端、主控、灯板和执行机构')
    sheet('bom','技术方案与选型',816,564,384,'自研与外购、模块对比及整机成本')
    // These are ordinary editable board objects and semantic connections.
    const rows = [
      ['任务提醒流程', ['发起任务','切回工作窗口','收到完成事件','点击状态条','返回原会话']],
      ['设备反馈', ['桌面更新状态','检查设备连接','检查会议模式','微笑提示','恢复待机']],
      ['指令与信号', ['桌面客户端','USB 集线器','ESP32-S3 主控','8×8 转 6×6','双眼灯板']],
    ]
    function flow(key,title,x,y,kind='step') {
      const heading = kind === 'title'
      S.nodes.push({id:'path-'+key,type:heading?'textnode':'sticky',simple:!heading,sheetGroup:'flows',
        form:'flow-'+kind, x:x0+x, y:1100+y,w:heading?780:190, title,text:title, weight:2,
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
    boardAtlas.forEach(([title],i)=>sheet('atlas'+i,title,i%4*340,2390+Math.floor(i/4)*273,316,
      'Stack Anyway · 设计档案',{sheetGroup:'atlas',atlas:i,weight:0,omit:true}))
  }
  const cover = (key) => {
    const style = S.prd.style
    if (key === 'overview') return `<svg class="folioDevice" viewBox="0 0 360 166" fill="none" stroke="#202027" stroke-width="1.6" stroke-linejoin="round">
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
    if (key === 'book') return `<div class="folioPage"><small>RoboCam　 /　 PRD　 v${S.rev}.${S.prd.version}</small><b>AI 任务提醒</b><p>${esc(S.prd.rows.find(r=>r.id==='aim')?.text||S.prd.rows[0]?.text||'')}</p></div>`
    if (key === 'software') return `<div class="folioScreen"><strong>RoboCam <span>•••</span></strong><div><i></i>整理参考<b>已完成</b></div><div><i></i>导出图纸<b>运行中</b></div></div>`
    if (key === 'bom') return `<div class="folioTable">${[['主控','ESP32-S3','外购'],['双眼灯板','2 × 6×6 RGB','自研'],['摄像头','OV5693','外购']].map(([a,b,c])=>`<div>${a}<span>${b}</span><em>${c}</em></div>`).join('')}</div>`
    const sys=key==='system'
    return `<svg viewBox="0 0 340 110" class="folioMap"><path d="M78 55H234M178 55Q190 55 190 42V32Q190 20 202 20H234M178 55Q190 55 190 68V78Q190 90 202 90H234" fill="none" stroke="#7c8392" stroke-width="1.8"/>${(sys?['客户端','主控','摄像头','灯板','舵机']:['完成','通知','静默','表情','离线']).map((v,i)=>`<g transform="translate(${[4,112,232,232,232][i]} ${[41,41,6,41,76][i]})"><rect width="88" height="28" rx="7" stroke="#292b32" fill="${i===1?(sys?'#d8ceff':'#ffe292'):'#fff'}"/><text fill="#20242d" text-anchor="middle" x="44" y="19" font-size="14">${v}</text></g>`).join('')}</svg>`
  }
  function draw(n) {
    const action = 'sheet:'+n.id
    const arrow = bt(action,'ArrowUpRight','打开'+n.title,'folioGo',19)
    if (n.sheet==='interaction') return `<div class="folioRibbon"><b>交互故事板</b><span>AI 任务提醒</span>${btn(action,I('Play',16)+'播放故事板','folioPlay')}</div>`
    if (n.shot!=null) return `<div class="folioShot"><span class="folioDuration">${S.prd.story?.[n.shot]?.duration || 4} s</span><canvas width="448" height="242" data-frame="${n.shot}"></canvas><div><em>${num(n.shot)}</em>${esc(n.title)}${arrow}</div></div>`
    if (n.atlas!=null) return `<div class="folioArchive"><img data-atlas="${n.atlas}" alt="${esc(n.title)}" draggable="false"><div>${esc(n.title)}${arrow}</div></div>`
    return `<div class="folioCard"><div class="folioArt">${cover(n.sheet)}</div><div class="folioCaption"><b>${esc(n.title)}</b>${arrow}</div></div>`
  }
  const originals = new Map()
  async function loadArt(img) {
    const id = Number(img.dataset.atlas)
    if (!originals.has(id)) {
      const bytes = Uint8Array.from(atob(boardAtlas[id][1]), c=>c.charCodeAt(0))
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
  let cache, thumbKey
  function thumbnails() {
    const frames = $$('#nodes canvas[data-frame]')
    if (!frames.length) return
    const style = shotStyle(), story = S.prd.story || boardShots.map(()=>({}))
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
  function mount() {
    observer.disconnect()
    nav.hidden = stage !== 'canvas' || !available()
    document.body.classList.toggle('reviewingSheets',!nav.hidden && section()!=='ideas')
    if (nav.hidden) return
    nav.innerHTML = Object.entries(views).map(([id,title]) =>
      `<button data-c="area:${id}" aria-pressed="${id===section()}">${title}</button>`).join('')
    nav.classList.toggle('withGuide',guide.active() && section()==='ideas')
    if (section()==='journey') {
      nav.innerHTML += `<select aria-label="选择用户旅程">${Object.entries(journeyBoard.names).map(([id,title])=>
        `<option value="${id}" ${id===S.journeyView?'selected':''}>${title}</option>`).join('')}</select>`
      nav.querySelector('select').onchange=e=>focus('journey',e.target.value)
    }
    $$('#nodes [data-atlas]').forEach(img=>observer.observe(img))
    thumbnails()
  }
  function focus(key, journey='compare', move=true) {
    if (!available() || stage!=='canvas') return
    closeIdeas()
    hideMenus()
    sel=[];selectedLink=-1
    if (S.journeyView && (key!=='journey'||journey!==S.journeyView)) journeyBoard.fold(S)
    if (key==='journey') {
      S.regions ||= []
      if(!journeyBoard.targets(journey).length) journeyBoard.unfold(S,journey)
      S.journeyView=journey
    }
    positions.set(pid,{section:key})
    render()
    const nodes = S.nodes.filter(n=>key==='ideas' ? !n.sheetGroup && !n.journey :
      key==='journey' ? n.journey===journey : n.sheetGroup===key)
    if (!nodes.length) { fit(); return }
    const old=world.style.transform
    const {x,y,w,h}=bounds(nodes)
    const {pad,top,bottom}=boardMargins()
    const margin = top + (guide.active() && key==='ideas'?52:0)
    const height=B.clientHeight-margin-bottom
    autoFit=false
    z=cap(Math.min((B.clientWidth-pad*2)/w,height/h,1.18),.04,1.18)
    ox=B.clientWidth/2-(x+w/2)*z
    oy=margin+height/2-(y+h/2)*z
    layout()
    if (move&&!reducedMotion.matches) world.animate([{transform:old},{transform:world.style.transform}],{duration:440,easing:'cubic-bezier(.2,.7,.2,1)'})
    save()
  }
  function restore() {
    if (!available()) return
    const last=positions.get(pid)
    if (last?.view) {
      ;[ox,oy,z]=last.view
      autoFit=false
      layout()
    } else if (!guide.active()) focus(section(),S.journeyView,false)
  }
  function rememberCamera() {
    if (stage==='canvas' && available()) positions.set(pid,{section:section(),view:[ox,oy,z]})
  }
  function open(n) {
    if (!n) return
    if (n.atlas!=null) return showOriginal(n.atlas)
    if (n.sheet==='flows') return focus('flows')
    const to=n.shot!=null?'interaction':n.sheet==='bom'?'system':n.sheet
    if(S.prd.patch && ((S.prd.patch.story && to!=='interaction')||(S.prd.patch.local && to!=='overview'))) {
      notify('还有一份修改预览，先应用或放弃即可继续。')
      return
    }
    prd.openDirect(to,n.shot||0,n.sheet==='bom'?1:0)
    go('design')
    if (n.sheet==='interaction'&&!S.prd.patch) document.querySelector('.sbPlay')?.click()
  }
  function showOriginal(index) {
    const dialog=document.createElement('dialog')
    dialog.className='atlasViewer'
    document.body.append(dialog)
    dialog.innerHTML=`<div><button aria-label="上一张">${I('ArrowLeft',18)}</button><b></b><button aria-label="下一张">${I('ArrowRight',18)}</button><span></span><button>适应</button><button>−</button><output></output><button>+</button><button aria-label="返回白板">${I('X',18)}</button></div><section><img draggable="false"></section>`
    dialog.onclose=()=>dialog.remove()
    dialog.showModal()
    const img=dialog.querySelector('img'), box=dialog.querySelector('section')
    let scale=1
    function resize(k) {
      scale=cap(k,.12,3)
      img.style.width=img.naturalWidth*scale+'px'
      dialog.querySelector('output').textContent=Math.round(scale*100)+'%'
    }
    const fitArt=()=>resize(Math.min((box.clientWidth-50)/img.naturalWidth,(box.clientHeight-50)/img.naturalHeight))
    function show(i) {
      index=(i+boardAtlas.length)%boardAtlas.length
      dialog.querySelector('b').textContent=num(index)+'　'+boardAtlas[index][0]
      img.dataset.atlas=index
      img.onload=()=>{fitArt();box.scrollTo(0,0)}
      loadArt(img)
    }
    const commands=[()=>show(index-1),()=>show(index+1),fitArt,()=>resize(scale/1.25),()=>resize(scale*1.25),()=>dialog.close()]
    dialog.querySelectorAll('button').forEach((b,i)=>b.onclick=commands[i])
    dialog.onkeydown=e=>{
      e.stopPropagation()
      if(e.key==='ArrowLeft')show(index-1)
      if(e.key==='ArrowRight')show(index+1)
    }
    img.ondblclick=()=>scale<1?resize(1):fitArt()
    show(index)
  }
  function command(cmd) {
    if (!isRobo()) return false
    if (stage==='canvas' && available() && !sel.length && section()==='designs' && /^q:[012]$/.test(cmd)) {
      open(by('folio-'+['book','interaction','system'][Number(cmd.slice(2))]))
      return true
    }
    if (cmd.startsWith('area:')) {focus(cmd.slice(5));return true}
    if (cmd.startsWith('sheet:')) {open(by(cmd.slice(6)));return true}
    if (cmd==='pd-board') {go('canvas');return true}
    if (cmd==='design'||cmd==='startDesign'||cmd==='pd-system') {
      if(stage!=='canvas')go('canvas')
      open(by(cmd==='pd-system'?'folio-system':'folio-book'))
      return true
    }
    return false
  }
  const viewKey = () => stage==='canvas' && available() ? section() : ''
  const hints = {
    designs:['一起看看设计稿','可以打开一份设计，或者从一段分镜开始。'],
    flows:['哪一步需要调整？','双击节点编辑内容，拖动连接点调整流程。'],
    atlas:['项目图集','这里保留了 Stack Anyway 的原始流程图和设计资料。'],
    journey:['从哪个场景开始？','选中旅程图上的便签，和我讨论用户的需求。'],
  }
  return {prepare,draw,mount,restore,rememberCamera,open,command,viewKey, greeting:()=>hints[viewKey()]}

})()
