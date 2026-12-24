// Exhaustive, scripted cellar experiments. Example: node night-players.mjs 120
// Each script always makes the same three decisions. This isolates the effect
// of each change on the SAME source beer. It cannot measure human interest.
import assert from 'node:assert/strict'
import * as farm from './sim.js'
import {purchase} from './cooper.js'
import {switchTo} from './house.js'
import {lastBottle} from './promise.js'
import {vessel, options, mature, notes, finish} from './night-oak.js'

const flags=process.argv.slice(2)
const seeds=Number(flags.find(s=>!s.startsWith('--'))??120)
assert.ok(Number.isSafeInteger(seeds)&&seeds>0)
const clock=flags.includes('--clock')?await import('./night-watch.js'):null
const copy=value=>JSON.parse(JSON.stringify(value))
const numberOf=(rows,key)=>new Set(rows.map(key)).size
const players=[
  'Purist', 'Young blend', 'Fruit grower', 'Fruit blender',
  'Oak lover', 'Oak blender', 'Oak & fruit', 'Try everything'
].map((name,i)=>({name,plan:[i>>2,(i>>1)&1,i&1]}))

// The two new batches share a brew. Save, age and reload the same brewery
// with a fruit harvest and occasional replacement oak from the cooper.
function* farms(seed){
  const game=farm.newGame(seed)
  switchTo(game,seed%3)
  if(seed%4===0)purchase(game,5)
  farm.brew(game,[5,6],seed%3)
  yield ['Fresh',game]
  const age=4+seed%12
  for(let i=0;i<age;i++){
    farm.advance(game)
    if(game.offer&&game.turn===2+seed%2)farm.harvest(game,1+(seed-1)%6)
  }
  yield ['Aged',farm.restore(copy(game))]
}

function run(initial,plan){
  let vat=copy(initial)
  const path=[notes(vat)],messages=[]
  for(const choice of plan){
    const pair=options(vat)
    assert.equal(pair.length,2)
    assert.notEqual(pair[0].name,pair[1].name)
    for(const item of pair)assert.ok(item.name.trim()&&item.hint.trim())
    const before=JSON.stringify(vat)
    const result=mature(vat,choice)
    assert.equal(JSON.stringify(vat),before,'A sibling path changed the source sample')
    vat=copy(result)
    assert.equal(vat.profile.length,7)
    assert.deepEqual(vat.choices,plan.slice(0,path.length))
    assert.ok(vat.profile.every(n=>Number.isFinite(n)&&n>=0&&n<=100))
    assert.equal(vat.step,path.length)
    path.push(notes(vat))
    messages.push(vat.discovery)
  }
  const out=finish(vat)
  for(const text of [...path,...messages,out.name,out.style,out.notes,out.distinction])
    assert.ok(text?.trim()&&!text.includes('undefined'),JSON.stringify(out))
  return {path,messages,profile:vat.profile,bloom:!!vat.bloom,...out}
}

