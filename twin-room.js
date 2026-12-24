import {twinKey,twinDawnKey,numbers,cups,target,profile,outcome,debt,size,newTwin,
  playTwin,readTwin,sealTwin,readTwinDawn,pickTwin,twinGlasses,exchange} from './twin.js'
import {readGroveDawn,groveDawnKey} from './grove.js'
import {rescueKey,dawnKey,readRescue,readSample,spareEarned} from './rescue.js'
import {sameLot} from './rosa.js'
import {vintage} from './rescue-room.js'
import {twinStage} from './twin-stage.js'
import {lostTable} from './lost-table.js'
import './twin-room.css'

const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
function inherit(){
  const cellar=readRescue(read(rescueKey)),tag=readSample(read(dawnKey))?.run
  const lot=cellar?.lot||vintage()
  const spare=[cellar,tag].some(g=>g&&sameLot(g.lot,lot)&&spareEarned(g))
  return newTwin(lot,spare)
}
const pair=[0,1]
const button=(a,t,cls='',attrs='')=>'<button type="button" data-twin="'+a+'" class="'+cls+'" '+attrs+'>'+t+'</button>'
const gold=(a,t)=>button(a,t,'tw-gold')
const row=(...content)=>'<div class="tw-row">'+content.join('')+'</div>'
const small=t=>'<small>'+t+'</small>'
const talk=(h,p)=>'<div><h2>'+h+'</h2>'+(p?'<p>'+p+'</p>':'')+'</div>'
const num=(g,i)=>'№ '+numbers(g)[i]
const length=c=>c.finish>=2.5?'long':c.finish>=1.5?'soft':'short'
const mark=(g,i)=>g.marks[i]?'<svg class="tw-sign" aria-hidden="true" viewBox="0 0 1 1"><polyline points="'+g.marks[i].join(' ')+'"/></svg>':''
const aroma=(g,i)=>profile(g,i).note.toLowerCase()
const targetName=g=>({40:'mellow',50:'balanced',60:'lively'})[target(g)]
function fill(g,real){
  return talk('One Night, Two Barrels','Rosa and Jan want one lambic for both cafés. Split tonight’s brew. Which barrel will you keep for three winters?')+
    row(gold('fill','Fill '+num(g,0)+' & '+num(g,1)))+
    small(real?'Walk with the pad · Drag to look · Tap a barrel':'Tap a barrel to look closer')
}
function chalk(g){
  const i=+!!g.marks[0]
  return talk('Sign '+num(g,i)+' in chalk',i?'Give the second barrel a different sign.':'Draw a sign in one stroke to remember this barrel.')+
    '<div class="tw-write"><canvas width="240" height="240" aria-label="Draw a chalk mark"></canvas><div>'+
    button('stamp','Stamp '+(i?'a diamond':'a triangle'))+button('undo','Undo')+'</div></div>'
}
function tasting(g){
  const first=g.age===1
  const note=g.sold>=0?num(g,g.sold)+' sold. Winter paid. Taste the barrel you kept.':
    g.guest>=0?'Jan sent a sample of '+num(g,g.guest)+'. His cellar softens the bite.':
    !first?'Both still here. You owe '+debt(g)+' coins. Has the beer changed?':
    'Same night, same brew. Tap each cask to draw a glass.'
  return talk(first?'A year in oak':'Winter '+g.age+' · '+g.lot.name,note)+
    row(...pair.map(i=>{
      if(i===g.sold)return '<div class="tw-note">'+num(g,i)+small('Sold')+'</div>'
      if(g.sampled[i])return card(g,i)
      return gold('taste'+i,mark(g,i)+'Taste '+num(g,i)+(g.guest===i?small('At Jan’s'):''))
    }))
}
function card(g,i){
  const c=profile(g,i),last=g.age>1?profile(g,i,g.age-1):null
  return '<div class="tw-note">'+mark(g,i)+num(g,i)+small((last?last.note+' → ':'')+c.note)+'</div>'
}
function finance(g,previous){
  const history=previous?'Last time · '+planName(previous)+' · '+(previous.won?'both cafés served':'fell short'):''
  return talk('The winter bill','Sell one, or let Jan mellow a cask. '+(g.spare?'Your spare means he keeps just 1 of 4 pours.':'He keeps half the beer in that cask.'))+
    row(...pair.map(i=>card(g,i)))+
    row(...pair.map(i=>button('sell'+i,'Sell '+num(g,i))))+
    row(...pair.map(i=>button('jan'+i,'Jan takes '+num(g,i))))+
    row(button('credit','Keep both on credit'+small('Owe 2 coins next winter or 3 the year after')))+
    (history?small(history):'')
}
function hold(g){
  if(!g.age)return talk('The cellar goes quiet','Same wort, two barrels. Your chalk will still be there next winter.')+
    row(button('undo','Re-mark'),gold('age','Wait one year'))
  const hint=g.sold>=0?'A neighbour offers two pours of young № 47 if you need them.':
    g.guest>=0?'Jan kept his share. You have '+(g.spare?'three':'two')+' pours of '+num(g,g.guest)+'.':
    g.age===2?'Each café pays a coin. Wait another winter and you’ll need a long finish to earn a third.':
      'You owe 3 coins. A long finish earns the extra coin.'
  return talk(g.age===2?'Release or wait?':'The last winter',hint)+row(...pair.filter(i=>g.sold!==i).map(i=>card(g,i)))+
    row(gold('bench','Try a blend'),g.age===2?button('age','Wait one year'):'')
}
function meter(g,o){
  return '<div class="tw-scale"><span>Round</span><div><i style="left:'+(o.target-5)+'%"></i>'+
    (g.pours.length?'<b style="left:'+o.bright+'%"></b>':'')+'</div><span>Bright</span></div>'
}
function blending(g){
  const o=outcome(g),n=size(g),full=g.pours.length===4
  let msg='Tap four measures into the glass. Aim for the gold band to please both cafés.'
  if(full)msg=!o.rosa?'Too round for Rosa. Try a brighter pour.':!o.jan?'Too bright for Jan. Try a rounder pour.':
    o.cash<0?'Both cafés like it. You need a longer finish to pay the bill.':o.favourite?'A long finish. Both cafés want another round.':'Both cafés will take it. A long finish pays an extra coin.'
  else if(g.pours.length)msg=(g.plan==='credit'&&debt(g)===3?'You need a long finish and both cafés. ':'Aim for gold. ')+
    (4-g.pours.length)+' more '+(g.pours.length===3?'pour':'pours')+'.'
  return talk(g.pours.length?'Your glass · '+g.pours.length+'/4':'A '+targetName(g)+' lambic',msg)+meter(g,o)+
    row(...cups(g).map((c,i)=>button(i?'b':'a',(i===g.sold?'':mark(g,i))+'№ '+c.number+' · '+n[i]+'/'+c.max+
      small(c.note+' · '+length(c)),n[i]?'tw-lit':'',full||n[i]>=c.max?'disabled':'')))+
    row(button('undo',g.pours.length?'Undo':'Back'),g.pours.length?button('empty','Empty'):'',full?gold('serve','Serve'):'')
}
function planName(g){
  return g.sold>=0?'Sold '+num(g,g.sold):g.guest>=0?num(g,g.guest)+' at Jan’s':'Credit'
}
function verdict(o){
  return o.favourite?'A café favourite':o.won?'Both cafés can pour':!o.rosa?'Too round for Rosa':!o.jan?'Too sharp for Jan':'One coin short'
}
function result(g,sample,previous){
  const o=outcome(g),x=exchange(g)
  const i=g.sold<0?Number(size(g)[1]>size(g)[0]):g.sold
  const story=(g.sold<0?'You kept '+num(g,i):'The buyer kept '+num(g,i))+'. '+profile(g,i,1).note+
    (aroma(g,i)===profile(g,i,1).note.toLowerCase()?' still comes through.':' gave way to '+aroma(g,i)+'.')
  const earned=o.cash+debt(g)
  const score=(o.jan&&o.rosa?'Both cafés':o.rosa?'Rosa':'Jan')+' paid '+earned+(earned===1?' coin':' coins')+
    (debt(g)?' · Bill '+debt(g):' · Bill paid')
  const pending=sample&&sample.choice===null
  const offer=pending?small(Date.now()>=sample.due?'Claire’s tasting is ready. Tap the tag.':'Claire will hold both glasses from 5 am local time.'):
    row(gold('keep','Try more № '+x.give.number+' at 5 am'+small('Swap one pour of № '+x.take.number+' in a tasting')))
  return talk(verdict(o),story)+small(score)+(previous?small('Last · '+planName(previous)+' · '+verdict(outcome(previous))):'')+
    offer+row(button('undo','Undo'),button('again','Retry'),button('new','New brew'))
}
function morning(s){
  const {take,give,answer,glasses,trial,original}=twinGlasses(s)
  const brighter=give.bright!==take.bright,tie=!brighter&&give.finish===take.finish
  const hint=brighter?(give.bright>take.bright?'brighter':'rounder'):(give.finish>take.finish?'longer':'shorter')
  const label=mark(s.run,numbers(s.run).indexOf(give.number))+'№ '+give.number
  if(s.choice===null){
    const info=tie?'Even Claire can’t tell them apart. Pick either glass.':
      'Claire traded one pour of № '+take.number+' for '+give.note.toLowerCase()+' from № '+give.number+'. Look for a '+hint+(brighter?' glass.':' finish.')
    return talk('Which has more '+label+'?',info)+row(...glasses.map((o,i)=>
      button('glass'+i,'Glass '+(i+1)+small(brighter?(o.bright>glasses[1-i].bright?'Brisk & tart':'Soft & mellow'):
        o.finish>glasses[1-i].finish?'Lingers on the tongue':'Fades quickly'))))+row(button('back','Taste later'))
  }
  return talk(tie?'A perfect match':answer===s.choice?'You know '+label:'It was glass '+(answer+1),
    'Glass '+(answer+1)+' held more '+give.note.toLowerCase()+' from № '+give.number+'. '+(trial.won&&!original.won?'One small swap brought both cafés back.':
      !trial.won&&original.won?'Claire would stick with your original.':'Would you make the same call that first winter?'))+
    row(...[original,trial].map((o,i)=>'<div class="tw-note">'+(i?'Claire’s':'Yours')+small(verdict(o))+'</div>'))+
    row(button('back','Back'),gold('follow','Replay this brew'))
}

