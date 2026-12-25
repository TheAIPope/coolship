import {frostRoom} from './frost-room.js'
import {oceanRoom} from './ocean-room.js'
import {reserveRoom} from './reserve-room.js'
import '@fontsource/caveat/latin-500.css'
import '@fontsource/eb-garamond/latin-400.css'
import '@fontsource/eb-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/latin-600.css'
import '@fontsource/source-sans-3/latin-400.css'
import '@fontsource/source-sans-3/latin-600.css'
import {icon} from './icons.js'
import {graphicsPicker} from './graphics.js'
import './style.css'
import {familyFold} from './family-fold.js'
import './family-fold.css'
import {nightRoom} from './night-room.js'
import {houseX,rackContents} from './bond.js'
import {feastRoom} from './feast-room.js'
import {groveRoom} from './grove-room.js'
import {twinRoom} from './twin-room.js'
import {rescueRoom} from './rescue-room.js'
import {valleyRoom} from './valley-room.js'
import {rosaRoom} from './rosa-room.js'
import {lostRoom} from './lost-room.js'
import {shiftRoom} from './shift-room.js'
import {bottleRoom} from './run-room.js'
import {quietVisit} from './quiet-visit.js'
import {barRoom} from './bar-room.js'
import {passRoom} from './pass-room.js'
import {rackRoom} from './rack-room.js'
import {handsRoom} from './hands-room.js'
import {rushRoom} from './rush-room.js'
import {rainRoom} from './rain-room.js'
import {doorsRoom} from './doors-room.js'
import {leaseRoom} from './lease-room.js'
import {roadRoom} from './road-room.js'
import {morningRoom} from './morning-room.js'
import {morningState} from './morning.js'
import {displayNightBottles,setRackTag} from './scene.js'
import {cellarTag} from './cellar-tag.js'
import {secondSignature} from './second-signature.js'
import {louise} from './louise.js'
import {redThread} from './red-thread.js'
import {secondOrder} from './second-order.js'
import './second-order.css'
import {signBarrel} from './chalk-sign.js'
import './chalk-sign.css'
import './village.css'
import './flight.css'
import './explore.css'
import './kin.css'
import './bequests.css'
import './first-day.css'
import './guest.css'
import './harvest.css'
import './darkroom.css'
import {orchardStatus} from './orchard-promise.js'
import {orchard} from './harvest.js'
import {darkroom} from './darkroom.js'
import {guest} from './guest.js'
import {calling} from './regular.js'
import {handover} from './handover.js'
import {welcome,remember} from './welcome.js'
import {legacyWalk} from './legacy-walk.js'
import {opening} from './opening.js'
import {firstDay} from './first-day.js'
import {familyBook} from './kin.js'
import {pending} from './bequests.js'
import {medallion} from './medallion.js'
import {who,level,brewCost,fruitCost,glass} from './house.js'
import {journeys} from './travel.js'
import {identity} from './cooper.js'
import {collect,countFinds} from './estate.js'
import {intro} from './intro.js'
import {blending} from './bench.js'
import {village} from './village.js'
import {current} from './letters.js'
import {flight,guess,flightStatus} from './flight.js'
import * as sim from './sim.js'
import {play,setSound} from './audio.js'
import {nightLength} from './night-clock.js'
import {transfer,endTransfer,valvePose} from './transfer.js'
import {bindRackTaps,capture,stopWalk,showLevel,setScene,focus,resetView,exhibit,explore,locationIndex,station,resumeAt} from './scene.js'

