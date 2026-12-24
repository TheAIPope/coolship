import {lostKey,readLost,startLost,playLost,recipe,souvenir,taste,morningSeed,match,taggedNumber} from './lost-blend.js'
import {nextDawn} from './night-watch.js'
import {shiftKey,readShift,fromVan} from './bottling.js'
import {readRun,runKey} from './bottle-run.js'
import {readQuiet,quietKey,keepsake} from './quiet-years.js'
import {readBar,barKey} from './bar-game.js'
import {lostCellar} from './lost-cellar.js'
import {lostTable} from './lost-table.js'
import './lost-room.css'

const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
export function currentBottle(){
  const b=readShift(read(shiftKey))
  return souvenir(b,fromVan(readRun(read(runKey)),readQuiet(read(quietKey))?.bottle.id||keepsake(readBar(read(barKey))).id).label)
}
const button=(id,text,cls='',aria='',disabled=false)=>'<button type="button" data-lost="'+id+'" class="'+cls+'"'+(aria?' aria-label="'+aria+'"':'')+(disabled?' disabled':'')+'>'+text+'</button>'
const gold=(id,text,disabled)=>button(id,text,'lb-gold','',disabled)
const row=html=>'<div class="lb-row">'+html+'</div>'
const line=(title,copy)=>'<h2>'+title+'</h2><p>'+copy+'</p>'
const status=(c)=>c.full?'low thud':'hollow ring'
const name=c=>'№ '+c.number
const note=c=>c.note+' · '+(c.age===1?'young & bright':'aged & round')
const mixName=(r,s,a)=>s.map((n,i)=>[a,4-a][i]+' × '+name(r.casks[n])).filter(x=>x[0]!=='0').join('  +  ')
const label=(b,r)=>b===r.target?'Like the bottle':b<r.target?'Rounder than the bottle':'Brighter than the bottle'
const weight=r=>['','one part young, three old','equal parts young and old','three parts young, one old'][r.parts]
const guest=r=>r.friend>r.target?'brighter':'rounder'

