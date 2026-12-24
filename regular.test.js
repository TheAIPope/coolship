import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,brew,drain,harvest,newGame,overhead,preview,release,restore} from './sim.js'
import {promise} from './bequests.js'
import {asks,calling,deliver,favourite,menu,order,ratio} from './regular.js'

const reload=s=>restore(JSON.parse(JSON.stringify(s)))
function ticket(s,index=0,scale=1,name=''){
  const {a,b,n}=order(s,index).best
  return {turn:s.turn,index,a,b,n,scale,name}
}
function rejected(s,t){
  const before=structuredClone(s)
  assert.throws(()=>deliver(s,t))
  assert.deepEqual(s,before)
}

test('A customer can prefer a less lucrative beer. Samples cost nothing and fit either cask order',()=>{
  const s=newGame(19),before=structuredClone(s)
  const {sample,options,best}=order(s)
  assert.equal(options.length,30)
  assert.ok(options.some(v=>v.glass.score>best.glass.score))
  for(const {a,b,n} of options){
    const offer=sample(a,b,n),reverse=sample(b,a,6-n)
    assert.deepEqual(offer.mix,reverse.mix)
    assert.deepEqual(offer.taste,reverse.taste)
    assert.equal(offer.distance,reverse.distance)
    assert.equal(offer.bonus,reverse.bonus)
    assert.equal(offer.taste.bottles,80)
    if(!offer.close)assert.deepEqual([offer.bonus,offer.tip],[0,0])
  }
  assert.deepEqual(s,before)
  for(const n of [0,6,1.5,NaN])assert.equal(ratio(1,2,n),null)
  assert.equal(ratio(1,1,3),null)
  for(const scale of [0,3,-1,1.5])assert.equal(ratio(1,2,2,scale),null)
  const miss=options.find(v=>!sample(v.a,v.b,v.n).close)
  rejected(s,{...ticket(s),a:miss.a,b:miss.b,n:miss.n,bonus:5000,close:true})
})

test('The first visit records the actual served flavour and cannot pay twice after a reload',()=>{
  const s=newGame(44),cash=s.cash
  const t=ticket(s,0,1,'  The Photographer  ')
  assert.equal(favourite(s).first,true)
  const result=deliver(s,t)
  assert.equal(result.name,'The Photographer')
  assert.deepEqual(favourite(s),{name:result.name,turn:0,profile:result.profile})
  assert.equal(s.cash,cash+result.price)
  assert.equal(s.regular.total,80)
  assert.equal(s.regular.due,1)
  assert.equal(calling(s),false)
  assert.ok(s.log[0].includes('Spring 1900'))
  const saved=reload(s)
  assert.deepEqual(saved.regular,s.regular)
  rejected(saved,t)
  advance(saved)
  assert.equal(calling(saved),true)
  rejected(saved,t) // old turn even though she has returned
  assert.equal(saved.cash,s.cash-overhead)
})

test('A customer bonus can bring the first queue to the door on the day of sale',()=>{
  const s=newGame(44)
  s.rep=27
  const sale=deliver(s,ticket(s,0,1,'First tram'))
  assert.equal(s.rep,30)
  assert.equal(s.milestone,30)
  const released=s.log.find(line=>line.includes('Released 80 bottles of “First tram”'))
  assert.ok(released.includes('for Fr '+sale.price+'.'))
  assert.match(released,/queue to your door/)
})

test('A visitor remembers the fair label across unrelated sales, different years and family saves',()=>{
  const s=newGame(9)
  release(s,{1:20,3:40},'Fair night')
  s.releases[0].tribute={match:87}
  const saved=reload(s)
  const label=favourite(saved)
  assert.equal(label.name,'Fair night')
  assert.ok(!label.first)
  const trial=order(saved)
  assert.equal(trial.best.distance,0)
  const r=deliver(saved,ticket(saved))
  assert.equal(r.name,'Fair night')
  assert.equal(r.adel.original,label.name)
  assert.equal(r.adel.faithful,true)
  release(saved,{2:20},'A different label')
  for(let i=0;i<8;i++)advance(saved)
  assert.equal(calling(saved),true,'She can wait if the player misses her first return')
  const next=reload(saved)
  assert.deepEqual(favourite(next),label)
  favourite(next).profile[2]=0
  assert.deepEqual(favourite(next),label,'Sample adjustments cannot alter her memory')
  assert.deepEqual(order(next).target,label.profile.slice(0,6))
  assert.ok(order(next,1).target[2]>label.profile[2])
})

