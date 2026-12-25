import {aim,beginShift,canToast,ended,finishShift,flow,readRoad,releaseTap,roadKey,rush,showLine,startPull,stops,tapNames,toastRisk,train} from './fair.js'
import {drawFairMap} from './fair-map.js'
import {pourStage} from './pour-stage.js'
import {portrait} from './medallion.js'
import {nextDawn} from './night-watch.js'
import {weekendKey,keyRing,readKeys,readWeekend,litCount} from './weekend.js'
import {joCaption} from './jo.js'
import './road.css'

function weekendCaption(){
  try{
    const key=readKeys(localStorage.getItem(keyRing))
    if(key?.pending)return key.due<=Date.now()?'Jo is here · Find her tasting note':'Jo has the key · Back after 5 am'
    const g=readWeekend(localStorage.getItem(weekendKey))
    if(g)return g.phase==='carry'?'Bring back the glass':litCount(g)+' of 6 cafés · Return to Maine'
  }catch{}
  return 'Find a barrel · Pour for two families'
}

const guests=['Mieke','Jules','Léa']
const keyOf=i=>i?'cherry':'gold'
const small=text=>'<small>'+text+'</small>'
const btn=(id,text,cls='',attrs='')=>'<button type="button" data-road="'+id+'" class="'+cls+'" '+attrs+'>'+text+'</button>'
const gold=(id,text)=>btn(id,text,'rd-big gold')
const link=(id,text)=>btn(id,text,'rd-link')
const stars=n=>'<span class="rd-stars" aria-label="'+n+' of 3 stars">'+'★'.repeat(n)+'<i>'+'☆'.repeat(3-n)+'</i></span>'
const cup='<svg viewBox="0 0 50 52" aria-hidden="true"><path d="M12 6H38L36 19Q35 31 25 33Q15 31 14 19ZM13 10H4Q4 25 17 25M37 10H46Q46 25 33 25M25 33V42L16 46V48H34V46L25 42M22 33H28M11 3H39M25 10l3 5 5 1-4 4 1 6-5-3-5 3 1-6-4-4 5-1z"/></svg>'
const oneOf=items=>items[Math.floor(Math.random()*items.length)]
const proof=(b,id)=>b.training.filter(k=>k===id).length
const getRaw=()=>{try{return localStorage.getItem(roadKey)}catch{return null}}

