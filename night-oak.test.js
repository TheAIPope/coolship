import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,brew,advance,harvest} from './sim.js'
import {vessel,options,mature,notes,finish} from './night-oak.js'

const save=v=>JSON.parse(JSON.stringify(v))
const follow=(vat,...choices)=>choices.reduce(mature,vat)
const plans=Array.from({length:8},(_,i)=>[i>>2,(i>>1)&1,i&1])

test('The small cask keeps the original sample through a reload or a change to the farm',()=>{
  const farm=newGame(22)
  const b=farm.barrels[3]
  const before=save(farm)
  const trial=vessel(b,5)
  assert.notEqual(trial.profile,b.profile)
  assert.deepEqual(trial.profile,b.profile)
  const stored=save(trial)
  const expected=follow(trial,1,0,1)
  assert.deepEqual(trial,stored)
  assert.deepEqual(save(farm),before)
  assert.equal(finish(trial),null)
  assert.throws(()=>vessel(farm.barrels[4],5),/sample/)
  for(const invalid of [-1,2,null,'0',false,NaN])assert.throws(()=>mature(trial,invalid),/treatment/)
  advance(farm)
  b.profile.fill(0)
  assert.deepEqual(trial,stored)
  const toasted=save(mature(stored,1))
  assert.deepEqual(mature(save(mature(toasted,0)),1),expected)
  assert.equal(expected.age,stored.age+3)
  assert.deepEqual(expected.choices,[1,0,1])
  assert.deepEqual(options(expected),[])
  assert.throws(()=>mature(expected,1),/treatment/)
})

test('Every night changes the glass and the two treatments give distinct aromas to guess',()=>{
  const names=new Set()
  for(let seed=0;seed<36;seed++){
    const farm=newGame(seed)
    brew(farm,[5,6],seed%3)
    for(let i=0;i<seed%16;i++)advance(farm)
    for(const b of farm.barrels){
      const initial=vessel(b,seed)
      const labels=new Set(),tastes=new Set()
      function check(v){
        if(v.step===3){
          const out=finish(v)
          assert.equal(out.notes,notes(v))
          assert.ok(out.style&&out.distinction)
          names.add(out.name)
          labels.add(out.name)
          tastes.add(out.notes)
          return
        }
        const pair=options(v)
        assert.equal(pair.length,2)
        assert.notEqual(pair[0].name,pair[1].name)
        const variants=pair.map((choice,i)=>{
          assert.ok(choice.name&&choice.hint)
          const x=mature(v,i)
          assert.equal(x.step,v.step+1)
          assert.equal(x.profile.length,7)
          assert.ok(x.profile.every(n=>Number.isInteger(n)&&n>=0&&n<=100))
          assert.ok(x.discovery)
          assert.notEqual(notes(x),notes(v))
          check(x)
          return notes(x).split(' and ')[1]
        })
        assert.ok(variants.every(Boolean))
        assert.notEqual(variants[0],variants[1])
      }
      check(initial)
      assert.equal(labels.size,8)
      assert.equal(tastes.size,8)
    }
  }
  assert.equal(names.size,24)
})

test('Toasting trades fruit for oak, cherries trade earth for fruit and young beer softens an old cask',()=>{
  const s=newGame(0)
  for(let seed=0;seed<60;seed++){
    const vat=vessel(s.barrels[2],seed)
    const oak=mature(vat,1),plain=mature(vat,0)
    assert.ok(oak.profile[3]>plain.profile[3]&&oak.profile[2]<plain.profile[2])
    const rest=mature(plain,0),fruit=mature(plain,1)
    assert.ok(fruit.profile[2]>rest.profile[2]&&fruit.profile[1]<rest.profile[1])
    const alone=mature(rest,0),blend=mature(rest,1)
    assert.ok(blend.profile[5]<alone.profile[5]&&blend.profile[3]<alone.profile[3])
    assert.equal(finish(alone).style,'Single cask')
    assert.equal(finish(blend).style,'Farmhouse blend')
  }
})

test('A second cherry harvest keeps the original fruit and a mixed harvest gets an orchard label',()=>{
  const s=newGame(7)
  advance(s)
  advance(s)
  harvest(s,1)
  const first=vessel(s.barrels[0],1)
  assert.equal(first.fruit,'Sour cherries')
  const more=follow(first,1,1)
  assert.equal(more.secondCrop,true)
  assert.equal(finish(mature(more,0)).style,'Kriek')
  assert.equal(finish(mature(more,1)).style,'Cherry blend')
  for(const fruit of ['Orchard pears','Golden plums','Wild raspberries']){
    const mixed=follow(vessel({...s.barrels[0],fruit},1),0,1,0)
    assert.equal(mixed.orchard,fruit)
    assert.equal(finish(mixed).style,'Orchard blend')
  }
})