const $=q=>document.querySelector(q)
const panel=$('#panel')
const primary='coolship-v1',other='coolship-second-farm',slot='coolship-current'
let key=primary,hasFarm=false
const alternate=()=>key===primary?other:primary
// A finished chapter never replaces an existing career. Legacy games use
// the original pair of slots. Further careers each get their own key.
const career=n=>n===0?primary:n===1?other:'coolship-farm-'+n
function vacancies(){
  let n=0
  while(saved(career(n)))n++
  return career(n)
}
function farms(){
  const keys=[primary,other]
  try{keys.push(...Object.keys(localStorage).filter(k=>/^coolship-farm-\d+$/.test(k)))}catch{}
  return keys.filter(k=>k!==key&&saved(k))
}
function saved(k){
  try{return JSON.parse(localStorage.getItem(k))?.game}catch{return null}
}
let loadedFarm=null,s, sound=false, moving=!matchMedia('(prefers-reduced-motion:reduce)').matches
try {
  const currentKey=localStorage.getItem(slot)
  if((currentKey===other||/^coolship-farm-\d+$/.test(currentKey))&&saved(currentKey))key=currentKey
  loadedFarm=localStorage.getItem(key)
  const save=JSON.parse(loadedFarm)
  hasFarm=!!save?.game
  s=save?.game; moving=save?.moving??moving
} catch {}
s=sim.restore(s)
const money=n=>'Fr '+n.toLocaleString('en-US')
const sign=n=>n>0?'+'+n:String(n)
const date=(turn=s.turn)=>sim.seasons[turn%4]+' '+(1900+Math.floor(turn/4))
const num=id=>String(id).padStart(2,'0')
const barrel=id=>s.barrels[id-1]
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const age=a=>!a?'New':a<4?a*3+' mo':Math.floor(a/4)+' yr'+(a%4?' '+a%4*3+' mo':'')
const ageLabel=b=>!b.liters?'Empty':b.age===4?'1 year':b.age>=8&&b.age%4===0?b.age/4+' years':age(b.age)
const bName=b=>esc(b.name||'Barrel '+num(b.id))
function svg(name) {
  const paths={
    sound:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
    mute:'M3 9h4l5-4v14l-5-4H3z M16 10l5 5m0-5-5 5',
    settings:'M10 3l.5-1h3L14 4l2.5 1 2-1 2 2-1 2 1 2.5 2 .5v3l-2 .5-1 2 1 2-2 2-2-1-2.5 1-.5 2h-3l-.5-2-2.5-1-2 1-2-2 1-2-1-2-2-.5v-3l2-.5 1-2.5-1-2 2-2 2 1 2.5-1z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
    next:'M6 6l6 6-6 6m8-12 6 6-6 6',
    arrow:'M9 6l6 6-6 6',close:'M5 5l14 14M5 19L19 5',back:'M14 5l-7 7 7 7',
    pencil:'m4 16 12-12 4 4-12 12-5 1z M13 7l4 4',
    check:'m4 12 5 5L20 6',help:'M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3m0 3v.5 M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
  }
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[name]+'"/></svg>'
}
function trialFresh(){
  try{return localStorage.getItem(key)===loadedFarm}catch{return false}
}
function save(){
  if(day.active||story.active)return
  hasFarm=true
  try{const data=JSON.stringify({game:s,moving});localStorage.setItem(key,data);loadedFarm=data}catch{toast('Autosave unavailable in this browser.')}
}
const seasonIcon=()=>icon(['snow','spring','summer','autumn'][s.turn%4])
const fmtId=id=>'#'+num(id)
function render() {
  document.body.classList.toggle('guided-farm',!!s.guided)
  const follow=s.firstWinters&&s.keepsakes?.taproom==null
  const available=sim.canBrew(s), empty=s.barrels.some(b=>!b.liters)
  const o=current(s), store=sim.storage(s)
  const due=s.barrels.find(b=>b.remind<=s.turn)
  const letter=pending(s).find(b=>b.promise.due<=s.turn)
  const basket=orchardStatus(s)
  const orchardTurn=basket?.phase==='ready'||basket?.phase==='taste'
  const birthday=caseDesk.alarmFor(s),lesson=signatures.alarmFor(s)
  const shared=(birthday||lesson)&&!s.brewNight&&!s.guidance&&hasFarm
  const [sym,label,info,action]=shared?['summer','Morning rounds',watch.due?watch.name()+' and company':birthday?'Louise · '+birthday.label:'Taste with '+lesson.maker,'morning']:
    watch.ready()?['moon',watch.name(),watch.describe(),'watch']:birthday?['mail',birthday.hold?'Louise is here':'From Louise',birthday.label,'case-visit']:lesson?['journal','Two signatures',lesson.label+' · Taste together','signature-open']:letter?['mail','Letter ready','On '+fmtId(letter.id)+' · '+s.house.people[letter.promise.to].name,'read-note:'+letter.id]:orchardTurn?['cherry',basket.phase==='taste'?'Taste '+fmtId(basket.id)+' with Léa':'Léa’s basket',basket.phase==='taste'?basket.name:basket.fruit+' for '+fmtId(basket.id),'lea']:due?['cellar','Taste '+fmtId(due.id),'A note from your past self','cask:'+due.id]:s.rackVisit?.due<=s.turn?['blend','Pickup day','Six cases in the bottle room','rack-shift']:store.ready?['blend','Release day',store.ready+' ready in the bottle room','racks']:s.offer?['cherry',s.offer.name,'Léa’s picking tray','orchard']:
    s.guided&&s.offer?['cherry','Léa’s harvest',s.offer.name+' at the stall','orchard']:
    calling(s)&&s.releases.length?['bell','Adèle is here','A visitor from Brussels','adele']:
    supper.ready()?['mail','Louise’s table','A twist on her favourite','supper']:
    available&&empty?['moon','Coolship night','Ideal brewing conditions','brew']:
    ['cellar','Cellar rounds',s.weather+' · Taste your barrels','cellar']
  $('#hud').innerHTML=`
    <div class="logo">${icon('wheat')}<span>Coolship<small>Pajottenland · Belgium</small></span></div>
    ${medallion(s)}
    <button class="date frame" data-a="calendar">${seasonIcon()}<span>${date()}<small>${s.weather}</small></span></button>
    <div class="resources">
      ${s.guided?'<button data-a="tools" class="frame rack-tools" aria-label="Brewery tools">'+icon('journal')+'<span>Brewery</span></button>':''}
      <button data-a="finances" class="wallet frame" aria-label="Finances and reputation">${icon('coins')}${money(s.cash)}<span></span>${icon('star')}${s.rep}</button>
      <button class="explore" data-a="walk" aria-label="Walk through the brewery">${icon('walk')}<span>Walk</span></button>
      <button class="tool frame" data-a="sound" aria-label="${sound?'Mute':'Enable sound'}">${svg(sound?'sound':'mute')}</button>
      <button class="tool frame" data-a="settings" aria-label="Settings">${svg('settings')}</button>
      ${follow?`<button class="first-link world-only" data-a="party">${icon('ace')}Mieke’s clue</button>`:
        (s.firstWinters||s.releases.some(r=>r.tribute))&&countFinds(s)<4?`<button class="first-link world-only" data-a="keepsakes">${icon('key')}Lucie’s trail</button>`:
        `<button class="first-link world-only" data-a="last-bottle">${icon('key')}Last Bottle</button>`}
    </div>`
  $('#commands').innerHTML=`
    <div class="pastimes">
      <button class="post" data-a="letter"><span class="env${o.done?' opened':''}"><i></i></span><span>${o.done?o.signed+'’s reply':'From '+o.signed}</span></button>
      <button class="cafe" data-a="${s.flight?.turn===s.turn?'racks':'flight'}">${s.flight?.turn===s.turn?icon('blend')+'Bottle room':icon('flight')+'Blind tasting'}</button>
    </div>
    <button class="event frame" data-a="${action}">${icon(sym)}<span>${label}<small>${esc(info)}</small></span></button>
    <nav class="frame">${['Cellar','Brew','Blend','Market','Journal'].map(t=>`<button data-a="${t.toLowerCase()}">${icon(t.toLowerCase())}${t}</button>`).join('')}</nav>
    <button data-a="advance" class="gold advance">Next season ${icon('time')}</button>`
  const personal=s.releases.some(r=>r.tribute)&&s.keepsakes?.taproom==null
  $('#clue').textContent=personal?'Find her card':'Keepsakes · '+countFinds(s)+'/4'
  $('#clue').classList.toggle('new-trail',personal)
  renderWorld(s)
}
let activeNight
const liveTag=()=>hasFarm?cellarTag(s,activeNight,key):null
function renderWorld(farm,tag=farm===s?liveTag():null){
  const s=farm
  $('#casks').innerHTML=s.barrels.map(b=>`
    <button data-a="cask" data-id="${b.id}" data-nick="${esc(b.name)}" aria-label="Barrel ${num(b.id)}, ${esc(b.name)} ${ageLabel(b)}${b.remind<=s.turn?', due to taste':''}" class="cask ${b.remind<=s.turn?'due':''} ${b.liters?'':'empty'}">
      <strong>${num(b.id)}${b.remind<=s.turn?' ✧':''}</strong>
      <span>${ageLabel(b)}</span>${fold.mark(s,b)}
    </button>`).join('')
  setScene(s,moving,sound,tag)
}
let toastTimer
function toast(text) {
  const n=$('#notice')
  ;(panel.open?panel:document.body).append(n)
  n.textContent=text
  n.classList.add('active')
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>n.classList.remove('active'),panel.open?2450:2000)
}
function hideToast(){
  const n=$('#notice')
  n.classList.remove('active')
  document.body.append(n)
}
function show(title,content,{art,back,wide=false,inspect=0}={}){
  tasting.dispose()
  visits.dispose()
  hideToast()
  focus(inspect)
  panel.className=inspect?'inspect':wide?'wide':''
  panel.innerHTML=`
    <header>${back?`<button class="square" data-a="${back}" aria-label="Back">${svg('back')}</button>`:''}
    ${art?icon(art):''}<h1 id="title">${title}</h1>
    <button class="square" data-a="close" aria-label="Close">${svg('close')}</button></header>
    <section>${content}</section>`
  if(!panel.open)panel.showModal()
  panel.querySelector('section').scrollTop=0
  panel.querySelector('[aria-label=Close]').focus({preventScroll:true})
}
function close(){
  tasting.dispose()
  visits.dispose()
  hideToast()
  focus()
  panel.close()
}
function act(action,label,kind='',off=false){
  return `<button class="btn ${kind}" data-a="${action}" ${off?'disabled':''}>${label}</button>`
}
function foot(...actions){return '<div class="actions">'+actions.join('')+'</div>'}
function line(text,small=''){return `<span class="line">${text}${small?'<small>'+small+'</small>':''}</span>`}
function row(action,title,sub,end='',extra=''){
  return `<button data-a="${action}" class="row ${extra}">${line(title,sub)}${end}</button>`
}
function history(list){
  return '<ol class="history">'+list.map(item=>{
    const [when,...rest]=item.split(' · ')
    return `<li><small>${esc(when)}</small>${esc(rest.join(' · '))}</li>`
  }).join('')+'</ol>'
}
function profile(values,earlier){
  return '<div class="profile">'+sim.traits.map((trait,i)=>`
    <div>${trait}<i><i style="width:${values[i]}%"></i>${earlier?'<em style="left:'+earlier[i]+'%"></em>':''}</i><b>${values[i]}</b></div>`).join('')+'</div>'
}
function comparison(b){
  const prev=b.tastings?.at(-2)
  if(!prev)return '<small>Sample in a later season to see how the beer changes.</small>'+profile(b.profile)
  const changes=sim.traits.map((name,i)=>({name,diff:b.profile[i]-prev.profile[i]})).sort((a,b)=>Math.abs(b.diff)-Math.abs(a.diff))
  const message=changes.filter(t=>t.diff).slice(0,2).map(t=>t.name+' '+sign(t.diff)).join(' · ')||'No change'
  const rise=b.profile[6]-prev.profile[6]
  const milestone=rise>=35?'I had almost given up on this one. Taste how long it lingers.':rise<=-22?'The finish is slipping away. It may be time to let it go.':''
  return `<div class="comparison">${milestone?'<p>'+milestone+'</p>':''}<b>${message}</b><small>Pale marks show the family’s ${date(prev.turn)} sample.</small></div>${profile(b.profile,prev.profile)}`
}
function storageRow(){
  const {lots,ready,slots,used}=sim.storage(s)
  if(s.rackVisit)return row('racks','Bottle room',s.rackVisit.due<=s.turn?'Pickup day · Hand out six cases':'Guest cases until '+date(s.rackVisit.due),used+' / '+slots)
  return row('racks','Bottle room',ready?ready+' ready for release':lots.length?('Next opening · '+date(lots[0].due)):'The Last Rack · Make room for six cases',lots.length+' / '+slots)
}
function nightLink(id){
  return row('watch'+(id?':'+id:''),id&&!watch.started?'Save a sample for tomorrow':watch.name(),esc(watch.describe()),icon('moon'))
}
function cellar(){
  const stock=s.barrels.reduce((sum,b)=>sum+b.liters,0)
  show('The cellar',`
    <div class="estate-links">${act('map',icon('map')+' Brewery map','world-only')}${act('cooper',icon('cellar')+' Visit Jules')}</div>
    ${thread.route()}
    ${nightLink()}
    ${storageRow()}
    ${fold.link()}
    ${row('flight','Blind tasting',flightStatus(s),icon('flight'))}
    <p>${stock.toLocaleString()} L in oak · ${s.barrels.filter(b=>!b.liters).length} empty barrels</p>
    ${s.barrels.map(b=>row('cask:'+b.id,bName(b),b.liters?b.batch+' · '+b.liters+' L':b.wood,b.remind<=s.turn?'<b>Taste today</b>':ageLabel(b))).join('')}
    ${row('thread-demo','The red thread','Rehearse a harvest in the cellar',icon('cherry'))}
    ${foot(act('guide','Field guide'),act('reset-view','Center view'))}`,{art:'cellar'})
}
function tastingNote(b){
  if(b.sampled>=0)return 'The family last sampled this fill in '+date(b.sampled)+'.'
  const original=!b.fills&&!b.fruit&&b.history.find(h=>h.includes(' · “'))
  return original?esc(original.split(' · ').at(-1)):'No tasting notes yet for this fill.'
}
function setReminder(id){
  const b=barrel(id)
  show('Tasting reminder',`
    <p>When should we mark ${bName(b)} with a chalk star? The whole family will see it.</p>
    ${[1,2,4,8].map(n=>row('revisit:'+(id*10+n),date(s.turn+n),n<4?'In '+(n*3)+' months':n===4?'In a year':'In two years',b.remind===s.turn+n?svg('check'):'')).join('')}
    ${b.remind?foot(act('revisit:'+(id*10),'Clear reminder')):''}`,{inspect:id,back:'cask:'+id})
}
function cask(id,again=false){
  const b=barrel(id), sampled=b.sampled===s.turn
  show('Barrel '+num(id),`
    <div class="name"><h2>${esc(b.name||b.batch||'Empty barrel')}</h2><button class="square" aria-label="Rename barrel" data-a="rename:${id}">${svg('pencil')}</button></div>
    ${fold.link(id)}
    ${thread.route(id)||orchardLink(id)}
    ${b.liters?nightLink(id):''}
    ${b.liters?book.impression(b,again):''}
    ${b.promise?book.notes.barrelNote(b):''}
    <p>${b.oakId?'Cask N° '+identity(b)+' · ':''}${b.wood} · Previously held ${esc(b.previous.toLowerCase())}</p>
    ${b.description?'<small>'+esc(b.description)+'</small>':''}
    ${b.memo?'<blockquote>'+esc(b.memo)+'</blockquote>':''}
    ${b.liters?`
      ${b.name?'<p>'+b.batch+'</p>':''}
      <div class="stats"><span>${b.liters} L <small>of 240 L</small></span><span>${ageLabel(b)} <small>in oak</small></span>${b.fruit?'<span>'+icon('cherry')+b.fruit+'</span>':''}</div>
      ${sampled?'<h3>Shared barrel profile</h3>'+comparison(b):'<p>'+tastingNote(b)+'</p>'}
      ${b.brewer?'<small>Brewed by '+esc(b.brewer)+'</small>':''}
      ${b.dedications?'<small>Next release · '+esc(b.dedications.map(l=>l.author+' & '+l.recipient).join(', '))+'</small>':''}
      ${!b.promise?book.notes.barrelNote(b):''}
    `:`<p>${sim.canBrew(s)?'The night air is right for a new vintage.':'Waiting for the next coolship night.'}</p>${foot(act('cooper','Visit Jules'),act('brew:'+id,'Visit coolship','gold'))}`}
    <div class="links">${act('chalk:'+id,b.chalk?'My mark':'Add chalk mark')}${act('history:'+id,'Barrel history')}${b.liters?act('drain:'+id,'Drain barrel','danger'):''}</div>`,{inspect:id,back:'cellar'})
}
function rename(id){
  show('Barrel notes',`
    <label>Barrel ${num(id)}<input id="name" maxlength="24" placeholder="Give it a nickname" value="${esc(barrel(id).name)}"></label>
    <label>Cellar note<input id="memo" maxlength="120" placeholder="What are you saving this barrel for?" value="${esc(barrel(id).memo||'')}"></label>
    ${foot(act('named:'+id,'Save notes','gold'))}`,{back:'cask:'+id})
}
function drain(id){
  const b=barrel(id)
  show('Let this one go?',`<p>You’ll lose all ${b.liters} L of ${b.batch}. The barrel and its history will stay with you.</p>
    ${foot(act('cask:'+id,'Keep aging'),act('drained:'+id,'Drain '+b.liters+' L','danger'))}`,{art:'cellar'})
}
let recipe=0, selected=[]
function brew(id){
  if(id!==undefined){
    recipe=0;selected=id?[id]:[]
  }
  const open=s.barrels.filter(b=>!b.liters)
  const cost=brewCost(s,sim.brews[recipe].cost,selected.length)
  const ready=sim.canBrew(s)&&open.length
  show('Coolship night',`
    <button data-a="visit:2" class="attic" aria-label="Walk into the coolship attic"><span>${icon('walk')} Visit attic</span></button>
    <div class="split"><h3>${s.weather} · ${sim.seasons[s.turn%4]}</h3><b>${money(s.cash)}</b></div>
    ${ready?`
      <p>${esc(who(s).name)} · Each barrel holds 240 L and will age in its own way.</p>
      ${sim.houseBrews(s).map((r,i)=>`<button class="row choose ${recipe===i?'chosen':''}" aria-pressed="${recipe===i}" data-a="recipe:${i}">${line(r.name,r.description)}<b>${money(brewCost(s,r.cost,Math.max(1,selected.length))/Math.max(1,selected.length))}</b></button>`).join('')}
      <h3>Fill one or more barrels</h3>
      <div class="select">${open.map(b=>`<button class="btn ${selected.includes(b.id)?'chosen':''}" aria-pressed="${selected.includes(b.id)}" data-a="toggle:${b.id}">${fmtId(b.id)} · ${b.wood}</button>`).join('')}</div>
      ${cost<sim.brews[recipe].cost*selected.length?'<small>Craft skills saved '+money(sim.brews[recipe].cost*selected.length-cost)+'.</small>':''}
      ${foot(act('brewed',cost>s.cash?'Insufficient cash':cost?'Brew tonight · '+money(cost):'Select a barrel','gold',!cost||cost>s.cash))}
    `:`<p>${!sim.canBrew(s)?'Too warm tonight. Come back in winter, or watch for an early autumn frost.':'All six barrels are full. Release some beer to make room for a new vintage.'}</p>
      ${foot(act('cellar','Cellar'),act('blend','Visit blending bench','gold'))}`}`,{art:'brew'})
}
function result(title,message,symbol='star',more=''){
  show(title,`<div class="result">${icon(symbol)}<h2>${esc(message)}</h2></div>${more}${foot(act('close',locationIndex()>0?'Back to the room':'Back to the cellar','gold'))}`)
}
function orchardLink(id){
  const p=orchardStatus(s)
  if(id&&p?.id!==id)return ''
  if(!p){
    if(id)return ''
    return watch.fruit&&trialSlot(s)?
      row('lea','Ask Léa for fruit','Plan a harvest for a bottle on your shelf',icon('cherry')):
      row('lea-demo','Léa’s promise','Rehearse one harvest with Cherry Sunday',icon('cherry'))
  }
  const caption={
    waiting:p.fruit+' for '+p.name+' · '+date(p.due),
    ready:p.fruit+' for '+p.name+' · Compare baskets',
    resting:'Taste the fruit in '+date(p.tasteDue),
    taste:'Taste '+p.name+' with Léa',
    passed:'A different harvest · Plan another',
    lost:'The fill changed · Plan another',
    missed:'The harvest passed · Ask Léa again'
  }
  return row('lea','Léa’s promise · '+fmtId(p.id),esc(caption[p.phase]),icon('cherry'))
}
function harvestWarning(id){
  const p=orchardStatus(s)
  if(p?.phase!=='ready'||!s.offer)return ''
  if(p.id===id&&p.fruit===s.offer.name)return '<p>This fulfils Léa’s promise for '+esc(p.name)+'.</p>'
  const warning='Buying this lot means giving up the '+p.fruit.toLowerCase()+' for '+p.name+'.'
  return row('lea','Review Léa’s promise',esc(warning),icon('cherry'))
}
function market(){
  const choices=s.barrels.filter(b=>b.liters&&!b.fruit&&!b.promise)
  show('Village market',`
    ${row('brussels','Road to Brussels','Pour at five fairs and win the cup',icon('map'))}
    ${caseDesk.link('market')}
    ${orchardLink()}
    ${supper.link()}
    ${row('adele',calling(s)?'Adèle is here':'Adèle’s next visit',calling(s)?'Make her favourite blend':date(s.regular.due),icon('bell'))}
    ${row('orchard','Léa’s picking tray',s.offer?.picking?'See your price':s.offer?'Pick ripe fruit for a discount':'Practise while you wait for summer',icon('cherry'))}
    ${row('street','Market lane','Walk outside the taproom',icon('walk'),'world-only')}
    <div class="split"><h2>Léa’s orchard</h2><b>${money(s.cash)}</b></div>
    <p>${s.orchard} ${s.orchard===1?'trade':'trades'} · ${money(Math.min(5,s.orchard)*10)} returning customer discount</p>
    ${s.offer?`
      <div class="ticket">${icon('cherry')}${line(s.offer.name+' · '+money(fruitCost(s)),s.offer.description)}</div>
      <p>${orchardStatus(s)?.phase==='ready'?'One purchase this season. Check Léa’s promise before you buy.':'Offer ends this season. Choose a barrel for the fruit.'}</p>
      ${!choices.length?'<p>Choose an unreserved barrel without fruit.</p>':choices.map(b=>row('fruit:'+b.id,bName(b),b.batch,ageLabel(b))).join('')}
    `:'<p>Léa brings fruit to market in summer and autumn. Every purchase earns a discount on your next harvest, up to Fr 50.</p>'}
    ${row('cooper','Jules’s workshop','Browse secondhand oak and move empty casks.',icon('cellar'))}
    <h3>Letters from the village</h3>
    ${row('letter',current(s).title,current(s).person,icon('mail'))}
    <h3>Farm work</h3><p>Mend the neighbor’s fences once a season for extra cash.</p>
    ${foot(act('work',s.worked?'Farm work complete':'Help on the farm · +Fr 170','',s.worked))}`,{art:'market'})
}
function celebrate(r,message){
  const patron=r.commission
  exhibit(r)
  show(message?'Release day':'Bottle archive',`
    <h2>${esc(r.name)}</h2>
    <p>${date(r.turn)} · ${r.style}${r.signature||r.maker?' · By '+esc(r.signature||r.maker):''}</p>
    ${r.heirloom?row('signature-archive:'+s.releases.indexOf(r),'The second signature',esc(r.heirloom.heir)+' &amp; '+esc(r.heirloom.maker)+' · Compare their pours',icon('journal')):''}
    ${r.louise?`<article class="family-memory">Louise’s last case<small>${r.louise.hold?r.louise.settled?'Six for Adèle · '+money(r.louise.thanks)+' included':'Six bottles waiting for Louise':'The merchant took the whole vintage'}</small></article>`:''}
    ${r.adel?`<article class="family-memory">Adèle’s ${r.adel.brussels?'Brussels':'local'} order · Visit ${r.adel.visit}<small>${esc(r.adel.request)} · ${money(r.adel.bonus)} extra included in the sale</small></article>`:''}
    ${r.inspiration?`<article class="family-memory">Inspired by ${esc(r.inspiration.label)} · ${r.inspiration.fit}% match<small>${esc(r.inspiration.notes)}</small></article>`:''}
    ${r.tribute?`<article class="family-memory">Lucie’s recipe · ${r.tribute.match}% match<small>Marie’s notes · ${r.sources.map(b=>b.liters/(r.tribute.large?40:10)+' × '+fmtId(b.id)).join(' + ')}</small></article>`:''}
    ${(r.letters||[]).map(l=>`<article class="family-memory">${esc(l.text)}<small>${esc(l.author)} to ${esc(l.recipient)} · ${date(l.turn)}</small></article>`).join('')}
    <div class="stats"><span>${r.score}/100<small>Release score</small></span><span>${sign(r.rep+(patron?.rep||0))}<small>Reputation</small></span></div>
    ${patron?`<h3>From ${patron.person} · +${money(patron.bonus)}</h3><blockquote>${patron.reply}</blockquote>`:`<blockquote>${esc(r.note||r.notes)}</blockquote>`}
    ${r.note?`<p>Laid down ${date(r.bottled)} · ${r.baseScore}/100 at bottling</p>`:''}
    <p>${message?(patron?esc('Delivered '+r.bottles+' bottles for '+money(r.price+patron.bonus)+' in total.'):esc(message)):r.sources.map(b=>fmtId(b.id)+' · '+b.liters+' L of '+b.batch).join(' + ')}</p>
    ${message&&calling(s)?row('adele','A visitor from Brussels','Adèle wants to try your beer.',icon('bell')):''}
    ${foot(message?act('journal:1','Releases'):act('recall:'+s.releases.indexOf(r),'Try these pours'),act('close',locationIndex()>0?'Back to the room':'Back to cellar','gold'))}`,{art:'star',inspect:7})
}
function family(){
  const f=sim.legacy(s)
  return `${row('family','Family portraits','Switch people, spend points and assign seasonal work.',icon('family'))}
    ${passGame.link()}
    ${signatures.link('family')}
    ${row('morning-demo','Morning rounds','Try a morning at the family table',icon('summer'))}
    ${fold.link()}
    <h3>Generation ${f.generation} · ${esc(f.master)}</h3>
    <p>The family keeps its barrels, notes, reputation and savings when the keys change hands. Each cellar master can retire after fifteen years with a fully trained apprentice.</p>
    ${f.training?`<h2>${esc(f.heir)}</h2>
    ${f.lessons.map((t,i)=>'<div class="lesson '+(f.earned[i]?'complete':'')+'">'+(f.earned[i]?svg('check'):'○')+' '+t+'</div>').join('')}`:''}
    <p>${esc(f.status)}</p>
    ${foot(act('teaching',f.training?'Edit name':'Name an apprentice',f.training?'':'gold'),f.canPass?act('handover','Pass the keys','gold'):'')}`
}
function journal(tab=0){
  const pages=['Logbook','Releases','Guide','Family']
  const mem=s.orchardMemory
  const memory=mem?row('lea-memory','Léa’s tasting · '+fmtId(mem.id),esc(mem.target.label)+' · '+mem.after.fit+'% match · '+date(mem.turn),icon('cherry')):''
  const content=tab===3?family():tab===0?rounds.link()+nightLink()+signatures.link('journal')+memory+caseDesk.link('journal')+supper.link()+(s.regular?.visits?row('album','Family album','Keep photographs of your brewery',icon('camera'),'world-only')+row('adele','Adèle · '+s.regular.total+' bottles',calling(s)?'Here for a new order':'Back in '+date(s.regular.due),icon('bell')):'')+history(s.log):tab===1?storageRow()+(s.releases.map((r,i)=>`
    <button class="ticket" data-a="archive:${i}">${icon('star')}<div>${line(esc(r.name)+' · '+r.score+'/100',date(r.turn)+' · '+r.style+' · '+money(r.price+(r.commission?.bonus||0)))}
    <p>${r.tribute?'Lucie’s recipe · '+r.tribute.match+'% match<br>':''}${r.sources.map(b=>fmtId(b.id)+' '+b.liters+' L ('+age(b.age)+')').join(' + ')}</p></div>${svg("arrow")}</button>`).join('')||'<p>Your first bottle release will be recorded here.</p>'):`
    <p>You’ve inherited a farmhouse, four vintages and two empty barrels. Make a 95-point beer and earn 100 reputation to become a destination for beer lovers.</p>
    <h3>Three glasses</h3>
    <p>Tap your portrait. Play as Henri, Émile or Marie. Taste a barrel together to earn your first craft points. Visit a portrait to learn skills and choose seasonal work. Your work and letters stay in this family even after you hand over the keys.</p>
    <h3>In the cellar</h3>
    <p>Drag to look around. Pinch or scroll to zoom. Choose Walk to explore the brewery. Follow the long aisle through the arch for the bottle room. Use the left stick to move and the right to look around. Drag anywhere in the room to turn. On a keyboard use WASD, arrow keys and Page Up or Page Down. The Map lets you jump to any room. Find all four keepsakes to unlock Lucie’s Vigil. Tap a barrel to taste, give it a name or read its history. The numbered barrels hold the family’s stock. The unmarked side racks are part of the cellar furnishings.</p>
    <p>Choose Taste as to hear the current family member’s first impression. Taste again reveals the finish immediately. Three glasses lets you compare opinions. Use Set reminder to mark a future visit with a chalk star. The pencil adds a nickname to the barrel.</p>
    <h3>Market lane</h3><p>Walk through the green taproom door. Pick ripe fruit for Léa when the harvest comes. Adèle remembers your first glass. Serve her a blend to unlock a camera. Earn a second order and she can introduce you to a Brussels café.</p>
    <h3>Village life</h3>
    <p>Read a letter each winter and meet its request by autumn to earn a bonus. Try the café’s blind tasting once a season. Match the clue to one of your own casks.</p>
    <h3>One night, two stories</h3>
    <p>Brew on winter nights and early autumn frosts. Fill two barrels with one brew to see how differently they age.</p>
    <h3>The art of the blend</h3>
    <p>Combine one-, two- and three-year-old or older beer for a gueuze. Start with 01, 02 and 03. Adjust the measures to balance the flavors. Exceptional barrels can shine alone.</p>
    <p>Pin a trial, change the measures, then swap to compare. Pale ticks mark the pinned flavours. In Releases, choose a past bottle to try its measures with the stock you have today.</p>
    <h3>In the bottle</h3><p>The merchant pays immediately. Keep a batch on your own rack and you can open it in a year. Most improve, a few fade. Check the bottle room from Cellar.</p>
    <h3>A working farm</h3>
    <p>Each season costs ${money(sim.overhead)}. Sell bottles through Blend or work at the market. Check the orchard in summer and autumn. Keep some cash for the next coolship night.</p>`
  show('Journal',`<div class="tabs">${pages.map((name,i)=>act('journal:'+i,name,i===tab?'chosen':'')).join('')}</div>${content}`,{art:'journal'})
}
function finances(){
  const earned=s.releases.reduce((n,r)=>n+r.price+(r.commission?.bonus||0),0)
  const best=Math.max(0,...s.releases.map((r,i)=>r.score))
  show('Brewery ledger',`
    <div class="stats"><span>${icon('coins')}${money(s.cash)}<small>Cash on hand</small></span><span>${icon('star')}${s.rep}/100<small>Reputation</small></span></div>
    <p>Seasonal upkeep is ${money(sim.overhead)}. A better reputation lifts your bottle prices.</p>
    <h3>${s.releases.length} releases · ${money(earned)} in sales</h3>
    <p>${best?'Best score so far — '+best+'/100.':'Try a release from the blending bench.'}</p>
    ${storageRow()}
    ${foot(act('journal:1','Releases'),act('market','Visit market','gold'))}`,{art:'coins'})
}
function calendar(confirm=false){
  show(confirm?'Next season':date(),`
    <h2>${date()} · ${s.weather}</h2>
    ${s.orchardPromise?orchardLink():''}
    <p>${s.offer?'The offer from Léa’s orchard expires this season.':sim.canBrew(s)?'It’s cool enough to brew tonight.':'A quiet season for tasting and blending.'}</p>
    <div class="ticket">${icon('time')}${line(date(s.turn+1),'Three months pass in every barrel. Upkeep costs '+money(sim.overhead)+'.')}</div>
    ${s.regular&&s.turn+1===s.regular.due?'<p>Adèle is coming back from Brussels next season.</p>':''}
    ${s.regular&&calling(s)?row('adele','Adèle is waiting','She can stay another season.',icon('bell')):''}
    ${pending(s).filter(b=>b.promise.due<=s.turn+1).map(b=>row('read-note:'+b.id,'Letter for '+esc(s.house.people[b.promise.to].name),fmtId(b.id)+' · '+(b.promise.due>s.turn?'Ready next season':'Ready to open'),icon('mail'))).join('')}
    ${s.house.people.some(p=>p.duty)?row('family','Family work',s.house.people.filter(p=>p.duty).map(p=>esc(p.name)+(p.duty===1?' · +Fr 10':' · Study')).join(' / '),icon('family')):''}
    ${s.barrels.filter(b=>b.remind<=s.turn).map(b=>row('cask:'+b.id,'Taste '+bName(b),'Your reminder for '+date(b.remind),icon('cellar'))).join('')}
    ${s.turn===current(s).due&&!current(s).done?row('letter','Last call for '+current(s).signed,'The next letter arrives in winter.',icon('mail')):''}
    ${s.rackVisit?.due<=s.turn?row('rack-shift','Pickup day','The neighbours can wait if you need another season.',icon('blend')):s.rackVisit?'<p>The neighbours will collect six cases next season.</p>':''}
    ${sim.storage(s).lots.some(l=>l.due===s.turn+1)?'<p>A batch will be ready in the bottle room.</p>':''}
    ${s.cash<sim.overhead?'<p class="warning">'+(s.worked?'You’ll carry a small debt into next season.':'You’ll earn Fr 170 helping at a neighboring farm first.')+'</p>':''}
    ${foot(act('close','Stay here'),act('next','Advance to '+sim.seasons[(s.turn+1)%4],'gold'))}`,{art:'time'})
}
function tools(){
  show('Your brewery',`
    <div class="split"><h3>${date()}</h3><b>${money(s.cash)} · ${s.rep}/100</b></div>
    ${nightLink()}
    ${row('games','Game modes','Road to Brussels, free walk and more',icon('map'))}
    ${row('cellar','Cellar','Taste your beer or check the bottle room',icon('cellar'))}
    ${row('brew','Brew','Cold nights and the coolship',icon('brew'))}
    ${row('blend','Blend','Make a new beer and sign the label',icon('blend'))}
    ${row('market','Market','Customers, letters and seasonal fruit',icon('market'))}
    ${row('journal','Journal','Releases, family album and brewing guide',icon('journal'))}
    ${row('finances','Ledger','Sales and the cost of keeping the doors open',icon('coins'))}
    ${row('flight','Blind tasting','Test your palate in the café',icon('flight'))}
    ${foot(act('settings','Settings'),act('close','Back','gold'))}`,{art:'key'})
}
function settings(){
  show('Settings',`
    ${nightLink()}
    ${row('games','Game modes','Road to Brussels, free walk and more',icon('map'))}
    ${row('practice-glass','The second glass','Practise at barrel 04 · Keeps your story',icon('flight'))}
    ${row('restart','Begin a new game','Choose a character · Keeps your breweries',icon('key'))}
    ${row('layout',s.guided?'Show all controls':'Simplify controls',s.guided?'Put all tools on the main screen':'Keep one activity in focus',icon('cellar'))}
    ${row('last-bottle','The Last Bottle','Henri & Marie · The lost family beer',icon('key'),'world-only')}
    ${row('opening','Three winters','Pour your first glass · Keeps your save',icon('ace'))}
    ${farms().map((k,i)=>{
      const f=saved(k),label=f.releases?.[0]?.name
      const tag=k===primary?'Return to original brewery':k===other?'Open second brewery':'Open brewery '+k.split('-').pop()
      return row('switch-farm'+(i?':'+i:''),tag,esc(label||who(sim.restore(f)).name)+' · '+date(f.turn),icon('door'))
    }).join('')}
    ${row('first-day','First Day','Play the new game walkthrough · Keeps your save',icon('walk'),'world-only')}
    ${row('tour','Opening film','25 seconds · A guide to the brewery',icon('film'),'tour-link')}
    ${row('map','Brewery map','Find the bottle room and Market lane',icon('map'),'world-only')}
    ${row('audio','Sound & music',sound?'On':'Off')}
    ${row('motion','Camera transitions & effects',moving?'On':'Off')}
    ${graphicsPicker()}
    ${row('reset-view','Center camera','Return to the main view.')}
    ${row('guide','Field guide','Playing Coolship')}
    <p>Progress saves automatically in this browser.</p>
    ${row('reset-farm','Reset free play','Erase this brewery and return to a fresh rack.',icon('cellar'))}`,{art:'journal'})
}
function commit(){render();save()}
function toggleSound(){
  sound=setSound(!sound)
  if(sound)play('open')
  if(!day.active&&!night.active&&!story.active&&!frost.active&&!ocean.active&&!reserve.active&&!feast.active&&!grove.active&&!twins.active&&!rescue.active&&!valley.active&&!cafe.active&&!mystery.active&&!benchNight.active&&!quiet.active)render()
}
const ui={game:()=>s, close,history,toggleSound,sound:()=>sound, moving:()=>moving,$,show,esc,act,foot,row,line,fmtId,ageLabel,profile,sign,money,date,commit,play,celebrate,toast,icon}
const visits=guest({...ui,trialFresh})
const garden=orchard({...ui,harvestWarning})
const photos=darkroom({...ui,capture,stopWalk,slot:()=>key})
const town=village({...ui,trialFresh,caseLink:(...args)=>caseDesk.link(...args)})
const book=familyBook({...ui,succession:()=>passGame.link(),legacy:()=>signatures.link('kin')})
const tasting=blending({...ui,trialFresh,hasBottles:()=>watch.bottles,racks:town.racks,warning:book.notes.warning})
const fold=familyFold({...ui,review:tasting.review})
const tour=journeys(ui)
const movie=intro({sound:()=>sound})
const day=firstDay({...ui,renderWorld,sound:()=>sound,foundAce(){
  collect(s,3)
  commit()
  play('discovery')
  tour.memory(3)
}})
function changeFarm(k,state){
  close()
  key=k
  s=sim.restore(state)
  try{localStorage.setItem(slot,key)}catch{}
  remember('farm')
  explore(false)
  commit()
}
const night=opening({...ui,renderWorld,review:tasting.review,follow:day.afterParty,sound:()=>sound,hasFarm:()=>hasFarm,
  full:()=>hasFarm&&!!saved(alternate()),
  adopt:state=>changeFarm(hasFarm?alternate():key,state)})
