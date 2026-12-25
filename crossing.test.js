import test from 'node:test'
import assert from 'node:assert/strict'
import {newCall,stepCherry,readCherry} from './cherry-call.js'
import {newRun,step,load,summary,readRun,seal,invitation,readLetter,options,
  spaces,suggest,cargo,configs,target,band,pending,lights,nextPort,patron,onward,weight} from './crossing.js'

const json=JSON.stringify
function act(g,...moves){
  for(const id of moves){
    const h=step(g,id)
    assert.notEqual(h,g,'Illegal '+id+' in '+g.phase)
    if(!h.invite)assert.deepEqual(readRun(json(h)),h)
    g=h
  }
  return g
}
function hintPack(g,preferred='case'){
  const n=pending(g).length
  for(let i=0;i<n;i++)g=act(g,suggest(g,preferred))
  assert.deepEqual(pending(g),[])
  assert.equal(suggest(g), '')
  return g
}
function cross(g,misses=0){
  g=act(g,'sail')
  for(let i=0;i<3;i++){
    const aim=target(g)
    assert.equal(aim%5,0)
    g=act(g,'brake:'+(i<misses?(aim>50?0:100):aim))
  }
  assert.equal(g.phase,'arrive')
  assert.equal(summary(g).misses,misses)
  return g
}
function orchard(deal){
  const path=[[0,1,2],'joPick',[4,9,6,7,10],[1,2,5,4],[3,7,10,9],[0,4,9,10],[3,6,5],
    'goCellar','b','b',deal,'ruby','black','black','black','black','black','restFruit','tastePlain','tasteCherry','serveFruit']
  const o=path.reduce(stepCherry,newCall())
  assert.equal(o.phase,'result')
  assert.deepEqual(readCherry(json(o)),o)
  return o
}

test('Crates stay inside the tray and cannot overlap either the ropes or Jo’s delivery',()=>{
  const g=newRun()
  for(const bad of ['sail','jo:ale','jo:rope','put:case:1:0','put:case:10:0','put:case:10:2',
    'put:fruit:3:1','put:basket:7:0','put:case:00:0','put:case:0:0:extra','brake:50',null])
    assert.equal(step(g,bad),g)
  const placed=act(g,'put:case:0:0')
  assert.equal(step(placed,'put:basket:1:0'),placed)
  assert.deepEqual(spaces(placed).slice(0,4),['case','case','case','rope'])
  const moved=act(placed,'put:case:2:1')
  assert.deepEqual(moved.placed.case.cells,[2,6,10])
  assert.deepEqual(act(moved,'lift:case'),g)
  const carried=act(moved,'jo:case')
  assert.deepEqual(options(carried,'case'),[])
  assert.deepEqual(spaces(carried),spaces(g))
  assert.equal(step(carried,'sail'),carried)
  assert.deepEqual(act(carried,'jo:fruit','jo:fruit'),g)
})

test('Same orchard beer and different deals change both cargo space and help on the crossing',()=>{
  const split=orchard('splitNell'),trade=orchard('tradeNell')
  const before=json([split,trade])
  assert.deepEqual(split.mix,trade.mix)
  const route=['put:case:0:0','jo:fruit','put:ale:6:0','put:basket:4:0']
  for(const [source,ropes,cash,saved] of [[split,2,14,true],[trade,3,24,false]]){
    const fresh=newRun(source)
    assert.equal(spaces(fresh).filter(c=>c==='rope').length,ropes)
    assert.equal(load(fresh).cash,cash)
    assert.equal(load(fresh).cherry,'Lantern №48')
    assert.equal(load(fresh).house,'Old Chapel №31 + Lantern №48')
    const end=cross(act(fresh,...route),2)
    assert.equal(summary(end).first,saved)
    assert.equal(summary(end).saved,saved)
    assert.equal(summary(end).lost,saved?'':'case')
    assert.equal(summary(cross(act(fresh,...route),3)).first,false)
  }
  assert.equal(json([split,trade]),before)
})

test('A strap can be removed before braking. A relief trip cannot refund a used strap',()=>{
  const g=act(newRun(),'put:case:0:0','sail')
  const braced=act(g,'strap')
  assert.equal(band(braced)-band(g),6)
  assert.deepEqual(act(braced,'strap'),g)
  const roll=act(braced,'brake:'+target(braced))
  assert.equal(step(roll,'strap'),roll)
  assert.equal(step(roll,'repack'),roll)
  const sent=cross(act(braced,'repack'))
  const relief=act(sent,'again')
  assert.equal(summary(relief).cash,16)
  assert.equal(step(relief,'strap'),relief)
  const cleared=act(relief,'reset')
  assert.equal(cleared.strap,true)
  assert.equal(summary(cross(hintPack(cleared))).cash,16)
  const poor=newRun(orchard('payNell'))
  assert.equal(load(poor).cash,4)
  assert.equal(step(poor,'strap'),poor)
})

test('Six lights can be earned in order. Each hint preference solves every port with or without spare space',()=>{
  for(const o of [null,orchard('tradeNell')]){
    for(const id of cargo){
      let g=newRun(o)
      for(let i=0;i<configs.length;i++){
        assert.equal(g.seed,i)
        const arrived=cross(hintPack(g,id))
        assert.ok(summary(arrived).first)
        assert.equal(lights(arrived),(1<<(i+1))-1)
        const replay=act(arrived,'retry')
        assert.equal(replay.seed,i)
        assert.equal(lights(replay),lights(arrived))
        g=act(arrived,'next')
      }
      assert.equal(g.seed,0)
      assert.equal(lights(g),63)
      assert.equal(nextPort(g),1)
    }
  }
})

