import {doorStage} from './door-stage.js'
import {doorsKey,fresh,houses,lots,options,guest,play as commit,readDoors} from './doors.js'
import './doors.css'

const title=['The Sunday Inn','De Smet Farm','Victor’s Loft']
const host=['The innkeeper','The brewer','The blender']
const face=id=>'<i class="od-face" style="--col:'+id%3*50+'%;--row:'+Math.floor(id/3)*100+'%"></i>'
const btn=(id,text,cl='',attrs='')=>'<button type="button" data-doors="'+id+'" class="'+cl+'" '+attrs+'>'+text+'</button>'
const note=t=>'<small>'+t+'</small>'

const seed=()=>Math.floor(Math.random()*4294967296)
const line=words=>'<q>'+words+'</q>'
const door=i=>'the '+houses[i].toLowerCase()
const taste=g=>g.likes.map(i=>lots[i].taste).join(' or ')
const order=n=>n===1?'1 order':n+' orders'
const requests=[
 ['That first sip was sharp. Anything softer, like pear?','I like pears straight off the tree.','Something mellow, with a hint of pear?'],
 ['Have you got a tart cherry beer?','My father used to pick sour cherries here.','I came for the cherries. Is there any kriek?'],
 ['Can I taste something dry and oaky?','I’d love a dry glass with a little oak.','The older the better. Dry oak, if you have it.']
]
function request(g){
  const first=lots[g.likes[0]].taste
  if(g.from!==null){
    const special=lots[g.plus].taste
    if(!g.id&&g.plus===1&&g.likes.includes(0))return 'Mum grew cherries. She’d order the kriek with me. I still like pear.'
    const also=g.likes.filter(i=>i!==g.plus).map(i=>lots[i].taste).join(' or ')
    return (also?'I still like '+also+'. ':'')+'We’d both order the '+special+'.'
  }
  if(g.plus!==null)return 'Two of us would order the '+first+'.'+(g.likes.length>1?' I also like '+lots[g.likes[1]].taste+'.':'')
  if(g.likes.length>1)return ['I could go for ','Can I try ','I’m torn between '][g.id%3]+taste(g)+(g.id%3===1?'?':'.')
  return requests[g.likes[0]][g.id%3]
}
function response(m){
  const {person:g,beer,orders:n,stop}=m
  if(beer<0)return ['I’ll ask for you at the farm. My friend loves cherries.','I’ll take a friend up to the loft. We’ll try the oak.'][stop]
  if(!n)return 'I was hoping for '+taste(g)+'. I’ll leave it there, thanks.'
  if(n===2)return ['That pear finish! We’ll take a case each.','We’ll each order a case of that kriek.','Two cases, please. That oak is worth the trip.'][beer]
  return [
    'Save me a case. I want Mum to taste this.',
    'I’ll order a case for the café back home.',
    'I want this one on our Sunday table.',
    'Could I pick up a case next weekend?',
    'Put my name down. I’ll bring my sister next time.',
    'I’ll take a case. Could you write down the name?'
  ][g.id]
}
export function doorsRoom({svg,icon,sound,toggleSound,stopWalk,play}){
  const d=document.createElement('dialog')
  d.id='doors'
  d.setAttribute('aria-label','Open Doors')
  document.body.append(d)
  const el=q=>d.querySelector(q)
  let branch,key,create,pressed
  const read=()=>{try{return localStorage.getItem(key)}catch{return null}}
  let s,selected,feedback,previous,stage,raw,back,issue,plan,drag
  const last=()=>s.history.at(-1)
  const choose=()=>!plan&&!feedback&&!s.result
  const activeStop=()=>feedback?last().stop:s.stop
  function save(){
    const str=JSON.stringify({seed:s.seed,actions:s.actions,selected,feedback,previous})
    try{localStorage.setItem(key,str);raw=str}
    catch{issue='Storage full. This visit lasts until you close the game.'}
  }
  function current(){
    if(raw===read())return true
    issue='Another tab changed the tour. Reopen for the latest guest.'
    warn()
    return false
  }
  function warn(){el('.od-warn').textContent=issue}
  function leave(notify=true){
    if(!d.open)return
    pressed=null
    drag=null
    stage.dispose()
    d.close()
    d.replaceChildren()
    document.body.classList.remove('tending-night')
    const done=back
    back=null
    if(notify)done?.()
  }
  function open(done,trip=null){
    if(d.open)return
    stopWalk()
    back=done
    branch=trip
    key=branch?.key||doorsKey
    create=branch?.create||fresh
    raw=read()
    const resumed=readDoors(raw,create)
    s=resumed?.s||create(branch?.seed??2095)
    previous=resumed?.previous||null
    selected=resumed?.selected??-1
    feedback=resumed?.feedback||false
    plan=false
    issue=raw&&!resumed?'Unreadable outing. Choose a bottle to start fresh.':''
    if(!raw)save()
    d.innerHTML='<div class="od-wrap"><div class="od-head"></div><div class="od-visit"></div>'+
      '<div class="od-counter"><div class="od-case"><canvas aria-label="Shared case with six tasting samples"></canvas></div><div class="od-stock"></div></div>'+
      '<div class="od-actions"></div><div class="od-extra"></div><div class="od-warn" role="alert"></div></div>'
    d.showModal()
    document.body.classList.add('tending-night')
    const canvas=el('canvas')
    stage=doorStage(canvas,pick)
    // A bottle can also be carried straight to the visitor with one finger.
    canvas.addEventListener('pointerdown',e=>{
      if(!choose()||!e.isPrimary||e.button!==0)return
      const r=canvas.getBoundingClientRect()
      const i=Math.floor(3*(e.clientX-r.left)/r.width)
      if(!s.stock[i])return
      drag={x:e.clientX,y:e.clientY,i,id:e.pointerId}
      canvas.setPointerCapture(e.pointerId)
    })
    canvas.addEventListener('pointermove',e=>{
      if(!drag||drag.id!==e.pointerId||!choose())return
      if(!drag.node&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>12){
        const node=drag.node=document.createElement('span')
        node.className='od-carry od-'+drag.i
        node.textContent=lots[drag.i].name
        d.append(node)
        el('.od-guest').classList.add('od-reach')
      }
      if(drag.node){
        drag.node.style.transform='translate('+e.clientX+'px,'+e.clientY+'px) translate(-50%,-135%)'
        el('.od-guest').classList.toggle('od-over',overGuest(e))
      }
    })
    function overGuest(e){
      const rect=el('.od-guest')?.getBoundingClientRect()
      return rect&&e.clientX>=rect.left&&e.clientX<=rect.right&&e.clientY>=rect.top&&e.clientY<=rect.bottom
    }
    function drop(e){
      if(!drag||drag.id!==e.pointerId)return
      const held=drag
      drag=null
      if(!held.node)return
      held.node.remove()
      el('.od-guest')?.classList.remove('od-reach','od-over')
      if(e.type==='pointerup'&&choose()&&overGuest(e)&&current())move('pour'+held.i)
    }
    for(const t of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(t,drop)
    show()
  }
  const soundIcon=()=>svg(sound()?'sound':'mute')
  function head(){
    const active=activeStop()
    const joined=s.history.filter(r=>r.orders).length
    const route=houses.map((name,i)=>'<span class="'+(s.orders[i]>=2?'od-kept ':'')+(active===i?'od-here':'')+'">'+name+' <b>'+s.orders[i]+(s.orders[i]>=2?' ✓':'/2')+'</b></span>').join('')
    el('.od-head').innerHTML='<div class="od-top"><div>'+note(branch?branch.label+' · 1997':'Pajottenland · October 1997')+
      '<h1 tabindex="-1">'+(plan?'Guest list':s.result&&!feedback?'Last coach home':'Open Doors')+'</h1></div>'+
      btn('sound',soundIcon(),'od-round','aria-label="Toggle sound"')+btn('quit',svg('close'),'od-round','aria-label="Save and leave"')+'</div>'+
      (plan||s.result&&!feedback?'':btn('plan',route,'od-track','aria-label="View all stops and guest requests"')+note('2 orders per stop · '+(joined<5?joined+'/5 guests':'✓ '+joined+' guests')+' won over'))
  }
  function bottles(){
    const i=feedback?last().beer:selected
    const busy=!choose()
    stage.paint({stock:s.stock,selected:i,stop:activeStop(),pour:feedback?i:-1})
    el('.od-stock').innerHTML=lots.map((b,k)=>{
      const label=b.name+note(b.note+' · '+s.stock[k])
      const cl='od-bottle od-'+k+(i===k?' od-mark':'')
      return busy?'<span class="'+cl+'">'+label+'</span>':btn('pick'+k,label,cl,'aria-pressed="'+(i===k)+'" '+(!s.stock[k]?'disabled':''))
    }).join('')
  }
  function person(){
    const g=feedback?last().person:guest(s)
    const subtitle=feedback?last().beer<0?'On the way to '+door(last().stop+1):last().orders?order(last().orders)+' placed':'No order':
      g.from!==null?'From '+door(g.from):g.year?'Rode with Claire · '+g.year:title[s.stop]
    el('.od-visit').innerHTML='<div class="od-guest">'+face(g.id)+'<div>'+note(g.name+' · '+subtitle)+
      line(feedback?response(last()):request(g))+'</div></div>'
  }
  function controls(){
    const g=guest(s),lastMove=last(),i=selected
    const send=options(s).includes('send')
    let hint,buttons
    if(feedback){
      const {beer,orders,stop}=lastMove
      hint=beer<0?(s.stock[stop+1]?'Save '+lots[stop+1].name+' for '+lastMove.person.name+' at '+door(stop+1)+'. Two orders await.':
        'Their host’s beer is gone. They’ll still try '+taste(lastMove.person)+'.'):
        !orders?'That sample is gone. Check the guest list before your next pour.':
        s.orders[stop]>=2?title[stop]+' will open again next year.':
        s.stop!==stop||s.result?title[stop]+' needed one more order to return.':host[stop]+' needs one more order.'
      buttons=btn('next',s.result?'See who returns':stop!==s.stop?'Visit '+title[s.stop]:'Meet '+g.name,'gold od-primary')
    }else{
      hint=g.plus!==null&&s.stock[g.plus]?'Pour '+lots[g.plus].name+' for two orders.':
        !g.likes.some(k=>s.stock[k])?(send?'Their favourites are gone. Try an introduction.':'Their favourites are gone. Offer a last taste.'):
        i>=0?lots[i].style+' · '+lots[i].note+'. '+(s.stock[i]===1?'Last pour in the valley.':'Two pours left.'):
        !s.actions.length?(branch?branch.note+' Tap a bottle.':'Two orders keep a stop on next year’s tour. Tap a bottle for Ella.'):
        s.stop===1&&send&&s.orders[1]>=2?'The loft expects one visitor. An introduction could help.':
        !s.stop&&send&&s.orders[0]>=2?'The inn is safe. Send '+g.name+' to meet the brewer?':
        'Tap a bottle or drag one to '+g.name+'.'
      buttons=btn('serve',i<0?'Select a bottle':'Pour '+lots[i].name,'gold od-primary',i<0?'disabled':'')+
        (send?btn('send','Send to '+houses[s.stop+1]+note('No sale here'),'od-alt'):'')
    }
    el('.od-actions').innerHTML='<p class="od-tip" aria-live="polite">'+hint+'</p><div class="od-buttons">'+buttons+'</div>'+
      btn('plan',icon('map')+' Guest list','od-link')
  }
  function ledger(end){
    const missing=houses.filter((_,i)=>s.orders[i]<2)
    const intro=!end?'Send one guest ahead per stop. A friend joins them for cherry at the farm or dry oak at the loft.':
      s.result.win?order(s.result.total)+' from six pours. '+(s.result.served===6?'All six visitors ordered. The whole valley is back next year.':'The coach will call at all three houses next year.'):
      !missing.length?'Only '+s.result.served+' guests ordered. Win over five to bring the coach back.':
      s.result.served===6&&!s.sent[1]&&missing.includes('Loft')?'Everyone ordered, but the loft fell short. Send an inn guest to the farm and a farm guest to the loft.':
      missing.join(' & ')+' fell short. '+(!s.sent[1]&&missing.includes('Loft')?'Try sending a farm guest to the loft.':'Check the guest list before your last pour.')
    const cards=houses.map((h,k)=>{
      const served=s.history.filter(m=>m.stop===k&&m.beer>=0)
      const row=m=>'<span class="od-ticket'+(m.orders?'':' is-gone')+'">'+face(m.person.id)+m.person.name+note(!m.orders?'Left':lots[m.beer].name+(m.orders===2?' ×2':''))+'</span>'
      const waiting=g=>'<span class="od-ticket">'+face(g.id)+g.name+note(g.plus!==null?lots[g.plus].taste+' ×2':taste(g))+'</span>'
      return '<section><div class="od-status"><b>'+title[k]+'</b><small class="'+(s.orders[k]>=2?'stays':end?'short':'')+'">'+(end?(s.orders[k]>=2?'Returning':'Short')+' · ':'')+order(s.orders[k])+'</small></div>'+
        '<div class="od-people">'+served.map(row).join('')+s.tables[k].map(waiting).join('')+'</div></section>'
    }).join('')
    const compare=end&&previous?note('Last tour · '+previous.map((n,i)=>houses[i]+' '+n).join(' · ')):''
    el('.od-extra').innerHTML='<p>'+intro+'</p><div class="od-list">'+cards+'</div>'+compare+'<div class="od-buttons">'+
      (end?btn('retry','Retry this tour','gold od-primary')+btn('fresh',branch?'Back to Claire':'New tour','od-alt'):btn('back','Back to the case','gold od-primary'))+'</div>'
  }
  function show(){
    const end=s.result&&!feedback
    d.dataset.view=plan?'plan':end?'result':feedback?'reaction':'choose'
    head()
    warn()
    if(end||plan)ledger(!plan)
    else{
      el('.od-extra').replaceChildren()
      person()
      bottles()
      controls()
    }
    d.scrollTop=0
    el('h1').focus({preventScroll:true})
  }
  function pick(i){
    if(!choose()||!current())return
    if(!s.stock[i]){
      el('.od-tip').textContent=lots[i].name+' is gone. Try another bottle.'
      return
    }
    selected=i
    play('measure')
    save()
    bottles()
    controls()
    warn()
  }
  function move(action){
    if(!commit(s,action))return
    feedback=true
    selected=-1
    play(action==='send'?'open':last().orders===2?'bell':last().orders?'clink':'pour')
    save()
    show()
  }
  function click(key){
    if(key==='quit'||key==='fresh'&&branch)return leave()
    if(key==='sound'){toggleSound();el('[data-doors=sound]').innerHTML=soundIcon();return}
    if(key==='back'||key==='plan'){plan=key==='plan';play('open');show();return}
    if(!current())return
    if(key==='retry'||key==='fresh'){
      previous=key==='retry'?[...s.orders]:null
      s=create(key==='retry'?s.seed:branch?(s.seed+1)>>>0:(s.seed+1+(seed()>>>1))>>>0)
      selected=-1
      feedback=false
    }else if(key==='next'){
      feedback=false
      play(s.result?.win?'release':'open')
    }else if(key.startsWith('pick'))return pick(+key.at(-1))
    else if(choose())return move(key==='send'?'send':'pour'+selected)
    else return
    save()
    show()
  }
  // An iOS-style tap may arrive after the previous dialog has already
  // opened this one. Don't let that click pour a glass or skip a reply.
  const target=e=>e.target.closest('[data-doors],canvas')
  d.addEventListener('pointerdown',e=>{if(e.isPrimary)pressed=target(e)},true)
  d.addEventListener('pointercancel',()=>{pressed=null})
  d.addEventListener('click',e=>{
    if(e.detail&&target(e)!==pressed)e.stopImmediatePropagation()
    pressed=null
  },true)
  d.addEventListener('click',e=>{
    const b=e.target.closest('[data-doors]')
    if(b&&!b.disabled)click(b.dataset.doors)
  })
  d.addEventListener('cancel',e=>{e.preventDefault();if(plan)click('back');else leave()})
  return {open,leave,get active(){return d.open}}
}
