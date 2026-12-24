import test from 'node:test'
import assert from 'node:assert/strict'
import {archiveKey,actHands,newHands,readHands,saveHands,labels} from './hands.js'
import {play} from './hands-players.mjs'
import {bottles,newRush,saveRush,readRush} from './saturday.js'

test('A duplicate chip returns the actual measure touched, even across reload and Undo',()=>{
  const s=newHands()
  for(const action of '012012')assert.ok(actHands(s,action))
  assert.ok(actHands(s,'part2'))
  assert.equal(s.actions.join(''),'01012')
  const resumed=readHands(saveHands(s))
  assert.deepEqual(s,resumed)
  assert.equal(actHands(s,'part5'),false)
  assert.ok(actHands(s,'undo'))
  assert.deepEqual(s.parts,[2,2,0])
  assert.equal(s.actions.join(''),'0101')
  assert.equal(readHands(JSON.stringify({...s,actions:[...s.actions,'part1']})),null)
})

test('Only a replayable, winning archive adds a sample to Saturday Rush',()=>{
  const samples=value=>bottles({getItem:k=>k===archiveKey?value:null}).filter(b=>b.source==='valley')
  const winners=new Set()
  for(let seed=2009;seed<2049;seed++){
    const s=play(seed,'Plan all six')
    const [glass]=samples(saveHands(s))
    assert.equal(glass.name,labels[s.lead])
    assert.ok(glass.note.startsWith(s.parts.join(' / ')))
    winners.add(glass.name)
    const before=saveRush(newRush(1907,glass))
    const lost=play(seed,'Equal parts')
    assert.equal(samples(saveHands(lost)).length,0)
    assert.deepEqual(readRush(before).sample,glass)
  }
  assert.equal(winners.size,3)
  assert.deepEqual(samples('{"result":{"win":true}}'),[])
  assert.deepEqual(samples(saveHands(newHands())),[])
})
