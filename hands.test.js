import test from 'node:test'
import assert from 'node:assert/strict'
import {newHands,actHands,saveHands,readHands,ideal,matches} from './hands.js'
import {styles,play,routes,oneChange} from './hands-players.mjs'

const first=[...'000112','bottle']
const visit={id:5,label:'Chapel & Lane'}
function act(s,...moves){
  for(const move of moves){
    assert.ok(actHands(s,move),[s.seed,...s.actions,move].join(' '))
    assert.deepEqual(readHands(saveHands(s)),s)
  }
  return s
}
function refuse(s,...moves){
  const before=structuredClone(s)
  for(const move of moves){
    assert.equal(actHands(s,move),false)
    assert.deepEqual(s,before)
  }
}
function service(s,...orders){
  for(const order of orders)act(s,...order,'serve')
  return s
}

test('Each house contributes, and a full jug can still lose or gain one specific measure',()=>{
  const s=newHands()
  refuse(s,'undo','take0','bottle','serve','wild','favourite',0,'3','00','__proto__')
  act(s,...'001100')
  assert.deepEqual(s.parts,[4,2,0])
  refuse(s,'bottle','take2','2')
  act(s,'take0','2')
  assert.ok(ideal(s))
  assert.equal(s.actions.join(''),'001102')
  act(s,'take1','0')
  assert.equal(s.actions.join(''),'001020')
  assert.equal(ideal(s),false)
  act(s,'bottle')
  assert.equal(s.phase,'service')
  refuse(s,'bottle','undo','take0')
})

test('The opening vintage accepts both leading recipes with different service',()=>{
  const a=service(act(newHands(),...first),'01','12','22')
  const b=service(act(newHands(),...'000122','bottle'),'10','11','22')
  assert.deepEqual(a.result,{win:true,ideal:true,hits:3,archive:true})
  assert.deepEqual(b.result,a.result)
  assert.deepEqual(a.left,[0,0,0])
  assert.deepEqual(b.left,[0,0,0])
  assert.equal(a.phase,'end')
  refuse(a,'undo','take0','wild','serve','bottle','0')
})

test('A tasty blend and two happy guests can cost Ken a glass of oak or the houses their archive',()=>{
  const start=()=>service(act(newHands(),...first),'02','12')
  const s=start()
  assert.deepEqual(s.left,[0,1,1])
  refuse(s,'favourite','undo','serve','0')
  const dry=service(s,'12')
  const shared=service(start(),['2','wild'])
  assert.deepEqual(dry.result,{win:false,ideal:true,hits:2,archive:true})
  assert.deepEqual(shared.result,{win:false,ideal:true,hits:3,archive:false})
  assert.deepEqual(shared.left,[0,1,0])
})

test('Holding the archive does not earn a full win if another cask leads the blend',()=>{
  const s=service(act(newHands(),...'001112','bottle'),'01','02','22')
  assert.equal(s.result.win,false)
  assert.equal(s.result.ideal,false)
  // An overpowering pear blend leaves no pear for Nina without a favourite.
  const b=service(act(newHands(2009,visit),...'000012','bottle'),['favourite','1'],'11','22')
  assert.deepEqual(b.result,{win:false,ideal:false,hits:3,archive:true})
})

test('A remembered bottle can save oak on the first table only. It never touches the Saturday snapshot',()=>{
  const snapshot={...visit}
  const s=newHands(2009,snapshot)
  assert.deepEqual(s.guests.map(g=>g.id),[5,1,2])
  refuse(s,'favourite')
  act(s,...first,'favourite')
  assert.deepEqual(snapshot,visit)
  snapshot.label='Renamed abroad'
  assert.deepEqual(s.guest,visit)
  refuse(s,'favourite')
  act(s,'undo','0','favourite')
  assert.deepEqual(s.pair,[0,4])
  assert.deepEqual(s.left,[0,2,3])
  act(s,'serve')
  refuse(s,'favourite')
  service(s,'12','22')
  assert.deepEqual(s.result,{win:true,ideal:true,hits:3,archive:true})
  assert.deepEqual(s.left,[0,1,0])
  const anonymous=act(newHands(),...first)
  refuse(anonymous,'favourite')
})

test('A decanted archive can be put back before serving and can only be offered once',()=>{
  const s=act(newHands(),...first,'wild')
  assert.equal(s.archive,false)
  refuse(s,'wild','serve')
  act(s,'1')
  refuse(s,'2','take1')
  act(s,'undo','undo')
  assert.equal(s.archive,true)
  assert.deepEqual(s.left,[1,2,3])
  act(s,'wild','0','serve')
  refuse(s,'wild','undo')
  assert.equal(s.served[0].hit,true)
  assert.equal(s.archive,false)
})

test('Matching works in both orders, with doubles and either special glass',()=>{
  const orders=[[0,1],[0,2]]
  for(const pair of [[0,1],[2,0],[3,0],[2,4],[4,3]])assert.ok(matches(orders,pair))
  for(const pair of [[],[0],[1,1],[0,0],[3,3],[4,4],[1,2],[1,2,0]])assert.ok(!matches(orders,pair))
  assert.ok(matches([[2,2]],[2,3]))
  assert.ok(!matches([[2,2]],[3,1]))
})

