// Léa's invitation runs on the brewery calendar. A rehearsal has its own
// farmhouse and starts with the same vintage every time.
import {newGame,advance,harvest,tasting,seasons} from './sim.js'
import {demoBottle} from './pair-table.js'
import {compareMix,remembered} from './bottle-trial.js'
import {fruitSeason,orchardPrice,orchardDue,orchardChoices,bookFruit,orchardStatus,takeFruit,tasteFruit,cancelFruit} from './orchard-promise.js'
import './orchard-room.css'

const no=n=>String(n).padStart(2,'0')
const fields=['bite','earthiness','fruit','oak','sweetness','dryness','depth']
const html=(id,label,cls='',extra='')=>'<button type="button" class="'+cls+'" data-little="lea:'+id+'" '+extra+'>'+label+'</button>'
const gold=(id,label,off=false)=>html(id,label,'little-go gold',off?'disabled':'')
const link=(id,label)=>html(id,label,'little-text')
const links=(...items)=>'<div class="little-links">'+items.join('')+'</div>'
const title=t=>'<h2 id="little-title" tabindex="-1">'+t+'</h2>'
const line=t=>'<p>'+t+'</p>'
const aside=t=>'<small class="little-saved">'+t+'</small>'
const hand=t=>'<div class="lea-ink">“'+t+'” <i>— Léa</i></div>'
const tag=(k,v)=>'<span>'+k+'<b>'+v+'</b></span>'
const ledger=(...items)=>'<div class="lea-ledger">'+items.join('')+'</div>'
const change=(a,b)=>{
  const shift=b.profile.map((v,i)=>v-a.profile[i])
  const n=shift.reduce((i,v,j)=>Math.abs(v)>Math.abs(shift[i])?j:i,0)
  if(!shift[n])return 'The flavours held steady.'
  return (shift[n]>0?'More ':'Less ')+fields[n]+(n!==4&&shift[4]<-3?' and less sweetness':'')+'.'
}
export function springFair(){
  const s=newGame(1903)
  for(let t=1;t<=5;t++){
    advance(s)
    if(t===2)harvest(s,2)
  }
  return s
}
export function fruitful(bottle){
  const t=remembered(bottle)
  return t&&fruitSeason(t.fruit)!=null?t:null
}

