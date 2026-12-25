import {joRoom} from './jo-room.js'
import {joKey,letterKey as joLetter} from './jo.js'
import {weekendRoom} from './weekend-room.js'
import {weekendKey,keyRing} from './weekend.js'
import {supperRoom} from './supper-room.js'
import {tableKey,toastKey} from './supper.js'
import {crossingRoom} from './crossing-room.js'
import {runKey,letterKey} from './crossing.js'
import {cherryRoom} from './cherry-room.js'
import {cherryKey,pairKey,readPair} from './cherry-call.js'
import {caseKey,trialKey,readTrial} from './winter-case.js'
import {winterRoom} from './winter-room.js'
import {tapKey,tapDawnKey} from './tap.js'
import {tapRoom} from './tap-room.js'
import {timberRoom} from './timber-room.js'
import {timberKey,timberDawnKey} from './timber.js'
import {frostKey,frostDawnKey,newFrost,readFrost,playFrost,readFrostDawn,sealFrost,pickFrost,
  askNell,caskNote,samples,morningRun,limit,band,draft,forecast,nights,season,ready,sceneView} from './frost.js'
import {oceanKey,oceanDawnKey,readOcean,readOceanDawn} from './ocean.js'
import {oceanInvitation} from './ocean-room.js'
import {frostStage} from './frost-stage.js'
import './frost-room.css'

