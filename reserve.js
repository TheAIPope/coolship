// Trial measures, two promises and one cellar. All three winters pass in
// the fiction. The optional comparison uses the actual next local dawn.
import {newFeast,readFeast,matches,guests,friends} from './feast.js'
import {nextDawn} from './night-watch.js'
export const reserveKey='coolship-family-reserve-1',reserveDawnKey='coolship-reserve-dawn-1'
export const ids=[0,1,2],notes=['Honey','Apricot','Lemon']
export const numbers=g=>[g.origin.number,52,68]
// Guest and café goals, first winter, second winter, third winter.
// 0–2 express a round to bright tasting impression, not acidity or sugar.
export const winters=[
  [[4,1],[0,1,2],[1,0,2],[2,0,1]],
  [[3,1],[1,0,1],[0,0,0],[1,0,1]],
  [[2,4],[1,0,0],[1,0,0],[2,1,0]],
  [[5,2],[0,1,2],[0,0,2],[1,1,2]],
  [[2,3],[2,1,0],[1,1,1],[0,1,0]],
  [[5,3],[1,2,1],[0,1,0],[1,2,0]],
  [[4,2],[0,1,1],[0,0,2],[1,0,1]],
  [[3,4],[1,0,2],[1,0,1],[2,0,2]],
  [[4,3],[2,1,1],[1,1,1],[2,2,1]],
  [[2,5],[2,1,1],[2,0,0],[1,1,0]],
  [[3,1],[1,1,0],[0,2,0],[1,2,1]],
  [[1,5],[1,0,2],[0,0,2],[1,1,2]]
]
export const goals=g=>winters[g.seed][0]
export function signer(g){
  if(!g?.won)return null
  const hits=matches(g)
  return g.guests[g.first.invite&&hits.includes(2)?2:hits.includes(1)?1:hits[0]]
}
export function fromTable(g=newFeast()){
  return {...g.origin,who:signer(g)||'Léa',signed:!!g.won}
}
const stamps=[[[.12,.76],[.5,.14],[.88,.76],[.12,.76]],[[.5,.1],[.84,.5],[.5,.9],[.16,.5],[.5,.1]]]
function validMark(mark){
  return Array.isArray(mark)&&mark.length>=2&&mark.length<=48&&mark.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=1))
}
export function newReserve(origin=fromTable(),seed=0,bonus=false,signs=[origin.mark,null,null],card=null){
  return {v:1,origin,seed,bonus,signs,card,mode:'keeper',age:0,picks:[],selected:-1,marks:[origin.mark,null,null],
    sold:-1,guest:-1,cold:-1,cup:0,fills:[[],[]],won:false,history:[]}
}
export const available=g=>ids.filter(i=>g.sold!==i)
export const values=(g,age=g.age)=>winters[g.seed][Math.max(1,age)].map((n,i)=>age===3&&g.cold===i?winters[g.seed][2][i]:n)
export function stock(g){
  // The unmarked beer is destined for local taps. A sale buys back
  // the entire allocation. Sharing leaves one of its measures instead.
  return ids.map(i=>i===g.picks[1]?3:g.sold>=0?(i===g.sold?Number(g.bonus):3):i===g.guest?2:1+Number(g.bonus))
}
export const remaining=g=>stock(g).map((n,i)=>n-g.fills.flat().filter(k=>k===i).length)
export const inherited=g=>g.won?{seed:g.seed,fills:g.fills}:g.card
export function shortage(g){
  if(!g.card)return -1
  const n=stock(g)
  return g.card.fills.flat().find(i=>--n[i]<0)??-1
}
export const sum=(v,f)=>f.reduce((n,i)=>n+v[i],0)
export function result(g){
  const totals=g.fills.map(f=>sum(values(g),f))
  const delta=totals.map((n,c)=>n-goals(g)[c])
  const met=delta.map((n,c)=>g.fills[c].length===3&&Math.abs(n)<=c)
  return {totals,delta,met,won:met.every(Boolean),perfect:met.every(Boolean)&&delta[1]===0}
}
export function options(g){
  const i=g.picks[0]
  switch(g.mode){
    case 'keeper':case 'heir':return ids.filter(j=>j!==i).map(j=>'look'+j)
    case 'chalk':return ['stamp']
    case 'offer':return ['share'+i,'sell'+i]
    case 'hand':return ['keys']
    case 'decide':return ['wait',...available(g).filter(j=>values(g,2)[j]!==values(g,3)[j]).map(j=>'cool'+j)]
    case 'bench':return g.fills.every(f=>f.length===3)?['serve']:
      ids.filter(j=>remaining(g)[j]>0).map(j=>'pour'+j).concat(g.fills[1-g.cup].length<3?['cup'+(1-g.cup)]:[])
    default:return []
  }
}
function step(g,a){
  if(a==='repeat'&&g.mode==='bench'&&g.card&&!g.fills.flat().length&&shortage(g)===-1){
    return {...g,fills:g.card.fills,history:[...g.history,a]}
  }
  if(g.mode==='bench'&&typeof a==='string'&&/^mix[012]{6}$/.test(a)){
    // Only redistribute the six existing pours. Keep the last exchange
    // undoable without growing the save while the player experiments.
    const next=a.slice(3).split('').map(Number),old=g.fills.flat()
    if(next.slice().sort().join()!==old.sort().join())return g
    const history=g.history.slice()
    if(history.at(-2)?.startsWith?.('mix'))history.splice(-2,1)
    return {...g,fills:[next.slice(0,3),next.slice(3)],history:[...history,a]}
  }
  const mark=g.mode==='chalk'&&validMark(a)
  const drag=g.mode==='bench'&&typeof a==='string'&&/^to[01][012]$/.test(a)
  if(!mark&&!drag&&!options(g).includes(a))return g
  const h={...g,history:[...g.history,a]}
  const i=g.mode==='chalk'?g.selected:Number(a.at(-1))
  if(g.mode==='keeper'||g.mode==='heir'){
    h.mode='chalk';h.selected=i
  }else if(g.mode==='chalk'){
    h.marks=g.marks.map((m,j)=>j===i?(mark?a:g.signs[i]||stamps[g.picks.length]):m)
    h.picks=[...g.picks,i];h.selected=-1
    h.mode=g.picks.length?'offer':'heir'
    if(h.mode==='offer')h.age=1
  }else if(g.mode==='offer'){
    h[a.startsWith('share')?'guest':'sold']=i
    h.mode='hand'
  }else if(g.mode==='hand'){
    h.mode='decide';h.age=2
  }else if(g.mode==='decide'){
    h.cold=a==='wait'?-1:i
    h.mode='bench';h.age=3
  }else if(a==='serve'){
    h.mode='finish';h.won=result(g).won
  }else if(a.startsWith('cup')){
    h.cup=i
    if(g.history.at(-1)?.startsWith?.('cup'))h.history=g.history.slice(0,-1)
  }else{
    const cup=drag?Number(a[2]):g.cup
    if(!remaining(g)[i]||g.fills[cup].length===3)return g
    h.fills=g.fills.map((f,c)=>c===cup?[...f,i]:f)
    h.cup=h.fills[cup].length===3?1-cup:cup
  }
  return h
}
function replay(g,history){
  let r=newReserve(g.origin,g.seed,g.bonus,g.signs,g.card)
  for(const a of history){
    const h=step(r,a)
    if(h===r)return null
    r=h
  }
  return r
}
export function playReserve(g,a){
  if(a==='undo'&&g.history.length)return replay(g,g.history.slice(0,-1))
  if(g.mode==='finish'||g.mode==='bench'){
    if(a==='again'||a==='new'&&g.mode==='finish')return newReserve(g.origin,a==='again'?g.seed:(g.seed+1)%winters.length,g.bonus,g.marks,inherited(g))
    if(a==='reset')return replay(g,g.history.slice(0,7))
    if(a==='rewind'&&g.mode==='finish')return rescue(g)
  }
  return step(g,a)
}
export function trade(g,j,k){
  if(g.mode!=='bench'||!ids.includes(j)||!ids.includes(k)||!g.fills.every(f=>f.length===3))return g
  const next=g.fills.flat()
  const hold=next[j]
  if(hold===next[3+k])return g
  next[j]=next[3+k]
  next[3+k]=hold
  return playReserve(g,'mix'+next.join(''))
}
// A lost promise may be down to the recipe, the apprentice or an older
// decision. Rewind only as far as needed. Do not give away the solution.
export function recipe(g,perfect=false){
  const v=values(g),[a,b]=goals(g),stocked=stock(g),f=[[],[]]
  function add(c){
    if(f[c].length===3){
      const n=sum(v,f[c])
      return c===0?n===a&&add(1):Math.abs(n-b)<=Number(!perfect)
    }
    for(let i=f[c].at(-1)??0;i<3;i++)if(stocked[i]>0){
      stocked[i]--;f[c].push(i)
      if(add(c))return true
      stocked[i]++;f[c].pop()
    }
    return false
  }
  return add(0)?f:null
}
function possible(g){
  return g.mode==='bench'?!!recipe(g):options(g).some(a=>possible(step(g,a)))
}
export function rescue(g){
  for(const n of [7,6,4,2]){
    const earlier=replay(g,g.history.slice(0,n))
    if(possible(earlier))return earlier
  }
  return playReserve(g,'again')
}
export function readReserve(raw){
  try{
    const g=JSON.parse(raw),o=g?.origin
    if(g?.card!=null){
      const {seed,fills}=g.card
      if(!Number.isInteger(seed)||!winters[seed]||!Array.isArray(fills)||fills.length!==2||
        !fills.every(f=>Array.isArray(f)&&f.length===3&&f.every(i=>ids.includes(i))))return null
      g.card={seed,fills}
    }
    if(g?.v!==1||!Number.isInteger(g.seed)||!winters[g.seed]||typeof g.bonus!=='boolean'||
       !o||typeof o.signed!=='boolean'||![...guests,...friends,'Luc','Claire'].includes(o.who)||
       !readFeast(JSON.stringify(newFeast(o)))||!Array.isArray(g.signs)||g.signs.length!==3||
       g.signs.some(m=>m!==null&&!validMark(m))||!Array.isArray(g.history)||g.history.length>21)return null
    return replay(g,g.history)
  }catch{return null}
}
export const sealReserve=(g,now)=>g.mode==='finish'?{v:1,run:g,sealed:now,due:nextDawn(now),choice:null}:null
export function readReserveDawn(raw){
  try{
    const s=JSON.parse(raw),run=readReserve(JSON.stringify(s.run))
    if(s?.v!==1||run?.mode!=='finish'||!Number.isSafeInteger(s.sealed)||s.sealed<0||
      !Number.isSafeInteger(s.due)||s.due<=s.sealed||s.due-s.sealed>27*3600000||
      ![null,0,1].includes(s.choice))return null
    return {v:1,run,sealed:s.sealed,due:s.due,choice:s.choice}
  }catch{return null}
}
export const pickReserve=(s,i,now)=>s?.choice===null&&now>=s.due&&[0,1].includes(i)?{...s,choice:i}:s
export function reserveGlasses(s){
  // One different measure, from a neighbour's comparison sample. Both
  // glasses use already-aged beer, even if no time has passed in the story.
  const g=s.run,answer=(g.origin.number+g.seed+Math.floor(s.sealed/1000))%2
  const v=values(g),slot=Math.max(0,g.fills[0].indexOf(0))
  const original=g.fills[0].map(i=>v[i]),other=original.slice()
  other[slot]=original[slot]===2?0:original[slot]+1
  const fills=answer?[other,original]:[original,other]
  return {answer,fills,values:ids,slot,source:g.fills[0][slot],totals:fills.map(f=>sum(ids,f))}
}
