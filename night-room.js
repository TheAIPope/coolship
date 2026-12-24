import {beginNight,status,layDown,drawDawn,predict,seal,readBook,storeBook,bookKey,familyReply,inviteFruit} from './night-watch.js'
import {notes,options,finish} from './night-oak.js'
import {portrait} from './medallion.js'
import {nightStill} from './night-still.js'
import {pairOptions,startPair} from './night-pair.js'
import {pairTable,demoBottle} from './pair-table.js'
import {backGlass,invite,rememberLesson,relatives as mentors,treatment} from './mentor.js'
import {familyTable} from './mentor-table.js'
import {orchardRoom,fruitful} from './orchard-room.js'
import {orchardStatus} from './orchard-promise.js'
import {markSource} from './cellar-tag.js'
import {glassKey} from './house.js'
import {sixPours} from './six-pours.js'
import {remembered} from './bottle-trial.js'
import './night-room.css'
import './mentor-table.css'

const digits=n=>String(n).padStart(2,'0')
const cap=t=>t.charAt(0).toUpperCase()+t.slice(1)
const stamp=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short'})
const morning=t=>new Date(t).toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
const freshSeed=()=>Math.floor(Math.random()*4294967296)
const offset=t=>Math.min(1,Math.max(0,t))
const titles=['Pick the wood','Léa brought cherries','The last decision']
const prompt=['The wood will leave its mark. Which scent will you find at dawn?',
  'I’ll draw the first glass in the morning. What do you expect to smell?',
  'One more night. Which scent will make it into the bottle?']
