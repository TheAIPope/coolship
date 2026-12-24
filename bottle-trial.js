// A shelf bottle supplies a target, never volume. Every measure in the
// right-hand glass must come from a barrel we could actually draw today.
import {preview,traits} from './sim.js'
import {pending} from './bequests.js'
import {notes} from './night-oak.js'

const validProfile=p=>Array.isArray(p)&&p.length===traits.length&&
  traits.every((_,i)=>Number.isFinite(p[i])&&p[i]>=0&&p[i]<=100)
const named=t=>typeof t==='string'&&t.trim().length>0

export function remembered(w){
  if(!named(w?.label)||w.waiting||w.vat?.step!==3)return null
  const old=w.favorite==='old'
  const source=old?w.pair:w
  if(!named(source?.label))return null
  const profile=source.profile??(!old?w.vat.profile:null)
  const id=source.id??w.id
  if(!validProfile(profile)||!Number.isInteger(id)||id<1||id>6)return null
  // Some early journals end before the last morning. Use the finished
  // profile rather than passing an intermediate sip off as the final one.
  let taste=old?source.notes:(w.pair||w.reveals?.length===3)?w.reveals?.at(-1)?.after:''
  if(!named(taste))taste=!old&&Array.isArray(w.vat.choices)?notes(w.vat):''
  const fruit=source.fruit??(!old?w.vat.fruit:'')
  const mark=Array.isArray(source.mark)?source.mark.filter(Array.isArray).map(row=>row.slice()):undefined
  return {id,label:source.label,profile:profile.slice(),notes:taste,fruit:named(fruit)?fruit:'',mark,
    voted:!!w.pair&&(old||w.favorite==='new'),old}
}

export function available(s){
  const reserved=pending(s)
  return s.barrels.filter(b=>b.liters>=10&&!reserved.includes(b))
}

const tastes=[
  ['a gentler bite','a sharper bite'],['less earthiness','more earthiness'],
  ['quieter fruit','more fruit'],['less oak','more oak'],
  ['less sweetness','more sweetness'],['a softer finish','a drier finish'],
  ['less depth','more depth']
]
function difference(delta,fruitGap){
  const biggest=delta.map((d,i)=>({d,i})).filter(x=>Math.abs(x.d)>=3)
    .sort((a,b)=>Math.abs(b.d)-Math.abs(a.d)).slice(0,2)
  if(!biggest.length)return fruitGap?'Similar flavours, different fruit.':
    delta.some(Boolean)?'Almost the same on the tongue.':'The flavours line up.'
  const line=biggest.map(({d,i})=>tastes[i][Number(d>0)]).join(', ')
  return line[0].toUpperCase()+line.slice(1)+'.'
}

export function blendTrial(s,target,ids){
  if(!Array.isArray(ids)||!ids.length||ids.length>6)return null
  const amounts={}
  for(const id of ids){
    if(!Number.isInteger(id))return null
    amounts[id]=(amounts[id]||0)+10
  }
  return compareMix(s,target,amounts)
}

// Adjust blend can scale the recipe beyond the six practice measures.
// Use the same comparison for both views, including the same fruit shares.
export function compareMix(s,target,mix){
  if(!validProfile(target?.profile)||!mix||typeof mix!=='object'||Array.isArray(mix))return null
  const stock=available(s)
  const amounts={}
  let total=0,same=0,other=0
  for(const [id,liters] of Object.entries(mix)){
    if(liters===0)continue
    const b=stock.find(b=>String(b.id)===id)
    if(!b||!Number.isInteger(liters)||liters<=0||liters%10||liters>b.liters)return null
    amounts[id]=liters
    total+=liters
    if(b.fruit){
      if(b.fruit===target.fruit)same+=liters
      else other+=liters
    }
  }
  if(!total)return null
  const trial=preview(s,amounts)
  // A large disagreement in a single trait should still register among
  // six near-matches. The merchant's quality score is a separate concern.
  const delta=trial.profile.map((n,i)=>n-target.profile[i])
  const distance=Math.sqrt(delta.reduce((sum,d)=>sum+d*d,0)/delta.length)
  // A fruity smell is possible without orchard fruit. Grant full ingredient
  // credit at the 40% threshold used by sim.preview for a named fruit style.
  const fruitGap=(target.fruit?Math.max(0,1-same/total/.4):0)+other/total
  const fit=distance===0&&fruitGap===0?100:Math.min(99,Math.max(0,Math.round(100-1.8*distance-8*fruitGap)))
  const level=fit===100?'Exact match':fit>=90?'Very close':fit>=80?'Close':
    fit>=65?'On track':fit>=45?'Still different':'Far apart'
  return {amounts,preview:trial,fit,level,difference:difference(delta,fruitGap),
    missingFruit:!same&&target.fruit||'',total}
}

// Just the next measure. If every available addition would dilute the match,
// stop rather than filling the glass for its own sake.
export function suggest(s,target,ids){
  if(!Array.isArray(ids)||ids.length>=6)return null
  const current=blendTrial(s,target,ids)
  if(ids.length&&!current)return null
  let best=current?.fit??-1,id=null
  for(const b of available(s)){
    const trial=blendTrial(s,target,[...ids,b.id])
    if(trial&&trial.fit>best){best=trial.fit;id=b.id}
  }
  return id
}

// At the fair we need six measures. If the next one alone can't help,
// consider how a second one could bring the taste back into balance.
export function suggestPour(s,target,ids){
  if(!Array.isArray(ids)||ids.length>=6)return null
  const current=blendTrial(s,target,ids)
  if(ids.length&&!current)return null
  const stock=available(s)
  const fruit=stock.filter(b=>b.fruit&&b.fruit===target?.fruit)
  // Prefer a very close glass with one more fruit pour still in the cellar.
  // This changes only our advice, never the reported resemblance.
  const rank=mix=>mix.fit+(mix.fit>=90&&fruit.some(b=>b.liters-(mix.amounts[b.id]||0)>=10)?11:0)
  const moves=[]
  for(const {id} of stock){
    const mix=blendTrial(s,target,[...ids,id])
    if(mix)moves.push({id,now:rank(mix)})
  }
  if(!moves.length)return null
  moves.sort((a,b)=>b.now-a.now)
  if(!current||ids.length===5||moves[0].now>rank(current))return moves[0].id
  let best=-1,next=moves[0].id
  for(const move of moves){
    for(const {id} of stock){
      const mix=blendTrial(s,target,[...ids,move.id,id])
      if(mix&&rank(mix)>best){best=rank(mix);next=move.id}
    }
  }
  return next
}
