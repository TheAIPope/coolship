// Fictional Sundays. The old café can supply a bottle label, never its stock.
// Store decisions and the current demonstration, independent of any clock.
export const quietKey='coolship-quiet-years-1'
export const labels=['','The Mill','Willow','Old Chapel','The Bridge','First Frost','Orchard']
export function keepsake(bar){
  const gifts=bar?.won?bar.years.flatMap((y,i)=>y.given.filter(c=>c.id).map(c=>({id:c.id,year:1962+i}))):[]
  return gifts.find(c=>c.id===3)??gifts.at(-1)??{id:3,year:0}
}
const validSeed=n=>Number.isInteger(n)&&n>=0&&n<=999999
const routes=['cellar','attic']
const other=r=>routes[Number(r==='cellar')]
const marks=['low','high','clean','recovered']
const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max
export function sunday(seed=0,bottle=keepsake()){
  return {v:1,seed,bottle,phase:'door',first:null,visits:[],miss:null,glass:0,vent:0,shared:false}
}
export const second=g=>g.visits.length===2||g.visits.length===1&&g.phase!=='report'
export const route=g=>!g.first?null:second(g)?other(g.first):g.first
export const paid=g=>g.visits.reduce((n,v)=>n+(v==='clean'?50:25),0)+(g.shared?25:0)
export const funded=g=>paid(g)>=100
export const familyBottle=g=>labels[g.bottle.id]+(g.bottle.year?' ’'+String(g.bottle.year).slice(2):'')
export const tourName=g=>route(g)==='cellar'?'Cellar':'Coolship attic'
export const wind=g=>['East wind','Still night','West wind','Light breeze'][g.seed%4]
export function draw(g){
  // A gust needs a narrower opening. The first Sunday has a wider margin.
  const mark=[2,5,3,4][g.seed%4], width=second(g)?0:1
  return {mark,min:mark-width,max:mark+width}
}
export function pourBand(g){
  const goal=[.60,.79,.38,.69][g.seed%4], margin=second(g)?.13:.16
  return {goal,min:goal-margin,max:goal+margin}
}
export function judge(value,{min,max}){
  return value<min?'low':value>max?'high':'clean'
}
export const ready=g=>judge(g.vent,draw(g))==='clean'
function grade(g,mark){
  if(mark!=='clean')return {...g,phase:'miss',miss:mark}
  return {...g,phase:'report',visits:[...g.visits,g.miss?'recovered':'clean'],miss:null}
}
export function visit(g,a,value){
  switch(g.phase){
    case 'door':if(a==='open')return {...g,phase:'choose'};break
    case 'choose':if(routes.includes(a))return {...g,first:a,phase:'walk'};break
    case 'walk':if(a==='start'||a==='jump')return {...g,phase:route(g)};break
    case 'cellar':
      if(a==='step'&&g.glass<10)return {...g,glass:g.glass+1}
      if(a==='empty'&&g.glass)return {...g,glass:0}
      if(a==='serve'&&g.glass)return grade(g,judge(g.glass/10,pourBand(g)))
      if(a==='pour'&&!g.glass&&Number.isFinite(value)&&value>=0&&value<=1)
        return grade({...g,glass:Math.round(value*10)},judge(value,pourBand(g)))
      break
    case 'attic':
      if(a==='adjust'&&int(value,0,6)&&g.vent!==value)return {...g,vent:value}
      if(a==='more'&&g.vent<6)return {...g,vent:g.vent+1}
      if(a==='less'&&g.vent>0)return {...g,vent:g.vent-1}
      if(a==='test')return grade(g,judge(g.vent,draw(g)))
      break
    case 'miss':if(a==='retry')return {...g,glass:0,phase:route(g)};break
    case 'report':
      if(g.visits.length===1&&a==='next')return {...g,phase:'walk',glass:0,vent:0}
      if(g.visits.length===2){
        if(a==='finish')return {...g,phase:'result'}
        if(a==='bottle'&&paid(g)===75)return {...g,phase:'result',shared:true}
      }
      break
    case 'result':
      if(a==='again')return sunday(g.seed,g.bottle)
      if(a==='new')return sunday((g.seed+1)%1000000,g.bottle)
  }
  return g
}
export function readQuiet(raw){
  try{
    const q=JSON.parse(raw), b=q?.bottle
    if(q?.v!==1||!validSeed(q.seed)||!int(b?.id,1,6)||!(b.year===0||int(b.year,1962,1965)))return null
    if(!Array.isArray(q.visits)||q.visits.length>2||!q.visits.every(v=>v==='clean'||v==='recovered'))return null
    if(!int(q.glass,0,10)||!int(q.vent,0,6)||typeof q.shared!=='boolean'||![null,...marks.slice(0,2)].includes(q.miss))return null
    const n=q.visits.length
    if(['door','choose'].includes(q.phase)){
      if(q.first!==null||n||q.miss||q.vent||q.glass||q.shared)return null
      return {...sunday(q.seed,b),phase:q.phase}
    }
    if(!routes.includes(q.first)||!['walk',...routes,'miss','report','result'].includes(q.phase))return null
    if(q.phase==='result'?n!==2:q.phase==='report'?n===0:n>1)return null
    if(q.shared&&(q.phase!=='result'||paid(q)!==100))return null
    if(routes.includes(q.phase)&&route(q)!==q.phase)return null
    if(q.phase==='miss'?!q.miss:q.miss&&!routes.includes(q.phase))return null
    if((route(q)==='cellar'?q.vent:q.glass)||q.phase==='walk'&&(q.glass||q.vent))return null
    return q
  }catch{return null}
}
