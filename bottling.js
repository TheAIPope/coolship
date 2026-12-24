// Three representative bottles at a shared bench, winter 1988. Height is
// measured in thousandths of a scene unit. Time is active play in ms.
// This small independent game has no farm stock or calendar dependency.
export const shiftKey='coolship-bottling-night-1'
const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max
const within=(n,lo,hi)=>Math.min(hi,Math.max(lo,n))
export const size=g=>g.seals.length
export function fromVan(run,id=3){
  const trip=run?.won&&run.phase==='result'
  return {label:trip?run.label:id,route:trip?run.seed%8+1:0,jan:!!(trip&&run.bank>run.stowed)}
}
export const sameDelivery=(a,b)=>a.label===b.label&&a.jan===b.jan&&a.route===b.route
export function startShift(delivery=fromVan(),rush=false,previous=null){
  return {v:1,...delivery,phase:'slide',level:0,spills:0,pulses:0,seals:[],janUsed:-1,
    rush,elapsed:0,previous,choice:null}
}
export const allowance=g=>19000+(g.previous?.choice==='give'?4000:0)
export const timeLeft=g=>allowance(g)-g.elapsed
export const ticking=g=>g.rush&&['slide','fill','spill','cork'].includes(g.phase)&&
  (g.phase!=='slide'||!!(g.elapsed||size(g)||g.spills))
