// Scripted family tastings. Run TZ=America/New_York node mentor-players.mjs 30.
import assert from 'node:assert/strict'
import {newGame,brew,advance,harvest} from './sim.js'
import {beginNight,layDown,drawDawn,seal,nextDawn,familyReply} from './night-watch.js'
import {pairOptions,startPair} from './night-pair.js'
import {demoBottle} from './pair-table.js'
import {invite,backGlass,question,verdict,rememberLesson} from './mentor.js'

const seeds=Number(process.argv.slice(2).find(x=>!x.startsWith('-'))??10)
assert.ok(Number.isSafeInteger(seeds)&&seeds>0)
const at=+new Date(2026,0,2,19)
const day=86400000
const baselineOnly=process.argv.includes('--baseline')
const copy=x=>JSON.parse(JSON.stringify(x))
function bottle(barrel,seed,index){
  const w=beginNight(barrel,seed,at)
  w.vat.pearGift=true
  let t=at
  for(const c of [index%2,Math.floor(index/2)%3,Math.floor(index/6)]){
    assert.ok(layDown(w,c,t))
    t=w.waiting.due
    assert.ok(drawDawn(w,t))
  }
  assert.ok(seal(w,'Lucie #'+seed,t))
  return w
}

// Compare with a naive design that asks about a fixed sensory trait every night.
const traits=['tart','earth','fruit','oak','sweet','dry','depth']
const baseline={}
function fixedQuestion(w){
  const key=w.pair.legacy?'v19-20':['wood','fruit','blend'][w.pair.stage]
  const row=baseline[key]??={condition:key,n:0,tiedDry:0,tiedSweet:0,fruitInNew:0,under3:0,none:0}
  const d=w.waiting.trial.profile.map((v,i)=>v-w.pair.profile[i])
  row.n++
  row.tiedDry+=d[5]===0
  row.tiedSweet+=d[4]===0
  row.fruitInNew+=d[2]>0
  const usable=d.filter(x=>Math.abs(x)>=3).length
  row.under3+=usable<3
  row.none+=usable===0
}

const names=['Henri','Émile','Marie']
const rows=names.flatMap(name=>['current','legacy'].map(shelf=>({
  name,shelf,asked:0,close:0,passed:0,alwaysOld:0,alwaysFollow:0,byPattern:0,patternSeen:0,missedWeek:0
})))
const patterns=new Map()
let skipped=0,unchanged=0,switched=0
const other=side=>side==='old'?'new':'old'
// Stable guesses for an entire vintage. Learn from prior vintages only,
// never from the answer on another version of this particular beer.
function testGuest(original,w,person,turn,current){
  const row=rows[2*person+Number(w.pair.legacy)]
  const accepted=invite(w,original,person,{})
  if(!accepted){
    skipped++
    assert.deepEqual(w.waiting.trial.profile,w.pair.profile,'Skipped a non-tied tasting')
    return
  }
  const lesson=w.lesson
  assert.equal(lesson.person,person)
  const {trait,guest}=lesson
  assert.ok(Number.isInteger(trait)&&traits[trait])
  assert.ok(guest==='old'||guest==='new')
  assert.equal(lesson.count,0)
  assert.ok(!lesson.player)
  const key=[w.pair.previous,w.pair.name,trait].join('|')
  const past=patterns.get(key)||0
  const byPattern=past>0?'new':past<0?'old':guest
  const play=['old',guest,byPattern,other(guest)][(turn+person)%4]
  const {at,due}=w.waiting
  assert.equal(due,nextDawn(at))
  assert.equal(verdict(w),null,'Verdict visible before dawn')
  assert.ok(backGlass(w,play,at))
  assert.equal(w.lesson.player,play)
  assert.equal(w.lesson.guest,guest)
  assert.equal(verdict(w),null)
  assert.equal(drawDawn(w,due-1),false)
  assert.equal(backGlass(w,other(play),due),false)
  assert.equal(w.lesson.player,play)
  const late=(turn+person)%3===0
  // Test JSON round-trips of pending trials and a delay after local dawn.
  const tasting=late?copy(w):w
  assert.ok(drawDawn(tasting,due+(late?7*day:0)))
  const delta=tasting.vat.profile[trait]-tasting.pair.profile[trait]
  assert.notEqual(delta,0,'Family asked for the winner of a tie')
  const answer=delta>0?'new':'old'
  const feedback=verdict(tasting)
  assert.equal(feedback.answer,answer)
  assert.equal(feedback.guestWon,guest===answer)
  assert.equal(feedback.playerWon,play===answer)
  assert.equal(drawDawn(tasting,due+8*day),false)
  assert.equal(backGlass(tasting,other(play),due+8*day),false)
  assert.equal(tasting.lesson.player,play)
  row.asked++
  row.close+=Math.abs(delta)<3
  row.passed+=play===answer
  row.alwaysOld+=answer==='old'
  row.alwaysFollow+=guest===answer
  row.patternSeen+=past!==0
  row.byPattern+=byPattern===answer
  row.missedWeek+=late
  current.set(key,(current.get(key)||0)+(answer==='new'?1:-1))
}

