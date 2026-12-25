import {tapKey,tapDawnKey,newTap,readTap,readTapDawn,sourceOf,orders,playTap,labels,pour,served,
  match,helperSeat,tick,waves,delay,budget,invite,same} from './tap.js'
import {otherNo} from './timber.js'
import './tap-room.css'
import {caseKey,trialKey,readTrial} from './winter-case.js'

const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
const sm=t=>'<small>'+t+'</small>'
const b=(id,t,c='',attr='')=>'<button type="button" data-frost="'+id+'" class="'+c+'" '+attr+'>'+t+'</button>'
const gold=(a,t)=>b(a,t,'fe-gold')
const row=(...t)=>'<div class="fe-row">'+t.join('')+'</div>'
const copy=(h,p)=>'<div><h2>'+h+'</h2><p>'+p+'</p></div>'
const beerId=id=>id==='family'?0:id==='lantern'?1:-1
const measure=n=>Math.round(n/4)+' cl'
const regular=g=>g.source.origin.who
const waiting=s=>s&&s.run.mode!=='complete'
const session='coolship-open-house-table'
const menu=g=>labels(g).map((l,i)=>b(i?'lantern':'family',
  '<i class="oh-seal"></i>'+l.name+sm(l.nose),'oh-spout oh-'+i)).join('')
