// node grove-players.mjs (QUICK=1 skips the second visit)
// Model the player's choices, not their enjoyment or likelihood of returning.
// The transfer sweep starts from v46's own actions. The orchard sweep walks
// legal harvests, then compares repeatable policies on the same land.
import assert from 'node:assert/strict'
import {booking} from './rosa-players.mjs'
import {lotFromLost} from './rosa.js'
import {labels} from './quiet-years.js'
import {newTwin,playTwin,readTwin,cups,vintages,numbers,sealTwin,readTwinDawn,twinKey,twinDawnKey,size,profile} from './twin.js'

import {groveKey,groveDawnKey,fromTwins,newGrove,options,playGrove,readGrove,
  sealGrove,readGroveDawn,pickGrove,groveGlasses,trips,goals,score,promised} from './grove.js'
import {dawnKey,rescueKey} from './rescue.js'
import {bookKey} from './night-watch.js'

process.env.TZ='America/New_York'
const json=JSON.stringify
const before=Date.parse('2027-03-13T22:00:00-05:00')
const dawn=Date.parse('2027-03-14T05:00:00-04:00')
const late=dawn+7*86400000
const custom=[[[0,.2],[.32,.87],[.98,.1]],[[.15,.1],[.22,.9],[.4,.25],[.45,.9]]]
const counts={transfers:0,reloads:0,tags:0,first:0,runs:0,won:0,perfect:0,brokenPromise:0}
function* twins(){
  const lots=[lotFromLost(null)]
  for(const [i,name] of labels.entries()){
    if(!name)continue
    for(let guests=0;guests<4;guests++){
      lots.push(lotFromLost(booking(22200+i*4+guests,name,guests)))
    }
  }
  assert.equal(lots.length,25)
  for(const [i,lot] of lots.entries()){
    for(const seed of vintages.keys())for(const spare of [false,true]){
      const marks=(seed+i)%2===0?custom:['stamp','stamp']
      const first=['fill',...marks,'age','taste1','taste0'].reduce(playTwin,newTwin(lot,spare,seed))
      assert.equal(first.mode,'bill')
      for(const plan of ['sell0','sell1','jan0','jan1','credit']){
        let next=playTwin(first,plan)
        for(const age of [2,3]){
          for(const j of [0,1])if(j!==next.sold)next=playTwin(next,'taste'+j)
          const bench=playTwin(next,'bench')
          assert.equal(bench.age,age)
          const [a,b]=cups(bench)
          // Each obtainable cup ratio once. Different orders were already
          // exercised in twin-players.mjs and don't change the mature blend.
          for(let x=4-b.max;x<=a.max;x++){
            const end=[...'a'.repeat(x),...'b'.repeat(4-x),'serve'].reduce(playTwin,bench)
            assert.equal(end.mode,'result')
            const original=json(end)
            const restored=readTwin(original)
            const saved=sealTwin(restored,before)
            const savedText=json(saved)
            yield restored
            counts.transfers++
            assert.equal(json(restored),original,'Changed a completed pair')
            assert.equal(json(saved),savedText,'Moved a sealed comparison')
            if(x===a.max)assert.equal(readTwinDawn(savedText).due,dawn)
          }
          next=playTwin(next,'age')
        }
      }
    }
  }
}
const trees=[0,1,2]
const sum=(xs)=>xs.reduce((s,x)=>s+x,0)
const reload=g=>{
  counts.reloads++
  const restored=readGrove(json(g))
  assert.deepEqual(restored,g)
  return restored
}
function move(g,a){
  const h=playGrove(g,a)
  if(h===g)assert.fail('Illegal action '+a+' in '+json(g))
  return h
}
function transfers(){
  const seen=new Set(),names=new Set(),casks=new Set()
  assert.equal(new Set([groveKey,groveDawnKey,twinKey,twinDawnKey,rescueKey,dawnKey,bookKey]).size,7)
  for(const twin of twins()){
    const origin=fromTwins(twin)
    const [a,b]=size(twin)
    const i=twin.sold>=0?1-twin.sold:Number(b>a)
    const id=numbers(twin)[i]
    assert.equal(origin.name,twin.lot.name)
    assert.equal(origin.number,id)
    assert.deepEqual(origin.mark,twin.marks[i])
    assert.equal(origin.note,profile(twin,i).note)
    const g=newGrove(origin,twin.seed%trips.length)
    assert.deepEqual(g.origin,origin)
    assert.equal(g.mode,'plan')
    assert.equal(g.year,2003)
    assert.equal(sealGrove(g,before),null)
    reload(g)
    names.add(origin.name)
    casks.add(origin.number)
    seen.add(json(origin))
  }
  assert.equal(counts.transfers,21600)
  assert.equal(names.size,6)
  assert.equal(casks.size,4)
  console.log('v46 transferred',counts.transfers,'completed pairs,',names.size,'labels,',casks.size,'casks and',seen.size,'distinct origins')
}
function checkDawn(g){
  const prev=json(g)
  const s=sealGrove(g,before)
  assert.equal(s.due,dawn)
  assert.equal(s.choice,null)
  assert.deepEqual(s.run,g)
  assert.deepEqual(readGroveDawn(json(s)),s)
  const {answer,tree,rival,fixed,scores,year}=groveGlasses(s)
  const old=g.winters[0].fruit,newer=g.winters[1].fruit
  const base=newer.length?newer:old.length?old:[1,1]
  assert.equal(year,newer.length?2004:old.length?2003:2004)
  assert.ok(scores.includes(sum(base)))
  assert.equal(tree,g.protected)
  assert.notEqual(rival,tree)
  assert.ok(base.includes(fixed))
  assert.equal(scores[answer],fixed+tree)
  assert.equal(scores[1-answer],fixed+rival)
  assert.notEqual(scores[0],scores[1],'Blind tasting with indistinguishable glasses')
  assert.ok(answer===0||answer===1)
  assert.equal(pickGrove(s,answer,dawn-1),s)
  for(const i of [0,1]){
    const tasted=pickGrove(s,i,dawn)
    assert.equal(tasted.choice,i)
    assert.deepEqual(pickGrove(s,i,late),tasted)
    assert.equal(pickGrove(tasted,1-i,late),tasted)
    assert.deepEqual(readGroveDawn(json(tasted)),tasted)
  }
  assert.equal(json(g),prev)
  counts.tags++
}
function* collect(g,picks=[]){
  const first=json(g)
  assert.equal(sum(g.picked),picks.length)
  if(picks.length===3){
    assert.equal(g.mode,'divide')
    yield [g,picks]
    return
  }
  assert.equal(g.mode,'pick')
  assert.ok(sum(g.stock)>=3-picks.length,'Cannot finish picking')
  const moves=options(g)
  for(const i of trees){
    const a='pick'+i
    assert.equal(moves.includes(a),g.stock[i]>0)
    if(!g.stock[i]){
      assert.equal(playGrove(g,a),g)
      continue
    }
    const h=move(g,a)
    assert.deepEqual(h.stock,g.stock.map((v,j)=>v-Number(j===i)))
    assert.deepEqual(h.picked,g.picked.map((v,j)=>v+Number(j===i)))
    assert.equal(first,json(g))
    yield* collect(h,[...picks,i])
  }
}
function* summers(g){
  const season=g.year===2003?0:1
  assert.equal(g.year,2003+season)
  const {rosa,jan}=goals(g)
  assert.ok(trees.includes(jan))
  assert.ok(Number.isInteger(rosa)&&rosa>=0&&rosa<=4)
  const plans=new Set()
  for(const [basket,picks] of collect(g)){
    const moves=options(basket)
    assert.ok(moves.includes('plain'))
    for(const i of trees)assert.equal(moves.includes('gift'+i),picks.includes(i))
    for(const a of moves){
      if(!a.startsWith('gift')&&a!=='plain')continue
      const outcome=move(basket,a)
      assert.equal(outcome.mode,season?'finish':'winter')
      const id=picks.join('')+(a==='plain'?'P':a.at(-1))
      assert.ok(!plans.has(id))
      plans.add(id)
      const w=outcome.winters[season]
      const gift=a==='plain'?null:Number(a.at(-1))
      const fruit=picks.slice()
      if(gift===null)fruit.length=0
      else fruit.splice(fruit.indexOf(gift),1)
      assert.deepEqual(w.fruit,fruit.sort())
      assert.equal(w.year,g.year)
      assert.equal(w.jan,gift===null||gift===jan)
      assert.equal(w.rosa,gift!==null&&sum(fruit)===rosa)
      assert.deepEqual(move(outcome,'undo'),basket)
      yield {g:outcome,w,id,picks,gift}
    }
  }
  assert.ok(plans.size>0,'No legal completed harvest')
}
function explore(seed,graft=-1){
  const root=newGrove(fromTwins(null),seed,graft)
  const boosted=stock=>stock.map((v,i)=>Math.min(3,v+Number(i===graft)))
  assert.deepEqual(root.stock,boosted(trips[seed].first))
  const first=[...summers(move(root,'start'))]
  const row={finished:0,won:0,short:0}
  counts.first+=first.length
  for(const x of first){
    const tree=x.picks[0]
    assert.equal(x.g.protected,tree)
    const next=move(reload(x.g),'next')
    assert.deepEqual(next.stock,boosted(x.gift===null?[2,2,2]:trips[seed].second.map((n,i)=>i===tree?3:n)))
    assert.equal(next.year,2004)
    assert.equal(next.protected,tree)
    assert.deepEqual(move(next,'undo'),x.g)
    assert.deepEqual(move(x.g,'again'),root)
    x.second=[...summers(next)]
    row.short+=Number(!x.second.some(y=>y.g.won))
    for(const y of x.second){
      const end=reload(y.g)
      const orders=winter(x)+winter(y)
      const kept=promise(x,y)
      assert.equal(promised(end),kept)
      assert.equal(score(end),orders)
      assert.equal(end.protected,tree)
      assert.equal(end.won,kept&&orders>=3)
      assert.deepEqual(move(end,'again'),root)
      assert.deepEqual(move(end,'new'),newGrove(root.origin,(seed+1)%trips.length,graft))
      checkDawn(end)
      counts.runs++
      counts.won+=Number(end.won)
      counts.brokenPromise+=Number(!kept&&orders>=3)
      counts.perfect+=Number(perfect(x,y))
      row.finished++
      row.won+=Number(end.won)
    }
  }
  return {row,first}
}
// Deterministic ties favour lower tree numbers, then fruit over plain.
// Except for tapping through, each policy bids for as many orders as it
// can in the second year while honouring its promise to Léa. The last
// three use hindsight to test which strategies are even possible.
function rank(list,value){
  let best=null,score=-Infinity
  for(const x of list){
    const n=value(x)
    if(n>score){score=n;best=x}
  }
  assert.ok(best)
  return best
}
const winter=x=>Number(x.w.rosa)+Number(x.w.jan)
const promise=(x,y)=>y.picks.includes(x.picks[0])
const perfect=(x,y)=>promise(x,y)&&winter(x)+winter(y)===4
const second=x=>rank(x.second,y=>Number(promise(x,y))*10+winter(y))
const potential=x=>Number(second(x).g.won)*10+winter(x)+winter(second(x))
function policies(first,trip){
  const pick=match=>first.filter(match)
  const aim=x=>winter(x)*10+Number(x.gift!=null)
  const jan=trip.orders[1][0]
  const choose={
    'Tap through':first[0],
    'Chapel first':rank(pick(x=>x.picks[0]===0),aim),
    'Think of this winter':rank(first,aim),
    'Set Jan up for next summer':rank(first,x=>Number(x.picks[0]===jan)*20+aim(x)),
    'Hold the scarcest':rank(first,x=>aim(x)-2*trip.second[x.picks[0]]),
    'Plain first, then optimise':rank(pick(x=>x.gift==null),potential),
    'Kriek first, then optimise':rank(pick(x=>x.gift!=null),potential),
    'Plan both summers':rank(first,potential)
  }
  return Object.entries(choose).map(([name,x])=>{
    const y=name==='Tap through'?x.second[0]:second(x)
    return {name,plain:Number(x.gift==null),promise:Number(promise(x,y)),orders:winter(x)+winter(y),
      won:Number(y.g.won),best:Number(perfect(x,y))}
  })
}
function totals(results){
  const rows={}
  for(const list of results)for(const {name,...counts} of list){
    const row=rows[name]??={runs:0}
    row.runs++
    for(const [k,v] of Object.entries(counts))row[k]=(row[k]||0)+v
  }
  return rows
}
function contrast(rows){
  const groups=new Map()
  for(const x of rows){
    const basket=x.picks.slice().sort().join('')
    const key=basket+'_'+x.gift
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(x)
  }
  for(const group of groups.values()){
    const win=group.find(x=>x.second.some(y=>y.g.won))
    const miss=group.find(x=>x.second.every(y=>!y.g.won))
    if(win&&miss)return {best:win.id+' '+second(win).id,lost:miss.id,first:winter(win)}
  }
}
function report(){
  const results=[],optionsByTrip=[],stats=[],contrasts=[],originals=[]
  let universal,peak
  for(const [seed,trip] of trips.entries()){
    const {row,first}=explore(seed)
    originals.push(harvests(first))
    const ways=first.filter(x=>x.second.some(y=>y.g.won))
    const fav=first.filter(x=>x.second.some(y=>perfect(x,y)))
    const ids=new Set(ways.map(x=>x.id))
    const favIds=new Set(fav.map(x=>x.id))
    universal=new Set([...(universal??ids)].filter(v=>ids.has(v)))
    peak=new Set([...(peak??favIds)].filter(v=>favIds.has(v)))
    const count=(set,f)=>set.filter(f).length
    const treesUsed=set=>trees.map(i=>count(set,x=>x.picks[0]===i)||'-').join('/')
    const signature=group=>[count(group,x=>x.gift==null),count(group,x=>x.gift!=null)].join('/')
    const award=first.reduce((n,x)=>n+count(x.second,y=>perfect(x,y)),0)
    optionsByTrip.push({weather:seed+1,legal:row.finished,won:row.won,best:award,badFirst:row.short,
      winsByTree:treesUsed(ways),bestByTree:treesUsed(fav),winPlainKriek:signature(ways),bestPlainKriek:signature(fav)})
    const example=contrast(first)
    if(example)contrasts.push({weather:seed+1,...example})
    results.push(policies(first,trip))
    const i=rank(first,potential),j=second(i)
    stats.push({weather:seed+1,best:i.id+' '+j.id,score:winter(i)+winter(j),
      plain:ways.some(x=>x.gift==null),kriek:ways.some(x=>x.gift!=null)})
  }
  console.log('Keys 0 Chapel, 1 Brook, 2 Hill. Three picks and a gift each summer. P serves plain.')
  console.table(optionsByTrip)
  console.table(totals(results))
  console.table(stats)
  console.log('Same basket, same gift, different first tree',contrasts)
  console.log('Universal winning openings',universal.size,'4/4 openings',peak.size)
  assert.equal(universal.size,0)
  assert.equal(contrasts.length,trips.length,'Every orchard should make a promise to a particular tree matter')
  assert.ok(stats.every(s=>s.score>=3))
  assert.ok(stats.some(s=>!s.plain),'Plain first is always enough')
  assert.ok(stats.some(s=>!s.kriek),'Kriek first is always enough')
  assert.ok(stats.filter(s=>s.score===4).length>=4)
  assert.equal(totals(results)['Plan both summers'].won,trips.length)
  for(const tree of trees)assert.ok(optionsByTrip.some(row=>row.bestByTree.split('/')[tree]!=='-'))
  assert.ok(counts.brokenPromise>0)
  console.log('First visit',counts)
  return originals
}