export function orchardRoom({dialog,esc,play,moving,date,money,icon,close,fresh,commit,calendar,market,night,canNight,nightHint,tagged,findTag}){
  const find=k=>dialog.querySelector(k)
  let still,s,demo,target,step,chosen,hint,alt,replay,warning,artFrame=0,list,previous,last
  const name=b=>esc(b.name||b.batch||'Barrel '+no(b.id))
  const ref=b=>'<b>'+no(b.id)+' · '+name(b)+'</b>'
  const stock=()=>orchardChoices(s).filter(b=>!demo||[1,4].includes(b.id))
  const live=()=>stock().find(b=>b.id===chosen)
  const fit=b=>compareMix(s,target,{[b.id]:10})?.fit
  function start(opts){
    still=opts.still
    demo=opts.demo
    s=demo?springFair():opts.farm
    replay=null;alt=false;hint=false;warning=''
    previous=null;last=null
    list=opts.list
    const status=orchardStatus(s)
    target=status?.target??(demo?remembered(demoBottle()):opts.target??list[0])
    if(opts.memory&&!demo&&s.orchardMemory){
      replay=s.orchardMemory
      target=replay.target
      step='result'
    }else step=status?.phase??(!demo&&!opts.target&&list.length>1?'shelf':'choose')
    chosen=replay?.id??status?.id??stock()[0]?.id
    render()
  }
  function stop(){
    cancelAnimationFrame(artFrame)
    still=null
    delete dialog.dataset.lea
  }
  function art(status,flow){
    cancelAnimationFrame(artFrame)
    const b=step==='choose'||step==='plan'?live()??stock()[0]:status?.barrel??s.barrels.find(b=>b.id===chosen)
    const t=replay?.target??target
    const note=previous?replay.before:replay?.after
    const fruit=note?(previous?'':replay.pickedFruit):b?.fruit??''
    const active=step==='result'||step==='resting'||step==='taste'
    const scene={id:replay?.id??b?.id??t.id,mark:replay?replay.mark:b?.chalk,profile:note?.profile??b?.profile??t.profile,
      fruit,stage:0,bottle:false,daylight:true,twin:t,wager:null,trial:null,
      orchard:active?(replay?.pickedFruit??status?.pickedFruit??t.fruit):step==='ready'&&alt?s.offer.name:t.fruit}
    const draw=flow&&moving()&&!matchMedia('(prefers-reduced-motion: reduce)').matches
    const start=performance.now()
    const level=step==='taste'?0:step==='resting'?.36:.87
    function tick(now){
      if(!still)return
      const u=draw?Math.min(1,(now-start)/850):1
      still.update({...scene,fill:level*Math.max(0,Math.min(1,(u-.09)/.81)),pouring:u<.89})
      if(u<1)artFrame=requestAnimationFrame(tick)
    }
    tick(start)
  }
  function shelf(){
    return title('Which bottle do you miss?')+line('Léa can save the fruit you used in a favourite glass.')+
      '<div class="little-list">'+list.map((t,i)=>html('ref-'+i,'<em>'+no(t.id)+'</em><span>'+esc(t.label)+'<small>'+esc(t.fruit)+' · '+esc(t.notes)+'</small></span>')).join('')+'</div>'
  }
  function choose(status){
    const casks=stock()
    if(!casks.length)return title('No room for fruit')+line('Léa needs a filled barrel with no fruit or family letter. You can ask again when one is free.')+gold('close','Back to the cellar')
    const offer=status?.phase==='ready'
    const invite=demo?'You bought my cherries last summer. I’ll save you a basket. Which barrel gets it?':
      offer?'Which cask can take this harvest?':'I’ll keep '+esc(target.fruit.toLowerCase())+' for you. Which barrel do you have in mind?'
    return title(demo?'One basket, two barrels':'Choose a barrel')+
      (hint?hand('Look for the flowers. My cherries bring their own fruit.'):hand(invite))+
      '<div class="lea-choices">'+casks.map(b=>html('oak-'+b.id,
        '<em>'+no(b.id)+'</em><span><strong>'+name(b)+'</strong><small>'+esc(tasting(b).split('.')[0])+'</small></span>'+
        '<b>'+fit(b)+'%<small>'+seasons[s.turn%4]+'</small></b>','lea-oak')).join('')+'</div>'+
      (demo?links(link('hint',hint?'Read Léa’s letter':'Ask Léa for a clue')):aside('Today’s match can change as the beer ages.')+
        links(status?link('resume','Keep my plan'):list.length>1?link('shelf','Change bottle'):'',link('close','Leave it for now')))
  }
  function plan(status){
    const b=live()
    const now=status?.phase==='ready'
    const dateOf=now?status.due:orchardDue(s,target.fruit)
    const fruit=esc(target.fruit.toLowerCase())
    return title(no(b.id)+' · '+name(b))+
      line(now?'Move Léa’s basket to these '+b.liters+' L? You’ll still get to choose which fruit to buy.':
        'Ask Léa to set aside '+fruit+' for all '+b.liters+' L? You can still sell or blend this beer.')+
      ledger(tag('Harvest',date(dateOf)),tag('Today',money(0)),tag('Fruit',money(orchardPrice(s,target.fruit))))+
      aside(demo?(now?'Rehearsal only.':last?'Last try · '+no(last.id)+' with '+esc(last.pickedFruit.toLowerCase())+' · '+last.after.fit+'% match':'Decide what to buy in summer. Your brewery is safe.'):'Pay only if you take the fruit. Your price includes current discounts.')+
      gold('book',now?'Use this barrel':demo?'Meet Léa in summer':'Ask Léa to save the fruit')+
      links(link('change','Change barrel'))
  }
  function waiting(p){
    return title('Léa saved your place')+
      hand('I’ll bring '+esc(p.fruit.toLowerCase())+' for '+esc(p.name)+' in '+date(p.due)+'.')+
      line('Keep some plain beer in '+no(p.id)+'. You can still change your mind.')+
      aside(esc(p.reason||'Pay only if you buy. Tap the tag on '+no(p.id)+' at harvest.'))+
      gold('calendar','Next season · '+date(s.turn+1))+
      links(link('change','Change barrel'),link('forget','Cancel request'),link('close','Stay here'))
  }
  function ready(p){
    const other=s.offer&&s.offer.name!==p.fruit
    const option=(id,label,fruit,cost,on)=>html(id,'<small>'+label+'</small><strong>'+esc(fruit)+'</strong><span>'+money(cost)+'</span>',
      'lea-crop','aria-pressed="'+on+'"')
    if(!p.barrel||!orchardChoices(s).includes(p.barrel))
      return title('A change of plan')+line(esc(p.reason||'This fill is gone.'))+gold('change','Choose another barrel')+links(link('forget','Let the fruit go'),link('close','Close'))
    const cost=alt?p.marketPrice:p.price
    const fruit=alt?s.offer.name:p.fruit
    const off=alt?!p.canMarket:!p.canBuy
    return title(esc(p.name)+' · '+no(p.id))+
      line('The plain beer is now a '+fit(p.barrel)+'% match. '+(other?'Léa has two baskets. Choose one.':'Your basket is here.'))+
      '<div class="lea-fruit">'+option('saved','Set aside',p.fruit,p.price,!alt)+
      (other?option('stall','At the stall',s.offer.name,p.marketPrice,alt):'')+'</div>'+
      aside('All '+p.barrel.liters+' L will change. '+(off?'You need '+money(cost-s.cash)+' more.' :money(s.cash-cost)+' left after purchase.'))+
      gold('buy','Buy '+esc(fruit.toLowerCase())+' · '+money(cost),off)+
      links(link('change','Change barrel'),demo?link('again','Restart'):link('market','Visit market'),!demo?link('close','Decide later'):'')
  }
  function resting(p){
    return title('Now we wait')+line('The '+esc(p.pickedFruit.toLowerCase())+' are in '+ref(p)+'. Give them a season in oak.')+
      ledger(tag('Fruit',money(p.price)),tag('First taste',date(p.tasteDue)))+
      aside(demo?'Can you reach an 85% match by autumn?':'Taste it next season or later. The game waits for you.')+
      gold(demo?'autumn':'calendar',demo?'Come back in autumn':'Next season · '+date(s.turn+1))+
      (demo?'':links(link('close','Stay in the cellar')))
  }
  function taste(p){
    return title(demo?'Did you bring it back?':'How did it turn out?')+
      line(ref(p)+' has been resting on '+esc(p.pickedFruit.toLowerCase())+' since '+date(p.due)+'.')+
      aside(demo?'Aim for 85% · Touch the tap to pour':'Compare it with your favourite. The beer stays in the barrel.')+
      gold('taste','Draw a glass from '+no(p.id))
  }
  function result(){
    const p=replay,a=p.after,b=p.before
    const win=a.fit>=85
    const fresh=a.notes.replace('Ripe orchard fruit',p.pickedFruit)
    const note=demo?(last?'Last try · '+no(last.id)+' · '+esc(last.pickedFruit)+' · '+last.after.fit+'% match':
      'Goal 85% · '+esc(p.pickedFruit)+' · '+no(p.id)+' '+esc(p.name)):
      esc(nightHint(p))||'From '+no(p.id)+' · '+esc(p.name)+' · '+esc(p.pickedFruit)
    const answer=demo?(win?'The cherries open up as the sweetness fades. I’d know that glass anywhere.':
      p.pickedFruit!==p.fruit?'Lovely berries. For Cherry Sunday I’d go back to those sour cherries.':
      'You found the cherry. Try the barrel that smelled of meadow flowers.') :
      change(p.fresh??b,a)+' '+esc(a.difference)
    return title(demo?(win?'There it is.':(85-a.fit)+' points shy') :a.fit>b.fit?'Closer to '+esc(p.target.label):a.fit<b.fit?'A different vintage':'A familiar glass')+
      ledger(tag('At harvest',b.fit+'%'),tag(seasons[p.turn%4],a.fit+'% match'),tag('Quality',a.quality+'/100'))+
      line(esc(previous?b.notes:fresh))+
      (previous?aside('Before fruit · '+date(p.due)):hand(answer))+
      aside(note)+
      (demo?gold('other','Try barrel '+(p.id===1?'04':'01')+' instead'):
        canNight(p)?gold('night','Save a sample for dawn'):gold('close','Back to the cellar'))+
      links(link('flip',previous?'Taste it now':'Taste before fruit'),demo?link('again','Restart'):'',demo||canNight(p)?link('close','Close'):'')
  }
  function ended(p){
    return title(p.phase==='lost'?'That fill is gone':p.phase==='passed'?'Another barrel got the fruit':'The harvest has passed')+
      line(p.phase==='passed'&&p.alternative?'Léa took '+esc(p.alternative.fruit.toLowerCase())+' to '+no(p.alternative.id)+' instead.':
        p.phase==='lost'?'The original beer has left the cask.':'Léa sold the fruit at market. You paid nothing.')+
      line('You can ask again for '+date(orchardDue(s,p.fruit))+'.')+
      gold('change','Plan another harvest')+links(link('forget','Clear request'),link('close','Close'))
  }
  function render(flow=false){
    const status=orchardStatus(s)
    const isList=step==='shelf'
    dialog.dataset.lea=step
    dialog.classList.toggle('little-scroll',isList)
    find('.little-top').innerHTML='<b>'+icon('cherry')+(demo?'Rehearsal':'Léa’s orchard')+'</b><span>'+date(step==='result'?replay.turn:s.turn)+'</span>'+
      html('close','×<span class="little-sr">Close orchard</span>','little-close')
    const c=step==='result'?no(replay.id)+' · '+esc(replay.name):step==='choose'&&demo?'Autumn goal · 85% match':'From the family shelf'
    find('.little-caption').innerHTML='<small>'+c+'</small><strong>'+esc(target.label)+'</strong><span>'+esc(target.notes)+'</span>'
    find('canvas').setAttribute('aria-label','On the left, '+target.label+'. On the right, your barrel. Drag to turn the cask.')
    const body={shelf,choose,plan,waiting,ready,resting,taste,result}
    find('.little-content').innerHTML=(body[step]??ended)(status)
    const at=step==='result'?replay:status
    if(!demo&&at&&['waiting','ready','resting','taste','result'].includes(step)&&tagged(at.id))
      find('.little-content').insertAdjacentHTML('beforeend',links(link('walk','Find Léa’s tag on '+no(at.id))))
    find('.little-error').textContent=warning
    dialog.scrollTop=0;find('.little-panel').scrollTop=0
    find('h2')?.focus({preventScroll:true})
    if(!isList)art(status,flow)
  }
  function act(id){
    if(!still)return
    if(id==='close')return close()
    warning=''
    if(!demo&&!fresh(s)){
      find('.little-error').textContent='Your brewery changed. Reload before choosing.'
      return
    }
    const p=orchardStatus(s)
    try{
      if(id==='other'&&demo&&step==='result'){
        last=replay;replay=null;previous=false
        s=springFair();chosen=last.id===1?4:1;step='plan'
        alt=last.pickedFruit!==last.fruit
        play('measure')
        return render(true)
      }
      if(id==='again'&&demo)return start({still,demo,list:[]})
      if(id==='walk'&&!demo)return findTag()
      if(id==='market'&&!demo)return market()
      if(id==='calendar'&&!demo)return calendar()
      if(id==='night'&&!demo&&step==='result'&&canNight(replay))return night(replay.id)
      if(id==='shelf'&&!demo)step='shelf'
      else if(id.startsWith('ref-')&&step==='shelf'){
        target=list[Number(id.slice(4))];step='choose'
      }else if(id==='hint')hint=!hint
      else if(id==='change'){step='choose';alt=false}
      else if(id==='resume'&&p)step=p.phase
      else if(id.startsWith('oak-')&&step==='choose'){
        chosen=Number(id.slice(4))
        if(!live())return
        step='plan';play('measure')
      }else if(id==='book'&&step==='plan'&&live()){
        bookFruit(s,target,chosen)
        if(demo&&s.turn===5)advance(s)
        if(!demo)commit()
        step=orchardStatus(s).phase;play('advance')
      }else if((id==='stall'||id==='saved')&&step==='ready'){
        alt=id==='stall';play('measure')
      }else if(id==='buy'&&step==='ready'){
        takeFruit(s,alt)
        if(!demo)commit()
        step='resting';play('pour')
      }else if(id==='autumn'&&demo&&step==='resting'){
        advance(s);step='taste';play('advance')
      }else if(id==='taste'&&step==='taste'){
        replay=tasteFruit(s)
        if(!demo)commit()
        step='result';play('pour')
      }else if(id==='flip'&&step==='result'){
        previous=!previous;play('measure')
      }else if(id==='forget'&&!demo&&p){
        cancelFruit(s);commit();return close()
      }else return
    }catch(e){
      if(e instanceof TypeError||e instanceof ReferenceError)throw e
      warning=e.message
    }
    render(id==='taste'||id==='flip'||id.startsWith('oak-'))
  }
  return {start,act,stop}
}