export const hasSpare=g=>g.previous?.choice==='keep'&&!g.seals.includes('reserve')
export const hasJan=g=>g.jan&&g.janUsed===-1
export const helped=g=>size(g)===g.janUsed
export const band=g=>[[2410,2770],[2470,2720],[2510,2690]][Math.min(2,size(g))]
export const atMark=(g,y=g.level)=>y>=band(g)[0]&&y<=band(g)[1]
export function advanceTimer(g,ms){
  if(!ticking(g)||!Number.isFinite(ms)||ms<=0)return g
  const elapsed=Math.min(allowance(g),g.elapsed+Math.round(ms))
  return elapsed===allowance(g)?{...g,elapsed,phase:'late'}:{...g,elapsed}
}
// The valve steps down to a trickle at the shoulder. Model a hold from
// its initial level, not from the number of frames the phone displayed.
export function stream(g,ms){
  const i=Math.min(2,size(g)),[low,high]=band(g)
  const body=[1.08,1.24,1.35][i],neck=[.56,.58,.61][i]
  const wide=within(2000-g.level,0,Math.max(0,ms)*body)
  const level=Math.round(g.level+wide+Math.max(0,ms-wide/body)*neck)
  const catchPoint=helped(g)?Math.floor((low+high)/2):high+1
  return Math.min(level,catchPoint)
}
// The first frame that crosses the mark must actually show it. If one
// frame stalls, carry forward the excess lag for this hold only. The
// optional bell still counts real time, and continued holding still spills.
export function firstMarkDelay(g,ms){
  const low=band(g)[0]
  if(helped(g)||stream(g,ms)<low)return null
  let left=0,right=Math.ceil(ms)
  while(left<right){
    const mid=Math.floor((right+left)/2)
    if(stream(g,mid)<low)left=mid+1
    else right=mid
  }
  return Math.max(0,ms-left-24)
}
export function measure(g){
  const [low,high]=band(g)
  return Math.min(Math.round((low+high)/2),g.level+(g.level<2000?510:255))
}
const seal=(g,kind)=>({...g,seals:[...g.seals,kind],pulses:0,level:0,phase:size(g)===2?'gift':'slide'})
export function work(g,a,value){
  switch(a){
    case 'set':
      if(g.phase==='slide')return {...g,phase:'fill'}
      break
    case 'jan':
      if(g.phase==='fill'&&hasJan(g))return {...g,janUsed:size(g)}
      break
    case 'small':case 'pour':{
      if(g.phase!=='fill'||(a==='pour'&&(!Number.isFinite(value)||value<=0)))break
      const level=a==='small'?measure(g):stream(g,value)
      if(level===g.level)break
      if(level>band(g)[1])return {...g,level:3000,phase:'spill',spills:Math.min(g.spills+1,999)}
      return {...g,level,phase:atMark(g,level)?'cork':'fill',pulses:Math.min(g.pulses+1,9999)}
    }
    case 'cork':
      if(g.phase==='cork')return seal(g,helped(g)?'jan':g.pulses===1?'clean':'topped')
      break
    case 'retry':
      if(g.phase==='spill')return {...g,phase:'slide',level:0,pulses:0}
      break
    case 'reserve':
      if(g.phase==='spill'&&hasSpare(g))return seal(g,'reserve')
      break
    case 'give':case 'keep':
      if(g.phase==='gift')return {...g,choice:a,phase:'result'}
      break
    case 'rush':case 'again':
      if(g.phase==='result'||g.phase==='late'){
        const previous=g.choice?{label:lastLabel(g),choice:g.choice}:g.previous
        return startShift(value||{label:g.label,jan:g.jan,route:g.route},a==='rush',previous)
      }
      break
  }
  return g
}
const choice=x=>x==='give'||x==='keep'
const label=n=>int(n,1,6)
export const writeShift=g=>JSON.stringify(g)
export function readShift(raw){
  try{
    const g=JSON.parse(raw)
    if(!g||g.v!==1||!label(g.label)||!int(g.route,0,8)||typeof g.jan!=='boolean'||(!g.route&&g.jan))return null
    if(g.previous!==null&&(!choice(g.previous?.choice)||!label(g.previous.label)))return null
    if(!['slide','fill','cork','spill','gift','result','late'].includes(g.phase))return null
    if(!Array.isArray(g.seals)||size(g)>3||g.seals.some(x=>!['clean','jan','topped','reserve'].includes(x)))return null
    if(!int(g.spills,0,999)||!int(g.pulses,0,9999)||!int(g.level,0,3000))return null
    if(!int(g.janUsed,-1,g.jan?Math.min(2,size(g)):-1))return null
    if(g.seals.some((x,i)=>(x==='jan')!==(i===g.janUsed)))return null
    const old=g.seals.filter(x=>x==='reserve').length
    if(old>1||old&&(g.previous?.choice!=='keep'||g.spills===0))return null
    if(typeof g.rush!=='boolean'||!int(g.elapsed,0,g.rush?allowance(g):0))return null
    if((g.phase==='late')!==(timeLeft(g)===0))return null
    if((g.phase==='result'?!choice(g.choice):g.choice!==null)||(['gift','result'].includes(g.phase)!==(size(g)===3)))return null
    if(g.phase==='cork'&&(!atMark(g)||!g.pulses))return null
    if(g.phase==='fill'&&(g.level>=band(g)[0]||!!g.level!==!!g.pulses))return null
    if(g.phase==='spill'&&(g.level!==3000||!g.spills||helped(g)))return null
    if(['slide','gift','result'].includes(g.phase)&&(g.level||g.pulses||helped(g)))return null
    return g
  }catch{return null}
}

// Fair mechanical travel on every device. A measured dose still takes
// time on the bell even when motion effects are switched off. The
// clock stops when the last cork is pressed, before the family decision.
export function travel(a,to){
  return ({set:310,pour:to.phase==='cork'?630:300,small:to.phase==='cork'?920:550,cork:1080})[a]||0
}
export function operate(g,a,value){
  const v=work(g,a,value)
  return v===g?g:advanceTimer(v,travel(a,v))
}
export const medallion=g=>!g.spills&&size(g)===3&&g.seals.every(x=>x==='clean')
export const lastLabel=g=>g.seals[2]==='reserve'?g.previous.label:g.label
export function resumeShift(saved,delivery){
  if(!saved)return startShift(delivery)
  if(!delivery.route||sameDelivery(saved,delivery))return saved
  if(saved.phase==='result')return work(saved,'again',delivery)
  if(saved.phase==='slide'&&!size(saved)&&!saved.spills&&!saved.elapsed)
    return startShift(delivery,saved.rush,saved.previous)
  return saved
}
