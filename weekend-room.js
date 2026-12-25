import {tableKey,toastKey,readTable,readToast} from './supper.js'
import {shipment} from './supper-room.js'
import {weekendKey,newWeekend,readWeekend,request,stepWeekend,litCount,outcome,askJo,teach,covered,readKeys,keyRing,knows,trade} from './weekend.js'
import './weekend-room.css'

const raw=k=>{try{return localStorage.getItem(k)}catch{return null}}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const sm=s=>'<small>'+s+'</small>'
const row=(...items)=>'<div class="fe-row">'+items.join('')+'</div>'
const btn=(id,t,cls='',off=false)=>'<button type="button" data-frost="'+id+'" class="'+cls+'"'+(off?' disabled':'')+'>'+t+'</button>'
const gold=(id,t,off)=>btn(id,t,'fe-gold',off)
const title=(t,s)=>'<div><h2>'+t+'</h2>'+(s?'<p>'+s+'</p>':'')+'</div>'
const marks={
  moon:'M19 16a9 9 0 0 1-11-12A9.5 9.5 0 1 0 19 16Z',
  bell:'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4ZM10 20q2 3 4 0',
  star:'m12 2 3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  leaf:'M4 17Q1 6 21 3q-1 20-15 16M3 22 16 9',
  anchor:'M15 5a3 3 0 1 0-6 0 3 3 0 1 0 6 0M12 8v14m-5-11h10M2 14q1 5 10 8 9-3 10-8m-20 0 4 1m16-1-4 1'
}
const seal=m=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+marks[m]+'"/></svg>'
const find=(r)=>r.target?'b':'a'
const toast=()=>readToast(raw(toastKey))
export function weekendSource(){
  const s=toast(),t=readTable(raw(tableKey))
  if(s&&s.choice!==null)return {toast:s}
  if(t)return {table:t}
  return {run:shipment()}
}
const locationOf=g=>['find','tap','carry'].includes(g.phase)?'cellar':'taproom'
const lights=g=>'<span class="wk-lights" aria-label="'+litCount(g)+' of 6 cafés">'+Array.from({length:6},(_,j)=>
  '<i class="'+(g.lights&(1<<j)?'lit ':'')+(g.seed===j?'here':'')+'"></i>').join('')+'</span>'
