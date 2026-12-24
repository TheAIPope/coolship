import {signer,reserveKey,reserveDawnKey,readReserveDawn} from './reserve.js'
import {feastKey,feastDawnKey,fromGrove,newFeast,playFeast,readFeast,sealFeast,pickFeast,
  readFeastDawn,feastGlasses,score,active,matches,pours,waiting,drinks,friends,invitation,lastGuest,recipes as mixes} from './feast.js'
import {groveKey,groveDawnKey,readGrove,readGroveDawn} from './grove.js'
import {orchardOrigin} from './grove-room.js'
import {feastStage} from './feast-stage.js'
import './feast-room.css'

const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
function stock(){
  const grove=readGrove(read(groveKey)),s=readGroveDawn(read(groveDawnKey))
  if(grove?.mode==='finish')return fromGrove(grove)
  if(s||grove)return fromGrove(s?.run||grove)
  return {...orchardOrigin(),tree:'Chapel'}
}
const seats=[0,1,2]
const nGlass=n=>n+' favourite'+(n===1?'':'s')
const label=o=>o.name+' № '+o.number
const chalk=o=>o.mark?'<svg aria-hidden="true" class="fe-chalk" viewBox="0 0 1 1"><polyline points="'+o.mark.join(' ')+'"/></svg>':''
const small=t=>'<small>'+t+'</small>'
const b=(id,t,cl='',attrs='')=>'<button type="button" class="'+cl+'" data-feast="'+id+'" '+attrs+'>'+t+'</button>'
const gold=(id,t)=>b(id,t,'fe-gold')
const row=(...items)=>'<div class="fe-row">'+items.join('')+'</div>'
const face=p=>p==='Léa'||friends.includes(p)?'<i aria-hidden="true" class="fe-face fe-person'+p+'"></i>':''
const talk=(title,p,who)=>'<div class="fe-talk">'+face(who)+'<div><h2>'+title+'</h2><p>'+p+'</p></div></div>'
const undo=()=>b('undo','Undo')
const again=()=>b('again','Same guests')
const dot=i=>'<i class="fe-dot fe-'+(i===1?'red':'amber')+'" aria-hidden="true"></i>'
function yard(g){
  return talk('The long table','“It’s our last kriek from '+g.origin.tree+'. Save me a taste? I’ll be along after the picking.”','Léa')+
    small('Four favourite glasses in two years keep the café nights going.')+row(gold('take','Pick up the case'))
}
function carry(real){
  return talk('Rosa’s café',real?'Walk through the open door. Drag to turn, or tap the doorway to go inside.':'Take the case through the door to the long table.')+
    row(undo(),gold('walk','Walk to the table'))
}
function request(g,i){
  const f=g.fills[i],hit=matches(g).includes(i),late=waiting(g,i)
  const state=late?'On her way':f.length===2?hit?'Favourite':'Missed':mixes[g.wants[i]]
  const pips=[0,1].map(j=>j<f.length?dot(f[j]):'<i class="fe-dot" aria-hidden="true"></i>').join('')
  return b('pour'+i,g.guests[i]+(hit?' ✓':'')+small(state)+'<span class="fe-pips">'+pips+'</span>',
    'fe-guest '+(hit?'fe-met':late?'fe-await':f.length===2?'fe-miss':''),
    (!active(g,i)?'disabled ':'')+'aria-label="'+g.guests[i]+' · '+state+' · '+f.length+' of 2 poured"')
}
function cue(g){
  const n=pours(g),hits=matches(g),i=g.choice,u=g.origin
  if(!n&&g.year===2015)return talk('Who gets the first glass?','Tap a bottle, then a guest. Two pours per glass. Your first match brings a friend.')
  if(!n)return talk(g.first.host<0?'Claire joins the table':g.first.friend+' takes a seat',
    g.first.host<0?'One more chance to win them over.':g.first.invite?g.guests[2]+' is back for a second chance. '+g.first.friend+' brought '+drinks[g.first.gift].toLowerCase()+'.':
      g.guests[0]+' remembers № '+u.number+'. '+g.first.friend+' brought extra '+drinks[g.first.gift].toLowerCase()+'.',g.first.friend)
  if(n===2&&g.year===2015)return talk('Léa’s here',hits.length?g.guests[hits[0]]+' will bring '+friends[hits[0]]+'. “Did you save some '+u.tree+' for me?”':
    '“I’d know '+u.tree+' anywhere.” Check her glass before you pour again.','Léa')
  if(hits.length===2&&n<6){
    const j=seats.find(j=>!hits.includes(j))
    const red=g.wants[j]-g.fills[j].filter(Boolean).length,gold=2-g.fills[j].length-red
    const can=red>=0&&gold>=0&&red<=g.remaining[1]&&gold<=g.remaining[0]
    if(g.year===2015&&!can)return talk('Two favourites','Toast now, or finish '+g.guests[j]+'’s glass to offer a second chance next year.')
    return talk('Two favourites',can?'Toast now, or try for a third favourite.':'You’re short for '+g.guests[j]+'’s order. Toast now or share the rest.')
  }
  if(i!=null&&g.fills[i].length===2){
    if(!hits.includes(i))return talk(g.guests[i]+' wanted '+mixes[g.wants[i]].toLowerCase(),'Keep serving, or undo the pour to try again.')
    if(g.year===2015)return talk(g.guests[i]+' will bring '+friends[i],friends[i]+' still talks about the 1997 tour. One more favourite before closing?',friends[i])
    return talk('“That’s the one.”',g.guests[i]+' lifts a glass to '+u.tree+'. '+nGlass(score(g))+' over two evenings.',g.guests[i])
  }
  const need=g.wants[i]-g.fills[i][0]
  if(need<0||need>1)return talk('A different glass',g.guests[i]+' wanted '+mixes[g.wants[i]].toLowerCase()+'. Undo to change that first pour.')
  const last=g.remaining[need]===0
  return talk(g.guests[i]+' · one more pour',last?'No '+drinks[need].toLowerCase()+' left. Share what remains or undo a pour.':
    g.bottle===need?'Tap '+g.guests[i]+' again to finish the glass.':'Choose '+drinks[need]+' and tap '+g.guests[i]+' again.')
}
function serve(g){
  const bottle=i=>b('bottle'+i,dot(i)+drinks[i]+' · '+g.remaining[i],(g.bottle===i?'fe-current ':'')+'fe-bottle',
    'aria-pressed="'+(g.bottle===i)+'"'+(g.remaining[i]?'':' disabled'))
  return cue(g)+row(...seats.map(i=>request(g,i)))+row(bottle(0),bottle(1))+
    row(undo(),b('notes','Guest book'),matches(g).length>=2?gold('toast','Toast'):'')
}
function ledger(g){
  return '<div class="fe-ledger">'+g.guests.map((p,i)=>'<span>'+p+small(matches(g).includes(i)?'✓ Loved it':g.fills[i].length<2?'Short pour':'Missed')+'</span>').join('')+'</div>'
}
function night(g){
  const hits=matches(g),h=hits[0],first=g.guests[h],who=friends[h]
  const msg=first?first+' got the first favourite. '+who+' brings '+drinks[invitation(g,h).gift].toLowerCase()+' next year.':'Nobody found their favourite. Try the same guests again.'
  const j=lastGuest(g)
  const swap=j<0?'':row(b('invite','Invite '+g.guests[j]+' instead of '+g.guests[hits[1]]+small('A second chance · '+mixes[g.wants[j]])))
  return talk(first?first+' invites '+who:'A quiet toast',msg,who)+ledger(g)+
    small('Four favourites over two evenings keep the table going.')+swap+
    row(undo(),again(),gold('next','Next year'))
}
function finish(g,tag){
  const n=score(g),hits=matches(g)
  const redeemed=g.first.invite&&hits.includes(2)
  const name=signer(g)
  const quote=redeemed?'“You remembered this time. I’ll bring the family.”':'“Next summer I’ll bring the whole family.”'
  const ask=tag?.choice===null?small(Date.now()>=tag.due?'Your café tasting is ready.':'The café keeps your tasting until you return after 5 am.'):
    row(gold('keep','Save a tasting for 5 am'+small('Bring an extra pour to your next game')))
  return talk(n===6?'Every glass remembered':n===5?'A toast to '+g.origin.tree:g.won?'A new tradition':'One more round?',
    g.won?quote+' '+name+' signs the guest book beside № '+g.origin.number+'.':
    'The cafés need four favourites. Try finishing a different guest’s glass first.',g.won?name:g.first.friend)+ledger(g)+ask+
    row(undo(),again(),b('new','New orders'))
}
function notes(g){
  const o=g.origin
  const lines=g.year===2015?seats.map(i=>{
    const v=invitation(g,i)
    return '<div>'+g.guests[i]+' invites '+v.friend+small('Brings '+drinks[v.gift]+' · Wants '+mixes[v.wish].toLowerCase())+'</div>'
  }):g.guests.map((p,i)=>'<div>'+p+small(mixes[g.wants[i]])+'</div>')
  return talk(label(o),'A later brew with '+o.tree+' cherries. The family still remembers '+o.note.toLowerCase()+'.')+
    small(g.year===2015?'First favourite brings a friend. Next year’s stock before gifts · '+invitation(g,-1).stock[0]+' gold, '+invitation(g,-1).stock[1]+' red.':'The first evening earned '+nGlass(g.first.hits.length)+'.')+
    '<div class="fe-book">'+lines.join('')+'</div>'+small('Aim for four favourites over both evenings.')+row(gold('back','Back to the table'))
}
function dawn(s){
  const {answer,guest,wanted,fills}=feastGlasses(s)
  if(s.choice!==null)return talk(answer===s.choice?'You remembered!':'It was glass '+(answer+1),
    guest+' likes '+mixes[wanted].toLowerCase()+'. Léa saved an extra measure of '+s.run.origin.tree+' kriek for a replay. Who will you invite?', 'Léa')+
    row(b('back','Back'),gold('visit','Bring the extra pour'))
  return talk('Which glass for '+guest+'?',guest+' likes № '+s.run.origin.number+' with '+['no cherries','equal parts kriek and lambic','pure kriek'][wanted]+'. Tap that glass.')+
    row(...fills.map((f,i)=>b('glass'+i,'Glass '+(i+1)+small(['Golden','Rose','Deep red'][f[0]+f[1]]))))+row(b('back','Taste later'))
}