const lastKey='coolship-twin-last-1'
export function twinRoom({stopWalk,moving,play,svg,sound,toggleSound}){
  const d=document.createElement('dialog')
  d.id='twins'
  d.setAttribute('aria-label','One Night, Two Barrels')
  document.body.append(d)
  const $=q=>d.querySelector(q)
  const round=(a,x,label)=>button(a,x,'tw-round','aria-label="'+label+'"')
  const reduced=matchMedia('(prefers-reduced-motion:reduce)')
  const motion=()=>moving()&&!reduced.matches
  let g,source,previous,proposal,raw,sample,snapshot,unsaved,error,overlay,stage,table,timer,back,press,stroke,selected
  function current(){
    if(!d.open||overlay==='stale')return false
    if(raw===read(twinKey))return true
    overlay='stale';paint()
    return false
  }
  function save(){
    if(!current())return
    const str=JSON.stringify(g)
    try{
      if(str!==raw)localStorage.setItem(twinKey,str)
      raw=str;unsaved=false
    }catch{unsaved=true}
    paint()
  }
  function sync(){
    source=inherit()
    snapshot=read(twinDawnKey)
    sample=readTwinDawn(snapshot)
    if(overlay==='replay'&&(sample?.choice==null||JSON.stringify(proposal)!==JSON.stringify(sample.run)))overlay=''
    if(overlay==='dawn'&&(!sample||sample.choice===null&&Date.now()<sample.due))overlay=''
  }
  function record(s){
    if(snapshot!==read(twinDawnKey)){sync();paint();return}
    try{
      const str=JSON.stringify(s)
      localStorage.setItem(twinDawnKey,str)
      snapshot=str;sample=s;error=false
      play('clink')
    }catch{error=true}
    paint()
  }
  function load(){
    error=false;overlay='';selected=-1
    sync()
    raw=read(twinKey)
    g=readTwin(raw)||source
    previous=readTwin(read(lastKey))
    save()
  }
  function refresh(){
    if(!current())return
    sync();paint()
  }
  function look(i){
    if(overlay||!current())return
    if(g.mode==='taste'&&!g.sampled[i])return action('taste'+i)
    selected=i
    stage.focus(i)
    play('oak-full')
  }
  function draw(){
    const blind=overlay==='dawn'
    const view=$('.tw-view')
    const next=blind||g.mode==='bench'||g.mode==='result'
    if(!stage||next!==table){
      stage?.dispose()
      table=next
      view.innerHTML='<canvas aria-label="'+(table?'Pour from the numbered cups':'Walk through Claire’s cellar')+'"></canvas>'
      const c=$('.tw-view canvas')
      stage=table?lostTable(c,{moving:motion,onPour:i=>action(overlay==='dawn'?'glass'+i:i?'b':'a')}):
        twinStage(c,{moving:motion,onSelect:look})
      d.dataset.render=stage.real?'three':'still'
    }
    view.inert=!!overlay&&!blind
    if(blind){
      const {glasses}=twinGlasses(sample)
      stage.draw({name:sample.run.lot.name,choice:'keep',medal:false,blind:true,
        casks:glasses.map((o,i)=>({number:i+1,bright:o.bright})),amounts:[2,2],target:target(sample.run),
        chosen:sample.choice,served:sample.choice!==null})
    }else if(table)stage.draw({name:g.lot.name,choice:'keep',medal:false,casks:cups(g),amounts:size(g),target:target(g),served:g.mode==='result'})
    else stage.draw({numbers:numbers(g),year:1999+g.age,marks:g.marks,selected,mode:g.mode,
      sampled:g.sampled.map((v,i)=>v&&i!==g.sold),sold:g.sold,guest:g.guest,cash:g.sold>=0?2:0,spare:g.spare,filled:g.mode!=='fill'})
  }
  function paint(){
    clearTimeout(timer)
    const now=Date.now(),fruit=readGroveDawn(read(groveDawnKey))
    const next=Math.min(...[sample,fruit].filter(s=>s?.choice===null&&s.due>now).map(s=>s.due))
    if(Number.isFinite(next))timer=setTimeout(refresh,next-now+20)
    const ready=fruit?.choice===null&&fruit.due<=now
    const orchard=ready?button('grove','Léa’s tasting','tw-gold'):
      ['fill','result'].includes(g.mode)?button('grove','Léa’s orchard'):''
    const mode=d.dataset.mode=overlay||g.mode
    const shown=mode==='dawn'?sample.run:g
    const prev=previous?.mode==='result'&&sameLot(previous.lot,g.lot)&&previous.seed===g.seed&&previous.spare===g.spare?previous:null
    const status=error?'Tasting not saved':unsaved?'Unsaved · this tab':'Winter '+(1999+shown.age)+' · Brew '+(shown.seed+1)
    $('header').innerHTML='<div>'+small(status)+'<h1>'+(mode==='dawn'?'Claire’s tasting':shown.lot.name)+'</h1></div>'+
      round('audio',svg(sound()?'sound':'mute'),'Toggle sound')+round('exit',svg('close'),'Back to The Leaking Cask')
    const changed=!sameLot(g.lot,source.lot)||source.spare&&!g.spare
    const tag=sample?'№ '+exchange(sample.run).give.number:''
    const taste=!sample?'':sample.choice!==null?button('taste','Tasting · '+tag):
      now>=sample.due?gold('taste','Taste '+tag+' now'):'<span>'+tag+' · 5 am</span>'
    $('.tw-tags').innerHTML=overlay?'':taste+orchard+(changed?button('fresh',sameLot(g.lot,source.lot)?'Winter spare':'New batch'):'')
    const panel=$('.tw-panel')
    const focus=document.activeElement?.dataset.twin
    const screens={
      stale:()=>talk('The cellar changed','Another tab moved ahead. Your last save is safe.')+row(gold('reload','Catch up')),
      confirm:()=>talk('Fill a new pair?',source.lot.name+(source.spare?' comes with a spare.':'.')+' This replaces your current pair. Your tasting stays safe.')+
        row(button('cancel','Cancel'),gold('switch','Start over')),
      replay:()=>talk('Replay '+proposal.lot.name+'?', 'Return to the first tasting with your original chalk marks. This replaces the current brew. Your dawn tasting stays safe.')+
        row(button('cancel','Cancel'),gold('restore','Replay')),
      dawn:()=>morning(sample),
      fill:()=>fill(g,stage?.real),mark:()=>chalk(g),hold:()=>hold(g),taste:()=>tasting(g),
      bill:()=>finance(g,prev),bench:()=>blending(g),result:()=>result(g,sample,prev)
    }
    stroke=null
    if(!stage&&mode==='fill')draw()
    panel.innerHTML=screens[mode]()
    draw()
    if(focus)panel.querySelector('[data-twin="'+focus+'"]')?.focus({preventScroll:true})
    d.scrollTop=0
  }
  function action(a){
    if(!d.open)return
    if(a==='exit')return leave()
    if(a==='grove'){location.hash='#cherry-trees';return}
    if(a==='reload')return load()
    if(!current())return
    if(a==='audio'){toggleSound();return paint()}
    if(a==='back'||a==='cancel'){overlay=overlay==='replay'&&sample?.choice!=null?'dawn':'';return paint()}
    if(a==='fresh'){overlay='confirm';return paint()}
    if(a==='switch'&&overlay==='confirm'){overlay='';selected=-1;g=source;previous=null;return save()}
    if(a==='taste'&&sample&&(sample.choice!==null||Date.now()>=sample.due)){overlay='dawn';return paint()}
    if(a==='follow'&&overlay==='dawn'&&sample?.choice!=null){
      proposal=sample.run
      overlay='replay';return paint()
    }
    if(a==='restore'&&overlay==='replay'){
      if(read(twinDawnKey)!==snapshot){overlay='';return refresh()}
      previous=proposal
      try{localStorage.setItem(lastKey,JSON.stringify(previous))}catch{}
      g=playTwin(previous,'again')
      overlay='';selected=-1
      return save()
    }
    if(overlay==='dawn'&&(a==='glass0'||a==='glass1')){
      const next=pickTwin(sample,Number(a.at(-1)),Date.now())
      if(next!==sample)record(next)
      return
    }
    if(overlay)return
    if(a==='keep'&&g.mode==='result'&&(!sample||sample.choice!==null))return record(sealTwin(g,Date.now()))
    const next=playTwin(g,a)
    if(next===g)return
    if(a==='again'){
      previous=g
      try{localStorage.setItem(lastKey,JSON.stringify(g))}catch{}
    }
    const tap=a==='taste0'||a==='taste1'
    const i=tap?Number(a.at(-1)):-1
    selected=tap&&next.mode==='taste'&&next.guest!==i&&next.sold<0?i:-1
    play(next.mode==='result'?next.won?'release':'close':a==='fill'?'valve':tap||a==='a'||a==='b'?'pour':
      g.mode==='mark'?'bar-slide':a==='age'?'oak-full':'tap')
    g=next
    save()
  }
  const sizing=new ResizeObserver(()=>{if(d.open&&table)draw()})
  function open(done){
    if(d.open)return
    back=done
    stopWalk()
    d.innerHTML='<div class="tw-layout"><header></header><div class="tw-view"></div><div class="tw-tags"></div><div class="tw-panel" aria-live="polite"></div></div>'
    document.body.classList.add('tending-night')
    d.showModal()
    sizing.observe($(".tw-view"))
    load()
  }
  function leave(notify=true){
    if(!d.open)return
    clearTimeout(timer)
    sizing.disconnect()
    d.close()
    stage?.dispose()
    stage=stroke=press=null
    d.replaceChildren()
    document.body.classList.remove('tending-night')
    if(notify)back()
  }
  function trace(e){
    if(stroke?.id!==e.pointerId)return
    const {canvas,points}=stroke,r=canvas.getBoundingClientRect()
    const unit=x=>Math.round(Math.max(0,Math.min(1,x))*1000)/1000
    const x=unit((e.clientX-r.left)/r.width),y=unit((e.clientY-r.top)/r.height)
    const prev=points.at(-1)
    if(prev&&Math.hypot(prev[0]-x,prev[1]-y)<.03)return
    points.push([x,y])
    const c=canvas.getContext('2d')
    c.strokeStyle='#fff4ce';c.lineWidth=9;c.lineCap='round'
    if(!prev)c.clearRect(0,0,240,240)
    else{
      c.beginPath();c.moveTo(prev[0]*240,prev[1]*240);c.lineTo(x*240,y*240);c.stroke()
    }
  }
  d.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return
    press=e.target.closest('[data-twin]')
    if(!e.target.matches('.tw-write canvas')||overlay)return
    e.preventDefault()
    stroke={canvas:e.target,id:e.pointerId,points:[]}
    e.target.setPointerCapture(e.pointerId);trace(e)
  })
  d.addEventListener('pointermove',trace)
  d.addEventListener('pointercancel',()=>{stroke=press=null})
  d.addEventListener('pointerup',e=>{
    if(stroke?.id!==e.pointerId)return
    trace(e)
    const {points}=stroke
    stroke=null
    if(points.length>1)action(points.length>48?Array.from({length:48},(_,i)=>points[Math.round(i*(points.length-1)/47)]):points)
  })
  d.addEventListener('click',e=>{
    const b=e.target.closest('[data-twin]')
    if(!b||b.disabled||e.detail&&press!==b)return
    press=null;action(b.dataset.twin)
  })
  d.addEventListener('cancel',e=>{e.preventDefault();if(overlay)action(overlay==='stale'?'reload':'back');else leave()})
  window.addEventListener('pageshow',refresh)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
  window.addEventListener('storage',e=>{if(!e.key||[twinKey,twinDawnKey,rescueKey,dawnKey,groveDawnKey].includes(e.key))refresh()})
  function resume(){
    const tag=readTwinDawn(read(twinDawnKey)),run=readTwin(read(twinKey))
    if(tag&&tag.choice===null)return "№ "+exchange(tag.run).give.number+(Date.now()>=tag.due?" · Taste now":" · 5 am")
    return run?run.lot.name+" · "+(1999+run.age):"One brew, three winters"
  }
  return {open,leave,resume,get active(){return d.open}}
}
