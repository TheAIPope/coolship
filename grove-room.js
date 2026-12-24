import {groveKey,groveDawnKey,names,flavours,matchOrders,fromTwins,newGrove,goals,score,promised,count,crop,
  playGrove,readGrove,sealGrove,readGroveDawn,pickGrove,groveGlasses} from './grove.js'
import {readTwin,readTwinDawn,twinKey,twinDawnKey} from './twin.js'
import {vintage} from './rescue-room.js'
import {lostTable} from './lost-table.js'
import {groveStage} from './grove-stage.js'
import {readFeastDawn,feastDawnKey,readFeast,feastKey} from './feast.js'
import './grove-room.css'

const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
export function orchardOrigin(){
  const pair=readTwin(read(twinKey)),tag=readTwinDawn(read(twinDawnKey))
  if(pair?.mode==='result')return fromTwins(pair)
  if(tag)return fromTwins(tag.run)
  const prior=readTwin(read('coolship-twin-last-1'))
  if(prior?.mode==='result')return fromTwins(prior)
  if(pair?.marks.every(Boolean))return fromTwins(pair)
  const lot=vintage()
  return lot.name==='Old Chapel'?fromTwins(null):{name:lot.name,number:lot.number,note:lot.note,mark:null}
}
const trees=[0,1,2]
const btn=(a,label,cls='',attrs='')=>'<button type="button" data-grove="'+a+'" class="'+cls+'" '+attrs+'>'+label+'</button>'
const gold=(a,label)=>btn(a,label,'gr-gold')
const small=t=>'<small>'+t+'</small>'
const talk=(t,p)=>'<div class="gr-copy"><h2>'+t+'</h2>'+(p?'<p>'+p+'</p>':'')+'</div>'
const row=(...items)=>'<div class="gr-row">'+items.join('')+'</div>'
const label=o=>o.name+' № '+o.number
const year=g=>g.year+(g.graft>=0?10:0)
const cherry=i=>'<i aria-hidden="true" class="gr-fruit gr-c'+i+'"><i></i></i>'
const chalk=o=>o.mark?'<svg aria-hidden="true" class="gr-sign" viewBox="0 0 1 1"><polyline points="'+o.mark.join(' ')+'"/></svg>':''
const pairText=['2 Chapel','Chapel + Brook','Chapel + Hill','Brook + Hill','2 Hill']
const orderText=({jan,rosa})=>'Jan wants '+names[jan]+'. Rosa wants '+pairText[rosa]+(rosa===2?' or 2 Brook.':'.')
const undo=()=>btn('undo','Undo')
function plan(g){
  const story=g.graft>=0?'Léa’s graft from '+names[g.graft]+' bears an extra basket. Can you keep both cafés supplied this time?':
    '“They want to clear the orchard. I’ll tend the first tree you pick. Come back for its cherries next summer.”'
  return talk(g.graft>=0?'A tree of your own':'The last cherry trees',story)+
    small('Fill 3 orders in two summers to save Léa’s trees')+row(gold('start','Pick with Léa'))
}
function brief(g){
  const {jan,rosa}=goals(g),ok=matchOrders(g)
  const card=(name,order,ready)=>'<div class="'+(ready?'gr-found':'')+'">'+name+(ready?' ✓':'')+small(order)+'</div>'
  return '<div class="gr-orders">'+card('Jan',names[jan],ok.jan)+card('Rosa',ok.ruby?'2 Brook':pairText[rosa],ok.rosa)+'</div>'
}
function pick(g,focus){
  const n=count(g),again=g.year===2004
  const needed=again&&!promised(g)
  const title=n===0?(again?'Back at '+names[g.protected]:'Pick three baskets'):n===1?'Two baskets left':'One basket left'
  const haul=trees.flatMap(i=>Array(g.picked[i]).fill(names[i])).join(' + ')
  const {jan,rosa}=goals(g)
  // Only offer the ruby substitution if Jan can still have his own fruit.
  const canRuby=rosa===2&&trees.every(i=>{
    const target=Number(jan===i)+(i===1?2:0)
    return g.picked[i]<=target&&target<=g.stock[i]+g.picked[i]
  })
  const hint=needed?'Pick '+names[g.protected]+' again to keep your promise.':
    !n?'Tap a tree and pull down, or pick by name. One basket for Jan, two for Rosa.':
    matchOrders(g).shared?'Both cafés need the same '+names[goals(g).jan]+' basket.':
    canRuby?'Two Brook baskets also work for Rosa.':
    n===1&&!again?'Léa ties a ribbon here. Pick this tree again next summer.':
    focus>=0&&g.stock[focus]?'Pull down for more or try another tree.':'Pick one for Jan and two for Rosa’s kriek.'
  return talk(title,(n?'Picked '+haul+'. ':'')+hint)+brief(g)+row(...trees.map(i=>btn('pick'+i,cherry(i)+names[i]+small(g.stock[i]?g.stock[i]+' left':'Bare'),
    (g.protected===i?'gr-tied ':'')+(g.stock[i]?'gr-pick':''),g.stock[i]?'':'disabled')))+
    row(undo(),btn('forecast','Léa’s notes'))
}
function divide(g){
  const gift=i=>btn('gift'+i,cherry(i)+names[i]+small(g.picked[i]+' picked'),'gr-pick')
  const sales=g.year===2003?'Fund care for all three trees':'Léa sells the fruit'
  const hint=matchOrders(g).shared?'Both need the same '+names[goals(g).jan]+' basket. Tap one for Jan. Rosa takes the rest.':
    'Tap his basket or drag it to his order. The other two go into № '+g.origin.number+' for Rosa.'
  return talk('One basket for Jan',hint)+
    brief(g)+row(...trees.filter(i=>g.picked[i]).map(gift))+
    '<div class="gr-sell">'+undo()+btn('plain','Serve Jan plain lambic'+small(sales+' · Rosa waits'))+'</div>'
}
function ledger(g){
  const w=g.winters.at(-1)
  const detail=(who,hit,note)=>'<div class="'+(hit?'gr-found':'')+'">'+who+(hit?' ✓':' · Miss')+small(note)+'</div>'
  return '<div class="gr-orders">'+detail('Jan',w.jan,w.plain?'House lambic':names[w.gift])+
    detail('Rosa',w.rosa,w.plain?'No kriek':flavours[w.taste])+'</div>'
}
function winter(g){
  const w=g.winters[0],n=score(g)
  const effect=w.plain?'Léa sold your cherries. All three trees will bear fruit.':
    'Months on fruit brought out '+flavours[w.taste].toLowerCase()+'. Léa tended '+names[g.protected]+'.'
  return talk(n===2?'Both cafés ordered':n===1?'One café ordered':'Neither café ordered',effect)+ledger(g)+
    small(n?('Pick '+names[g.protected]+' again and fill '+(3-n)+' more '+(n===2?'order.':'orders.')):'You need three orders. Undo to try another split.')+
    row(undo(),gold('next','Next summer'))
}
function finish(g,s){
  const tree=names[g.protected],n=score(g)
  const title=!promised(g)?'A broken promise':n===4?'Both cafés, both years':g.won?'The orchard stays':'A lean winter'
  const story=!promised(g)?'Léa saved '+tree+' for you. Pick from it in both summers to keep your word.':
    !g.won?'Léa needs three orders. Try a different first tree or let her sell your first crop.':
    'Léa keeps '+tree+'. '+(g.graft===g.protected?'Two generations of that tree now supply the cafés.':'She takes a cutting to grow another just like it.')
  const held=s&&s.choice===null
  return talk(title,story)+ledger(g)+
    (held?small(Date.now()>=s.due?'Léa’s tasting is ready. Tap the tag.':'Léa will keep your samples from 5 am local time.'):
      row(gold('keep','Taste '+tree+' at 5 am'+small(g.graft>=0?'Choose this graft for a 2013 replay':'Come back to see the orchard ten years on'))))+
    row(undo(),btn('again','Retry'),btn('new','New weather'))
}
function notes(g){
  const o=g.origin
  const first=g.year===2003,forecast=first?crop(g,false):g.stock
  const helper=first?(g.protected<0?'Forecast without care. Your first tree gets 3 baskets instead.':names[g.protected]+' gets 3 with care.')+' Sell the fruit for 2 per tree.':
    'Pick from '+names[g.protected]+' again to keep your word.'
  return talk(chalk(o)+label(o),'A later brew in the same wood. Claire remembers '+o.note.toLowerCase()+'.')+
    small(helper+(g.graft>=0?' The graft adds one at '+names[g.graft]+', up to 3.':''))+
    small((first?'Next summer · ':'')+orderText(goals(g,2004)))+
    row(...trees.map(i=>btn('view'+i,names[i]+small(forecast[i]+(first?' expected':' left')))))+row(gold('back','Back'))
}
function dawn(s){
  const {tree,rival,fixed,scores,answer,year:season}=groveGlasses(s)
  const name=names[tree],took=s.run.graft>=0?10:0
  if(s.choice===null)return talk('Which has more '+name+'?', 'Léa made two tiny trials in '+(season+took)+'. Both use '+names[fixed]+'. '+name+' tastes '+(tree<rival?'darker':'brighter')+' than '+names[rival]+'.')+
    row(...scores.map((n,i)=>btn('glass'+i,'Glass '+(i+1)+small(flavours[n])+
      small(n<scores[1-i]?'Deep & round':'Bright & tart'))))+row(btn('back','Taste later'))
  const kept=answer===s.choice
  const why=took?'Try the same summers with a graft from '+name+'.':s.run.won?
    'Léa grafted a cutting. Ten years on, it bears fruit.':'Léa saved a cutting before the clearing. Ten years on, you can try again.'
  return talk(kept?'You know that tree':'It was glass '+(answer+1),name+' brought out '+flavours[scores[answer]].toLowerCase()+'. '+why)+
    row(btn('back','Back'),gold('visit',took?'Replay 2013':'Visit the graft'))
}