const teacher=handover(ui)
const supper=secondOrder(ui)
// A story sample can be tasted here. Only the current free-play brewery
// can review a release. Never adopt the story or fast-forward a night.
function trialSlot(state){
  return state===s&&hasFarm&&!story.active&&!day.active&&!night.active&&!s.brewNight?key:null
}
const watch=nightRoom({...ui,displayNightBottles,stopWalk,trialSlot,trialFresh,
  refreshDawn:()=>tableUI.refreshBadge(),
  soloPage:()=>{
    const {visits,rows}=today()
    return (!visits.length&&rows.length===1&&rows[0].id==='watch')?back=>rounds.open(false,back,true):null
  },
  updateRack(active){
    activeNight=active
    const old=$('#oak-tag')?.dataset.phase,tag=liveTag()
    setRackTag(s,tag)
    if(old!==tag?.phase&&tag&&panel.open&&panel.querySelector('[data-a="visit-thread"]'))thread.read()
  },
  tagged(id){return liveTag()?.id===id&&!document.body.classList.contains('fallback')},
  findTag(){
    if(startMenu.active)startMenu.clear()
    clearRoute()
    render()
    thread.find()
  },
  goToHarvest(place){
    if(startMenu.active)startMenu.clear()
    clearRoute()
    render()
    if(place==='calendar')calendar(true)
    else market()
  },
  reviewTrial(state,mix,target,exit){
    if(!trialSlot(state)||!trialFresh())return false
    exit()
    if(startMenu.active)startMenu.clear()
    clearRoute()
    render()
    tasting.review(mix,target.label+' · House blend',target)
    return true
  },
  visitTray(){
  if(startMenu.active)startMenu.clear()
  if(story.active)story.leave()
  clearRoute()
  tour.go(0,[4.91,2.78,-.343,-.69])
}})
function savedCellar(){
  try{
    const screen=JSON.parse(localStorage.getItem('coolship-journey-1'))?.screen
    const last=JSON.parse(localStorage.getItem('coolship-last-bottle-1'))?.s
    if(last&&(screen==='story'||!hasFarm))return last
  }catch{}
  return s
}
const story=legacyWalk({...ui,watch,renderWorld,sound:()=>sound,hasFarm:()=>hasFarm,
  onPauseExit:()=>startMenu.picker(),
  full:()=>false,
  adopt:state=>{
    if(state.originHero!=null){
      state.guided=true
      state.guidance='skill'
    }
    changeFarm(hasFarm?vacancies():key,state)
    if(state.guidance)queueMicrotask(teacher.arrive)
  }})
