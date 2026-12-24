import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,restore,brew,advance} from './sim.js'
import {purchase,swap} from './cooper.js'
import {chalkDraft,paintSign,tracePoint} from './chalk-sign.js'

test('chalk: the mark stays on the oak and never changes the beer',()=>{
  const barrel={id:4,liters:240,heart:true}
  const draft=chalkDraft()
  draft.stamp('pear')
  const pear=draft.lines
  assert.ok(pear.length)
  const stroke=[10,20,51,83,71,90]
  draft.stroke(stroke)
  draft.stamp('wheat')
  draft.wipe()
  assert.deepEqual(draft.lines,[])
  draft.undo()
  assert.ok(draft.lines.length)
  draft.undo()
  assert.deepEqual(draft.lines,[...pear,stroke])
  assert.deepEqual(barrel,{id:4,liters:240,heart:true})
  draft.apply(barrel)
  const next=chalkDraft(JSON.parse(JSON.stringify(barrel.chalk)))
  next.wipe()
  assert.deepEqual(barrel.chalk,[...pear,stroke])
  next.apply(barrel)
  assert.deepEqual(barrel,{id:4,liters:240,heart:true})
})

test('chalk: sketches are bounded and old saves need no migration',()=>{
  const draft=chalkDraft(undefined)
  for(const line of [null,[],[1],[40,NaN],['3',0],[-1,4],[130,1],new Array(2048).fill(10)])draft.stroke(line)
  assert.deepEqual(draft.lines,[])
  assert.equal(draft.undoable,false)
  for(let i=0;i<500;i++)draft.stroke(new Array(96).fill(100))
  assert.equal(draft.full,true)
  assert.ok(JSON.stringify(draft.lines).length<8000)
  draft.undo()
  assert.equal(draft.full,false)
  draft.stroke([4,7])
  assert.deepEqual(draft.lines.at(-1),[4,7])
})

test('chalk: paths stay entirely on the wooden face above the usual reminder',()=>{
  let strokes=0
  const ctx={
    save(){},restore(){},
    translate(x,y){this.x=x;this.y=y},
    scale(k){this.k=k},
    beginPath(){},stroke(){strokes++},
    moveTo(a,b){
      const x=this.x+a*this.k,y=this.y+b*this.k
      assert.ok(Math.hypot(x-256,y-256)+3<262)
      assert.ok(x>345&&y<140)
    },
    lineTo(x,y){this.moveTo(x,y)},
    quadraticCurveTo(x,y,a,b){this.moveTo(x,y);this.moveTo(a,b)}
  }
  for(const mark of [undefined,null,[1,2],[[true],[0]],'no'])paintSign(ctx,mark)
  assert.equal(strokes,0)
  const draft=chalkDraft()
  for(const stamp of ['pear','oak','wheat']){
    draft.stamp(stamp)
    const count=strokes
    paintSign(ctx,draft.lines)
    assert.ok(strokes>count)
  }
  draft.stroke([0,0,0,100,100,100,100,0])
  paintSign(ctx,draft.lines)
})

test('chalk: a long drawing keeps the corners of the first initial',()=>{
  const line=[]
  for(let x=0;x<=100;x+=2)tracePoint(line,x,0)
  for(let y=0;y<=100;y+=2)tracePoint(line,100,y)
  for(let i=0;i<500;i++)tracePoint(line,Math.round(50+40*Math.sin(i/10)),Math.round(50+30*Math.cos(i/11)))
  assert.ok(line.length<=96)
  assert.deepEqual(line.slice(0,4),[0,0,100,0])
  assert.ok(line.some((x,i)=>i%2===0&&x===100&&line[i+1]===100))
})

test('chalk: a new cask in the same slot stays clean and the mark travels with the original oak',()=>{
  const farm=newGame(11)
  const draft=chalkDraft()
  draft.stamp('oak')
  draft.apply(farm.barrels[4])
  purchase(farm,5)
  assert.equal(farm.barrels[4].chalk,undefined)
  const again=restore(JSON.parse(JSON.stringify(farm)))
  swap(again,6,0)
  brew(again,[6],0)
  advance(again)
  assert.deepEqual(again.barrels[5].chalk,draft.lines)
})
