// A marked page keeps proportions, never beer. The cellar may change while
// a page is closed. Match the physical oak and its fill as well as the rack.
import {newGame,advance,harvest,release} from './sim.js'
import {identity} from './cooper.js'
import {available,blendTrial} from './bottle-trial.js'

export function fairCellar(){
  const s=newGame(1900)
  advance(s);advance(s)
  harvest(s,4)
  advance(s);advance(s)
  release(s,{4:210},'The village supper')
  return s
}

const key='coolship-trials-1'
function pages(storage){
  try {
    const list=JSON.parse(storage?.getItem(key))
    return Array.isArray(list)?list.filter(x=>typeof x?.key==='string').slice(0,48):[]
  }catch{return []}
}
function trialKey(slot,s,b){
  return JSON.stringify([slot,s.seed,b.started,b.seed,b.id,b.label,b.favorite??''])
}
function mark(s,id){
  const b=s.barrels.find(b=>b.id===id)
  return b&&[b.id,identity(b),b.fills,b.lot??null]
}
export function saveTrial(storage,slot,s,b,target,ids){
  const mix=blendTrial(s,target,ids)
  if(!mix||!slot||!storage)return false
  const entry={key:trialKey(slot,s,b),ids:ids.slice(),marks:ids.map(i=>mark(s,i)),fit:mix.fit,turn:s.turn}
  try {
    const list=pages(storage).filter(x=>x.key!==entry.key)
    storage.setItem(key,JSON.stringify([entry,...list].slice(0,48)))
    return true
  }catch{return false}
}
export function savedTrial(storage,slot,s,b,target){
  if(!slot)return null
  const page=pages(storage).find(x=>x.key===trialKey(slot,s,b))
  if(!page||!Array.isArray(page.ids)||!page.ids.length||page.ids.length>6||
    !page.ids.every(Number.isInteger)||!Number.isInteger(page.turn)||page.turn<0||page.turn>s.turn||
    !Number.isInteger(page.fit)||page.fit<0||page.fit>100)return null
  if(JSON.stringify(page.marks)!==JSON.stringify(page.ids.map(i=>mark(s,i))))return {unavailable:true}
  if(!blendTrial(s,target,page.ids)){
    for(const id of new Set(page.ids)){
      const b=s.barrels.find(b=>b.id===id)
      const need=10*page.ids.filter(i=>i===id).length
      if(b&&b.liters<need){
        const shortage={unavailable:true,short:{id,need,left:b.liters}}
        // Offer half only when *every* component divides into whole measures
        // and all the original casks still qualify. Keep the full page intact.
        const counts=new Map()
        const half=page.ids.filter(i=>{
          counts.set(i,(counts.get(i)??0)+1)
          return counts.get(i)%2===1
        })
        if(half.length*2===page.ids.length&&blendTrial(s,target,half))shortage.half=half
        return shortage
      }
    }
    return {unavailable:true}
  }
  return {ids:page.ids,fit:page.fit,turn:page.turn}
}

// Offer just one trade, not an optimized recipe. If a cask runs out, save
// its last measure. Otherwise show the cost of chasing a closer match.
export function counterPour(s,target,ids){
  const current=blendTrial(s,target,ids)
  if(!current)return null
  const stock=available(s)
  const empty=stock.filter(b=>current.amounts[b.id]===b.liters)
  const changes=[]
  for(const from of new Set(ids)){
    if(empty.length&&!empty.some(b=>b.id===from))continue
    for(const b of stock){
      if(from===b.id)continue
      const next=ids.slice()
      next[next.lastIndexOf(from)]=b.id
      const mix=blendTrial(s,target,next)
      if(!mix)continue
      if(empty.length&&b.liters===mix.amounts[b.id])continue
      changes.push({ids:next,mix,from,to:b.id,saves:!!empty.length})
    }
  }
  const closest=changes.sort((a,b)=>b.mix.fit-a.mix.fit||b.mix.preview.price-a.mix.preview.price)[0]
  if(closest&&(empty.length||closest.mix.fit>current.fit))return closest
  const richer=changes.sort((a,b)=>b.mix.preview.price-a.mix.preview.price||b.mix.fit-a.mix.fit)[0]
  return richer?.mix.preview.price>current.preview.price?richer:null
}
