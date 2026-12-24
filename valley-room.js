import {readSample,dawnKey} from './rescue.js'
import {valleyKey,years,target,inherit,sameStart,options,venues,other,rider,happy,harvest,
  newValley,readValley,playValley,preview} from './valley.js'
import {valleyStage} from './valley-stage.js'
import {valleyTour,companion,familyTaste} from './valley-tour.js'
import {rosaKey,readRosa,fromMystery} from './rosa.js'
import {lostKey} from './lost-blend.js'
import {currentBottle} from './lost-room.js'
import './valley-room.css'

const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
const current=()=>inherit(readRosa(read(rosaKey)),fromMystery(read(lostKey),currentBottle()))
const cafes={rosa:'Rosa’s',jan:'Jan’s'}
const taste={rosa:'pear',jan:'dry oak',cherry:'kriek'}
const host=id=>id==='rosa'?'Rosa':'Jan'
const regulars=n=>n+' regular'+(n===1?'':'s')
const lotName=g=>g.origin.lot.name+' № '+g.origin.lot.number
const specialty=g=>familyTaste(g)?'oak':'pear'
const child=(s,tag='small')=>'<'+tag+'>'+s+'</'+tag+'>'
const button=(a,label,sub='',cls='',aria='')=>'<button type="button" class="'+cls+'" data-valley="'+a+'"'+
  (aria?' aria-label="'+aria+'"':'')+'>'+label+(sub?child(sub):'')+'</button>'
const round=(a,pic,name)=>button(a,pic,'','vl-round',name)
const row=html=>'<div class="vl-row">'+html+'</div>'
const gold=(a,label,sub='')=>button(a,label,sub,'vl-gold')
const portrait=p=>'<i class="vl-portrait" style="--px:'+p.id%3*50+'%;--py:'+Math.floor(p.id/3)*100+'%"></i>'
const text=(title,words,p)=>'<div class="vl-talk" aria-live="polite">'+(p?portrait(p):'')+
  '<div><h2>'+title+'</h2><p>'+words+'</p></div></div>'
const plus=(n,id)=>'+'+n+' at '+cafes[id]
const fruitBonus=g=>rider(g,g.turn+1).likes==='cherry'?' +1 at both cafés':plus(1,g.history[g.turn*3])
const chapters=[
  ['changing-bar','1962','A Changing Bar'],['quiet-years','1978','The Quiet Years'],
  ['bottle-run','1988','The Bottle Run'],['bottling-night','1988','Bottling Night'],
  ['lost-blend','1989','The Lost Blend'],['rosas','1989–91','Sunday at Rosa’s']
]

