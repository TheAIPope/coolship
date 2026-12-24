// Six forecasts off the Maine coast. A watch advances only when the player
// commits. The gold band measures progress in this fictional game, not °C.
import {newOcean,readOcean,fromReserve} from './ocean.js'
import {nextDawn} from './night-watch.js'
export const frostKey='coolship-first-frost-1',frostDawnKey='coolship-frost-dawn-1'
export const nights=[
  {name:'First frost',wind:[-2,2,3,-2,-2,-3,2],share:[9,9],full:18},
  {name:'The fog lifts',wind:[1,1,-2,-1,2,2,-2],share:[8,10],full:17},
  {name:'Salt on the latch',wind:[-3,2,-3,-3,2,-2,-1],share:[10,11],full:20},
  {name:'The ferry horn',wind:[1,-3,2,1,3,1,2],share:[10,9],full:19},
  {name:'Still water',wind:[1,-1,1,1,-1,1,2],share:[10,8],full:17},
  {name:'North star',wind:[3,-3,1,-2,3,-3,1],share:[11,11],full:21}
]
const validNight=i=>Number.isInteger(i)&&i>=0&&i<nights.length
const blank=()=>nights.map(()=>'')
export function newFrost(origin=fromReserve(),seed=0,bonus=false,ledger=blank()){
  return {v:1,origin,seed,bonus,ledger,mode:'offer',plan:'',batch:0,left:true,right:false,
    turn:0,lock:'',cool:0,first:null,won:false,history:[]}
}
export const limit=g=>g.bonus?7:6
export const season=g=>{
  const share=g.ledger.filter(a=>a==='share').length,full=g.ledger.filter(a=>a==='full').length
  const own=share+full*2,done=share+full
  return {own,share,done,won:own>=8&&share>=3}
}
export const band=g=>{
  const n=nights[g.seed],low=g.plan==='full'?n.full:n.share[g.batch]
  return {low,high:low+(g.plan==='full'?2:1)}
}
export const draft=(g,t=g.turn)=>{
  const value=nights[g.seed].wind[Math.min(t,6)]
  const wind=value<0?-1:1,speed=Math.abs(value),side=wind<0?'left':'right'
  const gain=1+(g[side]?speed:0)+(g[side==='left'?'right':'left']?1:0)
  // On later nights a hard gust with both shutters wide blows the windward
  // shutter shut and pins that latch for exactly one watch.
  const lock=g.seed>=2&&speed===3&&g.left&&g.right?side:''
  return {wind,speed,gain,side,lock}
}
export const ready=g=>g.mode==='watch'&&g.cool>=band(g).low&&g.cool<=band(g).high
export const forecast=g=>g.cool+draft(g).gain
const mask=g=>Number(g.left)+2*Number(g.right)
function set(g,m){
  if(!Number.isInteger(m)||m<0||m>3)return null
  if(!['offer','watch'].includes(g.mode)&&m!==mask(g))return null
  const h={...g,left:!!(m&1),right:!!(m&2)}
  return h[g.lock]?null:h
}
function step(g,a){
  if(g.mode==='finish')return g
  if((a==='left'||a==='right')&&['offer','watch'].includes(g.mode)&&g.lock!==a&&g.turn<limit(g)){
    return {...g,[a]:!g[a]}
  }
  // Store the committed settings and not every experimental shutter flip.
  const h={...g,history:[...g.history,[mask(g),a]]}
  if(g.mode==='offer'&&(a==='share'||a==='full')){
    h.mode='watch';h.plan=a
  }else if(g.mode==='watch'&&a==='wait'&&g.turn<limit(g)){
    const {gain,lock}=draft(g)
    h.cool+=gain;h.turn++
    h.lock=lock
    if(lock)h[lock]=false
    if(h.cool>band(h).high||h.turn===limit(h)&&(!ready(h)||!h.batch&&h.plan==='share'))h.mode='finish'
  }else if(g.mode==='watch'&&a==='rack'&&ready(g)){
    if(g.plan==='share'&&!g.batch){
      h.first=g.cool;h.mode='handoff'
    }else{
      h.won=true;h.mode='finish'
      h.ledger=g.ledger.map((a,i)=>i===g.seed?g.plan:a)
    }
  }else if(g.mode==='handoff'&&a==='partner'){
    h.batch=1;h.cool=0;h.mode='watch'
  }else return g
  return h
}
function replay(g,history){
  let h=newFrost(g.origin,g.seed,g.bonus,g.ledger)
  for(const pair of history){
    if(!Array.isArray(pair)||pair.length!==2||!['wait','share','full','rack','partner'].includes(pair[1]))return null
    const prev=set(h,pair[0])
    if(!prev||prev.mode==='finish')return null
    h=step(prev,pair[1])
    if(h===prev)return null
  }
  return h
}
export function playFrost(g,a){
  if(a==='retry')return newFrost(g.origin,g.seed,g.bonus,g.ledger)
  if(a==='next'&&g.mode==='finish')return newFrost(g.origin,(g.seed+1)%nights.length,false,g.ledger)
  if(typeof a==='string'&&/^night[0-5]$/.test(a)&&['offer','finish'].includes(g.mode)){
    const seed=Number(a[5])
    return newFrost(g.origin,seed,g.bonus&&seed===g.seed,g.ledger)
  }
  if(a==='undo'&&g.history.length&&!g.won){
    const h=replay(g,g.history.slice(0,-1))
    return set(h,g.history.at(-1)[0])
  }
  return step(g,a)
}
// Nell can point to the *last* watch that still left a way through the
// night. Search only on request. Openings are free, so no two versions
// of the same watch need to be searched twice. Never move a delivery.
export function askNell(lost){
  if(lost.won||lost.mode!=='finish')return null
  const memo=new Map()
  function find(g){
    if(g.mode==='finish')return g.won
    if(g.mode==='handoff')return find(step(g,'partner'))
    if(ready(g))return find(step(g,'rack'))
    const key=[g.turn,g.cool,g.batch,g.lock].join('/')
    if(memo.has(key))return memo.get(key)
    for(const m of [3,1,2,0]){
      const h=set(g,m)
      if(h&&find(step(h,'wait'))!==false){
        memo.set(key,m)
        return m
      }
    }
    memo.set(key,false)
    return false
  }
  let g=lost
  while(g.history.length){
    g=playFrost(g,'undo')
    if(g.mode!=='watch'||ready(g))continue
    const choice=find(g)
    if(choice!==false)return set(g,choice)
  }
  return null
}
export function readFrost(raw){
  try{
    const g=JSON.parse(raw)
    if(g?.v!==1||!g.origin||!validNight(g.seed)||typeof g.bonus!=='boolean'||
      !Array.isArray(g.ledger)||g.ledger.length!==nights.length||!g.ledger.every(k=>['','share','full'].includes(k))||
      !Array.isArray(g.history)||g.history.length>11||typeof g.left!=='boolean'||typeof g.right!=='boolean')return null
    const origin=readOcean(JSON.stringify(newOcean(g.origin)))?.origin
    if(!origin)return null
    const h=replay({...g,origin},g.history)
    if(!h||h.mode!==g.mode||g.turn!==h.turn||g.batch!==h.batch||g.cool!==h.cool||g.won!==h.won)return null
    return set(h,mask(g))
  }catch{return null}
}
// A real morning compares previously conditioned cellar samples. It never
// matures tonight's wort or advances the free-play farm or the fictional clock.
export const sealFrost=(g,now)=>g.mode==='finish'?{v:1,run:g,sealed:now,due:nextDawn(now),choice:null}:null
export function readFrostDawn(raw){
  try{
    const s=JSON.parse(raw),run=readFrost(JSON.stringify(s.run))
    if(s.v!==1||run?.mode!=='finish'||!Number.isSafeInteger(s.sealed)||s.sealed<0||
      !Number.isSafeInteger(s.due)||s.due<=s.sealed||s.due-s.sealed>27*3600000||![null,0,1].includes(s.choice))return null
    return {v:1,run,sealed:s.sealed,due:s.due,choice:s.choice}
  }catch{return null}
}
export function pickFrost(s,i,now){
  return s?.choice===null&&now>=s.due&&[0,1].includes(i)?{...s,choice:i}:s
}
// A stable note from the last aged batch in this cask. A different older
// sample beside it each night, never a prediction from the wind.
const oakNotes=['Vanilla','Toasted oak','Almond','Cedar','Hazelnut','Clove']
export const caskNote=o=>oakNotes[(o.number+5)%6]
export function samples(s){
  const {origin:o,seed,plan}=s.run
  const answer=(Math.floor(s.sealed/1000)+o.number+seed)%2
  const oak=caskNote(o),visitor=oakNotes[(o.number+seed%5)%6]
  const fruit=o.note.toLowerCase()
  const other=plan==='share'?'Nell’s oak':'wine oak'
  const tastes=[fruit+' · '+oak.toLowerCase(),fruit+' · '+visitor.toLowerCase()]
  if(answer)tastes.reverse()
  return {answer,oak,other,tastes}
}
export function morningRun(tag,current){
  if(!tag||tag.choice===null)return null
  const {seed,origin}=tag.run
  return newFrost(origin,seed,true,current.ledger)
}
export function sceneView(g){
  const {wind,speed,gain}=draft(g)
  const empty=g.won||g.mode==='handoff',fill=empty?0:g.plan==='full'?.90:.48
  const heat=empty?0:Math.max(.035,1-g.cool/(band(g).high+1))
  const steam=empty?(g.won?.04:.16):Math.min(1,(1.11-.083*gain)*(.15+.85*heat))
  const {number,name,marks,mark}=g.origin
  return {mode:g.mode,wind,speed,heat,fill,steam,turn:g.turn,batch:g.batch,
    number,name,signed:season(g).won,mark:marks[0]||mark,left:g.left,right:g.right}
}
