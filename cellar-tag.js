// A tag belongs to one fill of one oak. The Night Cellar is shared across
// breweries, so a matching number, name or chalk mark isn't an address.
import {glassKey} from './house.js'
import {fruitSeason,orchardStatus} from './orchard-promise.js'
import {status,validNight} from './night-watch.js'

const named=s=>typeof s==='string'&&!!s.trim()
const profile=p=>Array.isArray(p)&&p.length===7&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=100)
const filled=(s,id)=>{
  const b=s?.barrels?.[id-1]
  return b&&b.id===id&&Number.isInteger(id)&&id>=1&&id<=6&&
    Number.isFinite(b.liters)&&b.liters>0&&Number.isInteger(b.fills)&&named(b.name||b.batch)?b:null
}

// Call at draw time only. Nothing is written to the farm. The regular
// Night Cellar save will persist this address if the player keeps the glass.
export function markSource(w,s,slot){
  const b=filled(s,w?.id)
  if(b&&named(slot)&&Number.isSafeInteger(s.seed)&&validNight(w)&&!w.source&&
      !w.waiting&&!w.pair&&!w.vat.step&&w.origin?.fruit===(b.fruit||'')&&
      w.origin.age===b.age&&profile(w.origin.profile)&&w.origin.profile.every((v,i)=>v===b.profile?.[i])){
    w.source={slot,seed:s.seed,id:b.id,key:glassKey(b)}
  }
  return w
}

function related(w,s,slot,b){
  const a=w?.source
  return a&&named(slot)&&a.slot===slot&&Number.isSafeInteger(a.seed)&&a.seed===s.seed&&
    a.id===b.id&&a.key===glassKey(b)&&w.id===b.id&&w.origin?.fruit===b.fruit&&
    !w.label&&!w.pair&&validNight(w)&&!!(w.waiting||w.vat.step)
}

function paper(p,b,phase){
  const {id,key,due,tasteDue}=p
  return {id,key,phase,name:b.name||b.batch,fruit:p.pickedFruit||p.fruit,
    label:p.target.label,due,tasteDue}
}
const readable=g=>profile(g?.profile)&&Number.isFinite(g.fit)&&named(g.notes)

// Project only enough information to paint the tag. In particular no
// flavour, guesses, results or future trial data travel into the 3D scene.
export function cellarTag(s,active,slot,now=Date.now()){
  if(!Array.isArray(s?.barrels)||!Number.isInteger(s.turn))return null
  if(s.orchardPromise){
    let p
    try{p=orchardStatus(s)}catch{return null} // unreadable optional note
    if(p&&['waiting','ready','resting','taste'].includes(p.phase)){
      const b=filled(s,p.id)
      if(b&&b===p.barrel&&glassKey(b)===p.key&&(b.fruit||'')===(p.pickedFruit||''))
        return paper(p,b,p.phase)
    }
  }
  const m=s.orchardMemory,b=filled(s,m?.id)
  if(!b||glassKey(b)!==m.key||!fruitSeason(m.pickedFruit)||b.fruit!==m.pickedFruit||
    !named(m.target?.label)||!profile(m.target.profile)||!readable(m.before)||!readable(m.after)||
    (m.fresh!=null&&!readable(m.fresh))||!named(m.name)||
    !Number.isInteger(m.turn)||m.turn>s.turn||!Number.isInteger(m.due)||m.tasteDue!==m.due+1||
    m.turn<m.tasteDue||fruitSeason(m.fruit)!==m.due%4||m.target.fruit!==m.fruit)return null
  if(!related(active,s,slot,b))return paper(m,b,'memory')
  const phase=status(active,now)==='resting'?'night':'dawn'
  const tag=paper(m,b,phase)
  if(active.waiting)tag.nightDue=active.waiting.due
  return tag
}
