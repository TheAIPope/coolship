import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,brew,drain,harvest,newGame,release,restore} from './sim.js'
import {promise} from './bequests.js'
import {switchTo} from './house.js'
import {invitation,supperMenu,trialSupper,serveSupper,secondOrder} from './second-order.js'

const reload=s=>restore(JSON.parse(JSON.stringify(s)))
const prepare=()=>{
  const s=newGame(28)
  release(s,{1:10,2:10},'First Rain')
  advance(s)
  return s
}
function good(s){
  const m=supperMenu(s)
  const path=m.partners.find(x=>x.good)
  const extra=path.trials.find(m.wins).extra
  return trialSupper(s,path.b.id,extra)
}
function refuse(s,ticket){
  const before=structuredClone(s)
  assert.throws(()=>serveSupper(s,ticket))
  assert.deepEqual(s,before)
}

test('Louise waits for an actual release and remembers the same bottle across visits and saves',()=>{
  const s=newGame(5)
  assert.equal(invitation(s),undefined)
  release(s,{1:30,2:30},'Bell')
  assert.equal(invitation(s).ready,false)
  assert.equal(supperMenu(s),undefined)
  release(s,{3:10},'Whistle')
  advance(s)
  s.guidance='season'
  assert.equal(invitation(s),undefined)
  delete s.guidance
  assert.equal(invitation(s).source.name,'Bell')
  const before=structuredClone(s)
  const t=good(s)
  assert.deepEqual(s,before)
  const sale=serveSupper(s,t.ticket,'  Seven guests  ')
  assert.equal(sale.name,'Seven guests')
  assert.equal(sale.supper.original,'Bell')
  assert.equal(sale.bottles,40)
  assert.deepEqual(sale.profile,t.beer.profile)
  assert.deepEqual(sale.amounts,t.amounts)
  assert.equal(sale.price,t.price)
  assert.equal(s.rep,before.rep+t.rep)
  assert.equal(s.cash,before.cash+t.price)
  for(const b of s.barrels)assert.equal(b.liters,before.barrels[b.id-1].liters-(t.amounts[b.id]||0))
  assert.equal(invitation(s).ready,false)
  const back=reload(s)
  refuse(back,t.ticket)
  advance(back)
  refuse(back,t.ticket)
  release(back,{4:10},'An unrelated bottle')
  const next=supperMenu(back)
  assert.equal(next.source.name,'Seven guests')
  assert.equal(next.source.supper.reply,sale.supper.reply)
  assert.notEqual(next.course.dish,sale.supper.dish)
  const second=serveSupper(back,good(back).ticket)
  assert.equal(second.supper.original,sale.name)
  assert.equal(invitation(back).due,back.turn+2)
  advance(back)
  assert.equal(invitation(back).ready,false)
  advance(back)
  assert.equal(invitation(back).ready,true)
})

test('No stale tasting can sell a promised, emptied or replaced cask, or a glass from another maker',()=>{
  const s=prepare(),t=good(s)
  refuse(s,null)
  refuse(s,{...t.ticket,extra:80})
  for(const change of [
    x=>promise(x,t.ticket.extra,1,1),
    x=>drain(x,t.ticket.extra),
    x=>x.barrels[t.ticket.extra-1].fills++,
    x=>x.barrels[t.ticket.extra-1].liters-=10,
    x=>switchTo(x,(x.house.active+1)%3),
    x=>advance(x)
  ]){
    const copy=reload(s)
    change(copy)
    refuse(copy,t.ticket)
  }
  const m=supperMenu(s)
  for(const path of m.partners)for(const sample of path.trials)if(!m.wins(sample)){
    const miss=trialSupper(s,path.b.id,sample.extra)
    assert.equal(miss.accepted,false)
    refuse(s,miss.ticket)
  }
})

