import {oceanDawnKey,readOceanDawn} from './ocean.js'
import {reserveKey,reserveDawnKey,readReserve,newReserve,fromTable,playReserve,readReserveDawn,sealReserve,
  reserveGlasses,pickReserve,values,stock,notes,goals,ids,remaining,result,rescue,numbers,options,trade,shortage,inherited} from './reserve.js'
import {feastKey,feastDawnKey,readFeast,readFeastDawn,friends,newFeast,fromGrove} from './feast.js'
import {reserveStage} from './reserve-stage.js'
import {reserveBench} from './reserve-bench.js'
import {orchardOrigin} from './grove-room.js'
import {readGrove,readGroveDawn,groveKey,groveDawnKey} from './grove.js'
import './reserve-room.css'

const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
export function reserveInvitation(){
  const g=readFeast(read(feastKey)),s=readFeastDawn(read(feastDawnKey))
  if(g||s)return fromTable(g?.won?g:s?.run||g)
  const orchard=readGrove(read(groveKey)),kept=readGroveDawn(read(groveDawnKey))
  const fruit=orchard?.mode==='finish'?orchard:kept?.run||orchard
  return fromTable(newFeast(fruit?fromGrove(fruit):{...orchardOrigin(),tree:'Chapel'}))
}
const small=t=>'<small>'+t+'</small>'
const b=(id,t,cls='',attrs='')=>'<button type="button" data-reserve="'+id+'" class="'+cls+'" '+attrs+'>'+t+'</button>'
const gold=(id,t)=>b(id,t,'fe-gold')
const row=(...items)=>'<div class="fe-row">'+items.join('')+'</div>'
const copy=(h,p)=>'<div><h2>'+h+'</h2>'+(p?'<p>'+p+'</p>':'')+'</div>'
const face=(g,h,p)=>'<div class="fe-talk">'+(g.origin.who==='Léa'||friends.includes(g.origin.who)?
  '<i class="fe-face fe-person'+g.origin.who+'" aria-hidden="true"></i>':'')+copy(h,p)+'</div>'
