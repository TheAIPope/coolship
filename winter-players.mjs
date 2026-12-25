// Paired deterministic playthroughs. Policies see the guest's old label and
// the winter-two samples before paying the bill. Only the bench can use
// the final palate. Exhaustive hindsight is reported separately.
import assert from 'node:assert/strict'
import {newTimber,playTimber,readTimber} from './timber.js'
import {newTap,playTap,invite,orders,sourceOf,readTapDawn} from './tap.js'
import {guestOrder,newCase,stepCase,readCase,ticket,palate,evaluate,winters} from './winter-case.js'

const pour = n => n?'b':'a'
const recipe = (a,n=6) => Array.from({length:n},(_,i)=>i<a?'a':'b')
// Begin with a legal Jo blind-flight save, serve both glasses, then take
// the actual regular's recipe to the bar. Also run the walk-in fallback.
function label(n){
  if(n===null)return sourceOf(newTimber())
  const start=newTimber(undefined,3,[1,0,0,0],3-n)
  let g=readTimber(JSON.stringify(start))
  assert.deepEqual(g,start)
  for(const k of [3-n,n]){
    const s=recipe(k,3)
    const teach=s.pop()==='a'?'teachA':'teachB'
    g=[...(g.mode==='draw'?['a','b']:[]),teach,...s,'serve'].reduce(playTimber,g)
  }
  assert.equal(readTimber(JSON.stringify(g))?.won,true)
  assert.equal(sourceOf(g).recipe,n)
  return sourceOf(g)
}
function finish(g){
  g=playTap(g,g.mode==='welcome'?'uncork':'quiet')
  for(let i=0;g.mode==='serve'&&i<9;i++){
    const list=orders(g),index=list.findIndex(o=>o.active)
    const {size,beer}=list[index]
    for(let j=0;j<size/20;j++)g=playTap(g,beer?'lantern':'family')
    g=playTap(g,'guest'+index)
  }
  assert.equal(g.mode,g.special?'complete':'bottle')
  return g
}
function customers(n){
  const shift=finish(newTap(label(n)))
  const walkIn=guestOrder(shift,null)
  assert.equal(walkIn.source.known,n!==null)
  return [walkIn,...['ferry','neighbour'].map(path=>{
    const visit=invite(shift,path,Date.UTC(2027,0,1))
    assert.deepEqual(guestOrder(shift,visit),walkIn)
    const done=readTapDawn(JSON.stringify({...visit,run:finish(visit.run)}))
    const order=guestOrder(newTap(label(null)),done)
    assert.equal(order.party,path)
    assert.deepEqual(order.source,shift.source)
    return order
  })]
}
let checked=0
function go(g,...steps){
  for(const id of steps){
    const h=stepCase(g,id)
    assert.notEqual(g,h,id+' unavailable in '+g.phase)
    assert.deepEqual(readCase(JSON.stringify(h)),h)
    g=h
    checked++
  }
  return g
}
const choose=(g,mark,extra)=>go(g,'takeCase',pour(mark),
  ...(extra===null?['nellSpace']:['rackSpace',...recipe(extra,3)]),'a','b')
