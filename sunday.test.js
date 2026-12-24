import assert from 'node:assert/strict'
import test from 'node:test'
import {
  available, calendar, canShare, contract, fresh, leaseTurns, millLots,
  options, play, readLease, returnTip, scout, sundayGlass, tasting
} from './lease.js'

function act(s, moves) {
  for (const action of moves.split(' ')) assert.ok(play(s, action), action+' in season '+s.turn)
  return s
}
function spring(seed=1900) {
  return act(fresh(seed), 'keep pour:122')
}
function back(s, draft=[]) {
  const restored = readLease(JSON.stringify({seed:s.seed,actions:s.actions,draft}))
  assert.deepEqual(restored.s, s)
  return restored.draft
}
function blocked(s, moves) {
  const before = structuredClone(s)
  for (const action of moves.split(' ')) assert.equal(play(s, action), false, action)
  assert.deepEqual(s, before)
}
function waitForFair(s) {
  while (s.turn < leaseTurns) act(s, 'work')
  return s
}

test('Victor visits after the opening winter. Only mature, unsealed family beer can go to the inn', () => {
  const s = fresh(1900)
  blocked(s,'share:10')
  act(s,'keep')
  blocked(s,'share:11')
  act(s,'brew')
  assert.equal(canShare(s), true)
  blocked(s,'share:00 share:12 share:30 share:40 share:50 share:10x share:1 share:101')
  assert.equal(sundayGlass(s,3,0), null)
  assert.equal(sundayGlass(s,4,0), null)
  assert.equal(sundayGlass(s,1.5,1), null)
  assert.equal(sundayGlass(s,1,-1), null)
  act(s,'work work work')
  assert.equal(sundayGlass(s,4,1).name, s.barrels[3].name)
  waitForFair(s)
  assert.equal(canShare(s), false)
  blocked(s,'share:10 share:31 pour:1355')
  assert.equal(s.barrels.length, 4)
})

test('Tasting both pairings is free. Sunday costs exactly one 40 L measure, once', () => {
  const s = spring(), before = structuredClone(s)
  const a = sundayGlass(s,1,0), b = sundayGlass(s,1,1)
  assert.deepEqual(s,before)
  assert.equal(a.open,false)
  assert.equal(b.open,true)
  assert.equal(a.served,b.kept)
  assert.equal(b.served,a.kept)
  assert.notDeepEqual(a.friends,b.friends)
  act(s,'share:11')
  assert.deepEqual(s.sunday,b)
  assert.deepEqual(s.barrels.map(b=>b.liters),[160,160,40,0])
  assert.equal(s.cash,before.cash)
  assert.equal(s.turn,before.turn)
  assert.deepEqual(s.history,before.history)
  assert.equal(canShare(s),false)
  blocked(s,'share:10 share:11 share:20 share:21 pour:125')
  assert.deepEqual(back(s,[1,2]),[1,2])
  assert.deepEqual(back(s,[5]),[])
})

test('Sending the last measure costs a real sale, frees oak and invalidates an overdraft on reload', () => {
  const s = act(spring(),'pour:122 pour:112')
  assert.ok(tasting(s,[1,1,2]))
  const name = s.barrels[1].name
  act(s,'share:20')
  assert.equal(s.sunday.name,name)
  assert.equal(s.barrels[1].liters,0)
  assert.equal(s.barrels[1].name,'Empty')
  assert.deepEqual(back(s,[1,1,2]),[])
  blocked(s,'pour:112 share:11')
  act(s,'work split')
  assert.equal(s.barrels[1].age,1)
  assert.equal(s.sunday.name,name)
  back(s)
})

