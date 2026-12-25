import assert from 'node:assert/strict'
import test from 'node:test'
import {newTimber} from './timber.js'
import {newTap,sourceOf,playTap,orders,labels,invite} from './tap.js'
import {ticket,guestOrder,newCase,stepCase,evaluate,palate,readCase,winters,winter,destination,
  rescue,sealTrial,tasteTrial,trialGlasses,readTrial} from './winter-case.js'

const source=sourceOf(newTimber())
const fresh=(recipe=2,seed=0)=>newCase({source:{...source,recipe,known:true},party:''},seed)
function act(g,steps){
  for(const id of steps.split(' ')){
    const h=stepCase(g,id)
    assert.notEqual(h,g,'Expected '+id+' in '+g.phase)
    assert.deepEqual(readCase(JSON.stringify(h)),h)
    g=h
  }
  return g
}
const first='takeCase a rackSpace a a b b a'
const taste=()=>act(fresh(),first+' borrow a a a a b b')
const delivered=()=>act(taste(),'swapA bottleCase serveCase')

test('A case belongs to the most recently finished party, not an unserved guest',()=>{
  const main=newTap(source)
  for(const path of ['ferry','neighbour']){
    const visit=invite({...main,mode:'bottle'},path,Date.now())
    const changed=newTap({...source,recipe:3,known:true})
    for(let i=0;i<9;i++){
      assert.equal(guestOrder(changed,visit).party,'')
      let g=playTap(visit.run,'quiet')
      const j=orders(g).findIndex(o=>o.active)
      const o=orders(g)[j]
      for(let k=0;k<o.size;k+=20)g=playTap(g,o.beer?'lantern':'family')
      visit.run=playTap(g,'guest'+j)
      if(i===8){
        const t=ticket(newCase(guestOrder(changed,visit)))
        assert.equal(t.who,o.name)
        assert.equal(t.name,labels(main)[o.beer].name)
        assert.equal(t.target,path==='ferry'?4:0)
      }
    }
  }
})
test('One canvas links the customer, chalk, barn, samples and conditioned bottles',()=>{
  let g=fresh()
  assert.equal(destination(g),'taproom')
  g=act(g,'takeCase');assert.equal(destination(g),'cellar')
  g=act(g,'a');assert.equal(destination(g),'room')
  g=act(g,'rackSpace a b resetSplit a a b')
  assert.equal(winter(g),2)
  assert.equal(destination(g),'cellar')
  assert.deepEqual(g.stock,[5,4])
  assert.equal(stepCase(g,'borrow'),g)
  g=act(g,'b')
  assert.equal(stepCase(g,'b'),g)
  g=act(g,'a borrow')
  assert.equal(winter(g),3)
  assert.equal(stepCase(g,'bottleCase'),g)
  g=act(g,'a a a a a b bottleCase')
  assert.equal(destination(g),'taproom')
  assert.equal(stepCase(g,'swapB'),g)
})
test('Changing one measure brings back the supper glass on salt wind',()=>{
  const g=taste()
  assert.equal(evaluate(g).delta,-1)
  assert.equal(stepCase(act(g,'swapA'),'swapA').blend[0],5)
  const h=delivered()
  assert.equal(evaluate(h).repeat,true)
  assert.equal(evaluate(h).balance,26)
  assert.deepEqual(act(h,'tryAgain'),fresh())
  assert.deepEqual(act(h,'newWinter'),fresh(2,1))
})
test('Nell protects the promised cask and can cover heat for one share of each',()=>{
  const g=act(fresh(0),'takeCase b nellSpace a b')
  assert.equal(palate(g,3)[1],0)
  const shared=act(g,'shareBill')
  assert.deepEqual(shared.stock,[2,5])
  const single=act(g,'sellA b b b b b b bottleCase serveCase')
  assert.equal(evaluate(single).repeat,true)
  assert.equal(evaluate(single).balance,40)
  assert.equal(stepCase(act(fresh(),first),'shareBill').bill,'')
})
test('A sellout still has one costly playable rescue, with a persistent price',()=>{
  const g=act(fresh(),'takeCase a rackSpace a a a b a sellB a a a a a a')
  assert.equal(evaluate(g).result,'close')
  assert.equal(evaluate(g).balance,48)
  const h=act(g,'tradeBack')
  assert.deepEqual(h.blend,[5,1])
  assert.equal(rescue(h),null)
  assert.equal(evaluate(h).repeat,true)
  assert.equal(evaluate(act(h,'clearBlend b a a a a a bottleCase serveCase')).balance,24)
  const sold=act(fresh(),'takeCase b nellSpace a b sellB a a a b b b')
  assert.equal(rescue(sold),null)
})
test('Keeping the guest’s mark matters independently of the taste',()=>{
  const g=act(fresh(0,1),'takeCase a rackSpace b b b a b sellA b b b b b b')
  assert.equal(evaluate(g).match,false)
  assert.equal(evaluate(g).result,'lost')
  assert.equal(stepCase(g,'a'),g)
  const h=act(fresh(0,4),'takeCase a rackSpace b b b a b sellA b b b b b b')
  assert.equal(evaluate(h).match,true);assert.equal(evaluate(h).repeat,false)
})
test('No premature morning or choice overwrite, including multi-week absences',()=>{
  const g=delivered(),when=+new Date(2027,1,1,4,59,59,999)
  assert.equal(sealTrial(taste(),1,when),null)
  for(const change of [-1,1]){
    const s=sealTrial(g,change,when)
    assert.equal(s.due,when+1)
    assert.equal(tasteTrial(s,0,when),s)
    assert.equal(tasteTrial(s,0,NaN),s)
    const {glasses,original}=trialGlasses(s)
    assert.deepEqual(glasses[original],g.blend)
    assert.equal(glasses[1-original][0]-s.game.blend[0],change)
    assert.deepEqual(readTrial(JSON.stringify(s)),s)
    const late=tasteTrial(s,original,when+864e5*23)
    assert.equal(tasteTrial(late,1-original,s.due),late)
    assert.deepEqual(readTrial(JSON.stringify(late)),late)
    assert.equal(tasteTrial(s,1,s.due).choice,1)
    assert.equal(new Date(sealTrial(g,change,s.due).due).getDate(),2)
  }
})
test('All weather variants have distinct neighbouring pours',()=>{
  for(let seed=0;seed<winters.length;seed++){
    for(const id of ['a','b'])for(const plan of ['nellSpace','rackSpace a a b']){
      const g=act(fresh(2,seed),'takeCase '+id+' '+plan+' a b borrow')
      for(let n=0;n<6;n++)assert.ok(evaluate(g,[n+1,5-n]).value>evaluate(g,[n,6-n]).value)
    }
  }
})
test('Malformed orders, impossible inventory and hacked tasting text fail closed',()=>{
  const g=delivered()
  for(const h of [null,{}, {...g,seed:7},{...g,phase:'unknown'},{...g,order:{...g.order,party:'x'}},
    {...g,order:{...g.order,source:{...source,origin:{...source.origin,name:'<script>'}}}},
    {...g,blend:[6,6]},{...g,bill:'shareBill'},{...g,stock:[6,6]},{...g,traded:true},
    {...g,marked:-1},{...g,tasted:[false,false]}])assert.equal(readCase(JSON.stringify(h)),null)
  const t=sealTrial(g,-1,Date.now())
  for(const s of [{...t,due:t.sealed},{...t,choice:2},{...t,change:0},{...t,game:taste()}])
    assert.equal(readTrial(JSON.stringify(s)),null)
})
