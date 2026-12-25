import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {newRun,readRun,runKey} from './crossing.js'
import {newTable,nextTable,orderable,ordered,stepTable,readTable,ready,stock,wish,tally,menu,allotment,
  cellar,sealToast,readToast,changeOne,dominant,original,samples,vote,lesson,cleanName,bottleName} from './supper.js'
import {nextDawn} from './night-watch.js'
const json=JSON.stringify
const served=JSON.parse(readFileSync(new URL('./scratch/v57/return/v56.json',import.meta.url)))
function act(h,...steps){
  for(const step of steps){
    const x=stepTable(h,step)
    assert.notEqual(x,h,'rejected '+step)
    assert.deepEqual(readTable(json(x)),x)
    h=x
  }
  return h
}
const opener=(g=newTable())=>act(g,'pour1','swap','serve','next')
function pour(g,a,b){
  for(const recipe of [a,b]){
    recipe.forEach((n,i)=>{for(let k=0;k<n;k++)g=act(g,'pour'+i)})
  }
  return act(g,'serve')
}
function complete(start=newTable(),plan=true){
  let h=opener(start)
  const {first,need}=menu(h)
  const [a,b]=wish(h),left=(first===need)===plan
  h=act(pour(h,left?a.ideal:a.alt,left?b.alt:b.ideal),'next')
  const extra=stock(h)[need]>2
  return pour(h,...wish(h).map(w=>extra||!w.alt?w.ideal:w.alt))
}
test('The first glass can be moved before the splash or after it',()=>{
  const g=newTable()
  assert.equal(stepTable(g,'serve'),g)
  assert.equal(stepTable(g,'pour0'),g)
  assert.equal(stepTable(g,'pour2'),g)
  assert.equal(stepTable(g,'undo'),g)
  const a=act(g,'swap','pour1'),b=act(g,'pour1','swap')
  assert.deepEqual(a,b)
  assert(ready(a))
  assert.deepEqual(act(b,'undo','swap'),g)
  assert.deepEqual(act(a,'serve').results[0].scores,[2,2])
})
test('The last cherry cannot be promised to two people. Slide, undo, and retry conserve all measures',()=>{
  const g=opener()
  const h=act(g,'pour0','pour1','swap')
  assert.deepEqual(stock(h),[2,0,3])
  assert.equal(stepTable(h,'pour1'),h)
  const undone=act(h,'undo')
  assert.deepEqual(undone.cups,[[0,0,0],[1,0,0]])
  assert.deepEqual(stock(undone),[2,1,3])
  assert.deepEqual(act(h,'reset'),g)
  const failed=pour(g,[3,0,0],[0,0,3])
  assert.deepEqual(failed.results.at(-1).scores,[0,0])
  assert.deepEqual(act(failed,'retry'),g)
})
test('One family gets its favourite. Its jug can make dessert work for both households',()=>{
  for(let i=0;i<6;i++){
    const source=newRun(null,i)
    const g=newTable(source,(i+2)%6)
    const ideal=complete(g),compromise=complete(g,false)
    assert.deepEqual(tally(ideal),{love:5,pleased:6,perfect:true,win:true})
    assert.deepEqual(tally(compromise),{love:4,pleased:6,perfect:false,win:true})
    assert.notEqual(ideal.results[1].gift,compromise.results[1].gift)
    assert.deepEqual(act(compromise,'rewind'),opener(g))
    assert.equal(allotment(act(compromise,'retry')).reduce((a,b)=>a+b),7)
    const backup=complete(newTable(source,g.seed,menu(g).need),false)
    assert.equal(tally(backup).perfect,true)
  }
})
test('Prior sold casks and split house and cherry recipes keep their own identity',()=>{
  const before=json(served)
  const jan=newTable(readRun(served.jan[runKey]))
  assert.equal(cellar(jan).number,48)
  assert.equal(cellar(jan).name,'Lantern')
  const piet=newTable(readRun(served.visiting[runKey]))
  assert.equal(bottleName(piet,[3,0,0]),'Table №24')
  assert.equal(bottleName(piet,[0,2,1]),'Cherry №48')
  assert.equal(bottleName(piet,[0,0,3]),'Nell’s Dry')
  assert.equal(tally(complete(jan)).perfect,true)
  assert.equal(json(served),before)
})
test('Both blind pours use the same guest and one substitution. Votes wait until five and survive a long absence',()=>{
  const g=complete(),before=json(g),now=new Date(2026,2,7,23,50).getTime()
  for(const seat of [0,1]){
    const cup=g.cups[seat],i=dominant(cup),to=(i+1)%3
    assert.equal(sealToast(g,seat,i,'Bad',now),null)
    const s=sealToast(g,seat,to,'  Cedar  & Ash  ',now)
    assert.equal(s.name,'Cedar & Ash')
    assert.equal(s.due,nextDawn(now))
    assert.deepEqual(readToast(json(s)),s)
    assert.equal(vote(s,0,s.due-1),s)
    assert.equal(lesson(s),-1)
    assert.deepEqual(samples(s)[original(s)],cup)
    assert.deepEqual(samples(s)[1-original(s)],changeOne(cup,to))
    for(const choice of [0,1]){
      const v=vote(s,choice,s.due+choice*90*86400000)
      assert.deepEqual(readToast(json(v)),v)
      assert.equal(lesson(v),choice===original(s)?i:to)
      assert.equal(vote(v,1-choice,v.due+100*86400000),v)
    }
  }
  assert.equal(json(g),before)
})
test('Bottle names survive reload and never turn into markup',()=>{
  const g=complete(),now=Date.now()
  for(const name of ['','<b>Jo</b>','A&B\n  Spring','a'.repeat(23)+' and more','Été des îles']){
    const s=sealToast(g,0,1,name,now)
    assert.equal(cleanName(s.name),s.name)
    assert.doesNotMatch(s.name,/[<>]/)
    assert.deepEqual(readToast(json(s)),s)
  }
})
test('Save reconstruction rejects forged favours, impossible stock, old receipts and invalid dawn choices',()=>{
  const g=complete()
  for(const mutate of [x=>x.round=9,x=>x.source.seed=10,x=>x.cups[0][0]=9,
    x=>x.results[1].gift=1,x=>x.results[1].scores=[2,2],x=>x.results[0].cups=[],
    x=>x.undo.push([5,6]),x=>x.source.placed.case={at:3,turn:0},x=>x.lesson=5]){
    const h=structuredClone(g);mutate(h)
    assert.equal(readTable(json(h)),null)
  }
  const s=sealToast(g,0,1,'Belgian Moon',Date.now())
  for(const patch of [{due:s.sealed},{choice:4},{seat:2},{name:'<script>'},{game:opener()}])
    assert.equal(readToast(json({...s,...patch})),null)
  for(const data of ['{',null,json(g.source)])assert.equal(readTable(data),null)
})

