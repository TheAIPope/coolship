import {runKey,newRun,readRun,writeRun,playRun,pubs,places,canAdd,canDrive,glassCount,preview,capacity,cost,options,nextStop} from './bottle-run.js'
import {runStage,road,mapPoint,junction} from './run-stage.js'
import {quietKey,readQuiet,labels,keepsake} from './quiet-years.js'
import {readBar,barKey} from './bar-game.js'
import './run-room.css'

const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
const label=()=>readQuiet(read(quietKey))?.bottle.id||keepsake(readBar(read(barKey))).id
const button=(a,text,cl='',off=false,name='')=>'<button type="button" data-run="'+a+'" class="'+cl+'"'+(off?' disabled':'')+(name?' aria-label="'+name+'"':'')+'>'+text+'</button>'
const small=t=>'<small>'+t+'</small>'
const gold=(a,t,off=false)=>button(a,t,'van-gold',off)
const place=id=>places[id]
const routeNames=r=>r.map(place).join(' → ')
const shifts=g=>g.day===1?'First delivery':'Bottling day'
const chip=(x,i)=>{
  // A small manifest sits alongside the physical load on the truck.
  const bottles=[3,11,19,27].map(x=>'<path transform="translate('+x+' 1)" d="M1 1h4v6l1.3 3v13H0V10l1-3Z"/>').join('')
  return '<span class="van-slot '+(x||'free')+'"><svg viewBox="0 0 36 30" aria-hidden="true">'+
    (x?'<g>'+bottles+'</g><path class="wood" d="M1 15h34v13H1Z M1 20h34 M1 24h34 M6 15v13 M30 15v13"/>':'<path d="M1 4h34v24H1Z" stroke-dasharray="4 3"/>')+
    '</svg>'+({beer:'Beer',jan:'Jan’s',glass:'Glass'}[x]||'Free')+'</span>'
}
const names=g=>g.route.length?routeNames(g.route):'Farm'
function forecast(g){
  if(g.day===1){
    if(g.finale&&!g.route.length)return ['The winter feast','Both cafés want '+labels[g.label]+'. Tomorrow Jan needs glass for his own batch. Which café will you save for him?']
    if(!g.route.length)return ['The valley shares one van','Drag from Farm to Inn and Café, or tap each stop. Both need a case of our beer, '+labels[g.label]+'.']
    if(!canDrive(g))return ['One more delivery','Add the '+place(pubs.find(id=>!g.route.includes(id)))+'. We need '+g.target+' cases of empties by tomorrow so both families can bottle.']
    return ['Ready to roll',g.late?'Jan is still packing. Collect empties today and fetch his beer tomorrow.':'Drop off the beer. Bring three cases of glass home to start bottling tonight, or save a space for Jan’s beer.']
  }
  const v=preview(g)
  if(g.finale){
    if(!g.route.length)return ['A case for Jan','Take glass from either café to Jan. Bring his beer to the other café. Collect all six cases between you.']
    if(!options(g).length)return ['One more place at the table',outcome(v)+' Undo and try the other café first.']
    if(!v.picked)return ['A seat for the blender','Swap one case of empties for Jan’s feast beer.']
    if(!v.served)return ['Jan has his glass','Bring both beers to the '+place(pubs.find(id=>!v.dropped.includes(id)))+' and collect the last empties.']
    return ['Six cases for the valley','One for Jan and five for us. We’ll make it to the feast together.']
  }
  if(!g.route.length){
    const extra=g.slow?' Snow costs a stop between '+place(g.slow[0])+' and '+place(g.slow[1])+'.':''
    return ['Three stops before dark',(g.picked?'Jan’s beer goes to the '+place(g.order)+'.':'Visit Jan before the '+place(g.order)+'.')+' Serve both cafés and collect '+(5-g.stowed)+' cases of glass.'+extra]
  }
  const missing=pubs.filter(id=>!v.dropped.includes(id))
  const left=pubs.filter(id=>v.glass[id]>0)
  const swapped=v.bank>g.bank
  if(!missing.length&&v.served&&!left.length)
    return ['All five cases accounted for',swapped?'Jan takes one case of empties. You bring home the rest. Both families can bottle.':cost(g)<3?'One stop to spare. There’s time to share a glass at the farm.':'Both cafés get their order and both families can bottle.']
  if(!options(g).length)return ['Too far before dark',outcome(v)+' Undo a stop or try the drive.']
  if(!v.picked&&v.dropped.includes(g.order))
    return ['Jan’s case is missing','Pick up at Jan’s and return to the '+place(g.order)+'.']
  if(!v.picked&&!capacity(v))return ['Trade glass for beer','Jan can keep one case of empties and give you his beer for the '+place(g.order)+'.']
  if(!v.picked)return ['Room for Jan’s case','Pick up at Jan’s before delivering to the '+place(g.order)+'.']
  if(swapped&&!v.served)return ['A case for each family','Jan keeps one case of glass. Take his beer to the '+place(g.order)+'.']
  if(missing.length)return ['Next delivery',place(missing[0])+' still needs beer. '+(left.length?'Collect glass at '+left.map(place).join(' and ')+'.':'')]
  if(!v.served)return ['One more drop','Take Jan’s beer to the '+place(g.order)+'.']
  return ['Glass left behind','Return to the '+place(left[0])+' for the remaining empties.']
}
function outcome(g){
  if(g.finale){
    if(g.picked&&g.bank===g.stowed)return 'Jan needed glass when you came by.'
    if(!g.picked)return 'Jan still needs a case of glass.'
    if(!g.served)return 'Jan’s beer never reached the feast.'
  }
  if(!g.served)return !g.picked?'Jan’s beer never left his cellar.':'Jan’s beer missed the '+place(g.order)+'.'
  const id=pubs.find(x=>!g.dropped.includes(x))
  if(id)return 'The '+place(id)+' still needs its order.'
  const left=pubs.find(x=>g.glass[x])
  return left?'No space for all the bottles at the '+place(left)+'.':''
}
const goal=(title,text)=>'<h2>'+title+'</h2><p>'+text+'</p>'
function card(g){
  const here=place(g.at)
  if(g.phase==='plan')return forecast(g)
  if(g.phase==='pickup'){
    if(g.leg===1)return [here+' · Beer delivered',(g.finale?'Six':'Five')+' cases of empty bottles will keep both families brewing. Two are ready here. How many will you take?']
    if(g.late)return [here+' · Last collection','Jan’s beer won’t be ready until tomorrow. Fill the van to start bottling tonight.']
    return [here+' · Last collection','Bring three cases home to start bottling tonight. Bring two and Jan’s beer can ride along.']
  }
  if(g.phase==='turn'&&g.finale)return ['A place at the feast','Each café found one more case. Jan needs one to bottle tomorrow. He has a beer for whichever café we visit last.']
  if(g.phase==='turn')return [g.picked?'Jan’s beer made it aboard':g.bank===3?'Bottling starts tonight':'Jan needs another night',
    g.bank+' cases of glass are home. The '+place(g.extra)+' found another. Tomorrow, '+(g.picked?'deliver Jan’s case to the ':'collect Jan’s case before serving the ')+place(g.order)+'.']
  if(g.phase==='result'){
    if(g.won){
      if(g.finale)return ['Eight routes. One valley.','At the '+place(g.route.at(-1))+', Jeanne pours '+labels[g.label]+' beside Jan’s beer. Someone calls for an extra chair. “The driver stays for supper.”']
      if(g.bank>g.stowed)return ['A toast at Jan’s','“That case you left here? We’ve already filled it.” Jan pours his beer alongside '+labels[g.label]+'. Both cafés are stocked.']
      if(g.stowed===3)return ['The bottling supper','Both cafés are stocked. You bottled early. Jan brings bread and cheese to share over a glass of '+labels[g.label]+'.']
      return [g.early?'A glass before dark':'Two cellars can bottle',
        (g.early?'Jeanne pulls up a chair. “Another '+labels[g.label]+', please.”':'Jan lifts the last of the five cases. “We’ll both be bottling in the morning.”')+' Both cafés are stocked.']
    }
    const hint=options(playRun(g,'redo'))[0]
    const i=hint?.findIndex((x,i)=>g.route[i]!==x)
    const tip=i>=0?(' Try '+(hint[i]==='jan'?'Jan’s':'the '+place(hint[i]))+' '+['first','second','last'][i]+'.'):' Try changing yesterday’s load.'
    return ['Back after dark',outcome(g)+tip]
  }
  const dest=nextStop(g)
  return [dest==='farm'?'Heading home':'On the road to '+place(dest),dest==='jan'?'Picking up the neighbour’s beer.':dest==='farm'?'Time to count the glass.':'The cases rattle on the cobbles.']
}
export function bottleRoom({stopWalk,play,svg,moving,toggleSound,sound}){
  const d=document.createElement('dialog')
  d.id='bottle-run'
  d.setAttribute('aria-label','The Bottle Run')
  document.body.append(d)
  const $=sel=>d.querySelector(sel)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let g,back,stage,raw,stale,dirty,frame,timer,gesture,map,observer,w,h,progress=0
  const resume=()=>{
    const v=readRun(read(runKey))
    return v?v.phase==='result'&&v.won?v.finale?'1988 · At the feast':'1988 · Route '+(v.seed%8+1)+' done':'1988 · Resume route '+(v.seed%8+1):'1988 · Draw a route'
  }
  function cancel(){
    clearTimeout(timer)
    cancelAnimationFrame(frame)
    gesture=null
  }
  function leave(notify=true){
    if(!d.open)return
    cancel()
    observer?.disconnect()
    stage?.dispose()
    stage=null
    d.close()
    d.replaceChildren()
    document.body.classList.remove('tending-night')
    if(notify)back?.()
  }
  function load(){
    raw=read(runKey)
    g=readRun(raw)||newRun(0,label())
    dirty=stale=false
    paint()
  }
  function open(done){
    if(d.open)return
    stopWalk()
    handled=true;pressed=null
    back=done
    d.innerHTML='<div class="vr-layout"><header></header><div class="vr-world"><canvas aria-hidden="true"></canvas><svg class="vr-ink" aria-hidden="true"></svg><div class="vr-stops"></div><div class="vr-tag"></div></div><div class="vr-side"><div class="vr-load"></div><div class="vr-note" aria-live="polite"></div><div class="vr-actions"></div></div></div>'
    document.body.classList.add('tending-night')
    d.showModal()
    map=$('.vr-world')
    stage=runStage($('canvas'))
    d.dataset.render=stage.real?'three':'still'
    map.addEventListener('pointerdown',start)
    map.addEventListener('pointermove',move)
    map.addEventListener('pointerup',release)
    map.addEventListener('pointercancel',cancelStroke)
    map.addEventListener('lostpointercapture',cancelStroke)
    map.addEventListener('contextmenu',e=>e.preventDefault())
    w=map.clientWidth;h=map.clientHeight
    load()
    observer=new ResizeObserver(()=>{
      if(!d.open)return
      w=map.clientWidth;h=map.clientHeight
      display()
    })
    observer.observe(map)
  }
  function save(){
    try{const value=writeRun(g);localStorage.setItem(runKey,value);raw=value;dirty=false}
    catch{dirty=true}
  }
  function fresh(){
    if(!stale&&read(runKey)===raw)return true
    cancel()
    stale=true
    paint()
    return false
  }
  function act(a){
    if(a==='exit')return leave()
    if(a==='reload')return load()
    if(!fresh())return
    if(a==='bottle'&&g.won){location.hash='#bottling-night';return}
    if(a==='audio'){
      toggleSound()
      $('[data-run=audio]').innerHTML=svg(sound()?'sound':'mute')
      return
    }
    if(a==='skip'&&g.phase==='drive'){
      cancel()
      while(g.phase==='drive')g=playRun(g,'arrive')
      save()
      play('inn-bell')
      paint()
      return
    }
    if(gesture)return
    const next=a==='new'&&g.finale&&g.won?newRun(0,label()):playRun(g,a)
    if(next===g)return
    g=next
    save()
    play(g.phase==='result'?(g.won?'release':'close'):g.phase==='pickup'?'inn-bell':g.phase==='turn'?'advance':
      a==='go'||a==='next'?'open':a.startsWith('take')||a==='arrive'?'clink':'tap')
    paint()
  }
  function animate(){
    // The drive itself is a saved action. A suspended tab can replay the
    // current leg without paying for a stop or unloading the same case twice.
    if(!moving()||reduced.matches){
      timer=setTimeout(()=>act('arrive'),135)
      return
    }
    const start=performance.now(),leg=g
    const duration=nextStop(g)==='farm'||nextStop(g)==='jan'?920:1240
    function tick(t){
      if(!d.open||stale||leg!==g)return
      progress=Math.min(1,Math.max(0,(t-start)/duration))
      stage.draw(g,progress,w,h)
      if(progress<1)frame=requestAnimationFrame(tick)
      else timer=setTimeout(()=>act('arrive'),g.day===1?95:310)
    }
    frame=requestAnimationFrame(tick)
  }
  function buttons(v){
    if(stale)return gold('reload','Catch up')
    switch(v.phase){
      case 'plan':return button('undo','↶ Undo','',!v.route.length)+gold('go','Drive route',!canDrive(v))
      case 'pickup':
        return [0,1,2].filter(n=>playRun(v,'take'+n)!==v).map(n=>
          button('take'+n,n?'Take '+n:'Leave it',v.load.length+n===(v.late&&v.leg===2?3:2)?'van-gold':'')).join('')
      case 'drive':return button('skip','Skip drive')
      case 'turn':return gold('next','Plan the second trip')
      case 'result':return button('again',v.won?'Replay':'Replay route')+(v.won?gold('bottle','Bottle tonight')+button('new',v.finale?'New winter':'Route '+(v.seed%8+2)+'/8'):gold('redo','Retry trip 2'))
    }
  }
  function panel(v){
    const plan=v.phase==='plan',after=preview(v)
    const shown=after&&v.route.length?after:v
    const status=stale?'Paused':plan?names(v):v.phase==='result'?glassCount(v)+' of '+v.target+' collected':
      v.phase==='turn'?glassCount(v)+' home':v.phase==='pickup'?capacity(v)+' free':place(v.at)+' → '+place(nextStop(v))
    const counter=plan?(v.day===1?v.route.length+' / 2 stops':cost(v)+' / 3 stops'):''
    $('.vr-load').innerHTML='<div class="vr-path"><b>'+status+'</b><span>'+counter+'</span></div>'+
      '<div class="vr-slots">'+small(shown===v?'In van':'After stops')+[0,1,2].map(i=>chip(shown.load[i],i)).join('')+'</div>'
    $('.vr-note').innerHTML=stale?goal('The van moved on','Another tab saved a newer route. Pick up where you left off.'):goal(...card(v))
    $('.vr-actions').innerHTML=buttons(v)
  }
  function display(){
    stage.draw(g,progress,w,h)
    overlay(gesture?.draft??g)
  }
  function cue(id){
    if(!id)return
    let message
    if(id==='farm')message=g.day===1?'We’ll drive home after the two deliveries.':'The drive home is free. Only stops on the way count.'
    else if(id==='jan'&&g.day===1)message=g.late?'Jan is still packing. His beer will be ready tomorrow.':'Keep a space and we’ll pick up Jan’s beer on the way home.'
    else if(id==='jan'&&g.finale)message='The first café gives Jan glass. The second gets his beer.'
    else if(id==='jan'&&(g.picked||g.route.includes(id)))message=preview(g).served?'His case has reached the '+place(g.order)+'.':'Take his case to the '+place(g.order)+'.'
    else if(g.route.includes(id))message='Already on the route. Undo to change the last stop.'
    else message='There’s no time left for that road. Undo to try another way.'
    $('.vr-note').innerHTML=goal(place(id),message)
  }
  function paint(){
    progress=0
    d.dataset.phase=stale?'stale':g.phase
    d.dataset.day=g.day
    d.dataset.won=g.won
    $('header').innerHTML='<div>'+small(dirty?'Not saved · This tab':g.seed%8?'Route '+(g.seed%8+1)+'/8 · '+shifts(g):'Winter 1988 · '+shifts(g))+'<h1>The Bottle Run</h1></div>'+
      button('audio',svg(sound()?'sound':'mute'),'vr-round',false,'Toggle sound')+button('exit',svg('close'),'vr-round',false,'Back to games')
    panel(g)
    display()
    if(!stale&&g.phase==='drive')animate()
  }
  function overlay(v){
    const stops=$('.vr-stops'),ink=$('.vr-ink'),tag=$('.vr-tag')
    if(stale||v.phase!=='plan'){
      stops.innerHTML=ink.innerHTML=''
      tag.textContent=stale?'':v.phase==='pickup'?labels[g.label]+' delivered':v.phase==='result'?g.won?'Delivery complete':'Missed a stop':v.phase==='turn'?'Back at the farm':''
      return
    }
    tag.textContent=''
    const path=(a,b)=>{
      const points=road(a,b).getPoints(30).map(p=>mapPoint(p.x,p.z,w,h).map(n=>n.toFixed(1)).join(','))
      return 'M'+points.join('L')
    }
    const heads=v.route.map((id,i)=>path(v.route[i-1]||'farm',id))
    let inkPath=v.day===2&&v.slow?'<path class="vr-slow" d="'+path(...v.slow)+'"/>':''
    for(const line of heads)inkPath+='<path class="vr-pencil" d="'+line+'"/><path class="vr-track" d="'+line+'"/>'
    ink.innerHTML=inkPath+'<path class="vr-trace"/>'
    trace()
    const p=preview(v)
    stops.innerHTML=Object.entries(junction).map(([id,pt])=>{
      const [x,y]=mapPoint(...pt,w,h), active=canAdd(v,id)
      const order=v.route.map((a,i)=>a===id?i+1:0).filter(Boolean)
      const detail=id==='farm'?(p?glassCount(p)+'/'+v.target+' glass':'Start'):id==='jan'?
        (v.day===1?v.late?'Tomorrow':'Blender':p.served?'Delivered':p.picked?'On board':v.finale?'Trade':'Pick up'):
        v.day===2?((v.order===id&&!p.served?'Jan · ':'')+p.glass[id]+' glass'):''
      const prefix=order.length?'<i>'+order.join('·')+'</i>':''
      const cl='vr-pin'+(order.length?' vr-linked':'')+(active?' vr-available':'')
      return '<button class="'+cl+'" style="left:'+x+'px;top:'+Math.min(y+Math.min(49,h*.125),h-28)+'px" type="button" data-run="'+id+'" aria-label="'+place(id)+(detail?', '+detail:'')+'">'+prefix+'<span>'+place(id)+(detail?small(detail):'')+'</span></button>'
    }).join('')
  }
  function trace(){
    if(!gesture?.moved)return
    const from=junction[gesture.draft.route.at(-1)||'farm']
    $('.vr-trace').setAttribute('d','M'+mapPoint(...from,w,h)+'L'+gesture.x+','+gesture.y)
  }
  function hit(e){
    const b=map.getBoundingClientRect(),x=e.clientX-b.x,y=e.clientY-b.y
    let id,dist=Infinity
    for(const [key,pt] of Object.entries(junction)){
      const [px,py]=mapPoint(...pt,w,h),pin=$('[data-run='+key+']').getBoundingClientRect()
      const mid=pin.top-b.top+pin.height/2
      const dx=x-px,dy=y-Math.min(mid,Math.max(py-h*.1,y))
      const f=Math.hypot(dx,dy)
      if(f<=Math.min(w*.195,Math.max(36,pin.width*.52))&&f<dist){dist=f;id=key}
    }
    return {x,y,id}
  }
  function stamp(e){
    const {x,y,id}=hit(e)
    const a=gesture
    a.x=x;a.y=y
    if(id===a.last)return
    a.last=id
    if(id&&canAdd(a.draft,id)){
      a.draft=playRun(a.draft,id)
      play('tap')
      panel(a.draft)
      overlay(a.draft)
    }
  }
  function start(e){
    if(gesture||e.button!==0||!e.isPrimary||g.phase!=='plan'||!fresh())return
    map.setPointerCapture(e.pointerId)
    gesture={id:e.pointerId,fromX:e.clientX,fromY:e.clientY,draft:g}
    stamp(e)
  }
  function move(e){
    if(gesture?.id!==e.pointerId)return
    if(Math.hypot(e.clientX-gesture.fromX,e.clientY-gesture.fromY)>6)gesture.moved=true
    stamp(e)
    trace()
  }
  function release(e){
    if(gesture?.id!==e.pointerId)return
    stamp(e)
    const {draft,moved,last}=gesture
    gesture=null
    if(!fresh())return
    const explain=g===draft&&!moved&&last
    if(g!==draft){g=draft;save()}
    panel(g)
    if(explain)cue(last)
    overlay(g)
  }
  function cancelStroke(e){
    if(e.pointerId!==gesture?.id)return
    gesture=null
    panel(g)
    overlay(g)
  }
  // A fast map stroke can suppress the following synthetic touch click.
  // Commit a fresh tap once, only if it ends over the original control.
  let pressed,handled=false
  d.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return
    handled=false
    const b=e.target.closest('[data-run]')
    pressed=e.pointerType==='touch'&&b&&!b.disabled&&!map.contains(b)?{id:e.pointerId,b}:null
  })
  d.addEventListener('pointercancel',e=>{if(e.pointerId===pressed?.id)pressed=null})
  d.addEventListener('pointerup',e=>{
    if(pressed?.id!==e.pointerId)return
    const {b}=pressed
    pressed=null
    handled=true
    if(b.contains(document.elementFromPoint(e.clientX,e.clientY)))act(b.dataset.run)
  })
  d.addEventListener('click',e=>{
    const b=e.target.closest('[data-run]')
    if(!b||b.disabled||((handled||map.contains(b))&&e.detail))return
    if(map.contains(b)&&!canAdd(g,b.dataset.run))return cue(b.dataset.run)
    act(b.dataset.run)
  })
  d.addEventListener('cancel',e=>{e.preventDefault();leave()})
  window.addEventListener('storage',e=>{if(d.open&&(!e.key||e.key===runKey))fresh()})
  window.addEventListener('pageshow',()=>{if(d.open)fresh()})
  return {open,leave,resume,get active(){return d.open}}
}
