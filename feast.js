// The Long Table. Personal tastes and two evenings in the same café.
// Each glass has room for two small pours. Nothing draws on farm stock.
import {nextDawn} from './night-watch.js'
import {names,newGrove,readGrove} from './grove.js'

export const feastKey='coolship-long-table-1',feastDawnKey='coolship-long-dawn-1'
export const guests=['Jan','Rosa','Léa']
export const friends=['Piet','Ella','Nina']
export const drinks=['Lambic','Kriek']
export const recipes=['Two gold','Gold + red','Two red']
const seats=[0,1,2]
// Individual orders in 2015, friends' orders, friends' gifts, next year's
// cherry supply (out of six). The first case is short one cherry pour.
export const evenings=[
  [[2,1,1],[1,2,1],[1,0,1],3],
  [[1,0,2],[2,1,1],[0,0,1],2],
  [[0,2,2],[1,0,2],[0,1,1],2],
  [[2,2,1],[2,1,0],[0,1,0],3],
  [[0,1,2],[0,1,2],[0,1,0],4],
  [[1,2,1],[2,2,0],[0,1,1],2],
  [[2,0,1],[2,1,1],[1,1,0],3],
  [[1,1,2],[0,2,2],[1,0,0],4],
  [[2,1,2],[2,2,1],[0,0,1],3],
  [[1,2,0],[2,1,0],[0,1,1],4],
  [[1,1,1],[2,2,0],[1,0,1],3],
  [[2,2,2],[2,2,0],[0,0,1],3]
]
export function fromGrove(g=newGrove()){
  return {...g.origin,tree:names[g.protected]||names[g.graft]||names[0]}
}
const reds=xs=>xs.reduce((a,b)=>a+b,0)
export const pours=g=>g.fills.flat().length
export const matches=g=>g.order.filter(i=>g.fills[i].length===2&&reds(g.fills[i])===g.wants[i])
export const score=g=>(g.first?.hits.length||0)+matches(g).length
export function newFeast(origin=fromGrove(),seed=0,extra=false){
  const wants=evenings[seed][0],red=reds(wants)-1
  return {v:1,origin,seed,extra,mode:'yard',year:2015,guests,wants,first:null,bottle:1,
    fills:[[],[],[]],remaining:[6-red,red+Number(extra)],order:[],choice:null,won:false,history:[]}
}
export function invitation(g,host){
  const [,wishes,gifts,n]=evenings[g.seed]
  const gift=gifts[host]??null
  return {friend:friends[host]||'Claire',wish:wishes[host]??1,gift,
    stock:[6-n+Number(gift===0),n+Number(gift===1)]}
}
// Everyone got a full glass. If we missed one person's taste, we can
// make it up to them by offering them a place at the next gathering.
export function lastGuest(g){
  if(g.mode!=='night'||pours(g)!==6||matches(g).length!==2)return -1
  return seats.find(i=>!matches(g).includes(i))
}
function second(g,invite){
  const hits=matches(g),host=hits[0]??-1,other=invite?lastGuest(g):hits[1]??seats.find(i=>i!==host)
  const {friend,wish,gift,stock}=invitation(g,host)
  const first={hits,host,friend,gift,fills:g.fills,invite}
  return {...g,first,year:2016,mode:'serve',order:[],choice:null,bottle:1,
    guests:[guests[host]||'Luc',friend,guests[other]],wants:[g.wants[host]??0,wish,g.wants[other]],
    remaining:stock,fills:[[],[],[]]}
}
export const waiting=(g,i)=>g.year===2015&&i===2&&pours(g)<2
export const active=(g,i)=>g.mode==='serve'&&!waiting(g,i)&&g.fills[i].length<2
export function options(g){
  if(g.mode==='yard')return ['take']
  if(g.mode==='carry')return ['arrive']
  if(g.mode==='night')return lastGuest(g)<0?['next']:['next','invite']
  if(g.mode!=='serve')return []
  const arr=seats.filter(i=>active(g,i)).map(i=>'pour'+i)
  if(g.remaining[1-g.bottle])arr.push('bottle'+(1-g.bottle))
  if(matches(g).length>=2)arr.push('toast')
  return arr
}
function step(g,a){
  if(!options(g).includes(a))return g
  const h={...g,history:[...g.history,a]}
  if(a==='take')h.mode='carry'
  else if(a==='arrive')h.mode='serve'
  else if(a==='next'||a==='invite')return second(h,a==='invite')
  else if(a.startsWith('bottle'))h.bottle=1-g.bottle
  else{
    if(a!=='toast'){
      const i=+a.at(-1)
      h.choice=i
      h.fills=g.fills.map((f,j)=>i===j?[...f,g.bottle]:f)
      if(h.fills[i].length===2)h.order=[...g.order,i]
      h.remaining=g.remaining.map((n,j)=>j===g.bottle?n-1:n)
      if(!h.remaining[h.bottle])h.bottle=1-h.bottle
    }
    if(a==='toast'||pours(h)===6){
      h.mode=g.year===2015?'night':'finish'
      h.won=h.mode==='finish'&&score(h)>=4
    }
  }
  // Selecting one bottle then switching straight back cancels, even across reloads.
  if(a.startsWith('bottle')&&g.history.at(-1)?.startsWith('bottle'))h.history=g.history.slice(0,-1)
  return h
}
function replay(g,actions){
  let h=newFeast(g.origin,g.seed,g.extra)
  for(const a of actions){
    const next=step(h,a)
    if(h===next)return null
    h=next
  }
  return h
}
export function playFeast(g,a){
  if(a==='undo'&&g.history.length)return replay(g,g.history.slice(0,-1))
  if(['night','finish'].includes(g.mode)){
    if(a==='again')return replay(g,['take','arrive'])
    if(a==='new'&&g.mode==='finish')return newFeast(g.origin,(g.seed+1)%evenings.length,g.extra)
  }
  return step(g,a)
}
export function readFeast(raw){
  try{
    const g=JSON.parse(raw)
    if(g?.v!==1||typeof g.extra!=='boolean'||!Number.isInteger(g.seed)||!evenings[g.seed]||
      !names.includes(g.origin.tree)||!Array.isArray(g.history)||g.history.length>29||
      !readGrove(JSON.stringify(newGrove(g.origin))))return null
    return replay(g,g.history)
  }catch{return null}
}
export const sealFeast=(g,now)=>g.mode==='finish'?{v:1,run:g,sealed:now,due:nextDawn(now),choice:null}:null
export function readFeastDawn(raw){
  try{
    const s=JSON.parse(raw),run=readFeast(JSON.stringify(s.run))
    if(s.v!==1||run?.mode!=='finish'||!Number.isSafeInteger(s.sealed)||s.sealed<0||
      !Number.isSafeInteger(s.due)||s.due<=s.sealed||s.due-s.sealed>27*3600000||
      ![null,...seats].includes(s.choice))return null
    return {v:1,run,sealed:s.sealed,due:s.due,choice:s.choice}
  }catch{return null}
}
export function feastGlasses(s){
  const g=s.run,i=g.first.host<0?2:g.first.host
  const wanted=evenings[g.seed][0][i]
  const answer=(Math.floor(s.sealed/1000)+g.seed+g.origin.number)%3
  const fills=seats.map(j=>[[0,0],[0,1],[1,1]][(j+3-answer+wanted)%3])
  return {answer,wanted,guest:guests[i],fills}
}
export const pickFeast=(s,i,now)=>s?.choice===null&&now>=s.due&&seats.includes(i)?{...s,choice:i}:s
