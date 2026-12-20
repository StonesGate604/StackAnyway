// Split from the left eye slot. All artwork is local and the workspace remains live.
// Motion coordinates use the original 106 × 36 concept tab as a reference.
const desktopSpace = (() => {
const eyes='<rect x="46" y="57.5" width="11" height="25" rx="5.5" fill="#1C1C24"/><rect x="82" y="57.5" width="11" height="25" rx="5.5" fill="#1C1C24"/>'
const monitorMark='<path fill="none" stroke="#fff" stroke-width="1.9" d="M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM12 17v4M8 21h8"/>'
const tab=engineeringNav.querySelector('[data-c="tab:4"]')
tab.innerHTML='<svg class="workMark" viewBox="0 0 130 32" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round"><rect width="130" height="32" rx="8" fill="var(--tab-hue)"/><g transform="translate(19 7.5) scale(.71)">'+monitorMark+'</g><text x="77" y="21" fill="#fff" font-size="13.5" font-weight="600" text-anchor="middle">桌面软件</text></svg>'
const launch=document.createElement('button')
launch.type='button'
launch.id='desktopLaunch'
engineeringNav.append(launch)
const mark=$('#phases [data-c="canvas"] .phaseMark')
const number=mark.querySelector('text')
const plate=mark.querySelector('rect')
let playing=null
function sync(){
 if(playing) return
 const exists=!!agentRooms.desktop
 tab.hidden=!exists
 const label=exists?'重播小栈分裂动效':'添加桌面软件'
 if(launch.title!==label){
   launch.title=label
   launch.setAttribute('aria-label',label)
   launch.innerHTML=I(exists?'RotateCcw':'Plus',17)
 }
 launch.hidden=exists && reducedMotion.matches
}
function finish(){
 if(!playing)return
 cancelAnimationFrame(playing.frame)
 playing.layer.remove()
 playing.animations.forEach(a=>a.cancel())
 playing=null
 mark.classList.remove('splitting')
 number.style.removeProperty('opacity')
 plate.removeAttribute('transform')
 tab.style.removeProperty('visibility')
 tab.inert=false
 launch.disabled=false
 sync()
}
function create(){
 if(stage!=='engine'||playing||agentRooms.desktop)return
 agentRooms.desktop=emptyRoom()
 save()
 play()
}
launch.onclick=()=>agentRooms.desktop?play():create()
window.addEventListener('resize',finish)
document.addEventListener('visibilitychange',()=>{if(document.hidden)finish()})
reducedMotion.addEventListener('change',()=>{finish();sync()})
const ink='#18191e',bg='#191a1e',wh='#ffffff',blue='#4e9eff',cobalt='#095eff',orange='#ff794d',grey='#a8abb3';
const clip=x=>Math.max(0,Math.min(1,x)),mix=(a,b,u)=>a+(b-a)*u,ease=u=>u*u*(3-2*u),s=(t,a,b)=>ease(clip((t-a)/(b-a))),r=x=>Math.round(100*x)/100
function keys(t,...a){for(let j=2;j<a.length;j+=2)if(t<=a[j])return mix(a[j-1],a[j+1],s(t,a[j-2],a[j]));return a.at(-1)}
function tint(a,b,t){return '#'+[1,3,5].map(i=>Math.round(mix(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),clip(t))).toString(16).padStart(2,'0')).join('')}
const G=(m,body,alpha=1)=>alpha<.002?'':'<g transform="'+m+'" opacity="'+r(clip(alpha))+'">'+body+'</g>',T=(x,y)=>'translate('+r(x)+' '+r(y)+') ',R=(v)=>'rotate('+r(v)+') ',S=(x,y=x)=>'scale('+x+' '+y+') ',around=(x,y,f)=>T(x,y)+f+T(-x,-y)
const path=(d,fill='none',stroke='none',w=1)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>'
const box=(x,y,w,h,rx,c,stroke='none',sw=1)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>'
const el=(x,y,w,h,c)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+c+'"/>'
const spark=(x,y,k,c)=>G(T(x,y)+S(k),path('M0 -12Q1 -1 10 0Q1 1 0 12Q-1 1 -10 0Q-1 -1 0 -12Z',c))

const line=(d,c,w)=>path(d,'none',c,w)
function play(){
 if(playing || !agentRooms.desktop || stage!=='engine')return
 if(reducedMotion.matches || document.hidden || !mark.getClientRects().length){
   sync()
   notify('桌面软件工作区已就绪')
   return
 }
 const layer=document.createElementNS('http://www.w3.org/2000/svg','svg')
 layer.setAttribute('aria-hidden','true')
 layer.setAttribute('stroke-linecap','round')
 layer.setAttribute('stroke-linejoin','round')
 layer.classList.add('splitLayer')
 const row=engineeringNav.getBoundingClientRect()
 layer.setAttribute('width',innerWidth)
 layer.setAttribute('height',row.bottom)
 document.body.append(layer)
 const cue=playing={layer,animations:[],frame:0}
 launch.disabled=true
 mark.classList.add('splitting')
 tab.style.visibility='hidden'
 tab.inert=true
 // Measure the real, final layout. Slide adjacent buttons only during flight.
 const siblings=[...engineeringNav.children].filter(b=>b!==tab)
 const before=siblings.map(b=>b.getBoundingClientRect())
 tab.hidden=false
 const land=tab.querySelector('svg').getBoundingClientRect()
 siblings.forEach((b,i)=>{
   const to=b.getBoundingClientRect(), from=before[i]
   const dx=from.left+from.width/2-to.left-to.width/2
   if(Math.abs(dx)>.1)cue.animations.push(b.animate([
    {transform:'translateX('+dx+'px) scaleX('+from.width/to.width+')'}, {transform:'none'}
   ],{delay:2560,duration:520,fill:'backwards',easing:'cubic-bezier(.3,0,.2,1)'}))
 })
 const rect=mark.getBoundingClientRect()
 const unit=Math.min(rect.width/106,rect.top/52)
 const sx=rect.left+rect.width*19/96, sy=rect.top
 const toX=p=>312+(p-sx)/unit, toY=p=>55+(p-sy)/unit
 const tx=toX(land.left+land.width/2), ty=toY(land.top+land.height/2)
 const bend=toX(Math.min(innerWidth-22,$('#phases [data-c="ship"] .phaseMark').getBoundingClientRect().right+27))
 const fitToTab=land.width/(142*unit)
 const art=G(T(sx,sy)+S(unit)+T(-312,-55),'')
 layer.innerHTML=art
 const content=layer.firstElementChild
 function flight(t){
   const p=clip((t-2.04)/1.25), progress=p*p*(2.69-1.69*p)
   const along=clip(progress/.71), turn=clip((progress-.71)/.29)
   // Round the outer edge of the final phase, then return to the new tab.
   const x=mix(312,bend,along)+24*Math.sin(turn*Math.PI)+
     (tx-bend)*s(turn,.52,1)
   const y=25+.8*Math.sin(along*Math.PI)+(ty-25)*s(turn,0,.94)
   return [Math.min(toX(innerWidth)-22,x),y]
 }
 const tabContent=tab.querySelector('g').outerHTML+tab.querySelector('text').outerHTML
 const start=performance.now()
 function animate(now){
   const t=Math.max(0,(now-start)/1000)
   if(t>=4.04 || stage!=='engine')return finish()
   if(t>3.85)tab.style.removeProperty('visibility')
   content.innerHTML=strip(t)
   cue.frame=requestAnimationFrame(animate)
 }
 animate(start)
function strip(t){
 let q=(a,b)=>s(t,a,b), k=(...a)=>keys(t,...a), pulse=(a,b,c,d)=>q(a,b)*(1-q(c,d))
 let u=''
 const awake=pulse(.21,.42,3.65,3.93),squish=k(0,0,.38,0,.56,3,.76,-2.2,.98,0,1.09,0,1.18,1.7,1.31,0)
 let top=55+squish
 const dy=squish*.45
 number.style.opacity=String(1-awake)
 const shift=squish*unit*34/rect.height
 plate.setAttribute('transform',T(0,shift)+S(1,1-shift/34))
 let watch=k(0,0,.35,0,.63,0,1,0,1.9,.5,2.5,3.6,3.37,3.6,3.56,0)
 let look=k(0,0,.32,0,.58,-2,1.28,-3,2.08,-2,2.9,-1,3.26,2,3.6,0)
 let blink=1-.9*(pulse(.52,.58,.63,.71)+pulse(1.06,1.11,1.13,1.21)+pulse(1.68,1.75,1.81,1.9))
 let joy=pulse(3.32,3.43,3.68,3.78)
 u+=G(T(312+watch,73+dy+look),joy<.5?el(-6,0,2.15,5.25*blink,ink)+el(6,0,2.15,5.25*blink,ink):line('M-10 1Q-7 -5 -4 1M3 1Q6 -5 9 1',ink,2.15),awake)
 let x=312,y=22
 const bud=q(.46,.8),pinch=q(.79,1.12)
 if(t>.46 && t<1.12){
 let h=top-(top-7)*q(.46,1.1),size=k(0,0,.46,0,.68,13,.89,23,1.12,30),w=(12+3*q(.82,1.09))*bud
 let yf=h+size, ym=(yf+top)*.5,thin=mix(6.8*bud,.28,pinch)
 let a0=x-w,b0=x+w,l=x-thin,b=x+thin
 let a=mix(0,12,bud)-pinch*5,rr=Math.min(w*.56,size*.4,5.4)
 let r0=rr*(.9+.1*pinch),mid=ym,wa=x-a,wb=x+a,vt=top+1
 let d='M'+wa+' '+vt+' V'+top+
 ' C'+(wa*.38+l*.62)+' '+top+' '+l+' '+(mid+3*pinch)+' '+l+' '+mid+
 ' C'+l+' '+yf+' '+(a0+r0)+' '+yf+' '+(a0+r0)+' '+yf+
 ' Q'+a0+' '+yf+' '+a0+' '+(yf-r0)+' V'+(h+rr)+' Q'+a0+' '+h+' '+(a0+rr)+' '+h+
 ' H'+(b0-rr)+' Q'+b0+' '+h+' '+b0+' '+(h+rr)+' V'+(yf-r0)+' Q'+b0+' '+yf+' '+(b0-r0)+' '+yf+
 ' C'+(b0-r0)+' '+yf+' '+b+' '+yf+' '+b+' '+mid+
 ' C'+b+' '+(mid+3*pinch)+' '+(wb*.38+b*.62)+' '+top+' '+wb+' '+top+' V'+vt+'Z'
 u+='<path class="sprout" d="'+d+'" fill="#fff"/>'
 y=h+size/2
 if(t>.74)u+=G(T(x,y)+S(size/96)+T(-64,-68),eyes,q(.74,.89))
 }
 if(t>=1.12&&t<1.53){
 for(let i=0;i<5;i++){
  let a=clip((t-1.12)/.41)
  u+=G(T(x+[-21,17,-10,8,1][i]*Math.sqrt(a),46+[-6,-6,4,4,-5][i]*a)+R(200*a)+S(1-a),box(-2,-2,4,4,1,i%2?blue:wh))
 }
 }
 if(t>=1.12&&t<3.29){
 let a=k(0,0,1.12,0,1.29,8,1.49,-6,1.72,-8,1.93,2,2.08,-6,2.5,6,2.97,6,3.18,16,3.29,0)
 let w=k(0,30,1.12,30,1.22,27,1.41,34,1.61,31,1.9,31,2.04,28,2.44,33,2.97,31,3.29,35)
 let h=k(0,30,1.12,30,1.26,32,1.42,27,1.57,31,1.88,31,2.09,32,2.68,28,3,31,3.29,34)
 let [fx,fy]=flight(t)
 x=fx+k(0,0,1.12,0,1.47,5,1.81,3,2.04,-7,2.23,0)
 y=fy+k(0,0,1.12,-3,1.22,-5.6,1.43,0,1.63,0,1.91,0,2.08,1,2.18,0)
 let color=tint(wh,blue,q(1.19,1.48))
 if(t>2.13){
  for(let i=4;i>0;i--){
   let [xx,yy]=flight(t-i*.019)
   let op=pulse(2.13,2.41,3.01,3.27)
   u+=G(T(xx,yy)+R(a)+S(1-i*.077),box(-14,-14,28,28,5,blue),op*(.38-i*.075))
  }
 }
 let climb=(start,end)=>k(0,.001,start,.001,end,1.13,end+.115,1)
 let wig=climb(1.38,1.55)
 let gx=k(0,0,1.18,0,1.43,-4,1.84,-4,1.98,4,3.11,4,3.23,0)
 let gy=k(0,0,1.18,0,1.43,3.5,1.84,3.5,1.98,0,3.05,0,3.22,4)
 let fit=T(x,y)+R(a)+S(w/96,h/96)+T(-64,-68)
 let body='<g class="sprout">'+box(16,20,96,96,16,color)+'</g>'
 let shape=G(around(64,44,S(1,wig)),cast.hair,clip(wig*2))
 shape+=G(T(gx,gy)+around(64,70,S(1,1-.88*pulse(1.49,1.54,1.56,1.63))),eyes)
 u+=G(fit,body+G('',shape,1-q(3.2,3.29)))
 }else if(t>=3.29 && t<=3.85){
 let scale=k(0,35,3.29,35,3.56,153,3.73,136,3.85,142),h=k(0,34,3.29,34,3.38,28,3.56,36,3.73,34)
 const ratio=mix(1,fitToTab,q(3.29,3.52))
 const width=ratio*scale
 u+=box(tx-width/2,ty-h*ratio/2,width,h*ratio,9*ratio,tint(blue,cobalt,q(3.29,3.51)))
 u+=G(T(tx,ty)+S(fitToTab*142/130)+T(-65,-16),
   tabContent,q(3.39,3.58))
 }
 if(t>3.44){
 for(let j=0;j<3;j++){
   let a=pulse(3.45+.04*j,3.56+.04*j,3.63+.04*j,3.9+.04*j)
   if(a)u+=spark(tx+[68,79,-70][j]*fitToTab,ty+[-18,-7,18][j]*fitToTab,a*[.64,.33,.45][j],j==1?wh:blue)
 }
 }
 return u
}
}
return {sync,finish,create}
})()

