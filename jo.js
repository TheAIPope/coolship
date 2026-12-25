// Jo inherits a guest's reference bottle, never another game's stock.
// Ten equal shares to the case. Trials use a separate tasting allowance.
import {newWeekend,readWeekend,request,knows} from './weekend.js'
import {samples} from './supper.js'
import {nextDawn} from './night-watch.js'

export const joKey='coolship-jo-winter-1'
export const letterKey='coolship-jo-first-order-1'
const int=(n,hi)=>Number.isSafeInteger(n)&&n>=0&&n<=hi
const fits=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const years=[
  ['Frost on the inlet','Lemon peel','Honeycomb',0,3],
  ['Low tide','Green plum','Ripe pear',1,4],
  ['A late thaw','Crab apple','Baked apple',0,2],
  ['Rain on the dock','Redcurrant','Peach skin',1,3],
  ['North wind','Tart cherry','Wild honey',0,4],
  ['A quiet spring','Lime zest','Malt loaf',1,2]
]
export function newJo(weekend=null,learned=false,seed=0,bonus=-1){
  return {v:1,weekend,learned,seed,phase:'keys',as:'Jules',round:0,bonus,stock:[5+Number(bonus===0),5+Number(learned)+Number(bonus===1)],
    side:0,amount:0,tasted:false,wrong:false,orders:[]}
}
export function inherit(weekend,keys,fresh,seed=0){
  const w=weekend||keys?.game||fresh||null
  return newJo(w,!!w&&knows(keys,w),seed)
}
export function brief(g){
  const w=g.weekend||newWeekend()
  const r=request({...w,round:0})
  const s=w.source?.toast,cup=s?samples(s)[s.choice]:[2,1,0]
  const variation=s?(cup[1]+2*cup[2])%3:0
  // Get back to the original wood even after a new-year refill or a sale.
  const pattern=[[0,1,4],[1,3,2],[4,0,3],[5,2,0],[2,4,5],[3,5,0]]
  const tour=(g.seed+w.seed+variation)%6
  const index=pattern[tour][g.round]
  const [weather,edge,sweet,lean,need]=years[index]
  // A large first order gets a smaller follow-up at the second café.
  // Two consecutive four-share orders could otherwise lock out spring.
  const portion=n=>{
    const base=years[pattern[tour][n]][4]
    return s?(base-2+cup[n]+g.seed)%3+2:base
  }
  const light=g.round===1&&portion(0)===4?Math.min(3,portion(1)):portion(g.round)
  const deep=light+2+(tour+g.round)%2
  const ideal=lean?[deep,light]:[light,deep]
  const note=lean?sweet:edge
  const aroma=note.toLowerCase()===r.nose.toLowerCase()?(lean?'Toffee':'Sorrel'):note
  const notes=r.notes.slice()
  notes[r.target]=aroma
  const guest=g.round===1?r.other:r.who
  return {...r,notes,guest,aroma,weather,ideal,lean,sharp:!lean,
    style:lean?'soft':'sharp',partner:lean?'Nell':'Reserve',tour}
}
export const dose=g=>brief(g).ideal[g.side]
export function trial(g){
  const delta=g.amount-dose(g),ok=Math.abs(delta)<=1
  const cost=g.amount,left=g.stock[g.side]-cost,half=Math.ceil(cost/2)
  return {delta,ok,cost,left,half,exact:delta===0,canSend:ok&&left>=0&&g.tasted,
    canShort:ok&&left<0&&half<=g.stock[g.side]&&g.tasted}
}
const debit=(stock,side,n)=>stock.map((v,i)=>i===side?v-n:v)
const fill=(stock,side)=>debit(stock,side,-2)
export function tally(g){
  const count=g.orders.filter(o=>!o.short).length
  const stars=g.orders.filter(o=>!o.short&&o.exact).length
  const both=new Set(g.orders.map(o=>o.side)).size===2
  const spare=g.stock[0]+g.stock[1]
  return {count,stars,both,spare,perfect:stars===3&&both&&spare>=3}
}
function reset(g){
  return {...g,amount:0,side:0,tasted:false,wrong:false}
}
export function stepJo(g,id){
  if(typeof id!=='string')return g
  if(g.phase==='keys')return id==='take'?{...g,phase:'find',as:'Jo'}:g
  if(id==='swap')return {...g,as:g.as==='Jo'?'Jules':'Jo'}
  if(g.phase==='find'&&(id==='a'||id==='b')){
    return Number(id==='b')===brief(g).target?{...g,phase:'sample',wrong:false}:{...g,wrong:true}
  }
  if(g.phase==='sample'&&id==='bench')return {...g,phase:'blend'}
  if(g.phase==='blend'){
    if(id==='reserve'||id==='nell'){
      const side=Number(id==='nell')
      return side===g.side?g:{...g,side,tasted:false}
    }
    if(/^mix([0-9]|10)$/.test(id)){
      const amount=+id.slice(3)
      return amount===g.amount?g:{...g,amount,tasted:false}
    }
    if(id==='taste')return {...g,tasted:true}
    if(id==='send'||id==='short'){
      const t=trial(g),short=id==='short'
      if(!(short?t.canShort:t.canSend))return g
      const order={side:g.side,amount:g.amount,short,exact:t.exact,refill:null}
      return {...g,phase:g.round===2?'end':'refill',orders:[...g.orders,order],
        stock:debit(g.stock,g.side,short?t.half:t.cost)}
    }
  }
  if(g.phase==='refill'&&(id==='rack'||id==='trade')){
    const refill=Number(id==='trade')
    return {...reset(g),phase:'find',round:g.round+1,stock:fill(g.stock,refill),
      orders:g.orders.map((o,i)=>i===g.round?{...o,refill}:o)}
  }
  // Reopen the previous scaling decision and any refill it funded together.
  if(id==='rewind'&&g.orders.length){
    const last=g.orders.at(-1),orders=g.orders.slice(0,-1)
    const base=last.refill===null?g.stock:debit(g.stock,last.refill,2)
    return {...g,phase:'blend',orders,stock:debit(base,last.side,-(last.short?Math.ceil(last.amount/2):last.amount)),
      round:orders.length,side:last.side,amount:last.amount,tasted:true,wrong:false}
  }
  if(g.phase==='end'&&id==='again')return newJo(g.weekend,g.learned,(g.seed+1)%6)
  return g
}
// Re-derive the ledger from the exact accepted trials. Arbitrary interim
// guesses are intentionally not a history log.
export function readJo(raw){
  try{
    const x=JSON.parse(raw),w=x.weekend&&readWeekend(JSON.stringify(x.weekend))
    if(x.v!==1||x.weekend!==null&&!w||typeof x.learned!=='boolean'||!int(x.seed,5)||![0,1,-1].includes(x.bonus)||
      !Array.isArray(x.orders)||x.orders.length>3)return null
    let g=newJo(w,x.learned,x.seed,x.bonus)
    const act=id=>{g=stepJo(g,id)}
    if(x.phase==='keys')return fits(g,x)?g:null
    act('take')
    if(x.as==='Jules')act('swap')
    for(let i=0;i<3;i++){
      if(i===x.round&&x.phase==='find'){
        if(x.wrong)act(brief(g).target?'a':'b')
        break
      }
      act(brief(g).target?'b':'a')
      if(i===x.round&&x.phase==='sample')break
      act('bench')
      const o=x.orders[i],a=o||x
      act(a.side?'nell':'reserve');act('mix'+a.amount)
      if(o||x.tasted)act('taste')
      if(!o)break
      act(o.short?'short':'send')
      if(o.refill===null)break
      act(o.refill?'trade':'rack')
    }
    return fits(g,x)?g:null
  }catch{return null}
}