export function feastRoom({stopWalk,moving,play,svg,sound,toggleSound}){
  const d=document.createElement('dialog')
  d.id='feast';d.setAttribute('aria-label','The Long Table')
  document.body.append(d)
  const $=q=>d.querySelector(q)
  const round=(id,pic,t)=>b(id,svg(pic),'fe-round','aria-label="'+t+'"')
  const reduce=matchMedia('(prefers-reduced-motion:reduce)')
  let g,stage,raw,source,snapshot,tag,overlay,proposal,back,timer,press,unsaved,error
  const blind=()=>overlay==='dawn'&&tag
  function current(){
    if(!d.open||overlay==='stale')return false
    if(read(feastKey)===raw)return true
    overlay='stale';paint()
    return false
  }
  function sync(){
    source=stock()
    const data=read(feastDawnKey)
    if(snapshot!==data&&(overlay==='dawn'||proposal?.visit)){
      proposal=null;overlay=''
    }
    snapshot=data;tag=readFeastDawn(data)
    if(overlay==='dawn'&&(!tag||tag.choice===null&&Date.now()<tag.due))overlay=''
  }
  function save(){
    if(!current())return
    const str=JSON.stringify(g)
    try{
      if(raw!==str)localStorage.setItem(feastKey,str)
      raw=str;unsaved=false
    }catch{unsaved=true}
    paint()
  }
  function refresh(){
    if(!current())return
    sync();paint()
  }
  function load(){
    proposal=null;overlay='';error=false
    sync()
    raw=read(feastKey)
    g=readFeast(raw)||newFeast(source)
    save()
  }
  function record(s){
    if(snapshot!==read(feastDawnKey))return refresh()
    try{
      const str=JSON.stringify(s)
      localStorage.setItem(feastDawnKey,str)
      snapshot=str;tag=s;error=false;play('clink')
    }catch{error=true}
    paint()
  }
  function draw(){
    if(!stage||!d.open)return
    const sample=blind(),h=sample?sample.run:g
    const paused=!!overlay&&!sample
    $('.fe-view').inert=paused
    const props={...h.origin,year:h.year,remaining:h.remaining,mode:h.mode,guests:h.guests,
      fills:h.fills,bottle:h.bottle,choice:h.choice,active:seats.map(i=>active(h,i)),paused}
    if(sample)Object.assign(props,{mode:'dawn',guests:['1','2','3'],choice:tag.choice,
      fills:feastGlasses(tag).fills,active:seats.map(()=>tag.choice===null)})
    stage.draw(props)
  }
  function header(mode){
    const h=blind()?tag.run:g
    const line=unsaved?'Unsaved · this tab':error?'Tasting not saved':(blind()?'Dawn':h.year+' · '+(score(h)>=4?nGlass(score(h))+' ✓':score(h)+' of 4 favourites'))
    $('header').innerHTML='<div>'+small(line)+'<h1>'+chalk(h.origin)+label(h.origin)+'</h1></div>'+
      round('audio',sound()?'sound':'mute','Toggle sound')+round('exit','close','Back to Léa’s orchard')
    const fresh=JSON.stringify(g.origin)!==JSON.stringify(source)
    const held=!tag?'':tag.choice!==null?b('taste','Morning glass'):Date.now()>=tag.due?
      gold('taste','Taste now'):'<span>Saved · 5 am</span>'
    const sample=readReserveDawn(read(reserveDawnKey))
    const due=sample?.choice===null&&Date.now()>=sample.due
    const cellar=due?gold('reserve','Reserve tasting'):['yard','finish'].includes(g.mode)||read(reserveKey)?b('reserve','Family Reserve'):''
    $('.fe-tags').innerHTML=overlay?'':held+(fresh?b('fresh','New harvest'):'')+cellar
  }
  function paint(){
    clearTimeout(timer)
    const now=Date.now(),reserve=readReserveDawn(read(reserveDawnKey))
    const next=Math.min(...[tag,reserve].filter(s=>s?.choice===null&&s.due>now).map(s=>s.due))
    if(Number.isFinite(next))timer=setTimeout(refresh,next-now+30)
    const mode=d.dataset.mode=overlay||g.mode
    const focus=document.activeElement?.dataset.feast
    header(mode)
    const screens={yard:()=>yard(g),carry:()=>carry(stage.real),serve:()=>serve(g),night:()=>night(g),
      finish:()=>finish(g,tag),notes:()=>notes(g),dawn:()=>dawn(tag),
      confirm:()=>talk(proposal.visit?'Return to 2015?':'Use '+label(proposal.g.origin)+'?',
        (proposal.visit?'You’ll get one extra pour of kriek. ':'The '+proposal.g.origin.tree+' cherries are ready. ')+
        'This replaces the current dinner. Your tasting stays safe.')+
        row(b('cancel','Cancel'),gold('switch',proposal.visit?'Replay dinner':'Start over')),
      stale:()=>talk('The table changed','Another tab served the guests. Catch up to the latest pour.')+row(gold('reload','Catch up'))}
    const panel=$('.fe-panel')
    panel.innerHTML=screens[mode]()
    draw()
    if(focus)panel.querySelector('[data-feast="'+focus+'"]:enabled')?.focus({preventScroll:true})
    d.scrollTop=0
  }
  function action(a){
    if(!d.open)return
    if(a==='exit')return leave()
    if(a==='reserve'){location.hash='#family-reserve';return}
    if(a==='reload')return load()
    if(!current())return
    if(a==='audio'){toggleSound();return paint()}
    if(a==='back'||a==='cancel'){
      overlay=overlay==='confirm'&&proposal?.visit&&tag?.choice!=null?'dawn':''
      proposal=null;return paint()
    }
    if(a==='fresh'||a==='visit'&&blind()&&tag.choice!==null){
      const visit=a==='visit'
      const h=visit?['take','arrive'].reduce(playFeast,newFeast(tag.run.origin,tag.run.seed,true)):newFeast(source)
      proposal={visit,g:h};overlay='confirm';return paint()
    }
    if(a==='switch'&&overlay==='confirm'){
      if(proposal.visit&&read(feastDawnKey)!==snapshot)return refresh()
      g=proposal.g;proposal=null;overlay='';return save()
    }
    if(a==='taste'&&tag&&(tag.choice!==null||Date.now()>=tag.due)){
      overlay='dawn';return paint()
    }
    if(blind()&&a.startsWith('glass')){
      const next=pickFeast(tag,+a.at(-1),Date.now())
      if(next!==tag)record(next)
      return
    }
    if(overlay)return
    if(a==='keep'&&g.mode==='finish'&&(!tag||tag.choice!==null))return record(sealFeast(g,Date.now()))
    if(a==='notes'){overlay='notes';return paint()}
    if(a==='walk'&&g.mode==='carry')return stage.walk()
    const h=playFeast(g,a)
    if(g===h)return
    play(h.mode==='finish'&&h.won?'release':a.startsWith('pour')?'pour':
      a==='take'?'bar-slide':a==='arrive'||a==='next'?'inn-bell':'clink')
    g=h;save()
  }
  d.addEventListener('pointerdown',e=>{if(e.isPrimary)press=e.target.closest('[data-feast]')})
  d.addEventListener('pointercancel',()=>{press=null})
  d.addEventListener('click',e=>{
    const t=e.target.closest('[data-feast]')
    if(!t||t.disabled||e.detail&&press!==t)return
    press=null;action(t.dataset.feast)
  })
  d.addEventListener('cancel',e=>{e.preventDefault();if(overlay)action(overlay==='stale'?'reload':'cancel');else leave()})
  function open(done){
    if(d.open)return
    stopWalk();back=done
    d.innerHTML='<div class="fe-layout"><header></header><div class="fe-view"><canvas aria-label="Walk to the café and pour for three neighbours"></canvas></div><div class="fe-tags"></div><div class="fe-panel" aria-live="polite"></div></div>'
    document.body.classList.add('tending-night')
    d.showModal()
    stage=feastStage($('.fe-view canvas'),{moving:()=>moving()&&!reduce.matches,onTake:()=>action('take'),
      onArrive:()=>action('arrive'),onBottle:i=>action('bottle'+i),onPour:i=>action((blind()?'glass':'pour')+i)})
    d.dataset.render=stage.real?'three':'still'
    load()
  }
  function leave(notify=true){
    if(!d.open)return
    clearTimeout(timer)
    d.close();stage?.dispose();stage=press=null;d.replaceChildren()
    document.body.classList.remove('tending-night')
    if(notify)back()
  }
  window.addEventListener('pageshow',refresh)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
  window.addEventListener('storage',e=>{
    if(!e.key||[feastKey,feastDawnKey,groveKey,groveDawnKey,reserveKey,reserveDawnKey,'coolship-twins-1','coolship-twin-dawn-1'].includes(e.key))refresh()
  })
  return {open,leave,get active(){return d.open}}
}
