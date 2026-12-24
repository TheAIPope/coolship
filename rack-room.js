import {storage} from './sim.js'
import {rackSession} from './rack-session.js'
import {nextPickup,canAsk} from './rack-shift.js'
import {rackStage} from './rack-stage.js'
import './rack.css'

const people=['Mieke','Victor','Léa'],times=['Dawn','Noon','Dusk']
const tag=(k,text=k+1)=>'<span class="rr-tag rr-'+k+'">'+text+'</span>'
const btn=(key,text,type='',off=false,label='')=>'<button type="button" data-rack="'+key+'" class="'+type+'" '+(off?'disabled ':'')+(label?'aria-label="'+label+'"':'')+'>'+text+'</button>'
const read=key=>{try{return localStorage.getItem(key)}catch{return null}}
const rehearsal='coolship-rack-rehearsal'
const list=ids=>ids.map(i=>people[i]).join(', ')
const namesWhen=(res,ok)=>list([0,1,2].filter(i=>(res.guests[i].onTime===2)===ok))
const racks=n=>n===1?'one rack':n+' racks'
function advice(shift,src,pred){
  const {stacks,history,cart,queue}=shift
  const blocks=stacks.flat().length-pred.onTime
  const top=stacks.map(col=>col.at(-1))
  if(blocks){
    const buried=col=>col.find((n,i)=>col.slice(i+1).some(k=>k>n))
    const name=people[stacks.map(buried).find(n=>n!==undefined)]
    return name+'’s case is buried. Undo to save it, or send it on the late wagon.'
  }
  if(!history.length)return 'Tap a stack for '+people[queue[0]]+'’s case. Keep the early pickups on top.'
  if(src==='cart')return 'Tap a stack to move '+people[cart]+'’s case off the handcart.'
  if(shift.seed===0&&cart===1&&queue[0]===2&&stacks.some(c=>c.length===3))
    return 'Leave Victor on the cart. Stack Léa first so he can sit above her.'
  if(shift.seed===0&&cart===1&&queue[0]===0&&stacks.some(c=>c.length===3)&&stacks.some(c=>c.length===1&&c[0]===2))
    return 'Bring Victor back from the cart now. Mieke needs the top spot.'
  if(cart!==null)return 'Tap the cart to bring '+people[cart]+' back, or keep loading from the wagon.'
  if(top.some((n,i)=>n===undefined&&i<2)&&queue.slice(1).includes(2)&&queue[0]<2&&stacks.some(c=>c.length===3))
    return 'Léa leaves last. Park this case so hers can go underneath.'
  if(shift.seed===0&&queue[0]===0&&stacks.some(c=>c.length===2&&c[0]===2&&c[1]===1))
    return 'Mieke comes first. Stack her case on Victor’s so it can come straight off.'
  if(queue.length>1&&queue[0]<queue[1])return 'Need a later case first? Park one on the handcart. Bring it back any time.'
  return 'Dawn goes above noon. Dusk belongs at the bottom. Matching numbers stack together.'
}