const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
const source=()=>readOcean(read(oceanKey))?.origin||readOceanDawn(read(oceanDawnKey))?.run.origin||oceanInvitation()
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const sm=t=>'<small>'+t+'</small>'
const b=(a,t,c='',attr='')=>'<button type="button" data-frost="'+a+'" class="'+c+'" '+attr+'>'+t+'</button>'
const gold=(a,t)=>b(a,t,'fe-gold')
const row=(...items)=>'<div class="fe-row">'+items.join('')+'</div>'
const copy=(h,p)=>'<div><h2>'+h+'</h2>'+(p?'<p>'+p+'</p>':'')+'</div>'
const back=()=>b('back','Back')
const no=g=>'№ '+g.origin.number
const oak=g=>g.origin.name+' '+no(g)
const side=id=>id==='left'?'Bay':'Hill'
const night=g=>nights[g.seed]
const left=g=>limit(g)-g.turn
const wind=(g,i)=>{
  const {side:id,speed}=draft(g,i)
  return side(id)+' '+['','whisper','breeze','gust'][speed]
}
const orders=g=>{
  const {own,share}=season(g)
  return 'Our café '+own+'/8 &nbsp; · &nbsp; Nell '+share+'/3'
}
const casks=g=>b('book','Winter book'+sm(orders(g)))
const views=['room','barrel','crate','left','right','pan']
const objects=['Room','Barrel','Crate','Bay shutter','Hill shutter','Coolship']
function offer(g){
  const lesson=g.bonus?'Nell is here for an extra watch.':g.seed===4?
    'A short, still night. Nell needs an extra watch to share.':g.seed>=2?
    'Gusts can pin one shutter shut when both are open.':
    'Tap the shutters to try the wind. Take turns or keep the whole pan.'
  const {own,share}=season(g)
  const personal=g.seed===4&&!g.bonus
  return copy(g.seed||g.bonus?night(g).name:'A call from Nell',g.seed||g.bonus?lesson:
    '“Jules, my cooler’s out. Can I have the pan after you?”')+
    (g.seed||g.bonus?'':sm('Six nights to fill 8 barrels for us and 3 for Nell.'))+
    row((personal?b:gold)('share','Share the night'+sm('1 barrel each')),(personal?gold:b)('full','Fill the pan'+sm('2 for our café')))+
    row(shutter(g,'left'),shutter(g,'right'),b('book','Book'+sm(own+'/8 · '+share+'/3')))
}
function shutterLabel(g,id){
  return side(id)+sm((g.lock===id?'Stuck':g[id]?'Open':'Closed')+(g.mode==='offer'?' shutter':''))
}
function shutter(g,id){
  return b(id,shutterLabel(g,id),g[id]?'fe-current':'',
    g.lock===id||!left(g)?'disabled':'aria-pressed="'+g[id]+'"')
}
function progress(g){
  const {low,high}=band(g),p=forecast(g),top=high+2,position=v=>Math.min(100,100*v/top)
  return '<div class="fr-meter" aria-hidden="true"><i style="width:'+position(g.cool)+'%"></i>'+
    '<span style="left:'+position(low-.5)+'%;width:'+position(high-low+1)+'%"></span>'+
    '<em style="left:'+position(g.cool)+'%"></em>'+
    (!ready(g)&&left(g)?'<strong style="left:'+position(p)+'%"></strong>':'')+'</div>'
}
function watch(g){
  const {low,high}=band(g),p=forecast(g),now=ready(g)
  const who=g.batch?'Nell’s batch':g.plan==='full'?'Full pan':'Your batch'
  const n=left(g),w=draft(g)
  const hint=now?'In the gold. Drain it now.':
    p>high?'Too cold next watch. Close a shutter.':
    p>=low?'Next watch reaches gold.':n===1?'Open wider. Dawn is close.':
    'Aim for gold. Tap the pan for the forecast.'
  const msg=g.lock?side(g.lock)+' stuck for one watch.':w.lock&&n>1?side(w.lock)+' will slam shut.':
    n>1?'Next · '+wind(g,g.turn+1):'Last watch'
  const details=now?'Cooled '+g.cool+' · '+(g.plan==='share'&&!g.batch?'Make room for Nell.':'Time for oak.'):
    'Now '+g.cool+' · Next '+p+' · Gold '+low+'–'+high
  return '<div class="fr-status"><h2>'+who+'</h2>'+sm(n+' '+(n===1?'watch':'watches')+' left')+'</div>'+
    '<p class="'+(now?'fr-hit':p>high?'fr-risk':'')+'">'+hint+'</p>'+progress(g)+sm(details)+
    row(shutter(g,'left'),shutter(g,'right'),b('undo','Undo'))+
    (now?gold('rack','Drain to barrel '+(g.batch?'· Nell':no(g))):
      row(b('pan',wind(g)+sm(msg)),gold('wait','Pass one watch'+sm('Cool +'+w.gain))))
}
function handoff(g){
  return copy('Make room for Nell','Your wort is in '+no(g)+'. Nell’s hot batch is ready. The pan is empty again.')+
    sm(left(g)+' watches left · '+wind(g))+row(b('undo','Undo'),gold('partner','Fill for Nell'))
}
function finish(g,tag){
  const {won,done,own,share}=season(g)
  const cold=g.cool>band(g).high
  const headline=g.won?(won?'Both cafés stay open':g.batch?'Two barrels by dawn':'A full pan for home'):
    cold?'Past the gold':g.first?'Nell ran out of night':'The sun is up'
  const loss=g.plan==='share'&&g.seed===4&&!g.bonus?'Try one full pan tonight. Save a tasting to get a seventh watch.':
    cold?'The wind cooled the pan too far. Nell can help you try again.':
    g.plan==='share'&&!g.batch?'Nell needed more time. Get your batch into oak sooner.':'The pan is still warm. Try catching more wind early.'
  const result=won?(share===4?'“Four nights together. I’ve saved a cask for the next young brewer.”':
    '“You filled both cellars, Jules. That spare barrel is for '+g.origin.who+'’s table.”'):
    done===6?(share<3?'Nell needs another turn. Revisit a full pan.':'Our café is short. Revisit a shared night.'):
    g.batch?'“I’ll bring the spare cask, Jules.” '+g.origin.who+' has a seat at both cafés.':
    'Two barrels for '+g.origin.who+'’s café. Nell still needs '+Math.max(0,3-share)+' this winter.'
  const memory=tag?.choice===null&&same(g,tag.run)
  const canFix=!g.won&&!(g.plan==='share'&&g.seed===4&&!g.bonus)
  return copy(headline,g.won?result:loss)+
    (memory?sm('Remember '+samples(tag).oak.toLowerCase()+' in the older '+no(g)+' for 5 am.'):'')+
    row(casks(g),tag?.choice===null?b('crate','From Margot'):gold('keep','Save for 5 am'+sm('Get an extra watch')))+
    row(!g.won?b('undo','Undo'):b('barrel',won?'Our mark':'See '+no(g)),b('retry','Replay'),canFix?gold('help','Ask Nell'):gold('next','Next night'))
}
function book(g){
  return copy('Six cold nights','Supply 8 barrels for our café and 3 for Nell. Replaying a night replaces its delivery only on a win.')+
    sm(orders(g))+'<div class="fr-week">'+nights.map((v,i)=>b('night'+i,(i+1)+' · '+v.name+
      sm(g.ledger[i]==='full'?'2 for home':g.ledger[i]?'1 each':i===g.seed?'Tonight':'Open'),i===g.seed?'fe-current':'')).join('')+'</div>'+back()
}
function barrel(g){
  const o=g.origin
  return copy(oak(g),season(g).won?'“Two names on one cask. Let’s have '+o.who+' open it when the beer is ready.”':'“I copied the '+(o.marks[0]||o.mark?'chalk mark':'number')+' from the bottle Margot sent. This Maine barrel is for '+o.who+'.”')+
    sm('Last tasting · '+o.note+' and '+caskNote(o).toLowerCase()+' · '+o.tree+' orchard')+
    (ready(g)?row(back(),gold('rack','Drain to oak')):back())
}
function crate(g){
  const o=g.origin
  return copy('Margot’s crate','“From the cellar in Belgium. When this brew has aged, try our family blend for '+o.who+'.”')+
    sm(o.fills[0].map(i=>[o.number,52,68][i]).join(' + ')+' · Family recipe')+back()
}
function pan(g){
  const winds=night(g).wind.slice(0,limit(g)).map((w,i)=>'<i class="'+(i===g.turn?'fr-current':'')+'">'+(w<0?'Bay':'Hill')+sm('●'.repeat(Math.abs(w)))+'</i>').join('')
  return copy('Reading the wind','Face the wind to cool fastest. Open both to let steam out. The white diamond shows where you’ll land next watch.')+
    '<div class="fr-map">'+winds+'</div>'+sm(g.seed>=2?'Both open in a gust? The windy side sticks shut next watch.':'A watch passes only when you choose.')+back()
}
function lesson(h){
  const shutters=h.left?h.right?'both shutters open':'only Bay open':h.right?'only Hill open':'both shutters shut'
  const {gain,lock}=draft(h)
  return copy('Go back to watch '+(h.turn+1)+'?',
    '“Try '+shutters+' in the '+wind(h)+'. '+(lock?'We can spare a stuck latch.':gain===1?'Let the last of the steam drift off.':h.plan==='share'&&!h.batch?'That leaves time for my batch.':'We can still make it by dawn.')+'”')+
    sm('Nell sets the shutters · Cool +'+gain+' · You play from there')+row(back(),gold('rewind','Try her idea'))
}
function dawn(s,remind){
  const g=s.run,{answer,oak:hint,other,tastes}=samples(s)
  if(s.choice===null)return copy('Find '+no(g),remind?'“I remember '+hint.toLowerCase()+' in '+no(g)+'. Try that glass.”':
    '“Two older beers, same blend. Which glass came from our cask?”')+
    row(...tastes.map((t,i)=>b('glass'+i,'Glass '+['A','B'][i]+sm(t))))+sm('Aged samples · '+other+' and ours')+row(b('back','Taste later'),remind?'':b('remember','Recall the oak'))
  return copy(s.choice===answer?'You knew the cask':'It was glass '+['A','B'][answer],
    '“'+hint+' from '+no(g)+'. I’ll take the early watch so we have longer next time.”')+
    sm('Nell offers a seventh watch for '+night(g).name.toLowerCase()+'.')+row(back(),gold('visit','Take her offer'))
}

