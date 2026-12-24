import {rescueKey,dawnKey,publicTrips,newRescue,playRescue,readRescue,options,pours,
  readSample,sendSample,glassNotes,pickGlass,invitation,spareEarned,visitHost,adjacent} from './rescue.js'
import {valleyKey,readValley} from './valley.js'
import {readRosa,rosaKey,sameLot,fromMystery} from './rosa.js'
import {lostKey} from './lost-blend.js'
import {currentBottle} from './lost-room.js'
import {rescueStage} from './rescue-stage.js'
import './rescue-room.css'

const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
export const vintage=()=>readValley(read(valleyKey))?.origin.lot||readRosa(read(rosaKey))?.lot||fromMystery(read(lostKey),currentBottle())
const btn=(id,title,cls='',attrs='')=>'<button type="button" data-rescue="'+id+'" class="'+cls+'" '+attrs+'>'+title+'</button>'
const gold=(id,title)=>btn(id,title,'rc-gold')
const sub=t=>'<small>'+t+'</small>'
const talk=(title,t)=>'<div class="rc-talk"><h2>'+title+'</h2><p>'+t+'</p></div>'
const row=(...xs)=>'<div class="rc-row">'+xs.join('')+'</div>'
const label=g=>g.lot.name+' № '+g.lot.number
const path={
 cart:'M2 5h3l3 12h13 M9 17v2a1.5 1.5 0 1 0 .2 0 M19 17v2a1.5 1.5 0 1 0 .2 0 M9 4Q15 2 21 4v9q-6 2-12 0z M12 4v9m6-9v9',
 crate:'M2 4h20v16H2z M2 4l20 16M2 20L22 4M5 4v16M19 4v16',
 drip:'M12 2C10 6 5 11 5 15a7 7 0 0 0 14 0c0-4-5-9-7-13z M8 15q.5 3 3 3',
 young:'M6 5Q12 3 18 5Q22 12 18 19Q12 21 6 19Q2 12 6 5z M5 8h14M5 16h14M12 10v4M10 12h4',
 done:'M4 12l5 5L20 6',
 undo:'M7 4L2 9l5 5M2 9h12a6 6 0 0 1 0 12h-4'
}
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path[name]+'"/></svg>'
const num=(g,i)=>'№ '+g.numbers[i]
function search(g,selected,real){
  const c=selected<0&&g.spare?talk('Jan cleared a crate','That winter spare bought us time. Find the leak and Jan can still help once.'):selected<0?talk('Where’s that drip?',real?'Follow the spill. Walk with the pad, drag to turn or tap a cask to check it.':'Follow the spill to the leaking cask. Tap a number to check it.'):
    selected===g.other?talk(num(g,selected)+' · A loose tap','Jan’s young beer is seeping out. Look for a bigger spill.'):
    talk(num(g,selected)+' · Dry oak','The staves feel dry. Look for a stream running down the wood.')
  return c+row(...g.numbers.map((n,i)=>btn('look'+i,'№ '+n,i===selected?'rc-bright':'')))
}
function plan(g){
  return talk(label(g)+' is leaking','Rosa and Jan need 160 L from this batch. Roll the spare under № '+g.lot.number+'. Each push spills 10 L. No timer.')+
    row(btn('undo','Look again'),gold('roll','Get the cart'))
}
function grid(g){
  const moves=options(g)
  let html='<div class="rc-board" role="group" aria-label="Cart route. Tap the next space or drag the cart.">'
  for(let i=0;i<12;i++){
    const on=i===g.cart,crate=g.blocks.includes(i),leak=i===g.leak,young=i===g.other
    let tile='',aria='',a='',cls=''
    if(on){tile=icon('cart');aria='Cart';cls=' rc-cart'}
    else if(crate){tile=icon('crate');aria='Crate';cls=' rc-crate';a='lift'+i}
    else{
      if(leak){tile=icon('drip');aria='Leaking cask';cls=' rc-leak'}
      else if(young){tile=icon(g.patched?'done':'young');aria=g.patched?'Sealed cask':'Young beer';cls=' rc-young'}
      a='go'+i
    }
    if(i<4){aria+=' '+g.numbers[i];tile+='<b>'+g.numbers[i]+'</b>'}
    if(moves.includes(a)){
      const direction=['above','left','','right','below'][[ -4,-1,0,1,4 ].indexOf(i-g.cart)]
      html+=btn(a,tile||'<i></i>','rc-tile rc-live'+cls,'data-cell="'+i+'" aria-label="'+
        (crate?'Jan moves crate in row '+(1+(i>>2))+', space '+(i%4+1):'Push to '+aria+' '+direction)+'"')
    }else html+='<div data-cell="'+i+'" class="rc-tile'+cls+'" aria-label="'+(aria||'Empty')+'">'+tile+'</div>'
  }
  return html+'</div>'
}
function blocked(g){
  const cells=new Set([g.cart])
  for(const tile of cells){
    if(tile===g.leak)return false
    for(let i=0;i<12;i++)if(adjacent(tile,i)&&!g.blocks.includes(i))cells.add(i)
  }
  return true
}
function roll(g){
  const left=(g.litres-120)/10
  const at=g.cart===g.leak
  const need=g.patched?140:160
  const status=at?(!g.patched&&!g.helper&&g.litres>=160?'Both cafés can pour. Seal the young beer or leave Jan free to fetch a winter spare?':g.litres>=need?'Enough for both cafés.':!g.helper&&!g.patched&&g.litres>=140?'Seal the young beer to save 20 L.':'One café may go short.'):
    blocked(g)?g.helper?'No path through the crates. Undo until Jan is free to move one.':'A crate blocks the way. Tap one to have Jan move it.':
    left===1?'Last push. Undo if the path is blocked.':
    g.litres<140?'Too little for both cafés. Undo a push or save one order.':
    !g.helper&&!g.patched?'Tap a lit space to roll. Save young beer at '+num(g,g.other)+' or tap a crate for Jan to move.':
    !g.patched?'Pass under '+num(g,g.other)+' to save Jan’s young beer too.':
    !g.helper?'Young beer safe. Leave Jan free to fetch a winter spare.':'Young beer safe. Each push costs 10 L.'
  const info='<div class="rc-count"><h2>'+(at?'Hose in place':'Roll to '+num(g,g.leak))+'</h2><b>'+g.litres+' L · '+need+' needed</b></div>'
  return info+grid(g)+'<p class="rc-hint">'+status+'</p>'+row(
    btn('undo',icon('undo')+' Undo','rc-undo'),
    !g.patched&&!g.helper?btn('patch',at?'Seal '+num(g,g.other):'Jan seals '+num(g,g.other),'rc-patch'):'',
    at?gold('rack','Transfer '+g.litres+' L'):btn('rules','Route guide'))
}
function split(g,sample){
  const {rosa,jan,needR,needJ,served}=pours(g)
  const host=invitation({...g,mode:'result'})
  const fill=(who,n,min)=>'<div class="'+(n>=min?'rc-ok':'')+'"><b>'+who+' · '+n+' L</b>'+
    '<span><i style="width:'+Math.min(n*100/min,100)+'%"></i></span>'+sub(n>=min?'Ready · '+min+' L needed':(min-n)+' L short')+'</div>'
  return '<div class="rc-count"><h2>Divide the beer</h2><b>'+g.litres+' L saved</b></div>'+
    '<div class="rc-pours">'+fill('Rosa',rosa,needR)+fill('Jan',jan,needJ)+'</div>'+
    row(btn('more','10 L to Rosa','',(jan?'':'disabled')),btn('less','10 L to Jan','',rosa?'':'disabled'))+
    '<p>'+(g.patched?'Jan adds 20 L of young beer. ':'')+(sample&&sample.choice===null?invitation(sample.run)+' already holds your sample.':host?host+' can send a sample at dawn.':'Fill at least one order.')+'</p>'+
    row(btn('undo','Undo'),served?gold('share',served===2?'Serve both':'Serve '+host):'')
}
function outcome(g,sample){
  const {served}=pours(g),host=invitation(g)
  if(!g.saved)return talk('Too late for '+num(g,g.leak),'Eight pushes and the cart is still out of reach. Try asking Jan to clear a crate.')+
    row(btn('undo','Undo'),gold('again','Retry'),btn('new','New aisle'))
  const pending=sample&&sample.choice===null
  const same=sample&&sample.run.trip===g.trip&&sameLot(sample.run.lot,g.lot)&&sample.run.history.join()===g.history.join()
  const next=spareEarned(g)&&(!pending||same)?'Jan found a winter spare. He’ll clear a crate when you visit at dawn.':!g.helper?'Jan found a spare for winter.':'The spare is full. Jan must postpone a brew.'
  const feedback=g.won?(g.patched?'Both batches safe. ':'Jan’s young beer was lost. ')+next:
    (host==='Rosa'?'Jan':'Rosa')+' fell short. Undo to split it differently or try another route.'
  const reward=pending||same?'':gold('keep','Ask '+host+' for a 5 am tasting')
  return talk(served===2?'Both cafés can pour':'Only '+host+' can pour',feedback)+
    (reward?row(reward):pending&&!same?'<p class="rc-held">'+invitation(sample.run)+' still has your earlier sample.</p>':'')+row(btn('undo','Undo'),btn('again','Retry'),btn('new','New aisle'))
}
function morning(s){
  const {notes,answer,host}=glassNotes(s)
  const glass=n=>'<i class="rc-glass"></i>'+sub('Glass '+(n+1))+'<strong>'+notes[n]+'</strong>'
  if(s.choice===null)return talk('Which glass holds '+num(s.run,s.run.leak)+'?',host+' made two trial blends. Find the flavour you remember, or turn over Claire’s tag.')+
    row(...[0,1].map(i=>btn('glass'+i,glass(i),'rc-trial')))+row(btn('back','Taste later'))
  return talk(s.choice===answer?'You know that cask':'It was glass '+(answer+1),label(s.run)+' · '+notes[answer]+'. '+(spareEarned(s.run)?'Your winter spare let Jan clear a crate before your visit.':host+' needs your help with a tricky rescue.'))+
    row(btn('back','Back'),gold('invite',host+'’s cellar'))
}
function guide(g){
  return talk('One favour from Jan','Tap a lit tile or drag the cart one space at a time. Reach '+num(g,g.leak)+' within eight pushes. Each costs 10 L.')+
    '<p>Each café needs 80 L. Roll past '+num(g,g.other)+' or ask Jan to seal it. His 20 L of young beer will make up the difference.</p>'+
    '<p>Tap a crate to have Jan clear it. If you never call him, he can fetch a spare for winter.</p>'+row(gold('back','Back to the cart'))
}

