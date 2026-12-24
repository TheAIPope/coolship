import {innStage} from './inn-stage.js'
import {newRush,actRush,readRush,saveRush,rushKey,bottles,beers,names,fullTable,cheers,onSlate,served,rescue} from './saturday.js'
import './rush.css'

const btn=(k,html,cls='',attrs='')=>'<button type="button" data-rush="'+k+'" class="'+cls+'" '+attrs+'>'+html+'</button>'
const read=()=>{try{return localStorage.getItem(rushKey)}catch{return null}}
const face=id=>'<i class="sr-face" style="--u:'+id%3*50+'%;--v:'+Math.floor(id/3)*100+'%"></i>'
const chapter=['First Saturday','One week later','The late coach']
const origin={house:'Sunday Inn',harvest:'Harvest',release:'Brewery',shelf:'Night Cellar',valley:'Many Hands'}
const pronoun=i=>i===0||i===2||i===4?'She':'He'
const inGlass=g=>g.beer===null?'':(g.hit?'✓ ':'× ')+beers[g.beer]
const onTab=s=>s.round===1&&!s.peek&&s.table.some(g=>g.beer===null&&g.role==='regular')
const order=(s,g)=>g.role==='regular'&&!s.peek?'The usual':g.likes.map(i=>beers[i]).join(' or ')
const centred=i=>(i+.5)/3
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
function slate(s){
  const visitor=s.round===2?s.table.find(g=>g.role==='coach'):null
  const victor=onSlate(s)
  const fan=served(s).find(g=>g.role==='local'&&g.hit&&g.beer===2)
  const cell=(text,good)=>'<span class="'+(good?'sr-ok':'')+'">'+text+(good?' ✓':'')+'</span>'
  return cell(cheers(s)+(cheers(s)>=8?' happy':' / 8 happy'),cheers(s)>=8)+cell(victor?'Victor':fan?'Victor · 1/2':'Victor · 0/2',victor)+
    cell('Coach · '+beers[s.coach],visitor?.hit)
}
function guestLine(s,last){
  const g=s.table[last]
  if(g&&!g.hit)return names[g.id]+' wanted '+g.likes.map(k=>beers[k]).join(' or ')+'. '+(g.role==='regular'?'That was last week’s glass.':'Watch the orders above the coasters.')
  if(!s.round){
    if(g?.beer===0&&s.sample.name.length<=24)return names[g.id]+' liked '+s.sample.name+'. '+pronoun(g.id)+'’ll ask for House again next week.'
    const v=s.table.find(g=>g.beer===2&&g.hit)
    if(v)return names[v.id]+' liked Victor’s amber. '+pronoun(v.id)+'’ll ask for it next Saturday.'
    const t=s.table.find(g=>g.beer===null&&g.likes.includes(2))
    if(t)return 'Slide Victor’s amber to '+names[t.id]+'. He needs the same guest to order it twice.'
    return 'No one tried Victor’s amber. He needs someone to order it twice.'
  }
  if(s.round===1){
    if(onSlate(s))return 'Victor’s amber stays on the menu! Save '+beers[s.coach]+' for the late coach.'
    if(s.peek)return 'Last week’s orders are on the table. Save '+beers[s.coach]+' for the late coach.'
    if(!s.table.some(g=>g.role==='regular'))return 'Another chance to win them over. Their new orders are up.'
    return 'They changed seats! Give each regular the same beer you served last week.'
  }
  const coach=s.table.find(g=>g.role==='coach')
  const friend=s.table.find(g=>g.role==='friend')
  if(coach.hit)return names[coach.id]+' got the promised '+beers[coach.beer]+'. Can you fill the other orders?'
  if(s.stock[s.coach]===0)return 'The last '+beers[s.coach]+' is gone. '+names[coach.id]+' came all this way for it.'
  if(friend?.beer===null)return names[friend.from]+' sent '+names[friend.id]+' to try '+beers[friend.likes[0]]+'. Keep '+beers[s.coach]+' for '+names[coach.id]+'.'
  return names[coach.id]+' booked '+beers[s.coach]+' on the late coach. Someone else might take a different glass.'
}
function tableLine(s){
  if(!s.round&&!s.table.some(g=>g.beer===2&&g.hit))return 'No regular for Victor this time. See how many guests you can please.'
  if(!s.round)return 'Remember the faces and what they liked. They’ll change seats next Saturday.'
  if(s.round===1){
    const host=s.past[0].find(g=>g.hit&&s.table.some(r=>r.id===g.id&&r.hit))
    if(host)return names[host.id]+' is bringing a friend for '+beers[host.beer]+'. The coach booked '+beers[s.coach]+'.'
    return 'The late coach is here. They booked a glass of '+beers[s.coach]+'.'
  }
  return s.table.find(g=>g.role==='coach').hit?'The coach has its glass. Time to settle the tab.':'The visitor missed the promised '+beers[s.coach]+'.'
}
export function rushRoom({svg,icon,esc,sound,toggleSound,stopWalk,play,cellar}){
  const d=document.createElement('dialog')
  d.id='rush'
  d.setAttribute('aria-label','Saturday Rush')
  document.body.append(d)
  const $=q=>d.querySelector(q)
  const control=id=>$('[data-rush="'+id+'"]')
  let s,raw,stage,canvas,observer,menu,back,issue,stale,pointer,focus,frame,moving,last,notice
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const audio=()=>svg(sound()?'sound':'mute')
  const playing=()=>d.open&&!menu&&!moving&&!s.result&&!stale
  const sampleList=()=>{let store;try{store=localStorage}catch{}return bottles(store,cellar())}
  function save(){
    const value=saveRush(s)
    try{localStorage.setItem(rushKey,value);raw=value}
    catch{issue='Storage is full. This shift lasts until you close it.'}
  }
  function current(){
    if(!stale&&raw===read())return true
    stale=true
    issue='Another tab changed the shift. Close and reopen for the latest table.'
    $('.sr-alert').textContent=issue
    return false
  }
  function resetHands(){
    if(frame)cancelAnimationFrame(frame)
    frame=0
    moving=pointer=null
    focus=-1
    notice=''
  }
  function leave(notify=true){
    if(!d.open)return
    resetHands()
    observer.disconnect()
    stage?.dispose()
    stage=null
    d.close()
    d.replaceChildren()
    document.body.classList.remove('tending-night')
    const finish=back
    back=null
    if(notify)finish?.()
  }
  function open(done){
    if(d.open)return
    stopWalk()
    back=done
    resetHands()
    raw=read()
    const saved=readRush(raw)
    s=saved||newRush(1907,sampleList().find(b=>b.source==='harvest'))
    menu=null
    const recent=s.actions.at(-1)
    last=/^[0-2]{2}$/.test(recent)?Number(recent[0]):-1
    stale=false
    issue=raw&&!saved?'Unreadable tab. Serve a glass to start fresh.':''
    if(!raw)save()
    d.innerHTML='<div class="sr-wrap">'+
      '<div class="sr-top"><div><small></small><h1>Saturday Rush</h1></div>'+
      btn('audio',audio(),'sr-round','aria-label="Toggle sound"')+btn('quit',svg('close'),'sr-round','aria-label="Game modes"')+'</div>'+
      '<div class="sr-hud"></div><div class="sr-house"></div>'+
      '<div class="sr-action"><p role="status"></p><div class="sr-foot"></div></div>'+
      '<div class="sr-board"><div class="sr-guests"></div><div class="sr-cloth">'+
      '<canvas aria-label="Slide a glass up to a guest or tap a beer and then a guest"></canvas></div>'+
      '<div class="sr-glasses"></div></div><div class="sr-extra"></div><div class="sr-alert" role="alert"></div></div>'
    d.showModal()
    document.body.classList.add('tending-night')
    canvas=$('canvas')
    observer=new ResizeObserver(()=>{if(d.open&&!moving)draw()})
    observer.observe(canvas)
    const table=$('.sr-board')
    table.addEventListener('pointerdown',grab)
    table.addEventListener('pointermove',carry)
    for(const t of ['pointerup','pointercancel','lostpointercapture'])table.addEventListener(t,drop)
    show()
  }
  function snapshot(){
    return {stock:s.stock.slice(),seats:s.table.map(g=>g.beer),selected:s.selected,focus,copper:s.sample.copper}
  }
  function draw(){
    if(!stage||s.result||menu||!d.open)return
    const drag=pointer?.drag
    stage.update({...snapshot(),drag,focus:drag?.target??focus})
  }
  function heading(){
    $('.sr-top small').textContent='The inn · '+(menu?'Bottle list':s.result?'Closing time':chapter[s.round])
    $('.sr-alert').textContent=issue
  }
  function bar(){
    $('.sr-hud').innerHTML=slate(s)
    const label='<span><small>House · '+origin[s.sample.source]+'</small><b>'+esc(s.sample.name)+'</b></span>'
    $('.sr-house').innerHTML=icon('blend')+label+(!s.actions.length?btn('cellar','Choose bottle','sr-link'):'<small>'+esc(s.sample.note)+'</small>')
    $('.sr-guests').innerHTML=s.table.map((g,i)=>{
      const seen=g.beer!==null
      const badge=g.role==='coach'?'Coach · ':''
      return btn('seat'+i,face(g.id)+'<b>'+badge+names[g.id]+'</b><small>'+(seen?inGlass(g):order(s,g))+'</small>',
        'sr-person'+(seen?(g.hit?' sr-happy':' sr-miss'):'')+(g.role==='coach'?' sr-coach':''),seen?'disabled':'')
    }).join('')
    $('.sr-glasses').innerHTML=beers.map((name,i)=>btn('beer'+i,name+'<small>'+(s.stock[i]?s.stock[i]+' left':'Empty')+'</small>',
      'sr-drink sr-beer'+i,!s.stock[i]||fullTable(s)?'disabled':'')).join('')
    prompts()
  }
  function prompts(){
    const full=fullTable(s)
    for(let i=0;i<3;i++){
      control('seat'+i).setAttribute('aria-pressed',String(focus===i))
      control('beer'+i).setAttribute('aria-pressed',String(s.selected===i))
    }
    let text=notice||guestLine(s,last)
    const swap=rescue(s)
    if(swap){
      const a=s.table[swap.a],b=s.table[swap.b]
      const [who,other]=!a.hit&&a.likes.includes(b.beer)?[a,b]:[b,a]
      text=names[who.id]+' wanted '+beers[other.beer]+'. Trade with '+names[other.id]+'? One swap per shift.'
    }
    else if(full)text=tableLine(s)
    else if(focus!==-1)text='Tap a glass for '+names[s.table[focus].id]+'.'
    else if(s.selected!==-1)text=beers[s.selected]+' in hand. Tap a guest or their coaster.'
    $('.sr-action p').textContent=text
    const foot=$('.sr-foot')
    if(full){
      foot.innerHTML=(swap?btn('swap','Swap glasses','sr-alt'):'')+btn('next',['Next Saturday','Meet the coach','Settle the tab'][s.round],'sr-main')
    }else if(onTab(s)){
      foot.innerHTML=btn('peek','Check orders · Give up memory star','sr-link')
    }else{
      foot.innerHTML='<small>'+(focus!==-1?'Tap the guest again to cancel.':s.selected!==-1?'Tap the glass again to put it back.':!s.round?'Tap a glass, then a guest. Or slide it across.':s.round===1?'Match last Saturday’s favourites.':'One last round · Make eight guests happy.')+'</small>'
    }
  }
  function list(){
    const option=(b,i)=>btn('sample'+i,'<span>'+esc(b.name)+'<small>'+origin[b.source]+' · '+esc(b.note)+'</small></span>'+
      (b.name===s.sample.name&&b.source===s.sample.source?'✓':''),'sr-bottle')
    $('.sr-extra').innerHTML='<h2>Choose the house pour</h2><p>Bring a sample for both Saturdays. Your cellar keeps every bottle.</p>'+
      '<div class="sr-samples">'+menu.map(option).join('')+'</div>'+
      (!menu.some(b=>b.source==='harvest')?'<small>Make a kriek in Harvest Before Rain to bring it here.</small>':'')+
      btn('back','Back to the bar','sr-main')
  }
  function finish(){
    const r=s.result,coach=s.table.find(g=>g.role==='coach'),fan=s.past[1].find(g=>g.hit&&g.role==='regular'&&g.beer===2)
    const name=names[coach.id]
    const glass=s.coach?beers[s.coach]:esc(s.sample.name)
    const title=r.win?'Another Saturday booked':!r.coach?'The coach won’t be back':!r.victor?'Victor lost his place':'A quiet Saturday ahead'
    const why=r.win?name+' booked the coach for another round of '+glass+'. Thanks to '+names[fan.id]+', Victor’s amber stays on tap.':
      !r.coach?name+' came for '+glass+'. Next time, save a glass for the coach.':
      !r.victor?'Find someone who likes Victor’s amber. Serve it to them on both Saturdays.':
      'You need eight happy guests. Check last week’s orders if the faces get mixed up.'
    const note=s.previous?'<small>Last shift · '+s.previous.hits+' happy · '+(s.previous.win?'Booked again':'No booking')+'</small>':''
    const rows=served(s).filter(g=>g.hit&&g.beer===0)
    const who=Array.from(new Set(rows.map(g=>names[g.id])))
    $('.sr-extra').innerHTML='<h2>'+title+'</h2><div class="sr-final">'+slate(s)+'</div><p>'+why+'</p>'+
      '<div class="sr-book"><small>Asked for the house pour</small><b>'+esc(s.sample.name)+'</b><p>'+(who.join(' · ')||'No orders this time')+'</p></div>'+
      (r.memory?'<div class="sr-memory">'+icon('star')+' Remembered all three regulars</div>':'')+
      note+'<div class="sr-repeat">'+btn('retry','Same crowd','sr-main')+btn('fresh','New crowd','sr-alt')+'</div>'
  }
  function show(){
    resetHands()
    d.dataset.view=menu?'list':s.result?'result':'play'
    heading()
    if(menu)list()
    else if(s.result)finish()
    else{
      $('.sr-extra').replaceChildren()
      if(!stage)stage=innStage(canvas)
      bar()
      draw()
    }
  }
  function serve(action,start){
    if(!playing()||!current())return
    const before=snapshot(),pair=action==='swap'?rescue(s):null
    if(!actRush(s,action))return
    save()
    const target=pair?-1:Number(action[0]),beer=Number(action[1])
    last=target
    resetHands()
    moving=true
    for(const b of d.querySelectorAll('.sr-board button,.sr-foot button,[data-rush=cellar]'))b.disabled=true
    const began=performance.now(),duration=reduced.matches?45:pair?540:start?245:345
    play('bar-slide')
    function travel(now){
      if(!d.open||!moving)return
      const f=clamp((now-began)/duration,0,1)
      if(f>=1){
        play(pair||s.table[target].hit?'clink':'close')
        show()
        return
      }
      if(pair)stage.update({...before,swap:{...pair,t:f*f*(3-2*f)}})
      else stage.update({...before,slide:{target,beer,t:1-(1-f)**2,fromX:start?.x??centred(beer),fromY:start?.y??.77}})
      frame=requestAnimationFrame(travel)
    }
    frame=requestAnimationFrame(travel)
  }
  function pick(beer){
    if(!playing()||fullTable(s)||!s.stock[beer]||!current())return
    if(focus!==-1)return serve(''+focus+beer)
    notice=''
    s.selected=s.selected===beer?-1:beer
    save()
    play('tap')
    prompts()
    draw()
  }
  function seat(i){
    if(!playing()||s.table[i]?.beer!==null||!current())return
    if(s.selected!==-1)return serve(''+i+s.selected)
    notice=''
    focus=focus===i?-1:i
    play('tap')
    prompts()
    draw()
  }
  // Either tap a pair or carry a glass up the counter. Releasing below
  // the coasters, outside the table, or on a filled seat costs nothing.
  function point(e){
    const r=canvas.getBoundingClientRect()
    const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
    const i=x>=0&&x<=1?Math.min(2,Math.floor(3*x)):-1
    const top=$('.sr-guests').getBoundingClientRect().top
    const target=i>=0&&y<=.47&&e.clientY>=top&&s.table[i].beer===null?i:-1
    return {x,y,i,target}
  }
  function grab(e){
    if(!playing()||fullTable(s)||!e.isPrimary||e.button!==0)return
    const label=e.target.closest('.sr-drink')
    if(e.target!==canvas&&(!label||label.disabled))return
    const p=point(e)
    if(p.i===-1)return
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,beer:p.y>.5&&s.stock[p.i]?p.i:-1,seat:p.target}
    // Let a finger keep the glass when it crosses the edge of the canvas.
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function carry(e){
    if(!pointer||pointer.id!==e.pointerId||pointer.beer<0||!playing())return
    if(!pointer.drag&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)<7)return
    const {x,y,target}=point(e)
    pointer.drag={beer:pointer.beer,x,y,target}
    for(let i=0;i<3;i++)control('seat'+i).classList.toggle('sr-aim',target===i)
    draw()
  }
  function drop(e){
    if(!pointer||pointer.id!==e.pointerId)return
    const held=pointer
    pointer=null
    for(let i=0;i<3;i++)control('seat'+i).classList.remove('sr-aim')
    if(e.type==='pointerup'&&playing()){
      const p=point(e)
      if(held.beer>=0&&p.target>=0){
        serve(''+p.target+held.beer,{x:p.x,y:p.y})
        return
      }
      if(Math.hypot(e.clientX-held.x,e.clientY-held.y)<12){
        if(held.beer>=0)return pick(held.beer)
        if(held.seat>=0)return seat(held.seat)
      }else if(held.drag){
        notice='Back on the bar. Slide to an empty coaster or tap a glass, then a guest.'
        prompts()
      }
    }
    draw()
  }
  function change(key){
    if(key==='quit')return leave()
    if(key==='audio'){toggleSound();control('audio').innerHTML=audio();return}
    if(moving||!current())return
    if(menu){
      if(key==='back')menu=null
      else if(key.startsWith('sample')){
        const sample=menu[Number(key.slice(6))]
        if(!sample)return
        s.sample=sample
        s.selected=-1
        menu=null
        save()
        play('uncork')
      }else return
      show()
      return
    }
    if(key.startsWith('beer'))return pick(Number(key.at(-1)))
    if(key.startsWith('seat'))return seat(Number(key.at(-1)))
    if(key==='swap')return serve('swap')
    if(key==='cellar'&&!s.actions.length){
      menu=sampleList()
      play('open')
      show()
      return
    }
    if(s.result&&(key==='fresh'||key==='retry')){
      const prev=s
      s=newRush(key==='fresh'?s.seed+1+Math.floor(Math.random()*2147483648):s.seed,s.sample)
      if(key==='retry')s.previous=prev.result
      play('open')
    }else if(key==='next'||key==='peek'){
      if(!actRush(s,key))return
      play(s.result?s.result.win?'release':'close':key==='peek'?'tap':'inn-bell')
    }else return
    last=-1
    save()
    show()
  }
  // Touch browsers can either emit a second click on the original label
  // after capture, or omit the click on a quick tap following a drag.
  // Handle a pour and its next action once, on release. Leave keyboard
  // and assistive activation on the native click path.
  let pressed
  d.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return
    const b=e.target.closest('.sr-drink,.sr-foot button,.sr-person')
    pressed=b&&!b.disabled?{b,id:e.pointerId,x:e.clientX,y:e.clientY}:null
  })
  d.addEventListener('pointerup',e=>{
    if(pressed?.id!==e.pointerId||pressed.b.matches('.sr-drink'))return
    const {b,x,y}=pressed
    if(!b.disabled&&b.contains(e.target)&&Math.hypot(e.clientX-x,e.clientY-y)<12)change(b.dataset.rush)
  })
  d.addEventListener('pointercancel',()=>{pressed=null})
  d.addEventListener('click',e=>{
    const b=e.target.closest('[data-rush]')
    if(e.detail&&pressed)return
    if(b&&!b.disabled)change(b.dataset.rush)
  })
  d.addEventListener('cancel',e=>{e.preventDefault();if(menu&&!stale)change('back');else leave()})
  window.addEventListener('storage',e=>{if(d.open&&(e.key===rushKey||e.key===null))current()})
  document.addEventListener('visibilitychange',()=>{
    if(d.open&&document.hidden&&(pointer||moving))show()
  })
  return {open,leave,get active(){return d.open}}
}
