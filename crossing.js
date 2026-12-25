// One shared handcart on the Maine quay. Only read a validated, completed
// harvest. Its beer and money describe this errand, never debit the orchard.
import {newCall,brief,judge,readCherry} from './cherry-call.js'
import {nextDawn} from './night-watch.js'

export const runKey='coolship-crossing-1',letterKey='coolship-crossing-letter-1'
export const cargo=['case','fruit','ale','basket']
const names=['Bell Island','Lantern Cove','Spruce Point','Seal Rock','West Haven','The Narrows']
const swells=[[0,-18,22],[-24,16,-8],[20,-18,28],[10,-30,16],[-25,26,-12],[26,-26,30]]
export const configs=[[3,8,9],[0,1,2],[4,8,11],[0,10,3],[3,5,9],[2,8,1]].map((ropes,i)=>({ropes,name:names[i],waves:swells[i]}))
const int=(a,max)=>Number.isSafeInteger(a)&&a>=0&&a<=max
const plain=newCall()
export function load(g){
  const o=g.orchard,b=brief(o||plain)
  const r=o?judge(o):{cash:24,market:true,protected:true,fruitWin:true}
  const cherry=o?.draw||[1,1]
  const index=(v)=>v[0]===v[1]?b.marked:Number(v[0]<v[1])
  const main=index(b.reserved),sweet=index(cherry)
  const lot=v=>v.map((n,i)=>n?b.names[i]+' №'+b.numbers[i]:'').filter(Boolean).join(' + ')
  return {who:b.who,number:b.numbers[main],name:b.names[main],second:b.numbers[sweet],
    house:lot(b.reserved),cherry:lot(cherry),ruby:o?.mix[0]??2,dark:o?.mix[1]??4,
    cash:r.cash-g.spent,market:r.market,protected:r.protected,fruitWin:r.fruitWin,
    // A paid or shared bill keeps Nell on the pier to catch a shifting load.
    nell:!!(o&&r.cost),short:r.protected?0:r.shortage,fruit:o?Math.min(12,o.fruitStock[0]+o.fruitStock[1]-6):12}
}
export function newRun(orchard=null,seed=0,invite=null,lit=0,spent=0,backer=null){
  return {v:1,orchard:orchard?.phase==='result'?orchard:null,seed,invite,lit,spent,backer,phase:'pack',
    placed:{},jo:'',bank:[],laps:0,hit:[],brakes:[],strap:false}
}
const patterns={
  case:[[0,1,2],[0,4,8]],
  fruit:[[0,1,4],[0,1,5],[1,4,5],[0,4,5]],
  ale:[[0,1,4,5]],basket:[[0,1],[0,4]]
}
export const turns=id=>patterns[id].length
const layouts={}
for(const id of cargo){
  const list=layouts[id]=[]
  for(const [turn,form] of patterns[id].entries()){
    for(let at=0;at<12;at++){
      if(form.some(d=>at%4+d%4>3||at+d>11))continue
      list.push({at,turn,cells:form.map(d=>at+d)})
    }
  }
}
export function spaces(g){
  const board=Array(12).fill(null)
  for(const i of configs[g.seed].ropes.slice(0,load(g).market?2:3))board[i]='rope'
  for(const [id,piece] of Object.entries(g.placed))for(const i of piece.cells)board[i]=id
  return board
}
export function options(g,id){
  if(!cargo.includes(id)||g.bank.includes(id)||g.jo===id)return []
  const cells=spaces(g)
  return layouts[id].filter(p=>p.cells.every(i=>!cells[i]||cells[i]===id))
}
export const pending=g=>cargo.filter(id=>!g.bank.includes(id)&&!g.placed[id]&&g.jo!==id)
const mass={case:3,fruit:1,ale:2,basket:1}
export function weight(g){
  let moment=0,total=0
  const short=g.placed.case&&g.orchard?load(g).short:0
  for(const [id,p] of Object.entries(g.placed))for(const [bay,i] of p.cells.entries()){
    const w=id==='case'&&bay<short?mass.case/2:mass[id]
    moment+=w*(i%4-1.5)
    total+=w*1.5
  }
  return total?moment/total:0
}
// Correction against the load and each forecast swell. The brake works
// in five-point increments too, so a player can take this slowly by hand.
export function target(g){
  return Math.max(10,Math.min(90,Math.round((50+configs[g.seed].waves[g.hit.length%3]-weight(g)*32)/5)*5))
}
export function band(g){
  const delivery=g.invite!==null
  return Math.max(6,Math.round((g.seed===0?14:11)-5*Math.abs(weight(g))+(g.strap?6:0)+(delivery?2:0)+(g.backer!==null?4:0)))
}
export function summary(g){
  const b=load(g),misses=g.hit.filter(x=>!x).length
  const priority=['case','ale','fruit','basket'].filter(id=>g.placed[id])
  // Jo's hand delivery is safe. A load that tips stays ashore with the
  // ferryman. It can go on the relief boat, without a time penalty.
  const lost=misses>=(b.nell?3:2)?priority[0]||'':''
  const delivered=cargo.filter(id=>g.bank.includes(id)||g.jo===id||g.placed[id]&&id!==lost)
  const missing=cargo.filter(id=>!delivered.includes(id))
  const full=!missing.length
  return {delivered,missing,full,first:full&&!g.laps,clean:g.hit.filter(Boolean).length===3,
    lost,misses,saved:b.nell&&misses===2&&priority.length>0,cash:b.cash-(g.strap?8:0)}
}
export const lights=g=>g.lit|(g.phase==='arrive'&&summary(g).full?1<<g.seed:0)
export const nextPort=g=>{
  for(let d=1;d<=6;d++)if(!(lights(g)&(1<<((g.seed+d)%6))))return (g.seed+d)%6
  return (g.seed+1)%6
}
export function step(g,id){
  if(typeof id!=='string')return g
  if(id==='strap'&&!g.laps&&!g.hit.length&&load(g).cash>=8)return {...g,strap:!g.strap}
  if(g.phase==='pack'){
    if(id==='reset')return {...g,placed:{},jo:'',strap:g.laps?g.strap:false}
    if(id==='sail'&&Object.keys(g.placed).length)return {...g,phase:'roll'}
    const [verb,item,a,t]=id.split(':')
    if(!cargo.includes(item)||g.bank.includes(item))return g
    if(verb==='put'&&id==='put:'+item+':'+Number(a)+':'+Number(t)){
      const p=options(g,item).find(p=>p.at===+a&&p.turn===+t)
      if(p)return {...g,placed:{...g.placed,[item]:p}}
    }
    if(id==='jo:'+item&&item!=='ale'&&g.bank.length<3){
      const placed={...g.placed}
      delete placed[item]
      return {...g,placed,jo:g.jo===item?'':item}
    }
    if(id==='lift:'+item&&g.placed[item]){
      const placed={...g.placed}
      delete placed[item]
      return {...g,placed}
    }
  }
  if(g.phase==='roll'){
    if(id==='repack'&&!g.hit.length)return {...g,phase:'pack'}
    if(/^brake:(?:0|[1-9]\d?|100)$/.test(id)){
      const p=+id.slice(6),hit=g.hit.concat(Math.abs(p-target(g))<=band(g))
      return {...g,hit,brakes:g.brakes.concat(p),phase:hit.length===3?'arrive':'roll'}
    }
  }
  if(g.phase==='arrive'){
    const s=summary(g)
    if(id==='again'&&!s.full){
      return {...g,placed:{},jo:'',phase:'pack',bank:s.delivered,laps:Math.min(999,g.laps+1),hit:[],brakes:[]}
    }
    if(id==='retry')return newRun(g.orchard,g.seed,g.invite,lights(g),g.spent,g.backer)
    if(id==='next'&&!g.invite)return newRun(g.orchard,nextPort(g),null,lights(g),g.spent+(g.strap?8:0),g.backer)
  }
  return g
}
// Ask for one useful move, never auto-pack the board. Heaviest first
// limits the search to a handful of fits even on the last tide.
export function suggest(g,preferred){
  const open=pending(g)
  if(!open.length)return ''
  const order=[preferred,'ale','case','fruit','basket']
  const ids=[...new Set(order.filter(id=>open.includes(id)))]
  function search(h,remaining){
    if(!remaining.length)return true
    const [id,...tail]=remaining
    for(const p of options(h,id)){
      if(search({...h,placed:{...h.placed,[id]:p}},tail))return 'put:'+id+':'+p.at+':'+p.turn
    }
    return !h.jo&&id!=='ale'&&h.bank.length<3&&search({...h,jo:id},tail)?'jo:'+id:''
  }
  return search(g,ids)||''
}
function restore(x){
  if(!x||x.v!==1||!int(x.spent,999)||x.spent%8||!(x.backer===null||int(x.backer,9999))||!int(x.seed,5)||!int(x.lit,63)||!int(x.laps,999)||
    ![null,'case','ale'].includes(x.invite)||!Array.isArray(x.bank)||x.bank.length>3||
    x.bank.some((id,i)=>!cargo.includes(id)||cargo.indexOf(id)<=cargo.indexOf(x.bank[i-1]))||
    !x.laps&&x.bank.length||!Array.isArray(x.brakes)||x.brakes.length>3)return null
  const o=x.orchard===null?null:readCherry(JSON.stringify(x.orchard))
  if(x.orchard!==null&&o?.phase!=='result')return null
  let g={...newRun(o,x.seed,x.invite,x.lit,x.spent,x.backer),bank:x.bank,laps:x.laps}
  if(load(g).cash<0)return null
  if(x.strap&&load(g).cash>=8)g.strap=true
  if(x.jo)g=step(g,'jo:'+x.jo)
  for(const [id,p] of Object.entries(x.placed))g=step(g,'put:'+id+':'+p.at+':'+p.turn)
  if(x.phase!=='pack')g=step(g,'sail')
  for(const p of x.brakes)g=step(g,'brake:'+p)
  return JSON.stringify(g)===JSON.stringify(x)?g:null
}
export function readRun(raw){
  try{const g=restore(JSON.parse(raw));return g?.invite===null?g:null}catch{return null}
}
// The host remembers the cask that started the exchange. The rope
// widens the safe band only on future departures, never a parked cart.
export function patron(s){
  if(s?.trip?.phase!=='arrive'||!summary(s.trip).full)return s?.memory??null
  const beer=load(s.game)
  return s.gift==='case'?beer.number:beer.second
}
export function onward(g,orchard,letter){
  const h=step(g,'next')
  if(g===h)return g
  const changed=orchard&&JSON.stringify(orchard)!==JSON.stringify(g.orchard)
  return newRun(changed?orchard:g.orchard,h.seed,null,h.lit,changed?0:h.spent,patron(letter)??h.backer)
}
export function seal(g,gift,now,prior=null){
  if(g.phase!=='arrive'||g.invite||!['case','ale'].includes(gift)||!summary(g).delivered.includes(gift)||!int(now,8640000000000000))return null
  return {v:1,game:g,gift,memory:patron(prior)??g.backer,sealed:now,due:nextDawn(now),trip:null}
}
export function invitation(s,now){
  if(!s||s.trip||now<s.due||!Number.isFinite(now))return s
  // The household serves the bottle that arrived and asks for its partner.
  const offset=s.gift==='case'?2:3
  return {...s,trip:newRun(s.game.orchard,(s.game.seed+offset)%6,s.gift,lights(s.game))}
}
export function readLetter(raw){
  try{
    const x=JSON.parse(raw),g=restore(x.game)
    if(!g||x.v!==1||!int(x.due,8640000000000000)||x.due<=x.sealed||x.due-x.sealed>27*3600000)return null
    const s=seal(g,x.gift,x.sealed)
    if(!s||!(x.memory===null||int(x.memory,9999)))return null
    s.memory=x.memory
    if(x.trip!==null){
      const t=restore(x.trip),first=invitation({...s,due:x.due},x.due).trip
      if(!t||t.spent!==0||t.backer!==null||![first.lit,first.lit|(1<<first.seed)].includes(t.lit)||t.seed!==first.seed||t.invite!==s.gift||JSON.stringify(t.orchard)!==JSON.stringify(g.orchard))return null
      s.trip=t
    }
    return {...s,due:x.due}
  }catch{return null}
}
