import assert from 'node:assert/strict'
import test from 'node:test'
import {actions,playBar,newBar,readBar,writeBar,price,backBar,retryPlan,rewindBar,lostTables} from './bar-game.js'
const codes={K:'keep',S:'sell',P:'pay',J:'share',U:'supper',T:'trade'}
function run(path,initial=newBar()){
  let g=initial
  for(const step of path){
    if(step===' ')continue
    const snapshot=structuredClone(g)
    const next=playBar(g,codes[step])
    assert.deepEqual(g,snapshot)
    assert.notEqual(next,g,'Illegal '+step+' after '+g.history)
    g=readBar(writeBar(next))
    assert.deepEqual(g,next)
  }
  return g
}
const full='KSSP KSTP JSP SP'

test('A changing bar opens with a three-way rent decision, with no real farm attached',()=>{
  const g=newBar()
  assert.equal(g.cash,100)
  assert.deepEqual(g.queue.map(b=>[b.id,b.age]),[[3,1],[1,2],[2,1]])
  assert.equal(price(g),340)
  assert.deepEqual(actions(g),['sell','keep'])
  for(const illegal of ['pay','supper','trade','share','undo','keep ',null,['sell']])
    assert.equal(playBar(g,illegal),g)
  assert.equal(run('S').chapel,'sold')
  assert.equal(run('K').kept[0].name,'Old Chapel')
  assert.equal(run('KKS').cash,320)
  assert.equal(run('KKKP').won,false)
  assert.equal(run('KKKUP').cash,0)
})
test('A cask grows by one year only on a paid winter. Keep a number, share exactly once',()=>{
  const saved=run('KSSP')
  assert.deepEqual(saved.queue.map(c=>[c.id,c.age]),[[3,2],[4,1]])
  assert.equal(price(saved),430)
  assert.equal(playBar(saved,'share'),saved)
  const mature=run('KSP',saved)
  assert.deepEqual(mature.queue.map(c=>[c.id,c.age]),[[3,3],[5,1]])
  assert.deepEqual(actions(mature),['sell','share'])
  assert.equal(playBar(mature,'keep'),mature)
  const after=run('J',mature)
  assert.equal(after.chapel,'shared')
  assert.equal(after.shares,1)
  assert.equal(after.cash,mature.cash)
  assert.equal(after.queue.some(b=>b.id===3),false)
  assert.equal(playBar(after,'share'),after)
  const bottles=run('SP',after)
  assert.equal(bottles.income,120)
  assert.equal(bottles.cash,240)
  assert.deepEqual(actions(bottles),['sell'])
})
test('Supper and the old-cask purchase draw from one favour and production is deferred',()=>{
  const winter1=run('KSS')
  assert.equal(playBar(winter1,'trade'),winter1)
  const meal=run('U',winter1)
  assert.equal(meal.cash-winter1.cash,200)
  assert.equal(playBar(meal,'supper'),meal)
  const bill=run('PKS',winter1)
  assert.ok(actions(bill).includes('trade'))
  const trade=run('T',bill)
  assert.equal(trade.cash,bill.cash-180)
  assert.equal(trade.shares,1)
  assert.equal(trade.income,0)
  assert.equal(trade.tables,bill.tables)
  assert.deepEqual(actions(trade),['pay'])
  assert.deepEqual(backBar(trade),bill)
  const visit=run('P',trade)
  assert.equal(visit.tables,2)
  assert.equal(visit.cash,160)
  assert.equal(visit.income,120)
  const helpUsed=run('PKS',meal)
  assert.deepEqual(actions(helpUsed),['pay'])
})
test('The same six casks win or lose by changing a single bill in 1963',()=>{
  const late=run('KSSP KSP JSP SP')
  const early=run(full)
  assert.deepEqual(late.years.map(y=>y.sold),early.years.map(y=>y.sold))
  assert.equal(late.won,false)
  assert.equal(late.cash,140)
  assert.equal(late.tables,3)
  assert.equal(early.perfect,true)
  assert.equal(early.cash,80)
  assert.equal(early.shares,2)
  const plan=retryPlan(late)
  assert.equal(plan.index,6)
  assert.equal(plan.changed,'pay')
  assert.deepEqual(plan.winter,run('KSSP'))
  assert.deepEqual(run('KSTP JSP SP',rewindBar(late)),early)
  assert.equal(retryPlan(early),null)
  assert.equal(rewindBar(early),early)
})
test('Recover after selling everything by revisiting The Bridge. Only a different opening can save Old Chapel',()=>{
  const lost=run('SSSP SP SP SP')
  assert.equal(lost.cash,360)
  assert.equal(lost.shares,0)
  const plan=retryPlan(lost)
  assert.equal(plan.changed,'sell')
  assert.equal(plan.barrel.name,'The Bridge')
  assert.equal(plan.winter.year,1)
  const saved=run('KP KSTP JSP',plan.winter)
  assert.ok(saved.won&&!saved.perfect)
  assert.equal(saved.chapel,'sold')
  assert.equal(saved.shares,2)
  assert.equal(saved.cash,60)
  assert.deepEqual(rewindBar(saved),newBar())
})
test('An unpaid bill ends play and a protected trade never dips into the rent',()=>{
  const short=run('KKSP KJS')
  assert.ok(short.cash<short.rent)
  assert.deepEqual(actions(short),['pay','supper'])
  const end=run('P',short)
  assert.equal(end.phase,'result')
  assert.equal(end.cash,short.cash)
  assert.equal(end.year,1)
  assert.deepEqual(actions(end),[])
  assert.deepEqual(rewindBar(end),run('KKSP'))
  assert.equal(run('UP',short).phase,'play')
  for(const a of Object.values(codes))assert.equal(playBar(end,a),end)
})
test('Annual undo, separate draft, invalid and foreign saves',()=>{
  const locked=run('KSSP')
  assert.equal(backBar(locked),locked)
  assert.deepEqual(backBar(run('K',locked)),locked)
  const win=run(full)
  assert.equal(backBar(win),win)
  const raw=JSON.parse(writeBar(win))
  for(const o of [{v:0},{seed:null},{seed:1.9},{seed:-1},{seed:1000000},{history:'sell'},
    {history:['share']},{history:['supper']},{history:[...raw.history,'pay']},{history:Array(25).fill('keep')}]){
    assert.equal(readBar(JSON.stringify({...raw,...o})),null)
  }
  assert.equal(readBar('}'),null)
  assert.equal(readBar(null),null)
  assert.deepEqual(readBar(JSON.stringify({...raw,won:false,cash:1e8,chapter:'forged'})),win)
})
test('Every seed has one difficult winter and deterministic annual offers. All first-vintage routes account for all casks',()=>{
  for(const seed of [0,1,8,99,615,644,999999]){
    const g=newBar(seed)
    assert.deepEqual(newBar(seed),g)
    assert.equal([0,1,2].reduce((n,year)=>n+lostTables({...g,year}),0),4)
  }
  let n=0
  function visit(g){
    if(g.phase==='result'){
      n++
      const all=g.years.flatMap(y=>[...y.sold,...y.given]).filter(b=>b.id)
      assert.ok(all.filter(b=>b.id===3).length<=1)
      if(g.year===3){
        assert.deepEqual(all.map(b=>b.id).sort(),[1,2,3,4,5,6])
        assert.equal(g.kept.length,0)
      }
      return
    }
    assert.ok(g.tables>=0&&g.tables<=3)
    assert.ok(g.queue.every(b=>b.age>=1&&b.age<=3))
    for(const a of actions(g))visit(playBar(g,a))
  }
  visit(newBar())
  assert.ok(n>1000)
})

test('A free sample has a distinct note for every cask age and forecast agrees with the following winter',async()=>{
  const {tasteBar}=await import('./bar-game.js')
  const seen=new Set()
  for(const seed of [0,1,615,999999]){
    function visit(g){
      if(g.phase==='play'){
        const raw=writeBar(g)
        const {aroma,future}=tasteBar(g)
        assert.ok(aroma)
        seen.add(aroma)
        assert.equal(writeBar(g),raw)
        const c=g.queue[0]
        if(actions(g).includes('keep')){
          let held=playBar(g,'keep')
          while(held.phase==='play')held=playBar(held,'sell')
          held=playBar(held,'pay')
          if(held.phase==='play'){
            while(held.queue[0].id!==c.id)held=playBar(held,'sell')
            assert.equal(price(held),future)
          }
        }else assert.equal(future,null)
      }else assert.equal(tasteBar(g),null)
      for(const a of actions(g))visit(playBar(g,a))
    }
    visit(newBar(seed))
  }
  assert.equal(seen.size,14)
})
