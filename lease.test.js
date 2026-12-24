import test from 'node:test'
import assert from 'node:assert/strict'
import {
  available,contract,fresh,judges,leaseTurns,offer,options,play,readLease,
  reserved,size,tag,tasting,unit
} from './lease.js'
import {overhead} from './sim.js'

function season(s,action){
  const quote=options(s).find(x=>x.action===action)
  assert.ok(quote,'Expected '+action+' on turn '+s.turn)
  const {cash,turn,choice}=s
  assert.equal(play(s,action),true)
  assert.equal(s.cash,cash+quote.income)
  assert.equal(s.turn,turn+Number(!!choice&&turn<leaseTurns))
  return quote
}
function run(actions,seed=92){
  const s=fresh(seed)
  for(const action of actions.split(' '))season(s,action)
  return s
}
function blocked(s,...actions){
  const snapshot=structuredClone(s)
  for(const action of actions){
    assert.equal(play(s,action),false,String(action))
    assert.deepEqual(s,snapshot)
  }
}
function reload(s,draft=[]){
  const saved=JSON.stringify({seed:s.seed,actions:s.actions,draft})
  const back=readLease(saved)
  assert.deepEqual(back.s,s)
  return back
}
// Paired campaigns on the same weather and customer tastes. No injected stock.
const keep='keep brew pour:122 pour:222 pour:112 brew pour:111 pour:444 pour:444 brew pour:222 pour:222 work'
const sell='sell split pour:122 fruit:1 pour:122 pour:122 pour:111 pour:333 pour:333 brew pour:444 work work'

test('Opening decision pays once, preserves winter and changes the two-cask brew',()=>{
  const s=fresh(92),start=s.cash
  assert.deepEqual(options(s).map(x=>x.action).sort(),['keep','sell'])
  assert.equal(tasting(s,[1]),null)
  blocked(s,'work','pour:122','brew','pass',null)
  season(s,'sell')
  assert.equal(s.cash,start+offer)
  assert.equal(s.barrels[2].liters,0)
  assert.equal(reserved(s.barrels[2]),false)
  assert.equal(s.turn,0)
  assert.ok(options(s).some(x=>x.action==='split'))
  blocked(s,'sell','keep')
  const k=run('keep')
  assert.equal(k.cash,start)
  assert.equal(k.barrels[2].name,'Old Chapel')
  assert.equal(available(k,k.barrels[2]),0)
  blocked(k,'sell','keep','split','pour:123')
})

test('Free trials cost nothing. Bright + dry + dry earns Mieke’s bonus once',()=>{
  const s=run('keep'),before=structuredClone(s)
  assert.deepEqual(s.barrels.map(tag),['Bright','Dry','Reserve','Empty'])
  assert.equal(unit(s),40)
  assert.equal(size(s),3)
  const glass=tasting(s,[1,2,2])
  assert.equal(glass.match,true)
  assert.equal(glass.score,glass.quality+13)
  assert.ok(glass.score>=contract(s).target)
  assert.equal(glass.win,true)
  assert.equal(tasting(s,[1,1,2]).match,false)
  assert.equal(tasting(s,[2,1,2]).income,glass.income)
  assert.deepEqual(s,before)
  assert.equal(play(s,'pour:212'),true)
  assert.equal(s.cash,before.cash+glass.price-overhead)
  assert.deepEqual(s.barrels.map(b=>b.liters),[200,160,40,0])
  assert.equal(s.wins,1)
  assert.equal(s.turn,1)
})

test('Only valid whole pours settle. Partial drafts can never overdraw a barrel',()=>{
  const s=run('keep pour:122 pour:122')
  assert.equal(available(s,s.barrels[1]),2)
  assert.ok(tasting(s,[2,2]))
  for(const draft of [null,[],2,[0],['1'],[1.1],[5],[4],[3],[2,2,2],[1,1,1,1]]){
    assert.equal(tasting(s,draft),null)
  }
  blocked(s,'pour:','pour:22','pour:222','pour:1111','pour:111junk','pour:124','pour:000','pass')
  season(s,'pour:122')
  assert.equal(tag(s.barrels[1]),'Empty')
  blocked(s,'pour:122')
})

test('Split brew shares a vintage. The oak diverges and the new 03 has no reserve privilege',()=>{
  const s=run('sell')
  assert.equal(season(s,'split').income,-480-overhead)
  const [a,b]=s.barrels.slice(2)
  assert.equal(a.vintage,b.vintage)
  assert.notEqual(a.lot,b.lot)
  assert.equal(reserved(a),false)
  for(let age=1;age<4;age++){
    assert.equal(a.age,age)
    assert.equal(tag(a),'Young')
    assert.equal(available(s,a),0)
    blocked(s,'pour:133')
    season(s,'work')
  }
  assert.equal(a.age,4)
  assert.equal(available(s,a),6)
  assert.notDeepEqual(a.profile,b.profile)
  while(s.turn<leaseTurns)season(s,'work')
  assert.equal(tasting(s,[1,3,3,3]).kept,false)
})