function clue(g,r){
  const c=r.casks[r.lost]
  const extra=g.choice==='give'?' Jeanne rules out '+name(r.casks[r.alt])+'.':''
  return 'Find the '+c.mark+' mark with a '+status(c)+'.'+extra
}
function ruledOut(g,r){
  if(g.samples.length!==1||match(g,g.index))return false
  const i=g.index,c=r.casks[i],target=r.casks[r.lost]
  if(!match(g,r.base))return i!==r.base
  return !!((g.marks&1<<i)&&target.mark!==c.mark||(g.knocks&1<<i)&&target.full!==c.full||
    g.choice==='give'&&i===r.alt)
}
function searchText(g,r){
  const base=r.casks[r.base]
  const held=g.samples.length
  if(!held){
    if(g.anchor&&!g.last)return line('Jeanne asked for '+name(base),'It’s the same '+g.anchor.note.toLowerCase()+' you saved. Taste it again and find today’s partner.')
    const intro=g.last?'Last glass · '+mixName(r,g.last.samples,g.last.a)+'.':'Jeanne brought a friend. Can you recreate '+g.name+'?'
    const goal=['Two tastes before supper','Can you win over Élise?','Bring Jeanne back','Two tables for Sunday'][g.guests]
    return line(goal,intro+' Rosa’s recipe starts with '+name(base)+'.')
  }
  if(held===1){
    const known=r.casks[g.samples[0]]
    const title=match(g,g.index)?name(known)+' · '+known.note:ruledOut(g,r)?'One taste left · no match':'One taste left'
    return line(title,match(g,r.base)?clue(g,r):
      'Rosa’s first cask is '+name(base)+'. You have one taste left.')
  }
  const [x,y]=g.samples.map(n=>r.casks[n])
  const canSwap=g.medal&&!g.bonus
  const both=match(g,r.base)&&match(g,r.lost)
  const hint=both?'You found Rosa’s pair. Try the blend.':!match(g,r.base)?'Rosa needed '+name(base)+'.':'Rosa wrote “'+r.casks[r.lost].mark+' · '+status(r.casks[r.lost])+'”.'
  return line(x.note+' & '+y.note,hint+(canSwap?' Golden hop · one swap.':both?'':' Try your luck at the table.'))
}
function searchControls(g,r,svg){
  const c=r.casks[g.index]
  const nav=button('prev',svg('back'),'','Previous cask')+r.casks.map((x,i)=>button('go'+i,x.number,
    (g.index===i?'lb-current ':'')+(match(g,i)?'lb-sampled':''),'Approach cask '+x.number+(match(g,i)?', sampled':''))).join('')+button('next',svg('arrow'),'','Next cask')
  const drawn=match(g,g.index),full=g.samples.length===2
  const extra=full&&g.medal&&!g.bonus&&!drawn
  const replace=extra&&g.samples.find(i=>!match(playLost(g,'swap'),i))
  const next=full?gold('bench','Blend'):drawn?gold('move','Next cask'):
    ruledOut(g,r)?button('sample','Taste '+c.number)+gold('move','Next cask'):gold('sample','Taste '+c.number)
  return '<div class="lb-nav">'+nav+'</div><div aria-live="polite" class="lb-text">'+searchText(g,r)+'</div>'+
    row(button('read','Read chalk')+button('knock','Knock')+(extra?button('swap','Swap '+r.casks[replace].number+' → '+c.number):'')+next)
}
function benchText(g,r,m){
  if(g.phase==='result'){
    const response=m.remembered?'“That’s the one.” Jeanne orders a round for her father’s old table.':
      m.friend?'“I’d walk all the way back for that.” Élise brings two neighbours next Sunday.':
      !m.truePair?'The flavour’s off. Rosa turns the scrap over and finds the second number.':
      m.bright>r.target?'Jeanne misses the softer finish of the old beer.':'Jeanne misses the bite of the young beer.'
    const both=g.guests===3&&(m.remembered||m.friend)
    const tale=both?'Two house pours. Jeanne and Élise bring their neighbours to Rosa’s on Sunday.':response
    return line(both?'Both tables are booked':m.remembered?'Jeanne remembers':m.friend?'Élise comes back':'A different glass',tale+
      ' <b>Original · '+mixName(r,[r.base,r.lost],r.casks[r.base].age===1?r.parts:4-r.parts)+'</b>')
  }
  const full=g.pours.length===4
  const same=g.samples.every(n=>r.casks[n].age===r.casks[g.samples[0]].age)
  if(same){
    const age=r.casks[g.samples[0]].age===1?'young':'aged'
    const another=g.medal&&!g.bonus?'Use your golden hop for a swap in the cellar.':'Try your own version for the guests.'
    return line(full?'Share your version?':'Pour four parts','Both tastes are '+age+'. Rosa used one of each. '+another)
  }
  let hint=g.choice==='give'?'Jeanne recalls '+weight(r)+'.':'Pour '+weight(r)+' to match your bottle.'
  if(full){
    if(g.choice==='keep')hint=(m.truePair?label(m.bright,r):'A different aroma')+'. Tap a cask to shift one part.'
    else hint='Jeanne recalls '+weight(r)+'. Tap to adjust.'
  }
  return line(full?'Ready to share?':'Pour four parts',hint+' Élise likes it '+guest(r)+'.')
}
function tablePanel(g,r,m){
  const finished=g.phase==='result'
  const pours=g.samples.map((n,i)=>{
    const c=r.casks[n],count=i?m.b:m.a
    return button(i?'b':'a','<b>+ '+name(c)+'</b><span>'+note(c)+'</span>','lb-pour','Add one part of '+name(c)+', '+note(c),count===4)
  }).join('')
  const replay=row(button('history',g.choice==='give'?'Try reserve':'Try a gift', '',g.choice==='give'?'Try keeping the bottle':'Try giving Jeanne the bottle')+
    button('vintage','New vintage')+gold('again',g.guests===1?'For Élise':g.guests===2?'For Jeanne':'Try again'))
  return '<div class="lb-text" aria-live="polite">'+benchText(g,r,m)+'</div>'+
    (finished?replay:row(pours)+row(button('search','Cellar')+button('empty','Empty','','Empty the trial glass',!g.pours.length)+gold('serve','Serve',g.pours.length!==4)))
}
function overlay(g,r,m){
  if(g.phase==='search'){
    const i=g.index,c=r.casks[i],flag=1<<i
    const mark=g.marks&flag?c.mark:'Chalk?',tone=g.knocks&flag?status(c):'Sound?'
    const line=match(g,i)?(c.age===1?'1 year · bright':'3 years · round')+' · '+status(c):mark+' · '+tone
    return '<div class="lb-note">'+name(c)+' · '+line+'</div>'
  }
  const steps=Array.from({length:4},(_,i)=>{
    const n=g.samples[g.pours[i]],c=r.casks[n]
    return '<i class="'+(!c?'':c.age===1?'lb-light':'lb-dark')+'">'+(c?c.number:'·')+'</i>'
  })
  return '<div class="lb-measures" role="img" aria-label="'+g.pours.length+' of 4 parts poured">'+steps.join('')+'</div>'
}