export function frostRoom({stopWalk,moving,play,svg,sound,toggleSound}){
  const d=document.createElement('dialog')
  d.id='frost';d.setAttribute('aria-label','The First Frost')
  document.body.append(d)
  const $=q=>d.querySelector(q)
  const round=(a,pic,label)=>b(a,svg(pic),'fe-round','aria-label="'+label+'"')
  const reduced=matchMedia('(prefers-reduced-motion:reduce)')
  const motion=()=>moving()&&!reduced.matches
  let advice,remind,g,invite,tag,raw,snapshot,overlay,proposal,unsaved,error,timer,stage,done,press,station
  let inside=false
  const drawStage=(lesson,live)=>stage?.draw({...sceneView(g),lesson,pub:pub.view(),live})
  const cellar=timberRoom({d,play,getStage:()=>stage,getWinter:()=>readFrost(read(frostKey))||g,
    repaint:paint,round,sound,toggleSound,leave,drawStage})
  const atBar=()=>inside==='taproom'
  const titleForRoom=()=>atBar()?'The open house':inside?'Behind the barn door':'The First Frost'
  const pub=tapRoom({d,play,motion,repaint:paint,round,sound,toggleSound,leave,getStage:()=>stage,
    draw:live=>drawStage(cellar.view(),live),getGame:()=>cellar.game,getTag:()=>cellar.tag})
  const order=winterRoom({d,play,round,sound,toggleSound,stage:()=>stage,repaint:paint,shift:pub.ordersForCase,leave,
    back:()=>{
      try{history.replaceState(history.state,'','#open-house')}catch{}
      inside='taproom';d.dataset.inside=inside
      d.setAttribute('aria-label',titleForRoom())
      stage.startInside(inside);load()
    }})
  const orchard=cherryRoom({d,play,round,sound,toggleSound,stage:()=>stage,repaint:paint,
    back:()=>switchCampaign(false)})
  const quay=crossingRoom({d,round,play,sound,toggleSound,motion,repaint:paint,back:()=>switchCampaign(true)})
  const supper=supperRoom({d,round,play,sound,toggleSound,repaint:paint,back:()=>switchCampaign('quay')})
  const weekend=weekendRoom({d,play,round,sound,toggleSound,repaint:paint,stage:()=>stage,back:()=>switchCampaign('supper'),restore:restoreWeekend})
  const jo=joRoom({d,play,round,motion,stage:()=>stage,repaint:paint,back:()=>switchCampaign('weekend'),restore:restoreWeekend})
  function restoreWeekend(){
    inside=jo.active?jo.where:weekend.where
    d.dataset.inside=String(inside)
    stage.startInside(inside,jo.active?jo.station:weekend.station)
  }
  function switchCampaign(fruit){
    clearTimeout(timer);cellar.cancel()
    const fromTable=supper.active
    jo.close();weekend.close();supper.close();order.close();orchard.close();quay.close()
    const dest=fruit==='jo'?jo.load():fruit==='weekend'?weekend.load():fruit==='supper'?supper.load():fruit==='quay'?quay.load(fromTable):fruit?orchard.load():order.load()
    inside=dest==='taproom'?dest:dest==='cellar'
    d.dataset.inside=String(inside)
    try{history.replaceState(history.state,'',fruit==='jo'?'#jos-winter':fruit==='weekend'?'#open-cellar':fruit==='supper'?'#supper-table':fruit==='quay'?'#last-crossing':fruit?'#orchard-call':'#next-winter')}catch{}
    stage.startInside(inside,jo.active?jo.station:weekend.station)
    paint()
  }
  const tending=()=>jo.active||weekend.active||supper.active||order.active||orchard.active||quay.active
  function orderStart(){
    pub.freeze();cellar.cancel()
    try{history.replaceState(history.state,'','#next-winter')}catch{}
    const dest=order.load()
    paint()
    if(dest!=='taproom')stage.focus(dest)
  }
  function cross(toCellar){
    if(!d.open||toCellar===inside)return
    if(tending()){
      inside=toCellar;d.dataset.inside=String(inside)
      return paint()
    }
    if(atBar())pub.freeze()
    cellar.cancel()
    inside=toCellar
    d.dataset.inside=String(inside)
    d.setAttribute('aria-label',titleForRoom())
    try{history.replaceState(history.state,'',atBar()?'#open-house':inside?'#behind-the-barn':'#first-frost')}catch{}
    if(inside){
      overlay='';proposal=null;cellar.load();if(atBar())pub.load();paint()
    }else{
      station=0
      if(raw!==read(frostKey))load()
      else{sync();paint()}
    }
  }
  const morning=()=>overlay==='dawn'||overlay==='confirm'&&proposal.visit
  function current(){
    if(!d.open||overlay==='stale')return false
    if(raw===read(frostKey))return true
    overlay='stale';paint();return false
  }
  function sync(){
    invite=source()
    const data=read(frostDawnKey),next=readFrostDawn(data)
    if(data!==snapshot&&morning()){
      overlay=next&&next.sealed===tag?.sealed&&same(next.run,tag.run)?'dawn':'stale'
      proposal=null
    }
    if(proposal&&!proposal.visit&&!same(proposal.next.origin,invite)){overlay='stale';proposal=null}
    snapshot=data;tag=next
    if(overlay==='dawn'&&(!tag||Date.now()<tag.due))overlay='stale'
  }
  function refresh(){
    if((tending()||inside)&&d.open)return paint()
    if(!current())return
    sync();paint()
  }
  function save(){
    if(!current())return
    const s=JSON.stringify(g)
    try{
      if(s!==raw)localStorage.setItem(frostKey,s)
      raw=s;unsaved=false
    }catch{unsaved=true}
    paint()
  }
  function load(){
    overlay='';proposal=null;error=false;sync()
    raw=read(frostKey)
    g=readFrost(raw)||newFrost(invite)
    cellar.load()
    pub.load()
    if(inside)paint()
    else save()
  }
  function record(s){
    if(snapshot!==read(frostDawnKey))return refresh()
    try{
      const str=JSON.stringify(s)
      localStorage.setItem(frostDawnKey,str);snapshot=str;tag=s;error=false
      play('clink')
    }catch{error=true}
    paint()
  }
  function focus(id){
    station=views.indexOf(id)
    stage.focus(id)
  }
  function paint(){
    clearTimeout(timer)
    if(!d.open)return
    const now=Date.now()
    if(jo.active||weekend.active){
      const room=jo.active?jo:weekend,due=room.due
      if(Number.isFinite(due)&&due>now)timer=setTimeout(refresh,Math.min(86400000,due-now+30))
      room.paint(inside,(data,weekendFrame,live)=>stage.draw({...sceneView(g),lesson:cellar.view(),pub:pub.view(),weekend:data,
        weekendFrame,live,fill:0,steam:0,left:true,right:true}))
      return
    }
    if(supper.active){
      if(supper.due>now)timer=setTimeout(refresh,Math.min(86400000,supper.due-now+30))
      supper.paint(data=>stage.draw({supper:data,live:false,left:true,right:true}))
      return
    }
    if(quay.active){
      if(quay.due>now)timer=setTimeout(refresh,quay.due-now+30)
      quay.paint(frame=>stage.draw({quay:frame,live:false,left:true,right:true}))
      return
    }
    if(orchard.active){
      if(orchard.due>now)timer=setTimeout(refresh,orchard.due-now+30)
      orchard.paint(inside,(caseOrder,bough,live)=>stage.draw({...sceneView(g),lesson:cellar.view(),pub:pub.view(),
        caseOrder,bough,live,fill:0,steam:0,left:true,right:true}))
      return
    }
    const trialTime=order.active?order.due:readTrial(read(trialKey))?.due
    if(order.active){
      const pair=readPair(read(pairKey))
      const t=Math.min(trialTime>now?trialTime:Infinity,pair?.choice===null&&pair.due>now?pair.due:Infinity)
      if(Number.isFinite(t))timer=setTimeout(refresh,t-now+30)
      order.paint(inside,(caseOrder,live)=>stage.draw({...sceneView(g),lesson:cellar.view(),pub:pub.view(),caseOrder,live,
        fill:caseOrder.year===2027?.88:0,steam:caseOrder.year===2027?.28:0,left:true,right:true}))
      return
    }
    const at=cellar.update()
    const visit=pub.due()
    const due=Math.min(trialTime>now?trialTime:Infinity,visit>now?visit:Infinity,at>now?at:Infinity,!inside&&tag?.choice===null&&tag.due>now?tag.due:Infinity)
    if(Number.isFinite(due))timer=setTimeout(refresh,due-now+30)
    if(atBar()){pub.paint();return}
    if(inside){cellar.paint();d.scrollTop=0;return}
    const mode=d.dataset.mode=overlay||g.mode
    const h=morning()?tag.run:g
    const title=unsaved?'Unsaved · this tab':error?'Tasting not saved':morning()?'Cellar tasting':
      (g.bonus?'Nell’s watch':'Maine · 2024')+' · '+(g.seed+1)+'/6'
    $('header').innerHTML='<div>'+sm(title)+'<h1>'+oak(h)+'</h1></div>'+
      round('audio',sound()?'sound':'mute','Toggle sound')+round('exit','close','Back to Across the Ocean')
    const held=!tag?'':tag.choice!==null?b('taste','Morning glass'):Date.now()>=tag.due?
      gold('taste','Taste now'):'<span>Saved · 5 am</span>'
    $('.fe-tags').innerHTML=overlay?'':held+(!same(invite,g.origin)?b('fresh','New crate'):'')+
      b('cellar',cellar.due?'Jo’s tasting':'Cellar')+b('view','View · '+objects[(station+1)%views.length])
    const panels={offer,watch,handoff,finish:()=>finish(g,tag),book,crate,pan,barrel,dawn:()=>dawn(tag,remind),help:()=>lesson(advice),
      stale:()=>copy('The night changed','Another tab has the watch.')+gold('reload','Catch up'),
      confirm:()=>copy(proposal.visit?'Take the early watch?':'Use this crate?',
        'Return to '+oak(proposal.next)+'. This replaces your current watch. Your deliveries and tasting stay safe.')+
        row(b('cancel','Cancel'),gold('switch',proposal.visit?'Replay night':'Start over'))}
    const active=document.activeElement?.dataset.frost,panel=$('.fr-panel')
    panel.innerHTML=panels[mode](g)
    stage.draw({...sceneView(h),lesson:cellar.view(),pub:pub.view(),live:!overlay})
    if(active)panel.querySelector('[data-frost="'+active+'"]:enabled')?.focus({preventScroll:true})
    d.scrollTop=0
  }
  function action(a){
    if(!d.open)return
    if(jo.active)return jo.action(a,inside)
    if(weekend.active&&a==='takeShift')return switchCampaign('jo')
    if(weekend.active)return weekend.action(a,inside)
    if(supper.active&&a==='toWeekend')return switchCampaign('weekend')
    if(supper.active)return supper.action(a)
    if(quay.active&&a==='toSupper')return switchCampaign('supper')
    if(quay.active)return quay.action(a)
    if(orchard.active&&a==='toQuay')return switchCampaign('quay')
    if(orchard.active)return orchard.action(a,inside)
    if(order.active&&a==='orchardStart')return switchCampaign(true)
    if(order.active)return order.action(a,inside)
    if(atBar()&&a==='caseStart')return orderStart()
    if(atBar())return pub.action(a)
    if(inside)return cellar.action(a)
    if(a==='exit')return leave()
    if(a==='reload')return load()
    if(!current())return
    if(a==='audio'){toggleSound();return paint()}
    if(a==='back'||a==='cancel'){
      overlay=proposal?.visit?'dawn':''
      proposal=null;return paint()
    }
    if(a==='fresh'||a==='visit'&&overlay==='dawn'&&tag.choice!==null){
      const visit=a==='visit'
      proposal={visit,next:visit?morningRun(tag,g):newFrost(invite,0,false,g.ledger)}
      overlay='confirm';return paint()
    }
    if(a==='switch'&&overlay==='confirm'){
      if(proposal.visit?snapshot!==read(frostDawnKey):!same(source(),proposal.next.origin))return refresh()
      g=proposal.next;proposal=null;overlay='';focus('room');return save()
    }
    if(a==='taste'&&tag&&Date.now()>=tag.due){
      remind=false;overlay='dawn';return paint()
    }
    if(overlay==='dawn'&&a==='remember'){remind=true;return paint()}
    if(overlay==='help'&&a==='rewind'){
      g=advice;overlay='';focus('room');return save()
    }
    if(overlay==='dawn'&&/^glass[01]$/.test(a)){
      const next=pickFrost(tag,Number(a.at(-1)),Date.now())
      if(next!==tag)record(next)
      return
    }
    if(overlay==='book'&&/^night[0-5]$/.test(a)||overlay==='barrel'&&a==='rack')overlay=''
    if(overlay)return
    if(a==='keep'&&(!tag||tag.choice!==null)){
      const s=sealFrost(g,Date.now())
      if(s)record(s)
      return
    }
    if(a==='help'&&(advice=askNell(g))){overlay='help';return paint()}
    if(a==='cellar'){stage.focus('cellar');return}
    if(a==='view'){
      focus(views[(station+1)%views.length]);return paint()
    }
    if(['book','barrel','crate','pan'].includes(a)){
      if(a!=='book')focus(a)
      overlay=a;return paint()
    }
    if((a==='left'||a==='right')&&!['watch','offer'].includes(g.mode)){
      focus(a);overlay='pan';return paint()
    }
    const h=playFrost(g,a)
    if(h===g)return
    if(h.won){play('release');if(season(h).won)focus('barrel')}
    else if(a==='rack'||a==='partner'||a==='full')play('pour')
    else if(a==='left'||a==='right')play('bar-slide')
    else if(a==='wait')play('clink')
    else if(a==='share')play('inn-bell')
    if(['full','share','partner','retry','next'].includes(a)||a.startsWith('night'))focus('room')
    g=h;save()
  }
  function open(backToOcean,inCellar=false,campaign=false){
    if(d.open)return
    inside=inCellar;d.dataset.inside=String(inside)
    d.setAttribute('aria-label',titleForRoom())
    stopWalk();done=backToOcean;station=0
    d.innerHTML='<div class="fe-layout"><header></header><div class="fe-view"><canvas aria-label="Drag to look around the barn. Walk through the doorway. Tap the casks, shutters, pan or crate."></canvas></div><div class="fe-tags"></div><div class="fe-panel fr-panel" aria-live="polite"></div></div>'
    document.body.classList.add('tending-night')
    d.showModal()
    stage=frostStage($('canvas'),{moving:motion,onCross:cross,onHold:(...args)=>{if(!tending())cellar.hold(...args)},onHit:id=>{
      if(jo.active)return jo.hit(id,inside)
      if(weekend.active)return weekend.hit(id,inside)
      if(orchard.active)return orchard.action(id,inside)
      if(order.active)return order.action(id,inside)
      if(atBar())return pub.action(id)
      if(inside)return cellar.action(id)
      if(id==='door'&&!overlay)return action('cellar')
      if(!overlay&&views.includes(id)){
        if(id==='room'){focus(id);paint()}
        else action(id)
      }
    }})
    if(campaign){
      raw=read(frostKey);g=readFrost(raw)||newFrost(source());cellar.load();pub.load()
      const dest=campaign==='jo'?jo.load():campaign==='weekend'?weekend.load():campaign==='supper'?supper.load():campaign==='quay'?quay.load():campaign==='orchard'?orchard.load():order.load()
      inside=dest==='taproom'?dest:dest==='cellar'
      d.dataset.inside=String(inside)
    }
    if(inside)stage.startInside(inside,jo.active?jo.station:weekend.station)
    d.dataset.render=stage.real?'three':'still'
    if(campaign)paint();else load()
  }
  function leave(notify=true){
    if(!d.open)return
    clearTimeout(timer)
    jo.close();weekend.close();supper.close();quay.close();orchard.close();order.close();pub.close();cellar.cancel();d.close();stage?.dispose();stage=press=null;d.replaceChildren()
    document.body.classList.remove('tending-night')
    if(notify)done()
  }
  d.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return
    press=e.target.closest('[data-frost]')
    if(weekend.active&&press&&weekend.down(press,e)){press=null;return}
    if(tending())return
    if(atBar()&&press&&pub.press(e,press)){press=null;return}
    if(inside===true&&press)cellar.hold(press.dataset.frost,true)
  })
  d.addEventListener('pointerup',e=>{
    // A tap just after a coalesced swipe can have a down/up pair but
    // no synthetic click. Accept the lift only on the original control.
    // Clearing press also suppresses a trailing compatibility click.
    if(weekend.active&&weekend.up(e))return
    if((jo.active||weekend.active||supper.active||orchard.active||quay.active)&&e.pointerType==='touch'&&press&&e.isPrimary){
      const control=press
      press=null
      if(!control.disabled&&control.contains(document.elementFromPoint(e.clientX,e.clientY)))action(control.dataset.frost)
      return
    }
    if(tending()||inside!==true||!press||!e.isPrimary)return
    const id=press.dataset.frost
    const lost=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-frost]')!==press
    if(lost)press=null
    cellar.hold(id,false,lost)
  })
  d.addEventListener('pointercancel',()=>{
    if(weekend.active)weekend.pause()
    if(!tending()&&inside===true&&press)cellar.hold(press.dataset.frost,false,true)
    press=null
  })
  d.addEventListener('click',e=>{
    const el=e.target.closest('[data-frost]')
    if(!el||el.disabled||e.detail&&press!==el)return
    press=null;action(el.dataset.frost)
  })
  d.addEventListener('cancel',e=>{e.preventDefault();if(jo.active){action('backWeekend');return}if(weekend.active){action('toTable');return}if(supper.active){supper.cancel();return}if(quay.active){quay.cancel();return}if(orchard.active){action(d.dataset.mode==='cherryPair'?'fruitBack':'leaveFruit');return}if(order.active){action(['trial','variant'].includes(d.dataset.mode)?'caseBack':'caseReturn');return}if(atBar()){pub.action('pubDoor');return}if(inside){if(cellar.blocked)action(d.dataset.mode==='stale'?'catchup':'back');else action('barn')}else if(overlay)action(overlay==='stale'?'reload':'cancel');else leave()})
  window.addEventListener('blur',()=>weekend.pause())
  window.addEventListener('pageshow',refresh)
  window.addEventListener('pagehide',()=>{if(!tending()&&atBar()&&d.open)pub.freeze()})
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();else if(weekend.active)weekend.pause();else if(!tending()&&atBar()&&d.open)pub.freeze();else if(inside)cellar.cancel()})
  window.addEventListener('storage',e=>{
    if(!e.key||[joKey,joLetter,weekendKey,keyRing,tableKey,toastKey,runKey,letterKey,cherryKey,pairKey,caseKey,trialKey,tapKey,tapDawnKey,timberKey,timberDawnKey,frostKey,frostDawnKey,oceanKey,oceanDawnKey,'coolship-family-reserve-1','coolship-reserve-dawn-1'].includes(e.key))refresh()
  })
  return {open,leave,get active(){return d.open}}
}