test('Requests and café shipments unlock in sequence. Every quote matches actual stock, cash and reputation',()=>{
  const s=newGame(44)
  brew(s,[5,6],1)
  for(const [visit,index,scale,premium,wait] of [[1,0,1,110,1],[2,1,1,165,2],[3,2,2,400,4],[4,0,1,155,2]]){
    assert.equal(calling(s),true)
    if(visit<3){
      assert.throws(()=>order(s,visit))
      rejected(s,{...ticket(s),index:visit})
      rejected(s,ticket(s,index,2))
    }
    const t=ticket(s,index,scale,'Visit '+visit)
    const {sample}=order(s,index)
    const offer=sample(t.a,t.b,t.n,scale)
    assert.equal(offer.bonus,premium)
    const base=preview(s,offer.mix)
    const {cash,rep}=s
    const remaining=s.barrels.map(b=>b.liters-(offer.mix[b.id]||0))
    const receipt=deliver(s,{...t,bonus:99999,tip:300,mix:{1:240},name:'Visit '+visit})
    assert.equal(receipt.adel.request,asks[index].name)
    assert.equal(receipt.adel.visit,visit)
    assert.equal(receipt.adel.brussels,scale===2)
    assert.equal(receipt.adel.bonus,premium)
    assert.equal(receipt.price,base.price+premium)
    assert.equal(receipt.rep,base.rep+offer.tip)
    assert.equal(receipt.bottles,80*scale)
    assert.equal(s.cash,cash+receipt.price)
    assert.equal(s.rep,rep+receipt.rep)
    assert.deepEqual(s.barrels.map(b=>b.liters),remaining)
    for(const {id} of receipt.sources)assert.ok(s.barrels[id-1].history[0].includes('Adèle'))
    assert.equal(s.regular.due,s.turn+wait)
    for(let i=0;i<wait;i++){
      assert.ok(!calling(s))
      advance(s)
    }
  }
  assert.equal(s.regular.total,400)
  assert.equal(s.regular.brussels,true)
  assert.equal(s.regular.last,'Visit 4')
  assert.equal(s.regular.favourite.name,'Visit 1')
})

test('Vintages that age out of reach still get a smaller discovery payment and capped reputation',()=>{
  const s=newGame(21)
  release(s,{1:20,2:40},'Young pear')
  for(let i=0;i<20;i++)advance(s)
  s.rep=100
  const {best,sample}=order(s)
  const o=sample(best.a,best.b,best.n)
  assert.equal(o.close,true)
  assert.equal(o.faithful,false)
  assert.equal(o.bonus,45)
  const r=deliver(s,ticket(s))
  assert.equal(r.price,o.taste.price+45)
  assert.ok(s.rep<=100)
  assert.equal(r.adel.original,'Young pear')
  assert.equal(favourite(s).name,'Young pear')
})

test('Recheck reserves, empty barrels and remaining litres at the moment of sale',()=>{
  const s=newGame(1),old=ticket(s)
  promise(s,old.a,1,1)
  rejected(s,old)
  assert.ok(!menu(s).some(b=>b.id===old.a))
  const available=menu(s)
  drain(s,available[2].id)
  const [a,b]=menu(s)
  release(s,{[a.id]:230,[b.id]:190},'The last barrel')
  assert.deepEqual(order(s).options.map(o=>[o.a,o.b,o.n]),[[a.id,b.id,5]])
  const t=ticket(s)
  assert.equal(order(s).sample(t.a,t.b,4),null)
  release(s,{[b.id]:10},'Ten litres')
  assert.equal(order(s).best,undefined)
  assert.equal(order(s).help(a.id,b.id,3),null)
  rejected(s,t)
  advance(s)
  assert.ok(!menu(s).some(b=>b.id===old.a),'A due letter is still sealed')
  assert.ok(!menu(s).some(b=>b.id===available[2].id))
})

// Apply only the direction or one cask change the player is shown.
// Six steps suffice for two cask swaps and four ratio adjustments.
function followHints(puzzle,a,b,n){
  for(let i=0;i<=6;i++){
    if(puzzle.sample(a,b,n)?.close)return
    const h=puzzle.help(a,b,n)
    assert.ok(h)
    if(h.change){
      assert.ok(h.replace===a||h.replace===b)
      assert.ok(h.id!==a&&h.id!==b)
      if(h.replace===a)a=h.id
      else b=h.id
    }else{
      assert.ok(h.id===a||h.id===b)
      n+=h.id===b?1:-1
      assert.ok(n>=1&&n<=5)
    }
  }
  assert.fail('Hints did not converge')
}
test('Hints reach a valid glass from either side of each pair through changing vintages',()=>{
  const recipes=new Set()
  for(const seed of [0,4,55]){
    const s=newGame(seed)
    brew(s,[5,6],seed%3)
    for(let visit=0;visit<6;visit++){
      for(let index=0;index<=Math.min(visit,2);index++){
        const o=order(s,index),{a,b,n}=o.best
        recipes.add([a,b,n].join('-'))
        for(const pair of o.options){
          followHints(o,pair.a,pair.b,pair.n)
          followHints(o,pair.b,pair.a,6-pair.n)
        }
      }
      const index=Math.min(visit,2)
      deliver(s,ticket(s,index))
      while(!calling(s)){
        advance(s)
        if(s.turn===2)harvest(s,6)
      }
    }
  }
  assert.ok(recipes.size>5,'New oak, time and fruit change which pours work')
})

test('A capped reputation cannot overflow and a local pour cannot overdraw stock for Brussels',()=>{
  const s=newGame(44)
  s.rep=99
  const first=ticket(s)
  const price=order(s).sample(first.a,first.b,first.n)
  assert.equal(price.tip+price.taste.rep,1)
  deliver(s,first)
  assert.equal(s.rep,100)
  advance(s)
  deliver(s,ticket(s))
  advance(s)
  advance(s)
  for(const b of menu(s))release(s,{[b.id]:b.liters-30},'Almost empty')
  const t=ticket(s)
  const {sample}=order(s)
  assert.ok(sample(t.a,t.b,t.n).close)
  assert.equal(sample(t.a,t.b,t.n,2),null)
  rejected(s,{...t,scale:2})
  assert.equal(deliver(s,t).bottles,80)
  assert.equal(s.regular.brussels,false)
})
