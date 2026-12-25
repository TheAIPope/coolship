import {cherryKey,pairKey,readCherry,readPair,newCall,stepCherry,firstPull,validTrail,pulls,gust,
  judge,brief,trade,squalls,whereCherry,trialChange,sealCherry,settleCherry,learned,glasses} from './cherry-call.js'
import {caseKey,readCase} from './winter-case.js'
import {cherryPoints} from './cherry-bough.js'
import './cherry-room.css'

const raw=k=>{try{return localStorage.getItem(k)}catch{return null}}
const sm=t=>'<small>'+t+'</small>'
const row=(...t)=>'<div class="fe-row">'+t.join('')+'</div>'
const b=(id,t,h='',cls='',off=false)=>'<button type="button" data-frost="'+id+'" class="'+cls+'"'+(off?' disabled':'')+'>'+t+(h?sm(h):'')+'</button>'
const gold=(id,t,h)=>b(id,t,h,'fe-gold')
const head=(t,h='')=>'<div><h2>'+t+'</h2>'+(h?'<p>'+h+'</p>':'')+'</div>'
const total=v=>v[0]+v[1]
const color=i=>i?'Dark':'Ruby'
const no=(c,i)=>'№ '+c.numbers[i]
const named=(c,i)=>c.names[i]+' '+no(c,i)
const stock=v=>'<div class="ch-stock">'+v.map((n,i)=>'<span><i class="ch-bead ch-'+i+'"></i>'+n+' '+color(i).toLowerCase()+'</span>').join('')+'</div>'
const here=inside=>inside==='taproom'?'taproom':inside?'cellar':'room'
function picking(g,line,note){
  const start=firstPull(g),left=pulls(g)-g.cuts
  const guide=start?'Swipe across the three circled reds, or tap each one.':
    'Link one colour, even diagonally. Skip shrivelled fruit.'
  const reminder=g.jo==='joPick'?'Jo picks the other colour on a chain of two.':'Jo holds each new limb for an extra pick.'
  const count=line.length
  const remain=18-total(g.fruitStock)
  const wind=gust(g)>=0
  const hint=wind?'The wind takes the marked bunch next.':reminder
  const demand=remain>0?remain+' to fill the stall':'Stall supplied'
  return head(start?'Anouk needs a hand':left+' '+(left===1?'pick':'picks')+' here · '+demand,
      note||(start?'Rain’s coming. Save the sour cherries for a summer beer.':guide))+
    (start?sm('Swipe the three circled reds, or tap each one.'):stock(g.fruitStock))+
    (count?row(b('fruitClear','Clear'),b('pickFruit','Pick '+count,'','fe-gold',start&&count!==3)):
      '<div class="ch-tip">'+(start?'Lift to pick':hint)+'</div>')
}
function helper(g){
  return head('Jo brought a ladder','You saved three red bunches. What should Jo do before the rain hits?')+
    row(gold('joPick','Pick with me','Link two and Jo gets the other colour'),b('joHold','Hold the limb','One more pick on each new branch'))+
    sm('Save 6 bunches for beer and 12 more for Anouk’s stall.')
}
function basket(g){
  const n=total(g.fruitStock),market=n>=18
  return head(n+' bunches saved',market?'There’s enough for our beer and Anouk’s market stall.':'Six for beer. The market stall is '+(18-n)+' bunches short.')+
    stock(g.fruitStock)+sm('Longest chain '+g.longest+(g.saved?' · Jo saved '+g.saved:'')+' · '+g.lost+' lost to wind')+
    gold('goCellar','Carry the fruit inside','Two shares of beer for the cherries')
}
function drawBeer(g){
  const c=brief(g),n=total(g.draw),spare=c.stock.map((v,i)=>v-c.reserved[i]-g.draw[i])
  const whom=c.known&&!c.standing?'The café':c.who
  return head(n?'One more pour':'Two pours for the fruit',whom+' has six bottles reserved. Nell can cover a borrowed share.')+
    sm('Chalked for '+c.who+' · '+named(c,c.marked)+' · $'+c.cash)+
    row(...[0,1].map(i=>b(i?'b':'a',named(c,i),g.draw[i]===g.stock[i]?'Empty':
      c.notes[i]+' · '+(spare[i]>0?spare[i]+' spare':'Reserved'),i===c.marked?'ch-mark':'',g.draw[i]===g.stock[i])))+
    (n?b('redraw','Undo pour',no(c,Number(g.draw[1]>0))+' in the glass'):sm('Tap the casks. One share fills one bottle.'))
}
function cover(g){
  const c=brief(g),r=judge(g),n=r.shortage
  const deal=(id,t,h)=>{
    const chosen=trade(g,id)
    const left=chosen?total(chosen.fruitStock)-6:0
    return b(id,t,h+(!chosen?'':sm(left>=12?'Full stall':left+' of 12')),'fe-gold',!chosen)
  }
  return head('The case is '+n+' short','Nell can replace the beer. After brewing, can we spare 12 bunches for the stall?')+
    sm('$'+c.cash+' in hand · '+r.harvest+' bunches')+
    row(deal('payNell','Pay Nell','$'+10*n),deal('tradeNell','Trade fruit',7*n+' bunches'),
       n===2?deal('splitNell','Split','$10 + 7 fruit'):'')+
    row(b('redraw','Change pours'),b('useCase','Short the case','Keep cash and fruit'))
}
const wish=r=>r.preference<0?'A bright bite of tart cherry.':r.preference>0?'Deep cherry, with a little tang.':'As much brightness as depth.'
const pours=(c,g)=>g.draw.map((n,i)=>n?n+' × '+no(c,i):'').filter(Boolean).join(' + ')
function mix(g){
  const c=brief(g),r=judge(g),n=total(g.mix),full=n===6
  const dir=Number(r.delta<0),can=g.fruitStock[dir]>g.mix[dir]&&g.mix[1-dir]
  const advice=!full?'Tap six bunches. Try both colours.':
    !r.delta?'Jo nods. “That’s the balance.”':(r.delta<0?'Too sharp. ':'Too heavy. ')+(can?'Swap in '+color(dir).toLowerCase()+'.':'No '+color(dir).toLowerCase()+' left.')
  const dots='<div class="ch-dots" aria-hidden="true">'+Array.from({length:6},(_,i)=>'<i class="ch-bead ch-'+(i<g.mix[0]?0:i<n?1:2)+'"></i>').join('')+'</div>'
  return head('Fruit for '+c.who,'“'+wish(r)+'”')+
    '<div>'+sm(pours(c,g)+' · '+(r.protected?'Case covered':'Case short')+' · '+(r.market?'Stall full':'Stall short'))+dots+sm(advice)+'</div>'+
    row(...['ruby','black'].map((id,i)=>b(id,(full?'More ':'')+color(i),(i?'Deep':'Bright')+' · '+(g.fruitStock[i]-g.mix[i])+' left','ch-pile ch-'+i,
      g.fruitStock[i]===g.mix[i]||full&&!g.mix[1-i])))+
    row(b('redraw','Change beer'),full?gold('restFruit','Rest on fruit'):b('clearFruit','Empty bowl',n+' of 6','',!n))
}
function tasting(g){
  const c=brief(g),r=judge(g),[plain,fruit]=g.tasted
  const main=c.reserved[0]===c.reserved[1]?c.marked:Number(c.reserved[1]>3)
  const labels=[c.notes[main]+' · '+no(c,main),r.delta<0?'Tart cherry':r.delta>0?'Dark cherry':'Cherry & zest']
  return head('Two glasses for '+c.who,'Months on fruit, then a rest in bottle. Taste the house beer beside the cherry beer.')+
    row(...['Plain','Cherry'].map((t,i)=>b('taste'+t,t,g.tasted[i]?labels[i]:'Taste',g.tasted[i]?'fe-current':'',g.tasted[i])))+
    (plain&&fruit?gold('serveFruit','Serve them together'):sm('Tap both glasses on the bar.'))
}
function result(g,s){
  const r=judge(g),c=brief(g)
  const verdict=r.fruitWin?(c.who==='Anouk'?'“That’s my tree in the glass. Save me a case.”':'“I’d make the trip for that cherry beer.”'):r.delta<0?'“Too tart for me. I’ll have the original.”':'“I miss the bite. I’ll take the plain one.”'
  const offer=change=>{
    const dark=g.mix[1]+change
    if(dark<0||dark>6)return ''
    return gold(change===trialChange(g)?'saveCherry':'saveAlt',change<0?'More ruby':'More dark',(6-dark)+' ruby · '+dark+' dark')
  }
  const title=r.win&&r.market?'A place at the market':r.win?'A second order':!r.protected?'A case short':'The house beer wins'
  return head(title,c.who+' · '+verdict)+
    sm((r.protected?'6 bottles kept':(6-r.shortage)+' of 6 kept')+' · $'+r.cash+' left · '+(r.market?'Stall filled':'Stall '+(18-total(g.fruitStock))+' short'))+
    (s?.choice===null?sm(Date.now()<s.due?'Jo’s two bottles will wait from 5 am.':'Jo has set out your glasses.'):
      sm('Keep a trial for 5 am · Swap one bunch')+row(offer(-1),offer(1)))+
    row(b('sameTree','Same storm'),b('newTree','New storm'))
}
function tastePair(s){
  const {pours:p,original}=glasses(s),c=brief(s.game)
  const fruit=v=>v===0?'Pure ruby':v===6?'All dark':v+' dark · '+(6-v)+' ruby'
  if(s.choice!==null)return head(learned(s)==='black'?'Jo saves the dark ones':'Jo saves the rubies',
    'Your bottle was on the '+(original?'right':'left')+'. Jo will catch your favourite colour in the wind on the next harvest.')+
    sm(pours(c,s.game)+' · '+fruit(p[original])+'<br>Jo’s trial · '+fruit(p[1-original]))+gold('fruitBack','Back to the orchard')
  const origin=s.game.draw.map((n,i)=>n?named(c,i):'').filter(Boolean).join(' + ')
  return head('Which would you keep?','One bunch changed in '+c.who+'’s beer. Teach Jo what to save in a storm.')+sm(origin)+
    row(...['Left','Right'].map((label,i)=>b(i?'cherryR':'cherryL',label,p[i]>p[1-i]?'Deeper cherry':'Brighter bite')))+b('fruitBack','Taste later')
}
const panels={jo:helper,basket,draw:drawBeer,cover,mix,taste:tasting,result}

