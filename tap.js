// The open house. A 25 cl service glass and colour-coded tasting lines.
// Everything here is a local shift. No career inventory or time is spent.
import {notes,parts} from './timber.js'
import {readOcean,newOcean} from './ocean.js'
import {nextDawn} from './night-watch.js'

export const tapKey='coolship-open-house-1',tapDawnKey='coolship-open-house-return-1'
export const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const inRange=(n,a,b)=>Number.isSafeInteger(n)&&a<=n&&n<=b
const route=id=>['ferry','neighbour'].includes(id)
const count=a=>a.filter(n=>n===0).length
export function sourceOf(game,tag,previous){
  const origin=game.origin
  // Only use a served glass for this specific person and cask.
  for(const run of [game,tag?.run]){
    if(!run||!same(run.origin,origin))continue
    const cup=run.seed===0?run.first:run.won&&[1,3].includes(run.seed)?parts(run):null
    if(cup)return {origin,recipe:count(cup),known:true}
  }
  if(previous?.known&&same(previous.origin,origin))return previous
  const certain=!!game.seals[1]||!!game.seals[0]&&!(game.seals[0]&4)
  return {origin,recipe:2,known:certain}
}
export function labels(g){
  const {recipe:n,origin}=g.source
  const [a,b]=notes({origin})
  const short=n===3?'Pure № '+a.number:n===0?'Pure № '+b.number:
    n+' × № '+a.number+' + '+(3-n)+' × № '+b.number
  return [{name:'Supper',short,nose:n>=2?a.nose:b.nose,finish:n===1?a.finish:n===2?b.nose.toLowerCase():n? a.finish:b.finish},
    {name:n>=2?'Lantern':'Oak',short:'№ '+(n>=2?b:a).number,nose:(n>=2?b:a).nose,finish:(n>=2?b:a).finish}]
}
export function newTap(source,path='',special=false){
  return {v:1,source,path,special,mode:path?'brief':'welcome',timed:false,helper:null,
    wave:0,served:[0,0,0],perfect:0,helped:0,sips:0,beer:null,level:0,left:0,work:0}
}
export const waves=g=>g.special?3:g.path?2:1
export const served=g=>g.wave*3+g.served.filter(Boolean).length
export const budget=g=>g.special?21000:14000
export const delay=g=>g.helper===0?3400:2800
export const allDone=g=>g.mode==='bottle'||g.mode==='complete'
export const fits=(n,size)=>Math.abs(n-size)<=10
// The ferry brings friends who like the supper bottle. Nell hosts a mixed
// tasting of the sharper cask. A joint morning puts both groups together.
export function orders(g){
  const who=g.source.origin.who
  const ferry=g.path==='ferry'
  const lists=!g.path?[[[who,0,40],['Kit',1,80],['Mara',0,80]]]:[
    ferry?[[who,0,80],['Rémi',0,40],['Kit',1,40]]:
          [['Nell',1,40],['Anouk',1,80],[who,0,40]],
    ferry?[['Jules',1,80],['Mara',0,80],['Tess',0,40]]:
          [['Tess',1,80],['Jules',0,80],['Nell',1,40]],
    [[who,0,40],['Nell',1,40],[ferry?'Rémi':'Anouk',ferry?0:1,80]]
  ]
  return lists[g.wave].map(([name,beer,size],i)=>{
    const ready=!!g.path||i===0||!!g.served[0]
    return {name:ready?name:'',beer,size,active:ready&&!g.served[i],served:!!g.served[i],
      memory:g.special&&g.wave===2&&i===2}
  })
}
export const match=(g,o)=>o.active&&g.beer===o.beer&&fits(g.level,o.size)
export function helperSeat(g){
  if(g.helper===null)return -1
  // Work in parallel. Leave a glass already on the player's tray alone.
  const list=orders(g)
  const claimed=list.findIndex(o=>match(g,o))
  return list.findIndex((o,i)=>i!==claimed&&o.active&&o.beer===g.helper&&!o.memory)
}
function deliver(g,i,by){
  const served=g.served.slice()
  served[i]=by
  const next={...g,served}
  if(by===2){
    next.helped++
    next.work=0
  }else{
    if(Math.abs(g.level-orders(g)[i].size)<=4)next.perfect++
    next.beer=null
    next.level=0
  }
  if(served.every(Boolean)){
    if(g.wave+1===waves(g)){
      next.mode=g.special?'complete':'bottle'
      next.level=0;next.beer=null
    }else{
      next.wave++
      next.served=[0,0,0]
    }
    next.work=0
  }
  return next
}
// Only time on the visible, running shift counts. No wall clock in this reducer.
export function tick(g,ms){
  if(!g.timed||g.mode!=='serve'||!inRange(ms,1,60000))return g
  let h=g
  while(ms&&h.mode==='serve'){
    const seat=helperSeat(h)
    const step=Math.min(ms,h.left,seat<0?ms:delay(h)-h.work)
    h={...h,left:h.left-step,work:seat<0?0:h.work+step}
    ms-=step
    if(seat>=0&&h.work>=delay(h))h=deliver(h,seat,2)
    if(!h.left&&h.mode==='serve')return {...h,mode:'late'}
  }
  return h
}
export function pour(g,beer,units){
  if(g.mode!=='serve'||![0,1].includes(beer)||!inRange(units,1,100)||g.level&&beer!==g.beer)return g
  return {...g,beer,level:Math.min(100,g.level+units)}
}
export function playTap(g,id){
  if(id==='uncork'&&g.mode==='welcome')return {...g,mode:'serve'}
  if(g.mode==='bottle'&&route(id))return newTap(g.source,id)
  if(id==='again'&&['bottle','complete','late'].includes(g.mode))return newTap(g.source,g.path,g.special)
  if(g.mode==='brief'&&['quiet','jo','nell'].includes(id)){
    const timed=id!=='quiet'
    return {...g,mode:'serve',timed,left:timed?budget(g):0,helper:timed?Number(id==='nell'):null}
  }
  if(g.mode!=='serve')return g
  if(['family','lantern'].includes(id))return pour(g,Number(id==='lantern'),20)
  if(id==='share'&&g.level){
    // Split a generous pour into tasting glasses instead of dumping it.
    const level=g.level>50?g.level-40:0
    return {...g,level,beer:level?g.beer:null,sips:g.sips+1}
  }
  if(/^guest[0-2]$/.test(id)){
    const i=Number(id.at(-1))
    if(match(g,orders(g)[i]))return deliver(g,i,1)
  }
  if(id==='assist'&&!g.timed&&g.helped===0&&served(g)>0){
    const i=orders(g).findIndex(o=>o.active&&o.beer===1&&!o.memory&&!match(g,o))
    if(i>=0)return deliver(g,i,2)
  }
  return g
}
export function invite(g,id,now){
  if(g.mode!=='bottle'||!route(id))return null
  return {v:1,sealed:now,due:nextDawn(now),run:newTap(g.source,id,true)}
}
function restore(g){
  if(g?.v!==1||typeof g.special!=='boolean'||typeof g.timed!=='boolean'||!g.source||
     !(route(g.path)||g.path===''&&!g.special)||!inRange(g.wave,0,waves(g)-1))return null
  const {origin,recipe,known}=g.source
  const clean=readOcean(JSON.stringify(newOcean(origin)))?.origin
  if(!clean||typeof known!=='boolean'||!inRange(recipe,0,3)||!known&&recipe!==2)return null
  const source={origin:clean,recipe,known}
  const start=newTap(source,g.path,g.special)
  if(g.mode===start.mode)return same(g,start)?start:null
  if(!['serve','late',g.special?'complete':'bottle'].includes(g.mode)||
    !Array.isArray(g.served)||g.served.length!==3||!g.served.every(v=>inRange(v,0,2))||
    allDone(g)!==g.served.every(Boolean)||allDone(g)&&g.wave+1!==waves(g)||
    !g.path&&!g.served[0]&&(g.served[1]||g.served[2])||
    !inRange(g.level,0,100)||(g.level?!inRange(g.beer,0,1):g.beer!==null)||
    !inRange(g.sips,0,Number.MAX_SAFE_INTEGER)||!inRange(g.helped,0,served(g))||
    !inRange(g.perfect,0,served(g)-g.helped)||g.served.filter(n=>n===2).length>g.helped)return null
  if(g.timed){
    if(!g.path||!inRange(g.left,0,budget(g))||!inRange(g.work,0,delay(g)-1)||!inRange(g.helper,0,1)||
       g.mode==='late'&&g.left!==0||g.mode==='serve'&&!g.left)return null
  }else if(g.helper!==null||g.work!==0||g.left!==0||g.helped>1||g.mode==='late')return null
  if(orders(g).some((o,i)=>g.served[i]===2&&(o.memory||o.beer!==(g.helper??1))))return null
  return {...g,source}
}
export function readTap(raw){try{return restore(JSON.parse(raw))}catch{return null}}
export function readTapDawn(raw){
  try{
    const s=JSON.parse(raw),run=restore(s.run)
    if(s.v!==1||!run?.special||!Number.isSafeInteger(s.sealed)||s.sealed<0||!Number.isSafeInteger(s.due)||
      s.due<=s.sealed||s.due-s.sealed>27*3600000)return null
    return {v:1,sealed:s.sealed,due:s.due,run}
  }catch{return null}
}