test('One lesson spends one season, changes the same order and cannot stack',()=>{
  const s=run('keep'),other=run('keep work')
  const cost=season(s,'train')
  assert.equal(cost.income,-100-overhead)
  blocked(s,'train')
  assert.equal(s.trained,true)
  assert.deepEqual(contract(s),contract(other))
  const a=tasting(s,[1,2,2]),b=tasting(other,[1,2,2])
  assert.ok(a.win&&b.win)
  assert.equal(a.score-b.score,3)
  assert.equal(a.price-b.price,25)
  assert.equal(tasting(other,[2,2,2]).score,contract(other).target-1)
  assert.equal(tasting(other,[2,2,2]).win,false,'One point below the minimum earns market price')
  assert.equal(tasting(s,[2,2,2]).win,true)
})

test('Cherry purchase changes the chosen cask and makes the autumn request possible',()=>{
  const s=run('keep work work')
  const before=s.barrels[0].profile.slice(),price=s.offer.cost
  blocked(s,'fruit:3','fruit:4')
  assert.equal(season(s,'fruit:1').income,-price-overhead)
  assert.equal(s.barrels[0].fruit,'Sour cherries')
  assert.notDeepEqual(s.barrels[0].profile,before)
  assert.equal(tag(s.barrels[0]),'Fruit')
  assert.equal(tasting(s,[1,2,2]).match,true)
  assert.equal(tasting(s,[2,2,2]).match,false)
  blocked(s,'fruit:1')
})

test('Low stock opens the Mill Gold trade. A bought fill is ready for a sale',()=>{
  const s=run('keep pour:122 pour:122')
  blocked(s,'trade')
  season(s,'pour:122')
  const x=season(s,'trade')
  assert.equal(x.income,-260-overhead)
  const b=s.barrels[x.id-1]
  assert.equal(b.name,'Mill Gold')
  assert.equal(available(s,b),3)
  assert.ok(tasting(s,[1,2,2]))
  blocked(s,'trade')
  reload(s)
})

test('An empty cellar can work to the fair, then pass exactly once',()=>{
  const s=run('sell pour:122 pour:122 pour:122 pour:111')
  while(s.turn<leaseTurns)assert.equal(season(s,'work').income,170-overhead)
  assert.deepEqual(options(s).map(x=>x.action),['pass'])
  blocked(s,'work','trade','pour:3333')
  season(s,'pass')
  assert.equal(s.result.prize,0)
  assert.equal(s.result.win,false)
  blocked(s,'pass','sell')
  reload(s)
})

test('Old Chapel stays sealed through autumn. Two judges and a second barrel save the lease',()=>{
  const s=run(keep)
  assert.equal(s.turn,leaseTurns)
  const oak=s.barrels[2]
  assert.equal(oak.name,'Old Chapel')
  assert.equal(oak.age,fresh(s.seed).barrels[2].age)
  assert.equal(unit(s),10)
  assert.equal(size(s),4)
  assert.equal(available(s,oak),4)
  blocked(s,'work','brew','pour:133','pass')
  const solo=tasting(s,[3,3,3,3])
  assert.ok(solo.won>=2)
  assert.equal(solo.prize,290)
  assert.equal(solo.win,false)
  assert.ok(solo.prize+s.cash<s.goal)
  const different=reload(s,[1,3]).s
  season(different,'pour:3333')
  assert.equal(different.result.win,false)
  const x=season(s,'pour:1333')
  assert.equal(x.prize,1120+490)
  assert.equal(s.result.fair,true)
  assert.equal(s.result.win,true)
  assert.equal(s.result.cash-s.goal,10)
  assert.deepEqual(options(s),[])
  blocked(s,'work','pour:1333','pass')
  reload(s)
})

test('Selling the reserve can secure the lease through contracts and still win the fair',()=>{
  const s=run(sell)
  assert.ok(s.cash>=s.goal)
  const x=season(s,'pour:1444')
  assert.equal(x.kept,false)
  assert.equal(x.prize,1120)
  assert.equal(s.result.win,true)
  assert.equal(s.result.fair,true)
  reload(s)
})

test('Opposite choices can replay the same weather, offers and panel of judges',()=>{
  const a=run(keep),b=run(sell)
  assert.deepEqual(a.history.map(x=>x.client),b.history.map(x=>x.client))
  assert.deepEqual(judges(a),judges(b))
  assert.notDeepEqual(judges(a),judges(fresh(a.seed+1)))
  const x=run('keep'),y=run('sell')
  for(let i=0;i<leaseTurns;i++){
    season(x,'work')
    season(y,'work')
    assert.equal(x.weather,y.weather)
  }
  assert.deepEqual(a,run(keep))
})

test('Only legal moves rebuild the cellar. A bad draft drops the unfinished glass alone',()=>{
  for(const raw of [null,'{','false','{}',JSON.stringify({seed:4,actions:'sell'})])assert.equal(readLease(raw),null)
  for(const seed of [-1,'92',1.5,4294967296])assert.equal(readLease(JSON.stringify({seed,actions:[]})),null)
  for(const actions of [['bad'],['keep','sell'],['sell','split','pour:333'],['keep',...Array(14).fill('work')]]){
    assert.equal(readLease(JSON.stringify({seed:92,actions})),null)
  }
  const s=run('keep pour:122')
  assert.deepEqual(reload(s,[1,2]).draft,[1,2])
  assert.deepEqual(reload(s,[3,4]).draft,[])
  const back=readLease(JSON.stringify({seed:s.seed,actions:s.actions,cash:999999,result:{win:true}}))
  assert.deepEqual(back.s,s)
})