const undo=()=>b('undo','Undo')
const id=(g,i)=>'№ '+numbers(g)[i]
const flavour=(g,i,a)=>notes[values(g,a)[i]]
const names=['Honey','Soft','Mellow','Even','Lively','Zesty','Tart']
const mark=m=>m?'<svg class="fe-chalk" viewBox="0 0 1 1" aria-hidden="true"><polyline points="'+m.join(' ')+'"/></svg>':''
const labels=g=>[g.origin.who,'Café']
const other=g=>ids.find(i=>!g.picks.includes(i))
const promises=g=>goals(g).map((n,i)=>labels(g)[i]+' · '+names[n]).join(' &nbsp; / &nbsp; ')
function keeper(g){
  const o=g.origin
  const invite=o.signed?'“I said I’d bring the family. A beer for our anniversary in three winters?”':
    '“In three winters we’ll celebrate our anniversary. Will you save us a barrel?”'
  const repeat=g.card?.seed===g.seed?'“Try that recipe again. What would you change?”':
    '“This time I’d like something '+names[goals(g)[0]].toLowerCase()+'. Will Margot’s recipe still work?”'
  const tip=g.bonus?'Your neighbours owe you one extra pour.':g.seed===11?
    'Serve both today. The extra pour at dawn can make both perfect.':'Claire’s pick can be sold or shared. Tap a barrel.'
  return face(g,o.who+'’s invitation',g.card?repeat:invite)+small(tip)+
    row(...ids.map(i=>b('look'+i,mark(g.signs[i])+id(g,i)+small(i===0?g.origin.name:i===1?'Old loft':'Mill oak'))))
}
function heir(g){
  return copy('Margot wants a turn','“Maman, the café likes it '+names[goals(g)[1]].toLowerCase()+'. Let me keep one whole barrel for us.”')+
    small('Claire marked '+id(g,g.picks[0])+'. Choose for her daughter.')+
    row(undo(),...ids.filter(i=>!g.picks.includes(i)).map(i=>b('look'+i,id(g,i)+small(flavour(g,i,1)))))
}
function chalk(g){
  const i=g.selected,who=g.picks.length?'Margot':'Claire',v=values(g,2)[i],w=values(g,3)[i]
  const clue=who==='Claire'?(i===0?'Last brew, '+g.origin.note.toLowerCase()+'. ':'')+
    '“I expect '+notes[w].toLowerCase()+' in three winters.”':
    '“I pick up '+notes[v].toLowerCase()+'. '+(v===w?'It may hold.':w>v?'It could turn sharper.':'It might soften.')+'”'
  return copy(who+' · '+id(g,i),clue)+small(promises(g))+
    '<div class="rs-sign"><canvas width="240" height="240" aria-label="Draw a chalk mark in one stroke"></canvas><div>'+
    small('Draw your mark or use the stamp.')+
    gold('stamp',mark(g.signs[i])+(g.signs[i]?'Use this mark':'Stamp my mark'))+b('undo','Choose another')+'</div></div>'
}
function offer(g){
  const i=g.picks[0],j=other(g)
  return copy('Winter rent is due','Sell '+id(g,i)+' to buy back '+id(g,j)+' or share rent and beer with the café.')+
    small('Two tables, 3 pours each. Margot has 3 of '+id(g,g.picks[1])+'.')+
    row(gold('share'+i,'Share the rent'+small('Keep 2 of '+id(g,i)+' and '+(g.bonus?2:1)+' of '+id(g,j))),
      b('sell'+i,'Sell '+id(g,i)+small('Get 3 of '+id(g,j)+(g.bonus?' + 1 back':''))))+
    row(undo(),b('book','Claire’s notes'))
}
function hand(g){
  const i=g.picks[0],j=other(g)
  const story=g.sold<0?'The café next door paid our rent for a share of '+id(g,i)+'. They want their own blend too.':
    'The sale paid our rent and brought '+id(g,j)+' back. '+(g.bonus?'The buyer returned one pour of '+id(g,i)+'.':'The café still needs a blend.')
  return copy('Claire hands you the keys',story)+small('You’re Margot now. Two blends to make, one for each table.')+
    row(undo(),gold('keys','Take the keys'))
}
function decide(g){
  const cold=options(g).filter(a=>a!=='wait').map(a=>Number(a.at(-1)))
  return copy('One cold corner','Chill one cask to keep its flavour. Tap a barrel to see how it might change.')+
    small(promises(g))+
    row(...cold.map(i=>b('cool'+i,'Chill '+id(g,i)+small('Keep '+flavour(g,i,2).toLowerCase()))),
      gold('wait','Let all age'+small('One winter')))+
    row(undo(),b('book','Taste the casks'))
}
function book(g){
  return copy('Claire’s cellar book',promises(g))+
    '<div class="fe-book">'+ids.map(i=>'<div>'+mark(g.marks[i])+id(g,i)+small(i===g.sold&&!g.bonus?'Sold':
      (g.age<2?'Year 1 · '+flavour(g,i,1):(stock(g)[i]===1?'1 pour':stock(g)[i]+' pours')+' · '+flavour(g,i,2))+' · '+(g.age===3?'Now ':'Expect ')+flavour(g,i,3).toLowerCase())+'</div>').join('')+'</div>'+
    small(g.card?'Last recipe · '+g.card.fills.map(f=>f.map(i=>numbers(g)[i]).join(' + ')).join(' / '):
      'Honey is round. Apricot sits in the middle. Lemon gives the brightest finish.')+row(gold('back','Back'))
}
const cupState=(g,j)=>{
  const {met,totals,delta}=result(g),full=g.fills[j].length===3,t=goals(g)[j]
  const dots=Array.from({length:7},(_,k)=>'<i class="'+(Math.abs(t-k)<=j?'rs-zone ':'')+(k===totals[j]&&g.fills[j].length?'rs-now':'')+'"></i>').join('')
  const state=full?met[j]?'✓ Matched':delta[j]>0?'Too bright':'Too soft':
    g.fills[j].length+'/3 pours · Aim '+(j?Math.max(0,t-1)+'–'+(t+1):t)
  return b('cup'+j,labels(g)[j]+' · '+names[t]+'<span class="rs-track" aria-hidden="true">'+dots+'</span>'+small(state),
    full?(met[j]?'fe-met':'fe-miss'):j===g.cup?'fe-current':'',full?'disabled':'aria-pressed="'+(g.cup===j)+'"')
}
function bench(g){
  const n=remaining(g),full=g.fills.every(f=>f.length===3),r=result(g),v=values(g),c=g.cup
  const line=full?r.perfect?'Both glasses are spot on.':r.won?'Both tables are happy.':'Swap a pour or serve to see which winter to revisit.':
    !g.fills.flat().length?'Tap a bottle. Hit gold in 3 pours per glass.':
    labels(g)[c]+' · '+r.totals[c]+' brightness so far. '+(3-g.fills[c].length===1?'One pour left.':'Aim for the gold.')
  const old=g.card&&!g.fills.flat().length,short=old?shortage(g):-1
  const tried=g.history.at(-1)==='repeat'
  const tip=old?(short<0?'Try Margot’s last recipe or tap a bottle.':'Short on '+id(g,short)+' for the old recipe. Try a new blend.'):
    tried&&!r.won?'Same measures, different taste. Try swapping one pour.':line
  const extra=full?b('trade','Swap pours'):old&&short<0?gold('repeat','Try recipe'):b('reset','Empty both')
  return copy('Margot’s bench',tip)+row(cupState(g,0),cupState(g,1))+
    row(...ids.map(i=>b('pour'+i,id(g,i)+' × '+n[i]+small(!n[i]&&g.sold===i&&!g.bonus?'Sold':notes[v[i]]+' +'+v[i]),
      'rs-bottle',!n[i]||full?'disabled':'')))+
    row(undo(),extra,full?gold('serve','Serve'):b('book','Notes'))
}
function exchange(g,first){
  const second=first!==null
  const c=Number(second),p=labels(g)
  const line=second?'Trade '+id(g,g.fills[0][first])+' for a pour from the café glass.':'Pick one pour from '+p[0]+'’s glass to trade.'
  return copy('Swap pours',line)+row(...g.fills[c].map((i,j)=>{
    const next=second?trade(g,first,j):g
    const {totals,met}=result(next)
    const tip=second?(next===g?'Same pour':totals.map((n,k)=>n+(met[k]?' ✓':'')).join(' / ')):flavour(g,i,3)
    return b('trade'+j,id(g,i)+small(tip),'',second&&next===g?'disabled':'')
  }))+small('Aim for '+goals(g)[0]+' / '+(goals(g)[1]-1)+'–'+(goals(g)[1]+1)+' brightness.')+
    row(b('back','Back'),b('reset','Empty both'))
}
function finish(g,tag){
  const r=result(g),h=g.won?null:rescue(g)
  const hint={bench:'Try a different mix with these same barrels.',decide:'Changing which cask stays cold can save both orders.',
    offer:'Go back to the rent decision. The other deal still works.',heir:'Margot can choose a different cask.',keeper:'Try marking a different cask for Claire.'}
  const ask=tag?.choice===null?small(Date.now()>=tag.due?'A tasting is ready.':'Your samples will wait from 5 am onwards.'):
    row(gold('keep','Save a tasting for 5 am'+small('Unlock one more pour for this vintage')))
  const story=g.history.includes('repeat')&&g.history.some(a=>a?.startsWith?.('mix'))?
    '“That last little change made it ours. Make this the family recipe.”':
    g.fills[0].includes(0)?'“I’d know '+id(g,0)+' anywhere. Here’s to Margot!”':'“A new taste for our family. Keep that recipe, Margot.”'
  const rewind={bench:'Remix',decide:'Revisit winter 2',offer:'Revisit rent',heir:'Revisit Margot',keeper:'Try again'}
  return face(g,g.won?r.perfect?'Two perfect blends':'Both tables raise a glass':'A promise to mend',g.won?story:hint[h.mode])+
    small(labels(g).map((label,i)=>label+' · '+(r.met[i]?'✓ Matched':r.delta[i]>0?'Too bright':'Too soft')).join(' &nbsp; / &nbsp; '))+
    (h?row(gold('rewind',rewind[h.mode])):small('Margot can bring this recipe to the next order.'))+ask+row(undo(),b('again','Same year'),b('new','New orders'))
}
function dawn(s){
  const {answer,source,totals,slot,fills}=reserveGlasses(s),g=s.run
  const was=notes[fills[answer][slot]].toLowerCase(),now=notes[fills[1-answer][slot]].toLowerCase()
  if(s.choice!==null)return copy(s.choice===answer?'You know your blend!':'It was '+['A','B'][answer],
    'One pour from '+id(g,source)+' changed from '+was+' to '+now+'. Your neighbour saved an extra measure for a replay.')+
    row(b('back','Back'),gold('visit','Use the extra pour'))
  return copy('Which glass was yours?','“I swapped '+was+' from '+id(g,source)+' for '+now+'. Yours was the '+(totals[answer]>totals[1-answer]?'brighter':'softer')+' one.”')+
    row(...totals.map((n,i)=>b('glass'+i,'Glass '+['A','B'][i]+small(names[n]+' · '+n+' brightness'))))+row(b('back','Taste later'))
}