export function rescueRoom({stopWalk,moving,play,svg,sound,toggleSound}){
  const d=document.createElement('dialog')
  d.id='rescue'
  d.setAttribute('aria-label','The Leaking Cask')
  document.body.append(d)
  const $=q=>d.querySelector(q)
  const round=(a,svg,label)=>btn(a,svg,'rc-round','aria-label="'+label+'"')
  const reduced=matchMedia('(prefers-reduced-motion:reduce)')
  let room,g,raw,sample,snapshot,source,selected,overlay,unsaved,error,back,timer,press,drag,proposed,recalled
  function current(){
    if(!d.open||overlay==='stale')return false
    if(raw===read(rescueKey))return true
    overlay='stale';paint()
    return false
  }
  function save(){
    if(!current())return
    const str=JSON.stringify(g)
    try{
      if(raw!==str)localStorage.setItem(rescueKey,str)
      raw=str;unsaved=false
    }catch{unsaved=true}
    paint()
  }
  function sync(){
    snapshot=read(dawnKey)
    sample=readSample(snapshot)
    if(overlay==='dawn'&&(!sample||sample.choice===null&&Date.now()<sample.due))overlay=''
  }
  function record(s){
    if(read(dawnKey)!==snapshot){sync();paint();return}
    try{
      const next=JSON.stringify(s)
      localStorage.setItem(dawnKey,next)
      snapshot=next;sample=s;error=false
      play('clink')
    }catch{error=true}
    paint()
  }
  function load(){
    overlay='';error=false
    source=vintage()
    raw=read(rescueKey)
    g=readRescue(raw)||newRescue(source)
    selected=g.mode==='search'?-1:g.leak
    sync();save()
  }
  function refresh(){
    if(!current())return
    source=vintage()
    sync()
    paint()
  }
  function paint(){
    clearTimeout(timer)
    const now=Date.now()
    if(sample&&sample.choice===null&&sample.due>now)timer=setTimeout(refresh,sample.due-now+20)
    const mode=d.dataset.mode=overlay||g.mode
    const display=overlay==='dawn'?sample.run:g
    const title=mode==='dawn'?'A blind tasting':mode==='search'?'The Leaking Cask':label(display)
    const season=display.trip<publicTrips?'Winter 1998 · Aisle '+(display.trip+1):(display.trip===6?'Rosa':'Jan')+'’s cellar'
    const status=error?'Tasting not saved · storage full':unsaved?'Unsaved · this tab':mode==='dawn'?label(display):season
    $('header').innerHTML='<div>'+sub(status)+'<h1>'+title+'</h1></div>'+
      round('audio',svg(sound()?'sound':'mute'),'Toggle sound')+round('exit',svg('close'),'Back to The Valley')
    const tag=sample?sample.choice!==null?btn('taste','Tasting · '+num(sample.run,sample.run.leak)):
      now>=sample.due?btn('taste','Taste '+num(sample.run,sample.run.leak)+' now','rc-gold'):
      '<span>'+num(sample.run,sample.run.leak)+' · 5 am</span>':''
    const chalk='№ '+display.lot.number+' · '+display.lot.note
    const recall=btn('recall',recalled?chalk:'Turn over tag','rc-tag'+(recalled?' rc-read':''))
    $('.rc-flags').innerHTML=overlay?(mode==='dawn'&&sample.choice===null?recall:''):
      (['plan','share'].includes(mode)||mode==='result'&&g.saved&&!sample?
        '<span class="rc-tag">'+chalk+'</span>':'')+tag+(['search','result'].includes(mode)?btn('twins','One Night, Two Barrels'):'')+(!sameLot(g.lot,source)?btn('fresh','New batch'):'')
    const panel=$('.rc-panel')
    const focus=document.activeElement?.dataset.rescue
    if(mode==='confirm'){
      panel.innerHTML=talk('Start another rescue?','Take on '+label(proposed)+'. This replaces the current cart route. Your tasting and earlier chapters stay safe.')+
        row(btn('cancel','Cancel'),gold('switch','Start over'))
    }else if(mode==='stale')panel.innerHTML=talk('Another tab moved the cart','Pick up at the last saved position.')+row(gold('reload','Catch up'))
    else if(mode==='rules')panel.innerHTML=guide(g)
    else if(mode==='dawn')panel.innerHTML=morning(sample)
    else if(mode==='search')panel.innerHTML=search(g,selected,room.real)
    else if(mode==='plan')panel.innerHTML=plan(g)
    else if(mode==='roll')panel.innerHTML=roll(g)
    else if(mode==='share')panel.innerHTML=split(g,sample)
    else panel.innerHTML=outcome(g,sample)
    const view=$('.rc-view')
    view.inert=!!overlay
    room.draw({...display,selected,wet:(200-display.litres)/80})
    if(focus)panel.querySelector('[data-rescue="'+focus+'"]')?.focus({preventScroll:true})
    d.scrollTop=0
  }
  function inspect(i){
    if(!current()||overlay||g.mode!=='search')return
    if(i===selected)room.focus(i)
    selected=i
    if(i===g.leak)action('find')
    else{play(i===g.other?'cask-drip':'oak-full');paint()}
  }
  function action(a){
    if(!d.open)return
    if(a==='exit')return leave()
    if(a==='twins'){location.hash='#two-barrels';return}
    if(a==='reload')return load()
    if(!current())return
    if(a==='audio'){toggleSound();return paint()}
    if(a==='back'||a==='cancel'){overlay='';return paint()}
    if(a==='rules'){overlay='rules';return paint()}
    if(a==='fresh'||a==='invite'){
      proposed=a==='fresh'?newRescue(source):visitHost(sample)
      overlay='confirm';return paint()
    }
    if(a==='switch'&&overlay==='confirm'){overlay='';selected=-1;g=proposed;return save()}
    if(a==='keep'&&invitation(g)&&(!sample||sample.choice!==null))return record(sendSample(g,Date.now()))
    if(a==='recall'&&overlay==='dawn'){recalled=!recalled;play('bar-slide');return paint()}
    if(a==='taste'&&sample&&(sample.choice!==null||Date.now()>=sample.due)){overlay='dawn';recalled=false;return paint()}
    if(overlay==='dawn'&&a.startsWith('glass')){
      const next=pickGlass(sample,Number(a.at(-1)),Date.now())
      if(next!==sample)record(next)
      return
    }
    if(overlay)return
    if(a.startsWith('look'))return inspect(Number(a.at(-1)))
    const next=playRescue(g,a)
    if(next===g)return
    if(next.mode==='search')selected=-1
    play(next.mode==='result'?next.won?'release':'close':a==='rack'?'pour':a==='find'?'cask-drip':
      a.startsWith('go')?'cask-roll':a.startsWith('lift')?'bar-slide':a==='patch'?'oak-full':'tap')
    g=next
    save()
  }
  function open(done){
    if(d.open)return
    stopWalk()
    back=done
    d.innerHTML='<div class="rc-layout"><header></header><div class="rc-view"><canvas aria-label="Walk through the cellar"></canvas></div><div class="rc-flags"></div><div class="rc-panel" aria-live="polite"></div></div>'
    document.body.classList.add('tending-night')
    d.showModal()
    room=rescueStage($('canvas'),{moving:()=>moving()&&!reduced.matches,onSelect:inspect})
    d.dataset.render=room.real?'three':'still'
    load()
  }
  function leave(notify=true){
    if(!d.open)return
    clearTimeout(timer)
    d.close()
    room.dispose()
    room=press=drag=null
    d.replaceChildren()
    document.body.classList.remove('tending-night')
    if(notify)back()
  }
  // Keep capture on the dialog because the board redraws at every crossing.
  // A drag can roll the cart, never spend Jan's one favour.
  d.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return
    press=e.target.closest('[data-rescue]')
    if(!e.target.closest('.rc-cart')||g.mode!=='roll'||overlay)return
    e.preventDefault()
    drag=e.pointerId
    d.setPointerCapture(drag)
  })
  function push(e){
    if(drag!==e.pointerId||!current()||g.mode!=='roll'||overlay)return
    // A fast swipe can cross an entire tile between two display frames.
    // Follow straight lines only. Never infer which turn the player intended.
    for(const sample of [...(e.getCoalescedEvents?.()||[]),e]){
      const tile=document.elementFromPoint(sample.clientX,sample.clientY)?.closest('[data-cell]')
      if(!tile)continue
      const dest=Number(tile.dataset.cell)
      const dx=dest%4-g.cart%4,dy=(dest>>2)-(g.cart>>2)
      if(dx&&dy)continue
      const step=Math.sign(dx)||4*Math.sign(dy)
      for(let n=0;n<Math.abs(dx+dy);n++){
        const a='go'+(g.cart+step)
        if(!options(g).includes(a))break
        action(a)
      }
    }
  }
  d.addEventListener('pointermove',push)
  d.addEventListener('pointerup',e=>{
    if(drag===e.pointerId){push(e);drag=press=null}
  })
  d.addEventListener('pointercancel',()=>{drag=press=null})
  d.addEventListener('click',e=>{
    const b=e.target.closest('[data-rescue]')
    if(!b||b.disabled||e.detail&&b!==press)return
    press=null;action(b.dataset.rescue)
  })
  d.addEventListener('keydown',e=>{
    const shift={ArrowLeft:-1,ArrowRight:1,ArrowUp:-4,ArrowDown:4}[e.key]
    if(!shift||overlay||g.mode!=='roll')return
    e.preventDefault()
    if(!e.repeat)action('go'+(g.cart+shift))
  })
  d.addEventListener('cancel',e=>{e.preventDefault();if(overlay)action(overlay==='stale'?'reload':'back');else leave()})
  window.addEventListener('pageshow',refresh)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
  window.addEventListener('storage',e=>{
    if(!e.key||[valleyKey,rosaKey,lostKey,rescueKey,dawnKey].includes(e.key))refresh()
  })
  return {open,leave,get active(){return d.open}}
}
