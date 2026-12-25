import {cargo,configs,runKey,letterKey,readRun,readLetter,newRun,step,load as manifest,
  spaces,turns,options,pending,weight,band,target,summary,lights,seal,invitation,suggest,onward} from './crossing.js'
import {cherryKey,readCherry} from './cherry-call.js'
import {quayPoints} from './quay-art.js'
import {tableKey,toastKey,readToast} from './supper.js'
import './crossing-room.css'

const raw=k=>{try{return localStorage.getItem(k)}catch{return null}}
const sm=t=>'<small>'+t+'</small>'
const row=(...t)=>'<div class="fe-row">'+t.join('')+'</div>'
const b=(id,t,kind='',off=false)=>'<button type="button" data-frost="'+id+'" class="'+kind+'"'+(off?' disabled':'')+'>'+t+'</button>'
const gold=(id,t)=>b(id,t,'fe-gold')
const head=(t,h)=>'<div><h2>'+t+'</h2>'+(h?'<p>'+h+'</p>':'')+'</div>'
const labels={case:'Case',fruit:'Fruit',ale:'Cherry',basket:'Supper'}
const longer={case:'the house beer',fruit:'Anouk’s fruit',ale:'the cherry beer',basket:'Jo’s supper'}
const nameList=ids=>ids.map(id=>longer[id]).join(', ')
const port=g=>configs[g.seed].name
const portion=(n,total)=>n+' of '+total
const cleanCut=s=>s?.trip&&summary(s.trip).full&&s.trip.phase==='arrive'
function glyph(id,t){
  const shape=options(empty,id).find(p=>p.turn===t)
  const x0=Math.min(...shape.cells.map(i=>i%4)),x1=Math.max(...shape.cells.map(i=>i%4))
  const cx=(x1+x0)/2,cy=Math.floor(shape.cells.at(-1)/4)/2
  return '<span class="q-form" aria-hidden="true">'+shape.cells.map(i=>'<i style="left:calc(50% + '+(i%4-cx)*10+'px);top:calc(50% + '+((i>>2)-cy)*10+'px)"></i>').join('')+'</span>'
}
// Pick forms from actual placements. Each orientation has a valid fit
// on the starter board, regardless of how this cart is loaded.
const empty=newRun()
function windows(g){
  const lit=lights(g)
  return '<span class="q-lights">'+configs.map((c,i)=>'<i class="'+((lit>>i)&1?'on':'')+(i===g.seed?' current':'')+'"></i>').join('')+'</span>'
}
export function crossingRoom({d,round,play,sound,toggleSound,motion,repaint,back}){
  const $=q=>d.querySelector(q)
  let base,g,s,saved,sent,open=false,visit=false,overlay,note,error,selected,turn,hint,drag,board,observer,hover
  let manual=false,level=50,epoch=0,beam,redraw
  const current=()=>raw(runKey)===saved&&raw(letterKey)===sent
  const ready=()=>s&&Date.now()>=s.due
  const latest=()=>{const o=readCherry(raw(cherryKey));return o?.phase==='result'?o:null}
  function select(id){
    selected=id||''
    hint=null;note=''
    turn=g.placed[id]?.turn??0
    if(!selected||selected===g.jo)return
    const moves=options(g,id)
    if(!moves.some(p=>p.turn===turn))turn=moves[0]?.turn??0
  }
  function resetView(){
    overlay=error=note='';drag=null;hover=null
    manual=!motion();level=50;epoch=0
    select(pending(g)[0])
  }
  let leftTable=false
  function load(fromTable=false){
    if(fromTable)leftTable=true
    open=true;visit=false
    saved=raw(runKey);sent=raw(letterKey)
    base=g=readRun(saved)||newRun(latest())
    s=readLetter(sent)
    d.dataset.campaign='quay'
    d.setAttribute('aria-label','The last crossing')
    $('canvas').setAttribute('aria-label','The shared handcart on the ferry pier')
    resetView()
    return 'room'
  }
  function unmount(){
    observer?.disconnect();observer=null
    board?.remove();board=null;drag=null;hover=null
  }
  function close(){
    if(!open)return
    open=false;unmount()
    delete d.dataset.campaign
    $('canvas')?.setAttribute('aria-label','Look around the barn and tap the casks')
  }
  function save(next,letter=false){
    const str=JSON.stringify(next)
    try{
      localStorage.setItem(letter?letterKey:runKey,str)
      if(letter){sent=str;s=next;if(visit)g=s.trip}
      else{saved=str;base=g=next}
      error=''
      return true
    }catch{error='Not saved · Check browser storage';return false}
  }
  function commit(h){
    if(h===g)return false
    return visit?save({...s,trip:h},true):save(h)
  }
  function guide(){
    if(!selected||g.jo===selected||g.placed[selected])return null
    if(typeof hint?.at==='number')return hint
    if(!g.laps&&!Object.keys(g.placed).length&&!g.jo&&selected==='case'){
      const [,item,a,t]=suggest(g,'case').split(':')
      if(item==='case'&&+t===turn)return options(g,item).find(p=>p.at===+a)
    }
    return null
  }
  function candidate(i){
    if(!selected||g.jo===selected)return
    const mark=guide()
    if(mark?.cells.includes(i))return mark
    const all=options(g,selected).filter(p=>p.turn===turn)
    return all.find(p=>p.at===i)||all.find(p=>p.cells.includes(i))
  }
  function outline(){
    if(!board)return
    const cells=spaces(g),w=board.clientWidth,h=board.clientHeight,points=quayPoints(w,h)
    const dx=points[1].x-points[0].x,dy=points[4].y-points[0].y
    const suggested=hover||guide()
    const enabled=options(g,selected).filter(p=>p.turn===turn)
    board.innerHTML=cells.map((item,i)=>{
      const point=points[i],ghost=suggested?.cells.includes(i),free=!item&&enabled.some(p=>p.cells.includes(i))
      const text=item==='rope'?'Rope':item?labels[item]:ghost?'Place '+labels[selected]:free?'Available':'Space'
      const classes='q-tile'+(item?' q-loaded':'')+(free?' q-legal':'')+(ghost?' q-ghost':'')+(item&&item===selected?' q-current':'')
      const pos='left:'+point.x+'px;top:'+point.y+'px;width:'+Math.max(44,dx*.96)+'px;height:'+Math.max(44,dy*.95)+'px'
      return '<button type="button" class="'+classes+'" style="'+pos+'" aria-label="'+text+' · row '+((i>>2)+1)+' column '+(i%4+1)+'" data-frost="slot'+i+'">'+
        (ghost&&i===suggested.cells[0]?'<i></i>':'')+'</button>'
    }).join('')
  }
  function mount(){
    if(!board){
      board=document.createElement('div');board.className='q-board'
      $('.fe-view').append(board)
      observer=new ResizeObserver(outline);observer.observe(board)
    }
    outline()
  }
  function place(p){
    if(!p||!selected)return
    const h=step(g,'put:'+selected+':'+p.at+':'+p.turn)
    if(commit(h)){
      play('clink')
      select(pending(g)[0])
    }
    repaint()
  }
  function slot(i){
    const item=spaces(g)[i]
    if(item==='rope')note='The rope stays here. Try an open space.'
    else if(item){
      if(commit(step(g,'lift:'+item))){select(item);play('clink')}
    }else if(selected&&candidate(i))return place(candidate(i))
    else note=selected?'No room here. Turn it or ask Jo.':'Tap a load to take it off the cart.'
    repaint()
  }
  function nextInstruction(g,c){
    if(g.backer!==null)return 'The family who shared №'+g.backer+' sent extra rope. You’ll have a wider safe zone.'
    if(!c.market)return g.seed===3?'A third rope blocks the cart. Let Jo carry the case.':
      g.seed>=4?'Leave the extra rope tied. Let Jo carry the fruit.':'An extra tie holds the fruit. Jo can carry the case or fruit to save space.'
    return [c.who+' is waiting. Fit four parcels around the ropes.',
      'Turn the case upright, or send it ahead with Jo.',
      'The café needs '+c.name+' №'+c.number+'. Keep the heavy bottles near the centre.',
      'Take the four loads across. Jo can carry the case herself.',
      'The tide is running fast. Keep the cart balanced to widen the gold band.',
      'One last supper. Can the cherry beer fit if Jo takes the fruit?'][g.seed]
  }
  function pack(){
    const c=manifest(g),missing=pending(g),n=4-missing.length,canSail=Object.keys(g.placed).length>0
    const opening=!n&&g.seed===0&&selected==='case'&&!turn
    const stuck=selected&&g.jo!==selected&&!g.placed[selected]&&!options(g,selected).length
    const hintText=stuck&&selected==='ale'?'The cherry beer needs a square. Give Jo the fruit or the case.':
      stuck?'No room for '+longer[selected]+'. Lift a load or give this one to Jo.':
      !n&&g.invite?'Bring '+longer[g.invite==='case'?'ale':'case']+' to supper.':g.laps?'A neighbour’s boat came back. Load what’s left.':
      opening?c.who+' needs '+c.name+' №'+c.number+' for supper. Tap the gold row or drag the case there.':
      !n?nextInstruction(g,c):
      !missing.length?'All aboard. '+(Math.abs(weight(g))>.22?'The cart leans '+(weight(g)<0?'left.':'right.'):'The cart is steady.')+(c.nell?' Nell has a safety line.':''):
      n===1&&c.short&&g.placed.case?'Only '+(6-c.short)+' house bottles left after the orchard. Jo can carry the fruit.':
      !g.jo&&selected==='ale'?'The cherry beer is heavy. Jo can take any other parcel.':
      !g.jo&&g.bank.length>=3?'One to go. Fit the last parcel onto the cart.':
      !g.jo?'Jo can hand-carry one load. Tap “Give to Jo” to send '+longer[selected]+'.':
      !c.market?'An extra rope holds the short harvest. Leave it tied.':'Fit the rest around the rope. Tap a load to lift it.'
    const title=opening?'Catch the last ferry':missing.length?portion(n,4)+' aboard · '+port(g):'Ready for the crossing'
    const tiles=cargo.map(id=>{
      const done=g.bank.includes(id),q=g.placed[id],held=g.jo===id
      const label=done?'Arrived':held?'With Jo':q?'✓ '+labels[id]:labels[id]
      return b('piece-'+id,glyph(id,q?.turn??(selected===id?turn:0))+sm(label),'q-piece q-'+id+(selected===id?' chosen':'')+(held||q||done?' packed':''),done)
    })
    const active=!!selected,placed=!!g.placed[selected],carried=g.jo===selected&&active
    const turnButton=placed?b('lift','Lift off',hint==='lift'?'fe-gold':''):b('turn','Turn','',!active||turns(selected)<2||carried)
    return head(title,note||hintText)+row(...tiles)+
      row(turnButton,b('jo',carried?'Take back':g.jo?'Swap with Jo':'Give to Jo',hint==='jo'?'fe-gold':'',!active||selected==='ale'||g.bank.length===3),b('hint','Hint','',!missing.length))+
      row(b('reset','Reset','',!n&&!g.strap),b('sail',missing.length?'Sail short':'Cast off','fe-gold',!canSail))
  }
  function roll(){
    const c=manifest(g),a=target(g),r=band(g),n=g.hit.length
    const last=n?g.hit.at(-1)?'Steady. ':'A wheel slipped. ':''
    const line=manual?'Tap the gold or use the arrows. Then brake.':'Tap Brake as the white pin crosses gold.'
    const zone='<div class="q-track"><div><i style="left:'+Math.max(0,a-r)+'%;right:'+Math.max(0,100-a-r)+'%"></i><span style="left:'+level+'%"></span></div></div>'
    const risk=['case','ale','fruit','basket'].find(k=>g.placed[k])
    const warning=c.nell?'Nell catches a second slip.':'Two slips leave '+longer[risk]+' behind.'
    const help=g.strap?'Wider band · $'+(c.cash-8)+' left':!n&&c.cash>=8&&!g.laps?'$'+c.cash+' shared · Straps widen the gold band.':warning
    return head('Swell '+portion(n+1,3),last+line)+zone+
      sm(help)+
      (manual?row(b('left','←'),gold('brake','Brake'),b('right','→')):gold('brake','Brake'))+
      row(b('steady',manual?'Resume motion':'Steady by hand','',manual&&!motion()),
        !n&&!g.laps&&c.cash>=8?b('strap',g.strap?'Undo straps':'Straps · $8'):!n?b('repack','Repack'):'')
  }
  function arrived(){
    const c=manifest(g),sail=summary(g)
    const title=sail.full?visit?'Supper is served':lights(g)===63?'Six cafés are lit':port(g)+' lights up':sail.lost?'A load slipped':'One more boat'
    const miss=sail.lost?'The ferryman caught '+longer[sail.lost]+'. It’s safe on shore.':'Still on shore · '+nameList(sail.missing)+'.'
    const host=g.invite?c.who+' opens both bottles. “Now taste them together.”':c.fruitWin?'“I’ll put your cherry beer on the supper menu.”':'“We’ll serve the house beer with supper.”'
    const reactions=[host,'“That’s №'+c.number+'. I remember the first bottle.”','“Anouk sent the fruit. We’ll bake the pie.”',
      '“They’re pulling up chairs from next door.”','“We’ll save two for Jo and Nell.”','“Pass the bottle down. Everyone gets a taste.”']
    const reaction=g.invite?c.who+' · “We shared both bottles. Take our rope to widen the band next trip.”':
      lights(g)===63?'Six cafés serve your beer. Jo keeps the last glass of №'+c.number+' for you.':
      c.who+' · '+reactions[g.seed]
    const story=sail.full?(sail.saved?'Nell caught the second slip. ':g.laps?'The relief boat made it. ':'')+reaction:miss
    const carried=sail.delivered
    const action=sail.full?visit?gold('letterBack','Back to your cart'):gold('next','Next island'):gold('again','Relief boat')
    const gift=id=>carried.includes(id)?b(id==='case'?'giftHouse':'giftCherry',id==='case'?'House №'+c.number:'Cherry №'+c.second):''
    const send=visit?'':s&&!cleanCut(s)?sm(ready()?'An invitation is waiting.':'Bottle sent · Reply at 5 am'):
      carried.includes('case')||carried.includes('ale')?sm('Send a bottle to supper · Reply at 5 am')+row(gift('case'),gift('ale')):''
    return head(title,story)+sm((3-sail.misses)+'/3 steady · '+carried.length+'/4 delivered · $'+sail.cash+' left')+send+
      (visit&&sail.full?row(b('letterBack','Back to cart'),gold('toSupper','Join supper')):
        row(b('retry',g.strap?'Rewind · $8 back':'Same tide'),action))+
      (!visit&&sail.full?b('toSupper','Blend at supper ›'):'')
  }
  function letter(){
    const c=manifest(s.game),house=s.gift==='case',beer=house?c.house:c.cherry
    const quote=house?'“I saved a glass of the house beer. Bring the cherry bottle to supper so we can taste them side by side.”':
      '“Your cherries took me back to the orchard. Bring the plain beer too. I want my family to taste the oak.”'
    return head('A place at '+c.who+'’s table',quote)+sm((house?'House beer':'Cherry beer')+' · '+beer)+
      gold('takeTrip',s.trip?'Return to supper':'Take the other bottle')+b('letterBack','Later')
  }
  // Never advance the trolley on a timer. The swaying hand and cart
  // wait for a player. Use the displayed pin even when a frame runs late.
  function paint(draw){
    if(!current())overlay='stale'
    if(overlay==='letter'&&!ready())overlay=''
    const mode=d.dataset.mode=overlay||g.phase
    const stale=mode==='stale'
    const heading=mode==='letter'?'Across the water':visit?'The supper boat':'The last crossing'
    const post=!visit&&!overlay&&ready()?b('letter',s.trip?'Boat':'Letter','q-mail'):''
    const away=visit||mode==='letter'
    $('header').innerHTML='<div>'+sm('Maine · '+port(mode==='letter'?s.game:g))+'<h1>'+heading+'</h1></div>'+
      (post||round('audio',sound()?'sound':'mute','Toggle sound'))+
      round(away?'letterBack':'toOrchard','close',away?'Return to regular crossing':'Back to Anouk’s orchard')
    const seat=!away&&!overlay&&(leftTable||raw(tableKey))&&!(mode==='arrive'&&summary(g).full)
    const toast=seat&&readToast(raw(toastKey))
    const tasting=toast&&toast.choice===null&&Date.now()>=toast.due
    $('.fe-tags').innerHTML=windows(g)+(seat?b('toSupper',tasting?'Taste':'Table','q-seat'):'')
    const panel=$('.fr-panel')
    panel.innerHTML=(error?sm(error):'')+(stale?head('A newer crossing','This cart changed in another tab.')+gold('catchUp','Catch up'):
      mode==='short'?head('Sail without them?','Still on shore · '+nameList(pending(g))+'. A neighbour can come back.')+
        row(gold('cancel','Keep packing'),b('sendShort','Send now')):
      mode==='letter'?letter():mode==='roll'?roll():mode==='arrive'?arrived():pack())
    if(mode==='pack')mount()
    else unmount()
    beam=$('.q-track span')
    if(manual&&beam){
      const track=beam.closest('.q-track')
      track.classList.add('steering')
      function steer(e){
        if(!e.isPrimary)return
        if(e.type==='pointerdown'){
          if(e.button!==0)return
          track.setPointerCapture(e.pointerId)
        }else if(!track.hasPointerCapture(e.pointerId))return
        const r=track.firstElementChild.getBoundingClientRect()
        level=Math.max(0,Math.min(100,5*Math.round(20*(e.clientX-r.left)/r.width)))
        beam.style.left=level+'%'
        redraw()
      }
      track.onpointerdown=track.onpointermove=steer
    }
    const game=mode==='letter'?s.game:g, cells=spaces(game)
    const weightBias=weight(game),rolling=mode==='roll',arrival=game.phase==='arrive'
    if(arrival){
      const lost=summary(game).lost
      if(lost)cells.forEach((x,i)=>{if(x===lost)cells[i]=null})
    }
    const order=manifest(game)
    const baseView={cells,lit:lights(game),number:order.number,short:order.short,seed:game.seed,
      progress:arrival?1:game.phase==='roll'?(game.hit.length+.5)/4:0,
      mode:arrival?'arrive':game.phase}
    const aim=rolling?target(game):50
    const frame=(t,moving)=>{
      const playing=rolling&&!manual&&moving
      if(playing){
        if(!epoch)epoch=t
        level=Math.round(50+47*Math.sin((t-epoch)*(.0021+game.seed*.00019+game.hit.length*.00025)))
      }
      if(beam)beam.style.left=level+'%'
      return {...baseView,playing,tilt:rolling?Math.max(-1,Math.min(1,(level-aim)/46)):arrival?weightBias*.2:0}
    }
    redraw=()=>draw(frame)
    redraw()
    d.scrollTop=0
  }
  function advice(){
    const code=suggest(g,selected)
    if(!code){
      // A bad fit can have a one-move repair. Show that move, keep the
      // rest of the player's work and leave the choice in their hands.
      for(const verb of ['jo','lift'])for(const item of Object.keys(g.placed)){
        const after=step(g,verb+':'+item)
        if(after===g||!suggest(after))continue
        select(item);hint=verb
        note=(verb==='jo'?'Let Jo carry ':'Lift off ')+longer[item]+'. The rest can fit in one trip.'
        return
      }
      note='This load won’t fit. Lift a parcel or reset the cart.';return
    }
    const [verb,id,at,t]=code.split(':')
    select(id)
    if(verb==='jo'){
      hint='jo'
      note='Jo can carry '+longer[id]+'. That leaves room for the rest.'
    }else{
      turn=+t;hint=options(g,id).find(p=>p.at===+at&&p.turn===turn)
      note='Tap the gold spaces for '+longer[id]+'.'
    }
  }
  function action(id){
    if(id==='toOrchard')return back()
    if(id==='audio'){toggleSound();return repaint()}
    if(id==='catchUp'){load();return repaint()}
    if(!current()||overlay==='stale')return repaint()
    if(id==='retry'&&visit&&cleanCut(s))return
    if(id==='letterBack'){
      g=base;visit=false;resetView();return repaint()
    }
    if(id==='letter'&&ready()&&!visit){overlay='letter';return repaint()}
    if(overlay==='letter'){
      if(id==='takeTrip'&&ready()){
        if(!s.trip&&!save(invitation(s,Date.now()),true))return repaint()
        visit=true;g=s.trip;resetView()
      }
      return repaint()
    }
    if(overlay==='short'){
      overlay=''
      if(id!=='sendShort')return repaint()
      id='sail'
    }else if(id==='sail'&&pending(g).length){overlay='short';return repaint()}
    if(g.phase==='pack'){
      if(id.startsWith('piece-')){
        const which=id.slice(6)
        if(!cargo.includes(which)||g.bank.includes(which))return
        select(which)
        note=g.jo===which?'Jo is carrying '+longer[which]+'.':g.placed[which]?'Tap to move or lift '+longer[which]+'.':
          !options(g,which).length?'No room for '+longer[which]+'. Try Jo or lift a load.':'Place '+longer[which]+' in the open spaces.'
        return repaint()
      }
      if(id.startsWith('slot'))return slot(+id.slice(4))
      if(id==='hint'){advice();return repaint()}
      if(id==='turn'&&selected){turn=(turn+1)%turns(selected);hint=null;note='';return repaint()}
      if(id==='lift')id='lift:'+selected
      if(id==='jo')id='jo:'+selected
    }
    if(g.phase==='roll'){
      if(id==='steady'){
        manual=!manual||!motion();level=50;epoch=0
        return repaint()
      }
      if(manual&&(id==='left'||id==='right')){
        level=Math.max(0,Math.min(100,level+(id==='right'?5:-5)))
        if(beam)beam.style.left=level+'%'
        redraw()
        return
      }
      if(id==='brake')id='brake:'+level
    }
    if(g.phase==='arrive'&&['giftHouse','giftCherry'].includes(id)&&!visit&&(!s||cleanCut(s))){
      const parcel=seal(g,id==='giftHouse'?'case':'ale',Date.now(),s)
      if(parcel&&save(parcel,true))play('inn-bell')
      return repaint()
    }
    const old=g
    let h=step(g,id)
    if(id==='next'&&h!==g)h=onward(g,latest(),s)
    if(commit(h)){
      if(old.phase!==g.phase||['retry','reset','again','next'].includes(id))resetView()
      else if(g.phase==='pack')select(pending(g)[0])
      if(id==='sail')play('inn-bell')
      else if(id.startsWith('brake:')){
        if(g.hit.at(-1))play(g.phase==='arrive'?'inn-bell':'clink')
        epoch=0
      }else play('clink')
    }
    repaint()
  }
  function cancel(){
    if(visit||overlay==='letter')return action('letterBack')
    if(overlay==='short')return action('cancel')
    return back()
  }
  // Keep the pointer on the dialog while dragging across button boundaries.
  // A tap on a parcel is also a complete control, including on a keyboard.
  function under(e){
    const r=board.getBoundingClientRect(),pts=quayPoints(r.width,r.height)
    const dx=pts[1].x-pts[0].x,dy=pts[4].y-pts[0].y
    return pts.findIndex(p=>Math.abs(p.x+r.left-e.clientX)<=dx/2&&Math.abs(p.y+r.top-e.clientY)<=dy/2)
  }
  d.addEventListener('pointerdown',e=>{
    if(!open||!board||!e.isPrimary||e.button!==0)return
    const btn=e.target.closest('[data-frost]'),id=btn?.dataset.frost
    if(!id||btn.disabled||!id.startsWith('piece-')&&!id.startsWith('slot'))return
    e.stopImmediatePropagation();e.preventDefault()
    const item=id.startsWith('piece-')?id.slice(6):spaces(g)[+id.slice(4)]||selected
    drag={item,id,x:e.clientX,y:e.clientY,moved:false,pointer:e.pointerId}
    d.setPointerCapture(e.pointerId)
  },true)
  function follow(e){
    if(!drag||drag.pointer!==e.pointerId||!board)return
    if(!drag.moved&&Math.hypot(drag.x-e.clientX,drag.y-e.clientY)>=9){
      drag.moved=true
      if(cargo.includes(drag.item)&&selected!==drag.item)select(drag.item)
    }
    if(drag.moved){
      const i=under(e),p=i>=0&&cargo.includes(drag.item)?candidate(i):null
      if(p!==hover){hover=p;outline()}
    }
  }
  d.addEventListener('pointermove',follow,true)
  d.addEventListener('pointerup',e=>{
    if(!open||!drag||e.pointerId!==drag.pointer)return
    e.stopImmediatePropagation()
    follow(e)
    const {id,moved}=drag,p=hover
    drag=hover=null
    if(!current())return repaint()
    if(!moved)return action(id)
    if(p)return place(p)
    note='Try the open spaces or turn the parcel.'
    repaint()
  },true)
  const cancelDrag=()=>{if(drag){drag=hover=null;repaint()}}
  d.addEventListener('pointercancel',cancelDrag,true)
  d.addEventListener('lostpointercapture',cancelDrag,true)
  return {load,paint,action,cancel,close,get active(){return open},get due(){return s?.due||0}}
}