// The real morning return is a fresh trial against a bottle already kept.
// It can coexist with another run. The winter is never advanced by wall time.
export function saveOrder(g,prior,now){
  if(g.phase!=='end'||prior?.won===false||!int(now,8639999900000000))return prior
  return {v:1,game:g,bonus:prior?.won?prior.game.side:-1,left:now,due:nextDawn(now),amount:g.amount,tasted:false,won:false}
}
export function spring(k){
  const r=brief(k.game)
  const lighter=k.game.amount>=8||k.game.amount>1&&(Math.floor(r.tour/3)+k.game.side)%2===0
  const aim=k.game.amount+(lighter?-1:1)
  return {aim,lighter,delta:k.amount-aim}
}
export function morning(k,id,now){
  if(!k||k.won||!Number.isFinite(now)||now<k.due)return k
  if(/^mix([0-9]|10)$/.test(id)){
    const amount=+id.slice(3)
    return amount===k.amount?k:{...k,amount,tasted:false}
  }
  if(id==='taste')return {...k,tasted:true}
  if(id==='send'&&k.tasted&&!spring(k).delta)return {...k,won:true}
  return k
}
export function readOrder(raw){
  try{
    const k=JSON.parse(raw),g=readJo(JSON.stringify(k.game))
    if(k.v!==1||![-1,0,1].includes(k.bonus)||g?.phase!=='end'||!int(k.left,8639999900000000)||!int(k.due,8640000000000000)||
      k.due<=k.left||k.due-k.left>27*3600000||!int(k.amount,10)||typeof k.won!=='boolean'||
      typeof k.tasted!=='boolean'||k.won&&(!k.tasted||spring(k).delta))return null
    return {...k,game:g}
  }catch{return null}
}
export function joCaption(){
  try{
    const k=readOrder(localStorage.getItem(letterKey))
    if(k&&!k.won)return Date.now()<k.due?'Spring order · After 5 am':'Your spring order is here'
    const g=readJo(localStorage.getItem(joKey))
    if(g)return g.phase==='end'?'See the winter through':'Resume with '+g.as+' · '+g.orders.length+' of 3 cases'
  }catch{}
  return 'Take the keys · Recover a favourite'
}
