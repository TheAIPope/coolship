// A watch belongs to the player, across brewery saves. The borrowed beer is
// snapshotted. It can never age, sell, or debit the source farm in absentia.
import {vessel,options,mature,notes,finish,draw} from './night-oak.js'
import {validLesson,rememberLesson,readFamily,lessonLetter} from './mentor.js'
export const bookKey='coolship-night-cellar-1'
export function nextDawn(now){
  const d=new Date(now)
  d.setHours(5,0,0,0)
  if(d.getTime()<=now)d.setDate(d.getDate()+1)
  return d.getTime()
}
export function beginNight(b,seed,now){
  const vat=vessel(b,seed)
  return {id:b.id,batch:b.name||b.batch||'House beer',wood:b.wood,mark:b.chalk?.map(p=>p.slice()),seed,started:now,
    origin:{...vat,profile:vat.profile.slice(),choices:[]},vat,waiting:null,reveals:[]}
}
export function status(w,now){
  if(!w)return 'empty'
  if(w.label)return 'kept'
  if(w.waiting)return now>=w.waiting.due?'ready':'resting'
  return w.vat.step===3?'bottle':'choose'
}
const hint=v=>notes(v).split(' and ').at(-1)
export function layDown(w,choice,now){
  if(status(w,now)!=='choose'||!Number.isInteger(choice)||!options(w.vat)[choice]||!Number.isFinite(now))return false
  const due=nextDawn(now)
  if(!Number.isFinite(due)||due<=now)return false
  // Two plausible scents. The oak treatment and yesterday's sample give
  // clues, while wild changes in the glass can still surprise the family.
  const a=hint(mature(w.vat,choice)),b=hint(mature(w.vat,choice===0?1:0))
  const other=a!==b?b:hint(w.vat)!==a?hint(w.vat):'ripe orchard fruit'
  const scents=draw(w.vat.seed,500+w.vat.step)<.5?[a,other]:[other,a]
  w.waiting={due,choice,at:now,scents}
  return true
}
export function predict(w,index,now){
  if(status(w,now)!=='resting'||![0,1].includes(index)||now<w.waiting.at)return false
  w.waiting.guess=w.waiting.scents[index]
  return true
}
export function drawDawn(w,now){
  if(status(w,now)!=='ready')return false
  const {choice,guess,due}=w.waiting
  // A pair is one actual tasting, even when we repeat a three-part recipe.
  const before=w.vat,vat=w.pair?w.waiting.trial:mature(before,choice)
  const result={due,opened:now,action:w.pair?.name??options(before)[choice].name,
    before:w.pair?.notes??notes(before),after:notes(vat),change:vat.discovery,trace:vat.trace,
    guess,actual:hint(vat),matched:!!guess&&guess===hint(vat)}
  w.vat=vat
  w.reveals.push(result)
  w.waiting=null
  w.reading=true
  return true
}
export function seal(w,label,now){
  if(status(w,now)!=='bottle'||typeof label!=='string'||!label.trim())return false
  const f=finish(w.vat)
  w.label=Array.from(label.trim()).slice(0,28).join('')
  w.sealed=now
  w.style=f.style
  w.distinction=f.distinction
  w.fruit=w.vat.fruit
  w.profile=w.vat.profile.slice()
  w.reading=false
  return true
}

