// A view of the three existing clocks. No new save, inbox or claim flags.
// A visit leaves the table only when its own transaction actually succeeded.
import {caseState,quoteCase,sellCase} from './last-case.js'
import {heirState,heirDemo,heirOffer,sealHeir} from './heirloom.js'
import {advance} from './sim.js'
import {beginNight,status,layDown,nextDawn} from './night-watch.js'

const digits=id=>String(id).padStart(2,'0')
const name=w=>w.pair?.label||w.batch
export function morningState(farm,w,now=Date.now(),latest=null){
  const visits=[],rows=[]
  const today=new Date(nextDawn(now))
  today.setDate(today.getDate()-1)
  const opened=t=>Number.isFinite(t)&&t>=+today&&t<=now
  const phase=status(w,now)
  let resume=''
  if(phase==='ready'){
    const guess=w.waiting.guess
    visits.push({id:'watch',label:'Taste '+digits(w.id)+' · '+name(w),
      cue:guess?'You predicted '+guess+'.':w.pair?'What changed in the new glass?':'What changed in the oak?',
      icon:'cellar'})
  }else if(phase==='choose'||phase==='bottle'){
    resume=w.reading?'Finish tasting '+digits(w.id):phase==='bottle'?'Label '+digits(w.id):w.vat.step===1?'Choose fruit for '+digits(w.id):'Plan the last night'
  }
  // The first glass might be sealed, with another one already resting.
  const tasted=[w,latest].find(b=>opened(b?.reveals?.at(-1)?.opened))
  if(tasted){
    const r=tasted.reveals.at(-1)
    rows.push({id:'watch',number:digits(tasted.id),mark:tasted.mark||(tasted.vat?.heart?[[50,84,12,41,10,24,23,15,37,16,50,32,64,16,76,15,90,24,87,41,50,84]]:null),title:name(tasted),
      note:r.action+' · '+r.after+'.'+(r.guess?(r.matched?' You called it.':' You guessed '+r.guess+'.'):'')})
  }
  const c=caseState(farm,now)
  if(c?.phase==='ready'){
    visits.push({id:'case',label:c.hold?'Meet Louise':'Read Louise’s letter',
      cue:c.hold?'Six bottles of '+c.label:c.label+' · The merchant took the case',icon:'mail'})
  }else if(c?.phase==='done'&&opened(c.settled)){
    rows.push({id:'case',title:c.label,number:digits(c.number),note:c.hold?
      'Louise took six bottles for Adèle. She paid Fr '+c.thanks+'.':'Louise kept the label. The last six went to the merchant.'})
  }
  const h=heirState(farm,now)
  if(h?.phase==='ready'){
    visits.push({id:'signature',label:'Taste with '+h.maker,cue:h.heir+'’s version of '+h.label,icon:'blend'})
  }else if(h?.phase==='done'&&opened(h.settled)){
    rows.push({id:'signature',title:h.label,number:digits(h.number),note:h.heir+' and '+h.maker+
      ' signed together. '+(h.success?h.goal==='echo'?'As close to the old glass as we could get.':'A new twist on the old recipe.':'Two different takes on one beer.')})
  }
  const sample=w||tasted
  const art=sample?{name:name(sample),number:digits(sample.id),mark:sample.mark||(sample.vat?.heart?'heart':null)}:{}
  if(h?.phase==='ready')art.fruit=h.fruit
  return {visits,rows,art,resume,date:today.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}
}

// An actual saved-glass sequence, played entirely in memory. Set the
// independent rehearsal's clock to dawn, never change the device clock.
export function morningDemo(){
  const farm=heirDemo()
  const at=+new Date(2026,11,22,21)
  sealHeir(farm,heirOffer(farm).key,2,'twist',[0,1,0,1],at)
  for(let i=0;i<4;i++)advance(farm)
  sellCase(farm,quoteCase(farm,0).ticket,true,at)
  const sample=beginNight(farm.barrels[3],112,at)
  layDown(sample,1,at)
  return {farm,sample,now:nextDawn(at)}
}
