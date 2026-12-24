// node sunday-players.mjs [vintages=200] [first seed=1900]
// Replay identical seasons with each Sunday pairing and without the visit.
// "Cherry" follows the café's first orders. "Sell early" prioritizes
// immediate income and brews in winter. Both take the best fair payout.
import assert from 'node:assert/strict'
import {fresh,leaseTurns,options,play,readLease} from './lease.js'

const [count=200,first=1900] = process.argv.slice(2).map(Number)
assert.ok(Number.isInteger(count)&&count>0&&count<=5000)
assert.ok(Number.isInteger(first)&&first>=0&&first+count<=0x100000000)
const pairings = ['skip','share:10','share:11','share:20','share:21']
const best = xs => xs.reduce((a,b)=>!a||a.income<b.income?b:a, null)

function run(seed, opener, plan, pairing) {
  const s = fresh(seed)
  const act = a => assert.ok(play(s,a), [seed, opener, plan, pairing, s.turn, a].join(' '))
  act(opener)
  act('pour:122')
  if(pairing!=='skip')act(pairing)
  if(plan==='Cherry'){
    for(const a of ['pour:122','fruit:1','pour:112','brew','train','work','work','work']) act(a)
    // Emptying a cask on Sunday can move the winter fill to different oak.
    const batch=s.barrels.find(b=>b.age===5&&b.fills>0)
    for(let sale=0;sale<2;sale++)act('pour:'+String(batch.id).repeat(3))
    act('work')
  }else{
    while(s.turn<leaseTurns){
      const xs = options(s)
      const brew = s.turn%4===0&&(xs.find(o=>o.action==='split')||xs.find(o=>o.action==='brew'))
      act((brew||best(xs)).action)
    }
  }
  assert.equal(s.turn,leaseTurns)
  const fair=options(s)
  const own=best(fair.filter(x=>!x.recipe.includes(5)))
  const needsLot=s.cash+(own?.income||0)<s.goal
  act(best(fair).action)
  const restored=readLease(JSON.stringify({seed,actions:s.actions}))
  assert.deepEqual(restored.s.result,s.result)
  assert.deepEqual(restored.s.sunday,s.sunday)
  return {
    cash:s.cash, win:s.result.win, three:s.sunday?.friends.length===3,
    needed:s.result.win&&needsLot, used:s.result.recipe.includes(5)
  }
}

const table=[]
for(const opener of ['keep','sell'])for(const plan of ['Cherry','Sell early']){
  const rows=pairings.map(pairing=>({opener,plan,pairing,three:0,used:0,needed:0,wins:0,
    saved:0,lost:0,more:0,less:0,best:0}))
  for(let seed=first;seed<first+count;seed++){
    const runs=pairings.map(pairing=>run(seed,opener,plan,pairing))
    const base=runs[0]
    runs.forEach((x,i)=>{
      const row=rows[i]
      row.three+=Number(x.three)
      row.used+=Number(x.used)
      row.needed+=Number(x.needed)
      row.wins+=Number(x.win)
      row.saved+=Number(x.win&&!base.win)
      row.lost+=Number(!x.win&&base.win)
      row.more+=Number(x.cash>base.cash)
      row.less+=Number(x.cash<base.cash)
      row.best+=Number(runs.every(y=>y===x||y.cash<x.cash))
    })
  }
  table.push(...rows)
}
console.log(count*table.length+' scripted campaigns and ending reloads. Seeds '+first+'–'+(first+count-1)+'.')
console.log('Three = all three become regulars. Needed = farm saved only with the guest cask in the fair blend.')
console.log('Saved/lost and more/less cash relative to skipping Sunday. Best counts strictly highest cash.')
console.table(table)
