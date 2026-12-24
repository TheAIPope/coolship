import {notes,otherNo,carries,leads,reminded,canRemind,hasSample,snag,stocks,verdict,ticket,tickets,amounts,suppers,parts,roots,rootsOf,newTimber,playTimber,
  timberKey,timberDawnKey,readTimber,readTimberDawn,pickTimber,pair,sealTimber,nextFlight,timberView} from './timber.js'
import './timber-room.css'

const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
const sm=t=>'<small>'+t+'</small>'
const b=(id,t,cls='',attrs='')=>'<button type="button" data-frost="'+id+'" class="'+cls+'" '+attrs+'>'+t+'</button>'
const gold=(id,t)=>b(id,t,'fe-gold')
const row=(...items)=>'<div class="fe-row">'+items.join('')+'</div>'
const copy=(h,p)=>'<div><h2>'+h+'</h2>'+(p?'<p>'+p+'</p>':'')+'</div>'
const key=i=>i?'b':'a'
const no=(g,i)=>'№ '+(i?otherNo(g):g.origin.number)
const offer=g=>g.spare==='guest'?'Your spare gives '+g.origin.who+' an extra jug of '+no(g,0)+'.':
 g.spare==='apprentice'?'Nell gave Jo an extra jug of '+no(g,1)+'.':''