test('Returning guests pay the extra only on future successful orders. Forecast and bookings agree', () => {
  const alone = spring(), shared = act(spring(),'share:11')
  assert.deepEqual(contract(shared),contract(alone))
  assert.deepEqual(shared.sunday.friends,['Jules','Léa'])
  const first = calendar(shared), plain = calendar(alone)
  assert.deepEqual(first.map(x=>x.regular),[true,true,false])
  assert.deepEqual(first.map((x,i)=>x.bonus-plain[i].bonus),[returnTip,returnTip,0])
  assert.ok(scout(shared).find(x=>x.turn===3).canBook)
  for (const s of [alone,shared]) act(s,'pledge:3 pour:122 fruit:1')
  assert.equal(contract(shared).bonus,first[1].bonus)
  assert.equal(contract(shared).buyer,'Léa')
  assert.equal(tasting(shared,[2,2]).win,false)
  assert.equal(tasting(shared,[2,2]).income,tasting(alone,[2,2]).income)
  for (const s of [alone,shared]) act(s,'pour:112')
  assert.ok(shared.booking.delivered)
  assert.equal(shared.cash-alone.cash,returnTip)
  assert.equal(contract(shared).regular,false)
})

test('The other lot ages off site, then arrives for the fair even when all four casks are full', () => {
  for (const mill of [0,1]) {
    const s = act(fresh(1900),'keep brew train share:1'+mill)
    assert.equal(s.barrels.length,4)
    while (s.turn < leaseTurns-1) act(s,'work')
    blocked(s,'pour:555')
    act(s,'work')
    assert.ok(s.barrels.every(b=>b.liters>0))
    const guest = s.barrels[4]
    assert.deepEqual(guest,millLots(s,leaseTurns-2)[1-mill])
    assert.equal(guest.name,s.sunday.kept)
    assert.notEqual(guest.name,s.sunday.served)
    assert.equal(available(s,guest),4)
    assert.deepEqual(back(s,[5,3]),[5,3])
    assert.equal(tasting(s,[5,5,5,5]).single,true)
    assert.ok(tasting(s,[5,5,5,5]).prize<=290)
    blocked(s,'pour:55555 pour:1556')
    act(s,'pour:1355')
    assert.equal(s.result.names[3],guest.name)
    blocked(s,'pour:1355 share:10')
    back(s)
  }
})

test('A complete shared campaign with booking uses 16 actions. The log alone reconstructs it', () => {
  const s = act(spring(),'pledge:3 share:11 pour:122 fruit:1 pour:112')
  act(waitForFair(s),'pour:1355')
  assert.equal(s.actions.length,16)
  back(s)
  const stored = {seed:s.seed,actions:s.actions,sunday:{friends:['Fake']},cash:999999}
  assert.deepEqual(readLease(JSON.stringify(stored)).s,s)
  const extra = [...s.actions,'share:11']
  assert.equal(readLease(JSON.stringify({...stored,actions:extra})),null)
})

test('Seed 1900. Even Léa’s tip leaves us short until Victor brings May Bell to the fair', () => {
  const best = (s, localOnly=false) => Math.max(...options(s)
    .filter(x=>!localOnly||!x.recipe.includes(5)).map(x=>s.cash+x.income))
  const alone = spring(), shared = act(spring(),'share:11'), other = act(spring(),'share:10')
  for (const s of [alone,shared,other]) {
    act(s,'pour:122 fruit:1 pour:112 brew train work work work pour:444 pour:444 work')
  }
  assert.equal(best(alone),3950)
  assert.equal(best(other),3950)
  assert.equal(best(shared,true),4010)
  assert.equal(shared.sunday.served,'Night Oak')
  assert.equal(shared.sunday.kept,'May Bell')
  act(shared,'pour:1355')
  assert.equal(shared.result.won,3)
  assert.equal(shared.cash,4370)
  assert.equal(shared.result.win,true)
  back(shared)
})

test('Stone Lane and the same two guest lots reverse the best choice in another vintage', () => {
  function cellar(seed, mill) {
    const s = act(spring(seed),'share:2'+mill+' pour:122 fruit:1 pour:112 brew train work work work')
    // Sharing 02 leaves it empty after the next two orders. Brew there instead of 04.
    act(s,'pour:222 pour:222 work')
    const best = options(s).sort((a,b)=>b.income-a.income)[0]
    act(s,best.action)
    assert.ok(s.sunday.open)
    return s
  }
  const may = cellar(1900,0), oak = cellar(1900,1)
  assert.equal(may.sunday.friends.length,3)
  assert.equal(oak.sunday.friends.length,2)
  assert.equal(may.result.win,false)
  assert.equal(oak.result.win,true)
  assert.equal(cellar(1902,0).result.win,true)
  assert.equal(cellar(1902,1).result.win,false)
})
