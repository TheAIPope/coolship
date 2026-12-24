// The visitor and the personal night cask share a civil dawn, never stock
// or progress. A rehearsal has neither access to a save nor a real alarm.
import {caseStill} from './last-case-art.js'
import {birthdayCellar} from './last-case-demo.js'
import {quoteCase,sellCase,caseState,settleCase} from './last-case.js'
import {nextDawn} from './night-watch.js'
import {brews} from './sim.js'
import './louise.css'

const stamp=t=>new Date(t).toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
const no=n=>String(n).padStart(2,'0')
const title=t=>'<h2 tabindex="-1">'+t+'</h2>'
const words=t=>'<p>'+t+'</p>'
const line=t=>'<small>'+t+'</small>'
const btn=(a,t,cls='')=>'<button type="button" data-case="'+a+'" class="'+cls+'">'+t+'</button>'
const lead=(a,t)=>btn(a,t,'gold')
const more=(a,t)=>btn(a,t,'lc-quiet')
const letter=t=>'<div class="lc-paper">'+words('“'+t+'”')+'<i>Louise Maes</i></div>'
const offers=s=>(s.lots??[]).map((_,i)=>quoteCase(s,i)).filter(Boolean)
const face=(hold,phase)=>hold?(phase==='ready'?'dawn':phase==='done'?'shared':'held'):phase==='done'?'memory':'sold'
const renown=n=>n?' +'+n+' reputation':''
const target=brews[1].cost*2

