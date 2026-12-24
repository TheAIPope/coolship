import test from 'node:test'
import assert from 'node:assert/strict'
import {lesson,tryGlass,handDown,readBack,familyFold} from './family-fold.js'
import {lastBottle,tasteCask,resolve,choose,fill,age,nextBrew} from './promise.js'
import {sign} from './tribute-rules.js'
import {advance,brew,drain,restore,newGame,release,succeed} from './sim.js'
import {switchTo} from './house.js'
import {promise} from './bequests.js'
import {purchase} from './cooper.js'

const copy=s=>restore(JSON.parse(JSON.stringify(s)))
function fair(seed=1,hero=0,keep=true,partner=1){
  const r=lastBottle(seed,hero)
  r.step='search'
  tasteCask(r,4)
  resolve(r,keep)
  r.step='recipe'
  choose(r,0)
  r.step='wind'
  r.caught=true
  fill(r,true)
  age(r)
  nextBrew(r)
  age(r)
  const s=r.s
  sign(s,[1,1,2,5,6],'Grandmother’s table',false)
  s.firstGlass={partner,keep}
  return s
}
test('A folded recipe waits until after guidance. Older fair labels work without a first glass.',()=>{
  assert.equal(lesson(newGame()),undefined)
  const s=fair()
  s.guidance='guest'
  assert.equal(lesson(s),undefined)
  delete s.guidance
  assert.match(lesson(s).memory.text,/kept/)
  assert.equal(lesson(s).memory.note,'pear')
  delete s.firstGlass
  assert.match(lesson(s).memory.text,/winter fair/)
  const sold=fair(10,1,false,3)
  assert.match(lesson(sold).memory.text,/sold/)
  assert.equal(lesson(sold).memory.note,'wild hay')
  assert.notEqual(lesson(sold).base.id,4)
})
test('Teaching across three family members preserves stock, uses the actual aged beer and permits new measures',()=>{
  let s=fair()
  const {base,partners,reader}=lesson(s)
  const id=partners[0].id
  assert.equal(base.id,4)
  const before=structuredClone(s)
  const trial=tryGlass(s,id)
  assert.deepEqual(s,before)
  assert.throws(()=>handDown(s,4,0,reader))
  assert.throws(()=>handDown(s,id,0,0))
  assert.throws(()=>handDown(s,id,1,reader))
  assert.deepEqual(s,before)
  const first=handDown(s,id,0,reader)
  assert.equal(first.notes,trial.beer.notes)
  assert.deepEqual(s.barrels.map(b=>b.liters),before.barrels.map(b=>b.liters))
  assert.equal(s.cash,before.cash)
  assert.equal(s.log[0],s.house.people[reader].journal[0])
  assert.equal(s.log[0],s.barrels[id-1].history[0])
  advance(s)
  assert.throws(()=>handDown(s,id,0,reader))
  s=copy(s)
  switchTo(s,reader)
  advance(s)
  const reply=readBack(s)
  assert.ok(reply.canBottle)
  assert.deepEqual(reply.amounts,trial.amounts)
  assert.notDeepEqual(reply.beer.profile,trial.beer.profile)
  assert.equal(lesson(s).teacher,reader)
  assert.equal(lesson(s).base.id,id)
  const other=lesson(s).partners[0].id
  assert.deepEqual(tryGlass(s,other,2).amounts,{[id]:10,[other]:20})
  handDown(s,other,2,1)
  assert.equal(s.house.people[1].journal[0],s.log[0])
  assert.equal(s.folded.teacher,reader)
  assert.equal(s.house.active,reader)
})
test('Bequests, sold beer, exchanged oak and refills protect the identity of the original recipe',()=>{
  const initial=fair()
  handDown(initial,lesson(initial).partners[0].id,0,2)
  const reserved=copy(initial)
  promise(reserved,4,2,4)
  advance(reserved)
  advance(reserved)
  assert.equal(readBack(reserved).canBottle,false)
  assert.ok(readBack(reserved).beer)
  for (const variant of ['sold','refilled','swapped']) {
    const s=copy(initial)
    s.cash=6000
    if(variant==='sold')release(s,{4:240},'A last toast')
    else{
      drain(s,4)
      if(variant==='swapped')purchase(s,4)
      brew(s,[4],1)
    }
    advance(s)
    advance(s)
    assert.ok(!readBack(s).beer)
    assert.match(readBack(s).text,/gone/)
    assert.ok(lesson(s).partners.length)
  }
})
test('A two-cask cellar can teach. A single cask can wait.',()=>{
  const s=fair()
  for(const id of [1,2,3,4])drain(s,id)
  assert.equal(lesson(s).partners.length,1)
  assert.ok(tryGlass(s,6))
  drain(s,5)
  assert.equal(lesson(s).partners.length,0)
  assert.equal(tryGlass(s,6),undefined)
})
test('Optional review carries exact recipe through a reload without bottling or taking over another farm',()=>{
  let s=fair(),shown,offered
  const fold=familyFold({game:()=>s,play:()=>{},commit:()=>{},show:(_,content)=>{shown=content},
    row:a=>'row-'+a,icon:()=>'',foot:(...x)=>x.join(' '),act:a=>'button-'+a,esc:v=>v,
    review:mix=>{offered=mix}})
  const id=lesson(s).partners[0].id
  assert.match(fold.mark(s,s.barrels[3]),/fold-letter/)
  assert.equal(fold.mark(s,s.barrels[0]),'')
  fold.actions.fold()
  assert.ok(shown.includes('fold-taste:'+id*10))
  fold.actions['fold-taste'](id*10)
  assert.ok(shown.includes('fold-sign:'+(200+id*10)))
  fold.actions['fold-sign'](200+id*10)
  assert.equal(fold.mark(s,s.barrels[3]),'')
  fold.actions['fold-review']()
  assert.equal(offered,undefined)
  s=copy(s)
  advance(s)
  advance(s)
  const before=structuredClone(s)
  assert.match(fold.mark(s,s.barrels[3]),/fold-letter/)
  fold.actions.fold()
  assert.match(shown,/fold-review/)
  fold.actions['fold-review']()
  assert.deepEqual(offered,{4:10,[id]:10})
  assert.deepEqual(s,before)
  s=newGame(16)
  assert.equal(fold.link(4),'')
  assert.equal(fold.mark(s,s.barrels[3]),'')
})
test('In 240 first springs each pair offers a real contrast and only asks for an attainable note',()=>{
  let replacement=0
  for(let seed=1;seed<=60;seed++)for(const keep of [true,false])for(const partner of [1,3]){
    const s=fair(seed,seed%3,keep,partner)
    advance(s)
    const {partners,memory,found}=lesson(s)
    assert.equal(partners.length,2)
    const glasses=partners.map(b=>tryGlass(s,b.id).beer.notes)
    assert.notEqual(...glasses)
    assert.equal(glasses.some(t=>t.includes(memory.note)),found)
    if(!found)replacement++
  }
  assert.ok(replacement>0&&replacement<240)
})
test('The last reader can teach the next generation after the keys change hands',()=>{
  const s=fair()
  handDown(s,lesson(s).partners[0].id,0,2)
  // Start at the succession boundary. Other tests cover the three lessons.
  s.turn=62
  s.family.heir='Oscar'
  s.family.earned=[true,true,true]
  s.family.cask=4
  succeed(s)
  const farm=copy(s)
  const {teacher,reader,partners}=lesson(farm)
  assert.equal(teacher,2)
  assert.equal(reader,farm.house.active)
  handDown(farm,partners[0].id,1,reader)
  assert.match(farm.log[0],/Marie taught Oscar/)
})