// --clock replays the same recipe three times. Test local calendar boundaries
// with e.g. TZ=America/New_York node night-players.mjs 120 --clock.
// A late return should find one taste, never a missed choice or a penalty.
const visits=[
  {timing:'At dawn',delay:0,guess:'left'},
  {timing:'Next morning',delay:3*60*60*1000,guess:'right'},
  {timing:'Week away',delay:7*24*60*60*1000,guess:'skip'}
].map(v=>({...v,runs:0,claims:0,earlyBlocked:0,repeatsBlocked:0}))
const guesses=[1,2,3].map(night=>({night,left:0,right:0,skip:0,associate:0}))
const order=new Map()
let opposite=0
// Would a crude association between a treatment and a scent help? Try toast
// with toasted wood, red fruit with cherries and fresh fruit with young beer.
// No peek at outcomes or numerical beer profiles. Ties go left.
function associate(scents,night,choice){
  const cues=[/toast|vanilla|bread/,/cherr|red|almond|rose/,/berry|currant|zest|fresh|spring/]
  const first=scents.findIndex(s=>cues[night].test(s)===Boolean(choice))
  return Math.max(first,0)
}
function checkClock(b,seed,plan,target,visit){
  const {beginNight,layDown,drawDawn,status,seal,nextDawn,predict,storeBook,readBook}=clock
  const storage=new Map()
  const local={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}
  let book=readBook(local)
  function reload(watch){
    const writing=storeBook(local,book,watch)
    assert.ok(writing)
    assert.equal(storeBook(local,book,watch),null,'A stale tab overwrote a newer visit')
    book=readBook(local)
    return book.active??book.shelf[0]
  }
  const starts=[[2,7],[9,24],[1,28],[11,31]]
  const [month,day]=starts[seed%4]
  let now=+new Date(2024,month,day,[4,5,22][b.id%3],b.id===3?59:0)
  let watch=copy(beginNight(b,seed,now))
  let sequence=''
  assert.equal(status(watch,now),'choose')
  for(const [i,choice] of plan.entries()){
    assert.equal(layDown(watch,choice,now),true)
    const {scents}=watch.waiting
    assert.equal(new Set(scents).size,2)
    const byScent=associate(scents,i,choice)
    if(visit.guess!=='skip'){
      const side=visit.guess==='left'?0:1
      assert.equal(predict(watch,1-side,now),true)
      assert.equal(predict(watch,side,now),true)
      assert.equal(watch.waiting.guess,scents[side])
    }
    watch=reload(watch)
    const {due}=watch.waiting
    const calendar=new Date(now)
    calendar.setHours(5,0,0,0)
    if(+calendar<=now)calendar.setDate(calendar.getDate()+1)
    assert.equal(due,+calendar)
    assert.equal(due,nextDawn(now))
    const saved=copy(watch)
    assert.equal(status(watch,now),'resting')
    assert.equal(status(watch,due-1),'resting')
    assert.equal(drawDawn(watch,due-1),false)
    assert.equal(layDown(watch,1-choice,due-1),false)
    assert.deepEqual(watch,saved)
    visit.earlyBlocked++
    now=due+visit.delay
    assert.equal(status(watch,now),'ready')
    assert.equal(predict(watch,1,now),false)
    assert.equal(drawDawn(watch,now),true)
    visit.claims++
    watch=reload(watch)
    assert.equal(watch.reveals.length,i+1)
    assert.equal(status(watch,now),i===2?'bottle':'choose')
    assert.equal(notes(watch.vat),target.path[i+1])
    const reveal=watch.reveals[i]
    const actual=scents.indexOf(reveal.actual)
    assert.ok(actual===0||actual===1)
    assert.ok(reveal.after.includes(reveal.actual))
    assert.equal(reveal.matched,reveal.guess===reveal.actual)
    if(visit.guess==='skip')assert.equal(reveal.guess,undefined)
    guesses[i][visit.guess]+=Number(reveal.matched)
    if(visit.guess==='left'){
      guesses[i].associate+=Number(byScent===actual)
      if(i&&sequence.at(-1)!=='LR'[actual])opposite++
    }
    sequence+='LR'[actual]
    const tasted=copy(watch)
    assert.equal(drawDawn(watch,now),false)
    assert.deepEqual(watch,tasted)
    visit.repeatsBlocked++
    now+=1000
  }
  assert.deepEqual(watch.vat.profile,target.profile)
  assert.equal(seal(watch,'Glass '+seed,now),true)
  watch=reload(watch)
  assert.equal(book.shelf.length,1)
  assert.equal(book.active,null)
  assert.equal(status(watch,now),'kept')
  const kept=copy(watch)
  assert.equal(seal(watch,'Duplicate',now+1),false)
  assert.deepEqual(watch,kept)
  if(visit.guess==='left')order.set(sequence,(order.get(sequence)||0)+1)
  visit.runs++
}

