// One brew divided at dawn. Each row is a fixed vintage for replay.
// The values describe the impression of a glass, not a fermentation model.
import {newRosa,readRosa,lotFromLost} from './rosa.js'
import {nextDawn} from './night-watch.js'
export const twinKey='coolship-twins-1'
export const twinDawnKey='coolship-twin-dawn-1'
export const vintages=[
  // aim, first cask (three winters), second cask, younger neighbour
  // tens give brightness. Ones give the length of the finish.
  [5,62,72,81,31,31,53,81],
  [4,41,31,42,52,63,73,72],
  [6,72,52,32,41,81,73,82],
  [5,32,23,31,51,63,82,71],
  [6,61,83,93,42,71,33,72], // Keep both on credit, or use last winter's spare.
  [6,41,32,43,42,31,22,82],
  [4,51,61,72,32,23,33,61],
  [6,52,72,73,71,81,83,71], // Both too bright unless Jan cellars one.
  [5,51,61,42,51,32,23,72],
  [4,41,21,32,32,22,33,82],
  [6,52,63,82,62,71,32,71],
  [4,52,43,63,61,81,52,82]
]
const notes=['','Vanilla','Baked apple','Honeycomb','Soft pear','Apricot','White currant','Green apple','Lemon peel','Sharp citrus']
const chalk=[[[.18,.78],[.48,.18],[.82,.78],[.18,.78]],[[.5,.12],[.82,.5],[.5,.88],[.18,.5],[.5,.12]]]
export const target=g=>vintages[g.seed][0]*10
export const numbers=g=>[g.lot.number,g.lot.partner]
export const size=g=>[0,1].map(i=>g.pours.filter(n=>n===i).length)
export function newTwin(lot=lotFromLost(null),spare=false,seed=0){
  return {v:1,lot,seed,spare,mode:'fill',age:0,marks:[null,null],sampled:[false,false],
    sold:-1,guest:-1,plan:'',pours:[],won:false,history:[]}
}
function taste(number,v,max,extra={}){
  const b=Math.floor(v/10),finish=v%10
  return {number,bright:b*10,finish,note:notes[b],max,...extra}
}
export function profile(g,i,age=g.age){
  const v=vintages[g.seed][(age||1)+i*3]
  const onLoan=g.guest===i&&age>=2
  const result=taste(numbers(g)[i],onLoan?Math.max(10+v%10,v-10*(age-1)):v,
    onLoan?(g.spare?3:2):4,{age})
  if(age===1&&result.finish===1)result.note=i?'Green walnut':'Fresh straw'
  return result
}
export function cups(g){
  return [0,1].map(i=>g.sold===i?taste(47,vintages[g.seed][7],2,{age:1}):profile(g,i))
}
export const debt=g=>g.plan==='credit'?g.age:0
export function outcome(g){
  const stock=cups(g)
  return judge(g,g.pours.map(i=>stock[i]))
}
function judge(g,measures){
  const average=k=>measures.reduce((s,c)=>s+c[k],0)/(measures.length||1)
  const bright=average('bright'),finish=average('finish'),full=measures.length===4,t=target(g)
  const rosa=full&&bright>=t-5,jan=full&&bright<=t+5
  const cash=Number(rosa)+Number(jan)+Number(full&&finish>=2.5)-debt(g)
  const won=rosa&&jan&&cash>=0
  return {rosa,jan,bright,finish,target:t,cash,won,favourite:won&&finish>=2.5}
}
export function options(g){
  switch(g.mode){
    case 'fill':return ['fill']
    case 'mark':return ['stamp']
    case 'hold':return !g.age?['age']:g.age===2?['bench','age']:['bench']
    case 'taste':return [0,1].filter(i=>!g.sampled[i]).map(i=>'taste'+i)
    case 'bill':return ['sell0','sell1','jan0','jan1','credit']
    case 'bench':{
      if(g.pours.length===4)return ['serve']
      const n=size(g),beer=cups(g)
      return ['a','b'].filter((_,i)=>beer[i].max>n[i])
    }
    default:return []
  }
}
function goodMark(m){
  return Array.isArray(m)&&m.length>=2&&m.length<=48&&m.every(pair=>Array.isArray(pair)&&pair.length===2&&pair.every(v=>Number.isFinite(v)&&v>=0&&v<=1))
}
function step(g,a){
  const stroke=goodMark(a)
  if(!options(g).includes(stroke?'stamp':a))return g
  const h={...g,history:[...g.history,a]}
  if(a==='fill')h.mode='mark'
  else if(a==='stamp'||stroke){
    const i=Number(!!g.marks[0])
    h.marks=g.marks.slice()
    h.marks[i]=stroke?a:chalk[i]
    if(i)h.mode='hold'
  }else if(a==='age'||g.mode==='bill'){
    if(g.mode==='bill'){
      h.plan=a
      if(a.startsWith('sell'))h.sold=+a.at(-1)
      if(a.startsWith('jan'))h.guest=+a.at(-1)
    }
    h.age++
    h.sampled=[0,1].map(i=>i===h.sold)
    h.mode='taste'
  }else if(g.mode==='taste'){
    h.sampled=g.sampled.slice()
    h.sampled[+a.at(-1)]=true
    if(h.sampled.every(Boolean))h.mode=h.age===1?'bill':'hold'
  }else if(a==='bench')h.mode='bench'
  else if(a==='a'||a==='b')h.pours=[...g.pours,Number(a==='b')]
  else if(a==='serve'){h.mode='result';h.won=outcome(g).won}
  return h
}
function restore(g,end){
  let h=newTwin(g.lot,g.spare,g.seed)
  for(const a of g.history.slice(0,end)){
    const next=step(h,a)
    if(h===next)return null
    h=next
  }
  return h
}
export function playTwin(g,a){
  if(a==='undo'&&g.history.length)return restore(g,-1)
  if(a==='empty'&&g.mode==='bench'&&g.pours.length)return restore(g,-g.pours.length)
  if(g.mode==='result'){
    if(a==='again')return restore(g,4)
    if(a==='new')return newTwin(g.lot,g.spare,(g.seed+1)%vintages.length)
  }
  return step(g,a)
}
export function readTwin(raw){
  try{
    const g=JSON.parse(raw)
    if(g?.v!==1||!Number.isInteger(g.seed)||!vintages[g.seed]||typeof g.spare!=='boolean'||
       !g.lot||!readRosa(JSON.stringify(newRosa(g.lot)))||!Array.isArray(g.history)||g.history.length>18)return null
    return restore(g,g.history.length)
  }catch{return null}
}