const request=(g,n)=>{
  const f=g.origin.note.toLowerCase(),z=notes(g)[1].nose.toLowerCase()
  return ['Just the tart one, straight from the cask.','Mostly '+z+' with a little '+f+'.','Mostly '+f+' with a little '+z+'.','Only the round one, straight from the cask.'][n]
}
const target=g=>{
  const {n,alt,who}=ticket(g)
  return copy(who+'’s glass','“'+request(g,n)+(alt!==null?' Or all '+no(g,Number(!alt))+'.':'')+'”')
}
function taps(g,teach=false){
  return row(...notes(g).map(({nose,number,taste},i)=>{
    const known=g.seen.includes(i)
    const title=(teach?'Give ':g.mode==='mix'?'Pour ':known?'Tasted ':'Taste ')+'№ '+number
    return b(teach?i?'teachB':'teachA':key(i),title+sm(known?nose+' · '+taste:'Draw a sample'),
      (known&&g.mode==='draw'?'fe-current':!known&&g.seen.length||!g.seen.length&&!i?'fe-gold':'')+' tm-tap')
  }))
}
function draw(g){
  const i=g.seen[0],n=notes(g)[i]
  if(n)return copy(no(g,i)+' · '+n.name,n.nose+' up front. A '+n.taste+' finish with '+n.finish+'.')+
    sm('Same brew, same night. How did '+no(g,1-i)+' turn out?')+taps(g)
  if(g.seed)return copy(['','One taste for two tables','Jo takes the lead','Jo has switched a pour'][g.seed],
    ['','Jo will remember a single cask for both tables. Choose it after you taste.',
     'Jo will pour twice for the ferryman. He likes the round cask best.',
     'Jo wants her changed blend, then its opposite. Can you make both?'][g.seed])+
    sm(offer(g)||'Tap both casks to taste again.')+taps(g)
  return copy('Jo’s first shift','One brew. Three winters in different oak. Help Nell’s apprentice serve '+g.origin.who+'.')+
    sm('Tap each cask to taste the difference.')+taps(g)
}
function teach(g){
  const first=g.first?g.first.filter(i=>i===0).length:null
  const who=tickets(g)[0].who
  const line=g.first?who+' loved '+(first===3||first===0?'the single cask.':'the blend.'):''
  return (line?sm(line):'')+target(g)+
    '<p>'+(g.seed===1?'Jo will pour this cask last at both tables.':g.seed===2?'Teach Jo now. She’ll pour twice at table two.':'Give Jo one taste. She’ll pour that cask last.')+'</p>'+taps(g,true)+
    b('orders','See both orders'+sm(stores(g)))
}
function stores(g){
  return stocks(g).map((v,i)=>no(g,i)+' × '+v).join(' &nbsp; · &nbsp; ')+' jugs left'
}
function glass(g,i,j){
  const color=i===0?'#ffc759':'#f38143'
  return '<span class="tm-glass '+(j===2?'tm-last':'')+'" data-slot="'+j+'">'+
   '<svg viewBox="0 0 48 46" aria-hidden="true"><path d="M7 3H41L37 39Q37 43 33 43H15Q11 43 11 39Z" fill="#d6fcff0d" stroke="#e9debc" stroke-width="1.5"/>'+
   '<g style="transform:scaleY('+(i==null?0:1)+')"><path d="M10 10H38L35 38Q35 41 31 41H17Q13 41 13 38Z" fill="'+color+'"/><path d="M10 10H38" stroke="#fff1ce" stroke-width="4"/></g>'+
   '<path d="M12 6L15 34" stroke="#fff" opacity=".5" stroke-width="2"/></svg>'+sm((j===2||j===0&&leads(g)?'Jo · ':'')+(i==null?(leads(g)?'Your pour':'Pour '+(j+1)):no(g,i)))+'</span>'
}
function glasses(g){
  return '<div class="tm-flight">'+[g.pours[0],g.pours[1],g.lesson].map((i,j)=>glass(g,i,j)).join('')+'</div>'
}
function mix(g){
  const start=carries(g)&&g.pours.length===Number(leads(g))
  const msg=canRemind(g)?'Jo picked the tart one. Let her taste your saved sample.':
    reminded(g)?'She remembers! Add the last part for the ferryman.':
    leads(g)?'Jo poured two from '+no(g,g.lesson)+'. You pour the third.':
    start?'Jo remembers '+no(g,g.lesson)+'. Tap twice or hold for two.':
    g.pours.length?'One more. Jo will finish with '+no(g,g.lesson)+'.':'Tap for one part. Hold for two from one cask.'
  return target(g)+glasses(g)+sm(msg)+
   taps(g)+row(canRemind(g)?gold('remind','Use saved '+no(g,0)):start?b('redo','Redo both'):b('undo','Undo'),b('orders','Orders & stock'))
}
function check(g){
  const {short}=verdict(g)
  const a=amounts(g)[0]
  const z=notes(g)[1].nose,trap=snag(g)
  const body=trap==='stock'&&!g.first?'That leaves too little for table two. Serve anyway?':
    trap==='lesson'&&!g.first?(hasSample(g)?'The ferryman needs '+no(g,0)+'. You kept a sample.':'The ferryman needs Jo to know '+no(g,0)+'. Serve anyway?'):
    short>=0?'Short of '+no(g,short)+'. Review both tables.':
    (leads(g)?'Jo poured two. ':'Jo adds '+no(g,g.lesson)+'. ')+[ 'Pure '+z.toLowerCase()+'.',z+' leads the fruit.',g.origin.note+' leads the '+z.toLowerCase()+'.', 'Pure '+g.origin.note.toLowerCase()+'.'][a]
  return target(g)+glasses(g)+'<p>'+body+'</p>'+
    row(b('undo','Undo'),b('orders','Orders'),gold('serve','Serve'))
}
function orders(g){
  return copy('Two tables, one cellar','A trial costs nothing. Each part you serve takes one jug.')+sm(stores(g))+
    '<div class="tm-orders">'+tickets(g).map(({who,n,alt},i)=>'<div><b>'+who+(g.first&&!i?' ✓':'')+'</b>'+sm(request(g,n)+(alt!==null?' Or pure '+no(g,Number(!alt))+'.':''))+'</div>').join('')+'</div>'+
    (g.spare?sm(offer(g)):'')+b('back','Back')
}
function finish(g,tag){
  const {short,left}=verdict(g),{n,who}=ticket(g)
  const tooMuch=amounts(g)[0]>n
  const name=notes(g)[Number(!tooMuch)].nose.toLowerCase()
  const h=g.won?(g.seed===2?'Jo takes the keys':g.seed===3?'Jo’s blind flight':left[0]?'A jug to keep':'Both tables served'):short>=0?'A jug short':who+' hands it back'
  const trap=snag(g)
  const missed=canRemind(g)?'Let Jo try '+no(g,0)+' from your first supper. She can still change her pour.':trap==='lesson'?'The ferryman needs more '+g.origin.note.toLowerCase()+'. Teach Jo the other cask at the first table.':
    trap==='stock'?'The first table used too much. Revisit both and try a blend instead of a single cask.':
    short>=0?'Short of '+no(g,short)+'. Try the other cask.':
    '“Too much '+name+'. Try one part from the other cask.”'
  const body=!g.won?missed:g.seed===2?
    (reminded(g)?'“I knew that '+notes(g)[0].finish+' the instant you gave me the old sample.” ':'')+'Nell puts Jo in charge of the cellar.':
    g.seed===3?'You made both glasses from memory. Jo chalks the new recipe on the oak.':
    !g.seed&&left[0]?'Keep a sample of '+no(g,0)+' for Jo. She might need it when the ferry comes in.':
    g.seed===1?'Jo served both tables from one lesson. Next time, she’ll pour twice for the ferryman.':
    '“Both tables loved it. We used the last of tonight’s '+no(g,0)+'.”'
  const held=tag?.choice===null
  const reminder=held&&same(tag.run,g)?sm('Remember Jo’s '+no(g,g.lesson)+'. She’ll swap just her pour.'):''
  const award=g.won?sm('Suppers served '+g.seals.slice(0,3).filter(Boolean).length+'/3'+(g.seals[3]?' · Blind flight ✓':'')):''
  return copy(h,body)+reminder+award+
    row(b('again','Replay supper'),g.won?gold('nextSupper',g.seed<2?suppers[g.seed+1]:'First supper'):
      canRemind(g)?gold('remind','Use saved '+no(g,0)):trap?gold('redo','Redo both'):gold('retryGlass','Try again'))+
    (held?'':b('seal','Save two for 5 am'+sm('Jo changes one part · Taste blind')))
}
function tasting(tag,hint){
  const {run:g,choice}=tag,{glasses:cup,answer,from,to}=pair(tag)
  if(choice===null)return copy('Which glass was yours?',hint?'Jo poured '+from.nose.toLowerCase()+' into yours and '+to.nose.toLowerCase()+' into the other.':
    '“I changed my last pour. The other two are just as you left them.”')+
    row(...cup.map((t,i)=>b('choose'+i,'Glass '+(i?'B':'A')+sm(t))))+
    row(b('later','Taste later'),hint?'':b('clue','Ask Jo'))
  return copy(choice===answer?'You remembered':'Yours was glass '+(answer?'B':'A'),
    'Jo swapped № '+from.number+' for № '+to.number+'. '+cup[answer]+' became '+cup[1-answer].toLowerCase()+'.')+
    sm('Jo’s new order uses the changed glass. Can you make it?')+row(b('later','Back'),gold('blind','Play Jo’s flight'))
}