function clearRoute(){
  if(location.hash)try{window.history.replaceState(null,'',location.pathname+location.search)}catch{}
}
function finishNight(msg){
  result('First light',msg,'brew','<p>After a night in the coolship, your share of the brew is in oak. Come back in spring to see what has changed.</p>')
}
// One transaction per confirmed brew. The time outside the app counts too.
function farmNight(){
  const pending=s.brewNight
  if(!pending)return false
  const finish=()=>{
    delete s.brewNight
    if(!document.body.classList.contains('fallback'))resumeAt({room:pending.home.room,station:pending.home})
    commit()
    finishNight(pending.message)
  }
  close()
  if(document.body.classList.contains('fallback'))finish()
  else{
    explore(true,2,valvePose)
    transfer({...ui,night:pending},finish)
  }
  return true
}
const panReplayKey='coolship-loft-replay'
function replayNight(start=Date.now()){
  if(location.hash==='#coolship')try{sessionStorage.setItem(panReplayKey,String(start))}catch{}
  transfer({...ui,night:{start}},()=>{
    try{sessionStorage.removeItem(panReplayKey)}catch{}
    toast('A winter night in the loft · Replay only')
  },true)
}
function enterFarm(){
  render()
  if(!farmNight())teacher.arrive()
}
const startMenu=welcome({...ui,story,watch,openWatch:()=>watch.open(savedCellar()),hasFarm:()=>hasFarm,enterFarm,sound:()=>sound,svg})
const thread=redThread({...ui,renderWorld,liveTag,
  done(){
    const direct=location.hash==='#red-thread'
    if(direct)clearRoute()
    render()
    if(direct)startMenu.landing()
  },
  visit(t){
    if(!trialSlot(s)||!trialFresh())return toast('Your brewery changed. Reload to read this tag.')
    const isNight=t.phase==='night'||t.phase==='dawn'
    watch.open(s,isNight?t.id:undefined,{onClose:render,memory:t.phase==='memory',orchardTrip:!isNight&&t.phase!=='memory'})
  }})