export function lostRoom({stopWalk,play,moving,sound,toggleSound,svg}){
  const d=document.createElement('dialog')
  d.id='lost-blend'
  d.setAttribute('aria-label','The Lost Blend')
  document.body.append(d)
  const $=s=>d.querySelector(s)
  const media=matchMedia('(prefers-reduced-motion:reduce)')
  const motion=()=>moving()&&!media.matches
  let g,raw,stale,dirty,back,stage,kind,observer,pending,confirm,dawnTimer
  function check(){
    if(!d.open||stale)return false
    if(read(lostKey)===raw)return true
    stale=true
    paint()
    return false
  }
  function save(){
    if(!check())return
    try{
      const value=JSON.stringify(g)
      if(value!==raw)localStorage.setItem(lostKey,value)
      raw=value
      dirty=false
    }catch{dirty=true}
    paint()
  }
  function load(){
    stale=dirty=confirm=false
    raw=read(lostKey)
    g=readLost(raw)||startLost(currentBottle())
    save()
  }
  function draw(){
    if(!d.open||!stage)return
    const r=recipe(g)
    if(kind==='search')stage.draw({index:g.index,casks:r.casks,marks:g.marks})
    else{
      const m=taste(g,r)
      stage.draw({name:g.name,choice:g.choice,medal:g.medal,casks:g.samples.map(n=>r.casks[n]),
        amounts:[m.a,m.b].slice(0,g.samples.length),target:r.target,served:g.phase==='result'})
    }
  }
  function paint(){
    const was=document.activeElement?.dataset?.lost
    const r=recipe(g),m=taste(g,r),search=g.phase==='search'
    d.dataset.phase=stale?'stale':g.phase
    const src=currentBottle()
    const fresh=g.name!==src.name||g.origin!==src.choice||g.medal!==src.medal
    const today=morningSeed(Date.now())
    const later=g.phase==='result'&&today>g.day
    const optional=fresh?button('fresh','New bottle · '+src.name):later?button('today',g.pin&&today>g.pin.day?'Follow № '+taggedNumber(g):'Today’s casks'):''
    const eyebrow=dirty?'Not saved · this tab':'Winter 1989 · '+g.name
    $('header').innerHTML='<div><small>'+eyebrow+'</small><h1>The Lost Blend</h1></div>'+
      button('audio',svg(sound()?'sound':'mute'),'lb-round','Toggle sound')+button('exit',svg('close'),'lb-round','Back to Bottling Night')
    const title=search?'Drag the light · Tap the wood':g.choice==='keep'?'Rosa’s reserve · '+g.name:'Jeanne’s memory · '+g.name
    const guests='<div class="lb-guests">'+['Jeanne','Élise'].map((n,i)=>'<span class="'+(g.guests&(1<<i)?'lb-booked':'')+'">'+n+(g.guests&(1<<i)?' ✓':'')+'</span>').join('')+'</div>'
    const result=g.phase==='result'
    clearTimeout(dawnTimer)
    if(result&&!stale&&!later)dawnTimer=setTimeout(wake,Math.max(50,nextDawn(Date.now())-Date.now()+20))
    $('.lb-help').innerHTML=optional&&!stale?optional:result?guests:title
    if(result&&!optional&&g.pin)$('.lb-help').innerHTML+='<div class="lb-dawn">New clue for № '+taggedNumber(g)+' after 5 am</div>'
    $('.lb-hud').innerHTML=overlay(g,r,m)+(result&&!stale&&!confirm?button('rosa','Rosa’s café','lb-gold','Play Sunday at Rosa’s café'):'')
    $('.lb-panel').innerHTML=stale?line('The cellar moved on','Pick up where the other tab left off.')+row(gold('reload','Catch up')):
      confirm?line('Change bottles?', 'Leave this attempt and start with '+src.name+' from Bottling Night?')+row(button('cancel','Keep playing')+gold('switch','Start over')):
      search?searchControls(g,r,svg):tablePanel(g,r,m)
    $('.lb-stage').inert=!!(confirm||stale)
    const next=search?'search':'table'
    if(kind!==next){
      stage?.dispose()
      kind=next
      const canvas=document.createElement('canvas')
      canvas.setAttribute('aria-hidden','true')
      $('.lb-stage').replaceChildren(canvas)
      stage=search?lostCellar(canvas,{moving:motion,onSelect:n=>change('select',n),onRead:n=>change('read',n),onKnock:n=>change('knock',n)}):
        lostTable(canvas,{moving:motion,onPour:i=>change(i?'b':'a')})
      d.dataset.render=stage.real?'three':'still'
    }
    draw()
    if(was)$('[data-lost="'+was+'"]')?.focus({preventScroll:true})
  }
  function change(a,n){
    if(!check()||confirm)return
    const next=playLost(g,a,n)
    if(next===g)return
    g=next
    const r=recipe(g)
    play(a==='knock'?r.casks[g.index].full?'oak-full':'oak-hollow':
      a==='serve'?taste(g,r).remembered?'release':taste(g,r).friend?'inn-bell':'clink':
      ({read:'open',sample:'clink',swap:'clink',bench:'bar-slide',a:'trickle',b:'trickle',again:'open',vintage:'open'})[a]||'tap')
    save()
  }
  function act(a){
    if(a==='exit')return leave()
    if(a==='reload')return load()
    if(!check())return
    if(a==='audio'){toggleSound();paint();return}
    if(a==='fresh'||a==='cancel'){confirm=a==='fresh';return paint()}
    if(confirm&&a==='switch'){confirm=false;g=startLost(currentBottle());return save()}
    if(confirm)return
    if(a==='rosa'&&g.phase==='result'){location.hash='#rosas';return}
    if(a==='read'||a==='knock')return stage[a]()
    if(a==='move')a='next'
    if(a==='next'||a==='prev'||a.startsWith('go')){
      const index=a.startsWith('go')?Number(a.slice(2)):(g.index+(a==='next'?1:3))%4
      return stage.approach(index)
    }
    change(a)
  }
  function leave(notify=true){
    if(!d.open)return
    clearTimeout(dawnTimer)
    observer?.disconnect()
    pending=kind=null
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
    d.innerHTML='<div class="lb-layout"><header></header><div class="lb-view"><div class="lb-stage"></div><div class="lb-help"></div><div class="lb-hud"></div></div><div class="lb-panel"></div></div>'
    document.body.classList.add('tending-night')
    d.showModal()
    load()
    observer=new ResizeObserver(draw)
    observer.observe($('.lb-stage'))
  }
  // One touch, one action. Suppress a delayed compatibility click across
  // room changes while still accepting keyboard and assistive clicks.
  d.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return
    pending=e.target.closest('[data-lost]')
  })
  d.addEventListener('click',e=>{
    const b=e.target.closest('[data-lost]')
    if(!b||b.disabled||e.detail&&pending!==b)return
    pending=null
    act(b.dataset.lost)
  })
  d.addEventListener('cancel',e=>{e.preventDefault();leave()})
  window.addEventListener('storage',e=>{if(d.open&&(!e.key||e.key===lostKey||e.key===shiftKey)&&check())paint()})
  function wake(){if(check())paint()}
  window.addEventListener('pageshow',wake)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()})
  return {open,leave,get active(){return d.open}}
}