function meter(g){
  return '<div class="vl-meter">'+venues.map(id=>'<strong class="'+(g[id]>=target?'vl-open':'')+'">'+
    cafes[id]+' '+g[id]+'/'+target+(g[id]>=target?' ✓':'')+'</strong>').join('')+
    (g.history.length?button('undo','Undo','','vl-mini'):button('guide','How to play','','vl-mini'))+'</div>'
}
function drive(g){
  const p=rider(g)
  const start=!g.turn
  const first='Claire needs four regulars per café to keep lambic on tap. Three summers. Drag the van or tap a café.'
  const harvestLine=harvest(g)?(p.likes==='cherry'?'The kriek brought a regular to each café. ':'The harvest brought a regular to '+cafes[g.history[g.turn*3-3]]+'. '):''
  const tip=g.taught?'Claire’s blend draws one more.':p.likes==='cherry'&&!harvest(g)?'No kriek yet. Choose either stop.':
    g.turn===2?'Last summer. Who needs the business?':'A favourite brings a friend.'
  return text(p.name+' wants '+taste[p.likes],start?first:harvestLine+tip,p)+
    row(venues.map(id=>button(id,cafes[id],(happy(g,id)&&p.likes==='cherry'?'Kriek':id==='rosa'?'Pear':'Oak')+
      ' · +'+preview(g,id)[id],happy(g,id)?'vl-gold':'')).join(''))
}
function detour(g){
  const p=rider(g),to=other(g.at)
  const moves=options(g),last=g.turn===2
  const title=host(g.at)+' gains '+(1+Number(happy(g))+Number(g.taught))
  const intro=happy(g)?p.name+' brought a friend. ':p.name+' came alone. '
  let copy='One stop before dark. '
  if(last&&g.bottle)copy+='Open your last bottle or book a tasting for 1997.'
  else if(!last){
    const next=rider(g,g.turn+1)
    copy+=next.name+' wants '+(next.likes==='cherry'?'cherry beer':taste[next.likes])+' in '+years[g.turn+1]+'.'
  }
  else if(happy(g))copy+='Introduce that friend to '+host(to)+'?'
  else copy='No friend to introduce. Try a different café with Undo.'
  const actions=moves.map(id=>{
    if(id==='cellar')return button(id,'Cellar lesson','Use bottle · +1 first stop')
    if(id==='orchard')return button(id,'Pick cherries',fruitBonus(g)+' in ’'+(years[g.turn+1]-1900))
    if(id==='home')return last&&g.bottle?button(id,'Book tasting',plus(1,g.at)+' · sealed'):
      button(id,'Head home',g.bottle?'Keep it sealed':'End this drive',moves.length===1?'vl-gold':'')
    return button(id,cafes[to],g.bottle?'Open bottle · +2':'Introduce · +1')
  })
  return text(title+' regular'+(happy(g)||g.taught?'s':''),intro+copy)+row(actions.join(''))
}
function night(g){
  const served=g.history[g.turn*3],next=rider(g,g.turn+1)
  let title,copy
  if(g.at==='cellar'){
    title='Claire tastes the difference'
    copy=g.origin.lot.note+' in '+lotName(g)+'. Her new blend draws one extra guest at the first café each trip.'
  }else if(g.at==='orchard'){
    title='Léa saves the cherries'
    copy='The cherries steep for months. Bring the bottled kriek in '+years[g.turn+1]+' for '+fruitBonus(g).trim()+'.'
  }else if(g.at===served){
    title='Last light over '+cafes[g.at]
    copy=g.bottle?lotName(g)+' rides home unopened. Saving it until 1996 can book a tasting in 1997.':
      'The van is home. '+host(g.at)+' keeps a table for '+rider(g).name+'.'
  }else{
    const shared=g.history.slice(0,-1).filter((x,i)=>i%3===1&&(venues.includes(x)||x==='cellar')).length===0
    title=shared?'The last cork comes out':'An introduction from '+cafes[served]
    copy=shared?rider(g).name+' shares '+lotName(g)+' at '+cafes[g.at]+'. Two new regulars promise to return.':
      rider(g).name+' brought a friend across the valley. That’s one more regular for '+host(g.at)+'.'
  }
  return text(title,copy)+row(gold('next','Drive into '+years[g.turn+1],next.name+' · '+taste[next.likes]))
}
function ending(g){
  const friend=companion(g)
  const short=venues.filter(k=>g[k]<target)
  const title=g.won?'Both cafés made it':short.length===2?'The road goes quiet':host(short[0])+' needs help'
  const gap=short.map(k=>host(k)+' needs '+regulars(target-g[k])).join(' and ')
  const why=short.length&&g[other(short[0])]>=target+2?'Try sending a friend across the valley.':'Undo a stop or try the same passengers again.'
  const msg=g.won?(g.taught?'Claire remembers '+lotName(g)+'. All three riders will try '+specialty(g)+' in 1997.':
    friend.name+' brings a friend to the 1997 tour thanks to '+lotName(g)+'.') :gap+'. '+why
  return text(title,msg,g.won&&friend)+row((g.won?gold('tour','Open Doors · 1997','Meet the passengers again'):'')+
    button('again','Same riders','Change a stop',g.won?'':'vl-gold')+button('new','New riders','Another route'))
}
function guide(g){
  const l=g.origin.lot
  return '<section class="vl-book">'+text('Claire’s notebook','Three summers. Bring four regulars to each café before the 1997 tour.')+
    '<p><b>'+lotName(g)+'</b> · '+l.note+'. Rosa saved this bottle before Sunday service. Open it at a second café for two regulars, teach Claire to blend or book a tasting in 1996.</p>'+
    '<p>Rosa pours pear, Jan pours dry oak. A favourite draws a friend. Once the bottle is gone a happy passenger can introduce someone at the other café.</p>'+
    '<p>Cherries become kriek on the next drive. Your first host gains one regular, and so does the other café if the next passenger loves kriek.</p>'+
    '<h2>The family road</h2>'+row(chapters.map(([id,y,t])=>button(id,t,y)).join(''))+
    row(gold('back','Back to the van'))+'</section>'
}
export function valleyRoom({stopWalk,play,sound,toggleSound,svg,icon,moving}){
  const d=document.createElement('dialog')
  d.id='valley'
  d.setAttribute('aria-label','The Valley')
  document.body.append(d)
  const $=q=>d.querySelector(q)
  const reduced=matchMedia('(prefers-reduced-motion:reduce)')
  let g,stage,observer,dirty,stale,prompt,raw,pending,back,source
  function draw(){
    if(!d.open||!stage||prompt==='guide')return
    const t=g.phase==='result'?1997:years[g.turn]
    stage.draw({at:g.at,year:t,active:stale||prompt?[]:options(g).filter(a=>venues.includes(a)||a==='cellar'||a==='orchard'),
      rosa:Math.min(target,g.rosa),jan:Math.min(target,g.jan),passenger:g.phase==='drive',bottle:g.bottle,guest:rider(g).id})
  }
  function paint(){
    const focus=document.activeElement?.dataset?.valley
    const change=!sameStart(source,g.origin)
    const phase=stale?'stale':prompt||g.phase
    d.dataset.phase=phase
    d.dataset.turn=g.turn
    $('header').innerHTML='<div>'+child(dirty?'Unsaved · this tab':g.phase==='result'&&g.won?'Autumn 1997':'Summer '+years[g.turn])+
      '<h1>The Valley</h1></div>'+round('guide',icon('map'),'Claire’s notebook and chapters')+
      round('audio',svg(sound()?'sound':'mute'),'Toggle sound')+round('exit',svg('close'),'Leave the van')
    const sample=readSample(read(dawnKey))
    const label=sample&&sample.choice===null&&Date.now()>=sample.due?'Taste № '+sample.run.lot.number:'Leaking cask'
    $('.vl-view .vl-call')?.remove()
    if(!stale&&!prompt)$('.vl-view').insertAdjacentHTML('beforeend',button('rescue',label,'','vl-call'))
    $('.vl-tag').innerHTML=change&&!stale&&!prompt?button('fresh','New Sunday · '+lotName({origin:source}),'','vl-fresh'):
      '<span>'+lotName(g)+' · '+(g.bottle?'Sealed':g.taught?'Claire’s blend':'Shared')+'</span>'
    const panel=$('.vl-panel')
    if(phase==='stale')panel.innerHTML=text('Another driver','This route changed in another tab.')+row(gold('reload','Catch up'))
    else if(phase==='confirm')panel.innerHTML=text('Change the route?','Start again from '+source.lot.name+' with '+source.rosa+' at Rosa’s and '+source.jan+' at Jan’s? This replaces only the current drive.')+
      row(button('cancel','Keep driving')+gold('switch','Start over'))
    else if(phase==='guide')panel.innerHTML=guide(g)
    else panel.innerHTML=meter(g)+({drive,detour,night,result:ending})[phase](g)
    $('canvas').inert=!!prompt||stale
    draw()
    if(focus)$('[data-valley="'+focus+'"]')?.focus({preventScroll:true})
    d.scrollTop=0
  }
  function check(){
    if(!d.open||stale)return false
    if(read(valleyKey)===raw)return true
    prompt=null;stale=true;paint()
    return false
  }
  function save(){
    if(!check())return
    try{
      const json=JSON.stringify(g)
      if(json!==raw)localStorage.setItem(valleyKey,json)
      raw=json;dirty=false
    }catch{dirty=true}
    paint()
  }
  function load(){
    raw=read(valleyKey)
    dirty=stale=false;prompt=null
    source=current()
    g=readValley(raw)||newValley(source)
    save()
  }
  function action(a){
    if(!d.open)return
    if(a==='exit')return leave()
    if(a==='reload')return load()
    if(!check())return
    if(a==='audio'){toggleSound();return paint()}
    if(a==='guide'||a==='fresh'||a==='cancel'||a==='back'){
      prompt=a==='guide'&&prompt!=='guide'?'guide':a==='fresh'?'confirm':null
      return paint()
    }
    if(a==='switch'&&prompt==='confirm'){g=newValley(source);prompt=null;return save()}
    if(prompt==='guide'&&chapters.some(([id])=>a===id)){location.hash='#'+a;return}
    if(prompt)return
    if(a==='rescue'){location.hash='#leaking-cask';return}
    if(a==='tour'&&g.won){location.hash='#valley-tour';return}
    const next=playValley(g,a)
    if(g===next)return
    g=next
    play(a==='undo'?'tap':a==='orchard'?'fruit-left':a==='cellar'?'clink':
      a==='next'?'advance':venues.includes(a)?'van-start':'open')
    if(g.phase==='result')play(g.won?'release':'close')
    save()
  }
  function leave(notify=true){
    if(!d.open)return
    observer?.disconnect()
    d.close()
    stage?.dispose()
    stage=null;pending=null
    d.replaceChildren()
    document.body.classList.remove('tending-night')
    if(notify)back()
  }
  function open(done){
    if(d.open)return
    stopWalk()
    back=done
    d.innerHTML='<div class="vl-layout"><header></header><div class="vl-view"><canvas aria-hidden="true"></canvas></div><div class="vl-tag"></div><div class="vl-panel"></div></div>'
    document.body.classList.add('tending-night')
    d.showModal()
    stage=valleyStage($('canvas'),{moving:()=>moving()&&!reduced.matches,onStop:action})
    d.dataset.render=stage.real?'three':'still'
    load()
    observer=new ResizeObserver(draw)
    observer.observe($('.vl-view'))
  }
  d.addEventListener('pointerdown',e=>{
    if(e.isPrimary)pending=e.target.closest('[data-valley]')
  })
  // The release is handled immediately, even after dragging the van.
  // Cancel the browser's compatibility click on the old button itself
  // so it cannot follow the player into a different chapter.
  d.addEventListener('touchstart',e=>{
    if(e.touches.length===1&&e.target.closest('[data-valley]')){
      e.target.addEventListener('touchend',ev=>{if(ev.cancelable)ev.preventDefault()},{once:true,passive:false})
    }
  },{passive:true})
  d.addEventListener('pointercancel',()=>{pending=null})
  d.addEventListener('pointerup',e=>{
    if(e.pointerType!=='touch'||!e.isPrimary||!pending)return
    const b=pending;pending=null
    if(!b.disabled&&b.contains(document.elementFromPoint(e.clientX,e.clientY)))action(b.dataset.valley)
  })
  d.addEventListener('click',e=>{
    const b=e.target.closest('[data-valley]')
    if(!b||b.disabled||e.detail&&pending!==b)return
    pending=null
    action(b.dataset.valley)
  })
  d.addEventListener('cancel',e=>{e.preventDefault();if(prompt)action('back');else leave()})
  function refresh(){if(check()){source=current();paint()}}
  window.addEventListener('storage',e=>{
    if(d.open&&(!e.key||[valleyKey,rosaKey,lostKey].includes(e.key)))refresh()
  })
  window.addEventListener('pageshow',refresh)
  return {open,leave,get active(){return d.open},tour:()=>valleyTour(dirty?g:readValley(read(valleyKey)))}
}
