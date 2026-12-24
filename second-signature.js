// The samples are a family conversation. The real bench alone can sell them.
import {heirOffer,heirTrial,heirGoal,heirState,sealHeir,finishHeir,heirMatch,heirDemo} from './heirloom.js'
import {heirStill} from './heir-art.js'
import {portrait} from './medallion.js'
import {founders} from './house.js'
import './second-signature.css'

const oak=n=>String(n).padStart(2,'0')
const stamp=time=>new Date(time).toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
const leftCount=pours=>pours.filter(x=>x===0).length
const recipe=n=>Array.from({length:4},(_,i)=>i<n?0:1)
const range=[
  ['Gentler bite','Brighter bite'],['Less earthy','More earthy'],['Less fruit','More fruit'],
  ['Less oak','More oak'],['Less sweet','More sweetness'],['Softer finish','Drier finish'],['Simpler finish','More depth']
]
const trait=['Acidity','Funk','Fruit','Oak','Sweetness','Dryness','Depth']
const aim=q=>range[q.twist.index][Number(q.twist.up)]
const byId=(id,html)=>'<span class="sg-person">'+portrait(id??9)+'<span>'+html+'</span></span>'
const heading=html=>'<h2 tabindex="-1">'+html+'</h2>'
const small=html=>'<small>'+html+'</small>'
const btn=(id,html,cls='',disabled=false)=>'<button type="button" class="'+cls+'" data-sig="'+id+'"'+(disabled?' disabled':'')+'>'+html+'</button>'
const main=(id,html)=>btn(id,html,'gold')
const quiet=(id,html)=>btn(id,html,'sg-quiet')
const duet=(a,b)=>'<div class="sg-pair">'+a+b+'</div>'
const caption=(a,b)=>'<strong>'+a+'</strong>'+small(b)
const pips=(q,pours)=>'<div class="sg-pips" aria-label="'+pours.length+' of 4 measures">'+
  Array.from({length:4},(_,i)=>'<span class="sg-pip'+(i<pours.length?' sg-side'+pours[i]:'')+'">'+
  (i<pours.length?oak((pours[i]===0?q.left:q.right).number):'')+'</span>').join('')+'</div>'
const proportions=(q,n)=>[n?n+' × '+oak(q.left.number):'',n<4?(4-n)+' × '+oak(q.right.number):''].filter(Boolean).join(' + ')

