import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readTap,readTapDawn,invite,newTap,orders,labels,sourceOf,helperSeat,served,playTap,tick,pour,match} from './tap.js'
import {newTimber,playTimber,sealTimber} from './timber.js'
const source=sourceOf(newTimber())
const step=(g,seq)=>seq.split(' ').reduce(playTap,g)
const restore=g=>readTap(JSON.stringify(g))
const first=()=>playTap(newTap(source),'uncork')
const bottle=()=>step(first(),'family family guest0 assist family family family family guest2')

test('A quiet first glass can be slid, tapped or topped up. A second bottle never mixes by accident',()=>{
  const a=first()
  assert.equal(orders(a).filter(o=>o.active).length,1)
  const b=step(a,'family lantern')
  assert.equal(b.level,20)
  assert.equal(playTap(b,'guest0'),b)
  const c=pour(b,0,20)
  assert.deepEqual(c,step(a,'family family'))
  const d=playTap(c,'guest0')
  assert.equal(orders(d).filter(o=>o.active).length,2)
  assert.equal(d.perfect,1)
  assert.deepEqual(restore(d),d)
  assert.equal(playTap(d,'guest0'),d)
  assert.deepEqual(tick(d,58000),d)
})
test('Overfill, split off a tasting and recover. Nell actually takes a ticket',()=>{
  let g=pour(first(),0,100)
  assert.equal(playTap(g,'guest0'),g)
  g=step(g,'share share family guest0 assist')
  assert.equal(g.sips,2)
  assert.equal(g.helped,1)
  assert.deepEqual(g.served,[1,2,0])
  assert.equal(playTap(g,'assist'),g)
  assert.equal(bottle().mode,'bottle')
  assert.equal(restore(bottle()).perfect,2)
})
test('Exact family order takes precedence over the single cask achievement and a refused glass',()=>{
  const single='a b teachA a a serve teachB a b serve'
  const blend='a b teachA a b serve teachB a b serve'
  const one=single.split(' ').reduce(playTimber,newTimber())
  assert.equal(one.won,true)
  const saved=sealTimber(one,1000)
  assert.equal(sourceOf(one).recipe,3)
  const again=('again '+blend).split(' ').reduce(playTimber,one)
  assert.equal(sourceOf(again,saved).recipe,2)
  const miss='a b teachB b b serve'.split(' ').reduce(playTimber,newTimber())
  assert.equal(sourceOf(miss).known,false)
  assert.equal(sourceOf(miss,saved).recipe,3)
})
test('At both extremes a second bottle still has a distinct taste',()=>{
  for(const recipe of [0,1,2,3]){
    const [a,z]=labels(newTap({...source,recipe,known:true}))
    assert.notEqual(a.nose,z.nose)
    assert.equal(z.name,recipe>=2?'Lantern':'Oak')
  }
})
test('The gift changes the next guest, majority drink and which friend can help',()=>{
  const a=playTap(bottle(),'ferry'),b=playTap(bottle(),'neighbour')
  assert.equal(orders(a)[1].name,'Rémi')
  assert.equal(orders(b)[1].name,'Anouk')
  assert.equal(orders(a).filter(o=>!o.beer).length,2)
  assert.equal(orders(b).filter(o=>o.beer).length,2)
  assert.equal(playTap(a,'neighbour'),a)
  for(const g of [a,b])for(const p of ['jo','nell']){
    const bar=playTap(g,p)
    const helper=helperSeat(bar)
    const f=tick(bar,3500)
    assert.equal(f.served[helper],2)
    assert.deepEqual(restore(f),f)
    assert.equal(tick(f,22000).mode,'late')
  }
})
test('A helper leaves an exact glass on the tray to the player',()=>{
  let g=step(bottle(),'ferry jo')
  const first=helperSeat(g)
  g=pour(g,0,orders(g)[first].size)
  assert.notEqual(first,helperSeat(g))
  g=tick(g,7000)
  assert.equal(g.served[first],0)
  assert.equal(match(g,orders(g)[first]),true)
})
test('Partners alone cannot win. Misses allow another attempt with the same guests',()=>{
  for(const path of ['ferry','neighbour'])for(const who of ['jo','nell'])for(const special of [false,true]){
    const base=newTap(source,path,special)
    const miss=tick(playTap(base,who),59000)
    assert.equal(miss.mode,'late')
    assert.ok(served(miss)<3)
    assert.deepEqual(restore(miss),miss)
    assert.deepEqual(playTap(miss,'again'),base)
  }
})
test('Quiet play works with either gift and the last taste is always yours to recognise',()=>{
  for(const path of ['ferry','neighbour'])for(const special of [false,true]){
    let g=playTap(newTap(source,path,special),'quiet')
    while(g.mode==='serve'){
      const seats=orders(g),i=seats.findIndex(o=>o.active)
      const {beer,size,memory}=seats[i]
      if(memory)assert.equal(served(g),8)
      g=playTap(pour(g,beer,size),'guest'+i)
      assert.deepEqual(restore(g),g)
    }
    assert.equal(g.mode,special?'complete':'bottle')
    assert.equal(g.perfect,special?9:6)
    assert.equal(invite(g,'ferry',500)===null,special)
  }
})
test('A return preserves the actual bottle. Waiting through DST and a missed week takes no play time',()=>{
  const g=bottle()
  const n=new Date(2027,2,13,16,8).getTime()
  const s=invite(g,'ferry',n)
  assert.equal(new Date(s.due).getHours(),5)
  assert.deepEqual(readTapDawn(JSON.stringify(s)),s)
  assert.equal(s.run.special,true)
  assert.deepEqual(s.run.source,g.source)
  assert.equal(tick(s.run,1000*3600*24*8),s.run)
  assert.equal(readTapDawn(JSON.stringify({...s,due:n})),null)
  assert.equal(readTapDawn(JSON.stringify({...s,run:g})),null)
  assert.equal(invite(first(),'ferry',n),null)
})
test('Discard corrupt service state without accepting free results, invalid origin, or impossible timers',()=>{
  const g=step(bottle(),'ferry jo')
  for(const wrong of [{source:{...source,recipe:7}},{source:{...source,origin:{...source.origin,who:'X'}}},{timed:false},
    {left:0},{left:-1},{work:3400},{served:[2,2,2]},{mode:'complete'},{beer:1},{level:117},{wave:2},{helper:7}]){
    assert.equal(restore({...g,...wrong}),null)
  }
  assert.equal(readTap('{bad'),null)
})
