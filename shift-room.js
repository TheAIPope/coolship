import {readRun,runKey} from './bottle-run.js'
import {readQuiet,quietKey,labels,keepsake} from './quiet-years.js'
import {readBar,barKey} from './bar-game.js'
import {shiftKey,resumeShift,medallion,lastLabel,readShift,writeShift,travel,operate,advanceTimer,timeLeft,ticking,atMark,band,stream,firstMarkDelay,hasJan,helped,hasSpare,fromVan,sameDelivery,size} from './bottling.js'
import {shiftStage,projection,lever} from './shift-stage.js'
import './shift-room.css'

const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
const source=()=>fromVan(readRun(read(runKey)),readQuiet(read(quietKey))?.bottle.id||keepsake(readBar(read(barKey))).id)
const clamp=v=>Math.min(1,Math.max(0,v))
const ease=t=>t*t*(3-2*t)
const mix=(a,b,t)=>a+(b-a)*ease(clamp(t))
const btn=(id,text,cl='',name='')=>'<button data-press="'+id+'" class="'+cl+'" type="button"'+(name?' aria-label="'+name+'"':'')+'>'+text+'</button>'
const gold=(id,text)=>btn(id,text,'bn-gold')
const small=s=>'<small>'+s+'</small>'
const title=(h,t)=>'<h2>'+h+'</h2><p>'+t+'</p>'

