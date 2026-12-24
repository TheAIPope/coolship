import {lostKey} from './lost-blend.js'
import {currentBottle} from './lost-room.js'
import {rosaKey,readRosa,fromMystery,newRosa,playRosa,sameLot,drinks,destinations,
  count,firstPour,preview,party,hasOrder,tableName,away,awayId,awayYear,goal,houses,invitation} from './rosa.js'
import {rosaStage} from './rosa-stage.js'
import './rosa-room.css'

const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
const current=()=>fromMystery(read(lostKey),currentBottle())
const ids=['jeanne','elise','jan']
const captions={house:'House',young:'Young',return:'Kriek'}
const button=(id,text,cls='',disabled=false,aria='')=>
  '<button type="button" data-rosa="'+id+'" class="'+cls+'"'+(disabled?' disabled':'')+(aria?' aria-label="'+aria+'"':'')+'>'+text+'</button>'
const choice=(a,t,s,cl='',off=false)=>button(a,t+'<span>'+s+'</span>',cl,off)
const gold=(a,text)=>button(a,text,'rs-gold')
const row=html=>'<div class="rs-row">'+html+'</div>'
const text=(t,s)=>'<div class="rs-text" aria-live="polite"><h2>'+t+'</h2><p>'+s+'</p></div>'
const guests=n=>n+' guest'+(n===1?'':'s')
const short=l=>l.name+' · № '+l.number
const lotText=l=>l.name+' · '+l.parts+' × № '+l.number+(l.parts<4?' + '+(4-l.parts)+' × № '+l.partner:'')
const final=g=>g.turn===2
const out=g=>destinations[awayId(g)]
const lesson=g=>g.lesson==='seat'?'Claire joined the tables.':'Claire saved a young batch.'
function targetInfo(g){
  return ids.map((_,i)=>{
    const served=g.orders.find(o=>o.id===i)
    return {name:tableName(g,i),served:!!served,people:i===2?1:served?.people??party(g,i),kind:served?.kind||null,
      available:!!preview(g,i)}
  })
}
function ledger(g){
  return '<div class="rs-ledger"><b class="'+(g.seats>=goal?'rs-met':'')+'">Guests '+g.seats+'/'+goal+
    '</b><b class="'+(g.shared>=houses?'rs-met':'')+'">Jan’s jugs '+g.shared+'/'+houses+'</b>'+
    button('undo','Undo','rs-undo',false,'Undo the last decision')+'</div>'
}
function caskOptions(g){
  return '<div class="rs-drinks" role="group" aria-label="Choose beer for the pitcher">'+drinks.map(k=>{
    const v=count(g,k)
    if(k==='return'&&!v)return ''
    return '<button type="button" data-rosa="'+k+'" aria-pressed="'+(g.kind===k)+'"'+(!v?' disabled':'')+'>'+
      '<i></i>'+captions[k]+' <b>'+v+'</b></button>'
  }).join('')+'</div>'
}
function tables(g){
  const buttons=ids.map((a,i)=>{
    if(hasOrder(g,i)||i===2&&firstPour(g))return ''
    const order=preview(g,i)
    const caption=i===2?order?'1 house jug':g.stock?'Needs house':'No house left':guests(order.people)
    return choice(a,i===2?'Help Jan':tableName(g,i),caption,order&&(order.match||i===2&&g.shared<houses)?'rs-gold':'',!order)
  }).join('')
  return row(buttons)
}
function service(g){
  if(firstPour(g)){
    const lead=g.lot.guests===3?'Both brought friends.':g.lot.guests===0?'Two chairs sit empty.':
      (g.lot.guests===1?'Jeanne':'Élise')+' brought a friend.'
    return text('Three Sundays to stay open',lead+' Pour for Jeanne and one more joins her. Drag the jug or tap a name.')+tables(g)
  }
  const served=g.orders[0],gone=away(g,awayId(g))
  const owes=houses-g.shared,shortfall=goal-g.seats
  let title=served?'Last pour today':'Two pours today',hint
  if(!g.turn){
    if(g.kind==='young')hint=served.id===0?'Élise loves Young. Favourites bring a guest now and a booking next winter.':
      'Young saves a House jug for Jan. Switch back to House to draw Jeanne’s friends.'
    else hint='Jan’s café needs two House jugs in three winters. '+(served.id===0?'Try Young for Élise or trade with Jan.':'He’ll send cherry beer in return.')
  }else if(!served){
    const absence=gone?out(g)+' is away. A traveller takes one seat. ':''
    const fromJan=g.reserve?gone?destinations[1-awayId(g)]+' loves Jan’s cherry beer, kriek.':'Both regulars love Jan’s cherry beer, kriek.':
      gone?(awayId(g)?'Jeanne loves House.':'Élise likes Young.'):'Jeanne loves House. Élise likes Young.'
    title=final(g)?'Claire takes the keys':g.reserve?'A jug from Jan':'Sunday regulars'
    hint=absence+fromJan
    if(!gone&&final(g)&&g.lesson==='next')hint='Claire’s batch adds a house pour. '+fromJan
    if(!gone&&1989+g.turn===g.invite?.year)hint=lesson(g)+' '+fromJan
  }else if(final(g)){
    if(owes>0&&!hasOrder(g,2)&&g.stock&&owes===1&&shortfall<=0)hint='Rosa’s bills are paid. One more house pitcher keeps Jan pouring too.'
    else if(owes>0&&shortfall>0)hint='Both cafés still need help. Undo a pour to try another plan.'
    else if(owes>0)hint='Jan is short of house beer. You can undo a pour or finish the evening.'
    else if(shortfall>0)hint='Jan’s café is safe. Rosa still needs '+guests(shortfall)+' to pay the bill.'
    else hint='Both cafés are safe. Who gets the last round?'
  }else{
    const other=served.id===0?1:0
    hint=served.id===2?'Jan will send kriek next Sunday. A favourite brings an extra guest.':
      (away(g,other)?'The traveller drinks alone. ':destinations[other]+' likes '+(other?'Young. ':'House. '))+
      (g.stock?'Send Jan a House jug to get kriek next year.':g.lesson==='next'?'Claire has House next year.':'Undo to save a House jug for Jan.')
  }
  return text(title,hint)+caskOptions(g)+tables(g)
}
function closing(g){
  const sent=hasOrder(g,2)
  if(!g.turn){
    const trip=out(g)+' will be away in '+awayYear(g)+'.'
    const {mask,year}=invitation(g)
    const invite=mask===3?'+2 guests in ’90':destinations[mask-1]+' +1 in ’'+(year-1900)
    const promise=sent?'Jan sends kriek. ':''
    return text('Teach Claire a trick',promise+trip+' Should Rosa’s niece invite friends or save beer?')+
      row(choice('seat','Join tables',invite)+choice('next','Age a batch','+1 House in ’91'))
  }
  const last=g.stock+Number(g.lesson==='next')
  const promise=sent?'Jan sends his kriek. ':''
  const trouble=g.shared===0?'Jan needed a pitcher this winter. Undo a pour to help him.':
    g.shared===1&&!last?'No house beer left for Jan. Undo a pour to leave him one.':
    (awayYear(g)===1991?out(g)+' will be away. ':'')+promise+last+' house pour'+(last===1?'':'s')+' left.'
  return text('Claire’s first shift awaits',trouble)+row(gold('next','Open for 1991'))
}
function ending(g){
  const enough=g.seats>=goal,helped=g.shared>=houses
  const hero=g.won?(g.seats===12?'Every chair taken':'Both cafés stay open'):
    enough?'Rosa makes it alone':helped?'Jan keeps pouring':'The last Sunday'
  const legacy=g.won?'Claire puts '+short(g.lot)+' on the board. Jan brings kriek. Both doors open for another winter.':
    !helped?'Jan needed two house pitchers. Try an earlier trade and use his kriek to fill the tables.':
      'Rosa needed '+guests(goal-g.seats)+' more. A favourite brings another seat and a booking next winter.'
  const trip=playRosa(g,'new')
  const lead=g.won?'Drive with Claire':!helped&&enough?'Help Jan':helped?'Help Rosa':'Bring them back'
  return text(hero,legacy)+row(gold('valley',lead+' · The Valley'))+row(choice('new','New trip',out(trip)+' away in ’'+(awayYear(trip)-1900))+
    choice('again','Same Sundays','Try another plan'))
}
export function rosaRoom({stopWalk,play,moving,sound,toggleSound,svg}){
  const d=document.createElement('dialog')
  d.id='rosas'
  d.setAttribute('aria-label','Sunday at Rosa’s')
  document.body.append(d)
  const $=s=>d.querySelector(s)
  const reduced=matchMedia('(prefers-reduced-motion:reduce)')
  let g,raw,stale,dirty,confirm,pending,stage,observer,back
  function draw(){
    if(!d.open||!stage)return
    const l=g.lot
    stage.draw({number:l.number,name:l.name,stock:g.stock,max:3,kind:g.kind,
      year:1989+g.turn,active:!stale&&!confirm&&g.phase==='serve',targets:targetInfo(g)})
  }
  function paint(){
    const was=document.activeElement?.dataset?.rosa
    const src=current(),changed=!sameLot(src,g.lot)
    const prompt=stale||confirm
    d.dataset.phase=stale?'stale':g.phase
    d.dataset.turn=g.turn
    d.dataset.kind=g.kind
    const label=dirty?'Not saved · this tab':'Winter '+(1989+g.turn)+' · '+g.lot.name
    $('header').innerHTML='<div><small>'+label+'</small><h1>Sunday at Rosa’s</h1></div>'+
      button('audio',svg(sound()?'sound':'mute'),'rs-round',false,'Toggle sound')+
      button('exit',svg('close'),'rs-round',false,'Back to The Lost Blend')
    $('.rs-sign').innerHTML=changed&&!prompt?button('fresh','New booking · '+short(src),'rs-new'):
      '<span>'+(firstPour(g)?'№ '+g.lot.number+' · '+g.lot.note:lotText(g.lot))+'</span>'
    $('.rs-panel').innerHTML=stale?text('The tables have changed','Another tab has a newer Sunday. Continue there or catch up here.')+row(gold('reload','Catch up')):
      confirm?text('Change bookings?','Start again with '+short(src)+'? This replaces only your café run.')+row(button('cancel','Keep playing')+gold('switch','Start over')):
      (firstPour(g)?'':ledger(g))+(g.phase==='serve'?service(g):g.phase==='close'?closing(g):ending(g))
    $('.rs-view canvas').inert=!!prompt
    draw()
    if(was)$('[data-rosa="'+was+'"]')?.focus({preventScroll:true})
  }
  function check(){
    if(!d.open||stale)return false
    if(read(rosaKey)===raw)return true
    stale=true
    paint()
    return false
  }
  function save(){
    if(!check())return
    try{
      const json=JSON.stringify(g)
      if(json!==raw)localStorage.setItem(rosaKey,json)
      raw=json
      dirty=false
    }catch{dirty=true}
    paint()
  }
  function load(){
    raw=read(rosaKey)
    stale=dirty=confirm=false
    g=readRosa(raw)||newRosa(current())
    save()
  }
  function action(a){
    if(!d.open)return
    if(a==='exit')return leave()
    if(a==='reload')return load()
    if(a==='valley'&&g.phase==='result'&&check()){location.hash='#valley';return}
    if(!check())return
    if(a==='audio'){toggleSound();paint();return}
    if(a==='fresh'||a==='cancel'){confirm=a==='fresh';return paint()}
    if(confirm&&a==='switch'){g=newRosa(current());confirm=false;return save()}
    if(confirm)return
    const i=ids.indexOf(a)
    const next=playRosa(g,i<0?a:g.kind+':'+i)
    if(g===next)return
    g=next
    play(i===2?'cafe-trade':i>=0?'cafe-chair':a==='seat'?'inn-bell':a==='next'?'open':drinks.includes(a)?'measure':'tap')
    if(g.phase==='result')play(g.won?'release':'close')
    save()
  }
  function leave(notify=true){
    if(!d.open)return
    observer?.disconnect()
    pending=null
    d.close()
    stage?.dispose()
    stage=null
    d.replaceChildren()
    document.body.classList.remove('tending-night')
    if(notify)back()
  }
  function open(done){
    if(d.open)return
    stopWalk()
    back=done
    d.innerHTML='<div class="rs-layout"><header></header><div class="rs-view"><canvas aria-hidden="true"></canvas><div class="rs-sign"></div></div><div class="rs-panel"></div></div>'
    document.body.classList.add('tending-night')
    d.showModal()
    stage=rosaStage($('canvas'),{moving:()=>moving()&&!reduced.matches,onServe:i=>action(ids[i])})
    d.dataset.render=stage.real?'three':'still'
    load()
    observer=new ResizeObserver(draw)
    observer.observe($('.rs-view'))
  }
  d.addEventListener('pointerdown',e=>{
    if(e.isPrimary)pending=e.target.closest('[data-rosa]')
  })
  d.addEventListener('pointercancel',()=>{pending=null})
  // Some mobile browsers suppress the next click after dragging a pitcher.
  // Resolve a deliberate tap on release, checking the physical drop point
  // because touch implicitly captures the pointer even outside the button.
  d.addEventListener('pointerup',e=>{
    if(e.pointerType!=='touch'||!e.isPrimary||!pending)return
    const b=pending
    pending=null
    if(!b.disabled&&b.contains(document.elementFromPoint(e.clientX,e.clientY)))action(b.dataset.rosa)
  })
  d.addEventListener('click',e=>{
    const b=e.target.closest('[data-rosa]')
    if(!b||b.disabled||e.detail&&pending!==b)return
    pending=null
    action(b.dataset.rosa)
  })
  d.addEventListener('cancel',e=>{e.preventDefault();leave()})
  window.addEventListener('storage',e=>{if(d.open&&(!e.key||e.key===rosaKey||e.key===lostKey)&&check())paint()})
  window.addEventListener('pageshow',()=>{if(check())paint()})
  return {open,leave,get active(){return d.open}}
}
