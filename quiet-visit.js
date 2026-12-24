import {newGame} from './sim.js'
import {barKey,readBar} from './bar-game.js'
import {quietKey,keepsake,sunday,visit,readQuiet,route,tourName,second,paid,funded,familyBottle,wind,draw,pourBand,judge,ready} from './quiet-years.js'
import {sundayStage,guideWalk,station,stopWalk,explore,followTo,following,resumeAt,showLevel} from './scene.js'
import {tablePose} from './quiet-table.js'
import './quiet-visit.css'

const entrance=[2.53,-1.04,-Math.PI/2,-.16]
const aisle=[2.53,-1.04,1.955,-.095]
const spots={
  cellar:{room:0,near:[2.11,3.03],at:[2.04,3.25,1.16],pose:[2.11,3.03,-.08,.24],name:'Barrel 03'},
  attic:{room:2,near:[-.28,4.53],at:[0,1.86,-6.7],pose:[-.28,4.53,-.04,-.09],name:'The shutters'}
}
const get=k=>{try{return localStorage.getItem(k)}catch{return null}}
const placeKey=quietKey+'-place'
const button=(a,words,cl='',attrs='')=>'<button type="button" data-q="'+a+'" class="'+cl+'" '+attrs+'>'+words+'</button>'
const action=(a,words)=>button(a,words,'q-gold')
const small=text=>'<small>'+text+'</small>'
const paragraph=text=>'<p>'+text+'</p>'
const title=text=>'<h2>'+text+'</h2>'
const face=i=>'<i aria-hidden="true" class="q-face" style="background-position:'+i%3*50+'% '+Math.floor(i/3)*100+'%"></i>'
const voice=(i,name,text,extra='')=>'<div class="q-voice">'+face(i)+extra+'<div>'+small(name)+'<q>'+text+'</q></div></div>'
const row=(...items)=>'<div class="q-pair">'+items.join('')+'</div>'
const order=(a,name,detail)=>button(a,name+'<span>'+detail+'</span>','q-order')
const credit=n=>'Fr '+n
const gauge=(min,max,value,label)=>'<div class="q-scale" role="meter" aria-label="'+label+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.round(100*value)+'" style="--from:'+min*100+'%;--to:'+max*100+'%;--at:'+value*100+'%"><i></i><b></b></div>'
const fullMs=2600
export function quietVisit({play,sound,toggleSound,svg,game,renderWorld}){
  const d=document.createElement('section')
  d.id='quiet-visit'
  d.hidden=true
  d.setAttribute('aria-label','The Quiet Years')
  document.body.append(d)
  const find=sel=>d.querySelector(sel)
  const flat=document.body.classList.contains('fallback')
  let letter=false,usedGesture=false,slider,propDown,testPress
  let g,home,exit,stage,base,stale=false,temporary=false,press,frame,guide='',spot
  const resume=()=>{
    const q=readQuiet(get(quietKey))
    return q?(q.phase==='result'?'Open another Sunday':'Sunday '+(second(q)?'2':'1')+' · Resume'):'1978 · Lead a tour'
  }
  function leave(notify=true){
    if(d.hidden)return
    interrupt()
    remember()
    d.hidden=true
    d.innerHTML=''
    document.body.classList.remove('legacy','story-card','sunday')
    if(!flat){
      guideWalk(null)
      stage?.close()
      stage=null
      renderWorld(game())
      resumeAt({room:home.room,station:home})
    }
    if(notify)exit()
  }
  function open(done){
    if(!d.hidden)return
    exit=done
    home=station()
    stopWalk()
    d.hidden=false
    document.body.classList.add('legacy','sunday')
    if(!flat){
      const farm=newGame(1978)
      farm.turn=312
      farm.barrels[2].name='Old Chapel'
      renderWorld(farm,null)
      stage=sundayStage()
      guideWalk(updateWalk)
    }
    load()
  }
  function load(){
    letter=stale=temporary=false
    base=get(quietKey)
    g=readQuiet(base)??sunday(0,keepsake(readBar(get(barKey))))
    if(flat&&g.phase==='walk'){g=visit(g,'jump');save()}
    paint(true,true)
  }
  function current(){
    if(!temporary&&get(quietKey)!==base){
      interrupt()
      stale=true
      stopWalk()
      paint()
    }
    return !stale
  }
  function save(){
    try{
      const raw=JSON.stringify(g)
      localStorage.setItem(quietKey,raw)
      base=raw
      localStorage.removeItem(placeKey)
    }catch{temporary=true}
  }
  function remember(){
    if(d.hidden||stale||temporary||flat||g.phase!=='walk'||get(quietKey)!==base)return
    try{localStorage.setItem(placeKey,JSON.stringify({base,...station()}))}catch{}
  }
  function recall(){
    try{
      const p=JSON.parse(get(placeKey))
      if(p?.base===base&&[0,1,2,3].includes(p.room)&&Array.isArray(p.pose)&&p.pose.length===4&&p.pose.every(Number.isFinite))return p
    }catch{}
  }
  function updateWalk(){
    if(d.hidden||stale||g.phase!=='walk')return
    const {room,pose:[x,z]}=station()
    d.dataset.room=room
    const near=!following()&&room===spot.room&&Math.hypot(x-spot.near[0],z-spot.near[1])<1.65
    const state=room+'-'+near+'-'+following()
    if(state===guide)return
    guide=state
    const going=following(),what=tourName(g)
    const direction=near?spot.name:going?'Walking to the '+what.toLowerCase():room===3?'Through the café to the hall':room===1?(spot.room?'Up to the coolship':'Down to the cellar'):room===spot.room?(spot.room?'Walk up to the pan':'Find 03 on the top row'):'Back through the hall'
    find('.q-guide').innerHTML=small(['Cellar','Brewhouse','Attic','Café'][room])+
      '<strong>'+direction+'</strong>'+row(near?action('start',spot.room?'Try the shutters':'Draw a glass'):
        going?button('stop','Stop here'):action('follow','Walk me there'),near?'':button('jump','Skip walk'))
  }
  function position(restore){
    guide=''
    if(flat)return
    stopWalk()
    stage.door(g.phase!=='door')
    stage.glass(null)
    const room=route(g),later=second(g)
    const count=later?1+Number(g.visits[0]==='clean')+Number(g.visits[1]==='clean'):0
    stage.table({count,bottle:g.shared,label:familyBottle(g)})
    spot=spots[room]
    const demo=['cellar','attic','miss','report'].includes(g.phase)
    if(g.phase==='walk'){
      const p=restore&&recall()
      explore(true,p?p.room:3,p?p.pose:later?tablePose:aisle)
    }else if(demo)explore(true,spot.room,spot.pose)
    else explore(true,3,g.phase==='result'?tablePose:entrance)
    d.dataset.room=station().room
    if(room!=='attic'||!demo&&g.phase!=='walk')showLevel(1)
    if(room==='cellar'&&demo)glass(g.glass/10,false)
    stage.air(room==='attic'&&(demo||g.phase==='walk')?g.vent/6:null,draw(g).mark)
  }
  function glass(fill,pouring){
    stage?.glass({id:3,fill,pouring,goal:pourBand(g).goal})
    if(g.phase!=='cellar')return
    const el=find('.q-scale')
    if(!el)return
    el.style.setProperty('--at',fill*100+'%')
    el.setAttribute('aria-valuenow',Math.round(fill*100))
    d.style.setProperty('--level',fill*100+'%')
    d.dataset.correct=judge(fill,pourBand(g))==='clean'
  }
  function pressStart(e){
    if(press||stale||g.phase!=='cellar'||g.glass||!current())return
    usedGesture=true
    e.preventDefault()
    if(e.pointerId!==undefined)e.target.setPointerCapture(e.pointerId)
    // Measure the actual finger-down interval. A slow 3D frame can delay
    // dispatch of either event by much more than a whole measure.
    press={start:performance.now(),down:e.timeStamp,id:e.pointerId}
    d.classList.add('q-pouring')
    play('pour')
    const tick=()=>{
      if(!press)return
      const f=(performance.now()-press.start)/fullMs
      if(f>=1){glass(1,false);return}
      glass(f,true)
      frame=requestAnimationFrame(tick)
    }
    tick()
  }
  function interrupt(){
    slider=testPress=null
    if(!press)return
    cancelAnimationFrame(frame)
    press=null
    d.classList.remove('q-pouring')
    glass(0,false)
  }
  function end(f){
    interrupt()
    // Ignore a tap on the tap. A first accidental touch should cost nothing.
    if(f<.07)return
    act('pour',Math.min(f,1))
  }
  function release(e){
    if(press&&press.id===e.pointerId)end((e.timeStamp-press.down)/fullMs)
  }
  function act(a,val){
    if(d.hidden)return
    if(a==='exit'){leave();return}
    if(stale&&a==='reload'){load();return}
    if(press||!current())return
    if(g.phase==='result'&&(a==='letter'||a==='back')){
      letter=a==='letter'
      play(letter?'open':'close')
      paint()
      return
    }
    if(letter&&a==='doors'&&funded(g)){
      leave(false)
      location.hash='#open-doors'
      return
    }
    if(a==='sound'){toggleSound();find('.q-audio').innerHTML=svg(sound()?'sound':'mute');return}
    if(a==='follow'&&g.phase==='walk'){followTo(spot.room,spot.near,spot.at);updateWalk();return}
    if(a==='stop'){stopWalk();updateWalk();return}
    const prior=g
    g=visit(g,a,val)
    if(g===prior)return
    if(flat&&g.phase==='walk')g=visit(g,'jump')
    save()
    play(g.phase==='miss'?'close':g.phase==='result'?(funded(g)?'release':'close'):g.phase==='report'?'clink':
      a==='open'||a==='next'?'inn-bell':'tap')
    if(['adjust','more','less'].includes(a)){
      setDraft()
      return
    }
    paint(prior.phase!==g.phase)
  }
  function walk(){
    const later=second(g),friend=g.visits[0]==='clean'
    return '<div class="q-guide"></div><div class="q-path">'+(later?
      voice(0,'Second Sunday · '+tourName(g),friend?'I brought Luc along. We’ve come for the other room.':'I had to come back for the other room.',friend?face(3):''):
      voice(0,'Jeanne · '+tourName(g),route(g)==='cellar'?'Is that the cask they call Old Chapel?':'Where does the night air get in?'))+'</div>'
  }
  function setDraft(){
    // Keep the same touch target throughout a drag, including its release.
    // Replacing the slider under a finger can swallow the next tap.
    const {min,max,mark}=draw(g)
    stage?.air(g.vent/6,mark)
    d.dataset.correct=ready(g)
    const air=g.vent<min?'Too still':g.vent>max?'Too strong':'Steady air'
    find('article small').textContent=wind(g)+' · '+air
    find('article h2').textContent=g.vent<min?'Swipe up to open the shutters':g.vent>max?'Swipe down to ease the wind':'The linen catches the breeze'
    const track=find('.q-scale')
    track.style.setProperty('--at',g.vent/6*100+'%')
    track.setAttribute('aria-valuenow',Math.round(100*g.vent/6))
    const less=find('[data-q=less]'),more=find('[data-q=more]')
    less.disabled=g.vent===0
    more.disabled=g.vent===6
    less.classList.toggle('q-gold',g.vent>max)
    more.classList.toggle('q-gold',g.vent<min)
    find('[data-q=test]').classList.toggle('q-gold',ready(g))
  }
  function instructions(){
    if(g.phase==='cellar'){
      const {min,max,goal}=pourBand(g)
      d.style.setProperty("--target",goal*100+"%")
      return '<div class="q-glass" aria-hidden="true"><i></i></div>'+small('03 · Old Chapel')+
        title('Pour to the gold band')+gauge(min,max,g.glass/10,'Glass level')+
        (g.glass?row(button('empty','Reset'),button('step','Add a little','',g.glass===10?'disabled':''),action('serve','Serve')):
          row(action('pour','Hold to pour'),button('step','Tap instead')))
    }
    const {min,max}=draw(g)
    return small('')+title('')+
      gauge(Math.max(0,(min-.4)/6),Math.min(1,(max+.4)/6),g.vent/6,'Draft')+
      row(button('less','Close'),button('more','Open'),button('test','Test draft'))
  }
  function report(){
    const cellar=route(g)==='cellar',clean=g.visits.at(-1)==='clean'
    const taste=cellar?'Three winters in oak, and I can still taste pear.':'So the hot wort cools here, open to the air. Then it spends years in wood.'
    if(!second(g))return voice(0,'Jeanne · '+credit(paid(g)),taste)+title(clean?'A ticket for Luc':'One ticket sold')+
      paragraph(clean?'Jeanne buys two tickets. Show them the other room in one try to sell two more.':'Jeanne will come alone. Get the next room right in one try and Jan can cover the rest.')+
      action('next','Next Sunday · '+(cellar?'Attic':'Cellar'))
    const lack=100-paid(g)
    const rescue=lack===25,guest=g.visits[0]==='clean'
    return voice(guest?3:0,guest?'Luc':'Jeanne',taste)+title(lack?'Short by '+credit(lack):'The grain is paid for')+
      paragraph(rescue?'Jan offers his last '+familyBottle(g)+'. Open it for a paid tasting to earn Fr 25.':
        lack?'Both visits needed a second try. Even the bottle would leave us Fr 25 short.':'Luc paid for a neighbour to see the brewery. We can keep Jan’s '+familyBottle(g)+'.')+
      (rescue?row(button('finish','Keep it'),action('bottle','Open for Fr 25')):action('finish','Back to the café'))
  }
  function body(){
    if(stale)return title('The tour moved on')+paragraph('Someone continued this Sunday in another tab.')+action('reload','Catch up')
    if(letter){
      const note=g.shared?'I still have the label from '+familyBottle(g)+'. Jan let me soak it off the bottle.':
        'Do you still have that bottle of '+familyBottle(g)+' you put aside?'
      const memory=g.first==='cellar'?'I can still taste the pear in that first glass.':'I can still see that little strip of linen dancing over the steam.'
      return funded(g)?small('A letter · Nineteen years later')+title('Dear Rosa,')+
        paragraph(note+' '+memory)+paragraph('The brewers are opening their doors together. I’m bringing my daughter. Can we start at the inn?')+
        '<em>Jeanne</em>'+row(button('back','Back'),action('doors','1997 · Open Doors')):
        small('A note · January 1978')+title('Rosa,')+
        paragraph('Keep '+familyBottle(g)+' for now. Start with the harder room. I can give you a little more leeway before the second Sunday.')+
        '<em>Jan</em>'+action('back','Back to the café')
    }
    switch(g.phase){
      case 'door':return small('Pajottenland · Winter 1978')+title('The Quiet Years')+
        paragraph('Fewer people drink lambic now. Rosa and Jan have two Sundays to raise Fr 100 for grain. Someone’s at the café door.')+action('open','Open the door')
      case 'choose':return voice(0,'Jeanne · First Sunday',g.bottle.year?'I remember '+familyBottle(g)+'. What are you making now?':'My father used to drink your lambic. Will you show me how it’s made?')+
        paragraph('Tickets are Fr 25. Get the first room right in one try and she’ll bring her brother next Sunday.')+
        row(order('cellar','Cellar','Draw a glass'),order('attic','Attic','Work the shutters'))
      case 'walk':return walk()
      case 'cellar':case 'attic':return instructions()
      case 'miss':{
        const low=g.miss==='low', cellar=route(g)==='cellar'
        return small(cellar?'03 · Old Chapel':wind(g))+title(cellar?(low?'A little short':'Over the line'):(low?'Not enough air':'Too much wind'))+
          paragraph(cellar?'Let go when you reach the gold band, or tap for small pours.':(low?'Open the shutters a little wider.':'Bring the shutters closer together.'))+
          action('retry','Try again')
      }
      case 'report':return report()
      case 'result':return button('letter',funded(g)?'Read Jeanne’s letter':'Read Jan’s note','q-letter')+
        title(funded(g)?'One more winter brew':'The mill will have to wait')+
        paragraph(g.shared?'Jan pours the last of '+familyBottle(g)+'. Jeanne saves the label. “When can I bring the whole street?”':
          funded(g)?'The café has a booking for next winter. Rosa writes “For the next generation” on '+familyBottle(g)+'.':
            'Jan still has '+familyBottle(g)+'. A good first visit sells two tickets. Try starting in the other room.')+
        row(button('new','New weather'),action('again','Try again'))
    }
  }
  function paint(reset=false,restore=false){
    const phase=stale?'stale':letter?'letter':g.phase
    document.body.classList.toggle('story-card',phase!=='walk')
    d.dataset.phase=phase
    d.dataset.route=g.phase==='result'?'':route(g)||''
    d.dataset.correct=phase==='attic'?ready(g):false
    d.innerHTML='<header><div>'+small(temporary?'Unsaved · This tab':phase==='door'?'De Smet café':phase==='letter'&&funded(g)?'Autumn 1997':g.phase==='result'?'Winter 1978':'Sunday '+(second(g)?'2':'1')+' of 2')+
      '<strong>'+(phase==='door'?'Belgium':credit(paid(g))+' / 100')+'</strong></div>'+
      button('sound',svg(sound()?'sound':'mute'),'q-audio','aria-label="Toggle sound"')+
      button('exit',svg('close'),'','aria-label="Back to games"')+'</header>'+
      (phase==='door'&&!flat?'<div class="q-door"></div>':phase==='cellar'&&!g.glass?'<div class="q-cock"></div>':'')+
      (phase==='attic'?'<div class="q-slats"></div>':phase==='result'&&!flat?'<div class="q-envelope"></div>':'')+
      '<article aria-live="polite">'+body()+'</article>'
    if(reset)position(restore)
    if(phase==='walk')updateWalk()
    if(phase==='attic')setDraft()
    if(phase==='cellar'&&(!reset||flat))glass(g.glass/10,false)
  }
  const world=document.getElementById('scene')
  world.addEventListener('pointerdown',e=>{
    propDown=!d.hidden&&e.isPrimary&&e.button===0&&find('[data-q=start]')?{id:e.pointerId,x:e.clientX,y:e.clientY}:null
  })
  world.addEventListener('pointerup',e=>{
    const p=propDown
    propDown=null
    if(p?.id===e.pointerId&&Math.hypot(p.x-e.clientX,p.y-e.clientY)<8&&
      !d.hidden&&find('[data-q=start]')&&stage?.touchStation(e,spot.room))act('start')
  })
  d.addEventListener('click',e=>{
    // Touch browsers can synthesize a click after the hold has already
    // turned into a new page. Only a new press can spend the next ticket.
    if(usedGesture){usedGesture=false;return}
    if(e.target.matches('.q-envelope'))return act('letter')
    if(e.target.matches('.q-door'))return act('open')
    const a=e.target.closest('button')?.dataset.q
    if(a&&a!=='pour')act(a)
  })
  function adjust(e){
    if(!slider||slider.id!==e.pointerId)return
    const value=slider.dial?6*(e.clientX-slider.x)/slider.width:slider.start+6*(slider.y-e.clientY)/Math.min(innerHeight*.32,225)
    act('adjust',Math.max(0,Math.min(6,Math.round(value))))
  }
  d.addEventListener('pointermove',adjust)
  d.addEventListener('pointerdown',e=>{
    if(press||slider)return
    usedGesture=false
    if(e.pointerType==='touch'&&e.isPrimary&&e.target.matches('[data-q=test]')){
      testPress=e.pointerId
      return
    }
    if(!stale&&g.phase==='attic'&&e.button===0&&(e.target.closest('.q-scale')||e.target.matches('.q-slats'))){
      const dial=!!e.target.closest('.q-scale'),box=find('.q-scale').getBoundingClientRect()
      d.setPointerCapture(e.pointerId)
      usedGesture=true
      slider={id:e.pointerId,dial,x:box.x,y:e.clientY,width:box.width,start:g.vent}
      adjust(e)
      return
    }
    if(e.button===0&&e.target.closest('[data-q="pour"],.q-cock'))pressStart(e)
  })
  d.addEventListener('pointerup',e=>{
    if(testPress===e.pointerId){
      testPress=null
      usedGesture=true
      if(document.elementFromPoint(e.clientX,e.clientY)?.matches('[data-q=test]'))act('test')
    }else if(slider?.id===e.pointerId){
      if(!slider.dial&&Math.abs(slider.y-e.clientY)<4)act(g.vent===6?'less':'more')
      slider=null
    }else release(e)
  })
  for(const event of ['lostpointercapture','pointercancel'])d.addEventListener(event,e=>{
    if(testPress===e.pointerId)testPress=null
    if(slider?.id===e.pointerId)slider=null
    if(press?.id===e.pointerId)interrupt()
  })
  d.addEventListener('contextmenu',e=>e.preventDefault())
  d.addEventListener('keydown',e=>{
    if(!press)usedGesture=false
    if(e.target.dataset.q==='pour'&&['Space','Enter'].includes(e.code)&&!e.repeat)pressStart(e)
  })
  d.addEventListener('keyup',e=>{if(['Space','Enter'].includes(e.code))release(e)})
  window.addEventListener('keydown',e=>{if(!d.hidden&&e.key==='Escape')letter&&!stale?act('back'):leave()})
  window.addEventListener('blur',interrupt)
  window.addEventListener('pagehide',()=>{interrupt();remember()})
  window.addEventListener('storage',e=>{if(!d.hidden&&(!e.key||e.key===quietKey))current()})
  document.addEventListener('visibilitychange',()=>{
    if(d.hidden)return
    if(document.hidden){interrupt();remember()}else current()
  })
  return {open,leave,resume,get active(){return !d.hidden}}
}
