import {preview,release,seasons} from './sim.js'
import {pending} from './bequests.js'
import {activePass,redeemPass} from './pass-legacy.js'

// A personal preference lives on the first label she remembers. The market
// score matters to the brewer, but it doesn't decide what a regular likes.
export const descriptions=['Tartness','Wild hay','Orchard fruit','Toasted oak','Honey','Dry finish']
export const asks=[
  {name:'Just as I remember',quote:'The same again, if you can.',change:[0,0,0,0,0,0],extra:0},
  {name:'For a fruit tart',quote:'A little more pear this time. Something for the bakery next door.',change:[-2,-4,13,-4,5,-5],extra:40},
  {name:'For supper',quote:'Something drier to go with the cheese. I’ll take it back on the tram.',change:[2,5,-6,3,-7,11],extra:60}
]
const defaultTaste=[57,38,64,28,27,69]
const date=t=>seasons[t%4]+' '+(1900+Math.floor(t/4))
export const calling=s=>s.turn>=(s.regular?.due??0)
export function favourite(s){
  const earlier=s.regular?.favourite||s.releases.find(r=>r.profile?.length===7)
  return earlier?{name:earlier.name,turn:earlier.turn,profile:earlier.profile.slice()}:
    {name:'Market Morning',turn:s.turn,profile:[...defaultTaste,65],first:true}
}
export function menu(s){
  const held=new Set(pending(s))
  return s.barrels.filter(b=>b.liters>=10&&!held.has(b))
}
export function ratio(a,b,n,scale=1){
  if(!Number.isInteger(n)||n<1||n>5||a===b||![1,2].includes(scale))return null
  return {[a]:(6-n)*10*scale,[b]:n*10*scale}
}
const fits=(list,mix)=>mix&&Object.entries(mix).every(([id,liters])=>list.some(b=>b.id===Number(id)&&b.liters>=liters))
export function order(s,index=0){
  const visits=s.regular?.visits||0
  if(!Number.isInteger(index)||!asks[index]||index>visits)throw Error('That request isn’t open yet.')
  const job=asks[index],label=favourite(s),casks=menu(s)
  const target=job.change.map((d,i)=>Math.min(100,Math.max(0,label.profile[i]+d)))
  const weight=job===asks[1]?[1,1,3,1,1,1]:job===asks[2]?[1,1,1,1,1,3]:[1,1,2,1,1,2]
  const options=[]
  for(const a of casks)for(const b of casks)if(a.id<b.id)for(let n=1;n<=5;n++){
    const mix=ratio(a.id,b.id,n)
    if(!fits(casks,mix))continue
    const glass=preview(s,mix),gap=target.map((v,i)=>glass.profile[i]-v)
    const distance=gap.reduce((t,v,i)=>t+Math.abs(v)*weight[i],0)/8
    options.push({a:a.id,b:b.id,n,glass,gap,distance})
  }
  options.sort((a,b)=>a.distance-b.distance||b.glass.score-a.glass.score)
  const best=options[0]
  // An aged-out favourite can become impossible. She'll happily discover
  // something new, but the premium for recreating her glass is absolute.
  const lesson=activePass(s)
  const usual=Math.max(4.5,7.15-.65*Math.min(visits,4),best?.distance??0)
  const limit=usual+(lesson?.kept?3:0)
  function sample(a,b,n,scale=1){
    const mix=ratio(a,b,n,scale)
    if(!fits(casks,mix)||scale===2&&visits<2)return null
    const o=options.find(v=>a===v.a&&b===v.b&&n===v.n||a===v.b&&b===v.a&&n===6-v.n)
    if(!o)return null
    const taste=preview(s,mix)
    const close=o.distance<=limit,faithful=o.distance<=7.15
    // One lesson helps one order, regardless of how many cases she buys.
    const bonus=close?(faithful?110+job.extra+Math.min(90,visits*15):45)*scale+(lesson?.bonus||0):0
    const tip=close?Math.min(100-s.rep-taste.rep,(faithful?2:1)+(scale-1)*2):0
    const strongest=o.gap.map((v,i)=>Math.abs(v)*weight[i])
    const axis=strongest.indexOf(Math.max(...strongest))
    return {...o,a,b,n,mix,taste,bonus,tip,scale,close,faithful,axis,discovery:close&&o.distance>usual}
  }
  function help(a,b,n){
    const good=options.filter(v=>v.distance<=limit)
    const closest=good.find(v=>v.a===a&&v.b===b||v.a===b&&v.b===a)
    if(closest){
      const step=closest.a===a?closest.n:6-closest.n
      return {id:n<step?b:a,change:false}
    }
    const other=good.find(v=>v.a===a||v.b===a||v.a===b||v.b===b)??best
    if(!other)return null
    const replace=other.a===a||other.b===a?b:a
    const id=[other.a,other.b].find(i=>i!==a&&i!==b)
    return {replace,id,change:true}
  }
  return {job,target,casks,sample,help,best,options,label,visits,lesson}
}
export function deliver(s,ticket){
  if(!calling(s)||ticket.turn!==s.turn)throw Error('Adèle has already left. Check her return date.')
  const {a,b,n,scale,index}=ticket
  const {label,sample,visits,job,lesson}=order(s,index)
  const o=sample(a,b,n,scale)
  if(!o?.close)throw Error('Try another glass before you bottle this one.')
  const echo=o.faithful&&index===0
  const name=String(ticket.name||'').trim().slice(0,40)||(echo?label.name:'Market Morning')
  release(s,o.mix,name,{bonus:o.bonus,tip:o.tip})
  const r=s.releases[0]
  const brussels=scale===2
  r.adel={request:job.name,bonus:o.bonus,tip:o.tip,faithful:o.faithful,brussels,visit:visits+1,original:label.name}
  if(lesson){
    const {name,bonus,from,to,generation}=lesson
    r.adel.lesson={name,bonus,from,to,generation}
    redeemPass(s,lesson)
  }
  const next=visits===0?1:brussels?4:2
  const regular=s.regular={
    visits:visits+1,due:s.turn+next,brussels:brussels||!!s.regular?.brussels,
    favourite:label.first?{name,turn:s.turn,profile:r.profile.slice()}:label,
    last:name,total:(s.regular?.total||0)+r.bottles
  }
  const extra=lesson?' including Fr '+lesson.bonus+' for '+lesson.name:''
  const note=date(s.turn)+' · Adèle bought '+r.bottles+' bottles of “'+name+'”'+(brussels?' for the Brussels café':'')+'. Includes a Fr '+o.bonus+' bonus'+extra+'. Back in '+date(regular.due)+'.'
  s.log.unshift(note)
  for(const b of s.barrels)if(o.mix[b.id])b.history.unshift(note)
  return r
}
