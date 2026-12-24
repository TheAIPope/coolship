// Behind the barn door. Trial glasses cost nothing. Only an accepted
// recipe earmarks jugs from that evening’s allowance for the café.
import {newFrost,season,caskNote} from './frost.js'
import {newOcean,readOcean} from './ocean.js'
import {nextDawn} from './night-watch.js'
export const timberKey='coolship-barn-door-1',timberDawnKey='coolship-barn-door-dawn-1'
export const suppers=['The first table','Lantern supper','The last ferry','Jo’s blind flight']
export function roots(g=newFrost()){
  const winter=season(g)
  return {origin:g.origin,spare:winter.won?winter.share===4?'apprentice':'guest':''}
}
export function newTimber(base=roots(),seed=0,seals=[0,0,0,0],secret=null){
  return {v:1,...base,seed,seals,secret,mode:'draw',seen:[],first:null,lesson:null,pours:[],won:false}
}
export const otherNo=g=>g.origin.number===48?49:48
export const notes=g=>[
  {number:g.origin.number,name:g.origin.name,nose:g.origin.note,finish:caskNote(g.origin).toLowerCase(),taste:'round'},
  {number:otherNo(g),name:'Lantern',nose:/lemon|citrus/i.test(g.origin.note)?'Green apple':'Lemon',finish:'dry hay',taste:'tart'}
]
export const parts=g=>g.pours.length===2?[...g.pours,g.lesson]:g.pours
const count=(arr,i)=>arr.filter(j=>j===i).length
export const amounts=g=>[0,1].map(i=>count(parts(g),i))
export const tickets=g=>{
  // Target counts of the family cask in each three-part flight. Jo's return
  // asks for the changed sample followed by its inverse.
  const targets=[[2,1],[1,2],[2,2],[g.secret,3-g.secret]][g.seed]
  const guest=g.origin.who
  return targets.map((n,i)=>({n,alt:i===0&&g.seed<3?n===2?3:0:null,
    who:i?(g.seed===0?'Nell':g.seed===1?guest:g.seed===2?'The ferryman':guest):
      (g.seed===0?guest:g.seed===1?'The orchard crew':g.seed===2?'Nell':'Jo')}))
}
export const ticket=g=>tickets(g)[Number(!!g.first)]
export const stocks=g=>{
  const stock=[[4,3],[3,3],[4,3],[3,3]][g.seed].slice()
  if(g.spare)stock[Number(g.spare==='apprentice')]++
  if(g.first)g.first.forEach(i=>stock[i]--)
  return stock
}
export function verdict(g){
  const [a,b]=amounts(g),left=stocks(g).map((n,i)=>n-(i?b:a)),{n,alt}=ticket(g)
  const short=left.findIndex(x=>x<0),single=a===alt
  const fits=a===n||single
  return {fits,short,left,single,ok:a+b===3&&short<0&&fits}
}
// By the second supper she remembers one sample for both tables. At
// the ferry she handles two parts of the final order on her own.
export const carries=g=>!!g.first&&(g.seed===1||g.seed===2)
export const leads=g=>carries(g)&&g.seed===2
// A kept sample from supper one can remind Jo of the family cask. It
// changes what she pours, never the number of jugs available to serve.
export const hasSample=g=>!!(g.seals[0]&2)
export const canRemind=g=>hasSample(g)&&leads(g)&&g.lesson===1&&!g.won
export const reminded=g=>leads(g)&&g.first[2]===1&&g.lesson===0
export function snag(g){
  const n=tickets(g)[1].n
  if(!g.first&&g.mode!=='check')return ''
  if(!g.first&&!verdict(g).ok)return ''
  const [a,b]=g.first?stocks(g):verdict(g).left
  if(a<n||b<3-n)return 'stock'
  if(g.seed===2&&g.lesson===1)return 'lesson'
  return ''
}
function secondTable(g,first){
  const h={...g,first,lesson:null,pours:[],mode:'teach',won:false}
  if(carries(h)){
    h.mode='mix';h.lesson=first[2]
    if(leads(h))h.pours=[h.lesson]
  }
  return h
}
export function playTimber(g,id){
  const i=id==='a'?0:id==='b'?1:null
  if(g.mode==='draw'&&i!==null){
    const seen=g.seen.includes(i)?g.seen:g.seen.concat(i)
    return {...g,seen,mode:seen.length===2?'teach':'draw'}
  }
  if(g.mode==='teach'&&(id==='teachA'||id==='teachB')){
    return {...g,lesson:Number(id==='teachB'),mode:'mix'}
  }
  if(g.mode==='mix'&&i!==null){
    const pours=g.pours.concat(i)
    return {...g,pours,mode:pours.length===2?'check':'mix'}
  }
  if(id==='remind'&&canRemind(g))return {...g,mode:'mix',lesson:0,pours:[0]}
  if(id==='redo'&&g.first&&['mix','check','finish'].includes(g.mode)&&!g.won){
    return {...g,first:null,lesson:null,pours:[],mode:'teach'}
  }
  if(id==='undo'){
    if(carries(g)&&g.mode==='mix'&&g.pours.length===Number(leads(g)))return g
    if(g.mode==='check'||g.mode==='mix'&&g.pours.length)return {...g,pours:g.pours.slice(0,-1),mode:'mix'}
    if(g.mode==='mix')return {...g,lesson:null,mode:'teach'}
    if(g.mode==='teach'&&!g.first)return {...g,seen:[],mode:'draw'}
    if(g.mode==='finish'&&!g.won)return {...g,mode:'check'}
  }
  if(id==='serve'&&g.mode==='check'){
    const {ok,left}=verdict(g)
    if(!ok)return {...g,mode:'finish'}
    if(!g.first)return secondTable(g,parts(g))
    const seals=g.seals.slice()
    // Different winter outcomes permit a special single barrel or a blend
    // while leaving enough of the family beer for next year.
    seals[g.seed]|=1|(left[0]>0?2:0)|(g.first.every(i=>i===g.first[0])?4:0)
    return {...g,seals,won:true,mode:'finish'}
  }
  if(id==='again'&&g.mode==='finish')return newTimber(rootsOf(g),g.seed,g.seals,g.secret)
  if(id==='nextSupper'&&g.won)return newTimber(rootsOf(g),g.seed<2?g.seed+1:0,g.seals)
  if(id==='retryGlass'&&g.mode==='finish'&&!g.won&&!snag(g)){
    if(reminded(g))return {...g,mode:'mix',pours:[0],won:false}
    return g.first?secondTable(g,g.first):{...g,mode:'teach',lesson:null,pours:[]}
  }
  return g
}
export const rootsOf=g=>({origin:g.origin,spare:g.spare})
function restore(g){
  if(g?.v!==1||!g.origin||!['','guest','apprentice'].includes(g.spare)||
     !Number.isInteger(g.seed)||!suppers[g.seed]||!Array.isArray(g.seals)||g.seals.length!==4||
     !g.seals.every(n=>[0,1,3,5,7].includes(n))||g.seed===1&&!g.seals[0]||g.seed===2&&!g.seals[1]||
     (g.seed===3?![0,1,2,3].includes(g.secret):g.secret!==null))return null
  const arr=(a,max)=>Array.isArray(a)&&a.length<=max&&a.every(i=>i===0||i===1)
  if(!arr(g.seen,2)||!arr(g.pours,2)||!arr(g.first??[],3)||![null,0,1].includes(g.lesson))return null
  const origin=readOcean(JSON.stringify(newOcean(g.origin)))?.origin
  if(!origin)return null
  let h=newTimber({origin,spare:g.spare},g.seed,g.seals,g.secret)
  const pour=i=>h=playTimber(h,i?'b':'a')
  const teach=i=>h=playTimber(h,i?'teachB':'teachA')
  g.seen.forEach(pour)
  if(g.first){
    if(g.first.length!==3||h.mode!=='teach')return null
    teach(g.first[2]);pour(g.first[0]);pour(g.first[1]);h=playTimber(h,'serve')
    if(!h.first)return null
    if(g.lesson===0&&canRemind(h))h=playTimber(h,'remind')
  }
  if(g.lesson!==null&&!carries(h))teach(g.lesson)
  g.pours.slice(h.pours.length).forEach(pour)
  if(g.mode==='finish')h=playTimber(h,'serve')
  for(const k of ['mode','seen','first','lesson','pours','won','seals'])if(JSON.stringify(h[k])!==JSON.stringify(g[k]))return null
  return h
}
export function readTimber(raw){try{return restore(JSON.parse(raw))}catch{return null}}
// Set the same older samples beside one another, changing only Jo’s part.
// No fermentation or cellar clock advances in the player's absence.
export function sealTimber(g,now){
  return g.mode==='finish'?{v:1,run:g,sealed:now,due:nextDawn(now),choice:null}:null
}
export function readTimberDawn(raw){
  try{
    const s=JSON.parse(raw),run=restore(s.run)
    if(s.v!==1||run?.mode!=='finish'||!Number.isSafeInteger(s.sealed)||s.sealed<0||!Number.isSafeInteger(s.due)||
      s.due<=s.sealed||s.due-s.sealed>27*3600000||![null,0,1].includes(s.choice))return null
    return {v:1,run,sealed:s.sealed,due:s.due,choice:s.choice}
  }catch{return null}
}
export function pickTimber(s,i,now){
  return s?.choice===null&&now>=s.due&&[0,1].includes(i)?{...s,choice:i}:s
}
export function pair(s){
  const g=s.run,[a,b]=notes(g),answer=(Math.floor(s.sealed/1000)+a.number+g.seed)%2
  const original=amounts(g)[0],swap=original+(g.lesson?1:-1)
  const samples=[b.nose+' and dry hay',b.nose+' first, then '+a.finish,a.nose+' with a '+b.nose.toLowerCase()+' edge',a.nose+' and '+a.finish]
  const glasses=[samples[original],samples[swap]]
  if(answer)glasses.reverse()
  return {original,swap,answer,glasses,from:[a,b][g.lesson],to:[b,a][g.lesson]}
}
export function nextFlight(s,g){
  if(!s||s.choice===null)return null
  const shared=g.origin.number===s.run.origin.number&&g.origin.name===s.run.origin.name
  const seals=g.seals.map((v,i)=>shared?v|s.run.seals[i]:s.run.seals[i])
  return newTimber(rootsOf(s.run),3,seals,pair(s).swap)
}
export function timberView(g,focus=null,glass=0){
  const {origin:o}=g
  const held=amounts(g)
  const shares=[0,1].map(i=>count(g.first||[],i)+(g.won?held[i]:0))
  return {number:o.number,name:o.name,mark:o.marks[0]||o.mark,second:otherNo(g),signed:!!g.spare,held:g.mode==="draw"||g.mode==="teach"&&!g.first?[0,1].map(i=>Number(g.seen.includes(i))):held,
    served:g.won,shares,glass,focus,maxGlass:g.mode==='mix'&&!g.pours.length?2:1,recipe:held}
}
