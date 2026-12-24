// The Last Cherry Trees. Two fictional harvests. A basket is a share of a
// harvest and a taste is a comparison, never stock drawn from the farm.
import {numbers,profile,size} from './twin.js'
import {labels} from './quiet-years.js'
import {nextDawn} from './night-watch.js'
export const groveKey='coolship-cherry-trees-1',groveDawnKey='coolship-cherry-dawn-1'
export const names=['Chapel','Brook','Hill']
export const flavours=['Black cherry','Plum skin','Sour cherry','Redcurrant','Bright citrus']
const trees=[0,1,2]
const trip=(first,second,a,b)=>({first,second,orders:[a,b]})
// First crop, expected unprotected crop, then [Jan's tree, Rosa's pair].
// Chapel is dark, Brook ruby and Hill bright. Two ruby baskets can stand
// in for one dark and one bright. The value is a tasting shorthand.
export const trips=[
  trip([2,2,2],[0,1,1],[1,2],[1,0]),
  trip([1,2,2],[1,0,1],[0,3],[1,2]),
  trip([2,1,2],[1,1,0],[2,1],[2,4]),
  trip([2,2,1],[0,2,0],[0,4],[2,0]),
  trip([2,1,1],[0,0,1],[0,1],[1,3]),
  trip([1,2,2],[1,0,0],[2,2],[0,4]),
  trip([2,2,1],[0,0,1],[1,0],[0,0]),
  trip([2,1,2],[1,0,1],[2,3],[2,1]),
  trip([1,1,2],[0,0,1],[1,0],[2,3]),
  trip([2,1,1],[0,1,1],[0,2],[1,2]),
  trip([1,2,1],[1,0,0],[1,1],[0,4]),
  trip([1,2,2],[0,1,0],[2,4],[1,0])
]
export function fromTwins(t){
  if(!t)return {name:'Old Chapel',number:31,note:'Apricot',mark:null}
  const [a,b]=size(t),i=t.sold>=0?1-t.sold:Number(b>a)
  return {name:t.lot.name,number:numbers(t)[i],note:profile(t,i,t.age||1).note,mark:t.marks[i]}
}
const withGraft=(stock,graft)=>stock.map((n,i)=>i===graft?Math.min(3,n+1):n)
export function newGrove(origin=fromTwins(null),seed=0,graft=-1){
  return {v:1,origin,seed,graft,year:2003,mode:'plan',stock:withGraft(trips[seed].first,graft),picked:[0,0,0],
    protected:-1,winters:[],won:false,history:[]}
}
export function goals(g,year=g.year){
  const [jan,rosa]=trips[g.seed].orders[year-2003]
  return {jan,rosa}
}
// Reserve Jan's basket before promising Rosa a pair. One basket can't
// go to both cafés even when either order alone could be filled.
export function matchOrders(g){
  const {jan,rosa}=goals(g)
  const pair=xs=>trees.some(i=>trees.some(j=>i+j===rosa&&xs[i]>0&&xs[j]>Number(i===j)))
  const left=g.picked.map((n,i)=>i===jan&&n?n-1:n)
  const ready=pair(left),shared=!ready&&pair(g.picked)
  return {jan:g.picked[jan]>0,rosa:ready,shared,ruby:rosa===2&&(shared?g.picked:left)[1]>=2}
}
export const score=g=>g.winters.reduce((n,w)=>n+Number(w.rosa)+Number(w.jan),0)
export const promised=g=>g.year===2004&&g.picked[g.protected]>0
export const count=g=>g.picked.reduce((a,b)=>a+b,0)
export function crop(g,plain=g.winters[0]?.plain){
  return withGraft(plain?[2,2,2]:trips[g.seed].second.map((n,i)=>i===g.protected?3:n),g.graft)
}
export function options(g){
  if(g.mode==='plan')return ['start']
  if(g.mode==='pick')return trees.filter(i=>g.stock[i]).map(i=>'pick'+i)
  if(g.mode==='divide')return [...trees.filter(i=>g.picked[i]).map(i=>'gift'+i),'plain']
  if(g.mode==='winter')return ['next']
  return []
}
export function serve(g,gift){
  const plain=gift===null,{jan,rosa}=goals(g)
  const fruit=plain?[]:trees.flatMap(i=>Array(g.picked[i]-Number(i===gift)).fill(i))
  const taste=plain?null:fruit[0]+fruit[1]
  return {year:g.year,gift,plain,fruit,taste,jan:plain||gift===jan,rosa:taste===rosa}
}
function step(g,a){
  if(!options(g).includes(a))return g
  const h={...g,history:[...g.history,a]}
  if(a==='start')h.mode='pick'
  else if(a==='next'){
    h.mode='pick';h.year=2004;h.stock=crop(g);h.picked=[0,0,0]
  }else if(g.mode==='pick'){
    const i=+a.at(-1)
    if(h.protected<0)h.protected=i
    h.picked=[...g.picked];h.picked[i]++
    h.stock=[...g.stock];h.stock[i]--
    if(count(h)===3)h.mode='divide'
  }else{
    h.winters=[...g.winters,serve(g,a==='plain'?null:+a.at(-1))]
    h.mode=g.year===2003?'winter':'finish'
    h.won=h.mode==='finish'&&promised(h)&&score(h)>=3
  }
  return h
}
function replay(g,history){
  let h=newGrove(g.origin,g.seed,g.graft)
  for(const a of history){
    const n=step(h,a)
    if(n===h)return null
    h=n
  }
  return h
}
export function playGrove(g,a){
  if(a==='undo'&&g.history.length)return replay(g,g.history.slice(0,-1))
  if(g.mode==='finish'||g.mode==='winter'){
    if(a==='again')return newGrove(g.origin,g.seed,g.graft)
    if(a==='new'&&g.mode==='finish')return newGrove(g.origin,(g.seed+1)%trips.length,g.graft)
  }
  return step(g,a)
}
function valid(o){
  const m=o?.mark
  return o&&o.name&&labels.includes(o.name)&&[11,17,24,31].includes(o.number)&&
    typeof o.note==='string'&&/^[A-Za-z ]{1,30}$/.test(o.note)&&
    (m===null||Array.isArray(m)&&m.length>=2&&m.length<=48&&m.every(p=>Array.isArray(p)&&p.length===2&&p.every(f=>Number.isFinite(f)&&f>=0&&f<=1)))
}
export function readGrove(raw){
  try{
    const g=JSON.parse(raw)
    if(g?.v!==1||![-1,0,1,2].includes(g.graft)||!Number.isInteger(g.seed)||!trips[g.seed]||!valid(g.origin)||
       !Array.isArray(g.history)||g.history.length>10)return null
    return replay(g,g.history)
  }catch{return null}
}

