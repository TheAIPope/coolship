import {test} from 'node:test'
import assert from 'node:assert/strict'
import {roots,rootsOf,newTimber,playTimber,readTimber,readTimberDawn,sealTimber,pickTimber,nextFlight,pair,notes,stocks,
  ticket,canRemind,reminded,hasSample,snag,amounts,verdict,timberView} from './timber.js'
import {newFrost} from './frost.js'
import {explore,policy} from './timber-players.mjs'
const load=g=>readTimber(JSON.stringify(g))
const run=(g,steps)=>{
  for(const action of steps.split(' ')){
    const before=JSON.stringify(g),h=playTimber(g,action)
    assert.notStrictEqual(h,g,action+' unavailable at '+g.mode)
    assert.equal(JSON.stringify(g),before)
    assert.deepEqual(load(h),h)
    g=h
  }
  return g
}
const first='a b teachA a b serve teachB a b serve'
const whole='b a teachA a a serve teachB b a serve'
const second='nextSupper a b teachB a b serve a a serve'
const third='nextSupper b a teachB a a serve'
const one=(s='')=>newTimber({...roots(),spare:s})

test('The cellar carries both winter outcomes, without taking the real guest or cask',()=>{
  const before=newFrost()
  for(let n=0;n<=6;n++){
    const g={...before,ledger:before.ledger.map((a,i)=>i<n?'share':'full')}
    const saved=JSON.stringify(g)
    const cellar=newTimber(roots(g))
    assert.equal(cellar.spare,n===4?'apprentice':n===3?'guest':'')
    assert.deepEqual(stocks(cellar),[4+Number(n===3),3+Number(n===4)])
    assert.equal(timberView(cellar).signed,n===3||n===4)
    assert(run(cellar,first).won)
    assert.equal(JSON.stringify(g),saved)
  }
})
test('Two samples reveal a round and a tart cask without spending service stock',()=>{
  const g=one(),left=run(g,'a')
  assert.equal(left.mode,'draw')
  assert.deepEqual(timberView(left).held,[1,0])
  assert.equal(playTimber(left,'teachA'),left)
  const h=run(left,'a b teachB a')
  assert.deepEqual(h.seen,[0,1])
  assert.deepEqual(timberView(h).held,[1,0])
  assert.deepEqual(stocks(h),stocks(g))
  assert.deepEqual(run(h,'undo undo undo'),g)
  assert.equal(notes(g)[1].nose,'Lemon')
  for(const note of ['Lemon peel','Sharp citrus'])
    assert.equal(notes({...g,origin:{...g.origin,note}})[1].nose,'Green apple')
})
test('Wrong glass can be re-poured without losing the first service or spending beer',()=>{
  const g=run(one(),'a b teachA a b serve teachB b b serve')
  assert.equal(g.won,false)
  assert.equal(snag(g),'')
  const h=run(g,'retryGlass')
  assert.deepEqual(h.first,g.first)
  assert.deepEqual(stocks(h),stocks(g))
  const win=run(h,'teachB b a serve')
  assert(win.won)
  assert.deepEqual(timberView(win).recipe,[1,2])
  assert.deepEqual(timberView(win).shares,[3,3])
  assert.equal(verdict(win).left[0],1)
  assert.strictEqual(playTimber(win,'redo'),win)
})
test('A taste from supper one lets Jo rescue the ferry without replaying the first order',()=>{
  const g=run(one(),first+' '+second+' '+third)
  assert.equal(g.mode,'mix')
  assert.equal(snag(g),'lesson')
  assert.equal(g.lesson,1)
  assert(hasSample(g)&&canRemind(g))
  const lost=run(g,'a serve')
  assert(!lost.won)
  const r=run(lost,'remind')
  assert.deepEqual(run(g,'remind'),r)
  assert(reminded(r))
  assert.equal(playTimber(r,'undo'),r)
  assert.deepEqual(stocks(r),stocks(g))
  assert.deepEqual(r.first,g.first)
  assert.deepEqual(r.pours,[0])
  assert.deepEqual(run(r,'a serve retryGlass'),r)
  const w=run(r,'b serve')
  assert(w.won)
  assert.deepEqual(amounts(w),[2,1])
  assert(w.seals.slice(0,3).every(n=>n>0))
  const none=run(one(),whole+' '+second+' '+third)
  assert.strictEqual(playTimber(none,'remind'),none)
  assert.equal(load({...none,lesson:0,pours:[0]}),null)
  assert(run(none,'redo teachA b a serve b serve').won)
})
test('Jo carries one taste at Lantern supper and two measures at the ferry',()=>{
  const g=run(one(),first+' nextSupper a b teachB b a serve')
  assert.equal(g.lesson,1)
  assert.equal(playTimber(g,'teachA'),g)
  const ferry=run(g,'a a serve nextSupper a b teachA b a serve')
  assert.equal(ferry.lesson,0)
  assert.equal(ferry.mode,'mix')
  assert.deepEqual(ferry.pours,[0])
  const ready=run(ferry,'b')
  assert.deepEqual(ready.pours,[0,1])
  assert.deepEqual(run(ready,'undo'),ferry)
  assert(run(ready,'serve').won)
})
test('Each spare makes a different single-cask supper possible',()=>{
  for(const spare of ['','guest','apprentice']){
    const lantern=run(one(spare),first+' nextSupper b a teachB b b')
    assert.equal(snag(lantern),spare==='apprentice'?'':'stock')
    const finish=run(lantern,'serve a a serve')
    assert.equal(finish.won,spare==='apprentice')
    const ferry=run(one(spare),first+' '+second+' nextSupper a b teachA a a serve b serve')
    assert.equal(ferry.won,spare==='guest')
    for(const h of [ferry,finish])if(!h.won){
      assert.equal(playTimber(h,'retryGlass'),h)
      assert.equal(run(h,'redo').mode,'teach')
    }
  }
})
test('Changing just Jo’s part makes two different glasses, held through a missed week and DST',()=>{
  const before=process.env.TZ
  process.env.TZ='America/New_York'
  try{
    for(const [time,expected] of [['2027-03-13T23:58:00-05:00','2027-03-14T05:00:00-04:00'],
      ['2027-11-06T23:58:00-04:00','2027-11-07T05:00:00-05:00']]){
      const start=one('guest')
      assert.equal(sealTimber(start,0),null)
      for(const actions of [first,'a b teachA b b serve','b a teachA a a serve teachA a a serve']){
        const s=sealTimber(run(start,actions),Date.parse(time))
        assert.equal(s.due,Date.parse(expected))
        assert.strictEqual(pickTimber(s,1,s.due-1),s)
        assert.equal(nextFlight(s,start),null)
        const {original,swap,glasses}=pair(s)
        assert.equal(Math.abs(original-swap),1)
        assert.notEqual(glasses[0],glasses[1])
        for(const i of [0,1]){
          const tagged=pickTimber(s,i,s.due+i*7*86400000)
          assert.deepEqual(readTimberDawn(JSON.stringify(tagged)),tagged)
          assert.strictEqual(pickTimber(tagged,1-i,s.due+900000000),tagged)
          const flight=nextFlight(tagged,one('apprentice'))
          assert.deepEqual(rootsOf(flight),rootsOf(s.run))
          assert.equal(ticket(flight).n,swap)
          assert(policy(flight,'blend').won)
        }
      }
    }
  }finally{if(before)process.env.TZ=before;else delete process.env.TZ}
})
test('Jo keeps the scarce night winnable and never awards an invalid order',()=>{
  for(const spare of ['','guest','apprentice'])for(let i=0;i<7;i++){
    const g=newTimber({...roots(),spare},Math.min(3,i),[1,1,1,0],i<3?null:i-3)
    const {results}=explore(g)
    assert(results.some(x=>x.won))
    assert(results.some(x=>!x.won))
    assert(results.filter(x=>x.won).every(x=>verdict(x).ok&&stocks(x).every(n=>n>=0)))
  }
})
test('Reject illegal lesson or stock rewrites and malformed morning comparisons',()=>{
  const g=run(one(),first)
  for(const edit of [{first:[1,1,1]},{pours:[]},{seen:[0,0]},{lesson:0},{mode:'watch'},{spare:'other'},
    {origin:{...g.origin,name:'<b>bad</b>'}},{v:0},{seals:[2,1,1,1]},{seed:3},{won:false}]){
    assert.equal(load({...g,...edit}),null)
  }
  const tag=sealTimber(g,Date.now())
  for(const patch of [{due:0},{run:one()},{choice:2},{v:0},{due:tag.sealed+28*3600000}])assert.equal(readTimberDawn(JSON.stringify({...tag,...patch})),null)
  assert.equal(readTimber('oops'),null)
})
test('A kept sample travels only with the cask it came from',()=>{
  const oneRun=run(one(),whole)
  assert(!hasSample(oneRun))
  const sealed=sealTimber(oneRun,Date.now()),tasted=pickTimber(sealed,1,sealed.due)
  const current=run(one(),first)
  assert(hasSample(nextFlight(tasted,current)))
  const other={...current,origin:{...current.origin,number:17,name:'The Bridge'}}
  assert(!hasSample(nextFlight(tasted,other)))
})