let trials=0
for(let seed=1;seed<=seeds;seed++){
  const current=new Map()
  const s=newGame(seed)
  brew(s,[5,6],seed%3)
  if(seed%2){
    for(let i=0;i<5;i++){
      advance(s)
      if(s.offer&&!s.barrels[seed%6].fruit)harvest(s,seed%6+1)
    }
  }
  for(const barrel of s.barrels){
    for(let i=0;i<12;i++){
      const first=bottle(barrel,seed,i)
      const old=copy(first)
      delete old.origin
      old.reveals=[]
      for(const source of [first,old]){
        for(const option of pairOptions(source,true)){
          const w=startPair(source,option,at+day*5,true)
          fixedQuestion(w)
          if(!baselineOnly){
            const questions=new Set()
            for(let person=0;person<3;person++){
              const trial={...w,waiting:{...w.waiting},reveals:[]}
              testGuest(source,trial,person,trials,current)
              if(trial.lesson)questions.add(trial.lesson.trait)
            }
            const contrasts=w.waiting.trial.profile.filter((n,i)=>Math.abs(n-w.pair.profile[i])>=3)
            assert.ok(questions.size>=Math.min(3,contrasts.length),'Relatives repeated a question although another contrast was available')
            switched+=questions.size===3
            unchanged+=questions.size===1
          }
          trials++
        }
      }
    }
  }
  for(const [key,n] of current)patterns.set(key,(patterns.get(key)||0)+n)
}
console.log('Fixed-trait baseline, '+trials+' changes. Under 3 and none count discernible traits at a 3-point threshold.')
console.table(Object.values(baseline))
if(!baselineOnly){
  console.table(rows)
  const total=field=>rows.reduce((a,r)=>a+r[field],0)
  console.log({trials,asked:total('asked'),skipped,switched,unchanged,close:total('close'),
    old:total('alwaysOld'),follow:total('alwaysFollow'),byPattern:total('byPattern'),
    priorPattern:total('patternSeen'),missedWeek:total('missedWeek')})
  assert.equal(total('asked')+skipped,trials*3)
  assert.ok(rows.every(row=>row.alwaysFollow>0&&row.alwaysFollow<row.asked),'A guest was infallible or never right')
  assert.ok(rows.every(row=>row.alwaysOld>0&&row.alwaysOld<row.asked),'A single screen position always won')
  practice()
  for(const demo of [true,false])chain(demo)
}

