// Flat SVG masters, animated with perspective only during a gesture.
const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)")
const agentColors=["#ffffff","#dc62ea","#ffb49b","#ff9975","#ff7949","#40d586","#71b5ff"]
const cast = (()=>{
  const team = [["Assistant","小栈","#FFFFFF",-4,65,65,36],["Designer","设计师","#DC62EA",5,65,69,36],["Architect","系统架构师","#FF4956",-1,64,67,42],["Hardware","硬件工程师","#FFB49B",-4,62,66,37],["Firmware","固件工程师","#FF9975",3,64,66,34],["Software","软件工程师","#4E9EFF",-5,66,70,36],["Structure","结构工程师","#FF7949",-2,64,73,36],["Mechanics","机械工程师","#FF8A48",-6,64,75,37],["Delivery","交付专家","#40D586",4,67,70,36]]
  const base = [
    "<g transform=\"rotate(-4 64 68)\"><rect x=\"16\" y=\"20\" width=\"96\" height=\"96\" rx=\"15\" fill=\"#FFFFFF\"/><g transform=\"translate(65 65)\"><g class=\"gaze\"><g class=\"lids\"><rect x=\"-23.5\" y=\"-12.5\" width=\"11\" height=\"25\" rx=\"5.5\" fill=\"#1C1C24\"/><rect x=\"12.5\" y=\"-12.5\" width=\"11\" height=\"25\" rx=\"5.5\" fill=\"#1C1C24\"/></g></g></g></g>",
    "<g transform=\"rotate(5 64 68)\"><rect x=\"16\" y=\"20\" width=\"96\" height=\"96\" rx=\"15\" fill=\"#DC62EA\"/><g transform=\"rotate(-17 56 23)\"><path d=\"M53 9 l-2 -5\" stroke=\"#653D80\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><path d=\"M12 27C12 15 32 7 55 7S98 15 98 27C98 33 83 34 55 34S12 33 12 27Z\" fill=\"#653D80\"/></g><g transform=\"translate(65 69)\"><g class=\"gaze\"><g class=\"lids\"><rect x=\"-23.5\" y=\"-12.5\" width=\"11\" height=\"25\" rx=\"5.5\" fill=\"#1C1C24\"/><rect x=\"12.5\" y=\"-12.5\" width=\"11\" height=\"25\" rx=\"5.5\" fill=\"#1C1C24\"/></g></g></g></g>",
    "<g transform=\"rotate(-1 64 68)\"><rect x=\"16\" y=\"20\" width=\"96\" height=\"96\" rx=\"15\" fill=\"#FF4956\"/><g stroke=\"#1C1C24\" stroke-width=\"3.6\" fill=\"none\"><rect x=\"26\" y=\"49\" width=\"34\" height=\"36\" rx=\"9\"/><rect x=\"68\" y=\"49\" width=\"34\" height=\"36\" rx=\"9\"/><path d=\"M16 63H26M60 65Q64 62 68 65M102 63H112\"/></g><g transform=\"translate(64 67)\"><g class=\"gaze\"><g class=\"lids\"><rect x=\"-26.5\" y=\"-9.5\" width=\"11\" height=\"19\" rx=\"5.5\" fill=\"#1C1C24\"/><rect x=\"15.5\" y=\"-9.5\" width=\"11\" height=\"19\" rx=\"5.5\" fill=\"#1C1C24\"/></g></g></g></g>",
    "<g transform=\"rotate(-4 64 68)\"><rect x=\"16\" y=\"20\" width=\"96\" height=\"96\" rx=\"15\" fill=\"#FFB49B\"/><circle cx=\"80.5\" cy=\"66\" r=\"21\" stroke=\"#1C1C24\" stroke-width=\"3.6\" fill=\"none\"/><path d=\"M102 66H112\" stroke=\"#1C1C24\" stroke-width=\"3.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><g transform=\"translate(62 66)\"><g class=\"gaze\"><g class=\"lids\"><rect x=\"-24\" y=\"-12.5\" width=\"11\" height=\"25\" rx=\"5.5\" fill=\"#1C1C24\"/><rect x=\"13\" y=\"-12.5\" width=\"11\" height=\"25\" rx=\"5.5\" fill=\"#1C1C24\"/></g></g></g></g>",
    "<g transform=\"rotate(3 64 68)\"><path d=\"M11 67V51C11 21 38 9 64 9S117 21 117 51V67\" stroke=\"#B94728\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><rect x=\"16\" y=\"20\" width=\"96\" height=\"96\" rx=\"15\" fill=\"#FF9975\"/><rect x=\"4\" y=\"47\" width=\"19\" height=\"40\" rx=\"9\" fill=\"#B94728\"/><rect x=\"105\" y=\"47\" width=\"19\" height=\"40\" rx=\"9\" fill=\"#B94728\"/><g transform=\"translate(64 66)\"><g class=\"gaze\"><g class=\"lids\"><rect x=\"-22.5\" y=\"-12.5\" width=\"11\" height=\"25\" rx=\"5.5\" fill=\"#1C1C24\"/><rect x=\"11.5\" y=\"-12.5\" width=\"11\" height=\"25\" rx=\"5.5\" fill=\"#1C1C24\"/></g></g></g></g>",
    "<g transform=\"rotate(-5 64 68)\"><rect x=\"16\" y=\"20\" width=\"96\" height=\"96\" rx=\"15\" fill=\"#4E9EFF\"/><path d=\"M15 38Q14 27 24 22L16 17Q30 9 43 15Q55 3 79 8L73 15Q103 6 114 31L111 39Q94 40 83 26Q75 37 54 39L60 29Q42 43 15 38Z\" fill=\"#244C9E\"/><g transform=\"translate(66 70)\"><g class=\"gaze\"><g class=\"lids\"><rect x=\"-23.5\" y=\"-12.5\" width=\"11\" height=\"25\" rx=\"5.5\" fill=\"#1C1C24\"/><rect x=\"12.5\" y=\"-12.5\" width=\"11\" height=\"25\" rx=\"5.5\" fill=\"#1C1C24\"/></g></g></g></g>",
    "<g transform=\"rotate(-2 64 68)\"><rect x=\"16\" y=\"20\" width=\"96\" height=\"96\" rx=\"15\" fill=\"#FF7949\"/><path d=\"M16 39Q18 11 53 11H75Q110 11 112 39Z\" fill=\"#FFA45A\"/><rect x=\"8\" y=\"36\" width=\"112\" height=\"11\" rx=\"5.5\" fill=\"#FFBF73\"/><rect x=\"56\" y=\"7\" width=\"16\" height=\"29\" rx=\"4\" fill=\"#FFBF73\"/><g transform=\"translate(64 73)\"><g class=\"gaze\"><g class=\"lids\"><rect x=\"-23.5\" y=\"-12.5\" width=\"11\" height=\"25\" rx=\"5.5\" fill=\"#1C1C24\"/><rect x=\"12.5\" y=\"-12.5\" width=\"11\" height=\"25\" rx=\"5.5\" fill=\"#1C1C24\"/></g></g></g></g>",
    "<g transform=\"rotate(-6 64 68)\"><rect x=\"16\" y=\"20\" width=\"96\" height=\"96\" rx=\"15\" fill=\"#FF8A48\"/><rect x=\"12\" y=\"28\" width=\"104\" height=\"9\" rx=\"4.5\" fill=\"#893628\"/><path d=\"M32 16H96Q105 16 102 26L98 41Q96 49 88 49H78Q73 49 70 44Q64 35 58 44Q55 49 50 49H40Q32 49 30 41L26 26Q23 16 32 16Z\" fill=\"#63332E\"/><g transform=\"translate(64 75)\"><g class=\"gaze\"><g class=\"lids\"><rect x=\"-24\" y=\"-12.5\" width=\"11\" height=\"25\" rx=\"5.5\" fill=\"#1C1C24\"/><rect x=\"13\" y=\"-12.5\" width=\"11\" height=\"25\" rx=\"5.5\" fill=\"#1C1C24\"/></g></g></g></g>",
    "<g transform=\"rotate(4 64 68)\"><rect x=\"16\" y=\"20\" width=\"96\" height=\"96\" rx=\"15\" fill=\"#40D586\"/><path d=\"M16 41Q13 10 55 10H74Q107 10 112 35L16 41Z\" fill=\"#18955E\"/><path d=\"M15 41C44 28 95 19 120 29Q129 35 112 40Q99 43 79 41Q47 38 15 44Z\" fill=\"#116C4C\"/><g transform=\"translate(67 70)\"><g class=\"gaze\"><g class=\"lids\"><rect x=\"-23.5\" y=\"-12.5\" width=\"11\" height=\"25\" rx=\"5.5\" fill=\"#1C1C24\"/><rect x=\"12.5\" y=\"-12.5\" width=\"11\" height=\"25\" rx=\"5.5\" fill=\"#1C1C24\"/></g></g></g></g>"
  ]
  const degrees=Math.PI/180, {sin,cos,hypot,abs,min,max}=Math
  const round=n=>Math.round(n*100)/100
  const num=p=>p.map(round).join(' ')
  const wrap=(d,c)=>'<path fill="'+c+'" d="'+d+'"/>'
  const pen=(d,c,w)=>'<path fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round" d="'+d+'"/>'
  const ink='#1C1C24'
  function capsule(P,x,y,w,h,r){
   const a=x+w,b=y+h,l=.447715*r
   return 'M'+P(x+r,y)+' L'+P(a-r,y)+' C'+P(a-l,y)+' '+P(a,y+l)+' '+P(a,y+r)+' L'+P(a,b-r)+' C'+P(a,b-l)+' '+P(a-l,b)+' '+P(a-r,b)+' L'+P(x+r,b)+' C'+P(x+l,b)+' '+P(x,b-l)+' '+P(x,b-r)+' L'+P(x,y+r)+' C'+P(x,y+l)+' '+P(x+l,y)+' '+P(x+r,y)+'Z'
  }
  // Project the convex core, then sweep a circular radius around its visible edges.
  // One fill across the whole silhouette. No simulated light or shading.
  function shell(project,r){
   const pts=[]
   for(let z of [0,-54])for(let dx of [r-48,48-r])for(let dy of [r-48,48-r])pts.push(project(64+dx,68+dy,z))
   pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
   const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
   function half(list){
    let h=[]
    for(let p of list){while(h.length>1&&cross(h.at(-2),h.at(-1),p)<.0001)h.pop();h.push(p)}
    return h.slice(0,-1)
   }
   const hull=half(pts).concat(half([...pts].reverse()))
   let str=''
   for(let j=0;j<hull.length;j++){
    const [x,y]=hull[j],[nx,ny]=hull[(j+1)%hull.length],d=hypot(nx-x,ny-y)
    const ax=(ny-y)*r/d,ay=(x-nx)*r/d
    str+=(j?' A'+r+' '+r+' 0 0 1 ':'M')+num([x+ax,y+ay])+' L'+num([nx+ax,ny+ay])
   }
   const [x,y]=hull[0],[nx,ny]=hull[1],d=hypot(nx-x,ny-y)
   return str+' A'+r+' '+r+' 0 0 1 '+num([x+(ny-y)*r/d,y+(x-nx)*r/d])+' Z'
  }
  function pose(i,q,light){
   const [id,title,color,angle,X,Y,sep]=team[i]
   const yaw=q.yaw*degrees,pitch=q.pitch*degrees,sy=sin(yaw),cy=cos(yaw),sx=sin(pitch),cx=cos(pitch)
   function project(x,y,z=0){
    x-=64;y-=68;z+=27
    const zz=z*cx-y*sx,xx=x*cy+zz*sy,yy=y*cx+z*sx
    const scale=323/(350-(zz*cy-x*sy))
    return [64+xx*scale,68+yy*scale]
   }
   const amount=smooth(hypot(yaw,pitch)/.32)
   const P=(x,y,z=0)=>num(project(x,y,z*amount))
   const front=(x,y)=>P(x,y,0)
   // Follow the left and right limits of the silhouette. Central details travel with the face.
   const edge=(k,y)=>{
     const a=project(64+33*k,y,0),b=project(64+33*k,y,-54)
     return (k<0?min:max)(a[0],b[0])+k*15
   }
   const band=(x,y,travel=1)=>{
     const l=edge(-1,y),r=edge(1,y),u=(x-64)/48
     const px=l+(r-l)*(u+1)*.5+sy*travel*max(0,1-u*u)*21
     const py=project(x,y,0)[1]
     return num([px,py-(max(0,34-y)/23)*amount*(4+max(0,sx)*10)])
   }
   const middle=(x,y)=>band(x,y,0)
   const path=(d,F=front)=>d.replace(/(-?[\d.]+),(-?[\d.]+)/g,(_,x,y)=>F(+x,+y))
   const body=wrap(shell(project,15),light&&i===0?'#E7E8EB':color)
   let back='',a=''

   const width=11
   const eyes=[-1,1].map(dir=>{
    const x=X+q.eyeX+dir*sep/2,y=Y+q.eyeY,h=(i===2?19:25)*q.open
    return wrap(capsule(front,x-width/2,y-h/2,width,h,min(h/2,width/2)),ink)
   }).join('')
   const arm=(side,y,x)=>{
    let end=(side===1?112:16)
    const ex=edge(side,y)-1.3*side
    const [px,py]=project(end,y,0)
    return 'M'+front(x,y)+' L'+num([side>0?min(ex,px):max(ex,px),py])+' L'+num([ex,py-max(0,-side*sy)*sx*57])
   }
   switch(id){
   case 'Designer':{
     const F=(x,y)=>{
      const t=(-17+q.tip)*degrees,dx=x-56,dy=y-23
      return band(56+dx*cos(t)-dy*sin(t),23+dx*sin(t)+dy*cos(t),.68)
     }
     a=pen(path('M53,9 L51,4',F),'#653D80',5)+wrap(path('M12,27 C12,15 32,7 55,7 C78,7 98,15 98,27 C98,33 83,34 55,34 C27,34 12,33 12,27 Z',F),'#653D80')
     break
   }
   case 'Architect':
    a=pen(capsule(front,26,49,34,36,9)+' '+capsule(front,68,49,34,36,9)+' '+arm(-1,63,26)+' '+path('M60,65 Q64,62 68,65')+' '+arm(1,63,102),ink,3.6)
    break
   case 'Hardware':
    a=pen(capsule(front,59.5,45,42,42,21)+' '+arm(1,66,102),ink,3.6);break
   case 'Firmware':
    back=pen(path('M12,60 L11,51 C11,21 38,9 64,9 C90,9 117,21 117,51 L116,60',middle),'#B94728',6)
    for(const k of [-1,1]){
      const w=19-max(0,k*sy)*16+max(0,-k*sy)*12
      const cup=(x,y)=>num([edge(k,y)+k*(2.5+sy*k*2)+x,project(64+48*k,y,-25*amount)[1]])
      a+=wrap(capsule(cup,-w/2,47,w,40,min(9,w/2)),'#B94728')
    }
    break
   case 'Software':{
    const hair=(x,y)=>band(x+(x-64)*max(0,sx)*.25,y,.96)
    a=wrap(path('M15,38 Q14,27 24,22 L16,17 Q30,9 43,15 Q55,3 79,8 L73,15 Q103,6 114,31 L111,39 Q94,40 83,26 Q75,37 54,39 L60,29 Q42,43 15,38 Z',hair),'#244C9E');break
   }
   case 'Structure':{
    const H=(x,y)=>middle(x+(x-64)*max(0,sx)*.35,y)
    a=wrap(path('M16,39 Q18,11 53,11 L75,11 Q110,11 112,39 Z',H),'#FFA45A')+
      wrap(capsule(band,56,7,16,29,4),'#FFBF73')+wrap(capsule(middle,8,36,112,11,5.5),'#FFBF73')
    break
   }
   case 'Mechanics':
    a=wrap(capsule(middle,12,28,104,9,4.5),'#893628')+wrap(path('M32,16 L96,16 Q105,16 102,26 L98,41 Q96,49 88,49 L78,49 Q73,49 70,44 Q64,35 58,44 Q55,49 50,49 L40,49 Q32,49 30,41 L26,26 Q23,16 32,16 Z'),'#63332E')
    break
   case 'Delivery':{
    const cap=(x,y)=>middle(x+(x-64)*max(0,sx)*.35,y)
    const bill=(x,y)=>band(x+max(0,(x-14)/108)*sy*19,y,.65)
    a=wrap(path('M16,41 Q13,10 55,10 L74,10 Q107,10 112,35 L16,41 Z',cap),'#18955E')+wrap(path('M15,41 C44,28 95,19 120,29 Q129,35 112,40 Q99,43 79,41 Q47,38 15,44 Z',bill),'#116C4C');break
   }
   }
   return '<g transform="translate(0 '+round(q.up)+') rotate('+round(angle+q.roll)+' 64 68)">'+back+body+a+eyes+'</g>'
  }
  const smooth=t=>(t=max(0,min(1,t)),t*t*(3-2*t))
  const ramp=(t,a,b)=>smooth((t-a)/(b-a))
  const pulse=(t,a,b,c,d)=>ramp(t,a,b)-ramp(t,c,d)
  const bump=(t,a,b,c)=>pulse(t,a,b,b,c)
  const idle=()=>({yaw:0,pitch:0,eyeX:0,eyeY:0,roll:0,tip:0,open:1,up:0})
  const side=[1,-1,-1,1,1,-1,1,-1,-1]
  function reaction(i,t,dir=side[i]){
   const q=idle(),f=pulse(t,105,535,950,1460),nod=bump(t,590,750,940)
   q.yaw=dir*(29*f-3*bump(t,40,120,260)+2*bump(t,370,505,670)-1.8*bump(t,1290,1450,1620))
   q.pitch=-7*f+21*nod-2*bump(t,860,930,1110)
   q.eyeX=dir*(4*pulse(t,5,160,325,620)-2*pulse(t,885,1030,1120,1370))
   q.eyeY=-2*f+2*nod
   q.roll=dir*(-6*bump(t,100,425,870)+2.6*bump(t,840,1130,1530))
   q.up=2*bump(t,5,155,265)-5*bump(t,155,450,800)+3*nod-1.2*bump(t,830,965,1180)
   q.open=1-.9*pulse(t,660,722,747,828)
   q.tip=4*bump(t,235,435,630)-6*nod+2*bump(t,851,945,1110)
   return q
  }
  function glance(x,y,t){
   const f=pulse(t,50,385,510,990),q=idle()
   q.yaw=26*x*f;q.pitch=13*y*f
   q.eyeX=x*4*pulse(t,0,130,380,710)
   q.eyeY=y*3*pulse(t,0,130,380,710)
   q.roll=-3*x*f;q.up=-2*f;q.tip=-3*x*bump(t,70,330,620)
   return q
  }


  // The prototype uses the same room number for design and system architecture.
  // Keep the asset index separate from the saved role and message identifiers.
  const index = role => role === 1 && prd.inSystem() ? 2 : [0,1,3,4,6,8,5][role]
  const rest = i => base[i]
  const jobs = new Map()
  let frame = 0

  function draw(box, q) {
    const i = +box.dataset.cast
    const svg = box.querySelector('svg')
    svg.innerHTML = q ? pose(i, q, false) : rest(i)
  }

  function tick(now) {
    frame = 0
    for (const [box,job] of jobs) {
      if (!box.isConnected) { jobs.delete(box); continue }
      const t = Math.max(0, now - job.start)
      if (reducedMotion.matches || t >= job.duration || !box.getClientRects().length) {
        jobs.delete(box)
        draw(box, null)
      } else {
        job.current = job.at(t)
        draw(box, job.current)
      }
    }
    if (jobs.size) frame = requestAnimationFrame(tick)
  }
  function play(box, duration, action) {
    if (!box || !box.isConnected || reducedMotion.matches) return
    const prev = jobs.get(box)?.current
    jobs.set(box, { start: performance.now(), duration, current: prev, at(t) {
      const next = action(t)
      if (prev && t < 240) {
        const weight = smooth(t / 240)
        for (const k of Object.keys(next)) next[k] = prev[k] + (next[k]-prev[k])*weight
      }
      return next
    }})
    if (!frame) frame = requestAnimationFrame(tick)
  }

  function acknowledge(box) {
    if (box) play(box,1640,t=>reaction(+box.dataset.cast,t))
  }

  function install(panel, composer) {
    const transcript = panel.querySelector('.conversation')
    // Only observe the conversation's own children, never the SVG paths we animate.
    function mounted() {
      for (const box of transcript.querySelectorAll('.portraitBox.hello,.portraitBox.thinking')) {
        if (jobs.has(box) || !box.getClientRects().length) continue
        if (box.classList.contains('hello')) acknowledge(box)
        else play(box, Infinity, t => {
          const q = glance(0.54,0.8,t%2180)
          q.open = 1-.91*bump(t%2180,1090,1160,1250)
          return q
        })
      }
    }
    new MutationObserver(mounted).observe(transcript,{childList:true})
    mounted()
    panel.addEventListener('pointerover', e => {
      if (e.pointerType!=='mouse' || e.buttons) return
      const box = e.target.closest('.portraitBox:not(.thinking)')
      if (!box || box.contains(e.relatedTarget)) return
      const b=box.getBoundingClientRect()
      const x=(e.clientX-b.left)/b.width-.5, y=(e.clientY-b.top)/b.height-.43
      play(box,1010,t=>glance(Math.sign(x||1)*min(1,.64+abs(x)),max(-1,min(1,2*y)),t))
    })
    panel.addEventListener('click', e=>acknowledge(e.target.closest('button.portraitBox')))
    composer.addEventListener('input',()=>{
      const box = transcript.querySelector('.portraitBox.hello')
      if (box && !jobs.has(box)) play(box,1010,t=>glance(.1,1,t))
    })
  }
  // The software workspace also uses the hair layer alone during its split.
  const hair = "<path d=\"M15 38Q14 27 24 22L16 17Q30 9 43 15Q55 3 79 8L73 15Q103 6 114 31L111 39Q94 40 83 26Q75 37 54 39L60 29Q42 43 15 38Z\" fill=\"#244C9E\"/>"
  return { index, rest, team, hair, install, acknowledge }
})()

const installPortraitMotion = cast.install
function portrait(role, type='small', working=false) {
  const i = cast.index(role)
  const label = i===0 ? '小栈 · 项目助理' : cast.team[i][1]
  const button = !reducedMotion.matches && !working && (type==='hello' || type==='small')
  const tag = button ? 'button' : 'span'
  const title = button ? '和'+label+'打招呼' : label
  return '<'+tag+' class="portraitBox '+type+(working?' thinking':'')+'" data-person="'+role+
    '" data-cast="'+i+'" style="--tilt:'+cast.team[i][3]+'deg" '+(button?'type="button"':'role="img"')+
    ' aria-label="'+title+'" title="'+title+'"><svg viewBox="0 0 128 128" aria-hidden="true">'+
    cast.rest(i)+'</svg></'+tag+'>'
}