const summary=players.map(({name,plan})=>({player:name,path:plan.join(''),blooms:0,labels:new Set(),flavors:new Set()}))
const forks=['Oak','Fruit','Blend'].map(choice=>({choice,pairs:0,instant:0,message:0,finish:0,label:0}))
const sources=[]
let campaigns=0,unchanged=0,still=0,reused=0,fewest=8
for(let seed=1;seed<=seeds;seed++)for(const [age,s] of farms(seed)){
  const before=JSON.stringify(s)
  for(const b of s.barrels){
    const key=age+' 0'+b.id
    let src=sources.find(r=>r.key===key)
    if(!src){
      src={key,runs:0,blooms:0,notePaths:0,flavors:0,labels:0}
      sources.push(src)
    }
    try{
      const base=vessel(b,seed)
      const batch=players.map(({plan},i)=>{
        const r=run(base,plan)
        const row=summary[i]
        row.blooms+=Number(r.bloom)
        row.labels.add(r.name)
        row.flavors.add(r.notes)
        src.blooms+=Number(r.bloom)
        src.runs++
        for(let day=1;day<r.path.length;day++)if(r.path[day-1]===r.path[day]){
          unchanged++
          if(day>1&&r.messages[day-2]===r.messages[day-1])still++
        }
        return r
      })
      // Check that a simulated repeat visit does not re-roll the vintage.
      const i=(seed+b.id)%players.length
      assert.deepEqual(run(vessel(copy(b),seed),players[i].plan),batch[i])
      if(clock)for(const visit of visits)checkClock(b,seed,players[i].plan,batch[i],visit)
      campaigns++
      const labels=numberOf(batch,r=>r.name)
      src.labels+=labels
      src.flavors+=numberOf(batch,r=>r.notes)
      src.notePaths+=numberOf(batch,r=>r.path.join('|'))
      if(labels<8)reused++
      fewest=Math.min(fewest,labels)
      // Hold the two other choices fixed and flip one decision at a time.
      // Count changes immediately, then see which ones last until bottling.
      for(const [day,stats] of forks.entries())for(let i=0;i<8;i++){
        const flip=i^(4>>day)
        if(i>flip)continue
        const a=batch[i],c=batch[flip]
        stats.pairs++
        stats.instant+=Number(a.path[day+1]!==c.path[day+1])
        stats.message+=Number(a.messages[day]!==c.messages[day])
        stats.finish+=Number(a.notes!==c.notes)
        stats.label+=Number(a.name!==c.name)
      }
    }catch(error){throw new Error(key+' seed '+seed,{cause:error})}
  }
  assert.equal(JSON.stringify(s),before,'A sample affected the main brewery')
}

// First chapter at 04, neutral oak and no additions. Keep source and strategy
// fixed to see how often changing only a vintage leads to a new discovery.
const story={bloom:0,trace:0,lasted:0}
const rounds=[new Set(),new Set(),new Set()]
for(let seed=1;seed<=seeds;seed++){
  let glass=vessel(lastBottle(seed,seed%3).s.barrels[3],seed)
  for(const night of rounds){
    glass=mature(glass,0)
    night.add(notes(glass))
    if(glass.step===2&&glass.trace)story.trace++
  }
  if(glass.bloom){
    story.bloom++
    if(glass.trace)story.lasted++
  }
}
story.unique=rounds.map(n=>n.size)
const report={seeds,campaigns,bottles:campaigns*8,unchanged,still,reused,fewest,story,
  summary:summary.map(r=>({...r,labels:r.labels.size,flavors:r.flavors.size})),sources,forks,
  ...(clock?{visits,guesses,opposite,order:Object.fromEntries(order)}:{})}
if(flags.includes('--json'))console.log(JSON.stringify(report,null,2))
else{
  console.log(report.bottles+' scripted experiments across '+campaigns+' samples. Each path is a fixed series of three binary choices.')
  console.table(report.summary)
  console.table(forks)
  console.log('First chapter 04, three hands-off nights',story)
  if(clock){
    console.table(visits)
    console.table(guesses)
    console.log('Correct scent order',report.order)
    console.log('Picking the opposite side from yesterday’s answer wins '+opposite+' of '+campaigns*2)
  }
  console.table(sources.map(s=>({...s,...Object.fromEntries(['notePaths','flavors','labels'].map(k=>[k,(s[k]/seeds).toFixed(2)]))})))
  console.log('Sources show average distinct paths, final notes and names out of eight per sample.')
  console.log({unchangedNotes:unchanged,alsoSameMessage:still,samplesReusingNames:reused,fewestDistinctNames:fewest})
}
