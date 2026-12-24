import {handsStage} from './hands-stage.js'
import {newHands,actHands,readHands,saveHands,handsKey,archiveKey,labels as bottle,ideal,matches,trial} from './hands.js'
import {readRush,rushKey,served,names} from './saturday.js'
import './hands.css'

const lot=['Orchard','Loft','Chapel']
const beer=['Pear','Hay','Oak','Archive','Favourite']
const notes=['bright pear','cut hay','toasted oak']
const nose=['Crushed pears and a little lemon.','Dry meadow grass and warm bread.','Old oak, soft spice and a long finish.']
const btn=(id,text,cls='',attrs='')=>'<button type="button" class="'+cls+'" data-hands="'+id+'" '+attrs+'>'+text+'</button>'
const disable=flag=>flag?'disabled':''
const face=id=>'<i class="mh-face" style="--x:'+id%3*50+'%;--y:'+Math.floor(id/3)*100+'%"></i>'
const flight=pair=>pair.map(k=>beer[k]).join(' + ')
const wishes=g=>g.orders.map(flight).join(' or ')
const held=s=>s.guests[2].orders[0][0]
const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
const receipt=s=>s.parts.map((n,i)=>n+' '+beer[i]).join(' · ')

function saturdayGuest(){
  const shift=readRush(read(rushKey))
  if(!shift?.result)return null
  const g=served(shift).find(g=>g.hit&&g.beer===0)
  return g?{id:g.id,label:shift.sample.name}:null
}
function taste(s){
  const parts=s.parts,lead=s.lead,n=s.actions.length
  const last=Number(s.actions.at(-1))
  const all=[0,1,2],missing=all.filter(i=>!parts[i])
  const tooMuch=all.find(i=>parts[i]>3)
  if(!n)return 'Tap '+lot[lead]+' or drag its tap to the jug. The inn gets what’s left.'
  if(n===1)return nose[last]+' Try '+lot[missing[0]]+' alongside it.'
  if(tooMuch!==undefined)return beer[tooMuch]+' hides the other houses. Tap a '+beer[tooMuch]+' measure below to take it out.'
  if(missing.length>6-n)return 'No room for '+lot[missing[0]]+'. Tap a measure below to trade it out.'
  if(missing.length)return 'The '+lot[missing[0]]+' cask brings '+notes[missing[0]]+'. Give it a place in the blend.'
  if(n===6){
    if(!ideal(s))return beer[lead]+' gets lost here. Tap a measure below and replace it with '+beer[lead]+'.'
    const mid=all.find(i=>parts[i]===2),end=all.find(i=>parts[i]===1)
    return beer[lead]+' up front, then '+notes[mid]+' and a hint of '+notes[end]+'.'
  }
  if(parts[lead]<3)return 'I can taste all three. A little more '+beer[lead].toLowerCase()+' will bring it forward.'
  return beer[lead]+' leads. Finish with '+all.filter(i=>i!==lead).map(i=>beer[i]).join(' or ')+'.'
}
function serviceTip(s){
  const g=s.guests[s.table],end=s.guests[2],k=held(s)
  if(s.pair.length===2){
    if(!matches(g.orders,s.pair))return 'That pair misses the order. Undo a glass or serve it anyway.'
    if(s.pair.includes(3))return 'The blend covers a glass. Serving it empties the family archive.'
    if(s.pair.includes(4))return names[g.id]+' remembers Saturday’s bottle. One more pour stays in the cellar.'
    if(s.table<2&&s.left[k]<2&&s.pair.includes(k))return 'This works, but '+names[end.id]+' booked two '+beer[k]+'. Can you spare one?'
    return 'Just what '+names[g.id]+' asked for. Serve the pair.'
  }
  if(s.table===2&&!s.left[k]&&!s.pair.length&&s.archive)return 'Two glasses short. The archive covers only one. Save it for the family.'
  if(s.table===2&&s.left[k]+s.pair.filter(i=>i===k||i===3).length<2)
    return s.archive?'Short a glass? The archive bottle can stand in for one pour.':'The archive is empty. Serve what you can.'
  if(s.table===0&&!s.pair.length)return s.guest?'Serve a pair from the casks. Saturday’s bottle can replace one glass.':'Tap the casks to serve a pair. Save the last bottle for the family archive.'
  if(s.table<2)return names[end.id]+' booked two '+beer[k]+'. Save them if you can.'
  return 'One last pair. Save a bottle for the archive if you can.'
}
export function handsRoom({play,svg,sound,toggleSound,stopWalk,esc}){
  const d=document.createElement('dialog')
  d.id='hands'
  d.setAttribute('aria-label','Many Hands')
  document.body.append(d)
  const $=q=>d.querySelector(q)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const audio=()=>svg(sound()?'sound':'mute')
  let s,raw,back,stage,canvas,observer,orders,offer,stale,issue,notice,frame,motion,drag,confirm,pressed
  function current(){
    if(!stale&&read(handsKey)===raw)return true
    stale=true
    issue='Another tab changed this vintage. Close and reopen to see it.'
    $('.mh-alert').textContent=issue
    return false
  }
  function save(){
    const value=saveHands(s)
    try{
      localStorage.setItem(handsKey,value)
      raw=value
      if(s.result?.win)localStorage.setItem(archiveKey,value)
    }
    catch{issue='No space to save this vintage. Keep this tab open.'}
  }
  function rest(){
    if(frame)cancelAnimationFrame(frame)
    frame=0
    motion=drag=null
  }
  function leave(notify=true){
    if(!d.open)return
    rest()
    observer.disconnect()
    stage?.dispose()
    stage=null
    d.close()
    d.replaceChildren()
    document.body.classList.remove('tending-night')
    const fn=back
    back=pressed=null
    if(notify)fn?.()
  }
  function open(done){
    if(d.open)return
    stopWalk()
    back=done
    raw=read(handsKey)
    const saved=readHands(raw)
    s=saved||newHands()
    offer=s.guest||saturdayGuest()
    stale=orders=confirm=false
    notice=''
    issue=raw&&!saved?'Unreadable vintage. A new pour will start fresh.':''
    if(!raw)save()
    d.innerHTML='<div class="mh-wrap"><div class="mh-head"><div><small></small><h1>Many Hands</h1></div>'+
      btn('audio',audio(),'mh-round','aria-label="Toggle sound"')+btn('quit',svg('close'),'mh-round','aria-label="Game modes"')+
      '</div><div class="mh-goal"></div><div class="mh-board"><div class="mh-casks"></div><div class="mh-table"><canvas aria-label="Tap a cask or drag its tap to the jug"></canvas><div class="mh-trial"></div></div></div>'+
      '<div class="mh-turn"></div><div class="mh-extra"></div><div class="mh-alert" role="alert"></div></div>'
    d.showModal()
    document.body.classList.add('tending-night')
    canvas=$('canvas')
    stage=handsStage(canvas)
    observer=new ResizeObserver(()=>{if(d.open&&!motion)draw()})
    observer.observe(canvas)
    show()
  }
  function draw(pour){
    if(!stage||orders||!d.open)return
    stage.update({phase:s.phase,parts:s.parts,left:s.left,pair:s.pair,archive:s.archive,compare:trial(s)?.parts,selected:drag?.i??-1,drag:drag?.held?drag:undefined,pour})
  }
  function ledger(){
    const group=s.guests.map((g,i)=>{
      const meal=s.served[i]
      return '<div class="mh-order">'+face(g.id)+'<div><b>'+names[g.id]+(meal?meal.hit?' ✓':' ×':'')+'</b>'+
        '<small>'+(meal?'Served '+flight(meal.pair):wishes(g))+'</small></div></div>'
    }).join('')
    const invite=offer&&s.phase==='mix'?btn('invite',(s.guest?'✓ Invited ':'Invite ')+names[offer.id]+' from Saturday'+
      '<small>One spare pour of '+esc(offer.label)+'</small>','mh-invite','aria-pressed="'+!!s.guest+'"'):''
    return '<h2>At the inn</h2><p>What you bottle leaves the casks. Keep two pours for each guest.</p>'+
      '<div class="mh-orders">'+group+'</div>'+invite+
      '<small>One bottle goes into the archive. Open it to cover one missing glass.</small>'+
      btn('back',s.phase==='mix'?'Back to the jug':'Back to service','mh-main')
  }
  function result(){
    const r=s.result,miss=s.served.findIndex(v=>!v.hit),k=held(s)
    const title=r.win?'A bottle to pass down':r.hits<3?'We missed '+names[s.guests[miss].id]+'’s order':!r.ideal?'A different blend':'The last bottle, shared'
    const guests=s.guests.map((g,i)=>'<span class="'+(s.served[i].hit?'mh-good':'mh-bad')+'">'+names[g.id]+(s.served[i].hit?' ✓':' ×')+'</span>').join('')
    const previous=s.previous?'<small class="mh-last">Last time · '+s.previous.parts.join(' / ')+' · '+s.previous.hits+' of 3 · '+(s.previous.archive?'Kept':'Opened')+'</small>':''
    let why
    if(miss>=0)why=names[s.guests[miss].id]+' asked for '+wishes(s.guests[miss])+'. Try a different pair earlier or open the archive.'
    else if(!r.ideal)why='The inn is delighted. For the valley blend, try three measures of '+beer[s.lead]+'.'
    else if(!r.archive)why='All three tables went home happy. Can you keep two '+beer[k]+' for '+names[s.guests[2].id]+' without opening the archive?'
    else why='All three houses signed the label. Choose this bottle in Saturday Rush to pour it at the inn.'
    const story=s.guest&&s.served[0].pair.includes(4)?'<small class="mh-return">'+names[s.guest.id]+' came back for '+esc(s.guest.label)+'.</small>':''
    return '<h2>'+title+'</h2><div class="mh-label"><small>Orchard · Loft · Chapel</small><b>'+bottle[s.parts.indexOf(Math.max(...s.parts))]+'</b>'+
      '<span>'+receipt(s)+'</span></div><div class="mh-score">'+guests+'</div><p>'+why+'</p>'+story+
      '<small class="mh-ribbon">'+(r.ideal?'Blend balanced':'Blend off target')+' · Archive '+(r.archive?'kept':'opened')+'</small>'+previous+
      '<div class="mh-actions">'+btn('retry','Same vintage','mh-main')+btn('fresh','New vintage','mh-alt')+'</div>'
  }
  function bar(){
    const mix=s.phase==='mix',n=mix?s.actions.length:s.pair.length,limit=mix?6:2
    const g=s.guests[s.table],book=s.guests[2]
    const keep=names[book.id]+' booked two '+beer[held(s)]
    const swap=trial(s)
    $('.mh-trial').innerHTML=swap?btn('compare','More '+beer[swap.to].toLowerCase(),'mh-side',
      'aria-label="Try one more '+beer[swap.to]+' in place of one '+beer[swap.from]+'"'):''
    $('.mh-goal').innerHTML=mix?
      '<div><small>Three cellars · One bottle</small><h2>Let '+beer[s.lead].toLowerCase()+' lead the blend</h2></div>':
      face(g.id)+'<div><small>'+names[g.id]+' · Table '+(s.table+1)+' of 3</small><h2>'+wishes(g)+'</h2></div>'
    $('.mh-casks').innerHTML=lot.map((label,i)=>btn('cask'+i,'<b>'+label+'</b><small>'+beer[i]+' · '+(s.left[i]?s.left[i]+' left':'Empty')+'</small>',
      'mh-lot mh-'+i,disable(!s.left[i]||n===limit))).join('')
    const slots=mix?s.actions.map(Number):s.pair
    const tag=(i,index)=>{
      if(i===undefined)return '<span class="mh-slot mh-empty">'+(index+1)+'</span>'
      const attrs='aria-label="Remove a measure of '+beer[i]+'"'
      const cell='mh-slot mh-'+i
      if(!mix)return '<span class="'+cell+'">'+beer[i]+'</span>'
      const key=slots.indexOf(i)===index?'take'+i:'part'+index
      return btn(key,beer[i],cell,attrs)
    }
    const row=Array.from({length:limit},(_,i)=>tag(slots[i],i)).join('')
    const tip=notice||(mix?taste(s):serviceTip(s))
    let line,action,extra=''
    if(mix){
      const valid=n===6&&s.parts.every(Boolean)
      line=n===6?(ideal(s)?'Balanced · ':'')+(s.left[held(s)]>=2?keep:names[book.id]+' needs two '+beer[held(s)]):'Six measures · Include all three casks'
      action=btn('bottle',n<6?'Fill the jug · '+n+'/6':!valid?'Need all three':confirm?'Bottle anyway':'Bottle blend','mh-main',disable(!valid))
    }else{
      const hit=matches(g.orders,s.pair)
      const favourite=s.table===0&&s.guest
      const wild=btn('wild',s.archive?'Use archive':'Archive open','mh-wild',disable(!s.archive||n===2))
      extra='<div class="mh-spares">'+wild+(favourite?btn('favourite','Saturday','mh-wild',disable(n===2||s.pair.includes(4))):'')+'</div>'
      line=favourite?names[g.id]+' remembers '+esc(s.guest.label):s.served.length?names[s.guests[s.table-1].id]+(s.served.at(-1).hit?' enjoyed the pair':' wanted another pair'):'Three tables · Keep the archive'
      action=btn('serve',confirm?'Serve anyway':n===2&&hit?'Serve '+names[g.id]:'Serve pair','mh-main',disable(n<2))
    }
    $('.mh-turn').innerHTML='<small class="mh-booking">'+line+'</small><p role="status">'+esc(tip)+'</p>'+
      '<div class="mh-pours"><div class="mh-slots">'+row+'</div>'+extra+'</div>'+
      '<div class="mh-actions">'+btn('orders',offer&&!s.guest&&mix?'Orders +':'Orders','mh-alt')+
      btn('undo','Undo','mh-alt',disable(!n))+action+'</div>'
  }
  function show(){
    rest()
    const view=orders?'orders':s.phase
    d.dataset.view=view
    $('.mh-head small').textContent='2009 · '+({orders:'Order book',mix:'Blending day',service:'Six months later',end:'Closing time'})[view]
    $('.mh-alert').textContent=issue
    $('.mh-extra').innerHTML=orders?ledger():s.result?result():''
    if(!s.result&&!orders)bar()
    draw()
  }
  function pour(i,from){
    if(reduced.matches)return
    // Inputs are live as soon as the measure is recorded. A second tap
    // completes this animation and starts the next without losing a pour.
    const start=performance.now(),ms=from?320:470
    const step=now=>{
      const t=Math.min(1,Math.max(0,(now-start)/ms))
      if(t>=1){rest();draw();return}
      draw({i,t,x:from?.x,y:from?.y})
      frame=requestAnimationFrame(step)
    }
    motion=true
    step(start)
  }
  function change(key,from){
    if(key==='quit')return leave()
    if(key==='audio'){toggleSound();$('[data-hands=audio]').innerHTML=audio();return}
    if(!current())return
    notice=''
    if(key!=='serve'&&key!=='bottle')confirm=false
    if(key==='orders'||key==='back'){
      orders=key==='orders'
      play('open')
    }else if(orders){
      if(key!=='invite'||!offer||s.phase!=='mix')return
      const next=newHands(s.seed,s.guest?null:offer)
      for(const action of s.actions)actHands(next,action)
      next.previous=s.previous
      s=next
      save()
      play(s.guest?'inn-bell':'close')
    }else if(s.result){
      if(key!=='retry'&&key!=='fresh')return
      const old=s
      s=newHands(key==='retry'?old.seed:old.seed+1+Math.floor(Math.random()*2147483648),old.guest)
      if(key==='retry')s.previous={...old.result,parts:old.parts}
      save()
      play('open')
    }else{
      if(key.startsWith('cask'))key=key.slice(-1)
      if(key.startsWith('take'))key='part'+s.actions.indexOf(key.slice(-1))
      if(!confirm&&(key==='serve'&&!matches(s.guests[s.table].orders,s.pair)||key==='bottle'&&!ideal(s))){
        confirm=true
        notice=key==='serve'?'This misses the order. Tap Undo to change it or serve anyway.':'The blend misses its mark. Tap a measure to replace it or bottle anyway.'
        play('close')
        show()
        return
      }
      confirm=false
      if(!actHands(s,key))return
      save()
      if(key==='compare'){
        const middle=s.parts.indexOf(2)
        notice=['More pear softens the edges.','More hay brings a dry, grassy finish.','More oak leaves a longer, spicier finish.'][middle]+
          ' '+(s.left[middle]===0?'That cask is empty.':s.left[middle]+' '+beer[middle]+' left for the inn.')
        play('clink')
      }else if(key==='bottle')play('inn-bell')
      else if(key==='serve')play(s.result?s.result.win?'release':'advance':s.served.at(-1).hit?'clink':'close')
      else if(key==='wild')play('uncork')
      else if(key==='favourite')play('discovery')
      else if(key.length===1)play(s.phase==='mix'?'measure':'trickle')
      else play('tap')
    }
    show()
    if(key.length===1&&s.phase==='mix')pour(Number(key),from)
  }
  function point(e){
    const rect=canvas.getBoundingClientRect()
    return {x:(e.clientX-rect.left)/rect.width,y:(e.clientY-rect.top)/rect.height}
  }
  function grab(e){
    if(e.button||!e.isPrimary)return
    pressed=null
    if(!d.open||orders||s.result||stale)return
    const b=e.target.closest('[data-hands]')
    const id=b?.dataset.hands
    if(b&&!b.disabled)pressed={b,id:e.pointerId,x:e.clientX,y:e.clientY}
    if(e.target!==canvas&&!id?.startsWith('cask'))return
    const {x,y}=point(e)
    const i=b?Number(id.at(-1)):Math.min(2,Math.max(0,Math.floor(x*3)))
    if(y>.55){
      if(s.phase==='service'&&Math.abs(x-.325)<.09&&y<.94){
        if(s.archive&&s.pair.length<2)pressed={b:canvas,id:e.pointerId,x:e.clientX,y:e.clientY,key:'wild'}
        else if(!s.archive){notice='The family bottle is open. One archive pour per vintage.';bar()}
      }else if(s.phase==='mix'&&Math.abs(x-.5)<.18){
        pressed={b:canvas,id:e.pointerId,x:e.clientX,y:e.clientY,key:'taste'}
      }
      return
    }
    if(!s.left[i]||s.phase==='mix'&&s.actions.length===6||s.pair.length===2)return
    rest()
    drag={i,pointer:e.pointerId,x,y,initialX:e.clientX,initialY:e.clientY}
    d.setPointerCapture(e.pointerId)
    draw()
  }
  function carry(e){
    if(!drag||drag.pointer!==e.pointerId)return
    if(!drag.held&&Math.hypot(e.clientX-drag.initialX,e.clientY-drag.initialY)<8)return
    Object.assign(drag,point(e),{held:true})
    draw()
  }
  function drop(e){
    if(drag?.pointer===e.pointerId){
      const held=drag
      drag=null
      const hit=point(e)
      const tap=!held.held&&Math.hypot(e.clientX-held.initialX,e.clientY-held.initialY)<12
      const inJug=hit.y>.54&&hit.y<=1.03&&Math.abs(hit.x-.5)<.26
      if(e.type==='pointerup'&&(tap||inJug))change(String(held.i),tap?undefined:hit)
      else draw()
      return
    }
    if(e.type!=='pointerup'||pressed?.id!==e.pointerId)return
    const {b,x,y,key}=pressed
    if(b.disabled||!b.contains(e.target)||Math.hypot(e.clientX-x,e.clientY-y)>=12)return
    if(key==='taste'){
      notice=s.actions.length?taste(s):'An empty trial jug. Draw six measures before you bottle.'
      play('clink')
      bar()
    }else change(key||b.dataset.hands)
  }
  d.addEventListener('pointerdown',grab)
  d.addEventListener('pointermove',carry)
  for(const type of ['pointercancel','lostpointercapture','pointerup'])d.addEventListener(type,drop)
  d.addEventListener('click',e=>{
    const b=e.target.closest('[data-hands]')
    if(b&&!b.disabled&&(!e.detail||!pressed))change(b.dataset.hands)
  })
  d.addEventListener('cancel',e=>{e.preventDefault();if(orders&&!stale)change('back');else leave()})
  window.addEventListener('storage',e=>{if(d.open&&(e.key===handsKey||e.key===null))current()})
  document.addEventListener('visibilitychange',()=>{
    if(d.open&&document.hidden){rest();draw()}
  })
  return {open,leave,get active(){return d.open}}
}