export function roadRoom({icon,play,sound,svg,toggleSound,moving,stopWalk,chooseMode,hasFarm,resumePass,resumeBar,resumeQuiet,resumeRun,resumeGrove,resumeTwins}){
  const d=document.createElement('dialog')
  d.id='road'
  d.setAttribute('aria-label','Road to Brussels')
  document.body.append(d)
  const find=q=>d.querySelector(q)
  let raw,b,selected,stage,screen,last,back,held,tick,frame,issue='',outcome,meter
  const now=()=>performance.now()
  const time=()=>now()/1000
  const count=()=>b.stars.reduce((a,x)=>a+x,0)
  function save(){
    if(raw!==getRaw()){
      issue='Another tab changed the tour. Reload for the latest stop.'
      return
    }
    try{
      const str=JSON.stringify(b)
      localStorage.setItem(roadKey,str)
      raw=str
    }catch{issue='Tour progress is only available until you leave this tab.'}
  }
  let tagTimer
  function stop(){
    clearTimeout(tagTimer)
    held=null
    play('tap-off')
    meter=null
    cancelAnimationFrame(frame)
    stage?.dispose()
    stage=null
  }
  function leave(notify=true){
    if(!d.open)return
    if(screen==='bar'&&held)interrupt()
    stop()
    d.close()
    d.replaceChildren()
    document.body.classList.remove('tending-night')
    const done=back
    back=null
    if(notify)done?.()
  }
  function open(kind,done){
    if(d.open)return
    stopWalk()
    raw=getRaw()
    b=readRoad(raw)
    selected=b.open
    back=done
    issue=''
    document.body.classList.add('tending-night')
    d.showModal()
    if(kind==='modes')return modes()
    launch(kind)
  }
  function launch(kind){
    if(b.run)return pause()
    if(b.training.length<b.open)return lesson()
    if(kind==='last'&&b.open)return start(true)
    if(!b.open)return start()
    route()
  }
  function screenFor(view,content){
    stop()
    screen=d.dataset.view=view
    d.dataset.status=''
    d.innerHTML='<div class="rd-frame">'+content+'</div>'
    d.scrollTop=0
    if(issue){
      const el=document.createElement('div')
      el.className='rd-error'
      el.textContent=issue
      find('.rd-frame').append(el)
    }
    find('h1')?.focus({preventScroll:true})
  }
  const head=(title,kicker,exit='quit')=>'<div class="rd-head">'+icon('wheat')+'<div>'+small(kicker)+'<h1 tabindex="-1">'+title+'</h1></div>'+
    (title==='Game modes'?btn('frost','Maine','rd-valley','aria-label="Maine · First Frost"')+btn('valley','The Valley','rd-valley'):'')+btn(exit,svg('close'),'rd-round','aria-label="Leave"')+'</div>'
  // A phone may sleep on the mode picker overnight. Keep its tasting
  // labels current without tearing down buttons under a returning thumb.
  function wakeTags(){
    if(!d.open||screen!=='modes')return
    for(const [id,resume] of [['jo',joCaption],['weekend',weekendCaption],['grove',resumeGrove],['twins',resumeTwins]]){
      find('[data-road="'+id+'"] small').textContent=resume()
    }
    clearTimeout(tagTimer)
    tagTimer=setTimeout(wakeTags,nextDawn(Date.now())-Date.now()+50)
  }
  window.addEventListener('pageshow',wakeTags)
  window.addEventListener('storage',wakeTags)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)wakeTags()})
  function modes(){
    const pick=(id,pic,name,caption)=>btn(id,icon(pic)+'<span>'+name+small(caption)+'</span>','rd-mode')
    const pass=resumePass?.(),bar=resumeBar?.(),quiet=resumeQuiet?.(),compact=pass||bar||quiet
    screenFor('modes',head('Game modes','Coolship')+'<div class="rd-menu">'+
      pick('jo','blend','Jo’s First Winter',joCaption())+
      pick('weekend','key','Open Cellar Weekend',weekendCaption())+
      pick('run','map','The Bottle Run',resumeRun())+
      pick('grove','cherry','The Cherry Trees',resumeGrove())+
      pick('twins','cellar','Two Barrels',resumeTwins())+
      (quiet?pick('quiet','door','The Quiet Years',quiet):'')+
      (bar?pick('bar','flight','A Changing Bar',bar):'')+
      (pass?pick('pass','key','Pass It On',pass):'')+
      pick('hands','blend','Many Hands','Blend for the valley')+
      pick('rush','flight','Saturday Rush','Serve the regulars')+
      pick('rain','cherry','Harvest Before Rain','Sort sour cherries · Two summers with Léa')+
      pick('doors','door','Open Doors','1997 · Six pours to bring the valley back')+
      pick('lease','key','Save the Farm','Keep the farm and share a cask with Victor')+
      pick('tour','map','Road to Brussels',b.run?(b.run.last?'Finish Last Call first':'Resume your shift'):'Pour at five fairs · Win the cup')+
      (b.open?pick('last','bell','Last Call',b.run?(b.run.last?'Resume your run':'Finish your current shift first'):'Three misses and the doors close'):'')+
      pick('story','family','The Last Bottle','Choose a character · Bring Lucie’s beer back')+
      (hasFarm()?pick('farm','brew','Your brewery','Continue your family business'):'')+
      pick('walk','walk','Free walk',compact?'Explore the rooms':'Explore the rooms at your own pace')+
      pick('night','moon','Night Cellar',compact?'Three real mornings':'Raise one cask over three real mornings')+'</div>')
    wakeTags()
  }
  function route(){
    if(b.training.length<b.open)return lesson()
    const t=stops[selected]
    const caption=selected>b.open?'Win at '+stops[selected-1].name+' to get an invitation.':t.intro
    const action=selected>b.open?gold('current','Go to '+stops[b.open].name):gold('start',(b.stars[selected]?'Replay ':'Play ')+t.name)
    screenFor('route',head('Road to Brussels',b.cup?'Cup won · '+count()+'/15 stars':'Tour · '+count()+'/15 stars')+
      '<div class="rd-map"><canvas aria-label="Tour from the family yard to Brussels"></canvas></div>'+
      '<div class="rd-body"><div class="rd-row"><h2>'+t.name+'</h2>'+stars(b.stars[selected])+'</div>'+
      '<p>'+caption+'</p>'+small(t.goal+' cheers · '+t.count+' guests'+(b.best[selected]?' · Best '+b.best[selected]:''))+
      action+'<div class="rd-links">'+(b.open?link('last',icon('bell')+' Last Call'+(b.lastBest?' · '+b.lastBest:b.open===1?' · New':'')):'')+
      (b.training.length?link('skills','Skills · '+b.training.length):'')+'</div></div>')
    const canvas=find('canvas')
    const draw=()=>drawFairMap(canvas,{...b,selected})
    const marks=draw()
    document.fonts.ready.then(()=>{if(canvas.isConnected)draw()})
    marks.forEach(({x,y},i)=>{
      const el=document.createElement('button')
      el.dataset.road='place'+i
      el.style.cssText='left:'+x*100+'%;top:'+y*100+'%'
      el.setAttribute('aria-label',stops[i].name+(i>b.open?' locked':' · '+b.stars[i]+' stars'))
      el.setAttribute('aria-pressed',String(i===selected))
      canvas.parentElement.append(el)
    })
  }
  function lesson(change=false){
    const steady=proof(b,'steady'),bold=proof(b,'bold')
    const teach=(id,n,text,hint,points)=>btn(id,portrait(n)+'<span>'+text+small(hint)+'</span><em>×'+points+'</em>','rd-mode',''+(change?'disabled':''))
    screenFor('train',head(change?'Your skills':'Who will train you?',change?'Family training':'One new skill point')+
      '<div class="rd-menu"><p>'+(change?'Reassign your points at any time. Your stars stay.':'Pick a lesson. The whole family benefits at every stop.')+'</p>'+
      teach('steady',1,'Émile · Steady hand','Widen the band by 12% of its original size.',steady)+
      teach('bold',2,'Marie · Showmanship','Earn 10 extra points for each glass without a top-up.',bold)+
      (change?gold('retrain','Reassign points')+link('route','Back to the map'):
        small((b.open-b.training.length)+' point'+(b.open-b.training.length===1?'':'s')+' to spend · Change later on the map'))+'</div>')
  }
  function start(endless=false,seed=Math.floor(Math.random()*4294967296)){
    if(endless)selected=b.open
    beginShift(b,selected,seed,endless)
    save()
    play('bell')
    bar()
  }
  const muted=()=>svg(sound()?'sound':'mute')
  function bar(){
    const r=b.run
    selected=r.stop
    const t=stops[selected]
    screenFor('bar','<div class="rd-head"><div>'+small(r.last?'Last Call · Endless':'Road to Brussels · '+(r.stop+1)+'/5')+
      '<h1 tabindex="-1">'+(r.last?'The taproom':t.name)+'</h1></div>'+btn('audio',muted(),'rd-round','aria-label="Toggle sound"')+
      btn('pause','<svg viewBox="0 0 24 24"><path d="M8 5v14m8-14v14" stroke-width="4" /></svg>','rd-round','aria-label="Pause"')+'</div>'+
      '<div class="rd-tally"></div><div class="rd-guest" aria-live="polite"></div>'+
      '<div class="rd-stage"><canvas aria-label="Glass and working tap. Stop inside the marked band."></canvas><div class="rd-flash"></div></div>'+
      '<div class="rd-controls"><div class="rd-call" aria-live="polite"></div><div class="rd-levers"></div><div class="rd-extra"></div></div>')
    stage=pourStage(find('canvas'))
    ticket()
  }
  function tally(r,served=false){
    const t=stops[selected]
    find('.rd-tally').innerHTML='<span>'+icon(r.last?'flight':'star')+(r.last?(3-r.miss)+' lives':r.cheers+' / '+t.goal+' cheers')+
      '</span><span>'+(r.last?r.served+' served':'Guest '+Math.min(t.count,r.order+(served?0:1))+' / '+t.count)+'</span><b>'+r.points+' pts</b>'
  }
  function setGlass(a=b.run&&aim(b)){
    const r=b.run
    Object.assign(d.dataset,{status:'ready',fill:r.fill,order:r.order,leg:r.leg,target:a.target,margin:a.margin,rate:a.rate,need:keyOf(a.tap),recipe:a.recipe||'',blind:!!a.blind})
    paint(a)
  }
  function paint(a){
    const r=b.run
    if(meter)meter.style.setProperty('--red',(r.fill?100*r.ruby/r.fill:0)+'%')
    stage.paint({amount:r.fill,red:r.fill?r.ruby/r.fill:0,flow:held?a.tap+1:0,target:a.blind?0:a.target,margin:a.margin,time:time(),venue:a.level})
  }
  const prompt=msg=>{find('.rd-call').textContent=msg}
  function ticket(hint=''){
    const r=b.run,a=aim(b)
    const sequence=a.recipe?({.25:'A quarter cherry',.5:'Half cherry',.75:'Three quarters cherry'})[a.recipe]:a.parts.map(({tap},i)=>'<span class="rd-pour-'+tap+'" data-now="'+(r.leg===i)+'">'+(i<r.leg?svg('check'):'')+tapNames[tap]+'</span>').join('<i>then</i>')
    tally(r)
    find('.rd-guest').innerHTML='<div class="rd-face" style="--p:'+a.guest+'"></div><div>'+small(guests[a.guest]+(a.repeat?' · Back for more':a.recipe?' · Your blend':a.parts.length>1?' · One blend':' · One glass'))+
      '<div class="rd-parts">'+sequence+'</div></div>'+(r.streak>1?'<b>'+r.streak+' in a row</b>':'')
    find('.rd-levers').innerHTML=[0,1].slice(0,a.level?2:1).map(i=>btn(keyOf(i),icon(i?'cherry':'wheat')+
      '<span>Hold '+tapNames[i]+'</span>','rd-tap rd-'+keyOf(i),'aria-pressed="false" data-active="'+(!!a.recipe||i===a.tap)+'"')).join('')
    find('.rd-extra').innerHTML=a.blind?btn('reveal','Show band · Skip the bonus','rd-toast'):
      a.recipe?'<div class="rd-mix">Cherry share<div class="rd-meter" style="--want:'+100*a.recipe+'%"><i></i></div>+80 pts</div>':
      canToast(r)?btn('toast',r.toast?'Toast on · Double or spill':'Call a toast · Double stakes','rd-toast','aria-pressed="'+r.toast+'"'):
      small(r.last?(rush(r)?'Rush hour · No top-ups':r.order>=6?'Rush hour after guest 9 · No top-ups then':'Three misses end the run.'):r.stop===0?(r.cheers>=stops[0].goal?'Village fête secured · Play for the stars.':'Earn '+stops[0].goal+' cheers to reach the village fête.'):r.toast?'Toast · Two cheers for a good pour.':'Reach '+stops[r.stop].record+' points for a bonus star.')
    meter=find('.rd-meter')
    find('.rd-flash').replaceChildren()
    setGlass(a)
    const mixTip=r.fill?'Match the cherry share. Finish in the band.':a.recipe===.5?'Go halfway to the band. Then switch taps.':
      a.recipe===.25?'A little Cherry first, then fill with Gold.':'A little Gold first, then fill with Cherry.'
    prompt(hint||(a.blind?'“Same again!” Pour from memory for +60.':
      a.recipe?mixTip:!a.level?'Hold to pour. Release in the gold band.':r.leg?'Switch to '+tapNames[a.tap]+'. Stop at the next band.':
      a.parts.length>1?'First pour · Stop in the band.':'Pour '+tapNames[a.tap]+'. Release in the band.'))
  }
  function integrate(){
    const t=now(),dt=Math.max(0,Math.min(.08,(t-tick)*.001))
    tick=t
    return flow(b,dt)
  }
  function animate(){
    if(!held)return
    const a=held.aim
    if(integrate())return settle()
    d.dataset.fill=b.run.fill
    if(!a.blind&&!held.lit&&b.run.fill>=a.target-a.margin){
      held.lit=true
      play('tap-band')
      prompt('Let go now!')
      d.classList.add('rd-on')
    }
    paint(a)
    frame=requestAnimationFrame(animate)
  }
  function hold(id,pointer){
    if(screen!=='bar'||d.dataset.status!=='ready'||held)return
    const a=aim(b)
    if(!startPull(b,id==='gold'?0:1)){
      play('error')
      prompt('Try the '+tapNames[a.tap]+' tap.')
      return
    }
    held={pointer,aim:aim(b),lit:false}
    tick=now()
    play('tap-on')
    d.dataset.status='pouring'
    find('[data-road='+id+']').setAttribute('aria-pressed','true')
    prompt(a.blind?'Can you match their first glass?':a.recipe?(a.recipe===.5&&!b.run.fill?'Go halfway to the band, then switch.':'Match the cherry mark below.'):'Let go in the gold band.')
    animate()
  }
  function lift(pointer){
    if(held&&held.pointer===pointer){
      integrate()
      settle()
    }
  }
  function unhold(){
    cancelAnimationFrame(frame)
    held=null
    play('tap-off')
    d.classList.remove('rd-on')
  }
  function settle(){
    const a=held.aim,r=b.run
    unhold()
    const earned=releaseTap(b)
    if(earned.kind==='mix'){
      play('trickle')
      save()
      ticket('Add '+(r.ruby/r.fill>a.recipe?'Gold':'Cherry')+'. Stop in the gold band.')
      return
    }
    if(earned.kind==='low'||earned.kind==='switch'){
      const change=earned.kind==='switch'
      play(change?'clink':'trickle')
      save()
      ticket(change?'Switch to '+tapNames[aim(b).tap]+'. Stop at the next band.':'A little low. Hold again to top it up.')
      return
    }
    const miss=earned.kind==='spill'
    d.dataset.status=earned.kind
    if(ended(r))outcome=finishShift(b)
    save()
    const streak=earned.streak
    play(miss?'tap-spill':'tap-score'+Math.min(5,streak))
    tally(r,true)
    find('.rd-levers').querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed','false'))
    const reaction=miss?(earned.under?'Too short!':'Over the line!'):earned.memory?'You remembered!':earned.recipeHit?'House blend!':earned.toast?'To the house!':earned.perfect?'Perfect!':earned.short?'Saved it!':oneOf(['Cheers!','Beautiful!','Well poured!'])
    find('.rd-flash').innerHTML='<div>'+reaction+small(miss?(r.last?'One life lost':'No cheer'):'+'+earned.points+' pts'+(earned.memory?' · +60 included':earned.recipeHit?' · Two cheers':streak>=2?' · '+streak+' in a row':''))+'</div>'
    prompt(miss?(earned.under?'Keep pouring to the band.':rush(r)?'Release a little sooner.':'Aim low. You can top up.'):a.recipe?(earned.recipeHit?'Just what they asked for.':Math.round(100*earned.red)+'% cherry. Aim for '+100*a.recipe+'% next time.'):r.order===1&&r.firstServed?'“I’ll be back for another!”':earned.perfect?'Right on the mark.':earned.short?'Try one smooth pour next time.':'A happy guest.')
    const start=now()
    const slide=()=>{
      const dt=now()-start
      const u=moving()?Math.max(0,Math.min(1,(dt-350)/420)):0
      stage.paint({amount:earned.fill,red:earned.red,flow:0,slide:u*u,target:a.blind?a.target:0,margin:a.margin,spill:miss,time:time(),venue:a.level})
      if(dt<(miss?970:830))frame=requestAnimationFrame(slide)
      else if(b.run)ticket()
      else results(outcome)
    }
    slide()
  }
  function interrupt(){
    if(!held||!b.run)return
    unhold()
    // Returning from a call keeps the liquid and awaits a deliberate release.
    delete b.run.pump
    b.run.tries=Math.max(0,b.run.tries-1)
    save()
  }
  function pause(){
    if(!b.run)return results(outcome)
    if(held)interrupt()
    const r=b.run
    const place=r.last?'Last Call':stops[r.stop].name
    screenFor('pause',head('Paused',place)+
      '<div class="rd-menu"><p>'+r.points+' points · '+r.served+' served</p>'+
      gold('resume','Resume pouring')+link('retry','Restart this shift')+
      link('route','End shift and view map')+link('quit','Save and leave')+
      small('Release inside the band. Use Space for Gold or C for Cherry. Your brewery is separate.')+'</div>')
  }
  function results(r){
    last=r
    const t=stops[r.stop]
    const title=r.last?'Last orders':!r.win?'One more try?':r.stop===4?'The Brussels Cup!':r.advance?'You’re invited!':'A fine showing'
    const best=r.points>r.prior
    const line=r.last?(best?'A new record at the bar.':'Best run · '+b.lastBest+' points'):
      !r.win?(t.goal-r.cheers)+' more cheer'+(t.goal-r.cheers===1?'':'s')+' would have done it.':
        [ 'Mieke saved us a spot at the village fête.', 'Léa wants us to pour at the orchard.', 'The station café wants our cherry blend.', 'We’re going to Brussels!', 'The De Smet name is on the cup.'][r.stop]
    const next=r.last||!r.win?gold('retry',r.last?'Another round':'Try again'):gold('next',r.advance?'Spend a skill point':r.stop===4?'See my trophy':'Next stop')
    const extra=r.last||!r.win?link('route','Tour map'):link('retry','Replay')
    screenFor('result',head(title,r.last?'Last Call':t.name)+
      '<div class="rd-award">'+(r.win&&r.stop===4?cup:r.last?icon('bell'):icon(r.win?'wheat':'flight'))+(r.last?'':stars(r.stars))+
      '<h2>'+line+'</h2></div><div class="rd-body">'+
      '<div class="rd-stats"><span>'+r.points+small(best?'New best':'Points')+'</span><span>'+(r.last?r.served:r.cheers+' / '+t.goal)+
      small(r.last?'Served':'Cheers')+'</span><span>'+r.chain+small('Best streak')+'</span></div>'+
      (!r.last&&r.win&&r.stars<3?small([r.miss?'Serve every guest':'',r.points<t.record?(r.stop>=3&&!proof(b,'bold')?'Try a custom blend, toast or Showmanship':'Score '+t.record+' points'):''].filter(Boolean).join(' · ')+' for '+(r.stars===2?'the last star':'more stars')):'')+
      next+'<div class="rd-links">'+extra+link('quit','Leave')+'</div></div>')
    play(r.win?'release':'close')
  }
  function click(id){
    if(id==='quit'){leave();return}
    if(id==='audio'){toggleSound();find('[data-road=audio]').innerHTML=muted();return}
    if(screen==='modes'){
      if(id==='tour'||id==='last')launch(id)
      else{leave(false);chooseMode(id)}
      return
    }
    if(id==='pause')return pause()
    if(screen==='bar'){
      if(id==='reveal'&&!held&&d.dataset.status==='ready'&&showLine(b.run)){
        play('open');save();ticket('Same glass. Release in the band.')
      }
      if(id==='toast'&&!held&&d.dataset.status==='ready'&&toastRisk(b.run)){
        play('open');save();ticket(b.run.toast?'Narrow band. Double cheers and points.':'Normal pour.')
      }
      return
    }
    play('tap')
    if(id==='resume')return bar()
    if(id==='route'||id==='next'){
      if(b.run){b.run=null;save()}
      selected=id==='next'&&last?Math.min(4,last.stop+1):b.open
      return route()
    }
    if(id==='retry'){
      const replay=b.run||last
      selected=replay.stop
      return start(replay.last,replay.last?undefined:replay.seed)
    }
    if(id==='start'||id==='last')return start(id==='last')
    if(id==='current'){selected=b.open;return route()}
    if(id.startsWith('place')){selected=Number(id.slice(5));return route()}
    if(id==='skills')return lesson(true)
    if(id==='retrain'){b.training=[];save();return lesson()}
    if(train(b,id)){save();play('discovery');route()}
  }
  d.addEventListener('pointerdown',e=>{
    const el=e.target.closest('.rd-tap')
    if(!el||e.button!==0||!e.isPrimary)return
    e.preventDefault()
    el.setPointerCapture(e.pointerId)
    hold(el.dataset.road,e.pointerId)
  })
  d.addEventListener('pointerup',e=>lift(e.pointerId))
  for(const name of ['pointercancel','lostpointercapture'])d.addEventListener(name,e=>{
    if(held?.pointer===e.pointerId)pause()
  })
  d.addEventListener('contextmenu',e=>e.preventDefault())
  d.addEventListener('click',e=>{
    const el=e.target.closest('[data-road]')
    if(el&&!el.disabled&&!el.classList.contains('rd-tap'))click(el.dataset.road)
  })
  d.addEventListener('cancel',e=>{e.preventDefault();if(screen==='bar')pause();else leave()})
  window.addEventListener('keydown',e=>{
    if(!d.open)return
    if(screen!=='bar'||e.ctrlKey||e.metaKey||e.altKey)return
    const id=e.code==='KeyC'?'cherry':e.code==='Space'?'gold':null
    if(!id)return
    e.preventDefault()
    if(!e.repeat)hold(id,e.code)
  },true)
  window.addEventListener('keyup',e=>{if(d.open)lift(e.code)},true)
  const suspend=()=>{if(d.open&&screen==='bar')pause()}
  window.addEventListener('blur',suspend)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
  return {open,leave,get active(){return d.open}}
}
