import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,advance,harvest,preview,release} from './sim.js'
import {promise} from './bequests.js'
import {demoBottle} from './pair-table.js'
import {drawDawn,seal} from './night-watch.js'
import {pairOptions,startPair} from './night-pair.js'
import {available,remembered,blendTrial,compareMix,suggest,suggestPour} from './bottle-trial.js'
import {fairCellar} from './trial-recipe.js'

const copy=v=>JSON.parse(JSON.stringify(v))
const original=demoBottle()
const target=remembered(original)
function vintage(){
  const s=newGame(1900)
  advance(s);advance(s)
  harvest(s,4)
  advance(s);advance(s)
  return s
}

test('A vote can point back to a glass that no longer occupies a shelf slot',()=>{
  const b=demoBottle()
  b.mark=[[1,2,3,4]]
  const w=startPair(b,pairOptions(b)[1],+new Date(2026,10,25,18))
  assert.equal(remembered(w),null)
  const due=w.waiting.due
  assert.ok(drawDawn(w,due))
  assert.equal(remembered(w),null)
  assert.ok(seal(w,'An unfruited glass',due))
  const bare=remembered(w)
  assert.equal(bare.label,w.label)
  assert.equal(bare.notes,w.reveals[0].after)
  assert.equal(bare.voted,false)
  w.favorite='new'
  assert.deepEqual(remembered(w),{...bare,voted:true})
  w.favorite='old'
  const ref=remembered(copy(w))
  assert.deepEqual(ref,{...remembered(b),old:true,voted:true})
  assert.notDeepEqual(ref.profile,bare.profile)
  assert.notEqual(ref.fruit,bare.fruit)
  assert.equal(remembered({...w,pair:null}),null)
  const snapshot=remembered(w)
  snapshot.profile[0]=0
  snapshot.mark[0][0]=20
  assert.deepEqual(remembered(w),ref)
})

test('Partial early diaries use the final beer, never the unfinished second sip',()=>{
  const b=demoBottle()
  delete b.origin
  delete b.profile
  b.reveals.pop()
  assert.deepEqual(remembered(b),target)
  assert.notEqual(b.reveals.at(-1).after,target.notes)
  b.vat.profile.length=2
  assert.equal(remembered(b),null)
  assert.equal(remembered(null),null)
})

test('No free beer, double spending, reserved casks or partial measures',()=>{
  const s=newGame(1900)
  s.barrels[1].liters=10
  promise(s,1,1,1)
  s.barrels[2].liters=0
  s.barrels[3].liters=0
  const before=copy(s)
  assert.deepEqual(available(s).map(b=>b.id),[2])
  for(const ids of [[],[1],[2,2],[3],[4],[6],[7],['2'],[2.5],null,Array(7).fill(2)]){
    assert.equal(blendTrial(s,target,ids),null)
    assert.equal(suggest(s,target,ids),Array.isArray(ids)&&!ids.length?2:null)
  }
  for(const mix of [{},{1:0},{1:10},{2:12},{2:-10},{2:'10'},{2:20},{'02':10},{3:10},[2,2],null]){
    assert.equal(compareMix(s,target,mix),null)
  }
  assert.equal(blendTrial(s,target,[2]).total,10)
  assert.equal(suggest(s,target,[2]),null)
  assert.deepEqual(copy(s),before)
  s.barrels[1].liters=0
  assert.deepEqual(available(s),[])
  assert.equal(suggest(s,target,[]),null)
})

test('The free trial, adjusted batch and sale use the same cellar and flavour math',()=>{
  const s=vintage(),initial=copy(s),w=copy(target)
  const ids=[1,2,2,4,4,4]
  const r=blendTrial(s,w,ids)
  assert.deepEqual(r.amounts,{1:10,2:20,4:30})
  assert.deepEqual(r.preview,preview(s,r.amounts))
  assert.ok(r.fit>=90)
  assert.equal(r.missingFruit,'')
  assert.deepEqual(r,blendTrial(s,w,ids.slice().reverse()))
  const scaled=compareMix(s,w,{1:20,2:40,3:0,4:60,5:0,6:0})
  assert.equal(scaled.total,120)
  assert.equal(scaled.fit,r.fit)
  assert.equal(scaled.difference,r.difference)
  assert.equal(scaled.preview.bottles,160)
  assert.deepEqual(copy(s),initial)
  assert.deepEqual(w,copy(target))
  release(s,scaled.amounts,'The farm batch')
  assert.deepEqual(s.releases[0].profile,r.preview.profile)
  assert.equal(s.cash,initial.cash+scaled.preview.price)
  assert.deepEqual(s.barrels.map(b=>b.liters),initial.barrels.map(b=>b.liters-(scaled.amounts[b.id]||0)))
})