test('A guest orders the chosen recipe at the next dessert. The special spends actual stock and can be undone',()=>{
  const g=complete(),now=Date.now()
  for(let who=0;who<2;who++){
    const toast=sealToast(g,who,who?0:1,'Bonfire at Bell Island',now)
    for(let i=0;i<2;i++){
      const s=vote(toast,i,toast.due)
      const start=nextTable(g.source,1,s),picked=samples(s)[i]
      assert.equal(start.special.name,s.name)
      assert.equal(orderable(start),false)
      const h=act(complete(start),'retry'),before=stock(h)
      assert(orderable(h))
      const poured=act(h,'special')
      assert(ordered(poured))
      assert.deepEqual(poured.cups[who],picked)
      assert.deepEqual(stock(poured),before.map((n,j)=>n-picked[j]))
      assert.equal(stepTable(poured,'special'),poured)
      assert.deepEqual(act(poured,'undo','undo','undo').cups,h.cups)
      assert.equal(stock(act(poured,'reset'))[0],before[0])
      const other=nextTable(readRun(served.jan[runKey]),1,s)
      assert.equal(other.special,null)
    }
  }
})
test('If another order has used the last measure the shortcut cannot manufacture it',()=>{
  const g=complete(),toast=sealToast(g,0,1,'Not enough',Date.now())
  const s=vote(toast,original(toast),toast.due)
  const h=act(complete(nextTable(g.source,1,s)),'retry')
  const spent=act(h,'cup1','pour0','pour0','pour0')
  assert.equal(orderable(spent),false)
  assert.equal(stepTable(spent,'special'),spent)
})
test('Either guest can ask for the named blend without shutting their neighbour out',()=>{
  const g=complete()
  for(const seat of [0,1])for(const choice of [0,1])for(let i=0;i<6;i++){
    const toast=sealToast(g,seat,seat?0:1,'Winter lantern',Date.now())
    const s=vote(toast,choice,toast.due)
    for(const plan of [true,false]){
      const dessert=act(complete(nextTable(g.source,i,s),plan),'retry','special')
      const guest=1-dessert.special.seat,other=wish(dessert)[guest]
      const pours=[other.ideal,other.alt].find(c=>c&&c.every((n,i)=>n<=stock(dessert)[i]))
      assert.ok(pours)
      const h=pour(dessert,pours,[])
      assert(ordered(h))
      assert.equal(tally(h).win,true)
    }
  }
})