export function timberRoom({d,play,getStage,getWinter,repaint,round,sound,toggleSound,leave,drawStage}){
  const $=q=>d.querySelector(q)
  let g,tag,raw,snapshot,overlay='',error='',proposal,hint=false,raf,pull,extra,closeUp=false
  const active=()=>d.open&&d.dataset.inside==='true'
  const fresh=()=>roots(getWinter())
  const current=()=>raw===read(timberKey)
  const due=()=>tag?.choice===null&&Date.now()>=tag.due
  function update(){
    const saved=read(timberDawnKey)
    if(saved!==snapshot){
      const old=tag
      tag=readTimberDawn(saved);snapshot=saved
      if(overlay==='tasting'||overlay==='confirm'&&proposal?.blind){
        overlay=old&&tag&&same(old.run,tag.run)&&old.sealed===tag.sealed?'tasting':'stale'
        proposal=null
      }
    }
    if(!current())overlay='stale'
    if(overlay==='confirm'&&!proposal?.blind&&!same(fresh(),rootsOf(proposal.next)))overlay='stale'
    if(overlay==='tasting'&&(!tag||Date.now()<tag.due))overlay='stale'
    return tag?.choice===null?tag.due:0
  }
  function load(){
    cancel();overlay='';proposal=null;error='';hint=false;closeUp=false
    raw=read(timberKey);snapshot=read(timberDawnKey)
    tag=readTimberDawn(snapshot)
    g=readTimber(raw)||newTimber(fresh())
  }
  function write(k,value){
    if(!current()||k===timberDawnKey&&snapshot!==read(k))return repaint()
    const text=JSON.stringify(value)
    try{
      localStorage.setItem(k,text)
      if(k===timberKey)raw=text
      else{snapshot=text;tag=value}
      error=''
    }catch{error=k===timberKey?'Unsaved · this tab':'Tasting not saved'}
    repaint()
  }
  function view(){
    const run=overlay==='tasting'||overlay==='confirm'&&proposal?.blind?tag.run:g
    return timberView(run,pull?.i,pull?.level||0)
  }
  function paint(){
    cancel()
    const mode=d.dataset.mode=overlay||g.mode
    const who=overlay==='tasting'?tag.run:g
    const title=overlay==='tasting'?'Jo’s tasting · '+no(who,0):who.mode==='draw'?'Behind the barn door':suppers[who.seed]
    $('header').innerHTML='<div>'+sm(error||'Maine · 2027')+'<h1>'+title+'</h1></div>'+
      round('audio',sound()?'sound':'mute','Toggle sound')+round('exit','close','Leave the cellar')
    const held=!tag?'':tag.choice!==null?b('compare','Jo’s flight'):due()?gold('compare','Taste now'):sm('Saved · 5 am')
    $('.fe-tags').innerHTML=overlay?'':held+(!same(fresh(),rootsOf(g))?b('newOak','New winter'):'')+
      (closeUp?b('wide','Both casks'):'')+b('pubDoor','Taproom')+b('barn','To the barn')
    const panels={draw,teach,mix,check,finish:()=>finish(g,tag),orders,tasting:()=>tasting(tag,hint),
      stale:()=>copy('The cellar changed','Another tab has the latest flight.')+gold('catchup','Catch up'),
      confirm:()=>copy(proposal.blind?'Play Jo’s flight?':'Bring this winter in?',
        'Start at '+no(proposal.next,0)+'. This replaces '+(proposal.next.origin.number!==g.origin.number?'the current supper book':'the current trial')+'. Your winter and tasting stay safe.')+
        row(b('keepOak','Cancel'),gold('switchOak','Start flight'))}
    const panel=$('.fr-panel')
    panel.innerHTML=panels[mode](g)
    drawStage(view(),!overlay)
    d.scrollTop=0
  }
  function focus(id){
    closeUp=id==='a'||id==='b'
    getStage().focus(id)
  }
  function action(id){
    if(id==='exit')return leave()
    if(id==='catchup'){load();return repaint()}
    if(!current()||snapshot!==read(timberDawnKey))return repaint()
    if(id==='audio'){toggleSound();return repaint()}
    if(id==='back'||id==='later'||id==='keepOak'){
      overlay=proposal?.blind?'tasting':''
      proposal=null;return repaint()
    }
    if(overlay==='confirm'&&id==='switchOak'){
      if(!proposal.blind&&!same(fresh(),rootsOf(proposal.next)))return repaint()
      g=proposal.next;overlay='';proposal=null;focus('cellar');return write(timberKey,g)
    }
    if(overlay==='tasting'){
      if(id==='clue'){hint=true;return repaint()}
      if(/^choose[01]$/.test(id)){
        const next=pickTimber(tag,Number(id.at(-1)),Date.now())
        if(next!==tag)write(timberDawnKey,next)
      }
      if(id==='blind'&&tag.choice!==null){
        proposal={next:nextFlight(tag,g),blind:true}
        overlay='confirm';repaint()
      }
      return
    }
    if(overlay)return
    if(id==='pubDoor'){cancel();focus('taproom');return}
    if(id==='barn'||id==='door'){cancel();focus('room');return}
    if(id==='wide'||id==='cellar'){focus('cellar');return repaint()}
    if(id==='orders'){overlay='orders';return repaint()}
    if(id==='newOak'){
      const r=fresh(),shared=r.origin.number===g.origin.number&&r.origin.name===g.origin.name
      proposal={next:newTimber(r,0,shared?g.seals:undefined),blind:false};overlay='confirm';return repaint()
    }
    if(id==='seal'&&g.mode==='finish'&&(!tag||tag.choice!==null)){
      play('clink');return write(timberDawnKey,sealTimber(g,Date.now()))
    }
    if(id==='compare'&&tag&&Date.now()>=tag.due){hint=false;overlay='tasting';return repaint()}
    if((id==='a'||id==='b')&&!['draw','mix'].includes(g.mode)){focus(id);return repaint()}
    let h=playTimber(g,id)
    if(h===g)return
    if(h.mode==='mix'&&extra===id)h=playTimber(h,id)
    extra=null
    if(id==='remind')play('clink')
    if(id==='serve')play(h.won?'release':h.mode==='finish'?'close':'inn-bell')
    else if(id==='a'||id==='b')play('pour')
    else if(id==='teachA'||id==='teachB')play('clink')
    if(['again','nextSupper','retryGlass','redo'].includes(id)||closeUp&&['teach','mix'].includes(h.mode))focus('cellar')
    g=h;write(timberKey,g)
  }
  function cancel(){
    cancelAnimationFrame(raf)
    if(pull){
      pull=null
      if(active())drawStage(view(),!overlay)
    }
    extra=null
  }
  function hold(id,down,cancelled=false){
    if(!active()||overlay||!['draw','mix'].includes(g.mode)||!['a','b'].includes(id))return
    if(down){
      cancel()
      const double=g.mode==='mix'&&g.pours.length===0
      const start=performance.now()
      pull={i:id==='b'?1:0,level:0}
      const tick=()=>{
        if(!pull||!active())return
        const elapsed=performance.now()-start
        const n=pull.level=Math.min(double?2:1,elapsed/535)
        extra=n>=1.55?id:null
        const buttons=$('[data-frost="'+id+'"]')
        if(buttons){
          buttons.style.setProperty('--tm-level',100*n/(double?2:1)+'%')
          if(double)buttons.querySelector('small').textContent=extra?'Release for two':'Hold for two'
        }
        const k=g.pours.length
        if(g.mode==='mix')for(let j=k;j<2;j++){
          const part=$('[data-slot="'+j+'"] g')
          if(part){
            part.style.transform='scaleY('+Math.min(1,Math.max(0,n-j+k))+')'
            part.querySelector('path').style.fill=id==='b'?'#f38143':'#ffc759'
          }
        }
        drawStage(view(),true)
        if(n<(double?2:1))raf=requestAnimationFrame(tick)
      }
      raf=requestAnimationFrame(tick)
    }else if(pull){
      cancelAnimationFrame(raf)
      pull=null
      if(cancelled){extra=null;repaint()}
    }
  }
  return {load,paint,action,hold,update,cancel,view,get game(){return g},get tag(){return tag},get due(){return due()},get blocked(){return !!overlay}}
}