test('Fruit character is not a fruit harvest. A trace cannot impersonate a whole cherry blend',()=>{
  const s=newGame(1900),t=copy(target)
  for(const b of s.barrels.slice(0,2)){
    b.age=4
    b.profile=t.profile.slice()
  }
  const absent=blendTrial(s,t,[1])
  assert.equal(absent.missingFruit,'Sour cherries')
  assert.ok(absent.fit<100)
  s.barrels[1].fruit='Sour cherries'
  const drop=blendTrial(s,t,[1,1,1,1,1,2])
  const enough=blendTrial(s,t,[1,1,1,2,2])
  assert.equal(drop.missingFruit,'')
  assert.ok(absent.fit<drop.fit&&drop.fit<enough.fit)
  assert.equal(enough.fit,100)
  assert.equal(suggest(s,t,[2]),null)
  s.barrels[1].fruit='Golden plums'
  const wrong=blendTrial(s,t,[2])
  assert.equal(wrong.missingFruit,'Sour cherries')
  assert.ok(wrong.fit<absent.fit)
})

test('A higher sale score need not be a closer match, and hints only offer an improvement',()=>{
  const s=newGame(1900)
  const familiar=blendTrial(s,target,[1,2])
  const profitable=blendTrial(s,target,[2,3])
  assert.ok(profitable.preview.score>familiar.preview.score)
  assert.ok(familiar.fit>profitable.fit)
  const practice=vintage(),before=copy(practice),doses=[]
  let fit=-1
  while(doses.length<6){
    const next=suggest(practice,target,doses)
    if(!next)break
    doses.push(next)
    const result=blendTrial(practice,target,doses)
    assert.ok(result.fit>fit)
    fit=result.fit
  }
  assert.ok(fit>=90)
  assert.deepEqual(copy(practice),before)
})

test('Six guided fair pours get very close while saving cherries for another day',()=>{
  const s=fairCellar(),before=copy(s),ids=[]
  assert.equal(s.barrels[3].liters,30)
  for(let i=0;i<6;i++){
    const id=suggestPour(s,target,ids)
    assert.ok(Number.isInteger(id))
    ids.push(id)
    assert.equal(blendTrial(s,target,ids).total,(i+1)*10)
  }
  const result=blendTrial(s,target,ids)
  assert.ok(result.fit>=90)
  assert.ok(result.amounts[4]>0&&s.barrels[3].liters-result.amounts[4]>=10)
  assert.equal(suggestPour(s,target,ids),null)
  assert.deepEqual(copy(s),before)
  s.barrels.slice(0,3).forEach(b=>b.liters=0)
  assert.equal(suggestPour(s,target,[4,4]),4)
  assert.equal(suggestPour(s,target,[4,4,4]),null)
  assert.equal(suggestPour(s,target,[1]),null)
})

test('A fair guide can cross a plateau while the open bench stops',()=>{
  const s=newGame(1900),t={...copy(target),fruit:''}
  t.profile[0]=50
  for(const [i,acid] of [40,90,20].entries()){
    const b=s.barrels[i]
    b.age=4
    b.profile=t.profile.slice()
    b.profile[0]=acid
  }
  s.barrels[3].liters=0
  const ids=[1]
  const initial=blendTrial(s,t,ids)
  assert.equal(suggest(s,t,ids),null)
  ids.push(suggestPour(s,t,ids))
  assert.ok(blendTrial(s,t,ids).fit<initial.fit)
  ids.push(suggestPour(s,t,ids))
  assert.equal(blendTrial(s,t,ids).fit,100)
})
