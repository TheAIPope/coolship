import {passStage} from './pass-stage.js'
import {newPass,practiceKey,readPass,writePass,passBoard,playPass,matchPair,twist,limitFor} from './pass-game.js'
import {passContext,pendingPass,sealPass} from './pass-legacy.js'
import {portrait} from './medallion.js'
import './pass.css'

const number=id=>'#'+String(id).padStart(2,'0')
const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
const button=(id,text,cls='',disabled=false,aria='')=>'<button type="button" data-pass="'+id+'" class="'+cls+'" '+(disabled?'disabled ':'')+(aria?'aria-label="'+aria+'"':'')+'>'+text+'</button>'
const demo={from:'Henri',leader:0,to:'Marie',heir:2,vintage:'Market Morning',oak:'Old Chapel',id:3,stamp:''}
const birthday={...demo,from:'Marie',to:'Henri',leader:2,heir:0}
const reward=kept=>kept?'Fresh eyes':'Familiar glass'
const terms=kept=>kept?'Adèle will try a wider range of blends and add Fr 20.':'Adèle will pay an extra Fr 60 for a blend she likes.'
const face=i=>portrait(i<0?3:i)
const names={adele:'Adèle',victor:'Victor'}
const brief=(text,n=25)=>Array.from(text).length<=n?text:Array.from(text).slice(0,n-1).join('')+'…'
function description(g){
  if(!g.pair.length)return ''
  return g.pair.map(n=>number(n)+' '+g.after[n]).join(' + ')
}
function shelf(g){
  const fresh=g.served.adele&&twist(g,g.served.adele),spent=g.served.victor?.includes(g.id)
  const order=(who,pair,alt)=>'<div class="'+(g.served[who]?'po-done':'')+'"><small>'+
    (g.served[who]?'✓ ':'')+names[who]+'</small><b>'+(g.served[who]?g.served[who].map(n=>g.after[n]).join(' + '):pair)+'</b>'+
    (g.served[who]?'<em>Served</em>':alt?'<em>'+alt+'</em>':'')+'</div>'
  if(g.birthday)return order('adele',g.start+' + '+g.shared,'Use '+number(g.id))+
    order('victor',g.shared+' + '+g.end,'Other '+g.shared.toLowerCase()+' cask')
  return order('adele',g.start+' + '+g.shared,spent?'Her usual': 'or '+g.start+' + '+g.end)+
    order('victor',g.shared+' + '+g.end,fresh?'Save '+number(g.id):'For the inn')
}

