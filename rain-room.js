import {startRain,sortRain,currentRain,gradeRain,saveRain,readRain,rainKey,rainRecord,matches,fruitNames} from './rain.js'
import {harvestStage} from './harvest-stage.js'
import './rain.css'

const btn=(k,copy,cls='',attrs='')=>'<button type="button" data-rain="'+k+'" class="'+cls+'" '+attrs+'>'+copy+'</button>'
const read=()=>{try{return localStorage.getItem(rainKey)}catch{return null}}
const shade=k=>k==='red'?'bright':'dark'
const barrel=n=>n?'03 · Old Chapel':'04 · The Sparrow'
const tasting=r=>['No release','House kriek','Reserve kriek'][r%3]
const year=n=>n?'Second summer':'First summer'
const resultLine=r=>tasting(r)+(r>=3?' · Shared':' · Short')
function short(crate,n,colour){
  const fruit=2-matches(crate,colour),amount=n-crate.length
  if(fruit>0&&fruit>=amount)return fruit+' more '+shade(colour)
  if(amount>0)return amount+' more'+(fruit>0?', '+(fruit===1?'one ':'two ')+shade(colour):'')
  return ''
}
function flavour(r,want){
  if(!r.brew)return r.left.length<3?'Too little fruit. We kept the lambic in oak.':'The test glass missed the '+(want==='red'?'bright cherry bite.':'depth of dark fruit.')
  if(r.gold)return want==='red'?'Wild cherry up front, then a long almond finish.':'Deep sour cherry, toasted almond and a dry oak finish.'
  return want==='red'?'Red cherry and lemon peel. A clean, tart finish.':'Dark cherry skins and a soft hint of oak.'
}
function letter(s){
  const r=s.results[s.year]
  if(!r.shared)return '“My stall came up short. I needed '+short(r.right,4,s.rows[s.year].ask)+'.”'
  if(!s.year)return '“You filled my crate. I’ll save the first pick from the old tree for you next summer.”'
  if(!s.results[0].shared)return '“You came through this time. We’ll pick together again.”'
  if(r.gold&&r.left.length===4)return '“That handful I saved turned your beer into a reserve. Shall we open it together?”'
  return '“Two summers together. Save a table for us at the inn.”'
}
function nextPick(s,side,kind){
  const crate=s[side],left=side==='left',row=s.rows[s.year]
  const colour=left?row.want:row.ask,still=(left?3:4)-crate.length
  const hit=matches(crate,colour)
  if(kind!=='rare'){
    if(hit<2)return hit+' / 2 '+shade(colour)
    return still>0?still+' more · either':'Ready ✓'
  }
  const after=gradeRain({...s,[side]:[...crate,kind]})
  const now=gradeRain(s)
  if(left){
    if(after.gold&&!now.gold)return 'Make reserve'
    if(after.brew&&!now.brew)return 'Save the beer'
    return now.brew?'Extra fruit':'Still short'
  }
  if(after.shared&&!now.shared)return s.year?'Fill her crate':'Earn her gift'
  return now.shared?'Extra fruit':'Still short'
}
export function rainRoom({svg,sound,toggleSound,stopWalk,play}){
  const d=document.createElement('dialog')
  d.id='rain'
  d.setAttribute('aria-label','Harvest Before Rain')
  document.body.append(d)
  const $=q=>d.querySelector(q)
  const control=k=>$('[data-rain="'+k+'"]')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let s,raw,stage,observer,canvas,back,issue,stale,paused,drag,flight,frame,elapsed,clock,lastDraw
  const index=()=>s.actions.length-8*s.year
  const active=()=>!!currentRain(s)
  const middle=()=>index()>0&&index()<6
  const timed=()=>middle()&&s.storm
  const delay=()=>[0,4400,3800,3350,2950,2550][index()]-(s.year?320:0)
  const blocked=()=>!d.open||flight||paused||stale||!active()
  const audio=()=>svg(sound()?'sound':'mute')
  function save(){
    const next=saveRain(s)
    try{localStorage.setItem(rainKey,next);raw=next}
    catch{issue='Storage full. This harvest lasts until you close the game.'}
  }
  function current(){
    if(raw===read())return true
    stale=true
    issue='Another tab changed the harvest. Reopen for the latest crate.'
    stop()
    $('.rn-alert').textContent=issue
    return false
  }
  function stop(){
    cancelAnimationFrame(frame)
    frame=0
    drag=null
  }
  function leave(notify=true){
    if(!d.open)return
    stop()
    observer.disconnect()
    stage.dispose()
    flight=null
    d.close()
    d.replaceChildren()
    document.body.classList.remove('tending-night')
    const done=back
    back=null
    if(notify)done?.()
  }
  function open(done){
    if(d.open)return
    stopWalk()
    back=done
    raw=read()
    const saved=readRain(raw)
    s=saved||startRain()
    if(!saved)s.storm=!reduced.matches
    stale=false
    issue=raw&&!saved?'Unreadable harvest. Take a handful to start again.':''
    if(!raw)save()
    paused=active()&&timed()?'Your crop is safe.':''
    d.innerHTML='<div class="rn-wrap">'+
      '<div class="rn-head"><div><small></small><h1>Harvest Before Rain</h1></div>'+
      btn('audio',audio(),'rn-round','aria-label="Toggle sound"')+btn('quit',svg('close'),'rn-round','aria-label="Game modes"')+'</div>'+
      '<div class="rn-story"></div>'+
      '<div class="rn-play"><div class="rn-row" aria-live="polite"></div>'+
      '<div class="rn-dial"><div></div></div>'+
      '<div class="rn-bench"><canvas aria-label="Swipe cherries left for your barrel or right for Léa"></canvas>'+
      '<div class="rn-count"></div><div class="rn-pause"></div></div>'+
      '<div class="rn-send">'+btn('left','')+btn('right','')+'</div></div>'+
      '<div class="rn-base"></div><div class="rn-summary"></div><div class="rn-alert" role="alert"></div></div>'
    d.showModal()
    // Request the tasting still while the player is sorting.
    const photo=new Image()
    photo.src=window.CELLAR_ASSETS?.['materials/kriek.webp']||'materials/kriek.webp'
    document.body.classList.add('tending-night')
    canvas=$('canvas')
    stage=harvestStage(canvas)
    observer=new ResizeObserver(()=>{if(d.open&&active())draw()})
    observer.observe(canvas)
    canvas.addEventListener('pointerdown',grab)
    canvas.addEventListener('pointermove',carry)
    for(const t of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(t,drop)
    show()
  }
  function grab(e){
    if(blocked()||!e.isPrimary||e.button!==0)return
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,amount:0}
    canvas.setPointerCapture(e.pointerId)
  }
  function carry(e){
    if(!drag||e.pointerId!==drag.id)return
    drag.amount=Math.min(1,Math.max(-1,(e.clientX-drag.x)/(canvas.clientWidth*.34)))
    draw()
  }
  function drop(e){
    if(!drag||drag.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    const rect=canvas.getBoundingClientRect()
    const tap=(e.clientX-rect.left)/rect.width
    let side
    if(e.type==='pointerup'){
      if(Math.abs(dx)>=28&&Math.abs(dx)>.7*Math.abs(dy))side=dx<0?'left':'right'
      else if(Math.hypot(dx,dy)<10&&(tap<.31||tap>.69))side=tap<.31?'left':'right'
    }
    if(side)send(side)
    drag=null
    draw()
  }
  function tip(){
    const {want,ask}=s.rows[s.year]
    if(!index()){
      if(!s.year)return '“Seven handfuls. Three for your beer with two '+shade(want)+'. Four for my stall with two '+shade(ask)+'. Deal?”'
      const gift=s.results[0].shared
      if(want===ask)return gift?'“My gift counts as '+shade(want)+'. We both need two '+shade(want)+'. Either shade fills the rest.”':
        '“We both need two '+shade(want)+' this time. Either shade fills the rest. Can we try again?”'
      return gift?'“You filled my crate. My gift from the old tree counts as '+shade(want)+' in yours.”':
        '“My stall ran short last year. Help me fill it this time?”'
    }
    if(index()===6){
      const keep=gradeRain({...s,left:[...s.left,'rare']})
      const give=gradeRain({...s,right:[...s.right,'rare']})
      if(keep.gold&&give.brew&&!give.gold&&give.shared&&!keep.shared)return s.year?'A reserve for the cellar or a full stall for Léa?':'Keep it for a reserve kriek or share it for a gift next summer.'
      if(keep.brew&&!give.brew&&give.shared&&!keep.shared)return 'The last handful can save your beer or Léa’s stall.'
      if(give.shared&&!keep.shared)return keep.brew?'Your beer is safe. One last handful fills Léa’s crate.':'One last handful can save Léa’s stall.'
      if(keep.gold&&!give.gold)return 'The old tree could turn this beer into a reserve.'
      if(keep.brew&&!give.brew)return 'The last handful can still save your beer.'
      return 'Last pick. The old tree counts as either shade.'
    }
    const {brew,shared}=gradeRain(s)
    if(brew&&!shared)return '“The barrel has enough. I need '+short(s.right,4,ask)+' for my stall.”'
    if(shared&&!brew)return '“The stall is ready. Your barrel needs '+short(s.left,3,want)+'.”'
    if(want===ask)return '“We each need two '+shade(want)+'. Either shade fills the rest.”'
    return '“Three for the beer with two '+shade(want)+'. Four for my stall with two '+shade(ask)+'. You’ve got this.”'
  }
  function status(){
    const {want,ask,crop}=s.rows[s.year],kind=currentRain(s)
    const label=(side,crate,goal,colour)=>{
      const good=!short(crate,goal,colour)
      const name=side==='left'?(s.year?'03 · Chapel':'04 · Sparrow'):'Léa’s stall'
      return '<span class="'+(good?'rn-done':'')+'">'+name+'<b>'+crate.length+' / '+goal+(good?' ✓':'')+'</b></span>'
    }
    $('.rn-count').innerHTML=label('left',s.left,3,want)+label('right',s.right,4,ask)
    for(const side of ['left','right']){
      const name=side==='left'?'Your barrel':'Léa’s stall'
      control(side).innerHTML=name+'<small>'+nextPick(s,side,kind)+'</small>'
      control(side).disabled=!!paused
    }
    const forecast=crop.map((f,i)=>'<i class="rn-'+f+(i===index()?' rn-this':i<index()?' rn-past':'')+'"></i>').join('')
    $('.rn-row').innerHTML='<strong>'+(kind==='rare'?'Old tree · Either':fruitNames[kind])+'</strong><div aria-hidden="true">'+forecast+'</div><b>'+(index()+1)+' / 7</b>'
    const upcoming=crop.slice(index()+1).map(k=>fruitNames[k]).join(', ')
    $('.rn-row').setAttribute('aria-label',fruitNames[kind]+', '+(index()+1)+' of 7. '+(upcoming?'Coming next. '+upcoming:'Last pick. Counts as either shade.'))
    $('.rn-story').innerHTML='<div><small>Léa · Orchard keeper</small><p>'+tip()+'</p></div>'
    $('.rn-pause').innerHTML=paused?'<div>'+paused+'</div>'+btn('resume','Resume','rn-main'):''
    const cue=paused?'Switch to untimed to keep sorting at your pace.':index()===6?'Tart and rich. Counts as either shade.':!index()?
      (s.storm?'Swipe or tap a crate to start the clock.':'Swipe or tap a crate. Take your time.'):
      timed()?'Sort before the gold line runs out.':'Swipe or tap a crate.'
    $('.rn-base').innerHTML='<div>'+cue+'</div>'+btn('pace',s.storm?'Storm · Switch to untimed':'Untimed · Switch to storm','rn-speed','aria-pressed="'+s.storm+'"')+
      (timed()&&!paused?btn('pause','Pause','rn-hold'):'')
    $('.rn-alert').textContent=issue
  }
  function result(){
    const r=s.results[s.year],record=rainRecord(r),{want}=s.rows[s.year]
    const line=letter(s)
    const missed=!r.brew?' You needed '+short(s.left,3,want)+'.':''
    const perfect=s.year&&s.results.every(x=>x.brew&&x.shared)
    const title=perfect?r.gold?'Two summers, one reserve':'Two harvests together':tasting(record)
    $('.rn-story').innerHTML='<div><small>Months later · '+barrel(s.year)+'</small><h2>'+title+'</h2><p>'+flavour(r,want)+missed+'</p></div>'
    const rows=s.results.map((x,i)=>'<div class="rn-vintage"><small>'+year(i)+'</small><b>'+tasting(rainRecord(x))+'</b>'+
      '<span>'+(x.shared?'Léa’s stall filled':'Léa ran short')+'</span>'+
      (s.previous?'<small>Before · '+resultLine(s.previous[i])+'</small>':'')+'</div>').join('')
    $('.rn-summary').innerHTML='<div class="rn-letter"><small>Léa · Market day</small><p>'+line+'</p></div><div class="rn-pair">'+rows+'</div>'+
      (!s.year?btn('next','Next summer','rn-main'):'<div class="rn-again">'+btn('retry','Same weather','rn-main')+btn('fresh','New harvest','rn-alt')+'</div>'+btn('inn','Play Saturday Rush','rn-inn'))
  }
  function show(){
    stop()
    elapsed=lastDraw=0
    flight=null
    d.dataset.view=active()?'sort':'taste'
    d.dataset.brew=s.results[s.year]?.brew?'yes':'no'
    $('.rn-head small').textContent='Pajottenland · '+year(s.year)
    $('.rn-alert').textContent=issue
    if(!active()){
      result()
      return
    }
    status()
    draw()
    if(timed()&&!paused)run()
  }
  // Cap the moving table at 30 fps. When the harvest is still it draws on input only.
  function run(){
    clock=performance.now()
    if(!frame)frame=requestAnimationFrame(tick)
  }
  function tick(now){
    frame=0
    if(!d.open||stale||paused)return
    const dt=Math.min(100,Math.max(0,now-clock))
    clock=now
    elapsed+=dt
    if(flight){
      if(elapsed>=flight.duration){
        const lost=flight.side==='miss'
        flight=null
        if(lost)paused='One handful slipped away. Ready for the next?'
        if(!active())play(s.results[s.year].brew?'clink':'close')
        else if(index()===6)play('rain')
        show()
        return
      }
    }else if(!timed())return
    else if(elapsed>=delay()){
      if(!s.caught&&current()){
        s.caught=true
        save()
        play('tap')
        pause('Léa caught it! One save each summer.')
      }else if(!stale)send('miss')
      return
    }
    if(now-lastDraw>=31){
      draw()
      lastDraw=now
    }
    frame=requestAnimationFrame(tick)
  }
  function snapshot(){
    const progress=timed()&&!paused?Math.min(1,elapsed/delay()):.46
    return {kind:currentRain(s),left:s.left.slice(),right:s.right.slice(),
      drag:drag?.amount||0,storm:(index()+progress)/7,progress}
  }
  function draw(){
    if(flight)stage.update({...flight.snapshot,throwTo:flight.side,flight:elapsed/flight.duration})
    else if(active()){
      const shot=snapshot()
      if(reduced.matches)shot.progress=.46
      stage.update(shot)
      $('.rn-dial div').style.transform='scaleX('+(timed()&&!paused?Math.max(0,1-elapsed/delay()):1)+')'
    }
  }
  // Commit before animating, so closing the phone in mid-air cannot lose fruit.
  function send(side){
    if(blocked()||!current())return
    const before=snapshot()
    if(!sortRain(s,side))return
    save()
    stop()
    flight={side,snapshot:before,duration:reduced.matches?50:260}
    elapsed=lastDraw=0
    control('left').disabled=control('right').disabled=true
    play(side==='miss'?'close':'fruit-'+side)
    run()
  }
  function pause(message){
    if(!d.open||paused||stale)return
    if(flight)flight=null
    if(timed()&&active())paused=message
    show()
  }
  function change(key){
    if(key==='quit')return leave()
    if(key==='inn'){location.hash='#saturday-rush';return}
    if(key==='audio'){toggleSound();control('audio').innerHTML=audio();return}
    if(flight||stale||!current())return
    if(key==='left'||key==='right')return send(key)
    if(key==='pause')return pause('The harvest can wait.')
    if(key==='pace'){
      s.storm=!s.storm
      if(!s.storm)paused=''
    }else if(key==='resume')paused=''
    else if(key==='next'){
      if(!sortRain(s,'next'))return
      play('advance')
    }else if(key==='retry'||key==='fresh'){
      const again=key==='retry',old=s
      s=startRain(again?s.seed:s.seed+1+(Math.random()*2147483648|0))
      s.storm=old.storm
      if(again)s.previous=old.results.map(rainRecord)
      play('open')
    }else return
    save()
    show()
  }
  d.addEventListener('click',e=>{
    const b=e.target.closest('[data-rain]')
    if(b&&!b.disabled)change(b.dataset.rain)
  })
  d.addEventListener('cancel',e=>{e.preventDefault();leave()})
  d.addEventListener('keydown',e=>{
    if(!e.repeat&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
      e.preventDefault()
      send(e.key==='ArrowLeft'?'left':'right')
    }
  })
  const hide=()=>pause('Your crop is safe.')
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()})
  window.addEventListener('pagehide',hide)
  window.addEventListener('blur',hide)
  window.addEventListener('storage',e=>{if(d.open&&(e.key===rainKey||e.key===null))current()})
  return {open,leave,get active(){return d.open}}
}
