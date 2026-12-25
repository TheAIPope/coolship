import {cherryKey,pairKey,readPair} from './cherry-call.js'
import {caseKey,trialKey,newCase,stepCase,readCase,guestOrder,ticket,originOf,oak,winter,winters,destination,
  palate,evaluate,rescue,sealTrial,readTrial,tasteTrial,trialGlasses} from './winter-case.js'
import './winter-room.css'

const raw=k=>{try{return localStorage.getItem(k)}catch{return null}}
const sm=t=>'<small>'+t+'</small>'
const row=(...items)=>'<div class="fe-row">'+items.join('')+'</div>'
const b=(id,t,sub='',cls='',disabled=false)=>'<button type="button" data-frost="'+id+'" class="'+cls+'"'+(disabled?' disabled':'')+'>'+t+(sub?sm(sub):'')+'</button>'
const gold=(id,t,h)=>b(id,t,h,'fe-gold')
const head=(t,p='')=>'<div><h2>'+t+'</h2>'+(p?'<p>'+p+'</p>':'')+'</div>'
const count=v=>v[0]+v[1]
const no=(g,i)=>'№ '+oak(g)[i].number
const title=(g,i)=>oak(g)[i].name+' '+no(g,i)
const promise=g=>ticket(g).nose+', then '+ticket(g).finish
const receipt=(g,v)=>v.map((n,i)=>n?n+' × '+no(g,i):'').filter(Boolean).join(' + ')
const rooms={room:'Barn',cellar:'Cellar',taproom:'Taproom'}
const here=inside=>inside==='taproom'?'taproom':inside?'cellar':'room'
const thumb=(g,i)=>i===g.marked?'wc-chalk':''
function nose(g,i){
  const n=palate(g)[i],note=oak(g)[i].nose.toLowerCase()
  return (i?(n<0?'Sharp ':n===0?'Bright ':'Soft '):(n<6?'Faint ':n===6?'Ripe ':'Rich '))+note
}
function slots(v){
  return '<div class="wc-measures" aria-hidden="true">'+Array.from({length:6},(_,i)=>
    '<i class="'+(i<v[0]?'wc-oak':i<count(v)?'wc-lantern':'')+'"></i>').join('')+'</div>'
}
function casks(g,line,disabled=()=>false){
  return row(...[0,1].map(i=>b(i?'b':'a',title(g,i),line(i),'wc-side wc-'+i+' '+thumb(g,i),disabled(i))))
}
function offer(g){
  const t=ticket(g),from=g.order.party==='ferry'?'the ferry landing':g.order.party?'Nell’s tasting':'supper'
  const ask=g.order.source.known||g.order.party?'“That glass at '+from+'. '+promise(g)+'. Can you make six bottles for our reunion?”':
    '“I want the house blend for our reunion. '+promise(g)+'. Can you make six bottles?”'
  return head(t.who+' left a deposit',ask)+
    '<div class="wc-slip"><strong>'+t.name+' · '+receipt(g,[t.target,6-t.target])+'</strong>'+sm('6 bottles · $24 now · $48 on delivery')+'</div>'+
    gold('takeCase','Take the order','Three winters · Play at your pace')
}
function chalk(g){
  return head('Chalk a cask for '+ticket(g).who,'Tap the oak you’ll use in the final blend. You can still mix in the other cask.')+
    casks(g,i=>oak(g)[i].nose+' · '+oak(g)[i].finish)+sm('They remember '+promise(g).toLowerCase()+'.')
}
function plan(g){
  return head('One brew, two casks','Two barrels from one brew can taste worlds apart. How will you spend the $24?')+
    gold('rackSpace','Rent a second rack','Choose how much to keep from each cask')+
    b('nellSpace','Ask Nell to cellar '+no(g,g.marked),'Steadier flavour · She keeps $8 at delivery')
}
function split(g){
  const n=9-count(g.stock)
  return head('Save '+n+' more '+(n===1?'share':'shares'),'Pick which cask to save more of. One share fills one bottle.')+
    casks(g,i=>g.stock[i]+' shares')+sm('Six for '+ticket(g).who+'. Three to sell for heat.')
}
function sample(g){
  const i=g.tasted.indexOf(true)
  return head('One winter in oak',i<0?'Tap both casks to taste what changed.':title(g,i)+' · '+nose(g,i)+'. Now taste the other cask.')+
    casks(g,i=>g.tasted[i]?nose(g,i):'Draw a sample',i=>g.tasted[i])+
    sm('For '+ticket(g).who+' · '+promise(g))
}
function bill(g){
  const cash=g.plan==='nell'?40:48
  return head('The heat bill is due','Sell three shares and keep $'+cash+'. Pay later and keep $'+(cash-22)+' with more beer to blend.')+
    row(...[0,1].map(i=>b(i?'sellB':'sellA','Sell '+no(g,i),nose(g,i)+'<br>'+g.stock[i]+' held · '+(g.stock[i]-3)+' left',thumb(g,i))))+
    row(b('borrow','Pay later','Keep all nine'),g.plan==='nell'?gold('shareBill','Split with Nell','Give 1 each · $40 left'):'')+
    sm('Chalked for '+ticket(g).who+' · '+no(g,g.marked)+' · '+promise(g))
}
const quote=(g,v)=>{
  const {delta,match}=evaluate(g,v)
  return match?'That’s the taste.':delta<0?'Too sharp. Add more '+no(g,0)+'.':'Too round. Add more '+no(g,1)+'.'
}
function dial(g,v){
  const x=n=>Math.max(2,Math.min(98,100*(n+2)/10))+'%'
  return '<div class="wc-meter" aria-hidden="true"><span style="left:'+x(ticket(g).target)+'"></span><i style="left:'+x(evaluate(g,v).value)+'"></i></div>'
}
function blend(g){
  const v=g.blend,n=count(v),full=n===6,t=ticket(g),out=evaluate(g,v)
  const canSwap=[0,1].map(i=>g.stock[i]>v[i]&&v[1-i]>0)
  const fix=rescue(g),slide=full&&canSwap.some(Boolean)
  const hint=!full?'Tap six measures. Each stands for one bottle.':!out.kept?'No '+no(g,g.marked)+' in the glass. You’ll break the promise.':
    out.match||canSwap[Number(out.delta>0)]?quote(g,v):'No more '+no(g,Number(out.delta>0))+'. '+(out.delta<0?'Sharper than they remember.':'Rounder than they remember.')
  const edit=fix?b('tradeBack','Call the café','Trade for 1 × '+no(g,Number(g.bill==='sellB'))+' · $24'):b('clearBlend','Start over')
  return head(full?'Taste the trial':'Blend for '+t.who,full?hint:t.nose+' first, then '+t.finish+'.')+
    '<div class="wc-bench'+(slide?' wc-slide':'')+'">'+slots(v)+(full?dial(g,v):'')+
    sm(full?receipt(g,v)+(slide?' · Slide to gold':' · Gold marks the memory'):n+' of 6 · '+hint)+'</div>'+
    (full&&!canSwap.some(Boolean)?sm(g.traded?'The café traded back one share for $24.':'All six remaining shares are in the glass.'):
    row(...[0,1].map(i=>b(full?(i?'swapB':'swapA'):(i?'b':'a'),(full?'More ':'')+no(g,i),nose(g,i)+(full?'':' · '+(g.stock[i]-v[i])+' left'),
      'wc-side wc-'+i+' '+thumb(g,i),full?!canSwap[i]:v[i]>=g.stock[i]))))+
    (full?row(edit,gold('bottleCase','Bottle six',fix?'Keep $'+out.balance:'')):row(b('clearBlend','Empty glass','','',!n),b('copyLabel','Try old label',t.target+' + '+(6-t.target),'',t.target>g.stock[0]||6-t.target>g.stock[1])))
}
function deliver(g){
  return head('Six months in bottle','The cork eases up. '+ticket(g).who+' turns the label over and reads your chalk mark.')+
    sm(title(g,g.marked)+' · '+receipt(g,g.blend))+
    gold('serveCase','Pour for '+ticket(g).who,'Tap the case or serve here')
}
function result(g,s){
  const t=ticket(g),r=evaluate(g),who=t.who
  const voice={repeat:['A standing order','“'+promise(g)+'. That’s the one. Save us another case.”'],
    close:['They noticed','“A little '+(r.delta<0?'sharper':'rounder')+' than I remember. I kept the old label for you.”'],
    different:['A different beer','“'+(r.delta<0?oak(g)[1].nose+' took over.':oak(g)[0].nose+' fills the whole glass.')+' I miss the old finish.”'],
    lost:['The missing cask','“I looked for '+title(g,g.marked)+' on the label. What happened to our barrel?”']}[r.result]
  return head(voice[0],who+' · '+voice[1])+
    sm(receipt(g,g.blend)+' · $'+r.balance+' kept'+(g.bill==='borrow'?' after heat':g.traded?' after trade':'')+(g.plan==='nell'?' · Nell $8':''))+
    (s&&s.choice===null?sm(Date.now()<s.due?ticket(s.game).who+'’s blind tasting waits until 5 am.':'The two glasses are ready.'):
      '<div>'+sm('Could you pick it out blind at 5 am? Change one measure.')+'</div>'+
      row(...[0,1].map(i=>b(i?'swapB':'swapA','More '+oak(g)[i].nose.toLowerCase(),no(g,i),'',!g.blend[1-i]))))+
    row(b('tryAgain','Replay night'),b('newWinter','New weather'))
}
function variant(g,change){
  const v=[g.blend[0]+change,g.blend[1]-change],who=ticket(g).who
  return head('One change for '+who,'Jo kept both trial bottles. Taste them blind after 5 am, even days later.')+
    sm('Served · '+receipt(g,g.blend))+slots(v)+sm('Trial · '+receipt(g,v))+
    row(b('caseBack','Back'),gold('setTrial','Save for 5 am'))
}
function trial(s){
  const g=s.game,{who}=ticket(g),{original,glasses,closer}=trialGlasses(s)
  const taste=v=>{
    const {value}=evaluate(g,v)
    return (value<1?'Brisk ':value<3?'Bright ':value<5?'Round ':'Lush ')+(value<3?oak(g)[1]:oak(g)[0]).nose.toLowerCase()
  }
  if(s.choice===null)return head(who+' saved the label','Which did you serve? '+who+' remembers '+promise(g).toLowerCase()+'.')+
    row(...glasses.map((v,i)=>b(i?'glassR':'glassL','<i class="wc-glass"></i> '+(i?'Right':'Left'),taste(v)+'<br>'+(evaluate(g,v).value<evaluate(g,glasses[1-i]).value?'Sharper finish':'Softer finish'))))+
    b('caseBack','Taste later')
  const picked=s.choice===original,place=original?'right':'left'
  return head(picked?'You found the original':'You picked the trial',
    who+'’s bottle was on the '+place+'. '+(closer===0?'Both come equally close.':closer<0?'The change brings back more of the old taste.':'Your first pour was closer to the memory.'))+
    sm('Original · '+receipt(g,g.blend))+sm('Trial · '+receipt(g,glasses[1-original]))+
    gold('caseBack','Back to the order')
}
const steps={offer,mark:chalk,plan,split,taste:sample,bill,blend,deliver,result}

