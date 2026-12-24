// A handover played with past cellar samples. No real beer, money or
// calendar belongs here. Every move is replayed against the same vintage.
export const practiceKey='coolship-pass-practice'
export const pairLimit=4
const ids=[1,2,3,4,5,6]
const kind=['Pear','Oak','Oak','Hay','Pear','Hay']
const plans=[
  ['Pear','Oak','Hay'],['Hay','Pear','Oak'],['Oak','Hay','Pear']
]
function shuffle(source,random){
  const a=source.slice()
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1))
    ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
}
function season(round,id){
  // The named family cask always carries the shared note. Two of its
  // neighbours change over a winter, so last year's notes are a clue.
  let seed=(Math.imul(round,2654435761)+39217)>>>0
  const random=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
  const [start,shared,end]=plans[round%plans.length]
  const other=ids.filter(n=>n!==id)
  const notes=round?shuffle([start,start,end,end,shared],random):kind.filter((_,i)=>i!==2)
  const before=[]
  before[id]=shared
  other.forEach((n,i)=>{before[n]=notes[i]})
  const change=[start,end].map((note,i)=>{
    const choices=ids.filter(n=>before[n]===note)
    return choices[round?Math.floor(random()*2):1-i]
  })
  const after=before.slice()
  after[change[0]]=end
  after[change[1]]=start
  const order=round?shuffle(ids,random):[5,2,4,6,3,1]
  // Avoid a static layout or the same solution every winter.
  if(order.every((n,i)=>n===i+1))order.reverse()
  return {before,after,change,order,start,shared,end}
}
export function newPass(round=0,id=3,birthday=false){
  if(!Number.isSafeInteger(round)||round<0||round>999999||!ids.includes(id))throw Error('Choose a vintage.')
  const vintage=season(round,id)
  if(birthday){
    // A second winter with the same reserve. Marie teaches from the
    // actual notes Henri left her. Only the two outside notes can swap.
    const {after:before,start,end}=vintage
    const change=[start,end].map((note,i)=>ids.filter(n=>before[n]===note)[(round+i)%2])
    const after=before.slice()
    after[change[0]]=end
    after[change[1]]=start
    let order=season(round+1707,id).order
    if(order.indexOf(id)===vintage.order.indexOf(id))order=order.slice(1).concat(order[0])
    Object.assign(vintage,{before,after,change,order})
  }
  return {round,id,...vintage,birthday,phase:'teach',history:[],mark:null,pair:[],tries:0,
    served:{},hint:false,won:false,kept:false}
}
export const limitFor=g=>g.birthday?3:pairLimit
export function left(g){
  return ids.filter(n=>!Object.values(g.served).some(pair=>pair.includes(n)))
}
// The marked note stays legible. Selected cases stay up until the player
// decides to serve or put the glasses down. Never hide them on a timer.
export function passBoard(g){
  const teach=g.phase==='teach',finish=g.phase==='result',available=left(g)
  return (teach?ids:g.order).map(id=>{
    const empty=!available.includes(id),marked=g.mark===id,selected=g.pair.includes(id)
    const visible=finish||marked||selected||g.hint&&g.change.includes(id)
    const note=empty?'':teach?g.before[id]:visible?g.after[id]:''
    return {id,note,empty,marked,selected}
  })
}
export function matchPair(g){
  if(g.pair.length!==2)return null
  const notes=g.pair.map(n=>g.after[n])
  if(notes[0]===notes[1])return null
  if(g.birthday){
    if(g.pair.includes(g.id))return !g.served.adele&&notes.includes(g.start)?'adele':null
    return !g.served.victor&&notes.includes(g.shared)&&notes.includes(g.end)?'victor':null
  }
  if(!g.served.victor&&notes.includes(g.shared)&&notes.includes(g.end)){
    if(g.served.adele&&twist(g,g.served.adele)&&g.pair.includes(g.id))return null
    return 'victor'
  }
  if(!g.served.adele&&notes.includes(g.start)){
    if(g.served.victor?.includes(g.id)&&twist(g))return null
    return 'adele'
  }
  return null
}
export const twist=(g,pair=g.pair)=>pair.length===2&&pair.every(n=>g.after[n]!==g.shared)
export function playPass(g,a){
  if(g.phase==='result'||typeof a!=='string')return g
  let edit
  if(/^c[0-5]$/.test(a)){
    const spot=Number(a[1])
    if(g.phase==='teach'){
      if(g.mark===spot+1)return g
      // Changing the chalk before the handover is free.
      return {...g,mark:spot+1,history:[a]}
    }
    const id=g.order[spot]
    if(g.pair.length>=2||g.pair.includes(id)||!left(g).includes(id))return g
    edit={pair:[...g.pair,id]}
  }else if(a==='key'&&g.phase==='teach'&&g.mark){
    edit={phase:'hunt'}
  }else if(a==='hint'&&g.phase==='hunt'&&!g.hint&&g.pair.length<2){
    edit={hint:true}
  }else if((a==='serve'||a==='again')&&g.phase==='hunt'&&g.pair.length===2){
    const guest=matchPair(g)
    if(a==='serve'&&!guest)return g
    const served=a==='serve'?{...g.served,[guest]:g.pair}:g.served
    const tries=g.tries+1,won=!!(served.adele&&served.victor)
    const done=won||tries>=limitFor(g)
    edit={served,tries,won,phase:done?'result':'hunt',pair:[],
      kept:won&&!Object.values(served).some(pair=>pair.includes(g.id))}
  }else return g
  return {...g,...edit,history:[...g.history,a]}
}
export function writePass(g,stamp=''){
  return JSON.stringify({version:1,stamp,round:g.round,id:g.id,birthday:g.birthday,history:g.history})
}
export function readPass(raw,stamp=''){
  try{
    const o=JSON.parse(raw)
    if(!o||o.version!==1||o.stamp!==stamp||!Number.isSafeInteger(o.round)||!ids.includes(o.id)||
      !Array.isArray(o.history)||o.history.length>3+3*pairLimit)return null
    if(o.birthday!==undefined&&typeof o.birthday!=='boolean'||o.birthday&&stamp)return null
    let g=newPass(o.round,o.id,o.birthday)
    for(const action of o.history){
      const next=playPass(g,action)
      if(next===g)return null
      g=next
    }
    return JSON.stringify(o.history)===JSON.stringify(g.history)?g:null
  }catch{return null}
}