// These are two small trials from saved samples. A sold cask can appear
// in the tasting thanks to its buyer. It never reappears on the bench.
export function exchange(g){
  const stock=cups(g),n=size(g)
  let from=g.sold>=0&&n[g.sold]?g.sold:n[0]>=n[1]?0:1
  const give=profile(g,g.sold>=0?g.sold:1-from)
  if(g.sold>=0&&n[1-from]&&give.bright===stock[from].bright&&give.finish===stock[from].finish)from=1-from
  const take=stock[from]
  const measures=g.pours.map(i=>stock[i])
  measures[g.pours.indexOf(from)]=give
  return {take,give,trial:judge(g,measures),original:outcome(g)}
}
export function sealTwin(g,now){
  return g.mode==='result'?{v:1,run:g,sealed:now,due:nextDawn(now),choice:null}:null
}
export function readTwinDawn(raw){
  try{
    const x=JSON.parse(raw)
    const run=readTwin(JSON.stringify(x.run))
    if(x.v!==1||run?.mode!=='result'||!Number.isSafeInteger(x.sealed)||x.sealed<0||
      !Number.isSafeInteger(x.due)||x.due<=x.sealed||x.due-x.sealed>27*3600000||
      ![null,0,1].includes(x.choice))return null
    return {v:1,run,sealed:x.sealed,due:x.due,choice:x.choice}
  }catch{return null}
}
export function pickTwin(s,i,now){
  return s&&s.choice===null&&now>=s.due&&[0,1].includes(i)?{...s,choice:i}:s
}
export function twinGlasses(s){
  const x=exchange(s.run)
  const answer=(s.run.seed+x.give.number+Math.floor(s.sealed/1000))%2
  return {...x,answer,glasses:answer?[x.original,x.trial]:[x.trial,x.original]}
}