// Check the route a novice sees. No relative should always be right (or
// always wrong) across the three practice choices. An abstention is a taste,
// never a lost bet. Correcting a guest has an effect on the next round.
function practice(){
  const reference=demoBottle()
  const menu=pairOptions(reference)
  const records=[]
  for(let person=0;person<3;person++){
    const results=[]
    for(const option of menu){
      const w=startPair(reference,option,at)
      assert.ok(invite(w,reference,person))
      const unplayed=copy(w)
      assert.ok(drawDawn(unplayed,unplayed.waiting.due))
      assert.equal(verdict(unplayed),null,'Abstaining lost the player a wager')
      assert.ok(seal(unplayed,'Take it slow',at+day))
      assert.deepEqual(rememberLesson({},unplayed),{})
      assert.ok(familyReply(unplayed,nextDawn(unplayed.sealed)).memory)
      assert.ok(backGlass(w,other(w.lesson.guest),at))
      assert.ok(drawDawn(w,w.waiting.due))
      const result=verdict(w)
      results.push(result.guestWon)
      if(person===2&&option.stage===1){
        assert.equal(result.answer,'old')
        assert.equal(result.guestWon,false,'First practice wager lost its opportunity to teach Marie')
      }
      w.favorite='new'
      assert.ok(seal(w,'Practice pour',at+day))
      const memory=rememberLesson({},w)
      const replay=startPair(reference,option,at+day)
      assert.ok(invite(replay,reference,person,copy(memory)))
      assert.equal(replay.lesson.memory.taught,result.playerWon)
      assert.equal(replay.lesson.guest,result.answer)
      assert.ok(question(replay).voice.includes(w.label))
      assert.ok(backGlass(replay,replay.lesson.guest,at+day))
      assert.ok(drawDawn(replay,replay.waiting.due))
      assert.ok(verdict(replay).playerWon&&verdict(replay).guestWon)
    }
    assert.equal(new Set(results).size,2,'One practice guest always right or always wrong')
    records.push(results.map(x=>x?'win':'loss').join(' '))
  }
  console.log('Practice oak / plain / blend, guest results:',records)
}

// Same group over multiple nights. First try with the family, then take
// the opposite side. A week of absence and reloads cannot change the result.
function chain(demo){
  let previous=demoBottle(),family={}
  if(!demo){delete previous.origin;previous.reveals=[]}
  let time=+new Date(2026,2,7,21)
  const counts=[0,0,0]
  const order=[2,2,0,1,0,2,1,0,1]
  const labels=[]
  for(const [turn,person] of order.entries()){
    const menu=pairOptions(previous,true)
    const w=startPair(previous,menu[turn%menu.length],time,true)
    const original=JSON.stringify(previous)
    const old=JSON.stringify(family)
    assert.ok(invite(w,previous,person,family))
    assert.equal(w.lesson.count,counts[person])
    assert.equal(JSON.stringify(previous),original)
    assert.equal(JSON.stringify(family),old)
    const guess=turn%2?other(w.lesson.guest):w.lesson.guest
    assert.ok(backGlass(w,guess,time))
    const atDawn=copy(w)
    assert.ok(drawDawn(atDawn,w.waiting.due))
    time=w.waiting.due+7*day
    const late=copy(w)
    assert.ok(drawDawn(late,time))
    assert.deepEqual(verdict(late),verdict(atDawn))
    assert.deepEqual(late.vat,atDawn.vat)
    // Serving preference can differ from the prediction and from the outcome.
    late.favorite=['new','old','old','new'][turn%4]
    assert.ok(seal(late,'Family trial '+turn,time))
    const next=rememberLesson(family,late)
    assert.equal(JSON.stringify(family),old)
    assert.equal(next[person].count,++counts[person])
    const favorite=late.favorite==='new'?late.label:previous.label
    assert.equal(next[person].label,favorite)
    labels[person]=favorite
    for(const i of [0,1,2])if(i!==person)assert.deepEqual(next[i],family[i])
    family=copy(next)
    previous=copy(late)
    time+=60000
  }
  console.log({source:demo?'practice':'old shelf',sharedCounts:counts,favourites:labels})
}
