import test from 'node:test'
import assert from 'node:assert/strict'
import {newTimber} from './timber.js'
import {sourceOf} from './tap.js'
import {newCase,stepCase} from './winter-case.js'
import {newCall,stepCherry,brief,judge,gust,readCherry,sealCherry,glasses,settleCherry,learned,readPair} from './cherry-call.js'

function act(g,...steps){
  for(const step of steps){
    const h=stepCherry(g,step)
    assert.notEqual(h,g,'Expected '+step+' in '+g.phase)
    g=h
  }
  assert.deepEqual(readCherry(JSON.stringify(g)),g)
  return g
}
function receipt(steps,party=''){
  const start=newCase({source:sourceOf(newTimber()),party})
  return ['takeCase',...steps.split(' '),'bottleCase','serveCase'].reduce(stepCase,start)
}
const first=[[0,1,2],'joPick']
const tiny=[...first,[4],[0],[1],[0],[1],'goCellar']
const full=[...first,[4,9,6,7,10],[1,2,5,4],[3,7,10,9],[0,4,9,10],[3,6,5],'goCellar']
const finish=['restFruit','tasteCherry','tastePlain','serveFruit']
const result=()=>act(newCall(),...full,'b','b','splitNell','ruby',...Array(5).fill('black'),...finish)

test('First stroke works in both directions. Invalid strokes never spend a cut',()=>{
  const g=newCall()
  for(const id of [[],[0],[1,2],[0,1,1],[0,2,1],[0,1,5],[0,1,3],'joHold','goCellar'])
    assert.equal(stepCherry(g,id),g)
  for(const trail of [[0,1,2],[2,1,0]]){
    const h=act(g,trail,'joHold')
    assert.deepEqual(h.fruitStock,[3,0])
    for(const id of [[0],[8],[4,5],[4,7],[4,9,4],[12],[null]])assert.equal(stepCherry(h,id),h)
    assert.equal(act(h,[4,9]).branch,1)
  }
})

test('Jo catches a learned colour in a gust and never counts a picked cherry twice',()=>{
  const pick=lesson=>act(newCall(null,0,lesson),[0,1,2],'joHold',[4])
  const plain=pick(null),trained=pick('ruby')
  assert.equal(gust(plain),5)
  assert.equal(act(plain,[0]).lost,1)
  assert.equal(act(trained,[0]).lost,0)
  assert.deepEqual(act(trained,[0]).fruitStock,[4,2])
  assert.deepEqual(act(trained,[5]).fruitStock,[5,1])
})

test('Buying, trading, splitting and opening the case have different costs. Redraw returns everything',()=>{
  const g=act(newCall(),...full)
  assert.equal(stepCherry(act(g,'a','b'),'splitNell').phase,'cover')
  for(const [id,cost,given,market,win] of [
    ['payNell',20,0,true,true],['tradeNell',0,14,false,true],['splitNell',10,7,true,true],['useCase',0,0,true,false]
  ]){
    const h=act(g,'b','b',id,'ruby',...Array(5).fill('black'))
    const j=judge(h)
    assert.deepEqual([j.cost,j.given,j.market,j.fruitWin,j.win,j.harvest],[cost,given,market,true,win,27])
    assert.deepEqual(act(h,'redraw'),g)
    assert.deepEqual(act(h,'ruby','black'),h)
    assert.deepEqual(act(h,'clearFruit','redraw'),g)
  }
})

test('A small harvest and $16 still allow serving both glasses at the cost of the promise',()=>{
  const order=receipt('a nellSpace a b sellA a a a b b b tradeBack')
  const g=act(newCall(order),...tiny,'a','a')
  assert.equal(brief(g).cash,16)
  for(const id of ['tradeNell','payNell','splitNell','restFruit'])assert.equal(stepCherry(g,id),g)
  const h=act(g,'useCase','ruby','ruby','ruby','black','black','black','restFruit','tastePlain')
  for(const id of ['serveFruit','tastePlain','redraw'])assert.equal(stepCherry(h,id),h)
  assert.equal(act(h,'tasteCherry','serveFruit').phase,'result')
})

test('Anouk remembers the second barrel. Drawing from an empty barrel is impossible',()=>{
  const order=receipt('b nellSpace a b sellA b b b b b b','neighbour')
  const raw=JSON.stringify(order),g=act(newCall(order),...full)
  const {who,marked,stock,standing}=brief(g)
  assert.deepEqual([who,marked,stock,standing],['Anouk',1,[0,6],true])
  assert.equal(stepCherry(g,'a'),g)
  act(g,'b','b','payNell',...Array(6).fill('ruby'),...finish)
  assert.equal(JSON.stringify(order),raw)
})

test('Only replayable harvests and consistent sealed pairs load',()=>{
  const g=result(),s=sealCherry(g,1700000000000)
  assert.equal(readCherry('{'),null)
  assert.equal(sealCherry(newCall(),s.sealed),null)
  for(const patch of [{history:[...g.history,'newTree']},{stock:[50,50]},{order:{}},{seed:6},{lesson:'bad'},{mix:[0,6]}])
    assert.equal(readCherry(JSON.stringify({...g,...patch})),null)
  for(const patch of [{game:null},{choice:2},{sealed:-1},{due:s.sealed},{due:s.sealed+28*3600000},{change:0}])
    assert.equal(readPair(JSON.stringify({...s,...patch})),null)
})

test('Five local opens exactly once across both DST changes. A late tasting still teaches either colour',()=>{
  const zone=process.env.TZ
  try{
    process.env.TZ='America/New_York'
    for(const [start,end] of [['2027-03-13T05:00-05:00','2027-03-14T05:00-04:00'],['2027-11-06T05:00-04:00','2027-11-07T05:00-05:00']]){
      const pair=sealCherry(result(),Date.parse(start))
      assert.equal(pair.due,Date.parse(end))
      assert.equal(learned(pair),null)
      assert.equal(settleCherry(pair,0,pair.due-1),pair)
      const {pours}=glasses(pair)
      assert.deepEqual([...pours].sort(),[5,6])
      for(const i of [0,1]){
        const s=settleCherry(pair,i,pair.due+i*14*86400000)
        assert.equal(learned(s),pours[i]===6?'black':'ruby')
        assert.equal(settleCherry(s,1-i,pair.due+30*86400000),s)
        assert.deepEqual(readPair(JSON.stringify(s)),s)
      }
    }
  }finally{
    if(zone===undefined)delete process.env.TZ
    else process.env.TZ=zone
  }
})

test('Choose a one-bunch variant of your own, keep the original blend and reject impossible variants',()=>{
  const g=result(),now=Date.now()
  const original=g.mix.slice()
  for(const d of [-1,1]){
    const pair=sealCherry(g,now,d)
    if(g.mix[1]+d<0||g.mix[1]+d>6){assert.equal(pair,null);continue}
    const restored=readPair(JSON.stringify(pair))
    assert.deepEqual(restored,pair)
    const flight=glasses(restored)
    assert.equal(flight.pours[flight.original],g.mix[1])
    assert.equal(flight.pours[1-flight.original],g.mix[1]+d)
  }
  for(const bad of [-2,2,'1',null,0])assert.equal(sealCherry(g,now,bad),null)
  assert.deepEqual(g.mix,original)
})