test('The save records the final draft after many revisions, not a growing series of returns',()=>{
  const s=act(newHands(),...'000112')
  for(let i=0;i<500;i++){
    assert.ok(actHands(s,'take0'))
    assert.ok(actHands(s,'0'))
  }
  assert.equal(s.actions.length,6)
  assert.deepEqual(readHands(saveHands(s)),s)
  service(act(s,'bottle'),'01','12','22')
  const replay=newHands(s.seed)
  replay.previous={parts:s.parts,...s.result}
  act(replay,'1')
  assert.deepEqual(replay.previous,{parts:[3,2,1],win:true,ideal:true,hits:3,archive:true})
  assert.equal(replay.actions.length,1)
})

test('Reject impossible actions and recompute outcomes, stock and previous medals on resume',()=>{
  const blank=JSON.parse(saveHands(newHands()))
  for(const patch of [
    {seed:-1},{seed:2.3},{guest:{id:6,label:'Guest'}},{guest:{id:2,label:' '}},
    {actions:['take0']},{actions:['0','undo']},{actions:['0',null]},
    {actions:['bottle']},{actions:[...first,'favourite']},{actions:[...first,'wild','wild']},
    {actions:[...first,'0','0']},{actions:[...first,'1','1','1']},
    {actions:Array(17).fill('1')}
  ])assert.equal(readHands(JSON.stringify({...blank,...patch})),null)
  for(const raw of ['{','null','',null])assert.equal(readHands(raw),null)
  const s=readHands(JSON.stringify({...blank,stock:[7,7,7],result:{win:true},
    previous:{parts:[3,2,1],win:true,hits:2,archive:true,ideal:false}}))
  assert.deepEqual(s.stock,[4,4,4])
  assert.equal(s.result,null)
  assert.deepEqual(s.previous,{parts:[3,2,1],win:false,hits:2,archive:true,ideal:true})
})

test('Generated vintages offer both wins and one-measure rescues across different casks and stock',()=>{
  const leads=new Set(),stocks=new Set(),bookings=new Set()
  let one=0,two=0
  for(const seed of [0,0xffffffff,...Array.from({length:500},(_,i)=>2009+i)]){
    const s=newHands(seed),r=routes(seed)
    leads.add(s.lead)
    stocks.add(s.stock.join(''))
    bookings.add(s.guests[2].orders[0][0])
    assert.equal(s.stock.reduce((n,v)=>n+v),12)
    assert.ok(s.stock.every(n=>n>=3&&n<=5))
    assert.equal(new Set(s.guests.map(g=>g.id)).size,3)
    for(const g of s.guests.slice(0,2)){
      assert.notDeepEqual(g.orders[0],g.orders[1])
      assert.ok(g.orders.flat().every(k=>[0,1,2].includes(k)))
    }
    assert.ok(r.wins>0&&r.wins<8&&r.rescues>0)
    if(r.winningBlends===1)one++
    if(r.winningBlends===2)two++
    const win=play(seed,'Plan all six')
    assert.ok(win.result.win)
    const changed=oneChange(seed,'archive')
    assert.deepEqual(changed.result,{win:false,ideal:true,hits:3,archive:false})
  }
  assert.equal(stocks.size,7)
  assert.equal(leads.size,3)
  assert.equal(bookings.size,3)
  assert.ok(one>0&&two>0)
})

test('Different playing styles finish the same vintage and preserve all twelve shares across reloads',()=>{
  for(const seed of [2009,2010,2013,2077])for(const style of styles){
    const end=play(seed,style)
    let s=newHands(seed)
    for(const move of end.actions){
      assert.ok(actHands(s,move))
      s=readHands(saveHands(s))
      const served=[...s.served.flatMap(x=>x.pair),...s.pair]
      assert.ok(s.left.every((n,i)=>n>=0&&n+s.parts[i]+served.filter(k=>k===i).length===s.stock[i]))
      assert.equal(Number(!s.archive),served.filter(k=>k===3).length)
    }
    assert.deepEqual(s,end)
  }
})

test('Tasting the other glass trades just one measure and restores its exact slot even after reload',()=>{
  for(let seed=2009;seed<2109;seed++){
    for(const word of ['000112','210010','121000','002110','020101']){
      const s=newHands(seed)
      refuse(s,'compare')
      act(s,...[...word].map(i=>String((Number(i)+s.lead)%3)))
      const initial=saveHands(s)
      const before=structuredClone(s)
      act(s,'compare')
      assert.equal(s.actions.filter((a,i)=>a!==before.actions[i]).length,1)
      assert.deepEqual(s.left.map((v,i)=>v+s.parts[i]),s.stock)
      const reloaded=readHands(saveHands(s))
      act(reloaded,'compare')
      assert.equal(saveHands(reloaded),initial)
      act(reloaded,'bottle')
      refuse(reloaded,'compare')
    }
  }
})
