// Independent exhaustive all-deck test. Two 3-high stacks in one free rack,
// all guests regulars. No pop mid-puzzle and no undo except to check persistence.
// Evaluate every nontrivial choice of WHEN to send the next incoming case back.
// This is best-case access to favours and perfect knowledge, not user behaviour.
import assert from 'node:assert/strict'
import {startShift,nextPickup} from './rack-shift.js'
import {rackSession} from './rack-session.js'
import {newGame,advance,restore} from './sim.js'
const favour='favour'
const copy=x=>JSON.parse(JSON.stringify(x))
const rotate=(q,i)=>q.slice(0,i).concat(q.slice(i+1),q[i])
const good=q=>q[0]>=q[1]&&q[1]>=q[2]
// Partition six positions into two columns of three and reject buried cases.
const assignments=[]
for(let m=0;m<64;m++){
  const layout=Array.from({length:6},(_,i)=>(m>>i)&1)
  if(layout.reduce((a,b)=>a+b,0)===3)assignments.push(layout)
}
function winnable(q){
  return assignments.find(layout=>[0,1].every(i=>good(q.filter((_,j)=>layout[j]===i))))
}
// Possible no-cost wagon reorderings with one handcart available. For the
// front case, either take it, or park it and load j before taking it off.
function* cart(q){
  if(!q.length){yield [];return}
  for(let j=0;j<q.length;j++)for(const rest of cart(q.slice(j+1)))yield [...q.slice(1,j+1),q[0],...rest]
}
const rescue=q=>[...cart(q)].some(winnable)
const results={wagons:0,tested:0,canSkipCart:0,needCart:0,needCartAfterBestFavour:0,noCartWithBestFavour:0,noCartAfterRotatingFirst:0,unsolvableReorders:0}
let restored=0,unlocked=0,pairs=0,completed=0,noOps=0,verifiedSkips=0,errors=0
function trySession(seed,i,start,target,layout){
  const farm=newGame(876)
  farm.rackRuns=seed||82
  farm.rackRegulars=[true,true,true]
  let session=rackSession(farm)
  const reset=()=>{
    const data=copy(session.save())
    session=rackSession(restore(copy(session.s)),data)
    assert.deepEqual(copy(session.save()),data)
    restored++
  }
  assert.deepEqual(session.shift.queue,start)
  const slots=layout||[0,0,0,1,1,1]
  for(let j=0;j<i;j++)assert.ok(session.move('load'+slots[j]))
  const before=copy(session.save())
  if(!session.move(favour)){
    assert.deepEqual(start,target)
    noOps++
    return false
  }
  unlocked++
  assert.deepEqual(session.shift.queue,target.slice(i))
  reset()
  assert.ok(session.move('undo'))
  assert.deepEqual(copy(session.save()),before)
  assert.ok(session.move(favour))
  assert.equal(session.move(favour),false)
  const owner=start[i]
  for(let j=i;j<6;j++)assert.ok(session.move('load'+slots[j]))
  const prediction=copy(session.prediction)
  if(layout){
    assert.equal(prediction.onTime,6)
    assert.equal(prediction.pay,80)
    pairs++
  }
  assert.equal(prediction.guests[owner].bonus,0)
  session.book()
  reset()
  advance(session.s)
  reset()
  assert.ok(session.pickup())
  while(nextPickup(session.stacks)){
    assert.ok(session.deliver(nextPickup(session.stacks).slots[0]))
    reset()
  }
  const beforeCash=session.s.cash
  assert.ok(session.settle())
  assert.deepEqual(session.result,prediction)
  assert.equal(session.s.cash,beforeCash+prediction.pay)
  assert.deepEqual(session.s.rackRegulars,prediction.guests.map(g=>g.onTime===2))
  completed++
  return true
}
for(let seed=0;seed<82;seed++){
  const q=startShift(seed).queue
  assert.ok(rescue(q))
  results.wagons++
  const cartNeeded=!winnable(q)
  let found=false,demonstrated=false
  for(let i=0;i<5;i++){
    const rotated=rotate(q,i), layout=winnable(rotated)
    results.tested++
    if(!rescue(rotated))results.unsolvableReorders++
    if(layout){
      found=true
      if(i===0&&cartNeeded)results.noCartAfterRotatingFirst++
    }
    try{
      const played=trySession(seed,i,q,rotated,layout)
      if(played&&layout)demonstrated=true
    }catch(e){
      if(!errors)console.error({seed,i,q,rotated,layout},e)
      errors++
    }
  }
  if(demonstrated&&cartNeeded)verifiedSkips++
  if(!cartNeeded)results.canSkipCart++
  else{
    results.needCart++
    if(found)results.noCartWithBestFavour++
    else results.needCartAfterBestFavour++
  }
}
console.log('One rack, 82 distinct wagons, 3 returning customers and up to 1 favour.')
console.log('Comparing all 20 stack pairings at each of five possible reorder points.')
console.log(results)
assert.equal(results.needCart,49)
assert.equal(results.noCartWithBestFavour,43)
console.log('Sessions', {restored,unlocked,pairs,completed,noOps,verifiedSkips,errors})
assert.equal(completed,394)
assert.equal(verifiedSkips,43)
assert.equal(errors,0)
