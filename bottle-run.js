// A fictional shared delivery circuit in winter 1988. Each slot carries a
// single case, full or empty. Save decisions, never the computed score.
export const runKey='coolship-bottle-run-1'
export const places={farm:'Farm',inn:'Inn',cafe:'Café',jan:'Jan'}
export const pubs=['inn','cafe']
// Customer, extra glass, snowy road, late bottling at Jan's.
const wind=[
  ['cafe','inn'],['inn','cafe',null,true],
  ['cafe','cafe',['inn','jan']],['inn','inn',['cafe','jan']],
  ['inn','cafe',['farm','jan']],['cafe','inn',['farm','jan']],
  ['inn','inn',['inn','cafe'],true],[null,null,null,true]
]
const number=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
export function newRun(seed=0,label=3){
  if(!number(seed,0,999999)||!number(label,1,6))throw Error('Unknown round')
  const [order,extra,slow=null,late=false]=wind[seed%wind.length]
  const finale=!order
  return {seed,label,order,extra,slow,late,finale,target:finale?6:5,day:1,phase:'plan',route:[],history:[],
    at:'farm',leg:0,load:['beer','beer'],glass:{inn:2,cafe:2},dropped:[],bank:0,
    picked:false,served:false,won:false,early:false,stowed:0}
}
export const glassCount=g=>g.bank+g.load.filter(x=>x==='glass').length
export const slowRoad=(g,a,b)=>g.day===2&&g.slow?.includes(a)&&g.slow.includes(b)
export const cost=(g,path=g.route)=>path.reduce((n,b,i)=>n+1+Number(!!slowRoad(g,path[i-1]||'farm',b)),0)
export const nextStop=g=>g.route[g.leg]||(g.day===1&&!g.late&&g.load.length<3&&!g.picked?'jan':'farm')
export const canDrive=g=>g.day===1?g.route.length===2:g.route.length>0
export const capacity=g=>3-g.load.length
export function canAdd(g,id){
  if(g.phase!=='plan'||g.route.at(-1)===id)return false
  if(g.day===1)return pubs.includes(id)&&!g.route.includes(id)
  if(!pubs.includes(id)&&!(id==='jan'&&!g.picked&&!g.route.includes('jan')))return false
  return cost(g,[...g.route,id])<=3
}
const copies=n=>Array(n).fill('glass')
function unload(g,at){
  const v={...g,at,leg:g.leg+1,load:g.load.slice(),glass:{...g.glass}}
  if(at==='farm'){
    if(g.day===1)return {...v,phase:'turn',bank:glassCount(g),load:g.picked?['jan']:[]}
    v.won=v.served&&v.dropped.length===2&&glassCount(v)===v.target&&(!v.finale||v.bank>v.stowed)
    v.early=v.won&&cost(g)<3
    v.phase='result'
    return v
  }
  if(at==='jan'){
    // Normally Jan helps when the van is full. For the feast he needs
    // our help, even if there's space. Never count a case twice.
    if(v.load.length===3||(v.finale&&v.load.includes('glass'))){
      const i=v.load.indexOf('glass')
      if(i<0)throw Error('No space at the blender')
      v.load.splice(i,1)
      v.bank++
    }
    v.picked=true
    v.load.push('jan')
    return v
  }
  if(!v.dropped.includes(at)){
    v.load.splice(v.load.indexOf('beer'),1)
    v.dropped=[...v.dropped,at]
  }
  if(g.day===1){v.phase='pickup';return v}
  if((at===g.order||g.finale)&&v.load.includes('jan')){
    v.load.splice(v.load.indexOf('jan'),1)
    v.served=true
  }
  const n=Math.min(capacity(v),v.glass[at])
  v.load.push(...copies(n))
  v.glass[at]-=n
  return v
}
export function playRun(g,a){
  let v
  if(g.phase==='plan'){
    if(canAdd(g,a))v={...g,route:[...g.route,a]}
    else if(a==='undo'&&g.route.length)return {...g,route:g.route.slice(0,-1),history:g.history.slice(0,-1)}
    else if(a==='go'&&canDrive(g))v={...g,phase:'drive'}
  }else if(g.phase==='drive'&&a==='arrive'){
    v=unload(g,nextStop(g))
  }else if(g.phase==='pickup'&&['take0','take1','take2'].includes(a)){
    const n=Number(a.slice(-1))
    if(n<=capacity(g)&&n<=g.glass[g.at]&&g.load.length+n>=2)
      v={...g,phase:'drive',load:[...g.load,...copies(n)],glass:{...g.glass,[g.at]:g.glass[g.at]-n}}
  }else if(g.phase==='turn'&&a==='next'){
    const glass={...g.glass}
    for(const id of g.finale?pubs:[g.extra])glass[id]++
    v={...g,day:2,phase:'plan',leg:0,route:[],stowed:g.bank,dropped:[],glass,
      load:['beer','beer',...g.load]}
  }else if(g.phase==='result'){
    if(a==='again')return newRun(g.seed,g.label)
    if(a==='new'&&g.won)return newRun((g.seed+1)%1000000,g.label)
    if(a==='redo')return replay(g.seed,g.label,g.history.slice(0,g.history.indexOf('next')+1))
  }
  return v?{...v,history:[...g.history,a]}:g
}
function replay(seed,label,history){
  let g=newRun(seed,label)
  for(const a of history){
    if(typeof a!=='string'||g.phase==='result'||a==='undo')return null
    const next=playRun(g,a)
    if(next===g)return null
    g=next
  }
  return g
}
export const writeRun=g=>JSON.stringify({v:1,seed:g.seed,label:g.label,history:g.history})
export function readRun(raw){
  try{
    const data=JSON.parse(raw)
    if(data?.v!==1||!Array.isArray(data.history)||data.history.length>18)return null
    if(!number(data.seed,0,999999)||!number(data.label,1,6))return null
    return replay(data.seed,data.label,data.history)
  }catch{return null}
}
// Forecast the actual exchanges in route order. No special rules for hints.
export function preview(g){
  if(g.phase!=='plan'||g.day!==2)return null
  let v={...g,phase:'drive'}
  for(const stop of g.route)v=unload(v,stop)
  return v
}
export function options(g){
  if(g.phase!=='plan'||g.day!==2)return []
  const found=[]
  function tryRoute(v){
    if(v.route.length&&unload(preview(v),'farm').won){found.push(v.route);return}
    for(const id of [...pubs,'jan'])if(canAdd(v,id))tryRoute(playRun(v,id))
  }
  tryRoute(g)
  return found.sort((a,b)=>cost(g,a)-cost(g,b))
}
