import test from 'node:test'
import assert from 'node:assert/strict'
import {newRush,actRush,saveRush,readRush,rescue} from './saturday.js'
import {styles,routes,shift} from './saturday-players.mjs'

function act(s,move){
  assert.ok(actRush(s,move),[s.seed,...s.actions,move].join(' '))
}
function replay(seed,actions){
  const s=newRush(seed)
  for(const move of actions)act(s,move)
  return s
}

test('A night at the inn admits both victories and losses across crowds',()=>{
  for(const seed of [0,1,1907,1908,2026,3412,0xffffffff]){
    const n=routes(seed)
    assert.ok(n.wins>0&&n.wins<n.endings,'No meaningful choice in crowd '+seed)
    assert.ok(n.example,'Nobody could make nine happy in crowd '+seed)
    const best=replay(seed,n.example)
    assert.ok(best.result.win&&best.result.coach&&best.result.victor)
    assert.equal(best.result.hits,9)
    assert.equal(best.actions.filter(move=>move!=='next').length,9)
  }
})

test('Each service survives interruptions and spends exactly one glass at a time',()=>{
  for(const seed of [1907,1908,2345])for(const style of styles){
    const done=shift(seed,style)
    let s=newRush(seed)
    const stock=s.stock.slice()
    for(const move of done.actions){
      act(s,move)
      if(move.length===2)stock[+move[1]]--
      assert.deepEqual(s.stock,stock)
      assert.ok(s.stock.every(n=>n>=0))
      const restored=readRush(saveRush(s))
      assert.deepEqual(restored,s)
      s=restored
    }
    assert.deepEqual(s,done)
  }
})

test('Sliding the same glasses in reverse order yields the same company and outcome',()=>{
  for(const seed of [1907,1908,2371])for(const style of styles.filter(x=>x!=='Read the tab')){
    const done=shift(seed,style)
    const ordered=done.actions
    const backToFront=[0,4,8].flatMap(i=>[ordered[i+2],ordered[i+1],ordered[i],ordered[i+3]])
    const again=replay(seed,backToFront)
    assert.deepEqual(again.result,done.result)
    assert.deepEqual(again.table,done.table)
    assert.deepEqual(again.stock,done.stock)
  }
})

function fromSlates(seed,...slates){
  const moves=slates.flatMap(t=>[...Array.from(t,(beer,i)=>''+i+beer),'next'])
  return replay(seed,moves)
}

test('Last two glasses can lose the coach even when eight are happy and Victor stays',()=>{
  const gone=fromSlates(1907,'210','102','201')
  const held=fromSlates(1907,'210','102','210')
  assert.deepEqual(gone.past,held.past)
  assert.deepEqual(gone.stock,held.stock)
  assert.equal(gone.result.hits,8)
  assert.ok(gone.result.memory&&gone.result.victor)
  assert.ok(!gone.result.coach&&!gone.result.win)
  assert.equal(held.result.hits,9)
  assert.ok(held.result.win)
})

test('A missed starter gets a real second chance, with the memory distinction still out of reach',()=>{
  const s=fromSlates(1907,'201','112','200')
  const missed=s.past[0].find(g=>!g.hit)
  const recovered=s.past[1].find(g=>g.id===missed.id)
  assert.ok(recovered.hit&&recovered.role==='new')
  assert.ok(s.result.win&&!s.result.memory)
  assert.equal(s.result.hits,8)
})

test('Introducing two different glasses changes the friend’s choice under identical late service',()=>{
  const a=fromSlates(1966,'012','120','001')
  const b=fromSlates(1966,'102','021','001')
  const friend=s=>s.table.find(g=>g.role==='friend')
  assert.ok(a.result.win&&b.result.win&&a.result.memory&&b.result.memory)
  assert.equal(friend(a).from,friend(b).from)
  assert.deepEqual(friend(a).likes,[a.past[0][0].beer])
  assert.deepEqual(friend(b).likes,[b.past[0][0].beer])
  assert.ok(!friend(a).hit&&friend(b).hit)
  assert.equal(a.result.hits,8)
  assert.equal(b.result.hits,9)
})

test('Looking up an order preserves the outcome and changes only the memory distinction',()=>{
  const s=shift(1907,'Plan the table')
  const peeked=replay(1907,[...s.actions.slice(0,4),'peek',...s.actions.slice(4)])
  assert.equal(s.result.memory,true)
  assert.deepEqual(peeked.result,{...s.result,memory:false})
  assert.deepEqual(peeked.stock,s.stock)
  assert.deepEqual(peeked.past,s.past)
})

test('Seating habits fail when returning regulars change places',()=>{
  const seat=fromSlates(1907,'210','210','210')
  const face=fromSlates(1907,'210','102','210')
  assert.deepEqual(seat.past[0],face.past[0])
  assert.deepEqual(seat.stock,face.stock)
  assert.deepEqual(seat.table.map(g=>g.beer),face.table.map(g=>g.beer))
  for(const g of face.past[0]){
    const regular=face.past[1].find(r=>r.id===g.id)
    assert.notEqual(face.past[1].indexOf(regular),face.past[0].indexOf(g))
    assert.equal(regular.beer,g.beer)
  }
  assert.ok(face.result.win&&!seat.result.win)
  assert.equal(seat.result.hits,5)
  assert.equal(face.result.hits,9)
})

test('The one correction survives a reload and only costs memory when the regulars need it',()=>{
  const slates=['210','102','210']
  const slips=['120','012','201']
  for(const where of [0,1,2]){
    let s=newRush(1907)
    for(const [round,slate] of slates.entries()){
      const picks=where===round?slips[where]:slate
      for(let i=0;i<3;i++){
        assert.equal(rescue(s),null)
        act(s,''+i+picks[i])
      }
      if(round===where){
        const before=s.stock.slice()
        assert.equal(rescue(s).gain,where===2?1:2)
        act(s,'swap')
        s=readRush(saveRush(s))
        assert.equal(s.swapped,where)
        assert.deepEqual(s.stock,before)
        assert.equal(s.table.map(g=>g.beer).join(''),slate)
      }
      assert.equal(actRush(s,'swap'),false)
      act(s,'next')
    }
    assert.equal(s.result.hits,9)
    assert.equal(s.result.memory,where!==1)
    assert.ok(s.result.win)
  }
})

test('The inn cannot correct two crossed pairs, even on different Saturdays',()=>{
  const s=replay(1907,['01','12','20','swap','next','peek','00','11','22'])
  assert.ok(s.table.some(g=>!g.hit))
  assert.equal(rescue(s),null)
  assert.equal(actRush(s,'swap'),false)
  for(const move of ['next','02','11','20','next'])act(s,move)
  assert.equal(s.actions.length,14)
  assert.deepEqual(readRush(saveRush(s)),s)
  assert.equal(s.result.win,false)
})
