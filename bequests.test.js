import test from 'node:test'
import assert from 'node:assert/strict'
import * as sim from './sim.js'
import {promise,unseal,cancel,guard,pending,legacyNotes} from './bequests.js'

function house() {
  const s = sim.newGame(19)
  s.house ??= {active:0,people:['Henri','Émile','Marie'].map(name=>({name}))}
  s.house.active = 0
  return s
}
function reject(s,action,pattern) {
  const before = structuredClone(s)
  assert.throws(action,pattern)
  assert.deepEqual(s,before)
}

test('A letter keeps its original signature and glass through seasons, intermediate samples and a reload',()=>{
  let s = house()
  const words = 'This one is for your first blend. — H.'
  const first = [...s.barrels[3].profile], author = s.house.people[0].name
  promise(s,4,2,8,words)
  assert.ok(!s.log.some(line=>line.includes(words)))
  reject(s,()=>unseal(s,4),/Only/)
  s.house.active = 2
  reject(s,()=>unseal(s,4),/Come back/)
  s.house.people[0].name = 'Grandfather'
  for(let i=0;i<8;i++) {
    sim.advance(s)
    sim.sample(s,4)
  }
  s = JSON.parse(JSON.stringify(s))
  assert.equal(pending(s).length,1)
  const {note,message,changes} = unseal(s,4)
  assert.deepEqual(note.profile,first)
  assert.equal(note.author,author)
  assert.equal(note.text,words)
  assert.equal(changes[0].trait,'Complexity')
  assert.equal(changes[0].before,21)
  assert.equal(changes[0].after,96)
  for (const entries of [s.barrels[3].history,s.log]) {
    assert.ok(entries.some(line=>line.includes(words)&&line.includes(author)&&line.includes('Winter 1900')))
    assert.ok(entries.some(line=>line.includes(message)))
  }
  assert.deepEqual(pending(s),[])
  reject(s,()=>unseal(s,4),/no sealed letter/)
  sim.release(s,{4:60},'A first blend')
})

test('Only the writer can recall a letter, even after its date',()=>{
  const s = house()
  for (const args of [[5,1,1],[1,0,1],[1,15,1],[1,'2',1],[1,1,0],[1,1,2],[1,2,4,'X'.repeat(181)]]) {
    reject(s,()=>promise(s,...args),Error)
  }
  promise(s,1,1,4,' ')
  assert.ok(s.barrels[0].promise.text.trim())
  promise(s,2,2,1)
  assert.deepEqual(pending(s).map(b=>b.id),[2,1])
  sim.advance(s)
  reject(s,()=>promise(s,2,1,1),/reserved/)
  s.house.active = 1
  reject(s,()=>cancel(s,2),/writer/)
  reject(s,()=>unseal(s,2),/Only/)
  s.house.active = 2
  reject(s,()=>cancel(s,2),/writer/)
  s.house.active = 0
  cancel(s,2)
  assert.doesNotThrow(()=>guard(s,s.barrels[1]))
  assert.deepEqual(pending(s).map(b=>b.id),[1])
})

test('A reused slot or a new fill cannot inherit an earlier reservation',()=>{
  const s = house()
  sim.brew(s,[5],0)
  promise(s,5,2,1)
  sim.advance(s)
  s.house.active = 2
  const b = s.barrels[4]
  for (const patch of [{liters:0},{oakId:12},{fills:b.fills+1},{lot:b.lot+1}]) {
    s.barrels[4] = {...b,...patch}
    assert.deepEqual(pending(s),[])
    assert.doesNotThrow(()=>guard(s,s.barrels[4]))
    reject(s,()=>unseal(s,5),/letter|filled/)
  }
})

test('Family note UI escapes arbitrary names and writing, and rewards opening only once',()=>{
  const s = house()
  s.house.people[2].name = '<Marie>'
  promise(s,1,2,1,'</p><script>alert(0)</script>')
  s.house.active = 2
  sim.advance(s)
  let html, openings=0, commits=0
  const view = legacyNotes({
    game:()=>s,commit:()=>commits++,onUnseal:()=>openings++,
    esc:x=>x.replaceAll('<','&lt;').replaceAll('>','&gt;'),
    icon:()=>'',row:(action,name)=>name,foot:()=>'',act:()=>'',date:t=>String(t),
    show:(title,content)=>{html=content}
  })
  assert.match(view.barrelNote(s.barrels[0]),/&lt;Marie&gt;/)
  assert.match(view.inbox(),/&lt;Marie&gt;/)
  assert.match(view.warning(s,{1:10}),/&lt;Marie&gt;/)
  assert.equal(view.warning(s,{1:0,2:10}),'')
  view.actions['open-note'](1)
  assert.match(html,/&lt;script&gt;/)
  assert.doesNotMatch(html,/<script>|<Marie>/)
  assert.throws(()=>view.actions['open-note'](1))
  assert.equal(openings,1)
  assert.equal(commits,1)
  assert.equal(view.inbox(),'')
})

test('An opened letter follows only the first bottling into the house rack and final archive',()=>{
  let s=house()
  promise(s,3,2,1,'The bottle to take home.')
  sim.advance(s)
  s.house.active=2
  unseal(s,3)
  assert.equal(s.barrels[2].dedications[0].author,'Henri')
  sim.layDown(s,{2:30,3:50},'Two signatures')
  assert.equal(s.lots[0].signature,'Henri & Marie')
  assert.equal(s.barrels[2].dedications,undefined)
  sim.release(s,{3:10},'One name')
  assert.equal(s.releases[0].signature,undefined)
  s=sim.restore(JSON.parse(JSON.stringify(s)))
  for(let k=0;k<4;k++)sim.advance(s)
  s.house.active=0
  sim.openHouse(s,0)
  assert.equal(s.releases[0].maker,'Marie')
  assert.equal(s.releases[0].signature,'Henri & Marie')
  assert.equal(s.releases[0].letters[0].text,'The bottle to take home.')
})