export function rackRoom({game,slot,trialFresh,commit,focusRack,stopWalk,svg,play,sound,toggleSound,moving,date,money,esc}){
  const d=document.createElement('dialog')
  d.id='rack-game'
  d.setAttribute('aria-label','The Last Rack')
  document.body.append(d)
  const $=q=>d.querySelector(q)
  let session,key,raw,back,board,source,confirm,notice,stale,drag,pressed,unsaved
  function load(practice){
    key=practice?rehearsal:'coolship-rack-draft-'+slot()
    raw=read(key)
    let data
    try{data=JSON.parse(raw)}catch{}
    session=rackSession(practice?null:game(),data)
    confirm=stale=unsaved=false
    source=data?.selected&&session.shift.cart!==null?'cart':'next'
    notice=''
  }
  function fresh(){
    if(!stale&&raw===read(key)&&(session.practice||trialFresh()))return true
    stale=true
    draw()
    return false
  }
  function save(){
    const data=session.save()
    try{
      if(data)localStorage.setItem(key,JSON.stringify({...data,selected:source==='cart'}))
      else localStorage.removeItem(key)
      raw=read(key)
      unsaved=false
    }catch{unsaved=true}
  }
  function open(done,practice=true){
    if(d.open)return
    stopWalk()
    back=done
    load(practice)
    d.innerHTML='<div class="rr-wrap"><div class="rr-head"></div><div class="rr-goal"></div><div class="rr-panel"><div class="rr-times"></div><div class="rr-frame"><canvas aria-hidden="true"></canvas><div class="rr-cols"></div></div></div><div class="rr-tools"></div><div class="rr-msg" role="status"></div></div>'
    d.showModal()
    document.body.classList.add('tending-night')
    try{board=rackStage($('canvas'))}catch{board=null}
    d.classList.toggle('rr-flat',!board)
    draw()
  }
  function leave(notify=true){
    if(!d.open)return
    drag=pressed=null
    board?.dispose()
    board=null
    d.close()
    d.replaceChildren()
    document.body.classList.remove('tending-night')
    if(notify)back?.()
    back=null
  }
  function draw(anim){
    const {s,shift,practice,stacks,prediction:pred,result}=session
    const v=s.rackVisit,store=storage(s),q=shift.queue
    const phase=stale?'stale':confirm?'buy':session.phase
    d.dataset.phase=phase
    const loading=phase==='load',pick=phase==='pickup',next=pick?nextPickup(stacks):null
    const done=!q.length&&shift.cart===null
    if(!q.length&&shift.cart!==null)source='cart'
    const from=source==='cart',current=from?shift.cart:q[0]
    const view=loading||pick||phase==='packed'
    const allowExpand=store.nextCost&&store.free<2
    const onTime=pred.onTime,packed=stacks.flat().length
    const label=practice?'Rehearsal':'Your brewery'
    const goal=(title,body)=>'<h2>'+title+'</h2><p>'+body+'</p>'
    const expand=allowExpand?btn('expand','Add rack · '+money(store.nextCost),'rr-link'):''
    const sandbox=practice?'':btn('practice','Rehearse free','rr-link')
    const look=!practice&&!document.body.classList.contains('fallback')?btn('focus','See the rack','rr-gold'):''
    let intro='',tools=''
    $('.rr-head').innerHTML='<div><small>'+label+' · '+date(s.turn)+'</small><h1>The Last Rack</h1></div>'+
      btn('audio',svg(sound()?'sound':'mute'),'rr-round',false,'Toggle sound')+btn('exit',svg('close'),'rr-round',false,'Leave the bottle room')
    $('.rr-panel').hidden=!view
    if(view){
      $('.rr-times').innerHTML=people.map((name,i)=>'<div '+(next?.guest===i?'class="rr-visiting"':'')+'>'+tag(i)+'<div>'+name+'<small>'+times[i]+(s.rackRegulars?.[i]&&session.favour!==i?' · +10':'')+'</small></div></div>').join('')
      const cols=$('.rr-cols')
      cols.style.setProperty('--n',stacks.length)
      cols.innerHTML=stacks.map((col,i)=>{
        const ok=loading?!done&&col.length<3:pick&&next?.slots.includes(i)
        const stackName=(stacks.length===2?['Left','Right'][i]:'Stack '+(i+1))
        const title=stackName+' · '+(col.length?col.map(k=>people[k]).join(' then '):'empty')
        const msg=pick?(ok?'Give ↑':''):loading?(ok?'+ '+(stacks.length===2?stackName:i+1):col.length===3?'Full':''):''
        const flat=board?'':'<div class="rr-fallback">'+col.map(k=>tag(k,k+1+' '+people[k])).join('')+'</div>'
        return btn((pick?'give':'load')+i,flat+'<strong>'+msg+'</strong>','rr-slot',!ok,title)
      }).join('')
      board?.draw(stacks,moving()?anim:null)
    }
    if(loading&&!done){
      const who=people[current]
      const returning=list([0,1,2].filter(i=>s.rackRegulars?.[i]))
      const asked=shift.history.at(-1)==='favour'
      const first=shift.seed===0&&!shift.history.length
      const message=first?'Mieke and Léa booked four cases. Can we fit Victor’s two until '+date(s.turn+1).split(' ')[0].toLowerCase()+'?':
        asked?people[shift.favour]+' moved a case to the back. Pickup time stays the same.':
        !shift.history.length&&returning?'Back for another round · '+returning:'Cases stacked · '+packed+' of 6'
      intro=goal(first?'Victor’s cellar is full.':'Load '+who+' · '+times[current],message)
      const tip=!from&&!asked&&canAsk(shift,s.rackRegulars)&&pred.onTime===packed?
        btn('favour','Ask '+who+' to move this case to the back<small>Give up the Fr 10 bonus · Once per wagon</small>','rr-favour'):
        '<p class="rr-hint">'+advice(shift,source,pred)+'</p>'
      const wagon=q.length?btn('next',tag(q[0],q[0]+1+' '+people[q[0]]),'rr-next'+(!from?' selected':''),false,'Next case for '+people[q[0]]):'<small>Empty</small>'
      const cart=shift.cart===null?btn('park','Park one','rr-act'):btn('cart',tag(shift.cart,shift.cart+1+' '+people[shift.cart]),'rr-next'+(from?' selected':''),false,'Handcart · '+people[shift.cart])
      tools='<div class="rr-wagon"><div><small>Next case</small>'+wagon+'</div><div><small>Then</small><div class="rr-queue">'+(q.slice(1).map(k=>tag(k)).join('')||'—')+'</div></div><div><small>Handcart</small>'+cart+'</div></div>'+
        tip+'<div class="rr-actions">'+btn('undo','Undo','rr-act',!shift.history.length)+expand+sandbox+'</div>'
    }else if(loading){
      const used=Number(stacks.slice(0,2).flat().length>0)+Number(stacks.slice(2).flat().length>0)
      intro=goal(onTime===6?'A clear path for all six.':onTime+' of 6 will make it.',onTime===6?'Each neighbour can collect both cases.':namesWhen(pred,false)+' will need the late wagon. Undo to try another stack.')
      tools='<p>Reserve '+racks(used)+' until pickup in '+date(s.turn+1)+' for '+money(pred.pay)+'? '+(practice?'This is a rehearsal.':'The space stays full until you hand them out.')+'</p><div class="rr-actions">'+btn('undo','Undo','rr-act')+btn('book','Reserve '+racks(used),'rr-gold')+'</div>'
    }else if(phase==='packed'){
      const due=practice||s.turn>=v.due
      intro=goal(due&&!practice?'The first wagon is here.':'Six cases tucked away.',racks(v.used)+' reserved · Pickup '+date(v.due))
      tools='<p>'+(practice?'Jump ahead in rehearsal to meet the neighbours. Your brewery stays put.':due?'Unload from the top. The late wagon takes anything buried.':'Advance a season in your brewery, then come back to the bottle room. They’ll wait for you.')+'</p><div class="rr-actions">'+(due?btn('pickup',practice?'Jump to pickup':'Start pickup','rr-gold'):look)+btn('back-room','Back','rr-act')+'</div>'
    }else if(pick){
      intro=next?goal(people[next.guest]+' · '+times[next.guest],'Tap a top case marked '+(next.guest+1)+' to hand it over.'):goal('The wagons have left.','All six cases are off the rack.')
      tools=next?'<p>'+['“My café opens early. Have you got both?”','“You saved us a trip across the valley.”','“Just in time for supper at the orchard.”'][next.guest]+'</p>'+btn('finish','Hand out the rest','rr-act'):btn('collect','Settle the bill','rr-gold')
    }else if(phase==='result'){
      const lucky=result.onTime===6
      intro=goal(lucky?'All six on time.':result.onTime+' of 6 on time.',(practice?'You’d earn ':'Earned ')+money(result.pay)+' · '+(practice?'No farm changes':'Racks released'))
      tools='<div class="rr-receipt">'+result.guests.map((g,i)=>'<div>'+tag(i)+'<div>'+people[i]+'<small>'+(g.bonus?'Regular · +Fr 10':g.onTime===2&&session.favour===i?'Helped unload · No bonus':g.onTime===2?'Back next time':(2-g.onTime)+' on the late wagon')+'</small></div><b>'+money(g.pay)+'</b></div>').join('')+'</div>'+
        '<p>'+(lucky?'“Keep a place for us.”':'Two on time earns a return visit.')+' A regular can help unload or pay an extra Fr 10 for another perfect pair.</p>'+
        '<div class="rr-actions">'+(practice?btn('retry','Same wagon','rr-act'):btn('back-room','Back','rr-act'))+btn('again','Next wagon','rr-gold')+'</div>'
    }else if(phase==='buy'){
      const cost=store.nextCost
      intro=goal('Fit rack '+(store.slots+1)+'?',practice?'Use your rehearsal budget. Your real brewery won’t change.':'Spend from the brewery till. This rack stays in the bottle room for good.')
      tools='<p>Two more stacks, or room for a house release. '+money(cost)+' in oak and iron.</p><p>'+money(s.cash)+' in hand · '+(s.cash>=cost?money(s.cash-cost)+' left':money(cost-s.cash)+' short')+'</p><div class="rr-actions">'+btn('back','Cancel','rr-act')+btn('buy','Fit for '+money(cost),'rr-gold',s.cash<cost)+'</div>'
    }else if(phase==='full'){
      intro=goal('Every rack is spoken for.','Victor needs a cool place for six cases. Your own bottles have first claim.')
      tools='<p>'+store.lots.map(l=>esc(l.name)+' · '+(s.turn>=l.due?'Ready':date(l.due))).join('<br>')+'</p><div class="rr-actions">'+btn('back-room','House lots','rr-act')+expand+sandbox+'</div>'
    }else{
      intro=goal('The room has changed.','Another tab has a newer save. Reload to pick up there.')
      tools=btn('reload','Reload','rr-gold')
    }
    $('.rr-goal').innerHTML=intro
    $('.rr-tools').innerHTML=tools
    $('.rr-msg').textContent=unsaved?'This browser could not save your place.':notice
  }
  function change(action,origin){
    if(action==='reload')return location.reload()
    if(action==='exit'||action==='back-room')return leave()
    if(!fresh())return
    let effect='tap',anim
    const {s,practice,shift}=session
    notice=''
    if(action==='focus'){
      const bay=s.rackVisit.start
      leave(false)
      return focusRack(bay)
    }
    if(action==='audio'){toggleSound();draw();return}
    if(action==='practice'){load(true);draw();return}
    if(action==='expand')confirm=true
    else if(action==='back')confirm=false
    else if(action==='buy'){
      if(!confirm)return
      session.expand()
      if(!practice)commit()
      confirm=false
      effect='door'
    }else if(action==='book'){
      session.book()
      if(!practice)commit()
      effect='bell'
    }else if(action==='pickup'){
      if(!session.pickup())return
      effect='advance'
    }else if(action.startsWith('give')){
      const i=Number(action[4]),kind=nextPickup(session.stacks)?.guest
      if(!session.deliver(i))return
      anim={i,out:true,kind}
      effect='clink'
    }else if(action==='finish'){
      for(let next;(next=nextPickup(session.stacks));)session.deliver(next.slots[0])
      effect='bell'
    }else if(action==='collect'){
      if(!session.settle())return
      if(!practice)commit()
      effect='release'
    }else if(action==='again'||action==='retry'){
      session=session.again(action==='retry')
      source='next'
    }else if(action==='cart'||action==='next'){
      source=action
    }else{
      const place=action.startsWith('load')
      const useCart=place&&(origin||source)==='cart'
      const i=Number(action[4])
      if(!session.move(useCart?'cart'+i:action))return
      if(place)anim={i}
      source='next'
      effect=action==='undo'?'close':place?'clink':'open'
    }
    play(effect)
    save()
    draw(anim)
  }
  function act(key,origin){
    try{change(key,origin)}
    catch(e){
      if(e instanceof TypeError||e instanceof ReferenceError)console.error(e)
      notice=e.message
      draw()
    }
  }
  function hit(e){
    const key=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-rack]:enabled')?.dataset.rack
    return key?.startsWith('load')||key==='park'&&drag.from==='next'?key:null
  }
  // Touch browsers can skip the click after a drag, or target the layer
  // beneath a dialog closed on pointerup. Resolve each gesture once here.
  let handled=false
  window.addEventListener('pointerdown',()=>{handled=false},true)
  window.addEventListener('click',e=>{
    if(!handled||!e.detail)return
    handled=false
    e.preventDefault()
    e.stopImmediatePropagation()
  },true)
  d.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return
    const button=e.target.closest('[data-rack]:enabled')
    pressed=button&&{button,id:e.pointerId,x:e.clientX,y:e.clientY}
    const start=e.target.closest('.rr-next')
    if(!start)return
    drag={from:start.dataset.rack,x:e.clientX,y:e.clientY,id:e.pointerId,start}
    start.setPointerCapture(e.pointerId)
  })
  d.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return
    if(!drag.ghost){
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8)return
      const ghost=drag.start.firstElementChild.cloneNode(true)
      ghost.classList.add('rr-ghost')
      d.append(ghost)
      drag.ghost=ghost
    }
    drag.ghost.style.transform='translate('+(e.clientX-44)+'px,'+(e.clientY-56)+'px)'
    $('.rr-hover')?.classList.remove('rr-hover')
    const target=hit(e)
    if(target)$('[data-rack="'+target+'"]')?.classList.add('rr-hover')
  })
  for(const name of ['pointerup','pointercancel','lostpointercapture'])d.addEventListener(name,e=>{
    if(name==='pointerup'&&pressed?.id===e.pointerId)handled=true
    if(name==='pointerup'&&pressed?.id===e.pointerId&&!drag?.ghost){
      const {button,x,y}=pressed
      drag=null
      if(button.isConnected&&!button.disabled&&button.contains(e.target)&&Math.hypot(e.clientX-x,e.clientY-y)<12)act(button.dataset.rack)
      return
    }
    if(!drag||e.pointerId!==drag.id)return
    const {ghost,from}=drag
    if(ghost){
      const target=hit(e)
      ghost.remove()
      $('.rr-hover')?.classList.remove('rr-hover')
      if(name==='pointerup'&&target)act(target,from)
    }
    drag=null
  })
  d.addEventListener('click',e=>{
    const b=e.target.closest('button[data-rack]')
    if(!b||b.disabled||pressed&&e.detail)return
    act(b.dataset.rack)
  })
  d.addEventListener('cancel',e=>{e.preventDefault();if(confirm)act('back');else leave()})
  window.addEventListener('storage',()=>{if(d.open)fresh()})
  return {open,leave,get active(){return d.open}}
}
