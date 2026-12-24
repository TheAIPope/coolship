// Deterministic rehearsal from the rules. Enumerate every possible lesson
// and every ordered pair of hand pours. Do not count retries as more people.
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {newTimber,roots,playTimber,readTimber,readTimberDawn,sealTimber,pair,pickTimber,nextFlight,amounts,stocks,tickets,verdict,snag,canRemind} from './timber.js'
const moves={
  draw:['a','b'],teach:['teachA','teachB'],mix:['a','b'],check:['serve'],finish:[]
}
export function explore(start){
  const results=[],seen=new Set()
  function visit(g){
    const raw=JSON.stringify(g)
    if(seen.has(raw))return
    seen.add(raw)
    assert.deepEqual(readTimber(raw),g)
    if(g.mode==='finish'){results.push(g);return}
    for(const a of moves[g.mode]){
      // Reverse order is exercised by the saved-game fixtures.
      if(g.mode==='draw'&&a===(g.seen.length?'a':'b'))continue
      visit(playTimber(g,a))
    }
  }
  visit(start)
  return {results,visited:seen.size}
}
// Different ways to pick a lesson and recipe.
export function policy(g,kind){
  let steps=0
  while(g.mode!=='finish'){
    assert(++steps<15)
    const req=tickets(g)[Number(!!g.first)]
    const orders=kind==='single'&&req.alt!==null?req.alt:req.n
    let id
    if(g.mode==='draw')id=g.seen.length?'b':'a'
    if(g.mode==='teach')id=orders>=2?'teachA':'teachB'
    if(g.mode==='mix'){
      const left=orders-Number(!g.lesson)-g.pours.filter(i=>!i).length
      id=kind==='repeat'?(g.pours.length?'b':'a'):left>0?'a':'b'
    }
    if(g.mode==='check')id='serve'
    g=playTimber(g,id)
  }
  return g
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  let states=0,flights=0,blind=0,stuck=0,rescues=0
  const saved=Date.parse('2027-11-07T04:05:23Z')
  for(const spare of ['','guest','apprentice'])for(let i=0;i<7;i++){
    const seed=Math.min(i,3),secret=i<3?null:i-3
    const g=newTimber({...roots(),spare},seed,[1,1,1,0],secret)
    const {results,visited}=explore(g)
    states+=visited
    const approved=results.filter(h=>h.won)
    assert(approved.length>0)
    const wins=new Set()
    for(const h of results){
      const tag=sealTimber(h,saved)
      assert.deepEqual(readTimberDawn(JSON.stringify(tag)),tag)
      const {answer,original,swap,glasses}=pair(tag)
      assert.equal(Math.abs(original-swap),1)
      assert.notEqual(glasses[0],glasses[1])
      assert.equal(pickTimber(tag,answer,tag.due-1),tag)
      flights++
      for(const choice of [0,1]){
        const tested=pickTimber(tag,choice,tag.due+choice*7*86400000)
        const trial=nextFlight(tested,g)
        assert.equal(tickets(trial)[0].n,swap)
        assert(policy(trial,'blend').won)
        blind++
      }
      if(h.won){
        assert(verdict(h).ok&&stocks(h).every(x=>x>=0))
        wins.add(h.first.filter(x=>x===0).length+'+'+amounts(h)[0])
      }
      if(h.first&&snag(h)){
        stuck++
        assert(!h.won&&playTimber(h,'redo').mode==='teach')
        assert.equal(playTimber(h,'retryGlass'),h)
      }
    }
    for(const h of results.filter(h=>h.first)){
      const recoverable=approved.some(v=>v.first.join('')===h.first.join(''))
      assert.equal(!snag(h),recoverable,'inaccurate second-table hint')
    }
    if(seed===2){
      const savedSample=newTimber({...roots(),spare},2,[3,1,0,0])
      const {results:practice}=explore(savedSample)
      for(const loss of practice.filter(canRemind)){
        const fix=playTimber(loss,'remind')
        assert.deepEqual(readTimber(JSON.stringify(fix)),fix)
        const win=playTimber(playTimber(fix,'b'),'serve')
        assert(win.won)
        assert.deepEqual(readTimber(JSON.stringify(win)),win)
        rescues++
      }
    }
    assert(policy(g,'blend').won)
    console.log(spare||'walk-in',i,approved.length+'/'+results.length,[...wins].join(','),
      'repeat',+policy(g,'repeat').won,'single',+policy(g,'single').won,'blend',+policy(g,'blend').won)
  }
  console.log({states,flights,blind,stuck,rescues})
}