function edgeCases(){
  const g=newGrove()
  assert.equal(readGrove('{"v":'),null)
  for(const bad of [null,{}, {...g,graft:3}, {...g,seed:trips.length},{...g,origin:{...g.origin,number:47}},
    {...g,history:['start','pick0','pick0','pick0']},{...g,history:['start','next']},
    {...g,origin:{...g.origin,mark:[[0,0],[1.01,1]]}}]){
    assert.equal(readGrove(json(bad)),null)
  }
  const line=['start','pick0','pick1','pick2','gift1','next','pick0','pick0','pick1','gift1']
  const win=line.reduce(move,g)
  assert.ok(win.won)
  assert.equal(score(win),4)
  const three=[...line.slice(0,6),'pick0','pick1','pick2','gift1'].reduce(move,g)
  assert.ok(three.won)
  assert.equal(score(three),3)
  assert.deepEqual(readGrove(json({...g,won:true,year:2004,protected:2,mode:'finish'})),g)
  assert.deepEqual(readGrove(json({...win,won:false})),win)
  for(const [from,until] of [
    ['2027-03-13T05:00:00-05:00','2027-03-14T05:00:00-04:00'],
    ['2027-11-06T05:00:00-04:00','2027-11-07T05:00:00-05:00'],
    ['2027-12-07T04:59:59-05:00','2027-12-07T05:00:00-05:00']
  ]){
    const s=sealGrove(win,Date.parse(from))
    assert.equal(s.due,Date.parse(until))
    assert.deepEqual(readGroveDawn(json(s)),s)
    for(const bad of [{...s,run:g},{...s,choice:2},{...s,due:s.sealed},{...s,due:s.sealed+28*3600000}]){
      assert.equal(readGroveDawn(json(bad)),null)
    }
  }
}