// Narrow intent matching for this offline prototype. Discussion alone never creates a tab.
function desktopRequest(q){
 if(stage!=='engine'|| !/(桌面软件|桌面端|桌面应用|电脑端|上位机|PC端|软件工程师)/i.test(q))return false
 if(/不用|不要|取消|不加|不想|先不|假如|如果|暂不|别加|别创建|为什么|怎么|是否|影响|区别|只讨论|能否|删除|移除/.test(q))return false
 if(!/加|建|创建|开发|做|需要|想要|生成|接入|添加|打开|新增|启用|开一个/.test(q))return false
 const exists=!!agentRooms.desktop
 if(!exists)desktopSpace.create()
 postTurn({q,a:exists?'项目里已有桌面软件工作区，可以直接打开。':'已添加桌面软件工作区。现有的工程内容和连线保持不变。',
    cmd:'tab:4',cta:'打开桌面软件',workspaceEvent:true,rev:S.rev,ctx:contextName(),at:Date.now()})
 return true
}
function desktopCode(){
 if(isRobo())return roboCode(true)
 return `// desktop.ts · 本地演示
const duration = ${ms()};
let timer: number;

export function preview(on: (state: boolean) => void) {
  window.clearTimeout(timer);
  on(true);
  timer = window.setTimeout(() => on(false), duration);
}`
}
