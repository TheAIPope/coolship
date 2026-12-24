// The delivery cellar, winter 1998. Only pushing the cart costs beer.
// The numbers are a puzzle about the last portion of a transfer, not a
// real flow model. Neither the estate's stock nor a Sunday is debited.
import {newRosa,readRosa,lotFromLost} from './rosa.js'
import {nextDawn} from './night-watch.js'

export const rescueKey='coolship-rescue-1', dawnKey='coolship-rescue-dawn-1'
// Row zero is the line of foeders. Rows one and two face the door.
// The last two visits are invitations from the morning tasting.
export const layouts=[
  {cart:9,leak:2,other:1,blocks:[5,7]},
  {cart:8,leak:1,other:0,blocks:[4,5]},
  {cart:11,leak:0,other:3,blocks:[2,7]},
  {cart:8,leak:0,other:3,blocks:[4,5]},
  {cart:10,leak:3,other:0,blocks:[7,6,9]},
  {cart:10,leak:1,other:2,blocks:[4,6]},
  {cart:8,leak:3,other:1,blocks:[2,6,7]},
  {cart:8,leak:2,other:0,blocks:[4,11]}
]
export const publicTrips=6
export function newRescue(lot=lotFromLost(null),trip=0,spare=false){
  const board=layouts[trip]
  spare=spare===true&&trip>=publicTrips
  const numbers=[11,17,24,31].filter(x=>x!==lot.number&&x!==lot.partner)
  const row=[0,1,2,3].map(i=>i===board.leak?lot.number:i===board.other?lot.partner:numbers.shift())
  return {v:1,lot,trip,...board,spare,blocks:board.blocks.slice(spare?1:0),numbers:row,mode:'search',
    history:[],litres:200,patched:false,helper:'',saved:false,rosa:0,won:false}
}
export function pours(g){
  const rosa=g.rosa,jan=g.litres-rosa
  const needR=80,needJ=g.patched?60:80
  const served=g.saved?Number(rosa>=needR)+Number(jan>=needJ):0
  return {rosa,jan,needR,needJ,served}
}
export function adjacent(a,b){
  return Math.abs(a%4-b%4)+Math.abs((a>>2)-(b>>2))===1
}
export function options(g){
  if(g.mode==='search')return ['find']
  if(g.mode==='plan')return ['roll']
  const moves=[]
  if(g.mode==='roll'){
    if(g.cart===g.leak)moves.push('rack')
    else{
      for(let i=0;i<12;i++)if(adjacent(i,g.cart)&&!g.blocks.includes(i))moves.push('go'+i)
      if(!g.helper)for(const i of g.blocks)moves.push('lift'+i)
    }
    if(!g.patched&&!g.helper)moves.push('patch')
  }else if(g.mode==='share'){
    if(g.rosa<g.litres)moves.push('more')
    if(g.rosa>0)moves.push('less')
    if(pours(g).served)moves.push('share')
  }
  return moves
}
function advance(g,a){
  if(!options(g).includes(a))return g
  const h={...g,history:[...g.history,a]}
  if(a==='find')h.mode='plan'
  if(a==='roll')h.mode='roll'
  if(a==='patch'){h.helper=a;h.patched=true}
  if(a.startsWith('lift')){
    h.helper=a
    h.blocks=g.blocks.filter(i=>i!==Number(a.slice(4)))
  }
  if(a.startsWith('go')){
    h.cart=Number(a.slice(2))
    h.litres-=10
    if(h.cart===h.other)h.patched=true
    if(h.litres===120&&h.cart!==g.leak)h.mode='result'
  }
  if(a==='rack'){
    h.mode='share'
    h.saved=true
    h.rosa=Math.ceil(g.litres/20)*10
  }
  if(a==='more'||a==='less'){
    h.rosa+=a==='more'?10:-10
    // Pouring back and forth is a preview. Store only the net change.
    if(g.history.at(-1)===(a==='more'?'less':'more'))h.history=g.history.slice(0,-1)
  }
  if(a==='share'){h.mode='result';h.won=pours(g).served===2}
  return h
}
function restore(lot,trip,history,spare){
  let g=newRescue(lot,trip,spare)
  for(const a of history){
    const next=advance(g,a)
    if(next===g)return null
    g=next
  }
  return g
}
export function playRescue(g,a){
  if(a==='undo'&&g.history.length)return restore(g.lot,g.trip,g.history.slice(0,-1),g.spare)
  if(g.mode==='result'){
    if(a==='again')return newRescue(g.lot,g.trip,g.spare)
    if(a==='new')return newRescue(g.lot,(g.trip+1)%publicTrips)
  }
  return advance(g,a)
}
export function readRescue(raw){
  try{
    const {v,lot,trip,history,spare}=JSON.parse(raw)
    if(v!==1||!Number.isInteger(trip)||!layouts[trip]||!Array.isArray(history)||history.length>24||
      !lot||!readRosa(JSON.stringify(newRosa(lot))))return null
    return restore(lot,trip,history,spare)
  }catch{return null}
}

// A host makes two trial blends. The remembered aroma, not a coin flip,
// identifies the rescued cask. The invitation waits indefinitely.
export function invitation(g){
  const {rosa,jan,needR,needJ}=pours(g)
  if(!g.saved||!pours(g).served||g.mode!=='result')return null
  return rosa>=needR&&(jan<needJ||rosa-needR>=jan-needJ)?'Rosa':'Jan'
}
export function sendSample(g,now){
  if(!invitation(g))return null
  return {v:1,run:g,sealed:now,due:nextDawn(now),choice:null}
}
export function readSample(raw){
  try{
    const x=JSON.parse(raw)
    const run=readRescue(JSON.stringify(x.run))
    if(x.v!==1||!run||!invitation(run)||!Number.isSafeInteger(x.sealed)||x.sealed<0||
      !Number.isSafeInteger(x.due)||x.due<=x.sealed||x.due-x.sealed>27*3600000||
      ![null,0,1].includes(x.choice))return null
    return {v:1,run,sealed:x.sealed,due:x.due,choice:x.choice}
  }catch{return null}
}
// A free hand, two orders and no lost young lambic give Jan time to
// swap empties. He takes one crate out of the way before Claire arrives.
export const spareEarned=g=>g.won&&g.patched&&!g.helper
export function visitHost(sample){
  if(!sample||sample.choice===null)return null
  return newRescue(sample.run.lot,glassNotes(sample).trip,spareEarned(sample.run))
}
export function glassNotes(sample){
  const {lot,litres,trip,patched}=sample.run
  const rosa=invitation(sample.run)==='Rosa'
  const partner=rosa?'stewed pear':patched?'fresh grain':'old oak'
  const answer=(lot.number+trip+litres/10+Number(rosa))%2
  const aromas=['White currant','Tart pear','Lemon peel','Green apple','Baked apple','Toasted oak','Dried apricot','Wild honey']
  const notes=Array(2).fill(aromas[aromas.indexOf(lot.note)^1]+' & '+partner)
  notes[answer]=lot.note+' & '+partner
  return {notes,answer,host:rosa?'Rosa':'Jan',trip:rosa?6:7}
}
export function pickGlass(sample,i,now){
  return sample&&sample.choice===null&&now>=sample.due&&[0,1].includes(i)?{...sample,choice:i}:sample
}
