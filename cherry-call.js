// The orchard call, Maine. A follow-up order has its own stock. A previously
// delivered bottle is a reference, never a withdrawal from the earlier save.
import {readCase,newCase,oak,ticket,evaluate} from './winter-case.js'
import {sourceOf} from './tap.js'
import {newTimber} from './timber.js'
import {nextDawn} from './night-watch.js'
export const cherryKey='coolship-orchard-call-1', pairKey='coolship-orchard-pair-1'
export const squalls=['First rain','Sea breeze','Sudden hail','Late sun','High tide','Red sky']
const int=(x,n)=>Number.isSafeInteger(x)&&x>=0&&x<=n
const plus=(a,i,n=1)=>a.map((v,j)=>i===j?v+n:v)
const total=a=>a[0]+a[1]
const good=c=>c==='ruby'||c==='black'
const fallback=newCase({source:sourceOf(newTimber()),party:''})
// The first limb teaches the stroke. The next two change with the weather.
const patterns=['rrrxbrbbxbbr','brrbrrxbxbbr','rbxbrbbxxrrb','bbrxxrbrbrrb',
  'rxbbrrxbbrbr','bbrrbrxrrxbb','rrbxxbrbrbrb','rbbrxrrbbxbr','xbbrbrrxrbbr',
  'rxrrbbrxbbrb','brbxrbbrrxbr','rbbrbrxbxrrb','bxrbrrxbbrrb']