function harvests(first){
  const lines=new Map()
  for(const x of first)for(const y of x.second){
    lines.set(x.id+' '+y.id,y.g.won?winter(x)+winter(y):0)
  }
  return lines
}
// Verify old plans play through unchanged and find genuinely new outcomes
// made possible by a named graft, including a second visit after missing days.
function grafts(originals){
  const summaries=[],paired=[],newWins=[]
  let earned=0
  for(const graft of trees){
    const row={graft,routes:0,won:0,perfect:0,weatherWon:0,weatherPerfect:0,newPerfect:0}
    for(const seed of trips.keys()){
      const {first}=explore(seed,graft)
      const prev=originals[seed]
      const lines=harvests(first)
      const oldBest=Math.max(...prev.values())
      const best=Math.max(...lines.values())
      assert.ok(best>=3&&best>=oldBest)
      for(const [line,s] of prev)assert.equal(lines.get(line),s,'Graft changed an existing recipe')
      row.routes+=lines.size
      row.won+=[...lines.values()].filter(n=>n>0).length
      row.perfect+=[...lines.values()].filter(n=>n===4).length
      row.weatherWon+=Number(best>=3)
      row.weatherPerfect+=Number(best===4)
      row.newPerfect+=Number(best>oldBest)
      const sameTree=[...prev.entries()].filter(([line])=>Number(line[0])===graft)
      if(sameTree.length)earned++
      if(best>oldBest){
        const from=sameTree.find(([,n])=>n===3)?.[0]
        const to=[...lines].find(([line,n])=>n===4&&line.slice(-4)===from?.slice(-4))?.[0]
        if(to)newWins.push({weather:seed+1,graft,from,to})
      }
      if(Math.max(...sameTree.map(([,n])=>n))===3){
        const from=sameTree.find(([,n])=>n===3)[0]
        const to=[...lines.keys()].find(line=>lines.get(line)===4&&Number(line[0])===graft&&
          [...line].filter((digit,i)=>digit!==from[i]).length===1)
        if(to)paired.push({weather:seed+1,graft,from,to})
      }
    }
    summaries.push(row)
  }
  console.table(summaries)
  console.log('Best 3/4 becomes 4/4 with the same tree and just one different decision',paired)
  console.log('A previously impossible 4/4 with an unchanged second summer',newWins)
  assert.ok(paired.length>0)
  assert.ok(newWins.length>0)
  assert.equal(earned,trips.length*trees.length)
  assert.equal(counts.tags,counts.runs)
  console.log('All harvests',counts)
}
edgeCases()
transfers()
const originals=report()
if(!process.env.QUICK)grafts(originals)