export function secondSignature({game,row,esc,play,icon,moving,close,commit,stopWalk,fresh,refreshBadge,exitDemo,review}){
  const dialog=document.createElement('dialog')
  dialog.id='signature-room'
  dialog.setAttribute('aria-labelledby','sg-name')
  document.body.appendChild(dialog)
  let farm,practice,clock,mode,still,q,who,goal,pours,hint,other,previous,archive,alarm,round
  const get=selector=>dialog.querySelector(selector)
  const now=()=>practice?clock:Date.now()
  const record=()=>archive??heirState(farm,now())
  const person=(id,name,text)=>byId(id,small(esc(name))+'“'+text+'”')
  const canChange=()=>practice||game()===farm&&fresh(farm)
  const glass=()=>q[other?'maker':'heir']
  // When the maker and heir agree, the maker also shows the other promise.
  const compareCount=()=>leftCount(q.pours)===q.best?heirGoal(q,q.goal==='echo'?'twist':'echo'):q.best
  function wake(){
    if(document.hidden)return
    const r=heirState(game())
    if(r?.phase==='waiting')alarmFor(game())
    if(r?.phase!=='ready')return
    if(dialog.open&&!practice&&mode==='waiting'&&farm===game())render('ready')
    refreshBadge()
  }
  function alarmFor(s){
    clearTimeout(alarm)
    const r=heirState(s)
    if(r?.phase==='waiting')alarm=setTimeout(wake,Math.min(93600000,Math.max(0,r.due-Date.now())+100))
    return r?.phase==='ready'?r:null
  }
  window.addEventListener('pageshow',wake)
  document.addEventListener('visibilitychange',wake)

  function link(place){
    const s=game(),r=heirState(s)
    const demo=place==='family'?row('signature-demo','The second signature','Rehearse a family blend with Red Bell',icon('blend')):''
    if(r&&r.phase!=='done'){
      return row('signature-open',r.phase==='ready'?'Taste with '+esc(r.maker):esc(r.heir)+' signed the recipe',
        esc(r.label)+' · '+(r.phase==='ready'?'The two glasses are ready':stamp(r.due)),icon('mail'),'supper-call')+demo
    }
    const offer=heirOffer(s)
    const invitation=offer?row('signature-start','Pass on '+esc(offer.label),esc(offer.maker)+' has a cork for the family',icon('mail'),'supper-call'):''
    const memory=r?row('signature-open',esc(r.heir)+' &amp; '+esc(r.maker),esc(r.label)+' · Two signatures',icon('journal')):''
    return invitation+memory+demo
  }
  function leave(landing=true){
    if(!dialog.open)return
    const direct=practice&&location.hash==='#second-signature'
    still?.dispose()
    dialog.close()
    dialog.replaceChildren()
    document.body.classList.remove('tending-night')
    still=archive=farm=q=previous=null
    practice=false
    const returnTo=round?.back
    round=null
    if(returnTo&&landing)returnTo()
    else if(direct&&landing)exitDemo()
    else refreshBadge()
  }
  function start(kind,index,rounds){
    if(dialog.open)return
    round=rounds
    practice=kind==='demo'||!!round?.demo
    clock=round?.demo?.now??Date.now()
    farm=round?.demo?.farm??(practice?heirDemo():game())
    archive=kind==='archive'?farm.releases[index]?.heirloom:null
    const saved=kind==='open'||kind==='archive'
    q=saved?record():heirOffer(farm)
    if(!q)throw Error('This lesson needs a familiar bottle and two stocked casks.')
    who=null;previous=null;pours=[];other=false;hint=false;goal=null
    stopWalk()
    document.body.classList.add('tending-night')
    dialog.innerHTML='<div class="sg-frame">'+
      '<div class="sg-top"><b id="sg-name">'+icon('journal')+' The second signature</b>'+small(practice?'Rehearsal':'Family')+
      '<button type="button" aria-label="Close lesson" data-sig="close">×</button></div>'+
      '<div class="sg-table"><div class="sg-bottle"></div><canvas class="sg-art" aria-label="Two cask samples and a tasting glass. Drag to turn."></canvas></div>'+
      '<div class="sg-panel"><div class="sg-body"></div><div class="sg-error" role="alert"></div></div></div>'
    dialog.showModal()
    still=heirStill(get('.sg-art'),{onTap:tap,moving:moving()})
    render(saved?(archive?'done':q.phase):'letter')
  }
  function letter(){
    const memory=q.source==='case'?'Louise kept this cork from Adèle’s birthday.':'Louise kept this cork after supper.'
    const people=q.heirs.map(p=>btn('heir-'+p.id,byId(p.id,caption(esc(p.name),founders[p.id]?.role||'Family')),'sg-opt')).join('')
    return '<div class="sg-paper">'+person(q.makerId,q.maker,memory+' She wants another bottle. Who’ll sign the next one with me?')+'</div>'+
      heading('Who takes the next pour?')+'<div class="sg-pair">'+people+'</div>'+
      small(practice?'Try four pours. Your cellar stays untouched.':'They earn the experience. Your stock stays untouched.')
  }
  function choose(){
    const request=q.number?'She remembers barrel '+oak(q.number)+'. ':'She remembers the old bottle. '
    const voice=who.id===2?'Do I follow your recipe, or let her taste something of mine?':
      who.id===1?'How much of the old glass do we keep?':'Should I try it my way this time?'
    return person(who.id,who.name,request+voice)+heading('Choose a promise')+
      duet(btn('echo',caption('Stay close','Match the old glass'),'sg-opt'),
           btn('twist',caption('Make it mine',aim(q)+' · Use both'),'sg-opt'))+quiet('letter','Change apprentice')
  }
  function flavour(b,otherBarrel){
    if(b.fruit&&b.fruit!==otherBarrel.fruit)return esc(b.fruit)
    const i=q.twist.index
    if(b.profile[i]!==otherBarrel.profile[i])return range[i][Number(b.profile[i]>otherBarrel.profile[i])]
    return esc(b.fruit||b.name)
  }
  function coaching(){
    const n=pours.length,ideal=heirGoal(q,goal),used=leftCount(pours)
    const a=oak(q.left.number),b=oak(q.right.number)
    const source=q.number===q.left.number||q.number===q.right.number
    if(hint){
      if(goal==='echo'&&n===4&&heirTrial(farm,q,pours).fit===heirTrial(farm,q,recipe(ideal)).fit){
        return person(q.makerId,q.maker,'That’s as close as these two barrels can get. I’d sign it.')
      }
      const more=used>ideal?b:n-used>4-ideal?a:ideal-used>=4-ideal-(n-used)?a:b
      const clue=!n&&source?'The beer has aged. Trust your tongue more than the number. ':''
      const advice=used>ideal||n-used>4-ideal?'I’d swap a pour of '+(more===a?b:a)+' for '+more+'.':
        n===4?'That’s the balance I had in mind.':n===3?'I’d finish with '+more+'.':'I’d try '+more+' next.'
      return person(q.makerId,q.maker,clue+advice)
    }
    if(!n)return person(who.id,who.name,goal==='twist'?'I’ll use both casks. How do I get '+aim(q).toLowerCase()+' without losing the old flavour?':
      source?'The beer has aged since that cork was pulled. Which pours bring it closest now?':'I’ll have to find that old flavour in two different barrels.')
    const trial=heirTrial(farm,q,pours)
    const detail=esc(trial.notes?.split('.')[0]||trial.style)+'.'
    if(who.id===1&&n>=2&&n<4){
      const tally=used===n||used===0?'Every pour from one oak.':used===1&&n===2?'Equal measures so far.':'Two to one so far.'
      return person(who.id,who.name,tally+' '+detail)
    }
    const onTarget=goal==='echo'?trial.fit===heirTrial(farm,q,recipe(ideal)).fit:used===ideal
    const nudge=n===4?(onTarget?'I’ll put my name to that.':'Try a change or sign it as it is?'):goal==='twist'&&used*(n-used)===0?'I still need the other cask.':
      goal==='echo'?'Will Louise recognise it?':aim(q)+', but still familiar?'
    return person(who.id,who.name,detail+' '+nudge)
  }
  // Show the balance between the two samples rather than raw chemistry.
  function balance(){
    const trial=heirTrial(farm,q,pours)
    const echo=goal==='echo',i=q.twist.index
    const best=heirTrial(farm,q,recipe(heirGoal(q,goal)))
    const target=echo?best.fit:q.twist.target
    const endpoints=[q.left.profile[i],q.right.profile[i]]
    const lo=echo?0:Math.min(...endpoints),hi=echo?100:Math.max(...endpoints)
    const position=x=>5+90*(x-lo)/Math.max(1,hi-lo)
    const value=trial&&(echo?trial.fit:trial.profile[i])
    const reading=!trial?'Aim for gold':echo?value+'% · '+(value===target?'Closest':'Match'):
      target===value?'On the mark':value<target?'Below target':'Above target'
    return '<div class="sg-meter">'+small(reading)+'<span class="sg-scale" style="--goal:'+position(target)+'%">'+
      (trial?'<i style="left:'+position(value)+'%"></i>':'')+'</span></div>'
  }
  function measures(){
    if(pours.length<4)return pips(q,pours)
    const swap=pours.map((id,i)=>{
      const from=oak((id?q.right:q.left).number),to=oak((id?q.left:q.right).number)
      return '<button type="button" data-sig="swap-'+i+'" aria-label="Swap pour '+(i+1)+' from oak '+from+' to '+to+'"><span class="sg-pip sg-side'+id+'">'+from+'</span></button>'
    })
    return '<div class="sg-pips sg-swaps">'+swap.join('')+'</div>'
  }
  function mix(){
    const full=pours.length===4
    const measure=(b,other,i)=>btn('pour-'+i,caption('Pour '+oak(b.number),flavour(b,other)),'sg-opt sg-spout sg-side'+i,full)
    return '<div class="sg-track"><b>'+(full?'Tap to swap':(4-pours.length)+(pours.length===3?' pour left':' pours left'))+'</b>'+measures()+'</div>'+balance()+
      '<div class="sg-coach" aria-live="polite">'+coaching()+'</div>'+
      (full?main('sign','Sign as '+esc(who.name)+(practice?'':small('Taste from 5 a.m. local time'))):duet(measure(q.left,q.right,0),measure(q.right,q.left,1)))+
      '<div class="sg-tools">'+(pours.length?quiet('undo','Undo'):quiet('goals','Back'))+
      quiet('help',hint?'My glass':'Ask '+esc(q.maker))+
      (pours.length?quiet('clear','Start over'):'')+'</div>'
  }
  function waiting(){
    return heading(esc(q.heir)+' signed first')+
      person(q.makerId,q.maker,'I’ll try the same two casks before breakfast. Let’s compare our glasses in the morning.')+
      (practice?main('skip','Skip to dawn')+small('Only this rehearsal skips ahead. Your night cask stays on its own clock.'):
        small(stamp(q.due)+' local time · Come back to Family then or any time later.')+main('close','Back to the cellar'))
  }
  function ready(){
    return heading('Two glasses at dawn')+person(q.makerId,q.maker,
      'I made my glass without seeing your measures. Ready to taste them together?')+
      main('taste','Taste with '+esc(q.maker))+
      small(esc(q.heir)+' · '+proportions(q,leftCount(q.pours))+' · '+(q.goal==='echo'?'Stay close':aim(q)))
  }
  function summary(){
    const count=other?compareCount():leftCount(q.pours)
    const same=leftCount(q.pours)===q.best
    const chosen=other?heirTrial(farm,q,recipe(count)):q.trial
    const difference=Math.abs(q.best-leftCount(q.pours))
    const add=q.best>leftCount(q.pours)?q.left:q.right
    const replace=add===q.left?q.right:q.left
    const reply=other?(same?'We chose the same measures. Here’s my other try. '+esc(chosen.notes.split('.')[0])+'.':
      'I traded '+difference+' pour'+(difference===1?'':'s')+' of '+oak(replace.number)+' for '+oak(add.number)+'. '+esc(chosen.notes?.split('.')[0]||chosen.style)+'.'):
      q.success?(q.goal==='echo'?'That first sip took me straight back to Louise’s table.':aim(q)+', and I still know the beer. That’s your signature.'):
      q.goal==='twist'&&new Set(q.pours).size===1?'One cask spoke for the whole family. I wanted to hear them both.':
        'I’d leave a little more room for '+oak(add.number)+'. Let me show you my glass.'
    const name=esc(glass())
    const archived=archive||q
    const batch=!practice&&heirMatch(farm,archived)
    const i=q.twist.index
    const flavour=q.goal==='twist'
    const last=previous&&(flavour?trait[i]+' '+previous.trial.profile[i]:previous.trial.fit+'% match')
    const mark=practice&&previous?small('Last glass · '+proportions(previous,leftCount(previous.pours))+' · '+last):
      !practice&&!batch?small('The casks have changed. Your signed recipe stays in the book.'):''
    const score=flavour?trait[i]+' '+chosen.profile[i]+' · Target '+q.twist.target:
      chosen.fit+'% match · '+(chosen.fit===heirTrial(farm,q,recipe(q.echo)).fit?'Closest possible':esc(q.label))
    return '<div class="sg-recipe"><div><b>'+name+'’s glass</b>'+small(score)+'</div>'+pips(q,other?recipe(count):q.pours)+'</div>'+
      person(q.makerId,q.maker,reply)+mark+
      duet(btn('compare',other?'My glass':esc(q.maker)+'’s glass','sg-opt'),round?.demo?main('close','Back to the table'):practice?main('retry','Try again'):batch?main('bench','Review '+esc(q.heir)+'’s blend'):main('close',round?'Back to the table':'Close book'))+
      (round?.demo?'':practice?quiet('close','Finish rehearsal'):batch?small(farm.turn>q.turn?'The beer has aged. Review today’s 40 L before bottling.':'Review 40 L from today’s cellar before bottling.')+quiet('close',round?'Back to the table':'Back to cellar'):'')
  }
  // The card is copied from the signed glass, including former barrel
  // names. It stays readable after a refill, a renaming or a sale.
  function turnLabel(){
    const opened=get('.sg-keepsake')
    if(opened){
      opened.remove()
      get('.sg-bottle').hidden=false
      get('.sg-art').hidden=false
      get('.sg-hand').focus({preventScroll:true})
      play('close')
      return
    }
    const names=[q.left,q.right].map((b,i)=>{
      const count=q.pours.filter(v=>v===i).length
      return count?'<span class="sg-line"><b>'+count+' ×</b><span>Oak '+oak(b.number)+' · '+esc(b.name)+
        small([b.fruit?esc(b.fruit):'',b.age*3+' months'].filter(Boolean).join(' · '))+'</span></span>':''
    }).join('')
    const sign=mode==='done'?esc(q.maker):'…'
    const text=small(esc(q.heir)+'’s recipe · '+(1900+Math.floor(q.turn/4)))+
      '<span class="sg-print">'+icon('wheat')+'<strong>'+esc(q.label)+'</strong>'+icon('wheat')+'</span>'+
      small('After '+esc(q.maker)+'’s '+q.year+' bottle · Oak '+oak(q.number))+
      '<span class="sg-measures">'+names+'</span>'+
      '<span class="sg-names"><i>'+esc(q.heir)+'</i><i>'+sign+'</i></span>'+small('Back to the glass')
    get('.sg-table').insertAdjacentHTML('beforeend',btn('recipe',text,'sg-keepsake'))
    get('.sg-bottle').hidden=true
    get('.sg-art').hidden=true
    get('.sg-keepsake').focus({preventScroll:true})
    play('open')
  }
  function render(next,focus=true){
    get('.sg-keepsake')?.remove()
    get('.sg-bottle').hidden=false
    get('.sg-art').hidden=false
    mode=next
    const saved=['waiting','ready','done'].includes(mode)
    if(saved){
      q=record()
      if(!q)return leave()
      mode=archive?'done':q.phase
      goal=q.goal;pours=q.pours;who={name:q.heir,id:q.heirId}
    }
    const result=mode==='done'
    const mixing=mode==='mix'
    const stage=get('.sg-bottle')
    dialog.dataset.view=mode
    dialog.dataset.sky=mode==='ready'||result?'dawn':'dusk'
    const top=mode==='letter'?'Louise’s cork · '+q.year+(q.number?' · Oak '+oak(q.number):''):
      mixing?(goal==='twist'?'Use both casks':'The old recipe'):
      result?(q.success?'Promise kept':'A different finish')+(q.xp?' · '+esc(q.heir)+' +'+q.xp+' XP':''):mode==='waiting'?'The family recipe · '+q.year:esc(q.label)+' · '+q.year
    const name=mixing?(goal==='twist'?aim(q):'Match '+esc(q.label)):result?esc(q.label):
      mode==='goal'?esc(who.name)+'’s turn':mode==='ready'?'The family table':esc(q.label)
    stage.innerHTML=small(top)+'<strong>'+name+'</strong>'+
      (saved?btn('recipe','<i>'+esc(q.heir)+'</i><i>'+(result?esc(q.maker):'')+'</i><span>'+icon('journal')+' Recipe</span>','sg-hand'):'')
    get('.sg-body').innerHTML=({letter,goal:choose,mix,waiting,ready,done:summary})[mode]()
    const shown=other?recipe(compareCount()):pours
    still.update({left:q.left,right:q.right,pours:shown.slice(),maker:q.maker,heir:who?.name||'',
      phase:({letter:'letter',goal:'letter',mix:'mix',waiting:'seal',ready:'dawn',done:'book'})[mode]})
    if(mixing&&pours.length===4){
      // A fifth tap in the same spot must not sign an overnight recipe.
      const sign=get('[data-sig=sign]')
      sign.disabled=true
      setTimeout(()=>{sign.disabled=false},425)
    }
    get('.sg-error').textContent=''
    if(focus){
      get('h2')?.focus({preventScroll:true})
      get('.sg-panel').scrollTop=dialog.scrollTop=0
    }
  }
  function tap(side){
    if(mode==='mix'&&side<2&&pours.length<4)act('pour-'+side)
    else if(mode==='mix')act('help')
    else if(mode==='ready')act('taste')
    else if(mode==='done')act('compare')
  }
  function act(id){
    if(!dialog.open)return
    if(id==='close')return leave()
    if(id==='recipe'&&['ready','waiting','done'].includes(mode))return turnLabel()
    try{
      if(!canChange())throw Error('This brewery changed in another tab. Reload to see the latest recipe.')
      if(mode==='letter'&&id.startsWith('heir-')){
        who=q.heirs.find(p=>p.id===Number(id.slice(5)))
        if(who){play('open');render('goal')}
      }else if(mode==='goal'&&id==='letter')render('letter')
      else if(mode==='goal'&&['echo','twist'].includes(id)){
        goal=id;hint=false;pours=[];play('uncork');render('mix')
      }else if(mode==='mix'){
        if(id==='goals'&&!pours.length)return render('goal')
        if(id==='help'){hint=!hint;play('open')}
        else if(id==='clear'||id==='undo'){
          pours=id==='clear'?[]:pours.slice(0,-1);hint=false;play('measure')
        }else if(/^swap-[0-3]$/.test(id)&&pours.length===4){
          const i=Number(id.at(-1))
          pours[i]=1-pours[i]
          hint=false;play('measure')
        }else if(['pour-0','pour-1'].includes(id)&&pours.length<4){
          pours.push(Number(id.slice(-1)));hint=false;play('pour')
        }else if(id==='sign'&&pours.length===4){
          sealHeir(farm,q.key,who.id,goal,pours.slice(),now())
          if(!practice){close();commit()}
          play('clink')
          return render('waiting')
        }else return
        render('mix',false)
      }else if(mode==='waiting'&&practice&&id==='skip'){
        clock=q.due
        play('door');render('ready')
      }else if(mode==='ready'&&id==='taste'){
        finishHeir(farm,q.key,now())
        if(!practice){close();commit()}
        play('discovery');render('done')
      }else if(mode==='done'){
        if(id==='compare'){other=!other;play('clink');render('done',false)}
        if(id==='retry'&&practice){
          previous=q;farm=heirDemo();q=heirOffer(farm);pours=[];other=false;hint=false;goal=null
          render('goal')
        }
        if(id==='bench'&&!practice){
          const mix=heirMatch(farm,q)
          if(!mix)throw Error('The original casks have changed. Keep the signed recipe for next time.')
          const saved=q
          leave(false)
          review(mix,saved)
        }
      }
    }catch(e){
      if(e instanceof TypeError||e instanceof ReferenceError)throw e
      get('.sg-error').textContent=e.message
    }
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();if(get('.sg-keepsake'))turnLabel();else leave()})
  dialog.addEventListener('click',e=>{
    const b=e.target.closest('button[data-sig]')
    if(b&&!b.disabled)act(b.dataset.sig)
  })
  return {canStart:()=>!!heirOffer(game()),alarmFor,link,leave,morning:r=>start('open',null,r),get active(){return dialog.open},actions:{
    'signature-demo':()=>start('demo'),'signature-start':()=>start('start'),
    'signature-open':()=>start('open'),'signature-archive':index=>start('archive',index)
  }}
}
