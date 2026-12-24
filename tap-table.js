// The first blend uses the same beer and same recipe preview as the fair.
// Let someone explore either glass for as long as they like, including after
// saving a favourite. A hold meters a pour. A single tap finishes it.
import {glass} from './glass.js'
import {focus,sampleView,samplePoints} from './scene.js'
import {drawTaste,mixTaste,plainTaste,rememberTaste,trialGlass} from './second-glass.js'
import './tap-table.css'

export function tapTable(host,run,{play,moving,flat,save,done}){
  const animate=!flat&&moving()&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  const title=document.createElement('div')
  title.className='story-title tap-title'
  const space=document.createElement('div')
  space.className='spigot-space'
  const actions=document.createElement('div')
  actions.className='sample-actions'
  const live=document.createElement('div')
  live.className='tap-reading'
  live.setAttribute('role','status')
  const tools=document.createElement('div')
  tools.className='tap-tools'
  actions.append(live,tools)
  host.replaceChildren(title,space,actions)
  host.classList.add('tasting-table')
  const touch=(name,label)=>{
    const b=document.createElement('button')
    b.type='button'
    b.dataset.tap=name
    b.className='tap-point '+name
    b.ariaLabel=label
    space.append(b)
    return b
  }
  const tap=touch('spigot','Draw a taste from 04')
  const cup=touch('swirl','Swirl the glass')
  let still
  if(flat){
    const canvas=document.createElement('canvas')
    space.prepend(canvas)
    still=glass(canvas)
  }else focus(4)
  let frame,disposed=false,bounds,hot=false,held=null,spin=null
  const state={level:run.trial?.partner ? 1 : run.trial ? .5 : 0,swirl:0,flow:0,mixer:0,mixTime:0}
  function profile(id){
    const p=trialGlass(run,id).profile
    state.fruit=p[2];state.oak=p[3]
  }
  profile(run.trial?.partner)
  function paint(){
    if(disposed)return
    if(flat)return still.update({liters:1,fill:state.level*.79,fruit:state.fruit,oak:state.oak,moving:false})
    if(bounds)sampleView(state)
  }
  function layout(){
    if(disposed)return
    bounds=space.getBoundingClientRect()
    if(bounds.height<20)return
    state.top=(bounds.top+4)/innerHeight
    state.bottom=(bounds.bottom-4)/innerHeight
    paint()
    const points=flat?{tap:[.5,state.top+.18*(state.bottom-state.top)],glass:[.5,state.top+.69*(state.bottom-state.top)]}:samplePoints()
    if(!points)return
    for(const [target,p] of [[tap,points.tap],[cup,points.glass]]){
      target.style.left=(p[0]*innerWidth-bounds.left)+'px'
      target.style.top=(p[1]*innerHeight-bounds.top)+'px'
    }
  }
  const resize=new ResizeObserver(layout)
  resize.observe(space)
  window.addEventListener('resize',layout)
  function jug(id,name,nose){
    const active=run.trial?.partner===id
    return '<button class="tap-jug" data-tap="mix'+id+'" aria-pressed="'+active+'">'+
      '<i>0'+id+'</i><span>'+name+'<small>'+nose+'</small></span></button>'
  }
  function show(){
    const t=run.trial,id=t?.partner
    const reading=t&&trialGlass(run).notes
    const label=id?'04 + 0'+id+' · Half and half':'04 · Last Leaves'
    title.innerHTML='<small>'+label+'</small><h1>'+(!t?'Lucie’s cask':id?(id===1?'There’s the pear':'A trace of wild hay'):'Sharp as a green apple')+'</h1>'
    tap.hidden=!!t||flat
    cup.hidden=!t
    const text=!t?'A chalk heart on a six-month-old beer. Why did Lucie save it?':
      !id?'Too sharp on its own. Try a splash from one of these two casks.':
      reading
    live.textContent=text
    if(!t){
      tools.innerHTML='<button data-tap="draw" class="gold story-btn">Draw a sample</button><span class="tap-help">'+
        (flat?'Taste without using any stock':'Tap the brass handle or hold to pour')+'</span>'
      bindDraw(tools.firstElementChild)
    }else{
      tools.innerHTML='<div class="tap-jugs">'+jug(1,'First Light','Orchard fruit')+jug(3,'Old Chapel','Leather & oak')+'</div>'+
        (id?'<div class="tap-choices"><button data-tap="plain">04 alone</button><button data-tap="remember" class="gold story-btn">Save tasting note</button></div>':
        '<span class="tap-help">Swirl the glass or try either cask for free.</span>')
    }
    layout()
  }
  function drawEnd(){
    const completed=state.level>=.4999
    held=null
    hot=false
    cancelAnimationFrame(frame)
    state.flow=0
    if(completed){
      state.level=.5
      drawTaste(run)
      save()
      play('clink')
      show()
    }else{
      tools.firstElementChild.textContent='Finish the pour'
      tools.lastElementChild.textContent='Tap once to fill to the mark'
    }
    paint()
  }
  function drawStart(e){
    if(hot||run.trial||spin||disposed)return
    hot=true
    const now=performance.now()
    held={id:e?.pointerId,now,volume:state.level,auto:!e}
    if(e)e.currentTarget.setPointerCapture(e.pointerId)
    play('tap')
    const b=tools.firstElementChild
    b.textContent='Pouring…'
    tools.lastElementChild.textContent='Release to stop'
    let sounded=-1
    function tick(){
      if(!held||disposed)return
      const age=performance.now()-now
      state.flow=Math.min(1,age/100)
      state.level=Math.min(.5,held.volume+Math.max(0,age-95)/2850)
      if(age>85&&(sounded<0||age-sounded>158)){play('trickle');sounded=age}
      if(state.level>=.5)return drawEnd()
      paint()
      frame=requestAnimationFrame(tick)
    }
    if(!animate){state.level=.5;return drawEnd()}
    tick()
  }
  function stop(e){
    if(!held||held.auto||e.pointerId!==held.id)return
    if(e.type==='pointerup'&&performance.now()-held.now<240)held.auto=true
    else drawEnd()
  }
  function bindDraw(el){
    el.onpointerdown=e=>{if(e.button===0&&e.isPrimary)drawStart(e)}
    el.onpointerup=el.onlostpointercapture=el.onpointercancel=stop
    el.onclick=e=>{if(!e.detail)drawStart()}
  }
  bindDraw(tap)
  function settle(){
    cancelAnimationFrame(frame)
    spin=null
    if(disposed)return
    const start=performance.now(),amplitude=state.swirl
    function tick(){
      const t=(performance.now()-start)/720
      state.swirl=t>=1||!animate?0:amplitude*Math.cos(t*10)*(1-t)**2
      paint()
      if(state.swirl)frame=requestAnimationFrame(tick)
    }
    tick()
  }
  function scent(){
    if(!run.trial||hot)return
    play('clink')
    const memory={
      0:['Green apple. Lucie always gave the sharp ones time.',
         'Sharp, even through the oak. Mother kept this one for a reason.',
         'I can just smell the fruit underneath that bite.'],
      1:['Pear, just like the tree Lucie planted by the gate.',
         'The oak slips away. It smells like a crate of ripe pears.',
         'The pear comes first. Now I can pick out the flowers.'],
      3:['Hay drying in the loft. We used to sleep up there.',
         'That old oak smells like the hay barn after rain.',
         'Lemon at first, then a whole field of cut hay.']
    }
    live.textContent=memory[run.trial.partner][run.hero??0]
  }
  cup.onpointerdown=e=>{
    if(hot||!e.isPrimary||e.button!==0)return
    cancelAnimationFrame(frame)
    cup.setPointerCapture(e.pointerId)
    spin={id:e.pointerId,x:e.clientX}
    scent()
  }
  cup.onpointermove=e=>{
    if(spin?.id!==e.pointerId)return
    state.swirl=animate?Math.max(-1,Math.min(1,(e.clientX-spin.x)/44)):0
    paint()
  }
  cup.onlostpointercapture=cup.onpointerup=cup.onpointercancel=e=>{
    if(spin?.id!==e.pointerId)return
    if(Math.abs(state.swirl)<.1)state.swirl=.7
    settle()
  }
  cup.onclick=e=>{if(!e.detail&&!hot){scent();state.swirl=.65;settle()}}
  function mix(id){
    if(!mixTaste(run,id))return
    hot=true
    save()
    cancelAnimationFrame(frame)
    const next=trialGlass(run).profile
    const base=trialGlass(run,0).profile
    live.textContent='A fresh sample of 04 with an equal pour from 0'+id+'…'
    for(const b of tools.querySelectorAll('button'))b.disabled=true
    title.innerHTML='<small>Barrel 04 + 0'+id+'</small><h1>Half and half</h1>'
    state.mixer=id
    let sounded=false
    const at=performance.now()
    function tick(){
      if(disposed)return
      const t=state.mixTime=animate?Math.min(1,(performance.now()-at)/1300):1
      const a=Math.max(0,Math.min(1,(t-.2)/.6))
      if(a&&!sounded){play('pour');sounded=true}
      state.level=.5+.5*a
      state.swirl=.14*Math.sin(t*18)*Math.sin(t*Math.PI)
      state.fruit=base[2]+(next[2]-base[2])*a
      state.oak=base[3]+(next[3]-base[3])*a
      if(t<1){
        paint()
        frame=requestAnimationFrame(tick)
        return
      }
      state.mixer=state.swirl=0
      hot=false
      play('clink')
      show()
    }
    tick()
  }
  tools.onclick=e=>{
    const el=e.target.closest('[data-tap]')
    if(!el||hot||spin||disposed)return
    const k=el.dataset.tap
    if(k==='plain'&&plainTaste(run)){
      cancelAnimationFrame(frame)
      state.level=.5
      state.swirl=0
      profile(0);save();play('measure');show()
    }else if(k==='remember'&&rememberTaste(run))done()
    else if(k==='mix1'||k==='mix3'){
      const id=Number(k.slice(-1))
      if(run.trial?.partner===id) {scent();state.swirl=.8;settle()}
      else mix(id)
    }
  }
  function blur(){if(held)drawEnd()}
  window.addEventListener('blur',blur)
  show()
  return ()=>{
    disposed=true
    cancelAnimationFrame(frame)
    resize.disconnect()
    window.removeEventListener('resize',layout)
    window.removeEventListener('blur',blur)
    host.classList.remove('tasting-table')
    if(still)still.dispose()
    else sampleView(null)
  }
}
