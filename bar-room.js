import {barKey,newBar,yearOf,isLast,price,tasteBar,actions,playBar,readBar,writeBar,backBar,rewindBar,retryPlan,supperCash,tradeCost,bottleCash,lostTables,goal} from './bar-game.js'
import {barStage} from './bar-stage.js'
import './bar.css'

const num=id=>'#'+String(id).padStart(2,'0')
const fr=n=>'Fr '+n
const read=()=>{try{return localStorage.getItem(barKey)}catch{return null}}
const small=t=>'<small>'+t+'</small>'
const button=(a,text,cls='',off=false,label='')=>'<button type="button" data-bar="'+a+'" class="'+cls+'"'+
  (off?' disabled':'')+(label?' aria-label="'+label+'"':'')+'>'+text+'</button>'
const pick=(a,title,detail,cls='')=>button(a,'<b>'+title+'</b>'+small(detail),'cb-choice '+cls)
const row=(a,b)=>'<div class="cb-line"><span>'+a+'</span><b>'+b+'</b></div>'
const metric=(title,value,cls='')=>'<div class="'+cls+'">'+small(title)+'<b>'+value+'</b></div>'

function caskForecast(g){
  const year=yearOf(g)+3-g.queue[0].age
  return year>1965?'Keep for next winter':'Ready in '+year
}
function cue(g,c){
  const first=!g.history.length,opening=g.history.at(-1)==='pay'
  const soon=yearOf(g)+3-c.age
  if(first)return 'I’m Rosa, Marie’s granddaughter. To keep our café open, pay four winters’ bills. Our neighbour Jan needs two three-year-old casks.'
  const bottles=opening&&g.income?'Jan’s bottles earned '+fr(g.income)+'. ':''
  if(c.age===3){
    if(c.id===3)return bottles+'Two winters ago you saved Old Chapel. Jan has young lambic to blend with it. Will you let him have it?'
    if(g.shares>=goal)return bottles+'Jan has enough. Pour the old lambic here or let him make one last blend.'
    return bottles+'Jan can blend this with young lambic.'+(isLast(g)?' Last chance to share.':' His bottles will bring '+fr(bottleCash)+' next winter.')
  }
  if(isLast(g))return bottles+'Last orders. This cask is too young for Jan. Pour it for the café.'
  if(c.id===3)return 'You saved Old Chapel last winter. One more year and Jan can blend it. The café will pay well for it today.'
  if(g.year===0&&c.id===1)return (g.chapel==='sold'?'Old Chapel paid our bill. ':'Old Chapel is safe. ')+'One more winter and The Mill is ready for Jan.'
  if(soon>1965)return bottles+'This won’t be three by 1965. Pour now or wait for a better price next winter.'
  if(g.year===0&&g.kept.length===2)return 'The other two are in oak. Willow alone will cover the bill. Or cook supper to keep all three.'
  if(g.shares>=goal)return bottles+'Jan has both blends. Will you pour this cask today or save it to cover a later bill?'
  if(g.year===1&&c.id===4)return bottles+'This is our last young cask that can reach three by 1965. Have we saved enough for Jan?'
  return bottles+'Pour to fill a table now or keep this for Jan in '+soon+'. We still owe him '+(g.shares===1?'one cask.':'two casks.')
}
function forecast(g){
  if(isLast(g))return 'Last call · '+g.tables+'/3 tables'
  const leaving=lostTables(g)===2?'Two tables switch to lager':'One table leaves'
  return leaving+' · '+(g.given.length?'Bottles +'+fr(g.given.length*bottleCash):'Next winter')
}
function bill(g){
  const diff=g.cash-g.rent,need=goal-g.shares
  if(diff<0)return !g.help&&diff+supperCash>=0?'Cook supper to cover the gap, or undo a choice to save the favour for Jan.':'Undo a choice to raise cash or close the café and try again.'
  if(isLast(g)&&need>0)return need===1&&actions(g).includes('trade')?'One cask short. Buy a three-year-old from the innkeeper for Jan.':'The café can pay, but Jan still needs '+(need===1?'one more cask.':'two casks.')+' Closing now ends the run.'
  if(g.history.at(-1)==='trade')return 'The innkeeper sent Jan a mature cask. That was our one favour.'
  if(g.history.at(-1)==='supper')return 'Our kitchen brought in '+fr(supperCash)+'. We’ve used our one favour.'
  if(isLast(g))return 'Jan has his two blends. Settle the last bill and see what we’ve kept alive together.'
  if(!g.year)return 'One favour for four winters. Cook now for cash, or save it to buy a mature cask for Jan from 1963.'
  if(actions(g).includes('trade'))return 'Spend our one favour on supper or buy an old cask. Jan’s bottles bring '+fr(bottleCash)+' back next winter.'
  if(!g.help&&need>0)return 'Save the favour to buy a cask when you have '+fr(tradeCost)+' after bills. Or hold a supper for cash.'
  if(g.given.length)return 'Jan is bottling. His blend will bring customers back to the café next winter.'
  return g.kept.length?'In the cellar · '+g.kept.map(c=>c.name).join(', ')+'. Each one gains a year when you pay.':'The cellar is empty. We’ll get one new young cask next winter.'
}
function turningPoint(g,plan){
  if(!plan)return ''
  const when=yearOf(plan.winter)
  if(plan.changed==='pay'){
    const y=g.years[plan.winter.year]
    if(y.cash<y.rent)return 'Try cooking supper before the '+when+' bill.'
    if(g.shares<goal&&y.cash>=y.rent+tradeCost)return 'In '+when+' you could afford a cask for Jan. Revisit that bill.'
    return 'You still had a favour before the '+when+' bill. Try using it then.'
  }
  const what=plan.barrel?({sell:'poured ',keep:'kept ',share:'shared '})[plan.changed]+plan.barrel.name:
    ({supper:'used your favour for supper',trade:'bought a cask for Jan'})[plan.changed]
  return 'In '+when+' you '+what+'. Try a different choice there.'
}
function ending(g,plan){
  const last=g.years.at(-1),short=last.cash<last.rent,again=turningPoint(g,plan)
  if(short)return ['The café went dark','We came up '+fr(last.rent-last.cash)+' short. '+again]
  if(!g.won)return ['Jan needed more', (g.shares?'Only one blend. ':'We sold the beer Jan needed. ')+again]
  if(g.perfect)return ['A full house','They’re calling for Old Chapel again. Jan’s putting our two names on the label. All three tables are full.']
  if(!plan)return ['Both doors stay open','We did it together. Try a different vintage to see if we can fill all three tables with Old Chapel.']
  return ['Both doors stay open',g.chapel==='shared'?'Old Chapel made the blend. '+again:'Can you save Old Chapel as well? '+again]
}
function notebook(g){
  let s=''
  if(g.phase==='result'){
    for(const [i,y] of g.years.entries())s+=row('Winter '+(1962+i),(y.cash<y.rent?'Short '+fr(y.rent-y.cash):'Paid')+' · '+y.given.length+' to Jan')
    return '<h3>Four winters</h3>'+s
  }
  const list=[...g.kept,...g.queue]
  for(const c of list)s+=row(num(c.id)+' '+c.name,(g.kept.includes(c)?'Kept · ':'')+(c.age===3?'Ready for Jan':c.age<g.year?'Café only':'Ready '+(1965+g.year-c.age)))
  return '<h3>Rosa’s cellar</h3>'+(s||'<p>No casks left here this winter.</p>')+
    '<p>Keep a cask until age three. Give Jan two by 1965. Serving the café fills a table.</p>'
}
export function barRoom({play,sound,toggleSound,moving,stopWalk,svg}){
  const d=document.createElement('dialog')
  d.id='bar-game'
  d.setAttribute('aria-label','A Changing Bar')
  document.body.append(d)
  const $=sel=>d.querySelector(sel)
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  let back,g,raw,stage,drag,busy,stale,dirty,hint,taste
  const canMove=()=>moving()&&!reduce.matches
  function open(done){
    if(d.open)return
    stopWalk()
    back=done
    raw=read()
    g=readBar(raw)||newBar()
    taste=hint=dirty=stale=false
    d.innerHTML='<div class="cb-wrap"><header class="cb-head"></header><div class="cb-stats"></div>'+
      '<div class="bar-stage"><canvas aria-hidden="true"></canvas><div class="cb-alt"></div><div class="cb-preview"></div><div class="cb-sip"></div></div>'+
      '<div class="cb-body" aria-live="polite"></div><div class="cb-controls"></div><div class="cb-foot"></div><div role="status" class="cb-warn"></div></div>'
    d.showModal()
    document.body.classList.add('tending-night')
    try{stage=barStage($('canvas'))}catch{stage=null}
    d.classList.toggle('cb-flat',!stage)
    draw()
  }
  function leave(notify=true){
    if(!d.open)return
    clearTimeout(busy)
    drag=busy=null
    stage?.dispose()
    stage=null
    d.close()
    d.replaceChildren()
    document.body.classList.remove('tending-night')
    const done=back
    back=null
    if(notify)done?.()
  }
  function save(){
    try{
      const value=writeBar(g)
      localStorage.setItem(barKey,value)
      raw=value
      dirty=false
    }catch{dirty=true}
  }
  function fresh(){
    if(!stale&&read()===raw)return true
    clearTimeout(busy)
    busy=drag=null
    stale=true
    taste=hint=false
    draw()
    return false
  }
  function draw(){
    const c=g.queue[0],phase=stale?'stale':g.phase,playing=phase==='play',result=phase==='result'
    d.dataset.phase=phase
    delete d.dataset.rolling
    delete d.dataset.aim
    const allowed=actions(g)
    const head=small('Winter '+yearOf(g)+' · '+(g.year+1)+' of 4')+'<h1>A Changing Bar</h1>'
    $('.cb-head').innerHTML='<div>'+head+'</div>'+button('audio',svg(sound()?'sound':'mute'),'cb-round',false,'Toggle sound')+
      button('exit',svg('close'),'cb-round',false,'Leave café')
    $('.cb-stats').innerHTML=metric('Till',fr(g.cash))+metric(result&&g.years.at(-1).cash>=g.rent?'Paid':'Bill',fr(g.rent),g.cash>=g.rent||g.won?'cb-good':'')+
      metric('Jan’s blends',g.shares+' / '+goal,g.shares>=goal?'cb-good':'')
    const art={id:playing?c.id:null,age:c?.age,tables:g.tables,shares:g.shares,taste:taste&&playing&&!hint}
    stage?.draw(art,canMove())
    d.classList.toggle('cb-tasting',art.taste)
    $('.cb-sip').innerHTML=playing&&!hint?button('taste',taste?'Put back':'Taste','cb-taste',false,taste?'Put back the sample':'Taste '+c.name):''
    const board=$('.bar-stage')
    board.style.removeProperty('--roll')
    board.style.removeProperty('--turn')
    $('.cb-alt').innerHTML=stage?'':'<div class="cb-lights">'+[0,1,2].map(i=>'<i class="'+(i<g.tables?'cb-lit':'')+'">◆</i>').join('')+'</div>'+
      (playing?'<span style="--x:'+((c.id-1)%3*50)+'%;--y:'+(c.id>3?100:0)+'%">'+num(c.id)+'<b>'+c.age+(c.age===1?' year':' years')+'</b></span>':'<strong>'+g.shares+' shared</strong>')
    $('.cb-preview').textContent=''
    let lead='',title='',body='',controls=''
    if(playing){
      lead=num(c.id)+' · '+c.age+(c.age===1?' year':' years')+' · '+g.tables+'/3 tables'
      title=c.name
      body=cue(g,c)
      if(taste){
        const glass=tasteBar(g)
        lead=num(c.id)+' · Rosa tastes · '+c.age+(c.age===1?' year':' years')
        body=glass.aroma+' '+(glass.future?'Next winter’s pour should earn '+fr(glass.future)+'.':
          c.age===3?isLast(g)?'Jan could use it for his final blend.':'Jan’s bottles will earn '+fr(bottleCash)+' next winter.':'Pour it young for the last guests.')
      }
      const other=allowed[1],due=yearOf(g)+3-c.age
      controls='<div class="cb-pair">'+pick('sell','← Pour here','Earn '+fr(price(g)),'cb-pour')+
        (other==='keep'?pick('keep','Keep →',due>1965?'Age one year':'Ready '+due,'cb-right'):
          other==='share'?pick('share','Share →','Jan’s blend','cb-right'):'')+'</div>'
    }else if(phase==='bill'){
      const diff=g.cash-g.rent
      lead=forecast(g)
      title=diff>=0?fr(diff)+' after bills':'Short by '+fr(-diff)
      body=bill(g)
      const offers=[]
      if(allowed.includes('supper'))offers.push(pick('supper','Cook supper','Earn '+fr(supperCash)))
      if(allowed.includes('trade'))offers.push(pick('trade','Buy for Jan','Spend '+fr(tradeCost)))
      const lose=diff<0||isLast(g)&&g.shares<goal
      controls=(offers.length?'<div class="cb-pair">'+offers.join('')+'</div>':'')+
        button('pay',diff<0?'Close without paying':lose?'Close without Jan':isLast(g)?'Pay the last bill':'Pay · Winter '+(yearOf(g)+1)+' →',lose?'cb-stop':'cb-gold')
    }else if(result){
      const plan=retryPlan(g)
      ;[title,body]=ending(g,plan)
      lead=(g.won?'Winter 1965':'Winter '+yearOf(g))+' · '+g.tables+'/3 tables'
      const replay=plan?button('rewind','Try '+yearOf(plan.winter),'cb-gold'):''
      controls='<div class="cb-pair">'+button('retry','Start over','cb-choice')+replay+
        (g.won?button('next','New vintage',plan?'cb-choice':'cb-gold'):'')+'</div>'
    }else{
      title='A newer page'
      body='The café changed in another tab. Open the latest winter to continue.'
      controls=button('reload','Reload','cb-gold')
    }
    $('.cb-body').innerHTML=hint?notebook(g):small(lead)+'<h2>'+title+'</h2><p>'+body+'</p>'
    $('.cb-controls').innerHTML=hint?'':controls
    const prev=g.history.at(-1)
    const foot=!g.history.length?'Swipe the cask':playing?(g.queue.length===1?'Last cask':(g.queue.length-1)+' more to roll'):result?'Separate story':!g.help?'One favour':'Favour used'
    $('.cb-foot').innerHTML=stale?'':(result?button('family','Family','cb-link'):button('undo','↶ Undo','cb-link',!prev||prev==='pay'))+
      (result&&g.won?button('quiet','1978 · Open up','cb-link'):'<span>'+foot+'</span>')+button('hint',hint?'Back':result?'Ledger':'Cellar notes','cb-link')
    $('.cb-warn').textContent=dirty?'Progress couldn’t be saved on this device.':''
    d.classList.toggle('cb-reading',hint)
  }
  function act(a){
    if(a==='exit')return leave()
    if(a==='reload')return location.reload()
    if(busy||!fresh())return
    if(a==='audio'){toggleSound();draw();return}
    if(a==='taste'&&g.phase==='play'&&!hint){taste=!taste;play(taste?'pour':'clink');draw();return}
    if(a==='hint'){hint=!hint;play(hint?'open':'close');draw();return}
    if(a==='quiet'&&g.won){leave(false);location.hash='#quiet-years';return}
    if(a==='family'){leave(false);location.hash='#pass-it-on';return}
    const old=g,roll=old.phase==='play'&&actions(old).includes(a)
    if(a==='undo')g=backBar(g)
    else if(a==='rewind')g=rewindBar(g)
    else if(a==='retry'&&g.phase==='result')g=newBar(g.seed)
    else if(a==='next'&&g.phase==='result')g=newBar((g.seed+1)%1000000)
    else g=playBar(g,a)
    if(g===old)return
    taste=hint=false
    save()
    const cue=roll?a==='sell'?'clink':a==='share'?'discovery':'door':
      g.phase==='result'?g.won?'release':'close':a==='pay'?'advance':a==='supper'||a==='trade'?'inn-bell':'tap'
    if(roll&&canMove()){
      d.dataset.rolling=a
      const side=a==='sell'?-1:1
      if(stage)stage.roll(side,true)
      else slide(side*3)
      play('bar-slide')
      busy=setTimeout(()=>{busy=null;play(cue);draw()},390)
    }else{play(cue);draw()}
  }
  function slide(dx){
    if(stage)stage.drag(dx)
    else{
      $('.bar-stage').style.setProperty('--roll',dx*66+'%')
      $('.bar-stage').style.setProperty('--turn',dx*39+'deg')
    }
  }
  d.addEventListener('click',e=>{
    const b=e.target.closest('button[data-bar]:enabled')
    if(b&&!drag)act(b.dataset.bar)
  })
  d.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||e.target.closest('button')||!e.target.closest('.bar-stage')||hint||busy||stale||g.phase!=='play')return
    const target=$('.bar-stage')
    target.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,width:target.clientWidth}
  })
  function target(e){
    const dx=e.clientX-drag.x
    return Math.abs(dx)>=drag.width*.17&&Math.abs(dx)>Math.abs(e.clientY-drag.y)?actions(g)[dx<0?0:1]:''
  }
  d.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return
    const dx=Math.min(actions(g)[1]?1:0,Math.max(-1,(e.clientX-drag.x)/(drag.width*.38)))
    slide(dx)
    const a=target(e)
    d.dataset.aim=a||''
    $('.cb-preview').textContent=a==='sell'?'Till → '+fr(g.cash+price(g)):a==='keep'?caskForecast(g):a==='share'?'Jan → '+(g.shares+1)+' / '+goal:''
  })
  for(const t of ['pointerup','pointercancel','lostpointercapture'])d.addEventListener(t,e=>{
    if(drag?.id!==e.pointerId)return
    const tap=t==='pointerup'&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4
    const a=tap?'taste':t==='pointerup'&&target(e)
    drag=null
    if(a)act(a)
    else{
      slide(0)
      delete d.dataset.aim
      $('.cb-preview').textContent=''
    }
  })
  d.addEventListener('cancel',e=>{e.preventDefault();if(hint)act('hint');else leave()})
  window.addEventListener('storage',e=>{if(d.open&&(!e.key||e.key===barKey))fresh()})
  const resume=()=>{
    const saved=readBar(read())
    return saved?(saved.phase==='result'?'Try another vintage':'Winter '+yearOf(saved)):''
  }
  return {open,leave,resume,get active(){return d.open}}
}