const icon='<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M17 3h14v7h-14z M19 11v8c0 6-7 5-7 12v12h24V31c0-7-7-6-7-12v-8 M13 32h22 M21 32v10"/></svg>'
function pouringGlass(){
  return '<div class="oh-cup"><div class="oh-fill"></div><i></i><i></i><div class="oh-glint"></div></div>'
}
function opening(g){
  const [a]=labels(g)
  const {who,name}=g.source.origin
  const wish=g.source.known?'“Could I have that glass from supper again?”':'“They say you bottled the blend from supper. Just a taste?”'
  const photo=['Léa','Nina','Piet','Ella'].includes(who)?'<i class="fe-face fe-person'+who+'" aria-hidden="true"></i>':''
  return '<div class="fe-talk">'+photo+copy(who+' is first in line',wish)+'</div>'+
    sm('Supper · '+a.short+'<br>'+(g.source.recipe?name:'Lantern')+' · '+a.nose+' &amp; '+a.finish)+
    gold('uncork',icon+'Pull the cork'+sm('First round · No timer'))
}
function brief(g){
  const ferry=g.path==='ferry',who=regular(g)
  const [a,z]=labels(g)
  const title=g.special?(ferry?'Rémi brought the ferry crew':'Anouk brought the growers'):
    ferry?who+' brought Rémi':'Nell brought Anouk'
  const text=g.special?'They saved the label. Their last order goes by taste.':
    ferry?'“I shared your bottle on the crossing. Now everyone wants Supper.”':'“We tasted your bottle next to '+z.name+'. Let’s serve both.”'
  const amounts=orders(g).reduce((n,o)=>n+Number(o.beer===0),0)
  return copy(title,text)+
    gold('quiet','Take it slow'+sm((waves(g)*3)+' glasses · No timer'))+
    sm('Or beat the ferry · '+budget(g)/1000+'s · Pick a partner')+
    row(b('jo','Jo pours '+a.name+sm(amounts+' in round one')),b('nell','Nell pours '+z.name+sm((3-amounts)+' in round one')))
}
function finish(g,tag){
  const who=regular(g)
  const tally=served(g)+' served · '+g.perfect+' right on the line'+(g.helped?' · '+g.helped+' by '+(g.helper===0?'Jo':'Nell'):'')
  if(g.mode==='complete')return copy('A full house',g.path==='ferry'?'Rémi tucks the old label behind the bar. “Keep our seats for next Sunday.”':'Anouk passes the last taste around. “Same time after harvest?”')+
    sm(tally)+row(b('again','Replay visit'),gold('morning','Back to service'))
  return copy('One bottle left','Who gets the last bottle of Supper? They’ll bring friends next shift.')+
    sm(tally)+row(b('ferry',who+'’s ferry'+sm('More Supper')),b('neighbour','Nell’s tasting'+sm('More '+labels(g)[1].name)))+
    sm(waiting(tag)?'Your morning guests keep their seats.':'Your guests will also visit after 5 am.')
}
function tickets(g){
  const bottles=labels(g)
  const helper=helperSeat(g)
  return '<div class="oh-tickets">'+orders(g).map((o,i)=>{
    if(!o.name)return '<div class="oh-empty">'+(i===1?'Kit':'Mara')+sm('On the ferry')+'</div>'
    const label=bottles[o.beer]
    const title=g.served[i]===2?(g.helper===0?'Jo':'Nell')+' served':o.served?'Served':o.memory?label.nose:label.name
    const text=o.name+sm(title)+sm(o.served?'✓':measure(o.size))
    const attr=o.served?'disabled':''
    return b('guest'+i,text+(g.timed&&helper===i?'<i class="oh-work"></i>':''),
      'oh-guest '+(o.served?'oh-done':match(g,o)?'oh-fit':o.memory?'':'oh-'+o.beer),attr)
  }).join('')+'</div>'
}
function instruction(g){
  const list=orders(g),ready=list.find(o=>match(g,o))
  const name=labels(g)[g.beer??0].name
  if(ready)return 'Tap '+ready.name+' to serve '+name+'.'
  if(g.level){
    const more=list.some(o=>o.active&&o.beer===g.beer&&o.size>g.level)
    if(more)return 'Top up '+name+' to the next gold line.'
    return 'No match. Share a sip with the room.'
  }
  if(!g.path&&!served(g))return 'Hold Supper to 10 cl, or tap it twice.'
  if(list.some(o=>o.active&&o.memory))return 'Match the fruit on the last order.'
  if(g.timed){
    const partner=g.helper===0?'Jo':'Nell'
    const helping=helperSeat(g)
    const free=list.find((o,i)=>o.active&&o.beer!==g.helper)||list.find((o,i)=>o.active&&i!==helping)
    if(!free)return partner+' is finishing the last glass.'
    return (helping>=0?partner+' has '+list[helping].name+'. ':'')+
      'Pour '+measure(free.size)+' for '+free.name+'.'
  }
  return 'Hold to a line, then slide to a guest.'
}
function counter(g){
  const clock=g.timed?'<span class="oh-clock"></span>':served(g)+' / '+(3*waves(g))
  const canCall=!g.timed&&!g.helped&&served(g)>0&&orders(g).some(o=>o.active&&o.beer===1&&!o.memory&&!match(g,o))
  return tickets(g)+'<div class="oh-say">'+sm(instruction(g))+'</div>'+
    '<div class="oh-bar">'+menu(g).replace('</button>','</button>'+pouringGlass())+'</div>'+
    '<div class="oh-rail">'+b('share','Share sip','',''+(g.level?'':'disabled'))+
    '<div><b class="oh-volume"></b>'+sm(clock)+'</div>'+
    (g.timed?b('pause','Pause'):canCall?b('assist','Ask Nell'):b('tips','How to'))+'</div>'
}
export function tapRoom({d,play,repaint,round,sound,toggleSound,leave,motion,draw,getStage,getGame,getTag}){
  const $=q=>d.querySelector(q)
  let raw,stamp,main,tag,g,overlay='',error='',note='',pull,raf,loop,last,savedAt,activeSpecial=false
  const active=()=>d.open&&d.dataset.inside==='taproom'
  const fresh=()=>sourceOf(getGame(),getTag(),main?.source)
  const due=()=>waiting(tag)?tag.due:0
  const ready=()=>tag&&Date.now()>=tag.due
  const current=()=>raw===read(tapKey)&&stamp===read(tapDawnKey)
  const running=()=>runningAfterLoad()&&!overlay
  function remember(){
    try{if(activeSpecial)sessionStorage.setItem(session,String(tag.sealed));else sessionStorage.removeItem(session)}catch{}
  }
  function load(){
    stop();cancel()
    raw=read(tapKey);stamp=read(tapDawnKey)
    main=readTap(raw);tag=readTapDawn(stamp)
    if(!main||main.mode==='welcome')main=newTap(fresh())
    activeSpecial=false
    try{activeSpecial=!!ready()&&sessionStorage.getItem(session)===String(tag.sealed)}catch{}
    g=activeSpecial?tag.run:main
    note=error=''
    overlay=runningAfterLoad()?'pause':''
  }
  function runningAfterLoad(){return g?.timed&&g.mode==='serve'}
  function store(k,v){
    const text=JSON.stringify(v)
    if(read(k)!==text)localStorage.setItem(k,text)
    if(k===tapKey)raw=text
    else stamp=text
  }
  function save(){
    if(!current()){overlay='stale';stop();cancel();return false}
    try{
      if(activeSpecial){tag={...tag,run:g};store(tapDawnKey,tag)}
      else{main=g;store(tapKey,g)}
      error=''
    }catch{error='Unsaved · this tab'}
    return true
  }
  function view(){
    if(!g)return null
    const {origin:o}=g.source,bottles=labels(g)
    const glasses=orders(g).map(t=>({...t,recipe:t.name?(t.memory?bottles[t.beer].nose:bottles[t.beer].name)+' · '+measure(t.size):''}))
    const beer=pull?.beer??g.beer
    return {name:o.name,number:o.number,blend:g.source.recipe,other:g.source.recipe>=2?otherNo({origin:o}):o.number,
      second:bottles[1].name,guests:glasses,tray:beer==null?[]:[beer],pour:motion()?pull?.beer??null:null,level:(pull?.value??g.level)/100}
  }
  function meter(){
    const fill=$('.oh-fill')
    if(!fill)return
    const v=pull?.value??g.level
    fill.style.height=v+'%'
    fill.classList.toggle('oh-dark',(pull?.beer??g.beer)===1)
    const reading=$('.oh-volume')
    if(reading.textContent!==measure(v))reading.textContent=measure(v)
    const fast=$('.oh-clock')
    if(fast){
      const value=served(g)+'/'+(waves(g)*3)+' · '+Math.ceil(g.left/1000)+'s'
      if(fast.textContent!==value)fast.textContent=value
    }
    const work=$('.oh-work')
    if(work)work.style.width=100*g.work/delay(g)+'%'
    if(!pull){
      const t=$('.oh-say small'),msg=note||instruction(g)
      if(t.textContent!==msg)t.textContent=msg
    }
  }
  function stop(){clearInterval(loop);loop=null}
  function cancel(){cancelAnimationFrame(raf);pull=null}
  function advance(now){
    if(!running()||!loop)return false
    const elapsed=Math.floor(now-last)
    if(elapsed<=0)return false
    last+=elapsed
    const prev=g
    g=tick(g,Math.min(elapsed,60000))
    const changed=g.helped!==prev.helped||g.mode!==prev.mode
    if(changed||now-savedAt>=1000){savedAt=now;if(!save())return true}
    if(changed){
      if(g.mode!=='serve')cancel()
      note=''
      play(g.mode==='late'?'close':'inn-bell')
    }
    return changed
  }
  function countdown(){
    if(!running()||!active()||document.hidden)return stop()
    if(advance(performance.now())){
      // Keep the pointer captured when a teammate beats us to a ticket.
      if(!pull||overlay||g.mode!=='serve')return repaint()
      $('.oh-tickets').outerHTML=tickets(g)
      draw(true)
    }
    meter()
  }
  function freeze(){
    $('.oh-response')?.remove();cancel()
    if(running()){
      advance(performance.now())
      if(running())overlay='pause'
      save()
    }
    stop()
  }
  function paint(){
    if(!current())overlay='stale'
    if(g.path||overlay||g.mode!=='serve'||served(g)!==1)$('.oh-response')?.remove()
    if(activeSpecial&&!ready())overlay='stale'
    if(!running())stop()
    // Preserve pointer capture on a bottle over a dawn clock refresh.
    if(pull&&!overlay&&g.mode==='serve'){meter();return}
    if(overlay)cancel()
    d.dataset.mode=overlay||g.mode
    const title=g.special?'Sunday’s guests':g.mode==='serve'&&g.timed?'Ferry rush':'The open house'
    $('header').innerHTML='<div>'+sm(error||'Maine · 2027')+'<h1>'+title+'</h1></div>'+
      round('audio',sound()?'sound':'mute','Toggle sound')+round('exit','close','Leave the taproom')
    const call=activeSpecial?(g.mode==='complete'?'':b('morning','Main shift')):ready()?gold('morning',waiting(tag)?'Guests here':'Sunday replay'):waiting(tag)?'<span>Guests · 5 am</span>':''
    const changed=!activeSpecial&&!same(fresh(),g.source)&&g.mode!=='welcome'
    $('.fe-tags').innerHTML=overlay?'':call+(changed?b('newBottle','New supper'):'')+b('pubDoor','Cellar')
    const trial=readTrial(read(trialKey))
    if((!overlay&&(g.mode!=='serve'||!g.timed&&read(caseKey)))||overlay==='pause'){
      const readyPair=trial?.choice===null&&Date.now()>=trial.due
      $('.fe-tags').insertAdjacentHTML('beforeend',b('caseStart',readyPair?'Two glasses ready':read(caseKey)?'Case order':'Six bottles',readyPair||g.mode==='complete'?'fe-gold':''))
    }
    const panels={
      welcome:()=>opening(g),brief:()=>brief(g),serve:()=>counter(g),bottle:()=>finish(g,tag),complete:()=>finish(g,tag),
      late:()=>copy('The ferry sailed',served(g)+' of '+3*waves(g)+' served. Try another partner or take it slow.')+gold('again','Try this crowd again'),
      schedule:()=>copy('Harbour departures',g.mode==='serve'&&g.timed?
        'The ferry sails in '+Math.ceil(g.left/1000)+' seconds. Service is paused.':
        'The ferry waits through the first round. Give someone the last bottle to bring friends across on the next boat.')+gold('resume','Back to the bar'),
      pause:()=>copy('Shift paused',served(g)+' served · '+Math.ceil(g.left/1000)+' seconds left. Your glass is safe.')+row(b('pubDoor','Cellar'),gold('resume','Resume')),
      tips:()=>copy('Fill the glass','Each tap adds 5 cl. Or hold to a gold line and release. Tap a matching name to serve. Share a sip to trim a long pour.')+
        sm(labels(g).map(l=>l.name+' · '+l.short).join('<br>'))+gold('resume','Back to the bar'),
      stale:()=>copy('Service changed','Another tab has the latest tray.')+gold('catchup','Catch up'),
      swap:()=>copy('Open a new supper bottle?','Start a new table with '+fresh().origin.who+'. This replaces the main shift. Your dawn visit stays safe.')+
        row(b('resume','Cancel'),gold('accept','New table'))
    }
    $('.fr-panel').innerHTML=panels[overlay||g.mode]()
    if(!overlay&&g.mode==='serve')meter()
    draw(!overlay)
    d.scrollTop=0
    if(running()&&!loop&&!document.hidden){
      last=savedAt=performance.now()
      loop=setInterval(countdown,100)
    }
  }
  function action(id){
    if(id==='exit')return leave()
    if(id==='catchup'){load();return repaint()}
    if(!current())return repaint()
    if(id==='pubDoor'){freeze();getStage().focus('cellar');return}
    if(id==='audio'){toggleSound();return repaint()}
    if(overlay){
      if(overlay==='stale')return
      if(id==='accept'&&overlay==='swap'){
        g=newTap(fresh());save();overlay=''
      }else if(id==='resume')overlay=''
      return repaint()
    }
    if(advance(performance.now())&&(overlay||g.mode!=='serve'))return repaint()
    if(id==='ferryDoor'){freeze();overlay='schedule';return repaint()}
    if(id==='pause'){freeze();return repaint()}
    if(id==='morning'&&ready()){
      freeze()
      activeSpecial=!activeSpecial;remember()
      g=activeSpecial?tag.run:main
      note='';overlay=runningAfterLoad()?'pause':''
      return repaint()
    }
    if(id==='newBottle'&&!activeSpecial){
      freeze();overlay='swap';return repaint()
    }
    if(id==='tips'&&!g.timed){overlay='tips';return repaint()}
    if(id==='taproom'){getStage().focus(id);return}
    if(g.mode==='welcome'&&beerId(id)===0)id='uncork'
    if(beerId(id)>=0&&g.mode==='serve')return fill(beerId(id),20)
    const prev=g
    g=playTap(g,id)
    note=''
    if(prev===g){
      if(/^guest[0-2]$/.test(id)&&g.mode==='serve'){
        const seat=orders(g)[Number(id.at(-1))]
        if(seat.active)note=seat.name+' wants '+measure(seat.size)+' of '+labels(g)[seat.beer].name+'.'
        else note=seat.served?'Already served.':'Serve '+regular(g)+' first.'
        meter()
      }
      return
    }
    let missedVisit=false
    if(prev.mode==='bottle'&&g.mode==='brief'&&!waiting(tag)){
      tag=invite(prev,id,Date.now())
      try{store(tapDawnKey,tag)}catch{tag=readTapDawn(stamp);missedVisit=true}
    }
    if(g.mode==='bottle'||g.mode==='complete')play('release')
    else if(id==='uncork')play('uncork')
    else if(id==='assist'||id.startsWith('guest'))play('inn-bell')
    else play('clink')
    if(id==='assist')note='Nell took the next glass.'
    if(save())remember()
    if(missedVisit)error='Visit not saved'
    repaint()
    if(id==='uncork'&&motion()){
      const cork=document.createElement('div')
      cork.className='oh-cork';cork.setAttribute('aria-hidden','true')
      $('.fe-view').append(cork)
      setTimeout(()=>cork.remove(),880)
    }
    respond(prev)
  }
  function respond(prev){
    if(!active()||g.mode!=='serve'||g.path||served(g)!==1||served(prev)!==0)return
    const [a]=labels(g)
    const line=document.createElement('div')
    line.className='oh-response'
    line.textContent=regular(g)+'  “'+(g.source.known?'That’s the one. ':'')+a.nose+', then '+a.finish+'. Save me a bottle.”'
    $('.fe-view').append(line)
    setTimeout(()=>line.remove(),3600)
  }
  function fill(i,units,target){
    if(!current())return repaint()
    if(advance(performance.now())&&(overlay||g.mode!=='serve'))return repaint()
    const prev=g
    g=pour(g,i,units)
    note=''
    if(g===prev){
      note='Serve or share this glass first.'
      return meter()
    }
    if(target&&/^guest[0-2]$/.test(target)){
      const after=playTap(g,target)
      if(g!==after){g=after;play(g.mode==='serve'?'inn-bell':'release')}
      else note='Check the line and the guest.'
    }
    save();repaint();respond(prev)
  }
  function press(e,button){
    const i=beerId(button.dataset.frost)
    if(overlay||g.mode!=='serve'||i<0||!e.isPrimary||e.button!==0)return false
    e.preventDefault()
    if(pull||g.level&&i!==g.beer){
      note='Serve or share this glass first.';meter();return true
    }
    note=''
    const start=performance.now(),pid=e.pointerId
    const held=pull={beer:i,value:g.level}
    const amount=t=>Math.min(100,Math.max(20,Math.round((t-start)*.05)))
    button.setPointerCapture(pid)
    play('pour')
    let lastDraw=0
    const frame=t=>{
      if(pull!==held||!active())return
      held.value=Math.min(100,g.level+Math.max(0,(t-start)*.05))
      meter()
      const preview={...g,beer:i,level:held.value}
      const right=orders(preview).find(o=>match(preview,o))
      $('.oh-say small').textContent=right?'Release for '+right.name+' · '+measure(right.size):held.value>90?'Full glass · Share a sip':'Release at the gold line.'
      if(t-lastDraw>75){draw(true);lastDraw=t}
      if(held.value<100)raf=requestAnimationFrame(frame)
    }
    raf=requestAnimationFrame(frame)
    const end=ev=>{
      if(ev.pointerId!==pid)return
      for(const type of types)button.removeEventListener(type,end)
      if(pull!==held)return
      const to=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('[data-frost]')?.dataset.frost
      cancel()
      if(!active())return
      if(ev.type!=='pointerup'||(to!==button.dataset.frost&&!/^guest[0-2]$/.test(to)))return repaint()
      fill(i,amount(performance.now()),to)
    }
    const types=['pointerup','pointercancel','lostpointercapture']
    for(const type of types)button.addEventListener(type,end)
    return true
  }
  return {action,load,view,due,paint,press,freeze,ordersForCase:()=>[main,tag],close(){if(active())freeze();stop();cancel()}}
}
