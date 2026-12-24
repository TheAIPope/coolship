// Sunday at Rosa's, 1989–91. The supper ledger is fictional and has no
// clock. Only a recipe and two bookings cross over from The Lost Blend.
import {recipe,taste,startLost,readLost} from './lost-blend.js'
import {labels} from './quiet-years.js'

export const rosaKey='coolship-rosas-1'
export const goal=9
export const houses=2
export const destinations=['Jeanne','Élise','Jan']
export const drinks=['house','young','return']
const caskIds=[11,17,24,31]
const notes=['Lemon peel','Green apple','Tart pear','White currant','Baked apple','Toasted oak','Dried apricot','Wild honey']
const int=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max

export function lotFromLost(g){
  // Read the glasses which actually brought Jeanne back. Her dawn tag may
  // belong to a different vintage. Never spend it, even when the rows agree.
  const served=g?.phase==='result'
  const recent=g?.last?.samples?.length===2?g.last:null
  const src=served||recent?g:startLost({name:g?.name||'Old Chapel',choice:'keep',medal:false},20810)
  const r=recipe(src)
  const m=served?taste(g,r):null
  const glass=served?{...m,samples:g.samples}:recent
  const pick=glass?.remembered?glass:recent?.remembered?recent:
    g?.guests&1?null:glass?.friend?glass:recent?.friend?recent:null
  let a=r.base,b=r.lost,parts=r.casks[a].age===1?r.parts:4-r.parts
  if(pick){
    ;[a,b]=pick.samples
    parts=pick.a
  }else if(!g?.guests&&glass?.samples?.length===2){
    ;[a,b]=glass.samples
    parts=glass.a
  }
  const pin=g?.pin
  if(parts===2&&(g?.guests&1)&&pin?.index===b&&pin.partner===a&&r.casks[b].note===pin.note&&
    r.casks[b].mark===pin.mark&&r.casks[b].full===pin.full||parts<2){
    ;[a,b]=[b,a]
    parts=4-parts
  }
  const c=r.casks[a]
  return {name:src.name,number:c.number,partner:r.casks[b].number,parts,note:c.note,
    guests:served||recent?g.guests:1}
}
export function fromMystery(raw,bottle){return lotFromLost(readLost(raw)||bottle)}
export function sameLot(a,b){
  return ['name','number','partner','parts','note','guests'].every(k=>a[k]===b[k])
}
function validLot(x){
  return x&&labels.includes(x.name)&&!!x.name&&caskIds.includes(x.number)&&caskIds.includes(x.partner)&&x.number!==x.partner&&
    int(x.parts,4)&&x.parts>=2&&notes.includes(x.note)&&int(x.guests,3)
}
// One regular is out of town one winter. Their empty place is taken
// by a passing traveller. Describe the trip before the first decision
// about the apprentice so both choices can be judged against it.
export function tripOf(lot){
  return [0,2,1,labels.indexOf(lot.name)%2?2:3][caskIds.indexOf(lot.number)]
}
export const awayYear=g=>1990+Math.floor(g.trip/2)
export const awayId=g=>g.trip%2
export const away=(g,id)=>1989+g.turn===awayYear(g)&&id===awayId(g)
export const tableName=(g,id)=>away(g,id)?'Visitor':destinations[id]
export function newRosa(lot=lotFromLost(null),trip=tripOf(lot)){
  return {v:1,lot,trip,turn:0,phase:'serve',history:[],orders:[],booked:lot.guests,kind:'house',
    stock:3,young:2,reserve:0,seats:0,shared:0,lesson:null,won:false}
}
export const firstPour=g=>!g.turn&&!g.orders.length
export const count=(g,kind)=>kind==='young'?g.young:kind==='house'?g.stock:kind==='return'?g.reserve:0
export const hasOrder=(g,id)=>g.orders.some(a=>a.id===id)
export const party=(g,id)=>away(g,id)?1:1+Number(!!(g.booked&(1<<id)))
export function preview(g,id,kind=g.kind){
  if(g.phase!=='serve'||!int(id,2)||!count(g,kind)||hasOrder(g,id))return null
  if(firstPour(g)&&(kind!=='house'||id===2))return null
  if(id===2){
    if(kind!=='house')return null
    return {id,kind,people:0,match:false}
  }
  const match=!away(g,id)&&(kind==='return'||kind===(id===0?'house':'young'))
  return {id,kind,people:party(g,id)+Number(match),match}
}
export function options(g){
  if(g.phase==='close')return g.turn===0?['next','seat']:['next']
  if(g.phase==='result')return []
  const actions=[]
  for(const k of drinks)for(let i=0;i<3;i++)if(preview(g,i,k))actions.push(k+':'+i)
  return actions
}
const regulars=orders=>orders.reduce((mask,o)=>o.match?mask|1<<o.id:mask,0)
export function invitation(g){
  const absent=1<<awayId(g),early=awayYear(g)===1990
  const available=early?3^absent:3
  const open=available&~regulars(g.orders)
  if(open)return {year:1990,mask:open}
  // A full book lets Claire reserve a place for a regular
  // who can still come both winters, even if they miss a pour.
  return {year:1991,mask:3^absent}
}
export function nextBookings(g,choice){
  const invite=g.lesson==='seat'?g.invite:!g.turn&&choice==='seat'?invitation(g):null
  return regulars(g.orders)|(invite?.year===1990+g.turn?invite.mask:0)
}
function advance(g,a){
  const turn=g.turn+1
  const lesson=g.lesson||a
  // The cellar apprentice can put a second batch aside in 1989. It
  // takes two winters to join the house blend. Never refill the old cask.
  const stock=g.stock+Number(lesson==='next'&&turn===2)
  const reserve=Number(hasOrder(g,2))
  const invite=g.turn?g.invite:a==='seat'?invitation(g):null
  return {...g,turn,lesson,invite,booked:nextBookings(g,a),orders:[],phase:'serve',history:[...g.history,a],
    stock,young:2,reserve,kind:reserve?'return':stock?'house':'young'}
}
function deliver(g,o){
  const seats=g.seats+o.people,shared=g.shared+Number(o.id===2)
  const phase=!g.orders.length?'serve':g.turn===2?'result':'close'
  const to={...g,phase,orders:[...g.orders,o],history:[...g.history,o.kind+':'+o.id],
    stock:g.stock-Number(o.kind==='house'),young:g.young-Number(o.kind==='young'),
    reserve:g.reserve-Number(o.kind==='return'),shared,seats,kind:o.kind,
    won:phase==='result'&&seats>=goal&&shared>=houses}
  if(phase==='serve'&&!count(to,o.kind))to.kind=to.stock?'house':to.reserve?'return':'young'
  return to
}
export function playRosa(g,a){
  if(a==='again'&&g.phase==='result')return newRosa(g.lot,g.trip)
  if(a==='new'&&g.phase==='result')return newRosa(g.lot,(g.trip+1)%4)
  if(a==='undo'&&g.history.length)return replay(g.lot,g.history.slice(0,-1),g.trip)
  if(g.phase==='close'&&(a==='next'||(!g.turn&&a==='seat')))return advance(g,a)
  if(g.phase==='serve'&&typeof a==='string'){
    if(drinks.includes(a)&&count(g,a)&&!firstPour(g))return {...g,kind:a}
    if(/^(house|young|return):[012]$/.test(a)){
      const o=preview(g,Number(a.at(-1)),a.slice(0,-2))
      if(o)return deliver(g,o)
    }
  }
  return g
}
function replay(lot,history,trip){
  let g=newRosa(lot,trip)
  for(const a of history){
    if(!options(g).includes(a))return null
    g=playRosa(g,a)
  }
  return g
}
export function readRosa(raw){
  try{
    const x=JSON.parse(raw)
    if(x?.v!==1||!int(x.trip,3)||!validLot(x.lot)||!Array.isArray(x.history)||x.history.length>8)return null
    const g=replay(x.lot,x.history,x.trip)
    if(!g||!drinks.includes(x.kind))return null
    const canonical=g.kind===x.kind?g:playRosa(g,x.kind)
    return canonical.kind===x.kind?canonical:null
  }catch{return null}
}