function copy(g){
  const name=labels[lastLabel(g)],i=size(g)
  switch(g.phase){
    case 'slide':
      if(i===0){
        const goal=g.rush?'Seal all three before the bell. The clock starts when you move.':'Three bottles for next winter. Slide the first to the right under the tap.'
        const old=g.previous
        return title(g.rush?'Beat the supper bell':'One for the inn',
          old?old.choice==='give'?'Luc remembers '+labels[old.label]+'. '+(g.rush?'You have four extra seconds. Slide right to start.':'No bell tonight. Slide the first bottle under the tap.'):
            'You saved '+labels[old.label]+'. It can cover one spill. Slide the first bottle to the right.':goal)
      }
      return title(i===1?'Rosa’s turn to pack':'One last bottle',
        i===1?'Rosa packs the family case. Slide another bottle across. This one fills faster.':
        !g.spills&&g.seals.every(x=>x==='clean')?'One more single pour earns the golden hop. Slide the last bottle under the tap.':
        'Jeanne hopes you’ll save her one. Slide it under the tap. Watch for a quick rise.')
    case 'fill':
      return title(helped(g)?'Jan has the valve':g.level?'Top it off':i===0?'Watch the amber line':i===1?'A quicker pour':'The liveliest pour',
        helped(g)?'Hold to fill. Jan will shut the valve when the beer reaches the gold.':
        g.level?'Hold a little longer or tap Small pour. Watch the beer just below the foam.':
        'Hold to fill. Let go as soon as the amber beer reaches the gold band.')
    case 'cork':
      return title(helped(g)?'Jan caught it':g.pulses===1?'Right on the mark':'Ready for the cork',
        'Pull the wooden handle down. The wire cage goes on as the press lifts.')
    case 'spill':
      return title('Foam over the lip',hasSpare(g)?'Use the saved '+labels[g.previous.label]+' or wash the glass and try again.':
        'The neck fills quickly. Stop a little early and finish with a small pour.')
    case 'gift':
      return title('Who gets '+name+'?', 'Give it to Jeanne and Luc delays the next bell. Keep it in the cellar to cover a spill next time.')
    case 'result':{
      const line=g.choice==='give'?'“'+name+'! My father used to order this.” Jeanne waves Luc over. Next shift, he gives you four extra seconds.':
        'Rosa marks '+name+' for the family. You can use it after a spill next shift.'
      return title(medallion(g)?'The golden hop':g.rush?'You beat the bell':g.choice==='give'?'Jeanne remembers':'One for the cellar',line)
    }
    case 'late':return title('The supper bell rang',i+' of 3 sealed. Try a longer first pour, then a short one. Or take your time with the bell off.')
  }
}
function actions(g){
  switch(g.phase){
    case 'slide':return gold('set','Slide into place')
    case 'fill':return btn('small','Small pour')+gold('fill','Hold to fill')
    case 'cork':return gold('cork','Press cork')
    case 'spill':return (hasSpare(g)?btn('reserve','Use reserve'):'')+gold('retry','Try this bottle again')
    case 'gift':return btn('keep','Keep it')+gold('give','Give to Jeanne')
    case 'result':return btn('again','No timer')+btn('rush','Bell · '+(g.choice==='give'?23:19)+'s')+gold('lost','Lost blend')
    case 'late':return btn('again','No timer')+gold('rush','Beat the bell · '+((g.choice||g.previous?.choice)==='give'?23:19)+'s')
  }
}
function pose(g){
  const p={x:-2.55,cx:-1.82,level:g.level/1000,foam:g.level?.03:0,pour:0,press:0,cork:0,cage:0,label:0,medal:medallion(g),supper:g.choice,z:0,
    name:labels[lastLabel(g)],stock:size(g),time:0,spill:0}
  if(g.phase==='slide')return p
  if(g.phase==='cork')return {...p,x:1.1,cx:1.52}
  if(['result','gift'].includes(g.phase))return {...p,x:0,cx:0,z:g.phase==='gift'?.6:0,level:2.59,cork:1,cage:1,label:1}
  return {...p,x:-1.1,cx:-1.1,spill:g.phase==='spill'?1:0}
}
// The same normalized travel animates the bench and the touch guide.
function transition(a,b,t,kind,start=0){
  const p=pose(a),to=pose(b)
  const move=(amount)=>{p.x=mix(p.x,to.x,amount);p.cx=mix(p.cx,to.cx,amount)}
  if(kind==='set'){
    p.x=mix(mix(-2.55,-1.1,start),to.x,t)
    p.cx=mix(p.cx,to.cx,t)
  }else if(kind==='pour'||kind==='small'){
    const filling=kind==='small'?(b.phase==='fill'?.84:.51):0
    const f=clamp((t-filling)/(1-filling))
    p.level=mix(start,to.level,filling?t/filling:t*6)
    p.pour=filling&&t<filling?1:0
    p.foam=mix(.18,.03,f*1.4)
    if(b.phase==='spill'){
      p.spill=clamp(t*1.4)
      p.level=mix(start,3,t)
      p.foam=.25
    }else{
      const across=clamp((f-.24)/.76)
      move(across)
      p.z=.52*Math.sin(Math.PI*across)
    }
  }else if(kind==='cork'){
    p.press=t<.32?mix(start,1,t/.32):mix(1,0,(t-.32)/.25)
    p.cork=clamp((t-.1)/.22)
    p.cage=clamp((t-.47)/.16)
    p.label=clamp((t-.6)/.18)
    p.medal=medallion(b)
    const across=clamp((t-.77)/.23)
    if(b.phase==='gift'){move(across);p.z=mix(0,.6,across)}
    else if(t>.77){
      p.x=mix(1.1,4.75,across)
      p.z=.85*Math.sin(Math.PI*across)
    }
  }
  return p
}