const store=()=>{try{return localStorage}catch{return null}}
export function nightRoom({esc,icon,play,moving,stopWalk,displayNightBottles,visitTray,trialSlot,reviewTrial,money,ageLabel,commit:saveBrewery,trialFresh,date,goToHarvest,updateRack,tagged,findTag,refreshDawn,soloPage}){
  const dialog=document.createElement('dialog')
  dialog.id='little-cellar'
  dialog.setAttribute('aria-labelledby','little-title')
  document.body.append(dialog)
  const db=store()
  let farm,selecting,round
  const fruitList=()=>book.shelf.map(fruitful).filter(Boolean)
  const orchard=orchardRoom({dialog,esc,play,moving,date,money,icon,close,commit:saveBrewery,
    tagged,findTag:()=>{close(false);findTag()},
    fresh:state=>trialSlot(state)&&trialFresh(),
    calendar:()=>{close(false);goToHarvest('calendar')},
    market:()=>{close(false);goToHarvest('market')},
    nightHint:p=>{
      const b=farm.barrels[p.id-1]
      if(!b?.liters||glassKey(b)!==p.key)return 'Only this tasting remains. The original fill is gone.'
      return book.active?'Finish your night cask, then return through the Journal for a sample.':''
    },
    canNight:p=>{
      const b=farm.barrels[p.id-1]
      return !test&&!book.active&&b?.liters&&glassKey(b)===p.key
    },
    night:id=>{
      orchard.stop()
      selecting=false
      refresh();reload(id);render()
    }})
  function orchardVisit(demo=false,memory=false,target){
    const list=fruitList()
    test=demo||!trialSlot(farm)||!memory&&!target&&!list.length&&!orchardStatus(farm)
    screen='orchard'
    dialog.dataset.mode=screen
    dialog.classList.remove('paired','wagering','little-scroll')
    dialog.classList.add('little-day')
    orchard.start({still,demo:test,farm,list,memory,target})
  }
  const pours=sixPours({dialog,db,esc,play,moving,icon,money,ageLabel,close,
    leave:()=>{
      pours.stop()
      if(selecting)return render('shelf')
      if(!test&&seenRevision!==book.rev)reload()
      render()
    },
    atBench:(s,mix,target)=>reviewTrial(s,mix,target,()=>close(false))})
  function startMix(fair=false){
    if(!remembered(watch))return
    screen='mix'
    dialog.dataset.mode=screen
    dialog.classList.remove('paired','wagering','little-scroll')
    dialog.classList.add('little-day')
    dialog.querySelector('.little-error').textContent=''
    pours.start({bottle:watch,practice:test,fair,selecting,slot:test?null:trialSlot(farm),state:farm,still})
  }
  let book=readBook(db),test=false,watch,copy,screen,from,back,still,seed,frame,seenRevision=0
  let timer,clock=0,pouring=false,problem='',bottlesOpen=false,picked=0,menu=[],reference
  let draft,practiceFamily={},blind=false,hint=false,partner=2,invited=false
  const now=()=>test?clock:Date.now()
  const openStatus=()=>status(book.active,Date.now())
  const ready=()=>!!book.active&&openStatus()!=='resting'
  const name=()=>!book.active?'Night cellar':(openStatus()==='ready'?'Taste ':ready()?'Resume ':'Night cask ')+digits(book.active.id)
  const describe=()=>!book.active?'Raise a small cask over three real mornings':openStatus()==='resting'?
    'Next taste · '+morning(book.active.waiting.due):(openStatus()==='ready'?'Your sample is ready':book.active.reading?'Read your tasting notes':openStatus()==='bottle'?'Name your bottle':'Plan the next night')+' · '+book.active.batch
  const btn=(k,title,cls='')=>'<button type="button" data-little="'+k+'" class="'+cls+'">'+title+'</button>'
  const gold=(k,title)=>btn(k,title,'little-go gold')
  const quiet=(k,title)=>btn(k,title,'little-text')
  const label=w=>digits(w.id)+' · '+esc(w.batch)
  const hero=w=>[1,2,0][Math.min(w.vat.step,2)]
  const speak=(id,copy)=>'<div class="little-voice">'+portrait(id)+'<div><small>'+mentors[id]+'</small>“'+esc(copy)+'”</div></div>'
  const count=()=>book.shelf.length
  const starters=()=>from.filter(b=>b.liters>0)
  function refresh(){
    clearTimeout(timer)
    book=readBook(db)
    displayNightBottles(book.shelf.slice(0,3))
    updateRack(book.active)
    for(const b of document.querySelectorAll('[data-watch-label]')){
      b.textContent=name()
      b.parentElement.classList.toggle('watch-ready',ready())
    }
    document.body.classList.toggle('night-tray',count()>0)
    document.title=openStatus()==='ready'?'Cask '+digits(book.active.id)+' is ready · Coolship':'Coolship — Farmhouse Brewery'
    const due=book.active?.waiting?.due??familyReply(book.shelf[0],Date.now())?.due
    if(due>Date.now())timer=setTimeout(wake,Math.min(86400000,due-Date.now()+80))
  }
  function wake(){
    if(document.hidden)return
    const previous=book.rev
    refresh()
    if(!dialog.open&&(openStatus()==='ready'||previous!==book.rev))refreshDawn()
    if(dialog.open&&!test&&!pouring&&screen!=='mix'&&screen!=='orchard'){
      if(book.rev!==previous){reload();render()}
      else if(screen==='resting'&&ready()||screen==='kept')render()
    }
  }
  window.addEventListener('storage',e=>{if(e.key===bookKey||!e.key)wake()})
  document.addEventListener('visibilitychange',wake)
  window.addEventListener('pageshow',wake)
  function error(msg){
    problem=msg
    const el=dialog.querySelector('.little-error')
    if(el)el.textContent=problem
  }
  function keep(){
    if(test)return true
    try{
      const saved=book.rev===seenRevision&&storeBook(db,book,watch)
      if(saved){
        book=saved;seenRevision=book.rev;problem=''
        refresh()
        return true
      }
      refresh();reload()
      error('Another tab changed this cask. Here’s the latest entry.')
    }catch{
      error('Couldn’t save in this browser. Free some space or try the rehearsal.')
      watch=copy??book.active
    }
    return false
  }
  function update(change){
    copy=watch
    watch=JSON.parse(JSON.stringify(watch))
    if(!change()){watch=copy;return false}
    if(keep())return true
    render()
    return false
  }
  function source(id){
    const b=starters().find(b=>b.id===id)??starters().find(b=>b.id===4)??starters()[0]
    return b?markSource(beginNight(b,seed,now()),farm,!test&&trialSlot(farm)):null
  }
  function reload(id){
    seed=freshSeed()
    seenRevision=book.rev
    bottlesOpen=false
    watch=book.active??(id?source(id):book.shelf[0]??source())
  }
  function open(state,id,{onClose,practice=false,archive=false,comparison=false,family=false,fair=false,matching=false,orchardTrip=false,orchardDemo=false,memory=false,rounds}={}){
    if(dialog.open)return
    farm=state;selecting=matching
    from=state.barrels
    back=onClose
    round=rounds
    problem=''
    refresh()
    test=false
    reload(id)
    if(practice)rehearse()
    if(round?.demo){test=true;clock=round.demo.now;watch=round.demo.sample}
    stopWalk()
    dialog.innerHTML=`<div class="little-wrap">
      <div class="little-top"></div>
      <div class="little-scene"><div class="little-caption"></div>
        <canvas aria-label="The little cask. Drag to turn it."></canvas>
      </div>
      <div class="little-panel"><div class="little-content"></div>
        <div class="little-error" role="alert"></div></div></div>`
    document.body.classList.add('tending-night')
    dialog.showModal()
    still=nightStill(dialog.querySelector('canvas'))
    if(orchardTrip||orchardDemo||memory)orchardVisit(orchardDemo,memory)
    else if(fair){
      test=true;clock=Date.now();watch=demoBottle()
      startMix(true)
    }else if(comparison||family)demo(family)
    else render((archive||matching)&&count()?'shelf':undefined)
  }
  function close(returning=true){
    if(!dialog.open)return
    cancelAnimationFrame(frame);pouring=false
    pours.stop();orchard.stop()
    dialog.close()
    still?.dispose()
    still=null
    dialog.replaceChildren()
    document.body.classList.remove('tending-night')
    refresh()
    const cb=back
    if(round?.demo)round.demo.sample=watch
    back=round=null
    if(returning)cb?.()
  }
  function rehearse(){
    // The rehearsal uses different yeast so it can't reveal a live result.
    seed=freshSeed();test=true;clock=Date.now();bottlesOpen=false;problem='';reference=null
    practiceFamily={}
    const b=starters().find(b=>b.id===watch?.id)??starters()[0]
    watch=b?beginNight(b,seed,clock):null
  }
  function paint(fill,flow=false){
    if(!still||!watch)return
    const bottle=['bottle','kept','pair'].includes(screen)
    const planning=screen==='challenge'
    const showing=planning?draft:watch
    const twin=showing.pair&&(['challenge','ready','reading','review','settle','recount'].includes(screen)||
      screen==='resting'&&showing.lesson)?showing.pair:null
    const wager=twin&&showing.lesson&&!['reading','review'].includes(screen)?
      {guest:(planning?blind:showing.waiting&&showing.lesson.blind)?null:showing.lesson.guest,player:showing.lesson.player}:null
    const stage=watch.vat.step
    const red=watch.vat.orchard==='Sour cherries'||watch.vat.orchard==='Wild raspberries'
    still.update({id:watch.id,stage,profile:watch.vat.profile,mark:watch.mark,twin,wager,
      fruit:stage===1&&watch.waiting?.choice===1?'Sour cherries':red?watch.vat.orchard:watch.vat.fruit,
      label:watch.label||dialog.querySelector('input')?.value||'',bottle,
      fill:fill??(['reading','review','settle','recount'].includes(screen)||bottle ? .87:screen==='choose'?.45:0),
      daylight:dialog.classList.contains('little-day'),pouring:flow})
  }
  const title=(text,sub='')=>'<h2 id="little-title" tabindex="-1">'+text+'</h2>'+(sub?'<p>'+sub+'</p>':'')
  const table=pairTable({esc,title,gold,quiet,icon})
  const family=familyTable({esc,title,gold,quiet,speak,morning})
  const pears=()=>!test&&book.shelf.some(b=>familyReply(b,now())?.memory)
  const changes=()=>pairOptions(watch,pears())
  function plan(preferFruit=false,guest){
    // The family can bring pears at 05:00 while a plan is open. The
    // selected treatment must still mean the one displayed on the card.
    menu=changes();invited=false
    picked=preferFruit?Math.max(0,menu.findIndex(o=>o.stage===1)):0
    if(guest!==undefined)challenge(guest)
    else render('pair')
  }
  function demo(withFamily=false){
    test=true;clock=Date.now();bottlesOpen=false;problem=''
    watch=demoBottle();reference=null;practiceFamily={}
    plan(true,withFamily?2:undefined)
  }
  // Planning is disposable. Only a confirmed bet occupies the live slot.
  function challenge(person){
    const next=startPair(watch,menu[picked],now(),pears())
    if(!invite(next,watch,person,test?practiceFamily:book.family)){
      invited=false
      render('pair')
      error('Too close to call. Try another change or taste it solo.')
      return
    }
    draft=next;partner=person;hint=false;blind=next.lesson.count>=2;problem=''
    render('challenge')
  }
  function original(){
    if(!watch?.lesson)return null
    const same=b=>b&&b.started===watch.lesson.source&&b.id===watch.id&&b.seed===watch.seed&&b.label===watch.pair.label
    return test?(same(reference)?reference:null):book.shelf.find(same)
  }
  function rematch(){
    const b=original()
    if(!b)return
    const {lesson,pair}=watch
    const options=pairOptions(b,pears())
    const i=options.findIndex(o=>o.stage===pair.stage&&o.name===pair.name)
    if(i<0)return
    // Reuse the bottle, rotate the treatment. Replaying an identical pour
    // would make the next morning a foregone conclusion.
    watch=b;menu=options;picked=(i+menu.length-1)%menu.length;challenge(lesson.person)
  }
  function commit(){
    const t=now(),b=watch
    const trial=startPair(b,menu[picked],t,pears())
    if(!draft?.lesson.player||!invite(trial,b,partner,test?practiceFamily:book.family)||
      !backGlass(trial,draft.lesson.player,t))return
    trial.lesson.blind=blind
    if(update(()=>{watch=trial;return true})){
      if(test){reference=b;clock=watch.waiting.due}
      bottlesOpen=false;play(test?'advance':'uncork');render()
    }
  }
  function choose(){
    const stage=watch.vat.step
    if(!test)inviteFruit(book,watch,now())
    const menu=options(watch.vat).map((o,i)=>btn('oak:'+i,'<strong>'+o.name+'</strong><span>'+o.hint+'</span>','oak-choice')).join('')
    const sourceChoice=stage||starters().length<2?'':quiet('sources','Change barrel')
    const gift=stage===1&&watch.vat.pearGift
    const intro=stage?esc(notes(watch.vat))+'.':test?'Taste three mornings now. Your real cask stays separate.':
      'One free sample. One season per real dawn. Taste it three mornings to make your own bottle.'
    return title(gift?'A basket of pears':titles[stage],intro)+
      (gift?quiet('post',icon('mail')+' Read the note with the pears'):'')+
      '<div class="little-pair">'+menu+'</div><div class="little-links">'+sourceChoice+
      (stage?'':test?quiet('demo','Compare glasses')+quiet('fair','Six pours'):quiet('practice','Rehearse now'))+'</div>'
  }
  function resting(){
    if(watch.lesson)return family.waiting(watch,false)
    const {guess,scents,due}=watch.waiting
    const pick=scents.map((s,i)=>'<button type="button" data-little="guess:'+i+'" aria-pressed="'+(s===guess)+'">'+esc(cap(s))+'</button>').join('')
    return (test?'':'<small class="little-kicker">Next tasting</small>')+
      title(test?'One night in oak':morning(due),test?'Make a guess or jump ahead to taste.':
      'Come back in this browser. Your glass will wait.')+
      (watch.pair?speak(2,'Which scent do you think we’ll find in the new glass?'):speak(hero(watch),prompt[watch.vat.step]))+
      '<div class="little-scents">'+pick+'</div>'+
      (test?gold('jump','Sleep until dawn'):
      '<div class="little-links">'+quiet('practice','Rehearse now')+quiet('remind','Save calendar date')+'</div>')+
      '<small class="little-saved">'+(guess?'Prediction saved · '+esc(guess):'Optional · Follow your nose')+'</small>'
  }
  function waiting(){
    if(watch.lesson)return family.waiting(watch,true)
    const {choice,guess}=watch.waiting
    if(watch.pair)return title('Two glasses at dawn',esc(watch.pair.name)+' · '+(guess?'You predicted '+esc(guess)+'.':'Time to taste the difference.'))+
      '<div class="little-before">Original · '+esc(watch.pair.notes)+'</div>'+gold('draw','Pour the new glass')
    const yesterday=options(watch.vat)[choice].name
    if(round?.demo)return title('What will you smell?',yesterday+' · Sour cherries. Guess a scent or draw a glass.')+
      '<div class="little-scents">'+watch.waiting.scents.map((s,i)=>'<button data-little="hunch:'+i+'" aria-pressed="'+(s===guess)+'">'+esc(cap(s))+'</button>').join('')+'</div>'+
      gold('draw','Draw a glass')
    return title(['Your first tasting','The second morning','One last taste'][watch.vat.step],esc(yesterday)+' · '+(guess?'You predicted '+esc(guess)+'.':'Time to see what changed.'))+
      '<div class="little-before">Last time · '+esc(notes(watch.vat))+'</div>'+gold('draw','Draw a glass')
  }
  function reveal(){
    if(watch.pair)return table.result(watch,false,test&&!!reference)
    const r=watch.reveals.at(-1)
    return title(esc(r.after),'<span class="little-was">Before · '+esc(r.before)+'</span>')+
      (r.guess?'<div class="little-hunch">'+(r.matched?icon('star')+' You called it · '+esc(r.actual):'You picked '+esc(r.guess)+'. We found '+esc(r.actual)+'.')+'</div>':'')+
      speak([1,2,0][watch.vat.step-1],r.change)+(round?.demo?gold('close','Back to the table'):gold('read',watch.vat.step===3?'Make a label':watch.vat.step===1?'See what Léa brought':'Plan the last night'))
  }
  function bottle(){
    const last=finish(watch.vat)
    return title('Name your bottle',esc(last.style)+' · '+esc(last.distinction))+
      '<input maxlength="28" aria-label="Bottle name" autocomplete="off" value="'+esc(last.name)+'">'+
      gold('seal',test?'See the finished bottle':'Seal and keep')+
      '<small class="little-saved">'+(test?'Rehearsal bottles stay off your shelf.':watch.pair?'Keep both glasses in your tasting notes.':'Keep the label and all three tasting notes.')+'</small>'
  }
  function kept(){
    const matched=watch.reveals.filter(r=>r.matched).length
    const result=title(esc(watch.label),esc(watch.style)+' · '+esc(watch.distinction))+
      '<div class="little-before">'+esc(notes(watch.vat))+'</div>'
    const compare=original()?gold('rematch','Rematch with '+mentors[watch.lesson.person])+quiet('pair','Try a different recipe'):
      gold('pair',!changes()[0]?.legacy?'Change one thing':'Try one more season')
    const review=watch.pair?quiet('review','Taste side by side'):''
    const match=remembered(watch)?quiet('trial','Try at bench'):''
    if(test)return result+'<small class="little-saved">Practice only · '+(book.active?'Your real sample is safe':'This bottle stays off the shelf')+'</small>'+compare+
      '<div class="little-links">'+match+review+quiet('live',book.active?'Back to my cask':count()?'Back to my shelf':'Start a real cask')+'</div>'
    const fruit=trialSlot(farm)&&fruitful(watch)?
      quiet('fruit',orchardStatus(farm)?'Léa’s promise':'Ask Léa for fruit'):''
    const canVisit=!document.body.classList.contains('fallback')&&book.shelf.slice(0,3).some(w=>w.started===watch.started)
    const reply=familyReply(watch,now())
    const note=reply?.memory?quiet('post',icon('mail')+' A note from '+mentors[reply.person]):
      '<small class="little-saved">'+mentors[reply.person]+' took a bottle home. Look for a note at dawn.</small>'
    return result+note+'<div class="little-links">'+match+fruit+(review||quiet('book','Tasting notes'+(matched?' · '+matched+' correct':'')))+(canVisit?quiet('tray','See it in the cellar'):'')+'</div>'+
      (book.active?gold('home','Return to my cask'):compare+(starters().length?quiet('sources','Start another cask'):''))
  }
  function list(){
    return title('Choose a sample','You can keep playing. The full barrels stay in your brewery.')+'<div class="little-list">'+starters().map(b=>
      btn('source:'+b.id,`<em>${digits(b.id)}</em><span>${esc(b.name||b.batch)}<small>${esc(notes(beginNight(b,seed,now()).vat))}</small></span>`)).join('')+'</div>'
  }
  function shelf(){
    if(selecting)return title('Which bottle do you miss?', 'Try matching it with the beer in your barrels today.')+
      '<div class="little-list">'+book.shelf.map((r,i)=>{
        const t=remembered(r)
        return t?btn('item:'+i,`<em>${digits(t.id)}</em><span>${esc(t.label)}<small>${t.voted?'Your favourite · ':''}${esc(t.notes)}</small></span>`):''
      }).join('')+'</div>'
    return title('The family shelf',book.count+' bottled · '+new Set(book.shelf.map(r=>r.distinction)).size+' distinct finishes')+
      '<div class="little-list">'+book.shelf.map((r,i)=>btn('item:'+i,`<em>${digits(r.id)}</em><span>${esc(r.label)}<small>${stamp(r.sealed)} · ${esc(r.distinction)}</small></span>`)).join('')+'</div>'
  }
  function journal(){
    return title(esc(watch.label),'From '+label(watch))+
      '<div class="little-list">'+watch.reveals.map((r,i)=>`<article><em>${i+1}</em><span>${esc(r.action)}<small>${esc(r.after)}${r.matched?' · Correct hunch':''}</small></span></article>`).join('')+'</div>'+quiet('back','Back to the bottle')
  }
  function post(){
    const bottle=watch.label?watch:book.shelf.find(b=>familyReply(b,now())?.memory)
    const r=familyReply(bottle,now())
    if(!r?.memory)return title('No letter yet')+quiet('back','Back')
    const first=book.shelf.at(-1)
    const gift=bottle.started===first.started&&bottle.seed===first.seed&&book.count<=48
    return title('For the maker of “'+esc(bottle.label)+'”')+
      '<div class="little-paper">'+portrait(r.person)+'<p>'+esc(r.memory)+'</p><p>'+
      (gift?'We left some pears by the cellar steps. You can try them on the second night of every new cask.':esc(bottle.lesson?r.last:table.pairedPost(bottle)||r.last))+
      '</p><strong>'+mentors[r.person]+'</strong></div>'+
      (original()&&!book.active?gold('rematch','Rematch with '+mentors[r.person])+quiet('back','Back to bottle'):
        gold('back',watch.label?'Back to the bottle':'Choose a treatment'))
  }
  function render(mode){
    if(!dialog.open)return
    screen=mode??(watch?.reading?(watch.lesson&&!watch.lesson.seen?'settle':'reading'):status(watch,now()))
    const isList=['sources','shelf','book','post'].includes(screen)
    const isBottle=screen==='kept'||screen==='bottle'
    dialog.dataset.mode=screen
    const paired=screen==='pair'||screen==='challenge'||!!watch?.pair&&!isList
    const wagering=screen==='challenge'||watch?.lesson&&['ready','resting','settle','recount'].includes(screen)
    dialog.classList.toggle('wagering',!!wagering)
    dialog.classList.toggle('paired',paired)
    dialog.classList.toggle('little-day',['ready','reading','bottle','kept','pair','review','settle','recount'].includes(screen))
    dialog.classList.toggle('little-scroll',isList)
    const pageLink=!round&&!selecting&&!test&&screen==='reading'&&soloPage()
    const button=pageLink?quiet('keepsake','My page'):round?(round.demo&&screen==='reading'?'':quiet('rounds','Back to table')):selecting?'':test?quiet('live','Leave rehearsal'):bottlesOpen&&!isList?quiet('shelf',icon('blend')+' Shelf'):isList?quiet('home','My cask'):
      count()?quiet('shelf',icon('blend')+' Shelf · '+count()):''
    dialog.querySelector('.little-top').innerHTML='<b>'+icon(test?'time':'moon')+(test?'Rehearsal':'Night cellar')+'</b>'+button+
      btn('close','<span aria-hidden="true">×</span><span class="little-sr">Close night cellar</span>','little-close')
    let stage=watch?.vat.step??0
    const moment=screen==='choose'||screen==='resting'?'Night':'Morning'
    const badge=round?.demo?'First taste':wagering?'The family wager':screen==='pair'?'Your original bottle':isBottle?'Private reserve':paired?'Side by side':moment+' '+Math.max(1,Math.min(3,stage+(screen==='reading'?0:1)))+' of 3'
    const sub=screen==='challenge'?'Wrong guess washes up.':wagering?treatment(watch.pair.previous)+'  ·  '+treatment(watch.pair.name):screen==='pair'||screen==='choose'&&!stage?notes(watch.vat):screen==='resting'?watch.pair?.name??options(watch.vat)[watch.waiting.choice].name:''
    const heading=screen==='pair'||screen==='challenge'?esc(watch.label):paired&&!isBottle?esc(watch.pair.label):watch?label(watch):''
    dialog.querySelector('.little-caption').innerHTML=watch?'<small>'+badge+'</small><strong>'+heading+'</strong>'+(sub?'<span>'+esc(sub)+'</span>':''):''
    dialog.querySelector('canvas').setAttribute('aria-label',wagering||paired&&['ready','reading','review'].includes(screen)?'Original glass on the left, new pour on the right.':'The little cask. Drag to turn it.')
    const page={choose,resting,ready:waiting,reading:reveal,bottle,kept,sources:list,shelf,book:journal,post,
      pair:()=>table.plan(menu,picked,test,invited?mentors[partner]:null),review:()=>table.result(watch,true),
      challenge:()=>family.challenge(draft,test,hint,blind),
      settle:()=>family.settle(watch,false),recount:()=>family.settle(watch,true),
      empty:()=>title('No beer to draw','Fill a barrel in your brewery, then come back for a free sample.')+gold('close','Return')}
    dialog.querySelector('.little-content').innerHTML=page[screen]()
    dialog.querySelector('.little-error').textContent=problem
    if(!isList)paint()
    dialog.scrollTop=0
    dialog.querySelector('.little-panel').scrollTop=0
    dialog.querySelector('h2')?.focus({preventScroll:true})
  }
  function draw(){
    if(pouring||screen!=='ready')return
    pouring=true
    play('pour')
    const stream=dialog.querySelector('[data-little="draw"]')
    stream.textContent='Pouring…'
    stream.disabled=true
    const start=performance.now(),duration=moving()&&!matchMedia('(prefers-reduced-motion: reduce)').matches?1550:0
    function pour(t){
      const u=duration?offset((t-start)/duration):1
      paint(.88*offset((u-.08)/.84),u<.91)
      if(u<1){frame=requestAnimationFrame(pour);return}
      pouring=false
      if(update(()=>drawDawn(watch,now()))){
        play(watch.vat.bloom?'release':'discovery');render()
      }else render()
    }
    pour(start)
  }
  function reminder(){
    if(!watch.waiting||test)return
    // A local, opt-in file. No calendars, web push or contacts are accessed.
    const date=n=>new Date(n).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')
    const due=watch.waiting.due
    const link=new URL(location.href)
    link.hash='night-cellar';link.search=''
    const file=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Coolship//Night cellar//EN','BEGIN:VEVENT',
      'UID:coolship-'+watch.started+'-'+watch.vat.step+'@cellar','DTSTAMP:'+date(Date.now()),
      'DTSTART:'+date(due),'DURATION:PT10M','SUMMARY:Coolship - Taste cask '+digits(watch.id),
      'DESCRIPTION:Your sample will wait. Open in the same browser.','URL:'+link.href,'END:VEVENT','END:VCALENDAR',''].join('\r\n')
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([file],{type:'text/calendar;charset=utf-8'}))
    a.download='Coolship-'+digits(watch.id)+'.ics'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  function act(action){
    const [id,val]=action.split(':')
    const i=Number(val)
    if(screen==='orchard'){if(id==='lea')orchard.act(val);return}
    if(id==='fruit'&&screen==='kept'&&!test&&fruitful(watch)){orchardVisit(false,false,fruitful(watch));return}
    if(screen==='mix'){if(id==='mix')pours.act(val);return}
    if(id==='keepsake'&&!round&&!test&&screen==='reading'){
      const showPage=soloPage()
      if(showPage){
        const returnTo=back
        close(false)
        showPage(returnTo)
      }else render()
      return
    }
    if(id==='close'||id==='rounds'){close();return}
    if(id==='trial'&&screen==='kept'){startMix();return}
    if(pouring)return
    if(id==='hunch'&&round?.demo&&screen==='ready'){
      predict(watch,i,watch.waiting.at)
      play('measure');render()
    }else if(id==='oak'&&screen==='choose'){
      if(update(()=>layDown(watch,i,now()))){play('uncork');render()}
    }else if(id==='demo')demo()
    else if(id==='fair'&&screen==='choose'&&test){
      watch=demoBottle()
      startMix(true)
    }
    else if(id==='pair'&&screen==='kept'&&(test||!book.active)){
      plan()
    }else if(id==='invite'&&screen==='pair'&&(test||!book.active)){
      challenge(invited?partner:watch.lesson?.person??2)
    }else if(id==='guest'&&screen==='challenge'&&i!==partner){
      play('open');challenge(i)
    }else if(id==='plan'&&screen==='challenge'){
      invited=true;render('pair')
    }else if(id==='solo'&&screen==='pair'){
      invited=false;render('pair')
    }else if(id==='hint'&&screen==='challenge'&&draft.lesson.count){
      hint=!hint;play('open');render('challenge')
    }else if(id==='blind'&&screen==='challenge'&&draft.lesson.count>=2){
      blind=!blind;hint=false;draft.lesson.player=null;play('open');render('challenge')
    }else if(id==='bet'&&screen==='challenge'&&['new','old'].includes(val)){
      // A draft has no deadline. The next local dawn is set on confirmation.
      draft.lesson.player=val;play('measure');render('challenge')
    }else if(id==='commit'&&screen==='challenge'&&(test||!book.active)){
      commit()
    }else if(id==='serve'&&screen==='settle'){
      if(update(()=>{watch.lesson.seen=true;return true})){play('open');render()}
    }else if(id==='recount'&&screen==='review'&&watch.lesson){
      render('recount')
    }else if(id==='rematch'&&(screen==='post'||screen==='kept')&&(test||!book.active)){
      rematch()
    }else if(id==='retry'&&test&&reference){
      watch=reference;plan()
    }else if(id==='swap'&&screen==='pair'&&menu[i]){
      picked=i;play('measure');render('pair')
    }else if(id==='lay-pair'&&screen==='pair'&&(test||!book.active)){
      reference=test?watch:null
      if(update(()=>{
        const next=startPair(watch,menu[picked],now(),pears())
        if(!next)return false
        watch=next
        return true
      })){bottlesOpen=false;play('uncork');render()}
    }else if(id==='pick'&&screen==='reading'&&watch.pair&&['old','new'].includes(val)){
      if(update(()=>{watch.favorite=val;return true})){play('measure');render()}
    }else if(id==='review'&&['kept','recount'].includes(screen)&&watch.pair)render('review')
    else if(id==='guess'){
      if(update(()=>predict(watch,i,now()))){play('measure');render()}
      else render()
    }else if(id==='draw')draw()
    else if(id==='jump'&&test&&watch.waiting){
      clock=watch.waiting.due;play('advance');render()
    }else if(id==='read'){
      if(update(()=>{watch.reading=false;return true})){play('open');render()}
    }else if(id==='seal'&&screen==='bottle'){
      const input=dialog.querySelector('input')
      if(!input.value.trim()){input.focus();error('Give this beer a name first.');return}
      if(update(()=>seal(watch,input.value,now()))){
        if(test&&watch.lesson)practiceFamily=rememberLesson(practiceFamily,watch)
        play('release');render()
      }
    }else if(id==='practice'){rehearse();render()}
    else if(id==='live'||id==='home'){
      if(test&&id==='home'){render();return}
      test=false;problem='';refresh();reload();render()
    }else if(id==='shelf'){render('shelf')}
    else if(id==='item'&&book.shelf[i]){bottlesOpen=true;watch=book.shelf[i];if(selecting)startMix();else render()}
    else if(id==='sources'){
      if(!test&&book.active){reload();render();return}
      render('sources')
    }else if(id==='source'){
      if(!test&&book.active){reload();render();return}
      bottlesOpen=false;watch=source(i);render()
    }else if(id==='book')render('book')
    else if(id==='post'){play('open');render('post')}
    else if(id==='back')render()
    else if(id==='tray'){close(false);visitTray()}
    else if(id==='remind')reminder()
  }
  dialog.addEventListener('input',e=>{if(e.target.tagName==='INPUT')paint()})
  // A short tap on the cask draws the morning glass. A drag turns it.
  let touch
  dialog.addEventListener('pointerdown',e=>{
    touch=(dialog.dataset.lea==='taste'||screen==='challenge'||screen==='ready'||screen==='reading'&&watch.pair)&&e.target.tagName==='CANVAS'&&e.isPrimary?{x:e.clientX,y:e.clientY,id:e.pointerId}:null
  })
  dialog.addEventListener('pointermove',e=>{
    if(touch&&Math.hypot(e.clientX-touch.x,e.clientY-touch.y)>9)touch=null
  })
  dialog.addEventListener('pointerup',e=>{
    if(touch&&touch.id===e.pointerId&&e.target.tagName==='CANVAS'){
      if(screen==='orchard'&&dialog.dataset.lea==='taste')orchard.act('taste')
      else if(screen==='ready')draw()
      else if(screen==='reading'||screen==='challenge'){
        const r=e.target.getBoundingClientRect()
        act((screen==='reading'?'pick:':'bet:')+(e.clientX<r.left+r.width/2?'old':'new'))
      }
    }
    touch=null
  })
  dialog.addEventListener('click',e=>{
    const target=e.target.closest('[data-little]')
    if(target)act(target.dataset.little)
  })
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()})
  window.addEventListener('keydown',e=>{
    if(!dialog.open)return
    e.stopImmediatePropagation()
    if(e.key==='Escape'){e.preventDefault();close()}
    else if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();act('seal')}
  },true)
  refresh()
  return {open,close,name,describe,ready,refresh,get due(){return openStatus()==='ready'},get active(){return dialog.open},
    get latest(){return book.shelf[0]},
    get fruit(){return fruitList().length},get bottles(){return count()},get started(){return !!(book.active||count())}}
}
