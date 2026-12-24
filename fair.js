// Road to Brussels. Volumes are fractions of one glass. Each order has a
// target for each beer, with a separate stop at every change of tap.
// The road owns no brewery stock, money, seasons or dawn clocks.
export const roadKey='coolship-road-1'
export const stops=[
  {name:'Family yard',count:4,goal:2,band:.112,speed:.37,record:390,
    intro:'Hold the tap. Let go when the beer reaches the gold band.'},
  {name:'Village fête',count:5,goal:3,band:.096,speed:.42,record:515,
    intro:'Léa brought cherry beer. Watch the order and pick the right tap.'},
  {name:'Cherry harvest',count:6,goal:4,band:.076,speed:.43,record:645,
    intro:'For a blend, stop at the first band. Switch taps for the second.'},
  {name:'Station café',count:7,goal:5,band:.078,speed:.46,record:895,
    intro:'One toast per fair. Call it before a pour for double cheers and points. The band gets narrower.'},
  {name:'Brussels',count:8,goal:6,band:.074,speed:.48,record:1100,
    intro:'The judges may ask for three pours in one glass. Six cheers win the cup.'}
]
export const tapNames=['Gold','Cherry']
const score=n=>Number.isSafeInteger(n)&&n>=0
const skill=k=>k==='steady'||k==='bold'
const blank=()=>Array(5).fill(0)
export const newRoad=()=>({open:0,stars:blank(),best:blank(),training:[],cup:false,lastBest:0,longest:0,run:null})
export function readRoad(raw){
  const empty=newRoad()
  let b
  try{b=JSON.parse(raw)}catch{return empty}
  if(!b||!score(b.open)||b.open>4||!Array.isArray(b.training)||b.training.length>b.open||
     !b.training.every(skill)||![b.stars,b.best].every(a=>Array.isArray(a)&&a.length===5&&a.every(score))||
     b.stars.some(n=>n>3)||!score(b.lastBest)||!score(b.longest))return empty
  // Ignore a damaged single shift without losing any of the stamps.
  const r=b.run
  if(r&&(!score(r.stop)||r.stop>b.open||!score(r.seed)||typeof r.last!=='boolean'||
     !['order','leg','points','served','miss','cheers','streak','chain','perfect','tries'].every(k=>score(r[k]))||
     !Number.isFinite(r.fill)||r.fill<0||r.fill>1||!Number.isFinite(r.ruby)||r.ruby<0||r.ruby>r.fill+.0001||
     !Number.isFinite(r.worst)||r.worst<0||r.worst>1||r.served+r.miss!==r.order||
     ended(r)||r.leg>=ticket(r).parts.length||r.fill>aim(b,r).target+aim(b,r).margin))b.run=null
  return b
}
export function beginShift(b,stop,seed,last=false){
  if(!score(stop)||stop>b.open||last&&!b.open)throw Error('Win the previous stop first.')
  b.run={stop,seed:seed>>>0,last,order:0,leg:0,points:0,served:0,miss:0,cheers:0,streak:0,chain:0,
    fill:0,ruby:0,worst:0,tries:0,perfect:0,short:false,toast:false,spent:false}
  return b.run
}
export function train(b,style){
  if(!skill(style)||b.training.length>=b.open||b.run)return false
  b.training.push(style)
  return true
}
const pick=(r,i,n)=>{
  let x=r.seed^Math.imul(r.order+1,1597334677)^Math.imul(i+1,3812015801)
  x=Math.imul(x^(x>>>15),2246822519)
  return ((x^(x>>>13))>>>0)%n
}
export function ticket(r){
  const n=r.order
  // The first guest returns once. Regenerate that same request from the
  // shift seed, even after a page reload, without storing a second ticket.
  if(!r.last&&n===3&&r.stop<2&&r.firstServed){
    return {...ticket({...r,order:0}),repeat:true,blind:!r.peek}
  }
  const level=r.last?Math.min(4,1+Math.floor(n/3)):r.stop
  if(!r.last&&level>=2&&n===5){
    const recipe=level===2?.5:[.25,.5,.75][pick(r,6,3)]
    return {level,guest:(r.seed%3+n)%3,recipe,parts:[{tap:r.pump===1?1:0,target:.8}]}
  }
  const layers=level===4&&(n%3===1||n===7)?3:level>=2&&(n%3!==2||level===4)?2:1
  const start=level===0?0:level===1&&!r.last?[1,0,1,1,0][n]:pick(r,2,2)
  const mark=level===0?[[.52,.61,.70][pick(r,5,3)],.83,.45,.72][n]:layers===3?.86:
    layers===2?[.74,.83,.89][pick(r,3,3)]:[.46,.61,.78,.87][pick(r,3,4)]
  const ends=layers===3?[.26,.56,mark]:layers===2?[[.3,.4,.47][pick(r,4,3)],mark]:[mark]
  return {level,guest:(r.seed%3+n)%3,parts:ends.map((target,i)=>({tap:(start+i)%2,target}))}
}
export const ended=r=>r.last?r.miss>=3:r.order>=stops[r.stop].count
export function showLine(r){
  if(!ticket(r).blind)return false
  r.peek=true
  return true
}
export const rush=r=>r.last&&r.order>=9
export const canToast=r=>!r.last&&r.stop>=3&&r.order!==5&&!r.spent&&!r.fill&&!r.leg&&!r.tries
export function toastRisk(r){
  if(!canToast(r))return false
  r.toast=!r.toast
  return true
}
export function aim(b,r=b.run){
  const ticketNow=ticket(r),{level,parts}=ticketNow
  const {tap,target}=parts[r.leg]
  const steady=b.training.filter(k=>k==='steady').length
  const pace=r.last?Math.min(1.45,1+Math.max(0,r.order-9)*.025):1
  const rate=stops[level].speed*(tap===1?.88:1)*pace
  const tightening=r.last?Math.max(.6,1-Math.max(0,r.order-15)*.02):1
  const margin=Math.min(.99-target,.125,stops[level].band*(1+.12*steady)*(r.toast?.66:1)*tightening)
  return {...ticketNow,tap,target,rate,margin}
}
export function startPull(b,tap){
  const r=b.run
  if(!r||ended(r)||![0,1].includes(tap))return false
  if(ticket(r).recipe)r.pump=tap
  else if(aim(b).tap!==tap)return false
  r.tries++
  return true
}
export function flow(b,seconds){
  const r=b.run,a=aim(b)
  const add=Math.min(1-r.fill,Math.max(0,seconds)*a.rate)
  r.fill+=add
  if(a.tap===1)r.ruby+=add
  return r.fill>a.target+a.margin
}
export function releaseTap(b){
  const r=b.run,a=aim(b)
  if(!r.tries||ended(r))throw Error('Open a tap first.')
  if(a.recipe)delete r.pump
  const under=r.fill<a.target-a.margin
  if(under&&a.recipe)return {kind:'mix'}
  if(under&&!rush(r)){
    if(a.blind)r.peek=true
    r.short=true
    return {kind:'low'}
  }
  const miss=under||r.fill>a.target+a.margin
  r.worst=Math.max(r.worst,Math.abs(r.fill-a.target)/a.margin)
  if(!miss&&r.leg+1<a.parts.length){
    r.leg++
    r.tries=0
    return {kind:'switch'}
  }
  const toast=r.toast
  const recipeHit=!!a.recipe&&!miss&&Math.abs(r.ruby/r.fill-a.recipe)<=.08
  const memory=!!a.blind&&!miss
  const perfect=!miss&&!r.short&&r.worst<=.42&&(!a.recipe||recipeHit)
  if(!r.order&&!r.last&&r.stop<2)r.firstServed=!miss
  let points=0
  if(miss){r.miss++;r.streak=0}
  else{
    r.served++
    r.cheers+=toast||recipeHit?2:1
    r.streak++
    r.chain=Math.max(r.chain,r.streak)
    if(perfect)r.perfect++
    const bold=b.training.filter(k=>k==='bold').length
    points=(60+(!r.short?20+bold*10:0)+(perfect?30:0)+Math.min(r.streak-1,5)*8)*(toast?2:1)
    points+=memory?60:recipeHit?80:0
    r.points+=points
  }
  const result={kind:miss?'spill':'served',memory,recipeHit,under,points,toast,perfect,short:r.short,fill:r.fill,
    red:r.fill?r.ruby/r.fill:0,streak:r.streak}
  if(toast)r.spent=true
  r.order++
  r.leg=r.fill=r.ruby=r.tries=r.worst=0
  r.short=r.toast=false
  return result
}
export function finishShift(b){
  const r=b.run
  if(!r||!ended(r))return null
  const i=r.stop,t=stops[i],win=!r.last&&r.cheers>=t.goal
  const stars=win?1+Number(r.miss===0)+Number(r.points>=t.record):0
  const result={...r,win,stars,prior:r.last?b.lastBest:b.best[i],advance:false}
  if(r.last){
    b.lastBest=Math.max(b.lastBest,r.points)
    b.longest=Math.max(b.longest,r.served)
  }else{
    b.best[i]=Math.max(b.best[i],r.points)
    b.stars[i]=Math.max(b.stars[i],stars)
    if(win&&i===4)b.cup=true
    if(win&&i===b.open&&i<4){b.open++;result.advance=true}
  }
  b.run=null
  return result
}