export function winterRoom({d,round,sound,toggleSound,play,stage,repaint,shift,back,leave}){
  const $=q=>d.querySelector(q)
  let g,s,saved,stamped,overlay,change,error,open=false,wait
  const fresh=()=>guestOrder(...shift())
  const current=()=>raw(caseKey)===saved&&raw(trialKey)===stamped
  const ready=()=>s&&Date.now()>=s.due
  function load(){
    clearTimeout(wait)
    open=true;change=0;overlay='';error=''
    saved=raw(caseKey);stamped=raw(trialKey)
    s=readTrial(stamped)
    g=readCase(saved)||newCase(fresh())
    d.dataset.campaign='case'
    d.setAttribute('aria-label','A barrel for next winter')
    return destination(g)
  }
  function close(){
    clearTimeout(wait);open=false;delete d.dataset.campaign
  }
  function view(){
    const blind=overlay==='trial',h=blind?s.game:g,c=oak(h),o=originOf(h)
    return {who:ticket(h).who,year:2026+winter(h),marked:blind?null:h.marked,mark:o.marks[0]||o.mark,
      phase:blind?'trial':h.phase,stock:h.stock.map((n,i)=>h.plan&&!blind?n-h.blend[i]:null),
      tasted:blind?[false,false]:h.tasted,blend:blind?[0,0]:h.blend,
      names:c.map(k=>k.name),numbers:c.map(k=>k.number),bottled:!blind&&['deliver','result'].includes(h.phase)}
  }
  function paint(inside,draw){
    if(!current())overlay='stale'
    if(overlay==='trial'&&!ready())overlay=''
    const stale=overlay==='stale',dest=destination(g),there=here(inside)===dest
    d.dataset.mode=stale?'caseStale':overlay||(!there?'walk':g.phase)
    const title=overlay==='trial'?'Two glasses':g.phase==='offer'?'A barrel for next winter':winter(g)===1?'The promise':winter(g)===2?'The first taste':view().bottled?'The reunion':'The final blend'
    const date=overlay==='trial'?'Blind tasting · '+winters[s.game.seed][0]:'Maine · '+view().year+' · '+winters[g.seed][0]
    $('header').innerHTML='<div>'+sm(error||date)+'<h1>'+title+'</h1></div>'+
      round('audio',sound()?'sound':'mute','Toggle sound')+round('exit','close','Leave the brewery')
    $('.fe-tags').innerHTML=overlay?'':(ready()?b('openTrial',s.choice===null?'Case pair':'Morning pair','','fe-gold'):'')+
      b('caseReturn','Bar shift')
    if(!overlay&&there&&['offer','result'].includes(g.phase)){
      const pair=readPair(raw(pairKey))
      const msg=pair?.choice===null&&Date.now()>=pair.due?'Jo’s glasses':raw(cherryKey)?'Orchard':'Orchard call'
      $('.fe-tags').insertAdjacentHTML('beforeend',b('orchardStart',msg,'',g.phase==='result'?'fe-gold':''))
    }
    const panel=$('.fr-panel')
    const walked=g.phase==='plan'?'Chalked for '+ticket(g).who+' · '+no(g,g.marked):
      g.phase==='taste'?'A winter passes in oak.':g.phase==='deliver'?'The case is ready.':'Your order is saved.'
    panel.innerHTML=stale?head('The order changed','Pick up the latest glass from your other tab.')+gold('caseSync','Catch up'):
      overlay==='trial'?trial(s):overlay==='variant'?variant(g,change):
      there?steps[g.phase](g,s):head(walked)+gold('caseWalk','Go to the '+rooms[dest].toLowerCase())
    if(error)panel.insertAdjacentHTML('afterbegin',sm(error))
    d.scrollTop=0
    draw(view(),!overlay||overlay==='trial'&&inside==='taproom')
  }
  function write(key,obj){
    try{
      const str=JSON.stringify(obj)
      localStorage.setItem(key,str)
      if(key===caseKey){saved=str;g=obj}else{stamped=str;s=obj}
      error='';return true
    }catch{error='Not saved · make space and try again';return false}
  }
  function travel(dest,delay=0){
    clearTimeout(wait)
    const move=()=>{if(open&&!overlay)stage().focus(dest)}
    if(delay)wait=setTimeout(move,delay)
    else move()
  }
  function action(id,inside){
    if(id==='exit')return leave()
    if(id==='caseReturn'){close();return back()}
    if(id==='audio'){toggleSound();return repaint()}
    if(id==='caseSync'){const dest=load();repaint();travel(dest);return}
    if(!current()||overlay==='stale')return repaint()
    if(id==='caseBack'){overlay='';return repaint()}
    if(overlay==='trial'){
      if(id==='guest0')id='glassL'
      if(id==='guest2')id='glassR'
      if(ready()&&['glassL','glassR'].includes(id)&&s.choice===null){
        if(write(trialKey,tasteTrial(s,Number(id==='glassR'),Date.now())))play('clink')
      }
      return repaint()
    }
    if(overlay==='variant'){
      if(id==='setTrial'&&(!s||s.choice!==null)){
        const next=sealTrial(g,change,Date.now())
        if(next&&write(trialKey,next)){overlay='';play('release')}
      }
      return repaint()
    }
    if(id==='openTrial'&&ready()){overlay='trial';return repaint()}
    const dest=destination(g)
    if(id==='caseWalk'||['door','pubDoor','cellar','barn','ferryDoor'].includes(id)&&here(inside)!==dest)return travel(dest)
    if(here(inside)!==dest)return
    if(g.phase==='result'){
      if(['swapA','swapB'].includes(id)&&(!s||s.choice!==null)){
        change=id==='swapA'?1:-1
        if(sealTrial(g,change,Date.now()))overlay='variant'
        return repaint()
      }
    }
    if(g.phase==='deliver'&&['case','guest0','family'].includes(id))id='serveCase'
    if(g.phase==='offer'&&['guest0','family'].includes(id))id='takeCase'
    if(g.phase==='split'&&id==='barrel')id=g.marked?'b':'a'
    const prev=g
    let h=stepCase(g,id)
    if(g.phase==='blend'&&id==='copyLabel'){
      const n=ticket(g).target
      if(g.stock[0]<n||g.stock[1]<6-n)return
      h=stepCase(g,'clearBlend')
      for(let i=0;i<6;i++)h=stepCase(h,i<n?'a':'b')
    }
    if(g.phase==='result'&&id==='newWinter')h=newCase(fresh(),h.seed)
    if(h===g)return
    if(!write(caseKey,h))return repaint()
    play(g.phase==='result'?'release':g.phase==='deliver'?'uncork':prev.phase==='mark'?'bar-slide':
      ['taste','split','blend'].includes(prev.phase)?'pour':'clink')
    repaint()
    if(dest!==destination(g))travel(destination(g),prev.phase==='mark'&&!matchMedia('(prefers-reduced-motion: reduce)').matches?980:0)
    else if(g.phase==='result')travel('case')
    else if(prev.phase==='result')travel('taproom')
  }
  // Keep the pointer on the dialog. The rendered glasses change on
  // every measure, and replacing them must not interrupt a thumb stroke.
  let stroke
  d.addEventListener('pointerdown',e=>{
    const bench=e.target.closest('.wc-slide')
    if(!bench||!open||overlay||!e.isPrimary||e.button!==0)return
    const width=bench.getBoundingClientRect().width
    stroke={id:e.pointerId,x:e.clientX,start:g.blend[0],unit:width*(palate(g)[0]-palate(g)[1])/60}
    d.setPointerCapture(e.pointerId)
  })
  d.addEventListener('pointermove',e=>{
    if(stroke?.id!==e.pointerId||!open||overlay||g.phase!=='blend'||count(g.blend)!==6)return
    const target=Math.max(6-g.stock[1],Math.min(g.stock[0],stroke.start+Math.round((e.clientX-stroke.x)/stroke.unit)))
    if(target===g.blend[0])return
    if(!current()){stroke=null;return repaint()}
    let h=g
    for(let k=0;k<Math.abs(g.blend[0]-target);k++)h=stepCase(h,target>g.blend[0]?'swapA':'swapB')
    if(write(caseKey,h))play(evaluate(h).repeat?'clink':'pour')
    repaint()
  })
  for(const name of ['pointerup','pointercancel','lostpointercapture'])d.addEventListener(name,e=>{
    if(stroke?.id===e.pointerId)stroke=null
  })
  return {load,paint,close,action,get active(){return open},get due(){return s?.choice===null?s.due:0}}
}
