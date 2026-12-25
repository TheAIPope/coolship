import {joKey,letterKey,inherit,newJo,stepJo,trial,brief,tally,readJo,saveOrder,readOrder,spring,morning} from './jo.js'
import {newWeekend,readWeekend,weekendKey,keyRing,readKeys} from './weekend.js'
import {weekendSource} from './weekend-room.js'
import './jo-room.css'

const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const small=s=>'<small>'+s+'</small>'
const btn=(id,text,c='',off=false)=>'<button data-frost="'+id+'" class="'+c+'" type="button"'+(off?' disabled':'')+'>'+text+'</button>'
const gold=(id,t)=>btn(id,t,'fe-gold')
const row=(...a)=>'<div class="fe-row">'+a.join('')+'</div>'
const say=(t,p)=>'<div><h2>'+t+'</h2><p>'+p+'</p></div>'
const beers=['Reserve','Nell’s']
const names=['Round','Dry']
const title=s=>/[“”]/.test(s)?esc(s):'“'+esc(s)+'”'
const other=g=>g.as==='Jo'?'Jules':'Jo'
const locationOf=g=>['sample','find'].includes(g.phase)?true:'taproom'
const focus=g=>g.phase==='sample'?(brief(g).target?'bFill':'aFill'):g.phase==='find'?'cellar':g.phase==='keys'?'taproom':'joBench'
const marks=(g,r)=>row(...r.numbers.map((n,i)=>btn(i?'b':'a','№'+n+small(r.sold===i?'Sold':esc(r.names[i])))))
const count=n=>n===1?'one jug':n+' jugs'
const doors=g=>'<div class="jo-doors" aria-label="'+g.orders.length+' of 3 cases">'+[0,1,2].map(i=>{
  const o=g.orders[i]
  return '<span class="'+(o?o.short?'half':o.exact?'exact':'filled':i===g.round?'now':'')+'"></span>'
}).join('')+'</div>'
function start(g,r){
  const note='Three cases. Keep three jugs for spring.'+(g.learned?' Nell sent an extra for teaching Jo.':'')+(g.bonus>=0?' Extra jug from '+beers[g.bonus]+'.':'')
  return say('Jo’s first winter',r.who+' kept '+title(r.order)+'. The same barrel tastes different this year. Can you bring that beer back?')+
    gold('take','Take the keys as Jo')+small(note)
}
function cellar(g,r){
  if(g.phase==='find'){
    const text=g.wrong?(r.sold===1-r.target?'That one was sold.':'That’s the other cask.')+' Look for №'+r.home+'.':
      r.guest+' wants the '+r.nose.toLowerCase()+' from №'+r.home+'. Tap the oak to taste this winter’s beer.'
    return say(r.weather,text)+marks(g,r)
  }
  const taste=g.as==='Jo'?'It’s '+r.style+'. Try '+(r.sharp?'the round reserve':'Nell’s dry beer')+' to balance it.':
    'We have '+g.stock[0]+' jugs in reserve and '+g.stock[1]+' from Nell.'
  return say('№'+r.home+' · '+r.aroma,'“I expected '+r.nose.toLowerCase()+'. '+taste+'”')+gold('bench','Bring it to the bench')
}
function choices(g){
  return row(...beers.map((v,i)=>btn(i?'nell':'reserve',v+small(names[i]+' · '+count(g.stock[i])),g.side===i?'jo-on':'')))
}
function gauge(g,n=g.amount){
  return '<div class="jo-ratio"><div><b id="jo-young">'+(10-n)*10+'% cask</b><b id="jo-old">'+n*10+'% '+beers[g.side]+'</b></div>'+
    '<div class="jo-track">'+btn('minus','−','',n===0)+'<input id="jo-ratio" type="range" step="1" min="0" max="10" value="'+n+'" aria-label="Blending beer percentage" aria-valuetext="'+n*10+' percent" style="--part:'+n*10+'%">'+btn('plus','+','',n===10)+'</div></div>'
}
function tasting(g,r,t){
  const {delta,exact,ok,left}=t
  const which=beers[g.side]
  if(g.as==='Jules'){
    const advice=g.tasted?(exact?'Perfect match. ':(ok?'Close. ':'')+'Use '+(delta>0?'less ':'more ')+which+'. '):''
    if(left<0)return advice+'Short by '+count(-left)+'. Try '+beers[1-g.side]+'.'
    const ahead=g.round===2?'Keep three for spring.':'Next winter favours '+beers[brief({...g,round:g.round+1}).lean]+'.'
    return advice+(g.tasted?count(left)+' of '+which+' left.':'A case leaves '+left+' of '+which+'. '+ahead)
  }
  if(!g.tasted){
    if(g.learned&&g.amount===r.ideal[g.side])return 'Jo remembers №'+r.home+'. “There’s that '+r.nose.toLowerCase()+' again.”'
    if(!g.amount)return 'Tap a bottle or slide to blend. Tap the glass to taste for free.'
    return 'How much '+which+' brings the '+r.nose.toLowerCase()+' back?'
  }
  if(exact)return '“That’s the '+r.nose.toLowerCase()+' I remember!”'+(left<0?' Short by '+count(-left)+'.':'')
  if(ok)return 'Close enough to serve. A little '+(delta>0?'less ':'more ')+which+' could be perfect.'
  if(delta>0)return 'The '+r.nose.toLowerCase()+' has vanished. Try more of the cask.'
  return r.aroma+' still dominates. Try '+(delta< -2?'a lot ':'a little ')+'more '+which+'.'
}
function mixing(g,r){
  const t=trial(g)
  const feedback=tasting(g,r,t)
  const offer=t.canSend?gold('send','Send case · '+count(t.cost)):t.canShort?btn('short','Send half · '+count(t.half)):
    g.tasted&&t.ok&&t.left<0?btn(g.side?'reserve':'nell','Try '+beers[1-g.side]):gold('taste','Taste the blend')
  return choices(g)+gauge(g)+'<div class="jo-response" id="jo-response">'+feedback+'</div>'+
    row(g.orders.length?btn('rewind','Reopen last'):'',offer)
}
function refill(g,r){
  const o=g.orders.at(-1),n=brief({...g,round:g.round+1})
  return say(o.short?'Half a case for '+r.guest:o.exact?'“That’s the one!”':r.guest+' takes the case',
    'Refill №'+r.home+' for next winter. '+n.guest+' expects a '+n.style+' vintage.')+
    small('Which beer should we put aside? We’ll need both families and three spare jugs for spring.')+
    row(btn('rack','Our rack'+small('Round · '+g.stock[0]+' + 2')),btn('trade','Trade with Nell'+small('Dry · '+g.stock[1]+' + 2')))+btn('rewind','Reopen this case')
}
function ending(g,k,r){
  const t=tally(g)
  const head=t.perfect?'Jo keeps the keys':t.count===3?'Three cases delivered':'The neighbours share'
  const note=t.perfect?r.who+' saves a table for Jo’s '+title(r.order)+' next spring.':
    t.count<3?'Reopen a case and find a blend you can send in full.':t.stars<3?'Try to match all three memories exactly.':
    !t.both?'Nell can help you put both family names on the label.':'Save three jugs so the family can brew this spring.'
  return say(head,note)+small(t.stars+' of 3 exact · '+count(t.spare)+' left · '+(t.both?'Both families':'One cellar'))+
    (k&&!k.won?Date.now()>=k.due?gold('spring','Spring order'):small('A bottle waits for 5 am'):gold('keep','Keep a bottle for dawn'+small('Revisit the last blend at 5 am')))+
    row(btn('rewind','Reopen last'),btn('again','New winter'))
}
function springOrder(k){
  const g=k.game,r=brief(g),t=spring(k)
  if(k.won)return say('A standing order',r.guest+' took the new blend. The next winter starts with one extra jug of '+beers[g.side]+'.')+gold('closeLetter','Back to the cellar')
  const hint=k.tasted?(t.delta>0?'The cask gets lost. Use less ':'The cask still dominates. Use more ')+beers[g.side]+'.':
    'Last winter you used '+g.amount*10+'% '+beers[g.side]+'. '+r.guest+' asks for one step '+(t.lighter?'less.':'more.')
  return say(title(r.order),k.tasted&&!t.delta?'“That’s it. Let’s put it on the spring menu.”':hint)+gauge(g,k.amount)+
    row(btn('closeLetter','Later'),k.tasted&&!t.delta?gold('send','Serve '+r.guest):gold('taste','Taste again'))
}
export function joRoom({d,stage,play,round,repaint,back,restore,motion}){
  const $=q=>d.querySelector(q)
  let active=false,g,k,saved,posted,letter=false,stale=false,error=false,wet=0,glass,scene
  function fresh(seed=0){
    const h=inherit(readWeekend(read(weekendKey)),readKeys(read(keyRing)),newWeekend(weekendSource()),seed)
    const bonus=k?.won?k.game.side:k?.bonus??-1
    return bonus>=0?newJo(h.weekend,h.learned,seed,bonus):h
  }
  function load(){
    saved=read(joKey);posted=read(letterKey)
    k=readOrder(posted)
    g=readJo(saved)||fresh()
    active=true;stale=error=letter=false;wet=0
    d.dataset.campaign='jo'
    d.setAttribute('aria-label','Jo’s First Winter')
    $('canvas').setAttribute('aria-label','Drag to turn. Tap a barrel, then blend using the bottles or the brass knob.')
    return locationOf(g)===true?'cellar':'taproom'
  }
  function close(){
    if(!active)return
    active=false;scene=glass=null;$('.jo-strip')?.remove();delete d.dataset.campaign
    $('canvas')?.setAttribute('aria-label','Look around the barn and tap the casks')
  }
  function current(){
    if(saved!==read(joKey)||posted!==read(letterKey))stale=true
    return !stale
  }
  function commit(h,mail=false){
    if(!h||!current())return false
    try{
      const s=JSON.stringify(h)
      localStorage.setItem(mail?letterKey:joKey,s)
      if(mail)posted=s
      else saved=s
      error=false
    }catch{error=true;if(mail)return false}
    if(mail)k=h
    else g=h
    return true
  }
  const destination=()=>letter?'taproom':locationOf(g)
  const station=()=>letter?'joBench':focus(g)
  function panel(inside,r){
    if(stale)return say('The shift changed','Another tab has the keys.')+gold('catchUp','Catch up')
    if(!letter&&g.phase==='keys')return start(g,r)
    if(destination()!==inside)return gold('walk',inside==='taproom'?'Walk to the cellar':destination()===true?'Find the oak':'Walk back to the bar')
    if(letter)return springOrder(k)
    if(inside===true)return cellar(g,r)
    if(g.phase==='blend')return mixing(g,r)
    if(g.phase==='refill')return refill(g,r)
    return ending(g,k,r)
  }
  function frame(t){
    if(!glass||!wet||glass.phase!=='tap')return false
    const f=motion()?Math.min(1,Math.max(0,(t-wet-530)/1040)):1
    glass.pouring=f>0&&f<1
    glass.level=.58*f
    if(f>=1)wet=0
    return !!wet
  }
  function paint(inside,draw){
    current()
    const h=letter?k.game:g,r=brief(h),atBench=station()==='joBench'
    const mode=d.dataset.mode=stale?'stale':letter?'dawn':g.phase
    const heading=letter?'Spring order':mode==='keys'?'The handover':h.as+' · Winter '+(h.round+1)+' of 3'
    const due=k&&!k.won&&Date.now()>=k.due
    const showRole=!stale&&!letter&&mode!=='keys'
    $('header').innerHTML='<div>'+small(heading)+'<h1>'+(!letter&&mode==='keys'?'Maine':r.guest+' · №'+r.home)+'</h1></div>'+
      (!stale&&due&&!letter?gold('spring','Spring'):'')+(showRole?btn('swap','Be '+other(g),'jo-swap'):'')+
      round(letter?'closeLetter':'backWeekend','close',letter?'Return to the winter':'Back to Open Cellar Weekend')
    $('.fe-tags').innerHTML=''
    let bar=$('.jo-strip')
    if(!bar){bar=document.createElement('div');bar.className='jo-strip';$('.fe-view').append(bar)}
    bar.innerHTML=(letter?'':doors(h))+(error?small('Unsaved · This tab only'):mode==='keys'?'':small(esc(r.order)))
    $('.fr-panel').innerHTML=panel(inside,r)
    const phase=mode==='sample'?'tap':mode==='blend'||mode==='dawn'?'blend':atBench?'result':'find'
    const amount=letter?k.amount:g.amount
    glass={...r,phase,round:0,goal:.58,level:phase==='tap'&&!wet||mode==='blend'&&inside!=='taproom'?.58:0,
      parts:[],tint:'amber',focus:phase==='tap'?r.target:null,pouring:false,carrying:mode==='blend'&&inside!=='taproom',
      served:atBench,helped:!!h.orders.length,jo:{bench:atBench,fraction:amount/10,right:h.side?'Nell':'Reserve',title:r.oak,
        sample:r.aroma,phase:mode,tasted:letter?k.tasted:h.tasted,served:phase==='result',win:letter?k.won:phase==='result'&&!h.orders.at(-1)?.short}}
    scene=draw
    draw(glass,frame,!stale)
    d.scrollTop=0
  }
  function action(id,inside){
    if(id==='backWeekend')return back()
    if(id==='catchUp'){load();restore();return repaint()}
    if(!current())return repaint()
    if(id==='walk')return stage().focus(station())
    if(id==='closeLetter'){letter=false;restore();return repaint()}
    if(id==='spring'&&k&&!k.won&&Date.now()>=k.due){
      letter=true;wet=0;repaint();stage().focus('joBench');return
    }
    const n=letter?k.amount:g.amount
    if(id==='minus'||id==='plus')id='mix'+(n+(id==='minus'?-1:1))
    if(letter){
      const next=morning(k,id,Date.now())
      if(next!==k&&commit(next,true))play(k.won?'inn-bell':'clink')
      return repaint()
    }
    if(id==='keep'){commit(saveOrder(g,k,Date.now()),true);return repaint()}
    let h=stepJo(g,id)
    if(h===g)return
    if(id==='again')h=fresh(h.seed)
    if(!commit(h))return repaint()
    if(id==='a'||id==='b'){
      if(h.phase==='sample'){wet=performance.now();play('pour')}
    }else if(id!=='swap')wet=0
    if(id==='taste'||id==='take')play('clink')
    if(id==='send'||id==='short')play('inn-bell')
    repaint()
    if(['take','rack','trade','bench','again','rewind'].includes(id)||['a','b'].includes(id)&&g.phase==='sample')stage().focus(station())
  }
  function hit(id,inside){
    if(stale)return
    if(id==='pubDoor'||id==='door'){
      if(!letter&&g.phase==='keys')return action('take',inside)
      if(!letter&&g.phase==='sample')return action('bench',inside)
      return stage().focus(id==='door'?(inside?'room':'cellar'):inside==='taproom'?'cellar':station()==='joBench'?'joBench':'taproom')
    }
    if(inside===true&&!letter&&['a','b'].includes(id)){
      if(g.phase==='keys')commit(stepJo(g,'take'))
      if(g.phase==='find')return action(id,inside)
      if(g.phase==='sample')return stage().focus(focus(g))
    }
    if(inside==='taproom'){
      if(!letter&&g.phase==='keys'&&id!=='taproom')return action('take',inside)
      if(letter||g.phase==='blend'){
        if(id==='joL'||id==='joR')return action(id==='joL'?'minus':'plus',inside)
        if(id==='joT')return action('taste',inside)
      }
    }
    if(!inside&&id!=='room')stage().focus('cellar')
  }
  function preview(el){
    if(!glass||!current())return
    const n=+el.value
    glass.jo={...glass.jo,fraction:n/10,tasted:false}
    $('#jo-young').textContent=(10-n)*10+'% cask'
    $('#jo-old').textContent=n*10+'% '+beers[letter?k.game.side:g.side]
    el.style.setProperty('--part',n*10+'%')
    el.setAttribute('aria-valuetext',n*10+' percent')
    if($('#jo-response'))$('#jo-response').textContent='Release to try this proportion.'
    scene(glass,frame,true)
  }
  d.addEventListener('input',e=>{if(active&&e.target.id==='jo-ratio')preview(e.target)})
  d.addEventListener('pointercancel',e=>{
    if(active&&e.target.id==='jo-ratio')repaint()
  })
  d.addEventListener('change',e=>{
    if(!active||e.target.id!=='jo-ratio')return
    const n=+e.target.value,focused=e.target===document.activeElement
    action('mix'+n,'taproom')
    if(e.target.isConnected)repaint()
    if(focused)$('#jo-ratio')?.focus({preventScroll:true})
  })
  return {load,close,action,hit,paint,get active(){return active},get station(){return active?station():null},
    get where(){return destination()},get due(){return k&&!k.won?k.due:0}}
}