// One current cask per device. Each entry keeps its own tastes, even if
// a subsequent release emptied or renamed the same physical parent barrel.
const validProfile=p=>Array.isArray(p)&&p.length===7&&p.every(Number.isFinite)
const validChoice=(v,choice,i)=>choice===0||choice===1||choice===2&&i===1&&v.pearGift===true
function validVat(v){
  return validProfile(v?.profile)&&[0,1,2,3].includes(v.step)&&
    Array.isArray(v.choices)&&v.choices.length===v.step&&v.choices.every((c,i)=>validChoice(v,c,i))
}
export function validNight(w){
  if(!w||!Number.isInteger(w.id)||w.id<1||w.id>6||typeof w.batch!=='string'||!validVat(w.vat))return false
  const {vat:v,waiting:t,pair, reveals}=w
  if(w.label&&(typeof w.label!=='string'||!w.label.trim()))return false
  if(!Array.isArray(reveals)||reveals.length>3||reveals.some(r=>!r||typeof r!=='object'))return false
  if(t&&(!Number.isFinite(t.due)||!Array.isArray(t.scents)||t.scents.length!==2||
    !t.scents.every(s=>typeof s==='string')))return false
  if(pair){
    if(!validProfile(pair.profile)||typeof pair.label!=='string'||typeof pair.name!=='string'||
      typeof pair.notes!=='string'||typeof pair.previous!=='string'||![0,1,2].includes(pair.stage))return false
    if(!t)return v.step===3&&reveals.length===1
    return !w.label&&v.step===(pair.legacy?3:0)&&reveals.length===0&&validVat(t.trial)&&
      t.trial.step===3&&t.trial.choices[pair.stage]===t.choice&&t.scents.includes(hint(t.trial))
  }
  if(w.label)return v.step===3&&!t
  return reveals.length===v.step&&(!t||v.step<3&&validChoice(v,t.choice,v.step))
}
const committed=w=>!!w.lesson?.player&&validLesson(w)
function readable(w){
  if(!validNight(w))return false
  // Losing a damaged lesson should never cost the player the beer itself.
  if('lesson' in w&&!committed(w))delete w.lesson
  return true
}
export function readBook(storage){
  const blank={rev:0,active:null,shelf:[],count:0}
  try{
    const saved=JSON.parse(storage.getItem(bookKey))
    if(!Number.isSafeInteger(saved?.rev))return blank
    const shelf=Array.isArray(saved.shelf)?saved.shelf.filter(w=>{
      if(!w?.label)return false
      // Older bottles can have a complete final beer and only part of
      // their diary. Keep the rows we have, without inventing missing ones.
      if(!w.pair)w.reveals=Array.isArray(w.reveals)?
        w.reveals.filter(r=>typeof r?.action==='string'&&typeof r.after==='string'):[]
      return readable(w)
    }):[]
    const active=!saved.active?.label&&readable(saved.active)?saved.active:null
    const count=Number.isSafeInteger(saved.count)&&saved.count>=shelf.length?saved.count:shelf.length
    const family=readFamily(saved.family)
    return {rev:saved.rev,active,shelf,count,...(Object.keys(family).length?{family}:{})}
  }catch{return blank}
}
export function storeBook(storage,book,w){
  if(!validNight(w))return null
  if('lesson' in w&&!committed(w)){
    // A preview is local to the open question. Save only a player's bet.
    w={...w}
    delete w.lesson
  }
  const latest=readBook(storage)
  const same=b=>b.started===w.started&&b.seed===w.seed&&b.id===w.id&&
    b.pair?.stage===w.pair?.stage&&b.pair?.name===w.pair?.name
  if(latest.rev!==book.rev||latest.active&&!same(latest.active)||latest.shelf.some(same))return null
  const kept=!!w.label
  const next={rev:book.rev+1,active:kept?null:w,
    shelf:kept?[w,...latest.shelf].slice(0,48):latest.shelf,count:latest.count+Number(kept)}
  // Commit the lesson with its bottle, after the stale-tab and duplicate
  // checks. Family memories live on even after a bottle leaves the shelf.
  const family=kept&&w.lesson?rememberLesson(latest.family,w):latest.family
  if(family&&Object.keys(family).length)next.family=family
  storage.setItem(bookKey,JSON.stringify(next))
  return next
}

// The answer arrives on the first dawn after bottling. Players can already
// set the next sample aside; the gift arrives in time for its fruit choice.
export function familyReply(w,now){
  if(!w?.label||!Number.isFinite(w.sealed))return null
  const due=nextDawn(w.sealed)
  if(committed(w)){
    return now<due?{person:w.lesson.person,due}:{...lessonLetter(w),due}
  }
  const [toast,fruit,blend]=w.vat.choices
  const person=fruit===2?0:toast&&!fruit?1:2
  if(now<due)return {person,due}
  const first=notes(w.vat).split(' and ')[0].toLowerCase()
  const memory=[
    'I used to save Lucie the first pear that ripened against the south wall. Last night, one sip and I was standing there again.',
    'I found an empty glass on the sill this morning. Even cold, it still smelled of '+hint(w.vat)+'.',
    fruit?'Léa asked for a second glass. She said she could taste '+first+' before I’d even told her what we put in.':
      'I poured some for Grandad. He took the glass outside to finish it under Lucie’s pear tree.'
  ][person]
  const last=w.vat.bloom?'I could still smell flowers on the cork this morning.':
    blend?'Leave a little unblended for me next time. I want to taste them side by side.':
    'Will you try a splash of young beer with the next one?'
  return {person,due,memory,last}
}
export function inviteFruit(book,w,now){
  if(!w||w.vat.step!==1||w.waiting||w.vat.pearGift)return false
  if(!book.shelf.some(b=>familyReply(b,now)?.memory))return false
  w.vat.pearGift=true
  return true
}
