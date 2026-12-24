#!/usr/bin/env node
// Run with TZ=America/New_York node pair-players.mjs 30. These are scripted
// decisions, not retention estimates. Compare the same vintage in both glasses.
import assert from 'node:assert/strict'
import {newGame,brew,advance,harvest} from './sim.js'
import {mature,notes,finish} from './night-oak.js'
import {beginNight,layDown,predict,drawDawn,seal,status,nextDawn,readBook,storeBook,familyReply} from './night-watch.js'
import {pairOptions,startPair,pairDifference} from './night-pair.js'
import {demoBottle} from './pair-table.js'

const seeds=Number(process.argv[2]??20)
assert.ok(Number.isSafeInteger(seeds)&&seeds>0)
const copy=x=>JSON.parse(JSON.stringify(x))
const at=+new Date(2026,0,15,18)
const day=86400000
const starts=[
  new Date(2026,2,7,23), new Date(2026,9,31,22), new Date(2026,11,31,5),
  new Date(2026,10,1,4,59,59,997), new Date(2026,2,28,23), new Date(2026,9,24,22)
].map(Number)
const kinds=['Oak','Fruit','Blend','Old shelf']
const comparison=kinds.map(change=>({change,runs:0,leftCorrect:0,oldScentShown:0,oldScentCorrect:0,sameNotes:0,sameStory:0,sameDistinction:0,closeMatch:0}))
const regulars=['First option','New scent','No guess, late return'].map(strategy=>({strategy,trials:0,matched:0,earlyBlocked:0,duplicateBlocked:0}))
const cellar=()=>{
  const data=new Map()
  return {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
}
function makeBottle(b,seed,recipe,gift=true){
  const w=beginNight(b,seed,at)
  let time=at
  for(const [i,c] of recipe.entries()){
    if(i===1&&gift)w.vat.pearGift=true
    assert.ok(layDown(w,c,time))
    time=w.waiting.due
    assert.ok(drawDawn(w,time))
  }
  assert.ok(seal(w,'Émile’s vintage <'+seed+'>',time))
  return copy(w)
}
function play(original,option,index,gift=true){
  const recorded=JSON.stringify(original)
  const now=starts[Math.floor(index/regulars.length)%starts.length]
  const old=!original.origin
  const row=comparison[old?3:option.stage]
  const player=regulars[index%regulars.length]
  const db=cellar()
  assert.ok(storeBook(db,readBook(db),original))
  const book=readBook(db)
  const w=startPair(original,option,now,gift)
  assert.ok(w?.waiting,'Missing comparison for '+JSON.stringify(option))
  const {scents,due}=w.waiting
  assert.equal(new Set(scents).size,2)
  assert.equal(pairDifference(w),'','A tasting note gave the answer away before dawn')
  assert.equal(due,nextDawn(now))
  assert.equal(new Date(due).getHours(),5)
  assert.equal(new Date(due).getMinutes(),0)
  assert.ok(due>now&&due-now<=day+3600000)
  assert.equal(status(w,now),'resting')
  const oldScent=notes(original.vat).split(' and ').at(-1)
  // Does the player win simply by avoiding a scent already on the label?
  const different=scents[0]===oldScent?1:0
  const guess=[0,different,null][index%3]
  if(guess!==null)assert.ok(predict(w,guess,now))
  assert.ok(storeBook(db,book,w))
  assert.equal(storeBook(db,book,w),null,'Stale tab overwrote an active comparison')
  const active=readBook(db).active
  const undisturbed=copy(active)
  assert.equal(status(active,due-1),'resting')
  assert.equal(drawDawn(active,due-1),false)
  assert.deepEqual(active,undisturbed)
  player.earlyBlocked++
  const time=due+[0,3*3600000,7*day][index%3]
  assert.equal(status(active,time),'ready')
  assert.equal(predict(active,0,time),false)
  assert.ok(drawDawn(active,time))
  assert.equal(status(active,time),'bottle')
  const r=active.reveals.at(-1)
  assert.equal(active.reveals.length,1,'A night added a tasting the player never took')
  assert.equal(r.after,notes(active.vat))
  assert.ok(scents.includes(r.actual),JSON.stringify({scents,r}))
  assert.equal(r.matched,guess!==null&&scents[guess]===r.actual)
  assert.equal(active.pair.label,original.label)
  assert.equal(active.pair.notes,notes(original.vat))
  assert.deepEqual(active.pair.mark,original.mark)
  assert.deepEqual(active.pair.profile,original.profile)
  assert.equal(!!active.pair.legacy,old)
  assert.equal(active.vat.age,original.vat.age+Number(old))
  // A late opener should get exactly the same glass as someone waiting at 5.
  const punctual=copy(undisturbed)
  assert.ok(drawDawn(punctual,due))
  assert.deepEqual(punctual.vat,active.vat)
  if(!old){
    const recipe=original.vat.choices.slice()
    assert.notEqual(recipe[option.stage],option.choice)
    recipe[option.stage]=option.choice
    const expected=recipe.reduce((v,i)=>mature(v,i),{...original.origin,pearGift:gift||original.vat.pearGift})
    assert.deepEqual(active.vat.choices,recipe)
    assert.deepEqual(active.vat.profile,expected.profile)
    assert.equal(active.vat.seed,original.vat.seed)
    assert.equal(notes(active.vat),notes(expected))
  }
  const description=pairDifference(active)
  assert.ok(typeof description==='string'&&description.trim()&&!/NaN|undefined|null/.test(description))
  assert.notEqual(description,original.vat.discovery)
  if(r.after===notes(original.vat))assert.match(description,/Same aroma|close match/i)
  row.runs++
  row.leftCorrect+=Number(scents[0]===r.actual)
  row.oldScentShown+=Number(scents.includes(oldScent))
  row.oldScentCorrect+=Number(r.actual===oldScent)
  row.sameNotes+=Number(r.after===notes(original.vat))
  row.sameStory+=Number(original.vat.discovery===active.vat.discovery)
  row.sameDistinction+=Number(finish(active.vat).distinction===original.distinction)
  row.closeMatch+=Number(description.startsWith('A close match'))
  player.trials++
  player.matched+=Number(r.matched)
  const once=copy(active)
  assert.equal(drawDawn(active,time+day),false)
  assert.deepEqual(copy(active),once)
  player.duplicateBlocked++
  assert.ok(storeBook(db,readBook(db),active))
  const tasted=readBook(db).active
  assert.ok(tasted.reading)
  tasted.favorite=index%2?'old':'new'
  assert.ok(seal(tasted,finish(tasted.vat).name,time))
  assert.ok(storeBook(db,readBook(db),tasted))
  const archive=readBook(db)
  assert.equal(archive.active,null)
  assert.equal(archive.shelf.length,2)
  assert.deepEqual(archive.shelf[1],original)
  assert.equal(archive.shelf[0].favorite,tasted.favorite)
  assert.equal(pairDifference(archive.shelf[0]),description)
  assert.equal(JSON.stringify(original),recorded)
  return archive.shelf[0]
}

// A first-time brewer has neither a saved bottle nor a gift of pears.
// Try the practice glass before waiting and keep the real shelf empty.
const practice=demoBottle()
const demoChoices=pairOptions(practice)
assert.equal(demoChoices.length,3)
assert.equal(new Set(demoChoices.map(o=>o.stage)).size,3)
const demoNotes=new Set()
for(const o of demoChoices){
  const watch=startPair(practice,o,at)
  assert.ok(drawDawn(watch,watch.waiting.due))
  assert.ok(pairDifference(watch))
  assert.notEqual(notes(watch.vat),notes(practice.vat))
  demoNotes.add(notes(watch.vat))
}
assert.equal(demoNotes.size,demoChoices.length)
assert.deepEqual(practice,demoBottle())
const novice=makeBottle(newGame(42).barrels[3],42,[0,1,0],false)
const earlier=copy(novice)
delete earlier.origin
for(const bottle of [novice,earlier]){
  const due=nextDawn(bottle.sealed)
  const menu=time=>pairOptions(bottle,!!familyReply(bottle,time)?.memory)
  const options=menu(due-1)
  const pear=menu(due).find(x=>x.stage===1&&x.choice===2)
  assert.ok(pear)
  assert.equal(options.length,menu(due).length-1)
  assert.equal(startPair(bottle,pear,due-1),null)
  assert.equal(startPair(bottle,{stage:17,choice:0},due-1),null)
  assert.equal(startPair(bottle,pear,NaN,true),null)
  assert.ok(startPair(bottle,pear,due,true))
  for(const option of options){
    // A player planning just before dawn should keep their selection even
    // if pears appear in the menu between selection and confirmation.
    const crossing=startPair(bottle,option,due,true)
    assert.equal(crossing.pair.name,option.name)
    assert.equal(crossing.pair.stage,option.stage)
    const w=startPair(bottle,option,due-1)
    assert.ok(drawDawn(w,w.waiting.due))
    assert.notEqual(w.vat.choices[1],2)
  }
}

let samples=0,bottles=0,serial=0
for(let seed=1;seed<=seeds;seed++){
  const s=newGame(seed)
  brew(s,[5,6],seed%3)
  if(seed%2){
    for(let i=0;i<5;i++){
      advance(s)
      if(s.offer&&!s.barrels[seed%6].fruit)harvest(s,seed%6+1)
    }
  }
  for(const b of s.barrels){
    b.chalk=[[10,20,53,40,91,100]]
    samples++
    const before=JSON.stringify(b)
    const tastes=new Set()
    for(let i=0;i<12;i++){
      const recipe=[i%2,Math.floor(i/2)%3,Math.floor(i/6)]
      const first=makeBottle(b,seed,recipe)
      tastes.add(notes(first.vat))
      bottles++
      const menu=pairOptions(first,true)
      assert.equal(menu.length,4)
      const seen=new Set()
      for(const option of menu){
        const saved=play(first,option,serial++)
        assert.notEqual(notes(saved.vat),notes(first.vat))
        seen.add(notes(saved.vat))
      }
      assert.equal(seen.size,4)
      // Earlier releases had the finished beer and its notes but no source.
      const old=copy(first)
      delete old.origin
      const legacy=pairOptions(old,true)
      assert.ok(legacy.length>0)
      for(const option of legacy)play(old,option,serial++)
    }
    assert.equal(tastes.size,12,'Two different recipes gave the same notes')
    assert.equal(JSON.stringify(b),before,'The source barrel changed')
  }
}
assert.ok(comparison[3].oldScentCorrect<comparison[3].oldScentShown,
  'Always picking a familiar scent gives the answer away')

// Repeat a favourite bottle until the shelf is full. Verify records remain
// compact and the 49th entry can still be compared after the oldest departs.
const db=cellar()
let w=makeBottle(newGame(7).barrels[3],7,[0,0,0])
assert.ok(storeBook(db,readBook(db),w))
let time=at+day*7
for(let i=0;i<53;i++){
  const prior=w
  const menu=pairOptions(w,true)
  w=startPair(w,menu[i%menu.length],time,true)
  time=w.waiting.due
  assert.ok(drawDawn(w,time))
  assert.ok(seal(w,'Trial '+i,time))
  assert.ok(storeBook(db,readBook(db),w))
  const book=readBook(db)
  assert.equal(book.shelf.length,Math.min(i+2,48))
  assert.equal(book.count,i+2)
  w=book.shelf[0]
  assert.equal(w.pair.label,prior.label)
  assert.equal(w.pair.notes,notes(prior.vat))
  assert.ok(!w.pair.pair,'Comparison history nested recursively')
}
console.table(comparison)
console.table(regulars)
console.log({seeds,samples,bottles,comparisons:serial,practicePours:demoNotes.size,shelf:readBook(db).shelf.length,repeatedComparisons:53})
