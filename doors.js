// A fictional family visit in autumn 1997. No game or device clock is used.
// The guest list is reconstructed from a seed and at most eight decisions.
export const doorsKey='coolship-doors-1'
export const houses=['Inn','Farm','Loft']
export const lots=[
  {name:'May Bell',note:'Soft pear',taste:'pear',style:'Young lambic'},
  {name:'Red Gate',note:'Tart cherry',taste:'cherry',style:'Kriek'},
  {name:'Night Oak',note:'Dry oak',taste:'oak',style:'Old lambic'}
]
export const people=['Ella','Piet','Nina','Luc','Rita','Ken']
export function fresh(seed){
  seed>>>=0
  let x=seed
  function roll(n){
    x=(Math.imul(x,1664525)+1013904223)>>>0
    return Math.floor(x/4294967296*n)
  }
  function shuffle(xs){
    for(let i=xs.length-1;i>0;i--){
      const j=roll(i+1)
      ;[xs[i],xs[j]]=[xs[j],xs[i]]
    }
    return xs
  }
  const ids=[0,...shuffle([1,2,3,4,5])]
  const first=[0,...shuffle([0,1,1,2,2])]
  const pair=roll(2)?5:3+roll(2)
  const guests=ids.map((id,i)=>{
    const beer=first[i],likes=[beer]
    if(i&&roll(2))likes.push((beer+1+roll(2))%3)
    return {id,name:people[id],likes,from:null,plus:i===pair?beer:null}
  })
  // Vary demand without making a perfect day impossible. A visitor whose
  // old favourite is the next stop's specialty can rediscover it there.
  const flexible=[1,2,3,4].filter(i=>first[i]===(i<3?1:2))
  if(flexible.length){
    const g=guests[flexible[roll(flexible.length)]]
    g.likes=[(g.likes[0]+1+roll(2))%3]
    if(g.plus!==null)g.plus=g.likes[0]
  }
  for(const g of guests)if(g.plus===null&&g.likes.length===2&&roll(2))g.likes.reverse()
  return {seed,stock:[2,2,2],stop:0,orders:[0,0,0],sent:[false,false,false],
    tables:[guests.slice(0,3),guests.slice(3,5),guests.slice(5)],actions:[],history:[],result:null}
}
export const guest=s=>s.result?null:s.tables[s.stop][0]
export function options(s){
  const g=guest(s)
  if(!g)return []
  const moves=[]
  s.stock.forEach((n,i)=>{if(n>0)moves.push('pour'+i)})
  if(s.stop<2&&!s.sent[s.stop]&&g.from===null)moves.push('send')
  return moves
}
export function play(s,action){
  if(!options(s).includes(action))return false
  const stop=s.stop,person=s.tables[stop].shift()
  const beer=action==='send'?-1:Number(action.at(-1))
  let orders=0
  if(beer<0){
    const next=stop+1
    const likes=Array.from(new Set([...person.likes,next]))
    s.sent[stop]=true
    s.tables[next].unshift({...person,likes,from:stop,plus:next})
  }else{
    s.stock[beer]--
    orders=person.plus===beer?2:person.likes.includes(beer)?1:0
    s.orders[stop]+=orders
  }
  s.actions.push(action)
  s.history.push({stop,person,beer,orders})
  if(!s.tables[stop].length){
    if(stop<2)s.stop++
    else{
      const open=s.orders.filter(n=>n>=2).length
      const total=s.orders.reduce((sum,n)=>sum+n,0)
      const served=s.history.filter(r=>r.orders).length
      s.result={win:open===3&&served>=5,open,total,served}
    }
  }
  return true
}
export function readDoors(raw,create=fresh){
  let record
  try{record=JSON.parse(raw)}catch{return null}
  if(!record||!Number.isInteger(record.seed)||record.seed<0||record.seed>0xffffffff||
    !Array.isArray(record.actions)||record.actions.length>8)return null
  const s=create(record.seed)
  for(const action of record.actions)if(!play(s,action))return null
  const feedback=!!s.actions.length&&record.feedback===true
  const pick=record.selected
  const selected=!feedback&&!s.result&&Number.isInteger(pick)&&s.stock[pick]>0?pick:-1
  const prev=record.previous
  const previous=Array.isArray(prev)&&prev.length===3&&prev.every(n=>Number.isInteger(n)&&n>=0&&n<=6)?prev:null
  return {s,feedback,selected,previous}
}