test('A second-night blossom is a useful clue, with both surprises and false leads',()=>{
  const s=newGame(111)
  const b=s.barrels[3]
  let hinted=0,held=0,unexpected=0,ordinary=0
  const mornings=new Set()
  for(let seed=0;seed<512;seed++){
    const start=vessel(b,seed)
    const dawn=mature(start,0)
    mornings.add(notes(dawn))
    const second=mature(dawn,0)
    assert.ok(!dawn.bloom&&!second.bloom)
    const result=mature(second,0)
    if(second.trace)hinted++
    if(result.bloom){
      if(second.trace)held++
      else unexpected++
      assert.equal(finish(result).distinction,'Late bloom')
      // The player can change the flavour, without rerolling the cask's fate.
      for(const plan of plans)assert.ok(follow(start,...plan).bloom)
    }
    if(follow(vessel(s.barrels[1],seed),0,0,0).bloom)ordinary++
  }
  assert.ok(mornings.size>=4)
  assert.ok(unexpected>0&&held<hinted)
  assert.ok(held/hinted>unexpected/(512-hinted))
  assert.ok(ordinary>0&&ordinary<held+unexpected&&held+unexpected<512/3)
})

test('The pear letter adds just one middle-night choice and preserves every earlier recipe',()=>{
  const b=newGame(111).barrels[3]
  const initial=vessel(b,25)
  const old=save(initial)
  const withGift={...initial,pearGift:true}
  assert.deepEqual(options(withGift),options(old))
  assert.throws(()=>mature(withGift,2),/treatment/)
  const before=mature(old,0),after=mature(withGift,0)
  assert.throws(()=>mature(before,2),/treatment/)
  assert.deepEqual(options(after).slice(0,2),options(before))
  assert.equal(options(after)[2].name,'Orchard pears')
  const pears=mature(save(after),2)
  assert.equal(pears.fruit,'Orchard pears')
  assert.ok(pears.profile[0]<mature(after,0).profile[0])
  assert.ok(pears.profile[2]>mature(after,0).profile[2])
  assert.ok(pears.profile[2]<mature(after,1).profile[2])
  assert.equal(options(pears).length,2)
  assert.throws(()=>mature(pears,2),/treatment/)
  assert.equal(finish(mature(pears,0)).style,'Pear lambic')
  assert.equal(finish(mature(pears,1)).style,'Pear blend')
  for(const plan of plans){
    const {pearGift,...result}=follow(withGift,...plan)
    assert.ok(pearGift)
    assert.deepEqual(result,follow(old,...plan))
  }
  assert.deepEqual(initial,old)
})

test('Pear nights have their own guesses and labels even with an earlier fruit crop',()=>{
  const b=newGame(91).barrels[1]
  const allNames=new Set()
  for(const fruit of ['','Sour cherries','Wild raspberries','Golden plums','Orchard pears']){
    for(let seed=0;seed<80;seed++){
      const start={...vessel({...b,fruit},seed),pearGift:true}
      const labels=new Set(),notesSeen=new Set()
      for(const wood of [0,1]){
        const guesses=new Set()
        for(const addition of [0,1,2]){
          const second=follow(start,wood,addition)
          guesses.add(notes(second).split(' and ')[1])
          const scents=new Set()
          for(const blend of [0,1]){
            const result=follow(save(second),blend)
            const bottle=finish(result)
            allNames.add(bottle.name)
            labels.add(bottle.name)
            notesSeen.add(bottle.notes)
            scents.add(bottle.notes.split(' and ')[1])
            if(addition===2){
              assert.match(bottle.notes,/pear/i)
              if(fruit&&fruit!=='Orchard pears'){
                assert.equal(result.orchard,fruit)
                assert.equal(bottle.style,'Orchard blend')
              }else assert.equal(result.secondCrop,!!fruit)
            }
          }
          assert.equal(scents.size,2)
        }
        assert.equal(guesses.size,3)
      }
      assert.equal(labels.size,12)
      assert.equal(notesSeen.size,12)
    }
  }
  assert.ok(allNames.has('Hawthorn Lane'))
  assert.ok(allNames.has('Copper Pear'))
})