function limb(seed,n){
  return [...patterns[n===0?0:seed*2+n]].map(c=>c==='r'?'ruby':c==='b'?'black':'bad')
}
export function brief(g){
  const h=g.order||fallback,t=ticket(h),c=oak(h)
  const complete=h.phase==='result',out=complete?evaluate(h):null
  // A regular who preferred last year's label asks us to restore it.
  // For an exact match the same six are earmarked again. No earlier order
  // is modified, even if the new customer asks for a different proportion.
  const reserved=complete?h.blend:[t.target,6-t.target]
  const stock=complete?h.stock:plus(reserved,Number(t.target<3))
  return {who:t.who,marked:h.marked??Number(t.target<3),names:c.map(k=>k.name),numbers:c.map(k=>k.number),
    notes:c.map(k=>k.nose),cash:out?.balance??24,standing:!!out?.repeat,reserved,stock,known:complete,
    mark:h.order.source.origin.marks[0]||h.order.source.origin.mark}
}
export function newCall(order=null,seed=0,lesson=null){
  const g={v:1,order,seed,lesson,phase:'pick',branch:0,cuts:0,jo:'',fruit:limb(seed,0),fruitStock:[0,0],
    saved:0,lost:0,longest:0,stock:[],draw:[0,0],cover:'',mix:[0,0],tasted:[false,false],history:[]}
  g.stock=brief(g).stock.slice()
  return g
}
export const pulls=g=>2+Number(g.jo==='joHold'&&g.branch>0)
export const firstPull=g=>g.cuts===0&&g.branch===0
export const touches=(a,b)=>a!==b&&Math.abs(a%4-b%4)<=1&&Math.abs(Math.floor(a/4)-Math.floor(b/4))<=1
export function validTrail(g,trail){
  return g.phase==='pick'&&Array.isArray(trail)&&trail.length>0&&trail.length<=12&&
    new Set(trail).size===trail.length&&trail.every((j,i)=>int(j,11)&&good(g.fruit[j])&&
      (firstPull(g)?j<3:true)&&(!i||g.fruit[j]===g.fruit[trail[0]]&&touches(j,trail[i-1])))
}
// The gold gust symbol forecasts the next loss, giving players a real
// choice between grabbing the threatened cherries and making a longer run.
export function gust(g){
  if(firstPull(g)||g.cuts+1===pulls(g)||g.phase!=='pick')return -1
  const start=(g.seed*7+g.branch*5+g.cuts*3)%12
  for(let i=0;i<12;i++){
    const j=(start+5*i)%12
    if(good(g.fruit[j]))return j
  }
  return -1
}
function harvest(g,trail){
  if(!validTrail(g,trail)||firstPull(g)&&trail.length!==3)return g
  const f=g.fruit.slice(),type=Number(f[trail[0]]==='black')
  const h={...g,fruit:f,cuts:g.cuts+1,fruitStock:plus(g.fruitStock,type,trail.length),longest:Math.max(g.longest,trail.length)}
  for(const i of trail)f[i]='gone'
  const wind=gust(g)
  function keep(i){
    h.fruitStock=plus(h.fruitStock,Number(f[i]==='black'))
    h.saved++;f[i]='gone'
  }
  if(g.jo==='joPick'&&trail.length>=2){
    const partner=type?'ruby':'black'
    const j=f[wind]===partner?wind:f.indexOf(partner)
    if(j>=0)keep(j)
  }
  // A return tasting teaches Jo which cherries to catch in the next gust.
  if(wind>=0&&g.lesson){
    const extra=f[wind]===g.lesson?wind:f.indexOf(g.lesson)
    if(extra>=0)keep(extra)
  }
  if(wind>=0&&good(f[wind])){f[wind]='gone';h.lost++}
  if(firstPull(g))h.phase='jo'
  else if(h.cuts>=pulls(g)||!f.some(good)){
    if(g.branch===2)h.phase='basket'
    else{
      h.branch++;h.cuts=0;h.fruit=limb(g.seed,h.branch)
    }
  }
  return h
}
export function judge(g){
  const card=brief(g)
  const shortage=g.draw.reduce((n,v,i)=>n+Math.max(0,card.reserved[i]+v-g.stock[i]),0)
  const cost=g.cover==='payNell'?shortage*10:g.cover==='splitNell'?10:0
  const given=g.cover==='tradeNell'?shortage*7:g.cover==='splitNell'?7:0
  const protectedCase=shortage===0||['payNell','tradeNell','splitNell'].includes(g.cover)
  // Sensory shorthand for a conditioned test batch, not a sugar or pH
  // calculation. Bright fruit can balance round oak and vice versa.
  const preference=[0,1,-1,1,0,-1][g.seed]+Math.sign(card.reserved[0]-3)
  const target=Math.max(1,Math.min(5,3+preference+1-g.draw[0]))
  const delta=g.mix[1]-target
  const fruitWin=total(g.mix)===6&&delta===0
  return {target,delta,preference,fruitWin,shortage,protected:protectedCase,win:fruitWin&&protectedCase,
    market:total(g.fruitStock)>=18,cost,given,cash:card.cash-cost,harvest:total(g.fruitStock)+given}
}
export function trade(g,id){
  const {shortage}=judge(g)
  if(!shortage||!['payNell','tradeNell','splitNell','useCase'].includes(id)||id==='splitNell'&&shortage!==2)return null
  const next={...g,cover:id,phase:'mix',fruitStock:g.fruitStock.slice()}
  const {cash,given}=judge(next)
  if(cash<0||total(next.fruitStock)<given+6)return null
  // Nell takes the more plentiful fruit first, preserving both colours.
  for(let i=0;i<given;i++){
    const a=next.fruitStock
    a[Number(a[1]>a[0])]--
  }
  return next
}
export function whereCherry(g){
  return ['pick','jo','basket'].includes(g.phase)?'room':['draw','cover','mix'].includes(g.phase)?'cellar':'taproom'
}
function run(g,id){
  if(Array.isArray(id))return harvest(g,id)
  if(g.phase==='jo'&&(id==='joHold'||id==='joPick'))return {...g,jo:id,phase:'pick'}
  if(g.phase==='basket'&&id==='goCellar')return {...g,phase:'draw'}
  if(g.phase==='draw'&&(id==='a'||id==='b')){
    const i=Number(id==='b')
    if(g.draw[i]>=g.stock[i])return g
    const h={...g,draw:plus(g.draw,i)}
    if(total(h.draw)===2)h.phase=judge(h).shortage?'cover':'mix'
    return h
  }
  if(['cover','draw','mix'].includes(g.phase)&&id==='redraw'){
    const fruitStock=newCallStock(g)
    return {...g,phase:'draw',draw:[0,0],mix:[0,0],cover:'',fruitStock}
  }
  if(g.phase==='cover')return trade(g,id)||g
  if(g.phase==='mix'){
    const full=total(g.mix)===6
    if(id==='restFruit'&&full)return {...g,phase:'taste'}
    if(id==='clearFruit'&&total(g.mix))return {...g,mix:[0,0]}
    if(id==='ruby'||id==='black'){
      const i=Number(id==='black')
      if(g.mix[i]>=g.fruitStock[i]||full&&!g.mix[1-i])return g
      return {...g,mix:plus(full?plus(g.mix,1-i,-1):g.mix,i)}
    }
  }
  if(g.phase==='taste'){
    if(id==='tastePlain'||id==='tasteCherry'){
      const i=Number(id==='tasteCherry')
      if(g.tasted[i])return g
      const tasted=g.tasted.slice()
      tasted[i]=true
      return {...g,tasted}
    }
    if(id==='serveFruit'&&g.tasted.every(Boolean))return {...g,phase:'result'}
  }
  return g
}
// Only committed decisions go in the log. Rewinding the bench discards the
// unspent choices. Rebuild from the harvest when taking back a proposed trade.
function newCallStock(g){
  let h=newCall(g.order,g.seed,g.lesson)
  for(const id of g.history){
    if(id==='goCellar')break
    h=run(h,id)
  }
  return h.fruitStock
}
export function stepCherry(g,id){
  if(g.phase==='result'&&['newTree','sameTree'].includes(id))return newCall(g.order,id==='sameTree'?g.seed:(g.seed+1)%6,g.lesson)
  const h=run(g,id)
  if(h===g)return g
  if(id==='redraw')h.history=g.history.slice(0,g.history.indexOf('goCellar')+1)
  else if(g.phase==='mix'&&h.phase==='mix'){
    const log=g.history.filter(k=>k!=='ruby'&&k!=='black')
    h.history=log.concat(Array(h.mix[0]).fill('ruby'),Array(h.mix[1]).fill('black'))
  }else h.history=g.history.concat([id])
  return h
}
export function readCherry(raw){
  try{
    const g=JSON.parse(raw)
    if(g?.v!==1||!int(g.seed,5)||!(g.lesson===null||good(g.lesson))||!Array.isArray(g.history)||g.history.length>32)return null
    const order=g.order===null?null:readCase(JSON.stringify(g.order))
    if(g.order!==null&&!order)return null
    let h=newCall(order,g.seed,g.lesson)
    for(const id of g.history){
      if(h.phase==='result')return null
      const n=stepCherry(h,id)
      if(n===h)return null
      h=n
    }
    return JSON.stringify(h)===JSON.stringify(g)?h:null
  }catch{return null}
}
export function trialChange(g){
  const d=g.mix[1]
  return d===0?1:d===6?-1:judge(g).delta>0?-1:1
}
export function sealCherry(g,now,change){
  if(g.phase!=='result'||!int(now,8640000000000000))return null
  // Adjacent blends from retained bench samples have conditioned together.
  if(change===undefined)change=trialChange(g)
  if((change!==1&&change!==-1)||!int(g.mix[1]+change,6))return null
  return {v:1,game:g,sealed:now,due:nextDawn(now),change,choice:null}
}
export function glasses(s){
  const original=(Math.floor(s.sealed/1000)+s.game.seed+brief(s.game).numbers[0])%2
  const dark=s.game.mix[1]
  const pours=[0,1].map(i=>dark+(i===original?0:s.change))
  return {original,pours}
}
export function settleCherry(s,i,now){
  if(!s||s.choice!==null||!int(i,1)||!Number.isFinite(now)||now<s.due)return s
  return {...s,choice:i}
}
export function learned(s){
  if(!s||s.choice===null)return null
  const {pours}=glasses(s)
  return pours[s.choice]>pours[1-s.choice]?'black':'ruby'
}
export function readPair(raw){
  try{
    const s=JSON.parse(raw),game=readCherry(JSON.stringify(s.game))
    if(!game||s.v!==1||!(s.choice===null||int(s.choice,1))||!int(s.due,8640000000000000)||s.due<=s.sealed||s.due-s.sealed>27*3600000)return null
    const h=sealCherry(game,s.sealed,s.change)
    return h&&h.change===s.change?{...h,due:s.due,choice:s.choice}:null
  }catch{return null}
}
