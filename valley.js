// Three fictional summer journeys. A road has a sunset, never a real timer.
// A Sunday result supplies a label and regulars. It cannot pay for this drive.
import {readRosa,newRosa,lotFromLost,sameLot,goal,houses} from './rosa.js'
import {people} from './doors.js'

export const valleyKey='coolship-valley-1'
export const tourKey='coolship-valley-tour-1'
export const target=4
export const years=[1991,1994,1996]
export const venues=['rosa','jan']
export const other=id=>id==='rosa'?'jan':'rosa'
export function inherit(g,lot=lotFromLost(null)){
  const end=g?.phase==='result'
  return {lot:g?.lot||lot,rosa:Number(!end||g.seats>=goal),jan:Number(end&&g.shared>=houses),
    lesson:end?g.lesson:'next'}
}
export const sameStart=(a,b)=>a.rosa===b.rosa&&a.jan===b.jan&&a.lesson===b.lesson&&sameLot(a.lot,b.lot)
// The library bottle was set aside before Rosa filled a single pitcher.
export function newValley(origin=inherit(),trip=0){
  return {v:1,origin,trip,turn:0,at:'cross',phase:'drive',history:[],rosa:origin.rosa,jan:origin.jan,
    bottle:true,taught:false,fruit:false,won:false}
}
export function rider(g,turn=g.turn){
  const n=(g.trip+(g.origin.lesson==='seat'?2:0))%4
  const fruitTurn=1+(n>>1)
  const first=n%2?'jan':'rosa'
  const likes=turn===fruitTurn?'cherry':!turn?first:other(first)
  const id={rosa:0,jan:2,cherry:1}[likes]+(g.trip>=2?3:0)
  return {id,name:people[id],likes}
}
export const harvest=g=>g.turn>0&&g.history[g.turn*3-2]==='orchard'
export const happy=(g,id=g.at)=>rider(g).likes==='cherry'?harvest(g):rider(g).likes===id
export function options(g){
  if(g.phase==='drive')return venues.slice()
  if(g.phase==='night')return ['next']
  if(g.phase!=='detour')return []
  const moves=[]
  if(g.bottle||happy(g))moves.push(other(g.at))
  if(g.turn<2){
    if(!g.fruit)moves.push('orchard')
    if(g.bottle)moves.push('cellar')
  }
  moves.push('home')
  return moves
}
export function preview(g,a){
  if(!options(g).includes(a))return null
  const delta={rosa:0,jan:0}
  if(g.phase==='drive')delta[a]=1+Number(happy(g,a))+Number(g.taught)
  else if(venues.includes(a))delta[a]=g.bottle?2:1
  else if(a==='home'&&g.turn===2&&g.bottle)delta[g.at]=1
  else if(a==='next'&&g.at==='orchard'){
    const host=g.history[3*g.turn]
    delta[host]=1
    if(rider(g,g.turn+1).likes==='cherry')delta[other(host)]=1
  }
  return delta
}
function commit(g,a){
  const d=preview(g,a)
  if(!d)return g
  const h={...g,history:[...g.history,a],rosa:g.rosa+d.rosa,jan:g.jan+d.jan}
  if(g.phase==='night')return {...h,turn:g.turn+1,phase:'drive',at:'cross'}
  if(g.phase==='drive')return {...h,phase:'detour',at:a}
  if(a==='cellar'){h.bottle=false;h.taught=true}
  if(a==='orchard')h.fruit=true
  if(venues.includes(a))h.bottle=false
  if(a!=='home')h.at=a
  h.phase=g.turn===2?'result':'night'
  h.won=h.phase==='result'&&h.rosa>=target&&h.jan>=target
  return h
}
function replay(origin,trip,history){
  let g=newValley(origin,trip)
  for(const action of history){
    const h=commit(g,action)
    if(h===g)return null
    g=h
  }
  return g
}
export function playValley(g,a){
  if(a==='again'&&g.phase==='result')return newValley(g.origin,g.trip)
  if(a==='new'&&g.phase==='result')return newValley(g.origin,(g.trip+1)%4)
  if(a==='undo'&&g.history.length)return replay(g.origin,g.trip,g.history.slice(0,-1))
  return commit(g,a)
}
export function readValley(raw){
  try{
    const x=JSON.parse(raw)
    if(x?.v!==1||!Number.isInteger(x.trip)||x.trip<0||x.trip>3||!Array.isArray(x.history)||x.history.length>8)return null
    const {lot,rosa,jan,lesson}=x.origin
    if(!lot||![0,1].includes(rosa)||![0,1].includes(jan)||!['seat','next'].includes(lesson)||
      !readRosa(JSON.stringify(newRosa(lot))))return null
    return replay({lot,rosa,jan,lesson},x.trip,x.history)
  }catch{return null}
}

// A trip and a blend uniquely identify its own playable Open Doors tour.
// Replaying the road never overwrites the stand-alone tour or another route.
export function tourSlot(g){
  const {lot,lesson,rosa,jan}=g.origin
  return [tourKey,lot.name,lot.number,lot.note,lot.partner,lot.parts,lot.guests,lesson,
    rosa,jan,g.trip,...g.history].join('-')
}