export function reserveRoom({stopWalk,moving,play,svg,sound,toggleSound}){
  const d=document.createElement('dialog')
  d.id='reserve';d.setAttribute('aria-label','The Family Reserve')
  document.body.append(d)
  const $=q=>d.querySelector(q)
  const round=(a,pic,label)=>b(a,svg(pic),'fe-round','aria-label="'+label+'"')
  const reduced=matchMedia('(prefers-reduced-motion:reduce)')
  const motion=()=>moving()&&!reduced.matches
  let g,stage,table,source,tag,raw,snapshot,overlay,proposal,back,timer,press,stroke,unsaved,error,first
  const blind=()=>overlay==='dawn'&&tag
  function current(){
    if(!d.open||overlay==='stale')return false
    if(raw===read(reserveKey))return true
    overlay='stale';paint()
    return false
  }
  function sync(){
    source=reserveInvitation()
    const data=read(reserveDawnKey)
    if((snapshot!==data&&(blind()||proposal?.visit))||
        (proposal&&!proposal.visit&&JSON.stringify(proposal.g.origin)!==JSON.stringify(source))){
      proposal=null;overlay=''
    }
    snapshot=data;tag=readReserveDawn(data)
    if(overlay==='dawn'&&(!tag||tag.choice===null&&Date.now()<tag.due))overlay=''
  }
  function refresh(){
    if(!current())return
    sync();paint()
  }
  function save(){
    if(!current())return
    const str=JSON.stringify(g)
    try{
      if(raw!==str)localStorage.setItem(reserveKey,str)
      raw=str;unsaved=false
    }catch{unsaved=true}
    paint()
  }
  function load(){
    proposal=null;overlay='';error=false
    sync()
    raw=read(reserveKey)
    g=readReserve(raw)||newReserve(source)
    save()
  }
  function record(s){
    if(snapshot!==read(reserveDawnKey))return refresh()
    try{
      const str=JSON.stringify(s)
      localStorage.setItem(reserveDawnKey,str)
      snapshot=str;tag=s;error=false;play('clink')
    }catch{error=true}
    paint()
  }
  function draw(){
    const s=blind(),h=s?s.run:g
    const isTable=!!s||['bench','finish'].includes(h.mode)
    const view=$('.rs-view')
    if(!stage||table!==isTable){
      stage?.dispose()
      table=isTable
      view.innerHTML='<canvas aria-label="'+(table?'Pour from the numbered bottles':'Walk the cellar and select a cask')+'"></canvas>'
      const c=$('.rs-view canvas')
      stage=table?reserveBench(c,{moving:motion,
        onPour:(i,cup)=>{if(!overlay)action(cup!=null&&cup!==g.cup?'to'+cup+i:'pour'+i)},
        onCup:i=>action((blind()?'glass':'cup')+i)}):
        reserveStage(c,{moving:motion,onSelect:i=>{
          if(overlay)return
          if(options(g).includes('look'+i))return action('look'+i)
          if(g.mode==='chalk'&&g.selected!==i){stage.focus(g.selected);return}
          if(g.mode==='decide'||g.mode==='offer')return action('book')
          play('oak-full')
        }})
      d.dataset.render=stage.real?'three':'still'
    }
    view.inert=!!overlay&&!s
    const props={numbers:numbers(h),marks:h.marks,paused:view.inert,mode:h.mode}
    if(s){
      const {values,fills}=reserveGlasses(s)
      stage.draw({...props,mode:'dawn',cup:-1,labels:['A','B'],remaining:[0,0,0],choice:s.choice,values,fills})
    }else if(table)stage.draw({...props,cup:h.mode==='finish'?-1:h.cup,labels:labels(h),fills:h.fills,remaining:remaining(h),values:values(h)})
    else stage.draw({...props,picks:h.picks,selected:h.selected,age:h.age,sold:h.sold,guest:h.guest})
  }
  function paint(){
    clearTimeout(timer)
    const now=Date.now(),parcel=readOceanDawn(read(oceanDawnKey))
    const due=parcel?.choice===null&&parcel.due<=now
    const earliest=Math.min(...[tag,parcel].filter(t=>t?.choice===null&&t.due>now).map(t=>t.due))
    if(Number.isFinite(earliest))timer=setTimeout(refresh,earliest-now+30)
    const mode=d.dataset.mode=overlay||g.mode
    const h=blind()?tag.run:g,o=h.origin
    const date=unsaved?'Unsaved · this tab':error?'Tasting not saved':blind()?'Dawn tasting':
      (2017+h.age)+' · '+(h.age>=2?'Margot':'Claire')+' · '+(h.seed+1)+'/12'
    $('header').innerHTML='<div>'+small(date)+'<h1>'+mark(o.mark)+o.name+' № '+o.number+'</h1></div>'+
      round('audio',sound()?'sound':'mute','Toggle sound')+round('exit','close','Back to the long table')
    const fresh=JSON.stringify(source)!==JSON.stringify(g.origin)
    const held=!tag?'':tag.choice!==null?b('taste','Morning glass'):Date.now()>=tag.due?
      gold('taste','Taste now'):'<span>Saved · 5 am</span>'
    const ocean=due?gold('ocean','Jules’s morning case'):mode==='keeper'||mode==='finish'||read(oceanDawnKey)?b('ocean','Across the Ocean',g.won?'fe-gold':''):''
    $('.fe-tags').innerHTML=overlay?'':held+(fresh?b('fresh','New invitation'):'')+ocean
    const screens={keeper,heir,chalk,offer,hand,decide,bench,book,
      finish:()=>finish(g,tag),dawn:()=>dawn(tag),trade:()=>exchange(g,first),
      confirm:()=>copy(proposal.visit?'Return to this vintage?':'Take '+proposal.g.origin.who+'’s order?',
        (proposal.visit?'An extra pour from your neighbours. ':'Start with '+proposal.g.origin.name+' from '+proposal.g.origin.tree+'. ')+
        'This replaces your current reserve. Your tasting stays safe.')+
        row(b('cancel','Cancel'),gold('switch',proposal.visit?'Replay':'Start over')),
      stale:()=>copy('The cellar changed','Another tab is playing. Catch up to its last decision.')+row(gold('reload','Catch up'))}
    const panel=$('.rs-panel'),focus=document.activeElement?.dataset.reserve
    stroke=null
    panel.innerHTML=screens[mode](g)
    draw()
    if(focus)panel.querySelector('[data-reserve="'+focus+'"]:enabled')?.focus({preventScroll:true})
    d.scrollTop=0
  }
  function action(a){
    if(!d.open)return
    if(a==='exit')return leave()
    if(a==='reload')return load()
    if(!current())return
    if(a==='ocean'){location.hash='#across-the-ocean';return}
    if(a==='audio'){toggleSound();return paint()}
    if(a==='back'||a==='cancel'){
      overlay=overlay==='confirm'&&proposal?.visit&&tag?.choice!=null?'dawn':''
      proposal=null;return paint()
    }
    if(a==='fresh'||a==='visit'&&blind()&&tag.choice!==null){
      const visit=a==='visit'
      const h=visit?newReserve(tag.run.origin,tag.run.seed,true,tag.run.marks,inherited(tag.run)):newReserve(source)
      proposal={visit,g:h};overlay='confirm';return paint()
    }
    if(a==='switch'&&overlay==='confirm'){
      if(proposal.visit?read(reserveDawnKey)!==snapshot:JSON.stringify(reserveInvitation())!==JSON.stringify(proposal.g.origin))return refresh()
      g=proposal.g;proposal=null;overlay='';return save()
    }
    if(a==='taste'&&tag&&(tag.choice!==null||Date.now()>=tag.due)){
      overlay='dawn';return paint()
    }
    if(blind()&&typeof a==='string'&&a.startsWith('glass')){
      const next=pickReserve(tag,+a.at(-1),Date.now())
      if(next!==tag)record(next)
      return
    }
    if(overlay==='trade'){
      if(a==='reset')overlay=''
      else if(/^trade[012]$/.test(a)){
        const n=+a.at(-1)
        if(first===null){first=n;return paint()}
        g=trade(g,first,n);overlay='';play('pour');return save()
      }
    }
    if(overlay)return
    if(a==='trade'){first=null;overlay='trade';return paint()}
    if(a==='keep'&&g.mode==='finish'&&(!tag||tag.choice!==null))return record(sealReserve(g,Date.now()))
    if(a==='book'){overlay='book';return paint()}
    const h=playReserve(g,a)
    if(g===h)return
    play(h.mode==='finish'&&h.won?'release':/^(pour|to)/.test(a)?'pour':g.mode==='chalk'?'bar-slide':a==='keys'?'inn-bell':'clink')
    g=h;save()
  }
  function open(done){
    if(d.open)return
    stopWalk();back=done
    d.innerHTML='<div class="fe-layout"><header></header><div class="fe-view rs-view"></div><div class="fe-tags"></div><div class="fe-panel rs-panel" aria-live="polite"></div></div>'
    document.body.classList.add('tending-night')
    d.showModal()
    load()
  }
  function leave(notify=true){
    if(!d.open)return
    clearTimeout(timer)
    d.close();stage?.dispose();stage=press=stroke=null;d.replaceChildren()
    document.body.classList.remove('tending-night')
    if(notify)back()
  }
  function trace(e){
    if(stroke?.id!==e.pointerId)return
    const {canvas,points}=stroke,r=canvas.getBoundingClientRect()
    const unit=x=>Math.round(Math.max(0,Math.min(1,x))*1000)/1000
    const x=unit((e.clientX-r.left)/r.width),y=unit((e.clientY-r.top)/r.height)
    const prev=points.at(-1)
    if(prev&&Math.hypot(prev[0]-x,prev[1]-y)<.03)return
    points.push([x,y])
    const c=canvas.getContext('2d')
    c.strokeStyle='#fff4ce';c.lineWidth=9;c.lineCap='round'
    if(!prev)c.clearRect(0,0,240,240)
    else{
      c.beginPath();c.moveTo(prev[0]*240,prev[1]*240);c.lineTo(x*240,y*240);c.stroke()
    }
  }
  d.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return
    press=e.target.closest('[data-reserve]')
    if(!e.target.matches('.rs-sign canvas')||overlay)return
    e.preventDefault()
    stroke={canvas:e.target,id:e.pointerId,points:[]}
    e.target.setPointerCapture(e.pointerId);trace(e)
  })
  d.addEventListener('pointermove',trace)
  d.addEventListener('pointercancel',()=>{stroke=press=null})
  d.addEventListener('pointerup',e=>{
    if(stroke?.id!==e.pointerId)return
    trace(e)
    const {points}=stroke
    stroke=null
    if(points.length>1)action(points.length>48?Array.from({length:48},(_,i)=>points[Math.round(i*(points.length-1)/47)]):points)
  })
  d.addEventListener('click',e=>{
    const b=e.target.closest('[data-reserve]')
    if(!b||b.disabled||e.detail&&press!==b)return
    press=null;action(b.dataset.reserve)
  })
  d.addEventListener('cancel',e=>{e.preventDefault();if(overlay)action(overlay==="stale"?"reload":"cancel");else leave()})
  window.addEventListener('pageshow',refresh)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
  window.addEventListener('storage',e=>{
    if(!e.key||[oceanDawnKey,reserveKey,reserveDawnKey,feastKey,feastDawnKey,groveKey,groveDawnKey,'coolship-twins-1','coolship-twin-dawn-1'].includes(e.key))refresh()
  })
  return {open,leave,get active(){return d.open}}
}
