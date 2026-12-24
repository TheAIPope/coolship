import {test} from 'node:test'
import assert from 'node:assert/strict'
import {worldRatio,walkingBudget,validMode} from './walking-quality.js'

const phone=(tier=0,mode='auto',walking=true)=>worldRatio(3,390,844,false,true,walking,mode,tier)
test('Auto starts within a phone budget before the first gesture, without lowering close-ups',()=>{
  assert.equal(phone(),1.15)
  assert.equal(phone(0,'auto',false),1.65)
  assert.equal(phone(2,'smooth',false),1.65)
  assert.equal(phone(2,'detail'),1.65)
  assert.equal(phone(0,'smooth'),.86)
  assert.equal(worldRatio(3,844,390,false,true,true,'auto',0),phone())
  assert.equal(worldRatio(1,390,844,false,true,true,'auto',0),1)
  assert.equal(worldRatio(2,1024,768,false,false,true,'auto',0),1.65)
  assert.equal(validMode('other'),'auto')
})
test('A spike does not resize the world. Repeated pressure lowers it until sustained recovery',()=>{
  const b=walkingBudget()
  for(const ms of [400,16,16,16,49,16,16,16,16,16,16])b.sample(ms)
  assert.equal(b.tier,0)
  for(let i=0;i<60;i++)b.sample(33.33)
  assert.equal(b.tier,1)
  for(let i=0;i<10;i++)b.sample(51)
  assert.equal(b.tier,2)
  assert.ok(phone(b.tier)<phone(1))
  b.sample(2400)
  assert.equal(b.tier,2)
  for(let i=0;i<239;i++)b.sample(16.7)
  assert.equal(b.tier,2)
  b.sample(16.7)
  assert.equal(b.tier,1)
  b.reset()
  assert.equal(b.tier,0)
})