test('A partial shipment cannot be counted twice. A last crate can still get across',()=>{
  const p=act(newRun(),'put:case:0:0','jo:fruit','put:ale:6:0')
  const short=cross(p)
  assert.deepEqual(summary(short).missing,['basket'])
  assert.equal(lights(short),0)
  const rest=act(short,'again')
  for(const id of rest.bank){
    assert.deepEqual(options(rest,id),[])
    assert.equal(step(rest,'jo:'+id),rest)
  }
  assert.equal(step(rest,'jo:basket'),rest)
  const landed=cross(hintPack(rest))
  assert.ok(summary(landed).full)
  assert.equal(summary(landed).first,false)
  assert.equal(lights(landed),1)
  assert.equal(step(landed,'again'),landed)
  assert.deepEqual(act(landed,'retry'),newRun(null,0,null,1))
})

test('Restore verifies geometry, hit results and the prior orchard',()=>{
  const g=cross(hintPack(newRun()))
  const key=Object.keys(g.placed)[0]
  const moved={...g.placed,[key]:{...g.placed[key],cells:[0]}}
  for(const patch of [{v:2},{seed:6},{lit:64},{placed:moved},{jo:'ale'},{bank:['case']},
    {hit:[false,false,false]},{brakes:[-1,3,0]},{brakes:[]},{orchard:newCall()}])
    assert.equal(readRun(json({...g,...patch})),null)
  assert.equal(readRun('{'),null)
  for(const bad of ['brake:101','brake:-5','brake:060','brake:15.3','brake:6x']){
    const waiting=act(hintPack(newRun()),'sail')
    assert.equal(step(waiting,bad),waiting)
  }
})

test('Only a delivered beer can go to supper. The two gifts lead to different visits',()=>{
  const now=Date.now(),g=newRun(),all=cross(hintPack(g))
  assert.equal(seal(g,'case',now),null)
  assert.equal(seal(all,'fruit',now),null)
  assert.equal(seal(cross(act(g,'put:case:0:0')),'ale',now),null)
  const port=[]
  for(const gift of ['case','ale']){
    const s=seal(all,gift,now)
    assert.deepEqual(readLetter(json(s)),s)
    assert.equal(invitation(s,s.due-1),s)
    const h=invitation(s,s.due)
    port.push(h.trip.seed)
    assert.equal(h.trip.invite,gift)
    assert.equal(readRun(json(h.trip)),null)
    assert.deepEqual(readLetter(json(h)),h)
    assert.equal(invitation(h,h.due+1),h)
    for(const patch of [{lit:63},{seed:1},{invite:null},{orchard:orchard('payNell')}]){
      assert.equal(readLetter(json({...h,trip:{...h.trip,...patch}})),null)
    }
    const end=cross(hintPack(h.trip))
    assert.equal(seal(end,gift,now),null)
    assert.equal(step(end,'next'),end)
    for(const trip of [end,act(end,'retry')]){
      const saved={...h,trip}
      assert.deepEqual(readLetter(json(saved)),saved)
    }
  }
  assert.notEqual(port[0],port[1])
})

test('The invitation opens at local 5 a.m. across both clock changes and still waits a fortnight',()=>{
  const zone=process.env.TZ
  try{
    process.env.TZ='America/New_York'
    const end=cross(hintPack(newRun()))
    for(const [start,due] of [['2027-03-13T05:00-05:00','2027-03-14T05:00-04:00'],['2027-11-06T05:00-04:00','2027-11-07T05:00-05:00']]){
      const s=seal(end,'ale',Date.parse(start))
      assert.equal(s.due,Date.parse(due))
      assert.deepEqual(invitation(s,s.due),invitation(s,s.due+14*86400000))
      for(const patch of [{due:s.sealed},{due:s.sealed+32*3600000},{game:null},{gift:'fruit'},{sealed:-1}])
        assert.equal(readLetter(json({...s,...patch})),null)
    }
  }finally{
    if(zone===undefined)delete process.env.TZ
    else process.env.TZ=zone
  }
})

test('The family rope survives the next gift. Only new departures inherit it and pay for the straps',()=>{
  const sent=cross(act(hintPack(newRun()),'strap'))
  const next=onward(sent,null,null)
  assert.equal(load(next).cash,16)
  assert.equal(load(act(sent,'retry')).cash,24)
  let s=seal(sent,'case',Date.parse('2026-12-24T15:01:00Z'))
  s=invitation(s,s.due)
  const parked=json(next)
  s=readLetter(json({...s,trip:cross(hintPack(s.trip))}))
  assert.equal(patron(s),31)
  assert.equal(json(next),parked)
  const arrived=cross(hintPack(next))
  const replacement=seal(arrived,'ale',s.due+1,s)
  const h=onward(arrived,null,readLetter(json(replacement)))
  assert.equal(h.backer,31)
  assert.equal(band(h)-band({...h,backer:null}),4)
  assert.equal(load(h).cash,16)
  assert.equal(load(onward(arrived,orchard('splitNell'),s)).cash,14)
})
test('Drawing down the case for fruit takes weight off the correct side of the cart',()=>{
  const held=act(newRun(orchard('tradeNell')),'put:case:0:0')
  const short=act(newRun(orchard('useCase')),'put:case:0:0')
  assert.equal(load(short).short,2)
  assert.ok(weight(short)>weight(held))
  assert.equal(load(held).short,0)
})