export function groveRoom({stopWalk,moving,play,svg,sound,toggleSound}){
  const d=document.createElement('dialog')
  d.id='grove'
  d.setAttribute('aria-label','The Last Cherry Trees')
  document.body.append(d)
  const $=q=>d.querySelector(q)
  const round=(id,pic,label)=>btn(id,svg(pic),'gr-round','aria-label="'+label+'"')
  const reduced=matchMedia('(prefers-reduced-motion:reduce)')
  const move=()=>moving()&&!reduced.matches
  let g,raw,source,snapshot,sample,stage,table,overlay,proposal,unsaved,error,selected,timer,back,press,drag,taster
  function current(){
    if(!d.open||overlay==='stale')return false
    if(read(groveKey)===raw)return true
    overlay='stale';paint()
    return false
  }
  function save(){
    if(!current())return
    const next=JSON.stringify(g)
    try{
      if(next!==raw)localStorage.setItem(groveKey,next)
      raw=next;unsaved=false
    }catch{unsaved=true}
    paint()
  }
  function sync(){
    source=orchardOrigin()
    const str=read(groveDawnKey)
    if(snapshot!==str&&proposal?.visit)overlay=''
    snapshot=str;sample=readGroveDawn(str)
    if(overlay==='dawn'&&(!sample||sample.choice===null&&Date.now()<sample.due))overlay=''
  }
  function load(){
    error=false;overlay='';proposal=null;selected=-1;taster=null
    sync()
    raw=read(groveKey)
    g=readGrove(raw)||newGrove(source)
    save()
  }
  function refresh(){
    if(!current())return
    sync();paint()
  }
  function record(s){
    if(snapshot!==read(groveDawnKey))return refresh()
    try{
      const next=JSON.stringify(s)
      localStorage.setItem(groveDawnKey,next)
      snapshot=next;sample=s;error=false;play('clink')
    }catch{error=true}
    paint()
  }
  function look(i){
    if(!current()||overlay||table)return
    if(i>=0&&g.mode==='plan')action('start')
    selected=i
    stage.focus(i)
    paint()
  }
  function glass(i){
    if(overlay==='dawn')return action('glass'+i)
    if(!current()||overlay||!table)return
    taster=taster===i?null:i
    play('clink');paint()
  }
  function draw(){
    if(!d.open)return
    const blind=overlay==='dawn'
    const next=blind||g.mode==='winter'||g.mode==='finish'
    const view=$('.gr-view')
    if(!stage||table!==next){
      stage?.dispose()
      table=next
      view.innerHTML='<canvas aria-label="'+(table?'Taste the numbered glasses':'Walk through Léa’s cherry orchard')+'"></canvas>'
      const canvas=$('.gr-view canvas')
      stage=table?lostTable(canvas,{moving:move,onPour:glass}):
        groveStage(canvas,{moving:move,onSelect:look,onPick:i=>action('pick'+i),onCask:()=>action('forecast')})
      d.dataset.render=stage.real?'three':'still'
    }
    view.inert=!!overlay&&!blind
    if(table){
      const run=blind?sample.run:g
      const w=run.winters[0]
      const values=blind?groveGlasses(sample).scores:run.winters.length===2?run.winters.map(w=>w.taste):[w.plain?null:2*w.gift,w.taste]
      const casks=values.map((n,i)=>({number:blind?i+1:run.winters.length===2?String(year(run)-1+i).slice(-2):i?'R':'J',
        cherry:n!==null,bright:n===null?54:16+n*17}))
      stage.draw({name:run.origin.name,choice:'keep',medal:run.won&&score(run)===4,
        blind:true,casks,amounts:[2,2],target:50,chosen:blind?sample.choice:taster,served:blind&&sample.choice!==null})
    }else stage.draw({names,selected,mode:g.mode,stock:g.stock,picked:g.picked,year:g.year,
      number:g.origin.number,mark:g.origin.mark,protected:g.protected,graft:g.graft})
  }
  const sizing=new ResizeObserver(()=>{if(d.open&&table)draw()})
  function header(mode){
    const shown=mode==='dawn'?sample.run:g
    const season=mode==='dawn'?'Dawn':g.mode==='winter'||g.mode==='finish'?'Winter':'Summer'
    const line=season+' '+year(shown)+' · '+score(shown)+'/4 orders'
    $('header').innerHTML='<div>'+small(unsaved?'Unsaved · this tab':error?'Tasting not saved':line)+
      '<h1>'+(mode==='dawn'?'Léa’s tasting':chalk(shown.origin)+label(shown.origin))+'</h1></div>'+
      round('audio',sound()?'sound':'mute','Toggle sound')+round('exit','close','Back to Two Barrels')
  }
  function tags(tableTag){
    if(overlay)return ''
    const changed=JSON.stringify(source)!==JSON.stringify(g.origin)
    const label=sample?names[sample.run.protected]:''
    const tag=!sample?'':sample.choice!==null?btn('taste','Tasting · '+label):
      Date.now()>=sample.due?gold('taste','Taste '+label+' now'):'<span>'+label+' · 5 am</span>'
    const wide=selected>=0&&g.mode!=='finish'&&g.mode!=='winter'?btn('wide','All trees'):''
    const ready=tableTag?.choice===null&&tableTag.due<=Date.now()
    const tableLink=ready?gold('feast','Café tasting'):['plan','finish'].includes(g.mode)||readFeast(read(feastKey))?btn('feast','The Long Table'):''
    return tag+tableLink+(changed?btn('fresh','New barrel'):'')+wide
  }
  function caption(){
    if(overlay||taster===null||!table)return ''
    const w=g.winters[g.mode==='winter'?0:taster]
    const name=w.year+(g.graft>=0?10:0)
    if(g.mode==='winter'&&!taster)return 'Jan · '+(w.plain?'House lambic':names[w.gift]+' cherries')
    return name+' · '+(w.plain?'House lambic':flavours[w.taste]+' · № '+g.origin.number)
  }
  function paint(){
    clearTimeout(timer)
    const tableTag=readFeastDawn(read(feastDawnKey)),now=Date.now()
    const due=Math.min(...[sample,tableTag].filter(s=>s?.choice===null&&s.due>now).map(s=>s.due))
    if(Number.isFinite(due))timer=setTimeout(refresh,due-now+40)
    const mode=d.dataset.mode=overlay||g.mode
    const focus=document.activeElement?.dataset.grove
    header(mode)
    $('.gr-tags').innerHTML=tags(tableTag)
    const screens={
      plan:()=>plan(g),pick:()=>pick(g,selected),divide:()=>divide(g),winter:()=>winter(g),finish:()=>finish(g,sample),
      forecast:()=>notes(g),dawn:()=>dawn(sample),
      stale:()=>talk('The harvest changed','Another tab moved ahead. Catch up to the last saved pick.')+row(gold('reload','Catch up')),
      confirm:()=>talk(proposal.visit?(sample.run.graft>=0?'Back to 2013':'Ten years later'):'Switch to '+label(proposal.g.origin)+'?',
        (proposal.visit?'The '+names[proposal.g.graft]+' graft adds a basket each summer, up to three. ':'')+
        'This replaces the current harvest. Your tasting stays safe.')+
        row(btn('cancel','Cancel'),gold('switch',proposal.visit?'Visit 2013':'Start over'))
    }
    drag=null
    const panel=$('.gr-panel')
    panel.innerHTML=screens[mode]()
    draw()
    $('.gr-caption').textContent=caption()
    if(focus)panel.querySelector('[data-grove="'+focus+'"]')?.focus({preventScroll:true})
    d.scrollTop=0
  }
  function action(a){
    if(!d.open)return
    if(a==='exit')return leave()
    if(a==='reload')return load()
    if(!current())return
    if(a==='feast'){location.hash='#long-table';return}
    if(a==='audio'){toggleSound();return paint()}
    if(a==='cancel'||a==='back'){
      overlay=overlay==='confirm'&&proposal?.visit&&sample?.choice!=null?'dawn':''
      proposal=null;return paint()
    }
    if(a==='forecast'&&!overlay){overlay='forecast';return paint()}
    if(a.startsWith('view')&&overlay==='forecast'){overlay='';return look(+a.at(-1))}
    if(a==='wide')return look(-1)
    if(a==='fresh'||a==='visit'&&overlay==='dawn'&&sample?.choice!=null){
      const visit=a==='visit'
      proposal={visit,g:visit?newGrove(sample.run.origin,sample.run.seed,sample.run.protected):newGrove(source)}
      overlay='confirm';return paint()
    }
    if(a==='switch'&&overlay==='confirm'){
      if(proposal.visit&&read(groveDawnKey)!==snapshot)return refresh()
      g=proposal.g;proposal=null;overlay='';selected=-1;taster=null
      return save()
    }
    if(a==='taste'&&sample&&(sample.choice!==null||Date.now()>=sample.due)){
      overlay='dawn';return paint()
    }
    if(overlay==='dawn'&&(a==='glass0'||a==='glass1')){
      const next=pickGrove(sample,+a.at(-1),Date.now())
      if(next!==sample)record(next)
      return
    }
    if(overlay)return
    if(a==='keep'&&g.mode==='finish'&&(!sample||sample.choice!==null))return record(sealGrove(g,Date.now()))
    const h=playGrove(g,a)
    if(g===h)return
    selected=a.startsWith('pick')&&h.mode==='pick'?+a.at(-1):-1
    taster=null
    play(h.mode==='finish'?h.won?'release':'clink':h.mode==='winter'?'pour':a.startsWith('pick')?'tap':a==='start'?'inn-bell':'bar-slide')
    g=h;save()
  }
  function open(done){
    if(d.open)return
    stopWalk();back=done
    d.innerHTML='<div class="gr-layout"><header></header><div class="gr-view"></div><div class="gr-tags"></div><div class="gr-caption"></div><div class="gr-panel" aria-live="polite"></div></div>'
    document.body.classList.add('tending-night')
    d.showModal();sizing.observe($('.gr-view'))
    load()
  }
  function leave(notify=true){
    if(!d.open)return
    clearTimeout(timer)
    sizing.disconnect();d.close();stage?.dispose()
    stage=press=drag=null;d.replaceChildren()
    document.body.classList.remove('tending-night')
    if(notify)back()
  }
  d.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return
    press=e.target.closest('[data-grove]')
    if(!press?.dataset.grove.startsWith('gift'))return
    drag={x:e.clientX,y:e.clientY,id:e.pointerId,b:press}
    press.setPointerCapture(e.pointerId)
  })
  function moveGift(e){
    if(drag?.id!==e.pointerId)return
    const x=e.clientX-drag.x,y=e.clientY-drag.y
    if(Math.hypot(x,y)>9)drag.moved=true
    if(!drag.moved)return
    const rect=$('.gr-orders>div').getBoundingClientRect()
    drag.over=e.clientX>=rect.left-5&&e.clientX<=rect.right+5&&e.clientY>=rect.top-10&&e.clientY<=rect.bottom+8
    $('.gr-orders').classList.toggle('gr-ready',drag.over)
    drag.b.querySelector('i').style.translate=x+'px '+y+'px'
  }
  d.addEventListener('pointermove',moveGift)
  function release(e){
    if(drag?.id!==e.pointerId)return
    if(e.type==='pointerup')moveGift(e)
    const {over,moved,b}=drag
    drag=null
    b.querySelector('i').style.translate=''
    $('.gr-orders')?.classList.remove('gr-ready')
    if(moved||e.type==='pointercancel')press=null
    if(over&&e.type==='pointerup')action(b.dataset.grove)
  }
  d.addEventListener('pointerup',release)
  d.addEventListener('pointercancel',release)
  d.addEventListener('click',e=>{
    const b=e.target.closest('[data-grove]')
    if(!b||b.disabled||e.detail&&press!==b)return
    press=null;action(b.dataset.grove)
  })
  d.addEventListener('cancel',e=>{e.preventDefault();if(overlay)action(overlay==='stale'?'reload':'cancel');else leave()})
  window.addEventListener('pageshow',refresh)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
  window.addEventListener('storage',e=>{
    if(!e.key||[groveKey,groveDawnKey,twinKey,twinDawnKey,feastDawnKey,feastKey].includes(e.key))refresh()
  })
  function resume(){
    const tag=readGroveDawn(read(groveDawnKey)),run=readGrove(read(groveKey))
    if(tag?.choice===null)return names[tag.run.protected]+(Date.now()>=tag.due?' · Taste now':' · 5 am')
    const tableTag=readFeastDawn(read(feastDawnKey))
    if(tableTag?.choice===null)return Date.now()>=tableTag.due?'Café · Taste now':'Café · 5 am'
    return run?run.origin.name+' · '+year(run):'Save Léa’s orchard'
  }
  return {open,leave,resume,get active(){return d.open}}
}