const fit=(g,a)=>Math.max(6-g.stock[1],Math.min(g.stock[0],a))
// Try the old proportions first. Then compare neighbouring glasses with
// legal one-measure swaps. Never spend the marked share by mistake.
function blend(g,adjust=true){
  let h=go(g,...recipe(fit(g,ticket(g).target)))
  if(adjust){
    const score=s=>{
      const {kept,error}=evaluate(s)
      return kept?error:Infinity
    }
    for(;;){
      const best=['swapA','swapB'].find(id=>score(stepCase(h,id))<score(h)-1e-8)
      if(!best)break
      h=go(h,best)
    }
  }
  return go(h,'bottleCase','serveCase')
}
function sale(g){
  const [a,b]=palate(g,2),target=ticket(g).target
  function preview(id){
    const s=stepCase(g,id)
    const n=fit(s,Math.round(6*(target-b)/(a-b)))
    if(g.marked?n===6:n===0)return Infinity
    return Math.abs((a*n+b*(6-n))/6-target)
  }
  return preview('sellA')<preview('sellB')?'sellA':'sellB'
}
const policies=['single','old label','split & sell','split & borrow','Nell & share','Nell & sell','Nell by label']
function play(g,policy){
  const n=ticket(g).target,m=Number(n<3)
  const small=m?'sellA':'sellB'
  if(policy==='single')return blend(go(choose(g,m,m?0:3),small),false)
  if(policy==='old label')return blend(go(choose(g,m,n-3*(1-m)),small),false)
  if(policy.startsWith('Nell')){
    const h=choose(g,m,null)
    // For a blend, keep a little of each cask. For a single, protect the
    // marked cask by selling the other allotment.
    const share=policy==='Nell & share'||policy==='Nell by label'&&n!==0&&n!==6
    return blend(go(h,share?'shareBill':sale(h)))
  }
  const extra=Math.min(3,Math.max(0,n-(m?1:2)))
  const h=choose(g,m,extra)
  return blend(go(h,policy==='split & sell'?sale(h):'borrow'))
}

// Can a player with perfect hindsight recover the guest and keep the
// chalk promise? Include both marks, every split and every bill choice.
function solve(g){
  const wins=new Set()
  for(const mark of [0,1])for(const split of [0,1,2,3,null]){
    const h=choose(g,mark,split)
    for(const id of ['borrow','sellA','sellB',...(split===null?['shareBill']:[])]){
      const end=blend(go(h,id))
      if(evaluate(end).repeat)wins.add(h.plan)
    }
  }
  return wins
}
const stats=()=>Object.fromEntries(policies.map(p=>[p,{repeat:0,cash:0}]))
const regular=stats(),all=stats(),blends=stats()
let total=0,baseline=0
const outs={rack:0,nell:0,either:0}
const impossible=[]
for(const n of [0,1,2,3,null])for(const order of customers(n)){
  const base=order.party===''&&n!==null
  let g=newCase(order)
  const card=ticket(g)
  assert.equal(card.who,order.party==='ferry'?'Rémi':order.party?'Anouk':order.source.origin.who)
  assert.equal(card.target,order.party==='neighbour'?((n??2)>=2?0:6):2*(n??2))
  for(let i=0;i<winters.length;i++){
    assert.equal(g.seed,i)
    total++
    if(base){
      baseline++
      const wins=solve(g)
      outs.rack+=Number(wins.has('rack'))
      outs.nell+=Number(wins.has('nell'))
      outs.either+=Number(!!wins.size)
      if(!wins.size)impossible.push([ticket(g).target,winters[i][0]])
    }
    const first=g
    let end
    for(const policy of policies){
      assert.deepEqual(g,first)
      end=play(g,policy)
      const {repeat,balance}=evaluate(end)
      const groups=[all]
      if(base)groups.push(regular)
      if(base&&(n===1||n===2))groups.push(blends)
      for(const totals of groups){
        totals[policy].repeat+=Number(repeat)
        totals[policy].cash+=balance
      }
      if(policy==='old label')assert.equal(end.blend[0],ticket(g).target)
      if(policy==='single')assert.ok(end.blend.includes(0))
      g=go(end,'tryAgain')
    }
    g=go(end,'newWinter')
  }
}
console.log('Even mix of four regular recipes',baseline,regular)
console.log('Of those, remembered blends',baseline/2,blends)
console.log('All profiles including walk-in, ferry and neighbour',total,all)
console.log('Best possible with hindsight over regular recipes',outs,{impossible,checked})
assert.deepEqual(impossible,[])
assert.ok(regular['split & borrow'].repeat>regular['old label'].repeat)
assert.ok(regular['split & sell'].cash>regular['split & borrow'].cash)