function keyLesson(k){
  const r=covered(k)
  if(!k.pending)return title('Jo knows №'+r.home,'“'+r.nose+'! I can trade for the right bottle when you blend this cask.”')+
    row(btn('backToShift','Back to service'),gold('takeShift','Play as Jo'))
  return title('Which note was №'+r.home+'?',k.miss?'Jo lifts the label. '+r.oak+' had a hint of '+r.nose.toLowerCase()+'.':
    'Jo covered the names. Find the aroma you drew for '+r.who+' before winter.')+
    row(...r.notes.map((note,i)=>btn('note'+i,seal(r.marks[i])+esc(note),'wk-mark')))+btn('backToShift','Come back later')
}
function intro(r){
  const lead=r.dry?'Nell left her dry beer here.':r.cherry?'Find the base beer under the cherries.':'Win a place on the winter menu.'
  return title(r.who+' kept the label','“Remember '+esc(r.order)+'? Could I try the beer that went into it?”')+
    sm(lead+' Look for a chalk '+r.clue+'.')+gold('seek','Walk to the cellar')
}
function search(g,r){
  const i=g.miss,bad=i!==-1
  const hint=g.round?'Jo needs '+r.aroma.toLowerCase()+' for '+r.who+'’s winter blend.':'Look for a '+r.clue+' on the oak.'
  const cue=g.round?r.weather+' · A new vintage':'Find the chalk '+r.clue
  const miss=i===r.sold?'№'+r.numbers[i]+' was sold.':r.notes[i]+' in №'+r.numbers[i]+'.'
  return title(bad?miss:cue,bad?hint:g.round?hint:'Tap a barrel or choose its mark below.')+
    row(...r.marks.map((m,j)=>btn(j?'b':'a',seal(m)+(g.round?r.notes[j]:m[0].toUpperCase()+m.slice(1)),'wk-mark')))+
    (g.round?sm('Jo saved '+(g.plan==='save'?'your round reserve':'Nell’s dry beer')+' for the blend.'):'')
}
const gauge=(g,r)=>'<div class="wk-gauge"><em style="left:'+(r.goal-r.tolerance)+'%;width:'+(r.tolerance*2)+'%"></em><i style="left:'+g.level+'%"></i></div>'
function draft(g,r,manual,running){
  const excess=g.level>r.goal,verb=excess?'Tip some out':g.adjusted?'Top it up':'Open the tap'
  const tip=excess?'Share the extra with Jo. Stop in gold.':'Hold and release in gold, or tap twice.'
  return title(r.names[r.target]+' №'+r.numbers[r.target],manual?'Jo steadies the glass. Pour to the mark.':tip)+gauge(g,r)+
    (manual?row(btn('byHand','Back'),gold('measure','Pour to the mark')):row(btn('byHand','Take it slow'),gold('flow',running?'Stop':verb)))
}
function plan(r){
  const sharp=r.need==='save'
  return title('The last three bottles',r.who+' wants two. Jo can offer '+r.other+' our last bottle or Nell’s dry beer.')+
    sm('Next winter looks '+(sharp?'sharp. A round reserve would soften it.':'soft. A dry beer would lift it.'))+
    row(btn('save','Save one'+sm('Jo serves Nell’s')),btn('share','Share all'+sm('Keep Nell’s dry')))
}
function mixing(g,r){
  const {gift}=outcome(g),young=g.parts.length-gift
  const sample=g.parts.map(k=>'<i class="'+(k?'wk-old':'wk-young')+'"></i>').join('')+'<i></i>'.repeat(3-g.parts.length)
  const hint=gift===r.recipe?(g.parts.length===3?'Three measures. Let '+r.who+' taste.':'Finish with '+(3-g.parts.length)+' young.') :gift>r.recipe?'The older beer takes over.':'It needs '+(r.recipe-gift===1?'one more pour of ':'two pours of ')+r.gift+'.'
  return title('A winter blend for '+r.who,hint)+
    '<div class="wk-blend">'+sample+'</div>'+
    (g.parts.length===3?row(btn('undo','Undo'),gold('finish','Serve the blend')):
      row(btn('addYoung','Young'+sm(r.aroma+' · '+young)),btn('addGift',r.gift+sm((g.plan==='save'?'Round':'Dry')+' · '+gift),'',gift>=2)))+
    (g.parts.length!==3&&g.parts.length?btn('undo','Undo'):'')
}
function finish(g,r){
  const out=outcome(g),all=litCount(g)===6
  const head=out.perfect?(all?'Six cafés, one menu':r.place+' lights up'):out.win?'Another round':'A glass comes back'
  const line=out.perfect?r.who+' · “Put '+esc(r.order)+' on our winter menu.”':
    !out.win?out.gift>r.recipe?'Too much '+r.gift+'. Try more young beer.':'Too young. Add more '+r.gift+'.':
    r.need==='save'?'The proportions work. A little of last year’s reserve would round off that edge.':'The blend is soft. Nell’s dry beer could lift the finish.'
  return title(head,line)+sm(litCount(g)+' of 6 cafés · '+out.clean+' of 2 pours on the first try')+
    row(btn('retry','Remix'),btn('redo','Revisit Jo'),gold('again',all?'Play on':'Next café'))
}
export function weekendRoom({d,play,round,sound,toggleSound,repaint,stage,back,restore}){
  const $=q=>d.querySelector(q)
  let keys,posted,lesson=false,keyError=false
  let g,saved,active=false,manual=false,stale=false,error=false,flow=null,hold=null,pointer,glass
  function load(){
    saved=raw(weekendKey);posted=raw(keyRing);keys=readKeys(posted);lesson=keyError=false
    g=readWeekend(saved)||newWeekend(weekendSource())
    active=true;manual=stale=error=false;flow=hold=null
    d.dataset.campaign='weekend'
    d.setAttribute('aria-label','Open cellar weekend')
    $('canvas').setAttribute('aria-label','Drag to turn. Walk with the pad or tap a doorway. Tap the marked cask to draw a glass.')
    return locationOf(g)
  }
  function close(){
    if(!active)return
    active=false;flow=hold=glass=pointer=null;$('.wk-rail')?.remove()
    delete d.dataset.campaign
    $('canvas')?.setAttribute('aria-label','Look around the barn and tap the casks')
  }
  function current(){
    if(saved!==raw(weekendKey)||posted!==raw(keyRing))stale=true
    return !stale
  }
  function storeKeys(next){
    if(!current()||!next||next===keys)return
    try{
      const value=JSON.stringify(next)
      localStorage.setItem(keyRing,value)
      keys=next;posted=value;keyError=false;play('clink')
    }catch{keyError=true}
  }
  function commit(h){
    if(!current())return false
    try{
      const out=JSON.stringify(h)
      localStorage.setItem(weekendKey,out);saved=out;error=false
    }catch{error=true}
    g=h
    return true
  }
  function panel(inside,r){
    if(stale)return title('The order changed','Another tab is serving this family.')+gold('catchUp','Catch up')
    if(lesson)return keyLesson(keys)
    const bar=inside==='taproom',cellar=inside===true
    if(g.phase==='welcome')return intro(r)+sm('Drag to turn · Walk with the pad or tap a door')
    if(g.phase==='carry'){
      const taste=r.notes[r.target]
      return bar?title('Back with '+r.who,'№'+r.numbers[r.target]+' · '+taste)+gold('serve',g.round?'Go to the blending bench':'Offer the sample'):
        title('A glass of '+taste.toLowerCase(),'Carry it through the side door to '+r.who+'.')+gold('goBar','Walk back to the bar')
    }
    if(locationOf(g)==='cellar'&&!cellar)return title('Through the side door',g.round?'Follow the new vintage.':'Find the chalk '+r.clue+'.')+gold('goCellar','Walk to the cellar')
    if(locationOf(g)==='taproom'&&!bar)return title(r.who+' is at the bar','Jo is waiting with the glasses.')+gold('goBar','Return to the bar')
    if(g.phase==='find')return search(g,r)
    if(g.phase==='tap')return draft(g,r,manual,flow)
    if(g.phase==='plan')return plan(r)
    if(g.phase==='blend')return mixing(g,r)+(trade(g,keys)!==g?gold('trade','Jo can get '+(r.need==='save'?'a round reserve':'Nell’s Dry')):'')
    const jo=keys?.pending?(Date.now()>=keys.due?sm('Jo is here · Tap Jo’s key'):sm('Jo has the key · Return after 5 am')):knows(keys,g)?sm('Jo remembers №'+r.home):
      outcome(g).perfect?btn('giveKey','Give Jo the cellar key'+sm('Remember №'+r.home+' · '+esc(r.nose)+' · 5 am')):''
    return finish(g,r)+jo
  }
  function frame(t){
    if(!flow||!glass)return false
    const n=readLevel(t)
    glass.level=n/100
    if(pointer)pointer.style.left=n+'%'
    if(n===0&&flow.dir<0||n===100&&flow.dir>0){
      queueMicrotask(()=>{if(flow&&active)stop(t)})
      return false
    }
    return true
  }
  function readLevel(t){
    return Math.max(0,Math.min(100,g.level+flow.dir*Math.max(0,t-flow.start)/32))
  }
  function start(){
    if(!current()||g.phase!=='tap'||manual||flow||!active)return
    flow={start:performance.now(),dir:g.level>request(g).goal?-1:1}
    if(flow.dir>0)play('pour')
    repaint()
  }
  function stop(t=performance.now()){
    if(!flow)return
    const n=Math.round(readLevel(t))
    flow=hold=null
    action('draw'+n,true)
  }
  function down(el,e){
    if(el.dataset.frost!=='flow'||e.button!==0||el.disabled)return false
    if(flow){stop();return true}
    d.setPointerCapture(e.pointerId)
    hold=e.pointerId;start();return true
  }
  function up(e){
    if(hold!==e.pointerId)return false
    hold=null
    if(flow&&performance.now()-flow.start>270)stop()
    return true
  }
  function pause(){
    if(!active||!flow)return
    flow=hold=null;repaint()
  }
  function paint(inside,draw){
    if(!current()||inside!==true)flow=hold=null
    const r=request(g),s=toast()
    const morning=s?.choice===null&&Date.now()>=s.due
    const ready=keys?.pending&&Date.now()>=keys.due
    const mode=d.dataset.mode=stale?'stale':lesson?'jo':g.phase
    const chapter=inside==='taproom'?'Taproom':inside?'Cellar':'Coolship'
    const when=lesson?'Jo’s lesson':g.round?'Next winter':'Open cellar'
    const go=morning?'Taste':'Supper'
    $('header').innerHTML='<div>'+sm(when+' · '+chapter)+'<h1>'+r.place+'</h1></div>'+
      (lesson?btn('backToShift','Back','wk-back'):btn('toTable',go,'wk-back'))+
      (ready&&!lesson?gold('visitJo','Jo’s key'):round('audio',sound()?'sound':'mute','Toggle sound'))
    $('.fe-tags').innerHTML=''
    const view=$('.fe-view')
    let rail=$('.wk-rail')
    if(!rail){rail=document.createElement('div');rail.className='wk-rail';view.appendChild(rail)}
    const handover=!lesson&&!stale&&(g.phase==='result'||knows(keys,g)||raw('coolship-jo-winter-1'))
    rail.innerHTML=lights(g)+(handover?btn('takeShift','Play as Jo','wk-jo'):'')+(error?sm('Unsaved · This tab only'):'')
    const p=$('.fr-panel')
    p.innerHTML=(keyError?sm('Could not save Jo’s lesson. Check browser storage.'):'')+panel(inside,r)
    pointer=$('.wk-gauge i')
    const tap=mode==='tap'
    glass={...r,parts:g.parts,draining:flow?.dir<0,round:g.round,phase:g.phase,goal:r.goal/100,level:g.level/100,
      carrying:g.phase==='carry',focus:tap?r.target:null,pouring:flow?.dir>0,
      tint:r.dry||g.round?'gold':'amber',served:['plan','blend','result'].includes(g.phase),helped:!!g.plan}
    if(lesson)glass={...covered(keys),phase:'jo',round:1,focus:null,level:0,goal:.5,parts:[],tint:'amber'}
    draw(glass,frame,!stale)
    d.scrollTop=0
  }
  function walk(id){
    stage().focus(id)
  }
  function action(id,inside){
    if(id==='toTable')return back()
    if(id==='audio'){toggleSound();return repaint()}
    if(id==='catchUp'){load();restore();return repaint()}
    if(!current())return repaint()
    if(id==='giveKey'){storeKeys(askJo(g,keys,Date.now()));return repaint()}
    if(id==='visitJo'&&keys?.pending&&Date.now()>=keys.due){
      flow=hold=null;lesson=true;repaint();return walk('cellar')
    }
    if(lesson){
      if(id==='backToShift'){lesson=false;keyError=false;restore()}
      if(/^note[01]$/.test(id))storeKeys(teach(keys,Number(id.at(-1)),Date.now()))
      return repaint()
    }
    if(id==='trade'){commit(trade(g,keys));return repaint()}
    if(id==='flow')return flow?stop():start()
    if(id==='byHand'){flow=hold=null;manual=!manual;return repaint()}
    if(flow)return
    const r=request(g)
    if(id==='goBar')return walk('taproom')
    if(id==='goCellar')return walk(g.phase==='tap'?find(r)+'Fill':'cellar')
    if(id==='measure'&&manual)id='draw'+r.goal
    if(id==='serve'&&inside!=='taproom')return walk('taproom')
    let h=stepWeekend(g,id)
    if(h===g)return
    if(id==='again')h=newWeekend(weekendSource(),h.seed,h.lights)
    if(!commit(h))return repaint()
    manual=false
    if(g.phase==='carry')play('clink')
    if(g.phase==='result'&&outcome(g).perfect)play('inn-bell')
    repaint()
    if(id==='seek'||id==='share'||id==='save')walk('cellar')
    if((id==='a'||id==='b')&&g.phase==='tap')walk(id+'Fill')
    if(id==='again'||id==='redo')walk('taproom')
  }
  function hit(id,inside){
    if(stale)return
    if(lesson){
      if(inside===true&&['a','b'].includes(id))return action(id==='a'?'note0':'note1',inside)
      return walk('cellar')
    }
    if(id==='pubDoor'||id==='door'){
      if(g.phase==='welcome')return action('seek',inside)
      return walk(id==='door'?(inside?'room':'cellar'):inside==='taproom'?'cellar':'taproom')
    }
    if(inside==='taproom'){
      if(id==='taproom')return
      if(g.phase==='welcome')return action('seek',inside)
      if(g.phase==='carry')return action('serve',inside)
      if(g.phase==='blend'&&['family','lantern'].includes(id))return action(id==='family'?'addYoung':'addGift',inside)
    }
    if(inside===true&&(id==='a'||id==='b')){
      if(g.phase==='welcome'){if(!commit(stepWeekend(g,'seek')))return repaint()}
      if(g.phase==='find')return action(id,inside)
      if(g.phase==='tap')return id===find(request(g))?action(manual?'measure':'flow',inside):walk(find(request(g))+'Fill')
    }
    if(!inside&&id!=='room')return walk('cellar')
  }
  return {load,close,paint,hit,action,down,up,pause,get active(){return active},
    get where(){return locationOf(g)==='cellar'?true:'taproom'},
    get station(){return active&&g.phase==='tap'?find(request(g))+'Fill':null},
    get due(){
      const s=toast(),now=Date.now()
      return Math.min(s?.choice===null&&s.due>now?s.due:Infinity,keys?.pending&&keys.due>now?keys.due:Infinity)
    }}
}
