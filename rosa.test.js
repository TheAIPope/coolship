import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newRosa,readRosa,playRosa,preview,invitation,options,lotFromLost,fromMystery,sameLot,tableName} from './rosa.js'
import {booking} from './rosa-players.mjs'
import {playLost,recipe} from './lost-blend.js'

const visit=(list,g=newRosa())=>list.split(' ').reduce((h,a)=>{
  const next=playRosa(h,a)
  assert.notEqual(h,next,a+' after '+h.history)
  assert.deepEqual(readRosa(JSON.stringify(next)),next)
  return next
},g)

test('One jug, two possible tables, no pressure from the calendar',()=>{
  const g=newRosa()
  assert.deepEqual(options(g),['house:0','house:1'])
  for(const a of ['young','house:2','young:0','next','undo','new','again','seat','house:3'])assert.equal(playRosa(g,a),g)
  assert.equal(preview(g,0).people,3)
  assert.equal(preview(g,1).people,1)
  assert.equal(preview(g,2),null)
  assert.deepEqual(readRosa(JSON.stringify(g)),g)
})
test('No double serving, no two shares with Jan in one evening',()=>{
  let g=visit('house:1')
  assert.equal(g.stock,2)
  assert.equal(preview(g,1,'young'),null)
  assert.equal(preview(g,2,'young'),null)
  g=visit('house:2 seat house:2',g)
  assert.equal(g.stock,0)
  assert.equal(g.shared,2)
  assert.equal(preview(g,2),null)
  assert.equal(g.reserve,1)
  assert.equal(g.seats,1)
  assert.equal(playRosa(g,'house'),g)
})
test('At most one jug of kriek comes back and lasts for one service',()=>{
  const g=visit('house:1 house:2 next')
  assert.equal(g.reserve,1)
  assert.equal(g.kind,'return')
  assert.equal(tableName(g,1),'Visitor')
  assert.equal(preview(g,1).people,1)
  assert.equal(preview(g,1).match,false)
  assert.equal(preview(g,0).match,true)
  assert.equal(visit('young:0 young:1 next',g).reserve,0)
  assert.equal(visit('return:0',g).reserve,0)
  assert.equal(visit('house:2 young:1 next',g).reserve,1)
})
test('Teaching Claire to seat friends turns a one-seat miss into a win with the same six pours',()=>{
  const path='house:1 house:2 next return:0 house:2 next return:0 young:1'
  const a=visit(path),b=visit(path.replace('next','seat'))
  assert.deepEqual([a.seats,b.seats,a.shared,b.shared,a.won,b.won],[8,9,2,2,false,true])
  assert.equal(a.stock,b.stock+1)
  assert.deepEqual(visit('again',b),newRosa())
  const other=visit('new',b)
  assert.notEqual(other.trip,b.trip)
  assert.deepEqual(other.lot,b.lot)
})
test('A full book lets Claire save a place for the last winter even without a favourite pour',()=>{
  const g=visit('house:0 young:1')
  assert.deepEqual(invitation(g),{year:1991,mask:1})
  const a=visit('seat house:2 young:1 next',g),b=visit('next house:2 young:1 next',g)
  assert.equal(a.booked,1)
  assert.equal(b.booked,0)
  assert.equal(preview(a,0).people,preview(b,0).people+1)
  assert.equal(a.stock+1,b.stock)
})
test('Paying only Rosa’s bills never rescues the second café',()=>{
  const g=visit('house:0 young:1 next house:0 young:1 next house:0 young:1')
  assert.ok(g.seats>=9)
  assert.equal(g.shared,0)
  assert.equal(g.won,false)
  assert.equal(playRosa(g,'next'),g)
})
test('Undo restores the branch, stock, bookings and visitor, including after the ending',()=>{
  const result=visit('house:1 house:2 next return:0 house:2 next return:0 young:1')
  const firstClose=visit('house:1 house:2')
  assert.deepEqual(visit('undo undo undo undo undo undo',result),firstClose)
  assert.deepEqual(visit('undo undo',firstClose),newRosa())
  assert.deepEqual(visit('undo',visit('seat',firstClose)),firstClose)
})
test('Ledger reconstructs totals and rejects impossible orders, selections and labels',()=>{
  const g=visit('house:1 house:2 seat')
  assert.deepEqual(readRosa(JSON.stringify({...g,won:true,shared:80,seats:900,stock:423})),g)
  for(const fields of [{history:['house:2']},{history:['house:1','young:1']},{history:['seat']},
    {trip:4},{kind:'bad'},{lot:{...g.lot,name:'<script>'}},{lot:{...g.lot,number:0}}])
    assert.equal(readRosa(JSON.stringify({...g,...fields})),null)
  assert.equal(readRosa('incomplete'),null)
})
test('One unsolved label can enter directly without fabricating a new tasting',()=>{
  const b={name:'The Bridge',choice:'give',medal:true}
  const l=fromMystery(null,b)
  assert.equal(l.name,b.name)
  assert.deepEqual(lotFromLost(null),newRosa().lot)
  assert.deepEqual(readRosa(JSON.stringify(newRosa(l))).lot,l)
  assert.ok(!sameLot(l,newRosa().lot))
})
test('Across vintages Sunday reads the served cask, leaving the original dawn tag alone',()=>{
  const yesterday=booking(21000,'Old Chapel',1)
  let today=playLost(yesterday,'vintage')
  for(let i=0;i<8;i++){
    const r=recipe(today)
    today=playLost(today,'sample',r.base)
    today=playLost(today,'sample',r.lost)
    today=playLost(today,'bench')
    const n=r.casks[r.base].age===1?r.parts:4-r.parts
    for(let j=0;j<4;j++)today=playLost(today,j<n?'a':'b')
    today=playLost(today,'serve')
    const before=JSON.stringify(today)
    const favorite=fromMystery(before)
    assert.equal(favorite.number,r.casks[n>=2?r.base:r.lost].number)
    assert.deepEqual(today.pin,yesterday.pin)
    assert.equal(JSON.stringify(today),before)
    assert.equal(favorite.guests,1)
    today=playLost(today,'vintage')
  }
})