const tableUI={...ui,stopWalk,
  fresh:state=>!!trialSlot(state)&&trialFresh(),
  exitDemo(){clearRoute();render();startMenu.landing()},
  refreshBadge(){
    if(frost.active||ocean.active||reserve.active||feast.active||grove.active||twins.active||rescue.active||valley.active||cafe.active||mystery.active||benchNight.active||circuit.active||quiet.active||bar.active||passGame.active||rackGame.active||hands.active||rush.active||rain.active||doors.active||lease.active||road.active)return
    if(rounds.active)return rounds.wake()
    if(!story.active&&!night.active&&!day.active&&!thread.active&&!watch.active&&!startMenu.active&&!document.body.classList.contains('pouring'))render()
  },
}
const signatures=secondSignature({...tableUI,
  review(mix,r){
    const signed=r.heir+' & '+r.maker
    tasting.review(mix,r.label.slice(0,32)+' · Reprise',{
      pair:[r.heir,r.maker],measures:{...mix},
      label:r.label,profile:r.profile,fruit:r.fruit,notes:signed+' · '+r.trial.notes
    })
  }
})
const caseDesk=louise({...tableUI,
  visitTable:()=>supper.actions.supper(),
  lesson:()=>signatures.canStart(),
  openLesson:()=>signatures.actions['signature-start']()
})
function today(){
  return morningState(hasFarm&&!s.brewNight&&!s.guidance?s:null,activeNight,Date.now(),watch.latest)
}
const rounds=morningRoom({...ui,state:today,stopWalk,fresh:trialFresh,refresh:render,
  nightName:()=>activeNight?.pair?.label||activeNight?.batch,
  myCask(back){
    close()
    if(location.hash==='#morning')clearRoute()
    watch.open(savedCellar(),4,{onClose:back})
  },
  visit(id,opts){
    if(id==='resume')watch.open(savedCellar(),undefined,{onClose:opts.back})
    if(id==='watch')watch.open(opts.demo?.farm??savedCellar(),undefined,{rounds:opts,onClose:opts.back})
    if(id==='case')caseDesk.morning(opts)
    if(id==='signature')signatures.morning(opts)
  }
})
const landing=()=>{clearRoute();render();startMenu.landing()}
const frost=frostRoom({...ui,svg,stopWalk})
const ocean=oceanRoom({...ui,svg,stopWalk})
const reserve=reserveRoom({...ui,svg,stopWalk})
const feast=feastRoom({...ui,svg,stopWalk})
const grove=groveRoom({...ui,svg,stopWalk})
const twins=twinRoom({...ui,svg,stopWalk})
const rescue=rescueRoom({...ui,svg,stopWalk})
const valley=valleyRoom({...ui,icon,svg,stopWalk})
const cafe=rosaRoom({...ui,svg,stopWalk})
const mystery=lostRoom({...ui,svg,stopWalk})
const benchNight=shiftRoom({...ui,svg,stopWalk})
const circuit=bottleRoom({...ui,svg,stopWalk})
const quiet=quietVisit({...ui,svg,renderWorld})
const bar=barRoom({...ui,svg,stopWalk})
const passGame=passRoom({...ui,svg,stopWalk,trialFresh,slot:()=>key})
const rackGame=rackRoom({...ui,svg,stopWalk,trialFresh,slot:()=>key,focusRack:i=>tour.go(0,[houseX[i],43.66,Math.PI,-.115])})
bindRackTaps(bay=>{
  if(story.active||day.active||night.active||thread.active||watch.active||photos.active||frost.active||ocean.active||reserve.active||feast.active||grove.active||twins.active||rescue.active||valley.active||cafe.active||mystery.active||benchNight.active||circuit.active||quiet.active||bar.active||passGame.active||rackGame.active||document.body.classList.contains('pouring'))return
  const item=rackContents(s,bay)
  play('tap')
  if(typeof item==='number')town['inspect-lot'](item)
  else if(item==='build'&&bay===(s.racks||1))town.build()
  else if(item==='guests'||(item==='empty'&&!s.rackVisit))rackGame.open(town.racks,false)
  else town.racks()
})
const hands=handsRoom({...ui,svg,stopWalk})
const rush=rushRoom({...ui,svg,stopWalk,cellar:()=>saved(key)})
const rain=rainRoom({...ui,svg,stopWalk})
const doors=doorsRoom({...ui,svg,stopWalk})
const lease=leaseRoom({...ui,svg,stopWalk})
const road=roadRoom({...ui,svg,stopWalk,hasFarm:()=>hasFarm,resumeGrove:grove.resume,resumeTwins:twins.resume,resumePass:passGame.resume,resumeRun:circuit.resume,resumeQuiet:quiet.resume,resumeBar:bar.resume,chooseMode(id){
  location.hash=({jo:'#jos-winter',weekend:'#open-cellar',frost:'#first-frost',grove:'#cherry-trees',twins:'#two-barrels',valley:'#valley',run:'#bottle-run',quiet:'#quiet-years',bar:'#changing-bar',pass:'#pass-it-on',hands:'#many-hands',rush:'#saturday-rush',rain:'#harvest-before-rain',doors:'#open-doors',lease:'#save-the-farm',walk:'#cellar',story:'#start',night:'#night-cellar',farm:'#brewery'})[id]
}})
const actions={
  games:()=>{close();road.open('modes',render)},
  brussels:()=>{close();road.open('tour',render)},
  morning:()=>{close();rounds.open(false,render)},
  'morning-demo':()=>rounds.open(true),
  ...signatures.actions,
  ...caseDesk.actions,
  'thread-demo':()=>{close();thread.start()},
  'oak-tag':thread.read,'visit-thread':thread.visit,'find-thread':thread.find,
  lea:()=>watch.open(s,undefined,{orchardTrip:true,onClose:()=>{render();if(panel.open)market()}}),
  'lea-demo':()=>watch.open(s,undefined,{orchardDemo:true}),
  'lea-memory':()=>watch.open(s,undefined,{memory:true,onClose:()=>{render();if(panel.open)journal()}}),
  'fair-blend':()=>watch.open(s,undefined,{fair:true}),
  'match-bottle':()=>watch.open(s,undefined,{matching:true}),
  ...teacher.actions,...fold.actions,...supper.actions,tools,
  watch:id=>watch.open(s,id,{onClose:()=>{render();if(panel.open){if(id)cask(id);else cellar()}}}),
  chalk:id=>signBarrel({barrel:barrel(id),save:()=>{commit();cask(id)},play}),
  layout:()=>{s.guided=!s.guided;commit();close()},
  'last-bottle':()=>story.start(),
  serve:night.serve,party:day.afterParty, opening:()=>night.start(),
  'switch-farm':(idx=0)=>{const k=farms()[idx]; if(k){changeFarm(k,saved(k));if(!farmNight())teacher.arrive()}},
  ...tour, ...book.actions,...visits.actions,...garden.actions,...photos.actions,
  'first-day':day.start,
  nominate:i=>show('Choose a successor?',`<p>Teach ${esc(s.house.people[i].name)} the three lessons. You can keep playing everyone when the keys change hands.</p>${foot(act('kin:'+i,'Go back'),act('mentor:'+i,'Begin lessons','gold'))}`,{art:'key'}),
  mentor:i=>{sim.apprentice(s,s.house.people[i].name);commit();journal(3)},
  tour:()=>{close();explore(false);movie.start()},
  'spot-valve':()=>replayNight(),
  'spot-shelf':()=>watch.open(s,undefined,{archive:true,onClose:render}),
  'see-fill':()=>{tour.go(2,valvePose);replayNight()},
  'start-brew':()=>brew(0),'spot-brew':()=>brew(0), 'spot-flight':()=>flight(s,ui),
  'spot-letter':town.letter,'spot-racks':town.racks,'spot-archive':()=>journal(1),'spot-blend':()=>tasting.actions.blend(),'spot-corker':()=>tasting.actions.blend(),
  'pass-demo':()=>{close();passGame.open(book.actions.family)},
  'pass-lesson':()=>{close();passGame.open(book.actions.family,true)},
  'rack-shift':()=>{close();rackGame.open(town.racks,false)},
  ...town, ...tasting.actions,
  flight:()=>flight(s,ui), guess:i=>guess(s,i,ui),
  walk:()=>explore(true), return:()=>{close();explore(false)},
  close, cellar, cask, rename, drain, brew, market, journal, settings, finances,
  'practice-glass':()=>{close();location.hash='second-glass'},
  teaching:()=>show('Your apprentice',`<label>Name<input id="name" maxlength="32" placeholder="Who will learn from you?" value="${esc(sim.legacy(s).heir)}"></label>
    ${s.house.passLessons?.filter(l=>l.generation===s.family.generation&&l.heir===-1).map(l=>'<p>'+esc(l.name)+' belongs to '+esc(l.to)+'. A different apprentice won’t inherit this lesson.</p>').join('')||''}
    <p>Share the work of brewing, tasting and blending. Your apprentice can take over once they have learned all three.</p>${foot(act('enroll','Save apprentice','gold'))}`,{back:'journal:3'}),
  enroll:()=>{sim.apprentice(s,$('#name').value);commit();journal(3)},
  handover:()=>show('Pass the keys?',`<p>${esc(sim.legacy(s).heir)} will become the new cellar master. All family members stay playable. The transfer of the keys is permanent.</p>${foot(act('journal:3','Keep working'),act('inherit','Pass the keys','gold'))}`),
  inherit:()=>{const msg=sim.succeed(s);explore(false);commit();result('A new generation',msg,'journal')},
  guide:()=>journal(2),calendar:()=>calendar(),advance:()=>calendar(true),
  sound:toggleSound,audio:()=>{toggleSound();settings()},
  motion:()=>{moving=!moving;commit();settings()},
  'reset-view':()=>{explore(false);resetView();close()},
  history:id=>show('Barrel '+num(id),history(barrel(id).history),{back:'cask:'+id,inspect:id}),
  named:id=>{
    const b=barrel(id)
    const name=$('#name').value.trim(),memo=$('#memo').value.trim()
    if(b.name!==name)b.history.unshift(date()+' · '+(name?'Named “'+name+'”.':'Nickname removed.'))
    if(memo && b.memo!==memo)b.history.unshift(date()+' · My note — '+memo)
    b.memo=memo
    b.name=name
    commit();cask(id)
  },
  sample:id=>{
    const again=glass(s,barrel(id))
    if(!again){sim.sample(s,id);commit()}
    cask(id,again)
  },
  reminder:setReminder,
  revisit:code=>{const id=Math.floor(code/10);sim.revisit(s,id,code%10);commit();cask(id)},
  drained:id=>{const msg=sim.drain(s,id);commit();close();toast(msg)},
  recipe:i=>{recipe=i;refreshBrew()},
  toggle:id=>{selected=selected.includes(id)?selected.filter(n=>n!==id):[...selected,id];refreshBrew()},
  brewed:()=>{
    if(s.brewNight)return farmNight()
    const msg=sim.brew(s,selected,recipe)
    if(!document.body.classList.contains('fallback')){
      s.brewNight={start:Date.now(),home:station(),name:sim.brews[recipe].name,message:msg}
    }
    commit()
    if(!farmNight())finishNight(msg)
  },
  work:()=>{const msg=sim.sideWork(s);commit();market();toast(msg)},
  fruit:id=>show(s.offer.name,`<p>Add fruit from Léa’s orchard to ${barrel(id).liters} L in ${bName(barrel(id))}? This changes the entire barrel.</p>
    ${harvestWarning(id)}
    ${foot(act('market','Go back'),act('harvest:'+id,'Buy fruit · '+money(fruitCost(s)),'gold'))}`,{art:'cherry'}),
  harvest:id=>{const msg=sim.harvest(s,id);commit();cask(id);toast(msg)},
  archive:i=>celebrate(s.releases[i]),
  next:()=>{
    sim.advance(s)
    commit();close()
    const ready=sim.storage(s).lots.find(l=>l.due===s.turn)
    const due=s.barrels.find(b=>b.remind===s.turn)
    const basket=orchardStatus(s)
    const news=s.rackVisit?.due===s.turn?'The neighbours are here for six cases. Visit the bottle room.':basket?.phase==='ready'?'Léa has '+basket.fruit.toLowerCase()+' for '+fmtId(basket.id)+'.':
      basket?.phase==='taste'?'Taste '+fmtId(basket.id)+' with Léa.':s.regular?.due===s.turn?'Adèle is back. Look for her in Market lane.':due?'You wanted to taste '+(due.name||'barrel '+fmtId(due.id))+' today.':ready?'“'+ready.name+'” is ready in the bottle room.':s.turn%4===0?'A letter from '+current(s).signed+' has arrived.':s.offer?'Léa has '+s.offer.name.toLowerCase()+'.':s.weather+'. Time to taste the cellar.'
    toast(date()+' · '+news)
  },
  restart:()=>{clearRoute();startMenu.picker()},
  'reset-farm':()=>show('Reset this brewery?',`<p>Starting over erases your current barrels, releases and journal. This cannot be undone.</p>
    ${row('first-day','First Day','Try the opening without erasing your game.',icon('walk'),'world-only')}
    ${foot(act('settings','Cancel'),act('new','Start over','danger'))}`),
  new:()=>{s=sim.newGame();remember('farm');explore(false);resetView();commit();close()}
}
function refreshBrew(){
  const scroll=panel.querySelector('section').scrollTop
  brew()
  panel.querySelector('section').scrollTop=scroll
}
const sounds={letter:'open',deliver:'release','open-lot':'release','send-lot':'release',keep:'pour',pin:'open',swap:'pour',close:'close',release:'release',next:'advance',brewed:'brew',harvest:'pour',sample:'pour',drained:'pour',cask:'open'}
document.addEventListener('click',e=>{
  const button=e.target.closest('button[data-a]')
  if(!button || button.disabled)return
  const [a,id]=button.dataset.a.split(':')
  const param=id??button.dataset.id
  try{
    if(thread.active)return thread.handle(a,Number(param))
    // A chapter borrows the world, never the brewery's keepsake progress.
    if(a==='relic'&&(story.active||day.active||document.body.classList.contains('pouring'))){
      if(day.seekingAce&&id==='3')return day.handle('day-touch')
      return tour.glimpse(Number(id),story.active)
    }
    if(story.active||document.body.classList.contains('pouring'))return
    if(day.active)return day.handle(a,Number(param))
    const person=who(s),before=level(person)
    actions[a](param!==undefined?Number(param):a==='brew'?0:undefined)
    if(a==='ad-send')teacher.sale()
    if(person===who(s)&&level(person)>before){
      play('discovery')
      const reward=person.name+' · Level '+level(person)+' · Craft point earned'
      const line=(a==='ad-send'||a==='supper-send')&&panel.querySelector('.ad-earned')
      if(line)line.textContent=reward
      else toast(reward)
    }
    if(!['go','visit','relic','tour','hint'].includes(a))play(sounds[a]||'tap')
  }catch(err){
    if(err instanceof TypeError||err instanceof ReferenceError)console.error(err)
    toast(err.message);play('error')
  }
})
panel.addEventListener('input',e=>{
  if(day.active)return day.input(e.target)
  if(e.target.matches('.range input[type=range][data-id]')){
    tasting.pour(e.target.dataset.id,Number(e.target.value))
  }
})
panel.addEventListener('cancel',e=>{e.preventDefault();close()})
panel.addEventListener('click',e=>{
  if(e.target===panel) {
    const r=panel.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
  }
})

