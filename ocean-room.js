import {frostDawnKey,readFrostDawn} from './frost.js'
import {reserveKey,reserveDawnKey,readReserve,readReserveDawn,newReserve,inherited,ids} from './reserve.js'
import {reserveInvitation} from './reserve-room.js'
import {oceanKey,oceanDawnKey,fromReserve,newOcean,playOcean,readOcean,readOceanDawn,sealOcean,
  letters,home,homeOK,localNeedsBright,aroma,names,bottleNos,card,target,hit,exact,score,preferred,
  count,double,other,swap,pickOcean,crossing,fixCase,eyeBand,eyeScore} from './ocean.js'
import {oceanCase} from './ocean-case.js'
import {oceanPour} from './ocean-pour.js'
import './ocean-room.css'

const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
export function oceanInvitation(){
  const r=readReserve(read(reserveKey)),saved=readReserveDawn(read(reserveDawnKey))?.run
  return fromReserve(r&&inherited(r)?r:saved&&inherited(saved)?saved:r||saved||newReserve(reserveInvitation()))
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const sm=t=>'<small>'+t+'</small>'
const b=(a,t,cls='',attr='')=>'<button type="button" data-ocean="'+a+'" class="'+cls+'" '+attr+'>'+t+'</button>'
const gold=(a,t,disabled=false)=>b(a,t,'fe-gold',disabled?'disabled':'')
const row=(...items)=>'<div class="fe-row">'+items.join('')+'</div>'
const line=(h,p)=>'<div><h2>'+h+'</h2>'+(p?'<p>'+p+'</p>':'')+'</div>'
const no=(g,i)=>'№ '+bottleNos(g)[i]
const ratio=g=>card(g).map(i=>bottleNos(g)[i]).join(' + ')
const need=g=>localNeedsBright(g)?'brighter':'softer'
const loss=g=>localNeedsBright(g)?'too soft':'too sharp'
const badge=g=>'<div class="oc-post" aria-label="'+count(g)+' of 6 suppers served">'+
  g.seals.map((s,i)=>'<i class="'+(s?'oc-signed ':'')+(i===g.seed?'oc-here':'')+'">'+
  (s&4?'☀':s&2?'✦':s?'✓':i+1)+'</i>').join('')+sm(count(g)===6?'Six suppers served':count(g)<3?'Win 3 to host a double supper':'Double suppers open')+'</div>'
function pack(g){
  const l=letters[g.seed],o=g.origin,n=g.picks.length,cafe=aroma(g,l.home).toLowerCase()
  const hint=n===2?(g.dawn?'The café has its beer. Try these two in Maine.':
    homeOK(g)?'✓ '+no(g,home(g))+' stays here. The café gets its '+cafe+'.':
    'Take '+no(g,l.home)+' back out or risk missing the café order.'):
    g.dawn?'A second Maine cask. Pack a '+need(g)+' sample.':
    'Keep '+cafe+' for '+o.who+' at the café. Pack the other two.'
  const letter=g.dawn?'“Can you help with the other cask?”':g.seed===0?
    '“Margot, I tried your recipe in Maine. It’s too soft. Send two samples?”':
    double(g)?'“Two tables tonight. I need one bright beer and one soft.”':
    '“Same recipe, different oak. Mine came out '+loss(g)+'. Can we try again?”'
  return line(n===2?homeOK(g)?'Ready for Maine?':o.who+' asked for '+cafe:g.seed||g.dawn?l.name:'A letter from cousin Jules',n===2?null:letter)+
    sm(hint)+row(...ids.map(i=>{
      const packed=g.picks.includes(i)
      return b('pick'+i,(packed?'✓ ':'')+no(g,i)+sm(aroma(g,i)),packed?'fe-current':'',
        'aria-pressed="'+packed+'"'+(!packed&&n===2?' disabled':''))
    }))+(n===2?homeOK(g)?gold('send','Send both to Jules'):b('send','Send them anyway'):sm(n?'One more. Tap a packed bottle to take it out.':'Tap or drag two bottles into the case.'))+badge(g)
}
function ship(g){
  const o=g.origin
  return line('You’re Jules now','You’ve blended Maine beer in Margot’s proportions. Try one of her samples in your glass.')+
    '<div class="oc-recipe">'+sm(o.own?o.who+' · Family Reserve':'Margot’s house recipe')+
    ratio(g)+sm('Belgium · Balanced &nbsp; / &nbsp; Maine · '+loss(g))+'</div>'+
    row(b('repack','Repack'),gold('open','Open the case'))
}
function pick(g){
  const sel=g.selected,fix=fixCase(g)
  const good=target(g),both=double(g),want=need(g)
  const prompt=sel<0?'Which sample could make it '+want+'?':
    !good?no(g,sel)+' makes it even '+(want==='brighter'?'softer.':'sharper.') :
    both?'Start with '+no(g,sel)+'. Use '+no(g,other(g))+' for the other table.':
      'Pour '+no(g,sel)+'. Share '+no(g,other(g))+' at the tasting.'
  const aim=localNeedsBright(g)?'lift':'soften'
  const status=fix?(!homeOK(g)?'The café needs '+aroma(g,letters[g.seed].home).toLowerCase()+'.':
    both?'Two similar beers. We need one of each.':'Both pull the wrong way.'):
    both?'Second table needs a '+(want==='brighter'?'softer':'brighter')+' glass.':
    'Jules hopes to share '+aroma(g,g.picks.find(i=>i!==preferred(g))??g.picks[1]).toLowerCase()+' on its own.'
  return line('Maine · '+loss(g),prompt)+sm(status)+
    row(...g.picks.map(i=>b('pick'+i,no(g,i)+' · '+aroma(g,i)+sm(target(g,i)?'Will '+aim+' · '+target(g,i).aim+' ml':'Will '+(aim==='lift'?'soften':'lift')),
      sel===i?'fe-current':'','aria-pressed="'+(sel===i)+'"')))+
    row(b('repack','Repack'),fix&&g.dawn?gold('exchange','Trade '+no(g,fix.out)+' for '+no(g,fix.in)):gold('pour','Try this pour',!good))
}
function pour(g){
  const t=target(g)
  return line((double(g)?(g.first?'Table 2':'Table 1')+' · ':'')+no(g,g.selected)+' · '+aroma(g,g.selected),
    g.first?'First table served. Pour to the new band.':'Hold to pour. Let go in the gold.')+
    '<div class="oc-gauge"><div style="left:'+t.low+'%;width:'+(t.high-t.low)+'%"></div><i></i></div>'+
    '<div class="oc-measure"><strong aria-live="polite"></strong>'+sm('Add '+t.low+'–'+t.high+' ml')+'</div>'+
    row(b('empty','Empty'),b('hold','Hold to pour','fe-gold'),b('more','+5 ml'))+
    row(b('change','Change bottle'),gold('serve',double(g)&&!g.first?'First glass':'Serve'))
}
function finish(g,tag){
  const r=score(g),d=double(g),n=count(g)
  const h=!r.cafe&&r.glass?'Maine cheers, the café waits':!r.won?g.level<target(g).low?'Just a little more':'Too much this time':
    n===6?'A tradition of their own':r.perfect?'Both houses sign the recipe':'Both houses raise a glass'
  const t=!r.cafe?'“We needed '+aroma(g,letters[g.seed].home).toLowerCase()+' for '+g.origin.who+'. Can we pack again?”':!r.won?no(g,g.selected)+' needs '+target(g).low+'–'+target(g).high+' ml. Try the same glass again.':
    g.dawn?'“That second cask tasted so different. I’ve marked our morning recipe.”':
    n===6?letters[5].reply:letters[g.seed].reply
  const detail=(g.first?no(g,g.first.selected)+' · '+g.first.level+' ml &nbsp; / &nbsp; ':'')+
    no(g,g.selected)+' · '+g.level+' ml'+(r.won&&!r.perfect&&!d&&preferred(g)!==g.selected?' · Try saving apricot for Jules.':'')
  const hold=g.dawn||tag?.choice===null?'':gold('keep','Save for 5 am'+sm('Try a new cask'))
  const eye=g.won?b('eye','Pour by eye'+sm('One try per glass')):''
  return line(h,t)+sm(detail)+badge(g)+(eye||hold?row(eye,hold):'')+
    row(b('repack','Repack',!r.cafe?'fe-gold':''),b('retry','Retry pour',!g.won&&r.cafe?'fe-gold':''),b('next','Next letter',g.won?'fe-gold':''))
}
const bestKey='coolship-ocean-eye-1'
const best=()=>Math.min(6,Math.max(0,parseInt(read(bestKey))||0))
function eyePanel(g,shift){
  const {round,pours}=shift
  const {points,total,served}=eyeScore(g,pours)
  const done=pours.length>round,over=pours.length===3
  const {low,high,aim}=eyeBand(g,round)
  const lineUp=ids.map(i=>'<span class="oc-guest '+(i===round?'oc-now':'')+'">'+
    (points[i]==null?'Glass '+(i+1):points[i]===2?'Bullseye':points[i]?'Served':'Missed')+'</span>').join('')
  const result=points[round]?'In the gold':shift.level>aim?'Too much':'Too little'
  const title=over?(served===3?'All three raise a glass':served+' of 3 served'):done?result:
    round===0?'Three more at the door':round===1?'A different measure':'One last glass'
  const note=done?shift.level+' ml poured. The band was '+low+'–'+high+' ml.':
    'Hold to pour. Release once at the brass band on the glass.'
  return line(title,note)+'<div class="oc-guests">'+lineUp+'</div>'+
    sm('Score '+total+'/6 · Best '+best()+'/6 · Centre counts double')+
    row(b('back','Back to case'),!done?gold('hold','Hold to pour'):over?gold('eye','Play again'):gold('glass','Next glass'))
}
function morning(tag){
  const g=tag.run,i=tag.choice
  const last='Last pour · '+no(g,g.selected)+' · '+g.level+' ml'
  if(i===null)return line('One different cask','Jules tried the same recipe with another Maine cask. Now it’s '+loss({...g,first:null,dawn:true})+'.')+
    sm(last)+sm('Trade one bottle for '+no(g,home(g))+' · '+aroma(g,home(g))+'. The café has been served.')+
    row(...g.picks.map(k=>b('pick'+k,'Trade '+no(g,k)+sm(aroma(g,k)))))+b('back','Later')
  const next=crossing(tag,g),fix=fixCase(next)
  return line('A new pair for Jules',no(g,home(g))+' replaces '+no(g,i)+'. '+
    (fix?'The pair needs one more trade. Jules can help.':'Try the '+need(next)+' sample.'))+
    sm(last)+row(b('back','Back'),gold('visit','Try this case'))
}

export function oceanRoom({stopWalk,moving,play,svg,sound,toggleSound}){
  const d=document.createElement('dialog')
  d.id='ocean';d.setAttribute('aria-label','Across the Ocean')
  document.body.append(d)
  const $=q=>d.querySelector(q)
  const round=(a,pic,label)=>b(a,svg(pic),'fe-round','aria-label="'+label+'"')
  const reduced=matchMedia('(prefers-reduced-motion:reduce)')
  const motion=()=>moving()&&!reduced.matches
  let g,source,tag,raw,snapshot,overlay,proposal,unsaved,error,timer,stage,isPour,back,press
  let stream,frame,shift
  const morningView=()=>overlay==='dawn'||overlay==='confirm'&&proposal.visit
  function stop(){
    cancelAnimationFrame(frame);stream=null
  }
  function current(){
    if(!d.open||overlay==='stale')return false
    if(raw===read(oceanKey))return true
    stop();overlay='stale';paint();return false
  }
  function sync(){
    source=oceanInvitation()
    const data=read(oceanDawnKey)
    const next=readOceanDawn(data)
    // Never reveal the workbench beneath a finger about to trade in another
    // tab. A simultaneous answer can be read, but not collected twice.
    if(snapshot!==data&&morningView()){
      overlay=next&&next.sealed===tag?.sealed&&same(next.run,tag.run)?'dawn':'stale'
      proposal=null
    }else if(proposal&&!proposal.visit&&!same(source,proposal.next.origin)){
      overlay='stale';proposal=null
    }
    snapshot=data;tag=next
    if(overlay==='dawn'&&(!tag||Date.now()<tag.due))overlay='stale'
  }
  function refresh(){
    if(!current())return
    if(stream)release()
    sync();paint()
  }
  function save(){
    if(!current())return
    const s=JSON.stringify(g)
    try{
      if(s!==raw)localStorage.setItem(oceanKey,s)
      raw=s;unsaved=false
    }catch{unsaved=true}
    paint()
  }
  function load(){
    stop();overlay='';proposal=null;error=false;sync()
    raw=read(oceanKey);g=readOcean(raw)||newOcean(source)
    save()
  }
  function record(s){
    if(snapshot!==read(oceanDawnKey))return refresh()
    try{
      const str=JSON.stringify(s)
      localStorage.setItem(oceanDawnKey,str);snapshot=str;tag=s;error=false
      play('clink')
    }catch{error=true}
    paint()
  }
  function meter(){
    const state=g.level===0?'Ready':exact(g)?'Centre':hit(g)?'In gold':g.level<target(g).low?'Keep pouring':'Too far'
    $('.oc-gauge i').style.left=g.level+'%'
    $('.oc-measure strong').textContent=g.level===0?'100 ml of Maine beer':state+' · +'+g.level+' ml'
    $('.oc-measure').dataset.hit=String(hit(g))
    $('[data-ocean=serve]').disabled=g.level===0||!!stream
    $('[data-ocean=more]').disabled=g.level===100||!!stream
    $('[data-ocean=empty]').disabled=g.level===0||!!stream
    $('[data-ocean=hold]').classList.toggle('oc-active',!!stream)
  }
  function draw(){
    const dawn=morningView(),h=dawn?tag.run:g,mode=dawn?'dawn':h.mode
    const table=mode==='pour'||mode==='finish'
    if(!stage||table!==isPour){
      stage?.dispose();isPour=table
      const c=document.createElement('canvas')
      c.setAttribute('aria-hidden','true')
      $('.fe-view').replaceChildren(c)
      stage=table?oceanPour(c,{moving:motion,onPress:start,onRelease:release}):
        oceanCase(c,{moving:motion,onPick:i=>action('pick'+i),onOpen:()=>action('open')})
      d.dataset.render=stage.real?'three':'still'
    }
    const live=!overlay||overlay==='dawn'&&tag.choice===null
    if(overlay==='eye'){
      const i=g.selected,t=eyeBand(g,shift.round),waiting=shift.pours.length===shift.round
      $('[data-ocean=hold]')?.classList.toggle('oc-active',!!stream)
      stage.draw({mode:waiting?'pour':'finish',eye:true,number:bottleNos(g)[i],mark:g.origin.marks[i],
        name:names(g)[i],level:shift.level/100,low:t.low/100,high:t.high/100,
        perfect:!waiting&&Math.abs(t.aim-shift.level)<=2,flow:!!stream,live:waiting})
    }else if(table){
      const i=g.selected,t=target(g)
      if(!overlay&&mode==='pour')meter()
      stage.draw({mode,number:bottleNos(g)[i],mark:g.origin.marks[i],name:names(g)[i],level:g.level/100,
        low:t.low/100,high:t.high/100,perfect:exact(g),flow:!!stream,live})
    }else stage.draw({mode,dawn:!!h.dawn,numbers:bottleNos(h),marks:h.origin.marks,names:names(h),live,
      picks:dawn&&tag.choice!==null?swap(tag):h.picks,selected:h.selected})
  }
  function paint(){
    clearTimeout(timer)
    const now=Date.now(),barn=readFrostDawn(read(frostDawnKey))
    const due=barn?.choice===null&&barn.due<=now
    const next=Math.min(...[tag,barn].filter(t=>t?.choice===null&&t.due>now).map(t=>t.due))
    if(Number.isFinite(next))timer=setTimeout(refresh,next-now+30)
    const mode=d.dataset.mode=overlay||g.mode
    const h=morningView()?tag.run:g,o=h.origin
    const title=unsaved?'Unsaved · this tab':error?'Tasting not saved':morningView()?'Second cask · Dawn':
      (2021+Math.floor(h.seed/2))+' · '+(h.mode==='pack'?'Margot · Belgium':'Jules · Maine')
    $('header').innerHTML='<div>'+sm(title)+'<h1>'+o.name+' № '+o.number+'</h1></div>'+
      round('audio',sound()?'sound':'mute','Toggle sound')+round('exit','close','Back to the family reserve')
    const held=!tag?'':tag.choice!==null?b('taste','Morning case'):Date.now()>=tag.due?
      gold('taste','Open at dawn'):'<span>Saved · 5 am</span>'
    const barnLink=due?gold('frost','Nell’s tasting'):mode==='pack'||mode==='finish'?b('frost','First Frost',g.won?'fe-gold':''):''
    $('.fe-tags').innerHTML=overlay?'':held+(!same(source,g.origin)?b('fresh','New recipe'):'')+barnLink
    const screens={pack,ship,pick,pour,eye:()=>eyePanel(g,shift),finish:()=>finish(g,tag),dawn:()=>morning(tag),
      stale:()=>line('Another tab has the case','Catch up to the last saved pour.')+gold('reload','Catch up'),
      confirm:()=>line(proposal.visit?'Try the second cask?':'Use the new recipe?',
        no(proposal.next,0)+' · '+ratio(proposal.next)+'. This replaces your current case. Your suppers and morning tasting stay safe.')+
        row(b('cancel','Cancel'),gold('switch',proposal.visit?'Open again':'Start over'))}
    const focus=document.activeElement?.dataset.ocean,panel=$('.oc-panel')
    panel.innerHTML=screens[mode](g)
    draw()
    if(focus)panel.querySelector('[data-ocean="'+focus+'"]:enabled')?.focus({preventScroll:true})
    d.scrollTop=0
  }
  // Hold pours are driven by frames the player can see. Cap any stalled frame
  // and discard time while hidden. Only write the settled volume to storage.
  function start(){
    if(stream||!current())return
    const eye=overlay==='eye'
    if(eye?shift.pours.length>shift.round:overlay||g.mode!=='pour'||g.level===100)return
    stream={last:performance.now()+100,volume:eye?0:g.level,eye}
    play('pour');draw()
    frame=requestAnimationFrame(flow)
  }
  function flow(now){
    if(!stream)return
    if(document.hidden)return release()
    if(now>stream.last){
      const ms=Math.min(90,now-stream.last)
      stream.last=now
      stream.volume+=ms/40
      const level=Math.min(100,Math.round(stream.volume))
      if(level!==(stream.eye?shift.level:g.level)){
        if(stream.eye)shift.level=level
        else g=playOcean(g,level)
        if(level===100)return release()
        draw()
      }
    }
    frame=requestAnimationFrame(flow)
  }
  function release(){
    if(!stream)return
    stop()
    if(overlay==='eye'){
      if(shift.level>0&&!document.hidden){
        shift.pours.push(shift.level)
        const {points,total,served}=eyeScore(g,shift.pours)
        if(points[shift.round])play(served===3?'release':'clink')
        if(shift.pours.length===3&&total>best()){
          try{localStorage.setItem(bestKey,String(total))}catch{unsaved=true}
        }
      }else shift.level=0
      return paint()
    }
    if(g.level>0&&hit(g))play('clink')
    save()
  }
  function action(a){
    if(!d.open)return
    if(a==='exit')return leave()
    if(a==='reload')return load()
    if(stream||!current())return
    if(a==='frost'){location.hash='#first-frost';return}
    if(a==='audio'){toggleSound();return paint()}
    if(a==='back'||a==='cancel'){
      overlay=proposal?.visit?'dawn':''
      proposal=null;return paint()
    }
    if(a==='eye'&&g.won){
      overlay='eye';shift={round:0,pours:[],level:0};return paint()
    }
    if(overlay==='eye'&&a==='glass'&&shift.pours.length>shift.round&&shift.round<2){
      shift.level=0;shift.round++;return paint()
    }
    if(a==='fresh'||a==='visit'&&overlay==='dawn'&&tag.choice!==null){
      const visit=a==='visit'
      proposal={visit,next:visit?crossing(tag,g):newOcean(source,0,g.seals)}
      overlay='confirm';return paint()
    }
    if(a==='switch'&&overlay==='confirm'){
      if(proposal.visit?snapshot!==read(oceanDawnKey):!same(oceanInvitation(),proposal.next.origin))return refresh()
      g=proposal.next;proposal=null;overlay='';return save()
    }
    if(a==='taste'&&tag&&Date.now()>=tag.due){
      overlay='dawn';return paint()
    }
    if(overlay==='dawn'&&/^pick[012]$/.test(a)){
      const next=pickOcean(tag,Number(a.at(-1)),Date.now())
      if(next!==tag)record(next)
      return
    }
    if(overlay)return
    if(a==='keep'&&(!tag||tag.choice!==null)){
      const s=sealOcean(g,Date.now())
      if(s)record(s)
      return
    }
    const h=playOcean(g,a)
    if(g===h)return
    if(h.won)play('release')
    else if(a==='send'||a==='open')play('bar-slide')
    else if(a!=='more')play('clink')
    g=h;save()
  }
  function open(done){
    if(d.open)return
    stopWalk();back=done
    d.innerHTML='<div class="fe-layout"><header></header><div class="fe-view"></div><div class="fe-tags"></div><div class="fe-panel oc-panel"></div></div>'
    document.body.classList.add('tending-night')
    d.showModal();load()
  }
  function leave(notify=true){
    if(!d.open)return
    release();clearTimeout(timer)
    d.close();stage?.dispose();stage=press=null;d.replaceChildren()
    document.body.classList.remove('tending-night')
    if(notify)back()
  }
  d.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return
    press=e.target.closest('[data-ocean]')
    if(press?.dataset.ocean==='hold'){
      e.preventDefault();press.setPointerCapture(e.pointerId);start()
    }
  })
  for(const key of ['pointerup','pointercancel','lostpointercapture'])d.addEventListener(key,e=>{
    if(e.target?.dataset.ocean==='hold')release()
    if(key==='pointercancel')press=null
  })
  d.addEventListener('keydown',e=>{
    if(e.target.dataset.ocean==='hold'&&[' ','Enter'].includes(e.key)){
      e.preventDefault();if(!e.repeat)start()
    }
  })
  d.addEventListener('keyup',e=>{if([' ','Enter'].includes(e.key))release()})
  d.addEventListener('click',e=>{
    const el=e.target.closest('[data-ocean]')
    if(!el||el.disabled||e.detail&&press!==el||el.dataset.ocean==='hold')return
    press=null;action(el.dataset.ocean)
  })
  d.addEventListener('cancel',e=>{e.preventDefault();if(overlay)action(overlay==='stale'?'reload':'cancel');else leave()})
  window.addEventListener('pageshow',refresh)
  for(const key of ['blur','pagehide'])window.addEventListener(key,release)
  document.addEventListener('visibilitychange',()=>document.hidden?release():refresh())
  window.addEventListener('storage',e=>{
    if(!e.key||[frostDawnKey,oceanKey,oceanDawnKey,reserveKey,reserveDawnKey].includes(e.key))refresh()
  })
  return {open,leave,get active(){return d.open}}
}