// A single pointer stroke and individual taps go through the same path
// validator. Targets stay aligned with the 3D stems when the phone rotates.
export function cherryRoom({d,play,round,sound,toggleSound,stage,repaint,back}){
  const $=q=>d.querySelector(q)
  let g,s,saved,stamped,open=false,overlay,error,mask,observer,path=[],note,lifted,drag,lastInside,redraw
  const ready=()=>s&&Date.now()>=s.due
  const current=()=>raw(cherryKey)===saved&&raw(pairKey)===stamped
  function load(){
    open=true;overlay=error=note='';path=[];lifted=[];drag=null
    d.dataset.campaign='cherry'
    d.setAttribute('aria-label','The orchard call')
    saved=raw(cherryKey);stamped=raw(pairKey)
    s=readPair(stamped)
    g=readCherry(saved)||newCall(readCase(raw(caseKey)),0,learned(s))
    if(firstPull(g)&&learned(s))g={...g,lesson:learned(s)}
    return whereCherry(g)
  }
  function unmount(){
    observer?.disconnect();observer=null;mask?.remove();mask=null;drag=null
    delete d.dataset.picking
  }
  function close(){
    open=false;unmount();delete d.dataset.campaign
  }
  function save(key,value){
    const str=JSON.stringify(value)
    try{
      localStorage.setItem(key,str)
      if(key===cherryKey){saved=str;g=value}else{stamped=str;s=value}
      error='';return true
    }catch{error='Not saved · Check browser storage.';return false}
  }
  function art(){
    const blind=overlay==='cherryPair',h=blind?s.game:g,c=brief(h)
    return {...c,year:2030,phase:blind?'cherryDawn':['taste','result'].includes(h.phase)?'cherryTaste':'blend',
      stock:c.stock.map((n,i)=>n-h.draw[i]),blend:h.draw,tasted:h.tasted,fruitMix:h.mix,bottled:false}
  }
  function limb(){
    return {fruit:g.fruit,trail:path,lifted,weather:g.seed,rain:(g.branch+g.cuts/pulls(g))/3}
  }
  function geometry(){
    const {width:w,height:h}=mask.getBoundingClientRect()
    return {points:cherryPoints(w,h),size:Math.min(w/4,(h-Math.min(72,h*.325))/3)}
  }
  function rings(){
    if(!mask)return
    const {points,size}=geometry(),wind=gust(g),start=firstPull(g),diam=Math.max(44,size*.86)
    const trail=start&&!path.length?[0,1,2]:path
    const coords=trail.map(i=>points[i].x+','+points[i].y).join(' ')
    mask.innerHTML='<svg aria-hidden="true"><polyline points="'+coords+'"/></svg>'+
      points.map(({x,y},i)=>{
        const fruit=g.fruit[i]
        if(fruit==='gone'||fruit==='bad')return ''
        const active=path.includes(i),gold=start&&i<3
        const cls='ch-hit'+(gold?' ch-intro':'')+(active?' ch-linked':'')+(wind===i?' ch-wind':'')
        return '<button type="button" class="'+cls+'" data-frost="fruit'+i+'" aria-pressed="'+active+'" aria-label="'+(fruit==='black'?'Dark':'Ruby')+' bunch '+(i+1)+'" style="left:'+x+'px;top:'+y+'px;width:'+diam+'px;height:'+diam+'px">'+
          (active?'<i>'+ (path.indexOf(i)+1)+'</i>':wind===i?'<i aria-label="At risk"><svg viewBox="0 0 24 24"><path d="M2 8h10a3 3 0 1 0-3-3M1 12h18a3 3 0 1 0-3-3M4 16h10a3 3 0 1 1-3 3"/></svg></i>':'')+'</button>'
      }).join('')
  }
  function updateTrail(){
    rings()
    if(redraw)redraw(art(),limb(),false)
  }
  function point(e){
    const r=mask.getBoundingClientRect(),{points,size}=geometry()
    let nearest=-1,limit=Math.max(24,size*.46)
    points.forEach((p,i)=>{
      const dist=Math.hypot(p.x+r.left-e.clientX,p.y+r.top-e.clientY)
      if(dist<=limit){limit=dist;nearest=i}
    })
    return nearest
  }
  function select(i,tap){
    if(i<0||i===path.at(-1))return
    if(i===path.at(-2)){path.pop();note='';return}
    if(validTrail(g,path.concat(i))){path.push(i);note='';return}
    if(tap){
      note=g.fruit[i]==='bad'?'Leave the shrivelled fruit.':firstPull(g)?'Start at one end of the three gold rings.':'Pick touching bunches of one colour.'
      if(validTrail(g,[i]))path=[i]
    }
  }
  // Touch events can arrive a whole bunch apart on a busy phone.
  // Sample the straight segment, including the final lift, before committing.
  function extend(e){
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.moved){
      if(Math.hypot(dx,dy)<10)return
      drag.moved=true
      select(drag.start,true)
    }
    const n=Math.min(120,Math.ceil(Math.hypot(dx,dy)/15))
    for(let k=1;k<=n;k++)select(point({clientX:drag.x+dx*k/n,clientY:drag.y+dy*k/n}),false)
    drag.x=e.clientX;drag.y=e.clientY
  }
  function mount(){
    if(!mask){
      mask=document.createElement('div');mask.className='ch-mask'
      $('.fe-view').append(mask)
      observer=new ResizeObserver(rings);observer.observe(mask)
      mask.addEventListener('pointerdown',e=>{
        if(!e.isPrimary||e.button!==0||drag)return
        e.preventDefault();e.stopPropagation()
        const i=point(e)
        drag={id:e.pointerId,start:i,x:e.clientX,y:e.clientY,moved:false}
        mask.setPointerCapture(e.pointerId)
      })
      mask.addEventListener('pointermove',e=>{
        if(drag?.id!==e.pointerId)return
        const old=path.join()
        extend(e)
        if(old!==path.join())updateTrail()
      })
      mask.addEventListener('pointerup',e=>{
        if(drag?.id!==e.pointerId)return
        extend(e)
        const {start,moved}=drag;drag=null
        if(!moved){select(start,true);return repaint()}
        if(path.length>=2&&(!firstPull(g)||path.length===3))return action('pickFruit',lastInside)
        repaint()
      })
      const cancel=()=>{if(drag){drag=null;path=[];repaint()}}
      mask.addEventListener('pointercancel',cancel)
      mask.addEventListener('lostpointercapture',cancel)
    }
    rings()
  }
  function paint(inside,draw){
    if(!current())overlay='fruitStale'
    if(overlay==='cherryPair'&&!ready())overlay=''
    lastInside=inside;redraw=draw
    const dest=whereCherry(g),tree=dest==='room'&&!overlay,there=tree||here(inside)===dest
    const mode=d.dataset.mode=overlay||(!there?'fruitWalk':g.phase)
    if(tree)d.dataset.picking='yes'
    if(mode==='pick')mount()
    else{unmount();if(tree)d.dataset.picking='yes'}
    const title=overlay==='cherryPair'?'Jo’s tasting':tree?'The orchard call':dest==='cellar'?'Anouk’s cherries':'Side by side'
    const caption=tree?'Maine · '+squalls[g.seed]+' · '+(g.branch+1)+'/3':overlay==='cherryPair'?'The next morning':'Maine · 2030'
    const pair=ready()?gold('openCherry',s.choice===null?'Jo’s glasses':'Jo’s lesson'):''
    const branch=tree&&pair?'<span class="ch-when">'+pair+sm(squalls[g.seed]+'<br>Branch '+(g.branch+1)+'/3')+'</span>':''
    $('header').innerHTML='<div>'+(branch||sm(error||caption)+'<h1>'+title+'</h1>')+'</div>'+
      round('audio',sound()?'sound':'mute','Toggle sound')+round('leaveFruit','close','Back to the case order')
    $('.fe-tags').innerHTML=overlay||tree?'':pair+b('leaveToCase','Case order')
    const walked=dest==='cellar'?'Take the fruit to the casks.':'After months in oak, the bottles are ready.'
    const panel=$('.fr-panel')
    panel.innerHTML=mode==='fruitStale'?head('The harvest changed','Pick up where the other tab left off.')+gold('fruitSync','Catch up'):
      mode==='cherryPair'?tastePair(s):mode==='fruitWalk'?head(walked)+gold('fruitWalk','Go to the '+dest):
      mode==='pick'?picking(g,path,note):panels[mode](g,s)
    if(mode==='pick'&&firstPull(g)&&!path.length){
      const tip=panel.querySelector('.ch-tip')
      tip.innerHTML='<span>Lift to pick</span>'+b('toQuay','Last ferry ›')
      tip.classList.add('ch-ferry')
    }else if(mode==='result'){
      $('.fe-tags').insertAdjacentHTML('beforeend',gold('toQuay','Last ferry ›'))
    }
    if(error)panel.insertAdjacentHTML('afterbegin',sm(error))
    draw(art(),tree?limb():null,!tree&&(!overlay||overlay==='cherryPair'))
    d.scrollTop=0
  }
  function action(id,inside){
    if(id==='leaveFruit'||id==='leaveToCase')return back()
    if(id==='audio'){toggleSound();return repaint()}
    if(id==='fruitSync'){const dest=load();repaint();if(dest!=='room'&&dest!==here(inside))stage().focus(dest);return}
    if(!current()||overlay==='fruitStale')return repaint()
    if(id==='fruitBack'){overlay='';return repaint()}
    if(overlay==='cherryPair'){
      if(id==='guest0')id='cherryL'
      if(id==='guest2')id='cherryR'
      if(ready()&&s.choice===null&&['cherryL','cherryR'].includes(id)){
        if(save(pairKey,settleCherry(s,Number(id==='cherryR'),Date.now()))){
          if(firstPull(g))g={...g,lesson:learned(s)}
          play('clink')
        }
      }
      return repaint()
    }
    if(id==='openCherry'&&ready()){
      overlay='cherryPair';repaint()
      if(inside!=='taproom')stage().focus('taproom')
      return
    }
    const dest=whereCherry(g)
    if(id==='fruitWalk')return stage().focus(dest)
    if(dest!=='room'&&dest!==here(inside))return
    if(g.phase==='pick'){
      if(/^fruit\d+$/.test(id)){select(Number(id.slice(5)),true);return repaint()}
      if(id==='fruitClear'){path=[];note='';return repaint()}
      if(id==='pickFruit')id=path
    }
    if(g.phase==='result'&&(id==='saveCherry'||id==='saveAlt')&&s?.choice!==null){
      const tag=sealCherry(g,Date.now(),trialChange(g)*(id==='saveAlt'?-1:1))
      if(tag&&save(pairKey,tag))play('release')
      return repaint()
    }
    if(g.phase==='taste'){
      if(id==='guest0'||id==='family')id='tastePlain'
      if(id==='guest2'||id==='lantern')id='tasteCherry'
      if(id==='guest1')id='serveFruit'
    }
    const old=g
    let h=stepCherry(g,id)
    if(g===h)return
    if(g.phase==='result'){
      const order=id==='newTree'?readCase(raw(caseKey)):g.order
      h=newCall(order,h.seed,learned(s))
    }
    if(!save(cherryKey,h))return repaint()
    path=[];note='';lifted=[]
    if(Array.isArray(id)){
      if(old.branch===g.branch)lifted=id.slice()
      const extra=g.saved-old.saved
      if(!firstPull(old))note='Picked '+id.length+(extra?' · Jo caught '+extra:'')+(g.lost>old.lost?' · One blew away':'')+'. '+(old.branch!==g.branch?'New branch.':'')
      play(id.length>=3?'inn-bell':'clink')
    }else play(id==='serveFruit'?'release':id==='restFruit'?'uncork':id==='a'||id==='b'?'pour':'clink')
    repaint()
    const dest2=whereCherry(g)
    if(dest!==dest2&&dest2!=='room')stage().focus(dest2)
  }
  return {load,close,paint,action,get active(){return open},get due(){return s?.choice===null?s.due:0}}
}