// Compare tiny test lots made alongside the harvest. A morning never
// grows fruit or ages beer. Even when both orders went to house lambic,
// Léa kept two separate trials for the growers to taste.
export function sealGrove(g,now){
  return g.mode==='finish'?{v:1,run:g,sealed:now,due:nextDawn(now),choice:null}:null
}
export function readGroveDawn(raw){
  try{
    const s=JSON.parse(raw),run=readGrove(JSON.stringify(s.run))
    if(s.v!==1||run?.mode!=='finish'||!Number.isSafeInteger(s.sealed)||s.sealed<0||
       !Number.isSafeInteger(s.due)||s.due<=s.sealed||s.due-s.sealed>27*3600000||![null,0,1].includes(s.choice))return null
    return {v:1,run,sealed:s.sealed,due:s.due,choice:s.choice}
  }catch{return null}
}
export function pickGrove(s,i,now){
  return s&&s.choice===null&&now>=s.due&&[0,1].includes(i)?{...s,choice:i}:s
}
export function groveGlasses(s){
  const g=s.run,tree=g.protected
  const original=g.winters[1].fruit,other=g.winters[0].fruit
  const base=original.length?original:other.length?other:[1,1]
  // Compare one pour from the promised tree against one from another tree.
  const same=base.includes(tree)
  const swap=same?tree:base[0],fixed=base[0]===swap?base[1]:base[0]
  const rival=same?(tree===0?2:0):swap
  const answer=(Math.floor(s.sealed/1000)+g.seed+g.origin.number)%2
  const scores=[fixed+rival,fixed+rival]
  scores[answer]=fixed+tree
  return {tree,rival,fixed,scores,answer,year:original.length?2004:other.length?2003:2004}
}
