import {storage,extend,rackCosts} from './sim.js'
import {startShift,readShift,move,book,outcomes,collect,nextPickup,give} from './rack-shift.js'

// Only the booking, rack purchase and final bill change the farm. The
// optional draft remembers hand movements, never a replacement farm.
export function rackSession(farm,saved){
  const practice=!farm
  let previous=saved
  const s=farm||{cash:2400,turn:0,log:[],rackRuns:0,rackRegulars:[]}
  if(practice&&previous){
    if(!Number.isSafeInteger(previous.round)||previous.round<0)previous=null
    else {
      s.rackRuns=previous.round
      s.racks=previous.racks===2?2:1
      if(s.racks===2)s.cash-=rackCosts[0]
      s.rackRegulars=[0,1,2].map(i=>previous.regulars?.[i]===true)
    }
  }
  const round=s.rackRuns||0,regulars=s.rackRegulars||[]
  if(!practice&&(previous?.farm!==s.seed||previous?.round!==round))previous=null
  let shift=readShift(previous?.shift,Math.max(storage(s).free,s.rackVisit?.used||0),regulars)
  if(shift?.seed!==round)shift=startShift(round)
  let result=null,steps=[],remaining=null
  if(practice&&['packed','pickup','result'].includes(previous?.phase)&&!shift.queue.length&&shift.cart===null)book(s,shift)
  function pickup(){
    if(!s.rackVisit)return false
    if(practice)s.turn=s.rackVisit.due
    if(s.turn<s.rackVisit.due)return false
    remaining=s.rackVisit.stacks
    steps=[]
    return true
  }
  function deliver(i){
    if(!remaining)return false
    const next=give(remaining,i)
    if(next===remaining)return false
    steps.push(i)
    remaining=next
    return true
  }
  function settle(){
    if(result||!remaining||nextPickup(remaining))return false
    result=collect(s)
    return true
  }
  if(['pickup','result'].includes(previous?.phase)&&pickup()){
    if(Array.isArray(previous.steps))for(const i of previous.steps.slice(0,6))if(!deliver(i))break
    if(practice&&previous.phase==='result')settle()
  }
  function phase(){
    return result?'result':remaining?'pickup':s.rackVisit?'packed':storage(s).free?'load':'full'
  }
  function save(){
    if(!practice&&result)return null
    return {phase:phase(),farm:s.seed,round,racks:s.racks,regulars,shift,steps}
  }
  return {s,practice,save,get phase(){return phase()},get shift(){return shift},get result(){return result},
    get stacks(){
      return remaining||s.rackVisit?.stacks||shift.stacks.slice(0,Math.min(2,storage(s).free)*2)
    },
    get favour(){return s.rackVisit?.favour??shift.favour},
    get prediction(){return outcomes(this.stacks,regulars,this.favour)},
    move(action){
      if(phase()!=='load')return false
      const next=move(shift,action,storage(s).free,regulars)
      if(shift===next)return false
      shift=next
      return true
    },
    again(retry){
      if(!practice)return rackSession(s)
      // Replaying restores the exact wagon and the starting budget.
      return rackSession(null,{round:retry?round:round+1,regulars:retry?regulars:s.rackRegulars,racks:retry?1:s.racks})
    },
    book:()=>book(s,shift),expand:()=>extend(s),pickup,deliver,settle}
}