export function shiftRoom({stopWalk,play,moving,sound,toggleSound,svg}){
  const d=document.createElement('dialog')
  d.id='bottling-night'
  d.setAttribute('aria-label','Bottling Night')
  document.body.append(d)
  const $=s=>d.querySelector(s)
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  let g,stage,view,observer,raw,stale,dirty,back,anim,press,w,h,frame,timer,lastTick,lastStored,feedback,paused
  const active=()=>d.open&&!stale
  const now=()=>performance.now()
  function save(){
    if(!active())return
    if(read(shiftKey)!==raw){check();return}
    try{
      const json=writeShift(g)
      if(json!==raw)localStorage.setItem(shiftKey,json)
      raw=json
      dirty=false
    }catch{dirty=true}
    lastStored=now()
  }
  function check(){
    if(!active())return false
    if(read(shiftKey)===raw)return true
    stale=true
    stop()
    paint()
    return false
  }
  function clock(){
    if(!active()||paused||!ticking(g)||document.hidden)return
    const t=now()
    const next=advanceTimer(g,t-lastTick)
    lastTick=t
    if(next.phase==='late'){
      g=next
      stop()
      save()
      play('inn-bell')
      paint()
      return
    }
    g=next
    status()
    if(t-lastStored>600)save()
  }
  function stop(){
    cancelAnimationFrame(frame)
    clearInterval(timer)
    press=anim=null
    play('tap-off')
  }
  function sleep(){
    if(!active())return
    clock()
    stop()
    paused=ticking(g)
    save()
  }
  function wake(){
    if(!check())return
    stop()
    lastTick=now()
    paint()
  }
  function load(){
    stop()
    raw=read(shiftKey)
    stale=dirty=false
    g=resumeShift(readShift(raw),source())
    // Loading the 3D room or returning from another app is never charged
    // to the last seconds on the bell. Resume only on a fresh gesture.
    paused=ticking(g)
    lastTick=now()
    save()
    paint()
  }
  function leave(notify=true){
    if(!d.open)return
    sleep()
    stop()
    observer?.disconnect()
    stage.dispose()
    d.close()
    d.replaceChildren()
    document.body.classList.remove('tending-night')
    if(notify)back?.()
  }
  function open(done){
    if(d.open)return
    stopWalk()
    // A touch on the van can synthesize a click after this dialog opens.
    touched=true;tap=null
    back=done
    d.innerHTML='<div class="bn-layout"><header></header><div class="bn-view"><canvas aria-hidden="true"></canvas>'+
      '<div class="bn-guides" aria-hidden="true"></div><div class="bn-feedback"></div></div>'+
      '<div class="bn-panel"><div class="bn-progress"></div><section aria-live="polite"></section><div class="bn-actions"></div></div></div>'
    document.body.classList.add('tending-night')
    d.showModal()
    view=$('.bn-view')
    stage=shiftStage($('canvas'))
    d.dataset.render=stage.real?'three':'still'
    w=view.clientWidth;h=view.clientHeight
    load()
    observer=new ResizeObserver(()=>{
      if(!d.open)return
      w=view.clientWidth;h=view.clientHeight
      if(!anim&&!press)draw(pose(g))
    })
    observer.observe(view)
  }
  function status(){
    const clock=$('.bn-clock')
    if(!clock)return
    const value=(timeLeft(g)/1000).toFixed(1)+'s'
    if(clock.textContent!==value)clock.textContent=value
    clock.classList.toggle('bn-low',timeLeft(g)<5000)
  }
  function paint(){
    d.dataset.phase=stale?'stale':paused?'paused':g.phase
    d.dataset.index=Math.min(3,size(g)+1)
    d.dataset.jan=g.jan
    d.dataset.rush=g.rush
    d.dataset.level=g.level
    feedback=''
    const next=source(),pending=next.route&&!sameDelivery(next,g)
    const caption=dirty?'Not saved · This tab':pending?'Next · Route '+next.route:
      g.choice==='give'?'The next winter':'1988 · '+(g.route?'Route '+g.route:'The family cellar')
    $('header').innerHTML='<div>'+small(caption)+'<h1>Bottling Night</h1></div>'+
      btn('audio',svg(sound()?'sound':'mute'),'bn-round','Toggle sound')+btn('exit',svg('close'),'bn-round','Back to the van')
    const bottles=[0,1,2].map(i=>'<svg viewBox="0 0 19 43" class="'+(size(g)>i?'bn-done':size(g)===i?'bn-current':'')+'" aria-hidden="true"><path d="M6 2H13V6H12V13C12 18 17 18 17 23V39Q17 41 15 41H4Q2 41 2 39V23C2 18 7 18 7 13V6H6Z"/><path d="M2 25H17V35H2Z"/></svg>').join('')
    const partner=helped(g)?'Jan’s here':hasJan(g)&&g.phase==='fill'?btn('jan','Ask Jan · 1','bn-jan','Ask Jan to stop one pour'):g.jan&&hasJan(g)&&size(g)<3?'Jan can help once':''
    const score=paused||stale?'':size(g)===3?medallion(g)?'3 clean pours':g.seals.includes('jan')?'With Jan':g.spills?'Three sealed':'No spills':partner
    $('.bn-progress').innerHTML='<div class="bn-bottles">'+bottles+'</div><b>'+labels[lastLabel(g)]+'</b>'+
      (score?'<span class="bn-ally">'+score+'</span>':'')+(g.rush?'<b class="bn-clock"></b>':'')
    status()
    $('section').innerHTML=stale?title('The shift moved on','Pick up where the other tab left off.'):
      paused?title('The bell can wait','Your bottle is right where you left it. The clock starts again when you resume.'):
      (g.phase==='result'&&g.choice==='give'?'<span class="bn-portrait"></span>':'')+'<div>'+copy(g)+'</div>'
    $('.bn-actions').innerHTML=stale?gold('reload','Catch up'):paused?gold('resume','Resume shift'):actions(g)
    $('.bn-feedback').textContent=''
    draw(pose(g))
    clearInterval(timer)
    lastTick=now()
    if(active()&&!paused&&ticking(g)&&!document.hidden)timer=setInterval(clock,95)
  }
  function draw(p){
    if(!w||!h)return
    p.time=now()/1000
    stage.draw(p,w,h)
    const {unit,x,y}=projection(w,h,p.cx)
    const guides=$('.bn-guides')
    if(stale||paused||anim){guides.innerHTML='';return}
    if(g.phase==='fill'){
      const [lo,hi]=band(g)
      if(!guides.querySelector('.bn-band'))guides.innerHTML='<i class="bn-band"></i><i class="bn-float"></i>'
      const guide=guides.firstChild,float=guide.nextSibling
      guide.style.cssText='left:'+x(-1.1)+'px;top:'+y(hi/1000)+'px;height:'+((hi-lo)*unit/1000)+'px;width:'+unit*1.09+'px'
      float.style.cssText='left:'+x(-1.1)+'px;top:'+y(p.level)+'px;width:'+unit*1.12+'px'
      float.hidden=p.level<.03
      guide.classList.toggle('bn-lit',atMark(g,Math.round(p.level*1000)))
    }else if(g.phase==='slide'){
      guides.innerHTML='<i class="bn-slide" style="left:'+x(p.x)+'px;top:'+y(.91)+'px"></i>'
    }else if(g.phase==='cork'){
      const hand=lever(p.press)
      guides.innerHTML='<i class="bn-pull" style="left:'+x(hand.x)+'px;top:'+y(hand.y)+'px"></i>'
    }else guides.innerHTML=''
  }
  function act(a,amount,start=0){
    if(a==='exit')return leave()
    if(a==='reload')return load()
    if(!check())return
    if(a==='audio'){
      toggleSound()
      $('[data-press=audio]').innerHTML=svg(sound()?'sound':'mute')
      return
    }
    if(paused){
      if(a==='resume'){paused=false;paint()}
      return
    }
    if(press||anim)return
    if(a==='lost'&&g.phase==='result'){location.hash='#lost-blend';return}
    clock()
    if(!active())return
    const old=g
    g=operate(g,a,a==='rush'||a==='again'?source():amount)
    if(g===old)return draw(pose(g))
    save()
    if(!active())return
    clearInterval(timer)
    const nice=moving()&&!motion.matches
    const duration=nice&&g.phase!=='late'?travel(a,g):0
    play(({set:'bar-slide',small:'trickle',pour:g.phase==='spill'?'tap-spill':'clink',cork:'bench-press',reserve:'clink',
      keep:'release',give:'inn-bell',jan:'open',rush:'bell'})[a]||'tap')
    if(g.phase==='late')play('inn-bell')
    if(!duration)return paint()
    anim=true
    for(const b of d.querySelectorAll('button:not(.bn-round)'))b.disabled=true
    $('.bn-feedback').textContent=''
    const t0=now()
    const tick=t=>{
      if(!anim||!active())return
      const f=clamp((t-t0)/duration)
      draw(transition(old,g,f,a,start))
      if(f<1)frame=requestAnimationFrame(tick)
      else {anim=null;paint()}
    }
    frame=requestAnimationFrame(tick)
  }
  function finish(){
    if(!press)return
    const hold=press
    press=null
    cancelAnimationFrame(frame)
    if(hold.action==='pour'){
      play('tap-off')
      $('.bn-feedback').textContent=''
      // Commit what was visible on the last frame. A slow frame between
      // release and the event must never turn a good pour into an overflow.
      const ms=hold.ms??Math.min(80,now()-hold.t)
      if(!ms||ms<115&&g.level===0)return act('small',null,g.level/1000)
      return act('pour',ms,stream(g,ms)/1000)
    }
    if(hold.action==='set'||hold.action==='cork'){
      if(hold.fraction>.62||hold.dist<10)return act(hold.action,null,hold.fraction)
      draw(pose(g))
    }
  }
  function flowing(){
    const a=press
    if(!a||a.action!=='pour'||!active())return
    const elapsed=now()-a.t
    a.delay??=firstMarkDelay(g,elapsed)
    a.ms=elapsed-(a.delay||0)
    const y=stream(g,a.ms),[lo,hi]=band(g)
    const f=clamp(y/lo)
    if(y>hi||helped(g)&&y>=(lo+hi)/2)return finish()
    const foam=.046+(.16+size(g)*.036)*f
    draw({...pose(g),level:y/1000,foam,pour:1})
    if(y>=lo&&!feedback&&!helped(g)){
      feedback='Release now'
      $('.bn-feedback').textContent=feedback
      play('tap-band')
    }
    frame=requestAnimationFrame(flowing)
  }
  function begin(action,id,x,y){
    if(press||anim||!check())return
    press={id,action,x,y,t:now(),fraction:0,dist:0}
    feedback=''
    if(action==='pour'){
      play('tap-on')
      frame=requestAnimationFrame(flowing)
    }
  }
  let touched=false,tap
  d.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return
    const b=e.target.closest('[data-press]'),scene=view.contains(e.target)
    touched=false
    tap=null
    if(b?.disabled||press||!scene&&!b)return
    if(scene&&(!active()||paused||anim))return
    const action=scene?({slide:'set',fill:'pour',cork:'cork'})[g.phase]:b.dataset.press==='fill'?'pour':null
    if(action){
      touched=true
      d.setPointerCapture(e.pointerId)
      begin(action,e.pointerId,e.clientX,e.clientY)
    }else if(b&&e.pointerType==='touch'){
      touched=true
      tap={b,id:e.pointerId}
    }
  })
  d.addEventListener('pointermove',e=>{
    const a=press
    if(!a||a.id!==e.pointerId||a.action==='pour')return
    const dx=e.clientX-a.x,dy=e.clientY-a.y
    const state=pose(g),{unit}=projection(w,h,state.cx)
    a.dist=Math.max(a.dist,Math.hypot(dx,dy))
    a.fraction=clamp((a.action==='set'?dx/1.45:dy/1.57)/unit)
    if(a.action==='set')state.x+=1.45*a.fraction
    else state.press=a.fraction
    draw(state)
  })
  d.addEventListener('pointerup',e=>{
    if(press?.id===e.pointerId)finish()
    else if(tap?.id===e.pointerId){
      const {b}=tap
      tap=null
      if(b.contains(document.elementFromPoint(e.clientX,e.clientY)))act(b.dataset.press,null,g.level/1000)
    }
  })
  for(const event of ['pointercancel','lostpointercapture'])d.addEventListener(event,e=>{
    if(tap?.id===e.pointerId)tap=null
    if(press?.id!==e.pointerId)return
    press=null
    play('tap-off')
    cancelAnimationFrame(frame)
    $('.bn-feedback').textContent=''
    draw(pose(g))
  })
  d.addEventListener('click',e=>{
    const b=e.target.closest('[data-press]')
    if(!b||b.disabled||touched&&e.detail)return
    act(b.dataset.press==='fill'?'small':b.dataset.press,null,g.level/1000)
  })
  d.addEventListener('contextmenu',e=>e.preventDefault())
  d.addEventListener('keydown',e=>{
    touched=false
    if(e.target.dataset.press==='fill'&&['Space','Enter'].includes(e.code)){
      e.preventDefault()
      if(!e.repeat)begin('pour','keyboard',0,0)
    }
  })
  d.addEventListener('keyup',e=>{
    if(press?.id==='keyboard'&&['Space','Enter'].includes(e.code)){e.preventDefault();finish()}
  })
  d.addEventListener('cancel',e=>{e.preventDefault();leave()})
  window.addEventListener('storage',e=>{if(d.open&&(!e.key||e.key===shiftKey))check()})
  window.addEventListener('blur',()=>{if(press){sleep();wake()}})
  window.addEventListener('pagehide',sleep)
  window.addEventListener('pageshow',wake)
  document.addEventListener('visibilitychange',()=>document.hidden?sleep():wake())
  return {open,leave,get active(){return d.open}}
}