export function passRoom({slot,game,trialFresh,commit,play,sound,toggleSound,moving,svg,icon,stopWalk,esc,row}){
  const d=document.createElement('dialog')
  d.id='pass-game'
  d.setAttribute('aria-label','Pass It On')
  document.body.append(d)
  const $=q=>d.querySelector(q)
  let g,c,career,farmKey,saveKey,raw,stage,back,stale,dirty,view,drag,handled
  function link(){
    const s=game(),info=passContext(s),pending=pendingPass(s),lesson=info.taught
    const invitation=info.enrolled&&!lesson
    const name=invitation?'Pass It On · '+esc(info.to):'Pass It On'
    const summary=invitation?'Play both sides and teach one trick for Adèle.':
      lesson?'Rehearse the handover again': 'Try a handover · Keep the family’s favourite barrel'
    const record=lesson||pending
    return row(invitation?'pass-lesson':'pass-demo',name,summary,icon('key'))+
      (invitation?row('pass-demo','Free rehearsal','Play as Henri and Marie',icon('family')):'')+
      (record?'<p class="po-record">'+esc(record.from)+' taught '+esc(record.to)+' <b>'+esc(record.name)+'</b> with '+esc(record.oak)+'. '+
        (record.used!=null?'Adèle remembers that sale.':record.heir<0&&s.family.generation===record.generation?'Ready when the keys pass.':'Play as '+esc(record.to)+' on Adèle’s next visit.')+'</p>':'')
  }
  function open(done,real=false){
    if(d.open)return
    stopWalk()
    back=done
    career=real
    farmKey=slot()
    c=career?passContext(game(),farmKey):demo
    saveKey=career?'coolship-pass-lesson-'+farmKey:practiceKey
    raw=read(saveKey)
    g=readPass(raw,c.stamp)||newPass(0,c.id)
    if(g.birthday)c=birthday
    stale=career&&(!trialFresh()||!c.enrolled||!!c.taught)
    dirty=handled=false
    view=''
    d.innerHTML='<div class="po-wrap"><div class="po-head"></div><div class="po-story"></div>'+
      '<div class="po-rack"><canvas aria-hidden="true"></canvas><div class="po-spots"></div></div>'+
      '<div class="po-guide"></div><div class="po-controls"></div><div class="po-status" role="status"></div></div>'
    d.showModal()
    document.body.classList.add('tending-night')
    try{stage=passStage($('canvas'))}catch{stage=null}
    d.classList.toggle('po-flat',!stage)
    draw()
  }
  function leave(notify=true){
    if(!d.open)return
    drag=null
    stage?.dispose()
    stage=null
    d.close()
    d.replaceChildren()
    document.body.classList.remove('tending-night')
    if(notify)back?.()
    back=null
  }
  function fresh(){
    if(!stale&&raw===read(saveKey)&&(!career||slot()===farmKey&&trialFresh()&&passContext(game(),farmKey).stamp===c.stamp))return true
    stale=true
    draw()
    return false
  }
  function save(){
    try{
      const next=writePass(g,c.stamp)
      localStorage.setItem(saveKey,next)
      raw=next
      dirty=false
    }catch{dirty=true}
  }
  function draw(){
    const phase=stale?'stale':view||g.phase
    d.dataset.phase=phase
    const teaching=phase==='teach',hunt=phase==='hunt'
    const hasBoard=teaching||hunt||phase==='result'
    const from=esc(brief(c.from,17)),to=esc(brief(c.to,17)),oak=esc(brief(c.oak,22))
    const origin=number(g.id)+' · '+oak
    const lead=teaching?from:to
    const subtitle=career?'Family lesson':'Rehearsal'
    const interval=g.birthday?'Henri’s birthday':teaching?'Last winter':hunt?'One winter later':phase==='result'?'First service':'Family book'
    $('.po-head').innerHTML='<div><small>'+subtitle+' · '+interval+'</small><h1>Pass It On</h1></div>'+
      button('audio',svg(sound()?'sound':'mute'),'po-round',false,'Toggle sound')+button('exit',svg('close'),'po-round',false,'Exit')
    const voice=(title,body,photo=face(teaching?c.leader:c.heir))=>photo+'<div><small>'+title+'</small><p>'+body+'</p></div>'
    let story='',guide='',controls=''
    $('.po-rack').hidden=!hasBoard
    const headline=(title,body)=>'<h2>'+title+'</h2><p>'+body+'</p>'
    const act=(key,label,off=false)=>button(key,label,'po-primary',off)
    const alt=(key,label)=>button(key,label,'po-alt')
    if(hasBoard){
      const items=passBoard(g)
      $('.po-spots').innerHTML=items.map(({id,note,empty,marked,selected},i)=>{
        const label=number(id)+(marked?' · Star':'')+(empty?' · Served':note?' · '+note:' · Taste')
        const art=stage||empty?'':'<i style="--x:'+((id-1)%3*50)+'%;--y:'+(id>3?100:0)+'%">'+
          (marked?'<em>☆</em>':'')+number(id).slice(1)+(note?'<b>'+note+'</b>':'')+'</i>'
        return button('c'+i,art,'po-cask'+(selected?' picked':''),!teaching&&(!hunt||selected||empty||g.pair.length===2),label)
      }).join('')
      stage?.draw(items,moving())
    }
    if(teaching){
      story=voice('You’re '+lead,g.birthday?'“I kept #03 for Grandfather’s birthday. I’ll leave one clue. Can he find his old blend?”':
        career?'“Let’s teach '+to+' with samples. Try to save '+number(g.id)+'. Our real barrels stay full.”':
          '“I’m giving Marie the keys. Can she serve both guests and keep #03 for my birthday?”')
      guide=headline(origin,g.mark===g.id&&!g.birthday?'Star the other '+g.shared.toLowerCase()+' barrel to help save '+number(g.id)+', or pass the key now.':g.mark?'You marked '+number(g.mark)+' · '+g.before[g.mark]+'. Its note stays visible. Tap the key or drag it to '+to+'.':'Remember the numbers. Tap one barrel to leave a chalk star before the rack moves.')
      controls='<div class="po-transfer"><div>'+face(c.leader)+'<span>'+from+'</span></div>'+
        button('key',icon('key')+'<span>'+(g.mark?'Pass the key':'Mark a cask')+'</span>','po-primary po-key',!g.mark)+
        '<div class="po-heir">'+face(c.heir)+'<span>'+to+'</span></div></div>'
    }else if(hunt){
      const who=matchPair(g)
      const spent=g.served.victor?.includes(g.id),changed=g.served.adele&&twist(g,g.served.adele)
      const pick=g.pair,pairLimit=limitFor(g),tries=pairLimit-g.tries
      const countdown='<div class="po-count"><span>'+tries+(tries===1?' try left':' tries left')+'</span><div>'+
        Array.from({length:pairLimit},(_,i)=>'<i class="'+(i>=tries?'spent':'')+'"></i>').join('')+'</div></div>'
      let tip,focus='Taste two barrels'
      if(!pick.length){
        if(g.history.at(-1)==='hint'){
          tip=from+' found both changes. '+g.change.map(n=>number(n)+' now tastes of '+g.after[n].toLowerCase()).join('. ')+'.'
        }else if(!g.tries){
          tip=g.birthday?'Three tries. Adèle needs #03 for my birthday. Find the other '+g.shared.toLowerCase()+' for Victor.':
            'The rack moved. Two flavours changed. Serve both guests in four tries.'
        }else if(g.history.at(-1)==='serve'){
          if(g.birthday)tip=g.served.adele?'Adèle has my birthday blend! Find Victor’s pair.':'The inn is stocked. Pair #03 with '+g.start.toLowerCase()+' for Adèle.'
          else if(g.served.adele)tip=changed?'Adèle took a chance. Find Victor’s pair without opening '+number(g.id)+'.':'Adèle recognised it. Find the other '+g.shared.toLowerCase()+' barrel for Victor.'
          else tip=spent?'Victor took '+number(g.id)+'. Make Adèle’s usual blend.':'Victor has his beer. Try '+g.start.toLowerCase()+' and '+g.end.toLowerCase()+' to save '+number(g.id)+'.'
        }else tip='The numbers stayed put. Use what you remember to find a pair.'
      }else if(pick.length===1){
        const id=pick[0],note=g.after[id]
        focus=description(g)
        const allowed=[g.start,g.shared,g.end].filter(n=>{
          if(n===note)return false
          return g.order.some(i=>g.after[i]===n&&!Object.values(g.served).flat().includes(i)&&matchPair({...g,pair:[id,i]}))
        })
        tip=(g.history.at(-1)==='hint'?from+' revealed both changes. ':g.change.includes(id)?'It used to be '+g.before[id].toLowerCase()+'. ':'')+(allowed.length?'Now find '+allowed.join(' or ')+'.':'That one won’t fit. Use this try to learn another note.')
      }else{
        focus=description(g)
        if(g.birthday){
          if(who==='adele')tip='There it is. A year in Old Chapel was worth the wait.'
          else if(who==='victor')tip='The inn gets its blend. Adèle gets the family cask.'
          else tip='Adèle needs #03 with '+g.start.toLowerCase()+'. Victor needs the other '+g.shared.toLowerCase()+' with '+g.end.toLowerCase()+'.'
        }else if(who==='adele'){
          if(twist(g))tip=(g.served.victor?'A new glass. You kept ':'Try a new glass to save ')+number(g.id)+'.'+(career?' Adèle will try more blends and add Fr 20.':'')
          else tip=(spent?'Victor took the reserve. Make Adèle’s usual.':'Her usual needs both '+g.shared.toLowerCase()+' barrels between the two orders.')+(career?' Earn Fr 60 extra.':'')
        }else if(who==='victor'){
          if(pick.includes(g.id))tip='Victor can take '+number(g.id)+'. That means opening the family reserve.'
          else if(g.served.adele)tip=changed?'Victor gets his pair and we keep the reserve.':'The inn gets its blend. We used both '+g.shared.toLowerCase()+' barrels.'
          else tip='Victor can keep his inn supplied. This pair leaves '+number(g.id)+' alone.'
        }else if(changed&&pick.includes(g.id))tip='You promised to keep '+number(g.id)+'. Find the other '+g.shared.toLowerCase()+' cask.'
        else tip='No order fits that pair. Remember the numbers before you set them down.'
      }
      story=voice('You’re '+lead+' · '+focus,tip)
      guide='<div class="po-orders">'+shelf(g)+'</div>'
      controls='<div class="po-actions">'+(pick.length===2?
        (who?alt('again','Set down')+act('serve','Serve '+names[who]):act('again',tries===1?'Close the cellar':'Try another pair')):
        countdown+(g.hint?'<span class="po-used">Notes open</span>':alt('hint','Ask '+from)))+'</div>'
    }else if(phase==='result'){
      const win=g.won,party=g.birthday
      const title=party?'Happy birthday, Henri.':g.kept?'You saved '+oak+'.':'She knew it at once.'
      const reply=party?'“Here’s to the hands that kept this one for you.”':g.kept?'“It’s different. I’d take another.”':'“That’s the glass I remember.”'
      const orders=Object.keys(g.served).length
      story=win?voice(party?'Adèle at the inn':'Adèle on '+esc(brief(c.vintage,24)),reply,'<i aria-hidden="true" class="plate po-adele"></i>'):
        voice('A note from '+from,orders?'One order filled. The other wagon left before we found its pair.':'Both wagons left. Let’s try the same winter again.',face(c.leader))
      const ending=party?'Marie kept #03. Henri found his favourite. Victor set a place for them both.':
        career?reward(g.kept)+' · '+terms(g.kept):
          g.kept?'Next winter, hand the key back to Henri. He’ll need #03 for his birthday.':
            'We opened Old Chapel. Try a new blend for Adèle to keep #03 for Henri’s birthday.'
      guide=win?headline(title,ending):headline('Remember '+number(g.id)+'.','It held '+g.shared.toLowerCase()+'. The notes are open now. They’ll be the same on a retry.')
      controls='<div class="po-actions">'+alt('retry','Same winter')+
        (win&&career?act('seal','Teach '+to):g.kept?act('birthday','Henri’s birthday'):act('next','New winter'))+'</div>'
      if(win&&party)controls+=button('bar','1962 · Run the family café →','po-later')
    }else if(phase==='review'){
      story=voice('From '+from+' to '+to,'One lesson per generation. This choice stays with '+to+'.')
      guide=headline(reward(g.kept),terms(g.kept))+'<p>'+(c.heir<0?'After the real handover, ':'Play as '+to+' and ')+
        'complete one sale to Adèle to use it. The keys, beer and calendar stay where they are.</p>'
      controls='<div class="po-actions">'+alt('back','Go back')+act('confirm','Save lesson')+'</div>'
    }else if(phase==='taught'){
      story=voice(to+' learned '+reward(g.kept),terms(g.kept))
      guide=headline('In the family book',c.heir<0?'Use the lesson after '+to+' takes the keys.':'Switch to '+to+' for the next sale to Adèle.')
      controls=act('family','Back to the family')
    }else{
      story=voice('A newer page','The farm or this handover changed in another tab.')
      guide=headline('Pick up there','Reload to see the latest save.')
      controls=act('reload','Reload')
    }
    $('.po-story').innerHTML=story
    $('.po-guide').innerHTML=guide
    $('.po-controls').innerHTML=controls
    $('.po-status').textContent=dirty?'This browser couldn’t save your progress.':''
  }
  function change(a){
    if(a==='exit'||a==='family')return leave()
    if(a==='bar'&&!career&&g.birthday&&g.won){leave(false);location.hash='#changing-bar';return}
    if(a==='reload')return location.reload()
    if(!fresh())return
    let effect='tap'
    if(a==='audio'){toggleSound();draw();return}
    if(a==='seal'&&career&&g.won)view='review'
    else if(a==='back')view=''
    else if(a==='confirm'&&career&&view==='review'){
      sealPass(game(),c.stamp,g,farmKey)
      commit()
      view='taught'
      effect='discovery'
    }else{
      let next
      if(g.phase==='result'&&a==='retry')next=newPass(g.round,c.id,g.birthday)
      else if(g.phase==='result'&&a==='next')next=newPass((g.round+1)%1000000,c.id)
      else if(!career&&g.kept&&a==='birthday')next=newPass(g.round,c.id,true)
      else next=playPass(g,a)
      if(next===g)return
      g=next
      if(!career)c=g.birthday?birthday:demo
      save()
      effect=g.phase==='result'?(g.won?'release':'close'):a==='serve'?'uncork':a==='key'?'door':a==='hint'?'open':a==='again'?'close':g.phase==='teach'?'tap':'clink'
    }
    play(effect)
    draw()
  }
  function act(a){
    try{change(a)}catch(e){
      if(e instanceof TypeError||e instanceof ReferenceError)console.error(e)
      $('.po-status').textContent=e.message
    }
  }
  // Handle touch at release, including dragging the key onto the heir.
  // An ensuing synthetic click can otherwise land on the newly opened room.
  window.addEventListener('pointerdown',()=>{handled=false},true)
  window.addEventListener('click',e=>{
    if(!handled||!e.detail)return
    handled=false
    e.stopImmediatePropagation()
    e.preventDefault()
  },true)
  d.addEventListener('pointerdown',e=>{
    const button=e.target.closest('[data-pass]:enabled')
    if(!e.isPrimary||e.button!==0||!button)return
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,button,action:button.dataset.pass}
    if(drag.action==='key')button.setPointerCapture(e.pointerId)
  })
  const overHeir=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('.po-heir')
  d.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId||drag.action!=='key')return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.ghost&&Math.hypot(dx,dy)<9)return
    if(!drag.ghost){
      drag.ghost=document.createElement('span')
      drag.ghost.className='po-ghost'
      drag.ghost.innerHTML=icon('key')
      d.append(drag.ghost)
    }
    drag.ghost.style.transform='translate('+(e.clientX-24)+'px,'+(e.clientY-48)+'px)'
    $('.po-heir')?.classList.toggle('po-ready',!!overHeir(e))
  })
  for(const type of ['pointerup','pointercancel','lostpointercapture'])d.addEventListener(type,e=>{
    if(drag?.id!==e.pointerId)return
    const {ghost,x,y,action,button}=drag
    drag=null
    ghost?.remove()
    $('.po-heir')?.classList.remove('po-ready')
    if(type!=='pointerup')return
    handled=true
    if(!button.isConnected||button.disabled)return
    if(ghost?overHeir(e):button.contains(e.target)&&Math.hypot(x-e.clientX,y-e.clientY)<12)act(action)
  })
  d.addEventListener('click',e=>{
    const b=e.target.closest('[data-pass]:enabled')
    if(b)act(b.dataset.pass)
  })
  d.addEventListener('cancel',e=>{e.preventDefault();if(view==='review')act('back');else leave()})
  window.addEventListener('storage',()=>{if(d.open)fresh()})
  function resume(){
    const rehearsal=readPass(read(practiceKey))
    if(!rehearsal)return ''
    if(rehearsal.birthday||rehearsal.kept)return 'Henri’s birthday'
    return rehearsal.phase==='result'?'Try another winter':'Continue the handover'
  }
  return {open,leave,link,resume,get active(){return d.open}}
}