// Scars in the cork remain in the same places when the player turns it.
function cork(canvas,number){
  const c=canvas.getContext('2d')
  c.clearRect(0,0,256,256)
  c.save();c.translate(128,128);c.rotate(-.18)
  let seed=1514
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const disc=(r,color,y=0)=>{
    c.beginPath();c.arc(0,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()
  }
  const side=c.createLinearGradient(-125,0,125,0)
  for(const [i,col] of ['#31190b','#a67441','#503018','#2b150d'].entries())side.addColorStop(i/3,col)
  disc(116,side,10)
  c.translate(0,-5)
  const skin=c.createRadialGradient(-44,-52,12,-14,-12,142)
  skin.addColorStop(0,'#ffde9d');skin.addColorStop(.79,'#d7a767');skin.addColorStop(1,'#70412a')
  disc(116,skin);c.clip()
  for(let i=0;i<5300;i++){
    c.fillStyle=rand()<.7?'#53230433':'#fff7c935'
    c.fillRect(rand()*236-118,rand()*236-118,.65+rand()**6*12,.65+rand()*2.5)
  }
  for(let i=0;i<90;i++){
    c.fillStyle='#4e210a68'
    c.beginPath();c.ellipse(rand()*220-110,rand()*220-110,1+rand()*5,1+rand()*1.5,rand()*.3,0,7);c.fill()
  }
  const ink=number?'#59251a':'#81251d'
  c.strokeStyle=ink;c.lineWidth=4
  for(const r of [98,89]){c.beginPath();c.arc(0,0,r,0,7);c.stroke()}
  c.fillStyle=ink;c.textAlign='center'
  c.font=number?'bold 24px Georgia':'bold 28px Georgia'
  c.fillText(number?'OAK':'DE',0,-36)
  c.font=number?'bold 98px Georgia':'bold 46px Georgia'
  c.fillText(number?no(number):'SMET',0,number?48:18,146)
  if(!number){c.font='22px Georgia';c.fillText('BRASSERIE',0,52)}
  c.restore()
}

export function louise({game,esc,row,icon,money,play,close,stopWalk,moving,fresh,commit,exitDemo,refreshBadge,visitTable,lesson,openLesson}){
  const dialog=document.createElement('dialog')
  dialog.id='last-case'
  dialog.setAttribute('aria-labelledby','case-title')
  document.body.appendChild(dialog)
  const el=q=>dialog.querySelector(q)
  let farm,still,practice=false,clock,mode,current,choices,held,last,alarm,watched,round
  const now=()=>practice?clock:Date.now()
  const visit=()=>caseState(farm,now())
  const available=()=>practice||farm===game()&&fresh(farm)
  function wake(){
    if(document.hidden)return
    const r=caseState(game())
    if(r?.phase==='waiting')alarmFor(game())
    if(!practice&&dialog.open&&mode==='waiting'&&farm===game()&&r?.phase==='ready')render('ready')
    if(r?.phase==='ready'&&watched!==r.ticket){
      watched=r.ticket
      refreshBadge()
    }
  }
  function alarmFor(s){
    clearTimeout(alarm)
    const state=caseState(s)
    if(state?.phase==='waiting'){
      watched=null
      alarm=setTimeout(wake,Math.min(93600000,state.due-Date.now()+75))
    }
    return state?.phase==='ready'?state:null
  }
  window.addEventListener('pageshow',wake)
  document.addEventListener('visibilitychange',wake)

  function link(place,index){
    const s=game(),r=caseState(s)
    if(index!=null){
      const q=quoteCase(s,index)
      return q?row('case-lot:'+index,'A request from Louise','Choose who gets the last six bottles',icon('mail')):''
    }
    if(r&&r.phase!=='done')return row('case-visit',
      r.phase==='ready'?(r.hold?'Louise is here':'A letter from Louise'):(r.hold?'Six for Louise':'Louise’s reply'),
      esc(r.label)+' · '+(r.phase==='ready'?(r.hold?'Hand over the case':'Open her note'):stamp(r.due)),icon(r.phase==='ready'?'mail':'moon'),'supper-call')
    if(place==='journal')return r?row('case-visit','Louise’s keepsake',esc(r.label)+' · '+(r.hold?'Six for the birthday table':'The empty place'),icon('mail')):''
    if(offers(s).length)return row('case-offer','Louise’s last case','An old cork and a birthday request',icon('mail'),'supper-call')
    return ''
  }
  function leave(landing=true){
    if(!dialog.open)return
    const direct=practice&&location.hash==='#last-case'
    still?.dispose();still=null
    dialog.close()
    dialog.replaceChildren()
    document.body.classList.remove('tending-night')
    practice=false;farm=null;choices=null;current=null
    const returnTo=round?.back
    round=null
    if(returnTo&&landing)returnTo()
    else if(direct&&landing)exitDemo()
    else refreshBadge()
  }
  function open(kind,index,rounds){
    if(dialog.open)return
    round=rounds
    practice=kind==='demo'||!!round?.demo
    clock=round?.demo?.now??Date.now()
    farm=round?.demo?.farm??(practice?birthdayCellar():game())
    const r=visit()
    const returning=kind==='visit'&&r
    if(!returning){
      choices=offers(farm)
      current=index==null?choices[0]:choices.find(q=>q.index===index)
      if(!current)throw Error('Check the bottle room for a ripe vintage.')
    }
    last=null
    stopWalk()
    // Keep the caller's dialog underneath. A rehearsal closes back onto
    // the unchanged rack. A real transaction closes stale rack controls.
    document.body.classList.add('tending-night')
    dialog.innerHTML='<div class="lc-frame">'+
      '<div class="lc-bar"><b id="case-title">'+icon('mail')+' Louise’s last case</b>'+line(practice?'Rehearsal':'Bottle room')+
      '<button type="button" class="lc-close" data-case="close" aria-label="Close visit">×</button></div>'+
      '<div class="lc-stage"><div class="lc-label"></div><canvas class="lc-still"></canvas>'+
      '<button type="button" data-case="cork" class="lc-cork"><canvas width="256" height="256"></canvas></button></div>'+
      '<div class="lc-bottom"><div class="lc-body"></div><div class="lc-warn" role="alert"></div></div></div>'
    dialog.showModal()
    still=caseStill(el('.lc-still'),{onTap:touch,moving:moving()})
    render(returning?r.phase:'letter')
  }
  const holdPay=q=>line(money(q.thanks)+' at dawn')+(q.rep?line(renown(q.rep)):'')
  const recall=q=>q.number?'Oak '+no(q.number):'Family cellar'
  function note(q){
    const origin=esc(q.guestLabel)
    const opening=farm.lastCase?.hold?'Adèle still has the cork from “':farm.lastCase?'This year I’m ahead of the wagon! Adèle kept the cork from “':'My sister Adèle saved the cork from “'
    return title('A cork in the envelope')+
      letter(opening+origin+'”'+(q.dish?' after our '+esc(q.dish.toLowerCase()):'')+'. Could you spare six bottles '+(q.guestNumber?'from the same oak':'that might remind her of it')+' for her birthday?')+
      lead('turn',q.guestNumber?'Turn over the cork':'Read the old label')+
      (practice?line('A practice visit. Your own bottles stay safe.'):'')
  }
  function choose(q){
    const ids=q.guestNumbers.map(no)
    const labels=choices.map(v=>btn('pick-'+v.index,'<b>'+esc(v.label)+'</b>'+line(recall(v)+' · '+v.year),'lc-choice')).join('')
    const question=ids.length&&!choices.some(v=>v.connection)?'That barrel is missing from the rack. Would another do?':
      ids.length>1?'Can you find one of her old barrels?':
      choices.length>1?'Which vintage would you offer her?':q.connection?'Your vintage came from the same oak.':'Would this one bring back the memory?'
    return title(ids.length>1?'Oaks '+ids.join(' · '):ids.length?'She kept cork '+ids[0]:'The ink has faded')+
      words(question)+'<div class="lc-options">'+labels+'</div>'+line('Tap a name to compare. No sale yet.')
  }
  function decide(q){
    const subtitle=q.connection?'That’s her oak':q.guestNumber?'A different oak':'A new vintage'
    const tasting=q.fruit?q.lot.style+' · '+q.fruit:q.lot.notes?.split('.')[0]||q.lot.style
    return title(subtitle)+words(esc(tasting)+'. A merchant wants all '+q.bottles+' bottles.')+
      '<div class="lc-options">'+
      btn('hold','<b>Save six</b>'+line(money(q.now)+' now')+holdPay(q),'lc-choice')+
      btn('sell','<b>Sell them all</b>'+line(money(q.full)+' now')+line('No case for Louise'),'lc-choice')+'</div>'+
      (practice?line('You have '+money(farm.cash)+'. Two barrels cost '+money(target)+'. Either sale gets you to '+(farm.rep+q.lot.rep)+' reputation. The café wants 10.'):'')+
      (choices.length>1?more('choose','Try the other vintage'):'')
  }
  function check(q){
    const immediate=held?q.now:q.full
    const after=farm.cash+immediate
    const prompt=held?'Sell '+(q.bottles-6)+' bottles and tie the last six with Louise’s ribbon?':'The merchant takes all '+q.bottles+' bottles. This vintage will be gone for good.'
    const rest=held?'Louise pays '+money(q.thanks)+' at '+(practice?'dawn':esc(stamp(nextDawn(Date.now()))))+
      (q.rep?' and brings'+renown(q.rep):'')+'.':'Louise will get your answer at dawn.'
    const impact=after>=target?'Enough for two barrels tonight.':money(target-after)+' short of two barrels tonight.'
    return title(held?'Six for Adèle':'One last sale')+words(prompt)+
      '<div class="lc-till"><span>Cash after sale</span><b>'+money(after)+'</b></div>'+
      line((practice?impact+' ':'')+rest)+lead('confirm',held?'Save six · Sell '+(q.bottles-6)+' for '+money(immediate):'Sell all '+q.bottles+' for '+money(immediate))+more('back','Change my mind')
  }
  function waiting(r){
    return title(r.hold?'The ribbon is tied':'The wagon has gone')+
      words(r.hold?'Six bottles are waiting for Louise.':'The merchant bought the whole vintage. Louise will write back.')+
      '<div class="lc-till"><span>'+(r.bottles-(r.hold?6:0))+' sold</span><b>+'+money(r.now)+'</b></div>'+
      (practice?lead('dawn','Skip to dawn')+line('Rehearsal only · Your night cask stays on its own clock.'):
        line(esc(stamp(r.due))+' local time · Visit Market then or any time later.')+lead('close','Back to the cellar'))
  }
  function dawn(r){
    return title(r.hold?'Louise at the door':'A folded letter')+
      (r.hold?letter('I brought the basket. Adèle thinks I’m out buying bread. Shall I take those six?'):
        words('Louise heard the last case went to the merchant. A note has arrived with her sister’s cork.'))+
      lead('give',r.hold?'Hand over six · '+money(r.thanks):'Open Louise’s note')+
      (r.hold&&r.rep?line('A thank-you from Louise ·'+renown(r.rep)):'')
  }
  function memory(r){
    const name=esc(r.label),old=esc(r.guestLabel)
    const mixed=r.hold&&r.connection&&r.guestNumbers?.length>1&&r.guestNumbers[0]!==r.number
    const reply=mixed?'She found '+no(r.number)+' in the margin of her old blending notes. Both labels are on the same page now.':r.hold?r.connection?
      'She saw the '+no(r.number)+' and went straight to the drawer for her old cork. Now she’s got a pair.':
      'She wrote “'+name+'” under “'+old+'” in my recipe book. I suppose I’ll have to make room for a third.':
      'I know you have a brewery to keep open. I saved the label from “'+name+'”. Next time I’ll get there before the wagon.'
    const budget=practice&&!round?(farm.cash>=target?'Two winter barrels funded.':money(target-farm.cash)+' short of two winter barrels.'):''
    const recap=practice&&last?line('Last time · '+esc(last.label)+' · '+money(last.cash)+' · '+last.rep+' reputation'):''
    return title(r.hold?'The birthday table':'She kept the cork')+letter(reply)+
      '<div class="lc-till"><span>'+(practice?money(farm.cash)+' in hand':money(r.now+r.thanks)+' total')+'</span><b>'+
      (practice?farm.rep+' reputation':r.hold&&r.rep?'+'+r.rep+' reputation':r.bottles+' sold')+'</b></div>'+
      (r.visitor||budget?line(esc([r.visitor,budget].filter(Boolean).join(' '))):'')+recap+
      (round?.demo?lead('close','Back to the table'):practice?'<div class="lc-options">'+btn('retry','Try again')+lead('close','Finish')+'</div>':
        (farm.guidance?'':r.hold&&lesson()?lead('heir','Pass on this recipe')+more('table','Visit Louise’s table'):lead('table','Visit Louise’s table'))+more('close',round?'Back to the table':'Back to the cellar'))
  }
  function render(next){
    mode=next
    const record=['ready','waiting','done'].includes(mode)
    const q=record?visit():current
    if(!q)return leave()
    if(record)mode=q.phase
    const phase=record?face(q.hold,q.phase):mode==='check'?(held?'held':'sold'):'offer'
    dialog.dataset.view=mode
    dialog.dataset.light=mode==='ready'||mode==='done'?'day':'night'
    const unread=mode==='letter'
    const number=unread?null:q.guestNumbers?.[0]??q.guestNumber
    const original=unread||mode==='choose'
    const pin=el('.lc-cork')
    pin.disabled=!original
    pin.setAttribute('aria-label',unread?'Turn over Louise’s cork':mode==='choose'?'Read Louise’s request again':number?'Cork from oak '+no(number):'Family cork')
    cork(pin.querySelector('canvas'),number)
    el('.lc-label').innerHTML=unread?line('The bottle room')+'<strong>One last case</strong>':
      mode==='choose'?line('From her recipe book')+'<strong>'+esc(q.guestLabel)+'</strong>':
      line(recall(q)+' · '+q.year)+'<strong>'+esc(q.label)+'</strong>'
    el('.lc-body').innerHTML=({letter:note,choose,decide,check,waiting,ready:dawn,done:memory})[mode](q)
    el('.lc-warn').textContent=''
    // First show her saved label, never the first candidate's oak by accident.
    const display=original?{label:q.guestLabel,number,year:1900+Math.floor((q.guest.bottled??q.guest.turn)/4),phase:unread?'offer':'memory'}:
      {label:q.label,fruit:q.fruit,number:q.number,year:q.year,phase}
    el('.lc-still').setAttribute('aria-label',display.label+'. Drag to turn the case.')
    still.update(display)
    el('h2')?.focus({preventScroll:true})
    el('.lc-bottom').scrollTop=0
    dialog.scrollTop=0
  }
  function touch(){
    if(mode==='letter')action('turn')
    else if(mode==='choose')action('cork')
    else if(mode==='decide')action('hold')
    else if(mode==='ready')action('give')
  }
  function action(id){
    if(!dialog.open)return
    if(id==='close')return leave()
    try{
      if(!available())throw Error('Your brewery changed. Reload before using this case.')
      if(id==='heir'&&!practice&&mode==='done'&&lesson()){
        leave(false)
        return openLesson()
      }
      if(id==='table'&&!practice&&mode==='done'){
        leave(false)
        return visitTable()
      }
      if(mode==='letter'&&(id==='cork'||id==='turn')){
        play('uncork')
        render('choose')
        if(moving())el('.lc-cork').animate([{transform:'rotateY(95deg)'},{transform:'rotateY(0)'}],{duration:420,easing:'ease-out'})
      }else if(mode==='choose'&&id==='cork'){
        play('open');render('letter')
      }else if(mode==='choose'&&id.startsWith('pick-')){
        const q=choices.find(v=>v.index===Number(id.slice(5)))
        if(q){current=q;play(q.connection?'discovery':'clink');render('decide')}
      }else if(mode==='decide'&&id==='choose'){
        render('choose')
      }else if(mode==='decide'&&(id==='hold'||id==='sell')){
        held=id==='hold'
        play('measure');render('check')
      }else if(mode==='check'&&id==='back')render('decide')
      else if(mode==='check'&&id==='confirm'){
        sellCase(farm,current.ticket,held,now())
        if(!practice){close();commit()}
        play('release');render('waiting')
      }else if(mode==='waiting'&&id==='dawn'&&practice){
        clock=visit().due
        play('door');render('ready')
      }else if(mode==='ready'&&id==='give'){
        settleCase(farm,visit().ticket,now())
        if(!practice){close();commit()}
        play('clink');render('done')
      }else if(mode==='done'&&id==='retry'&&practice){
        last={label:visit().label,cash:farm.cash,rep:farm.rep}
        farm=birthdayCellar()
        choices=offers(farm);current=choices[0]
        render('choose')
      }
    }catch(e){
      if(e instanceof ReferenceError||e instanceof TypeError)throw e
      el('.lc-warn').textContent=e.message
    }
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();leave()})
  dialog.addEventListener('click',e=>{
    const b=e.target.closest('button[data-case]')
    if(b&&!b.disabled)action(b.dataset.case)
  })
  return {get active(){return dialog.open},leave,link,alarmFor,morning:r=>open('visit',null,r),actions:{
    'case-demo':()=>open('demo'),'case-offer':()=>open('offer'),'case-visit':()=>open('visit'),'case-lot':index=>open('offer',index)
  }}
}