test('A scarce cellar can supply precisely 20 + 10 litres. Louise waits through shortage without charging a fee.',()=>{
  const s=prepare()
  s.barrels[0].liters=10
  s.barrels[1].liters=10
  promise(s,3,1,1)
  // Barrel 04 has not reached a year yet.
  const before=structuredClone(s)
  assert.equal(supperMenu(s).partners.length,0)
  assert.deepEqual(s,before)
  s.barrels[1].liters=20
  const m=supperMenu(s)
  assert.equal(m.partners.length,1)
  const t=good(s)
  assert.deepEqual(t.amounts,{1:10,2:20})
  serveSupper(s,t.ticket)
  assert.equal(s.barrels[0].liters+s.barrels[1].liters,0)
  assert.equal(s.barrels[2].liters,240)
})

test('Louise can be served from changing vintages and replacement stock with a real choice of last measure',t=>{
  let delivered=0,misses=0,left=0,cues=0,waiting=0
  const dishes=new Set()
  for(let seed=0;seed<200;seed++){
    const s=newGame(seed)
    brew(s,[5,6],seed%3)
    release(s,{[1+seed%4]:20,[1+(seed+1)%4]:20},'Our first')
    for(let i=1;i<=12;i++){
      advance(s)
      if(i===2&&seed%3===0)harvest(s,5)
      if(i===6&&seed%2)for(const id of [1,2,4,6])drain(s,id)
      const m=supperMenu(s)
      if(!m)continue
      if(!m.partners.length){waiting++; continue}
      // Compare two players on identical stock. One takes the first available
      // partner and left tap. The other uses only the displayed MORE/LESS hints.
      const {axis,sign}=m.course
      const matches=b=>m.ask===m.course.ask&&sign*(b.profile[axis]-m.base.profile[axis])>0
      const pick=(path,id)=>path.trials.find(x=>x.extra===id)||path.trials[0]
      const path=m.partners.find(p=>matches(p.b))||m.partners[0]
      left+=Number(m.wins(pick(m.partners[0],m.base.id)))
      cues+=Number(m.wins(pick(path,matches(path.b)?path.b.id:m.base.id)))
      const t=good(s)
      assert.ok(t.accepted)
      assert.ok(t.rep>=0)
      for(const id of Object.keys(t.amounts))assert.ok(s.barrels[id-1].age>=4)
      if(m.partners.some(p=>p.trials.length>p.good))misses++
      if(m.ask===m.course.ask)assert.ok(m.course.sign*(t.beer.profile[m.course.axis]-m.source.profile[m.course.axis])>0)
      dishes.add(m.course.dish)
      serveSupper(s,t.ticket)
      delivered++
    }
  }
  t.diagnostic(JSON.stringify({delivered,left,cues,waiting,dishes:dishes.size}))
  assert.ok(delivered>1450)
  assert.ok(misses>delivered*.75)
  assert.ok(cues>left+delivered*.25)
  assert.equal(dishes.size,12)
})

test('Letter, taste, named order and reply use escaped labels and only pay once',()=>{
  const s=prepare()
  s.releases[0].name='<img src=x>'
  const custom='<script>alert()</script>'
  let page='',payments=0
  const output=(...args)=>args.join(' '),esc=t=>String(t).replaceAll('<','&lt;').replaceAll('>','&gt;')
  const table=secondOrder({game:()=>s,show:(_,html)=>page=html,esc,row:output,foot:output,act:output,
    play:()=>{},commit:()=>payments++,icon:output,money:output,sign:output,date:output,$:()=>({value:custom})})
  const a=table.actions
  assert.equal(table.ready(),true)
  assert.doesNotMatch(table.link(),/<img/)
  a.supper()
  assert.doesNotMatch(page,/<img/)
  const {partner,extra}=good(s).ticket
  a['supper-pair'](partner)
  a['supper-pour'](partner*10+extra)
  a['supper-check']()
  assert.match(page,/40 bottles/)
  a['supper-send']()
  a['supper-send']()
  assert.doesNotMatch(page,/<script>/)
  assert.equal(table.ready(),false)
  assert.equal(payments,1)
  const reply=s.releases[0].supper.reply
  a['supper-book']()
  assert.ok(!page.includes(reply))
  assert.match(page,/1 of 12 dishes/)
  advance(s)
  a['supper-book']()
  assert.ok(page.includes(reply))
  a.supper()
  assert.doesNotMatch(page,/<script>/)
  assert.ok(page.includes(esc(custom)))
})
