// Léa sets aside fruit, never the beer. Only game seasons move this clock.
// A promise stores a bottle snapshot, not a reference into the rotating shelf.
import {fruitOffer,harvest,sample,seasons} from './sim.js'
import {glassKey,fruitCost,short} from './house.js'
import {identity} from './cooper.js'
import {available,compareMix} from './bottle-trial.js'

const stamp=turn=>seasons[turn%4]+' '+(1900+Math.floor(turn/4))
const mark=b=>b.chalk?.map(point=>point.slice())
const validProfile=v=>Array.isArray(v)&&v.length===7&&v.every(n=>Number.isFinite(n)&&n>=0&&n<=100)
const validTarget=t=>typeof t?.label==='string'&&t.label.trim()&&validProfile(t.profile)&&fruitSeason(t.fruit)!==null
export function fruitSeason(name){
  if(name==='Sour cherries'||name==='Wild raspberries')return 2
  if(name==='Golden plums'||name==='Orchard pears')return 3
  return null
}
export function orchardDue(s,fruit){
  const season=fruitSeason(fruit)
  return season===null?null:s.turn+((season-s.turn%4+4)%4||4)
}
export function orchardChoices(s){
  return available(s).filter(b=>!b.fruit)
}
// Sorting discounts belong to that fruit only, even if Léa has another
// crop set aside on the same day. Apply the active character's own skill once.
function basket(s,fruit){
  const p=s.orchardPromise
  const due=p?.due===s.turn&&p.fruit===fruit&&!p.pick
  return due&&s.offer?.name===fruit?s.offer:fruitOffer(s,fruit)
}
export function orchardPrice(s,fruit){
  if(fruitSeason(fruit)===null)return null
  return fruitCost({...s,offer:basket(s,fruit)})
}
function record(s,b,line){
  const note=stamp(s.turn)+' · '+short(b.id)+' · '+line
  b.history.unshift(note)
  s.log.unshift(note)
}

// Compare a historical sip without touching current inventory. A family
// letter can reserve the beer after purchase, but not erase its taste.
function glass(s,target,id,age,profile,fruit=''){
  const sip={id,age,profile,fruit,liters:10}
  const m=compareMix({...s,barrels:[sip]},target,{[id]:10})
  const {notes,score:quality,style}=m.preview
  return {fit:m.fit,difference:m.difference,profile:profile.slice(),notes,quality,style}
}

export function orchardStatus(s){
  const p=s.orchardPromise
  if(!validTarget(p?.target)||p.fruit!==p.target.fruit||!Number.isInteger(p.due)||
      p.due%4!==fruitSeason(p.fruit)||!Number.isInteger(p.id)||typeof p.key!=='string')return null
  const b=s.barrels.find(b=>b.id===p.id)
  const barrel=b?.liters&&glassKey(b)===p.key?b:null
  const {id,fruit,due,key,oakId,target,pick}=p
  const common={id,fruit,due,key,oakId,target,barrel,name:barrel?.name||barrel?.batch||p.name,
    mark:barrel?mark(barrel):p.mark,liters:barrel?.liters??0,price:orchardPrice(s,fruit),
    tasteDue:due+1,marketPrice:fruitCost(s),canBuy:false,canMarket:false,reason:''}
  if(pick){
    if(pick.id!==id||pick.key!==key){
      const {id,fruit,name,price}=pick
      return {...common,phase:'passed',alternative:{id,fruit,name,price}}
    }
    if(!validProfile(pick.profile)||!validProfile(pick.fresh)||!fruitSeason(pick.fruit))return null
    const paid={...common,pickedFruit:pick.fruit,price:pick.price,
      before:glass(s,target,id,pick.age,pick.profile),
      fresh:glass(s,target,id,pick.age,pick.fresh,pick.fruit)}
    if(!barrel||barrel.fruit!==pick.fruit)return {...paid,phase:'lost',reason:'The original beer has left the cellar.'}
    if(s.turn<=due)return {...paid,phase:'resting'}
    return {...paid,phase:'taste',after:glass(s,target,id,barrel.age,barrel.profile,barrel.fruit)}
  }
  if(s.turn>due)return {...common,phase:'missed'}
  if(s.turn===due&&!s.offer)return {...common,phase:'passed'}
  const phase=s.turn===due?'ready':'waiting'
  const blocked=!barrel?'The original beer has left the cellar.':
    barrel.fruit?'That cask already has fruit.':
    !orchardChoices(s).includes(barrel)?'A family letter reserves this cask.':''
  const ready=phase==='ready'&&!blocked
  const shortfall=common.price-s.cash
  return {...common,phase,canBuy:ready&&shortfall<=0,canMarket:ready&&s.cash>=common.marketPrice,
    reason:blocked||(ready&&shortfall>0?'You need Fr '+shortfall+' more for this fruit.':'')}
}

export function bookFruit(s,target,id){
  if(!validTarget(target))throw Error('Choose a shelf bottle with orchard fruit.')
  const b=orchardChoices(s).find(b=>b.id===id)
  if(!b)throw Error('Choose an unreserved beer without fruit.')
  const current=orchardStatus(s)
  if(current?.phase==='resting'||current?.phase==='taste')throw Error('Finish your tasting with Léa first.')
  const fruit=target.fruit
  const due=current?.phase==='ready'&&current.fruit===fruit?current.due:orchardDue(s,fruit)
  const name=b.name||b.batch
  s.orchardPromise={id,key:glassKey(b),oakId:identity(b),mark:mark(b),name,fruit,due,
    target:structuredClone(target)}
  record(s,b,'Léa set aside '+fruit.toLowerCase()+' for “'+target.label+'” in '+stamp(due)+'.')
  return orchardStatus(s)
}

export function cancelFruit(s){
  if(!s.orchardPromise)return false
  delete s.orchardPromise
  return true
}

export function takeFruit(s,market=false){
  const request=orchardStatus(s)
  if(request?.phase!=='ready')throw Error('Check the harvest date with Léa.')
  if(!(market?request.canMarket:request.canBuy)){
    if(request.barrel&&orchardChoices(s).includes(request.barrel))throw Error('There isn’t enough cash for this harvest.')
    throw Error(request.reason||'Choose another barrel.')
  }
  // Both choices go through the same sale, relationship gain and cask history.
  // Keep the market tray intact until the purchase succeeds.
  const original=s.offer
  if(!market)s.offer=basket(s,request.fruit)
  try{harvest(s,request.id)}catch(error){s.offer=original;throw error}
  return orchardStatus(s)
}

export function tasteFruit(s){
  const r=orchardStatus(s)
  if(r?.phase!=='taste')throw Error('Wait for the beer to rest on its fruit.')
  const {barrel,id,fruit,pickedFruit,target,due,tasteDue,name,before,fresh,after,mark,oakId,key,price,liters}=r
  sample(s,id)
  const memory={id,fruit,pickedFruit,target,due,tasteDue,turn:s.turn,name,before,fresh,after,mark,oakId,key,price,liters}
  s.orchardMemory=structuredClone(memory)
  record(s,barrel,'With Léa’s '+pickedFruit.toLowerCase()+', “'+target.label+'” went from a '+before.fit+'% match to '+after.fit+'%.')
  delete s.orchardPromise
  return s.orchardMemory
}