window.addEventListener('keydown',e=>{
  if(frost.active||ocean.active||reserve.active||feast.active||grove.active||twins.active||rescue.active||valley.active||cafe.active||mystery.active||benchNight.active||circuit.active||quiet.active||bar.active||passGame.active||rackGame.active||hands.active||rush.active||rain.active||doors.active||lease.active||road.active||rounds.active||caseDesk.active||signatures.active)return
  if(document.body.classList.contains('pouring'))return
  if(photos.active)return
  if(startMenu.active||teacher.active)return
  if(story.active){if(e.key==='Escape')story.escape();return}
  if(night.active){if(e.key==='Escape')night.leave();return}
  if(e.repeat||panel.open||document.body.classList.contains('watching')||document.body.classList.contains('fallback'))return
  if(day.active){
    if(e.code==='Escape')day.leave()
    return
  }
  if(thread.active){if(e.key==='Escape'&&!$('#thread-tap'))thread.leave();return}
  if(e.code==='KeyM')tour.map()
})
function openWalkLink(){
  if(photos.active)photos.leave()
  if(story.active&&location.hash==='#last-bottle')return true
  endTransfer()
  if(location.hash==='#last-bottle'){
    if(day.active)day.leave()
    if(night.active)night.leave()
    if(document.body.classList.contains('watching'))$('#skip').click()
    if(!story.active)story.start()
    return true
  }
  if(story.active)story.leave()
  if(location.hash==='#second-glass'){
    if(day.active)day.leave()
    if(night.active)night.leave()
    if(document.body.classList.contains('watching'))$('#skip').click()
    story.practice()
    return true
  }
  if(location.hash==='#opening-night'){
    if(day.active)day.leave()
    if(document.body.classList.contains('watching'))$('#skip').click()
    if(!night.active)night.start()
    return true
  }
  if(night.active)night.leave()
  const aisle=location.hash==='#cellar'
  const destination=({'#street':'street','#adele':'adele','#orchard':'orchard','#bottle-room':'bottle-room','#taproom':'taproom','#coolship':'attic','#cellar-key':'key'})[location.hash]
  if(!aisle&&!destination&&location.hash!=='#first-day')return false
  if(document.body.classList.contains('fallback')){
    if(destination==='adele'){visits.actions.adele();return true}
    if(destination==='orchard'){garden.actions.orchard();return true}
    show(aisle?'Long cellar':destination?'Brewery walk':'First Day',`<p>The 3D walk needs WebGL 2. Try opening this link in Safari or Chrome. You can still play from the barrel rack here.</p>
      ${foot(act('close','Open the cellar','gold'))}`,{art:'walk'})
  }else{
    if(document.body.classList.contains('watching'))$('#skip').click()
    if(aisle||destination){
      if(day.active)day.leave()
      if(aisle)tour.aisle()
      if(destination==='key')tour.go(0,[-1.54,9.06,Math.PI-.24,-.05])
      if(destination==='street'||destination==='orchard')tour.street()
      if(destination==='orchard')garden.actions.orchard()
      if(destination==='adele'){tour.signboard();visits.actions.adele()}
      if(destination==='bottle-room')tour['bottle-room']()
      if(destination==='attic'){
        showLevel(0)
        tour.go(2,valvePose)
        let replay
        try{replay=Number(sessionStorage.getItem(panReplayKey))}catch{}
        if(replay&&Date.now()-replay<nightLength*1000)replayNight(replay)
      }
      if(destination==='taproom')tour.go(3,[1.93,-.81,-1.50,-.108])
    }else if(!day.active)day.start()
  }
  return true
}
function entry(){
  frost.leave(false)
  ocean.leave(false)
  reserve.leave(false)
  feast.leave(false)
  grove.leave(false)
  twins.leave(false)
  rescue.leave(false)
  valley.leave(false)
  cafe.leave(false)
  mystery.leave(false)
  benchNight.leave(false)
  circuit.leave(false)
  quiet.leave(false)
  bar.leave(false)
  passGame.leave(false)
  rackGame.leave(false)
  hands.leave(false)
  rush.leave(false)
  rain.leave(false)
  doors.leave(false)
  lease.leave(false)
  road.leave(false)
  rounds.leave(false)
  if(signatures.active)signatures.leave(false)
  if(caseDesk.active)caseDesk.leave(false)
  if(thread.active)thread.leave(false)
  if(watch.active)watch.close(false)
  if(teacher.active)teacher.dismiss()
  if(startMenu.active)startMenu.clear()
  if(s.brewNight&&!story.active&&location.hash==='#coolship'){farmNight();return}
  if(openWalkLink())return
  const gameMode=({'#jos-winter':'jo','#open-cellar':'weekend','#supper-table':'supper','#last-crossing':'crossing','#orchard-call':'cherries','#next-winter':'winterCase','#open-house':'taproom','#behind-the-barn':'timber','#first-frost':'frost','#across-the-ocean':'ocean','#family-reserve':'reserve','#long-table':'feast','#cherry-trees':'grove','#two-barrels':'twins','#leaking-cask':'rescue','#valley':'valley','#valley-tour':'valley-tour','#rosas':'rosas','#lost-blend':'lost','#bottling-night':'bottling','#bottle-run':'run','#quiet-years':'quiet','#changing-bar':'bar','#pass-it-on':'pass','#last-rack':'rack','#many-hands':'hands','#saturday-rush':'rush','#harvest-before-rain':'rain','#open-doors':'doors','#save-the-farm':'lease','#games':'modes','#brussels':'tour','#last-call':'last'})[location.hash]
  if(gameMode){
    if(day.active)day.leave()
    if(document.body.classList.contains('watching'))$('#skip').click()
    // Returning to the character screen can auto-resume the family story
    // and replace its saved camera position on a non-WebGL device.
    if(gameMode==='valley-tour'){
      close()
      const trip=valley.tour()
      if(trip)doors.open(()=>{location.hash='#valley'},trip)
      else location.hash='#valley'
    }
    else if(gameMode==='jo'){close();frost.open(()=>{location.hash='#across-the-ocean'},'taproom','jo')}
    else if(gameMode==='weekend'){close();frost.open(()=>{location.hash='#across-the-ocean'},'taproom','weekend')}
    else if(gameMode==='supper'){close();frost.open(()=>{location.hash='#across-the-ocean'},false,'supper')}
    else if(gameMode==='crossing'){close();frost.open(()=>{location.hash='#across-the-ocean'},false,'quay')}
    else if(gameMode==='cherries'){close();frost.open(()=>{location.hash='#across-the-ocean'},false,'orchard')}
    else if(gameMode==='winterCase'){close();frost.open(()=>{location.hash='#across-the-ocean'},'taproom',true)}
    else if(gameMode==='frost'||gameMode==='timber'||gameMode==='taproom'){close();frost.open(()=>{location.hash='#across-the-ocean'},gameMode==='taproom'?'taproom':gameMode==='timber')}
    else if(gameMode==='ocean'){close();ocean.open(()=>{location.hash='#family-reserve'})}
    else if(gameMode==='reserve'){close();reserve.open(()=>{location.hash='#long-table'})}
    else if(gameMode==='feast'){close();feast.open(()=>{location.hash='#cherry-trees'})}
    else if(gameMode==='grove'){close();grove.open(()=>{location.hash='#two-barrels'})}
    else if(gameMode==='twins'){close();twins.open(()=>{location.hash='#leaking-cask'})}
    else if(gameMode==='rescue'){close();rescue.open(()=>{location.hash='#valley'})}
    else if(gameMode==='valley'){close();valley.open(()=>{location.hash='#rosas'})}
    else if(gameMode==='rosas'){close();cafe.open(()=>{location.hash='#lost-blend'})}
    else if(gameMode==='lost'){close();mystery.open(()=>{location.hash='#bottling-night'})}
    else if(gameMode==='bottling'){close();benchNight.open(()=>{location.hash='#bottle-run'})}
    else if(gameMode==='run'){close();circuit.open(()=>{location.hash='#games'})}
    else if(gameMode==='quiet'){close();quiet.open(()=>{location.hash='#games'})}
    else if(gameMode==='bar'){close();bar.open(()=>{location.hash='#games'})}
    else if(gameMode==='pass'){close();passGame.open(()=>{location.hash='#games'})}
    else if(gameMode==='rack'){close();rackGame.open(()=>{location.hash='#games'})}
    else if(gameMode==='hands')hands.open(()=>{location.hash='#games'})
    else if(gameMode==='rush')rush.open(()=>{location.hash='#games'})
    else if(gameMode==='rain')rain.open(()=>{location.hash='#games'})
    else if(gameMode==='doors')doors.open(()=>{location.hash='#games'})
    else if(gameMode==='lease')lease.open(landing)
    else road.open(gameMode,landing)
    return
  }
  if(location.hash==='#morning'){
    if(day.active)day.leave()
    if(document.body.classList.contains('watching'))$('#skip').click()
    rounds.open(true,landing)
    return
  }
  if(!location.hash&&today().visits.some(v=>v.id!=='watch')){
    if(day.active)day.leave()
    rounds.open(false,landing)
    return
  }
  if(location.hash==='#second-signature'){
    if(day.active)day.leave()
    if(document.body.classList.contains('watching'))$('#skip').click()
    signatures.actions['signature-demo']()
    return
  }
  if(location.hash==='#last-case'){
    if(day.active)day.leave()
    if(document.body.classList.contains('watching'))$('#skip').click()
    caseDesk.actions['case-demo']()
    return
  }
  if(['#night-cellar','#night-rehearsal','#two-glasses','#family-table','#six-pours','#leas-promise'].includes(location.hash)||(!location.hash&&watch.due)){
    watch.open(savedCellar(),undefined,{orchardDemo:location.hash==='#leas-promise',fair:location.hash==='#six-pours',practice:location.hash==='#night-rehearsal',comparison:location.hash==='#two-glasses',family:location.hash==='#family-table',onClose:()=>{
      const {visits,rows}=today()
      if((location.hash==='#night-cellar'||!location.hash)&&(visits.some(v=>v.id!=='watch')||rows.length>1)){
        clearRoute()
        rounds.open(false,landing)
      }else landing()
    }})
    return
  }
  if(location.hash==='#red-thread'){
    if(day.active)day.leave()
    if(document.body.classList.contains('watching'))$('#skip').click()
    thread.start()
    return
  }
  if(location.hash==='#film'){movie.welcome();return}
  if(location.hash==='#brewery'){farmNight();return}
  if(day.active)day.leave()
  if(document.body.classList.contains('watching'))$('#skip').click()
  if(location.hash){clearRoute();startMenu.picker()}
  else startMenu.landing()
}
window.addEventListener('hashchange',entry)
render()
entry()
